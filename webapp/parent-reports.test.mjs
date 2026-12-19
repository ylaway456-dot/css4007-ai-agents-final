import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {Classroom} from './worker/main.mjs';
import {buildParentReport,reportRange,setAttendance} from './worker/parent-reports.mjs';
import {normalizePhone,whatsappDraftLink} from './worker/whatsapp.mjs';
const env={WHATSAPP_ACCESS_TOKEN:'mock-secret',WHATSAPP_PHONE_NUMBER_ID:'123456',WHATSAPP_BUSINESS_ACCOUNT_ID:'987654',WHATSAPP_GRAPH_VERSION:'v27.0'};
const DAY=86400000;
function fixture(t,config=env){
 const db=new DatabaseSync(':memory:'),kv=new Map();
 const storage={sql:{exec(s,...a){if(s.startsWith('CREATE')){db.exec(s);return []}return db.prepare(s).all(...a)}},get:async k=>kv.get(k),put:async(k,v)=>kv.set(k,v),delete:async k=>kv.delete(k),transaction:async f=>f(storage),transactionSync:f=>{db.exec('BEGIN');try{const r=f();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
 const c=new Classroom({storage},config);c.rows("INSERT INTO owner VALUES(1,'teacher')");
 for(const [uid,id,name] of [['milana','m','Милана'],['other','o','Другой ученик']])c.rows('INSERT INTO member(uid,id,email,name,enabled,bot,created) VALUES(?,?,?,?,?,?,?)',uid,id,uid+'@example.org',name,1,1,1);
 const call=(d,uid='teacher')=>c.fetch(new Request('https://classroom/internal',{method:'POST',body:JSON.stringify({uid,email:uid+'@example.org',d})}));
 const save=(id='m',enabled=true,consent=true,phone='+77001234567')=>call({action:'parent_settings',id,settings:{phone,consent,enabled}});
 t.after(()=>db.close());return {c,call,save};
}
test('report range uses Monday and Almaty time; contacts use international format',()=>{
 const r=reportRange(Date.parse('2026-12-21T04:00:00Z'));
 assert.equal(new Date(r.start).toISOString(),'2026-12-13T19:00:00.000Z');
 assert.equal(new Date(r.end).toISOString(),'2026-12-20T19:00:00.000Z');
 assert.equal(r.display,'14.12.2026 — 20.12.2026');assert.equal(r.key,'weekly:2026-12-14');
 assert.equal(normalizePhone('+7 (700) 123-45-67'),'+77001234567');assert.equal(normalizePhone('87001234567'),null);
});
test('report reflects only observed attendance, homework deadlines and saved test results',t=>{
 const {c}=fixture(t),r=reportRange(Date.parse('2026-12-21T04:00:00Z')),start=r.start;
 const work=(id,uid,kind,due,done=0,body='{}')=>c.rows('INSERT INTO work VALUES(?,?,?,?,?,?,?)',id,uid,kind,id,due,body,done);
 work('attended','milana','lesson',start+DAY);work('absent','milana','lesson',start+2*DAY);work('unmarked','milana','lesson',start+3*DAY);work('outside','other','lesson',start+DAY);
 assert.equal(setAttendance(c,'attended','present',r.end).status,200);assert.equal(setAttendance(c,'absent','absent',r.end).status,200);assert.equal(setAttendance(c,'unmarked','present',start).status,409);
 for(const [id,done,stamp] of [['ontime',1,start+DAY],['late',1,start+4*DAY],['missing',0,null],['legacy',1,null],['after',1,r.end+DAY]]){work(id,'milana','homework',start+3*DAY,done,'[]');if(stamp)c.rows('INSERT INTO adaptive_homework_stamp VALUES(?,?)',id,stamp);}
 c.rows('INSERT INTO attempt VALUES(?,?,?,?,?)','milana','a',start+DAY,JSON.stringify({topic:'fractions',score:2,total:5}),null);
 c.rows('INSERT INTO attempt VALUES(?,?,?,?,?)','other','b',start+DAY,JSON.stringify({topic:'fractions',score:99,total:100}),null);
 c.rows('INSERT INTO attempt VALUES(?,?,?,?,?)','milana','c',r.end+1,JSON.stringify({topic:'fractions',score:50,total:50}),null);
 const report=buildParentReport(c,{uid:'milana',name:'Милана'},r);
 assert.deepEqual(report.attendance,{present:1,absent:1,cancelled:0,unknown:1});
 assert.deepEqual(report.homework,{total:5,onTime:1,late:1,notSubmitted:2,unknown:1});
 assert.deepEqual(report.test,{count:1,score:2,total:5});assert.ok(report.text.includes('2/5 баллов'));assert.ok(!report.text.includes('99/100'));assert.ok(!report.text.includes('{{'));assert.equal(report.params.length,7);
});
test('manual link uses exact recipient and URL-encoded report with no credentials',async t=>{
 const {c,call,save}=fixture(t,{});
 assert.equal((await save('m',true,false)).status,200);
 let p=await (await call({action:'parent_preview',id:'m',mode:'previous'})).json();
 assert.equal(p.manualUrl,null);assert.equal(p.token,null);
 assert.equal((await save('m',true,true,'+787072647708')).status,400);
 assert.equal((await save()).status,200);
 p=await (await call({action:'parent_preview',id:'m',mode:'previous'})).json();
 const url=new URL(p.manualUrl);assert.equal(url.origin,'https://wa.me');assert.equal(url.pathname,'/77001234567');assert.equal(url.searchParams.get('text'),p.report.text);
 assert.ok(p.report.text.includes('Милана'));assert.equal(p.recipient,'+77001234567');assert.equal(c.rows('SELECT * FROM parent_report_log').length,0);
 assert.equal(c.rows('SELECT enabled FROM parent_contact')[0].enabled,0);
 assert.equal(whatsappDraftLink('https://evil.test','report'),null);assert.equal(whatsappDraftLink('+77001234567','A & B? # %').includes('A%20%26%20B%3F%20%23%20%25'),true);
});
test('guardian contact and report actions are private, and old Meta routes are disabled',async t=>{
 const {c,call,save}=fixture(t);
 await save();
 const admin=await (await call({action:'workspace'})).json(),student=await (await call({action:'workspace'},'milana')).json();
 assert.equal(admin.parentReports.mode,'manual');assert.equal(admin.parentReports.students.find(s=>s.id==='m').phone,'+77001234567');
 assert.ok(!Object.hasOwn(student,'parentReports'));assert.ok(!JSON.stringify(student).includes('+77001234567'));
 for(const action of ['parent_settings','parent_attendance','parent_preview','parent_mark_sent','parent_send','parent_check','parent_test'])assert.equal((await call({action,id:'m'},'milana')).status,403);
 for(const action of ['parent_send','parent_check','parent_test'])assert.equal((await call({action,id:'m'})).status,409);
 // Even a legacy enabled contact and configured secrets cannot activate sending.
 c.rows("UPDATE parent_contact SET enabled=1 WHERE uid='milana'");
 const before=globalThis.fetch;let outbound=0;globalThis.fetch=async()=>{outbound++;throw Error('Unexpected fetch')};t.after(()=>{globalThis.fetch=before});
 const clock=Date.now;const monday=reportRange(clock(),'current').start+7*DAY+9*3600000;Date.now=()=>monday;try{assert.equal((await call({action:'tick'})).status,200)}finally{Date.now=clock}assert.equal(outbound,0);assert.equal(c.rows('SELECT * FROM parent_report_log').length,0);
});
test('manual sent marking is an explicit separate action, not proof of delivery',async t=>{
 const {c,call,save}=fixture(t);await save();
 const preview=async()=> (await (await call({action:'parent_preview',id:'m',mode:'previous'})).json());
 let p=await preview();assert.equal(c.rows('SELECT * FROM parent_report_log').length,0);assert.ok(p.token);
 const mark=await (await call({action:'parent_mark_sent',id:p.token})).json();assert.equal(mark.status,'manual_confirmed');assert.match(mark.detail,/Доставка не проверялась/);
 const l=c.rows('SELECT * FROM parent_report_log')[0];assert.equal(l.masked_phone,'···4567');assert.equal(l.status,'manual_confirmed');assert.equal(l.message_id,null);
 assert.equal((await call({action:'parent_mark_sent',id:p.token})).status,409);assert.equal((await preview()).previousSend.status,'manual_confirmed');
 p=await preview();await save('m',false,false);assert.equal((await call({action:'parent_mark_sent',id:p.token})).status,409);assert.equal((await preview()).manualUrl,null);
});
test('changed guardian number invalidates old snapshot and current/previous periods differ',async t=>{
 const {call,save}=fixture(t);await save();
 const p=await (await call({action:'parent_preview',id:'m',mode:'previous'})).json();
 await save('m',false,true,'+77009998877');
 assert.equal((await call({action:'parent_mark_sent',id:p.token})).status,409);
 const q=await (await call({action:'parent_preview',id:'m',mode:'current'})).json();assert.equal(new URL(q.manualUrl).pathname,'/77009998877');assert.notEqual(q.report.period,p.report.period);
});
