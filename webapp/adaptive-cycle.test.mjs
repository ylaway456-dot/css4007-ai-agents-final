import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {Classroom} from './worker/main.mjs';
import {analyseAdaptive,runAdaptiveTick,prepareAdaptive,validateAdaptiveSettings} from './worker/adaptive-cycle.mjs';
import {practiceBank} from './worker/timfy/practice_bank.mjs';
import {nextWeekRange} from './worker/study-plan.mjs';
import {almatyLocal} from './worker/integrations.mjs';
const DAY=86400000;
const configs={enabled:true,lessons:3,duration:60,hourFrom:14,hourTo:20,questions:5,homework:3,invite:false};
const env={GOOGLE_CLIENT_ID:'x',GOOGLE_CLIENT_SECRET:'x',GOOGLE_REFRESH_TOKEN:'x',GOOGLE_BUSY_CALENDAR_IDS:'school'};
function fixture(){
 const db=new DatabaseSync(':memory:'),kv=new Map();
 const storage={sql:{exec(s,...a){if(s.startsWith('CREATE')){db.exec(s);return []}return db.prepare(s).all(...a)}},get:async k=>kv.get(k),put:async(k,v)=>kv.set(k,v),delete:async k=>kv.delete(k),transaction:async f=>f(storage),transactionSync:f=>{db.exec('BEGIN');try{const r=f();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
 const c=new Classroom({storage},env);c.rows("INSERT INTO owner VALUES(1,'teacher')");
 for(const [uid,id,name] of [['imran','one','Имран'],['salim','two','Салимжан'],['none','three','Новый ученик'],['off','four','Неактивный']]){
  c.rows('INSERT INTO member(uid,id,email,name,enabled,bot,created) VALUES(?,?,?,?,?,?,?)',uid,id,uid+'@example.org',name,uid==='off'?0:1,1,1);
 }
 const call=(d,uid='teacher')=>c.fetch(new Request('https://classroom/internal',{method:'POST',body:JSON.stringify({uid,email:uid+'@example.org',d})}));
 function attempt(uid,stamp,topic='combinations'){
  const qs=practiceBank.filter(q=>q.topic===topic).slice(0,4);
  c.rows('INSERT INTO attempt VALUES(?,?,?,?,?)',uid,crypto.randomUUID(),stamp,JSON.stringify({topic,total:4,score:1,errors:qs.slice(1).map(q=>q.id)}),JSON.stringify({adaptive:qs.map((q,i)=>({id:q.id,correct:i===0}))}));
 }
 return {c,call,attempt,close:()=>db.close()};
}
function mockCalendar(testContext){
 const old=globalThis.fetch,created=[],busy=[];let fail=false,writeFail=false,checks=0;
 globalThis.fetch=async(url,opts)=>{
  if(url.includes('oauth2'))return Response.json({access_token:'mock'});
  if(url.includes('freeBusy')){checks++;assert.deepEqual(JSON.parse(opts.body).items.map(i=>i.id),['primary','school']);if(fail)return Response.json({}, {status:503});return Response.json({calendars:{primary:{busy:[]},school:{busy:busy.map(x=>({start:new Date(x.start).toISOString(),end:new Date(x.end).toISOString()}))}}});}
  if(url.includes('/events?')){const event=JSON.parse(opts.body);created.push(event);if(writeFail)return Response.json({}, {status:503});return Response.json({htmlLink:'https://www.google.com/calendar/event?eid=test'});}
  throw Error('Unexpected request '+url);
 };
 testContext.after(()=>{globalThis.fetch=old});
 return {created,busy,setFail:v=>fail=v,setWriteFail:v=>writeFail=v,checks:()=>checks};
}
test('strict adaptation configuration',()=>{
 assert.deepEqual(validateAdaptiveSettings(configs),configs);
 for(const changes of [{enabled:'true'},{lessons:0},{duration:35},{hourFrom:20,hourTo:20},{questions:41},{homework:-1},{invite:1}])assert.equal(validateAdaptiveSettings({...configs,...changes}),null);
});
test('analysis uses exact graded results, periods, blanks, homework and historical uncertainty',t=>{
 const f=fixture();t.after(f.close);const {c,attempt}=f,now=Date.now();
 attempt('imran',now-DAY);attempt('imran',now-20*DAY,'linear');attempt('imran',now-30*DAY,'circle');attempt('salim',now-DAY,'cube');
 c.rows('INSERT INTO attempt VALUES(?,?,?,?,?)','imran','exam',now-DAY,JSON.stringify({topic:'exam',score:2,total:4,errors:['combinations','linear']}),JSON.stringify({feedback:[{topic:'combinations',score:0,max:1},{topic:'linear',score:1,max:2},{topic:'linear',score:1,max:1}],answers:[[],[0],[1]]}));
 c.rows('INSERT INTO attempt VALUES(?,?,?,?,NULL)','imran','legacy',now-DAY,JSON.stringify({topic:'exam',score:1,total:50,errors:['circle','circle']}));
 const q=practiceBank.find(q=>q.topic==='linear');
 c.rows('INSERT INTO work(id,uid,kind,title,due,body,done) VALUES(?,?,?,?,?,?,1)','hw','imran','homework','HW',now+DAY,JSON.stringify([q]));
 c.rows('INSERT INTO homework_grade VALUES(?,?)','hw',JSON.stringify([{id:q.id,correct:true}]));
 c.rows('INSERT INTO adaptive_homework_stamp VALUES(?,?)','hw',now-DAY);
 const x=analyseAdaptive(c,'imran',now);
 assert.equal(x.attempts,4);assert.equal(x.homework,1);assert.equal(x.legacy,1);
 assert.deepEqual(x.periods,[{earned:4,total:9},{earned:1,total:4}]);
 const combo=x.ranked.find(v=>v.topic==='combinations');assert.equal(combo.total,5);assert.equal(combo.blanks,1);assert.equal(combo.errors,3);
 assert.equal(x.ranked.find(v=>v.topic==='circle').accuracy,null);assert.equal(x.ranked.find(v=>v.topic==='circle').unknown,2);
 assert.ok(!x.ranked.some(v=>v.topic==='cube'));
});
test('teacher-only drafts, no data/calendar blocked, and no publication without approval',async t=>{
 const f=fixture();t.after(f.close);const g=mockCalendar(t),{c,call,attempt}=f;
 for(const action of ['adaptive_settings','adaptive_prepare','adaptive_confirm','adaptive_decline'])assert.equal((await call({action,id:'one',settings:configs},'imran')).status,403);
 const student=await (await call({action:'workspace'},'imran')).json();assert.ok(!Object.hasOwn(student,'adaptive'));
 assert.equal((await call({action:'adaptive_settings',id:'one',settings:configs})).status,200);
 const noData=await (await call({action:'adaptive_prepare',id:'three'})).json();assert.equal(noData.draft.status,'blocked');assert.equal(g.checks(),0);
 attempt('imran',Date.now()-DAY);
 g.setFail(true);const fail=await (await call({action:'adaptive_prepare',id:'one'})).json();assert.equal(fail.draft.status,'blocked');assert.match(fail.draft.notes[0],/Calendar/);
 g.setFail(false);
 const week=nextWeekRange(Date.now()),first=almatyLocal(week.from+'T14:00:00');
 g.busy.push({start:first,end:first+3600000});
 const {draft}=await (await call({action:'adaptive_prepare',id:'one'})).json();
 assert.equal(draft.status,'pending');assert.notEqual(draft.id,fail.draft.id);
 assert.equal(draft.actions.filter(a=>a.tool==='lesson').length,3);assert.equal(draft.actions.length,4);
 assert.equal(draft.actions[0].due,first+3600000);assert.ok(draft.actions.every(a=>a.questions.length));
 const ids=draft.actions.flatMap(a=>a.questions.map(q=>q.id));assert.equal(new Set(ids).size,ids.length);assert.ok(draft.actions.every(a=>a.questions.every(q=>!Object.hasOwn(q,'correctAnswer'))));
 assert.equal(c.rows('SELECT * FROM work').length,0);assert.equal(g.created.length,0);
 const stale=await call({action:'adaptive_confirm',id:fail.draft.id});assert.equal(stale.status,409);
 // Busy slot acquired after preparation: approval fails and draft stays pending.
 g.busy.push({start:draft.actions[0].due,end:draft.actions[0].end});
 assert.equal((await call({action:'adaptive_confirm',id:draft.id})).status,409);assert.equal(c.rows('SELECT * FROM work').length,0);
 g.busy.pop();
 const confirmed=await call({action:'adaptive_confirm',id:draft.id});assert.equal(confirmed.status,200);assert.equal((await confirmed.json()).count,4);
 assert.equal(c.rows('SELECT * FROM work').length,4);assert.equal(g.created.length,3);assert.ok(g.created.every(x=>!x.attendees.length));
 assert.equal((await call({action:'adaptive_confirm',id:draft.id})).status,409);
 assert.equal((await (await call({action:'adaptive_prepare',id:'one'})).json()).draft.status,'published');assert.equal(c.rows('SELECT * FROM work').length,4);
 const ws=await (await call({action:'workspace'},'imran')).json();assert.equal(ws.items.length,4);
 const lesson=ws.items.find(w=>w.kind==='lesson');const teacherMaterials=await (await call({action:'lesson_materials',id:lesson.id,mode:'teacher'})).json();assert.ok(teacherMaterials.questions.every(q=>q.topic&&q.solution.length));
 const stuMaterial=await (await call({action:'lesson_materials',id:lesson.id,mode:'student'},'imran')).json();assert.ok(stuMaterial.questions.every(q=>!Object.hasOwn(q,'solution')));
 const hw=ws.items.find(w=>w.kind==='homework'),qs=JSON.parse(hw.body);
 assert.equal((await call({action:'submit_homework',id:hw.id,answers:qs.map(q=>practiceBank.find(b=>b.id===q.id).correctAnswer)},'imran')).status,200);
 assert.equal(c.rows('SELECT * FROM adaptive_homework_stamp WHERE id=?',hw.id).length,1);
});
test('Sunday cron creates one draft per enabled student, reserves slots across pending plans, skips declined and disabled',async t=>{
 const f=fixture();t.after(f.close);const g=mockCalendar(t),{c,call,attempt}=f;
 const monday=nextWeekRange(Date.now()).from, sunday=almatyLocal(monday+'T00:00:00')-4*3600000;
 for(const [uid,id] of [['imran','one'],['salim','two']]){attempt(uid,sunday-DAY);await call({action:'adaptive_settings',id,settings:configs});}
 attempt('none',sunday-DAY);
 await runAdaptiveTick(c,sunday-60000);assert.equal(c.rows('SELECT * FROM adaptive_draft').length,0);
 await runAdaptiveTick(c,sunday);
 const drafts=c.rows('SELECT * FROM adaptive_draft');assert.equal(drafts.length,2);assert.ok(drafts.every(d=>d.status==='pending'));
 const acts=drafts.flatMap(d=>JSON.parse(d.data).actions.filter(a=>a.tool==='lesson'));
 assert.equal(new Set(acts.map(a=>a.due)).size,6);
 for(let i=0;i<acts.length;i++)for(let j=i+1;j<acts.length;j++)assert.ok(acts[i].end<=acts[j].due||acts[j].end<=acts[i].due);
 await call({action:'adaptive_decline',id:drafts[0].id});const checks=g.checks();
 await runAdaptiveTick(c,sunday+15*60000);assert.equal(c.rows('SELECT * FROM adaptive_draft').length,2);assert.equal(g.checks(),checks);
 assert.equal(c.rows('SELECT * FROM work').length,0);assert.equal(g.created.length,0);
});
test('small bank reduces task counts without duplicates; external write errors are visible and not retried',async t=>{
 const f=fixture();t.after(f.close);const g=mockCalendar(t),{c,call,attempt}=f;
 attempt('imran',Date.now()-DAY,'logarithms');await call({action:'adaptive_settings',id:'one',settings:configs});
 const d=(await (await call({action:'adaptive_prepare',id:'one'})).json()).draft;
 assert.equal(d.status,'pending');assert.equal(d.actions.filter(a=>a.tool==='lesson').length,3);assert.ok(d.notes.some(s=>s.includes('из 5')));
 const all=d.actions.flatMap(a=>a.questions.map(q=>q.id));assert.equal(new Set(all).size,all.length);assert.equal(all.length,10);
 g.setWriteFail(true);const answer=await (await call({action:'adaptive_confirm',id:d.id})).json();assert.ok(answer.published.filter(x=>x.tool==='lesson').every(x=>x.calendar==='error'));
 assert.equal((await call({action:'adaptive_confirm',id:d.id})).status,409);assert.equal(g.created.length,3);
 assert.equal(c.rows('SELECT * FROM work').length,d.actions.length);
 const ws=await (await call({action:'workspace'})).json();assert.equal(ws.adaptive.find(x=>x.id==='one').draft.status,'published');assert.ok(ws.adaptive.find(x=>x.id==='one').draft.published.some(x=>x.calendar==='error'));
});
test('automatic run refreshes an earlier blocked manual draft after the student completes a test',async t=>{
 const f=fixture();t.after(f.close);mockCalendar(t);const {c,call,attempt}=f;
 const monday=nextWeekRange(Date.now()).from,sunday=almatyLocal(monday+'T00:00:00')-4*3600000;
 await call({action:'adaptive_settings',id:'one',settings:configs});
 const first=await prepareAdaptive(c,{uid:'imran',name:'Имран'},sunday-DAY);
 assert.equal(first.status,'blocked');attempt('imran',sunday-1000);
 await runAdaptiveTick(c,sunday);
 const row=c.rows('SELECT * FROM adaptive_draft WHERE uid=?','imran')[0];
 assert.equal(row.status,'pending');assert.notEqual(row.id,first.id);
 const notices=c.rows('SELECT * FROM notices');assert.equal(notices.length,1);assert.equal(notices[0].uid,'teacher');
 await runAdaptiveTick(c,sunday+15*60000);assert.equal(c.rows('SELECT * FROM notices').length,1);assert.equal(c.rows('SELECT * FROM adaptive_draft')[0].id,row.id);
});
