// Self-contained PDF writer with embedded Unicode TrueType font.
// All document text is selectable, searchable and printable, including Cyrillic.
const encoder=new TextEncoder();
const bytes=s=>typeof s==='string'?encoder.encode(s):s;
const join=parts=>{const n=parts.reduce((x,p)=>x+p.length,0),r=new Uint8Array(n);let off=0;for(const p of parts){r.set(p,off);off+=p.length}return r};
const hex=n=>n.toString(16).toUpperCase().padStart(4,'0');
const unicodeHex=s=>Array.from({length:s.length},(_,i)=>hex(s.charCodeAt(i))).join('');
const PAGE_W=595,PAGE_H=842,MARGIN=42,WIDTH=PAGE_W-2*MARGIN,BOTTOM=53;
const color=(r,g,b)=>[r,g,b].map(n=>(n/255).toFixed(3)).join(' ');
const ink=color(29,35,49),mute=color(81,88,102),accent=color(77,49,154);
function pdfBuilder(){
 const objects=[null];
 function reserve(){objects.push(null);return objects.length-1;}
 function set(id,v){objects[id]=bytes(v);}
 function add(v){const id=reserve();set(id,v);return id;}
 function stream(data,extra=''){const v=bytes(data);return add(join([bytes('<< /Length '+v.length+' '+extra+' >>\nstream\n'),v,bytes('\nendstream')]));}
 function finish(root){
  const parts=[bytes('%PDF-1.7\n'),new Uint8Array([37,226,227,207,211,10])],offsets=[0];let offset=parts[0].length+parts[1].length;
  for(let id=1;id<objects.length;id++){if(!objects[id])throw Error('PDF object missing');const obj=join([bytes(id+' 0 obj\n'),objects[id],bytes('\nendobj\n')]);offsets.push(offset);parts.push(obj);offset+=obj.length;}
  const xref='xref\n0 '+objects.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+objects.length+' /Root '+root+' 0 R >>\nstartxref\n'+offset+'\n%%EOF\n';
  return join([...parts,bytes(xref)]);
 }
 return {reserve,set,add,stream,finish};
}
export function createLessonPdf(data,fontBytes,metrics){
 if(!Array.isArray(data.questions)||!data.questions.length||data.questions.length>40)throw Error('Нет материалов для PDF');
 const teacher=data.variant==='teacher';
 if(teacher&&data.questions.some(q=>!Number.isInteger(q.correctAnswer)||!Array.isArray(q.solution)))throw Error('Решения недоступны');
 const glyphs=metrics.glyphs,used=new Map(),cids=[null];
 const clean=s=>Array.from(String(s??'').normalize('NFC').replace(/[\r\t]/g,' ')).map(ch=>ch==='\n'||glyphs[ch.codePointAt(0)]?ch:'?').join('');
 const measure=(s,size)=>Array.from(s).reduce((sum,ch)=>sum+(glyphs[ch.codePointAt(0)]?.[1]||0)*size/1000,0);
 const encoded=s=>Array.from(s,ch=>{
  if(!used.has(ch)){used.set(ch,cids.length);cids.push(ch);}
  return hex(used.get(ch));
 }).join('');
 function wrap(raw,size,maxWidth){
  const output=[];
  for(const paragraph of clean(raw).split('\n')){
   let line='';
   for(const word of paragraph.trim().split(/\s+/).filter(Boolean)){
    const combined=line?line+' '+word:word;
    if(measure(combined,size)<=maxWidth){line=combined;continue;}
    if(line){output.push(line);line='';}
    for(const ch of word){if(line&&measure(line+ch,size)>maxWidth){output.push(line);line='';}line+=ch;}
   }
   output.push(line);
  }
  return output;
 }
 const pages=[];let ops=[],y=0;
 const line=(s,x,baseline,size,fill=ink)=>{ops.push('BT /F1 '+size+' Tf '+fill+' rg 1 0 0 1 '+x.toFixed(2)+' '+baseline.toFixed(2)+' Tm <'+encoded(clean(s)) +'> Tj ET');};
 const rule=(x1,x2,yy)=>ops.push('0.78 0.79 0.81 RG 0.55 w '+x1+' '+yy.toFixed(2)+' m '+x2+' '+yy.toFixed(2)+' l S');
 const flush=()=>{if(ops.length){rule(MARGIN,PAGE_W-MARGIN,37);line('Timfy  /  '+(teacher?'Преподаватель':'Ученик'),MARGIN,23,9,mute);line('Страница '+(pages.length+1),PAGE_W-120,23,9,mute);pages.push(ops.join('\n'));ops=[];}};
 function nextPage(first=false){
  flush();
  line('Timfy',MARGIN,PAGE_H-37,19,accent);
  const kind=teacher?'МАТЕРИАЛЫ ПРЕПОДАВАТЕЛЯ':'ЗАДАНИЯ ДЛЯ УЧЕНИКА';
  line(kind,PAGE_W-MARGIN-measure(kind,9),PAGE_H-35,9,mute);
  rule(MARGIN,PAGE_W-MARGIN,PAGE_H-48);
  y=PAGE_H-69;
  if(!first){line('Продолжение',MARGIN,y,10,mute);y-=22;}
 }
 function contentLine(text,size=12,indent=0,fill=ink,leading=size*1.42){
  if(y-leading<BOTTOM)nextPage();
  line(text,MARGIN+indent,y,size,fill);y-=leading;
 }
 function block(raw,size=12,indent=0,fill=ink,leading=size*1.42){
  wrap(raw,size,WIDTH-indent).forEach(t=>contentLine(t,size,indent,fill,leading));
 }
 function dateString(n){return Number.isFinite(n)?new Date(n).toLocaleString('ru-RU',{timeZone:'Asia/Almaty',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';}
 nextPage(true);
 block(data.title||'Практика',20,0,ink,26);
 const who=[data.student&&'Ученик: '+data.student,dateString(data.due),data.questions.length+' заданий'].filter(Boolean).join('  •  ');
 block(who,10.5,0,mute,15);
 if(teacher&&data.agenda){y-=4;block('План урока: '+data.agenda,10.5,0,mute,15);}
 y-=7;
 if(!teacher){block('Имя: ____________________________     Дата: ______________',10,0,mute,15);y-=5;}
 else {block('Верные ответы и решения приведены после каждого задания.',10,0,mute,15);y-=5;}
 rule(MARGIN,PAGE_W-MARGIN,y+5);y-=12;
 for(const [i,q] of data.questions.entries()){
  const qLines=wrap((i+1)+'. '+q.question,12,WIDTH);
  const opts=q.options.map((v,j)=>String.fromCharCode(65+j)+') '+v);
  let optionLines=[];
  if(opts.length===4&&opts.every(t=>!/[\r\n]/.test(t)&&measure(clean(t),11)<=WIDTH/2-20)){
   optionLines=[{cols:[opts[0],opts[1]]},{cols:[opts[2],opts[3]]}];
  }else optionLines=opts.flatMap(t=>wrap(t,11,WIDTH-14).map(v=>({text:v})));
  const answers=teacher?wrap('Ответ: '+String.fromCharCode(65+q.correctAnswer)+') '+q.options[q.correctAnswer],11,WIDTH-14):[];
  const steps=teacher?q.solution.flatMap(s=>wrap(s,10.5,WIDTH-14)):[];
  const need=qLines.length*17+optionLines.length*16+answers.length*16+steps.length*15+16;
  if(need<=PAGE_H-120&&y-need<BOTTOM)nextPage();
  qLines.forEach(t=>contentLine(t,12,0,ink,17));
  for(const o of optionLines){
   if(o.cols){if(y-16<BOTTOM)nextPage();line(o.cols[0],MARGIN+13,y,11);line(o.cols[1],MARGIN+WIDTH/2+7,y,11);y-=16;}
   else contentLine(o.text,11,13,ink,16);
  }
  if(teacher){y-=3;answers.forEach(t=>contentLine(t,11,13,accent,16));steps.forEach(t=>contentLine(t,10.5,13,mute,15));}
  y-=12;
 }
 flush();
 const pdf=pdfBuilder(),root=pdf.reserve(),pageTree=pdf.reserve();
 const fontFile=pdf.stream(fontBytes,'/Length1 '+fontBytes.length);
 const descriptor=pdf.add('<< /Type /FontDescriptor /FontName /DejaVuSans /Flags 32 /FontBBox ['+metrics.bbox.join(' ')+'] /ItalicAngle 0 /Ascent '+metrics.ascent+' /Descent '+metrics.descent+' /CapHeight 729 /StemV 80 /FontFile2 '+fontFile+' 0 R >>');
 const map=new Uint8Array(cids.length*2),widths=[];
 for(let cid=1;cid<cids.length;cid++){const [gid,w]=glyphs[cids[cid].codePointAt(0)];map[cid*2]=gid>>8;map[cid*2+1]=gid&255;widths.push(w);}
 const cidmap=pdf.stream(map);
 const descendant=pdf.add('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /DejaVuSans /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor '+descriptor+' 0 R /CIDToGIDMap '+cidmap+' 0 R /DW 1000 /W [1 ['+widths.join(' ')+']] >>');
 const mappings=cids.slice(1).map((ch,i)=>'<'+hex(i+1)+'> <'+unicodeHex(ch)+'>');
 let cmap='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /TimfyUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
 for(let i=0;i<mappings.length;i+=100){const chunk=mappings.slice(i,i+100);cmap+=chunk.length+' beginbfchar\n'+chunk.join('\n')+'\nendbfchar\n';}
 cmap+='endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n';
 const unicode=pdf.stream(cmap);
 const font=pdf.add('<< /Type /Font /Subtype /Type0 /BaseFont /DejaVuSans /Encoding /Identity-H /DescendantFonts ['+descendant+' 0 R] /ToUnicode '+unicode+' 0 R >>');
 const ids=pages.map(page=>{const contents=pdf.stream(page);return pdf.add('<< /Type /Page /Parent '+pageTree+' 0 R /MediaBox [0 0 '+PAGE_W+' '+PAGE_H+'] /Resources << /Font << /F1 '+font+' 0 R >> >> /Contents '+contents+' 0 R >>')});
 pdf.set(pageTree,'<< /Type /Pages /Kids ['+ids.map(id=>id+' 0 R').join(' ')+'] /Count '+ids.length+' >>');pdf.set(root,'<< /Type /Catalog /Pages '+pageTree+' 0 R >>');
 return pdf.finish(root);
}
let fontCache;
export async function downloadLessonPdf(data){
 if(!fontCache)fontCache=Promise.all([fetch(new URL('./pdf-font/DejaVuSans.ttf',import.meta.url)),fetch(new URL('./pdf-font/metrics.json',import.meta.url))]).then(async([f,m])=>{if(!f.ok||!m.ok)throw Error('PDF-шрифт недоступен');return [new Uint8Array(await f.arrayBuffer()),await m.json()]}).catch(e=>{fontCache=null;throw e});
 const [font,metrics]=await fontCache;
 const pdf=createLessonPdf(data,font,metrics);
 const filename=String(data.title||'Timfy').replace(/[<>:"/\\|?*\r\n]/g,'_').slice(0,100)+'_'+(data.variant==='teacher'?'решения':'задания')+'.pdf';
 const url=URL.createObjectURL(new Blob([pdf],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
