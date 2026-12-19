import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut,sendPasswordResetEmail} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {start} from './ent-ai-ui.js';
import {names} from './catalog.js';
import {downloadLessonPdf} from './lesson-pdf.mjs';
import {downloadLessonPptx} from './lesson-pptx.mjs';
import {renderAdaptiveCycle} from './adaptive-ui.mjs';
import {renderParentReports,renderAttendance} from './parent-ui.mjs';
import './focus.js';
const auth=getAuth(initializeApp({apiKey:'AIzaSyARQwCs3hXzh_OHr7GV-dh4KT-7PR5tBc0',projectId:'timfy-math',authDomain:'timfy-math.firebaseapp.com',appId:'1:2724023585:web:104d77049ac2cd2fa70260'}));
const $=id=>document.getElementById(id),other=$('other');
const el=(tag,text='',cls='')=>{let n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const btn=(title,fn,cls='')=>{const b=el('button',title,cls);b.type='button';b.onclick=fn;return b};
const title=t=>names[t]||'Пробник ЕНТ',date=r=>new Date(r.at).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
let uid,ui,profile,status,locked=false;
const notify=t=>{$('notice').textContent=t};
async function api(data){
 const user=auth.currentUser;
 if(!user||user.uid!==uid)throw Error();
 const res=await fetch(location.hostname.endsWith('.workers.dev')||location.hostname==='local.test'?'/api':'https://timfy-ent-pilot.yla-way456.workers.dev/api',{method:'POST',headers:{Authorization:'Bearer '+await user.getIdToken(),'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(40000)});
 if(user.uid!==auth.currentUser?.uid)throw Error();
 if(!res.ok){
  const detail=await res.json().catch(()=>({}));const e=Error(typeof detail.error==='string'?detail.error:'HTTP '+res.status);e.code=res.status===403?'functions/permission-denied':res.status===429?'functions/resource-exhausted':'network';
  if(res.status===403&&status?.active&&data.action!=='activate')location.reload();
  throw e;
 }
 return res.json();
}
async function perform(fn){
 if(locked||ui?.busy())return;locked=true;notify('');
 try{await fn()}catch(e){notify(e.code==='functions/permission-denied'?'Доступ закрыт. Проверь аккаунт и код преподавателя.':e.code?.startsWith('auth/')?'Не удалось войти. Проверь почту, пароль и подключение.':'Нет ответа сервера. Проверь соединение и попробуй ещё раз.')}
 finally{locked=false}
}
$('login').onsubmit=e=>{e.preventDefault();perform(async()=>{await signInWithEmailAndPassword(auth,$('email').value.trim(),$('pass').value);$('pass').value=''})};
$('reset').onclick=()=>perform(async()=>{if(!$('email').reportValidity())return;await sendPasswordResetEmail(auth,$('email').value.trim());notify('Если почта зарегистрирована, проверь входящие.')});
$('out').onclick=async()=>{try{sessionStorage.removeItem('timfy-v1:'+uid)}catch{}await signOut(auth);location.reload()};
$('activate').onsubmit=e=>{e.preventDefault();perform(async()=>{await api({action:'activate',code:$('secret').value.trim()});location.reload()})};
$('join').onsubmit=e=>{e.preventDefault();perform(async()=>{await api({action:'join',name:$('person').value.trim()});location.reload()})};
onAuthStateChanged(auth,async user=>{
 if(uid&&uid!==user?.uid){document.body.replaceChildren();location.reload();return}
 $('loading').hidden=true;$('login').hidden=!!user;$('out').hidden=!user;
 if(!user)return;
 uid=user.uid;
 try{
  status=await api({action:'status'});
  if(!status.active){
   $('waiting').hidden=false;$('identity').textContent=user.email;
   $('join').hidden=status.joined;$('pending').hidden=!status.joined;$('pair').hidden=status.paired;
   $('codehint').textContent='Покажи преподавателю свой код '+status.code+' и нажми «Проверить доступ», когда он подтвердит заявку.';
   return;
  }
  profile=Array.isArray(status.recent)?status:await api({action:'overview'});
  $('gate').hidden=true;$('nav').hidden=false;$('roster').hidden=!profile.admin;
  $('who').textContent=profile.admin?'Режим преподавателя':status.name;
  $('timfy').classList.toggle('noai',!profile.bot);
  ui=start(api,profile,uid);
  if(profile.admin)await roster();else screen('home');
 }catch{notify('Проверка доступа не прошла. Обнови страницу.');$('gate').append(btn('Повторить',()=>location.reload()))}
});
function screen(id){
 const app=['home','mock'].includes(id);
 $('timfy').hidden=!app;other.hidden=app;other.replaceChildren();
 for(const n of $('nav').children)n.classList.toggle('active',n.id===id);
 if(window.scrollY)window.scrollTo(0,0);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  (app?$('timfy'):other).animate([{opacity:.7,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:155,easing:'ease-out'});
}
function nav(id,fn){$(id).onclick=e=>perform(async()=>{
 $(id).setAttribute('aria-busy','true');
 try{await fn(e)}finally{$(id).removeAttribute('aria-busy')}
})}
nav('home',()=>{screen('home');ui.topics()});
nav('mock',e=>{screen('mock');ui.mock(e)});
nav('roster',roster);nav('stats',()=>{screen('stats');progress(profile.recent,other,true)});
function progress(rows,box,self,studentId){
 box.append(el('h1',self?'Мой прогресс':'Последние работы'));
 const exams=rows.filter(r=>r.total===50),last=exams[0],prev=exams[1];
 const cards=el('div','','cards');
 for(const [k,v] of [['Работы в истории',rows.length],['Последний пробник',last?last.score+' / 50':'—'],['К предыдущему',prev?(last.score>=prev.score?'+':'')+(last.score-prev.score)+' балл.':'—']]){
  const tile=el('div','','box');tile.append(el('small',k),el('strong',v));cards.append(tile)
 }
 box.append(cards);
 if(!rows.length)box.append(el('p','Здесь появятся результаты после первой сдачи.'));
 if(self&&!rows.length)box.append(btn('Загрузить мою старую историю Timfy',()=>perform(async()=>{
  const r=await api({action:'overview',mode:'import'});if(!r.recent.length)return notify('История этого аккаунта не найдена или недоступна.');
  location.reload();
 })));
 if(self&&rows.length)box.append(el('p','Последние 20 работ. Нажми на результат для разбора. У перенесённых работ доступна только сводка.'));
 for(const r of rows){
  const block=el('details','','box result'),summary=el('summary');
  summary.append(el('span',title(r.topic)),el('small',date(r)),el('b',r.score+' / '+r.total+' · '+Math.round(r.score*100/r.total)+'%'));
  const meter=el('progress');meter.value=r.score;meter.max=r.total;summary.append(meter);block.append(summary);
  if(r.blanks?.length)block.append(el('p','Пропущено заданий — '+r.blanks.length));
  const missed=r.errors.slice();
  for(const t of r.blanks||[]){const i=missed.indexOf(t);if(i>=0)missed.splice(i,1)}
  const topics=[...new Set(r.total>4?missed:r.errors.length?[r.topic]:[])];
  if(topics.length)block.append(el('p',(r.total>4&&!r.v?'Ошибки и пропуски · ':'Разобрать ошибки · ')+topics.map(title).join(', ')));
  if(self){
   for(const t of topics.slice(0,3))block.append(btn('Повторить · '+title(t),()=>{screen('home');ui.choose(t)}));
  }
  {
   if(r.canReview){
    const b=btn('Разобрать работу',()=>perform(async()=>{
     const x=await api(self?{action:'review',id:r.id}:{action:'report',id:studentId,attempt:r.id});b.remove();
     if(x.adaptive){for(const f of x.adaptive)block.append(el('p','№'+f.id+' · '+f.subtopic+'\n'+f.question+'\nТвой ответ — '+f.chosen+' · Верно — '+f.expected+'\n'+f.steps.join('\n')));return}
     x.items.forEach((q,i)=>{
      const f=x.feedback[i],detail=el('details','','review');
      const fmt=a=>q.rows?q.rows.map((k,j)=>k+' → '+(q.options[a[j]]??'пропуск')).join('\n'):a.map(j=>q.options[j]).join('; ')||'пропуск';
      detail.append(el('summary','№'+(i+1)+' · '+title(q.topic)+' · '+f.score+'/'+f.max),el('p',(q.context?q.context+'\n':'')+q.question+'\nТвой ответ — '+fmt(x.answers[i])+'\nВерно — '+fmt(f.key)+'\n'+f.solution));block.append(detail)
     });
    }),'primary');block.append(b)
   }
  }
  box.append(block);
 }
}
async function roster(){
 const {people}=await api({action:'list'});screen('roster');
 const head=el('div','','spread'),enabled=people.filter(x=>x.enabled).length;
 head.append(el('h1','Мои ученики'),btn('Обновить',()=>perform(roster)),btn('Ссылка для группы',()=>perform(async()=>{await navigator.clipboard.writeText(new URL('./',location.href).href);notify('Ссылка скопирована.')}),'primary'));
 other.append(head,el('p','Сначала сверь код с учеником на занятии. «Практика» открывает тесты и прогресс. «ИИ» добавляет чат и персональный план.'));
 const search=el('input');search.type='search';search.placeholder='Имя, почта или код';search.setAttribute('aria-label',search.placeholder);
 const badge=el('b'),list=el('div','','list'),report=el('div');
 other.append(search,badge,list,report);
 function draw(){
  badge.textContent='Участников с доступом · '+people.filter(x=>x.enabled).length+' из '+people.length;
  list.replaceChildren();
  for(const m of people.filter(m=>(m.name+' '+m.email+' '+m.id.slice(0,6)).toLowerCase().includes(search.value.trim().toLowerCase()))){
   const line=el('div','','box member'),info=el('div'),controls=el('div','','toggles');
   info.append(el('b',m.name),el('small',m.email+' · код '+m.id.slice(0,6)));line.append(info,controls);
   for(const [prop,label] of [['enabled','Практика'],['bot','ИИ']]){
    const l=el('label',label),input=el('input');input.type='checkbox';input.checked=!!m[prop];input.disabled=prop==='bot'&&!m.enabled;
    input.onchange=async()=>{
     if(locked){input.checked=!!m[prop];return}
     const enabled=prop==='enabled'?input.checked:!!m.enabled,bot=enabled&&(prop==='bot'?input.checked:!!m.bot);
     input.disabled=true;
     await perform(async()=>{await api({action:'grant',id:m.id,enabled,bot});Object.assign(m,{enabled,bot});notify('Доступ сохранён · '+m.name)});
     draw();
    };
    l.prepend(input);controls.append(l)
   }
   controls.append(btn('Работы · '+m.count,()=>perform(async()=>{
    const x=await api({action:'report',id:m.id});report.replaceChildren(el('b',m.name));progress(x.recent,report,false,m.id);report.scrollIntoView()
   })));list.append(line)
  }
  if(!list.children.length)list.append(el('p',people.length?'Никого не нашли.':'Здесь будут заявки учеников после первого входа.'));
 }
 search.oninput=draw;draw()
}

nav('workspace',()=>showWorkspace());
async function showWorkspace(preferred='agent'){
 screen('workspace');const data=await api({action:'workspace'});
 other.append(el('h1',profile.admin?'Кабинет преподавателя':'Расписание и домашние задания'));
 const sections={};
 if(profile.admin){
  const tabs=el('div','','workspace-tabs'), labels={agent:'AI-агент',adaptive:'Адаптивные планы',parents:'Отчёты родителям',lessons:'Уроки',homework:'Домашние задания',automation:'Автоматизация',history:'История'};
  const tabButtons={};
  function selectSection(key){for(const name of Object.keys(labels)){sections[name].hidden=name!==key;tabButtons[name].classList.toggle('active',name===key);tabButtons[name].setAttribute('aria-pressed',String(name===key));}}
  other.append(tabs);
  for(const [key,label] of Object.entries(labels)){
   const waiting=key==='adaptive'?(data.adaptive||[]).filter(x=>x.draft?.status==='pending'||x.diagnostic?.status==='prepared').length:0;const b=btn(label+(waiting?' · '+waiting:''),()=>selectSection(key));tabButtons[key]=b;tabs.append(b);
   sections[key]=el('section','','workspace-section');other.append(sections[key]);
  }
  selectSection(Object.hasOwn(labels,preferred)?preferred:'agent');
  renderAdaptiveCycle(sections.adaptive,data.adaptive,{el,btn,api,perform,refresh:()=>showWorkspace('adaptive')});
 renderParentReports(sections.parents,data.parentReports,{el,btn,api,perform,refresh:()=>showWorkspace('parents')});
 sections.lessons.append(el('h2','Опубликованные уроки'));
  sections.homework.append(el('h2','Домашние задания'));
  if(!data.items.some(w=>w.kind==='lesson'))sections.lessons.append(el('p','Пока нет уроков.'));
  if(!data.items.some(w=>w.kind==='homework'))sections.homework.append(el('p','Пока нет домашних заданий.'));

 const panel=el('div','','box agent-panel'),head=el('div','','agent-head'),input=el('textarea'),output=el('div','','agent-output');
 head.append(el('span','TIMFY AI · АДМИНИСТРАТОР · v17','cap'),el('h2','Что поручим агенту?'),el('p','Агент подбирает действия и задания из банка. Перед публикацией проверь результат.'));
 input.placeholder='Например: назначь Салимжану 10 заданий по логарифмам до понедельника';input.rows=3;input.maxLength=1500;input.setAttribute('aria-label','Команда агенту');output.setAttribute('aria-live','polite');
 const presets=el('div','','agent-presets');for(const t of ['Проанализируй успеваемость учеников','Покажи расписание на неделю','Кто не выполнил ДЗ?','Отправь всем родителям отчёты за текущую неделю'])presets.append(btn(t,()=>{input.value=t;input.focus()}));presets.append(btn('Учебный план на неделю',()=>{input.value='Составь учебный план для '+'[имя ученика]'+' на следующую неделю: найди 3 свободных окна по 60 минут с 14 до 20, по 5 уникальных заданий на каждом уроке по слабым темам, без приглашений.';input.focus();const i=input.value.indexOf('[имя ученика]');input.setSelectionRange(i,i+'[имя ученика]'.length)}));
 const prepare=btn('Выполнить команду / подготовить план',()=>perform(async()=>{
 if(!input.value.trim())return;prepare.disabled=true;output.replaceChildren(el('p','Агент анализирует команду и подбирает действия…'));
 try{const p=await api({action:'admin_agent',text:input.value});output.replaceChildren(el('div',input.value,'agent-user'));
 if(!p.actions.length){const msg=el('p',p.message);msg.style.whiteSpace='pre-wrap';output.append(msg);return}
 if(p.message){const summary=el('p',p.message);summary.style.whiteSpace='pre-wrap';output.append(summary)}
 output.append(el('span','ПЛАН · ЕЩЁ НЕ ВЫПОЛНЕН','agent-state'),el('p','Проверь предложенные действия. Ничего не будет опубликовано до подтверждения.'));
 for(const a of p.actions){const card=el('div','','agent-action');card.append(el('h3',({homework:'Назначить домашнее задание',lesson:'Создать урок',remind:'Запланировать уведомление',cancel:'Отменить запись',parent_reports:'Отправить отчёты родителям'})[a.tool]||a.tool),el('b',a.student??''),el('p',a.title??a.id));if(Number.isFinite(a.due))card.append(el('p','Дата / срок: '+new Date(a.due).toLocaleString('ru-RU',{timeZone:'Asia/Almaty'})));if(a.end)card.append(el('p','Окончание: '+new Date(a.end).toLocaleString('ru-RU',{timeZone:'Asia/Almaty'})+' · '+(a.invite?'С приглашением':'Без приглашения')));if(a.agenda)card.append(el('p',a.agenda));if(a.questions?.length){card.append(el('p','Заданий из банка: '+a.questions.length));const details=el('details');details.open=false;details.append(el('summary','Посмотреть все задания'));a.questions.forEach((q,i)=>{const item=el('div','','agent-question');item.append(el('b',(i+1)+'. '+q.question),el('small','Банк №'+q.id+' · '+q.subtopic));q.options.forEach((v,j)=>item.append(el('div',String.fromCharCode(65+j)+') '+v)));details.append(item)});card.append(details)}output.append(card)}
 const controls=el('div','','agent-presets');const yes=btn('Подтвердить и выполнить',()=>perform(async()=>{yes.disabled=true;try{const r=await api({action:'admin_confirm',id:p.token});await showWorkspace(p.actions.some(a=>a.tool==='lesson')?'lessons':p.actions.some(a=>a.tool==='homework')?'homework':'history');other.prepend(el('div','Обработано действий: '+r.count+'. '+[...new Set(r.results||[])].map(x=>x+' × '+r.results.filter(y=>y===x).length).join(' · ') ,'agent-success'))}catch(e){output.append(el('p','Не удалось подтвердить: '+e.message+'. Обнови страницу и проверь историю перед повтором.'));throw e}}),'primary');controls.append(yes,btn('Отменить план',()=>{output.replaceChildren(el('p','План отменён. Действия не выполнены.'))}));output.append(controls);
 }catch(e){output.replaceChildren(el('p','Не удалось подготовить план: '+e.message));throw e}finally{prepare.disabled=false}
 }),'primary');panel.append(head,presets,btn('Проверить Google Calendar',()=>perform(async()=>{const r=await api({action:'integration_status',check:true});output.replaceChildren(el('p',r.detail));})),input,prepare,output);sections.agent.append(panel);const auto=el('div','','box');auto.append(el('h2','Автоматизация'),el('p','Напоминания в кабинете проверяются каждые 15 минут. Еженедельный отчёт — воскресенье, 20:00 Алматы.'),btn(data.automation?'Выключить еженедельный отчёт':'Включить еженедельный отчёт',()=>perform(async()=>{await api({action:'automation_settings',enabled:!data.automation});await showWorkspace('automation')})),btn('Очистить память агента',()=>perform(async()=>{await api({action:'clear_agent_memory'});await showWorkspace('automation')})));for(const r of data.queued||[])auto.append(el('p',r.title+' · '+new Date(r.due).toLocaleString('ru-RU',{timeZone:'Asia/Almaty'})));sections.automation.append(auto);
 const cards=el('div','','cards');for(const [label,value] of [['Ученики',data.students.length],['Уроки',data.items.filter(w=>w.kind==='lesson').length],['ДЗ в работе',data.items.filter(w=>w.kind==='homework'&&!w.done).length]]){const b=el('div','','box');b.append(el('small',label),el('strong',String(value)));cards.append(b)}sections.agent.append(cards);
 }
 for(const w of data.items){const b=el('div','','box');b.append(el('h2',w.title),el('p',`${w.name??''} · ${w.kind==='lesson'?'Урок':'ДЗ'} · ${new Date(w.due).toLocaleString('ru-RU',{timeZone:'Asia/Almaty'})}`));if(w.kind==='homework'){const qs=JSON.parse(w.body||'[]'),selected=[];if(w.diagnostic_id&&!w.done)b.append(el('p','Диагностика: решай самостоятельно. Если не знаешь ответа, выбери «Не знаю», чтобы агент правильно определил темы для повторения.','adaptive-note'));qs.forEach((q,i)=>{const field=el('div','','agent-question');field.append(el('b',(i+1)+'. '+q.question));q.options.forEach((v,j)=>{const label=el('label');const input=document.createElement('input');input.type='radio';input.name=w.id+'-'+i;input.disabled=profile.admin||!!w.done;input.addEventListener('change',()=>selected[i]=j);label.append(input,document.createTextNode(' '+v));field.append(label,document.createElement('br'))});if(w.diagnostic_id){const label=el('label','','diagnostic-unknown'),input=document.createElement('input');input.type='radio';input.name=w.id+'-'+i;input.disabled=profile.admin||!!w.done;input.addEventListener('change',()=>selected[i]=-1);label.append(input,document.createTextNode(' Не знаю'));field.append(label,document.createElement('br'))}b.append(field)});if(!profile.admin&&!w.done)b.append(btn('Отправить ответы',()=>perform(async()=>{if(qs.some((_,i)=>!Number.isInteger(selected[i]))){b.append(el('p',w.diagnostic_id?'Ответь или выбери «Не знаю» в каждом задании.':'Ответь на все задания.'));return}await api({action:'submit_homework',id:w.id,answers:selected});await showWorkspace()})));if(w.done){const result=JSON.parse(w.result||'null');b.append(el('p',result?'Результат: '+result.filter(x=>x.correct).length+' / '+result.length:'Ранее отмечено выполненным'));if(result)result.forEach((r,i)=>b.append(el('p',(i+1)+'. '+(r.correct?'Верно':(r.blank?'Пропуск. Ответ: ':'Ошибка. Ответ: ')+qs[i].options[r.expected])+' · '+r.solution.join(' '))))}}else{let meta={};try{meta=JSON.parse(w.body||'{}')}catch{}if(meta.end)b.append(el('p','Окончание: '+new Date(meta.end).toLocaleString('ru-RU',{timeZone:'Asia/Almaty'})));if(meta.agenda)b.append(el('p',meta.agenda));if(meta.questions?.length){const details=el('details');details.append(el('summary','Материалы урока · '+meta.questions.length+' заданий'));meta.questions.forEach((q,i)=>{const item=el('div','','agent-question');item.append(el('b',(i+1)+'. '+q.question));q.options.forEach((v,j)=>item.append(el('div',String.fromCharCode(65+j)+') '+v)));details.append(item)});b.append(details)}if(profile.admin)renderAttendance(b,w,meta,{el,btn,api,perform,refresh:()=>showWorkspace('lessons')});if(meta.link&&meta.link.startsWith('https://www.google.com/calendar/')){const link=el('a','Открыть в Google Calendar');link.href=meta.link;link.target='_blank';link.rel='noopener noreferrer';b.append(link)}b.append(btn('Добавить в календарь (.ics)',()=>{const fmt=n=>new Date(n).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');const title=w.title.replace(/[\r\n,;\\]/g,' ');const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Timfy//Schedule//RU','BEGIN:VEVENT','UID:'+w.id+'@timfy','DTSTAMP:'+fmt(Date.now()),'DTSTART:'+fmt(w.due),'DTEND:'+fmt(meta.end||w.due+3600000),'SUMMARY:'+title,'END:VEVENT','END:VCALENDAR'].join('\r\n');const url=URL.createObjectURL(new Blob([content],{type:'text/calendar'}));const a=document.createElement('a');a.href=url;a.download='timfy-lesson.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}));}
 let material=[];try{const m=JSON.parse(w.body||'{}');material=w.kind==='homework'?m:m.questions}catch{}
 if(Array.isArray(material)&&material.length){
  const actions=el('div','','material-actions'),message=el('p','','material-status');message.setAttribute('aria-live','polite');
  function pdfButton(label,mode){return btn(label,()=>perform(async()=>{message.textContent='Формируется PDF…';try{await downloadLessonPdf(await api({action:'lesson_materials',id:w.id,mode}));message.textContent='PDF подготовлен. Проверь загрузки браузера.';}catch(e){message.textContent='Не удалось создать PDF: '+e.message;}}));}
  actions.append(pdfButton('Скачать задания PDF','student'));if(profile.admin){
   actions.append(pdfButton('PDF с ответами и решениями','teacher'));
   if(w.kind==='lesson')actions.append(btn('Скачать презентацию PPTX',()=>perform(async()=>{message.textContent='Формируется презентация…';try{await downloadLessonPptx(await api({action:'lesson_materials',id:w.id,mode:'teacher'}));message.textContent='Презентация готова. Проверь загрузки браузера.';}catch(e){message.textContent='Не удалось создать презентацию: '+e.message;}})));
  }b.append(actions,message);
 }
 (profile.admin?(w.kind==='lesson'?sections.lessons:sections.homework):other).append(b);}
 const notifications=profile.admin?sections.history:other;
 notifications.append(el('h2','Уведомления'));if(!data.notices.length)notifications.append(el('p','Новых уведомлений нет.'));for(const n of data.notices)notifications.append(el('p',n.body));if(profile.admin){sections.history.append(el('h2','История действий'));if(!data.audit.length)sections.history.append(el('p','Пока нет выполненных действий.'));for(const a of data.audit)sections.history.append(el('p',new Date(a.stamp).toLocaleString('ru-RU',{timeZone:'Asia/Almaty'})+' · '+a.body));}
}
