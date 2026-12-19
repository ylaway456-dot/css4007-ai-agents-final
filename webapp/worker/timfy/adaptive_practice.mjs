import {practiceBank} from './practice_bank.mjs';
import {search_question_bank} from './search_question_bank.mjs';
import {verifyPracticeOutput} from './verify_practice_output.mjs';
import {validateToolCall} from './guardrails.mjs';

const levels = ['easy','medium','hard'];
const letters = 'ABCD';

// Replay at most two submissions. Reconstruct questions, levels and scores
// from trusted data instead of accepting those fields from the UI.
export function session({topic, submissions = [],attempt}) {
  if (!Array.isArray(submissions) || submissions.length > 2) throw Error('Invalid round count');
  const seen = new Set(), history = [];
  let level = 1;
  for (let i = 0; i < 2; i++) {
    const difficulty = levels[level];
    const args = validateToolCall('search_question_bank',{topic,difficulty,limit:2});
    const questions = verifyPracticeOutput(search_question_bank(args,seen,typeof attempt==='string'?attempt:''));
    if (questions.length !== 2) return {topic,history,status:'insufficient_data',questions:[]};
    if (i === submissions.length) return {topic,history,status:'awaiting_answers',difficulty,questions};
    const answers = submissions[i];
    if (!Array.isArray(answers) || answers.length !== 2) throw Error('Submit both answers');
    const feedback = questions.map(({id},j) => {
      const a = answers[j];
      if (a?.id !== id || typeof a.answer !== 'string' || !/^[A-D]$/.test(a.answer))
        throw Error('Invalid answer or question ID');
      seen.add(id);
      const q = practiceBank.find(item => item.id === id);
      const correct = letters[q.correctAnswer] === a.answer;
      return correct ? {id,correct} : {id,correct,subtopic:q.subtopic,
        chosen:q.options[letters.indexOf(a.answer)],key:letters[q.correctAnswer],
        expected:q.options[q.correctAnswer],steps:q.solution};
    });
    const score = feedback.filter(x=>x.correct).length;
    level = Math.min(2,Math.max(0,level + score - 1));
    history.push({round:i+1,difficulty,score,feedback});
  }
  return {topic,history,status:'completed',questions:[]};
}
