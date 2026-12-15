/* 공간누리 셀프 견적: 고객 화면 동작 */
{
  const {won,rooms,R,CAT,CATN,CATORDER,EXCL}=GN;
  const preview=/[?&]preview=draft/.test(location.search);
  const cfg=preview?GN.loadDraft():GN.load();
  document.body.insertAdjacentHTML("afterbegin",GN.pageDefs);
  const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
  const PL=Object.fromEntries(cfg.placements.map(p=>[p.id,p]));
  const PR=Object.fromEntries(cfg.products.map(p=>[p.id,p]));
  const catOf=pl=>GN.catOfPl(cfg,pl);
  const switches=cfg.switches||[];

  /* 상태 */
  let pkg=null,pick={},on=new Set(),cnt={},opt=new Set(),sw={},cur="living",open=null,wopen=new Set(),fan=null,wall=null;
  /* 실링팬을 원하면 패키지에 실링팬(fanProd)과 추가 금액(fanAdd)을 더한 패키지로 계산 */
  const eff=b=>{if(!b)return null;if(fan!=="y"||!b.fanProd)return b;
    return Object.assign({},b,{price:b.price+(b.fanAdd||0),name:b.name+" + 실링팬",inc:b.inc.concat(PL["l-fan"]?["l-fan@"+b.fanProd]:[]),withFan:true})};
  const P=()=>eff(cfg.packages.find(p=>p.id===pkg));
  const wallOk=p=>!p.wall||!wall||p.wall===wall;
  const pkgMap=()=>{const m={},p=P();if(p)p.inc.forEach(s=>{const[id,pr]=String(s).split("@");if(PL[id])m[id]=pr||PL[id].prod});return m};
  const reset=id=>{pkg=id||null;pick={};on=new Set();cnt={};opt=new Set();sw={}};
  const SK="gn-quote9";
  try{const v=JSON.parse(localStorage.getItem(SK)||"null");
    if(v&&!preview){pkg=cfg.packages.some(p=>p.id===v.pkg)?v.pkg:null;pick=v.pick||{};on=new Set((v.on||[]).filter(i=>PL[i]&&!PL[i].pkgOnly));cnt=v.cnt||{};opt=new Set(v.opt||[]);sw=v.sw||{};fan=v.fan||null;wall=v.wall||null;
      const b=cfg.packages.find(p=>p.id===pkg);if(b&&(!fan||!wall)){fan=fan||"n";wall=wall||b.wall||"none"}}
    else reset(null)}catch(e){reset(null)}
  const qp=new URLSearchParams(location.search).get("pkg");if(qp!==null&&(qp===""||cfg.packages.some(p=>p.id===qp))){reset(qp);const b=cfg.packages.find(p=>p.id===qp);if(b){fan=fan||"n";wall=b.wall||wall||"none"}}
  window.addEventListener("storage",e=>{if(e.key==="gn-config"&&!preview)location.reload()});
  const save=()=>{if(preview)return;try{localStorage.setItem(SK,JSON.stringify({pkg,pick,on:[...on],cnt,opt:[...opt],sw,fan,wall}))}catch(e){}};

  /* 지금 고른 것 전부: {pl,p,pts,qty,inc} */
  const unitOf=p=>pkg&&p.pkgPrice?p.pkgPrice:p.price;
  const POINT={spot:1,wide:1,multi:1,fan:1};
  const near=(a,b,d)=>Math.hypot(a[0]-b[0],a[1]-b[1])<d;
  const active=()=>{const m=pkgMap(),out=[];
    Object.entries(m).forEach(([id,pr])=>{const pl=PL[id],p=PR[pr];if(p&&pl.cat!=="down")out.push({pl,p,pts:pl.pts,qty:p.unit==="개"?pl.pts.length:1,inc:true})});
    cfg.placements.forEach(pl=>{if(m[pl.id])return;
      if(pl.cat&&pl.cat!=="down"){const p=PR[pick[pl.id]];if(p&&GN.choices(cfg,pl).includes(p))out.push({pl,p,pts:pl.pts,qty:1,inc:false})}
      else if(!pl.cat&&on.has(pl.id)){const p=PR[pl.prod];if(p)out.push({pl,p,pts:pl.pts,qty:p.unit==="개"?pl.pts.length:1,inc:false})}});
    cfg.placements.filter(pl=>pl.cat==="down").forEach(pl=>{const f=free(pl,out);let i=0;const c=cnt[pl.id]||{};
      GN.choices(cfg,pl).forEach(p=>{let n=Math.min(c[p.id]||0,f.length-i);if(n<0)n=0;if(c[p.id])c[p.id]=n;if(n){out.push({pl,p,pts:f.slice(i,i+n),qty:n,inc:false});i+=n}})});
    return out};
  /* 다운라이트 자리 중 다른 조명과 겹치지 않는 자리 */
  const free=(pl,list)=>{const occ=list.filter(a=>a.pl.room===pl.room&&POINT[a.p.icon]&&a.pl.cat!=="down");
    return pl.pts.filter(pt=>!occ.some(a=>a.pts.some(q=>near(pt,q,a.p.icon==="fan"?44:GN.SLOT_NEAR))))};

  /* 계산 */
  const nameOf=a=>{const c=a.p.unit==="개"?` ${a.qty}개`:"";return (a.pl.cat?a.p.name:GN.labelOf(a.pl,a.p))+c};
  const swFor=rm=>switches.filter(s=>!s.rooms||!s.rooms.length||s.rooms.includes(rm));
  const sg=n=>(n<0?"−":"+")+won(Math.abs(n)),optName=(o,rm)=>(o.names&&o.names[rm])||o.name,noP=o=>!!pkg&&!!o.noPkg,rmOk=(o,rm)=>!o.rooms||!o.rooms.length||o.rooms.includes(rm),upOf=id=>{const p=P();return id&&id.startsWith("pkg:")&&p&&(p.swUp||[]).find(u=>"pkg:"+u.id===id)};
  const optOk=o=>o.when==="pkg"?(!!pkg&&(!o.pkgs||!o.pkgs.length||o.pkgs.includes(pkg))):true;
  const calc=()=>{const A=active(),inc=[],add=[],cats={},incCats={},dIdx={};
    A.forEach(a=>{const c=CAT[a.p.icon];cats[c]=(cats[c]||0)+1;
      if(a.inc){inc.push({room:a.pl.room,n:nameOf(a),amt:a.p.price*a.qty});incCats[c]=(incCats[c]||0)+1}
      else{const u=unitOf(a.p);let amt=u*a.qty;
        if(a.pl.cat==="down"){const i0=dIdx[a.pl.room]||0;amt=GN.tierAmt(cfg,a.pl.room,i0,a.qty,u);dIdx[a.pl.room]=i0+a.qty}
        add.push({room:a.pl.room,n:nameOf(a),amt,orig:u!==a.p.price||amt<u*a.qty?a.p.price*a.qty:0})}});
    const opts=[],incOpts=[];
    cfg.options.forEach(o=>{if(o.when==="pkg"){if(optOk(o)&&opt.has(o.id))opts.push({n:o.name,amt:o.price});return}
      if(!cats[o.when]||noP(o))return;
      if(o.auto){const n=o.when==="fan"?cats.fan:1,ni=o.when==="fan"?(incCats.fan||0):0;
        if(ni)incOpts.push({n:o.name+(ni>1?` ${ni}곳`:""),amt:o.price*ni});if(n-ni>0)opts.push({n:o.name+(n-ni>1?` ${n-ni}곳`:""),amt:o.price*(n-ni)})}
      else rooms.forEach(r=>{if(rmOk(o,r.id)&&opt.has(r.id+"|"+o.id)&&A.some(a=>a.pl.room===r.id&&CAT[a.p.icon]===o.when))opts.push({room:r.id,n:optName(o,r.id),amt:o.price})})});
    const sws=[];Object.entries(sw).forEach(([rm,id])=>{if(pkg&&rm==="living"){const u=upOf(id);if(u)sws.push({room:rm,n:"거실 스위치 변경 · "+u.name,amt:u.price||0});return}const s=switches.find(x=>x.id===id);if(s&&swFor(rm).includes(s))sws.push({room:rm,n:s.name,amt:s.price||0,ask:s.price==null})});
    opts.push(...sws);
    const p=P(),total=(p?p.price:0)+add.reduce((a,l)=>a+l.amt,0)+opts.reduce((a,l)=>a+l.amt,0);
    return{A,p,inc,incOpts,add,opts,cats,total}};

  /* 도면 */
  const svg=document.getElementById("svg");svg.setAttribute("viewBox",GN.viewBox);
  const ORDER={well:0,bar:1,line:1,tv:1,down:2,multi:2,fan:3};
  const drawRoom=(r,k,showAll)=>{const mine=k.A.filter(a=>a.pl.room===r.id);
    const[bx,by,bw,bh]=r.cover;let g=`<polygon class="hit" points="${r.poly}"/><g class="nl"><rect x="${bx-bw/2}" y="${by-bh/2}" width="${bw}" height="${bh}" fill="#f8f6f4"/>`;
    if(mine.length)g+=`<polygon points="${r.poly}" fill="url(#wash)"/>`;
    mine.sort((a,b)=>ORDER[CAT[a.p.icon]]-ORDER[CAT[b.p.icon]]).forEach(a=>g+=GN.draw(a.p,a.pts,{toward:r.c,vert:a.pl.vert,spin:!showAll}));
    const fan=mine.find(a=>a.p.icon==="fan");const px=fan?fan.pts[0][0]:r.c[0],cy=fan?fan.pts[0][1]+76:r.c[1];
    const rl=k.add.concat(k.opts).filter(l=>l.room===r.id),amt0=rl.reduce((s,l)=>s+l.amt,0),hasInc=k.inc.some(l=>l.room===r.id),ask=rl.some(l=>l.ask);
    const v=amt0?won(amt0)+(ask?" + 상담":""):(ask?"상담":"");
    const amt=r.id!==cur&&!showAll?"":k.p?(v?`+${v}`:(hasInc?"패키지 포함":"선택 없음")):(v||"선택 없음");
    if(r.small)g+=`<g class="pill"><rect x="${px-37}" y="${cy-17}" width="74" height="34" rx="17"/><text class="ps" x="${px}" y="${cy+6}" text-anchor="middle" style="font-weight:700;fill:#18222a">${r.n}</text></g>`;
    else if(amt){const w=Math.max(112,amt.length*10+30);g+=`<g class="pill"><rect x="${px-w/2}" y="${cy-28}" width="${w}" height="56" rx="28"/><text class="pn" x="${px}" y="${cy-4}" text-anchor="middle">${r.n}</text><text class="ps" x="${px}" y="${cy+18}" text-anchor="middle">${amt}</text></g>`}
    else{const w=Math.max(84,r.n.length*22+28);g+=`<g class="pill"><rect x="${px-w/2}" y="${cy-20}" width="${w}" height="40" rx="20"/><text class="pn" x="${px}" y="${cy+8}" text-anchor="middle">${r.n}</text></g>`}
    return `<g class="room${r.id===cur?" on":""}" data-id="${r.id}" tabindex="0" role="button" aria-label="${r.n} 선택">${g}</g></g>`};
  const renderPlan=k=>{svg.innerHTML=GN.planImg+rooms.filter(r=>r.id!==cur).map(r=>drawRoom(r,k)).join("")+drawRoom(R[cur],k)};

  /* 패키지 옵션 / 스위치 */
  const extra=document.getElementById("extra");
  const chk=(attr,id,checked,label,price,radio)=>`<button type="button" class="ch ${radio?"radio":"box"}" role="${radio?"radio":"checkbox"}" ${attr}="${id}" aria-checked="${checked}"><span class="mk"></span><span class="nm">${label}</span>${price!==undefined?`<span class="pr">${price}</span>`:""}</button>`;
  const renderExtra=()=>{let h="";
    if(pkg){const os=cfg.options.filter(o=>o.when==="pkg"&&optOk(o));
      h=os.length?`<h3>패키지 옵션</h3>`+os.map(o=>chk("data-o",o.id,opt.has(o.id),esc(o.name),sg(o.price))+(o.note?`<small style="flex-basis:100%">※ ${esc(o.note)}</small>`:"")).join(""):""}
    extra.innerHTML=h;extra.hidden=!h};
  extra.addEventListener("click",e=>{const b=e.target.closest(".ch");if(!b)return;
    if(b.dataset.o!==undefined){const id=b.dataset.o;opt.has(id)?opt.delete(id):opt.add(id)}all()});

  /* 공간 칩 */
  const chipEl=document.getElementById("chips"),panel=document.getElementById("panel");
  const visible=pl=>!pl.pkgOnly||pkgMap()[pl.id];
  const renderChips=k=>{chipEl.innerHTML=rooms.filter(r=>cfg.placements.some(p=>p.room===r.id&&visible(p))).map(r=>`<button type="button" data-r="${r.id}" aria-pressed="${r.id===cur}">${k.A.some(a=>a.pl.room===r.id)?"<i></i>":""}${r.n}</button>`).join("")};
  chipEl.addEventListener("click",e=>{const b=e.target.closest("[data-r]");if(b){cur=b.dataset.r;open=null;all()}});

  /* 품목: 종류별로 한 줄, 누르면 펼쳐짐 */
  const priceTxt=(p,q=1)=>{const u=unitOf(p);return `${u!==p.price?`<s>${won(p.price*q)}</s>`:""}${won(u*q)}`};
  const renderPanel=k=>{const r=R[cur],m=pkgMap(),list=cfg.placements.filter(pl=>pl.room===cur&&visible(pl));
    let h=`<h2>${r.n}</h2><p class="sub">${pkg?"패키지 구성은 그대로 두고, 더 필요한 것만 골라 보세요.":"항목을 눌러 펼친 뒤 골라 보세요."}</p>`;
    if(!list.length){panel.innerHTML=h+`<p class="empty">이 공간은 상담 때 함께 정해요.</p>`;return}
    h+=`<div class="acc">`;
    const catBlock=c=>{const L=list.filter(pl=>catOf(pl)===c);if(!L.length)return;
      const key=cur+":"+c,isOpen=open===key,mineA=k.A.filter(a=>a.pl.room===cur&&CAT[a.p.icon]===c);
      /* 요약 */
      let sum="선택 안 함",onCls="";
      if(mineA.length){onCls=" on";const incA=mineA.filter(a=>a.inc),addA=mineA.filter(a=>!a.inc);
        if(c==="down")sum=mineA.map(a=>`${a.p.name.replace(/^2인치\s*|\s*다운라이트$/g,"")} ${a.qty}${a.inc?" (패키지)":""}`).join(" · ");
        else sum=[...incA.map(a=>`<span class="pk-in">패키지</span> ${esc(a.pl.cat?a.p.name:GN.labelOf(a.pl,a.p))}`),...addA.map(a=>esc(a.pl.cat?a.p.name:GN.labelOf(a.pl,a.p)))].join(", ")}
      h+=`<div class="it"><button type="button" class="rh" data-acc="${key}" aria-expanded="${isOpen}"><span class="rn">${c==="well"?r.n.split("·")[0]+" ":""}${CATN[c]}</span><span class="rv${onCls}">${sum}</span><i class="chev" aria-hidden="true"></i></button><div class="rb"${isOpen?"":" hidden"}>`;
      if(c==="well"&&T0.wellRule)h+=`<p class="left">${esc(T0.wellRule)}</p>`;
      if(c==="down")k.A.filter(a=>a.inc&&a.pl.room===cur&&CAT[a.p.icon]==="down").forEach(a=>h+=`<div class="ch lock"><span class="mk"></span><span class="nm">${esc(GN.labelOf(a.pl,a.p))} ${a.qty}개</span><span class="pr">패키지 포함</span></div>`);
      L.forEach(pl=>{
        if(c==="down"){if(pl.cat!=="down")return;
          const fr=free(pl,k.A.filter(a=>a.pl.cat!=="down")).length,used=k.A.filter(a=>a.pl.id===pl.id).reduce((s,a)=>s+a.qty,0);
          GN.choices(cfg,pl).forEach(p=>{const n=(k.A.find(a=>a.pl.id===pl.id&&a.p.id===p.id)||{}).qty||0;
            h+=`<div class="step"><span class="nm">${esc(p.name)}<small>개당 ${priceTxt(p)}</small></span><span class="sp"><button type="button" class="dn" data-dn="${pl.id}|${p.id}" aria-label="${esc(p.name)} 하나 빼기"${n?"":" disabled"}><i></i></button><output>${n}</output><button type="button" class="up" data-up="${pl.id}|${p.id}" aria-label="${esc(p.name)} 하나 더하기"${used<fr?"":" disabled"}><i></i></button></span></div>`});
          const t=(cfg.tiers||{})[cur];
          h+=`<p class="left">${fr?`설치할 수 있는 자리 ${fr}곳 중 ${used}곳 사용`:"이 공간은 다른 조명과 자리가 겹쳐 더 넣을 수 없어요"}</p>${t&&t.upto&&t.over!=null&&t.over!==""?`<p class="left tier">${t.upto}개까지는 개당 위 단가, ${t.upto+1}개째부터는 개당 ${won(t.over)}</p>`:""}`;return}
        if(pl.cat){const lockP=m[pl.id]&&PR[m[pl.id]];
          if(lockP){h+=`<div class="ch lock"><span class="mk"></span><span class="nm">${esc(lockP.name)}</span><span class="pr">패키지 포함</span></div>`;return}
          h+=chk("data-pick",pl.id+"|",!pick[pl.id],"선택 안 함",undefined,true);
          GN.choices(cfg,pl).forEach(p=>h+=chk("data-pick",pl.id+"|"+p.id,pick[pl.id]===p.id,(c==="tv"&&p.img?`<img class="tvth" src="${esc(p.img)}" alt="">`:"")+esc(p.name),priceTxt(p),true));return}
        const p=PR[pl.prod];if(!p)return;const q=p.unit==="개"?pl.pts.length:1,nm=esc(GN.labelOf(pl,p))+(p.unit==="개"?` ${q}개`:"");
        if(m[pl.id])h+=`<div class="ch lock"><span class="mk"></span><span class="nm">${nm}</span><span class="pr">패키지 포함</span></div>`;
        else h+=chk("data-on",pl.id,on.has(pl.id),nm,priceTxt(p,q))});
      h+=`</div></div>`;
      /* 우물 옵션: 우물조명 바로 아래, 작게 펼치기 */
      if(mineA.length){const os=cfg.options.filter(o=>o.when===c&&!o.auto&&!noP(o)&&rmOk(o,cur)),key2=cur+"|"+c,n=os.filter(o=>opt.has(cur+"|"+o.id)).length,wo=wopen.has(key2);
        if(os.length)h+=`<div class="wopt"><button type="button" data-wtog="${key2}" aria-expanded="${wo}">${c==="well"?r.n.split("·")[0]+" 우물":CATN[c]} 옵션${n?` ${n}개 선택`:""}<i class="chev" aria-hidden="true"></i></button>${wo?`<div class="ol">${os.map(o=>chk("data-o",cur+"|"+o.id,opt.has(cur+"|"+o.id),esc(optName(o,cur)),sg(o.price))).join("")}</div>`:""}</div>`}};
    CATORDER.filter(c=>c!=="tv").forEach(catBlock);
    /* 스위치: 공간마다 */
    const sl=swFor(cur);
    if(sl.length&&list.some(pl=>!["bar"].includes(catOf(pl)))){const key=cur+":sw",isOpen=open===key,lockLiving=pkg&&cur==="living",pp=P(),ups=lockLiving&&pp&&pp.swUp&&pp.swUp.length?pp.swUp:null,up=ups&&upOf(sw.living),s=switches.find(x=>x.id===sw[cur]);
      h+=`<div class="it"><button type="button" class="rh" data-acc="${key}" aria-expanded="${isOpen}"><span class="rn">스위치</span><span class="rv${lockLiving||s?" on":""}">${up?esc(up.name)+" (변경)":lockLiving?`<span class="pk-in">패키지</span> 포함`:s?esc(s.name):"선택 안 함"}</span><i class="chev" aria-hidden="true"></i></button><div class="rb"${isOpen?"":" hidden"}>`;
      if(ups)h+=chk("data-sw","living|",!up,esc(pp.sw||"패키지 스위치"),"패키지 포함",true)+ups.map(u=>chk("data-sw","living|pkg:"+u.id,up===u,esc(u.name)+" 변경",sg(u.price||0),true)).join("")+`<p class="left">패키지에 포함된 스위치 대신 다른 스위치로 바꿀 수 있어요.</p>`;
      else if(lockLiving)h+=`<div class="ch lock"><span class="mk"></span><span class="nm">${esc(P().note||"패키지 스위치")}</span><span class="pr">패키지 포함</span></div><p class="left">거실 스위치 변경은 위쪽 패키지 옵션에서 고를 수 있어요.</p>`;
      else h+=chk("data-sw",cur+"|",!s,"선택 안 함",undefined,true)+sl.map(x=>chk("data-sw",cur+"|"+x.id,sw[cur]===x.id,esc(x.name),x.price==null?"상담":won(x.price),true)).join("");
      h+=`</div></div>`}
    catBlock("tv");
    panel.innerHTML=h+`</div>`};

  /* 견적 */
  const renderEst=k=>{let h="";const rn=l=>l.room?R[l.room].n:"";
    const tr=l=>`<tr><td>${esc(l.n)}<span class="rm">${rn(l)}</span></td><td>${l.ask?"상담 후 결정":`${l.orig?`<s>${won(l.orig)}</s>`:""}${won(l.amt)}`}</td></tr>`;
    if(k.p){const all0=k.inc.concat(k.incOpts),indiv=all0.reduce((a,l)=>a+l.amt,0),sv=indiv-k.p.price;
      h+=`<h3>패키지</h3><table><tr><td><b>${esc(k.p.name)}</b></td><td><b>${won(k.p.price)}</b></td></tr>${sv>0?`<tr class="save"><td>개별로 고를 때보다</td><td>${won(sv)} 절약</td></tr>`:""}</table>`}
    if(k.add.length)h+=`<h3>${k.p?"추가 품목":"품목"}</h3><table>${k.add.map(tr).join("")}</table>`;
    if(k.opts.length)h+=`<h3>옵션</h3><table>${k.opts.map(tr).join("")}</table>`;
    document.getElementById("lines").innerHTML=h||`<p class="empty">아직 고른 항목이 없습니다. 패키지를 고르거나 공간별로 골라 보세요.</p>`;
    document.getElementById("sum").textContent=won(k.total);document.getElementById("sum2").textContent=won(k.total)};
  const T0=cfg.texts||{};
  const renderPlanQ=()=>{const q=(k,cur,list,off)=>`<div class="q${off?" off":""}"><h3>${esc(T0[k+"Q"])}</h3><div class="ops" role="radiogroup" aria-label="${esc(T0[k+"Q"])}">${list.map(([v,t,d])=>`<button type="button" role="radio" data-${k}="${v}" aria-checked="${cur===v}"><b>${esc(T0[t])}</b><small>${esc(T0[d])}</small></button>`).join("")}</div></div>`;
    document.getElementById("ip").innerHTML=q("fan",fan,[["y","fanY","fanYd"],["n","fanN","fanNd"]])+q("wall",wall,[["none","wallN","wallNd"],["full","wallF","wallFd"]],!fan)};
  const renderPk=()=>{const el=document.getElementById("pk");document.getElementById("wrule").textContent=T0.wellRule||"";
    if(!fan||!wall){el.style.setProperty("--n",1);el.innerHTML=`<div class="pkwait">위에서 실링팬 설치와 도배 계획을 먼저 골라 주세요. 계획에 맞는 패키지가 여기에 나타나요.</div>`;return}
    const ps=cfg.packages.filter(wallOk).map(eff);el.style.setProperty("--n",ps.length+1);
    el.innerHTML=ps.map(p=>`<label><input type="radio" name="pkg" value="${esc(p.id)}"${pkg===p.id?" checked":""}>${p.img?`<img src="${esc(p.img)}" alt="" loading="lazy">`:`<span class="noimg">사진 준비 중</span>`}<span class="bd"><span class="nm"><i>${esc(p.id)}</i>${esc(p.name.replace(/^[A-Z]\.\s*/,"").replace(/ \+ 실링팬$/,""))}</span><small>${esc(p.note||"")}${p.withFan?" · 실링팬(프라임3)·천장 보강 포함":""}</small><span class="pr">${won(p.price)}</span></span></label>`).join("")+`<label><input type="radio" name="pkg" value=""${pkg?"":" checked"}><img src="img/pkg/none.jpg" alt="" loading="lazy"><span class="bd"><span class="nm">패키지 없이</span><small>원하는 조명만 공간별로 골라요</small><span class="pr" style="color:var(--muted)">0원부터</span></span></label>`};
  document.getElementById("ip").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
    if(d.fan){if(fan!==d.fan){fan=d.fan;if(pkg)reset(pkg)}}
    else if(d.wall){if(wall!==d.wall){wall=d.wall;const c=cfg.packages.find(p=>p.id===pkg);if(c&&!wallOk(c))reset(null)}}
    else return;document.getElementById("pkhint").hidden=true;renderPlanQ();renderPk();all();
    if(fan&&wall&&d.wall)document.getElementById("pksec").scrollIntoView({behavior:"smooth",block:"start"})});
  document.getElementById("tomm").addEventListener("click",()=>{wall="full";reset(null);renderPlanQ();renderPk();open=null;all();
    const h=document.getElementById("pkhint");h.textContent="무몰딩 우물조명은 천장 도배를 새로 하는 C·D 패키지예요. 도배 계획을 '전체 도배 예정'으로 바꿨으니 아래에서 골라 주세요.";h.hidden=false;
    document.getElementById("pksec").scrollIntoView({behavior:"smooth",block:"start"})});
  /* 도면 아래: 고른 패키지 사진과 구성 */
  const renderInfo=k=>{const el=document.getElementById("pinfo"),p=P(),tv=k.A.find(a=>a.p.icon==="tv");let h="";
    if(p)h+=`<div class="box pcard">${p.img?`<img src="${esc(p.img)}" alt="${esc(p.name)} 시공 사진" loading="lazy">`:""}<div><h3>${esc(p.id)} 패키지 구성<small>${esc(p.name.replace(/^[A-Z]\.\s*/,""))} · ${won(p.price)}</small></h3><span class="bar"></span><ul>${GN.pkgList(cfg,p).map(t=>`<li>${esc(t)}</li>`).join("")}${p.note?`<li>${esc(p.note)}</li>`:""}</ul></div></div>`;
    if(tv)h+=`<div class="box pcard tv">${tv.p.img?`<img src="${esc(tv.p.img)}" alt="${esc(tv.p.name)} 사진" loading="lazy">`:""}<div><h3>${esc(tv.p.name)}<small>${R[tv.pl.room].n} · ${tv.inc?"패키지 포함":won(unitOf(tv.p))}</small></h3><span class="bar"></span>${tv.p.desc?`<p class="ds">${esc(tv.p.desc)}</p>`:""}${tv.p.spec&&tv.p.spec.length?`<ul>${tv.p.spec.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:""}</div></div>`;
    el.innerHTML=h;el.hidden=!h};
  /* 관리자 화면에서 바꾸는 문구 */
  const T=cfg.texts||{};document.getElementById("qtitle").textContent=T.quoteTitle||"";document.getElementById("qintro").textContent=T.quoteIntro||"";document.getElementById("pnote").textContent=T.planNote||"";
  const all=()=>{const k=calc();renderPlan(k);renderExtra();renderChips(k);renderPanel(k);renderEst(k);renderInfo(k);const n=k.add.length+k.opts.length+(k.p?1:0);{const b=cfg.packages.find(p=>p.id===pkg);document.getElementById("tomm").hidden=!(b&&b.wall==="none"&&cfg.packages.some(p=>p.wall==="full"))}prefetch();document.getElementById("scount").textContent=`예상 견적 · ${n}개 항목`;save()};

  /* 팝업 */
  const dlg=document.getElementById("dlg");
  const pop=(t,m)=>{document.getElementById("dt").textContent=t;document.getElementById("dm").textContent=m;dlg.showModal()};
  document.getElementById("dok").addEventListener("click",()=>dlg.close());

  /* 고르기 */
  panel.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
    if(d.acc){open=open===d.acc?null:d.acc}
    else if(d.wtog){wopen.has(d.wtog)?wopen.delete(d.wtog):wopen.add(d.wtog)}
    else if(d.sw!==undefined){const[rm,id]=d.sw.split("|");if(id)sw[rm]=id;else delete sw[rm]}
    else if(d.o!==undefined){opt.has(d.o)?opt.delete(d.o):opt.add(d.o)}
    else if(d.pick!==undefined){const[id,pr]=d.pick.split("|");if(pr)pick[id]=pr;else delete pick[id]}
    else if(d.on){const pl=PL[d.on];
      if(on.has(pl.id))on.delete(pl.id);
      else{const A=active(),p=PR[pl.prod];
        if(POINT[p.icon]){const hit=A.find(a=>a.pl.room===pl.room&&POINT[a.p.icon]&&a.pts.some(q=>pl.pts.some(pt=>near(pt,q,GN.SLOT_NEAR))));
          if(hit){pop("중복 설치 불가",`${nameOf(hit)}와 자리가 겹쳐 함께 설치할 수 없습니다. 먼저 그 조명을 줄이거나 빼고 다시 골라 주세요.`);return}}
        const c=catOf(pl);if(EXCL[c])cfg.placements.filter(o=>o.room===pl.room&&!o.cat&&catOf(o)===c).forEach(o=>on.delete(o.id));
        on.add(pl.id)}}
    else if(d.up||d.dn){const[id,pr]=(d.up||d.dn).split("|");cnt[id]=cnt[id]||{};cnt[id][pr]=Math.max(0,(cnt[id][pr]||0)+(d.up?1:-1))}
    else return;all()});
  svg.addEventListener("click",e=>{const g=e.target.closest(".room");if(g){cur=g.dataset.id;open=null;all()}});
  svg.addEventListener("keydown",e=>{const g=e.target.closest(".room");if(g&&(e.key==="Enter"||e.key===" ")){e.preventDefault();cur=g.dataset.id;all();const n=svg.querySelector(`[data-id="${cur}"]`);if(n)n.focus()}});
  const msg=document.getElementById("msg");
  document.getElementById("pk").addEventListener("change",e=>{if(e.target.name!=="pkg")return;reset(e.target.value);cur="living";open=null;msg.textContent="";all()});
  document.getElementById("reset").addEventListener("click",()=>{reset(null);fan=null;wall=null;renderPlanQ();renderPk();open=null;msg.textContent="";all()});
  document.getElementById("copy").addEventListener("click",async()=>{const k=calc(),rn=l=>l.room?`${R[l.room].n} / `:"";
    const t=["[공간누리 셀프 견적]",...(k.p?[`■ 패키지: ${k.p.name} ${won(k.p.price)}`]:[]),
      ...(k.add.length?[k.p?"■ 추가 품목":"■ 품목",...k.add.map(l=>`- ${rn(l)}${l.n}: ${won(l.amt)}`)]:[]),
      ...(k.opts.length?["■ 옵션",...k.opts.map(l=>`- ${l.n}: ${l.ask?"상담 후 결정":won(l.amt)}`)]:[]),`합계(부가세 별도): ${won(k.total)}`].join("\n");
    try{await navigator.clipboard.writeText(t);msg.textContent="견적서를 복사했습니다."}catch(e){msg.textContent="복사가 막혀 있습니다. 화면의 견적 목록을 캡처해 보내 주세요."}});

  /* 견적서 이미지 */
  const dataUrl=async src=>{const b=await (await fetch(src)).blob();return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})};
  const makeImage=async()=>{const k=calc(),W=1080,pad=56,F=getComputedStyle(document.body).fontFamily;
    const planSrc=planData||(planData=await dataUrl(GN.PLAN.src));
    const svgStr=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${GN.viewBox}" width="${GN.PLAN.w}" height="${GN.PLAN.h}"><style>.pill rect{fill:#fff;stroke:#cfd7dd}.pn{font:700 22px ${F};fill:#18222a}.ps{font:600 16px ${F};fill:#46535c}.hit{fill:none}</style>${GN.defs}<image href="${planSrc}" x="${GN.PLAN.x}" y="${GN.PLAN.y}" width="${GN.PLAN.w}" height="${GN.PLAN.h}"/>${rooms.map(r=>drawRoom(r,k,true)).join("")}</svg>`;
    const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error("svg"));i.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svgStr)});
    const lines=[];const rn=l=>l.room?` (${R[l.room].n})`:"";
    if(k.p){lines.push(["h","패키지"]);lines.push(["b",k.p.name,won(k.p.price)])}
    if(k.add.length){lines.push(["h",k.p?"추가 품목":"품목"]);k.add.forEach(l=>lines.push(["n",l.n+rn(l),won(l.amt)]))}
    if(k.opts.length){lines.push(["h","옵션 · 스위치"]);k.opts.forEach(l=>lines.push(["n",l.n+rn(l),l.ask?"상담 후 결정":won(l.amt)]))}
    if(!lines.length)lines.push(["s","고른 항목이 없습니다",""]);
    const ph=Math.round((W-pad*2)*GN.PLAN.h/GN.PLAN.w),lh={h:46,b:40,n:38,s:32},H=pad+70+ph+30+lines.reduce((a,l)=>a+lh[l[0]],0)+150;
    const c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");
    g.fillStyle="#fff";g.fillRect(0,0,W,H);g.fillStyle="#0f6e7c";g.fillRect(0,0,W,10);
    g.fillStyle="#18222a";g.font=`800 38px ${F}`;g.fillText("공간누리 셀프 견적",pad,pad+40);
    g.fillStyle="#74818a";g.font=`500 20px ${F}`;g.textAlign="right";g.fillText(new Date().toLocaleDateString("ko-KR"),W-pad,pad+40);g.textAlign="left";
    let y=pad+70;g.drawImage(im,pad,y,W-pad*2,ph);y+=ph+30;
    lines.forEach(([t,a,b])=>{y+=lh[t];
      if(t==="h"){g.fillStyle="#74818a";g.font=`700 19px ${F}`;g.fillText(a,pad,y-8);g.fillStyle="#e2e7eb";g.fillRect(pad,y,W-pad*2,1);return}
      g.fillStyle=t==="s"?"#74818a":"#18222a";g.font=`${t==="b"?700:500} ${t==="s"?19:22}px ${F}`;g.fillText(a,pad,y-12);
      g.textAlign="right";g.fillStyle=b==="포함"?"#b7700a":t==="s"?"#74818a":"#18222a";g.fillText(b,W-pad,y-12);g.textAlign="left"});
    y+=24;g.fillStyle="#18222a";g.fillRect(pad,y,W-pad*2,3);y+=56;
    g.font=`600 24px ${F}`;g.fillText("합계 (부가세 별도)",pad,y);g.font=`800 40px ${F}`;g.textAlign="right";g.fillText(won(k.total),W-pad,y+4);g.textAlign="left";
    g.fillStyle="#74818a";g.font=`500 17px ${F}`;g.fillText("예시 도면 기준 예상 금액이며, 방문 실측 또는 상담을 거쳐 확정됩니다. 기존 회로 사용 기준.",pad,y+50);
    return await new Promise(r=>c.toBlob(r,"image/png"))};
  const fileName=()=>`gongganuri-quote-${new Date().toISOString().slice(0,10)}.png`;
  let planData=null,imgCache=null,imgKey="",imgJob=null,preT=0;
  const stKey=()=>JSON.stringify([pkg,pick,[...on],cnt,[...opt],sw]);
  const getImage=()=>{const key=stKey();if(imgCache&&imgKey===key)return Promise.resolve(imgCache);if(imgJob&&imgJob.key===key)return imgJob.p;
    const p=makeImage().then(b=>{if(!b)throw new Error("blob");if(stKey()===key){imgCache=b;imgKey=key}return b});imgJob={key,p};p.catch(()=>{imgJob=null});return p};
  const prefetch=()=>{clearTimeout(preT);preT=setTimeout(()=>getImage().catch(()=>{}),800)};
  const UA=navigator.userAgent,inApp=/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(UA),mobile=/Android|iPhone|iPad|iPod/i.test(UA)||(navigator.maxTouchPoints>1&&/Macintosh/.test(UA));
  const idlg=document.getElementById("imgdlg");let iurl="";
  const showImg=(blob,note)=>{if(iurl)URL.revokeObjectURL(iurl);iurl=URL.createObjectURL(blob);document.getElementById("iimg").src=iurl;document.getElementById("inote").textContent=note;
    const a=document.getElementById("ikk");a.href=(cfg.support&&cfg.support.kakao)||"#";idlg.showModal()};
  document.getElementById("iclose").addEventListener("click",()=>idlg.close());
  const download=blob=>{const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=fileName();document.body.appendChild(a);a.click();a.remove()};
  document.getElementById("img").addEventListener("click",async()=>{try{const b=await getImage();
      if(mobile||inApp){showImg(b,"이미지를 길게 눌러 사진에 저장해 주세요.");msg.textContent=""}else{download(b);msg.textContent="견적서 이미지를 저장했습니다."}}
    catch(e){msg.textContent="이미지를 만들지 못했어요. 글로 복사를 이용해 주세요."}});
  const doShare=blob=>{const file=new File([blob],fileName(),{type:"image/png"});
    if(!inApp&&navigator.canShare&&navigator.share&&navigator.canShare({files:[file]})){
      navigator.share({files:[file],title:"공간누리 셀프 견적",text:`공간누리 셀프 견적 · 합계 ${won(calc().total)} (부가세 별도)`}).then(()=>{msg.textContent="공유 창에서 카카오톡을 골라 보내 주세요."})
        .catch(e=>{if(e&&e.name==="AbortError")return;showImg(blob,"이미지를 길게 눌러 저장한 뒤, 카카오톡 상담창에 올려 주세요.")})}
    else showImg(blob,mobile||inApp?"이미지를 길게 눌러 저장한 뒤, 카카오톡 상담창에 올려 주세요.":"이미지를 마우스 오른쪽 버튼으로 저장(또는 복사)한 뒤, 카카오톡 상담창에 올려 주세요.")};
  /* 공유 창은 누른 순간에 열어야 해서(아이폰 등), 미리 만들어 둔 이미지를 바로 씀 */
  document.getElementById("share").addEventListener("click",()=>{if(imgCache&&imgKey===stKey()){doShare(imgCache);return}
    msg.textContent="견적서 이미지를 만드는 중이에요…";getImage().then(b=>{msg.textContent="";doShare(b)}).catch(()=>{msg.textContent="이미지를 만들지 못했어요. 글로 복사를 이용해 주세요."})});
  renderPlanQ();renderPk();all();
}
