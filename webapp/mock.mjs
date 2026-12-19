import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import worker,{Classroom} from './worker/main.mjs';
const db=new DatabaseSync(':memory:');
const sql={exec(q,...a){if(q.startsWith('CREATE')){db.exec(q);return []}return db.prepare(q).all(...a)}};
const classroom=new Classroom({storage:{sql}},{});
const env={PAIR_HASH:createHash('sha256').update('x'.repeat(40)).digest('hex'),CLASS:{idFromName:n=>n,get:()=>({fetch:(url,init)=>classroom.fetch(new Request(url,init))})}};
globalThis.fetch=async(url,opt)=>{
 if(url.includes('accounts:lookup')){
 const uid=JSON.parse(opt.body).idToken;
 return Response.json({users:[{localId:uid,email:uid+'@example.org'}]});
 }
 if(url.includes('/users/'))return Response.json({fields:{role:{stringValue:opt.headers.Authorization==='Bearer teacher'?'admin':'student'}}});
 return Response.json({});
};
export const call=(u,d)=>worker.fetch(new Request('https://local.test/api',{method:'POST',headers:{Origin:'https://local.test',Authorization:'Bearer '+u},body:JSON.stringify(d)}),env);
