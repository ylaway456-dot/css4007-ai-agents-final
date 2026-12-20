import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';

const goal='Получи мой результат пробника, проанализируй ошибки и назови самую слабую тему. Пока без упражнений.';
function run(t,mode,steps='6') {
  const dir=mkdtempSync(join(tmpdir(),'timfy-diagnostic-replan-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  cpSync(new URL('../src/',import.meta.url),join(dir,'src'),{recursive:true});
  const sdk=join(dir,'node_modules/openai');
  mkdirSync(sdk,{recursive:true});
  writeFileSync(join(sdk,'package.json'),'{"type":"module","main":"index.js"}');
  writeFileSync(join(sdk,'index.js'),`
    let i=0;
    const call=(name)=>({output:[{type:'function_call',name,arguments:'{}',call_id:String(i)}]});
    export default class OpenAI {responses={create:async ({tool_choice})=>{
      i++;
      if(i===1) return call('get_test_results');
      if(i===3 && ${JSON.stringify(mode)}==='recover' && tool_choice.type==='function' &&
        tool_choice.name==='analyze_mistakes') return call('analyze_mistakes');
      return {output:[],output_text:'Диагностика готова'};
    }}}
  `);
  return spawnSync(process.execPath,['src/timfy_agent.mjs',goal],{cwd:dir,env:{TIMFY_MAX_STEPS:steps},encoding:'utf8',timeout:10000});
}
test('Recover from premature final response after retrieving scores',t=>{
  const p=run(t,'recover');
  assert.equal(p.status,0,p.stdout+p.stderr);
  assert.match(p.stdout,/Replan: missing diagnostic tool analyze_mistakes/);
  assert.match(p.stdout,/Selected tool: analyze_mistakes/);
  assert.match(p.stdout,/Recommended: logarithms/);
  assert.match(p.stdout,/Verified completion: true/);
});
test('Unsuccessful recovery stops without claiming completion',t=>{
  const p=run(t,'ignore');
  assert.equal(p.status,1,p.stdout+p.stderr);
  assert.equal((p.stdout.match(/Replan: missing diagnostic tool/g)||[]).length,1);
  assert.match(p.stdout,/Verified completion: false/);
});
test('Step budget prevents diagnostic recovery at final step',t=>{
  const p=run(t,'recover','2');
  assert.equal(p.status,1,p.stdout+p.stderr);
  assert.doesNotMatch(p.stdout,/Replan: missing diagnostic tool/);
  assert.match(p.stdout,/Verified completion: false/);
});
