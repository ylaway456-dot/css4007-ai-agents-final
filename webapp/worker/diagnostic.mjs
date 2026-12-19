// Entry diagnostic for learners without recent usable evidence.
// It is a teacher-approved homework assignment, not a real ENТ prediction.
import {practiceBank} from './timfy/practice_bank.mjs';
import {names} from './timfy/catalog.mjs';
const DAY=86400000, TITLE='Входная диагностика по математике · 30 заданий';
export const diagnosticTopics=['fractions','percent','powers','linear','quadratic_equations','inequality','logarithms','functions','arithmetic','trig','probability','combinations','triangles','circle','cylinder'];
const byId=new Map(practiceBank.map(q=>[q.id,q]));
const parse=(s,fallback)=>{try{return JSON.parse(s)??fallback}catch{return fallback}};
const json=(x,status=200)=>Response.json(x,{status});
const latest=(c,uid)=>c.rows('SELECT * FROM adaptive_diagnostic WHERE uid=? ORDER BY created DESC,rowid DESC LIMIT 1',uid)[0];
const active=(c,uid)=>c.rows('SELECT uid,id,name,email FROM member WHERE uid=? AND enabled=1',uid)[0];
const audit=(c,body,now)=>c.rows('INSERT INTO audit VALUES(?,?,?)',crypto.randomUUID(),now,body);
function notice(c,id,uid,body,now){if(uid)c.rows('INSERT OR IGNORE INTO notices VALUES(?,?,?,?)',id,uid,body,now);}
function ownerNotice(c,id,body,now){notice(c,id,c.rows('SELECT uid FROM owner WHERE k=1')[0]?.uid,body,now);}
export function initDiagnostic(db){db.exec(`CREATE TABLE IF NOT EXISTS adaptive_diagnostic(id TEXT PRIMARY KEY,uid TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL,due INTEGER,questions TEXT NOT NULL,result TEXT,followup TEXT,week_plan TEXT);
 CREATE INDEX IF NOT EXISTS adaptive_diagnostic_uid ON adaptive_diagnostic(uid,created);
 CREATE INDEX IF NOT EXISTS adaptive_diagnostic_followup ON adaptive_diagnostic(followup,updated);`)}
