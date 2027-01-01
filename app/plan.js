/* 도면 자동 견적 화면. 업무 앱 안(iframe)에서 열리면 AI와 저장을 앱에 부탁하고, 혼자 열리면 AI 없이 쓴다. */
{
const{won}=GN,C=PLAN,cfg=GN.load(),$=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
document.body.insertAdjacentHTML('afterbegin',GN.pageDefs);
const PR=Object.fromEntries(cfg.products.map(p=>[p.id,p]));
const uid=()=>Math.random().toString(36).slice(2,9);
const fresh=()=>({v:1,pkg:'',rooms:[],moved:{},opts:[],extra:[],width:0,cust:{name:'',site:''}});
let S=fresh(),step=1,img=null,cur=null,mk=null,zoom=false,busy=false;
/* img: {url, W, H} 긴 변을 1100으로 맞춘 좌표. 그림 자체는 더 크게 둔다 */

/* ── 업무 앱과 주고받기 ── */
const inApp=parent!==window,wait={};let host={ai:false,save:false,has:0};
const ask=(t,d={})=>new Promise((ok,no)=>{const id=uid();wait[id]={ok,no};parent.postMessage({gnplan:t,id,...d},location.origin)});
addEventListener('message',async e=>{if(e.source!==parent||e.origin!==location.origin||!e.data)return;const d=e.data;
  if(d.re&&wait[d.re]){const w=wait[d.re];delete wait[d.re];d.err?w.no(new Error(d.err)):w.ok(d.val);return}
  if(d.gnplan==='back'){const q=$('.sheet');if(q)q.remove();else if(step>1)go(step-1);else $('#close').click();return}
  if(d.gnplan==='open'){host=d.host||host;if(d.state)try{S=Object.assign(fresh(),JSON.parse(d.state))}catch(x){}if(d.cust)S.cust=Object.assign({},S.cust,d.cust);if(d.blob)await load(d.blob,!S.rooms.length);else draw()}});

let tt;const toast=(m,ms=2600)=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,ms)};
const sheet=h=>{$('.sheet')?.remove();const d=document.createElement('div');d.className='sheet';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.innerHTML=`<div>${h}</div>`;d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-x]'))d.remove()});document.body.append(d);d.querySelector('button,input,select')?.focus();return d};

/* ── 1. 도면 ── */
async function load(blob,auto=true){
  let bm;try{bm=await createImageBitmap(blob)}catch(e){toast('이 파일은 열 수 없어요. 사진(JPG·PNG)으로 올려 주세요',4000);draw();return}
  const L=Math.max(bm.width,bm.height),k=1100/L,W=Math.round(bm.width*k),H=Math.round(bm.height*k),hi=Math.min(2,Math.max(1,L/1100));
  const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});c.width=W;c.height=H;x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(bm,0,0,W,H);mk=C.mask(x.getImageData(0,0,W,H));
  const g=document.createElement('canvas');g.width=Math.round(W*hi);g.height=Math.round(H*hi);const y=g.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,g.width,g.height);y.drawImage(bm,0,0,g.width,g.height);
  img={url:g.toDataURL('image/jpeg',.88),W,H,blob};
  if(auto){S.rooms=[];S.moved={};cur=null}step=S.rooms.length?3:2;draw();if(auto&&host.ai)aiRooms()}
