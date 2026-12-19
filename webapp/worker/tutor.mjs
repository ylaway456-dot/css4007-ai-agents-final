import {findTopic} from './timfy/catalog.mjs';
import {practiceBank} from './timfy/practice_bank.mjs';
import {topics} from './timfy/core.mjs';
const amounts={один:1,одно:1,одну:1,два:2,две:2,три:3,четыре:4,пять:5,шесть:6,семь:7,восемь:8,девять:9,десять:10};
const task='(?:задани[а-я]*|задач[а-я]*|упражнени[а-я]*|пример[а-я]*)';
const num='(\\d+|'+Object.keys(amounts).join('|')+')';
const countRE=new RegExp('(?:^|[^а-я0-9])'+num+'\\s+(?:[а-я-]+\\s+){0,3}'+task+'(?![а-я])','gu');
const normalize=q=>q.toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ').trim();
const flip=q=>/неравен/.test(q)&&(/отрицательн|на минус|на [−-]\d/.test(q)&&/дел|умнож/.test(q)||/меня.{0,12}знак|знак.{0,12}меня/.test(q));
const why='**Почему меняется знак**\nПредставь числовую прямую. Чем правее число, тем оно больше. Сравни 2 и 6. Сначала 2 < 6. Разделим оба числа на 2 и получим 1 < 3. А при делении на −2 оба результата ещё и отражаются относительно нуля. Теперь −1 правее −3, поэтому −1 > −3.\n\n**Пример**\n−3x > 12\nДелим обе части на −3 и меняем > на <. Получаем x < −4.\nПроверим на x = −5. Тогда −3 · (−5) = 15, а 15 > 12. Всё сходится.';
const exercises={
 easy:['−2x > 10','−5x ≤ −15','−4x < 8','−7x ≥ 14','−6x < −18','−9x ≤ 36','−3x ≥ −21','−8x > 16','−5x < −25','−4x ≥ 12'],
 medium:['7 − 3x < 16','5 − 2x ≥ −3','−4x + 6 ≤ 18','8 − 5x > −7','−6x − 9 ≥ 15','12 − 4x ≤ 0','3 − 7x < 24','9 − 8x > 1','−2x + 4 ≥ 18','−5x − 8 < 7'],
 hard:['4 − 3x ≤ 2x + 19','−2(x − 3) > 3x − 4','5 − 4(x + 2) ≥ 2x + 9','3(2 − x) < x + 14','−2x + 7 ≥ 5x − 14','6 − 3(x + 1) ≤ 2x + 8','−4(2x − 1) > 2x + 24','7 − 6x < 2(x − 5)','−3(x + 2) ≥ 2x − 1','2 − 5(x − 1) ≤ 3x + 15']
};
export async function tutor(raw,context,explain){
 const q=normalize(raw);
 const last=context.filter(x=>x.role==='user').reverse().map(x=>normalize(x.content)).find(s=>findTopic(s))||'';
 const more=/(?:^| )еще |аналогичн|похож/.test(q);
 const direct=findTopic(q);
 const topic=direct||findTopic(last);
 const matched=[...q.matchAll(countRE)].at(-1);
 const token=matched?.[1]||q.match(new RegExp('еще '+num+'(?![а-я0-9])'))?.[1];
 const requested=amounts[token]??Number(token||(/(?:дай|пришли|подбери) (?:задание|задачу|упражнение)(?: |$|[.!])/u.test(q)?1:2));
 const mixed=/объясн|поясн|почему|не понима|разбер|покажи.{0,10}пример|приведи.{0,10}пример|расскаж/.test(q);
 const wants=!!(matched||more&&token||/(дай|подбери|пришли|составь|предложи|покажи|хочу|нужн|еще).{0,100}(задани|задач|упражнени|примеры)/.test(q));
 const special=topic==='inequality'&&(flip(q)||!direct&&flip(last)&&wants)&&!/(?:не меня|положительн|без деления)/.test(q);
 if(!wants){
  if(special&&mixed&&!/реши|проверь/.test(q)&&!/[<>≥≤]/.test(q))return why;
  return;
 }
 if(!topic)return;
 if(!Number.isSafeInteger(requested)||requested<1)return 'Укажи количество заданий от 1 до 10.';
 const limit=Math.min(10,requested);
 const diff=q.match(/(сложн|трудн|средн|легк|прост|базов)[а-я]* (?:задани|задач|упражнени|пример|уровн)/)?.[1];
 const level=!diff?'any':/сложн|трудн/.test(diff)?'hard':diff==='средн'?'medium':'easy';
 const sections=[];
 let items;
 const history=context.filter(x=>x.role==='assistant').map(x=>x.content).join('\n');
 if(special){
  if(mixed)sections.push(why);
  const variants=level==='any'?exercises.easy.flatMap((v,i)=>[v,exercises.medium[i],exercises.hard[i]]):exercises[level];
  items=variants.filter(v=>!more||!history.includes(v)).slice(0,limit).map(v=>'Реши неравенство '+v+'.');
 }else{
  const pool=practiceBank.filter(x=>x.topic===topic);
  let list=pool.filter(x=>(level==='any'||x.difficulty===level)&&(!more||!history.includes('№'+x.id+' ')));
  if(mixed){
   const demo=pool.find(x=>!list.includes(x))||list.at(-1);
   list=list.filter(x=>x!==demo);
   let intro='';
   try{intro=await explain(raw,topics[topic])}catch{}
   if(intro&&intro.length<1100)sections.push('**Объяснение · ИИ**\n'+intro);
   sections.push('**Пример с разбором**\n'+demo.question+'\n'+demo.solution.join('\n'));
  }
  items=list.slice(0,limit).map(x=>'№'+x.id+' '+x.question);
 }
 if(!items.length)return sections.concat('Новых заданий с такими условиями сейчас нет. Попробуй другой уровень.').join('\n\n');
 sections.push('**Самостоятельная работа · '+items.length+' из '+requested+'**\n'+items.map((v,i)=>(i+1)+'. '+v).join('\n'));
 if(requested>10)sections.push('За один раз выдаю до 10 заданий.');
 else if(items.length<requested)sections.push('Это все доступные задания по выбранным условиям.');
 return sections.join('\n\n');
}
