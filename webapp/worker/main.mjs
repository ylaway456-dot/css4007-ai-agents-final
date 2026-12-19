import {initAdmin,workspace,confirm,tick} from './admin.mjs';
import {run} from './service.mjs';
import {Invalid} from './timfy/core.mjs';
import {exam} from './exam.mjs';
import {practiceBank} from './timfy/practice_bank.mjs';
import {record,checkExtra,history} from './history.mjs';
const origins=['https://studywithtimfy.web.app','https://studywithtimfy.firebaseapp.com','http://127.0.0.1:5500','http://localhost:5500'];
const uuid=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
const adminOps=['list','grant','report'];
const types=['status','join','activate','access','overview','paper','grade','plan','ask','practice','extra','review','workspace','lesson_materials','complete','submit_homework','integration_status','automation_settings','clear_agent_memory','admin_agent','admin_confirm','adaptive_settings','adaptive_prepare','adaptive_confirm','adaptive_decline','adaptive_diagnostic_confirm','adaptive_diagnostic_decline','parent_settings','parent_attendance','parent_preview','parent_mark_sent','parent_send','parent_check','parent_test',...adminOps];
const json=(data,status=200)=>Response.json(data,{status});
const fail=(status=403)=>json({error:status},status);
export class Classroom {
 constructor(ctx,env){
  this.env=env;this.storage=ctx.storage;this.db=ctx.storage.sql;
  this.db.exec(`CREATE TABLE IF NOT EXISTS owner (k INTEGER PRIMARY KEY CHECK(k=1),uid TEXT);
  CREATE TABLE IF NOT EXISTS member (uid TEXT PRIMARY KEY, id TEXT UNIQUE,email TEXT,name TEXT,enabled INTEGER DEFAULT 0,bot INTEGER DEFAULT 0,created INTEGER);
  CREATE TABLE IF NOT EXISTS attempt (uid TEXT,id TEXT,stamp INTEGER,data TEXT,review TEXT,PRIMARY KEY(uid,id));
  CREATE TABLE IF NOT EXISTS quota (uid TEXT PRIMARY KEY,start INTEGER,num INTEGER);`);
  initAdmin(this.db);
 }
 rows(sql,...args){return [...this.db.exec(sql,...args)]}
 recent(uid){return this.rows('SELECT data FROM attempt WHERE uid=? ORDER BY stamp DESC,rowid DESC LIMIT 20',uid).map(x=>JSON.parse(x.data))}
 async fetch(req){
  const {uid,email,d,paired,legacy}=await req.json();
  if(d.action==='tick'){await tick(this);return json({ok:true});}
  const a=d.action,owner=this.rows('SELECT uid FROM owner WHERE k=1')[0]?.uid;
  const admin=uid===owner;
  const row=this.rows('SELECT * FROM member WHERE uid=?',uid)[0];
  const active=admin||!!(row?.enabled&&row.email===email),bot=admin||active&&!!row.bot;
  if(a==='activate'){
   if(!paired||owner)return fail();
   this.rows('INSERT INTO owner VALUES(1,?)',uid);return json({ok:true});
  }
  if(a==='status')return json({...(active?{recent:this.recent(uid),weak:[],count:0}:{}),admin,active,bot,joined:!!row&&row.email===email,paired:!!owner,name:row?.name||'',code:row?.id.slice(0,6)});
  if(a==='join'){
   if(admin||typeof d.name!=='string'||!d.name.trim()||d.name.length>60)return fail(400);
   if(!row)this.rows('INSERT INTO member(uid,id,email,name,created) VALUES(?,?,?,?,?)',uid,crypto.randomUUID(),email,d.name.trim(),Date.now());
   else if(row.email!==email)this.rows('UPDATE member SET email=?,name=?,enabled=0,bot=0 WHERE uid=?',email,d.name.trim(),uid);
   return json({ok:true});
  }
  if(adminOps.includes(a)){
   if(!admin)return fail();
   if(a==='list')return json({people:this.rows('SELECT id,name,email,enabled,bot,(SELECT COUNT(*) FROM attempt t WHERE t.uid=m.uid) AS count FROM member m ORDER BY enabled,created DESC')});
   const target=this.rows('SELECT uid FROM member WHERE id=?',String(d.id))[0];
   if(!target)return fail(404);
   if(a==='report'){
    if(d.attempt){
     const r=this.rows('SELECT review FROM attempt WHERE uid=? AND id=?',target.uid,String(d.attempt))[0];
     return r?.review?json(JSON.parse(r.review)):fail(404);
    }
    return json({recent:this.recent(target.uid)});
   }
   if(typeof d.enabled!=='boolean'||typeof d.bot!=='boolean'||d.bot&&!d.enabled)return fail(400);
   this.rows('UPDATE member SET enabled=?,bot=? WHERE id=?',+d.enabled,+d.bot,d.id);
   return json({ok:true});
  }
  if(!active)return fail();
  if(a==='admin_confirm')return admin?confirm(this,d):fail();
  if(['workspace','lesson_materials','complete','submit_homework','integration_status','automation_settings','clear_agent_memory','admin_agent','adaptive_settings','adaptive_prepare','adaptive_confirm','adaptive_decline','adaptive_diagnostic_confirm','adaptive_diagnostic_decline','parent_settings','parent_attendance','parent_preview','parent_mark_sent','parent_send','parent_check','parent_test'].includes(a))return workspace(this,uid,admin,d);
  if(a==='access')return json({ok:true,bot,admin});
  if(a==='review'){
   const result=this.rows('SELECT review FROM attempt WHERE uid=? AND id=?',uid,String(d.id))[0];
   if(!result?.review)return fail(404);
   return json(JSON.parse(result.review));
  }
  if(a==='overview'&&legacy?.length){
   if(!this.rows('SELECT id FROM attempt WHERE uid=? LIMIT 1',uid).length){
    for(const r of legacy.slice(0,20))this.rows('INSERT OR IGNORE INTO attempt VALUES(?,?,?,?,NULL)',uid,r.id,r.at,JSON.stringify(r));
   }
  }
  if(a==='overview'||a==='ask'||a==='plan'){
   if(a!=='overview'){
    if(!bot)return fail();
    const now=Date.now(),q=this.rows('SELECT * FROM quota WHERE uid=?',uid)[0];
    if(!q||now-q.start>=60000)this.rows('INSERT OR REPLACE INTO quota VALUES(?,?,1)',uid,now);
    else if(q.num>=8)return fail(429);
    else this.rows('UPDATE quota SET num=num+1 WHERE uid=?',uid);
   }
   return json({recent:this.recent(uid),weak:[],count:0,bot,admin});
  }
  try{
   if(!['grade','paper','practice','extra'].includes(a))return fail(400);
   const id=a==='extra'?d.extraId:d.attempt;
   if(!uuid(id))return fail(400);
   if(a==='grade'&&Array.isArray(d.answers)&&d.answers.some(x=>Array.isArray(x)&&x.length>3))return fail(400);
   const result=a==='paper'||a==='grade'?exam(d):a==='extra'?{feedback:checkExtra(d)}:await run(d,{},null);
   if(a==='paper'||a==='practice'&&result.status!=='completed')return json(result);
   const item=record({...d,attempt:id},result);
   const review=a==='grade'?{items:exam({...d,action:'paper'}).items,answers:d.answers,feedback:result.feedback}:{adaptive:(result.feedback??result.history.flatMap(x=>x.feedback)).map(f=>{
    const q=practiceBank.find(v=>v.id===f.id),expected=q.options[q.correctAnswer];
    return {...f,question:q.question,subtopic:q.subtopic,steps:q.solution,chosen:f.correct?expected:f.chosen,expected};
   })};
   item.canReview=true;
   const last=this.rows('SELECT data,review FROM attempt WHERE uid=? AND id=?',uid,id)[0];
   if(last&&last.review!==JSON.stringify(review))return fail(409);
   if(!last){
    this.rows('INSERT INTO attempt VALUES(?,?,?,?,?)',uid,id,item.at,JSON.stringify(item),JSON.stringify(review));
    this.rows('DELETE FROM attempt WHERE uid=? AND id NOT IN (SELECT id FROM attempt WHERE uid=? ORDER BY stamp DESC,rowid DESC LIMIT 20)',uid,uid);
   }
   return json({...result,recent:this.recent(uid),saved:true});
  }catch(e){return fail(e instanceof Invalid?400:503)}
 }
}
const key='AIzaSyARQwCs3hXzh_OHr7GV-dh4KT-7PR5tBc0';
export default {async scheduled(event,env,ctx){ctx.waitUntil(env.CLASS.get(env.CLASS.idFromName('timfy-school')).fetch('https://classroom/internal',{method:'POST',body:JSON.stringify({d:{action:'tick'}})}));},async fetch(req,env){
 const url=new URL(req.url),origin=req.headers.get('Origin');
 if(['GET','HEAD'].includes(req.method)&&url.pathname!=='/api'){
  const res=await env.ASSETS.fetch(req),headers=new Headers(res.headers);
  headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','no-referrer');headers.set('X-Frame-Options','DENY');headers.set('Cache-Control','no-cache');
  return new Response(res.body,{status:res.status,headers});
 }
 if(!['/api','/'].includes(url.pathname)||!origin||origin!==url.origin&&!origins.includes(origin))return fail();
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
 const reply=(status,data={})=>Response.json(data,{status,headers});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 const auth=req.headers.get('Authorization');
 if(req.method!=='POST'||!auth?.startsWith('Bearer '))return reply(403);
 try{
  const raw=await req.text();if(raw.length>14000)return reply(400);
  const d=JSON.parse(raw);
  if(!types.includes(d?.action)||Object.keys(d).some(k=>!['action','topic','text','context','mode','attempt','answers','submissions','extra','extraId','name','code','id','enabled','bot','check','settings','phone'].includes(k)))return reply(400);
  const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:auth.slice(7)})});
  if(!r.ok)return reply(403);
  const u=(await r.json()).users?.[0];if(!u?.localId||!u.email||u.disabled||u.email.includes('/'))return reply(403);
  const uid=u.localId,email=u.email.toLowerCase();
  const stub=env.CLASS.get(env.CLASS.idFromName('timfy-school'));
  const call=(data,extra={})=>stub.fetch('https://classroom/internal',{method:'POST',body:JSON.stringify({uid,email,d:data,...extra})});
  async function fields(coll){
   const res=await fetch('https://firestore.googleapis.com/v1/projects/timfy-math/databases/(default)/documents/'+coll+'/'+encodeURIComponent(email),{headers:{Authorization:auth}});
   return res.ok?(await res.json()).fields||{}:{};
  }
  let paired=false,legacy=[];
  if(d.action==='activate'){
   if(typeof d.code!=='string'||d.code.length!==40)return reply(400);
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(d.code))),x=>x.toString(16).padStart(2,'0')).join('');
   if(hash!==env.PAIR_HASH)return reply(403);
   const f=await fields('users');if(f.role?.stringValue!=='admin'||f.uid?.stringValue&&f.uid.stringValue!==uid)return reply(403);
   paired=true;
  }
  if(d.action==='overview'&&d.mode==='import'){
   if(!(await call({action:'access'})).ok)return reply(403);
   const f=await fields('entProgress');
   legacy=history({timfyPracticeV2:f.timfyPracticeV2?.stringValue},uid);
  }
  const res=await call(d,{paired,legacy});
  if(!res.ok)return reply(res.status,await res.json());
  const profile=await res.json();
  if(['ask','plan'].includes(d.action))return reply(200,await run(d,profile,env.AI));
  return reply(200,profile);
 }catch(e){return reply(e instanceof Invalid||e instanceof SyntaxError?400:503)}
}};
