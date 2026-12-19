const root=document.querySelector('#timfy'),panel=root.querySelector('#ai-training'),chat=root.querySelector('#coach'),openChat=root.querySelector('#openchat'),work=root.querySelector('#ai-work');
openChat.onclick=()=>{chat.showModal();root.querySelector('#ai-message').focus({preventScroll:true})};
root.querySelector('#closecoach').onclick=()=>chat.close();
chat.addEventListener('click',e=>{if(e.clientX<chat.getBoundingClientRect().left)chat.close()});
const alertBox=root.querySelector('#ai-alert');
new MutationObserver(()=>{const box=root.querySelector('#coacherror');box.textContent=chat.open?alertBox.textContent:'';if(box.textContent)box.scrollIntoView({block:'nearest'})}).observe(alertBox,{childList:true});
new MutationObserver(()=>{openChat.hidden=work.hidden}).observe(work,{attributes:true,attributeFilter:['hidden']});
openChat.hidden=work.hidden;
function layout(){
 const topics=panel.querySelector('#ai-topics');
 if(topics){
  topics.querySelector('.topicSearch + div')?.classList.add('topic-grid');
  panel.querySelectorAll('h2')[1]?.classList.add('sectionTitle');
 }
 const nav=panel.querySelector('.examnav');
 if(nav&&!panel.querySelector('.toggle-nav')){
  const toggle=document.createElement('button');
  toggle.type='button';toggle.className='toggle-nav';
  toggle.setAttribute('aria-expanded','false');
  toggle.textContent='Все задания · '+nav.children.length+'  ⌄';
  toggle.onclick=()=>{
   const expanded=toggle.getAttribute('aria-expanded')==='true';
   toggle.setAttribute('aria-expanded',String(!expanded));
   toggle.textContent=expanded?'Все задания · '+nav.children.length+'  ⌄':'Свернуть номера  ⌃';
  };
  nav.before(toggle);
 }
 if(nav)nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-label','Задание '+b.textContent));
}
new MutationObserver(layout).observe(panel,{childList:true});layout();
