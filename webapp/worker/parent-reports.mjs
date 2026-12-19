// Private teacher dashboard for weekly guardian reports. No implicit attendance
// and no communication without an explicitly saved guardian consent.
import {analyseAdaptive} from './adaptive-cycle.mjs';
import {normalizePhone,renderReport,safeParam,whatsappDraftLink} from './whatsapp.mjs';
const DAY=86400000,OFFSET=18000000;
const json=(x,status=200)=>Response.json(x,{status});
const parse=(s,fallback)=>{try{return JSON.parse(s)??fallback}catch{return fallback}};
const dateKey=t=>new Date(t+OFFSET).toISOString().slice(0,10);
const dayLabel=t=>dateKey(t).split('-').reverse().join('.');
const mask=p=>p?'···'+p.slice(-4):'';
const active=(c,id)=>c.rows('SELECT uid,id,name FROM member WHERE id=? AND enabled=1',String(id))[0];
const activeUid=(c,uid)=>c.rows('SELECT uid,id,name FROM member WHERE uid=? AND enabled=1',uid)[0];
const contact=(c,uid)=>c.rows('SELECT * FROM parent_contact WHERE uid=?',uid)[0]||{phone:'',consent:0,enabled:0,consent_at:null};
const audit=(c,body,now)=>c.rows('INSERT INTO audit VALUES(?,?,?)',crypto.randomUUID(),now,body);
export function initParentReports(db){db.exec(`CREATE TABLE IF NOT EXISTS parent_contact(uid TEXT PRIMARY KEY,phone TEXT NOT NULL,consent INTEGER NOT NULL,enabled INTEGER NOT NULL,consent_at INTEGER,updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS lesson_attendance(work_id TEXT PRIMARY KEY,status TEXT NOT NULL,marked INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS parent_report_log(uid TEXT NOT NULL,key TEXT NOT NULL,status TEXT NOT NULL,stamp INTEGER NOT NULL,masked_phone TEXT NOT NULL,detail TEXT NOT NULL,message_id TEXT,period TEXT NOT NULL,PRIMARY KEY(uid,key));
 CREATE TABLE IF NOT EXISTS parent_report_preview(id TEXT PRIMARY KEY,uid TEXT NOT NULL,phone TEXT NOT NULL,consent_at INTEGER,key TEXT NOT NULL,period TEXT NOT NULL,params TEXT NOT NULL,expires INTEGER NOT NULL);`)}
