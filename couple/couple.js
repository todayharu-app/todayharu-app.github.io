'use strict';
/* 우리 하루 베타 0.1.1 — 기록은 이 기기의 브라우저에만 저장. 오늘 하루는 ourHaru:v1 요약만 읽는다. */
const KEY='ourHaru:data:v1',SKEY='ourHaru:v1',$=id=>document.getElementById(id),uid=()=>crypto.randomUUID(),modes={wedding:'결혼 준비',dating:'연애',newly:'신혼'},themes=['system','light','dark'];
const CATS=['웨딩홀','스드메','예물·예단','신혼여행','혼수·가전','신혼집','기타'],OWN=['나','파트너','함께'];
const PHASES=[['결혼 날짜 정하기',270],['예산 협의',270],['웨딩홀 상담',240],['스드메 비교',210],['신혼집 준비',180],['혼수 목록 작성',90],['신혼여행 계획',120],['하객 및 청첩장 준비',60],['잔금 확인',7]];
const PRESET=['결혼 날짜 정하기','예산 협의','웨딩홀 상담','스드메 비교','신혼집 준비','혼수 목록 작성','신혼여행 계획','하객 및 청첩장 준비','잔금 확인'];
const blank=()=>({version:1,profile:{me:'',partner:'',wedding:'',start:'',mode:'wedding'},theme:'system',goal:0,tasks:[],events:[],costs:[],logs:[]});
const dateOK=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const str=x=>typeof x==='string'&&x.length<=2000,money=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e12;
const payKinds=["계약금","중도금","잔금","기타"];
function refundSum(c,id){return (c.refunds||[]).filter(r=>r.parent===id).reduce((a,r)=>a+r.amount,0)}
function validRefund(c){return c.refunds===undefined||(Array.isArray(c.refunds)&&c.refunds.length<=300&&new Set(c.refunds.map(r=>r?.id)).size===c.refunds.length&&c.refunds.every(r=>r&&/^[a-zA-Z0-9-]{1,80}$/.test(r.id)&&dateOK(r.date)&&money(r.amount)&&r.amount>0&&(c.payments||[]).some(p=>p.id===r.parent&&r.date>=p.date&&refundSum(c,p.id)<=p.amount)));}
function validPay(c){return c.payments===undefined||(Array.isArray(c.payments)&&c.payments.length<=300&&new Set(c.payments.map(x=>x?.id)).size===c.payments.length&&c.payments.every(x=>x&&/^[a-zA-Z0-9-]{1,80}$/.test(x.id)&&dateOK(x.date)&&money(x.amount)&&x.amount>0&&payKinds.includes(x.kind))&&money(c.legacyPaid)&&validRefund(c)&&c.paid===c.legacyPaid+c.payments.reduce((a,x)=>a+x.amount,0)-(c.refunds||[]).reduce((a,x)=>a+x.amount,0));}
function valid(d){return !!(d&&d.version===1&&d.profile&&['me','partner'].every(k=>str(d.profile[k]))&&['wedding','start'].every(k=>d.profile[k]===''||dateOK(d.profile[k]))&&Object.keys(modes).includes(d.profile.mode)&&themes.includes(d.theme)&&money(d.goal)&&['tasks','events','costs','logs'].every(k=>Array.isArray(d[k])&&d[k].length<=5000&&new Set(d[k].map(x=>x?.id)).size===d[k].length&&d[k].every(x=>x&&str(x.id)&&str(x.title)&&(k==='tasks'?typeof x.done==='boolean'&&OWN.includes(x.owner)&&(!x.date||dateOK(x.date)):dateOK(x.date))&&(k!=='costs'||money(x.plan)&&money(x.paid)&&validPay(x)&&(x.cat===undefined||CATS.includes(x.cat))&&(!x.due||dateOK(x.due))&&(!x.depositDue||dateOK(x.depositDue))&&(!x.middleDue||dateOK(x.middleDue))))));}
let d=blank(),blocked=false,page='홈';
try{const raw=localStorage.getItem(KEY);if(raw){const x=JSON.parse(raw);if(!valid(x))throw Error();d=x}}catch(e){blocked=true}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const won=x=>x.toLocaleString('ko-KR')+'원',man=n=>n>=10000&&n%1000===0?(n/10000).toLocaleString('ko-KR')+'만원':won(n);
const today=()=>{const t=new Date();return [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-')};
const diff=x=>Math.round((Date.parse(x)-Date.parse(today()))/86400000);
const dd=x=>!x?'날짜 설정':diff(x)===0?'D-day':diff(x)>0?'D-'+diff(x):'D+'+(-diff(x));
const md=x=>x?x.slice(5).replace('-','/'):'';
const clone=x=>JSON.parse(JSON.stringify(x));

/* 알림: 대화창이 열려 있으면 그 안에 띄워야 보인다 */
let tt;
function toast(m,act,fn){const t=$('toast'),host=$('editor').open?$('editor'):document.body;if(t.parentNode!==host)host.appendChild(t);t.textContent=m;if(act){const b=document.createElement('button');b.type='button';b.textContent=act;b.onclick=()=>{t.classList.remove('on');fn()};t.appendChild(b)}t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),act?5000:2600)}
const restore=prev=>save(n=>{for(const k of Object.keys(n))delete n[k];Object.assign(n,clone(prev))});

