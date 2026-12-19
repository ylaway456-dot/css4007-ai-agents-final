import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {Classroom} from './worker/main.mjs';
import {analyseAdaptive,prepareAdaptive,runAdaptiveTick} from './worker/adaptive-cycle.mjs';
import {diagnosticTopics,selectDiagnosticQuestions,runDiagnosticFollowups,gradeDiagnostic} from './worker/diagnostic.mjs';
import {practiceBank} from './worker/timfy/practice_bank.mjs';
import {nextWeekRange} from './worker/study-plan.mjs';
import {almatyLocal} from './worker/integrations.mjs';
const env={GOOGLE_CLIENT_ID:'x',GOOGLE_CLIENT_SECRET:'x',GOOGLE_REFRESH_TOKEN:'x',GOOGLE_BUSY_CALENDAR_IDS:'school'};
const settings={enabled:true,lessons:3,duration:60,hourFrom:14,hourTo:20,questions:5,homework:3,invite:false};
function fixture(t){
 const db=new DatabaseSync(':memory:'),kv=new Map();
 const storage={sql:{exec(s,...a){if(s.startsWith('CREATE')){db.exec(s);return []}return db.prepare(s).all(...a)}},get:async k=>kv.get(k),put:async(k,v)=>kv.set(k,v),delete:async k=>kv.delete(k),transaction:async f=>f(storage),transactionSync:f=>{db.exec('BEGIN');try{const r=f();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
 const c=new Classroom({storage},env);c.rows("INSERT INTO owner VALUES(1,'teacher')");
 for(const [uid,id,name] of [['milana','m','Милана'],['other','o','Другой ученик']])c.rows('INSERT INTO member(uid,id,email,name,enabled,bot,created) VALUES(?,?,?,?,?,?,?)',uid,id,uid+'@example.org',name,1,1,1);
 const call=(d,uid='teacher')=>c.fetch(new Request('https://classroom/internal',{method:'POST',body:JSON.stringify({uid,email:uid+'@example.org',d})}));
 const workspace=async(uid='teacher')=>(await call({action:'workspace'},uid)).json();
 const diag=async()=> (await workspace()).adaptive.find(x=>x.id==='m').diagnostic;
 t.after(()=>db.close());
 return {c,call,workspace,diag};
}
function mockCalendar(t){
 const old=globalThis.fetch;let checks=0,writes=0,fail=false;
 globalThis.fetch=async(url,opts)=>{
  if(url.includes('oauth2'))return Response.json({access_token:'mock'});
  if(url.includes('freeBusy')){checks++;if(fail)return Response.json({}, {status:503});assert.deepEqual(JSON.parse(opts.body).items.map(x=>x.id),['primary','school']);return Response.json({calendars:{primary:{busy:[]},school:{busy:[]}}});}
  if(url.includes('/events?')){writes++;return Response.json({htmlLink:'https://www.google.com/calendar/event?eid=x'});}
  throw Error('Unexpected fetch '+url);
 };t.after(()=>{globalThis.fetch=old});return {checks:()=>checks,writes:()=>writes,setFailure:v=>fail=v};
}
const answer=q=>practiceBank.find(b=>b.id===q.id).correctAnswer;
test('diagnostic contains 30 distinct bank tasks on fifteen topics; unknown is graded as blank',t=>{
 const {c}=fixture(t),qs=selectDiagnosticQuestions(c,'milana');
 assert.equal(qs.length,30);assert.equal(new Set(qs.map(q=>q.id)).size,30);assert.equal(diagnosticTopics.length,15);
 for(const topic of diagnosticTopics)assert.deepEqual(qs.filter(q=>q.topic===topic).map(q=>q.difficulty),['easy','medium']);
 assert.ok(qs.every(q=>!Object.hasOwn(q,'correctAnswer')&&!Object.hasOwn(q,'solution')));
 const res=gradeDiagnostic(qs,qs.map((q,i)=>i===0?-1:answer(q)));
 assert.equal(res.filter(r=>r.correct).length,29);assert.equal(res[0].blank,true);assert.equal(res[0].correct,false);
 assert.throws(()=>gradeDiagnostic(qs,[]));assert.throws(()=>gradeDiagnostic(qs,qs.map(()=>-2)));
});
test('diagnostic is prepared without data, teacher-only approval, grade is private and follow-up is queued',async t=>{
 const {c,call,workspace,diag}=fixture(t),g=mockCalendar(t);
 const first=await call({action:'adaptive_prepare',id:'m'});assert.equal(first.status,200);assert.equal((await first.json()).draft.status,'blocked');
 const d=await diag();assert.equal(d.status,'prepared');assert.equal(d.questions.length,30);assert.equal(g.checks(),0);
 assert.equal(c.rows('SELECT * FROM work').length,0);
 await call({action:'adaptive_prepare',id:'m'});assert.equal((await diag()).id,d.id);
 assert.equal((await call({action:'adaptive_diagnostic_confirm',id:d.id},'milana')).status,403);
 assert.equal((await call({action:'adaptive_diagnostic_decline',id:d.id},'other')).status,403);
 const approved=await call({action:'adaptive_diagnostic_confirm',id:d.id});assert.equal(approved.status,200);
 assert.equal((await diag()).status,'assigned');assert.equal(c.rows('SELECT * FROM work').length,1);
 assert.equal((await call({action:'adaptive_diagnostic_confirm',id:d.id})).status,409);assert.equal(c.rows('SELECT * FROM work').length,1);
 const student=await workspace('milana');assert.ok(!Object.hasOwn(student,'adaptive'));assert.equal(student.items[0].diagnostic_id,d.id);assert.equal(JSON.parse(student.items[0].body).length,30);assert.ok(student.notices.some(n=>n.body.includes('диагностика')));
 assert.equal((await workspace('other')).items.length,0);
 assert.equal((await call({action:'submit_homework',id:d.id,answers:d.questions.map(answer)},'other')).status,404);
 assert.equal((await call({action:'lesson_materials',id:d.id,mode:'teacher'},'milana')).status,403);
 const pdf=(await (await call({action:'lesson_materials',id:d.id,mode:'student'},'milana')).json());assert.equal(pdf.questions.length,30);assert.ok(pdf.questions.every(q=>!Object.hasOwn(q,'solution')));
 const answers=d.questions.map((q,i)=>i%3===0?-1:i%3===1?(answer(q)+1)%q.options.length:answer(q));
 assert.equal((await call({action:'submit_homework',id:d.id,answers:answers.slice(0,29)},'milana')).status,400);
 assert.equal((await call({action:'submit_homework',id:d.id,answers},'milana')).status,200);
 assert.equal((await call({action:'submit_homework',id:d.id,answers},'milana')).status,404);
 const got=await diag();assert.equal(got.status,'completed');assert.equal(got.followup,'queued');assert.equal(got.result.correct,10);assert.equal(got.result.blanks,10);assert.equal(got.result.topics.length,15);
 const a=analyseAdaptive(c,'milana',Date.now());assert.equal(a.homework,1);assert.equal(a.ranked.length,15);assert.equal(a.ranked.reduce((n,v)=>n+v.blanks,0),10);assert.equal(a.periods[0].earned,10);assert.equal(a.periods[0].total,30);
 assert.equal(g.checks(),0);assert.equal(g.writes(),0);
 // No weekly automation flag is needed: approving the diagnostic authorizes drafting, not publishing.
 await runDiagnosticFollowups(c,Date.now(),prepareAdaptive);
 const latest=(await workspace()).adaptive.find(x=>x.id==='m');assert.equal(latest.diagnostic.followup,'done');
 assert.equal(latest.draft.status,'pending');assert.equal(latest.draft.actions.filter(a=>a.tool==='lesson').length,3);
 assert.equal(c.rows('SELECT * FROM work').length,1);assert.equal(g.writes(),0);assert.ok(g.checks()>0);
 const checks=g.checks();await runDiagnosticFollowups(c,Date.now()+15*60000,prepareAdaptive);assert.equal(g.checks(),checks);
 assert.ok(c.rows("SELECT * FROM notices WHERE uid='teacher'").some(n=>n.body.includes('план готов')));
});
test('Sunday automation proposes diagnostics but never assigns them without approval',async t=>{
 const {c,call,diag}=fixture(t);mockCalendar(t);
 await call({action:'adaptive_settings',id:'m',settings});
 const date=nextWeekRange(Date.now()).from,sunday=almatyLocal(date+'T00:00:00')-4*3600000;
 await runAdaptiveTick(c,sunday);
 const d=await diag();assert.equal(d.status,'prepared');assert.equal(c.rows('SELECT * FROM work').length,0);
 assert.equal((await call({action:'adaptive_diagnostic_decline',id:d.id})).status,200);
 await runAdaptiveTick(c,sunday+15*60000);assert.equal((await diag()).status,'declined');
 await prepareAdaptive(c,{uid:'milana',name:'Милана'},sunday+16*60000);const again=await diag();assert.notEqual(again.id,d.id);assert.equal(again.status,'prepared');
});
test('ordinary training supersedes an unassigned diagnostic',async t=>{
 const {c,call,diag}=fixture(t);mockCalendar(t);
 await call({action:'adaptive_prepare',id:'m'});const d=await diag();
 const q=practiceBank.find(q=>q.topic==='fractions');
 c.rows('INSERT INTO attempt VALUES(?,?,?,?,?)','milana','test',Date.now()-1000,JSON.stringify({topic:'fractions',score:0,total:1,errors:[q.id]}),JSON.stringify({adaptive:[{id:q.id,correct:false}]}));
 assert.equal((await call({action:'adaptive_diagnostic_confirm',id:d.id})).status,409);
 assert.equal((await diag()).status,'obsolete');assert.equal(c.rows('SELECT * FROM work').length,0);
 await call({action:'adaptive_prepare',id:'m'});assert.equal((await diag()).status,'obsolete');
});
test('calendar failure after diagnostic does not lose results; manual retry works',async t=>{
 const {c,call,diag,workspace}=fixture(t),g=mockCalendar(t);
 await call({action:'adaptive_prepare',id:'m'});const d=await diag();await call({action:'adaptive_diagnostic_confirm',id:d.id});
 await call({action:'submit_homework',id:d.id,answers:d.questions.map(()=>-1)},'milana');
 g.setFailure(true);await runDiagnosticFollowups(c,Date.now(),prepareAdaptive);assert.equal((await diag()).followup,'attention');
 assert.equal((await diag()).result.blanks,30);assert.equal(c.rows('SELECT * FROM work').length,1);
 g.setFailure(false);await call({action:'adaptive_prepare',id:'m'});assert.equal((await diag()).followup,'done');assert.equal((await workspace()).adaptive.find(x=>x.id==='m').draft.status,'pending');
});
