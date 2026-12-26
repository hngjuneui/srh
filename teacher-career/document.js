'use strict';
(() => {
  const MAX=24*1024*1024, td=new TextDecoder();
  const decode=b=>{let t=td.decode(b);return t.includes('\ufffd')?new TextDecoder('euc-kr').decode(b):t};
  const xml=s=>{const d=new DOMParser().parseFromString(s,'application/xml');if(d.querySelector('parsererror'))throw Error('문서 XML 형식을 읽을 수 없습니다.');return d};
  const nodes=(el,n)=>Array.from(el.getElementsByTagNameNS('*',n));
  const local=(el,n)=>el.getAttribute(n)??Array.from(el.attributes).find(a=>a.localName===n)?.value;
  async function unzip(buf){
    const b=new Uint8Array(buf),v=new DataView(buf);let end=-1;
    for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break}
    if(end<0)throw Error('ZIP 기반 문서가 아니거나 암호화되어 있습니다.');
    let count=v.getUint16(end+10,true),off=v.getUint32(end+16,true),total=0;const entries=new Map();
    if(count>4000)throw Error('파일 내부 항목이 너무 많습니다.');
    for(let i=0;i<count;i++){
      if(off+46>b.length||v.getUint32(off,true)!==0x02014b50)throw Error('손상된 문서');
      let flag=v.getUint16(off+8,true),method=v.getUint16(off+10,true),size=v.getUint32(off+20,true),raw=v.getUint32(off+24,true),n=v.getUint16(off+28,true),x=v.getUint16(off+30,true),c=v.getUint16(off+32,true),pos=v.getUint32(off+42,true);
      let name=td.decode(b.subarray(off+46,off+46+n));off+=46+n+x+c;
      if(!(/\.xml$/i.test(name)))continue;
      total+=raw;if(raw>MAX||total>MAX*2||flag&1)throw Error('문서 크기 제한 또는 암호화된 파일');
      if(pos+30>b.length||v.getUint32(pos,true)!==0x04034b50)throw Error('손상된 문서');
      const start=pos+30+v.getUint16(pos+26,true)+v.getUint16(pos+28,true);
      if(start+size>b.length)throw Error('손상된 문서');
      entries.set(name,async()=>{const chunk=b.subarray(start,start+size);if(method===0)return decode(chunk);if(method!==8)throw Error('지원하지 않는 압축 형식');if(typeof DecompressionStream==='undefined')throw Error('브라우저를 업데이트하거나 텍스트로 저장해 주세요.');const stream=new Blob([chunk]).stream().pipeThrough(new DecompressionStream('deflate-raw'));const reader=stream.getReader();let parts=[],len=0;while(true){let {value,done}=await reader.read();if(done)break;len+=value.length;if(len>Math.min(MAX,raw+1024)){reader.cancel();throw Error('압축 해제 용량 제한');}parts.push(value)}return decode(new Uint8Array(await new Blob(parts).arrayBuffer()))});
    }
    return entries;
  }
  function paragraphs(doc){const result=[];function walk(el){if(el.nodeType!==1)return;let name=el.localName;if(name==='tr'){const cells=Array.from(el.children).filter(x=>x.localName==='tc');if(cells.length){result.push(cells.map(c=>nodes(c,'t').map(t=>t.textContent).join(' ').trim()).join(' | '));return}}if(name==='p'){if(nodes(el,'tr').length){for(const e of el.children)walk(e);return}let line=nodes(el,'t').map(t=>t.textContent).join('').trim();if(line)result.push(line);return}for(const e of el.children)walk(e)}walk(doc.documentElement);return result.join('\n')}
  async function spreadsheet(entries){
    let shared=[],isDate=new Set();
    if(entries.has('xl/sharedStrings.xml'))shared=nodes(xml(await entries.get('xl/sharedStrings.xml')()),'si').map(si=>nodes(si,'t').map(t=>t.textContent).join(''));
    if(entries.has('xl/styles.xml')){let s=xml(await entries.get('xl/styles.xml')()),ids=new Set([14,15,16,17,22,27,28,29,30,31,34,35,36,50,51,52,53,54,55,56,57,58]);for(let f of nodes(s,'numFmt'))if(/[yd]|년|일/i.test((local(f,'formatCode')||'').replace(/"[^"]*"/g,'')))ids.add(+local(f,'numFmtId'));let xf=nodes(s,'cellXfs')[0];if(xf)Array.from(xf.children).forEach((c,i)=>{if(ids.has(+local(c,'numFmtId')))isDate.add(i)})}
    let lines=[],base=Date.UTC(1899,11,30);
    if(entries.has('xl/workbook.xml')){let w=nodes(xml(await entries.get('xl/workbook.xml')()),'workbookPr')[0];if(w&&['1','true'].includes(local(w,'date1904')))base=Date.UTC(1904,0,1)}
    for(let [name,read] of entries)if(/^xl\/worksheets\/sheet\d+\.xml$/i.test(name)){let d=xml(await read());for(let row of nodes(d,'row')){let vals=nodes(row,'c').map(c=>{let t=local(c,'t'),v=nodes(c,'v')[0]?.textContent||'';if(t==='s')return shared[+v]||'';if(t==='inlineStr')return nodes(c,'t').map(x=>x.textContent).join('');if(isDate.has(+local(c,'s'))&&+v>0&&+v<100000)return new Date(base+Math.floor(+v)*86400000).toISOString().slice(0,10);return v});if(vals.some(Boolean))lines.push(vals.join(' | '))}}
    return lines.join('\n');
  }
  async function pdfText(buf){
    const base=new URL('vendor/',document.baseURI),pdf=await import(new URL('pdf.min.mjs',base).href);
    pdf.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.mjs',base).href;
    const task=pdf.getDocument({data:new Uint8Array(buf),cMapUrl:new URL('cmaps/',base).href,cMapPacked:true,isEvalSupported:false,useWasm:false,disableFontFace:true,stopAtErrors:false});
    const doc=await task.promise;let result=[];
    try{for(let i=1;i<=Math.min(doc.numPages,100);i++){let p=await doc.getPage(i),content=await p.getTextContent(),rows=[];for(let item of content.items){if(!item.str?.trim())continue;let [,,,,x,y]=item.transform;let r=rows.find(a=>Math.abs(a.y-y)<3);if(!r){r={y,items:[]};rows.push(r)}r.items.push({x,s:item.str})}result.push(rows.sort((a,b)=>b.y-a.y).map(r=>r.items.sort((a,b)=>a.x-b.x).map(i=>i.s).join(' ')).join('\n'));p.cleanup()}return result.join('\n')}finally{await task.destroy()}
  }
  async function readFile(file){
    if(file.size>MAX)throw Error('24MB 이하 파일을 사용해 주세요.');
    let ext=file.name.toLowerCase().split('.').pop(),buf=await file.arrayBuffer();
    if(ext==='pdf')return pdfText(buf);
    if(['txt','csv','tsv'].includes(ext))return decode(new Uint8Array(buf));
    if(['xlsx','docx','hwpx'].includes(ext)){const e=await unzip(buf);if(ext==='xlsx')return spreadsheet(e);let names=ext==='docx'?['word/document.xml']:[...e.keys()].filter(n=>/^Contents\/section\d+\.xml$/i.test(n)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));let out=[];for(let n of names)if(e.has(n))out.push(paragraphs(xml(await e.get(n)())));return out.join('\n')}
    throw Error('PDF·XLSX·DOCX·HWPX·TXT·CSV 형식만 지원합니다.');
  }
  function dates(s){let out=[];const re=/(?<!\d)((?:19|20)\d{2})\s*(?:[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?|([01]\d)([0-3]\d))(?!\d)/g;for(let m of s.matchAll(re)){let str=m[1]+'-'+(m[2]||m[4]).padStart(2,'0')+'-'+(m[3]||m[5]).padStart(2,'0');let t=Date.parse(str+'T00:00:00Z');if(Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===str)out.push(str)}return out}
  const rules=[['birth','생년월일',/생년\s*월일|출생\s*일/],['hire','최초 정규 임용일',/최초\s*(?:정규\s*)?(?:임용|발령)\s*일?|정규\s*(?:교원|교사)\s*임용\s*일/],['seoulHire','서울 근무 시작일',/서울\s*(?:시교육청\s*)?(?:근무\s*시작|임용|전입)\s*일/],['certDate','1급 정교사 취득일',/(?:정교사\s*\(?\s*1\s*급|1\s*급\s*정교사|1\s*정\s*(?:자격|연수)).*(?:취득|자격|연수|발급|\d{4})/]];
  const leaveRules=[['injury',/공무상\s*(?:질병|부상|재해)/],['military',/병역|군\s*휴직|군\s*복무|현역\s*복무|입대/],['childcare',/육아\s*휴직|임신\s*휴직|출산\s*휴직/],['adoption',/입양\s*휴직/],['fertility',/난임|불임/],['family',/가족\s*돌봄|간병\s*휴직/],['spouse',/동반\s*휴직/],['studyAbroad',/유학\s*휴직/],['trainingLeave',/연수\s*휴직/],['employmentPart',/비상근.*고용|고용.*비상근/],['employmentFull',/상근.*고용|고용.*상근/],['union',/노조\s*전임/],['obligation',/의무\s*수행/],['selfdev',/자기\s*개발/],['sickness',/질병\s*휴직/],['dispatch',/교육청.*파견|교육지원청.*파견/],['otherDispatch',/파견/],['suspension',/정직|직위\s*해제/],['gap',/경력\s*단절|미재직/],['other',/휴직/]];
  function extract(text,knownHire=''){
    const lines=text.split(/\r?\n/).map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean).slice(0,20000),out=[];
    const push=c=>{let key=JSON.stringify([c.kind,c.key,c.type,c.year,c.sem,c.start,c.end,c.value]);if(!out.some(x=>x._key===key))out.push({...c,_key:key})};
    for(let i=0;i<lines.length;i++){let line=lines[i],ds=dates(line);for(let [key,label,re] of rules)if(re.test(line)){let v=ds.length===1?ds[0]:!ds.length?dates(lines[i+1]||'')[0]:null;if(v)push({kind:'field',key,label,value:v,checked:true,source:line})}
      if(/호봉/.test(line)){let m=line.match(/(?:호봉\s*[:|]?\s*(\d{1,2})|\b(\d{1,2})\s*호봉)/);let v=+(m?.[1]||m?.[2]);if(v>=1&&v<=40)push({kind:'field',key:'step',label:'현재 호봉',value:String(v),checked:true,source:line})}
      if(/재직\s*기간|근무\s*기간/.test(line)&&ds.length>=1&&!/휴직|군복무|기간제/.test(line))push({kind:'field',key:'hire',label:'재직기간 시작일 (최초 임용일인지 확인)',value:ds[0],checked:false,source:line});
    }
    let hire=out.find(c=>c.key==='hire'&&c.checked)?.value||knownHire;
    for(let line of lines){let ds=dates(line),leave=leaveRules.find(([,r])=>r.test(line));
      if(ds.length>=2&&ds[0]<=ds[1]&&!/생년월일|1급\s*정교사/.test(line)){
        let [start,end]=ds;if(leave){let type=leave[0],before=type==='military'&&(/임용\s*전/.test(line)||hire&&end<hire);push({kind:before?'prior':'leave',type,start,end,checked:before||Boolean(hire&&start>=hire&&type!=='other'),source:line})}
        else if(/기간제|사립\s*(?:정규|교원|교사)|강사/.test(line)&&(!hire||end<hire)){let type=/사립/.test(line)&&!/기간제/.test(line)?'private':/강사/.test(line)?'tempC':'tempB';push({kind:'prior',type,start,end,checked:false,source:line})}
      }
      if(leave&&ds.length===1&&/현재\s*휴직|휴직\s*중|복직\s*예정|~\s*현재/.test(line))push({kind:'leave',type:leave[0],start:ds[0],end:'',ongoing:'yes',checked:false,source:line});
      let role=/보직|부장\s*교사/.test(line)?'bo':/담임/.test(line)?'dam':/기획/.test(line)?'plan':null;
      let yr=line.match(/((?:19|20)\d{2})\s*학년도\s*([12])\s*학기/);
      if(role&&yr&&!/비담임|미담임|보직\s*없음|담임\s*아님/.test(line))for(let k of ['bo','dam','plan'])if(({bo:/보직|부장\s*교사/,dam:/담임/,plan:/기획/})[k].test(line))push({kind:'role',year:+yr[1],sem:+yr[2],type:k,value:6,checked:false,source:line});
    }
    // NEIS-style single-date personnel appointment and reinstatement events.
    const events=lines.map(line=>({line,ds:dates(line),rule:leaveRules.find(([,re])=>re.test(line))})).filter(x=>x.ds.length===1).sort((a,b)=>a.ds[0].localeCompare(b.ds[0]));
    let pending=null;
    for(const e of events){
      if(/복직/.test(e.line)&&pending){let start=pending.ds[0],end=new Date(Date.parse(e.ds[0]+'T00:00:00Z')-86400000).toISOString().slice(0,10);if(start<=end){push({kind:'leave',type:pending.rule[0],start,end,checked:false,source:pending.line});pending=null}continue}
      if(e.rule&&/휴직|파견/.test(e.line)&&!/종료|해제|복직|예정/.test(e.line))pending=e;
    }
    // Semester records with explicit start/end date, e.g. 2021.03.01 ~ 2023.02.28 담임.
    for(const line of lines){let ds=dates(line);if(ds.length!==2||ds[0]>ds[1]||/휴직|미담임|비담임|담임 아님|보직 없음/.test(line))continue;
      let kinds=[['bo',/보직|부장\s*교사/],['dam',/담임/],['plan',/기획/]].filter(([,re])=>re.test(line));if(!kinds.length)continue;
      let a=Date.parse(ds[0]+'T00:00:00Z'),b=Date.parse(ds[1]+'T00:00:00Z')+86400000;
      let y0=new Date(a).getUTCFullYear()-1,y1=new Date(b).getUTCFullYear();if(y1-y0>60)continue;
      for(let year=y0;year<=y1;year++)for(let sem=1;sem<=2;sem++){let lo=Date.UTC(year,sem===1?2:8,1),hi=Date.UTC(year,sem===1?8:14,1),days=(Math.min(b,hi)-Math.max(a,lo))/86400000;if(days<=0)continue;let m=Math.min(6,Math.round(days/((hi-lo)/86400000/6)));if(m<=0)continue;for(let [type] of kinds)push({kind:'role',year,sem,type,value:m,checked:false,source:line})}
    }
    return out.slice(0,300);
  }
  window.TeacherDoc={readFile,extract,dates};
})();
