/* ============================================================
   여기부터는 휴대폰이 움직이게 하는 코드(화면의동작) (내용을 바꿀 땐 손대지 않아도 돼요)
   ============================================================ */
/* 처음 HTML을 기억해 뒀다가 '다시 하기' 때 그대로 되돌림*/
let TEMPLATE=null;const TIMERS=[];
window.RESTART=function(){TIMERS.forEach(id=>{clearTimeout(id);clearInterval(id)});TIMERS.length=0;document.getElementById('root').innerHTML=TEMPLATE;APP()};
addEventListener('DOMContentLoaded',()=>{TEMPLATE=document.getElementById('root').innerHTML;APP()});
function APP(){
/* 이 안에서 쓰는 타이머는 전부 기록해 뒀다가, 다시 하기 때 한 번에 멈춰요 */
const setTimeout=(f,ms)=>{const id=window.setTimeout(f,ms);TIMERS.push(id);return id};
const setInterval=(f,ms)=>{const id=window.setInterval(f,ms);TIMERS.push(id);return id};
const $=(s,r=document)=>r.querySelector(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const rand=(a,b)=>a+Math.random()*(b-a);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 내용 복사본 — {이름} 자리에 입력한 이름을 넣어요 */
const D=JSON.parse(JSON.stringify(DATA)), B=D.basic, SC=D.script;
function fillName(name){const walk=o=>{for(const k in o){if(typeof o[k]==='string')o[k]=o[k].split('{이름}').join(name);else if(o[k]&&typeof o[k]==='object')walk(o[k])}};walk(D)}
const img=k=>(window.IMG&&IMG[k])||'';
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 시계 ---------- */
const T0=Date.now(); const [H0,M0]=B.time.split(':').map(Number);
const nowMin=()=>H0*60+M0+Math.floor((Date.now()-T0)/60000);
const hm=m=>{m=((m%1440)+1440)%1440;return [Math.floor(m/60),m%60]};
const clock=()=>{const [h,m]=hm(nowMin());return h+':'+String(m).padStart(2,'0')};
const now24=()=>{const [h,m]=hm(nowMin());return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')};
const ampm=t=>{if(!t||!/^\d{1,2}:\d{2}$/.test(t))return t||'';const [h,m]=t.split(':').map(Number);return (h<12?'오전 ':'오후 ')+((h%12)||12)+':'+String(m).padStart(2,'0')};

/* ---------- 내용 읽기 ---------- */
function parseThread(t){
  const msgs=[];let d='';
  for(const raw of t.messages){const line=raw.trim();if(!line)continue;
    if(line[0]==='#'){d=line.slice(1).trim();msgs.push({date:d});continue}
    const k=line.indexOf('|');let time=k>=0?line.slice(0,k).trim():'';let body=k>=0?line.slice(k+1).trim():line;
    const m={t:time,d};
    const r=body.match(/\(반응:\s*([^)]+)\)\s*$/);if(r){m.react=r[1].trim();body=body.slice(0,r.index).trim()}
    if(body.startsWith('나:')){m.me=true;body=body.slice(2).trim()}
    else if(t.group){const c=body.indexOf(':');if(c>0&&c<14){m.from=body.slice(0,c).trim();body=body.slice(c+1).trim()}}
    if(body==='(전송 취소)'||body==='(삭제된 메시지)')m.unsent=true;
    m.text=body;msgs.push(m)}
  return {id:t.id,name:t.name,sms:!!t.sms,group:!!t.group,members:t.members||0,unread:t.unread||0,msgs};
}
const S={screen:'off',booted:false,unlockedOnce:false,flooding:false,app:null,view:null,cur:null,
  threads:D.threads.map(parseThread),notis:[],typing:{},choice:null,editing:false,sel:new Set(),
  missedUnseen:0,sunny:false,call:null,scale:1,fails:0,pin:'',pending:null,
  notes:D.notes.map(n=>({...n})),naverRecent:[...D.naverRecent],cal:{y:D.calendar.year,m:D.calendar.month,sel:D.calendar.today},
  sc:{},choices:{},zombie:false,flags:{w_clicked:false,w_pay:false,w_sent:false,w_replied:0,p_clicked:false,f_ignored:false,f_steps:0,f_sent:false,f_parcels:0,threatRings:0,spamClicks:0,spamAnswered:0,threatAnswered:false,reported:0,lost:0,spamCount:0,callCount:0}};
S.calls=D.calls.map(l=>{const [name,type,when,x]=l.split('|').map(s=>s.trim());const count=type==='부재중'?(parseInt(x)||1):1;
  return {name,type,when,dur:type==='부재중'?'':x,count,isNew:type==='부재중'&&/^오늘/.test(when)}});
S.missedUnseen=S.calls.filter(c=>c.isNew).reduce((a,c)=>a+c.count,0);
const thr=id=>S.threads.find(t=>t.id===id);
function ensureThread(id,name,sms){let t=thr(id);if(!t){const tpl=D.threads.find(x=>x.id===id)||{id,name:name||id,sms:!!sms,messages:[]};
  t=parseThread({...tpl,messages:[],unread:0});S.threads.unshift(t)}return t}

/* ---------- 아이콘 ---------- */
const PH='<path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25c1.1.37 2.3.57 3.6.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z" fill="currentColor"/>';
const ic={
  phone:(s=20,c='#fff')=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="color:${c}">${PH}</svg>`,
  end:(s=34)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="color:#fff;transform:rotate(135deg)">${PH}</svg>`,
  back:(c='currentColor')=>`<svg width="13" height="21" viewBox="0 0 13 21"><path d="M11 2L3 10.5 11 19" stroke="${c}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  trash:`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>`,
  compose:`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-6"/><path d="M17.5 3.5l3 3L12 15l-4 1 1-4z"/></svg>`,
  search:(c='#8a8a8e')=>`<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.6-4.6"/></svg>`,
  up:`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>`,
  out:`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M7 17L17 7M9 7h8v8"/></svg>`,
  info:`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#007aff" stroke-width="1.6"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.5" stroke-linecap="round" stroke-width="2"/></svg>`,
  clock:`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#b0b0b4" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2" stroke-linecap="round"/></svg>`,
  person:`<svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="8.5" r="4.2"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/></svg>`
};
const bubbleIc=(c='#fff')=>`<svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 3.5C6.8 3.5 2.8 7 2.8 11.3c0 2.5 1.4 4.7 3.6 6.1-.2 1.4-.9 2.7-1.9 3.6 2.1-.1 3.9-.9 5.1-2 .8.2 1.6.3 2.4.3 5.2 0 9.2-3.5 9.2-7.9S17.2 3.5 12 3.5z" fill="${c}"/></svg>`;
const dayName=(B.date.match(/(\S)요일/)||[])[1]||'화';const dayNum=(B.date.match(/(\d+)일/)||[])[1]||'24';
const APPICON={
  map:`<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fff"/><path d="M0 42L22 31l16 8 22-10v31H0z" fill="#dff3e6"/><path d="M6 60C18 44 34 46 50 0" stroke="#d5dbe0" stroke-width="5" fill="none"/><path d="M30 11c-7 0-12.5 5.2-12.5 11.8 0 8.8 12.5 22 12.5 22s12.5-13.2 12.5-22C42.5 16.2 37 11 30 11z" fill="#03c75a"/><circle cx="30" cy="22.8" r="4.8" fill="#fff"/></svg>`,
  naver:`<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#03c75a"/><circle cx="27" cy="27" r="11" stroke="#fff" stroke-width="5" fill="none"/><path d="M35 35l9 9" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/></svg>`,
  notes:`<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fff"/><rect width="60" height="17" fill="#ffcf3f"/><g stroke="#e3e3e6" stroke-width="1.6"><path d="M6 27h48M6 36h48M6 45h48M6 54h48"/></g><path d="M8 11h44" stroke="#f5b400" stroke-width="2" stroke-dasharray="1 4" stroke-linecap="round"/></svg>`,
  weather:`<svg viewBox="0 0 60 60"><defs><linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d8be6"/><stop offset="1" stop-color="#8ec5f5"/></linearGradient></defs><rect width="60" height="60" fill="url(#gw)"/><circle cx="23" cy="23" r="10" fill="#ffd34d"/><path d="M20 44h22a8 8 0 000-16 11 11 0 00-20.5 2.5A7 7 0 0020 44z" fill="#fff"/></svg>`,
  phone:`<svg viewBox="0 0 60 60"><defs><linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ae36b"/><stop offset="1" stop-color="#22c03a"/></linearGradient></defs><rect width="60" height="60" fill="url(#gp)"/><g transform="translate(13 13) scale(1.42)" style="color:#fff">${PH}</g></svg>`,
  messages:`<svg viewBox="0 0 60 60"><defs><linearGradient id="gm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ae36b"/><stop offset="1" stop-color="#22c03a"/></linearGradient></defs><rect width="60" height="60" fill="url(#gm)"/><path d="M30 12c-11 0-19.5 7.2-19.5 16.2 0 5.2 2.9 9.8 7.5 12.8-.4 2.8-1.9 5.4-4 7.2 4.4-.1 8.1-1.9 10.6-4.2 1.7.4 3.5.6 5.4.6 11 0 19.5-7.2 19.5-16.3S41 12 30 12z" fill="#fff"/></svg>`,
  photos:`<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fff"/><rect x="9" y="12" width="42" height="36" rx="7" fill="#e9f2ff"/><circle cx="38" cy="23" r="5" fill="#ffb627"/><path d="M9 41l12-13 10 10 6-6 14 13v3a7 7 0 01-7 7H16a7 7 0 01-7-7z" fill="#4caf7a"/><path d="M29 36l8-8 14 14v-1" fill="#2f8f5f"/></svg>`,
  cal:`<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fff"/><text x="30" y="17" text-anchor="middle" font-size="10" font-weight="700" fill="#ff3b30" font-family="Noto Sans KR,sans-serif">${dayName}요일</text><text x="30" y="47" text-anchor="middle" font-size="31" font-weight="300" fill="#111" font-family="Noto Sans KR,sans-serif">${dayNum}</text></svg>`
};
const APPS={map:'지도',naver:'네이버',notes:'메모',weather:'날씨',phone:'전화',messages:'메시지',photos:'사진',cal:'캘린더'};
function wxSVG(cls){return `<svg class="wxi ${cls||''}" viewBox="0 0 60 46"><g class="sun"><circle cx="30" cy="22" r="10" fill="#ffd34d"/><g stroke="#ffd34d" stroke-width="3" stroke-linecap="round">${[0,45,90,135,180,225,270,315].map(a=>{const r=a*Math.PI/180;return `<line x1="${30+Math.cos(r)*14}" y1="${22+Math.sin(r)*14}" x2="${30+Math.cos(r)*18}" y2="${22+Math.sin(r)*18}"/>`}).join('')}</g></g><g class="cl"><path d="M14 38h26a9 9 0 000-18 12 12 0 00-23 3 7.6 7.6 0 00-3 15z" fill="#f4f6f9"/></g><g class="cl cl2"><path d="M34 30h16a6 6 0 000-12 8 8 0 00-15 2 5 5 0 00-1 10z" fill="#dfe4ea"/></g></svg>`}
const W=()=>S.sunny?D.weather.after:D.weather.before;

/* ---------- 공통 화면 도구 ---------- */
const scr=$('#screen'), dev=$('#device');
function layer(id,on){$('#'+id).classList.toggle('on',!!on)}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),1800)}
function chrome(){
  const s=S.screen, inApp=s==='app'&&!S.call;
  const darkApp=inApp&&!['weather'].includes(S.app)&&!S.viewer;
  $('#sbar').classList.toggle('on',['lock','pass','home','app'].includes(s));
  $('#sbar').classList.toggle('dark',darkApp);
  $('#hbar').classList.toggle('on',['lock','home','app'].includes(s));
  $('#hbar').classList.toggle('dark',darkApp);
  $('#wall').classList.toggle('on',['lock','home','pass'].includes(s));
  const ob=$('#offBtn');ob.classList.toggle('on',['lock','pass','home','app'].includes(s));
  ob.disabled=S.flooding||!!S.call||S.zombie;
  const g={off:S.booted?'화면을 눌러 다시 켜요':'휴대폰 화면을 눌러 전원을 켜 보세요',boot:'',
    lock:S.flooding?'알림이 오고 있어요…':'화면을 눌러 잠금을 풀어요',pass:'암호 4자리를 눌러요 (키보드 숫자도 돼요)',
    home:S.sc.hack?'뭔가 이상해요… 문자와 전화를 확인해 보세요':'메시지 앱에 온 문자를 확인해 보세요 · 홈은 맨 아래 막대',app:S.sc.hack?'뭔가 이상해요… 문자와 전화를 확인해 보세요':'화면 맨 아래 막대를 누르면 홈으로 가요'}[s]||'';
  $('#guide').textContent=S.zombie?'폰이 혼자 움직이고 있어요… 아무것도 누를 수 없어요':S.call?(S.call.mode==='incoming'?'전화가 와요! 받을까요, 거절할까요?':'화면을 누르면 다음 대사가 나와요'):g;
}
function sbIcons(){return `<svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx=".8"/><rect x="5" y="5.5" width="3" height="6.5" rx=".8"/><rect x="10" y="3" width="3" height="9" rx=".8"/><rect x="15" y="0" width="3" height="12" rx=".8"/></svg>
<svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor"><path d="M8 2.2c2.4 0 4.6.9 6.2 2.5l1.2-1.2C13.4 1.5 10.8.5 8 .5S2.6 1.5.6 3.5l1.2 1.2C3.4 3.1 5.6 2.2 8 2.2zm0 3.3c1.5 0 2.9.6 3.9 1.6l1.2-1.2C11.8 4.6 10 3.8 8 3.8S4.2 4.6 2.9 5.9l1.2 1.2c1-1 2.4-1.6 3.9-1.6zm0 3.3c.6 0 1.2.2 1.6.6L8 11.5 6.4 9.4c.4-.4 1-.6 1.6-.6z"/></svg>
<div class="bat"><i style="width:${Math.max(2,20*B.battery/100)}px;${B.battery>20?'background:currentColor':''}"></i></div>`}
function tick(){$('#sbTime').textContent=clock();const lt=$('#lockTime');if(lt)lt.textContent=clock();const wt=$('#wTime');if(wt)wt.textContent=clock()}
setInterval(tick,5000);

