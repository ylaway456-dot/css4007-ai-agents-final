// WhatsApp click-to-chat: a draft link, never an API send.
export const REPORT_BODY='Здравствуйте! Еженедельный отчёт Timfy по ученику {{1}} за период {{2}}.\n\nЗанятия: {{3}}.\nДомашние задания: {{4}}.\nТестирование: {{5}}.\nТемы для повторения: {{6}}.\nРекомендация: {{7}}.\n\nЕсли вы больше не хотите получать отчёты, сообщите преподавателю.';
export function normalizePhone(value){
 const s=String(value??'').trim().replace(/[ ()-]/g,'');
 return /^\+[1-9]\d{7,14}$/.test(s)&&(!s.startsWith('+7')||s.length===12)?s:null;
}
export function renderReport(params){return REPORT_BODY.replace(/\{\{([1-7])\}\}/g,(_,n)=>params[Number(n)-1]);}
export function safeParam(value,max=120){return Array.from(String(value??'').replace(/\s+/g,' ').replace(/[\u0000-\u001f\u007f]/g,'').trim()||'Нет данных').slice(0,max).join('');}
export function whatsappDraftLink(phone,text){
 const number=normalizePhone(phone);
 if(!number||typeof text!=='string'||!text.trim())return null;
 return 'https://wa.me/'+number.slice(1)+'?text='+encodeURIComponent(text);
}
