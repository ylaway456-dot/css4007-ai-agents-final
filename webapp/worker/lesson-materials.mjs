import {practiceBank} from './timfy/practice_bank.mjs';
const questionsById=new Map(practiceBank.map(q=>[q.id,q]));
const fail=(error,status)=>Response.json({error},{status});
export function lessonMaterials(c,uid,admin,d){
 if(!['student','teacher'].includes(d.mode)||typeof d.id!=='string'||d.id.length>100)return fail('Некорректный запрос',400);
 if(d.mode==='teacher'&&!admin)return fail('Доступ только преподавателю',403);
 const w=c.rows('SELECT w.*,m.name FROM work w LEFT JOIN member m ON m.uid=w.uid WHERE w.id=? '+(admin?'':'AND w.uid=?'),d.id,...(admin?[]:[uid]))[0];
 if(!w||!['lesson','homework'].includes(w.kind))return fail('Материал не найден',404);
 let meta,questions;
 try{meta=JSON.parse(w.body);questions=w.kind==='homework'?meta:meta.questions}catch{return fail('Материал недоступен',404)}
 if(!Array.isArray(questions)||!questions.length||questions.length>40)return fail('К этой записи не прикреплены задания',404);
 // Bank answers never come from model output or client input. Enforce access above.
 const result=[];
 for(const q of questions){
  const bank=questionsById.get(q.id);
  if(!bank||q.question!==bank.question||JSON.stringify(q.options)!==JSON.stringify(bank.options))return fail('Задание изменилось. Подготовьте новый материал.',409);
  result.push({id:q.id,question:q.question,options:q.options,topic:bank.topic,subtopic:bank.subtopic,...(d.mode==='teacher'?{correctAnswer:bank.correctAnswer,solution:bank.solution}:{})});
 }
 return Response.json({title:w.title,student:w.name??'',due:w.due,agenda:w.kind==='lesson'?String(meta.agenda??''):'',variant:d.mode,questions:result});
}