function buzz(ms,amp){dev.style.setProperty('--amp',(amp||.4)+'px');dev.classList.add('buzz');clearTimeout(dev._b);if(ms)dev._b=setTimeout(()=>dev.classList.remove('buzz'),ms)}
function unbuzz(){dev.classList.remove('buzz')}

/* ---------- 알림 ---------- */
const unreadTotal=()=>S.threads.reduce((a,t)=>a+t.unread,0);
const missedFor=n=>S.calls.filter(c=>c.isNew&&c.name===n).reduce((a,c)=>a+c.count,0);
function updateBadges(){
  const set=(id,n)=>{const e=document.getElementById(id);if(!e)return;e.innerHTML=n>0?`<div class="badge">${n}</div>`:''};
  set('bdg-messages',unreadTotal());set('bdg-phone',S.missedUnseen);
}
function notiCard(n,extra){
  const icon=n.kind==='cal'?`<div class="nic" style="background:#fff;color:#ff3b30;font-size:9px;font-weight:700;flex-direction:column;line-height:1"><span>${dayName}</span><b style="color:#111;font-size:16px;font-weight:400">${dayNum}</b></div>`:n.kind==='call'?`<div class="nic" style="background:linear-gradient(#6ae36b,#22c03a)">${ic.phone(19)}</div>`:`<div class="nic" style="background:linear-gradient(#6ae36b,#22c03a)">${bubbleIc()}</div>`;
  return `<div class="ncard">${icon}<div class="nb"><div class="nt"><b>${esc(n.title||n.from)}</b><span>${esc(n.timeLabel||ampm(n.time))}</span></div><div class="nx">${esc(n.text)}</div>${extra||''}</div></div>`;
}
function groups(){
  const g=new Map();S.notis.forEach((n,i)=>{const k=n.kind+':'+n.from;if(!g.has(k))g.set(k,{k,items:[]});g.get(k).items.push({...n,i})});
  return [...g.values()].map(x=>{const last=x.items[x.items.length-1];return {...x,last,order:last.i}}).sort((a,b)=>b.order-a.order);
}
function renderLockList(expand,anim){
  const gs=groups(),show=expand?gs:gs.slice(0,3),hidden=gs.slice(show.length);
  let h='';
  show.forEach((g,ix)=>{const n={...g.last};
    if(g.k.startsWith('call')){const c=missedFor(n.from)||g.items.length;n.text=`부재중 전화 ${c}건`}
    const more=g.items.length>1?`<div style="font-size:12.5px;color:#6b6b70;margin-top:3px">+${g.items.length-1}개의 알림</div>`:'';
    h+=`<div class="${g.items.length>1?'stack':''} ${anim?'rise':''}" style="${anim?`animation-delay:${ix*.18}s`:''};${g.items.length>1?'':'margin-bottom:8px'}" data-open="${g.k}">${notiCard(n,more).replace('class="ncard"','class="ncard" style="transform:none;opacity:1"')}</div>`});
  const hiddenN=hidden.reduce((a,g)=>a+g.items.length,0);
  if(hiddenN)h+=`<button class="more ${anim?'rise':''}" style="${anim?'animation-delay:.6s':''}" data-more="1">알림 ${hiddenN}개 더 보기</button>`;
  $('#lnList').innerHTML=h;
  $('#lnWrap').style.overflowY=expand?'auto':'hidden';
}
function addNoti(n){S.notis.push(n)}
function removeNotis(f){S.notis=S.notis.filter(n=>!f(n))}
function banner(n,onTap){
  const b=$('#banner');
  b.innerHTML=`<div class="nic" style="background:linear-gradient(#6ae36b,#22c03a)">${n.kind==='call'?ic.phone(19):bubbleIc()}</div><div class="nb"><div class="nt"><b>${esc(n.from)}</b><span>지금</span></div><div class="nx">${esc(n.text)}</div></div>`;
  b.onclick=()=>{b.classList.remove('on');onTap&&onTap()};
  b.classList.remove('on');void b.offsetWidth;b.classList.add('on');
  clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('on'),3200);
}

/* ---------- 메시지 추가 (연출의 핵심) ---------- */
function addMsg(tid,m){
  const t=ensureThread(tid);

  const today=B.date;
  let lastDate='';

  for(let i=t.msgs.length-1;i>=0;i--)
    {if(t.msgs[i].date)
      {lastDate=t.msgs[i].date;break}}

  if(lastDate!==today)t.msgs.push({date:today}); //마지막 날짜가 오늘이 아니면 "오늘날짜가 나오게" 구분선을 띄움

  m.t=m.t||now24();
  m.d=today;t.msgs.push(m);

  S.threads.splice(S.threads.indexOf(t),1);
  S.threads.unshift(t);

  //여기서부터 알람뜨기
  const viewing=
  S.screen==='app'&&S.app==='messages'&&S.view==='chat'&&S.cur===tid&&!S.call;

  if(!m.me&&!viewing){
    t.unread++; // 안 읽었기 때문에 파란 점 띄우는거
    
    const n={kind:'msg',thread:tid,from:t.name,text:m.loc?'위치를 공유함':m.text,time:m.t};addNoti(n);
    if(S.screen==='lock'&&!S.flooding)renderLockList(false,false);
    else if(['home','app'].includes(S.screen))banner(n,()=>openThreadFromAnywhere(tid));
  }
  if(viewing)renderMsgs(t,t.msgs.length-1);
  else if(S.view==='msgList'&&S.screen==='app')MSG.list(null);
  updateBadges();
  return t.msgs.length-1;
}
async function typed(tid,text,min=350,max=700){
  S.typing[tid]=true;refreshChat(tid);
  await sleep(rand(min,max));S.typing[tid]=false;addMsg(tid,{text});
}
async function seq(tid,arr){for(const x of arr){await typed(tid,x)}}
function refreshChat(tid){if(S.screen==='app'&&S.view==='chat'&&S.cur===tid){renderMsgs(thr(tid))}}

