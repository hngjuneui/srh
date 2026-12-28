'use strict';
(() => {
const KEY='srh.seoul.teacher-career.v1', DAY=86400000;
const PAY=[0,2041500,2103300,2166000,2228500,2291500,2354400,2416600,2478600,2495600,2516700,2538300,2585900,2657500,2773700,2889700,3006200,3121000,3241500,3361200,3481000,3600700,3733600,3865300,3997500,4129400,4261900,4400100,4538000,4682100,4826800,4971100,5115200,5261600,5407500,5553600,5699100,5825700,5952500,6079500,6205700];
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=(v,fallback=0)=>v===null||v===''||v===undefined||!Number.isFinite(+v)?fallback:+v;
const has=v=>v!==''&&v!==null&&v!==undefined&&Number.isFinite(+v);
const opt=(v,max)=>has(v)?clamp(+v,0,max):null;
const show=(v,d=3)=>v==null?'—':Number(v.toFixed(d)).toLocaleString('ko-KR',{maximumFractionDigits:d});
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
const date=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;let n=Date.parse(s+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n:null};
const iso=t=>t==null?'':new Date(t).toISOString().slice(0,10);
const ymd=t=>{const d=new Date(t);return [d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()]};
const utc=(y,m,d=1)=>Date.UTC(y,m-1,d);
const endMonth=(y,m)=>utc(y,m+1,0);
const today=()=>{let p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());let v=Object.fromEntries(p.map(x=>[x.type,x.value]));return utc(+v.year,+v.month,+v.day)};
const schoolYear=t=>{let [y,m]=ymd(t);return m<3?y-1:y};
const addMonths=(t,n)=>{let [y,m,d]=ymd(t), base=new Date(utc(y,m+n));return utc(base.getUTCFullYear(),base.getUTCMonth()+1,Math.min(d,new Date(endMonth(base.getUTCFullYear(),base.getUTCMonth()+1)).getUTCDate()))};
const months=(a,b)=>{if(a==null||b==null||b<=a)return 0;let [y,m]=ymd(a),[Y,M]=ymd(b);let n=(Y-y)*12+M-m;if(addMonths(a,n)>b)n--;let base=addMonths(a,n);return n+(b-base)/(addMonths(a,n+1)-base)};
const roundedMonths=(a,b)=>{const m=months(a,b);return Math.floor(m+0.5)};
const floorMonths=(a,b)=>Math.floor(months(a,b)+1e-8);
const ym=m=>m==null?'—':(Math.floor(Math.max(0,m)/12)+'년 '+Math.floor(Math.max(0,m)%12)+'개월');
const pretty=t=>t==null?'—':iso(t).replace(/-/g,'. ');
const r3=n=>Math.round((n+Number.EPSILON)*1000)/1000;
function retire(birth){if(birth==null)return null;const [y,m]=ymd(birth),q=y+62;return m<=2?endMonth(q,2):m<=8?utc(q,8,31):endMonth(q+1,2)}
function nextTermEnd(t){let [y,m,d]=ymd(t);if(m<=2)return endMonth(y,2);if(m<=8)return utc(y,8,31);return endMonth(y+1,2)}
function defaultState(){const now=today();return {birth:'',hire:'',seoulHire:'',certDate:'',step:'',privateMonths:0,tempMonths:0,military:0,prior:[],pensionYears:'',pensionMonths:'',pensionAsOf:'',pensionMilitary:0,pensionAdjustment:0,leaves:[],roles:[],ratings:{},promoAt:iso(endMonth(schoolYear(now)+1,2)),careerA:'',careerB:'',careerC:'',qualScore:'',qualOverride:'',trainingCount:'',trainingScore:'',degreePromo:'0',researchOverride:'',awards:[],moe:0,abroad:0,credits:0,violence:0,eduBonus:0,specialMonths:0,commonOverride:'',selectOverride:'',jangAt:'2026-09-01',field:'4',cert:'',assignment:'',clearance:'',jangEduOverride:'',jangSeOverride:'',degreeJang:'0',jangDispatch:'',attempts:0,examPolicy:'',examPlan:'',examExpert:'',examField:'',examIndividual:'',examGroup:'',mtAt:'',mtStep:'',mtSalary:'',mtMode:'project',lrBaseDate:'',lrBaseYears:'',lrBaseMonths:0,lrBaseDays:0,lrPriorMonths:0,lrPriorDays:0,lrUsed5:0,lrUsed10:0,lrUsed20:0,lrDone5:'no',lrDone10:'no',lrDone20:'no',lrGrace5:'auto',lrGrace10:'auto',demo:false}}
function normalize(v){let d=defaultState();if(!v||typeof v!=='object'||Array.isArray(v))return d;for(const k of Object.keys(d)){if(!(k in v))continue;const x=v[k];if(Array.isArray(d[k]))d[k]=Array.isArray(x)?x.filter(t=>t&&typeof t==='object'&&!Array.isArray(t)).slice(0,200):[];else if(k==='ratings')d[k]=x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).filter(([a,b])=>/^\d{4}$/.test(a)&&['string','number'].includes(typeof b))):{};else if(k==='demo')d[k]=x===true;else if(typeof x==='string'||typeof x==='number')d[k]=x}return d}
let st;try{st=normalize(JSON.parse(localStorage.getItem(KEY)))}catch{st=defaultState()}
let storageError=false, demoBase=null, demoIndex=-1, demoQueue=[], profileStep=1, toastTimer; if(st.demo){st.demo=false;}
function save(){if(st.demo)return;try{localStorage.setItem(KEY,JSON.stringify(st));storageError=false}catch{storageError=true}}
function readDates(){return {birth:date(st.birth),hire:date(st.hire),seoul:date(st.seoulHire)||date(st.hire),now:today(),promoAt:date(st.promoAt),jangAt:date(st.jangAt)}}
function validHire(d){return d.hire!=null&&d.hire<=d.now&&(d.birth==null||d.hire>d.birth)}
const LEAVE_TYPES={
 military:['병역휴직 (임용 후)',100,'법 제44조 1항 2호'],childcare:['육아·임신·출산 휴직',100,'제7호'],adoption:['입양휴직',100,'제7호의2'],injury:['공무상 질병·부상 휴직',100,'제1호 공무상'],obligation:['법률상 의무수행 휴직',100,'제4호'],union:['노조 전임 휴직',100,'제11호'],employmentFull:['고용휴직 · 상근',100,'제6호 상근'],studyAbroad:['유학휴직',50,'제5호'],trainingLeave:['지정기관 연수휴직',50,'제8호'],employmentPart:['고용휴직 · 비상근',50,'제6호 비상근'],sickness:['일반 질병휴직',0,'제1호 비공무상'],missing:['생사·소재 불명',0,'제3호'],family:['가족돌봄·간병휴직',0,'제9호'],spouse:['배우자 동반휴직',0,'제10호'],selfdev:['자기개발휴직',0,'제12호'],fertility:['난임·불임 치료 휴직',0,'제7호의3 · 적용시점/경력 인정 별도 확인'],dispatch:['교육청·교육지원청 등 파견',100,'승진경력 포함 가정 · 인정 여부 확인'],otherDispatch:['기타 파견',100,'기관·파견 사유 확인'],suspension:['정직·직위해제',0,'예외 인정 여부 확인'],gap:['퇴직·미재직 등 경력 단절',0,'미재직 기간'],leave:['기타 휴직 (구 기록)',0,'종류 확인 필요'],other:['기타·직접 설정',0,'개별 규정 확인']
};
const PRIOR_TYPES={military:['임용 전 병역','A'],private:['사립 정규교사','A'],tempB:['기간제교사 등 나 경력','B'],tempC:['기간제·강사 등 다 경력','C'],otherA:['다른 인정 가 경력','A'],otherB:['다른 인정 나 경력','B'],otherC:['다른 인정 다 경력','C']};
function leaveRate(l){return clamp(has(l.rate)?num(l.rate):LEAVE_TYPES[l.type]?.[1]??0,0,100)/100}
function leaveEnd(l,until){return l.ongoing==='yes'?until:date(l.end)==null?null:date(l.end)+DAY}
function priorRecords(d){let arr=[];if(!validHire(d))return arr;for(let x of st.prior){let a=date(x.start),b=date(x.end);if(a==null||b==null||b<a||a>=d.hire||!PRIOR_TYPES[x.type])continue;b=Math.min(b+DAY,d.hire);if(b>a)arr.push({a,b,type:x.type,grade:PRIOR_TYPES[x.type][1]})}return arr.sort((a,b)=>b.b-a.b)}
function priorTotals(d){const records=priorRecords(d),used=new Set(),tot={military:0,private:0,tempB:0,tempC:0,otherA:0,otherB:0,otherC:0};for(const r of records){let m=0;for(let day=r.a;day<r.b;day+=DAY){if(!used.has(day)){used.add(day);m++}}const allDays=(r.b-r.a)/DAY;tot[r.type]+=months(r.a,r.b)*(m/allDays)}if(!records.some(x=>x.type==='military'))tot.military=clamp(num(st.military),0,120);if(!records.some(x=>x.type==='private'))tot.private=clamp(num(st.privateMonths),0,480);if(!records.some(x=>['tempB','tempC'].includes(x.type)))tot.tempB=clamp(num(st.tempMonths),0,480);return {...tot,a:tot.military+tot.private+tot.otherA,b:tot.tempB+tot.otherB,c:tot.tempC+tot.otherC}}
function leaveSegments(a,b,kind){if(a==null||b==null||b<=a)return 0;let pts=[];for(const l of st.leaves){const s=date(l.start),e=leaveEnd(l,b);if(s==null||e==null||e<=s)continue;const lo=Math.max(a,s),hi=Math.min(b,e);if(lo>=hi)continue;const rate=leaveRate(l);const weight=kind==='gap'?(l.type==='gap'?1:0):kind==='actual'?1:kind==='recognized'?rate:1-rate;pts.push([lo,hi,weight])}const edges=[...new Set(pts.flatMap(x=>x.slice(0,2)))].sort((x,y)=>x-y);let result=0;for(let i=1;i<edges.length;i++){const a=edges[i-1],b=edges[i];const weight=Math.max(0,...pts.filter(x=>x[0]<=a&&x[1]>=b).map(x=>x[2]));result+=months(a,b)*weight}return result}
function careerAt(at,d){if(!validHire(d)||at==null||at<d.hire)return {a:null,b:null,c:null,p:null,base:null,extra:null};let pre=priorTotals(d),active=Math.max(0,months(d.hire,at+DAY)-leaveSegments(d.hire,at+DAY,'deduct'));let a=opt(st.careerA,1000)??active+pre.a,b=opt(st.careerB,1000)??pre.b,c=opt(st.careerC,1000)??pre.c;let spans=[];
if([st.careerA,st.careerB,st.careerC].some(has))spans=[['A',a],['B',b],['C',c]];else{spans=[['A',active]];const records=priorRecords(d),used=new Set(),tot={A:0,B:0,C:0};for(const r of records){let unique=0;for(let k=r.a;k<r.b;k+=DAY){if(!used.has(k)){used.add(k);unique++}}let count=months(r.a,r.b)*unique/((r.b-r.a)/DAY);spans.push([r.grade,count]);tot[r.grade]+=count}for(const [grade,value] of [['A',pre.a],['B',pre.b],['C',pre.c]])spans.push([grade,Math.max(0,value-tot[grade])]);}
const baseRates={A:.3555,B:.3333,C:.3111},extraRates={A:.1,B:.0833,C:.0666},baseDay={A:.0118,B:.0111,C:.0103},extraDay={A:.0033,B:.0027,C:.0022};const points=(m,rate,day)=>Math.floor(m+1e-8)*rate+Math.round((m-Math.floor(m+1e-8))*30)*day;let base=0,extra=0,remaining=180,extraRoom=60,baseA=0,baseB=0,baseC=0,extraA=0,extraB=0,extraC=0;for(const [grade,m] of spans){let x=Math.min(remaining,Math.max(0,m));remaining-=x;base+=points(x,baseRates[grade],baseDay[grade]);if(grade==='A')baseA+=x;if(grade==='B')baseB+=x;if(grade==='C')baseC+=x;let y=Math.min(extraRoom,Math.max(0,m-x));extraRoom-=y;extra+=points(y,extraRates[grade],extraDay[grade]);if(grade==='A')extraA+=y;if(grade==='B')extraB+=y;if(grade==='C')extraC+=y}if(baseA>=180-1e-8)base=64;else if(baseB>=180-1e-8)base=60;else if(baseC>=180-1e-8)base=56;if(extraA>=60-1e-8)extra=6;else if(extraB>=60-1e-8)extra=5;else if(extraC>=60-1e-8)extra=4;return {a,b,c,p:r3(Math.min(64,base)+Math.min(6,extra)),base:r3(Math.min(64,base)),extra:r3(Math.min(6,extra))}}
function ratingAt(at){if(at==null)return {p:null,used:[]};const y=schoolYear(at);const list=Array.from({length:5},(_,i)=>y-i).map(y=>({y,v:opt(st.ratings[y],100)})).filter(x=>x.v!==null);if(list.length<3)return {p:null,used:[]};const used=list.sort((a,b)=>b.v-a.v||b.y-a.y).slice(0,3).sort((a,b)=>b.y-a.y);return {p:r3(used[0].v*.34+used[1].v*.33+used[2].v*.33),used}}
function training(){const raw=opt(st.qualScore,100);const certDate=date(st.certDate),at=date(st.promoAt);const q=(st.cert==='no'||certDate!=null&&at!=null&&certDate>at)?0:opt(st.qualOverride,9)??(raw==null?null:raw<60?0:9-(100-Math.max(raw,80))*.05);const cnt=opt(st.trainingCount,3),s=opt(st.trainingScore,100);const j=cnt===null?null:cnt===0?0:s===null?null:r3(6*(s<60?0:s>95?1:s>90?.95:s>85?.90:.85)+6*(Math.floor(cnt)-1));return {q,j,p:q==null||j==null?null:r3(q+j)}}
function research(){const entries={},prizes={'national':[1.5,1.25,1],'regional':[1,.75,.5]};for(const a of st.awards){if(!/^\d{4}$/.test(String(a.year??'')))continue;const p=prizes[a.scope]||prizes.regional;const rank=clamp(Math.floor(num(a.rank,1)),1,3);const team=clamp(Math.floor(num(a.team,1)),1,99);const v=p[rank-1]*(team===1?1:team===2?.7:team===3?.5:.3);entries[a.year]=Math.max(entries[a.year]||0,v)}let comp=Object.values(entries).reduce((a,b)=>a+b,0),deg=clamp(num(st.degreePromo),0,3);return {comp:r3(comp),deg,p:opt(st.researchOverride,3)??r3(Math.min(3,comp+deg))}}
function roleCounts(at){let vals=[];if(at==null)return vals;const d=readDates();for(const row of st.roles){let y=+row.year,sem=+row.sem;if(!Number.isInteger(y)||y<1960||y>2200||![1,2].includes(sem))continue;const start=utc(y,sem===1?3:9),end=addMonths(start,6);if(d.hire==null||start>=at)continue;let lo=Math.max(start,d.hire,d.seoul||d.hire),hi=Math.min(end,at);let available=clamp(Math.floor(Math.max(0,months(lo,hi)-leaveSegments(lo,hi,'actual'))+.5),0,6);if(!available)continue;let B=clamp(num(row.bo),0,available),D=clamp(num(row.dam),0,available),K=clamp(num(row.plan),0,available),O=clamp(num(row.overlap),Math.max(0,B+D-available),Math.min(B,D));let dk=clamp(has(row.dkover)?num(row.dkover):Math.min(D,K),Math.max(0,D+K-available),Math.min(D,K));let merged=Math.min(available,D+K-dk);const X=clamp(num(row.jover),Math.max(O,B+merged-available,0),Math.min(B,merged));vals.push({y,sem,start,B,D,K,merged,O,X,available})}const unique=new Map();for(const v of vals){const k=v.y+'-'+v.sem;if(!unique.has(k))unique.set(k,v)}return [...unique.values()]}
function allocateCounts(rows,mode){let bOnly=0,dOnly=0,shared=0;
for(const x of rows){const bd=mode==='promotion'?x.D:x.merged;const overlap=mode==='promotion'?x.O:x.X;
if(mode==='promotion'){// before Mar 2016, only actual overlap can count as homeroom; after, excess eligible head-service can count
const canConvert=x.start>=utc(2016,3);const both=canConvert?x.B:overlap;bOnly+=x.B-both;dOnly+=bd-overlap;shared+=both;
}else{bOnly+=x.B-overlap;dOnly+=bd-overlap;shared+=overlap}}
const bMax=mode==='promotion'?2:6,dMax=mode==='promotion'?1:3,bRate=mode==='promotion'?.021:.1,dRate=mode==='promotion'?.006:.05;
const used=Math.min(shared,Math.max(0,bMax/bRate-bOnly));return {b:r3(Math.min(bMax,(bOnly+used)*bRate)),d:r3(Math.min(dMax,(dOnly+shared-used)*dRate)),bMonths:bOnly+used,dMonths:dOnly+shared-used}}
function sePromotionRoles(at){const rows=roleCounts(at==null?null:at+DAY);let before09=rows.filter(x=>x.start<utc(2009,3)),pre14=rows.filter(x=>x.start>=utc(2009,3)&&x.start<utc(2014,3)),modern=rows.filter(x=>x.start>=utc(2014,3));let bo0=Math.min(1.75,before09.reduce((a,x)=>a+x.B*.021,0));let bo1=Math.min(2-bo0,pre14.reduce((a,x)=>a+x.B*.021,0));let d1=Math.min(1,Math.max(0,2-bo0-bo1),pre14.reduce((a,x)=>a+Math.max(0,x.D-x.O)*.005,0));const m=allocateCounts(modern,'promotion');let bo=Math.min(2,bo0+bo1+m.b),d=Math.min(1,d1+m.d);return {b:r3(bo),d:r3(d),historic:before09.length+pre14.length>0}}
function bonuses(at){let m=Math.min(1,num(st.moe)*.018),ab=Math.min(.5,num(st.abroad)*.015),tr=Math.min(1,num(st.credits)*.02),viol=Math.min(1,num(st.violence)*.1);const c=opt(st.commonOverride,3.5)??r3(Math.min(3.5,m+ab+tr+viol));const b=sePromotionRoles(at),edu=Math.min(Math.max(0,1.25-m),num(st.eduBonus)*.01),js=Math.min(1,num(st.specialMonths)*.021);let s=opt(st.selectOverride,5.25)??r3(Math.min(5.25,b.b+b.d+edu+js));return {c,s,m,ab,tr,viol,b,edu,js}}
function promotion(d){let care=careerAt(d.promoAt,d),rating=ratingAt(d.promoAt),t=training(),r=research(),b=bonuses(d.promoAt);const vals=[care.p,rating.p,t.p,r.p,b.c,b.s];let total=vals.reduce((n,v)=>n+(v??0),0);return {care,rating,t,r,b,total:r3(total),complete:vals.every(v=>v!=null),known:vals.filter(v=>v!=null).length}}
function specialist(d){const a=d.jangAt;let edu=null,se=null,leave=null; if(validHire(d)&&a!=null&&a>=d.hire){let raw=months(d.hire,a),actual=leaveSegments(d.hire,a,'actual'),recognized=leaveSegments(d.hire,a,'recognized'),pre=priorTotals(d);edu=opt(st.jangEduOverride,1000)??Math.max(0,Math.round(raw-actual+Math.min(36,recognized)+pre.private+pre.tempB+pre.tempC+pre.otherA+Math.min(pre.military,36)));se=opt(st.jangSeOverride,1000)??Math.max(0,Math.round(months(Math.max(d.hire,d.seoul||d.hire),a)-leaveSegments(Math.max(d.hire,d.seoul||d.hire),a,'actual')));leave=st.leaves.some(l=>!['dispatch','otherDispatch'].includes(l.type)&&date(l.start)!=null&&leaveEnd(l,a+DAY)!=null&&date(l.start)<=a&&leaveEnd(l,a+DAY)>a)}
const rows=roleCounts(a),alloc=allocateCounts(rows,'jang');const eligibleDate=a??today();let dispAuto=0;for(const l of st.leaves)if(l.type==='dispatch'&&date(l.start)!=null&&leaveEnd(l,eligibleDate)!=null&&d.seoul!=null)dispAuto+=roundedMonths(Math.max(date(l.start),d.seoul),Math.min(leaveEnd(l,eligibleDate),eligibleDate));const disp=Math.min(1.8,(opt(st.jangDispatch,600)??dispAuto)*.03),degree=clamp(num(st.degreeJang),0,2),sel=Math.max(degree,disp);let bonus=r3(alloc.b+alloc.d+sel),pen=Math.min(bonus,Math.max(0,num(st.attempts)-3)*1.5);
const check=[
['교육경력 13년 이상',edu==null?null:edu>=156,edu==null?'경력 입력 필요':ym(edu)+(edu<156?' · 부족 '+ym(156-edu):'')],
['서울 정규교원 실 교육경력 5년',se==null?null:se>=60,se==null?'경력 입력 필요':ym(se)+(se<60?' · 부족 '+ym(60-se):'')],
['해당 중등 정교사(1급) 자격',st.cert==='no'?false:date(st.certDate)!=null&&a!=null?date(st.certDate)<=a:st.cert==='yes'?null:null,date(st.certDate)!=null?'취득일 '+pretty(date(st.certDate))+' · 기준일 '+pretty(a):st.cert==='yes'?'취득일 확인 필요':'지원 분야의 자격 기준 확인'],
['해당 교과 임용 및 담당',st.field==='other'?null:st.assignment===''?null:st.assignment==='yes',st.field==='other'?'전문영역 세부 조건 확인':'교과 영역 기준'],
['휴직 및 기타 응시 제외 사유',leave===true?false:st.clearance===''||leave==null?null:st.clearance==='yes','승진임용 제한·징계·추천 등 별도 확인']];
return {edu,se,check,alloc,disp,degree,sel,bonus,pen,total:r3(bonus-pen),eligible:check.every(x=>x[1]===true),passed:check.filter(x=>x[1]===true).length}}
function pensionMonths(d,t){if(!validHire(d)||t==null||t<d.hire)return null;const asOf=date(st.pensionAsOf);if(has(st.pensionYears)&&asOf!=null&&asOf>=d.hire&&asOf<=d.now){if(t<asOf)return null;return Math.max(0,num(st.pensionYears)*12+clamp(num(st.pensionMonths),0,11)+months(asOf,t)-leaveSegments(asOf,t,'gap'))}return Math.max(0,months(d.hire,t+DAY)+num(st.pensionAdjustment)+clamp(num(st.pensionMilitary),0,priorTotals(d).military)-leaveSegments(d.hire,t+DAY,'gap'))}
function mtWindow(d,r){if(!validHire(d)||r==null)return null;let asOf=date(st.pensionAsOf),anchor=has(st.pensionYears)&&asOf!=null&&asOf>=d.hire&&asOf<=d.now?asOf:d.hire;let start=Math.max(anchor,d.hire);let first=nextTermEnd(start);const last=addMonths(r+DAY,-12)-DAY;for(let i=0;i<150&&first<=last;i++){const p=pensionMonths(d,first);if(p!=null&&p>=240-1e-8)return {first,last};first=nextTermEnd(first+DAY)}return null}
function mtEstimate(d,r,t){
  const pm=pensionMonths(d,t);if(pm==null||r==null||t==null)return {pm,remaining:null,applied:null,eligible:false,pay:null,base:null,step:null,mode:''};
  const remaining=floorMonths(t+DAY,r+DAY);
  let base=opt(st.mtSalary,20000000),step=null,mode='직접 본봉';
  if(base===null){
    const manual=opt(st.mtStep,40),current=opt(st.step,40);
    if(manual!=null&&manual>=1){step=Math.round(manual);mode='직접 호봉'}
    else if(current!=null&&current>=1){const projected=st.mtMode!=='fixed';step=clamp(Math.round(current)+(projected?Math.floor(months(d.now,t)/12):0),1,40);mode=projected?'예상 호봉':'현재 호봉 고정'}
    base=step==null?null:PAY[step];
  }
  const eligible=pm>=240-1e-8&&remaining>=12&&t<r&&t===nextTermEnd(t);
  const applied=Math.min(60,remaining)+Math.max(0,Math.min(120,remaining)-60)/2;
  return {pm,remaining,applied,eligible,base,step,mode,pay:eligible&&base!=null?Math.round(base*.34*applied):null};
}
// Long-service leave: national public servant service under Article 15(2), not promotion or pension points.
const LONG_LEAVE_RULES=[
  {id:5,from:5,to:10,days:3,effect:utc(2026,6,23),graceFrom:8,graceEnd:utc(2028,6,23)},
  {id:10,from:10,to:20,days:5,effect:utc(2025,7,22),graceFrom:18,graceEnd:utc(2027,7,22)},
  {id:20,from:20,to:null,days:7,effect:utc(2025,7,22)}
];
const LR_INCLUDED=new Set(['military','obligation','childcare','injury','dispatch','otherDispatch']);
function lrExcludedIntervals(d){
  const rows=[];
  for(const l of st.leaves){
    if(LR_INCLUDED.has(l.type))continue;
    const a=date(l.start),b=l.ongoing==='yes'?d.now+DAY:date(l.end)==null?null:date(l.end)+DAY;
    if(a==null||b==null||b<=a||b<=d.hire)continue;
    rows.push([Math.max(a,d.hire),b]);
  }
  rows.sort((a,b)=>a[0]-b[0]);const merged=[];
  for(const row of rows){const last=merged.at(-1);if(last&&row[0]<=last[1])last[1]=Math.max(last[1],row[1]);else merged.push([...row])}
  return merged;
}
function lrExcludedDays(intervals,a,b){
  return a>=b?0:intervals.reduce((sum,[lo,hi])=>sum+Math.max(0,Math.min(hi,b)-Math.max(lo,a))/DAY,0);
}
function lrPeriod(a,b){
  if(a==null||b==null||b<a)return {years:0,months:0,days:0};
  const m=floorMonths(a,b),remain=Math.round((b-addMonths(a,m))/DAY);
  return {years:Math.floor(m/12),months:m%12,days:remain};
}
const lrPeriodText=x=>x.years+'년 '+x.months+'개월 '+x.days+'일';
function lrModel(d){
  if(!validHire(d))return null;
  const intervals=lrExcludedIntervals(d),baseDay=date(st.lrBaseDate);
  const entered=Boolean(st.lrBaseDate)||has(st.lrBaseYears);
  const baseValid=baseDay!=null&&baseDay>=d.hire&&baseDay<=d.now&&has(st.lrBaseYears)&&Number.isInteger(+st.lrBaseYears)&&+st.lrBaseYears>=0&&+st.lrBaseYears<=80&&Number.isInteger(+st.lrBaseMonths)&&+st.lrBaseMonths>=0&&+st.lrBaseMonths<=11&&Number.isInteger(+st.lrBaseDays)&&+st.lrBaseDays>=0&&+st.lrBaseDays<=30;
  // Military service before appointment is automatically included once, independently of pension contributions.
  const military=priorTotals(d).military;
  const preMonths=Math.floor(military)+clamp(Math.floor(num(st.lrPriorMonths)),0,960);
  const preDays=Math.round((military-Math.floor(military))*30)+clamp(Math.floor(num(st.lrPriorDays)),0,30);
  const anchor=baseValid?baseDay:d.hire;
  const origin=baseValid?addMonths(baseDay,-(num(st.lrBaseYears)*12+num(st.lrBaseMonths)))-num(st.lrBaseDays)*DAY:addMonths(d.hire,-preMonths)-preDays*DAY;
  // Work calendar advance excluding union of non-creditable dates; official anchor overrides earlier accrual.
  function effective(at){
    if(at>=anchor)return at-lrExcludedDays(intervals,anchor,at)*DAY;
    return at+lrExcludedDays(intervals,at,anchor)*DAY;
  }
  function service(at){return lrPeriod(origin,effective(at))}
  function milestone(years){
    const target=addMonths(origin,years*12);
    const hi=utc(2200,1),lo=d.hire;
    if(effective(lo)>=target)return lo;
    if(effective(hi)<target)return null;
    // Bisection over the service calendar.
    let a=lo,b=hi;
    while(b-a>DAY){const mid=a+Math.floor((b-a)/DAY/2)*DAY;if(effective(mid)>=target)b=mid;else a=mid;}
    return b;
  }
  return {intervals,anchor,origin,baseValid,entered,military,preMonths,preDays,effective,service,milestone};
}
function longLeave(d,r){
  const m=lrModel(d);
  if(!m)return {model:null,cards:[],total:0,active:[],upcoming:[],warnings:[]};
  const now=d.now, warnings=[];
  if(m.entered&&!m.baseValid)warnings.push('공식 복무 재직기간 기준일과 연·월·일을 모두 올바르게 입력하세요. 완성 전에는 경력 입력 기반 예상값을 표시합니다.');
  if(st.leaves.some(l=>l.ongoing==='yes'&&!LR_INCLUDED.has(l.type)))warnings.push('미산입 휴직이 진행 중입니다. 이후 예상 도달일은 오늘까지의 기록 기준이며 실제 복직일에 따라 늦어질 수 있습니다.');
  if(st.leaves.some(l=>l.type==='childcare'))warnings.push('육아휴직은 자녀별 인정한도(통상 자녀 1명당 3년) 내 산입으로 가정합니다. 한도 초과·시간선택제 합산이 있다면 공식 재직기간을 입력하세요.');
  if(st.leaves.some(l=>['adoption','other','leave','otherDispatch'].includes(l.type)))warnings.push('입양·기타 휴직/파견의 법적 구분에 따라 산입 여부가 달라질 수 있습니다. 공식 복무 재직기간과 대조하세요.');
  if(st.prior.some(x=>x.type!=='military')||num(st.privateMonths)||num(st.tempMonths))warnings.push('사립·기간제·그 밖의 임용 전 경력은 자동 산입하지 않습니다. 연금법상 인정되는 공무원 경력만 아래에 추가하세요.');
  if(st.leaves.some(l=>date(l.start)==null||l.ongoing!=='yes'&&(date(l.end)==null||date(l.end)<date(l.start))))warnings.push('시작일 또는 종료일이 누락된 휴직은 산정에 반영되지 않았습니다.');
  const cards=LONG_LEAVE_RULES.map(rule=>{
    let start=m.milestone(rule.from),next=rule.to==null?null:m.milestone(rule.to);
    const normalEnd=next==null?null:next-DAY;
    const actualStart=start==null?null:Math.max(start,rule.effect);
    let grace=false,graceKnown=true;
    if(rule.graceEnd){
      const manual=st['lrGrace'+rule.id];
      if(manual==='yes'||manual==='no')grace=manual==='yes';
      else if(d.hire>rule.effect){graceKnown=false;}
      else {
        const at=m.service(rule.effect),years=at.years+at.months/12;
        grace=years>=rule.graceFrom&&years<rule.to;
      }
    }
    const uncappedEnd=grace&&rule.graceEnd!=null?Math.max(normalEnd??rule.graceEnd,rule.graceEnd):normalEnd;
    const end=r==null?uncappedEnd:uncappedEnd==null?r:Math.min(uncappedEnd,r);
    const used=st['lrDone'+rule.id]==='yes'?rule.days:clamp(Math.floor(num(st['lrUsed'+rule.id])),0,rule.days);
    const remaining=rule.days-used,expired=end!=null&&now>end;
    const active=actualStart!=null&&now>=actualStart&&!expired&&(end==null||actualStart<=end);
    const upcoming=actualStart!=null&&now<actualStart&&(end==null||actualStart<=end);
    let status=actualStart==null?'도달일 확인 필요':end!=null&&actualStart>end?'해당 없음':used>=rule.days?'사용 완료':expired?'사용기간 종료':active?'사용 가능':upcoming?'예정':'확인 필요';
    if(!graceKnown&&rule.graceEnd&&now<=rule.graceEnd&&end!=null&&now>end&&used<rule.days)status='유예 여부 확인';
    return {...rule,start:actualStart,next,normalEnd,end,grace,graceKnown,used,remaining,active,upcoming,status};
  });
  const active=cards.filter(c=>c.active&&c.remaining>0),upcoming=cards.filter(c=>c.upcoming&&c.remaining>0).sort((a,b)=>a.start-b.start);
  const onLeave=st.leaves.some(l=>!['dispatch','otherDispatch'].includes(l.type)&&date(l.start)!=null&&date(l.start)<=now&&(l.ongoing==='yes'||date(l.end)!=null&&date(l.end)>=now));
  return {model:m,service:m.service(now),cards,total:active.reduce((a,c)=>a+c.remaining,0),active,upcoming,onLeave,warnings};
}
function renderLongLeave(d,r){
  const result=longLeave(d,r),m=result.model;
  const dateFmt=t=>t==null?'미확정':pretty(t);
  const deadline=c=>c.end==null?'퇴직 전까지':dateFmt(c.end)+'까지';
  const dday=t=>t==null?'':(t-d.now)===0?' · D-day':' · D-'+Math.max(0,Math.ceil((t-d.now)/DAY));
  const earliest=result.active.filter(c=>c.end!=null).sort((a,b)=>a.end-b.end)[0],next=result.upcoming[0];
  const gracePending=result.cards.some(c=>c.status==='유예 여부 확인');
  put('lr-total',!m?'—':result.total+'일');
  put('lr-total-sub',!m?'최초 임용일을 입력하세요.':result.onLeave?'현재 휴직 중 · 복직 후 사용 가능 여부 확인':gracePending?'법정 유예 여부 확인 필요':earliest?'가장 가까운 기한 '+deadline(earliest)+dday(earliest.end):result.total>0?'퇴직 전까지 사용':next?'다음 부여 예상 '+dateFmt(next.start):'현재 남은 휴가 없음');
  put('lr-service',m?lrPeriodText(result.service):'—');
  put('lr-basis',!m?'기본 경력 입력 필요':m.baseValid?'공식 복무 재직기간 '+dateFmt(m.anchor)+' 기준':'임용·병역·휴직 기록에 따른 예상');
  put('lr-dash-value',!m?'경력 입력 필요':result.total+'일 남음');
  put('lr-dash-detail',!m?'등록된 경력에서 휴가 일수와 기한을 계산합니다.':result.onLeave?'현재 휴직 중 · 복직 후 사용 가능 여부 확인':gracePending?'유예 대상인지 확인하세요.':earliest?deadline(earliest)+dday(earliest.end):result.total? '퇴직 전까지 사용':next?'다음 '+next.days+'일 · '+dateFmt(next.start)+' 예상':'사용할 남은 일수 없음');
  put('lr-calc-note',m?(m.baseValid?'공식 입력값을 기준으로 이후 기록 반영':'임용 전 병역 '+show(m.military,1)+'개월 · 휴직 미산입 '+Math.round(lrExcludedDays(m.intervals,d.hire,d.now))+'일 반영'):'최초 임용일이 필요합니다.');
  put('lr-warnings',result.warnings.join(' '));$('lr-warnings').hidden=!result.warnings.length;
  for(const rule of LONG_LEAVE_RULES){
    const id=rule.id,c=result.cards.find(x=>x.id===id),box=$('lr-card-'+id);
    const done=st['lrDone'+id]==='yes',u=$('lr-used-'+id);
    $('lr-done-'+id).checked=done;u.disabled=done;
    const available=c?.active&&!done;
    box.dataset.state=c?.status==='사용 완료'?'done':available?'active':c?.upcoming?'upcoming':'inactive';
    put('lr-status-'+id,c?.status||'경력 입력 필요');
    put('lr-balance-'+id,!c?'—':c.active?c.remaining+'일':c.upcoming&&c.remaining>0?'예정 '+c.remaining+'일':'0일');
    put('lr-window-'+id,!c?'임용일 입력 필요':c.status==='해당 없음'?'신설 당시 해당 경력 구간 아님':c.start==null?'시작일 확인 필요':dateFmt(c.start)+' ~ '+(c.end==null?'퇴직 전':dateFmt(c.end)));
    put('lr-deadline-'+id,!c?'—':c.status==='사용 완료'?'이 구간 사용 완료':c.status==='유예 여부 확인'?'유예 대상 확인 필요':c.active||c.upcoming?deadline(c)+(c.active?dday(c.end):''):c.status==='사용기간 종료'?'미사용분 소멸':'해당 없음');
    if(rule.graceEnd){
      put('lr-grace-info-'+id,!c?'경력 입력 후 자동 판정':!c.graceKnown?'시행일 당시 경력을 확인할 수 없습니다.':c.grace?'특례 적용 · 법정 기한 '+dateFmt(rule.graceEnd):'법정 특례 대상 아님');
      $('lr-grace-note-'+id).hidden=false;
    }
  }
}
const put=(id,v)=>{$(id).textContent=v};

