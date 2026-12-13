import test from 'node:test';
import assert from 'node:assert/strict';
import {session} from '../src/adaptive_practice.mjs';
import {practiceBank} from '../src/practice_bank.mjs';
function submit(s,score) {
  return s.questions.map(({id},j)=>{
    const key=practiceBank.find(q=>q.id===id).correctAnswer;
    return {id,answer:'ABCD'[(key+Number(j>=score))%4]};
  });
}
for (const [score,next] of ['easy','medium','hard'].entries()){
  test('Score '+score+'/2 selects '+next+' on all four topics',()=>{
    for (const topic of new Set(practiceBank.map(q=>q.topic))) {
      const s=session({topic});
      const first=submit(s,score);
      const t=session({topic,submissions:[first]});
      assert.equal(t.difficulty,next);
      assert.equal(new Set([...s.questions,...t.questions].map(q=>q.id)).size,4);
      assert.equal(t.history[0].score,score);
      for (const f of t.history[0].feedback) {
        if (f.correct) assert.ok(!f.steps);
        else assert.ok(f.steps.length>=2 && f.key && f.expected);
      }
      const end=session({topic,submissions:[first,submit(t,2)]});
      assert.equal(end.status,'completed');
      assert.equal(end.history[1].score,2);
      assert.deepEqual(end.questions,[]);
    }
  });
}
test('Demo starts on the weakest topic without keys or explanations',()=>{
  const s=session({});
  assert.equal(s.topic,'logarithms');
  assert.equal(s.difficulty,'medium');
  for(const q of s.questions) assert.deepEqual(Object.keys(q).sort(),['difficulty','id','options','question','topic']);
});
test('Reject missing, repeated and invalid answers',()=>{
  const [a,b]=submit(session({}),2);
  for (const pair of [[a],[a,a],[a,{...b,answer:'X'}]]) assert.throws(()=>session({submissions:[pair]}));
});
test('Reject a third submission and unknown topic',()=>{
  assert.throws(()=>session({submissions:[[],[],[]]}));
  assert.throws(()=>session({topic:'unknown'}));
});