/* ---------- 켜기 · 부팅 · 잠금 ---------- */
$('#off').addEventListener('click',()=>{
  if(S.screen!=='off')return;
  if(!S.booted){S.booted=true;S.screen='boot';layer('off',0);layer('boot',1);chrome();
    setTimeout(()=>{layer('boot',0);showLock(true)},2000)}
  else{layer('off',0);showLock(false)}
});
function showLock(flood){
  S.screen='lock';layer('lock',1);layer('home',0);layer('app',0);layer('pass',0);
  const L=$('#lock');L.classList.remove('opened');
  L.innerHTML=`<svg id="lockIcon" viewBox="0 0 32 42"><path id="shackle" d="M8 18v-6a8 8 0 0116 0v6" stroke="#fff" stroke-width="3.4" fill="none"/><rect x="3" y="18" width="26" height="21" rx="5" fill="#fff"/></svg>
  <div id="lockDate">${esc(B.date)}</div><div id="lockTime">${clock()}</div>
  <div id="lnWrap"><div id="lnList"></div></div>
  <div class="lbtn" style="left:46px"><svg width="20" height="22" viewBox="0 0 20 22" fill="#fff"><path d="M5 1h10l-1.5 5h-7zM6.5 7h7v13a2 2 0 01-2 2h-3a2 2 0 01-2-2z"/></svg></div>
  <div class="lbtn" style="right:46px"><svg width="24" height="20" viewBox="0 0 24 20" fill="#fff"><path d="M8 1h8l2 3h3a2 2 0 012 2v11a2 2 0 01-2 2H3a2 2 0 01-2-2V6a2 2 0 012-2h3z"/><circle cx="12" cy="11" r="4.2" fill="#555"/></svg></div>
  <div id="lockHint">${S.unlockedOnce?'눌러서 열기':'화면을 눌러 잠금 해제'}</div>`;
  chrome();tick();
  if(flood)runFlood();else{renderLockList(false,true);$('#lockHint').classList.add('on')}
}
async function runFlood(){
  S.flooding=true;chrome();
  const list=D.lockNotis.map(l=>{const [app,from,text,time]=l.split('|').map(s=>s.trim());
    const t=S.threads.find(x=>x.name===from);return {kind:app==='전화'?'call':app==='캘린더'?'cal':'msg',from,text,time,thread:t?t.id:null}});
  const N=list.length;buzz(0,.4);
  const box=$('#lnList');
  for(let i=0;i<N;i++){
    const n=list[i];addNoti(n);
    const w=document.createElement('div');w.className='nw';w.innerHTML=`<div>${notiCard(n)}</div>`;
    box.prepend(w);requestAnimationFrame(()=>requestAnimationFrame(()=>w.classList.add('in')));
    while(box.children.length>14)box.lastElementChild.remove();
    const left=N-1-i;let gap=260;
    if(left<7){const k=7-left;gap=[330,400,490,600,730,880,1050][k-1];dev.style.setProperty('--amp',(.4*(left/7)+.04).toFixed(2)+'px')}
    await sleep(REDUCED?20:gap);
  }
  unbuzz();await sleep(650);
  box.style.transition='opacity .45s';box.style.opacity='0';await sleep(450);box.style.opacity='';box.style.transition='';
  renderLockList(false,true);
  setTimeout(()=>{$('#lockHint').classList.add('on');S.flooding=false;chrome()},700);
}
$('#lock').addEventListener('click',e=>{
  if(S.flooding)return;
  const more=e.target.closest('[data-more]');if(more){renderLockList(true,false);return}
  const op=e.target.closest('[data-open]');
  if(op){const g=groups().find(x=>x.k===op.dataset.open);if(g){S.pending=g.k.startsWith('call')?{app:'phone'}:g.k.startsWith('cal')?{app:'cal'}:{thread:g.last.thread}}}
  unlock();
});
function unlock(){
  if(!S.unlockedOnce){showPass();return}
  $('#lock').classList.add('opened');$('#lockHint').textContent='잠금 해제됨';
  setTimeout(()=>{layer('lock',0);goHome()},420);
}
function showPass(){
  S.screen='pass';S.pin='';layer('pass',1);
  const keys=[['1',''],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ'],['0','']];
  $('#pass').innerHTML=`<div class="bg" style="background-image:url(${img(D.wallpaper)})"></div><div class="in">
   <h3>암호 입력</h3><div id="dots">${'<i></i>'.repeat(4)}</div><div id="passMsg"></div><div id="passHint">힌트: ${esc(B.hint)}</div>
   <div id="keys">${keys.map(([n,l])=>`<button class="key ${n==='0'?'z':''}" data-k="${n}"><b>${n}</b>${l?`<small>${l}</small>`:''}</button>`).join('')}</div>
   <div id="passBottom"><button>긴급 구조</button><button id="pDel">취소</button></div></div>`;
  chrome();
}
$('#pass').addEventListener('click',e=>{
  const k=e.target.closest('[data-k]');if(k){pressKey(k.dataset.k);return}
  if(e.target.closest('#pDel')){if(S.pin){S.pin=S.pin.slice(0,-1);drawDots()}else{layer('pass',0);S.screen='lock';$('#lockHint').classList.add('on');chrome()}}
});
function drawDots(){const ds=$('#dots').children;for(let i=0;i<4;i++)ds[i].classList.toggle('f',i<S.pin.length);$('#pDel').textContent=S.pin?'삭제':'취소'}
function pressKey(n){
  if(S.screen!=='pass'||S.pin.length>=4)return;S.pin+=n;drawDots();$('#passMsg').textContent='';
  if(S.pin.length===4){setTimeout(()=>{
    if(S.pin===B.pin){S.unlockedOnce=true;layer('pass',0);layer('lock',0);goHome()}
    else{S.fails++;const d=$('#dots');d.classList.remove('shake');void d.offsetWidth;d.classList.add('shake');$('#passMsg').textContent='암호가 맞지 않아요';
      setTimeout(()=>{S.pin='';drawDots()},380);
}
  },160)}
}
document.onkeydown=(e=>{
  if(S.screen==='pass'){if(/^\d$/.test(e.key)){const b=$(`.key[data-k="${e.key}"]`);b&&b.classList.add('pr');setTimeout(()=>b&&b.classList.remove('pr'),120);pressKey(e.key)}
    else if(e.key==='Backspace'&&S.pin){S.pin=S.pin.slice(0,-1);drawDots()}}
});

/* ---------- 홈 ---------- */
function goHome(){
  if(!S.sc.fam&&!S.sc.ended)familyScam();
  S.screen='home';S.app=null;S.view=null;S.viewer=false;layer('app',0);layer('home',1);
  const h=$('#home');h.classList.remove('open');void h.offsetWidth;h.classList.add('open');renderHome();chrome();
  if(S.pending){const p=S.pending;S.pending=null;setTimeout(()=>{if(p.app)openApp(p.app);else if(p.thread)openThreadFromAnywhere(p.thread)},300)}
  if(S.sc.weatherPending){S.sc.weatherPending=false;setTimeout(clearSky,700)}
}
function renderHome(){
  const w=W();const appBtn=(k,label=true)=>`<button class="app" data-app="${k}"><div class="ico">${APPICON[k]}<span id="bdg-${k}"></span></div>${label?`<span>${APPS[k]}</span>`:''}</button>`;
  $('#home').innerHTML=`<div class="widget"><div class="wl"><div class="t" id="wTime">${clock()}</div><div class="d">${esc(B.date)}</div><div class="ow">${esc(B.owner)}의 iPhone</div></div>
   <div class="wr">${wxSVG(S.sunny?'sunny':'')}<div class="wtp" id="wTemp">${w.temp}</div><div class="tx" id="wText">${w.text}</div><div class="pl">${esc(D.weather.place)} · 최고 ${w.hi} 최저 ${w.lo}</div></div></div>
   <div class="grid">${['map','naver','notes','weather'].map(k=>appBtn(k)).join('')}</div>
   <div class="pdots"><i></i><i></i></div>
   <div class="dock">${['phone','messages','photos','cal'].map(k=>appBtn(k,false)).join('')}</div>`;
  $('#wall').style.backgroundImage=`url(${img(D.wallpaper)})`;
  updateBadges();
}
$('#home').addEventListener('click',e=>{const a=e.target.closest('[data-app]');if(a)openApp(a.dataset.app)});
function clearSky(){
  const x=$('#home .wxi');S.sunny=true;
  if(!x||S.screen!=='home'){return}
  x.classList.add('clearing');
  setTimeout(()=>{const w=W();$('#wTemp').textContent=w.temp;$('#wText').textContent=w.text;$('#home .pl').textContent=`${D.weather.place} · 최고 ${w.hi} 최저 ${w.lo}`},1500);
}
$('#hbar').addEventListener('click',()=>{
  if(S.call||S.zombie||S.lockNav)return;
  if(S.screen==='app'){closeModal();goHome()}
  else if(S.screen==='lock'&&!S.flooding)unlock();
});

/* ---------- 앱 열기 ---------- */
function openApp(k){
  closeModal();S.screen='app';S.app=k;S.viewer=false;layer('app',1);
  const a=$('#app');a.classList.remove('open');void a.offsetWidth;a.classList.add('open');
  ({messages:()=>MSG.list(),phone:PHONE.open,notes:NOTES.list,photos:PHOTOS.open,map:MAP.open,naver:()=>NAVER.main(),cal:CAL.open,weather:WEA.open})[k]();
  chrome();
}
function setView(html,anim,cls){const v=document.createElement('div');v.className='view'+(anim?' '+anim:'')+(cls?' '+cls:'');v.innerHTML=html;$('#app').replaceChildren(v);return v}
function topbar(title,left,right){return `<div class="topbar"><div class="tb"><div>${left||''}</div><div>${right||''}</div></div>${title?`<div class="lt">${title}</div>`:''}</div>`}
function closeModal(){const m=$('#modal');m.classList.remove('on');m.innerHTML=''}
function confirmBox(title,msg,okLabel,onOk){
  const m=$('#modal');m.innerHTML=`<div class="alert"><h4>${title}</h4><p>${msg}</p><div class="ab"><button data-c="0">취소</button><button class="red" data-c="1">${okLabel}</button></div></div>`;
  m.classList.add('on');m.onclick=e=>{const b=e.target.closest('[data-c]');if(!b){return}closeModal();if(b.dataset.c==='1')onOk()};
}
function sheet(items){
  const m=$('#modal');m.innerHTML=`<div class="sheet"><div class="grp">${items.map((it,i)=>`<button class="${it.cls||''}" data-s="${i}">${it.label}</button>`).join('')}</div><div class="grp"><button class="bold" data-s="x">취소</button></div></div>`;
  m.classList.add('on');m.onclick=e=>{const b=e.target.closest('[data-s]');if(!b){if(e.target===m)closeModal();return}closeModal();if(b.dataset.s!=='x')items[+b.dataset.s].fn()};
}
function openThreadFromAnywhere(tid){
  if(S.call||S.zombie||S.lockNav)return;if(tid===famId()&&famBlocked())return;
  if(S.screen!=='app'||S.app!=='messages'){openApp('messages')}
  MSG.chat(tid,'push');
}

/* ===== 메시지 앱 ===== */
/* 링크처럼 보이는 글자(예: abc.com/xx)를 찾아서 누를 수 있는 파란 글자로 바꿔요 */
const LINKRE=/(https?:\/\/[^\s<]+|(?:[a-z0-9][a-z0-9-]*\.)+(?:com|kr|net|bet|top|club|win|vip|xyz|site|me|co|gl)(?:\/[\w\-./?=%]*)?)/gi;
function linkify(s){return esc(s).replace(LINKRE,m=>`<span class="lnk" data-url="${m}">${m}</span>`)}
const isNumber=n=>/^[\d\-+ ]+$/.test(n)||n==='발신번호 표시제한';
function preview(t){for(let i=t.msgs.length-1;i>=0;i--){const m=t.msgs[i];if(m.date)continue;return {text:m.unsent?'메시지 전송이 취소됨':m.photo?'사진':(t.group&&m.from?m.from+': ':'')+m.text,when:m.d===B.date?ampm(m.t):(m.d||'').replace(/\s*\S요일/,'')}}return {text:'',when:''}}
const avInit=t=>isNumber(t.name)?ic.person:esc(t.name[0]);
function avoided(){if(!S.sc.ended)setTimeout(()=>toast('잘했어요! 의심 문자는 신고가 정답 👍'),500)}
function threadByName(name){let t=S.threads.find(x=>x.name===name);if(!t){t=ensureThread('c-'+name,name,isNumber(name))}return t.id}
const MSG={
  list(anim){
    S.view='msgList';S.cur=null;
    const rows=S.threads.map(t=>{const p=preview(t);return `<div class="trow ${t.unread?'unread':''}" data-t="${t.id}"><div class="chk ${S.sel.has(t.id)?'on':''}"></div><div class="ud"></div><div class="av">${avInit(t)}</div>
      <div class="tbx"><div class="tl"><b>${esc(t.name)}</b><span>${esc(p.when)} ›</span></div><div class="tp">${esc(p.text)}</div></div></div>`}).join('')||'<div style="text-align:center;color:#999;margin-top:60px">메시지가 없어요</div>';
    const v=setView(topbar('메시지',`<button data-edit>${S.editing?'완료':'편집'}</button>`,`<span>${ic.compose}</span>`)+
      `<div class="scroll ${S.editing?'editing':''}"><div style="padding:0 20px"><div class="search">${ic.search()} 검색</div></div>${rows}</div>`+
      (S.editing?`<div class="editbar"><button data-delsel ${S.sel.size?'':'disabled'}>삭제${S.sel.size?` (${S.sel.size})`:''}</button></div>`:''),anim);
    v.onclick=e=>{
      if(e.target.closest('[data-edit]')){S.editing=!S.editing;S.sel.clear();MSG.list();return}
      if(e.target.closest('[data-delsel]')){const n=S.sel.size;confirmBox(`대화 ${n}개를 삭제할까요?`,'삭제한 대화는 되돌릴 수 없어요.','삭제',()=>{const hadSmish=[...S.sel].some(id=>{const x=thr(id);return x&&isNumber(x.name)});S.threads=S.threads.filter(t=>!S.sel.has(t.id));removeNotis(x=>S.sel.has(x.thread));S.sel.clear();S.editing=false;MSG.list();updateBadges();toast('대화를 삭제했어요');if(hadSmish)avoided()});return}
      const r=e.target.closest('[data-t]');if(!r)return;
      if(S.editing){const id=r.dataset.t;S.sel.has(id)?S.sel.delete(id):S.sel.add(id);MSG.list();return}
      if(r.dataset.t===famId()&&famBlocked())return;
      MSG.chat(r.dataset.t,'push');
    };
  },
  chat(tid,anim){
    const t=thr(tid);if(!t){MSG.list();return}
    S.view='chat';S.cur=tid;S.pmenu=false;if(tid===famId()&&S.sc.famOpen){const r=S.sc.famOpen;S.sc.famOpen=null;setTimeout(r,0)}
    t.unread=0;removeNotis(n=>n.thread===tid);updateBadges();
    const others=unreadTotal();const stranger=isNumber(t.name);
    const v=setView(`<div class="chatTop"><div class="ct"><button class="bk" data-back>${ic.back('#007aff')}${others?`<em>${others}</em>`:''}</button>
      <div class="who"><div class="av">${avInit(t)}</div><span>${esc(t.name)}${t.group?` <span style="color:#8a8a8e">${t.members}명</span>`:''} ›</span></div>
      <div class="acts">${t.group?'':`<button data-dial>${ic.phone(21,'#007aff')}</button>`}<button data-delth>${ic.trash}</button></div></div>
      ${stranger?`<div class="junk">보낸 사람이 연락처 목록에 없습니다.<button data-junk>정크로 신고</button></div>`:''}</div>
      <div class="msgs" id="msgs"></div><div class="ibar" id="ibar"></div>`,anim,t.sms?'sms':'');
    renderMsgs(t);renderIbar();
    v.onclick=e=>{
      if(e.target.closest('[data-back]')){MSG.list('pop');return}
      if(e.target.closest('[data-dial]')){dial(t.name);return}
      if(e.target.closest('[data-junk]')){confirmBox('정크로 신고할까요?','이 발신자를 신고하고 대화를 삭제해요.','신고 및 삭제',()=>{S.threads=S.threads.filter(x=>x.id!==tid);S.flags.reported++;MSG.list('pop');toast('정크로 신고했어요');avoided()});return}
      if(e.target.closest('[data-delth]')){confirmBox('이 대화를 삭제할까요?','삭제한 대화는 되돌릴 수 없어요.','삭제',()=>{S.threads=S.threads.filter(x=>x.id!==tid);MSG.list('pop');toast('대화를 삭제했어요');if(isNumber(t.name))avoided()});return}
      const lk=e.target.closest('.lnk');if(lk){e.stopPropagation();openLink(lk.dataset.url,!!lk.closest('.row.me'));return}
      const pm=e.target.closest('[data-pm]');if(pm){S.pmenu=false;renderIbar();toast(pm.dataset.pm==='photo'?'보낼 사진을 고르지 않았어요':'카메라를 사용할 수 없어요');return}
      if(e.target.closest('[data-plus]')){S.pmenu=!S.pmenu;renderIbar();return}
      if(e.target.closest('[data-send]')){sendTyped();return}
      const chb=e.target.closest('[data-choice]');if(chb){const c=S.choices[tid];if(c){if(!c.free)delete S.choices[tid];else if(c.opts[+chb.dataset.choice]==='무시')delete S.choices[tid];renderIbar();c.res(+chb.dataset.choice)}return}
      if(S.pmenu&&!e.target.closest('.pmenu')){S.pmenu=false;renderIbar()}
      const b=e.target.closest('.b[data-i]');if(b&&!b.closest('.typing')){const i=+b.dataset.i;
        sheet([{label:'메시지 삭제',cls:'red',fn:()=>{t.msgs.splice(i,1);
          for(let j=t.msgs.length-1;j>=0;j--){if(t.msgs[j].date&&(!t.msgs[j+1]||t.msgs[j+1].date))t.msgs.splice(j,1)}
          renderMsgs(t);toast('메시지를 삭제했어요')}}])}
    };
  }
};
function chatHTML(t,newI){
  const a=t.msgs;let h='';const key=m=>m&&!m.date&&!m.unsent?(m.me?'me':(m.from||'them')):null;
  for(let i=0;i<a.length;i++){const m=a[i];
    if(m.date){h+=`<div class="dsep">${esc(m.date)}</div>`;continue}
    if(m.unsent){h+=`<div class="unsent">${esc(m.from||t.name)}님이 메시지 전송을 취소했습니다.</div>`;continue}
    const k=key(m),first=key(a[i-1])!==k,last=key(a[i+1])!==k;
    const them=!m.me;const showAv=t.group&&them;
    const rx=m.react?`<div class="rx">${({'하트':'♥','좋아요':'👍','하하':'하하','!!':'‼','?':'?'})[m.react]||esc(m.react)}</div>`:'';
    const body=m.photo?`<div class="b ph" data-i="${i}"><img src="${img(m.photo)}" alt=""></div>`:`<div class="b" data-i="${i}">${linkify(m.text)}${rx}</div>`;
    h+=`<div class="row ${m.me?'me':'them'} ${first?'first':''} ${last?'last':''} ${m.react?'hasrx':''} ${i===newI?'new':''}">
      ${showAv?(last?`<div class="av sm">${esc((m.from||'?')[0])}</div>`:'<div class="avs"></div>'):''}
      <div class="bw">${t.group&&them&&first?`<div class="sn">${esc(m.from||'')}</div>`:''}${body}${last&&m.t?`<div class="mt">${ampm(m.t)}</div>`:''}</div></div>`;
  }
  if(S.typing[t.id])h+=`<div class="row them first last typing new"><div class="bw"><div class="b"><i></i><i></i><i></i></div></div></div>`;
  return h;
}
function renderMsgs(t,newI){const box=$('#msgs');if(!box)return;box.innerHTML=chatHTML(t,newI);box.scrollTop=box.scrollHeight}
function renderIbar(){
  const t=thr(S.cur),bar=$('#ibar');if(!bar||!t)return;
  const ch=S.choices[t.id];
  if(ch&&ch.free){bar.innerHTML=`<div class="qr">${ch.opts.map((c,i)=>`<button data-choice="${i}">${esc(c)}</button>`).join('')}</div><div class="field"><input id="tin" placeholder="직접 입력해서 답장하기" autocomplete="off"><button class="send" data-send>${ic.up}</button></div>`;
    const inp=$('#tin');inp.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();sendTyped()}};return}
  if(ch){bar.innerHTML=`<div class="choices">${ch.opts.map((c,i)=>`<button data-choice="${i}">${esc(c)}</button>`).join('')}</div>`;return}
  bar.innerHTML=`<button class="plus" data-plus>+</button><div class="field"><input id="tin" placeholder="${t.sms?'문자 메시지':'iMessage'}" autocomplete="off"><button class="send" data-send>${ic.up}</button></div>
  ${S.pmenu?`<div class="pmenu"><button data-pm="photo"><i style="background:#ff9f0a">🖼</i>사진</button><button data-pm="cam"><i style="background:#8e8e93">📷</i>카메라</button></div>`:''}`;
  const inp=$('#tin');inp.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();sendTyped()}};
}
function sendTyped(){const i=$('#tin');if(!i)return;const v=i.value.trim();if(!v)return;i.value='';const ch=S.choices[S.cur];if(ch&&ch.free){sendReply(S.cur,v);return}addMsg(S.cur,{me:true,text:v})}

