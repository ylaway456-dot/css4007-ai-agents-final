import {practiceBank} from './timfy/practice_bank.mjs';
import {prepare} from './timfy/practice_coach.mjs';
import {Invalid,practice,topics} from './timfy/core.mjs';
const book=new Map(practiceBank.map(q=>[q.id,q]));
export function checkExtra(d){
 if(practice(d).status!=='completed'||!Array.isArray(d.extra)||d.extra.length!==2)throw new Invalid();
 const candidates=prepare(d).candidates.map(x=>x.id);
 const seen=new Set();
 return d.extra.map(a=>{
  if(!candidates.includes(a?.id)||seen.has(a.id)||typeof a.answer!=='string'||!/^[A-D]$/.test(a.answer))throw new Invalid();
  seen.add(a.id);
  const q=book.get(a.id), correct=q.correctAnswer==='ABCD'.indexOf(a.answer);
  return {id:q.id,correct,expected:q.options[q.correctAnswer],chosen:q.options['ABCD'.indexOf(a.answer)],steps:q.solution,subtopic:q.subtopic};
 });
}
export function history(data,uid){
 let obj;
 try{obj=JSON.parse(data.timfyPracticeV2)}catch{return []}
 if(obj?.uid!==uid||!Array.isArray(obj.rows))return [];
 return obj.rows.slice(0,20).flatMap(x=>{
 if(!x||!Number.isInteger(x.score)||x.score<0||x.score>x.total||!Number.isSafeInteger(x.at)||x.at<=0||x.at>9e12||typeof x.id!=='string'||!/^[a-f0-9-]{36}$/.test(x.id)||!Array.isArray(x.errors))return [];
 const {id,topic,score,total,at,errors}=x;
 const known=t=>typeof t==='string'&&Object.hasOwn(topics,t);
 if((total===50&&topic==='exam'||[20,26].includes(total)&&known(topic))&&errors.length<=40&&errors.every(known)){
 const extra={};
 if(x.v===1&&Array.isArray(x.blanks)&&x.blanks.length<=errors.length&&x.blanks.every(known)&&Array.isArray(x.examples)&&x.examples.length<=6&&x.examples.every(a=>Array.isArray(a)&&a.length>=2&&a.length<=7&&Number.isInteger(a[0])&&a[0]>=0&&a[0]<40&&a.slice(1).every(i=>Number.isInteger(i)&&i>=-1&&i<6))){
  extra.v=1;extra.blanks=x.blanks;extra.examples=x.examples;
 }
 return [{id,topic,score,total,at,errors,...extra}];
 }
 if(known(topic)&&[2,4].includes(total)&&errors.length===total-score&&errors.every(k=>book.get(k)?.topic===topic))return [{id,topic,score,total,at,errors}];
 return [];
 });
}
export function record(d,result){
 if(typeof d.attempt!=='string'||!(/^[a-f0-9-]{36}$/).test(d.attempt))throw new Invalid();
 if(d.action==='grade'){
 const blanks=[],examples=[],seen=new Set();
 result.feedback.forEach((f,i)=>{
  if(f.score===f.max)return;
  const a=d.answers[i];
  if(!a.length||a.every(x=>x===-1)){blanks.push(f.topic);return}
  if(!seen.has(f.topic)&&examples.length<6){examples.push([i,...a]);seen.add(f.topic)}
 });
 return {v:1,blanks,examples,id:d.attempt,topic:d.topic,score:result.score,total:result.total,at:Date.now(),errors:result.feedback.filter(x=>x.score<x.max).map(x=>x.topic)};}
 const all=result.feedback??result.history.flatMap(r=>r.feedback);
 const errors=all.filter(x=>!x.correct).map(x=>x.id);
 return {id:d.attempt,topic:d.topic,score:all.length-errors.length,total:all.length,errors,at:Date.now()};
}
