import {scene} from './sets.mjs';
import {topics,Invalid} from './timfy/core.mjs';
import {practiceBank} from './timfy/practice_bank.mjs';
const check=x=>{if(!x)throw new Invalid()};
function random(seed){
 let s=2166136261;
 for(const c of seed)s=Math.imul(s^c.charCodeAt(0),16777619);
 return list=>{
  const copy=[...list];
  for(let i=copy.length-1;i>0;i--){
   s=(Math.imul(1664525,s)+1013904223)>>>0;
   const j=Math.floor(s/4294967296*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];
  }return copy;
 };
}
function numbers(a,shuffle,more=[]){
 const options=[a,...more];
 for(const x of shuffle([a+1,a-1,a+2,a+3,a+5,a*2,a*3,a-2,Math.floor(a/2),a+10])){
  if(options.length===4)break;
  if(!options.includes(x)&&(a<0||x>=0))options.push(x);
 }
 return shuffle(options);
}
function single(topic,question,value,solution,shuffle,context){
 const v=numbers(value,shuffle);
 return {topic,question,context,kind:'single',options:v.map(String),key:[v.indexOf(value)],solution};
}
function build(topic,n,kind,shuffle,count){
 const [intro,l,x,m,y,r,z,why]=scene(topic,n);
 const pairs=shuffle([[l,x],[m,y],[r,z]]);
 const solution=why+'\n'+pairs.map(([a,b])=>a+' — '+b).join('\n');
 if(kind==='single')return single(topic,intro+' Найдите значение. '+pairs[0][0]+'.',pairs[0][1],solution,shuffle);
 if(kind==='match'){
  const [a,b]=[pairs[0],pairs.find(p=>p[1]!==pairs[0][1])];
  const opts=numbers(a[1],shuffle,[b[1]]);
  return {topic,kind,question:intro+' Установите соответствие.',rows:[a[0],b[0]],options:opts.map(String),key:[opts.indexOf(a[1]),opts.indexOf(b[1])],solution};
 }
 const selected=shuffle([0,1,2]).slice(0,count);
 if(n%2===0&&new Set([x,y,z]).size===3){
  const correct=selected.map(i=>pairs[i][1]);
  const pool=new Set([x,y,z]);
  for(let i=1;pool.size<12;i++)for(const base of [x,y,z])pool.add(base+i);
  const opts=shuffle([...correct,...shuffle([...pool].filter(v=>!correct.includes(v))).slice(0,6-count)]);
  const question=intro+' Выберите все числа, которые получаются для следующих величин.\n'+selected.map(i=>'• '+pairs[i][0]).join('\n');
  return {topic,kind,question,options:opts.map(String),key:correct.map(v=>opts.indexOf(v)),solution};
 }
 const cells=pairs.flatMap(([name,val],i)=>{
  const [a,b]=shuffle([1,2,3,5,10,-1].filter(x=>val+x>=0||val<0));
  return [[name+' = '+(selected.includes(i)?val:val+b),selected.includes(i)],[name+' = '+(val+a),false]];
 });
 const opts=shuffle(cells);
 return {topic,kind,question:intro+' Выберите все верные утверждения.',options:opts.map(x=>x[0]),key:opts.flatMap((x,i)=>x[1]?[i]:[]),solution};
}
function story(n,shuffle){
 if(n%2===0){
 const c=n+8,base=c*3;
 const text=`В зале 12 рядов. В первом ряду ${c} мест, в каждом следующем на 2 больше. На концерт проданы все билеты по ${base*100} ₸. Организаторы направили четверть выручки на аренду.`;
 return [['arithmetic','Сколько мест в шестом ряду?',c+10,'Прибавьте пять разностей к первому члену.'],['arithmetic','Сколько мест в последнем ряду?',c+22,'Прибавьте 11 · 2 к первому члену.'],['arithmetic','Сколько мест во всём зале?',12*(c+11),'Среднее первого и последнего членов умножьте на 12.'],['percent','Сколько тенге потратили на аренду?',300*base*(c+11),'Умножьте число мест на цену и разделите на 4.'],['percent','Сколько тенге осталось после оплаты аренды?',900*base*(c+11),'Умножьте полную выручку на 0,75.']].map(args=>single(...args,shuffle,text));
 }
 const a=n+5,b=n+2,price=100*n+500;
 const context=`На школьной ярмарке установили прямоугольную площадку ${a} × ${b} м. Вдоль всей границы натянут шнур. Билет стоит ${price} ₸. За первый час продали 20 билетов, за второй — на 25% больше. Расходы составили 40% выручки за оба часа.`;
 return [
 ['quad','Сколько метров шнура потребовалось?',2*(a+b),'Сложите длину и ширину и умножьте на 2.'],
 ['quad','Чему равна площадь площадки в м²?',a*b,'Перемножьте длину и ширину.'],
 ['percent','Сколько тенге выручили во второй час?',25*price,'Во второй час купили 20 · 1,25 = 25 билетов. Умножьте на цену.'],
 ['percent','Какова сумма расходов в тенге?',18*price,'Всего 45 билетов. Умножьте 45 на цену и на 0,4.'],
 ['percent','Сколько тенге осталось после расходов?',27*price,'После расходов осталось 60% выручки за 45 билетов.']
 ].map(args=>single(...args,shuffle,context));
}
export function paper({topic,attempt,mode=""}){
 check(typeof attempt==='string'&&/^[a-f0-9-]{36}$/.test(attempt)&&typeof topic==='string'&&(topic==='exam'||Object.hasOwn(topics,topic)));
 const shuffle=random(attempt+topic),all=topic==='exam',list=[];
 const keys=shuffle(Object.keys(topics)),deck=shuffle(Array.from({length:24},(_,i)=>i+1));
 check(mode===""||mode==="multi"&&!all);
 if(mode==="multi")return shuffle([1,1,2,2,2,2,3,3,3,3]).map(c=>build(topic,deck.pop(),"multi",shuffle,c));
 const old=shuffle(practiceBank.filter(q=>all||q.topic===topic));
 const used=new Set();
 for(const q of old){
  if(all&&used.has(q.topic))continue;
  used.add(q.topic);
  const choices=shuffle(q.options);
  list.push({kind:'single',topic:q.topic,question:q.question,options:choices,key:[choices.indexOf(q.options[q.correctAnswer])],solution:q.solution.join('\n')});
  if(list.length===(all?25:9))break;
 }
 if(all)list.push(...story(deck.pop(),shuffle));
 else for(let j=0;j<5;j++)list.push(build(topic,deck.pop(),'single',shuffle));
 for(const kind of ['match','multi']){
  const counts=shuffle([1,2,3,2,3].slice(0,all?5:3));
  for(const count of counts)list.push(build(all?keys.pop():topic,deck.pop(),kind,shuffle,count));
 }
 return list;
}
export function points(q,a){
 check(Array.isArray(a)&&a.every(i=>Number.isInteger(i)&&i>=(q.kind==='match'?-1:0)&&i<q.options.length));
 if(q.kind==='match'){
  check(a.length===0||a.length===2);
  return a.filter((x,i)=>x===q.key[i]).length;
 }
 check(new Set(a).size===a.length&&a.length<=(q.kind==='single'?1:6));
 const hits=a.filter(i=>q.key.includes(i)).length,wrong=a.length-hits;
 if(q.kind==='single')return hits;
 if(hits===q.key.length&&!wrong)return 2;
 return wrong<=1&&hits>=Math.max(1,q.key.length-1)?1:0;
}
export function exam(d){
 const items=paper(d);
 if(d.action==='paper')return {items:items.map(({key,solution,...v})=>v)};
 check(Array.isArray(d.answers)&&d.answers.length===items.length);
 const feedback=items.map((q,i)=>({topic:q.topic,key:q.key,solution:q.solution,score:points(q,d.answers[i]),max:q.kind==='single'?1:2}));
 return {feedback,score:feedback.reduce((s,x)=>s+x.score,0),total:feedback.reduce((s,x)=>s+x.max,0)};
}