export function reportRange(now,mode='previous'){
 const local=new Date(now+OFFSET),days=(local.getUTCDay()+6)%7;
 const monday=Math.floor((now+OFFSET)/DAY)*DAY-OFFSET-days*DAY;
 const previous=mode==='previous',start=previous?monday-7*DAY:monday,end=previous?monday:now;
 const display=dayLabel(start)+' — '+dayLabel(Math.max(start,end-1))+(previous?'':' (до '+new Date(now+OFFSET).toISOString().slice(11,16)+')');
 return {start,end,display,key:(previous?'weekly:':'manual:')+dateKey(start),mode};
}
export function buildParentReport(c,m,range){
 const {start,end}=range;
 const lessonRows=c.rows("SELECT w.due,w.body,a.status FROM work w LEFT JOIN lesson_attendance a ON a.work_id=w.id WHERE w.uid=? AND w.kind='lesson' AND w.due>=? AND w.due<?",m.uid,start,end);
 const attendance={present:0,absent:0,cancelled:0,unknown:0};
 for(const w of lessonRows){
  if((parse(w.body,{}).end||w.due+3600000)>end)continue;
  attendance[Object.hasOwn(attendance,w.status)?w.status:'unknown']++;
 }
 const lessonCount=Object.values(attendance).reduce((a,b)=>a+b,0);
 const lessonText=lessonCount?'посещено '+attendance.present+', отсутствовал(а) '+attendance.absent+', не состоялось '+attendance.cancelled+', не отмечено '+attendance.unknown:'нет завершившихся по расписанию занятий';
 const deadlines=c.rows(`SELECT w.done,w.due,w.id,g.result,s.stamp FROM work w LEFT JOIN homework_grade g ON g.id=w.id LEFT JOIN adaptive_homework_stamp s ON s.id=w.id WHERE w.uid=? AND w.kind='homework' AND w.due>=? AND w.due<?`,m.uid,start,end);
 const homework={total:deadlines.length,onTime:0,late:0,notSubmitted:0,unknown:0};
 for(const w of deadlines){
  if(!w.done){homework.notSubmitted++;continue;}
  if(!w.stamp){homework.unknown++;continue;}
  if(w.stamp>=end){homework.notSubmitted++;continue;}
  if(w.stamp<=w.due)homework.onTime++;else homework.late++;
 }
 const hwText=homework.total?'к сроку '+homework.onTime+' из '+homework.total+', позже '+homework.late+', не сдано к концу '+homework.notSubmitted+(homework.unknown?', дата неизвестна '+homework.unknown:''):'нет заданий со сроком в этот период';
 const attempts=c.rows('SELECT data FROM attempt WHERE uid=? AND stamp>=? AND stamp<? ORDER BY stamp DESC LIMIT 20',m.uid,start,end).map(x=>parse(x.data,{})).filter(x=>Number.isFinite(x.score)&&Number.isFinite(x.total)&&x.total>0&&x.score>=0&&x.score<=x.total);
 const test={count:attempts.length,score:attempts.reduce((a,b)=>a+b.score,0),total:attempts.reduce((a,b)=>a+b.total,0)};
 const diagnostics=c.rows(`SELECT d.result FROM adaptive_diagnostic d JOIN adaptive_homework_stamp s ON s.id=d.id WHERE d.uid=? AND d.status='completed' AND s.stamp>=? AND s.stamp<? ORDER BY s.stamp DESC LIMIT 1`,m.uid,start,end);
 const diag=parse(diagnostics[0]?.result,null);
 let testText=test.count?'доступных работ '+test.count+', суммарно '+test.score+'/'+test.total+' баллов':'нет пробников и тренировок';
 if(diag&&Number.isFinite(diag.correct)&&Number.isFinite(diag.total))testText+='; диагностика '+diag.correct+'/'+diag.total;
 const evidence=analyseAdaptive(c,m.uid,Math.max(start,end-1),Math.max(0,end-1-start));
 const weak=evidence.ranked.filter(v=>v.priority>0).slice(0,3),weakText=weak.length?weak.map(v=>v.name).join(', '):evidence.ranked.length?'явных потерь баллов в доступных работах нет':'недостаточно результатов';
 const recommendation=weak.length?'Повторить '+weak.slice(0,2).map(v=>v.name.toLowerCase()).join(', ')+' и выполнить задания на закрепление':evidence.ranked.length?'Закрепить изученные темы и проверить знания новыми заданиями':'Пройти короткую диагностику или тематическую тренировку';
 const params=[safeParam(m.name,50),safeParam(range.display,45),safeParam(lessonText,105),safeParam(hwText,115),safeParam(testText,115),safeParam(weakText,110),safeParam(recommendation,125)];
 return {period:range.display,params,text:renderReport(params),attendance,homework,test,diagnostic:diag?{correct:diag.correct,total:diag.total}:null,weak:weak.map(v=>v.name)};
}
export function parentView(c){
 return {mode:'manual',students:c.rows('SELECT uid,id,name FROM member WHERE enabled=1 ORDER BY name').map(m=>{
  const p=contact(c,m.uid),logs=c.rows('SELECT status,stamp,masked_phone,detail,period,key FROM parent_report_log WHERE uid=? ORDER BY stamp DESC LIMIT 4',m.uid);
  return {id:m.id,name:m.name,phone:p.phone,consent:!!p.consent,enabled:false,consentAt:p.consent_at,logs};
 })};
}
export function setAttendance(c,id,mode,now=Date.now()){
 if(!['present','absent','cancelled','unknown'].includes(mode))return json({error:'Неизвестный статус посещения.'},400);
 const w=c.rows("SELECT due,body,title FROM work WHERE id=? AND kind='lesson'",String(id))[0];
 if(!w)return json({error:'Урок не найден.'},404);
 if((parse(w.body,{}).end||w.due+3600000)>now)return json({error:'Отметить посещение можно после окончания урока.'},409);
 if(mode==='unknown')c.rows('DELETE FROM lesson_attendance WHERE work_id=?',String(id));
 else c.rows('INSERT INTO lesson_attendance(work_id,status,marked) VALUES(?,?,?) ON CONFLICT(work_id) DO UPDATE SET status=excluded.status,marked=excluded.marked',String(id),mode,now);
 return json({ok:true});
}
function saveContact(c,id,settings,now){
 const m=active(c,id);if(!m)return json({error:'Ученик не найден.'},404);
 if(!settings||typeof settings.consent!=='boolean'||typeof settings.phone!=='string')return json({error:'Проверь настройки.'},400);
 const raw=settings.phone.trim(),phone=raw?normalizePhone(raw):'';
 if(raw&&!phone)return json({error:'Укажи номер с кодом страны, например +77001234567.'},400);
 if(settings.consent&&!phone)return json({error:'Для отправки нужен номер и подтверждённое согласие родителя.'},400);
 const old=contact(c,m.uid),consentAt=settings.consent?(old.phone===phone&&old.consent?old.consent_at:now):null;
 c.rows('INSERT INTO parent_contact(uid,phone,consent,enabled,consent_at,updated) VALUES(?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET phone=excluded.phone,consent=excluded.consent,enabled=excluded.enabled,consent_at=excluded.consent_at,updated=excluded.updated',m.uid,phone,+settings.consent,0,consentAt,now);
 if(old.phone!==phone||!!old.consent!==settings.consent)c.rows('DELETE FROM parent_report_preview WHERE uid=?',m.uid);
 return json({ok:true});
}
function preview(c,id,mode,now){
 const m=active(c,id);if(!m)return json({error:'Ученик не найден.'},404);
 if(!['previous','current'].includes(mode))return json({error:'Выбери период.'},400);
 const range=reportRange(now,mode),r=buildParentReport(c,m,range),p=contact(c,m.uid);
 c.rows('DELETE FROM parent_report_preview WHERE expires<=?',now);
 const allowed=!!(normalizePhone(p.phone)&&p.consent),token=allowed?crypto.randomUUID():null;
 const logKey='whatsapp-manual:'+range.key;
 if(allowed)c.rows('INSERT INTO parent_report_preview(id,uid,phone,consent_at,key,period,params,expires) VALUES(?,?,?,?,?,?,?,?)',token,m.uid,p.phone,p.consent_at,logKey,range.display,JSON.stringify(r.params),now+60*60000);
 const old=c.rows('SELECT status,detail,stamp FROM parent_report_log WHERE uid=? AND key IN (?,?) ORDER BY stamp DESC LIMIT 1',m.uid,logKey,range.key)[0];
 // The link only opens a WhatsApp draft. It sends no message by itself.
 return json({report:r,token,manualUrl:allowed?whatsappDraftLink(p.phone,r.text):null,previousSend:old||null,recipient:allowed?p.phone:mask(p.phone)});
}
function markManualSent(c,token,now){
 let error='Предпросмотр устарел. Подготовь отчёт заново.',ok=false;
 c.storage.transactionSync(()=>{
  const row=c.rows('SELECT * FROM parent_report_preview WHERE id=? AND expires>?',String(token),now)[0];
  if(!row||!row.key.startsWith('whatsapp-manual:'))return;
  const m=activeUid(c,row.uid),p=contact(c,row.uid);
  if(!m||!p.consent||p.phone!==row.phone||p.consent_at!==row.consent_at){error='Номер или согласие изменились. Подготовь новый отчёт.';return;}
  const detail='Преподаватель отметил, что отправил отчёт вручную. Доставка не проверялась.';
  c.rows('INSERT INTO parent_report_log(uid,key,status,stamp,masked_phone,detail,period) VALUES(?,?,?,?,?,?,?) ON CONFLICT(uid,key) DO UPDATE SET status=excluded.status,stamp=excluded.stamp,masked_phone=excluded.masked_phone,detail=excluded.detail,message_id=NULL,period=excluded.period',row.uid,row.key,'manual_confirmed',now,mask(row.phone),detail,row.period);
  c.rows('DELETE FROM parent_report_preview WHERE id=?',row.id);
  audit(c,'WhatsApp · '+m.name+' · '+mask(row.phone)+': отправка отмечена преподавателем',now);ok=true;
 });
 return ok?json({ok:true,status:'manual_confirmed',detail:'Отмечено преподавателем. Доставка не проверялась.'}):json({error},409);
}
export async function parentRoute(c,d){
 const now=Date.now();
 try{
  if(d.action==='parent_settings')return saveContact(c,d.id,d.settings,now);
  if(d.action==='parent_attendance')return setAttendance(c,d.id,d.mode,now);
  if(d.action==='parent_preview')return preview(c,d.id,d.mode,now);
  if(d.action==='parent_mark_sent')return markManualSent(c,d.id,now);
  if(['parent_send','parent_check','parent_test'].includes(d.action))return json({error:'В этой версии используется ручная отправка через WhatsApp, без Business API.'},409);
 }catch(e){return json({error:e.message},503);}
 return json({error:'Неизвестное действие.'},400);
}

