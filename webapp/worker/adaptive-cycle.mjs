// Weekly teacher-reviewed learning cycle. All actions are derived from
// server-graded evidence and the bank, never from a model's invented IDs.
import {practiceBank} from './timfy/practice_bank.mjs';
import {names} from './timfy/catalog.mjs';
import {nextWeekRange} from './study-plan.mjs';
import {almatyLocal,calendarFreeBusy,calendar} from './integrations.mjs';
import {diagnosticTopics,initDiagnostic,prepareDiagnostic,diagnosticView,approveDiagnostic,declineDiagnostic,obsoleteDiagnostic,linkManualFollowup} from './diagnostic.mjs';

const DAY=86400000, byId=new Map(practiceBank.map(q=>[q.id,q]));
const defaults={enabled:false,lessons:3,duration:60,hourFrom:14,hourTo:20,questions:5,homework:3,invite:false};
const json=(x,status=200)=>Response.json(x,{status});
const parse=(s,fallback)=>{try{return JSON.parse(s)??fallback}catch{return fallback}};
const known=t=>typeof t==='string'&&Object.hasOwn(names,t);
const safeQuestion=({id,question,options,difficulty,subtopic})=>({id,question,options,difficulty,subtopic});
const overlaps=(a,b)=>a.start<b.end&&a.end>b.start;
async function verifiedBusy(env,start,end){const busy=await calendarFreeBusy(env,start,end);if(busy.some(b=>!Number.isFinite(b.start)||!Number.isFinite(b.end)||b.end<=b.start))throw Error('Календарь вернул некорректные интервалы.');return busy;}
const slotOf=w=>({start:w.due,end:parse(w.body,{}).end||w.due+3600000});
const audit=(c,body,now)=>c.rows('INSERT INTO audit VALUES(?,?,?)',crypto.randomUUID(),now,body);
const member=(c,id)=>c.rows('SELECT uid,id,name,email FROM member WHERE id=? AND enabled=1',String(id))[0];
const enabledMember=(c,uid)=>c.rows('SELECT uid,id,name,email FROM member WHERE uid=? AND enabled=1',uid)[0];
const settingsFor=(c,uid)=>({...defaults,...parse(c.rows('SELECT config FROM adaptive_settings WHERE uid=?',uid)[0]?.config,{})});
export function initAdaptive(db){db.exec(`CREATE TABLE IF NOT EXISTS adaptive_settings(uid TEXT PRIMARY KEY,config TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS adaptive_draft(id TEXT PRIMARY KEY,uid TEXT NOT NULL,week TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL,data TEXT NOT NULL,UNIQUE(uid,week));
 CREATE TABLE IF NOT EXISTS adaptive_homework_stamp(id TEXT PRIMARY KEY,stamp INTEGER NOT NULL);`);initDiagnostic(db)}
