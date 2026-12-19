import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {Classroom} from './worker/main.mjs';
import {buildStudyLessons,weakTopics,isStudyRequest,nextWeekRange,requestedWeek} from './worker/study-plan.mjs';
import {almatyLocal,almatyRFC3339} from './worker/integrations.mjs';

const command='Составь учебный план для Имрана: найди 3 свободных окна, по 5 заданий на каждом уроке по слабым темам';
const results=[{topic:'exam',score:5,total:50,errors:['combinations','combinations','combinations','linear']},{topic:'combinations',score:1,total:4,errors:[]}];
test('compound command recognized; availability only not treated as creation',()=>{
 assert.ok(isStudyRequest(command));
 assert.ok(!isStudyRequest('Найди 3 свободных окна на следующей неделе'));
 assert.ok(!isStudyRequest('Назначь 5 заданий по комбинаторике'));
});
test('next week is calculated on the server in Almaty, including a Sunday and Monday boundary',()=>{
 assert.deepEqual(nextWeekRange(Date.parse('2026-12-19T08:00:00Z')),{from:'2026-12-21',to:'2026-12-27'});
 assert.deepEqual(nextWeekRange(Date.parse('2026-12-20T18:59:59Z')),{from:'2026-12-21',to:'2026-12-27'});
 assert.deepEqual(nextWeekRange(Date.parse('2026-12-20T19:00:00Z')),{from:'2026-12-28',to:'2027-01-03'});
 assert.deepEqual(requestedWeek('Составь учебный план на следующую неделю',Date.parse('2026-12-19T08:00:00Z')),{from:'2026-12-21',to:'2026-12-27'});
 assert.equal(requestedWeek('на следующую неделю с 22 декабря',Date.parse('2026-12-19T08:00:00Z')),null);
});
test('weak topics based on saved errors and distinct tasks from bank',()=>{
 assert.deepEqual(weakTopics(results),[{topic:'combinations',errors:6},{topic:'linear',errors:1}]);
 const ctx=[{id:'imran',name:'Имран',results}];
 const plan=buildStudyLessons({student:'imran',topics:['combinations'],questionCount:5},3,ctx);
 assert.equal(plan.lessons.length,3);
 assert.equal(new Set(plan.lessons.flatMap(x=>x.questionIds)).size,15);
 assert.ok(plan.lessons.every(x=>x.count===5&&x.invite===false&&x.agenda));
 assert.throws(()=>buildStudyLessons({student:'imran',topics:['combinations'],questionCount:10},3,ctx),/Недостаточно/);
 assert.throws(()=>buildStudyLessons({student:'bad'},3,ctx),/ученика/);
 assert.throws(()=>buildStudyLessons({student:'imran'},3,[{id:'imran',results:[]}]),/Нет данных/);
});
test('full preview and confirmation: all 3 calendars, conflicts, persisted tasks, no duplicate IDs',async()=>{
 const start=new Date(Date.now()+7*86400000+18000000).toISOString().slice(0,10);
 const end=new Date(Date.now()+13*86400000+18000000).toISOString().slice(0,10);
 const day1=almatyLocal(start+'T14:00:00');
 const db=new DatabaseSync(':memory:'),kv=new Map();
 const storage={sql:{exec(q,...args){if(q.startsWith('CREATE')){db.exec(q);return []}return db.prepare(q).all(...args)}},
 get:async k=>kv.get(k),put:async(k,v)=>kv.set(k,v),delete:async k=>kv.delete(k),transaction:async fn=>fn(storage)};
 let modelReply={actions:[],schedule:{from:start,to:end,count:3,duration:60,hourFrom:14,hourTo:20,study:{student:'imran',topics:['combinations'],questionCount:5,invite:false}}};
 const env={GOOGLE_CLIENT_ID:'mock',GOOGLE_CLIENT_SECRET:'mock',GOOGLE_REFRESH_TOKEN:'mock',GOOGLE_BUSY_CALENDAR_IDS:'class1,class2',AI:{run:async()=>({response:structuredClone(modelReply)})}};
 const c=new Classroom({storage},env);
 c.rows("INSERT INTO owner VALUES(1,'teacher')");
 c.rows("INSERT INTO member(uid,id,email,name,enabled,bot,created) VALUES('student','imran','student@example.org','Имран',1,1,0)");
 c.rows('INSERT INTO attempt VALUES(?,?,?,?,NULL)','student','a',0,JSON.stringify(results[0]));
 const oldFetch=globalThis.fetch,created=[];
 let conflict=false, missingCalendar=false,calendarChecks=0;
 globalThis.fetch=async(url,opts)=>{
  if(url.includes('oauth2'))return Response.json({access_token:'mock'});
  if(url.includes('freeBusy')){
   calendarChecks++;
   assert.deepEqual(JSON.parse(opts.body).items.map(x=>x.id),['primary','class1','class2']);
   const calendars={primary:{busy:[]},class1:{busy:[{start:new Date(day1).toISOString(),end:new Date(day1+3600000).toISOString()}]},class2:{busy:conflict?[{start:new Date(day1+3600000).toISOString(),end:new Date(day1+7200000).toISOString()}]:[]}};
   if(missingCalendar)delete calendars.class2;
   return Response.json({calendars});
  }
  if(url.includes('/events?')){created.push(JSON.parse(opts.body));return Response.json({htmlLink:'https://www.google.com/calendar/event?eid=test'});}
  throw Error('Unexpected fetch');
 };
 const call=async d=>c.fetch(new Request('https://classroom/internal',{method:'POST',body:JSON.stringify({uid:'teacher',email:'teacher@example.org',d})}));
 try{
  const prepare=async()=>{const r=await call({action:'admin_agent',text:command});assert.equal(r.status,200);return r.json()};
  const p=await prepare();
  assert.equal(p.actions.length,3);assert.equal(p.actions[0].due,day1+3600000);
  assert.equal(new Set(p.actions.flatMap(a=>a.questions.map(q=>q.id))).size,15);
  assert.equal(c.rows('SELECT * FROM work').length,0);
  conflict=true;
  let r=await call({action:'admin_confirm',id:p.token});assert.equal(r.status,409);assert.equal(created.length,0);
  assert.equal(c.rows('SELECT * FROM work').length,0);
  conflict=false;
  const p2=await prepare();r=await call({action:'admin_confirm',id:p2.token});
  assert.equal(r.status,200);assert.equal((await r.json()).count,3);
  const saved=c.rows('SELECT * FROM work');assert.equal(saved.length,3);
  assert.ok(saved.every(x=>JSON.parse(x.body).questions.length===5&&JSON.parse(x.body).agenda));
  assert.equal(created.length,3);assert.ok(created.every(x=>x.attendees.length===0));
  assert.ok(calendarChecks>=6);
  r=await call({action:'admin_confirm',id:p2.token});assert.equal(r.status,400);
  modelReply={actions:[],message:'Уточни ученика'};
  const noPlan=await prepare();assert.equal(noPlan.actions.length,0);assert.match(noPlan.message,/не подготовлен/);
  modelReply={actions:[],schedule:{from:start,to:end,count:3,study:{student:'imran',topics:['combinations']}}};
  missingCalendar=true;r=await call({action:'admin_agent',text:command});assert.equal(r.status,503);
 }finally{globalThis.fetch=oldFetch;db.close()}
});