// The animated display uses only the true career progress, never changing stored data.
const clockMotion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
const CLOCK_AUTO_KEY='teacher-career-clock-auto-override';
let clockAutoOverride=false;
try{clockAutoOverride=localStorage.getItem(CLOCK_AUTO_KEY)==='yes'}catch{}
let clockTarget=null,clockFrame=null,clockActive=false,clockPlayed=false,clockInitialized=false;
const clockRAF=cb=>typeof window.requestAnimationFrame==='function'?window.requestAnimationFrame(cb):window.setTimeout(()=>cb(Date.now()),16);
const clockCAF=id=>typeof window.cancelAnimationFrame==='function'?window.cancelAnimationFrame(id):window.clearTimeout(id);
const clockAutoAllowed=()=>!clockMotion.matches||clockAutoOverride;
function updateClockControls(){
  const available=clockTarget!=null,button=$('clock-auto-toggle');
  $('clock-replay-hint').hidden=!available;
  if(!button)return; // Older cached HTML may not yet contain this control.
  button.hidden=!available||!clockMotion.matches;
  button.setAttribute('aria-pressed',String(clockAutoOverride));
  button.textContent=clockAutoOverride?'자동 재생 끄기':'자동 재생 켜기';
}
function clockMinutes(progress){return Math.min(1440,Math.floor(clamp(progress,0,1)*1440))}
function clockText(minutes){return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')}
function clockPeriod(minutes){
  if(minutes===0||minutes===1440)return '자정';
  const periods=[[180,'한밤중'],[300,'새벽녘'],[360,'동틀녘'],[540,'이른 아침'],[660,'아침'],[720,'오전'],[840,'한낮'],[1020,'오후'],[1140,'해질녘'],[1200,'저녁'],[1260,'밤'],[1320,'늦은 밤'],[1380,'깊은 밤'],[1440,'한밤중']];
  return periods.find(([until])=>minutes<until)?.[1]||'자정';
}
// 08:40 first lesson; 50-minute lessons, 10-minute breaks, 60-minute lunch.
// Entries are [start minute, activity, type, optional display detail].
const CLOCK_SCHOOL_DAY=[
  [0,'취침 중','rest'],[330,'출근 준비','prep'],[390,'출근 중','commute'],
  [490,'아침 조회','school'],
  [520,'1교시','lesson'],[570,'쉬는 시간','break','1교시 후'],
  [580,'2교시','lesson'],[630,'쉬는 시간','break','2교시 후'],
  [640,'3교시','lesson'],[690,'쉬는 시간','break','3교시 후'],
  [700,'4교시','lesson'],[750,'점심시간','meal'],
  [810,'5교시','lesson'],[860,'쉬는 시간','break','5교시 후'],
  [870,'6교시','lesson'],[920,'쉬는 시간','break','6교시 후'],
  [930,'7교시','lesson'],[980,'종례 시간','school'],
  [990,'퇴근 중','commute'],[1050,'저녁 시간','meal'],[1140,'저녁 휴식','rest'],
  [1200,'밤','evening','오늘을 정리하기'],[1260,'늦은 밤','evening','내일을 생각하기'],
  [1320,'취침 준비','rest','오늘의 수고를 내려놓기'],[1380,'취침 시간','rest','새로운 아침을 준비하기'],
  [1440,'교직의 마무리','finish','정년퇴직']
];
function clockSchoolEntry(minutes){
  for(let i=CLOCK_SCHOOL_DAY.length-1;i>=0;i--)if(minutes>=CLOCK_SCHOOL_DAY[i][0])return CLOCK_SCHOOL_DAY[i];
  return CLOCK_SCHOOL_DAY[0];
}
function clockSchoolPeriod(minutes){return clockSchoolEntry(minutes)[1]}
function clockSchoolDetail(minutes){
  const [at,label,kind,detail]=clockSchoolEntry(minutes);
  // Keep the natural time-of-day as the primary label and the school activity underneath.
  if(label===clockPeriod(minutes)&&detail)return detail;
  return detail?label+' · '+detail:label;
}
function timetableRange(i){
  const at=CLOCK_SCHOOL_DAY[i][0],next=CLOCK_SCHOOL_DAY[i+1]?.[0];
  return next==null?clockText(at):clockText(at)+'–'+clockText(next);
}
function renderClockTimetable(progress,upcoming){
  const minutes=progress==null?null:clockMinutes(progress);
  const current=minutes==null?null:clockSchoolEntry(minutes);
  const currentIndex=current==null?-1:CLOCK_SCHOOL_DAY.indexOf(current);
  const upcomingAt=upcoming?.at??null;
  put('timetable-now',current==null?'24시간 일과표':'현재 '+timetableRange(currentIndex)+' · '+current[1]);
  const groups=[
    ['새벽·오전',0,750],
    ['점심·오후',750,1050],
    ['저녁·밤',1050,1441]
  ];
  $('clock-timetable-rows').innerHTML=groups.map(([title,from,to])=>{
    const rows=CLOCK_SCHOOL_DAY.map((entry,i)=>({entry,i})).filter(({entry})=>entry[0]>=from&&entry[0]<to);
    return '<section class="timetable-group"><h3>'+title+'</h3><ul>'+rows.map(({entry,i})=>{
      const [at,label,kind,detail]=entry,isCurrent=at===current?.[0],isNext=at===upcomingAt;
      const description=kind==='break'?detail:at>=1200?detail:'';
      return '<li class="timetable-row'+(isCurrent?' current':'')+(isNext?' next':'')+'"'+(isCurrent?' aria-current="true"':'')+'><time>'+timetableRange(i)+'</time><span class="timetable-activity"><b>'+esc(label)+'</b>'+(description?'<small>'+esc(description)+'</small>':'')+'</span>'+(isCurrent?'<span class="timetable-state">현재</span>':isNext?'<span class="timetable-state">다음</span>':'')+'</li>';
    }).join('')+'</ul></section>';
  }).join('');
}
function clockUpcoming(progress,hire,retirement,now){
  if(progress==null||hire==null||retirement==null||retirement<=hire)return null;
  if(now>=retirement||progress>=1)return {done:true};
  // Before the first class, the next memorable school milestone is morning homeroom.
  const currentMinutes=clockMinutes(progress);
  const next=CLOCK_SCHOOL_DAY.find(([at,,kind])=>at>=490&&at>currentMinutes&&kind!=='break');
  if(!next)return {done:true};
  const [at,label]=next;
  const on=Math.min(retirement,Math.ceil((hire+(retirement-hire)*(at/1440))/DAY)*DAY);
  const m=floorMonths(now,on),y=Math.floor(m/12),mo=m%12;
  const remainDays=Math.max(0,Math.round((on-addMonths(now,m))/DAY));
  const parts=[y?y+'년':'',mo?mo+'개월':'',!y&&!mo?Math.max(1,remainDays)+'일':''].filter(Boolean);
  const name=at===1440?'정년퇴직':at===490?'아침 조회 시간':at===990?'퇴근 시간':label;
  return {at,name,on,remaining:parts.join(' ')};
}
function renderClockUpcoming(progress,d,retirement){
  const upcoming=clockUpcoming(progress,d.hire,retirement,d.now),box=$('clock-next');
  box.hidden=upcoming==null;
  renderClockTimetable(progress,upcoming);
  if(!upcoming)return;
  put('clock-next-message',upcoming.done?'교직의 하루를 마쳤습니다.':upcoming.name+'까지 '+upcoming.remaining+' 남았습니다.');
  put('clock-next-date',upcoming.done?'정년 도달':clockText(upcoming.at)+' · '+pretty(upcoming.on)+' 도달 예상');
}
// Atmospheric colors follow the symbolic career clock, not the device's local time.
const CLOCK_SKY_PALETTE=[
  [0,   '#101b38','#263f62','#536a87'],
  [240, '#172645','#40567c','#867b8d'],
  [330, '#334f7d','#8a7797','#f3ad87'],
  [390, '#346696','#689fc6','#f0c39c'],
  [540, '#29699e','#548db9','#a0cbdc'],
  [720, '#2c77b2','#66a9d0','#b1d6e2'],
  [900, '#316b94','#7c9dbc','#e2b9a8'],
  [1050,'#3d537e','#a47592','#edaa77'],
  [1140,'#283959','#756483','#bf8981'],
  [1260,'#142746','#3a5074','#5e7390'],
  [1440,'#101b38','#263f62','#536a87']
];
function skyMix(a,b,t){
  const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
  return 'rgb('+[16,8,0].map(shift=>Math.round(((x>>shift)&255)*(1-t)+((y>>shift)&255)*t)).join(',')+')';
}
function skySmooth(x){const t=clamp(x,0,1);return t*t*(3-2*t)}
function clockSkyAt(minute){
  const m=clamp(minute,0,1440);
  let index=1;
  while(index<CLOCK_SKY_PALETTE.length-1&&CLOCK_SKY_PALETTE[index][0]<m)index++;
  const a=CLOCK_SKY_PALETTE[index-1],b=CLOCK_SKY_PALETTE[index],t=(m-a[0])/(b[0]-a[0]);
  // Independent fades: just a 3-minute, nearly invisible overlap at each twilight.
  // Moon fades out 05:10–05:32; sun rises 05:29–05:55.
  // Sun fades out 18:20–18:45; moon rises 18:42–19:05.
  const sun=skySmooth((m-329)/26)*(1-skySmooth((m-1100)/25));
  const moon=(1-skySmooth((m-310)/22))+skySmooth((m-1122)/23);
  const solarHeight=Math.max(0,Math.sin(Math.PI*clamp((m-330)/(1140-330),0,1)));
  return {
    top:skyMix(a[1],b[1],t),mid:skyMix(a[2],b[2],t),bottom:skyMix(a[3],b[3],t),
    sun,moon,stars:Math.pow(moon,1.5)*.8,clouds:.28+sun*.34,
    sunY:8+20*(1-solarHeight)
  };
}
let lastSkyMinute=undefined;
function paintClockSky(minute){
  if(lastSkyMinute===minute)return;
  lastSkyMinute=minute;
  const el=$('hero-sky');
  if(!el)return;
  const c=minute==null?{top:'#17344e',mid:'#31566d',bottom:'#50788b',sun:0,moon:0,stars:0,clouds:.3,sunY:12}:clockSkyAt(minute);
  for(const [key,value] of Object.entries({
    '--sky-top':c.top,'--sky-mid':c.mid,'--sky-bottom':c.bottom,
    '--sky-sun':c.sun.toFixed(3),'--sky-moon':c.moon.toFixed(3),
    '--sky-stars':c.stars.toFixed(3),'--sky-clouds':c.clouds.toFixed(3),'--sky-sun-y':c.sunY.toFixed(2)+'%'
  }))el.style.setProperty(key,value);
}
function paintClock(progress){
  const dial=$('dial'),m=progress==null?null:clockMinutes(progress);
  paintClockSky(m);
  put('life-clock',m==null?'--:--':clockText(m));
  put('life-pct',progress==null?'—':(progress*100).toFixed(1)+'%');
  $('clock-phase').hidden=m==null;
  put('life-phase',m==null?'':clockPeriod(m));
  put('life-school-phase',m==null?'':clockSchoolDetail(m));
  dial.style.setProperty('--pct',(progress??0)*100+'%');
  dial.style.setProperty('--deg',(progress??0)*360+'deg');
  dial.querySelector('.dial-marker').hidden=progress==null;
  $('clock-next').classList.toggle('is-sweeping',progress!=null&&progress!==clockTarget);
}
function cancelClockSweep(){if(clockFrame!=null)clockCAF(clockFrame);clockFrame=null}
function clockHeroVisible(){
  const hero=$('dial').closest('.hero'),r=hero.getBoundingClientRect(),h=window.innerHeight||document.documentElement.clientHeight;
  return !!h&&r.height>0&&r.width>0&&Math.max(0,Math.min(r.bottom,h)-Math.max(r.top,0))>=Math.min(r.height,h)*.25;
}
function replayClock(explicit=false){
  if(!clockActive||clockTarget==null||document.hidden)return;
  cancelClockSweep();
  const target=clockTarget;
  if((!explicit&&!clockAutoAllowed())||target===0){clockPlayed=true;paintClock(target);return}
  clockPlayed=true;
  paintClock(0);
  const duration=1550+Math.min(1,target)*650;
  let previous=null,elapsed=0;
  function step(timestamp){
    if(document.hidden||!clockActive){cancelClockSweep();clockPlayed=false;paintClock(clockTarget);return}
    if(previous!=null)elapsed+=Math.min(100,Math.max(0,timestamp-previous));
    previous=timestamp;
    const f=Math.min(1,elapsed/duration);
    const eased=1-Math.pow(1-f,3);
    paintClock(f===1?target:target*eased);
    if(f<1)clockFrame=clockRAF(step);else clockFrame=null;
  }
  clockFrame=clockRAF(step);
}
function maybePlayClock(){if(clockActive&&!clockPlayed&&clockTarget!=null&&!document.hidden&&clockHeroVisible())replayClock()}
function setClockProgress(progress){
  if(clockInitialized&&progress===clockTarget)return;
  clockInitialized=true;cancelClockSweep();clockTarget=progress;clockPlayed=false;
  const dial=$('dial'),available=progress!=null;
  dial.setAttribute('aria-disabled',String(!available));dial.tabIndex=available?0:-1;
  dial.closest('.hero').classList.toggle('clock-interactive',available);
  updateClockControls();
  if(available){const m=clockMinutes(progress);dial.setAttribute('aria-label','교직 생애 '+clockText(m)+', '+(progress*100).toFixed(1)+'% 경과, '+clockPeriod(m)+', '+clockSchoolDetail(m)+'. 눌러 다시 재생')}
  else dial.setAttribute('aria-label','교직 생애 진행률 미입력');
  paintClock(progress);
  if(clockActive)maybePlayClock();
}
function syncClockPage(name){
  const next=name==='overview';
  if(next===clockActive){if(next)maybePlayClock();return}
  clockActive=next;cancelClockSweep();
  if(!next){paintClock(clockTarget);return}
  clockPlayed=false;
  if(clockTarget!=null&&clockAutoAllowed()&&!document.hidden&&clockHeroVisible()){paintClock(0);maybePlayClock()}
  else{paintClock(clockTarget);maybePlayClock()}
}
function initClockMotion(){
  const dial=$('dial'),hero=dial.closest('.hero'),replay=$('clock-replay-hint'),auto=$('clock-auto-toggle');
  hero.addEventListener('click',()=>replayClock(true));
  replay.addEventListener('click',e=>{e.stopPropagation();replayClock(true)});
  auto?.addEventListener('click',e=>{
    e.stopPropagation();clockAutoOverride=!clockAutoOverride;
    try{localStorage.setItem(CLOCK_AUTO_KEY,clockAutoOverride?'yes':'no')}catch{}
    updateClockControls();
    if(clockAutoOverride)replayClock(true);
    else{cancelClockSweep();paintClock(clockTarget);clockPlayed=true}
  });
  dial.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&clockTarget!=null){e.preventDefault();replayClock(true)}});
  if('IntersectionObserver' in window){const observer=new IntersectionObserver(()=>maybePlayClock(),{threshold:[0,.25,.5]});observer.observe(hero)}
  window.addEventListener('scroll',maybePlayClock,{passive:true});
  window.addEventListener('resize',maybePlayClock,{passive:true});
  window.addEventListener('pageshow',maybePlayClock);
  const settle=()=>{
    updateClockControls();
    if(!clockAutoAllowed()){cancelClockSweep();paintClock(clockTarget);clockPlayed=true}
    else{clockPlayed=false;maybePlayClock()}
  };
  if(clockMotion.addEventListener)clockMotion.addEventListener('change',settle);else clockMotion.addListener?.(settle);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(clockFrame!=null)clockPlayed=false;cancelClockSweep();paintClock(clockTarget)}
    else maybePlayClock();
  });
}

