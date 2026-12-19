import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {practiceBank} from './worker/timfy/practice_bank.mjs';
import {createLessonPptx} from './public/lesson-pptx.mjs';
import {theory} from './public/lesson-theory.mjs';
const load=n=>readFileSync(new URL('./public/pptx-template/'+n,import.meta.url));
const assets={base:JSON.parse(load('base.json')),metrics:JSON.parse(load('metrics.json')),cover:load('cover.png'),body:load('body.png')};
const data=questions=>({variant:'teacher',title:'Комбинаторика — занятие 1',questions});
function unpack(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),td=new TextDecoder(),result={};let pos=0;
 while(v.getUint32(pos,true)===0x04034b50){
  assert.equal(v.getUint16(pos+8,true),0);
  const len=v.getUint32(pos+18,true),nameLength=v.getUint16(pos+26,true),extra=v.getUint16(pos+28,true);
  const name=td.decode(bytes.slice(pos+30,pos+30+nameLength)),start=pos+30+nameLength+extra;
  result[name]=bytes.slice(start,start+len);pos=start+len;
 }
 assert.equal(v.getUint32(pos,true),0x02014b50);
 return result;
}
const text=(files,n)=>new TextDecoder().decode(files[n]);
test('PPTX uses editable text and exactly two original decorative layouts',()=>{
 const qs=practiceBank.filter(q=>q.topic==='combinations').slice(0,5),f=unpack(createLessonPptx(data(qs),assets));
 const slides=Object.keys(f).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n));
 assert.equal(slides.length,10);
 assert.equal(Object.keys(f).filter(n=>n.startsWith('ppt/media/')).length,2);
 assert.match(text(f,slides[0]),/Комбинаторика/);
 assert.match(text(f,slides[1]),/Правило/);
 assert.match(text(f,slides[2]),/Решение/);
 for(const n of slides.slice(3,7)){assert.match(text(f,n),/Место для решения/);assert.doesNotMatch(text(f,n),/Ответ:/);assert.match(text(f,n),/<p:sp>/);}
 for(const n of slides.slice(7))assert.match(text(f,n),/Ответ:/);
 for(const q of qs)assert.ok(slides.some(n=>text(f,n).includes(''+q.options[q.correctAnswer])));
 assert.match(text(f,'ppt/slideLayouts/slideLayout1.xml'),/<p:pic>/);
 assert.throws(()=>createLessonPptx({...data(qs),variant:'student'},assets),/только преподавателю/);
 assert.throws(()=>createLessonPptx(data([]),assets),/подтверждённые задания/);
});
test('PPTX theory and formatting cover all bank topics and longest questions/solutions',()=>{
 const topics=[...new Set(practiceBank.map(q=>q.topic))];
 assert.equal(topics.length,45);
 for(const t of topics){
  assert.equal(theory[t].length,4);
  const items=practiceBank.filter(q=>q.topic===t);
  const qs=[...new Map([...items].sort((a,b)=>b.solution.join(' ').length-a.solution.join(' ').length).slice(0,4).concat([...items].sort((a,b)=>b.question.length-a.question.length).slice(0,4)).map(q=>[q.id,q])).values()];
  assert.doesNotThrow(()=>createLessonPptx({...data(qs),title:qs[0].subtopic},assets),t);
 }
 const qs=topics.slice(0,40).map(t=>practiceBank.find(q=>q.topic===t));
 assert.doesNotThrow(()=>createLessonPptx(data(qs),assets));
});
