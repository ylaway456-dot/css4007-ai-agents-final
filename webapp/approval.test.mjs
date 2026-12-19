import test from 'node:test';
import assert from 'node:assert/strict';
import {workspace,confirm} from './worker/admin.mjs';
test('bulk parent reports require admin confirmation and consume token once',async()=>{
 const store=new Map(); const tx={get:async k=>store.get(k),delete:async k=>store.delete(k)};
 const c={env:{},rows(){throw Error('unexpected query before approval')},storage:{put:async(k,v)=>store.set(k,v),transaction:async fn=>fn(tx)}};
 const d={action:'admin_agent',text:'Отправь всем родителям отчёты за текущую неделю'};
 assert.equal((await workspace(c,'u',false,d)).status,403);
 const p=await (await workspace(c,'u',true,d)).json();assert.equal(p.actions[0].tool,'parent_reports');assert.ok(p.token);
 const r=await (await confirm(c,{id:p.token})).json();assert.match(r.results[0],/не настроен/);
 assert.equal((await confirm(c,{id:p.token})).status,400);
});
