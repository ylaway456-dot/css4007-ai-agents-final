// Kazakhstan uses UTC+05:00 for current and future schedules.
export function almatyLocal(value){
 const m=String(value??'').match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?$/);
 if(!m)return NaN;
 const wall=m[1]+'T'+m[2]+':'+(m[3]||'00');
 const n=Date.parse(wall+'+05:00');
 return Number.isFinite(n)&&new Date(n+18000000).toISOString().slice(0,19)===wall?n:NaN;
}
export function almatyRFC3339(n){return new Date(n+18000000).toISOString().slice(0,19)+'+05:00';}
export async function sendMail(env,to,subject,body){
 if(!env.RESEND_API_KEY||!env.MAIL_FROM||!to)throw Error('Email не настроен');
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.MAIL_FROM,to:[to],subject,text:body})});if(!r.ok)throw Error('Email HTTP '+r.status);return (await r.json()).id;
}
async function calendarToken(env){
 if(!env.GOOGLE_CLIENT_ID||!env.GOOGLE_CLIENT_SECRET||!env.GOOGLE_REFRESH_TOKEN)throw Error('Google Calendar не настроен');
 const t=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,refresh_token:env.GOOGLE_REFRESH_TOKEN,grant_type:'refresh_token'})});if(!t.ok)throw Error('Google OAuth HTTP '+t.status);const {access_token}=await t.json();
 return access_token;
}
export async function calendarCheck(env){const token=await calendarToken(env);const r=await fetch('https://www.googleapis.com/calendar/v3/calendars/'+encodeURIComponent(env.GOOGLE_CALENDAR_ID||'primary')+'/events?maxResults=1',{headers:{Authorization:'Bearer '+token}});if(!r.ok)throw Error('Calendar HTTP '+r.status);return 'Доступ к событиям подтверждён';}
export async function calendar(env,w,email,remove=false){const access_token=await calendarToken(env);
 const id=w.id.replaceAll('-','');const base='https://www.googleapis.com/calendar/v3/calendars/'+encodeURIComponent(env.GOOGLE_CALENDAR_ID||'primary')+'/events';
 const r=await fetch(base+(remove?'/'+id:'')+'?sendUpdates='+(remove||email?'all':'none'),{method:remove?'DELETE':'POST',headers:{Authorization:'Bearer '+access_token,'Content-Type':'application/json'},...(remove?{}:{body:JSON.stringify({id,summary:w.title,start:{dateTime:almatyRFC3339(w.due),timeZone:'Asia/Almaty'},end:{dateTime:almatyRFC3339(w.end||w.due+3600000),timeZone:'Asia/Almaty'},attendees:email?[{email}]:[]})})});if(!r.ok)throw Error('Calendar HTTP '+r.status);return remove?{id}:await r.json();
}
export function gradeHomework(questions,answers,bank){if(!Array.isArray(answers)||answers.length!==questions.length)throw Error('Ответьте на все задания');return questions.map((q,i)=>{const b=bank.find(x=>x.id===q.id);if(!b||!Number.isInteger(answers[i])||answers[i]<0||answers[i]>=q.options.length)throw Error('Некорректный ответ');return {id:q.id,chosen:answers[i],correct:answers[i]===b.correctAnswer,expected:b.correctAnswer,solution:b.solution};});}

export async function calendarFreeBusy(env,start,end){
 const token=await calendarToken(env);
 const ids=[...new Set([env.GOOGLE_CALENDAR_ID||'primary',...String(env.GOOGLE_BUSY_CALENDAR_IDS||'').split(',').map(x=>x.trim()).filter(Boolean)])];
 if(ids.length>50)throw Error('Too many calendars');
 const r=await fetch('https://www.googleapis.com/calendar/v3/freeBusy',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({timeMin:new Date(start).toISOString(),timeMax:new Date(end).toISOString(),items:ids.map(id=>({id}))})});
 if(!r.ok)throw Error('Calendar FreeBusy HTTP '+r.status);
 const data=await r.json();return ids.flatMap(id=>{const cal=data.calendars?.[id];if(!cal||cal.errors?.length||!Array.isArray(cal.busy))throw Error('Не удалось проверить один из календарей');return cal.busy.map(b=>({start:Date.parse(b.start),end:Date.parse(b.end)}));});
}