/* 오늘 하루가 읽는 요약 (이름은 넣지 않는다) */
function dues(x=d){return x.costs.filter(c=>c.due&&c.plan>c.paid).map(c=>({id:'due_'+c.id,date:c.due,title:'잔금 · '+c.title,amt:c.plan-c.paid,due:true}))}
function upcoming(n=5){const t=today();return [...d.events.map(e=>({id:e.id,date:e.date,title:e.title})),...dues(),...d.costs.flatMap(c=>[['depositDue','계약금'],['middleDue','중도금']].filter(([k,n])=>dateOK(c[k])&&c.plan>c.paid).map(([k,n])=>({id:k+'_'+c.id,date:c[k],title:n+((c.payments||[]).some(p=>p.kind===n)?' 납부 확인 · ':' 예정 · ')+c.title})))].filter(e=>e.date>=t).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,n)}
const keyDate=()=>d.profile.mode==='dating'?d.profile.start:d.profile.wedding;
function writeSummary(){if(blocked)return;try{const has=d.profile.wedding||d.profile.start||d.tasks.length||d.events.length||d.costs.length||d.logs.length;if(!has){localStorage.removeItem(SKEY);return}const [plan,paid]=totals();localStorage.setItem(SKEY,JSON.stringify({v:1,updatedAt:new Date().toISOString(),mode:d.profile.mode,modeLabel:modes[d.profile.mode],date:keyDate()||'',tasks:{done:d.tasks.filter(x=>x.done).length,total:d.tasks.length},budget:{goal:d.goal,plan,paid},logs:d.logs.slice(-100).map(x=>({id:x.id,date:x.date,title:String(x.title).slice(0,200)})),events:upcoming(20).map(e=>({id:e.id,date:e.date,title:String(e.title).slice(0,40),due:!!e.due})),costs:d.costs.flatMap(c=>[...((c.legacyPaid??c.paid)>0?[{id:c.id,title:String(c.title).slice(0,40),paid:c.legacyPaid??c.paid}]:[]),...(c.payments||[]).map(x=>{const rs=(c.refunds||[]).filter(r=>r.parent===x.id);return {id:x.id,title:(c.title+' · '+x.kind).slice(0,40),paid:x.amount-rs.reduce((a,r)=>a+r.amount,0),date:x.date,rdate:rs.map(r=>r.date).sort().pop()||''}})]).slice(0,400)}))}catch(_){}}

