import test from 'node:test';
import assert from 'node:assert/strict';
import {practiceRequest, evaluatePractice, renderPractice} from '../src/practice_outcome.mjs';
import {search_question_bank} from '../src/search_question_bank.mjs';
import {verifyPracticeOutput} from '../src/verify_practice_output.mjs';
const rows = verifyPracticeOutput(search_question_bank({topic:'logarithms',difficulty:'hard',limit:5}));
const run = (n, overrides={}) => evaluatePractice({
  request:'Подбери мне '+n+' сложных заданий по логарифмам. Не показывай ответы.',
  rows, topic:'logarithms', finished:true, prerequisites:true, ...overrides
});
test('Five requested and two found is partial',()=>{
  const r=run(5);
  assert.equal(r.status,'partial');
  assert.deepEqual(r.selected.map(q=>q.id),[131,132]);
  assert.match(renderPractice(r),/2 из 5/);
});
test('Two requested and two found is complete',()=>{
  const r=run('два',{request:'Подбери мне два сложных задания по логарифмам.'});
  assert.equal(r.count,2);
  assert.equal(r.status,'completed');
  assert.equal(renderPractice(r).split('\n').length,3);
});
test('Duplicate IDs do not count twice',()=>assert.equal(run(2,{rows:[rows[0],rows[0]]}).status,'partial'));
test('Wrong difficulty or topic cannot fill the gap',()=>assert.equal(run(2,{rows:[{...rows[0],difficulty:'easy'},{...rows[1],topic:'powers'}]}).status,'failed'));
test('Step limit without a final answer stays unverified',()=>assert.equal(run(2,{finished:false}).status,'unverified'));
test('No result after tool failure is failed',()=>assert.equal(run(2,{finished:false,failed:true,rows:[]}).status,'failed'));
test('Grade level is not a quantity',()=>assert.equal(practiceRequest('Задания для 11 класса').count,null));
test('Unspecified count does not turn a search limit into a target',()=>assert.equal(run(5,{request:'Подбери сложные задания по логарифмам.'}).status,'completed'));
