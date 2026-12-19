import assert from 'node:assert/strict';
import test from 'node:test';
import {run} from './worker/service.mjs';
import {topics,practice} from './worker/timfy/core.mjs';
import {practiceBank} from './worker/timfy/practice_bank.mjs';
const d={action:'plan',topic:'logarithms',submissions:[[{id:106,answer:'C'},{id:128,answer:'A'}],[{id:129,answer:'B'},{id:130,answer:'B'}]]};
for(const topic of Object.keys(topics))for(const [i,level] of ['easy','medium','hard'].entries())test(topic+' '+level,()=>{
 const q={topic,submissions:[]};
 q.submissions.push(practice(q).questions.map(({id},j)=>({id,answer:'ABCD'[(practiceBank.find(x=>x.id===id).correctAnswer+Number(j>=i))%4]})));
 assert.equal(practice(q).difficulty,level);
});
test('quota exhausted',async()=>assert.equal((await run(d,{}, {run:async()=>{throw Error('quota')}})).source,'rules'));
const model=(a,b)=>({run:async()=>({choices:[{message:{content:JSON.stringify({focus:129,first:a,second:b})}}]})});
test('AI',async()=>assert.equal((await run(d,{},model(105,126))).source,'AI'));
test('duplicates',async()=>assert.equal((await run(d,{},model(105,105))).source,'rules'));
const ask=ai=>run({action:'ask',text:'Объясни дискриминант'}, {}, ai).then(x=>x.text);
test('missing binding',async()=>assert.match(await ask(),/CF-BINDING/));
test('no error leaks',async()=>{const t=await ask({run:async()=>{throw Error('5007 secret')}});assert.match(t,/CF-5007/);assert.ok(!t.includes('secret'))});
test('text',async()=>assert.match(await ask({run:async()=>({response:'Да'})}),/Mistral · Да/));
test('structured',async()=>assert.match(await ask({run:async()=>({choices:[{message:{content:[{type:'text',text:'Да'}]}}]})}),/Mistral · Да/));
test('empty',async()=>assert.match(await ask({run:async()=>({})}),/CF-EMPTY/));
import {checkExtra,history} from './worker/history.mjs';
test('extra pair checked',()=>assert.equal(checkExtra({...d,extra:[{id:105,answer:'B'},{id:126,answer:'A'}]})[0].correct,true));
test('duplicate rejected',()=>assert.throws(()=>checkExtra({...d,extra:[{id:105,answer:'B'},{id:105,answer:'A'}]})));
test('cannot replay seen item',()=>assert.throws(()=>checkExtra({...d,extra:[{id:106,answer:'C'},{id:105,answer:'A'}]})));
test('dialogue',async()=>{
 let msgs;
 await run({action:'ask',text:'Почему?',context:[{q:'Что?',a:'Ответ'}]}, {},{run:async(_,p)=>{msgs=p.messages;return {response:'OK'}}});
 assert.deepEqual(msgs.map(x=>x.role),['system','user','assistant','user']);
});
import {groups} from './worker/timfy/catalog.mjs';
test('catalog quality',()=>{
 assert.equal(practiceBank.length,778);assert.equal(Object.keys(topics).length,45);
 assert.deepEqual(Object.values(groups).flat().sort(),Object.keys(topics).sort());
 assert.equal(new Set(practiceBank.map(q=>q.id)).size,778);
 assert.equal(new Set(practiceBank.map(q=>q.question)).size,778);
 for(const q of practiceBank){
  assert.equal(new Set(q.options).size,4,q.question);
  assert.ok(q.options[q.correctAnswer]&&q.solution.length>=2);
  if(q.id>=1000)assert.equal(q.solution[1],'Ответ — '+q.options[q.correctAnswer]+'.');
 }
});
for(const topic of Object.keys(topics))test(topic+' all 9 paths through follow-up',async()=>{
 for(let a=0;a<=2;a++)for(let b=0;b<=2;b++){
  const data={topic,action:'plan',attempt:crypto.randomUUID(),submissions:[]};
  for(const score of [a,b])data.submissions.push(practice(data).questions.map(({id},j)=>({id,answer:'ABCD'[(practiceBank.find(x=>x.id===id).correctAnswer+Number(j>=score))%4]})));
  const p=await run(data,{},null);
  assert.equal(new Set([...data.submissions.flat(),...p.practice].map(q=>q.id)).size,6);
  data.extra=p.practice.map(({id})=>({id,answer:'A'}));
  assert.equal(checkExtra(data).length,2);
 }
});
import {scene} from './worker/sets.mjs';
import {paper,points,exam} from './worker/exam.mjs';
for(const t of [...Object.keys(topics),'exam'])test('ENT '+t,()=>{
 if(t!=='exam')for(let n=1;n<=24;n++){const s=scene(t,n);assert.ok([s[2],s[4],s[6]].every(Number.isSafeInteger));assert.ok(new Set([s[2],s[4],s[6]]).size>1,'n='+n)}
 for(let i=1;i<=25;i++)for(const mode of t==='exam'?['']:['','multi']){
 const d={topic:t,mode,attempt:'a'.repeat(33)+String(i).padStart(3,'0')};const rows=paper(d);const pub=exam({...d,action:'paper'}).items;
 assert(!pub.some(q=>'key'in q||'solution'in q));
 const all=t==='exam',total=all?50:mode?20:26;
 assert.equal(rows.length,all?40:mode?10:20);
 assert.equal(rows.filter(q=>q.context).length,all?5:0);
 assert.equal(rows.filter(q=>q.kind==='multi').length,all?5:mode?10:3);
 for(const q of rows){
 assert.equal(new Set(q.options).size,q.kind==='multi'?6:4,JSON.stringify(q));
 assert(q.key.every(k=>k>=0&&k<q.options.length));assert(q.key.length>0&&q.key.length<=3)}
 assert.equal(exam({...d,answers:rows.map(q=>q.key)}).score,total);
 assert.equal(exam({...d,answers:rows.map(()=>[])}).score,0);
 }
});
test('partial credit',()=>{
 const m={kind:'multi',key:[0,1,2],options:[0,1,2,3,4,5]};
 for(const [a,v] of [[[0,1],1],[[0,1,3],1],[[1],0],[[0,4,5],0],[[1,0,2],2]])assert.equal(points(m,a),v);
 assert.throws(()=>points(m,[0,0]));
 assert.equal(points({...m,kind:'match',key:[1,2]},[-1,2]),1)
});
import {record} from './worker/history.mjs';
const question='Проанализируй мои последние тренировки. Определи мои слабые темы, объясни, какие ошибки я допускаю, и составь персональный план подготовки на ближайшие три дня.';
const askPlan=async(recent,ai,text=question)=>(await run({action:'ask',text},{recent,weak:[]},ai)).text;
test('legacy score and no invented answer',async()=>{
 const s=await askPlan([{topic:'inequality',total:26,score:3,errors:['inequality']},{topic:'exam',total:50,score:1,errors:['powers']},{topic:'logarithms',total:4,score:4,errors:[]}]);
 for(const str of ['3 из 26','1 из 50','4 из 4','Линейные неравенства','Пример из банка','День 1','День 2','День 3'])assert(s.includes(str));
 assert(!s.includes('Твой выбор'));
});
test('no false weak topics for skips or full marks',async()=>{
 const d={action:'grade',topic:'exam',attempt:crypto.randomUUID(),answers:Array.from({length:40},()=>[])};
 for(const rows of [[],[record(d,exam(d))],[{topic:'exam',total:50,score:50,errors:[]}]]){
 const a=await askPlan(rows);assert.match(a,/День 3/);assert(!a.includes('Что повторить'))}
});
test('new mistakes, Cloudflare unavailable and invalid model output',async()=>{
 for(const mode of ['multi','']){
 const d={topic:'inequality',attempt:crypto.randomUUID(),action:'grade',mode};
 const qs=paper(d);d.answers=qs.map(q=>q.key);
 const idx=qs.findIndex(q=>q.kind==='multi'&&q.key.length===2);d.answers[idx]=[qs[idx].key[0]];
 const row=record(d,exam(d));
 const recent=history({timfyPracticeV2:JSON.stringify({uid:'me',rows:[row]})},'me');
 for(const ai of [undefined,{run:async()=>({response:'{"id":-12}'})},{run:async()=>{throw Error()}}]){
 const text=await askPlan(recent,ai);
 for(const s of ['№'+(idx+1),'Твой выбор','Не отмечено','День 3'])assert(text.includes(s));
 }
 }
});
test('personal plan for every topic',async()=>{
 for(const t of Object.keys(topics))assert.match(await askPlan([{topic:t,total:20,score:0,errors:[t]}],null,'Составь план на 3 дня'),/День 3/);
});
test('ordinary algebra questions stay in chat',async()=>assert.match(await askPlan([],{run:async()=>({response:'Тестовая реплика'})},'Как складывать логарифмы?'),/Тестовая реплика/));
const original='Я не понимаю, почему при делении неравенства на отрицательное число меняется знак. Объясни мне максимально простыми словами, приведи пример и дай три задания для самостоятельной работы без ответов.';
const send=async(text,context=[],ai)=> (await run({action:'ask',text,context},{recent:[],weak:[]},ai)).text;
const tasks=s=>s.split('\n').filter(x=>/^\d+\. /.test(x)).map(x=>x.replace(/^\d+\. /,''));
test('student prompt with number in words and no solutions',async()=>{
 const s=await send(original);assert.match(s,/−1 > −3/);assert.match(s,/x < −4/);assert.equal(tasks(s).length,3);
 for(const x of tasks(s)){assert.match(x,/−\s*\d+x/);assert.doesNotMatch(x,/Ответ|Получаем|Решение/)}
});
test('follow up without repeating the topic',async()=>{
 const context=[{q:original,a:await send(original)}];
 for(let i=0;i<2;i++){const q='Дай ещё три',a=await send(q,context);assert.equal(tasks(a).length,3);context.push({q,a})}
 assert.equal(new Set(context.flatMap(x=>tasks(x.a))).size,9);
});
for(const [count,n] of [['одно',1],['два',2],['три',3],['четыре',4],['пять',5],['6',6],['десять',10]])test('count '+count,async()=>{
 const s=await send('Объясни на примере 2 и 3 линейные неравенства простыми словами и дай '+count+' задания без ответов.');
 assert.equal(tasks(s).length,n);assert.match(s,/Пример с разбором/);
});
test('shortage and difficulty',async()=>{
 const s=await send('Дай пять сложных заданий по логарифмам');assert.equal(tasks(s).length,2);assert.match(s,/2 из 5/);
});
test('mixed question when model unavailable',async()=>{
 const s=await send('Объясни логарифмы и дай три задания',[],{run:async()=>{throw Error('quota')}});
 assert.match(s,/Пример с разбором/);assert.equal(tasks(s).length,3);
});
test('compound tutor prompt across bank',async()=>{
 for(const title of Object.values(topics)){
 const s=await send('Объясни тему «'+title+'» и дай три задания',[],{run:async()=>({response:'Проверка объяснения'})});
 assert.equal(tasks(s).length,3,title);
 }
});
import {call} from './mock.mjs';
test('access control, membership, grade and review',async()=>{
 const admin=d=>call('teacher',d),student=d=>call('student',d),data=async r=>await(await r).json();
 const activate={action:'activate',code:'x'.repeat(40)};
 assert.equal((await student(activate)).status,403);
 assert.equal((await admin({...activate,code:'z'.repeat(40)})).status,403);
 assert.equal((await admin(activate)).status,200);
 assert.equal((await admin(activate)).status,403);
 const join={action:'join',name:'Student'};
 assert.equal((await student(join)).status,200);
 await call('other',join);
 assert.equal((await student({action:'list'})).status,403);
 assert.equal((await student({action:'overview'})).status,403);
 const {people}=await data(admin({action:'list'}));
 const grant={action:'grant',id:people.find(x=>x.email==='student@example.org').id,enabled:true,bot:false};
 assert.equal((await student(grant)).status,403);
 assert.equal((await admin(grant)).status,200);
 const ask={action:'ask',text:original};
 assert.equal((await student(ask)).status,403);
 assert.equal((await admin({...grant,bot:true})).status,200);
 assert.match((await data(student(ask))).text,/3 из 3/);
 const paperReq={action:'paper',attempt:crypto.randomUUID(),topic:'exam'};
 const {items}=await data(student(paperReq));assert.equal(items.length,40);
 const g={...paperReq,action:'grade',answers:items.map(()=>[])};
 const r=await data(student(g));assert(r.saved);assert.equal(r.total,50);assert.equal(r.recent[0].blanks.length,40);
 assert.equal((await data(student(g))).recent.length,1);
 const review={action:'review',id:g.attempt};
 assert.equal((await data(student(review))).feedback.length,40);
 await admin({...grant,id:people.find(x=>x.id!==grant.id).id});
 assert.equal((await call('other',review)).status,404);
 assert.equal((await data(admin({...grant,action:'report'}))).recent.length,1);
 assert.equal((await student({...grant,action:'report'})).status,403);
 await admin({...grant,enabled:false});
 for(const req of [review,paperReq,g,ask,{action:'overview'}])assert.equal((await student(req)).status,403);
});
test('adaptive review for correct and incorrect answers, teacher review and separate bot switch',async()=>{
 const teacher=d=>call('teacher',d),student=d=>call('student',d);
 const people=(await(await teacher({action:'list'})).json()).people;
 const m=people.find(x=>x.email==='student@example.org');
 const grant={action:'grant',enabled:true,bot:false,id:m.id};
 await teacher(grant);
 const attempt=crypto.randomUUID();
 const data={...d,action:'practice',attempt};
 const saved=await(await student(data)).json();
 assert.equal(saved.saved,true);
 const review=await(await teacher({action:'report',id:m.id,attempt})).json();
 assert.equal(review.adaptive.length,4);assert(review.adaptive.every(f=>f.steps.length&&f.chosen&&f.expected&&f.question));
 assert.equal((await student({...data,action:'plan'})).status,403);
 await teacher({...grant,bot:true});
 assert.equal((await student({...data,action:'plan'})).status,200);
 assert.equal((await student({action:'report',id:m.id,attempt})).status,403);
});
test('history cap, equal id retry and no access through supplied uid',async()=>{
 const post=d=>call('student',d);
 const old=crypto.randomUUID();
 for(let i=0;i<21;i++){
  const r=await post({action:'grade',mode:'multi',topic:'functions',attempt:i===0?old:crypto.randomUUID(),answers:Array.from({length:10},()=>[])});
  assert.equal(r.status,200)
 }
 assert.equal((await(await post({action:'overview'})).json()).recent.length,20);
 assert.equal((await post({action:'review',id:old})).status,404);
 assert.equal((await post({action:'list',uid:'teacher'})).status,400);
});
