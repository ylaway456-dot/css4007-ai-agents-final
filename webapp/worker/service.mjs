import {findTopic} from './timfy/catalog.mjs';
import {analyse,personal} from './analyse.mjs';
import {practiceBank} from './timfy/practice_bank.mjs';
import {practice,topics,Invalid} from './timfy/core.mjs';
import {prepare,coach} from './timfy/practice_coach.mjs';
import {tutor} from './tutor.mjs';
const model='@cf/mistralai/mistral-small-3.1-24b-instruct';
function diagnostic(e){
 const msg=String(e?.message||'');
 const code=[e?.code,e?.status,e?.httpStatusCode,msg.match(/\b(?:50\d\d|30\d\d|40\d\d|429|403|400|503)\b/)?.[0]].find(n=>/^\d{3,5}$/.test(String(n)));
 if(code)return 'CF-'+code;
 if(/quota|neuron|rate limit/i.test(msg))return 'CF-LIMIT';
 if(/timeout|timed out/i.test(msg))return 'CF-TIMEOUT';
 return 'CF-REQUEST';
}
async function generate(ai,sys,question,context=[]){
 if(typeof ai?.run!=='function')throw Error('CF-BINDING');
 let r;
 try{
  r=await ai.run(model,{messages:[{role:'system',content:sys},...context,{role:'user',content:question}],max_tokens:850,temperature:0.2});
 }catch(e){throw Error(diagnostic(e))}
 for(const data of [r,r?.result]){
  if(data?.error)throw Error(diagnostic(data.error));
  for(const v of [data?.response,data?.choices?.[0]?.message?.content,data?.output_text,data?.output?.find?.(item=>item.type==='message')?.content,data]){
   const s=Array.isArray(v)?v.filter(x=>['text','output_text'].includes(x?.type)).map(x=>x.text).join(' '):v;
   if(typeof s==='string'&&s.trim())return s.trim();
  }
 }
 throw Error('CF-EMPTY');
}
export async function run(d,profile,ai){
 if(d.action==='overview')return profile;
 if(d.action==='practice')return practice(d);
 if(d.action==='plan'){
  if(practice(d).status!=='completed')throw new Invalid();
  const data=prepare(d);
  let source='AI';
  async function select(useAI){
   return coach(d,{responses:{create:async p=>{
    const args=useAI?JSON.parse((await generate(ai,'Ты методист по математике. Выбери focus — id одной ошибки из errors или 0, если ошибок нет. Выбери first и second — два разных id из candidates для закрепления. Верни только JSON {"focus":0,"first":1,"second":2} с выбранными числами.',p.input)).replace(/^```(?:json)?|```$/gi,'')):
    {focus:data.errors[0]?.id??0,first:data.candidates[0].id,second:data.candidates[1].id};
    return {output:[{type:'function_call',name:'select_practice_plan',arguments:JSON.stringify(args)}]};
   }}});
  }
  let plan;
  try{if(ai)plan=await select(true)}catch{}
  if(plan?.status!=='completed'){source='rules';plan=await select(false)}
  if(plan.status!=='completed')throw Error('plan');
  return {source,review:plan.review,practice:plan.practice.map(x=>({...x,options:practiceBank.find(q=>q.id===x.id).options})),difficulty:plan.difficulty,target:plan.target};
 }
 const q=d.text;
 if(d.action!=='ask'||typeof q!=='string'||q.trim().length<2||q.length>500)throw new Invalid();
 if(personal(q,d.context)){
  return {text:await analyse(profile,(sys,data)=>generate(ai,sys,JSON.stringify(data)))};
 }
 const topic=findTopic(q);
 const context=[];
 if(d.context!==undefined){
  if(!Array.isArray(d.context)||d.context.length>3)throw new Invalid();
  for(const turn of d.context){
   if(typeof turn?.q!=='string'||typeof turn.a!=='string')throw new Invalid();
   context.push({role:'user',content:turn.q.slice(0,500)},{role:'assistant',content:turn.a.slice(0,2000)});
  }
 }
 if(q.trim()==='Объясни, как складывать логарифмы с одинаковым основанием.')return {text:'**Правило**\nПри одинаковом основании умножь аргументы. Для a > 0, a ≠ 1 и x, y > 0 получим logₐ(x) + logₐ(y) = logₐ(x · y).\n\n**Пример**\nlog₂(4) + log₂(8) = log₂(32) = 5, потому что 2⁵ = 32.\n\nПроверь себя. Чему равно log₃(3) + log₃(9)?'};
 const lesson=await tutor(q,context,(raw,title)=>generate(ai,'Ты репетитор ЕНТ. Объясни только правило по теме «'+title+'» простыми словами в 2–4 предложениях на русском. Пример и упражнения добавит приложение. Не давай сами задания и ответы. Не упоминай личные данные.',raw,context));
 if(lesson)return {text:lesson};
 let reason='CF-BINDING';try{return {text:'ИИ · Mistral · '+(await generate(ai,'Ты Timfy. Только математика ЕНТ. Для простого вопроса дай 2–4 предложения на русском с примером. Если просят подробности, разбери все пункты. У тебя нет доступа к личной информации или оценкам. Не выдумывай их. Не запрашивай личные данные. Учитывай предыдущие реплики. Объясняй по шагам, проверяй вычисления и область определения. Формулы пиши в LaTeX между долларами. До 1200 знаков.',q,context)).slice(0,3000)}}catch(e){reason=/^CF-[A-Z0-9]+$/.test(e.message)?e.message:'CF-REQUEST';console.warn('Timfy AI',reason)}
 const notes={logarithms:'При a > 0, a ≠ 1 и x, y > 0 сумма logₐ(x) + logₐ(y) равна logₐ(xy). Например, log₂(5) + log₂(6,4) = log₂(32) = 5.',powers:'При умножении степеней с одинаковым основанием показатели складываются. Например, 2³ · 2² = 2⁵ = 32.',functions:'Чтобы найти значение функции, подставь аргумент. Если f(x) = 2x + 1, то f(3) = 7.',quadratic_equations:'Для ax² + bx + c = 0, a ≠ 0, вычисли D = b² − 4ac. Если D ≥ 0, то x = (−b ± √D)/(2a).'};
 return {text:'Справка без ИИ ('+reason+'). '+(notes[topic]||'Попробуй запрос «Дай 2 задания по логарифмам» или выбери тренировку.')};
}
