// Teacher-only weekly planning dashboard.
export function renderAdaptiveCycle(root,students,{el,btn,api,perform,refresh}){
 const intro=el('div','','box adaptive-intro');
 intro.append(el('h2','Адаптивные планы'),el('p','Агент анализирует пробники, тренировки и проверенные ДЗ за последние 28 дней, подбирает задания и ищет свободные окна. На воскресенье, 20:00 Алматы, можно включить автоподготовку плана на следующую неделю. Если данных нет, агент готовит входную диагностику. Публикация — только после твоего подтверждения.'));
 root.append(intro);
 if(!students?.length){root.append(el('div','Нет активных учеников. Сначала предоставь доступ в разделе «Ученики».','box'));return;}
 const statusLabels={pending:'Ожидает подтверждения',blocked:'Нужно внимание',published:'Опубликован в Timfy',declined:'Отклонён'};
 const fmt=t=>new Date(t).toLocaleString('ru-RU',{timeZone:'Asia/Almaty',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
 const shortDate=s=>s?.split('-').reverse().join('.');
 for(const s of students){
  const card=el('article','','box adaptive-card'),heading=el('div','','adaptive-heading');
  heading.append(el('h2',s.name),el('span',s.settings.enabled?'Автоподготовка включена':'Автоподготовка выключена','adaptive-state '+(s.settings.enabled?'on':'')));
  card.append(heading);
  const setting=el('details','','adaptive-settings'),section=el('div','','adaptive-form');
  setting.append(el('summary','Настройки занятий'));
  const fields={};
  function numeric(key,label,min,max,step=1){
   const wrap=el('label',label),input=el('input');input.type='number';input.min=min;input.max=max;input.step=step;input.value=s.settings[key];input.required=true;fields[key]=input;wrap.append(input);section.append(wrap);
  }
  numeric('lessons','Уроков в неделю',1,6);numeric('duration','Длительность, минут',30,120,15);numeric('hourFrom','Начало окна, час',7,22);numeric('hourTo','Конец окна, час',8,23);numeric('questions','Заданий на урок',1,10);numeric('homework','Заданий в ДЗ за неделю',0,10);
  function check(key,text){const label=el('label','','adaptive-check'),input=el('input');input.type='checkbox';input.checked=s.settings[key];label.append(input,document.createTextNode(text));fields[key]=input;section.append(label);}
  check('enabled','Готовить план каждое воскресенье');
  check('invite','После подтверждения отправлять приглашения Google Calendar ученику');
  const msg=el('p','','adaptive-message');msg.setAttribute('aria-live','polite');
  const read=()=>{
   for(const f of Object.values(fields))if(!f.reportValidity())throw Error('Проверь значения в настройках.');
   return Object.fromEntries(Object.entries(fields).map(([k,x])=>[k,x.type==='checkbox'?x.checked:Number(x.value)]));
  };
  async function save(){await api({action:'adaptive_settings',id:s.id,settings:read()});}
  const saveButton=btn('Сохранить настройки',()=>perform(async()=>{try{await save();await refresh();}catch(e){msg.textContent=e.message;}}));
  setting.append(section,saveButton);card.append(setting);
  const controls=el('div','','adaptive-controls');
  const prepare=btn(s.draft?.status==='pending'?'Пересчитать план':'Подготовить на следующую неделю',()=>perform(async()=>{
   prepare.disabled=true;msg.textContent='Анализирую результаты и проверяю календарь…';
   try{await save();await api({action:'adaptive_prepare',id:s.id});await refresh();}catch(e){msg.textContent='Не удалось подготовить: '+e.message;}finally{prepare.disabled=false;}
  }),'primary');
  controls.append(prepare);card.append(controls,msg);
  const diagnostic=s.diagnostic;
  if(diagnostic&&['prepared','assigned','completed','declined','cancelled','obsolete'].includes(diagnostic.status)){
   const box=el('div','','adaptive-diagnostic'),title=el('div','','adaptive-heading');
   const labels={prepared:'Ожидает назначения',assigned:'Ожидает ответов',completed:'Проверена',declined:'Отклонена',cancelled:'Отменена',obsolete:'Уже есть результаты'};
   title.append(el('h3','Входная диагностика'),el('span',labels[diagnostic.status],'adaptive-state '+(diagnostic.status==='completed'?'on':diagnostic.status==='prepared'?'warn':'')));box.append(title);
   if(diagnostic.status==='prepared'||diagnostic.status==='assigned'){
    box.append(el('p','30 заданий: по одному базовому и одному среднему по каждой из 15 тем. Ориентировочно 45–60 минут. Проверка знаний по выбранным темам, не полноценный пробник ЕНТ.'));
    if(diagnostic.status==='prepared')box.append(el('p','Срок сдачи — 48 часов после назначения. Ученик получит диагностику в разделе «Расписание и ДЗ».'));
    else box.append(el('p','Срок сдачи: '+fmt(diagnostic.due)+(diagnostic.due<Date.now()?' (просрочена)':'')+'. После сдачи агент сам подготовит черновик учебного плана.'));
    const tasks=el('details','','adaptive-topics');tasks.append(el('summary','Посмотреть все 30 заданий'));
    for(const [i,q] of diagnostic.questions.entries()){const item=el('div','','agent-question');item.append(el('b',(i+1)+'. '+q.question),el('small','Банк №'+q.id+' · '+q.subtopic+' · '+(q.difficulty==='easy'?'базовое':'среднее')));q.options.forEach((v,j)=>item.append(el('div',String.fromCharCode(65+j)+') '+v)));tasks.append(item);}
    box.append(tasks);
    if(diagnostic.status==='prepared'){
     const buttons=el('div','','adaptive-controls'),approve=btn('Назначить диагностику ученику',()=>perform(async()=>{
      approve.disabled=true;msg.textContent='Назначаю диагностику…';
      try{await api({action:'adaptive_diagnostic_confirm',id:diagnostic.id});await refresh()}catch(e){msg.textContent=e.message;msg.scrollIntoView?.({block:'nearest'});approve.disabled=false;}
     }),'primary');
     buttons.append(approve,btn('Отклонить диагностику',()=>perform(async()=>{try{await api({action:'adaptive_diagnostic_decline',id:diagnostic.id});await refresh()}catch(e){msg.textContent=e.message}})));box.append(buttons);
    }
   }else if(diagnostic.status==='completed'&&diagnostic.result){
    const r=diagnostic.result,metrics=el('div','','adaptive-metrics'),score=el('div','','adaptive-metric'),blanks=el('div','','adaptive-metric');
    score.append(el('small','Верные ответы'),el('strong',r.correct+' / '+r.total));blanks.append(el('small','Не знаю / пропуски'),el('strong',String(r.blanks??0)));metrics.append(score,blanks);box.append(metrics,el('small','Проверено '+fmt(r.completed)+' · это результат короткой диагностики, не прогноз балла ЕНТ.'));
    const topics=el('details','','adaptive-topics');topics.append(el('summary','Результаты по всем темам'));
    for(const v of r.topics||[]){const line=el('div','','adaptive-topic'),header=el('div','','adaptive-topic-title');header.append(el('b',v.name),el('strong',v.correct+' / '+v.total));const bar=el('progress');bar.max=v.total;bar.value=v.correct;line.append(header,bar,el('small','Пропусков: '+(v.blanks??0)));topics.append(line);}box.append(topics);
    if(['queued','running'].includes(diagnostic.followup))box.append(el('p','Агент готовит план по этим результатам. Обычно до 15 минут; обнови страницу позже.','adaptive-note'));
    else if(diagnostic.followup==='done')box.append(el('p',diagnostic.weekPlan?.status==='published'?'На неделю уже опубликован план. Агент не заменил его автоматически.':'Автоматический пересчёт выполнен. Проверь актуальный учебный план ниже.','adaptive-good'));
    else if(diagnostic.followup==='attention')box.append(el('p','Нужно внимание: '+(diagnostic.weekPlan?.note||'пересчитай учебный план вручную.'),'adaptive-note'));
   }else box.append(el('small','Диагностика не назначена. Если потребуется, агент подготовит новую при пересчёте плана.'));
   card.append(box);
  }
  const d=s.draft;
  if(!d){card.append(el('p','Плана ещё нет. Нажми «Подготовить на следующую неделю» для первой проверки.'));root.append(card);continue;}
  const draft=el('div','','adaptive-draft'),draftHeader=el('div','','adaptive-heading');
  draftHeader.append(el('h3',shortDate(d.from)+' — '+shortDate(d.to)),el('span',statusLabels[d.status]||d.status,'adaptive-state '+(d.status==='published'?'on':d.status==='blocked'?'warn':'')));
  draft.append(draftHeader,el('small','Последнее обновление: '+fmt(d.updated)));
  const a=d.analysis;
  if(a){
   const source=el('p','Данные: '+a.attempts+' тренировок / пробников · '+a.homework+' проверенных ДЗ.');
   draft.append(source);
   if(a.legacy)draft.append(el('small','В части старых работ нет полной детализации; ошибки и пропуски могут быть неразличимы. Для старых ДЗ используется срок сдачи.'));
   const metrics=el('div','','adaptive-metrics');
   for(const [i,label] of ['Последние 14 дней','Предшествующие 14 дней'].entries()){
    const p=a.periods?.[i],box=el('div','','adaptive-metric');box.append(el('small',label),el('strong',p?.total?Math.round(100*p.earned/p.total)+'%':'Нет данных'),el('small',p?.total?p.earned+' из '+p.total+' баллов':'Нет сопоставимых оценок'));metrics.append(box);
   }
   draft.append(metrics,el('small','Доли баллов по доступным работам; состав и сложность тестов могут различаться.'));
   if(a.ranked?.length){
    const weaknesses=el('details','','adaptive-topics');weaknesses.open=true;weaknesses.append(el('summary','Темы для повторения'));
    for(const t of a.ranked.slice(0,8)){
     const line=el('div','','adaptive-topic'),title=el('div','','adaptive-topic-title');
     title.append(el('b',t.name),el('strong',t.accuracy===null?'Без оценки':t.accuracy+'%'));
     line.append(title);
     if(t.accuracy!==null){const bar=el('progress');bar.max=100;bar.value=t.accuracy;bar.setAttribute('aria-label',t.name+' — процент набранных баллов');line.append(bar);}
     line.append(el('small',(t.total?t.earned+'/'+t.total+' баллов; ':'')+'потери при ответах: '+t.errors+'; пропуски: '+t.blanks+(t.unknown?'; потери без полной детализации: '+t.unknown:'')));
     weaknesses.append(line);
    }
    draft.append(weaknesses);
   }
  }
  for(const note of d.notes||[])draft.append(el('p',note,'adaptive-note'));
  if(d.actions?.length){
   const list=el('div','','adaptive-actions');
   for(const action of d.actions){
    const item=el('div','','adaptive-item');
    item.append(el('h4',action.title),el('p',(action.tool==='lesson'?'Урок · ':'ДЗ до · ')+fmt(action.due)+(action.end?' — '+fmt(action.end).split(', ').at(-1):'')),el('small',action.questions.length+' заданий'+(action.tool==='lesson'?(action.invite?' · с приглашением':' · без приглашения'):'')));
    if(action.agenda)item.append(el('p',action.agenda));
    const detail=el('details');detail.append(el('summary','Посмотреть задания'));
    for(const [i,q] of action.questions.entries()){
     const question=el('div','','agent-question');question.append(el('b',(i+1)+'. '+q.question),el('small','Банк №'+q.id+' · '+({easy:'базовое',medium:'среднее',hard:'сложное'}[q.difficulty]||'')+' · '+q.subtopic));q.options.forEach((v,j)=>question.append(el('div',String.fromCharCode(65+j)+') '+v)));detail.append(question);
    }
    item.append(detail);list.append(item);
   }
   draft.append(list);
  }
  if(d.status==='pending'){
   draft.append(el('p','После подтверждения уроки и ДЗ появятся у ученика, уроки — в Google Calendar. PDF и PPTX доступны в опубликованных уроках. Перед публикацией календарь проверяется повторно.'));
   const buttons=el('div','','adaptive-controls'),approve=btn('Подтвердить и опубликовать',()=>perform(async()=>{
    approve.disabled=true;msg.textContent='Перепроверяю время и публикую…';
    try{await api({action:'adaptive_confirm',id:d.id});await refresh();}catch(e){msg.textContent=e.message;msg.scrollIntoView?.({block:'nearest'});approve.disabled=false;}
   }),'primary');
   buttons.append(approve,btn('Отклонить план',()=>perform(async()=>{try{await api({action:'adaptive_decline',id:d.id});await refresh()}catch(e){msg.textContent=e.message}})));draft.append(buttons);
  }
  if(d.status==='published'){
   draft.append(el('p','Материалы сохранены в Timfy. Открой вкладку «Уроки» для скачивания PPTX и PDF.'));
   for(const item of d.published||[])if(item.tool==='lesson')draft.append(el('p',item.title+' · '+(item.calendar==='created'?'Google Calendar: создано':item.calendar==='error'?'Google Calendar: ошибка — '+item.error:'Google Calendar: статус не подтверждён, проверь календарь вручную'),item.calendar==='created'?'adaptive-good':'adaptive-note'));
  }
  card.append(draft);root.append(card);
 }
}
