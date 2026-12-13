import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceBank } from '../src/practice_bank.mjs';
import { questionBank } from '../src/question_bank.mjs';
import { validateToolCall } from '../src/guardrails.mjs';
import { search_question_bank as search } from '../src/search_question_bank.mjs';
import { verifyPracticeOutput } from '../src/verify_practice_output.mjs';

test('Practice IDs and prompts are unique across both banks', () => {
  const all = [...questionBank, ...practiceBank];
  for (const field of ['id','question']) assert.equal(new Set(all.map(q => q[field])).size, all.length);
});

test('Every exercise has four choices, a valid key, steps and attribution', () => {
  for (const q of practiceBank) {
    assert.equal(q.options.length,4);
    assert.equal(new Set(q.options).size,4);
    assert.ok(Number.isInteger(q.correctAnswer) && q.options[q.correctAnswer]);
    assert.ok(q.solution.length >= 2 && q.solution.every(s => s.trim()));
    assert.ok(q.subtopic && q.source.title);
    if (q.id >= 109) assert.ok(q.source.pdfPage > 0);
  }
});

for (const topic of ['powers','quadratic_equations','logarithms','functions']) {
  test(topic + ' supports three levels without exposing solutions', () => {
    for (const [difficulty,count] of [['easy',4],['medium',4],['hard',2]]) {
      const args = validateToolCall('search_question_bank',{topic,difficulty,limit:5});
      const rows = verifyPracticeOutput(search(args));
      assert.equal(rows.length,count);
      for (const q of rows) {
        assert.equal(q.difficulty,difficulty);
        assert.equal(q.topic,topic);
        assert.deepEqual(Object.keys(q).sort(),['difficulty','id','options','question','topic']);
      }
    }
  });
  test(topic + ' returns both batches once and stops when exhausted', () => {
    const args = {topic,difficulty:'any',limit:5};
    const seen = new Set();
    for (const size of [5,5,0]) {
      const rows = verifyPracticeOutput(search(args,seen));
      assert.equal(rows.length,size);
      for (const q of rows) { assert.ok(!seen.has(q.id)); seen.add(q.id); }
    }
  });
}
