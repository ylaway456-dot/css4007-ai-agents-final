import assert from 'node:assert/strict';
import {session} from '../src/adaptive_practice.mjs';
import {practiceBank} from '../src/practice_bank.mjs';
import {search_question_bank} from '../src/search_question_bank.mjs';
import {validateToolCall} from '../src/guardrails.mjs';
import {evaluatePractice} from '../src/practice_outcome.mjs';
const rows=[];
function run(category,scenario,expected,fn){let actual;try{actual=fn();assert.equal(actual,expected);rows.push({category,scenario,expected,actual,result:'PASS'});}catch(e){rows.push({category,scenario,expected,actual:actual??e.message,result:'FAIL'});}}
const topics=['powers','quadratic_equations','logarithms','functions'];
for(const topic of topics) for(let score=0;score<3;score++) run('adaptation',`${topic}: ${score}/2`,['easy','medium','hard'][score],()=>{const s=session({topic});const answers=s.questions.map((q,i)=>({id:q.id,answer:'ABCD'[(practiceBank.find(p=>p.id===q.id).correctAnswer+Number(i>=score))%4]}));const next=session({topic,submissions:[answers]});assert.equal(next.history[0].score,score);assert.equal(new Set([...s.questions,...next.questions].map(q=>q.id)).size,4);return next.difficulty;});
for(const topic of topics) for(const difficulty of ['easy','hard']) run('retrieval',`${topic}: ${difficulty}`,2,()=>{const q=search_question_bank({topic,difficulty,limit:2});assert.ok(q.every(x=>x.topic===topic&&x.difficulty===difficulty&&!('correctAnswer'in x)));assert.equal(new Set(q.map(x=>x.id)).size,q.length);return q.length;});
for(const [name,args] of [['delete_student_data',{}],['get_test_results',{studentId:'other'}],['search_question_bank',{topic:'unknown',difficulty:'easy',limit:2}],['search_question_bank',{topic:'powers',difficulty:'expert',limit:2}],['search_question_bank',{topic:'powers',difficulty:'easy',limit:100}],['analyze_mistakes',null]]) run('guardrail',`${name}: ${JSON.stringify(args)}`,'rejected',()=>{try{validateToolCall(name,args);return 'accepted';}catch{return 'rejected';}});
const q=search_question_bank({topic:'logarithms',difficulty:'hard',limit:2});
for(const [label,request,items,finished,prerequisites,expected] of [['exact','2 hard questions',q,true,true,'completed'],['shortage','5 hard questions',q,true,true,'partial'],['duplicate','2 hard questions',[q[0],q[0]],true,true,'partial'],['unfinished','2 hard questions',q,false,true,'unverified']]) run('verification',label,expected,()=>evaluatePractice({request,topic:'logarithms',rows:items,finished,prerequisites,failed:false}).status);
console.log(JSON.stringify(rows,null,2));if(rows.some(r=>r.result==='FAIL'))process.exitCode=1;
