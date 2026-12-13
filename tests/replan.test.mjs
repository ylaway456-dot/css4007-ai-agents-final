import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
test('Recover when the model compares attempts but forgets requested practice', t=>{
 const dir=mkdtempSync(join(tmpdir(),'timfy-replan-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 cpSync(new URL('../src/',import.meta.url),join(dir,'src'),{recursive:true});
 const sdk=join(dir,'node_modules/openai');
 mkdirSync(sdk,{recursive:true});
 writeFileSync(join(sdk,'package.json'),'{"type":"module","main":"index.js"}');
 writeFileSync(join(sdk,'index.js'),`
 let n=0;
 const call=(name,args={})=>({output:[{type:'function_call',name,arguments:JSON.stringify(args),call_id:String(n)}]});
 export default class OpenAI {responses={create:async ({input})=>{
   ++n;
   if(n===1) return call('get_student_progress');
   if(n===3 && input.at(-1).content.includes('logarithms')) return call('search_question_bank',{topic:'logarithms',difficulty:'easy',limit:1});
   return {output:[],output_text:n===2?'Comparison only':'Try log₂(32)'};
 }}}
 `);
 const attempt=n=>({score:6+n,total:8,byTopic:Object.fromEntries(['logarithms','powers','functions','quadratic_equations'].map((k,i)=>[k,{correct:i?2:n,total:2}]))});
 const path=join(dir,'attempts.json');
 writeFileSync(path,JSON.stringify({isDemo:true,studentId:'student_demo_01',attempts:{attempt_001:attempt(0),attempt_002:attempt(1)}}));
 const p=spawnSync(process.execPath,['src/timfy_agent.mjs','Сравни два последних пробника и подбери задания по слабой теме.'],{cwd:dir,env:{TIMFY_PROGRESS_SNAPSHOT:path},encoding:'utf8',timeout:10000});
 assert.equal(p.status,0,p.stderr+p.stdout);
 assert.match(p.stdout,/Replan: missing practice for logarithms/);
 assert.match(p.stdout,/Selected tool: search_question_bank/);
 assert.match(p.stdout,/Verified completion: true/);
});
