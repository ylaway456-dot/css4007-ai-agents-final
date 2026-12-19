import {analyseAdaptive} from './adaptive-cycle.mjs';
import {buildParentReport,reportRange} from './parent-reports.mjs';
import {practiceBank} from './timfy/practice_bank.mjs';
export function analysisRequest(text){return /анализ|проанализ|успеваемост|слабых тем/i.test(text)&&!/назначь|опубликуй|создай урок|учебный план|расписание/i.test(text)}
export function prepareAnalysis(c,text,now=Date.now()){
 const members=c.rows('SELECT uid,id,name FROM member WHERE enabled=1 ORDER BY name');
 const tokens=value=>String(value||'').toLowerCase().replace(/ё/g,'е').match(/[\p{L}\p{N}]+/gu)||[];
 const words=tokens(text);
 const matches=members.map(m=>{const [first,...rest]=tokens(m.name);if(!first)return {m,score:0};let score=0;for(let i=0;i<words.length;i++){const w=words[i];const stem=first.replace(/[ая]$/u,'');const forms=new Set([first,...(stem!==first?['ы','и','е','у','ю','ой','ей','ою','ею'].map(x=>stem+x):[])]);if(!forms.has(w))continue;const full=rest.length&&rest.every((v,j)=>words[i+j+1]===v);score=Math.max(score,full?20+rest.length*10:10);}return {m,score};}).filter(x=>x.score>0);
 const best=Math.max(0,...matches.map(x=>x.score));
 const all=/всех|каждого|учеников|успеваемость учеников/i.test(text);
 const targets=all?members:matches.filter(x=>x.score===best).map(x=>x.m);
 if(!targets.length||(!all&&targets.length!==1))return {message:'Уточни имя ученика или напиши «всех учеников».'+(targets.length?' Возможные совпадения: '+targets.map(m=>m.name).join(', '):''),actions:[]};
 const count=Math.min(40,Math.max(1,Number(text.match(/(\d+)\s*(?:конкретных\s+)?задан/i)?.[1]||8)));
 const lines=['Анализ выполнен. Период анализа: последние 28 дней. Отчёты: текущая неделя. Ничего не отправлено и не назначено.'];
 for(const m of targets){
 const a=analyseAdaptive(c,m.uid,now),weak=a.ranked.filter(x=>x.priority>0),topics=weak.slice(0,5),used=new Set(a.used),picked=[];
 lines.push('\n'+m.name+' — '+a.attempts+' тренировок/пробников, '+a.homework+' проверенных ДЗ.');
 lines.push(!a.ranked.length?'Недостаточно данных для оценки.':!weak.length?'В доступных работах потерь баллов нет.': 'Темы для повторения: '+weak.length);
 for(const t of topics)lines.push(`${t.name}: ${t.accuracy===null?'процент неизвестен':t.accuracy+'% баллов ('+t.earned+'/'+t.total+')'}${t.unknown?' · есть ошибки без полной статистики':''}`);
 while(picked.length<count){let added=false;for(const t of topics){if(picked.length>=count)break;const q=practiceBank.find(q=>q.topic===t.topic&&!used.has(q.id));if(q){used.add(q.id);picked.push(q);added=true;}}if(!added)break;}
 lines.push('Подобрано новых заданий: '+picked.length+' из '+count+'.');
 for(const q of picked)lines.push('№'+q.id+' · '+q.question+'\n'+q.options.map((v,i)=>String.fromCharCode(65+i)+') '+v).join(' | '));
 lines.push('\nЧерновик отчёта родителям:\n'+buildParentReport(c,m,reportRange(now,'current')).text);
 }
 return {message:lines.join('\n'),actions:[]};
}
