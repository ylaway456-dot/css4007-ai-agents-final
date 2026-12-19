import {session} from './adaptive_practice.mjs';
import {coach} from './practice_coach.mjs';
import {search_question_bank} from './search_question_bank.mjs';
import {verifyPracticeOutput} from './verify_practice_output.mjs';
import {validateToolCall} from './guardrails.mjs';
import {names as topics,findTopic} from './catalog.mjs';
export {topics};
export class Invalid extends Error {}
function check(ok){if(!ok) throw new Invalid('Invalid request');}
export function allowed(user){
  return user?.role==='admin'||(user?.role==='student' &&
    (user.products?.entMath2027===true||user.courseAccess?.ENT_MATH_2027===true));
}
function match(s){
 const found=findTopic(s); if(found)return found;
 if(/логарифм/i.test(s)) return 'logarithms';
 if(/квадратн.*уравнен/i.test(s))return 'quadratic_equations';
 if(/степен|показательн.*уравнен/i.test(s))return 'powers';
 if(/функци/i.test(s))return 'functions';
}
export function summary(data={}){
 const rows=Object.values(data?.practiceResults??{}).filter(r=>r?.program==='math' &&
  Number.isSafeInteger(r.total)&&r.total>0&&r.total<10000&&Number.isSafeInteger(r.correctCount)&&
  r.correctCount>=0&&r.correctCount<=r.total&&Number.isFinite(Date.parse(r.completedAt)))
 .sort((a,b)=>Date.parse(b.completedAt)-Date.parse(a.completedAt));
 const keys=new Set(rows.map(r=>r.practiceId).filter(k=>typeof k==='string'&&k.length));
 const stats=Object.values(data?.microtopicStats??{}).filter(r=>keys.has(r?.lastPracticeId)&&
   Number.isSafeInteger(r.total)&&r.total>0&&r.total<100000&&Number.isSafeInteger(r.correct)&&r.correct>=0&&r.correct<=r.total)
 .map(r=>({topic:match(String(r.name).slice(0,150)),correct:r.correct,total:r.total}))
 .filter(r=>r.topic&&r.correct/r.total<.7).sort((a,b)=>a.correct/a.total-b.correct/b.total);
 const last=rows[0];
 return {count:rows.length,last:last?{correct:last.correctCount,total:last.total}:null,weak:stats.slice(0,4)};
}
export function practice(input){
 check(typeof input.topic==='string'&&Object.hasOwn(topics,input.topic)&&Array.isArray(input.submissions)&&input.submissions.length<=2);
 for(const pair of input.submissions){
  check(Array.isArray(pair)&&pair.length===2);
  for(const a of pair)check(a&&Number.isInteger(a.id)&&typeof a.answer==='string'&&/^[A-D]$/.test(a.answer)&&Object.keys(a).length===2);
 }
 try {return session(input)}catch{throw new Invalid('Invalid session')}
}