/* ===== 메시지 속 링크를 누르면 열리는 '가짜 웹페이지' ===== */
const host=u=>u.replace(/^https?:\/\//,'').split('/')[0];
const WD=SC.wedding, PC=SC.parcel, FM=SC.family;
function openLink(url,mine){
  const h=host(url);
  if(h===host(WD.link))WED.open(mine);
  else if(h===host(PC.link))MAL.open();
  else BROWSER.warn(url);
}
const BROWSER={
  shell(site,inner,cls,danger){
    S.view='browser';
    const v=setView(`<div class="sfTop"><button data-done>완료</button><div class="sfUrl">${danger?'<span class="nsec">⚠ 안전하지 않음</span>':''}${esc(site)}</div><span class="sfAa">ᴀA</span></div>
      <div class="scroll page ${cls||''}" id="page">${inner}</div>`,'push');
    v.onclick=e=>{if(e.target.closest('[data-done]')){if(S.lockNav)return;S.cur?MSG.chat(S.cur,'pop'):MSG.list('pop');return}const f=v._click;f&&f(e)};
    return v;
  },
  warn(u){
    S.flags.spamClicks++;
    BROWSER.shell(host(u),`<div class="warnp"><div class="wi">⚠</div><h3>사기성 웹사이트 경고</h3><p>‘${esc(host(u))}’ 웹사이트는 개인정보·금융정보를 훔치거나 불법 도박으로 유도하는 사이트일 수 있습니다.</p><button data-done>돌아가기</button><small>세부사항 보기</small></div>`,'warnbg',true);
  }
};

/* ── 1. 모바일 청첩장 → 송금 ── */
const WED={
  open(mine){
    const bride=mine?B.owner:WD.bride;if(mine)S.flags.openedMine=true;else S.flags.w_clicked=true;
    const v=BROWSER.shell(host(WD.link)+'/'+WD.link.split('/').pop(),`<div class="wd">
      <div class="wd-hero" style="background-image:url(${img('flowers')})"></div>
      <div class="wd-top">WEDDING INVITATION</div>
      <div class="wd-names">${esc(WD.groom)} <span>♥</span> ${esc(bride)}</div>
      <div class="wd-date">${esc(WD.when)}<br>${esc(WD.where)}</div>
      <p class="wd-msg">${esc(WD.greeting)}</p>
      <div class="wd-cal"><b>12월</b><div class="wd-cg">${['일','월','화','수','목','금','토'].map(d=>`<i>${d}</i>`).join('')}${'<i></i>'.repeat(2)}${Array.from({length:31},(_,i)=>`<i class="${i+1===20?'on':''}">${i+1}</i>`).join('')}</div></div>
      <h4 class="wd-h">마음 전하실 곳</h4>
      <div class="acc"><div><small>신랑측</small><b>${esc(WD.groom)}</b><small>○○은행 ***-****-****</small></div><button data-pay="${esc(WD.groom)}">송금하기</button></div>
      <div class="acc"><div><small>신부측</small><b>${esc(bride)}</b><small>○○은행 ***-****-****</small></div><button data-pay="${esc(bride)}">송금하기</button></div>
      <div class="wd-foot">오시는 길 · 방명록 · 공유하기</div></div>`,'',true);
    v._click=e=>{const p=e.target.closest('[data-pay]');if(!p)return;if(mine||S.sc.wHack){confirmBox('잠깐!','이 청첩장은 해킹된 내 폰이 내 이름으로 몰래 보낸 스미싱이에요. 받은 사람이 송금을 누르면 돈이 빠져나가요.','알겠어요',()=>{});return}PAY.open(p.dataset.pay)};
  }
};
const PAY={
  open(to){
    S.flags.w_pay=true;S.view='pay';S.payState=0;
    const v=setView(`<div class="pay"><div class="pay-top"><span>‹</span><b>${esc(WD.payApp)} 송금</b><span></span></div>
      <div class="pay-to"><div class="pay-av">${esc(to[0])}</div><b>${esc(to)}</b>님에게<small>○○은행 ***-****-****</small></div>
      <div class="pay-amt" id="amt"><span class="ph">얼마를 보낼까요?</span></div>
      <div class="pay-bal" id="bal">내 ${esc(WD.payApp)} 잔액 ${won(WD.balance)}</div>
      <div class="pay-keys">${['1','2','3','4','5','6','7','8','9','00','0','⌫'].map(k=>`<button data-k2="${k}">${k}</button>`).join('')}</div>
      <button class="pay-send" id="psend" disabled>보내기</button></div>`,'push');
    v.onclick=e=>{if(e.target.closest('[data-k2]')&&S.payState===0)PAY.hijack(to)};
  },
  async hijack(to){
    S.payState=1;S.lockNav=true;const a=$('#amt');const max=WD.balance;
    const t0=Date.now();await new Promise(r=>{const f=()=>{const k=Math.min(1,(Date.now()-t0)/650);a.innerHTML=`${won(Math.round(max*k))}`;k<1?requestAnimationFrame(f):r()};f()});
    $('#bal').innerHTML='<b style="color:#e5322d">최대 금액이 자동으로 선택되었어요</b>';
    const sb=$('#psend');sb.disabled=false;await sleep(700);sb.classList.add('pr');sb.textContent='보내는 중…';await sleep(1200);
    setView(`<div class="pay done"><div class="pay-ok">✓</div><h3>${esc(to)}님에게<br>${won(max)}을 보냈어요</h3><small>${esc(WD.payApp)} · 방금</small></div>`);
    S.flags.lost+=max;await sleep(1700);
    glitch();await sleep(450);S.lockNav=false;
    S.cur=null;MSG.list('pop');weddingHack();
  }
};

//청첩장 시나리오
async function weddingHack(){
  if(S.sc.wHack)return; //트루면 리턴 (해킹이 시작이 되면 리턴)
  S.sc.wHack=true;
  S.sc.hack=true;
  chrome();

  addMsg(threadByName('하나은행'),
  {text:`[Web발신] 하나은행 출금 ${WD.balance.toLocaleString('ko-KR')}원 잔액 0원 ${WD.payApp} 간편송금`});
  await sleep(900); //시간기다리는 함수 0.9초
  for(const c of WD.sendTo) //샌드투에 누구누구한테 청첩장 보낼지 넣어줌 한 사람마다 반복함
    {addMsg(threadByName(c),{me:true,text:WD.sentText});await sleep(120)}
  S.flags.w_sent=true; //보내고 완료 후 트루

  await sleep(1300);

  for(const [who,text] of WD.replies)
    {const id=threadByName(who);addMsg(id,{text});offerReply(id);await sleep(rand(1500,2100))}

  await sleep(2500);

  for(const [who,text] of WD.victims)
    {addMsg(threadByName(who),{text});await sleep(1600)}

  await sleep(2500);

  await flood(4,2,true); //스팸4통, 전화2통
  await sleep(2000);

  endGame('wedding'); //결과창 부르는 함수
}

/* 답장: 대화방마다 한 번씩 (버튼을 고르거나 직접 써서) */
function offerReply(tid){
  if(S.sc.repliedTo&&S.sc.repliedTo[tid])return;
  S.choices[tid]={opts:WD.myReplies,free:true,res:i=>{const o=WD.myReplies[i];if(o==='무시')return;sendReply(tid,o)}};
  if(S.view==='chat'&&S.cur===tid)renderIbar();
}
function sendReply(tid,text){S.sc.repliedTo=S.sc.repliedTo||{};S.sc.repliedTo[tid]=true;delete S.choices[tid];S.flags.w_replied++;addMsg(tid,{me:true,text});if(S.cur===tid)renderIbar()}

/* ── 2. 택배 링크 → 악성앱 설치 → 좀비폰 ── */
const MAL={
  open(){
    if(S.flags.p_clicked&&S.sc.pHack){BROWSER.warn(PC.link);return}
    S.flags.p_clicked=true;S.lockNav=true;
    const v=BROWSER.shell(PC.link+'/delivery',`<div class="mal"><div class="mal-ic">📦</div><b>배송 조회 보안 모듈 설치 중</b><div class="mal-bar"><i></i></div><div class="mal-log" id="mlog"></div><small>창을 닫지 마세요</small></div>`,'malbg',true);
    (async()=>{for(const l of PC.installLog){await sleep(480);const g=$('#mlog');if(g)g.insertAdjacentHTML('beforeend',`<div>${esc(l)}</div>`)}
      await sleep(700);const g=$('#page');if(g)g.innerHTML=`<div class="mal"><div class="mal-ic">✓</div><b>설치가 완료되었습니다</b><small>잠시 후 배송 조회 화면으로 이동합니다…</small></div>`;
      await sleep(1600);glitch();S.lockNav=false;S.cur=null;goHome();parcelHack()})();
  }
};
async function parcelHack(){
  if(S.sc.pHack)return;S.sc.pHack=true;S.sc.hack=true;chrome();
  await sleep(2000);
  const spam=flood(6,0);
  const bank=(async()=>{await sleep(6000);for(const [from,text,amt] of PC.bank){addMsg(threadByName(from),{text});S.flags.lost+=amt;glitch();await sleep(rand(4000,5000))}})();
  await Promise.all([spam,bank]);
  /* 한 번호로 계속 걸려 오는 전화 — 받으면 협박 */
  for(let i=0;i<6;i++){
    const r=await ringWhenFree({who:PC.threatFrom,lines:PC.threatLines,lockHang:true,ring:8,kind:'threat'});
    S.flags.threatRings++;if(r==='answered')break;await sleep(3500);
  }
  await sleep(1200);await zombie();
  endGame('parcel');
}
/* 좀비폰: 폰이 혼자 움직여요 (그동안은 눌러도 반응 없음) */
function tapAt(x,y){const t=document.createElement('div');t.className='ztap';t.style.left=x+'px';t.style.top=y+'px';scr.append(t);setTimeout(()=>t.remove(),700)}
async function zombie(){
  S.zombie=true;layer('zblock',1);chrome();
  if(S.screen==='off'||S.screen==='lock'||S.screen==='pass'){layer('off',0);layer('lock',0);layer('pass',0)}
  closeModal();goHome();await sleep(1400);
  /* 카메라가 켜짐 */
  tapAt(330,780);await sleep(400);
  const cam=$('#cam');cam.innerHTML=`<div class="cam-view"><svg viewBox="0 0 390 520" class="cam-face"><defs><radialGradient id="cf" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#5a4a42"/><stop offset="1" stop-color="#15110f"/></radialGradient></defs><rect width="390" height="520" fill="url(#cf)"/><ellipse cx="195" cy="215" rx="88" ry="110" fill="#2a211d"/><path d="M40 520c10-120 80-170 155-170s145 50 155 170z" fill="#231b18"/><ellipse cx="160" cy="205" rx="10" ry="6" fill="#0c0908"/><ellipse cx="230" cy="205" rx="10" ry="6" fill="#0c0908"/></svg><div class="cam-noise"></div><div class="cam-rec">● REC</div></div>
    <div class="cam-ui"><span>사진</span><b>동영상</b><span>인물 사진</span></div><div class="cam-shutter"><i></i></div>`;
  layer('cam',1);$('#camdot').classList.add('on');await sleep(2600);
  cam.classList.add('fade');await sleep(500);layer('cam',0);cam.classList.remove('fade');$('#camdot').classList.remove('on');
  /* 지도 */
  await sleep(700);tapAt(65,275);await sleep(350);openApp('map');await sleep(1200);MAP.select('cur');await sleep(2600);
  /* 사진첩 — 한 장씩 넘김 */
  closeModal();goHome();await sleep(900);tapAt(241,775);await sleep(350);openApp('photos');await sleep(1000);
  const list=D.photos;for(let i=0;i<list.length;i++){PHOTOS.view(i);await sleep(650)}
  await sleep(600);
}

/* ── 3. 가족 사칭 (메시지 앱을 처음 열면 시작) ── */
const famId=()=>'c-'+FM.from;
const famBlocked=()=>(S.sc.wHack||S.sc.pHack)&&!S.sc.ended;   /* 1·2번 진행 중엔 3번 대화방을 못 열어요 */
async function familyScam(){
  if(S.sc.fam)return;S.sc.fam=true;
  await sleep(700);const tid=threadByName(FM.from);addMsg(tid,{text:FM.first});
  /* 사용자가 이 대화방을 열 때까지 기다려요 */
  await new Promise(r=>{S.sc.famOpen=r;if(S.view==='chat'&&S.cur===tid)r()});
  await sleep(500);
  for(const st of FM.steps){
    for(const line of st.say){await typed(tid,line,900,1300)}
    const i=await ask(tid,st.ask);const o=st.ask[i];
    if(o==='무시'){S.flags.f_ignored=true;await sleep(7000);if(!S.sc.ended)typed(tid,'아빠?');return}
    if(!/^\(.*\)$/.test(o))addMsg(tid,{me:true,text:o});
    S.flags.f_steps++;await sleep(450);
  }
  S.flags.f_sent=true;
  for(const s of FM.send){const m=s.match(/^\[사진:(\w+)\]$/);addMsg(tid,m?{me:true,photo:m[1],text:''}:{me:true,text:s});await sleep(650)}
  await sleep(700);await typed(tid,FM.thanks,500,800);
  await sleep(2200);
  for(const [from,text,amt] of FM.bank){addMsg(threadByName(from),{text});S.flags.lost+=amt;glitch();await sleep(rand(1900,2500))}
  await sleep(1500);
  for(let i=0;i<FM.chinaFrom.length;i++){
    addMsg(threadByName(FM.chinaFrom[i]),{text:`[국제발신] 您的包裹已发货 · 주문하신 상품이 발송되었습니다.\n수취인: ${B.owner}\n연락처: ${B.phone}\n주소: ${B.address}\n품목: ${FM.chinaItems[i%FM.chinaItems.length]}\n운송장: YT${88213400+i*731}KR`});
    S.flags.f_parcels++;await sleep(rand(1500,2000))}
  for(const c of FM.customs){
    addMsg(threadByName(FM.customsName),{text:`(인천세관) 본 문자는 해외직구 목록통관건에 대해 전송하는 알림문자입니다. 귀하께서 목록제출하신 아래의 특송물품이 통관 완료 되었습니다.\n\nB/L번호: ${c.bl}\n송하인: ${c.sender}\n품명: ${c.item}\n수하인: ${B.owner}\n배송문의: ${c.tel}`});
    S.flags.f_parcels++;await sleep(rand(1800,2300))}
  await sleep(3000);endGame('family');
}
function ask(tid,opts){return new Promise(res=>{S.choices[tid]={opts,res:i=>res(i)};if(S.view==='chat'&&S.cur===tid)renderIbar()})}

/* ── 공통: 스팸 문자·전화 폭탄 ── */
async function flood(nText,nCall,fast){
  const t=(async()=>{for(let i=0;i<nText;i++){const k=(S.sc.spamI=(S.sc.spamI||0)+1)-1;const idx=k%SC.spam.length;
    addMsg(threadByName(SC.spamFrom[idx]),{text:SC.spam[idx]});S.flags.spamCount++;buzz(300,.25);await sleep(fast?rand(1500,2200):rand(2500,3800))}})();
  const c=(async()=>{await sleep(fast?2500:4000);for(let i=0;i<nCall;i++){const sc=SC.spamCalls[i%SC.spamCalls.length];await ringWhenFree({who:sc.from,lines:sc.lines,ring:6,kind:'spam'});S.flags.callCount++;await sleep(fast?1500:2500)}})();
  await Promise.all([t,c]);
}

/* ===== 전화(받기·걸기) ===== */

const callLock=()=>!!S.call;
function wakeForCall(){if(S.screen==='off'||S.screen==='boot'){layer('off',0);showLock(false)}}
/* spec = {who, lines, lockHang(끝까지 못 끊음), ring(초)} → 끝나면 'answered' 또는 'missed' */
function incoming(spec){return new Promise(res=>{
  if(S.call){res('busy');return}
  wakeForCall();closeModal();
  const last=spec.lines[spec.lines.length-1]||'';
  S.call={...spec,mode:'incoming',dir:'in',res,autoEnd:/^\(뚝/.test(last)};renderCall();buzz(0,.3);
  S.call.rt=setTimeout(()=>{if(S.call&&S.call.mode==='incoming')missed()},(spec.ring||7)*1000);
})}
async function ringWhenFree(spec){while(S.call||S.screen==='boot'||S.zombie||S.screen==='name'){await sleep(800)}return incoming(spec)}
function dial(name){if(S.call||S.zombie)return;toast('통화 연결이 되지 않아요')}
function connect(){const c=S.call;unbuzz();c.mode='active';c.idx=0;c.start=Date.now();renderCall();
  c.tm=setInterval(()=>{const s=Math.floor((Date.now()-c.start)/1000);const e=$('#ctimer');if(e)e.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')},500);
  if(c.dir==='in'){if(c.kind==='threat')S.flags.threatAnswered=true;else S.flags.spamAnswered++}
  checkAuto()}
function checkAuto(){const c=S.call;if(c&&c.autoEnd&&c.idx>=c.lines.length-1)setTimeout(()=>{if(S.call===c)endCall()},1500)}
function renderCall(){
  const c=S.call,L=$('#call');layer('call',!!c);chrome();if(!c){L.innerHTML='';return}
  const av=isNumber(c.who)?ic.person.replace('width="22" height="22"','width="56" height="56"'):esc(c.who[0]);
  const bg=`<div class="cbg" style="background-image:url(${img(D.wallpaper)})"></div>`;
  const sub=c.kind==='threat'||isNumber(c.who)?'휴대전화 · 연락처에 없음':'휴대전화';
  if(c.mode==='incoming'){
    L.innerHTML=bg+`<div class="cin"><div class="cname">${esc(c.who)}</div><div class="csub">${sub}</div>
     <div class="pulse"><i></i><i></i><i></i><div class="av">${av}</div></div>
     <div class="cbtns"><button class="cbt" data-decline><i class="rd">${ic.end(32)}</i>거절</button><button class="cbt" data-accept><i class="gr wob">${ic.phone(32)}</i>수락</button></div></div>`;return}
  const grid=[['소리 끔','🎙'],['키패드','⌨'],['스피커','🔊'],['통화 추가','＋'],['FaceTime','🎥'],['연락처','👤']];
  L.innerHTML=bg+`<div class="cin ${c.kind==='threat'?'threat':''}"><div class="cname" style="top:84px">${esc(c.who)}</div><div class="csub" style="top:128px" id="ctimer">${c.mode==='outgoing'?'발신 중…':'00:00'}</div>
   <div class="line" id="cline"></div>
   <div class="cgrid">${grid.map(([n,e])=>`<div class="cg"><i style="font-size:24px">${e}</i>${n}</div>`).join('')}</div>
   <button class="endb ${endDim()?'dim':''}" data-end>${ic.end(34)}</button></div>`;
  if(c.mode==='active')showLine();
}
function endDim(){const c=S.call;if(!c||c.mode!=='active')return c&&c.mode==='outgoing'?false:true;return !!c.lockHang&&c.idx<c.lines.length-1}
function showLine(){
  const c=S.call,box=$('#cline');if(!box)return;const last=c.idx>=c.lines.length-1;
  const hint=last?(c.autoEnd?'':'빨간 버튼으로 통화를 끊을 수 있어요'):(c.lockHang?'화면을 눌러 계속 (끊을 수 없어요)':'화면을 눌러 계속 · 빨간 버튼으로 끊기');
  box.innerHTML=`<p class="in">${esc(c.lines[c.idx])}</p><small>${hint}</small>`;
  const eb=$('#call .endb');if(eb)eb.classList.toggle('dim',endDim());
}
$('#call').addEventListener('click',e=>{
  const c=S.call;if(!c)return;
  if(e.target.closest('[data-accept]')){clearTimeout(c.rt);connect();return}
  if(e.target.closest('[data-decline]')){clearTimeout(c.rt);missed();return}
  if(e.target.closest('[data-end]')){if(c.mode==='outgoing'){clearInterval(c.tm);S.call=null;renderCall();return}if(c.mode==='active'&&!endDim())endCall();return}
  if(c.mode!=='active'||c.idx>=c.lines.length-1)return;
  c.idx++;showLine();checkAuto();
});
function durText(ms){const s=Math.max(1,Math.round(ms/1000));return (s>=60?Math.floor(s/60)+'분 ':'')+String(s%60).padStart(s>=60?2:1,'0')+'초'}
function endCall(){
  const c=S.call;if(!c)return;clearInterval(c.tm);S.call=null;renderCall();
  S.calls.unshift({name:c.who,type:c.dir==='in'?'수신':'발신',when:'오늘 '+now24(),dur:durText(Date.now()-c.start),count:1,isNew:false});
  if(S.view==='phone')PHONE.render();
  c.onEnd&&c.onEnd();c.res('answered');
}
function missed(){
  const c=S.call;if(!c)return;clearTimeout(c.rt);unbuzz();S.call=null;renderCall();
  const top=S.calls[0];if(top&&top.name===c.who&&top.type==='부재중'&&top.isNew){top.count++;top.when='오늘 '+now24()}
  else S.calls.unshift({name:c.who,type:'부재중',when:'오늘 '+now24(),dur:'',count:1,isNew:true});
  S.missedUnseen++;const n={kind:'call',from:c.who,text:'부재중 전화',time:now24()};addNoti(n);
  if(S.screen==='lock')renderLockList(false,false);
  else if(['home','app'].includes(S.screen)&&S.view!=='phone')banner(n,()=>openApp('phone'));
  if(S.view==='phone')PHONE.render();
  updateBadges();c.res('missed');
}


function glitch(){scr.classList.remove('glitch');void scr.offsetWidth;scr.classList.add('glitch');setTimeout(()=>scr.classList.remove('glitch'),900)}

/* ===== 결과 화면 ===== */
const won=n=>n.toLocaleString('ko-KR')+'원';
function endGame(type){
  if(S.sc.ended)return;S.sc.ended=true;const f=S.flags;
  const help=`<h4>이미 당했다면, 바로 이렇게</h4><ol class="help">
    <li>휴대폰을 <b>비행기 모드</b>로 바꾸거나 끄고, <b>다른 전화기</b>로 신고하세요.</li>
    <li><b>112</b>(경찰) 또는 <b>1332</b>(금융감독원)·은행 고객센터에 <b>계좌 지급정지</b>를 요청하세요.</li>
    <li>스미싱 상담·신고: <b>118</b>(한국인터넷진흥원), <b>1394</b>(경찰청 신고대응센터)</li>
    <li>금감원 <b>개인정보노출자 사고예방시스템</b> 등록, <b>엠세이퍼</b>에서 내 명의 휴대폰 개통 차단</li>
    <li>휴대폰 초기화, 다른 기기로 주요 비밀번호 변경</li>
    <li>지인들에게 “내 번호로 온 링크 누르지 마”라고 알리기</li></ol>`;
  const box=(b,s)=>`<div><b>${b}</b><span>${s}</span></div>`;
  const li=a=>a.filter(x=>x[0]).map(x=>`<li>✕ ${x[1]}</li>`).join('');
  let h='';
  if(type==='wedding'){
    h=`<div class="rp-badge bad">!</div><h2>지인의 청첩장, 사실은 스미싱이었어요</h2>
      <p class="rp-lead">아는 사람 이름으로 온 문자라 의심 없이 눌렀죠. 그 지인의 폰도 이미 감염돼 있었던 거예요.</p>
      <div class="rp-stats">${box(won(f.lost),'송금 버튼 한 번에 빠져나간 돈')}${box(SC.contactsTotal+'명','내 이름으로 같은 청첩장을 받은 지인')}${box(WD.victims.length+'명','내 문자 때문에 돈을 잃은 사람')}${box(f.spamCount+'통 · '+f.callCount+'통','이어서 쏟아진 스팸 문자 · 전화')}</div>
      <h4>내가 한 선택</h4><ul class="done">${li([[f.w_clicked,'지인 이름으로 온 청첩장 링크를 눌렀어요'],[f.w_pay,'청첩장 안의 ‘송금하기’를 눌렀어요'],[!f.w_replied,'지인들에게 “누르지 마”라고 알리지 못했어요'],[f.w_replied>0&&f.w_replied<WD.sendTo.length,`답장을 ${f.w_replied}명에게만 보냈어요 (나머지는 아직 위험해요)`],[f.spamClicks>0,`스팸 링크를 ${f.spamClicks}번 더 눌렀어요`]])}</ul>
      <h4>이렇게 피하세요</h4><ul class="tips"><li><b>청첩장·부고 문자 속 링크</b>는 아는 사람 이름이어도 먼저 전화로 확인하세요.</li><li><b>짧은 주소(bhqn.gl 같은)·http 주소</b>는 진짜 청첩장 서비스가 아닐 수 있어요.</li><li>송금 화면에서 <b>금액이 저절로 바뀌거나 바로 보내지면</b> 즉시 은행에 지급정지를 요청하세요.</li><li>내 번호로 이상한 문자가 나갔다면 <b>바로 지인들에게 알리고</b> 폰을 점검하세요.</li></ul>`;
  }else if(type==='parcel'){
    h=`<div class="rp-badge bad">!</div><h2>택배 문자 하나로, 내 폰이 ‘좀비폰’이 됐어요</h2>
      <p class="rp-lead">링크를 누르자마자 악성 앱이 깔렸고, 범인은 내 폰을 마음대로 조종했어요.</p>
      <div class="rp-stats">${box(won(f.lost),'빠져나간 돈')}${box(f.threatRings+'번','같은 번호로 걸려 온 협박 전화')}${box('카메라','범인이 몰래 켠 기능')}${box('위치·사진첩','범인에게 넘어간 정보')}</div>
      <h4>내가 한 선택</h4><ul class="done">${li([[f.p_clicked,'모르는 번호가 보낸 택배 문자 링크를 눌렀어요'],[f.threatAnswered,'모르는 번호의 협박 전화를 받았어요 (받지 말고 바로 112)'],[f.spamAnswered>0,`스팸 전화를 ${f.spamAnswered}통 받았어요`],[f.spamClicks>0,`스팸 링크를 ${f.spamClicks}번 더 눌렀어요`]])}</ul>
      <h4>이렇게 피하세요</h4><ul class="tips"><li><b>택배·반송·주소 수정 문자</b>의 링크는 누르지 말고, 택배사 공식 앱이나 홈페이지에서 직접 조회하세요.</li><li>링크를 누르자 <b>무언가 설치</b>되기 시작하면 바로 창을 닫고 비행기 모드로 바꾸세요.</li><li>폰이 <b>혼자 움직이거나 카메라가 저절로 켜지면</b> 원격 조종을 의심하고 초기화하세요.</li><li>협박 전화에 <b>돈을 보내지 말고</b> 바로 112에 신고하세요.</li></ul>`;
  }else{
    h=`<div class="rp-badge bad">!</div><h2>가족 사칭 메신저피싱에 당했어요</h2>
      <p class="rp-lead">“폰이 고장났다”며 다른 번호로 연락해 신분증과 계좌를 받아 가는 수법이에요. 그 정보로 대출을 받고, 내 명의로 해외직구까지 했어요.</p>
      <div class="rp-stats">${box(won(f.lost),'빠져나간 돈')}${box('2,000만 원','내 명의로 실행된 대출')}${box(f.f_parcels+'건','내 이름·번호·주소로 온 해외 택배')}${box('신분증·계좌·비밀번호','넘어간 정보')}</div>
      <h4>내가 한 선택</h4><ul class="done">${li([[true,'모르는 번호의 “아빠 나 폰 고장났어” 문자에 답했어요'],[f.f_steps>=3,'가족 확인 없이 다른 계좌로 환불받는 데 동의했어요'],[f.f_sent,'신분증 사진·계좌번호·비밀번호를 문자로 보냈어요']])}</ul>
      <h4>이렇게 피하세요</h4><ul class="tips"><li>가족이 <b>번호가 바뀌었다·폰이 고장났다</b>고 하면, 원래 번호로 전화하거나 직접 만나서 확인하세요.</li><li><b>신분증 사진·계좌 비밀번호</b>는 가족이 달라고 해도 절대 문자로 보내지 마세요.</li><li>내 이름으로 <b>시킨 적 없는 해외 택배</b>가 오면 개인정보가 도용된 거예요. 관세청에서 개인통관고유부호를 재발급받으세요.</li><li>명의도용이 의심되면 <b>엠세이퍼</b>와 <b>개인정보노출자 사고예방시스템</b>에 바로 등록하세요.</li></ul>`;
  }
  const r=$('#report');r.innerHTML=`<div class="rp">${h}${help}<p class="rp-fine">※ 이 체험에 나온 문자·사이트·전화번호·계좌는 모두 가짜이며 실제로 어디에도 연결되지 않아요.</p><button class="rp-again" id="again">처음부터 다시 하기</button></div>`;
  r.classList.add('on');r.scrollTop=0;$('#again').onclick=()=>window.RESTART();
}

/* ---------- 화면 끄기 ---------- */
$('#offBtn').addEventListener('click',()=>{
  if(S.flooding||S.call||!['lock','pass','home','app'].includes(S.screen))return;
  closeModal();$('#banner').classList.remove('on');
  const o=$('#off');S.screen='off';o.classList.add('shut');
  setTimeout(()=>{o.classList.remove('shut');if(S.screen!=='off')return;layer('off',1);['lock','pass','home','app'].forEach(l=>layer(l,0));S.view=null;S.app=null;chrome()},440);
  chrome();
});

/* ===== 전화 앱 ===== */
const PHONE={
  seg:'all',
  open(){S.missedUnseen=0;S.calls.forEach(c=>c.isNew=false);removeNotis(n=>n.kind==='call');updateBadges();PHONE.render()},
  render(){
    S.view='phone';
    const list=S.calls.filter(c=>PHONE.seg==='all'||c.type==='부재중');
    const rows=list.map(c=>`<div class="crow ${c.type==='부재중'?'miss':''}"><div class="ci">${c.type==='발신'?ic.out:''}</div><div class="cb">
      <div class="cn"><b>${esc(c.name)}${c.count>1?` (${c.count})`:''}</b><small>${c.type==='부재중'?'부재중 · 휴대전화':(c.type+' · '+esc(c.dur))}</small></div>
      <div class="cw">${esc(c.when.replace(/^오늘\s*/,'').replace(/^(\d{1,2}:\d{2})$/,(x)=>ampm(x)))}</div>
      <button class="callbtn" data-call="${esc(c.name)}">${ic.phone(18)}</button></div></div>`).join('');
    const v=setView(`<div class="topbar"><div class="tb"><div style="width:40px"></div><div class="seg"><button class="${PHONE.seg==='all'?'on':''}" data-seg="all">전체</button><button class="${PHONE.seg==='miss'?'on':''}" data-seg="miss">부재중</button></div><div style="width:40px;text-align:right">편집</div></div><div class="lt">최근 기록</div></div>
      <div class="scroll">${rows}</div>
      <div class="tabbar">${['즐겨찾기','최근 기록','연락처','키패드','음성 사서함'].map((n,i)=>`<div class="${i===1?'on':''}"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">${['<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>','<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>','<circle cx="12" cy="9" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5z"/>',[0,1,2].map(r=>[0,1,2].map(q=>`<circle cx="${6+q*6}" cy="${5+r*6}" r="2.2"/>`).join('')).join(''),'<circle cx="7" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 16h10" stroke="currentColor" stroke-width="2"/>'][i]}</svg>${n}</div>`).join('')}</div>`);
    v.onclick=e=>{const s=e.target.closest('[data-seg]');if(s){PHONE.seg=s.dataset.seg;PHONE.render();return}
      const b=e.target.closest('[data-call]');if(b)dial(b.dataset.call)};
  }
};

/* ===== 메모 ===== */
const NOTES={
  list(anim){S.view='notes';
    const v=setView(topbar('메모','',`<span>${ic.compose}</span>`)+`<div class="scroll"><div style="padding:0 20px"><div class="search">${ic.search()} 검색</div></div><div class="ncards">${S.notes.map((n,i)=>`<div class="nk" data-n="${i}"><b>${esc(n.title)}</b><small>${esc(n.date)}  ${esc(n.body.replace(/- \[[ x]\] /g,'').replace(/\n/g,' '))}</small></div>`).join('')}</div></div>`,anim);
    v.onclick=e=>{const n=e.target.closest('[data-n]');if(n)NOTES.open(+n.dataset.n)}},
  open(i,anim='push'){S.view='note';const n=S.notes[i];
    const body=n.body.split('\n').map((l,j)=>{const m=l.match(/^- \[( |x)\] (.*)$/);if(m)return `<div class="ck ${m[1]==='x'?'on':''}" data-ck="${j}"><i></i><span>${esc(m[2])}</span></div>`;return esc(l)+'\n'}).join('');
    const v=setView(topbar('',`<button class="bk" data-back>${ic.back()} 메모</button>`,'')+`<div class="scroll"><div class="nbody"><h2>${esc(n.title)}</h2><div class="nd">${esc(n.date)}</div>${body}</div></div>`,anim);
    v.onclick=e=>{if(e.target.closest('[data-back]')){NOTES.list('pop');return}
      const c=e.target.closest('[data-ck]');if(c){const ls=n.body.split('\n');const j=+c.dataset.ck;ls[j]=ls[j].startsWith('- [x]')?ls[j].replace('- [x]','- [ ]'):ls[j].replace('- [ ]','- [x]');n.body=ls.join('\n');c.classList.toggle('on')}}}
};

/* ===== 사진 ===== */
const PHOTOS={
  open(){S.view='photos';S.viewer=false;
    const groups=[];D.photos.forEach((p,i)=>{const m=+p.date.split('-')[1]+'월';let g=groups.find(x=>x.m===m);if(!g){g={m,items:[]};groups.push(g)}g.items.push(i)});
    const v=setView(topbar('보관함','',`<span style="font-size:15px">선택</span>`)+`<div class="scroll">${groups.map(g=>`<div class="mh">${g.m}</div><div class="pgrid">${g.items.map(i=>`<div data-p="${i}" style="background-image:url(${img(D.photos[i].img)})"></div>`).join('')}</div>`).join('')}<div style="text-align:center;color:#8a8a8e;font-size:13px;margin:22px 0">사진 ${D.photos.length}장</div></div>`);
    v.onclick=e=>{const p=e.target.closest('[data-p]');if(p)PHOTOS.view(+p.dataset.p)}},
  view(i){S.viewer=true;chrome();const p=D.photos[i];const [y,m,d]=p.date.split('-');
    let el=$('#app .viewer');if(!el){el=document.createElement('div');el.className='viewer';$('#app .view').append(el)}
    el.innerHTML=`<div class="vt"><div><b>${esc(p.title)}</b><small>${esc(p.place)} · ${y}년 ${+m}월 ${+d}일</small></div><button data-x style="color:#4da3ff;font-size:16px">닫기</button></div>
     <div class="vi" style="background-image:url(${img(p.img)})"></div><div class="vn"><button data-pv ${i===0?'disabled':''}>‹ 이전</button><span style="color:#888;font-size:13px">${i+1} / ${D.photos.length}</span><button data-nx ${i===D.photos.length-1?'disabled':''}>다음 ›</button></div>`;
    el.onclick=e=>{e.stopPropagation();if(e.target.closest('[data-x]')){el.remove();S.viewer=false;chrome()}
      else if(e.target.closest('[data-pv]')&&i>0)PHOTOS.view(i-1);else if(e.target.closest('[data-nx]')&&i<D.photos.length-1)PHOTOS.view(i+1)}}
};

/* ===== 지도 ===== */
const MW=1600,MH=1600;
function mapSVG(){
  let sd=5;const r=()=>(sd=(sd*9301+49297)%233280)/233280;
  let s=`<svg id="mapCanvas" width="${MW}" height="${MH}" viewBox="0 0 ${MW} ${MH}" xmlns="http://www.w3.org/2000/svg" font-family="Noto Sans KR,sans-serif"><rect width="${MW}" height="${MH}" fill="#f3f1ec"/>`;
  for(let i=0;i<420;i++){const x=r()*MW,y=r()*MH,w=20+r()*50,h=16+r()*40;s+=`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="3" fill="#e9e6df"/>`}
  /* 산(초록) */
  s+=`<ellipse cx="260" cy="520" rx="200" ry="160" fill="#d6ebcc"/><ellipse cx="380" cy="1000" rx="230" ry="150" fill="#d6ebcc"/><ellipse cx="1350" cy="250" rx="160" ry="110" fill="#d6ebcc"/>`;
  /* 도로 */
  const roads=[[0,200,1100,240],[0,430,1000,470],[100,760,900,700],[300,0,330,1300],[560,0,600,1250],[820,0,760,900],[0,0,900,1000],[1100,0,960,520],[600,1250,0,1450]];
  roads.forEach(([a,b,c,d])=>{s+=`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#ddd8cf" stroke-width="22" stroke-linecap="round"/>`});
  roads.forEach(([a,b,c,d])=>{s+=`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#fff" stroke-width="16" stroke-linecap="round"/>`});
  /* 바다 (오른쪽·아래) */
  s+=`<path d="M1180 0 C 1080 220, 1060 380, 1000 520 S 900 760, 830 860 S 620 1080, 420 1200 S 120 1330, 0 1380 V1600 H1600 V0 Z" fill="#aed8f5"/>`;
  s+=`<path d="M1180 0 C 1080 220, 1060 380, 1000 520 S 900 760, 830 860 S 620 1080, 420 1200 S 120 1330, 0 1380" stroke="#cfe6c4" stroke-width="18" fill="none"/>`;
  s+=`<ellipse cx="1260" cy="1050" rx="150" ry="90" fill="#e9e6df"/><ellipse cx="1260" cy="1050" rx="120" ry="66" fill="#d6ebcc"/>`;
  (D.map.labels||[]).forEach(([n,x,y])=>s+=`<text x="${x}" y="${y}" font-size="22" fill="#8b8579" text-anchor="middle" font-weight="500">${esc(n)}</text>`);
  s+=`<text x="1230" y="760" font-size="30" fill="#5a9fd0" font-style="italic" text-anchor="middle">${esc(D.map.water||'')}</text>`;
  D.map.saved.forEach((p,i)=>{s+=`<g data-pin="${i}" style="cursor:pointer" transform="translate(${p.x} ${p.y})"><path d="M0 0c-3-10-15-17-15-29a15 15 0 0130 0C15-17 3-10 0 0z" fill="#03c75a" stroke="#fff" stroke-width="2.5"/><path d="M-5-30h10v12l-5-4-5 4z" fill="#fff"/><text y="20" font-size="15" text-anchor="middle" font-weight="700" fill="#1b5e33" stroke="#fff" stroke-width="4" paint-order="stroke">${esc(p.name)}</text></g>`});
  const c=D.map.current;s+=`<g data-pin="cur" transform="translate(${c.x} ${c.y})"><circle class="me-dot" r="12" fill="#03c75a"/><circle r="30" fill="#03c75a" opacity=".12"/><circle r="11" fill="#03c75a" stroke="#fff" stroke-width="4"/></g>`;
  return s+'</svg>';
}
const MAP={
  x:0,y:0,
  open(){S.view='map';
    const v=setView(`<div class="mapv" id="mapv">${mapSVG()}
      <div class="mtop"><div class="msearch"><button class="mback" data-home>${ic.back('#222')}</button>${ic.search('#03c75a')}<span>장소, 버스, 지하철, 주소 검색</span></div>
      <div class="chips">${['🍴 음식점','☕ 카페','🏪 편의점','🏥 병원','💊 약국'].map(c=>`<span>${c}</span>`).join('')}</div></div>
      <button class="mfab" data-bm style="left:12px;bottom:100px"><svg width="20" height="20" viewBox="0 0 24 24" fill="#03c75a"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg></button>
      <button class="mfab" data-me style="right:12px;bottom:100px"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#03c75a" stroke-width="2.2"><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2" fill="#03c75a"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg></button>
      <div id="mlayer"></div>
      <div class="mtabs">${['지도','주변','저장','길찾기','MY'].map((n,i)=>`<div class="${i===0?'on':''}"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">${['<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" opacity=".9"/>','<circle cx="12" cy="10" r="4"/><path d="M12 22s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z" fill="none" stroke="currentColor" stroke-width="2"/>','<path d="M6 3h12v18l-6-4.5L6 21z"/>','<path d="M4 12h12M12 6l6 6-6 6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>','<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6z"/>'][i]}</svg>${n}</div>`).join('')}</div></div>`);
    MAP.center(D.map.current.x,D.map.current.y,false);
    const mv=$('#mapv');let drag=null;
    mv.addEventListener('pointerdown',e=>{if(e.target.closest('.mtop,.mfab,.mpop,.mcard,.mtabs'))return;
      drag={sx:e.clientX,sy:e.clientY,x:MAP.x,y:MAP.y,moved:false,pin:e.target.closest('[data-pin]')};$('#mapCanvas').classList.remove('anim');mv.setPointerCapture(e.pointerId)});
    mv.addEventListener('pointermove',e=>{if(!drag)return;const dx=(e.clientX-drag.sx)/S.scale,dy=(e.clientY-drag.sy)/S.scale;if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true;MAP.set(drag.x+dx,drag.y+dy)});
    mv.addEventListener('pointerup',()=>{if(!drag)return;const d=drag;drag=null;if(!d.moved&&d.pin){const k=d.pin.dataset.pin;MAP.select(k==='cur'?'cur':+k)}else if(!d.moved){$('#mlayer').innerHTML=''}});
    v.onclick=e=>{
      if(e.target.closest('[data-home]')){goHome();return}
      if(e.target.closest('[data-bm]')){const l=$('#mlayer');if(l.querySelector('.mpop')){l.innerHTML='';return}
        l.innerHTML=`<div class="mpop"><h5>저장한 장소 ${D.map.saved.length}</h5>${D.map.saved.map((p,i)=>`<button data-sp="${i}"><svg width="14" height="14" viewBox="0 0 24 24" fill="#03c75a"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg><span>${esc(p.name)}<small>${esc(p.desc||p.addr)}</small></span></button>`).join('')}</div>`;return}
      if(e.target.closest('[data-me]')){MAP.select('cur');return}
      const sp=e.target.closest('[data-sp]');if(sp){MAP.select(+sp.dataset.sp);return}
      if(e.target.closest('[data-cx]')){$('#mlayer').innerHTML='';return}
      if(e.target.closest('[data-route]'))toast('길찾기는 지금 쓸 수 없어요');
    };
  },
  set(x,y){const vw=390,vh=844;MAP.x=Math.min(0,Math.max(vw-MW,x));MAP.y=Math.min(0,Math.max(vh-MH,y));const c=$('#mapCanvas');if(c)c.style.transform=`translate(${MAP.x}px,${MAP.y}px)`},
  center(px,py,anim){const c=$('#mapCanvas');if(!c)return;c.classList.toggle('anim',!!anim);MAP.set(195-px,400-py)},
  select(k){const p=k==='cur'?D.map.current:D.map.saved[k];MAP.center(p.x,p.y,true);
    $('#mlayer').innerHTML=`<div class="mcard"><div class="mi"><b>${esc(p.name)}</b><small>${esc(p.addr)}${p.desc?' · '+esc(p.desc):''}</small></div><button class="o" data-route>출발</button><button class="o g" data-route>도착</button><button data-cx style="color:#999;font-size:18px;padding:0 4px">✕</button></div>`}
};

/* ===== 네이버 ===== */
const NAVER={
  main(anim){S.view='naver';const w=W();
    const sc=[['메일','✉'],['카페','☕'],['블로그','✎'],['쇼핑','🛍'],['뉴스','📰'],['증권','📈'],['부동산','🏠'],['지도','📍']];
    const v=setView(`<div class="topbar" style="padding-bottom:0"><div class="tb" style="color:#03c75a;font-weight:900;font-size:20px;justify-content:flex-start;gap:8px">${ic.search('#03c75a')}<span style="color:#111;font-weight:700;font-size:17px">검색</span></div></div>
     <div class="scroll"><div class="nv"><div class="nsb" data-s>${ic.search('#03c75a')}<span>검색어를 입력해 주세요</span></div>
     <div class="nsc">${sc.map(([n,e])=>`<div><i style="font-size:21px">${e}</i>${n}</div>`).join('')}</div>
     <div class="wcard"><div><div class="wt">${esc(D.weather.place)} · 오늘</div><div class="wv">${w.temp}</div><div class="wsub">${w.text} · 최고 ${w.hi} / 최저 ${w.lo}</div></div>${wxSVG(S.sunny?'sunny':'')}</div>
     <div class="news"><h4>오늘의 소식</h4>${D.naverNews.map(t=>`<div><i></i><span>${esc(t)}</span></div>`).join('')}</div></div></div>`,anim);
    v.querySelector('.wxi').style.cssText='width:70px;height:54px';
    v.onclick=e=>{if(e.target.closest('[data-s]'))NAVER.search('push')}},
  search(anim){S.view='naverSearch';const list=[...S.naverRecent].reverse();
    const v=setView(`<div class="topbar"><div class="nsb2"><button data-back>${ic.back('#222')}</button><div class="f">검색어를 입력해 주세요</div></div></div>
     <div class="scroll"><div class="rs"><div class="rsh"><span>최근 검색어</span>${list.length?'<button data-all>전체삭제</button>':''}</div>
     ${list.length?list.map(q=>`<div class="rsi">${ic.clock}<span>${esc(q)}</span><button data-del="${esc(q)}">✕</button></div>`).join(''):'<div style="color:#aaa;text-align:center;padding:40px 0;font-size:14px">최근 검색어가 없어요</div>'}</div></div>`,anim);
    v.onclick=e=>{if(e.target.closest('[data-back]')){NAVER.main('pop');return}
      if(e.target.closest('[data-all]')){S.naverRecent=[];NAVER.search();return}
      const d=e.target.closest('[data-del]');if(d){S.naverRecent=S.naverRecent.filter(q=>q!==d.dataset.del);NAVER.search()}}}
};

/* ===== 캘린더 ===== */
const EV=D.calendar.events.map(l=>{const [r,time,title,place]=l.split('|').map(s=>s.trim());const [a,b]=r.split('~');return {s:a,e:b||a,time,title,place}});
const ymd=(y,m,d)=>{const t=new Date(y,m-1,d);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
const CAL={
  open(){S.cal={y:D.calendar.year,m:D.calendar.month,sel:D.calendar.today};CAL.render()},
  render(){S.view='cal';const {y,m,sel}=S.cal;
    const first=new Date(y,m-1,1).getDay(),days=new Date(y,m,0).getDate(),rows=Math.ceil((first+days)/7);
    const isToday=(yy,mm,dd)=>yy===D.calendar.year&&mm===D.calendar.month&&dd===D.calendar.today;
    let weeks='';const cw=(390-16)/7;
    for(let r=0;r<rows;r++){let cells='',ws=null;const dates=[];
      for(let c=0;c<7;c++){const n=r*7+c-first+1;const dt=new Date(y,m-1,n);const key=ymd(y,m,n);dates.push(key);
        const inM=n>=1&&n<=days;const hol=D.calendar.holidays[key];
        const single=EV.some(e=>e.s===e.e&&e.s===key);
        cells+=`<div class="cd ${c===0?'sun':''} ${c===6?'sat':''} ${hol?'hol':''} ${inM?'':'dim'} ${inM&&isToday(y,m,n)?'today':''} ${inM&&n===sel?'sel':''}" ${inM?`data-d="${n}"`:''}><div class="n">${dt.getDate()}</div>${single?'<div class="dt"></div>':''}</div>`}
      let bars='',lane=0;
      EV.filter(e=>e.s!==e.e&&e.e>=dates[0]&&e.s<=dates[6]).forEach((e,ix)=>{let a=dates.findIndex(d=>d>=e.s);let b=-1;dates.forEach((d,i)=>{if(d<=e.e)b=i});if(a<0||b<0)return;
        bars+=`<div class="ebar ${ix%2?'b2':''}" style="left:${8+a*cw+2}px;width:${(b-a+1)*cw-4}px;top:${39+lane*16}px">${e.s>=dates[0]||a===0?esc(e.title):''}</div>`;lane++});
      weeks+=`<div class="cweek">${cells}${bars}</div>`}
    const key=ymd(y,m,sel);const evs=EV.filter(e=>e.s<=key&&e.e>=key);const hol=D.calendar.holidays[key];
    const v=setView(`<div class="topbar"><div class="tb" style="color:#ff3b30"><span>${y}년</span><span style="display:flex;gap:18px">${ic.search('#ff3b30')}<span>＋</span></span></div></div>
      <div class="calh"><b>${m}월</b><div class="cn2"><button data-today>오늘</button></div></div>
      <div class="wk">${['일','월','화','수','목','금','토'].map(d=>`<span>${d}</span>`).join('')}</div>
      <div class="scroll" style="padding-bottom:20px">${weeks}<div class="dayl"><h5>${m}월 ${sel}일 ${['일','월','화','수','목','금','토'][new Date(y,m-1,sel).getDay()]}요일</h5>
       ${hol?`<div class="ev"><i style="background:#ff3b30"></i><div><b>${esc(hol)}</b><small>공휴일</small></div></div>`:''}
       ${evs.length?evs.map(e=>`<div class="ev"><i></i><div><b>${esc(e.title)}</b><small>${esc(e.time)}${e.place?' · '+esc(e.place):''}${e.s!==e.e?` · ${+e.s.slice(5,7)}/${+e.s.slice(8)}~${+e.e.slice(5,7)}/${+e.e.slice(8)}`:''}</small></div></div>`).join(''):(hol?'':'<div class="noev">일정 없음</div>')}</div></div>`);
    v.onclick=e=>{const d=e.target.closest('[data-d]');if(d){S.cal.sel=+d.dataset.d;CAL.render();return}
      const mv=e.target.closest('[data-mv]');if(mv){let mm=m+ +mv.dataset.mv,yy=y;if(mm<1){mm=12;yy--}if(mm>12){mm=1;yy++}S.cal={y:yy,m:mm,sel:1};CAL.render();return}
      if(e.target.closest('[data-today]')){CAL.open()}}
  }
};

/* ===== 날씨 ===== */
const WEA={open(){S.view='weather';const w=W();const hrs=['지금','7시','8시','9시','10시','11시'];
  setView(`<div class="wapp ${S.sunny?'sunny':'cloudy'}"><div class="p">${esc(D.weather.place)}</div><div class="t">${w.temp}</div><div class="c">${w.text}</div><div class="hl">최고:${w.hi} 최저:${w.lo}</div>
   <div class="hourly">${hrs.map((h,i)=>`<div><span>${h}</span><span style="font-size:20px">${S.sunny?'☀️':(i<3?'☁️':'⛅')}</span><span>${parseInt(w.temp)+Math.min(i,4)}°</span></div>`).join('')}</div></div>`);chrome()}};

/* ---------- 크기 맞추기 ---------- */
function fit(){
  const vw=innerWidth,vh=innerHeight;
  let s=Math.min((vw-16)/414,(vh-118)/868,1.08);s=Math.max(.45,s);S.scale=s;
  $('#stage').style.width=414*s+'px';$('#stage').style.height=868*s+'px';dev.style.transform=`scale(${s})`;
}
window.onresize=fit;

$('#sbIcons').innerHTML=sbIcons();
$('#wall').style.backgroundImage=`url(${img(D.wallpaper)})`;
fit();tick();chrome();
window.__S=S;window.__dbg={zombie}; /* 확인용 */
/* ---------- 시작: 이름 입력 ---------- */
S.screen='name';chrome();
const nb=$('#namebox'),ni=$('#nameIn');nb.classList.add('on');setTimeout(()=>ni.focus(),100);
const go=()=>{const n=ni.value.trim()||'나';fillName(n);B.owner=n;document.title=n+'의 iPhone 12';$('#caption').textContent=n+'의 iPhone 12';nb.classList.remove('on');S.screen='off';chrome()};
$('#nameGo').onclick=go;ni.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go()}};
}