function save(fn){if(blocked){toast('저장이 멈춰 있어요. 우리 탭에서 원본을 먼저 백업해 주세요.');return false}const n=clone(d);fn(n);if(!valid(n)){toast('입력한 내용을 다시 확인해 주세요.');return false}try{localStorage.setItem(KEY,JSON.stringify(n));d=n;$('status').textContent='기기에 저장됨';writeSummary();render();return true}catch(e){toast('저장하지 못했어요. 기기 저장 공간을 확인해 주세요.');return false}}
const btn=(label,action,cls='')=>`<button type="button" ${cls?`class="${cls}"`:''} data-action="${esc(action)}">${esc(label)}</button>`;
const sec=(title,body,cls='')=>`<section ${cls?`class="${cls}"`:''}>${title?`<h2>${title}</h2>`:''}${body}</section>`;
const totals=()=>d.costs.reduce((a,x)=>[a[0]+x.plan,a[1]+x.paid],[0,0]);
const warn=()=>blocked?sec('',`<p><strong>저장된 자료를 읽지 못했어요.</strong></p><p>기존 자료를 덮어쓰지 않도록 저장을 멈춰 두었어요. 우리 탭의 '백업 다운로드'로 원본을 먼저 받아 두세요.</p>`,'warn'):'';
const upList=L=>L.map(e=>`<div class="up"><b>${md(e.date)}</b><span>${e.due?'<span class="tag">잔금</span>':''}${esc(e.title)}${e.due?` <small>${won(e.amt)}</small>`:''}</span></div>`).join('')||'<p class="muted">다가오는 일정이 없어요.</p>';
function item(k,x){
  if(k==='tasks')return `<div class="task"><button type="button" class="chk" data-action="toggle:${esc(x.id)}" aria-pressed="${x.done}" aria-label="${esc(x.title)} ${x.done?'완료 취소':'완료 표시'}"><i aria-hidden="true"></i><span><strong>${esc(x.title)}</strong><small>${esc(x.owner)}${x.date?' · '+esc(x.date):''}</small></span></button>${btn('수정','edit:tasks:'+x.id)}${btn('삭제','del:tasks:'+x.id)}</div>`;
  const sub=k==='costs'?`${x.cat?`<span class="tag">${esc(x.cat)}</span>`:''}${esc(x.date)} · 예상 ${won(x.plan)} · 낸 돈 ${won(x.paid)}${x.due&&x.plan>x.paid?` · 잔금 ${won(x.plan-x.paid)} (${md(x.due)})`:''}`:esc(x.date);
  return `<div class="item"><strong>${esc(x.title)}</strong><small>${sub}</small><div class="row">${btn('수정','edit:'+k+':'+x.id)}${btn('삭제','del:'+k+':'+x.id)}${k==='costs'?btn('납부 내역','payments:'+x.id):''}${k==='logs'?btn('오늘 하루로 복사','copy:'+k+':'+x.id):''}</div></div>`;
}
const list=(k,arr=d[k])=>arr.map(x=>item(k,x)).join('')||'<p class="muted">아직 등록한 내용이 없어요.</p>';
function render(){
  document.documentElement.dataset.theme=d.theme;
  $('nav').innerHTML=['홈','할 일','일정','예산','우리'].map(x=>`<button type="button" data-action="page:${x}" aria-current="${x===page}">${x}</button>`).join('');
  const [plan,paid]=totals(),done=d.tasks.filter(x=>x.done).length;let h=warn();
  if(page==='홈'){const date=keyDate();h+=`<section class="hero"><small>${esc(d.profile.me||'나')} ♥ ${esc(d.profile.partner||'파트너')} · ${modes[d.profile.mode]}</small><b>${dd(date)}</b><p>${esc(date||'우리의 소중한 날짜를 등록해요')}</p><div class="row center">${btn('프로필 설정','profile')}${btn('요약 공유','share')}</div></section><div class="grid">${sec('준비 진행률',`<b>${done}/${d.tasks.length}</b><progress max="${d.tasks.length||1}" value="${done}"></progress>${btn('할 일 보기','page:할 일')}`)}${sec('결혼 예산',`<b>${won(paid)}</b><small>목표 ${won(d.goal)}${plan>paid?' · 남은 잔금 '+won(plan-paid):''}</small>${btn('예산 보기','page:예산')}`)}</div>${sec('다가오는 일정',upList(upcoming(3))+btn('일정 보기','page:일정'))}${sec('함께하는 하루','<p>신혼집 설계와 일상 기록을 이어 가세요. 다가오는 일정과 잔금일은 오늘 하루에도 보여요.</p><a href="../space/">하루 공간 열기</a> · <a href="../">오늘 하루 열기</a>')}`}
  if(page==='할 일'){const missing=PRESET.some(t=>!d.tasks.some(x=>x.title===t));h+=sec('결혼 준비 체크리스트',`<p class="muted">항목을 누르면 완료 표시가 바뀌어요.</p><div class="row">${missing?btn('기본 목록 추가','preset'):''}${btn('할 일 추가','add:tasks')}${btn('결혼일 기준 일정 채우기','timeline')}</div>`+list('tasks'))}
  if(page==='일정'){const ds=dues().sort((a,b)=>a.date.localeCompare(b.date));h+=sec('일정 · 기념일',btn('일정 추가','add:events')+list('events',[...d.events].sort((a,b)=>a.date.localeCompare(b.date))))+(ds.length?sec('잔금 일정',`<p class="muted">예산에 잔금일을 적은 항목이에요. 수정은 예산 탭에서 해요.</p>${upList(ds)}`):'')+sec('우리 기록',btn('기록 추가','add:logs')+list('logs'))}
  if(page==='예산'){const cs=CATS.map(c=>{const L=d.costs.filter(x=>(x.cat||'기타')===c);return L.length?`<div><span>${c}</span><span>낸 돈 ${man(L.reduce((a,x)=>a+x.paid,0))} / 예상 ${man(L.reduce((a,x)=>a+x.plan,0))}</span></div>`:''}).join('');h+=sec('예산 현황',`<p>목표 ${won(d.goal)} · 예상 ${won(plan)} · 낸 돈 ${won(paid)}</p><p>${d.goal?(d.goal>=plan?'목표 안에서 '+won(d.goal-plan)+' 여유가 있어요.':'예상 비용이 목표보다 '+won(plan-d.goal)+' 많아요.'):'목표 예산을 정해 보세요.'}${plan>paid?' 앞으로 낼 잔금은 '+won(plan-paid)+'이에요.':''}</p>${cs?`<div class="cats">${cs}</div>`:''}<p class="muted">낸 돈은 오늘 하루의 '우리 하루' 카드에서 쓴 돈에 넣을 수 있어요. 나눠 낸 돈은 새로 낸 만큼만 들어가요.</p><div class="row">${btn('목표 설정','goal')}${btn('비용 추가','add:costs')}</div>${list('costs')}`)}
  if(page==='우리')h+=sec('프로필 및 모드',btn('프로필 수정','profile')+`<p>${modes[d.profile.mode]} · ${esc(d.profile.me)} / ${esc(d.profile.partner)}</p>`)+sec('함께 보기',`<p class="muted">베타에서는 한 사람이 기록을 관리하고, 상대에게는 요약을 보내 함께 봐요. 백업 파일로 되살리면 기존 자료가 통째로 바뀌니, 두 휴대폰에서 따로 기록하지 마세요.</p>${btn('요약 공유','share')}`)+sec('화면 테마',themes.map((x,i)=>btn(['시스템','라이트','다크'][i],'theme:'+x)).join(''))+sec('백업 및 복원',btn('백업 다운로드','backup')+'<label>백업 파일로 되살리기 (지금 우리 하루 자료가 바뀌어요)<input id="restore" type="file" accept=".json,application/json"></label>');
  $('view').innerHTML=h;
  const r=$('restore');if(r)r.onchange=async()=>{const f=r.files[0];r.value='';try{if(!f||f.size>10e6)throw Error();const x=JSON.parse(await f.text());if(!valid(x))throw Error();modal('백업으로 되살리기','<p>지금 우리 하루 자료를 이 백업 파일로 바꿀까요? 바꾼 뒤 잠깐 동안은 되돌릴 수 있어요.</p>',()=>{const prev=clone(d);if(!save(n=>{for(const k of Object.keys(n))delete n[k];Object.assign(n,x)}))return false;toast('백업으로 되살렸어요.','되돌리기',()=>restore(prev));return true},'바꾸기')}catch(e){toast('우리 하루 백업 파일이 아니에요.')}};
}
let submit;
function modal(title,fields,fn,ok='저장'){$('heading').textContent=title;$('fields').innerHTML=fields;$('ok').textContent=ok;submit=fn;if(!$('editor').open)$('editor').showModal()}
const field=(label,k,v='',type='text',ph='')=>`<label>${label}<input name="${k}" type="${type}" value="${esc(v)}" ${ph?`placeholder="${esc(ph)}"`:''} ${type==='text'?'maxlength="200"':''}></label>`;
const numField=(label,k,v)=>`<label>${label}<input name="${k}" inputmode="numeric" value="${v?esc(v):''}" placeholder="0"></label>`;
const select=(label,k,opts,v)=>`<label>${label}<select name="${k}">${Object.entries(opts).map(([a,b])=>`<option value="${esc(a)}" ${a===v?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
const toNum=v=>{const s=String(v||'').replace(/[^0-9]/g,'');return s?Number(s):0};
function edit(k,id){
  const x=d[k].find(x=>x.id===id)||{id:uid(),title:'',date:k==='tasks'?'':today(),owner:'함께',done:false,plan:0,paid:0,cat:'기타',due:''};
  const names={tasks:'할 일',events:'일정',costs:'비용',logs:'기록'};
  let f=field('내용','title',x.title,'text',k==='costs'?'웨딩홀 계약금':k==='events'?'웨딩홀 투어':'');
  if(k==='tasks')f+=field('날짜 (선택)','date',x.date,'date')+select('담당','owner',{'나':'나','파트너':'파트너','함께':'함께'},x.owner);
  else if(k==='costs')f+=select('분류','cat',Object.fromEntries(CATS.map(c=>[c,c])),x.cat||'기타')+field('계약·결제일','date',x.date,'date')+numField('예상 비용 (원)','plan',x.plan)+((x.payments||x.paid>0)?`<p>지금까지 낸 돈 ${won(x.paid)} · 납부 내역에서 추가하거나 고쳐요.</p>`:numField('지금까지 낸 돈 (원)','paid',x.paid))+field('계약금 예정일 (선택)','depositDue',x.depositDue||'','date')+field('중도금 예정일 (선택)','middleDue',x.middleDue||'','date')+field('잔금일 (선택)','due',x.due||'','date')+'<p class="muted">잔금일을 적으면 일정과 오늘 하루에 자동으로 보여요.</p>';
  else f+=field('날짜','date',x.date,'date');
  modal((d[k].some(y=>y.id===id)?names[k]+' 수정':names[k]+' 추가'),f,o=>{
    const title=String(o.title||'').trim();if(!title){toast('내용을 적어 주세요.');return false}
    if(k!=='tasks'&&!dateOK(o.date)){toast('날짜를 골라 주세요.');return false}
    const y={...x,title,date:o.date||''};if(k==='tasks'){y.owner=OWN.includes(o.owner)?o.owner:'함께'}
    if(k==='costs'){y.plan=toNum(o.plan);y.paid=(x.payments||x.paid>0)?x.paid:toNum(o.paid);y.cat=CATS.includes(o.cat)?o.cat:'기타';y.due=dateOK(o.due)?o.due:'';y.depositDue=dateOK(o.depositDue)?o.depositDue:'';y.middleDue=dateOK(o.middleDue)?o.middleDue:''}
    else{delete y.plan;delete y.paid;delete y.cat;delete y.due}
    if(k!=='tasks'){delete y.owner;delete y.done}
    return save(n=>{const i=n[k].findIndex(z=>z.id===x.id);if(i<0)n[k].push(y);else n[k][i]=y})});
}
function shareText(){const date=keyDate(),[plan,paid]=totals(),done=d.tasks.filter(x=>x.done).length,L=upcoming(5);return ['우리 하루 · '+modes[d.profile.mode],date?`${dd(date)} (${date})`:'',d.tasks.length?`준비 ${done}/${d.tasks.length} 완료`:'',d.goal||plan?`예산: 낸 돈 ${man(paid)} / 예상 ${man(plan)}${d.goal?' / 목표 '+man(d.goal):''}`:'',L.length?'다가오는 일정':'',...L.map(e=>`- ${md(e.date)} ${e.title}${e.due?' '+man(e.amt):''}`)].filter(Boolean).join('\n')}
function showText(title,text){modal(title,`<label>길게 눌러 복사해 주세요<textarea readonly rows="8">${esc(text)}</textarea></label>`,()=>true,'닫기')}
async function copyText(text,ok){try{await navigator.clipboard.writeText(text);toast(ok);return true}catch(_){showText('복사하기',text);return false}}
$('edit').onsubmit=e=>{e.preventDefault();if(submit&&submit(Object.fromEntries(new FormData(e.target)))!==false)$('editor').close()};
$('cancel').onclick=()=>$('editor').close();
$('editor').addEventListener('close',()=>{const t=$('toast');if(t.parentNode!==document.body)document.body.appendChild(t)});
document.addEventListener('click',async e=>{
  const a=e.target.closest('[data-action]')?.dataset.action;if(!a)return;
  const [op,k,id]=a.split(':');
  if(op==='page'){page=k;render();scrollTo(0,0)}
  if(op==='profile')modal('우리 프로필',field('나','me',d.profile.me)+field('파트너','partner',d.profile.partner)+field('결혼 예정일','wedding',d.profile.wedding,'date')+field('연애 시작일','start',d.profile.start,'date')+select('모드','mode',modes,d.profile.mode),o=>save(n=>n.profile={me:String(o.me||'').trim().slice(0,30),partner:String(o.partner||'').trim().slice(0,30),wedding:dateOK(o.wedding)?o.wedding:'',start:dateOK(o.start)?o.start:'',mode:modes[o.mode]?o.mode:'wedding'}));
  if(op==='goal')modal('목표 예산',numField('금액 (원)','goal',d.goal),o=>save(n=>n.goal=toNum(o.goal)));
  if(op==='refund'){const c=d.costs.find(z=>z.id===k),x=c?.payments?.find(z=>z.id===id);if(!x)return;const left=x.amount-refundSum(c,id);if(!left)return toast('전액 환불된 납부예요.');modal('환불 기록',`<p>실제로 돌려받은 돈을 적어요. 잘못 입력한 기록은 정정 기능이 추가될 때까지 보존해 주세요.</p><p>돌려받을 수 있는 금액 ${won(left)}</p>`+field('실제 환불일','date',today(),'date')+numField('환불액','amount',left),o=>{const amount=toNum(o.amount);if(!amount||amount>left||!dateOK(o.date)||o.date<x.date){toast('환불액은 '+won(left)+' 이하, 환불일은 결제일 이후로 적어 주세요.');return false};return save(n=>{const z=n.costs.find(v=>v.id===k);(z.refunds??=[]).push({id:uid(),parent:id,date:o.date,amount});z.paid-=amount})},'환불 기록 추가');return}
  if(op==='paydel'||op==='refdel'){toast('결제 이력은 보존해요. 실제 환불은 환불 기록으로 추가해 주세요.');return}
  if(false){const prev=clone(d);if(save(n=>{const c=n.costs.find(z=>z.id===k);if(!c)return;if(op==='paydel'){const x=(c.payments||[]).find(z=>z.id===id);if(!x)return;const rs=(c.refunds||[]).filter(r=>r.parent===id).reduce((a,r)=>a+r.amount,0);c.payments=c.payments.filter(z=>z.id!==id);c.refunds=(c.refunds||[]).filter(r=>r.parent!==id);c.paid-=x.amount-rs}else{const r=(c.refunds||[]).find(z=>z.id===id);if(!r)return;c.refunds=c.refunds.filter(z=>z.id!==id);c.paid+=r.amount}})){$('editor').close();toast(op==='paydel'?'납부를 지웠어요. 이미 쓴 돈에 넣었다면 오늘 하루 카드에서 환불로 맞출 수 있어요.':'환불 기록을 지웠어요.','되돌리기',()=>restore(prev))}return}
  if(op==='payments'){const c=d.costs.find(x=>x.id===k);if(!c)return;modal('납부 내역 · '+c.title,`<p>처음에 적은 낸 돈 ${won(c.legacyPaid??c.paid)}</p>${(c.payments||[]).map(x=>`<div class="task"><span class="chk"><span><strong>${esc(x.kind)} · ${won(x.amount)}</strong><small>${esc(x.date)} · 환불 ${won(refundSum(c,x.id))}</small></span></span>${btn('환불','refund:'+c.id+':'+x.id)}</div>${(c.refunds||[]).filter(r=>r.parent===x.id).map(r=>`<div class="task"><span class="chk"><span><strong>└ 환불 ${won(r.amount)}</strong><small>${esc(r.date)}</small></span></span></div>`).join('')}`).join('')}<p class="muted">새로 낸 돈만 추가하세요. 추가한 납부는 오늘 하루 카드에서 결제일 그대로 쓴 돈에 넣을 수 있어요.</p>`+select('납부 종류','kind',Object.fromEntries(payKinds.map(x=>[x,x])),'계약금')+field('실제 결제일','date',today(),'date')+numField('실제 결제액','amount',0),o=>{const amount=toNum(o.amount);if(!amount||!dateOK(o.date)||!payKinds.includes(o.kind)){toast('결제일과 결제액을 확인해 주세요.');return false};return save(n=>{const x=n.costs.find(z=>z.id===k);if(!x.payments){x.legacyPaid=x.paid;x.payments=[]}x.payments.push({id:uid(),kind:o.kind,date:o.date,amount});x.paid+=amount})},'납부 추가')}
  if(op==='add'||op==='edit')edit(k,id);
  if(op==='del'&&k==='costs'&&d.costs.some(x=>x.id===id&&(x.paid>0||x.payments?.length||x.refunds?.length))){toast('납부 이력이 있는 비용은 삭제할 수 없어요.');return}
  if(op==='del'){const prev=clone(d);if(save(n=>n[k]=n[k].filter(x=>x.id!==id)))toast('지웠어요.','되돌리기',()=>restore(prev))}
  if(op==='toggle')save(n=>{const x=n.tasks.find(x=>x.id===k);if(x)x.done=!x.done});
  if(op==='theme')save(n=>n.theme=k);
  if(op==='timeline'){if(!d.profile.wedding)return toast('결혼 예정일을 먼저 설정해 주세요.');modal('결혼일 기준 일정 채우기','<p>기본 할 일을 추가하고, 날짜가 비어 있는 기본 항목에 결혼일 기준 날짜를 넣어요. 이미 지난 날짜는 오늘로 넣고, 결혼 날짜 정하기는 완료로 표시해요.</p><p class="muted">직접 넣은 날짜는 바꾸지 않아요.</p>',()=>{const prev=clone(d),t=today();let n=0,past=0;const ok=save(m=>{for(const [title,days] of PHASES){let date=new Date(Date.parse(m.profile.wedding)-days*86400000).toISOString().slice(0,10);if(date<t){date=t;past++}let x=m.tasks.find(q=>q.title===title);if(!x){x={id:uid(),title,date,owner:'함께',done:false};m.tasks.push(x);n++}else if(!x.date){x.date=date;n++}if(title==='결혼 날짜 정하기')x.done=true}});if(ok)toast(n+'개 날짜를 채웠어요.'+(past?' 지난 일정은 오늘로 넣었어요.':''),'되돌리기',()=>restore(prev));return ok},'채우기')}
  if(op==='preset')save(n=>{for(const title of PRESET)if(!n.tasks.some(x=>x.title===title))n.tasks.push({id:uid(),title,date:'',owner:'함께',done:false})});
  if(op==='backup'){const raw=blocked?localStorage.getItem(KEY):JSON.stringify(d,null,2);const url=URL.createObjectURL(new Blob([raw||''],{type:'application/json'}));const l=document.createElement('a');l.href=url;l.download='our-haru-'+today()+'.json';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('백업 파일을 받았어요.')}

  if(op==='copy'){const x=d[k].find(x=>x.id===id);if(!x)return;await copyText(x.date+' '+x.title+(k==='costs'?' '+won(x.paid):''),'복사했어요. 오늘 하루에 붙여 넣으세요.')}
  if(op==='share'){const text=shareText();if(navigator.share){try{await navigator.share({title:'우리 하루',text});return}catch(err){if(err&&err.name==='AbortError')return}}await copyText(text,'요약을 복사했어요. 메신저에 붙여 넣으세요.')}
});
render();writeSummary();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{$('status').textContent='오프라인 준비 실패'});

;;
