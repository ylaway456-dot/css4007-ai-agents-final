// Narrow tool for compound study-planning requests. The model extracts parameters;
// the server chooses lessons and questions, never trusting generated task IDs.
import {practiceBank} from './timfy/practice_bank.mjs';
import {names} from './timfy/catalog.mjs';

export function isStudyRequest(text){
 const t=text.toLowerCase();
 return /(?:свободн|окн[ао]|без пересеч|подбери время|найди время)/.test(t)&&
 /(?:урок|заняти)/.test(t)&&/(?:запланиру|состав|назнач|подготов|подбер|созда|распланиру|построй|сдела)/.test(t)&&
 /(?:задани|тем[ауые]|успеваем|результат|ошиб|учебн|план)/.test(t);
}

// Next calendar week (Monday–Sunday), calculated in Almaty UTC+5,
// not by the language model or the server's local timezone.
export function nextWeekRange(now){
 const local=new Date(now+18000000);
 const monday=new Date(Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate()));
 const days=(8-monday.getUTCDay())%7||7;
 monday.setUTCDate(monday.getUTCDate()+days);
 const sunday=new Date(monday.getTime()+6*86400000);
 return {from:monday.toISOString().slice(0,10),to:sunday.toISOString().slice(0,10)};
}
export function requestedWeek(text,now){
 const t=text.toLowerCase();
 if(!/следующ(?:ую|ей|ая)\s+недел/.test(t))return null;
 // More specific dates/weekday constraints require the normal date parser.
 if(/(?:понедельник|вторник|сред[ауые]|четверг|пятниц|суббот|воскресень)|\d{4}-\d{2}-\d{2}|\d{1,2}[./]\d{1,2}[./]\d{2,4}|\d{1,2}\s+(?:января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)/.test(t))return null;
 return nextWeekRange(now);
}

const difficulty=['easy','medium','hard'];
const byId=new Map(practiceBank.map(q=>[q.id,q]));
const known=t=>typeof t==='string'&&Object.hasOwn(names,t);
export function weakTopics(results=[]){
 const wrong=new Map();
 const add=(topic,n)=>{if(known(topic)&&n>0)wrong.set(topic,(wrong.get(topic)||0)+n)};
 for(const r of results){
  if(!r||!Number.isFinite(r.score)||!Number.isFinite(r.total)||r.total<=0||r.score<0||r.score>r.total)continue;
  if(known(r.topic))add(r.topic,r.total-r.score);
  else if(Array.isArray(r.errors))for(const err of r.errors)add(known(err)?err:byId.get(err)?.topic,1);
 }
 return [...wrong].sort((a,b)=>b[1]-a[1]).map(([topic,errors])=>({topic,errors}));
}

// Exact count, distinct bank IDs across the plan; an inadequate bank is an error.
export function buildStudyLessons(study,count,context){
 const student=context.find(x=>x.id===study?.student);
 if(!student)throw Error('Уточни, для какого ученика нужен план.');
 const n=study.questionCount??5;
 if(!Number.isInteger(n)||n<1||n>40)throw Error('Укажи от 1 до 40 заданий на урок.');
 if(!Number.isInteger(count)||count<1||count>30)throw Error('Некорректное количество уроков.');
 const requested=study.topics??[];
 if(!Array.isArray(requested)||requested.some(x=>!known(x)))throw Error('Указанной темы нет в банке заданий.');
 const ranked=weakTopics(student.results);
 const topics=requested.length?[...new Set(requested)]:ranked.map(x=>x.topic);
 if(!topics.length)throw Error('Нет данных об ошибках ученика. Укажи тему для занятий.');
 const pools=new Map(topics.map(t=>[t,practiceBank.filter(q=>q.topic===t).sort((a,b)=>difficulty.indexOf(a.difficulty)-difficulty.indexOf(b.difficulty))]));
 const lessons=[];
 for(let i=0;i<count;i++){
  // Cycle through requested/weak topics, skipping only pools without enough tasks.
  const topic=Array.from({length:topics.length},(_,j)=>topics[(i+j)%topics.length]).find(t=>pools.get(t).length>=n);
  if(!topic)throw Error('Недостаточно уникальных заданий в банке для всех уроков. Уменьши число заданий или выбери больше тем.');
  const questions=pools.get(topic).splice(0,n);
  const subtopics=[...new Set(questions.map(q=>q.subtopic).filter(Boolean))];
  lessons.push({tool:'lesson',student:student.id,title:names[topic]+' — занятие '+(i+1),topic,count:n,invite:study.invite===true,agenda:'Повторить правила; разобрать '+(subtopics.length?subtopics.join(', '):names[topic])+'; решить '+n+' заданий; разобрать ошибки.',questionIds:questions.map(q=>q.id)});
 }
 const reason=requested.length?'Темы выбраны по твоей команде.':'Темы выбраны по числу ошибок в последних тренировках: '+ranked.map(x=>names[x.topic]+' — '+x.errors).join('; ')+'.';
 return {lessons,message:student.name+': '+count+' уроков, по '+n+' разных заданий на урок. '+reason};
}