function bar(label,value,max){return '<div class="bar-row"><span class="bar-lbl">'+esc(label)+'</span><span class="track" role="meter" aria-label="'+esc(label)+'" aria-valuemin="0" aria-valuemax="'+max+'" aria-valuenow="'+(value??0)+'"><i style="width:'+clamp((value??0)/max*100,0,100)+'%"></i></span><em>'+show(value)+' / '+show(max)+'</em></div>'}
function checkHTML(items){return items.map(([title,ok,detail])=>'<div class="check '+(ok===true?'ok':ok===false?'no':'')+'"><span class="state">'+(ok===true?'✓':ok===false?'!':'?')+'</span><div><b>'+esc(title)+'</b><small>'+esc(detail)+'</small></div></div>').join('')}
function milestones(items){const now=today();return items.map(([icon,title,detail,t])=>'<div class="mile"><div class="m-dot">'+icon+'</div><div><b>'+esc(title)+'</b><span>'+esc(detail)+'</span></div><time>'+esc(pretty(t))+(t==null?'':'<small class="mile-dday">'+(t===now?'D-day':t>now?'D-'+Math.ceil((t-now)/DAY).toLocaleString('ko-KR'):'D+'+Math.ceil((now-t)/DAY).toLocaleString('ko-KR'))+'</small>')+'</time></div>').join('')}
function render(){const d=readDates(),r=retire(d.birth),valid=validHire(d),p=promotion(d),j=specialist(d),w=mtWindow(d,r),t=date(st.mtAt),mt=mtEstimate(d,r,t);let progress=valid&&r!=null&&r>d.hire?clamp((d.now-d.hire)/(r-d.hire),0,1):null;
renderLongLeave(d,r);setClockProgress(progress);renderClockUpcoming(progress,d,r);$('overview-start').hidden=valid&&d.birth!=null;put('dash-today',pretty(d.now)+' 기준');put('life-detail',progress==null?'생년월일과 유효한 임용일을 입력해 주세요.':ym(months(d.hire,d.now))+' 경과 · 정년까지 '+ym(months(d.now,r)));
put('k-career',valid?ym(months(d.hire,d.now)):'—');put('k-hire',valid?pretty(d.hire):'임용일 미입력/확인 필요');put('k-left',r==null?'—':ym(months(d.now,r)));put('k-retire',r==null?'생년월일 미입력':pretty(r));put('k-promo',valid?show(p.total)+(p.complete?'점':'점*'):'—');put('k-jang',valid?show(j.total)+' / 11':'—');put('k-jang-extra',j.eligible?'기본 요건 확인 완료':j.passed+' / '+j.check.length+' 요건 확인');
$('milestones').innerHTML=milestones([['↗','최초 임용','정규 교원 임용일',valid?d.hire:null],['✓','1급 정교사 자격 취득','입력한 자격 취득일',date(st.certDate)],['◇','교육경력 13년','단순 예상 · 인정경력 및 휴직에 따라 달라짐',valid?addMonths(d.hire,156):null],['◷','명예퇴직 가능 학기말','재직기간 20년 및 정년 1년 전 조건',w?.first??null],['■','정년퇴직','만 62세 도달 학기말',r]]);
$('dash-promo').innerHTML=bar('경력',p.care.p,70)+bar('근평',p.rating.p,100)+bar('연수·연구',p.t.p===null?null:p.t.p+p.r.p,30);$('dash-jang').innerHTML=bar('가감점',j.total,11)+bar('확인 요건',j.passed,j.check.length);put('promo-total',valid?show(p.total)+'점':'—');put('promo-sub',p.complete?'모든 계산 항목 입력 완료 · 참고 평정값':'부분 합계 · 미입력 항목 포함하지 않음');
$('promo-bars').innerHTML=bar('경력평정',p.care.p,70)+bar('근무성적',p.rating.p,100)+bar('연수성적',p.t.p,27)+bar('연구실적',p.r.p,3)+bar('공통가산점',p.b.c,3.5)+bar('서울 선택가산점',p.b.s,5.25);
put('career-detail',p.care.p==null?'먼저 임용일을 입력하세요.':'가 경력 '+show(p.care.a,1)+'개월, 나 경력 '+show(p.care.b,1)+'개월, 다 경력 '+show(p.care.c,1)+'개월 · 기본 '+show(p.care.base)+'점 + 초과 '+show(p.care.extra)+'점 = '+show(p.care.p)+'점');put('rating-detail',p.rating.p===null?'3개 학년도 이상 입력하면 계산됩니다.':p.rating.used.map((x,i)=>x.y+'학년도 '+show(x.v)+' × '+[34,33,33][i]+'%').join(' + ')+' = '+show(p.rating.p)+'점');put('training-detail','자격연수 '+show(p.t.q)+' / 9 · 직무연수 '+show(p.t.j)+' / 18 · 합산 '+show(p.t.p)+' / 27점');put('research-detail','연구대회 '+show(p.r.comp)+'점 · 학위 '+show(p.r.deg)+'점 · 인정 합계 '+show(p.r.p)+' / 3점');put('bonus-detail','공통: 교육부 연구학교 '+show(p.b.m)+' · 재외국민 '+show(p.b.ab)+' · 직무연수 '+show(p.b.tr)+' · 학폭 '+show(p.b.viol)+' → '+show(p.b.c)+'점. 서울: 보직 '+show(p.b.b.b)+' · 담임 '+show(p.b.b.d)+' · 교육감 지정 '+show(p.b.edu)+' · 장학/연구사 '+show(p.b.js)+' → '+show(p.b.s)+'점.'+(p.b.b.historic?' 2014년 이전 경과규정은 보수적으로 근사하므로 공식 평정점을 확인하세요.':''));
put('jang-total',valid?show(j.total)+' / 11점':'—');put('jang-result',j.eligible?'기본 점검 항목 충족 · 최종 서류 심사 필요':'기본 점검 '+j.passed+'/'+j.check.length+' 충족 · 해당 연도 공고 확인');$('eligibility').innerHTML=checkHTML(j.check);$('jang-bars').innerHTML=bar('보직교사',j.alloc.b,6)+bar('담임·기획',j.alloc.d,3)+bar('선택 가산',j.sel,2);put('jang-explain','가산점 '+show(j.bonus)+'점 − 응시 감점 '+show(j.pen)+'점 = '+show(j.total)+'점. 학위 '+show(j.degree)+'점 / 파견 '+show(j.disp)+'점 중 유리한 하나 반영.');
const examKeys=['examPolicy','examPlan','examExpert','examField','examIndividual','examGroup'];let ev=examKeys.map((k,i)=>opt(st[k],[30,20,30,50,30,20][i]));put('exam-detail',ev.every(x=>x!==null)?'1차: '+show(ev[0]+ev[1]+ev[2]+j.total,2)+'점(가감점 포함) · 2차: '+show(ev[3]+ev[4]+ev[5],2)+'점 · 단순 합계 '+show(ev.reduce((a,b)=>a+b,0)+j.total,2)+'점':'예상 점수를 모두 입력하면 단순 총합을 확인할 수 있습니다.');
put('ret-date',pretty(r));put('ret-left',r==null?'생년월일 입력 필요':'오늘부터 '+ym(months(d.now,r))+' 남음');put('mt-date',w?pretty(w.first):'—');put('mt-pay',mt.pay==null?'—':mt.pay.toLocaleString('ko-KR')+'원');put('mt-note',t==null?'명퇴 희망일과 호봉을 입력해 주세요.':!mt.eligible?'재직기간·정년 잔여기간·학기말 요건을 확인해 주세요.':mt.base==null?'호봉 또는 퇴직 당시 기본급을 입력해 주세요.':'세전 추정 · '+(mt.step==null?mt.mode:mt.step+'호봉 ('+mt.mode+')')+' · 본봉 '+mt.base.toLocaleString('ko-KR')+'원 · 정년 잔여 '+mt.remaining+'개월 · 적용 '+mt.applied+'개월'+(mt.remaining>=120?' (10년 상한 적용)':''));
$('mt-checks').innerHTML=checkHTML([['공무원연금 인정 재직기간 20년 이상',mt.pm==null?null:mt.pm>=240,mt.pm==null?'희망일/임용일 입력 필요':ym(mt.pm)],['정년 최소 1년 전 자진 퇴직',mt.remaining==null?null:mt.remaining>=12,mt.remaining==null?'생년월일 및 희망일 입력 필요':ym(mt.remaining)],['학기말 퇴직 희망일',t==null?null:t===nextTermEnd(t),t==null?'2월 말일 / 8월 31일':pretty(t)],['예산 및 제한 사유 심사',null,'해당 연도 공고와 교육청 확인 필요']]);
let ts=[];if(w&&r){let z=Math.max(w.first,nextTermEnd(d.now));if(t!=null&&t>=w.first&&t<=w.last)z=nextTermEnd(t);for(let i=0;i<8&&z<=w.last;i++){let q=mtEstimate(d,r,z);ts.push('<tr><td>'+pretty(z)+'</td><td>'+q.remaining+'</td><td>'+q.applied+(q.remaining>=120?' (상한)':'')+'</td><td>'+(q.base==null?'—':(q.step==null?'직접 본봉':q.step+'호봉')+' · '+q.base.toLocaleString('ko-KR')+'원')+'</td><td>'+(q.pay==null?'산정 요건 확인':q.pay.toLocaleString('ko-KR')+'원')+'</td></tr>');z=nextTermEnd(z+DAY)}}$('ret-scenarios').innerHTML=ts.join('')||'<tr><td colspan="5" class="empty">나의 경력을 입력하면 비교 결과가 표시됩니다.</td></tr>';
const warnings=[];if(d.birth!=null&&d.hire!=null&&d.hire<=d.birth)warnings.push('임용일은 생년월일 이후여야 합니다.');if(d.seoul!=null&&d.hire!=null&&d.seoul<d.hire)warnings.push('서울 근무 시작일이 최초 임용일보다 앞섭니다.');if(date(st.certDate)!=null&&date(st.certDate)>d.now)warnings.push('1급 자격 취득일이 미래입니다.');if(st.prior.some(r=>date(r.start)!=null&&date(r.end)!=null&&(date(r.end)<date(r.start)||d.hire!=null&&date(r.end)>=d.hire)))warnings.push('임용 전 경력 중 임용일 이후 또는 종료일 오류가 있습니다.');if(st.leaves.some(r=>date(r.start)!=null&&(d.hire!=null&&date(r.start)<d.hire||r.ongoing!=='yes'&&date(r.end)!=null&&date(r.end)<date(r.start))))warnings.push('휴직 기간 중 임용일 이전 또는 종료일 오류가 있습니다.');put('date-warnings',warnings.join(' '));
const pre=priorTotals(d), unavail=valid?leaveSegments(d.hire,d.now+DAY,'actual'):0, deducted=valid?leaveSegments(d.hire,d.now+DAY,'deduct'):0;const pensionNow=pensionMonths(d,d.now);
put('basic-summary',valid?'임용 '+pretty(d.hire)+' · 현재 교직 '+ym(months(d.hire,d.now))+' · 1정 '+(date(st.certDate)!=null?pretty(date(st.certDate)):st.cert==='no'?'미취득':'취득일 미확인'):'생년월일과 최초 임용일을 입력하면 모든 계산이 시작됩니다.');
put('setup-progress',(d.birth!=null&&valid?'기본 정보 입력 완료':'기본 정보 입력 필요')+' · '+st.roles.filter(x=>num(x.bo)+num(x.dam)+num(x.plan)>0).length+'학기 업무 등록');put('k-active',valid?'실근무 약 '+ym(Math.max(0,months(d.hire,d.now+DAY)-unavail)):'');put('k-promo-extra',valid?p.known+'/6개 계산 항목 · '+(p.complete?'완료':'부분 합계'):'입력한 항목만 계산');
put('prior-summary','임용 전 병역 '+show(pre.military,1)+'개월 · 사립 정규 '+show(pre.private,1)+'개월 · 기간제 등 '+show(pre.tempB+pre.tempC+pre.otherB+pre.otherC,1)+'개월 (가/나/다: '+show(pre.a,1)+' / '+show(pre.b,1)+' / '+show(pre.c,1)+')');
put('leave-summary',valid?'재직 중 비실근무 '+show(unavail,1)+'개월 · 승진 경력에서 제외 '+show(deducted,1)+'개월 · 실 교육경력은 '+show(Math.max(0,months(d.hire,d.now+DAY)-unavail),1)+'개월 (서울 근무 시작일은 별도 반영)':'최초 임용일 입력 후 합산됩니다.');
put('pension-summary',pensionNow==null?'공단에서 확인한 재직기간 또는 임용일을 입력하세요.':'현재 명퇴용 재직기간 '+ym(pensionNow)+' · '+(has(st.pensionYears)&&date(st.pensionAsOf)!=null?'공단 기준일 이후 입력한 경력 단절 반영 · 그 외 연속 재직 가정':'임용일·승인 군경력에 따른 추정치, 공단 확인 필요'));
let roleNow=roleCounts(d.now+DAY);$('role-overview').innerHTML=[['보직',roleNow.reduce((a,x)=>a+x.B,0)],['담임',roleNow.reduce((a,x)=>a+x.D,0)],['기획',roleNow.reduce((a,x)=>a+x.K,0)]].map(([n,v])=>'<div class="role-stat">'+n+' 누적<b>'+ym(v)+'</b></div>').join('');
let status=storageError?'브라우저 저장 공간이 제한되어 있습니다. JSON으로 백업하세요.':st.demo?'예시 체험 · '+(DEMO_PROFILES[demoIndex]?.name||'가상 교직 경력')+' · 내 기록은 변경되지 않습니다.':'입력 내용은 현재 브라우저에 자동 저장됩니다. 평정값은 공식 심사 전 참고용입니다.';if(st.hire&&!valid)status='임용일이 생년월일보다 늦고 오늘 이전인지 확인하세요.';if(st.certDate&&date(st.certDate)>d.now)status='1급 정교사 취득일이 오늘 이후입니다. 실제 취득일을 확인하세요.';if(st.prior.some(x=>date(x.start)!=null&&d.hire!=null&&date(x.start)>=d.hire))status='임용 이후 시작된 경력을 임용 전 경력에 입력했습니다. 휴직·파견 기록으로 옮겨주세요.';if(new Set(st.roles.map(r=>r.year+'-'+r.sem)).size<st.roles.length)status='중복 학기 기록이 있습니다. 같은 학기의 첫 행만 산정하므로 경력 기록에서 정리하세요.';put('status',status);$('demo').textContent=st.demo?'다른 예시 ↻':'예시 체험';$('demo-exit').hidden=!st.demo;$('import').disabled=st.demo;$('reset').disabled=st.demo;updateHeader();
}
function inputs(){all('[data-key]').forEach(el=>{let val=st[el.dataset.key];el.value=val??''})}
function rowInput(list,i,key,type,val,label,extra=''){return '<label>'+esc(label)+'<input type="'+(type==='date'?'text':type)+'" '+(type==='date'?'class="date-text" inputmode="numeric" maxlength="10" placeholder="YYYY-MM-DD"':'')+' data-list="'+list+'" data-index="'+i+'" data-field="'+key+'" value="'+esc(val??'')+'" '+extra+'></label>'}
function rowSelect(list,i,key,values,val,label){return '<label>'+esc(label)+'<select data-list="'+list+'" data-index="'+i+'" data-field="'+key+'">'+values.map(([k,v])=>'<option value="'+esc(k)+'" '+(String(k)===String(val)?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'}
function rowRemove(list,i){return '<button class="remove" data-remove="'+list+'" data-index="'+i+'" aria-label="행 삭제">삭제</button>'}
function renderLeaves(){$('leaves').innerHTML=st.leaves.map((l,i)=>'<div class="period-card"><div class="period-top"><h3>휴직·파견 '+(i+1)+' <span class="period-tag">'+esc(LEAVE_TYPES[l.type]?.[0]||'유형 확인')+'</span></h3>'+rowRemove('leaves',i)+'</div><div class="period-fields">'+rowSelect('leaves',i,'type',Object.entries(LEAVE_TYPES).map(([k,v])=>[k,v[0]]),l.type,'종류')+rowInput('leaves',i,'start','date',l.start,'시작일')+rowInput('leaves',i,'end','date',l.end,'종료일 (포함)')+rowSelect('leaves',i,'ongoing',[['no','종료'],['yes','진행 중']],l.ongoing||'no','상태')+'</div><details class="advanced"><summary>승진 경력 인정률 '+show(leaveRate(l)*100)+'% · '+esc(LEAVE_TYPES[l.type]?.[2]||'개별 확인')+'</summary><div class="fields">'+rowInput('leaves',i,'rate','number',has(l.rate)?l.rate:LEAVE_TYPES[l.type]?.[1]??0,'공식 인정률 (%)','min="0" max="100"')+'</div><p class="hint">자동률이 적용되지만, 특례·인정 기간은 공식 인사기록에 맞게 수정할 수 있습니다.</p></details></div>').join('')||'<p class="empty">휴직·파견 경력이 없다면 비워 두세요.</p>'}
function renderPrior(){$('prior').innerHTML=st.prior.map((l,i)=>'<div class="period-card"><div class="period-top"><h3>임용 전 경력 '+(i+1)+'</h3>'+rowRemove('prior',i)+'</div><div class="period-fields">'+rowSelect('prior',i,'type',Object.entries(PRIOR_TYPES).map(([k,v])=>[k,v[0]]),l.type,'종류')+rowInput('prior',i,'start','date',l.start,'시작일')+rowInput('prior',i,'end','date',l.end,'종료일 (포함)')+'</div></div>').join('')||'<p class="empty">임용 전 경력이 없다면 비워 두세요.</p>'}
function renderAwards(){$('awards').innerHTML=st.awards.map((a,i)=>'<div class="dynamic-row">'+rowSelect('awards',i,'year',yearOptions(a.year),a.year,'학년도')+rowSelect('awards',i,'scope',[['national','전국 규모'],['regional','시·도 규모']],a.scope,'대회 규모')+rowSelect('awards',i,'rank',[[1,'1등급'],[2,'2등급'],[3,'3등급']],a.rank,'입상 등급')+rowInput('awards',i,'team','number',a.team,'연구 인원','min="1" max="99"')+rowRemove('awards',i)+'</div>').join('')||'<p class="empty">연구대회 실적을 추가할 수 있습니다.</p>'}
function roleMonthDefaults(r){let d=readDates(),start=utc(+r.year,+r.sem===1?3:9),end=addMonths(start,6);if(!validHire(d))return 0;let lo=Math.max(start,d.hire,d.seoul||d.hire);return clamp(Math.floor(Math.max(0,months(lo,end)-leaveSegments(lo,end,'actual'))+.5),0,6)}
function fixOverlaps(r){r.overlap=Math.min(num(r.bo),num(r.dam));r.dkover=Math.min(num(r.dam),num(r.plan));r.jover=Math.min(num(r.bo),Math.max(num(r.dam),num(r.plan)))}
function makeRole(year,sem){return {year,sem,bo:0,dam:0,plan:0,overlap:0,jover:0,dkover:0}}
function generateRoles(){let d=readDates();if(!validHire(d))return false;let map=new Map(st.roles.map(r=>[r.year+'-'+r.sem,r]));for(let y=schoolYear(d.hire);y<=schoolYear(d.now);y++)for(let sem=1;sem<=2;sem++){let a=utc(y,sem===1?3:9);if(a>d.now||addMonths(a,6)<=d.hire)continue;let k=y+'-'+sem;if(!map.has(k))map.set(k,makeRole(y,sem))}st.roles=[...map.values()].sort((a,b)=>b.year-a.year||a.sem-b.sem);return true}
let openedYears=null, openedTerms=new Set(), roleFilter='all';
function validTerms(){const d=readDates();if(!validHire(d))return [];let arr=[];for(let y=schoolYear(d.now);y>=schoolYear(d.hire);y--)for(let sem=1;sem<=2;sem++){let a=utc(y,sem===1?3:9);if(a<=d.now&&addMonths(a,6)>d.hire)arr.push({year:y,sem})}return arr}
function yearOptions(existing){const y=schoolYear(today()),n=Number(existing),lo=Math.max(1900,Math.min(y-45,Number.isInteger(n)&&n>=1900&&n<=2200?n:y,date(st.hire)!=null?schoolYear(date(st.hire)):y));return Array.from({length:Math.max(y,Number.isInteger(n)&&n<=2200?n:y)-lo+1},(_,i)=>[Math.max(y,Number.isInteger(n)&&n<=2200?n:y)-i,Math.max(y,Number.isInteger(n)&&n<=2200?n:y)-i+'학년도'])}
const termKey=r=>r.year+'-'+r.sem;
function captureRoleOpen(){const nodes=all('#roles .role-year');if(nodes.length){if(openedYears==null)openedYears=new Set();for(let x of nodes){if(x.open)openedYears.add(x.dataset.year);else openedYears.delete(x.dataset.year)}for(let x of all('#roles .role-adj')){if(x.open)openedTerms.add(x.dataset.term);else openedTerms.delete(x.dataset.term)}}}
function selectOptions(el,items,selected,fallback=''){el.innerHTML=items.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('');el.value=items.some(([k])=>String(k)===String(selected))?String(selected):String(fallback);el.disabled=!items.length}
function roleControls(){let terms=validTerms(),years=[...new Set(terms.map(x=>x.year))],items=years.map(y=>[y,y+'학년도']),a=$('batch-start'),b=$('batch-end'),latest=years[0]??'';selectOptions(a,items,a.value,latest);selectOptions(b,items,b.value,latest);if(+a.value>+b.value)b.value=a.value;let yearsRecorded=[...new Set(st.roles.map(r=>String(r.year)))].sort((a,b)=>+b-+a);selectOptions($('role-filter'),[['all','전체 학년도'],...yearsRecorded.map(y=>[y,y+'학년도'])],roleFilter,'all');roleFilter=$('role-filter').value;let existing=new Set(st.roles.map(termKey)),missing=terms.filter(x=>!existing.has(termKey(x)));selectOptions($('manual-term'),missing.map(x=>[termKey(x),x.year+'학년도 '+x.sem+'학기']),$('manual-term').value,missing.length?termKey(missing[0]):'');$('add-term').disabled=!missing.length;$('generate-years').disabled=!missing.length;$('batch-all').disabled=!years.length;batchPreview()}
function batchRecords(){let from=+$('batch-start').value,to=+$('batch-end').value,sem=$('batch-term').value;return validTerms().filter(r=>r.year>=from&&r.year<=to&&(sem==='all'||+sem===r.sem)&&roleMonthDefaults(r)>0)}
function batchPreview(){let rows=batchRecords(),action=$('batch-action').value;let label=$('batch-role').selectedOptions[0]?.textContent??'업무';$('batch-apply').disabled=!rows.length;put('batch-preview',rows.length?rows.length+'개 학기 · '+label+' '+(action==='clear'?'기록 해제':'등록 (근무 가능 개월 적용)'):'적용 가능한 학기가 없습니다. 최초 임용일 및 기간을 확인하세요.')}
function renderRoles(){captureRoleOpen();let groups=new Map();st.roles.forEach((r,i)=>{let y=String(r.year);if(!groups.has(y))groups.set(y,[]);groups.get(y).push([r,i])});let sorted=[...groups.entries()].sort((a,b)=>+b[0]-+a[0]);if(openedYears==null&&sorted.length)openedYears=new Set(sorted.slice(0,2).map(x=>x[0]));roleControls();let output=sorted.filter(([year])=>roleFilter==='all'||roleFilter===year).map(([year,terms])=>'<details class="role-year" data-year="'+esc(year)+'" '+(openedYears?.has(year)||roleFilter===year?'open':'')+'><summary>'+esc(year)+'학년도'+(Number(year)===schoolYear(today())?' <small class="current-badge">현재</small>':'')+'<span>'+terms.filter(([r])=>num(r.bo)+num(r.dam)+num(r.plan)>0).length+' / '+terms.length+'학기 업무 등록</span></summary><div class="term-grid">'+terms.sort((a,b)=>a[0].sem-b[0].sem).map(([r,i])=>{let cap=roleMonthDefaults(r),entered=num(r.bo)+num(r.dam)+num(r.plan)>0;return '<div class="term-block"><div class="term-top"><b>'+esc(r.sem)+'학기</b><small>'+cap+'개월 수행 가능</small></div><div class="role-buttons">'+[['bo','보직'],['dam','담임'],['plan','기획']].map(([key,label])=>'<button type="button" class="role-btn '+(num(r[key])?'on':'')+'" aria-pressed="'+(num(r[key])>0)+'" data-role="'+key+'" data-role-idx="'+i+'" '+(!cap&&!num(r[key])?'disabled':'')+'>'+label+'<small>'+(num(r[key])?esc(r[key])+'개월':'선택')+'</small></button>').join('')+'</div><details class="role-adj" data-term="'+esc(termKey(r))+'" '+(openedTerms.has(termKey(r))?'open':'')+'><summary>개월 조정 · 겸직</summary><div class="role-adj-grid">'+[['bo','보직'],['dam','담임'],['plan','기획'],['overlap','보직·담임 겹침'],['dkover','담임·기획 겹침'],['jover','보직·담임/기획 겹침']].map(([k,l])=>rowInput('roles',i,k,'number',r[k]??(k==='dkover'?Math.min(num(r.dam),num(r.plan)):0),l,'min="0" max="'+cap+'" step="1"')).join('')+'</div></details><div class="term-bottom"><label><input type="checkbox" data-reviewed="'+i+'" '+(r.reviewed?'checked':'')+'> '+(entered?'입력 확인':'해당 업무 없음 / 확인')+'</label><button class="role-remove" data-remove="roles" data-index="'+i+'">학기 삭제</button></div></div>'}).join('')+'</div></details>').join('');$('roles').innerHTML=output||'<p class="empty">임용일을 입력하면 학기 목록을 자동으로 생성합니다.</p>'}

function renderRatings(){const d=readDates(),y=schoolYear(d.promoAt??d.now);$('ratings').innerHTML=Array.from({length:5},(_,i)=>y-i).map(y=>'<label>'+y+'학년도<input type="number" min="0" max="100" step="0.001" data-rating="'+y+'" value="'+esc(st.ratings[y]??'')+'" placeholder="미입력"></label>').join('')}
function renderAll(){inputs();renderPrior();renderLeaves();renderAwards();renderRoles();renderRatings();decorateDates();render()}
const headings={overview:'나의 교직 생애',profile:'경력 기록',promotion:'교감 승진 평정',specialist:'교육전문직원',retirement:'명예퇴직과 정년',longleave:'장기재직휴가',sources:'기준 및 출처'};
function updateHeader(){const btn=$('header-cta'),profile=location.hash==='#profile';btn.textContent=profile?'결과 보기 →':validHire(readDates())?'경력 수정':'경력 입력';btn.dataset.go=profile?'overview':'profile'}
function navigate(name,replace=false,step){if(!headings[name])name='overview';all('[data-page]').forEach(p=>p.hidden=p.dataset.page!==name);all('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===name);if(b.dataset.tab===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});put('heading',headings[name]);if(location.hash!=='#'+name){if(replace)history.replaceState(null,'','#'+name);else history.pushState(null,'','#'+name)}if(name==='profile')showStep(step||profileStep,false);updateHeader();window.scrollTo({top:0,behavior:'instant'});syncClockPage(name)}
function toast(msg){put('toast',msg);$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3300)}
function showStep(n,scroll=true){profileStep=clamp(+n||1,1,3);all('[data-profile-step]').forEach(x=>x.hidden=+x.dataset.profileStep!==profileStep);all('[data-step-nav]').forEach(x=>{let k=+x.dataset.stepNav;x.classList.toggle('active',k===profileStep);x.classList.toggle('past',k<profileStep);if(k===profileStep)x.setAttribute('aria-current','step');else x.removeAttribute('aria-current')});put('flow-title',profileStep+' / 3 · '+['기본 정보','경력·휴직','학기별 업무'][profileStep-1]);put('flow-help',['필수 정보를 입력한 다음 진행하세요.','경력·휴직이 없으면 비워 두고 진행하세요.','선택 항목은 언제든지 추가할 수 있습니다.'][profileStep-1]);put('profile-next',['경력·휴직 입력 →','학기별 업무 입력 →','입력 완료 · 결과 보기 →'][profileStep-1]);$('profile-prev').hidden=profileStep===1;$('flow-error').hidden=true;if(profileStep===3){if(!st.roles.length&&validHire(readDates())){generateRoles();save()}renderRoles();render()}if(scroll)window.scrollTo({top:0,behavior:'instant'})}
function issue(step,msg,el){if(profileStep!==step)showStep(step);put('flow-error',msg);$('flow-error').hidden=false;toast(msg);if(el){for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;el.focus();el.scrollIntoView({block:'center',behavior:'smooth'})}return false}
function validateStep(n){const d=readDates();let bad=all('[data-profile-step="'+n+'"] input,[data-profile-step="'+n+'"] select').find(el=>!el.disabled&&!el.closest('#doc-preview')&&(!el.validity.valid||(el.classList.contains('date-text')&&el.value.trim()&&parseDateInput(el,true)===null)));if(bad)return issue(n,'입력 형식 또는 허용 범위를 확인하세요.',bad);const field=k=>document.querySelector('[data-key="'+k+'"]');if(n===1){if(d.birth==null||d.birth>=d.now)return issue(n,'생년월일을 정확하게 입력하세요.',field('birth'));if(!validHire(d))return issue(n,'최초 임용일은 생년월일 이후, 오늘 이전이어야 합니다.',field('hire'));if(st.seoulHire&&(d.seoul<d.hire||d.seoul>d.now))return issue(n,'서울 근무 시작일은 최초 임용일 이후, 오늘 이전이어야 합니다.',field('seoulHire'));if(date(st.certDate)!=null&&(date(st.certDate)<d.birth||date(st.certDate)>d.now))return issue(n,'1급 정교사 취득일을 확인하세요.',field('certDate'))}if(n===2){for(const [k,rows] of [['prior',st.prior],['leaves',st.leaves]])for(let i=0;i<rows.length;i++){const r=rows[i],a=date(r.start),b=date(r.end),input=document.querySelector('[data-list="'+k+'"][data-index="'+i+'"][data-field="start"]');if(a==null||(k==='prior'||r.ongoing!=='yes')&&(b==null||b<a)||a>d.now||k==='prior'&&(d.hire==null||b>=d.hire)||k==='leaves'&&d.hire!=null&&a<d.hire)return issue(n,(k==='prior'?'임용 전 경력':'휴직·파견')+' '+(i+1)+'의 시작·종료일을 확인하세요. 불필요한 행은 삭제해 주세요.',input)}if(has(st.pensionYears)&&(!st.pensionAsOf||date(st.pensionAsOf)<d.hire||date(st.pensionAsOf)>d.now))return issue(n,'공단 확인 재직기간의 실제 기준일을 입력하세요.',field('pensionAsOf'))}return true}
function finishProfile(){for(let n=1;n<=3;n++)if(!validateStep(n))return;save();render();navigate('overview');toast('경력 입력 완료 · 결과를 확인하세요.')}
function parseDateInput(el,strict=false){let raw=el.value.trim();if(!raw){el.value='';el.classList.remove('bad');el.setCustomValidity('');return ''}let parts=raw.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/);let d=/^\d{8}$/.test(raw)?raw.slice(0,4)+'-'+raw.slice(4,6)+'-'+raw.slice(6,8):parts?parts[1]+'-'+parts[2].padStart(2,'0')+'-'+parts[3].padStart(2,'0'):raw;if(date(d)==null||+d.slice(0,4)<1900||+d.slice(0,4)>2200){if(strict||raw.length>=8){el.classList.add('bad');el.setCustomValidity('연월일 8자리 또는 YYYY-MM-DD로 입력하세요.')}else{el.classList.remove('bad');el.setCustomValidity('')}return null}if(/^\d{8}$/.test(raw)||strict)el.value=d;el.classList.remove('bad');el.setCustomValidity('');return d}
let pickerTarget=null,dateSerial=0;
function decorateDates(){for(let el of all('.date-text')){if(el.closest('.date-entry'))continue;let label=el.parentElement;if(label.tagName!=='LABEL'){let l=document.createElement('label');l.textContent=el.closest('.result-side')?.querySelector('small')?.textContent||'기준일';el.before(l);l.append(el);label=l;}let title=[...label.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim()||'날짜';let field=document.createElement('div');field.className='date-field';label.before(field);field.append(label);el.id=el.id||'date-entry-'+(++dateSerial);label.htmlFor=el.id;let entry=document.createElement('div');entry.className='date-entry';let hint=label.querySelector('small');field.append(entry);entry.append(el);if(hint){field.append(hint);hint.classList.add('date-hint')}let btn=document.createElement('button');btn.type='button';btn.className='date-pick';btn.textContent='날짜 선택';btn.setAttribute('aria-label',title+' 날짜 선택');btn.onclick=()=>openPicker(el,title);entry.append(btn)}syncDisabledDates()}
function syncDisabledDates(){for(let el of all('[data-list="leaves"][data-field="end"]')){el.disabled=st.leaves[+el.dataset.index]?.ongoing==='yes';let b=el.closest('.date-entry')?.querySelector('button');if(b)b.disabled=el.disabled}}
function pickerDefault(el){let d=readDates(),k=el.dataset.key,now=d.now,cy=ymd(now)[0],v=date(el.value);if(v!=null)return v;if(k==='birth')return d.hire!=null?addMonths(d.hire,-25*12):utc(cy-35,1,1);if(k==='hire')return d.birth!=null?Math.min(now,addMonths(d.birth,25*12)):utc(cy-5,3,1);if(k==='certDate')return d.hire!=null?Math.min(now,addMonths(d.hire,36)):utc(cy-3,8,1);if(k==='seoulHire')return d.hire??utc(cy-5,3,1);if(k==='mtAt')return mtWindow(d,retire(d.birth))?.first??nextTermEnd(now);if(el.dataset.list){let r=st[el.dataset.list]?.[+el.dataset.index];return el.dataset.field==='end'?date(r?.start)??d.hire??now:el.dataset.list==='prior'&&d.hire!=null?addMonths(d.hire,-24):d.hire??now}return now}
function setPicker(t){let [y,m,d]=ymd(t);$('picker-year').value=String(y);$('picker-month').value=String(m);pickerDays(d)}
function pickerDays(wanted){let y=+$('picker-year').value,m=+$('picker-month').value,el=$('picker-day'),old=Number(wanted??el.value)||1,n=ymd(endMonth(y,m))[2];selectOptions(el,Array.from({length:n},(_,i)=>[i+1,i+1+'일']),Math.min(n,old),1);put('date-preview',pretty(utc(y,m,+el.value)));renderCalendar(y,m,+el.value)}
function renderCalendar(y,m,selected){const n=ymd(endMonth(y,m))[2],offset=new Date(utc(y,m,1)).getUTCDay(),now=today();put('calendar-title',y+'년 '+m+'월');$('calendar-grid').innerHTML=Array.from({length:offset},()=>'<span aria-hidden="true"></span>').join('')+Array.from({length:n},(_,i)=>{let d=i+1,t=utc(y,m,d);return '<button type="button" data-calendar-day="'+d+'" class="cal-day '+(d===selected?'selected ':'')+(t===now?'today':'')+'" aria-label="'+y+'년 '+m+'월 '+d+'일" aria-pressed="'+(d===selected)+'" '+(t===now?'aria-current="date"':'')+'>'+d+'</button>'}).join('');let ys=[...$('picker-year').options].map(o=>+o.value);$('calendar-prev').disabled=y===Math.min(...ys)&&m===1;$('calendar-next').disabled=y===Math.max(...ys)&&m===12}
function shiftCalendar(step){let y=+$('picker-year').value,m=+$('picker-month').value,d=+$('picker-day').value;let t=addMonths(utc(y,m,d),step);if([...$('picker-year').options].some(o=>+o.value===ymd(t)[0]))setPicker(t)}
$('calendar-prev').onclick=()=>shiftCalendar(-1);$('calendar-next').onclick=()=>shiftCalendar(1);$('calendar-grid').onclick=e=>{let b=e.target.closest('[data-calendar-day]');if(b){$('picker-day').value=b.dataset.calendarDay;pickerDays();$('calendar-grid').querySelector('[data-calendar-day="'+b.dataset.calendarDay+'"]')?.focus()}};

function openPicker(el,title){if(el.disabled)return;pickerTarget=el;let t=pickerDefault(el),y=ymd(t)[0],cy=ymd(today())[0];let k=el.dataset.key;let upper=['promoAt','jangAt','mtAt'].includes(k)?Math.max(cy+1,ymd(retire(date(st.birth))??today())[0],y):Math.max(cy+1,y);let lower=Math.max(1900,Math.min(cy-80,y));selectOptions($('picker-year'),Array.from({length:upper-lower+1},(_,i)=>[upper-i,upper-i+'년']),y,y);selectOptions($('picker-month'),Array.from({length:12},(_,i)=>[i+1,i+1+'월']),ymd(t)[1],1);setPicker(t);put('date-dialog-title',title||'날짜 선택');$('date-dialog').showModal()}
$('picker-year').onchange=()=>pickerDays();$('picker-month').onchange=()=>pickerDays();$('picker-day').onchange=()=>pickerDays();
$('date-today').onclick=()=>setPicker(today());$('date-cancel').onclick=()=>$('date-dialog').close();function applyPicker(v){if(!pickerTarget)return;let el=pickerTarget;el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));$('date-dialog').close();if(el.isConnected)el.focus()}
$('date-clear').onclick=()=>applyPicker('');$('date-form').onsubmit=e=>{e.preventDefault();applyPicker(iso(utc(+$('picker-year').value,+$('picker-month').value,+$('picker-day').value)))};
document.addEventListener('focusout',e=>{if(e.target.classList?.contains('date-text')){parseDateInput(e.target,true)}});
function handleInput(el){if(!el.matches('input,select')||['checkbox','file'].includes(el.type)||el.type==='number'&&!el.validity.valid)return;let value=el.classList.contains('date-text')?parseDateInput(el):el.value;if(value===null)return;if(el.dataset.key){let k=el.dataset.key;st[k]=value;if(k==='promoAt')renderRatings();if(k==='hire'&&value){generateRoles();renderRoles()}if(k==='certDate'&&value){st.cert='yes';all('[data-key="cert"]').forEach(x=>x.value='yes')}if(k==='cert'&&value==='no'){st.certDate='';all('[data-key="certDate"]').forEach(x=>{x.value='';x.setCustomValidity('');x.classList.remove('bad')})}if(k==='seoulHire')renderRoles();all('[data-key="'+k+'"]').filter(x=>x!==el).forEach(x=>x.value=value);save();render()}else if(el.dataset.list){let row=st[el.dataset.list]?.[+el.dataset.index];if(row){row[el.dataset.field]=value;if(el.dataset.list==='leaves'&&el.dataset.field==='type'){row.rate=LEAVE_TYPES[value]?.[1]??0;save();renderLeaves();decorateDates();renderRoles();render();return}if(el.dataset.list==='roles'&&['bo','dam','plan'].includes(el.dataset.field))fixOverlaps(row);syncDisabledDates();save();render()}}else if(el.dataset.rating){st.ratings[el.dataset.rating]=value;save();render()}}
document.addEventListener('input',e=>handleInput(e.target));
document.addEventListener('change',e=>{const el=e.target;if(el.dataset.reviewed!==undefined){st.roles[+el.dataset.reviewed].reviewed=el.checked;save();renderRoles();render();return}if(el.dataset.list==='roles')renderRoles();if(el.dataset.list==='leaves'&&['start','end','ongoing'].includes(el.dataset.field)){renderRoles();syncDisabledDates()}});
document.addEventListener('click',e=>{const btn=e.target.closest('button');if(!btn)return;if(btn.hasAttribute('data-finish')||btn.id==='header-cta'&&location.hash==='#profile'){finishProfile();return}if(btn.dataset.stepNav){let n=+btn.dataset.stepNav;for(let k=1;k<n;k++)if(!validateStep(k))return;showStep(n);return}if(btn.dataset.tab||btn.dataset.go){navigate(btn.dataset.tab||btn.dataset.go,false,btn.dataset.step);return}if(btn.dataset.jump){$(btn.dataset.jump)?.scrollIntoView({behavior:'smooth',block:'start'});return}if(btn.dataset.role){const r=st.roles[+btn.dataset.roleIdx];if(r){let k=btn.dataset.role;r[k]=num(r[k])?0:roleMonthDefaults(r);fixOverlaps(r);r.reviewed=false;save();renderRoles();render()}return}if(btn.dataset.add){let k=btn.dataset.add;if(k==='prior')st.prior.push({start:'',end:'',type:'military'});if(k==='leaves')st.leaves.push({start:'',end:'',type:'childcare',rate:100,ongoing:'no'});if(k==='awards')st.awards.push({year:schoolYear(today()),scope:'regional',rank:1,team:1});save();renderAll();let el=document.querySelector('[data-list="'+k+'"][data-index="'+(st[k].length-1)+'"]');if(el){el.focus();el.scrollIntoView({block:'center',behavior:'smooth'})}return}if(btn.dataset.remove){let k=btn.dataset.remove,i=+btn.dataset.index;if(k==='roles'&&num(st.roles[i]?.bo)+num(st.roles[i]?.dam)+num(st.roles[i]?.plan)>0&&!confirm('이 학기의 등록 업무를 삭제할까요?'))return;st[k].splice(i,1);save();renderAll();toast('기록을 삭제했습니다.')}});
for(const rule of LONG_LEAVE_RULES){$('lr-done-'+rule.id).onchange=e=>{st['lrDone'+rule.id]=e.target.checked?'yes':'no';save();render();toast(e.target.checked?'해당 구간 사용 완료로 기록했습니다.':'사용 완료 표시를 해제했습니다.')}};
$('profile-next').onclick=()=>{if(profileStep===3){finishProfile();return}if(validateStep(profileStep))showStep(profileStep+1)};
$('profile-prev').onclick=()=>showStep(profileStep-1);
$('generate-years').onclick=()=>{if(generateRoles()){save();renderRoles();render();toast('누락 학기를 생성했습니다.')}};
$('add-term').onclick=()=>{let [y,sem]=$('manual-term').value.split('-').map(Number);if(validTerms().some(r=>r.year===y&&r.sem===sem)&&!st.roles.some(r=>+r.year===y&&+r.sem===sem)){st.roles.push(makeRole(y,sem));captureRoleOpen();openedYears?.add(String(y));save();renderRoles();render();toast(y+'학년도 '+sem+'학기 추가')}};
for(let id of ['batch-start','batch-end','batch-role','batch-term','batch-action'])$(id).onchange=()=>{if(+$('batch-start').value>+$('batch-end').value){if(id==='batch-start')$('batch-end').value=$('batch-start').value;else $('batch-start').value=$('batch-end').value}batchPreview()};
$('batch-all').onclick=()=>{let ys=validTerms().map(r=>r.year);if(ys.length){$('batch-start').value=Math.min(...ys);$('batch-end').value=Math.max(...ys);batchPreview()}};
$('batch-apply').onclick=()=>{let rows=batchRecords(),keys=new Set(rows.map(termKey)),k=$('batch-role').value,clear=$('batch-action').value==='clear';if(!rows.length)return;if(clear&&!confirm(rows.length+'개 학기의 해당 업무 기록을 해제할까요?'))return;generateRoles();for(let r of st.roles)if(keys.has(termKey(r))){if(clear&&num(r[k])){r[k]=0;fixOverlaps(r);r.reviewed=false}else if(!clear&&!num(r[k])){r[k]=roleMonthDefaults(r);fixOverlaps(r);r.reviewed=false}}save();renderRoles();render();toast(rows.length+'개 학기 '+(clear?'해제':'등록')+' 완료')};
$('role-filter').onchange=()=>{captureRoleOpen();roleFilter=$('role-filter').value;renderRoles()};
$('role-expand').onclick=()=>{let a=all('#roles .role-year'),next=a.some(x=>!x.open);a.forEach(x=>x.open=next);put('role-expand',next?'전체 접기':'전체 펼치기')};

$('reset').onclick=()=>{if(confirm('이 브라우저에서 저장한 모든 경력 정보를 삭제할까요?')){st=defaultState();demoBase=null;openedYears=null;openedTerms.clear();profileStep=1;save();renderAll();navigate('overview')}};
// Five fictional profiles, kept relative to the school year so their career stages stay useful.
const DEMO_PROFILES=[
  {name:'수업과 담임에 집중하는 교사',age:40,years:14,step:24,headYears:2,damYears:7,military:18,degreePromo:'0',degreeJang:'0',credits:20,violence:2},
  {name:'육아휴직 후 복직한 중견 교사',age:45,years:18,step:27,headYears:3,damYears:8,childcare:true,degreePromo:'1.5',degreeJang:'1',credits:30,violence:4},
  {name:'교육전문직을 준비하는 교사',age:49,years:23,step:33,headYears:7,damYears:10,military:21,degreePromo:'1.5',degreeJang:'1',credits:50,violence:6,attempts:2},
  {name:'승진을 준비하는 경력 교사',age:54,years:28,step:37,headYears:12,damYears:12,degreePromo:'3',degreeJang:'2',credits:50,violence:10},
  {name:'정년을 앞두고 다음을 준비하는 교사',age:58,years:32,step:40,headYears:8,damYears:18,military:24,degreePromo:'1.5',degreeJang:'1',credits:40,violence:8}
];
function nextDemoIndex(){
  if(!demoQueue.length){
    demoQueue=DEMO_PROFILES.map((_,i)=>i);
    for(let i=demoQueue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[demoQueue[i],demoQueue[j]]=[demoQueue[j],demoQueue[i]]}
    if(demoQueue[0]===demoIndex)[demoQueue[0],demoQueue[1]]=[demoQueue[1],demoQueue[0]];
  }
  return demoQueue.shift();
}
function buildDemo(index,now=today()){
  const p=DEMO_PROFILES[index],y=schoolYear(now),h=y-p.years;
  const d={...defaultState(),birth:iso(utc(y-p.age,5,16)),hire:iso(utc(h,3)),seoulHire:iso(utc(h,3)),certDate:iso(utc(h+4,8,20)),step:p.step,military:p.military||0,degreePromo:p.degreePromo,degreeJang:p.degreeJang,qualScore:91+index,trainingCount:3,trainingScore:94+index,cert:'yes',assignment:'yes',clearance:'yes',credits:p.credits,violence:p.violence,eduBonus:12+index*12,moe:index>=2?12:0,attempts:p.attempts||0,jangAt:iso(utc(y,9)),ratings:Object.fromEntries([97,99,96,98,97].map((v,i)=>[y-i,v])),demo:true};
  if(p.childcare)d.leaves=[{type:'childcare',start:iso(utc(h+6,3)),end:iso(endMonth(h+7,2)),rate:100,ongoing:'no'}];
  return d;
}
function resetDemoView(){
  openedYears=null;openedTerms.clear();roleFilter='all';profileStep=1;
  $('roles').innerHTML='';
  renderAll();navigate('overview');
}
function showDemo(index){
  demoIndex=index;st=buildDemo(index);generateRoles();
  const p=DEMO_PROFILES[index],y=schoolYear(today());
  for(const r of st.roles){
    // Populate plausible completed and current terms, respecting leave and hire dates.
    const available=roleMonthDefaults(r);
    if(r.year>=y-p.headYears&&p.headYears>0)r.bo=available;
    else if(r.year>=y-p.headYears-p.damYears)r.dam=available;
    r.reviewed=true;fixOverlaps(r);
  }
  resetDemoView();
  toast('예시 체험 · '+p.name);
}
$('demo').onclick=()=>{
  if(!st.demo)demoBase=st;
  showDemo(nextDemoIndex());
};
$('demo-exit').onclick=()=>{
  if(!st.demo)return;
  st=demoBase??defaultState();demoBase=null;
  resetDemoView();toast('내 기록으로 돌아왔습니다.');
};
$('export').onclick=()=>{let url=URL.createObjectURL(new Blob([JSON.stringify(st,null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download=(st.demo?'example-teacher-career-':'seoul-teacher-career-')+iso(today())+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('import').onclick=()=>$('import-file').click();$('import-file').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{if(f.size>1000000)throw Error('파일 크기 초과');let obj=JSON.parse(await f.text());if(!obj||typeof obj!=='object'||!('hire'in obj)||!('birth'in obj))throw Error('백업 형식 오류');if(confirm('현재 기록을 백업 파일로 교체할까요?')){st=normalize(obj);st.demo=false;demoBase=null;openedYears=null;openedTerms.clear();save();renderAll();navigate('profile',false,1);toast('백업을 불러왔습니다.')}}catch(err){alert('백업을 불러올 수 없습니다: '+err.message)}e.target.value=''};
$('print').onclick=()=>window.print();$('earliest').onclick=()=>{const d=readDates(),w=mtWindow(d,retire(d.birth));if(!w){alert('정년과 임용일을 확인하세요.');return}const next=Math.max(w.first,nextTermEnd(d.now));if(next>w.last){alert('현재 시점 이후 기본 요건을 충족하는 학기말이 없습니다.');return}st.mtAt=iso(next);save();renderAll()};
let docCandidates=[];
function docLabel(c){return c.kind==='field'?c.label:c.kind==='prior'?'임용 전 경력':c.kind==='leave'?'재직 중 휴직·파견':'학기별 담당 업무'}
function docInputs(c,i){
  const attr=k=>' data-doc-field="'+k+'" data-doc-i="'+i+'" ';
  const inp=(k,label,val,more='')=>'<label>'+esc(label)+'<input '+attr(k)+' value="'+esc(val??'')+'" '+more+'></label>';
  const sel=(k,label,opts,val)=>'<label>'+esc(label)+'<select '+attr(k)+'>'+opts.map(([v,l])=>'<option value="'+esc(v)+'" '+(v===val?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';
  const dateAttr='class="date-text" inputmode="numeric" maxlength="10" placeholder="YYYY-MM-DD"';
  if(c.kind==='field')return inp('value',c.label,c.value,c.key==='step'?'type="number" min="1" max="40"':dateAttr);
  if(c.kind==='role')return sel('year','학년도',yearOptions(c.year).map(([k,v])=>[String(k),v]),String(c.year))+sel('sem','학기',[['1','1학기'],['2','2학기']],String(c.sem))+sel('type','업무',[['bo','보직'],['dam','담임'],['plan','기획']],c.type)+inp('value','수행개월',c.value,'type="number" min="0" max="6"');
  return sel('kind','경력 구분',[['prior','임용 전 경력'],['leave','재직 중 휴직·파견']],c.kind)+sel('type','유형',Object.entries(c.kind==='prior'?PRIOR_TYPES:LEAVE_TYPES).map(([k,v])=>[k,v[0]]),c.type)+inp('start','시작일',c.start,dateAttr)+inp('end','종료일 (포함)',c.end,dateAttr)+(c.kind==='leave'?sel('ongoing','종료 상태',[['no','종료'],['yes','현재 진행 중']],c.ongoing||'no'):'');
}
function renderDoc(){ $('doc-preview').hidden=!docCandidates.length;$('doc-candidates').innerHTML=docCandidates.map((c,i)=>'<div class="doc-item"><label class="doc-check"><input type="checkbox" data-doc-select="'+i+'" '+(c.checked?'checked':'')+'><b>'+esc(docLabel(c))+'</b></label><div class="doc-fields">'+docInputs(c,i)+'</div><small>'+ (c.conflict?'기존 입력값과 다릅니다. 확인 후 선택해 주세요.':c.checked?'추출됨 · 날짜와 항목을 확인하세요.':'직접 확인이 필요한 항목')+'</small></div>').join('');decorateDates();}
function analyzeDoc(text){if(!text.trim()){put('doc-status','텍스트를 찾지 못했습니다. 스캔 PDF나 이미지라면 나이스에서 텍스트 PDF·Excel을 내려받거나 직접 입력하세요.');docCandidates=[];renderDoc();return}docCandidates=window.TeacherDoc.extract(text,st.hire);for(let c of docCandidates){delete c.source;delete c._key;if(c.kind==='field'&&st[c.key]&&String(st[c.key])!==String(c.value)){c.checked=false;c.conflict=true}}renderDoc();put('doc-status',docCandidates.length?'자동 추출 '+docCandidates.length+'건 · 확인 후 선택 항목을 적용하세요.':'경력 항목을 찾지 못했습니다. 문서 형식이 다를 수 있으니 기본 정보에서 직접 입력하거나 경력 부분을 복사해 붙여넣으세요.');}
$('doc-pick').onclick=()=>$('doc-file').click();
$('doc-file').onchange=async e=>{let files=[...e.target.files];if(!files.length)return;docCandidates=[];renderDoc();$('doc-pick').disabled=true;put('doc-status','기기에서 문서 '+files.length+'개를 분석하는 중…');let texts=[],errors=[];try{for(let f of files){try{let t=await window.TeacherDoc.readFile(f);if(t.trim())texts.push(t);else errors.push(f.name+': 텍스트 없음')}catch(err){errors.push(f.name+': '+err.message)}}analyzeDoc(texts.join('\n'));if(errors.length)put('doc-status',$('doc-status').textContent+' · 읽지 못한 문서 '+errors.length+'개: '+errors.join('; '));}finally{$('doc-pick').disabled=false;e.target.value=''}};
$('doc-parse').onclick=()=>analyzeDoc($('doc-paste').value);
$('doc-clear').onclick=()=>{docCandidates=[];renderDoc();$('doc-paste').value='';put('doc-status','선택 취소됨. 원본과 미적용 정보는 저장하지 않습니다.')};
document.addEventListener('change',e=>{const el=e.target;if(el.dataset.docSelect!==undefined){docCandidates[+el.dataset.docSelect].checked=el.checked;return}if(el.dataset.docI===undefined)return;const c=docCandidates[+el.dataset.docI],k=el.dataset.docField;let v=el.classList.contains('date-text')?parseDateInput(el):el.value;if(v===null)return;c[k]=v;if(k==='kind'){if(c.kind==='prior'&&!PRIOR_TYPES[c.type])c.type='military';if(c.kind==='leave'&&!LEAVE_TYPES[c.type])c.type='other';renderDoc()}});
$('doc-apply').onclick=()=>{let invalid=all('[data-doc-i]').find(el=>docCandidates[+el.dataset.docI]?.checked&&(!el.validity.valid||el.classList.contains('date-text')&&el.value&&parseDateInput(el,true)===null));if(invalid){invalid.focus();put('doc-status','선택한 항목의 입력 형식을 확인해 주세요.');return}let selected=docCandidates.filter(c=>c.checked),count=0,errors=[];if(!selected.length){put('doc-status','적용할 항목을 선택하세요.');return}let nextHire=selected.find(c=>c.kind==='field'&&c.key==='hire')?.value||st.hire;for(let c of selected.filter(c=>c.kind==='field')){if(c.key==='step'?!(+c.value>=1&&+c.value<=40):date(c.value)==null){errors.push(c.label);continue}st[c.key]=c.value;if(c.key==='certDate')st.cert='yes';count++}generateRoles();for(let c of selected.filter(c=>c.kind!=='field')){if(c.kind==='role'){if(+c.year<1960||+c.year>2200||![1,2].includes(+c.sem)||!['bo','dam','plan'].includes(c.type)||!has(c.value)||+c.value<0||+c.value>6||date(nextHire)==null){errors.push('학기 업무');continue}let r=st.roles.find(r=>+r.year===+c.year&&+r.sem===+c.sem);if(!r){errors.push(c.year+'학년도 '+c.sem+'학기 (재직 범위 확인)');continue}r[c.type]=clamp(+c.value,0,roleMonthDefaults(r));fixOverlaps(r);count++;continue}let a=date(c.start),b=date(c.end),hire=date(nextHire);if(a==null||hire==null||c.kind==='prior'&&(b==null||b<a||b>=hire||!PRIOR_TYPES[c.type])||c.kind==='leave'&&(a<hire||c.ongoing!=='yes'&&(b==null||b<a)||!LEAVE_TYPES[c.type])){errors.push(docLabel(c)+' 기간');continue}let arr=c.kind==='prior'?st.prior:st.leaves;if(arr.some(r=>r.type===c.type&&r.start===c.start&&r.end===c.end))continue;let row={type:c.type,start:c.start,end:c.end||''};if(c.kind==='leave'){row.rate=LEAVE_TYPES[c.type][1];row.ongoing=c.ongoing||'no'}arr.push(row);count++}save();renderAll();docCandidates=[];renderDoc();$('doc-paste').value='';put('doc-status',count+'건을 적용했습니다.'+(errors.length?' '+errors.length+'건은 날짜·재직 범위 오류로 미적용: '+errors.join(', ')+'. 직접 등록해 주세요.':' 자동 계산 결과를 아래에서 확인해 주세요.'))};

if(st.hire&&!st.roles.length)generateRoles();window.addEventListener('popstate',()=>navigate(location.hash.slice(1),true));window.addEventListener('hashchange',()=>navigate(location.hash.slice(1),true));initClockMotion();renderAll();navigate(location.hash.slice(1),true);
})();
