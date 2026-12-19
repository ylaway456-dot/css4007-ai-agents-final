// Timfy PPTX generator. Browser-native OOXML, with image-based artwork from
// the user's original template inherited via clean reusable slide layouts.
// Questions, theory, answer choices, and whiteboard grids are editable shapes.
import {theory} from './lesson-theory.mjs';
import {names} from './catalog.js';
const te=new TextEncoder(),b=s=>typeof s==='string'?te.encode(s):s;
const X='http://schemas.openxmlformats.org/drawingml/2006/main',P='http://schemas.openxmlformats.org/presentationml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',REL='http://schemas.openxmlformats.org/package/2006/relationships';
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const NS='xmlns:a="'+X+'" xmlns:p="'+P+'" xmlns:r="'+R+'"';
const W=1280,H=720,EMU=9525, purple='6900E9',ink='201A29',border='C087F7',soft='F6EAFE';
const esc=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
const emu=n=>Math.round(n*EMU);
const offset=(x,y,w,h)=>'<a:xfrm><a:off x="'+emu(x)+'" y="'+emu(y)+'"/><a:ext cx="'+emu(w)+'" cy="'+emu(h)+'"/></a:xfrm>';
const xfrmGroup='<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
const fill=c=>c?'<a:solidFill><a:srgbClr val="'+c+'"/></a:solidFill>':'<a:noFill/>';
const line=(c,width=1)=>'<a:ln w="'+Math.round(width*12700)+'">'+fill(c)+'</a:ln>';
const geometry=preset=>'<a:prstGeom prst="'+preset+'"><a:avLst/></a:prstGeom>';
const rels=items=>xml+'<Relationships xmlns="'+REL+'">'+items.map(([id,type,target])=>'<Relationship Id="'+id+'" Type="'+R+'/'+type+'" Target="'+target+'"/>').join('')+'</Relationships>';
function concat(parts){let len=0;for(const p of parts)len+=p.length;const all=new Uint8Array(len);let at=0;for(const p of parts){all.set(p,at);at+=p.length}return all;}
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc32(data){let c=0xffffffff;for(const v of data)c=crcTable[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function zip(files){
 const local=[],central=[];let offset=0;
 for(const [name,value] of Object.entries(files)){
  const data=b(value),n=b(name),crc=crc32(data),l=new Uint8Array(30),d=new DataView(l.buffer);
  d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(6,0x800,true);d.setUint16(12,0x0021,true);d.setUint32(14,crc,true);d.setUint32(18,data.length,true);d.setUint32(22,data.length,true);d.setUint16(26,n.length,true);
  const c=new Uint8Array(46),v=new DataView(c.buffer);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x800,true);v.setUint16(14,0x0021,true);v.setUint32(16,crc,true);v.setUint32(20,data.length,true);v.setUint32(24,data.length,true);v.setUint16(28,n.length,true);v.setUint32(42,offset,true);
  local.push(l,n,data);central.push(c,n);offset+=l.length+n.length+data.length;
 }
 const directory=concat(central),end=new Uint8Array(22),d=new DataView(end.buffer),count=Object.keys(files).length;d.setUint32(0,0x06054b50,true);d.setUint16(8,count,true);d.setUint16(10,count,true);d.setUint32(12,directory.length,true);d.setUint32(16,offset,true);
 return concat([...local,directory,end]);
}
function picture(id,name,rid){return '<p:pic><p:nvPicPr><p:cNvPr id="'+id+'" name="'+name+'"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>'+offset(0,0,W,H)+geometry('rect')+'</p:spPr></p:pic>';}
function layout(name){return xml+'<p:sldLayout '+NS+' type="blank" preserve="1"><p:cSld name="'+name+'"><p:spTree>'+xfrmGroup+picture(2,'Оформление Timfy','rId2')+'</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>';}
function measure(str,size,bold,metrics){const m=metrics[bold?'bold':'regular'];return Array.from(str).reduce((s,c)=>s+(m[c.codePointAt(0)]??780)*size*4/3/1000,0);}
function wrap(text,max,size,bold,metrics){
 const lines=[];for(const par of String(text??'').split(/\r?\n/)){
  let line='';for(const word of par.split(/\s+/).filter(Boolean)){
   const test=line?line+' '+word:word;if(measure(test,size,bold,metrics)<=max){line=test;continue;}
   if(line){lines.push(line);line='';}
   for(const c of word){if(line&&measure(line+c,size,bold,metrics)>max){lines.push(line);line='';}line+=c;}
  }lines.push(line);
 }return lines;
}
function fitted(text,w,h,opt,metrics){
 let size=opt.size??24;const min=opt.min??Math.min(size,14),bold=opt.bold??false;
 for(;size>=min;size-=0.5){const lines=wrap(text,w-6,size,bold,metrics),lh=size*4/3*1.30;
  if(lines.length*lh<=h-4)return {lines,size,lh,bold};}
 const lines=wrap(text,w-6,min,bold,metrics),lh=min*4/3*1.30;if(lines.length*lh>h-4)throw Error('Слишком длинный текст для слайда: '+String(text).slice(0,80));return {lines,size:min,lh,bold};
}
function painter(metrics){
 let id=2;const content=[];
 function box(x,y,w,h,opt={}){
  const name=opt.name||'Фигура';
  content.push('<p:sp><p:nvSpPr><p:cNvPr id="'+id+++'" name="'+esc(name)+'"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>'+offset(x,y,w,h)+geometry(opt.kind||'roundRect')+fill(opt.fill??'FFFFFF')+line(opt.stroke===undefined?border:opt.stroke,opt.strokeWidth??1.2)+'</p:spPr></p:sp>');
 }
 function text(text,x,y,w,h,opt={}){
  const ft=fitted(text,w,h,opt,metrics),name=opt.name||'Текст',sz=Math.round(ft.size*100),clr=opt.color||ink,anchor=opt.middle?'ctr':'t',align=opt.align||'l';
  const run='<a:rPr lang="ru-RU" sz="'+sz+'" b="'+(ft.bold?1:0)+'">'+fill(clr)+'<a:latin typeface="Montserrat"/><a:ea typeface="Montserrat"/><a:cs typeface="Montserrat"/></a:rPr>';
  const paragraphs=ft.lines.map(t=>'<a:p><a:pPr algn="'+align+'" marL="0" indent="0"><a:lnSpc><a:spcPts val="'+Math.round(ft.size*1.20*100)+'"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:spcAft><a:spcPts val="0"/></a:spcAft></a:pPr><a:r>'+run+'<a:t xml:space="preserve">'+esc(t)+'</a:t></a:r><a:endParaRPr lang="ru-RU" sz="'+sz+'"/></a:p>').join('');
  content.push('<p:sp><p:nvSpPr><p:cNvPr id="'+id+++'" name="'+esc(name)+'"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>'+offset(x,y,w,h)+geometry('rect')+fill(null)+line(null,0)+'</p:spPr><p:txBody><a:bodyPr wrap="none" lIns="0" rIns="0" tIns="0" bIns="0" anchor="'+anchor+'"/><a:lstStyle/>'+paragraphs+'</p:txBody></p:sp>');
 }
 function header(title,sub=''){text(title,148,19,930,68,{size:35,min:25,bold:true,color:purple,name:'Title'});if(sub)text(sub,150,91,930,38,{size:21,bold:true,color:ink,name:'Subtitle'});}
 function badge(t,x,y,size=49){box(x,y,size,size,{kind:'ellipse',fill:purple,stroke:purple,name:'Номер'});text(t,x+1,y+1,size-2,size-2,{size:21,min:16,bold:true,color:'FFFFFF',align:'ctr',middle:true});}
 function grid(x,y,w,h){
  box(x,y,w,h,{fill:'FAF2FE',stroke:border,name:'Место для решения'});
  const spacing=25;for(let i=spacing;i<w-4;i+=spacing)box(x+i,y+36,0.65,h-45,{kind:'rect',fill:'DEC8F6',stroke:null,strokeWidth:0});
  for(let i=53;i<h-8;i+=spacing)box(x+9,y+i,w-18,0.65,{kind:'rect',fill:'DEC8F6',stroke:null,strokeWidth:0});
  text('Место для решения',x+18,y+10,w-36,30,{size:16,bold:true,color:purple});
 }
 function slide(name){return xml+'<p:sld '+NS+'><p:cSld name="'+esc(name)+'"><p:spTree>'+xfrmGroup+content.join('')+'</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';}
 return {box,text,header,badge,grid,slide};
}
function answer(q){return String.fromCharCode(65+q.correctAnswer)+') '+q.options[q.correctAnswer];}
function planSlides(data,metrics){
 const qs=data.questions;if(!Array.isArray(qs)||!qs.length||qs.length>40||qs.some(q=>!q.topic||!theory[q.topic]||!Array.isArray(q.options)||!Number.isInteger(q.correctAnswer)||q.correctAnswer<0||q.correctAnswer>=q.options.length||!Array.isArray(q.solution)))throw Error('Для презентации нужны подтверждённые задания с решениями');
 if(data.variant!=='teacher')throw Error('Презентация с решениями доступна только преподавателю');
 const slides=[],add=(p,name,l=2)=>slides.push({name,layout:l,content:p.slide(name)}),topics=[...new Set(qs.map(q=>q.topic))];
 {
 const p=painter(metrics);
 p.text('Математика  /  Подготовка к ЕНТ',72,170,940,42,{size:22,bold:true,color:purple});
 p.text(data.title||names[topics[0]],65,229,970,210,{size:54,min:30,bold:true,color:purple,name:'Title'});
 p.text('Разбор материала и практика',72,435,955,67,{size:27,bold:true,name:'Subtitle'});
 for(const [i,label] of ['Теория','Разбор примера','Практика'].entries()){const x=68+i*310;p.box(x,552,288,88,{name:'Этап урока'});p.text(label,x+12,561,264,70,{size:20,min:18,bold:true,align:'ctr',middle:true});}
 add(p,'Титульный слайд',1);
 }
 for(const topic of topics){
  const p=painter(metrics);p.header(names[topic]||topic,'Основные правила');
  for(const [i,[title,desc]] of theory[topic].entries()){
   const x=70+(i%2)*575,y=145+Math.floor(i/2)*260;
   p.box(x,y,555,235,{name:title});
   p.text(title,x+22,y+20,511,58,{size:23,min:19,bold:true,color:purple,name:'Panel heading'});
   p.text(desc,x+22,y+86,511,130,{size:21,min:16});
  }add(p,'Теория: '+names[topic]);
 }
 // One worked example and an individual exercise slide for every other bank item.
 {
  const q=qs[0],p=painter(metrics);p.header('Разберём пример',names[q.topic]);
  p.box(70,145,1130,155);p.badge('1',92,163);
  p.text(q.question,160,160,1010,124,{size:27,min:20,bold:true});
  p.box(70,325,1130,250,{name:'Разбор решения'});
  p.text('Решение',95,342,1060,45,{size:23,bold:true,color:purple,name:'Panel heading'});
  p.text(q.solution.join('\n'),95,395,1058,154,{size:24,min:17});
  p.box(70,594,1130,75,{fill:soft,stroke:border});p.text('Ответ: '+answer(q),91,603,1086,55,{size:24,min:19,bold:true,color:purple,middle:true});
  add(p,'Разбор задания 1');
 }
 for(let i=1;i<qs.length;i++){
  const q=qs[i],p=painter(metrics);p.header('Самостоятельная практика',names[q.topic]);
  p.box(70,145,1130,166);p.badge(String(i+1),92,163);
  p.text(q.question,160,160,1010,138,{size:27,min:19,bold:true});
  const cols=q.options.length<=3?q.options.length:2,rowCount=Math.ceil(q.options.length/cols),gap=12,cellW=(1130-(cols-1)*gap)/cols;
  for(let j=0;j<q.options.length;j++){const x=70+(j%cols)*(cellW+gap),y=327+Math.floor(j/cols)*58;p.box(x,y,cellW,49);p.text(String.fromCharCode(65+j)+') '+q.options[j],x+14,y+5,cellW-28,39,{size:20,min:15,bold:true,middle:true});}
  const gy=327+rowCount*58+20;p.grid(70,gy,1130,665-gy);
  add(p,'Практика: задание '+(i+1));
 }
 // Answers and full original step-by-step solutions are grouped at the end,
 // so the teacher can stop or hide those slides while students work.
 const needsSpace=q=>q.question.length>125||q.solution.join(' ').length>145;
 for(let from=0;from<qs.length;){
  const p=painter(metrics);p.header('Ответы и решения','Проверка после самостоятельной работы');
  const count=needsSpace(qs[from])||!qs[from+1]||needsSpace(qs[from+1])?1:2;
  if(count===1&&needsSpace(qs[from])){
   const q=qs[from];p.box(70,145,1130,515);p.badge(String(from+1),89,162);
   p.text('Ответ: '+answer(q),157,160,1008,54,{size:28,min:20,bold:true,color:purple});
   p.text(q.question,157,226,1008,155,{size:25,min:19,bold:true});
   p.text('Решение',157,391,1008,42,{size:23,bold:true,color:purple});
   p.text(q.solution.join('\n'),157,444,1008,190,{size:23,min:16});
  }else{
   for(let j=0;j<count;j++){
    const q=qs[from+j],n=from+j+1,y=145+j*260;p.box(70,y,1130,235);
    p.badge(String(n),89,y+17);
    p.text('Ответ: '+answer(q),157,y+15,1008,44,{size:24,min:18,bold:true,color:purple});
    p.text(q.question,157,y+66,1008,76,{size:18,min:14,bold:true});
    p.text(q.solution.join('\n'),157,y+148,1008,77,{size:17,min:13});
   }
  }
  add(p,'Решения '+(from+1)+'–'+(from+count));from+=count;
 }
 return slides;
}
export function createLessonPptx(data,assets){
 const {base,cover,body,metrics}=assets,slides=planSlides(data,metrics);
 const files={};
 files['ppt/theme/theme1.xml']=base.theme;files['ppt/slideMasters/slideMaster1.xml']=xml+base.master;
 files['ppt/slideMasters/_rels/slideMaster1.xml.rels']=rels([['rId1','slideLayout','../slideLayouts/slideLayout1.xml'],['rId2','slideLayout','../slideLayouts/slideLayout2.xml'],['rId3','theme','../theme/theme1.xml']]);
 files['ppt/media/cover.png']=cover;files['ppt/media/body.png']=body;
 for(let i=1;i<=2;i++){files['ppt/slideLayouts/slideLayout'+i+'.xml']=layout(i===1?'Timfy – обложка':'Timfy – урок');files['ppt/slideLayouts/_rels/slideLayout'+i+'.xml.rels']=rels([['rId1','slideMaster','../slideMasters/slideMaster1.xml'],['rId2','image','../media/'+(i===1?'cover':'body')+'.png']]);}
 files['_rels/.rels']=rels([['rId1','officeDocument','ppt/presentation.xml']]);
 const prs=[['rId1','slideMaster','slideMasters/slideMaster1.xml']];
 let list='';
 slides.forEach((s,i)=>{const n=i+1,rid='rId'+(i+2);prs.push([rid,'slide','slides/slide'+n+'.xml']);list+='<p:sldId id="'+(256+i)+'" r:id="'+rid+'"/>';files['ppt/slides/slide'+n+'.xml']=s.content;files['ppt/slides/_rels/slide'+n+'.xml.rels']=rels([['rId1','slideLayout','../slideLayouts/slideLayout'+s.layout+'.xml']]);});
 files['ppt/_rels/presentation.xml.rels']=rels(prs);
 files['ppt/presentation.xml']=xml+'<p:presentation '+NS+'><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>'+list+'</p:sldIdLst><p:sldSz cx="'+emu(W)+'" cy="'+emu(H)+'" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>';
 const main='application/vnd.openxmlformats-officedocument.presentationml.';
 files['[Content_Types].xml']=xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/ppt/presentation.xml" ContentType="'+main+'presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="'+main+'slideMaster+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'+[1,2].map(i=>'<Override PartName="/ppt/slideLayouts/slideLayout'+i+'.xml" ContentType="'+main+'slideLayout+xml"/>').join('')+slides.map((_,i)=>'<Override PartName="/ppt/slides/slide'+(i+1)+'.xml" ContentType="'+main+'slide+xml"/>').join('')+'</Types>';
 return zip(files);
}
let cache;
async function template(){
 if(!cache)cache=Promise.all(['base.json','cover.png','body.png','metrics.json'].map(n=>fetch(new URL('./pptx-template/'+n,import.meta.url)))).then(async rs=>{if(rs.some(r=>!r.ok))throw Error('Шаблон Timfy недоступен');return {base:await rs[0].json(),cover:new Uint8Array(await rs[1].arrayBuffer()),body:new Uint8Array(await rs[2].arrayBuffer()),metrics:await rs[3].json()};}).catch(e=>{cache=null;throw e;});
 return cache;
}
export async function downloadLessonPptx(data){
 const content=createLessonPptx(data,await template());
 const name=String(data.title||'Урок Timfy').replace(/[<>:"/\\|?*\r\n]/g,'_').slice(0,100)+'_Timfy.pptx';
 const url=URL.createObjectURL(new Blob([content],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