const PROMPT=`이미지는 한국 아파트 평면도입니다. 조명을 배치할 방을 찾아 JSON 하나로만 답하세요. 설명이나 코드블록 없이.
type은 living(거실), kitchen(주방·식당), master(안방, 가장 큰 침실), bed1, bed2, bed3(나머지 침실), hall(현관과 복도), bath1(공용욕실), bath2(안방 욕실), etc(드레스룸·알파룸 등) 중 하나. 발코니, 실외기실, 창고는 빼세요.
거실과 주방이 이어져 있으면 겹치지 않게 나누세요. box는 방 안쪽 벽선 기준으로 이미지 전체에 대한 퍼센트(0~100)입니다. window는 그 방에서 바깥 창문이 있는 쪽(up, down, left, right, 모르면 down)입니다.
livingWidthM은 도면에 거실 가로 치수가 적혀 있을 때만 미터로 적고, 없으면 0으로 두세요. 추측하지 마세요.
{"rooms":[{"type":"living","box":{"x":0,"y":0,"w":0,"h":0},"window":"down"}],"livingWidthM":0}`;
async function aiRooms(){if(busy||!img)return;busy=true;draw();const src=img;
  try{const r=await ask('ai',{prompt:PROMPT,blob:img.blob});if(img!==src)return;const used=new Set(),out=[];
    (Array.isArray(r&&r.rooms)?r.rooms:[]).forEach(q=>{const t=C.T[q&&q.type],b=q&&q.box;if(!t||!b||(used.has(t.id)&&!t.many))return;const n=['x','y','w','h'].map(k=>Number(b[k]));if(n.some(v=>!Number.isFinite(v))||n[2]<2||n[3]<2)return;
      const x=C.clamp(n[0],0,98)*img.W/100,y=C.clamp(n[1],0,98)*img.H/100;let rect=[x,y,Math.min(n[2]*img.W/100,img.W-x),Math.min(n[3]*img.H/100,img.H-y)];
      if(!['living','kitchen','hall'].includes(t.id))rect=C.snap(mk,rect);used.add(t.id);out.push(mkRoom(t.id,rect,{up:'U',left:'L',right:'R'}[q.window]||'D'))});
    if(!out.length)throw new Error('empty');if(S.rooms.length)toast('직접 잡은 방이 있어 AI 결과를 넣지 않았어요',3500);else{S.rooms=out;if(Number(r.livingWidthM)>1&&Number(r.livingWidthM)<12&&!S.width)S.width=Number(r.livingWidthM);C.defaults(cfg,S);toast(`방 ${out.length}곳을 찾았어요. 맞는지 확인해 주세요`)}}
  catch(e){toast('AI가 방을 찾지 못했어요. 방을 하나씩 눌러 주세요',4000)}finally{busy=false;draw()}}

/* ── 2. 방 ── */
const mkRoom=(type,rect,win='D',seed)=>({id:uid(),type,n:C.T[type].n,rect,win,flip:false,sel:null,seed:seed||[rect[0]+rect[2]/2,rect[1]+rect[3]/2]});
const pickType=(title,r,cb)=>{const used=new Set(S.rooms.filter(x=>x!==r).map(x=>x.type));const d=sheet(`<h2>${title}</h2><div class="tys">${C.TYPES.filter(t=>t.many||!used.has(t.id)).map(t=>`<button class="btn" data-t="${t.id}">${t.n}</button>`).join('')}</div><button class="btn wide" data-x>취소</button>`);d.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b){d.remove();cb(b.dataset.t)}})};
function addAt(x,y){const g=C.grow(mk,x,y);let rect=g.rect;if(rect[2]<30||rect[3]<30)rect=[C.clamp(x-70,0,img.W-140),C.clamp(y-60,0,img.H-120),140,120];
  pickType('이 방은 어디인가요?',null,t=>{
    /* 거실과 주방처럼 벽 없이 이어진 방: 누른 두 자리의 가운데에서 나눈다 */
    const o=S.rooms.find(r=>C.iou(r.rect,rect)>.5);
    if(o){const[a,b]=o.seed,v=Math.abs(y-b)>=Math.abs(x-a),i=v?1:0,cut=Math.round(((v?y:x)+(v?b:a))/2),lo=rect.slice(),hi=rect.slice();lo[i+2]=cut-rect[i];hi[i]=cut;hi[i+2]=rect[i]+rect[i+2]-cut;const first=(v?y:x)<cut;rect=first?lo:hi;o.rect=first?hi:lo}
    const r=mkRoom(t,rect,'D',[x,y]);S.rooms.push(r);C.defaults(cfg,S,r);cur=r.id;draw();if(o)toast('벽 없이 이어진 곳이라 반으로 나눴어요. 모서리를 끌어 맞춰 주세요',3800)})}