function signature(q){return q.question.toLowerCase().replace(/[−+-]?\d+(?:[.,]\d+)?/g,'#').replace(/\s+/g,' ').trim();}
const safe=({id,topic,question,options,difficulty,subtopic})=>({id,topic,question,options,difficulty,subtopic});
export function selectDiagnosticQuestions(c,uid){
 const prior=new Set();
 for(const row of c.rows('SELECT questions FROM adaptive_diagnostic WHERE uid=?',uid))for(const q of parse(row.questions,[]))prior.add(q.id);
 for(const row of c.rows("SELECT kind,body FROM work WHERE uid=?",uid)){
  const data=parse(row.body,{}),qs=row.kind==='homework'?data:data.questions;if(Array.isArray(qs))for(const q of qs)prior.add(q.id);
 }
 const result=[],used=new Set();
 // Interleave topics by difficulty: broad baseline first, medium second.
 // Prefer unseen IDs and different question patterns within a topic.
 for(const difficulty of ['easy','medium'])for(const topic of diagnosticTopics){
  const earlier=result.filter(q=>q.topic===topic).map(signature);
  const candidates=practiceBank.filter(q=>q.topic===topic&&q.difficulty===difficulty&&!used.has(q.id)).sort((a,b)=>Number(prior.has(a.id))-Number(prior.has(b.id))||Number(earlier.includes(signature(a)))-Number(earlier.includes(signature(b)))||a.id-b.id);
  if(!candidates.length)throw Error('Банк не содержит достаточно заданий для диагностики: '+names[topic]);
  result.push(candidates[0]);used.add(candidates[0].id);
 }
 return result.map(safe);
}
function reconcile(c,row,now){
 if(row?.status==='assigned'&&!c.rows('SELECT id FROM work WHERE id=? AND uid=?',row.id,row.uid).length){
  c.rows("UPDATE adaptive_diagnostic SET status='cancelled',updated=? WHERE id=? AND status='assigned'",now,row.id);
  return {...row,status:'cancelled',updated:now};
 }
 return row;
}
export function diagnosticView(c,uid,now=Date.now()){
 const row=reconcile(c,latest(c,uid),now);if(!row)return null;
 const questions=parse(row.questions,[]),result=parse(row.result,null);
 return {id:row.id,status:row.status,created:row.created,updated:row.updated,due:row.due,questions,topics:diagnosticTopics.map(t=>({id:t,name:names[t]})),result,followup:row.followup,weekPlan:parse(row.week_plan,null)};
}
export function prepareDiagnostic(c,m,now=Date.now(),automatic=false){
 const prev=reconcile(c,latest(c,m.uid),now);
 if(prev&&['prepared','assigned'].includes(prev.status))return diagnosticView(c,m.uid,now);
 if(prev?.status==='completed'&&parse(prev.result,{}).completed>=now-28*DAY||automatic&&prev?.status==='declined'&&prev.updated>=now-7*DAY)return diagnosticView(c,m.uid,now);
 const questions=selectDiagnosticQuestions(c,m.uid),id=crypto.randomUUID();
 c.rows("INSERT INTO adaptive_diagnostic(id,uid,status,created,updated,questions) VALUES(?,?,'prepared',?,?,?)",id,m.uid,now,now,JSON.stringify(questions));
 audit(c,'Диагностика · '+m.name+': 30 заданий подготовлены, ожидает подтверждения',now);
 return diagnosticView(c,m.uid,now);
}
export function approveDiagnostic(c,id,analyse,now=Date.now()){
 let response;
 try{c.storage.transactionSync(()=>{
  const row=c.rows('SELECT * FROM adaptive_diagnostic WHERE id=?',String(id))[0];
  if(row?.status!=='prepared'){response=json({error:'Диагностика уже обработана или обновлена.'},409);return;}
  const m=active(c,row.uid);
  if(!m){response=json({error:'Ученик больше не активен.'},409);return;}
  if(analyse(c,row.uid,now).ranked.length){
   c.rows("UPDATE adaptive_diagnostic SET status='obsolete',updated=? WHERE id=?",now,row.id);
   response=json({error:'У ученика появились результаты. Пересчитай адаптивный план.'},409);return;
  }
  const questions=parse(row.questions,[]);
  if(questions.length!==30||new Set(questions.map(q=>q.id)).size!==30||questions.some(q=>{const b=byId.get(q.id);return !b||b.question!==q.question||JSON.stringify(b.options)!==JSON.stringify(q.options)}))throw Error('Банк изменился. Отклони диагностику и подготовь новую.');
  const due=now+2*DAY;
  c.rows('INSERT INTO work(id,uid,kind,title,due,body) VALUES(?,?,?,?,?,?)',row.id,row.uid,'homework',TITLE,due,JSON.stringify(questions));
  c.rows("UPDATE adaptive_diagnostic SET status='assigned',due=?,updated=? WHERE id=?",due,now,row.id);
  notice(c,row.id+':assigned',row.uid,'Назначена входная диагностика по математике: 30 заданий. Открой «Расписание и ДЗ». Выполни самостоятельно; результаты помогут подобрать будущие уроки.',now);
  audit(c,'Диагностика · '+m.name+': назначена до '+new Date(due+18000000).toISOString().slice(0,16).replace('T',' ')+' (Алматы)',now);
  response=json({ok:true,due});
 });return response;}catch(e){return json({error:e.message},409);}
}
export function declineDiagnostic(c,id,now=Date.now()){
 const row=c.rows('SELECT * FROM adaptive_diagnostic WHERE id=?',String(id))[0];
 if(row?.status!=='prepared')return json({error:'Диагностика уже обработана.'},409);
 c.rows("UPDATE adaptive_diagnostic SET status='declined',updated=? WHERE id=?",now,row.id);
 audit(c,'Входная диагностика отклонена',now);return json({ok:true});
}
export function gradeDiagnostic(questions,answers){
 if(!Array.isArray(questions)||questions.length!==30||!Array.isArray(answers)||answers.length!==questions.length)throw Error('Ответь на все задания или выбери «Не знаю».');
 return questions.map((q,i)=>{
  const bank=byId.get(q.id),answer=answers[i];
  if(!bank||bank.question!==q.question||JSON.stringify(bank.options)!==JSON.stringify(q.options)||!Number.isInteger(answer)||answer< -1||answer>=q.options.length)throw Error('Некорректный ответ.');
  return {id:q.id,chosen:answer,correct:answer===bank.correctAnswer,expected:bank.correctAnswer,blank:answer===-1,solution:bank.solution};
 });
}
export function obsoleteDiagnostic(c,uid,now){
 c.rows("UPDATE adaptive_diagnostic SET status='obsolete',updated=? WHERE uid=? AND status='prepared'",now,uid);
}
// Called inside the existing synchronous submission transaction. The assignment
// and homework grade are already persisted. No external API latency for students.
export function markDiagnosticComplete(c,w,result,now){
 const row=c.rows("SELECT * FROM adaptive_diagnostic WHERE id=? AND uid=? AND status='assigned'",w.id,w.uid)[0];if(!row)return;
 const grouped=new Map();
 for(const f of result){const q=byId.get(f.id);if(!q)continue;const r=grouped.get(q.topic)||{topic:q.topic,name:names[q.topic],correct:0,total:0,blanks:0};r.total++;r.correct+=+f.correct;r.blanks+=Number(f.blank===true);grouped.set(q.topic,r);}
 const score={correct:result.filter(x=>x.correct).length,total:result.length,blanks:result.filter(x=>x.blank===true).length,topics:[...grouped.values()],completed:now};
 c.rows("UPDATE adaptive_diagnostic SET status='completed',result=?,updated=?,followup='queued' WHERE id=?",JSON.stringify(score),now,row.id);
 const name=active(c,row.uid)?.name||'Ученик';
 audit(c,'Диагностика · '+name+': '+score.correct+' из '+score.total+'; адаптивный план поставлен в очередь',now);
 ownerNotice(c,row.id+':result','Диагностика · '+name+': '+score.correct+' из '+score.total+'. Агент подготовит адаптивный план.',now);
}
// Follow-ups are durable and retried after interruption. A short lease prevents
// parallel cron invocations from preparing the same student's draft.
export async function runDiagnosticFollowups(c,now,prepare){
 const queued=c.rows("SELECT * FROM adaptive_diagnostic WHERE status='completed' AND (followup='queued' OR (followup='running' AND updated<?)) ORDER BY updated LIMIT 4",now-5*60000);
 for(const row of queued){
  const m=active(c,row.uid);
  if(parse(row.result,{}).completed<now-28*DAY){c.rows("UPDATE adaptive_diagnostic SET followup='attention',week_plan=?,updated=? WHERE id=?",JSON.stringify({note:'Результаты диагностики устарели. Пересчитай план по актуальным работам.'}),now,row.id);continue;}
  if(!m){c.rows("UPDATE adaptive_diagnostic SET followup='inactive',updated=? WHERE id=?",now,row.id);continue;}
  c.rows("UPDATE adaptive_diagnostic SET followup='running',updated=? WHERE id=?",now,row.id);
  try{
   // Manual diagnostic approval specifically authorizes preparing a draft;
   // weekly automation may be off. This never publishes lessons.
   const draft=await prepare(c,m,now,false);
   const summary={id:draft?.id,week:draft?.week,status:draft?.status,note:draft?.notes?.[0]||''};
   c.rows("UPDATE adaptive_diagnostic SET followup=?,week_plan=?,updated=? WHERE id=?",draft?.status==='pending'||draft?.status==='published'?'done':'attention',JSON.stringify(summary),Date.now(),row.id);
   const msg=draft?.status==='pending'?'план готов, ждёт подтверждения':draft?.status==='published'?'на неделю уже опубликован план; ничего не продублировано':'нужно внимание: '+(summary.note||'пересчитай план вручную');
   audit(c,'После диагностики · '+m.name+': '+msg,now);
   ownerNotice(c,row.id+':followup','После диагностики · '+m.name+': '+msg,now);
  }catch(e){
   c.rows("UPDATE adaptive_diagnostic SET followup='attention',week_plan=?,updated=? WHERE id=?",JSON.stringify({note:e.message}),Date.now(),row.id);
   audit(c,'После диагностики · '+m.name+': '+e.message,now);
   ownerNotice(c,row.id+':followup','После диагностики · '+m.name+': не удалось подготовить план. Пересчитай его вручную.',now);
  }
 }
}
export function linkManualFollowup(c,uid,draft,now=Date.now()){
 const row=latest(c,uid);
 if(row?.status!=='completed'||!['queued','attention'].includes(row.followup)||!draft||!['pending','published'].includes(draft.status))return;
 // Do not repeatedly link new weekly plans to a long-past diagnostic.
 if(parse(row.result,{}).completed<now-28*DAY)return;
 c.rows("UPDATE adaptive_diagnostic SET followup='done',week_plan=?,updated=? WHERE id=?",JSON.stringify({id:draft.id,week:draft.week,status:draft.status,note:''}),now,row.id);
}
