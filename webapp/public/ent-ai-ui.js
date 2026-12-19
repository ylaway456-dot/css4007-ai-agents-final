import katex from './timfy-math/katex.js';
const mathStyle=document.createElement('link');
mathStyle.rel='stylesheet';
mathStyle.href=new URL('./timfy-math/katex.min.css',import.meta.url).href;
document.head.append(mathStyle);
const layout=document.createElement('style');
layout.textContent=`
#timfy #ai-answer{line-height:1.65;white-space:pre-line}
#timfy .katex{font-size:1.12em;white-space:nowrap;overflow-wrap:normal}
#timfy .katex-display{margin:0;text-align:left}
#timfy .katex-display>.katex{text-align:left}
#timfy .formula-block{display:block;max-width:100%;overflow-x:auto;padding:10px 2px;margin:5px 0;scrollbar-width:thin}
#timfy .formula-inline{display:inline-block;max-width:100%;overflow-x:auto;vertical-align:middle;padding:2px 0}
#timfy strong{font-weight:750;color:#23204e}
`;
document.head.append(layout);
function showSolution(box,text){
 box.replaceChildren();
 const chunks=String(text).trim().split(/(\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g);
 let strong=false;
 chunks.forEach((chunk,i)=>{
  if(i%2){
   const block=chunk.startsWith('\\[')||chunk.startsWith('$$');
   const n=chunk.startsWith('$')&&!block?1:2;
   const math=chunk.slice(n,-n).trim();
   const node=document.createElement('span');
   node.className=block?'formula-block':'formula-inline';
   try{
    katex.render(math,node,{displayMode:block,trust:false,maxExpand:250,maxSize:12,throwOnError:true,strict:'ignore'});
   }catch{node.textContent=math}
   box.append(node);return;
  }
  if(/^(\\\[|\$\$)/.test(chunks[i+1]||''))chunk=chunk.trimEnd();
  if(/^(\\\[|\$\$)/.test(chunks[i-1]||''))chunk=chunk.trimStart();
  chunk.replace(/^#{1,4} +(.+)$/gm,'**$1**').replace(/^[ \t]*[-*] +/gm,'• ').split('**').forEach((s,k)=>{
   if(k)strong=!strong;
   if(!s)return;
   if(!strong)box.append(document.createTextNode(s));
   else{const b=document.createElement('strong');b.textContent=s;box.append(b)}
  });
 });
}
import {names,groups} from './catalog.js?v=16';
const levels={easy:'базовый',medium:'средний',hard:'сложный'};
const by=id=>document.getElementById(id);
const el=(tag,text,cls='')=>{const node=document.createElement(tag);node.className=cls;node.textContent=text;return node};
const button=(label,fn,style='')=>{const b=el('button',label,style);b.type='button';b.onclick=fn;return b};
export function start(request,profile,uid){
 const draftKey='timfy-v1:'+uid, drafts=new Map();
 const key=(topic,mode='')=>topic+':'+mode;
 let parked=null;
 try{
  const saved=JSON.parse(sessionStorage.getItem(draftKey));
  for(const d of saved?.drafts||[saved])if(d?.attempt&&Array.isArray(d.answers))drafts.set(key(d.topic,d.mode),d);
 }catch{}
 function save(d,id){
  id=d?key(d.topic,d.mode):id;
  drafts.delete(id);if(d)drafts.set(id,d);
  try{sessionStorage.setItem(draftKey,JSON.stringify({drafts:[...drafts.values()]}))}
  catch{by('ai-alert').textContent='Черновик доступен до обновления страницы.'}
 }
 function park(){
  if(panel.querySelector('form')){
   parked={title:panel.querySelector('h2')?.textContent,nodes:[...panel.childNodes]};
  }
 }
 function decision(anchor,title,description,yes,accept,no='Вернуться к заданиям'){
  panel.querySelector('.decision')?.remove();
  const box=el('section','','decision');
  box.setAttribute('role','group');box.setAttribute('aria-label',title);
  const back=button(no,()=>{box.remove();anchor.focus()});
  const ok=button(yes,e=>{box.remove();accept(e)},'ai-primary');
  box.append(el('strong',title),el('p',description),back,ok);
  anchor.after(box);back.focus({preventScroll:true});box.scrollIntoView({block:'nearest'});
  box.onkeydown=e=>{if(e.key==='Escape')back.click()};
 }
 const panel=by('ai-training'), initial=panel.innerHTML, answer=by('ai-answer');
 by('ai-status').textContent=profile.last?'Последняя практика по математике · '+profile.last.correct+' из '+profile.last.total+' верно':'Выбери тему для тренировки или пройди пробник из 40 заданий.';
 by('ai-work').hidden=false;
 let busy=false;
 async function run(action,fn){
  if(busy)return;
  busy=true;by('ai-alert').textContent='';
  const b=action?.currentTarget;
  const caption=b?.textContent;
  if(b)b.textContent='Подожди…';
  const buttons=[...panel.querySelectorAll('button,.examcard input')];
  buttons.forEach(x=>x.disabled=true);
  try{await fn()}
  catch(e){
   const alert=by('ai-alert');
   alert.textContent=e.code==='functions/resource-exhausted'?'Лимит запросов. Попробуй через минуту.':e.code==='functions/permission-denied'?'Доступ закрыт. Обнови страницу.':'Не удалось получить ответ. Проверь соединение и попробуй ещё раз.';
   alert.scrollIntoView({block:'nearest'});
  }finally{busy=false;buttons.forEach(x=>x.disabled=false);if(b)b.textContent=caption}
 }
 const message=by('ai-message'),context=[];
 const clear=button('Очистить чат',()=>{pending=null;document.querySelectorAll('#ai-form button,[data-ask]').forEach(x=>x.disabled=false);context.length=0;answer.replaceChildren();answer.hidden=clear.hidden=true;message.value='';message.focus()});
 clear.id='clear-chat';clear.hidden=true;answer.after(clear);
 let pending=null;
 async function ask(e,text){
  if(pending)return;
  if(text.length<2){message.focus();return}
  const question=el('div',text,'student-q'),bubble=el('div','Готовлю ответ…','waiting');
  pending=bubble; bubble.setAttribute('role','status');
  const controls=document.querySelectorAll('#ai-form button,[data-ask]');
  controls.forEach(x=>x.disabled=true);
  answer.hidden=clear.hidden=false;answer.append(question,bubble);
  while(answer.childElementCount>12){answer.firstChild.remove();answer.firstChild.remove()}
  answer.scrollTop=answer.scrollHeight;
  if(message.value.trim()===text)message.value=''; message.placeholder='Уточни решение или задай новый вопрос';
  const timer=setTimeout(()=>{if(bubble.isConnected)bubble.textContent='Ещё думаю. Можешь закрыть чат и продолжить тренировку.'},4200);
  try{
   const r=await request({action:'ask',text,context:[...context]});
   if(!bubble.isConnected)return;
   context.push({q:text,a:r.text});if(context.length>3)context.shift();
   bubble.className='reply';bubble.replaceChildren();showSolution(bubble,r.text);
   if(profile.bot&&r.text.includes('План на 3 дня')&&!panel.querySelector('.examnav,form')){
    const target=Object.keys(names).find(t=>r.text.includes('День 1 · '+names[t]+'.'));
    if(target)bubble.append(button('Начать · '+names[target],()=>{if(busy||panel.querySelector('.examnav,form'))return;by('coach').close();choose(target)}));
   }
  }catch(err){
   bubble.className='reply';
   bubble.textContent=err.code==='functions/resource-exhausted'?'Лимит запросов. Попробуй через минуту.':'Не удалось получить ответ. Проверь доступ и соединение.';
   bubble.append(button('Повторить запрос',ev=>{if(pending)return;question.remove();bubble.remove();ask(ev,text)}));
  }finally{
   clearTimeout(timer);
   if(pending===bubble){pending=null;controls.forEach(x=>x.disabled=false)}
  }
 }
 by('ai-form').onsubmit=e=>{e.preventDefault();ask({currentTarget:e.submitter},message.value.trim())};
 document.querySelectorAll('[data-ask]').forEach(b=>b.onclick=e=>{message.value=b.dataset.ask;ask(e,message.value)});
 const past=el('details','','past');
 function refresh(rows){
  profile.recent=rows||[];
  past.replaceChildren(el('summary','История тренировок · '+profile.recent.length));
  if(!profile.recent.length)past.append(el('p','Здесь появятся результаты завершённых тренировок.'));
  for(const r of profile.recent){
   const line=el('div',(names[r.topic]||'Пробник ЕНТ')+' · '+r.score+' из '+r.total,'row');
   line.append(el('small',new Date(r.at).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})+(r.total===2?' · Закрепление':'')+(r.total>4?(r.errors.length?' · Повторить — '+[...new Set(r.errors)].map(t=>names[t]).join(', '):' · Всё верно'):r.errors.length?' · Ошибки №'+r.errors.join(', '):' · Без ошибок')));
   past.append(line);
  }
  const last=profile.recent[0];
  if(last)by('ai-status').textContent='Последняя попытка · '+(names[last.topic]||'Пробник ЕНТ')+' · '+last.score+' из '+last.total;
 }
 refresh(profile.recent);
 function topics(){
  park();
  panel.innerHTML=initial;
  const first=profile.recent.slice(0,5).flatMap(x=>{
   if(x.total<=4)return x.errors.length?[x.topic]:[];
   const arr=x.errors.slice();for(const t of x.blanks||[]){const i=arr.indexOf(t);if(i>=0)arr.splice(i,1)}return arr;
  })[0]||profile.weak[0]?.topic;
  const list=by('ai-topics');
  const pick=t=>button(names[t]+' →',()=>choose(t));
  if(parked)list.before(button('Продолжить раунд · '+parked.title,()=>{
   panel.replaceChildren(...parked.nodes);parked=null;
  },'resume'));
  const pending=[...drafts.values()].reverse();
  const exam=drafts.get(key('exam'));
  const full=button(exam?'Новый пробник ЕНТ →':'Начать пробник ЕНТ  →',e=>exam?panel.querySelector('.exam-new').click():run(e,()=>begin('exam')),'ai-primary');
  for(const d of pending){
   const row=el('div','','draft-row');
   const name=(names[d.topic]||'Пробник ЕНТ')+(d.topic==='exam'?'':d.mode==='multi'?' · 10 заданий':' · 20 заданий');
   const done=d.answers.filter(a=>a.length&&!a.includes(-1)).length;
   const resume=button('Продолжить · '+name+' · №'+(d.index+1)+' · '+done+' из '+d.answers.length,e=>run(e,()=>begin(d.topic,d.mode,d)),'resume');
   const fresh=button('Новый вариант',()=>decision(row,name+' · новый вариант','Ответы в этом черновике будут заменены. Остальные работы сохранятся.','Начать заново',()=>run(null,()=>begin(d.topic,d.mode,null)),'Оставить черновик'),'fresh');
   row.tabIndex=-1;row.append(resume,fresh);
   if(d.topic==='exam'){fresh.classList.add('exam-new');fresh.hidden=true}
   list.before(row);
  }
  list.before(full,el('h2','По темам'),el('p','45 тем · Выбери тему и режим тренировки.'));
  const search=el('input','','topicSearch');search.type='search';search.placeholder='Найти тему, например «векторы»';search.setAttribute('aria-label','Поиск темы');
  const target=el('div','');list.append(search,target);
  const norm=s=>s.toLowerCase().replaceAll('ё','е');
  function draw(){
   target.replaceChildren();
   const term=norm(search.value.trim());
   if(!term&&first){const b=pick(first);b.textContent='Повторить · '+names[first]+' →';target.append(b)}
   for(const [section,ids] of Object.entries(groups)){
    const filtered=ids.filter(t=>norm(section+' '+names[t]).includes(term));
    if(!filtered.length)continue;
    const block=el('details','','topic-group');block.open=Boolean(term);
    const label=el('summary',section);label.append(el('span',String(filtered.length)));
    block.append(label,...filtered.map(pick));target.append(block);
    block.ontoggle=()=>{if(block.open&&!term)for(const b of target.querySelectorAll('details'))if(b!==block)b.open=false};
   }
   if(!target.children.length)target.append(el('p','Попробуй часть названия или очисти поиск.'));
  }
  search.oninput=draw;draw();
  by('ai-note').textContent='Черновик длинного теста доступен в этой вкладке до выхода.';
  panel.append(el('small','Сохраняем результаты последних 20 попыток в профиле. Оценки курса не меняются.'));
 }
 const restart=()=>button('Выбрать другую тему',topics);
 function format(node,text){
  const math=text.replace(/log_\(([^)]+)\)/g,(_,base)=>'$\\log_{'+base.replace(',','{,}')+'}$')
   .replace(/log([₀-₉])/gu,(_,v)=>'$\\log_{'+('₀₁₂₃₄₅₆₇₈₉'.indexOf(v))+'}$')
   .replace(/(\d+|\([^()]+\))\^(\([^)]+\)|\w+)/g,(_,a,b)=>'$'+a+'^{'+b.replace(/[()]/g,'').replace('−','-')+'}$');
  showSolution(node,math);return node;
 }
 function feedback(q){
  return format(el('div','','ai-review'),q.correct?'№'+q.id+' · Верно':'**№'+q.id+' · '+q.subtopic+'**\nТвой ответ — '+q.chosen+'\nВерный ответ — '+q.expected+'\n'+q.steps.join('\n'));
 }
 function result(box,data){
  if(data.saved)refresh(data.recent);
  box.append(el('small',data.saved?'Сохранено в истории':'Не удалось сохранить результат в профиле. Сделай снимок экрана.',data.saved?'save':'warn'));
 }
 function quiz(items,title,submit){
  const form=el('form','');form.append(el('p',title));
  for(const q of items){
   const field=el('fieldset','');field.append(format(el('legend',''),'№'+q.id+'. '+q.question));
   q.options.forEach((v,i)=>{
    const line=el('label',''),input=document.createElement('input');
    input.type='radio';input.required=true;input.name=String(q.id);input.value='ABCD'[i];
    line.append(input,format(el('span',''),input.value+') '+v));field.append(line);
   });form.append(field);
  }
  const send=el('button','Проверить ответы','ai-primary');form.append(send);
  form.onsubmit=e=>{e.preventDefault();const answers=new FormData(form);
   const pair=items.map(({id})=>({id,answer:answers.get(String(id))}));
   run({currentTarget:send},()=>submit(pair,form))};
  return form;
 }
 async function round(topic,submissions,attempt){
  const data=await request({action:'practice',topic,submissions,attempt});
  panel.replaceChildren(el('h2',names[topic]));
  for(const item of data.history){
   const block=el('details','');block.open=item===data.history.at(-1);
   block.append(el('summary','Раунд '+item.round+' · '+levels[item.difficulty]+' · '+item.score+' из 2'));
   for(const q of item.feedback)block.append(feedback(q));
   panel.append(block);
  }
  if(data.status==='completed'){
   panel.append(el('h2','Итого · '+data.history.reduce((n,r)=>n+r.score,0)+' из 4'));
   result(panel,data);
   const plan=button('Получить план от Timfy AI',e=>run(e,async()=>{
    const p=await request({action:'plan',topic,submissions,attempt});
    const box=el('div','');box.append(el('small',p.source==='AI'?'План от ИИ':'План по правилам Timfy · без ИИ'));
    const q=p.review;
    if(q)box.append(format(el('div','','ai-review'),'**Повтори №'+q.id+' · '+q.subtopic+'**\n'+q.question+'\n'+q.steps.join('\n')));
    if(p.difficulty!==p.target)box.append(el('p','На нужном уровне осталось меньше двух новых заданий. Подобрали ближайший уровень.'));
    box.append(el('h2','Закрепление · '+levels[p.difficulty]));
    const id=crypto.randomUUID();
    box.append(quiz(p.practice,'Реши ещё два задания из плана.',async(extra,form)=>{
      const r=await request({action:'extra',topic,submissions,extra,attempt,extraId:id});
      const done=el('div','');done.append(el('p','Верно '+r.feedback.filter(x=>x.correct).length+' из 2'),...r.feedback.map(feedback));
      result(done,r);form.replaceWith(done);done.scrollIntoView({block:'nearest'});
    }));
    plan.replaceWith(box);box.scrollIntoView({block:'start'});
   }),'ai-primary');
   if(profile.bot)panel.append(plan,el('small','Для подбора заданий передаём Cloudflare Workers AI результаты и ошибки без имени и почты.'));panel.append(restart());
  }else if(data.status==='awaiting_answers'){
   panel.append(quiz(data.questions,'Раунд '+(submissions.length+1)+' из 2 · Уровень — '+levels[data.difficulty],pair=>round(topic,[...submissions,pair],attempt)),restart());
  }else panel.append(el('p','Нет новой пары заданий.'),restart());
  if(Math.abs(panel.getBoundingClientRect().top)>80)panel.scrollIntoView({block:'start'});
 }
 function choose(topic){
  panel.replaceChildren(el('h2',names[topic]),el('p','14 с одним ответом, 3 на соответствие, 3 с выбором одного или нескольких ответов.'),
   button('20 заданий · 26 баллов',e=>run(e,()=>begin(topic)),'ai-primary'),
   button('10 заданий · множественный выбор',e=>run(e,()=>begin(topic,'multi'))),
   button('Адаптивный режим · 2 раунда по 2',e=>{if(parked)decision(e.currentTarget,'Начать новый раунд?','Текущая короткая тренировка не завершена. Новый раунд заменит её.','Начать раунд',()=>run(null,async()=>{await round(topic,[],crypto.randomUUID());parked=null}),'Отмена');else run(e,()=>round(topic,[],crypto.randomUUID()))}),restart());
  if(Math.abs(panel.getBoundingClientRect().top)>80)panel.scrollIntoView({block:'start'});
 }
 async function begin(topic,mode='',resume=drafts.get(key(topic,mode))){

  const attempt=resume?.attempt||crypto.randomUUID(),full=topic==='exam';
  const {items}=await request({action:'paper',attempt,topic,mode});
  park();
  const answers=resume?.answers||items.map(()=>[]);
  const name=names[topic]||'Пробник ЕНТ';
  let index=resume?.index||0;
  const answered=i=>answers[i].length>0&&!answers[i].includes(-1);
  const letters='ABCDEF';
  function render(){
   const q=items[index],match=q.kind==='match',multi=q.kind==='multi';
   const nav=el('div','','examnav'),progress=el('small','');
   const count=()=>{save({topic,attempt,mode,index,answers});progress.textContent='Отвечено '+items.filter((_,i)=>answered(i)).length+' из '+items.length;
    [...nav.children].forEach((b,i)=>{b.className=i===index?'here':answered(i)?'done':''})};
   items.forEach((item,i)=>nav.append(button(String(i+1),()=>{index=i;render()})));
   count();
   const card=el('section','','examcard');
   const hint=el('div','','limit-note');hint.setAttribute('role','status');
   card.append(el('small','№ '+(index+1)+'  ·  '+(match?'Две пары':multi?'Выбери от 1 до 3 ответов':q.context?'По условию · один ответ':'Один ответ')+'  ·  '+(match||multi?'2 балла':'1 балл')));
   if(q.context)card.append(el('div',q.context,'ai-review'));
   card.append(format(el('h3',''),q.question));
   (q.rows||['']).forEach((row,j)=>{
    const field=el('fieldset','');
    if(match)field.append(format(el('legend',''),letters[j]+') '+row));
    q.options.forEach((value,i)=>{
     const label=el('label',''),input=el('input','');
     input.type=multi?'checkbox':'radio';input.name='choice'+j;input.checked=match?answers[index][j]===i:answers[index].includes(i);
     input.onchange=()=>{
      if(multi&&input.checked&&answers[index].length>=3){input.checked=false;hint.textContent='Уже выбрано три ответа. Сними одну отметку, чтобы выбрать другой вариант.';return}
      panel.querySelector('.decision')?.remove();hint.textContent="";if(multi)answers[index]=input.checked?[...answers[index],i]:answers[index].filter(x=>x!==i);
      else if(match){if(!answers[index].length)answers[index]=[-1,-1];answers[index][j]=i}
      else answers[index]=[i];
      count();
     };
     label.append(input,format(el('span',''),(match?i+1:letters[i])+') '+value));field.append(label);
    });
    card.append(field);if(multi)card.append(hint);
   });
   const actions=el('div','','examactions');
   if(index)actions.append(button('Назад',()=>{index--;render()}));
   actions.append(button('Сбросить',()=>{answers[index]=[];render()}));
   if(index<items.length-1)actions.append(button('Далее →',()=>{index++;render()},'ai-primary'));
   panel.replaceChildren(el('h2',name),progress,nav,card,actions,button('Завершить и проверить',e=>{
    const left=items.filter((_,i)=>!answered(i)).length;
    decision(e.currentTarget,'Проверить работу?', 'Отвечено '+(items.length-left)+' из '+items.length+'. '+(left?'Осталось без полного ответа — '+left+'. ':'')+'После проверки изменить ответы нельзя.','Сдать работу',()=>run(null,async()=>{
     const r=await request({action:'grade',attempt,topic,mode,answers});
     save(null,key(topic,mode));panel.replaceChildren(el('h2',name+' · '+r.score+' из '+r.total));
     result(panel,r);
     const losses={};
     r.feedback.forEach((f,i)=>{if(answers[i].some(v=>v>=0))losses[f.topic]=(losses[f.topic]||0)+f.max-f.score});
     const next=Object.keys(losses).sort((a,b)=>losses[b]-losses[a])[0];
     if(losses[next])panel.append(button('Повторить · '+names[next],()=>choose(next)));
     panel.append(el('p','Открой задание, чтобы посмотреть решение.'));
     r.feedback.forEach((f,i)=>{
      const task=items[i],block=el('details','');
      block.append(el('summary','№'+(i+1)+' · '+names[f.topic]+' · '+f.score+'/'+f.max));
      if(task.context)block.append(el('p',task.context));
      block.append(format(el('div',''),task.question));
      const describe=arr=>(task.rows||['']).map((row,j)=>{
       const indices=row?[arr[j]]:arr;
       return (row?row+' → ':'')+(indices.map(k=>task.options[k]??'пропуск').join('; ')||'пропуск');
      }).join('\n');
      block.append(format(el('div','','ai-review'),'Твой ответ — '+describe(answers[i])+'\n**Верно** — '+describe(f.key)+'\n'+f.solution));
      panel.append(block);
     });
     panel.append(button('Новый вариант',e=>run(e,()=>begin(topic,mode)),'ai-primary'),restart());
     if(Math.abs(panel.getBoundingClientRect().top)>80)panel.scrollIntoView({block:'start'});
    }));
   },'ai-primary'),button('Сохранить и выйти',topics));
   if(Math.abs(panel.getBoundingClientRect().top)>80)panel.scrollIntoView({block:'start'});
  }
  render();
 }
 topics();
 return {topics,choose,mock:e=>run(e,()=>begin('exam')),busy:()=>busy};
}