// Explicit admin command only. Reserve before network I/O to avoid duplicate sends.
export async function sendParentReports(c,mode='current'){
 const e=c.env, now=Date.now(), range=reportRange(now,mode), results=[];
 if(!e.WHATSAPP_TOKEN||!/^\d+$/.test(e.WHATSAPP_PHONE_NUMBER_ID||'')||!e.WHATSAPP_TEMPLATE||!/^v\d+\.\d+$/.test(e.WHATSAPP_GRAPH_VERSION||''))return {message:'WhatsApp API не настроен. Проверь секреты и утверждённый шаблон Meta.',actions:[]};
 for(const m of c.rows('SELECT uid,id,name FROM member WHERE enabled=1 ORDER BY name')){
  const p=contact(c,m.uid), key='whatsapp-api:'+range.key;
  if(!p.consent||!normalizePhone(p.phone)){results.push(m.name+': пропущен — нет номера или согласия');continue;}
  const report=buildParentReport(c,m,range);let reserved=false;
  c.storage.transactionSync(()=>{
   const fresh=contact(c,m.uid);if(!fresh.consent||fresh.phone!==p.phone||fresh.consent_at!==p.consent_at||!activeUid(c,m.uid))return;
   if(c.rows('SELECT status FROM parent_report_log WHERE uid=? AND key IN (?,?,?)',m.uid,key,'whatsapp-manual:'+range.key,range.key).length)return;
   c.rows('INSERT INTO parent_report_log(uid,key,status,stamp,masked_phone,detail,period) VALUES(?,?,?,?,?,?,?)',m.uid,key,'pending',now,mask(p.phone),'Запрос зарезервирован',range.display);reserved=true;
  });
  if(!reserved){results.push(m.name+': пропущен — уже обработан или изменилось согласие');continue;}
  let status='unknown',detail='Ответ API не подтверждён; проверь Meta перед повтором',mid=null;
  try{
   const r=await fetch('https://graph.facebook.com/'+e.WHATSAPP_GRAPH_VERSION+'/'+e.WHATSAPP_PHONE_NUMBER_ID+'/messages',{method:'POST',headers:{Authorization:'Bearer '+e.WHATSAPP_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',to:p.phone.slice(1),type:'template',template:{name:e.WHATSAPP_TEMPLATE,language:{code:e.WHATSAPP_LANGUAGE||'ru'},components:[{type:'body',parameters:report.params.map(text=>({type:'text',text}))}]}})});
   const data=await r.json();mid=data.messages?.[0]?.id||null;
   if(r.ok&&mid){status='accepted';detail='Принято WhatsApp API; доставка не подтверждена';}else if(!r.ok){status='failed';detail='Meta HTTP '+r.status+'; код '+(Number(data.error?.code)||'неизвестен');}
  }catch{}
  c.rows('UPDATE parent_report_log SET status=?,detail=?,message_id=?,stamp=? WHERE uid=? AND key=?',status,detail,mid,Date.now(),m.uid,key);
  audit(c,'WhatsApp · '+m.name+' · '+detail,Date.now());results.push(m.name+': '+detail);
 }
 return {actions:[],message:'Отчёты за '+range.display+'\n'+(results.join('\n')||'Нет активных учеников.')};
}
