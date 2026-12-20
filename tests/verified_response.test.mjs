import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';

function run(t, goal, sequence, answer) {
  const dir = mkdtempSync(join(tmpdir(),'timfy-grounded-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  cpSync(new URL('../src/',import.meta.url),join(dir,'src'),{recursive:true});
  const sdk=join(dir,'node_modules/openai');
  mkdirSync(sdk,{recursive:true});
  writeFileSync(join(sdk,'package.json'),'{"type":"module","main":"index.js"}');
  const calls=sequence.map(([name,args],i)=>({type:'function_call',name,arguments:JSON.stringify(args),call_id:String(i)}));
  writeFileSync(join(sdk,'index.js'),`
    const calls=${JSON.stringify(calls)}; let i=0;
    export default class OpenAI {responses={create:async()=>i<calls.length?{output:[calls[i++]]}:{output:[],output_text:${JSON.stringify(answer)}}}}
  `);
  const result=spawnSync(process.execPath,['src/timfy_agent.mjs',goal],{cwd:dir,env:{},encoding:'utf8',timeout:10000});
  assert.ifError(result.error);
  const final=result.stdout.split('--- MODEL ANSWER ---')[1]?.split('--- VERIFIED STATE ---')[0]??'';
  return {...result,final};
}
test('Score-only goal does not require analysis; fabricated score is replaced',t=>{
  const r=run(t,'Покажи результат моего пробника.',[['get_test_results',{}]],'Баллы: 8/8');
  assert.equal(r.status,0,r.stdout);
  assert.match(r.final,/5\/8/);
  assert.doesNotMatch(r.final,/8\/8/);
});
test('Combined workflow renders exact retrieved questions and verified score',t=>{
  const r=run(t,'Проанализируй ошибки и подбери 2 задания по самой слабой теме.',[
    ['get_test_results',{}],['analyze_mistakes',{}],['search_question_bank',{topic:'logarithms',difficulty:'easy',limit:2}]
  ],'Результат 8/8. Придуманное упражнение.');
  assert.equal(r.status,0,r.stdout);
  assert.match(r.final,/5\/8/);
  assert.match(r.final,/2 из 2/);
  assert.doesNotMatch(r.final,/Придуманное|8\/8/);
  assert.match(r.stdout,/"outcome"/);
});
test('Partial multiple-choice request prints only verified questions and options',t=>{
  const r=run(t,'Подбери 5 сложных заданий по логарифмам с вариантами.',[
    ['search_question_bank',{topic:'logarithms',difficulty:'hard',limit:5}]
  ],'Все пять готовы, правильный ответ A.');
  assert.equal(r.status,1,r.stdout);
  assert.match(r.final,/2 из 5/);
  assert.match(r.final,/A\)/);
  assert.doesNotMatch(r.final,/Все пять|правильный ответ/);
});
test('Missing analysis cannot be claimed complete',t=>{
  const r=run(t,'Проанализируй ошибки в пробнике.',[['get_test_results',{}]],'Анализ готов.');
  assert.equal(r.status,1,r.stdout);
  assert.match(r.final,/Анализ слабых тем не завершён/);
});
test('Explicitly excluding practice does not require question retrieval',t=>{
  const r=run(t,'Проанализируй мой пробник, пока без заданий.',[
    ['get_test_results',{}],['analyze_mistakes',{}]
  ],'Готово.');
  assert.equal(r.status,0,r.stdout);
  assert.match(r.final,/5\/8/);
  assert.doesNotMatch(r.final,/Подобрано заданий/);
});
