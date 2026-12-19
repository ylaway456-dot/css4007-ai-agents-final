import {paper,points} from './exam.mjs';
import {topics} from './timfy/core.mjs';
import {practiceBank} from './timfy/practice_bank.mjs';
const book=new Map(practiceBank.map(x=>[x.id,x]));
const title=t=>topics[t]||'Пробник ЕНТ';
const isPersonal=/слаб[а-яё]*\s*(?:тем|мест|сторон)|в ч[её]м я слаб|прогресс(?!и)|мои результат|мне повторить|ошибки.*раньше|мои ошибки|что.*повторить|истори[яю] трениров|мои трениров|последн.{0,15}(трениров|попыт|пробник|тест)|анализ.{0,25}(результат|трениров|ошиб|попыт)|план.{0,40}(подготов|трениров|дн|день|дня|повтор)|какие ошибки я|где я ошиб|почему у меня|разбер.{0,12}мо.{1,4} ошиб/iu;
export function personal(q,context){
 return isPersonal.test(q)||(/^(а |и |теперь )?(дай |составь |покажи )?(план|подробнее|разбери ошибки|что дальше)/iu.test(q)&&isPersonal.test(String(context?.at?.(-1)?.q||'')));
}
function example(row,t){
 if(row.total<=4){
  const q=book.get(row.errors[0]);
  return q&&{task:'№'+q.id+' · '+q.question,solution:q.solution.join(' ')};
 }
 if(!row.examples?.length)return;
 const items=paper({topic:row.topic,attempt:row.id,mode:row.total===20?'multi':''});
 for(const [i,...a] of row.examples){
  const q=items[i];
  if(q?.topic!==t||!a.some(x=>x>=0))continue;
  try{
   if(points(q,a)===(q.kind==='single'?1:2))continue;
   const describe=ids=>ids.map((v,j)=>(q.rows?q.rows[j]+' → ':'')+(v===-1?'пропуск':q.options[v])).join('; ');
   return {task:'№'+(i+1)+' · '+(q.context?q.context+'\n':'')+q.question,answer:describe(a),correct:describe(q.key),detail:q.rows?'Проверь соответствие для '+q.rows.filter((_,j)=>q.key[j]!==a[j]).join(', ')+'.':q.kind==='multi'?[a.filter(i=>!q.key.includes(i)).map(i=>'Лишний вариант — '+q.options[i]),q.key.filter(i=>!a.includes(i)).map(i=>'Не отмечено — '+q.options[i])].flat().join('\n'):'',solution:q.solution};
  }catch{}
 }
}
export async function analyse(profile,generate){
 const rows=(profile.recent||[]).slice(0,5);
 const out=[];
 const stats=new Map();
 for(const r of rows){
  const counts=new Map();
  for(const t of r.errors){
   const key=r.total<=4?r.topic:t;
   counts.set(key,(counts.get(key)||0)+1);
  }
  for(const [t,c] of counts){
   const n=c-(r.blanks||[]).filter(x=>x===t).length;
   if(n<1)continue;
   const v=stats.get(t)||{t,count:0,attempts:0,old:false};
   v.count+=n;v.attempts++;v.old||=r.total>4&&!r.v;
   if(!v.sample)v.sample=example(r,t);
   stats.set(t,v);
  }
 }
 const ranked=[...stats.values()].sort((a,b)=>Number(!!b.sample)-Number(!!a.sample)||b.attempts-a.attempts||b.count-a.count);
 const focus=ranked[0]?.t||(!rows.length?profile.weak?.[0]?.topic:null);
 if(rows.length){
  out.push('**Последние тренировки ('+rows.length+')**\n'+rows.map(r=>'• '+title(r.topic)+' — '+r.score+' из '+r.total+(r.blanks?.length?' · пропущено '+r.blanks.length:'')).join('\n'));
 }else if(focus){
  const w=profile.weak[0];out.push('В истории Timfy пока нет тренировок. По данным курса в одной из микротем «'+title(focus)+'» верно '+w.correct+' из '+w.total+'.');
 }else out.push('Пока нет данных, по которым можно назвать слабую тему.');
 if(!focus){
  if(rows.length)out.push(rows.every(r=>r.score===r.total)?'Все показанные работы выполнены на полный балл.':'Есть пропуски. По ним нельзя определить, где именно ты ошибаешься.');
  return out.concat('**План на 3 дня**','**День 1.** Выбери тему, которая вызывает сомнения. Реши 4 задания в адаптивном режиме без пропусков.','**День 2.** Разбери решения и пройди 10 заданий с множественным выбором по этой теме.','**День 3.** Пройди пробник из 40 заданий и отметь темы, где потеряны баллы.').join('\n\n');
 }
 if(ranked.length){
  out.push('**Что повторить**\n'+ranked.slice(0,3).map(v=>'• '+title(v.t)+' — заданий с потерей баллов: '+v.count+', тренировок: '+v.attempts+'.').join('\n'));
  if(ranked.some(v=>v.old))out.push('В старых тестах пропуски и неверные ответы записаны вместе. Причину потери баллов по одной оценке определить нельзя.');
 }
 const sample=ranked[0]?.sample;
 const pool=practiceBank.filter(x=>x.topic===focus&&x.difficulty==='easy').slice(0,4);
 let chosen=pool[0];
 if(sample&&pool.length>1){
  try{
   const raw=await generate('Выбери одно базовое задание для закрепления того же навыка после разбора. Верни только JSON {"id":число} из списка.',{task:sample.task,options:pool.map(({id,question})=>({id,question}))});
   const id=JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/gi,'')).id;
   chosen=pool.find(q=>q.id===id)||chosen;
  }catch{}
 }
 if(sample)out.push('**Разбор задания из истории**\n'+sample.task+'\n'+(sample.answer?'Твой выбор — '+sample.answer+'\nВерно — '+sample.correct+'\n'+(sample.detail?sample.detail+'\n':''):'')+sample.solution);
 else out.push('**Пример из банка для повторения**\n'+chosen.question+'\n'+chosen.solution.join(' '));
 const second=ranked[1]?.t;
 return out.concat('**План на 3 дня**',
 '**День 1 · '+title(focus)+'.** '+(sample?'Реши самостоятельно. '+chosen.question:'Закрой разбор и реши пример ещё раз.')+' Затем пройди два адаптивных раунда. Цель — 3 из 4.',
 '**День 2 · '+title(focus)+'.** Реши 10 заданий с множественным выбором. Для каждого пропущенного или лишнего варианта запиши проверку. '+(second?'Затем пройди 4 адаптивных задания по теме «'+title(second)+'».':'Повтори два самых трудных задания без подсказки.'),
 '**День 3 · Проверка.** Пройди 20 заданий по теме «'+title(focus)+'» без подсказок. '+(rows.some(r=>r.topic===focus&&r.total===26)?'Сравни результат с предыдущей попыткой на 26 баллов.':'Запиши результат из 26 баллов.')+' Разбери два задания с наибольшей потерей баллов, если они есть.').join('\n\n');
}
