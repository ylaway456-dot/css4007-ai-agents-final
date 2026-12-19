const statusNames={manual_confirmed:'Отправлено вручную · по отметке преподавателя',accepted:'Принято Meta (ранее)',rejected:'Отклонено Meta (ранее)',unknown:'Результат не подтверждён',sending:'Отправка API была запущена'};
const fmt=t=>new Date(t).toLocaleString('ru-RU',{timeZone:'Asia/Almaty',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
export function renderParentReports(root,data,{el,btn,api,perform,refresh}){
 const head=el('div','','box parent-report-head');
 head.append(el('h2','Отчёты родителям'),el('p','Агент собирает результаты ученика и готовит персональный отчёт за выбранную неделю. Открой WhatsApp с готовым текстом и нажми «Отправить» в переписке.'));
 const status=el('div','','parent-status');
 status.append(el('span','WhatsApp · ручная отправка','adaptive-state on'),el('small','Подключение Meta не требуется. Автоматические WhatsApp-сообщения отключены.'));
 head.append(status);root.append(head);
 if(!data?.students?.length){root.append(el('div','Пока нет активных учеников.','box'));return;}
 for(const s of data.students){
  const box=el('article','','box parent-card'),title=el('div','','adaptive-heading');
  title.append(el('h3',s.name),el('span',s.phone&&s.consent?'Номер и согласие сохранены':'Нужен номер и согласие','adaptive-state '+(s.phone&&s.consent?'on':'warn')));box.append(title);
  const form=el('div','','parent-form'),phone=el('input');phone.type='tel';phone.value=s.phone||'';phone.placeholder='+77001234567';phone.setAttribute('aria-label','WhatsApp родителя ученика '+s.name);
  const phoneLabel=el('label','Номер WhatsApp родителя');phoneLabel.append(phone);
  const consent=el('input');consent.type='checkbox';consent.checked=!!s.consent;
  const cLabel=el('label','','parent-consent');cLabel.append(consent,document.createTextNode('Родитель согласен получать отчёты Timfy об этом ученике на этот номер.'));
  const msg=el('p','','parent-message');msg.setAttribute('aria-live','polite');
  const output=el('div','','parent-preview');
  const changed=()=>{output.replaceChildren();msg.textContent='Сохрани изменения перед отправкой.';};
  phone.addEventListener('input',()=>{if(phone.value!==(s.phone||''))consent.checked=false;changed()});
  consent.addEventListener('change',changed);
  const save=btn('Сохранить настройки',()=>perform(async()=>{try{await api({action:'parent_settings',id:s.id,settings:{phone:phone.value,consent:consent.checked,enabled:false}});await refresh();}catch(e){msg.textContent=e.message;}}));
  form.append(phoneLabel,cLabel,save);box.append(form,msg);
  const controls=el('div','','parent-controls'),period=el('select');period.setAttribute('aria-label','Период отчёта');
  for(const [val,label] of [['current','Текущая неделя до сейчас'],['previous','Предыдущая полная неделя']]){const o=el('option',label);o.value=val;period.append(o);}
  period.value='current';period.addEventListener('change',()=>output.replaceChildren());
  const prepare=btn('Подготовить отчёт',()=>perform(async()=>{
   prepare.disabled=true;output.replaceChildren(el('p','Собираю результаты…'));
   try{
    if(phone.value!==(s.phone||'')||consent.checked!==!!s.consent){output.replaceChildren(el('p','Сначала сохрани изменённые настройки.','parent-message'));return;}
    const chosenPeriod=period.value;
    const p=await api({action:'parent_preview',id:s.id,mode:chosenPeriod});
    // A changed form or period must not display a stale recipient.
    if(phone.value!==(s.phone||'')||consent.checked!==!!s.consent||chosenPeriod!==period.value){output.replaceChildren();return;}
    output.replaceChildren(el('h4','Предпросмотр · '+p.report.period),el('p',p.report.text,'parent-text'));
    const note=el('p',p.recipient?'Получатель: '+p.recipient:'Номер родителя не сохранён.','parent-message');output.append(note);
    const actions=el('div','','parent-controls');
    actions.append(btn('Скопировать текст',()=>perform(async()=>{try{await navigator.clipboard.writeText(p.report.text);note.textContent='Текст скопирован.';}catch{note.textContent='Выдели текст отчёта и скопируй вручную.';}})));
    if(p.manualUrl&&p.token){
     const url=new URL(p.manualUrl);
     if(url.protocol!=='https:'||url.host!=='wa.me'||!/^\/[1-9]\d{7,14}$/.test(url.pathname)||url.username||url.password)throw Error('Не удалось подготовить безопасную ссылку WhatsApp.');
     const open=el('a','Открыть WhatsApp с отчётом','parent-wa-link');open.href=url.href;open.target='_blank';open.rel='noopener noreferrer';open.referrerPolicy='no-referrer';
     const mark=btn('Отметить как отправленный',()=>perform(async()=>{mark.disabled=true;try{const r=await api({action:'parent_mark_sent',id:p.token});note.textContent=r.detail;mark.textContent='Отмечено';}catch(e){note.textContent=e.message;mark.disabled=false;}}));
     mark.disabled=true;open.addEventListener('click',()=>{mark.disabled=false;note.textContent='В WhatsApp проверь номер '+p.recipient+' и текст, нажми «Отправить». После отправки можешь отметить отчёт здесь.';});
     actions.prepend(open);actions.append(mark);
     output.append(el('small','Ссылка открывает переписку с подготовленным текстом, но не отправляет его. Проверь получателя и сообщение перед отправкой.'));
     if(p.previousSend)output.append(el('p','История за этот период: '+(statusNames[p.previousSend.status]||p.previousSend.status)+'. Проверь, нужен ли повторный отчёт.','parent-message'));
    }else note.textContent='Сохрани номер и согласие родителя, чтобы открыть WhatsApp. Предпросмотр доступен без них.';
    output.append(actions);
   }catch(e){output.replaceChildren(el('p',e.message,'parent-message'));}finally{prepare.disabled=false;}
  }),'primary');
  controls.append(period,prepare);box.append(controls,output);
  if(s.logs?.length){const history=el('details','','parent-history');history.append(el('summary','История отправок'));
   for(const log of s.logs){const row=el('div','','parent-log');row.append(el('b',statusNames[log.status]||log.status),el('small',fmt(log.stamp)+' · '+log.masked_phone+' · '+log.period),el('p',log.detail));history.append(row);}
   box.append(history);
  }
  root.append(box);
 }
}
export function renderAttendance(root,w,meta,{el,btn,api,perform,refresh}){
 const end=meta.end||w.due+3600000;
 if(end>Date.now())return;
 const wrap=el('div','','parent-attendance'),label=el('label','Посещаемость'),select=el('select');
 select.setAttribute('aria-label','Посещаемость '+w.title);
 for(const [k,v] of [['unknown','Не отмечено'],['present','Присутствовал(а)'],['absent','Отсутствовал(а)'],['cancelled','Занятие не состоялось']]){const o=el('option',v);o.value=k;select.append(o);}
 select.value=w.attendance_status||'unknown';label.append(select);
 const msg=el('small','','parent-message');
 wrap.append(label,btn('Сохранить',()=>perform(async()=>{try{await api({action:'parent_attendance',id:w.id,mode:select.value});await refresh()}catch(e){msg.textContent=e.message}})),msg);root.append(wrap);
}