/* ── 그림 ── */
const room=()=>S.rooms.find(r=>r.id===cur)||null;
const vb=()=>{const r=zoom&&room();if(!r)return`0 0 ${img.W} ${img.H}`;const p=36;return`${r.rect[0]-p} ${r.rect[1]-p} ${r.rect[2]+p*2} ${r.rect[3]+p*2}`};
const ORDER={well:0,bar:1,line:1,tv:1,down:2,multi:2,fan:3};
const lights=A=>A.slice().sort((a,b)=>ORDER[GN.CAT[a.p.icon]]-ORDER[GN.CAT[b.p.icon]]).map(a=>`<g data-key="${esc(a.key)}">${GN.draw(a.p,a.pts,{toward:[a.room.rect[0]+a.room.rect[2]/2,a.room.rect[1]+a.room.rect[3]/2],vert:a.pl&&a.pl.vert})}</g>`).join('');
const MOVE={spot:1,wide:1,multi:1,fan:1};
const grips=(A,r)=>A.filter(a=>a.room===r).map(a=>MOVE[a.p.icon]?a.pts.map((p,i)=>`<circle class="g" data-k="${esc(a.key)}" data-i="${i}" cx="${p[0]}" cy="${p[1]}" r="20" fill="#000" fill-opacity="0"/>`).join(''):a.pts.length===2?[0,1].map(i=>`<circle class="g h" data-k="${esc(a.key)}" data-i="${i}" cx="${a.pts[i][0]}" cy="${a.pts[i][1]}" r="8"/>`).join(''):'').join('');
const roomSvg=(r,edit)=>{const[x,y,w,h]=r.rect,on=r.id===cur;return`<g class="rm${on?' on':''}" data-r="${r.id}"><rect class="b" x="${x}" y="${y}" width="${w}" height="${h}"/><text x="${x+w/2}" y="${y+h/2+8}" font-size="${Math.min(26,w/4)}">${esc(r.n)}</text>${edit&&on?[[x,y,'lt'],[x+w,y,'rt'],[x,y+h,'lb'],[x+w,y+h,'rb']].map(([a,b,k])=>`<circle class="h" data-c="${k}" cx="${a}" cy="${b}" r="15"/>`).join(''):''}</g>`};
const planSvg=(inner,box)=>`<svg id="pl" xmlns="http://www.w3.org/2000/svg" viewBox="${box||vb()}" role="img" aria-label="도면"><image href="${img.url}" width="${img.W}" height="${img.H}"/>${inner}</svg>`;

