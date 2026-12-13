import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,coach} from '../src/practice_coach.mjs';
const input={topic:'logarithms',submissions:[[{id:106,answer:'C'},{id:128,answer:'A'}],[{id:129,answer:'B'},{id:130,answer:'B'}]]};
const valid={focus:128,first:105,second:125};
function fake(...plans){return {responses:{create:async req=>{
  assert.doesNotMatch(req.input,/correctAnswer|solution|steps/);
  const a=plans.shift();
  return {output:[{type:'function_call',name:a.name??'select_practice_plan',arguments:JSON.stringify(a)}]};
}}};}
test('Replay moderate session and identify three mistakes',()=>{
 const x=prepare(input);assert.deepEqual(x.errors.map(e=>e.id),[128,129,130]);assert.equal(x.difficulty,'easy');
});
test('Ground review and hide future answers',async()=>{
 const p=await coach(input,fake(valid));assert.equal(p.review.id,128);assert.equal(p.review.steps.length,2);
 assert.doesNotMatch(JSON.stringify(p.practice),/answer|steps|solution/i);
});
test('Recover from a duplicate suggestion',async()=>{
 const p=await coach(input,fake({...valid,second:105},valid));assert.equal(p.trace.length,2);assert.equal(p.status,'completed');
});
test('Reject invented errors and previously seen IDs',async()=>{
 const p=await coach(input,fake({...valid,focus:106},{...valid,first:129}));assert.equal(p.status,'unverified');
});
test('Disallow unknown tools and extra arguments',async()=>{
 const p=await coach(input,fake({...valid,name:'other'},{...valid,studentId:2}));assert.equal(p.status,'unverified');
});
test('Perfect score never invents a mistake when hard questions run out',()=>{
 const x=prepare({submissions:[[{id:106,answer:'C'},{id:128,answer:'C'}],[{id:131,answer:'B'},{id:132,answer:'C'}]]});
 assert.equal(x.errors.length,0);assert.equal(x.target,'hard');assert.equal(x.difficulty,'medium');
});
test('Reject incomplete session',()=>assert.throws(()=>prepare({})));