export function validateAdaptiveSettings(s){
 if(!s||typeof s!=='object'||Array.isArray(s)||typeof s.enabled!=='boolean'||typeof s.invite!=='boolean')return null;
 const fields={lessons:[1,6],duration:[30,120],hourFrom:[7,22],hourTo:[8,23],questions:[1,10],homework:[0,10]};
 const out={enabled:s.enabled,invite:s.invite};
 for(const [k,[lo,hi]] of Object.entries(fields)){if(!Number.isInteger(s[k])||s[k]<lo||s[k]>hi)return null;out[k]=s[k];}
 if(out.duration%15||out.hourTo<=out.hourFrom||60*(out.hourTo-out.hourFrom)<out.duration)return null;
 return out;
}
// One observation per graded question where reviews exist. Legacy rows carry
// aggregate score or mistake counts only; never infer a denominator for exam topics.
export function analyseAdaptive(c,uid,now,lookback=28*DAY){
 const stats=new Map(),periods=[{earned:0,total:0},{earned:0,total:0}];let attempts=0,homework=0,legacy=0;
 const used=new Set(),from=now-lookback;
 function add(t,score,max,blank,stamp,unknown=false){
  if(!known(t)||!Number.isFinite(score)||!Number.isFinite(max)||score<0||score>max||max<1)return;
  const v=stats.get(t)||{topic:t,earned:0,total:0,errors:0,blanks:0,unknown:0};
  if(unknown){v.unknown+=max;}else{
   v.earned+=score;v.total+=max;if(blank)v.blanks+=max;else if(score<max)v.errors+=max-score;
   const p=periods[stamp>=now-14*DAY?0:1];p.earned+=score;p.total+=max;
  }
  stats.set(t,v);
 }
 for(const row of c.rows('SELECT stamp,data,review FROM attempt WHERE uid=? AND stamp>=? AND stamp<=? ORDER BY stamp DESC LIMIT 20',uid,from,now)){
  const r=parse(row.data,{}),rev=parse(row.review,null);attempts++;
  if(Array.isArray(rev?.feedback)&&rev.feedback.length&&Array.isArray(rev.answers)){
   rev.feedback.forEach((f,i)=>{const a=rev.answers[i];const blank=Array.isArray(a)&&(!a.length||a.every(n=>n===-1));add(f.topic,f.score,f.max,blank,row.stamp);
    const item=rev.items?.[i];if(item){const q=practiceBank.find(q=>q.topic===item.topic&&q.question===item.question);if(q)used.add(q.id)}});
  }else if(Array.isArray(rev?.adaptive)&&rev.adaptive.length){
   rev.adaptive.forEach(f=>{const q=byId.get(f.id);if(q&&typeof f.correct==='boolean'){used.add(q.id);add(q.topic,+f.correct,1,false,row.stamp)}});
  }else{
   legacy++;
   if(known(r.topic)&&Number.isFinite(r.score)&&Number.isFinite(r.total)){
    const blank=Math.min(Math.max(0,r.total-r.score),Array.isArray(r.blanks)?r.blanks.length:0);
    if(r.total-blank>0)add(r.topic,r.score,r.total-blank,false,row.stamp);
    if(blank)add(r.topic,0,blank,true,row.stamp);
    for(const id of r.errors||[])if(byId.has(id))used.add(id);
   }else if(Array.isArray(r.errors)){for(const t of r.errors){const topic=known(t)?t:byId.get(t)?.topic;if(topic)add(topic,0,1,false,row.stamp,true)}}
  }
 }
 for(const row of c.rows(`SELECT w.due,g.result,s.stamp FROM work w JOIN homework_grade g ON g.id=w.id LEFT JOIN adaptive_homework_stamp s ON s.id=w.id WHERE w.uid=? AND w.kind='homework' AND w.done=1 AND COALESCE(s.stamp,w.due)>=? AND COALESCE(s.stamp,w.due)<=? ORDER BY COALESCE(s.stamp,w.due) DESC LIMIT 30`,uid,from,now)){
  const results=parse(row.result,[]);if(!Array.isArray(results))continue;homework++;if(!row.stamp)legacy++;
  for(const f of results){const q=byId.get(f.id);if(q&&typeof f.correct==='boolean'){used.add(q.id);add(q.topic,+f.correct,1,f.blank===true,row.stamp??row.due)}}
 }
 // Priority is observed lost points and blanks, adjusted for small samples.
 const ranked=[...stats.values()].map(v=>({...v,name:names[v.topic],accuracy:v.total?Math.round(100*v.earned/v.total):null,priority:(v.errors+v.blanks+v.unknown)/Math.max(4,v.total+v.unknown)}))
  .sort((a,b)=>b.priority-a.priority||b.errors-a.errors||b.total-a.total||((diagnosticTopics.indexOf(a.topic)+1||99)-(diagnosticTopics.indexOf(b.topic)+1||99))||a.topic.localeCompare(b.topic));
 return {ranked,attempts,homework,legacy,periods,used:[...used],from,at:now};
}
const signature=q=>q.question.toLowerCase().replace(/[−+-]?\d+(?:[.,]\d+)?/g,'#').replace(/\s+/g,' ').trim();
function level(v){return v.accuracy===null||v.accuracy<50?'easy':v.accuracy<80?'medium':'hard';}
const order={easy:['easy','medium','hard'],medium:['medium','easy','hard'],hard:['hard','medium','easy']};
function choose(pool,n,v,seen,used,prior,shapes){
 const selected=[];
 while(selected.length<n){
  const ranked=pool.filter(q=>!used.has(q.id)).sort((a,b)=>
    Number(prior.has(a.id))-Number(prior.has(b.id))||
    Number(seen.has(a.id))-Number(seen.has(b.id))||
    Number(shapes.has(signature(a)))-Number(shapes.has(signature(b)))||
    order[level(v)].indexOf(a.difficulty)-order[level(v)].indexOf(b.difficulty)||a.id-b.id);
  if(!ranked.length)break;
  const q=ranked[0];selected.push(q);used.add(q.id);shapes.add(signature(q));
 }
 return selected;
}
function bankHistory(c,uid,from,to){
 const seen=new Set(),used=new Set();
 for(const w of c.rows('SELECT kind,body,due FROM work WHERE uid=?',uid)){
  const meta=parse(w.body,{}),qs=w.kind==='homework'?meta:meta.questions;
  if(!Array.isArray(qs))continue;
  for(const q of qs){seen.add(q.id);if(w.due>=from&&w.due<to)used.add(q.id)}
 }
 return {seen,used};
}
export function buildAdaptiveMaterials(c,uid,analysis,slots,settings,from,to){
 const ranked=analysis.ranked,weak=ranked.filter(x=>x.priority>0),candidates=weak.length?weak:ranked;
 if(!candidates.length)return {actions:[],notes:['Нет данных для выбора темы. Попроси ученика пройти пробник или тренировку.']};
 const {seen:prior,used}=bankHistory(c,uid,from,to),seen=new Set(analysis.used),shapes=new Set(),actions=[],notes=[],topics=[];
 const pool=t=>practiceBank.filter(q=>q.topic===t);
 const available=()=>practiceBank.filter(q=>ranked.some(v=>v.topic===q.topic)&&!used.has(q.id)).length;
 const reserve=Math.min(settings.homework,Math.max(0,available()-slots.length));
 if(available()<slots.length)return {actions:[],notes:['Недостаточно разных заданий даже для одного на каждый урок. Уменьши число уроков или расширь банк.']};
 const selectTopic=i=>Array.from({length:candidates.length},(_,j)=>candidates[(i+j)%candidates.length]).find(v=>pool(v.topic).some(q=>!used.has(q.id)))||ranked.find(v=>pool(v.topic).some(q=>!used.has(q.id)));
 for(let i=0;i<slots.length;i++){
  const v=selectTopic(i);if(!v){notes.push('Не хватило разных заданий для всех уроков. Уменьши количество занятий или расширь банк.');return {actions:[],notes};}
  const target=Math.max(1,Math.min(settings.questions,Math.floor((available()-reserve)/(slots.length-i))));
  const qs=choose(pool(v.topic),target,v,seen,used,prior,shapes);
  if(qs.length<settings.questions)notes.push(names[v.topic]+': доступно '+qs.length+' из '+settings.questions+' разных заданий.');
  if(weak.length&&!weak.includes(v))notes.push('Добавлено закрепление уже изученной темы: '+v.name+'.');
  const q=qs.map(safeQuestion),title=v.name+' — адаптивное занятие '+(i+1);
  const agenda=(v.priority>0?'Разобрать причины потери баллов по теме. ':'Закрепить изученный материал. ')+'Повторить правила, разобрать пример, решить '+q.length+' заданий и проверить ошибки.';
  const {start:due,end}=slots[i];topics.push(v);
  actions.push({tool:'lesson',uid,title,due,end,invite:settings.invite,topic:v.topic,questions:q,agenda,body:JSON.stringify({end,invite:settings.invite,questions:q,agenda,adaptive:true})});
 }
 if(settings.homework&&actions.length){
  const qs=[],targets=[...new Map(topics.map(v=>[v.topic,v])).values()];
  for(let i=0;i<settings.homework;i++){
   const v=Array.from({length:targets.length},(_,j)=>targets[(i+j)%targets.length]).find(t=>pool(t.topic).some(q=>!used.has(q.id)));
   if(!v)break;
   qs.push(...choose(pool(v.topic),1,v,seen,used,prior,shapes));
  }
  if(qs.length<settings.homework)notes.push('ДЗ: '+qs.length+' из '+settings.homework+' новых для этой недели заданий; повторов в плане нет.');
  if(qs.length){const q=qs.map(safeQuestion);actions.push({tool:'homework',uid,title:'Адаптивное ДЗ — закрепление недели',due:to-60000,questions:q,body:JSON.stringify(q)});}
 }
 const reused=actions.flatMap(a=>a.questions).filter(q=>prior.has(q.id)||seen.has(q.id)).length;
 if(reused)notes.push('Включено '+reused+' заданий, которые ранее уже встречались ученику, для повторной проверки. Внутри новой недели задания не дублируются.');
 return {actions,notes};
}
function range(now){const week=nextWeekRange(now);return {...week,start:almatyLocal(week.from+'T00:00:00'),end:almatyLocal(week.to+'T00:00:00')+DAY};}
function localBusy(c){return c.rows("SELECT due,body FROM work WHERE kind='lesson'").map(slotOf);}
function pendingBusy(c,uid,week){return c.rows("SELECT uid,data FROM adaptive_draft WHERE week=? AND uid<>? AND status='pending'",week,uid).flatMap(r=>
 (parse(r.data,{}).actions||[]).filter(a=>a.tool==='lesson').map(a=>({start:a.due,end:a.end})));
}
function findSlots(busy,from,to,count,settings,now,daysTaken){
 const out=[],length=settings.duration*60000;
 for(let day=from;day<to&&out.length<count;day+=DAY){
  if(daysTaken.has(day))continue;
  for(let start=day+settings.hourFrom*3600000;start+length<=day+settings.hourTo*3600000;start+=1800000){
   const x={start,end:start+length};if(start<now||busy.some(b=>overlaps(x,b)))continue;out.push(x);busy.push(x);break;
  }
 }
 return out;
}
const publicDraft=(r)=>{
 if(!r)return null;
 const data=parse(r.data,{});
 return {id:r.id,week:r.week,status:r.status,created:r.created,updated:r.updated,...data,actions:(data.actions||[]).map(({uid,body,...a})=>a)};
};
function alreadyHandled(r,automatic,now){
 if(!r)return false;
 if(['published','publishing'].includes(r.status))return true;
 if(!automatic)return false;
 // A manual draft made earlier in the week is refreshed once at Sunday 20:00.
 // Already declined drafts and drafts produced in this Sunday's window are left alone.
 const boundary=Math.floor((now+18000000)/DAY)*DAY-18000000+20*3600000;
 return r.status==='declined'||r.created>=boundary;
}
export function adaptiveView(c){
 return c.rows('SELECT uid,id,name FROM member WHERE enabled=1 ORDER BY name').map(s=>({id:s.id,name:s.name,settings:settingsFor(c,s.uid),diagnostic:diagnosticView(c,s.uid),draft:publicDraft(c.rows('SELECT * FROM adaptive_draft WHERE uid=? ORDER BY week DESC LIMIT 1',s.uid)[0])}));
}
function saveDraft(c,m,w,status,data,now,automatic=false){
 const id=crypto.randomUUID();
 c.rows('INSERT INTO adaptive_draft(id,uid,week,status,created,updated,data) VALUES(?,?,?,?,?,?,?) ON CONFLICT(uid,week) DO UPDATE SET id=excluded.id,status=excluded.status,created=excluded.created,updated=excluded.updated,data=excluded.data',id,m.uid,w.from,status,now,now,JSON.stringify(data));
 const message='Адаптивный план · '+m.name+': '+(status==='pending'?'подготовлен на '+w.from+' — '+w.to+', ожидает подтверждения':data.notes[0]);
 audit(c,message,now);
 if(automatic){const owner=c.rows('SELECT uid FROM owner WHERE k=1')[0]?.uid;if(owner)c.rows('INSERT OR IGNORE INTO notices VALUES(?,?,?,?)','adaptive:'+m.uid+':'+w.from,owner,message,now);}
 return publicDraft(c.rows('SELECT * FROM adaptive_draft WHERE id=?',id)[0]);
}
export async function prepareAdaptive(c,m,now=Date.now(),automatic=false){
 const w=range(now),settings=settingsFor(c,m.uid);
 let existing=c.rows('SELECT * FROM adaptive_draft WHERE uid=? AND week=?',m.uid,w.from)[0];
 if(alreadyHandled(existing,automatic,now))return publicDraft(existing);
 const analysis=analyseAdaptive(c,m.uid,now),{used:observedIds,...publicAnalysis}=analysis,base={from:w.from,to:w.to,analysis:publicAnalysis,actions:[],notes:[]};
 if(!analysis.ranked.length){
  const diagnostic=prepareDiagnostic(c,m,now,automatic);
  const note=diagnostic?.status==='prepared'?'Нет результатов за последние 28 дней. Агент подготовил входную диагностику — проверь и назначь её.':diagnostic?.status==='assigned'?'Диагностика уже назначена. Агент ждёт ответы ученика и затем подготовит план.':diagnostic?.status==='declined'?'Диагностика отклонена. При необходимости подготовь новый план вручную.':'Нет достаточных результатов за последние 28 дней. Проверь диагностику.';
  return saveDraft(c,m,w,'blocked',{...base,notes:[note]},now,automatic);
 }
 obsoleteDiagnostic(c,m.uid,now);
 const current=()=>c.rows("SELECT * FROM work WHERE uid=? AND kind='lesson' AND due>=? AND due<?",m.uid,w.start,w.end);
 let count=Math.max(0,settings.lessons-current().length);
 if(!count)return saveDraft(c,m,w,'blocked',{...base,notes:['На неделю уже назначено достаточное количество уроков. Агент ничего не дублирует.']},now,automatic);
 let external;
 try{external=await verifiedBusy(c.env,w.start,w.end)}
 catch(e){
  existing=c.rows('SELECT * FROM adaptive_draft WHERE uid=? AND week=?',m.uid,w.from)[0];
  if(alreadyHandled(existing,automatic,now))return publicDraft(existing);
  return saveDraft(c,m,w,'blocked',{...base,notes:['Не удалось проверить Google Calendar: '+e.message]},now,automatic);
 }
 // Re-read after the network call: another request may have prepared/confirmed.
 existing=c.rows('SELECT * FROM adaptive_draft WHERE uid=? AND week=?',m.uid,w.from)[0];
 if(alreadyHandled(existing,automatic,now))return publicDraft(existing);
 if(!enabledMember(c,m.uid))throw Error('Ученик отключён.');
 const existingLessons=current();count=Math.max(0,settings.lessons-existingLessons.length);
 if(!count)return saveDraft(c,m,w,'blocked',{...base,notes:['На неделю уже назначено достаточное количество уроков.']},now,automatic);
 const days=new Set(existingLessons.map(x=>Math.floor((x.due+18000000)/DAY)*DAY-18000000));
 const busy=[...external,...localBusy(c),...pendingBusy(c,m.uid,w.from)];
 const slots=findSlots(busy,w.start,w.end,count,settings,now,days);
 if(slots.length!==count)return saveDraft(c,m,w,'blocked',{...base,notes:['Свободных дней/окон: '+slots.length+' из '+count+'. Измени параметры или освободи время; ничего не назначено.']},now,automatic);
 const prepared=buildAdaptiveMaterials(c,m.uid,analysis,slots,settings,w.start,w.end);
 const notes=prepared.notes;
 if(existingLessons.length)notes.unshift('Уже опубликовано '+existingLessons.length+' уроков; добавлено только необходимое количество.');
 if(!analysis.ranked.some(x=>x.priority>0))notes.unshift('В доступных результатах нет потерь баллов. План направлен на закрепление, а не на устранение выдуманных ошибок.');
 return saveDraft(c,m,w,prepared.actions.length?'pending':'blocked',{...base,actions:prepared.actions,notes},now,automatic);
}
export async function runAdaptiveTick(c,now){
 const local=new Date(now+18000000);
 if(local.getUTCDay()!==0||local.getUTCHours()<20)return;
 const w=range(now);
 const students=c.rows('SELECT m.uid,m.id,m.name,m.email,s.config FROM adaptive_settings s JOIN member m ON m.uid=s.uid WHERE m.enabled=1 ORDER BY m.created,m.uid');
 // Bound network work each cron tick; subsequent ticks pick up remaining students.
 let n=0;
 for(const m of students){
  if(!parse(m.config,{}).enabled||alreadyHandled(c.rows('SELECT * FROM adaptive_draft WHERE uid=? AND week=?',m.uid,w.from)[0],true,now))continue;
  if(n++>=4)break;
  try{await prepareAdaptive(c,m,now,true)}catch(e){audit(c,'Адаптивный план · '+m.name+': '+e.message,now);}
 }
}
export async function approveAdaptive(c,id,now=Date.now()){
 const row=c.rows('SELECT * FROM adaptive_draft WHERE id=?',String(id))[0];
 if(!row||row.status!=='pending')return json({error:'План уже обработан или обновлён.'},409);
 const m=enabledMember(c,row.uid);if(!m)return json({error:'Ученик больше не активен.'},409);
 const data=parse(row.data,{}),actions=data.actions||[],lessons=actions.filter(a=>a.tool==='lesson');
 if(!lessons.length||actions.some(a=>a.due<=now))return json({error:'Время плана уже прошло. Подготовь новый план.'},409);
 let external;
 try{external=await verifiedBusy(c.env,Math.min(...lessons.map(a=>a.due)),Math.max(...lessons.map(a=>a.end)))}
 catch(e){return json({error:'Календарь не проверен: '+e.message},503);}
 let saved;
 try{
  c.storage.transactionSync(()=>{
   const latest=c.rows('SELECT status FROM adaptive_draft WHERE id=?',row.id)[0];if(latest?.status!=='pending'||!enabledMember(c,row.uid))throw Error('План изменился или ученик отключён.');
   const start=almatyLocal(data.from+'T00:00:00'),end=almatyLocal(data.to+'T00:00:00')+DAY;
   const existingCount=c.rows("SELECT COUNT(*) AS n FROM work WHERE uid=? AND kind='lesson' AND due>=? AND due<?",row.uid,start,end)[0].n;
   if(existingCount+lessons.length>settingsFor(c,row.uid).lessons)throw Error('Количество уроков изменилось. Пересчитай план.');
   const busy=[...external,...localBusy(c)];
   for(const a of lessons){const x={start:a.due,end:a.end};if(x.start<=Date.now()||busy.some(b=>overlaps(b,x)))throw Error('Одно из окон занято или прошло. Пересчитай план.');busy.push(x);}
   saved=actions.map(a=>({...a,id:crypto.randomUUID()}));
   for(const a of saved)c.rows('INSERT INTO work(id,uid,kind,title,due,body) VALUES(?,?,?,?,?,?)',a.id,row.uid,a.tool,a.title,a.due,a.body);
   // Commit all local actions once, before external Calendar writes. No retry of
   // an ambiguous external write: show status so teacher can inspect manually.
   c.rows("UPDATE adaptive_draft SET status='published',updated=?,data=? WHERE id=?",now,JSON.stringify({...data,published:saved.map(a=>({id:a.id,tool:a.tool,title:a.title,calendar:a.tool==='lesson'?'pending':null}))}),row.id);
   audit(c,'Адаптивный план · '+m.name+': опубликовано '+saved.length+' действий в Timfy',now);
  });
 }catch(e){return json({error:e.message},409);}
 const published=saved.map(a=>({id:a.id,tool:a.tool,title:a.title,calendar:a.tool==='lesson'?'pending':null}));
 for(let i=0;i<saved.length;i++){
  const a=saved[i];if(a.tool!=='lesson')continue;
  try{
   if(a.invite&&!m.email)throw Error('У ученика нет email');
   const event=await calendar(c.env,a,a.invite?m.email:null);
   c.rows('UPDATE work SET body=? WHERE id=?',JSON.stringify({...parse(a.body,{}),link:event.htmlLink}),a.id);
   published[i].calendar='created';
  }catch(e){published[i].calendar='error';published[i].error=e.message;audit(c,'Календарь · '+m.name+': '+e.message,Date.now());}
  c.rows('UPDATE adaptive_draft SET data=?,updated=? WHERE id=?',JSON.stringify({...data,published}),Date.now(),row.id);
 }
 return json({ok:true,count:saved.length,published});
}
export async function adaptiveRoute(c,d){
 try{
  if(d.action==='adaptive_settings'){
   const m=member(c,d.id),s=validateAdaptiveSettings(d.settings);if(!m||!s)return json({error:'Проверь параметры и ученика.'},400);
   c.rows('INSERT INTO adaptive_settings(uid,config) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET config=excluded.config',m.uid,JSON.stringify(s));
   return json({ok:true});
  }
  if(d.action==='adaptive_prepare'){const m=member(c,d.id);if(!m)return json({error:'Ученик не найден.'},404);const draft=await prepareAdaptive(c,m);linkManualFollowup(c,m.uid,draft);return json({draft});}
  if(d.action==='adaptive_confirm')return approveAdaptive(c,d.id);
  if(d.action==='adaptive_diagnostic_confirm')return approveDiagnostic(c,d.id,analyseAdaptive);
  if(d.action==='adaptive_diagnostic_decline')return declineDiagnostic(c,d.id);
  if(d.action==='adaptive_decline'){
   const r=c.rows("SELECT * FROM adaptive_draft WHERE id=? AND status IN ('pending','blocked')",String(d.id))[0];if(!r)return json({error:'План уже обработан.'},409);
   c.rows("UPDATE adaptive_draft SET status='declined',updated=? WHERE id=?",Date.now(),r.id);
   return json({ok:true});
  }
 }catch(e){return json({error:e.message},503)}
 return json({error:'Неизвестное действие'},400);
}
