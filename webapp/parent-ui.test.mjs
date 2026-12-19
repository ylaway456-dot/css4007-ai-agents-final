import test from 'node:test';
import assert from 'node:assert/strict';
import {renderParentReports,renderAttendance} from './public/parent-ui.mjs';
class Element{
 constructor(tag,text='',cls=''){this.tag=tag;this.textContent=text;this.className=cls;this.children=[];this.attrs={};this.value='';this.checked=false;}
 append(...xs){this.children.push(...xs)}
 prepend(...xs){this.children.unshift(...xs)}
 replaceChildren(...xs){this.children=xs}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,v){this['on'+k]=v}
}
const el=(...a)=>new Element(...a),btn=(t,f,c)=>Object.assign(el('button',t,c),{onclick:f});
const all=e=>[e,...e.children.flatMap(all)];
test('preview does not send or store settings; link opens draft and marking is explicit',async t=>{
 const old=globalThis.document;globalThis.document={createTextNode:t=>el('#text',t)};t.after(()=>{globalThis.document=old});
 const root=el('section'),calls=[],s={id:'m',name:'Милана',phone:'',consent:false,enabled:false,logs:[]};
 async function api(d){calls.push(d);if(d.action==='parent_settings')Object.assign(s,d.settings);if(d.action==='parent_preview')return {report:{period:'Неделя',text:'Демонстрационный отчёт'},recipient:s.phone,manualUrl:s.consent?'https://wa.me/77001234567?text='+encodeURIComponent('Демонстрационный отчёт'):null,token:s.consent?'snapshot':null};return {ok:true,status:'manual_confirmed',detail:'Отмечено преподавателем. Доставка не проверялась.'};}
 function refresh(){root.children=[];renderParentReports(root,{mode:'manual',students:[s]},{el,btn,api,perform:f=>f(),refresh})}
 const find=text=>all(root).find(e=>e.textContent===text);
 refresh();const fields=all(root).filter(e=>e.tag==='input');fields[0].value='+77001234567';fields[0].oninput();fields[1].checked=true;
 await find('Подготовить отчёт').onclick();assert.equal(calls.length,0);assert.ok(find('Сначала сохрани изменённые настройки.'));
 await find('Сохранить настройки').onclick();assert.equal(calls.length,1);assert.equal(calls[0].settings.enabled,false);
 await find('Подготовить отчёт').onclick();assert.deepEqual(calls.map(c=>c.action),['parent_settings','parent_preview']);assert.ok(find('Демонстрационный отчёт'));
 const link=find('Открыть WhatsApp с отчётом'),mark=find('Отметить как отправленный');assert.equal(link.target,'_blank');assert.equal(link.rel,'noopener noreferrer');assert.equal(new URL(link.href).searchParams.get('text'),'Демонстрационный отчёт');assert.equal(mark.disabled,true);
 link.onclick();assert.equal(mark.disabled,false);assert.equal(calls.length,2);await mark.onclick();assert.deepEqual(calls.at(-1),{action:'parent_mark_sent',id:'snapshot'});
 const input=all(root).find(e=>e.tag==='input');input.value='+77009998877';input.oninput();assert.equal(find('Открыть WhatsApp с отчётом'),undefined);assert.equal(all(root).filter(e=>e.tag==='input')[1].checked,false);
});
test('attendance appears only after lesson end and is saved explicitly',async()=>{
 const root=el('section'),calls=[],opts={el,btn,api:async d=>calls.push(d),perform:f=>f(),refresh:()=>{}};
 const w={id:'lesson',title:'Урок',due:Date.now(),attendance_status:'unknown'};
 renderAttendance(root,w,{end:Date.now()+1000},opts);assert.equal(root.children.length,0);
 renderAttendance(root,w,{end:Date.now()-1000},opts);all(root).find(e=>e.tag==='select').value='present';
 await all(root).find(e=>e.textContent==='Сохранить').onclick();assert.deepEqual(calls,[{action:'parent_attendance',id:'lesson',mode:'present'}]);
});