/* ── 화면 ── */
const canGo=n=>n===1||!!img&&(n===2||S.rooms.length>0);
const sel=(attr,list,v)=>`<select ${attr}>${list.map(([i,n])=>`<option value="${esc(i)}"${i===v?' selected':''}>${esc(n)}</option>`).join('')}</select>`;
const pr=n=>n?won(n):'0원';
function draw(){const y=scrollY;
  document.querySelectorAll('nav button').forEach(b=>{const n=+b.dataset.go;b.disabled=!canGo(n);n===step?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')});
  const k=img&&S.rooms.length?C.calc(cfg,S):null;
  app.innerHTML=step===1?v1():step===2?v2():step===3?v3(k):v4(k);
  $('#bar').hidden=step===1&&!img;$('#bs').textContent=step<3?(S.rooms.length?`방 ${S.rooms.length}곳`:'방을 눌러 주세요'):'예상 금액 (부가세 별도)';$('#bt').textContent=step<3||!k?'':won(k.sub);
  const nx=$('#next');nx.hidden=step===4;nx.disabled=!canGo(step+1)||busy;scrollTo(0,y)}
const v1=()=>`<h2>고객 도면을 올려 주세요</h2><p class="note">네이버 평면도 캡처나 분양 도면처럼 벽이 진하게 보이는 그림이 가장 잘 맞아요.</p><label class="drop"><input type="file" id="file" accept="image/*">사진에서 도면 고르기</label>${img?`<div class="stage">${planSvg('',`0 0 ${img.W} ${img.H}`)}</div><p class="note">다른 도면을 올리면 방과 조명을 처음부터 다시 잡아요.</p>`:''}${inApp?'':'<p class="note">도면은 이 기기 안에서만 쓰고 어디에도 올리지 않아요.</p>'}`;
const v2=()=>{const r=room();return`<h2>방을 확인해 주세요</h2><p class="note">${busy?'AI가 방을 찾는 중이에요…':'도면에서 방 안쪽을 누르면 벽에 맞춰 네모가 생겨요. 네모 모서리를 끌면 크기를 고치고, 고른 네모 안을 한 번 더 누르면 거실과 주방처럼 이어진 방을 나눠요.'}</p><div class="stage">${planSvg(S.rooms.map(x=>roomSvg(x,1)).join(''),`0 0 ${img.W} ${img.H}`)}</div>
${r?`<div class="card"><h3>${esc(r.n)}</h3><div class="row"><span>창문 쪽<small>커튼박스 조명이 들어갈 벽</small></span>${sel('data-win',[['D','아래'],['U','위'],['L','왼쪽'],['R','오른쪽']],r.win)}</div>${r.type==='living'?`<div class="row"><span>TV 벽 좌우 바꾸기</span><input type="checkbox" class="ck" data-flip aria-label="TV 벽 좌우 바꾸기"${r.flip?' checked':''}></div>`:''}<div class="acts"><button class="btn sm" data-a="rename">방 이름 바꾸기</button><button class="btn sm" data-a="delroom">이 방 지우기</button></div></div>`:''}
${host.ai&&!busy&&!S.rooms.length?'<button class="btn wide" data-a="ai">AI로 방 찾기</button>':''}
<label class="f"><span>거실 가로 길이 (m). 우물조명 광폭 추가금을 판단해요</span><input class="in" id="wid" inputmode="decimal" placeholder="예: 4.5" value="${S.width||''}"></label>`};
const v3=k=>{if(!room())cur=S.rooms[0].id;const r=room(),s=r.sel,A=k.A.filter(a=>a.room===r),inc=A.filter(a=>a.inc);
  const downs=cfg.products.filter(p=>!p.pkgUse&&(p.icon==='spot'||p.icon==='wide')),by={};C.slots(cfg,r).forEach(pl=>{const c=GN.catOfPl(cfg,pl);(by[c]=by[c]||[]).push(pl)});
  const row=pl=>{const key=r.id+'|'+pl.id,got=inc.find(a=>a.key===key);if(got)return`<div class="row"><span>${esc(pl.cat?got.p.name:GN.labelOf(pl,got.p))}</span><small>패키지 포함</small></div>`;
    if(pl.cat)return`<div class="row"><span>${GN.CATN[pl.cat]}</span>${sel(`data-pick="${pl.id}" aria-label="${GN.CATN[pl.cat]}"`,[['','선택 안 함'],...GN.choices(cfg,pl).map(p=>[p.id,`${p.name} · ${pr(p.price)}`])],s.pick[pl.id]||'')}</div>`;
    const p=PR[pl.prod];if(!p)return'';const q=p.unit==='개'?pl.pts.length:1;return`<div class="row"><span>${esc(GN.labelOf(pl,p))}${p.unit==='개'?` ${q}개`:''}<small>${won(p.price*q)}</small></span><input type="checkbox" class="ck" data-on="${pl.id}" aria-label="${esc(GN.labelOf(pl,p))}"${s.pick[pl.id]?' checked':''}></div>`};
  const fan=A.some(a=>a.p.icon==='fan'),ps=C.papers(cfg,S,r,k.pkg),sws=r.type==='living'&&k.pkg?[['',k.pkg.sw||'패키지 스위치'],...(k.pkg.swUp||[]).map(u=>['pkg:'+u.id,`${u.name} · ${pr(u.price)}`])]:[['','선택 안 함'],...(cfg.switches||[]).filter(w=>C.T[r.type].t&&(!w.rooms||!w.rooms.length||w.rooms.includes(C.T[r.type].t))).map(w=>[w.id,`${w.name} · ${w.price==null?'상담':won(w.price)}`])];
  const os=r.type==='living'?cfg.options.filter(o=>C.optOk(o,S,k.pkg,A.some(a=>GN.CAT[a.p.icon]==='well'))):[];
  return`<label class="f"><span>패키지</span>${sel('id="pkg"',[['','패키지 없이 고르기'],...cfg.packages.map(p=>[p.id,`${p.name} · ${won(p.price)}`])],S.pkg)}</label>
<div class="stage">${planSvg((zoom?'':`<rect x="${r.rect[0]}" y="${r.rect[1]}" width="${r.rect[2]}" height="${r.rect[3]}" fill="none" stroke="#1b1a17" stroke-width="2" stroke-dasharray="8 6"/>`)+lights(k.A)+S.rooms.filter(x=>x!==r).map(x=>`<rect class="go" data-r="${x.id}" x="${x.rect[0]}" y="${x.rect[1]}" width="${x.rect[2]}" height="${x.rect[3]}" fill="#000" fill-opacity="0"/>`).join('')+grips(k.A,r))}</div>
<div class="acts" style="margin-top:0"><button class="btn sm" data-a="zoom" aria-pressed="${zoom}">${zoom?'전체 도면 보기':'이 방 크게 보기'}</button>${A.some(a=>S.moved[a.key])?'<button class="btn sm" data-a="undo">자리 처음대로</button>':''}</div>
<div class="chips">${S.rooms.map(x=>`<button data-r="${x.id}" aria-pressed="${x===r}">${esc(x.n)}</button>`).join('')}</div>
<div class="card"><h3>${esc(r.n)}</h3><p class="note">도면의 조명을 손가락으로 끌면 자리가 바뀌어요.</p>
${inc.filter(a=>a.pl.pkgOnly).map(a=>`<div class="row"><span>${esc(a.p.name)}${a.p.unit==='개'?` ${a.pts.length}개`:''}</span><small>패키지 포함</small></div>`).join('')}
<div class="row"><span>${inc.some(a=>['down','multi'].includes(GN.CAT[a.p.icon]))?'다운라이트 추가':'다운라이트'}</span><span class="st"><button data-a="dn" aria-label="하나 빼기">−</button><output>${s.n}</output><button data-a="up" aria-label="하나 더하기">＋</button></span></div>
${s.n?`<div class="row"><span>다운라이트 종류</span>${sel('id="down" aria-label="다운라이트 종류"',downs.map(p=>[p.id,`${p.name.replace('2인치 ','')} · ${won(p.price)}`]),s.down)}</div>`:''}
${['well','fan','bar','multi','line','tv'].flatMap(c=>by[c]||[]).map(row).join('')}
${fan&&ps.length?`<div class="row"><span>실링팬 도배</span>${sel('id="pap" aria-label="실링팬 도배"',[['','골라 주세요'],...ps.map(x=>[x.id,`${x.name} · ${pr(x.price)}`])],s.paper)}</div>`:''}
${sws.length>1?`<div class="row"><span>스위치</span>${sel('id="sw" aria-label="스위치"',sws,s.sw)}</div>`:''}
${os.map(o=>`<div class="row"><span>${esc((o.names&&o.names.living)||o.name)}<small>${o.price<0?'−'+won(-o.price):won(o.price)}</small></span><input type="checkbox" class="ck" data-opt="${o.id}" aria-label="${esc(o.name)}"${S.opts.includes(o.id)?' checked':''}></div>`).join('')}</div>${warns(k)}`};
const warns=k=>k.warn.length?`<div class="warn">${k.warn.map(w=>`<p>· ${esc(w)}</p>`).join('')}</div>`:'';
const rows=k=>k.L.map(l=>`<tr><td>${esc(l.name)}${l.room?`<br><small class="note">${esc(l.room)}</small>`:''}</td><td class="n">${l.qty}</td><td class="n">${won(l.qty*l.price)}</td></tr>`).join('');
const sums=k=>`<tr><td colspan="2">공급가액</td><td class="n">${won(k.sub)}</td></tr><tr><td colspan="2">부가세 10%</td><td class="n">${won(k.vat)}</td></tr><tr><td colspan="2">합계 (부가세 포함)</td><td class="n">${won(k.total)}</td></tr>`;
const v4=k=>`<h2>견적을 확인해 주세요</h2>${warns(k)}<div class="stage">${planSvg(lights(k.A),`0 0 ${img.W} ${img.H}`)}</div>
<table><thead><tr><th>품목</th><th class="n">수량</th><th class="n">금액</th></tr></thead><tbody>${rows(k)}</tbody><tfoot>${sums(k)}</tfoot></table>
<div class="card"><h3>직접 추가·할인</h3>${S.extra.map((e,i)=>`<div class="row"><span>${esc(e.name)}<small>${Number(e.price)<0?'−'+won(-e.price):won(e.price)}</small></span><button class="btn sm" data-a="xdel" data-i="${i}">빼기</button></div>`).join('')}<label class="f"><span>품목</span><input class="in" id="xn" placeholder="예: 현장 할인"></label><label class="f"><span>금액 (할인은 앞에 − 를 붙여 주세요)</span><input class="in" id="xp" inputmode="text" placeholder="예: -50000"></label><button class="btn wide" data-a="xadd">추가</button></div>
<div class="card"><h3>견적서에 넣을 정보</h3><label class="f"><span>고객명</span><input class="in" data-cu="name" value="${esc(S.cust.name)}"></label><label class="f"><span>현장명</span><input class="in" data-cu="site" value="${esc(S.cust.site)}"></label></div>
<div class="acts">${host.save?'<button class="btn acc" data-a="save">이 상담에 저장</button>':''}<button class="btn ink" data-a="print">견적서 PDF</button><button class="btn" data-a="img">배치도 이미지</button></div><p class="note">현장 확인 전 예상 견적이에요. 조명 위치는 배선과 천장 구조를 보고 확정해 주세요.</p>`;

/* ── 내보내기 ── */
const legend=A=>{const m=new Map();A.forEach(a=>{const e=m.get(a.p.id)||{p:a.p,n:0};e.n+=a.p.unit==='개'?a.pts.length:1;m.set(a.p.id,e)});return[...m.values()]};
function paper(){const k=C.calc(cfg,S),co=cfg.company||{},d=new Date(),day=`${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}`;
  $('#paper').innerHTML=`<section><h1>예상 견적서</h1><p>현장 확인 전 예상 견적 · 최종 금액은 상담 후 확정</p><div class="two"><div><b>고객</b><br>고객명 ${esc(S.cust.name||'-')}<br>현장명 ${esc(S.cust.site||'-')}<br>작성일 ${day}</div><div><b>공간누리 / ${esc(co.ceo)}</b><br>연락처 ${esc((cfg.support||{}).tel)}<br>사업자번호 ${esc(co.biz)}<br>${esc(co.extra)}</div></div><table><thead><tr><th>품목</th><th class="n">수량</th><th class="n">금액</th></tr></thead><tbody>${rows(k)}</tbody><tfoot>${sums(k)}</tfoot></table><ol><li>발행일로부터 14일간 유효하며 현장 조건에 따라 금액이 달라질 수 있습니다.</li><li>패키지에 포함된 품목의 중복 선택 여부는 상담 시 확인합니다.</li><li>도배·목공·철거·보수 포함 여부와 일정·결제 조건은 별도 협의합니다.</li></ol></section><section><h1>조명 배치도</h1><p>${esc(S.cust.site||'')} 실제 위치는 현장 확인 후 달라질 수 있습니다.</p>${planSvg(lights(k.A),`0 0 ${img.W} ${img.H}`)}<ul>${legend(k.A).map(x=>`<li>${esc(x.p.name)} ${x.n}${x.p.unit==='개'?'개':'곳'}</li>`).join('')}</ul></section>`}
async function png(){const k=C.calc(cfg,S),lg=legend(k.A),rowsN=Math.ceil(lg.length/2),H=img.H+50+rowsN*30;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${img.W*2}" height="${H*2}" viewBox="0 0 ${img.W} ${H}">${GN.defs}<rect width="100%" height="100%" fill="#fff"/><image href="${img.url}" width="${img.W}" height="${img.H}"/>${lights(k.A)}<g font-family="sans-serif" font-size="18" fill="#1b1a17"><text x="24" y="${img.H+30}" font-weight="700">조명 배치도${S.cust.site?' · '+esc(S.cust.site):''}</text>${lg.map((x,i)=>`<text x="${24+(i%2)*img.W/2}" y="${img.H+62+(i>>1)*30}">${esc(x.p.name)} ${x.n}${x.p.unit==='개'?'개':'곳'}</text>`).join('')}</g></svg>`;
  const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await im.decode();const c=document.createElement('canvas');c.width=img.W*2;c.height=H*2;c.getContext('2d').drawImage(im,0,0);return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('png')),'image/png'))}
