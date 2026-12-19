import test from 'node:test';
import assert from 'node:assert/strict';
import {renderAdaptiveCycle} from './public/adaptive-ui.mjs';
// Minimal DOM contract to exercise the UI's real event handlers without auth.
class Element{
 constructor(tag,text='',cls=''){this.tag=tag;this.textContent=text;this.className=cls;this.children=[];this.attrs={};this.value='';this.checked=false;}
 append(...xs){this.children.push(...xs);}
 setAttribute(k,v){this.attrs[k]=v;}
 reportValidity(){return true;}
}
const el=(...a)=>new Element(...a),btn=(t,f,c)=>Object.assign(el('button',t,c),{onclick:f});
function all(e){return [e,...e.children.flatMap(all)]}
test('adaptive workspace UI saves settings, prepares a preview, and requires separate approval',async t=>{
 const old=globalThis.document;globalThis.document={createTextNode:t=>el('#text',t)};t.after(()=>{globalThis.document=old});
 const root=el('section'),calls=[],s={id:'student',name:'Имран',settings:{enabled:false,lessons:3,duration:60,hourFrom:14,hourTo:20,questions:5,homework:3,invite:false},draft:null};
 const now=Date.now(),draft={id:'draft-1',from:'2026-12-21',to:'2026-12-27',status:'pending',updated:now,analysis:{attempts:1,homework:0,legacy:0,periods:[{earned:1,total:4},{earned:0,total:0}],ranked:[{name:'Комбинаторика',accuracy:25,earned:1,total:4,errors:3,blanks:0}]},notes:[],actions:[{tool:'lesson',title:'Комбинаторика',due:now+100000,end:now+3700000,invite:false,questions:[{id:1,question:'2+2?',options:['3','4'],difficulty:'easy',subtopic:'Сложение'}]}]};
 async function api(d){calls.push(d);if(d.action==='adaptive_settings')s.settings=d.settings;if(d.action==='adaptive_prepare')s.draft=structuredClone(draft);if(d.action==='adaptive_confirm'){s.draft.status='published';s.draft.published=[{title:'Комбинаторика',tool:'lesson',calendar:'created'}]};return {ok:true};}
 function refresh(){root.children=[];renderAdaptiveCycle(root,[s],{el,btn,api,perform:f=>f(),refresh})}
 refresh();const find=text=>all(root).find(e=>e.textContent===text);assert.ok(find('Автоподготовка выключена'));
 const fields=all(root).filter(e=>e.tag==='input');fields[0].value='2';fields.find(e=>e.type==='checkbox').checked=true;
 await find('Подготовить на следующую неделю').onclick();
 assert.deepEqual(calls.map(c=>c.action),['adaptive_settings','adaptive_prepare']);assert.equal(calls[0].settings.lessons,2);assert.equal(calls[0].settings.enabled,true);
 assert.ok(find('Ожидает подтверждения'));assert.ok(find('1. 2+2?'));assert.ok(find('Подтвердить и опубликовать'));
 await find('Подтвердить и опубликовать').onclick();
 assert.equal(calls.at(-1).action,'adaptive_confirm');assert.equal(calls.at(-1).id,'draft-1');assert.ok(find('Опубликован в Timfy'));assert.ok(!find('Подтвердить и опубликовать'));
});
test('diagnostic UI previews tasks before assignment and shows checked result with queued follow-up',async t=>{
 const old=globalThis.document;globalThis.document={createTextNode:t=>el('#text',t)};t.after(()=>{globalThis.document=old});
 const root=el('section'),calls=[],now=Date.now(),s={id:'student',name:'Милана',settings:{enabled:true,lessons:3,duration:60,hourFrom:14,hourTo:20,questions:5,homework:3,invite:false},draft:{id:'blocked',from:'2026-12-21',to:'2026-12-27',status:'blocked',updated:now,notes:['Нет данных.'],actions:[]},diagnostic:{id:'diagnostic',status:'prepared',questions:[{id:1,question:'Найдите 2+2',options:['3','4','5','6'],difficulty:'easy',subtopic:'Сложение'}]}};
 async function api(d){calls.push(d);if(d.action==='adaptive_diagnostic_confirm'){s.diagnostic.status='assigned';s.diagnostic.due=now+172800000;}return {ok:true};}
 function refresh(){root.children=[];renderAdaptiveCycle(root,[s],{el,btn,api,perform:f=>f(),refresh})}
 const find=text=>all(root).find(e=>e.textContent===text);refresh();
 assert.ok(find('Входная диагностика'));assert.ok(find('Ожидает назначения'));assert.ok(find('1. Найдите 2+2'));
 await find('Назначить диагностику ученику').onclick();assert.deepEqual(calls,[{action:'adaptive_diagnostic_confirm',id:'diagnostic'}]);assert.ok(find('Ожидает ответов'));assert.ok(!find('Назначить диагностику ученику'));
 Object.assign(s.diagnostic,{status:'completed',followup:'queued',result:{correct:10,total:30,blanks:8,completed:now,topics:[{name:'Дроби',correct:1,total:2,blanks:1}]}});
 refresh();assert.ok(find('10 / 30'));assert.ok(find('8'));assert.ok(find('Агент готовит план по этим результатам. Обычно до 15 минут; обнови страницу позже.'));
});
