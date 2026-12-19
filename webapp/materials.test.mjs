import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {Classroom} from './worker/main.mjs';
import {practiceBank} from './worker/timfy/practice_bank.mjs';
import {createLessonPdf} from './public/lesson-pdf.mjs';
const font=new Uint8Array(readFileSync(new URL('./public/pdf-font/DejaVuSans.ttf',import.meta.url)));
const metrics=JSON.parse(readFileSync(new URL('./public/pdf-font/metrics.json',import.meta.url)));
const questions=practiceBank.filter(q=>q.topic==='combinations').slice(0,5);
const studentQuestions=questions.map(({id,question,options})=>({id,question,options}));
const fixture={title:'Комбинаторика — занятие 1',student:'Имран',due:Date.parse('2026-12-21T17:00:00+05:00'),agenda:'Повторить правила и разобрать ошибки'};
test('PDF material export protects answers and other students records',async()=>{
 const db=new DatabaseSync(':memory:');
 const sql={exec(q,...a){if(q.startsWith('CREATE')){db.exec(q);return []}return db.prepare(q).all(...a)}};
 const c=new Classroom({storage:{sql}},{});
 c.rows("INSERT INTO owner VALUES(1,'teacher')");
 for(const uid of ['student','other','disabled'])c.rows('INSERT INTO member(uid,id,email,name,enabled,bot,created) VALUES(?,?,?,?,?,?,?)',uid,uid,uid+'@example.org','Ученик',uid==='disabled'?0:1,1,0);
 c.rows('INSERT INTO work(id,uid,kind,title,due,body) VALUES(?,?,?,?,?,?)','lesson','student','lesson',fixture.title,fixture.due,JSON.stringify({questions:studentQuestions,agenda:fixture.agenda}));
 c.rows('INSERT INTO work(id,uid,kind,title,due,body) VALUES(?,?,?,?,?,?)','homework','student','homework','ДЗ',fixture.due,JSON.stringify(studentQuestions));
 const call=(uid,id,mode)=>c.fetch(new Request('https://classroom/internal',{method:'POST',body:JSON.stringify({uid,email:uid+'@example.org',d:{action:'lesson_materials',id,mode}})}));
 try{
  for(const id of ['lesson','homework']){
   let r=await call('teacher',id,'teacher');assert.equal(r.status,200);const solutions=await r.json();assert.equal(solutions.questions.length,5);assert.deepEqual(solutions.questions.map(q=>q.correctAnswer),questions.map(q=>q.correctAnswer));assert.ok(solutions.questions.every(q=>q.solution.length));assert.deepEqual(solutions.questions.map(q=>q.topic),questions.map(q=>q.topic));assert.deepEqual(solutions.questions.map(q=>q.subtopic),questions.map(q=>q.subtopic));
   for(const who of ['student','teacher']){r=await call(who,id,'student');assert.equal(r.status,200);const material=await r.json();assert.ok(material.questions.every(q=>!('correctAnswer'in q)&&!('solution'in q)));}
   r=await call('student',id,'teacher');assert.equal(r.status,403);
   r=await call('other',id,'student');assert.equal(r.status,404);
   r=await call('disabled',id,'student');assert.equal(r.status,403);
  }
  assert.equal((await call('teacher','nonexistent','teacher')).status,404);
  assert.equal((await call('teacher','lesson','invalid')).status,400);
 }finally{db.close()}
});
test('PDF writer produces unicode searchable text with multiple pages and student mark',()=>{
 for(const [variant,qs] of [['student',studentQuestions],['teacher',questions]]){
  const pdf=createLessonPdf({...fixture,variant,questions:qs},font,metrics);
  const text=new TextDecoder().decode(pdf);
  assert.ok(text.startsWith('%PDF-1.7'));
  assert.match(text,/\/ToUnicode/);assert.match(text,/\/FontFile2/);
  assert.match(text,/startxref\n\d+\n%%EOF/);
  const n=Number(text.match(/startxref\n(\d+)/)[1]);assert.equal(new TextDecoder().decode(pdf.slice(n,n+4)),'xref');
 }
 const long=createLessonPdf({...fixture,variant:'teacher',questions:practiceBank.slice(0,40)},font,metrics);
 const count=new TextDecoder().decode(long).match(/\/Type \/Pages \/Kids \[[^\]]*\] \/Count (\d+)/);
 assert.ok(Number(count[1])>1);
 assert.throws(()=>createLessonPdf({...fixture,variant:'teacher',questions:studentQuestions},font,metrics),/Решения недоступны/);
});