async function share(){const b=await png(),f=new File([b],'조명배치도.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}
async function save(mode){const k=C.calc(cfg,S);toast('저장하는 중…',90000);try{await ask('save',{mode,blob:await png(),state:JSON.stringify(S),items:k.L.map(l=>({name:(l.room?l.room+' ':'')+l.name,qty:String(l.qty),price:String(l.price)}))});toast('배치도와 견적을 저장했어요');host.has=mode==='keep'?host.has:k.L.length}catch(e){toast('저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요',4000)}}

/* ── 누르기 ── */
$('#close').hidden=!inApp;$('#close').onclick=()=>{if(!S.rooms.length){ask('close');return}const d=sheet('<h2>닫을까요?</h2><p>저장하지 않은 내용은 사라져요.</p><div class="acts"><button class="btn" data-x>계속하기</button><button class="btn ink" id="cl">닫기</button></div>');d.querySelector('#cl').onclick=()=>ask('close')};
$('#next').onclick=()=>{go(step+1)};
const go=n=>{if(!canGo(n))return;step=n;zoom=false;draw();scrollTo(0,0)};
document.querySelector('nav').onclick=e=>{const b=e.target.closest('[data-go]');if(b)go(+b.dataset.go)};
const dropMoved=r=>Object.keys(S.moved).forEach(k=>{if(k.startsWith(r.id+'|'))delete S.moved[k]});
app.addEventListener('click',async e=>{const b=e.target.closest('button');const r=room();if(!b)return;if(b.dataset.r){cur=b.dataset.r;draw();return}const a=b.dataset.a;
  if(a==='up'||a==='dn'){r.sel.n=C.clamp(r.sel.n+(a==='up'?1:-1),0,20);delete S.moved[r.id+'|down'];draw()}
  else if(a==='zoom'){zoom=!zoom;draw()}else if(a==='undo'){dropMoved(r);draw()}else if(a==='ai')aiRooms();
  else if(a==='delroom'){dropMoved(r);S.rooms=S.rooms.filter(x=>x!==r);cur=null;draw()}
  else if(a==='rename')pickType('어떤 방인가요?',r,t=>{dropMoved(r);r.type=t;r.n=C.T[t].n;C.defaults(cfg,S,r);draw()});
  else if(a==='xadd'){const n=$('#xn').value.trim(),p=Number($('#xp').value.replace(/[−–]/g,'-').replace(/[^\d-]/g,''));if(!n||!p){toast('품목과 금액을 모두 넣어 주세요');return}S.extra.push({name:n,qty:1,price:p});draw()}
  else if(a==='xdel'){S.extra.splice(+b.dataset.i,1);draw()}
  else if(a==='print'){paper();try{await Promise.all([...document.querySelectorAll('#paper image')].map(()=>new Promise(r=>setTimeout(r,150))))}catch(x){}print()}
  else if(a==='img'){b.disabled=true;try{await share()}catch(x){toast('이미지를 만들지 못했어요. 다시 눌러 주세요')}b.disabled=false}
  else if(a==='save'){if(!host.has){save('replace');return}const d=sheet(`<h2>이미 적힌 견적이 있어요</h2><p>지금 견적 품목 ${host.has}개를 새 견적으로 바꿀까요?</p><div class="acts"><button class="btn ink" data-m="replace">견적 바꾸기</button><button class="btn" data-m="keep">배치도만 저장</button></div><button class="btn wide" data-x>취소</button>`);d.onclick=x=>{const m=x.target.closest('[data-m]');if(m){d.remove();save(m.dataset.m)}}}});
app.addEventListener('change',e=>{const t=e.target,d=t.dataset,r=room();
  if(t.id==='file'){if(t.files[0]){S=Object.assign(fresh(),{cust:S.cust});load(t.files[0])}return}
  if(t.id==='pkg'){S.pkg=t.value;S.moved={};S.opts=[];C.defaults(cfg,S)}else if(t.id==='wid'){const v=parseFloat(t.value.replace(',','.'));S.width=v>0?(v>100?v/1000:v):0}
  else if(d.win!==undefined){r.win=t.value;dropMoved(r)}else if(d.flip!==undefined){r.flip=t.checked;dropMoved(r)}
  else if(d.pick){r.sel.pick[d.pick]=t.value;delete S.moved[r.id+'|'+d.pick]}else if(d.on)r.sel.pick[d.on]=t.checked?1:'';
  else if(t.id==='down')r.sel.down=t.value;else if(t.id==='pap')r.sel.paper=t.value;else if(t.id==='sw')r.sel.sw=t.value;
  else if(d.opt)S.opts=t.checked?[...S.opts,d.opt]:S.opts.filter(x=>x!==d.opt);else return;draw()});
app.addEventListener('input',e=>{const k=e.target.dataset.cu;if(k)S.cust[k]=e.target.value});

/* 도면 위: 누르기와 끌기. 손잡이를 잡았을 때만 화면 스크롤을 막는다 */
const P=(s,e)=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(s.getScreenCTM().inverse());return[p.x,p.y]};
app.addEventListener('touchstart',e=>{if(e.target.closest('.h,.g'))e.preventDefault()},{passive:false});
let drag=null;
app.addEventListener('pointerdown',e=>{const s=e.target.closest('#pl'),h=e.target.closest('.h,.g');if(!s||!h)return;drag={c:h.dataset.c,k:h.dataset.k,i:+h.dataset.i,id:e.pointerId};const r=room();if(drag.k){drag.a=C.calc(cfg,S).A.find(a=>a.key===drag.k);drag.pts=drag.a.pts.map(p=>p.slice())}drag.r=r.rect.slice();e.preventDefault()});
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const s=$('#pl'),r=room();if(!s||!r)return;let[x,y]=P(s,e);
  if(drag.c){x=C.clamp(x,0,img.W);y=C.clamp(y,0,img.H);let[l,t,w,h]=drag.r,R=l+w,b=t+h;if(drag.c[0]==='l')l=Math.min(x,R-30);else R=Math.max(x,l+30);if(drag.c[1]==='t')t=Math.min(y,b-30);else b=Math.max(y,t+30);r.rect=[l,t,R-l,b-t];const g=s.querySelector('.rm.on');if(g)g.outerHTML=roomSvg(r,1)}
  else{const q=r.rect;drag.pts[drag.i]=[C.clamp(x,q[0],q[0]+q[2]),C.clamp(y,q[1],q[1]+q[3])];const a=drag.a;if(!MOVE[a.p.icon]&&GN.CAT[a.p.icon]!=='well'){const o=drag.pts[1-drag.i],c=drag.pts[drag.i],v=Math.abs(a.pts[1][1]-a.pts[0][1])>Math.abs(a.pts[1][0]-a.pts[0][0]);if(v)o[0]=c[0];else o[1]=c[1]}
    S.moved[drag.k]=drag.pts.map(p=>[(p[0]-q[0])/q[2],(p[1]-q[1])/q[3]]);const g=s.querySelector(`[data-key="${CSS.escape(drag.k)}"]`);if(g)g.innerHTML=GN.draw(a.p,drag.pts,{toward:[q[0]+q[2]/2,q[1]+q[3]/2],vert:a.pl&&a.pl.vert})}});
const end=e=>{if(drag&&e.pointerId===drag.id){drag=null;draw()}};addEventListener('pointerup',end);addEventListener('pointercancel',end);
app.addEventListener('click',e=>{const s=e.target.closest('#pl');if(!s||e.target.closest('.h,.g'))return;const g=e.target.closest('[data-r]');
  if(step===2&&!busy){if(g&&g.dataset.r!==cur){cur=g.dataset.r;draw()}else{const[x,y]=P(s,e);if(x>=0&&y>=0&&x<=img.W&&y<=img.H)addAt(x,y)}}
  else if(step===3&&g){cur=g.dataset.r;draw()}});
addEventListener('keydown',e=>{if(e.key==='Escape')$('.sheet')?.remove()});
draw();if(inApp)ask('ready');
window.PLANUI={get S(){return S},load};
}
