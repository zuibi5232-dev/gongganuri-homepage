/* 공간누리 셀프 견적: 관리자 화면 동작 */
{
  const {won,rooms,R,ICONS,CAT,CATN,CATORDER,NPTS,HOWTO,CATICON}=GN;
  document.body.insertAdjacentHTML("afterbegin",GN.pageDefs);
  let cfg=GN.loadDraft(),tab="place",room="living",editing=null,pk=(cfg.packages[0]||{}).id;
  cfg.switches=cfg.switches||[];
  const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
  const uid=p=>p+Math.random().toString(36).slice(2,7);
  const find=(arr,id)=>arr.find(x=>x.id===id);
  const PRD=id=>find(cfg.products,id);
  const ORDER=Object.fromEntries(CATORDER.map((c,i)=>[c,i]));
  const catOf=pl=>GN.catOfPl(cfg,pl);
  const icon=pl=>GN.iconOfPl(cfg,pl);
  /* 도면에 그릴 대표 제품 */
  const rep=pl=>{if(!pl.cat)return PRD(pl.prod);if(pl.cat==="down")return {icon:"spot",name:""};const c=GN.choices(cfg,pl);return c[0]||{icon:CATICON[pl.cat],name:""}};
  const nameOf=pl=>pl.cat?(pl.label||`${CATN[pl.cat]} 자리 · 고객이 고름`):GN.labelOf(pl,PRD(pl.prod));
  const incId=s=>String(s).split("@")[0];
  const pkgsOf=id=>cfg.packages.filter(k=>k.inc.some(s=>incId(s)===id)).map(k=>k.id);
  const pkgItems=k=>k?k.inc.map(s=>{const[id,pr]=String(s).split("@"),pl=find(cfg.placements,id);return pl?{pl,p:PRD(pr||pl.prod)}:null}).filter(x=>x&&x.p):[];

  /* 초안 저장과 확정 */
  /* 조명설계: 기본값과 같은 내용은 저장하지 않음 (기본 내용을 고치면 바로 반영되도록) */
  const LTD={};(window.LT?LT.SECS:[]).forEach(s=>(s.items||[]).forEach(it=>LTD[it.id]={sec:s,it}));
  const ltDef=(id,f)=>{const v=LTD[id]&&LTD[id].it[f];return v===undefined?(f==="pts"||f==="imgs"||f==="tb"?[]:""):v};
  const ltPrune=v=>{if(!v.lt)return v;const I=v.lt.items||{};
    Object.keys(I).forEach(id=>{const o=I[id];if(!LTD[id]){delete I[id];return}Object.keys(o).forEach(f=>{if(JSON.stringify(o[f])===JSON.stringify(ltDef(id,f)))delete o[f]});if(!Object.keys(o).length)delete I[id]});
    if(!Object.keys(I).length)delete v.lt.items;
    const Lg=v.lt.logos||{};Object.keys(Lg).forEach(k=>{if(Lg[k]===(window.LT?LT.LOGOS[k]:undefined))delete Lg[k]});if(!Object.keys(Lg).length)delete v.lt.logos;
    if(!Object.keys(v.lt).length)delete v.lt;return v};
  const pr=c=>ltPrune(GN.clone(c));
  const ensureLt=()=>{if(!window.LT)return;cfg.lt=cfg.lt||{};cfg.lt.logos=Object.assign({},LT.LOGOS,cfg.lt.logos||{});const I=cfg.lt.items=cfg.lt.items||{};
    Object.keys(LTD).forEach(id=>{const o=I[id]||(I[id]={});LT.FIELDS.forEach(f=>{if(o[f]===undefined)o[f]=GN.clone(ltDef(id,f))})})};
  const strip=c=>{const v=pr(c);delete v.publishedAt;return JSON.stringify(v)};
  const pubBtn=document.getElementById("pub");
  const status=()=>{const dirty=strip(cfg)!==strip(GN.load());
    document.getElementById("st").classList.toggle("dirty",dirty);
    const at=GN.load().publishedAt;
    document.getElementById("sttxt").textContent=dirty?"확정 안 된 변경이 있어요":`고객 화면과 같음${at?" · "+new Date(at).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})+" 확정":""}`;
    pubBtn.disabled=!dirty};
  const persist=()=>{GN.saveDraft(pr(cfg));status()};
  /* 홈페이지(GitHub Pages)에 올리기: 저장소에 site-config.js와 올린 사진을 커밋 */
  const GH=()=>{try{return JSON.parse(localStorage.getItem("gn-gh")||"null")}catch(e){return null}};
  const b64=str=>{const u=new TextEncoder().encode(str);let b="";for(let i=0;i<u.length;i+=0x8000)b+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(b)};
  const ghApi=async(g,path,opt={})=>{const r=await fetch(`https://api.github.com/repos/${g.repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}${opt.method?"":"?ref="+encodeURIComponent(g.branch||"main")}`,{method:opt.method||"GET",headers:{Authorization:"Bearer "+g.token,Accept:"application/vnd.github+json"},body:opt.body?JSON.stringify(opt.body):undefined});
    if(!r.ok&&!(r.status===404&&!opt.method)){let m="";try{m=(await r.json()).message}catch(e){}throw new Error(r.status+" "+m)}return r.status===404?null:r.json()};
  const ghPut=async(g,path,content,msg,skipIfExists)=>{const cur=await ghApi(g,path);if(cur&&skipIfExists)return;await ghApi(g,path,{method:"PUT",body:{message:msg,content,branch:g.branch||"main",...(cur?{sha:cur.sha}:{})}})};
  const hash=async s=>{const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return [...new Uint8Array(d)].slice(0,10).map(x=>x.toString(16).padStart(2,"0")).join("")};
  const ghPublish=async v=>{const g=GH();if(!g||!g.repo||!g.token)return false;
    const urls=new Set();const walk=o=>{if(typeof o==="string"){if(/^data:image\/(png|jpe?g|webp|gif);base64,/.test(o))urls.add(o)}else if(o&&typeof o==="object")Object.values(o).forEach(walk)};walk(v);
    const map={};for(const u of urls){const ext=u.slice(11,u.indexOf(";")).replace("jpeg","jpg"),path=`img/up/${await hash(u)}.${ext}`;await ghPut(g,path,u.slice(u.indexOf(",")+1),"사진 올리기",true);map[u]=path}
    const rep=o=>typeof o==="string"?(map[o]||o):Array.isArray(o)?o.map(rep):o&&typeof o==="object"?Object.fromEntries(Object.entries(o).map(([k,x])=>[k,rep(x)])):o;
    const out=rep(v);await ghPut(g,"site-config.js",b64('/* 홈페이지에 공개된 설정. 관리자 화면에서 "확정하기"를 누르면 이 파일이 자동으로 바뀝니다 */\nwindow.GN_PUB='+JSON.stringify(out)+";\n"),"관리자 확정 "+new Date().toLocaleString("ko-KR"));return out};
  pubBtn.addEventListener("click",async()=>{cfg=GN.publish(pr(cfg));status();if(tab==="lt")render();
    if(!GH()){pubBtn.textContent="확정했어요";setTimeout(()=>pubBtn.textContent="확정하기",1800);return}
    pubBtn.disabled=true;pubBtn.textContent="홈페이지에 올리는 중…";
    try{const out=await ghPublish(GN.load());if(out){cfg=GN.publish(Object.assign(out,{}));GN.saveDraft(pr(cfg))}pubBtn.textContent="올렸어요 · 1~2분 뒤 반영";}
    catch(e){pubBtn.textContent="올리기 실패";alertBox("홈페이지에 올리지 못했어요 ("+e.message+"). 파일 탭에서 GitHub 연결을 확인해 주세요. 이 브라우저에는 확정되어 있어요.")}
    setTimeout(()=>{pubBtn.textContent="확정하기";status()},3500)});
  const alertBox=m=>{let d=document.getElementById("ghalert");if(!d){d=document.createElement("div");d.id="ghalert";d.style.cssText="position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99;background:#7a1d1d;color:#fff;padding:12px 16px;border-radius:10px;font-size:14px;max-width:min(92vw,560px);box-shadow:0 8px 24px rgb(0 0 0/.25)";document.body.appendChild(d)}d.textContent=m;d.hidden=false;setTimeout(()=>d.hidden=true,9000)};

  /* 도면 */
  const svg=document.getElementById("svg");svg.setAttribute("viewBox",GN.viewBox);
  const renderPlan=()=>{let h=GN.defs+GN.planImg;
    const focus=editing?find(cfg.placements,editing).room:(tab==="pkg"?null:room);
    rooms.forEach(r=>h+=`<g class="room${r.id===focus?" on":""}" data-id="${r.id}"><polygon class="hit" points="${r.poly}"/></g>`);
    let L=[];
    if(tab==="pkg"&&!editing)L=pkgItems(find(cfg.packages,pk)).map(x=>({...x,ghost:false}));
    else{const rm=editing?find(cfg.placements,editing).room:room;
      L=cfg.placements.filter(p=>p.room===rm&&(!p.pkgOnly||p.id===editing)).map(pl=>({pl,p:rep(pl),ghost:editing?pl.id!==editing:pl.cat==="down"}))}
    L.sort((a,b)=>ORDER[CAT[a.p.icon]||"bar"]-ORDER[CAT[b.p.icon]||"bar"]).forEach(x=>{if(x.p)h+=GN.draw(x.p,x.pl.pts,{ghost:x.ghost,toward:R[x.pl.room].c,vert:x.pl.vert})});
    if(editing){const pl=find(cfg.placements,editing);pl.pts.forEach(([x,y],i)=>h+=`<circle class="handle" cx="${x}" cy="${y}" r="6"/><text class="hn" x="${x+9}" y="${y-8}">${i+1}</text>`)}
    svg.innerHTML=h;
    document.getElementById("planbox").classList.toggle("edit",!!editing);
    const hw=document.getElementById("howto");hw.hidden=!editing;
    if(editing){const pl=find(cfg.placements,editing);document.getElementById("howtxt").innerHTML=`<b>${R[pl.room].n} · ${esc(nameOf(pl))}</b> ${HOWTO[icon(pl)]||""}`}};
  const toPlan=e=>{const q=svg.createSVGPoint();q.x=e.clientX;q.y=e.clientY;const m=q.matrixTransform(svg.getScreenCTM().inverse());return[Math.round(m.x),Math.round(m.y)]};
  svg.addEventListener("click",e=>{
    if(!editing){const g=e.target.closest(".room");if(g){room=g.dataset.id;if(tab!=="place"){tab="place";syncTabs()}render()}return}
    const pl=find(cfg.placements,editing),ic=icon(pl),n=NPTS[ic],q=toPlan(e);
    if(n===1)pl.pts=[q];
    else if(n===2){if(pl.pts.length>=2)pl.pts=[q];else if(pl.pts.length===1&&ic!=="well-sq"&&ic!=="well-rd"){const[a,b]=pl.pts[0];pl.pts.push(Math.abs(q[0]-a)>=Math.abs(q[1]-b)?[q[0],b]:[a,q[1]])}else pl.pts.push(q)}
    else{const i=pl.pts.findIndex(([x,y])=>Math.hypot(x-q[0],y-q[1])<16);if(i>=0)pl.pts.splice(i,1);else pl.pts.push(q)}
    persist();render()});
  document.getElementById("undo").addEventListener("click",()=>{const pl=find(cfg.placements,editing);if(pl){pl.pts.pop();persist();render()}});
  document.getElementById("done").addEventListener("click",()=>{editing=null;render()});

  /* 경로로 값 읽고 쓰기: "support.faq.0.q" */
  const getP=(o,path)=>path.split(".").reduce((a,k)=>a==null?a:a[k],o);
  const setP=(o,path,v)=>{const ks=path.split("."),last=ks.pop();const t=ks.reduce((a,k)=>a[k],o);t[last]=v};
  const TI=(path,label,ph="",big)=>`<label class="fld"><b>${label}</b>${big?`<textarea data-k="${path}" rows="${big}" placeholder="${esc(ph)}">${esc(getP(cfg,path))}</textarea>`:`<input type="text" data-k="${path}" value="${esc(getP(cfg,path))}" placeholder="${esc(ph)}">`}</label>`;
  const IMGI=(path,label)=>{const v=getP(cfg,path)||"";return `<div class="fld"><b>${label}</b><div class="row"><input type="text" data-k="${path}" value="${esc(v.startsWith("data:")?"(올린 사진)":v)}" placeholder="img/... 또는 https://..." style="flex:1"${v.startsWith("data:")?" readonly":""}><label class="b" style="display:inline-flex;align-items:center;cursor:pointer">사진 올리기<input type="file" accept="image/*" data-up="${path}" hidden></label>${v?`<img src="${esc(v)}" alt="" class="mini">`:""}</div></div>`};
  const LIST=(path,render,addLabel)=>{const L=getP(cfg,path)||[];return L.map((x,i)=>`<div class="li"><div class="lh"><b>${i+1}</b><span class="row"><button class="b" type="button" data-lup="${path}.${i}"${i?"":" disabled"}>위로</button><button class="b d" type="button" data-ldel="${path}.${i}">삭제</button></span></div>${render(`${path}.${i}`,x,i)}</div>`).join("")+`<button class="b p" type="button" data-ladd="${path}">${addLabel}</button>`};
  const FULL={support:1,event:1,cases:1,showroom:1,lt:1};
  const ltOpen=new Set();
  /* 올린 사진은 가로 1000px JPG로 줄여서 저장 */
  const shrink=f=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1000/im.width),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);ok(c.toDataURL("image/jpeg",.8))};im.onerror=no;im.src=URL.createObjectURL(f)});

  /* 탭별 화면 */
  const side=document.getElementById("side");
  const prodOpts=(sel,filter=()=>true)=>CATORDER.map(c=>{const P=cfg.products.filter(p=>CAT[p.icon]===c&&filter(p));return P.length?`<optgroup label="${CATN[c]}">${P.map(p=>`<option value="${p.id}"${p.id===sel?" selected":""}>${esc(p.name)}</option>`).join("")}</optgroup>`:""}).join("");
  const addOpts=()=>`<optgroup label="고객이 고르는 자리">${["down","well","fan","line","tv"].map(c=>`<option value="cat:${c}">${CATN[c]} 자리${c==="down"?" (개수 선택)":""}</option>`).join("")}</optgroup>`+prodOpts();
  const plCard=pl=>{const p=rep(pl),ks=pkgsOf(pl.id),ic=icon(pl);
    let info,f;
    if(pl.cat==="down"){info=`자리 ${pl.pts.length}곳 · 고객이 집중형·확산형 개수를 화살표로 고름`;f=`<input type="text" data-lb="${pl.id}" value="${esc(pl.label)}" placeholder="메모 (고객에게 보이지 않음)" aria-label="메모" style="grid-column:1/-1">`}
    else if(pl.cat){const all=cfg.products.filter(x=>CAT[x.icon]===pl.cat),only=pl.only&&pl.only.length?pl.only:null;
      info=`고객이 고르는 ${CATN[pl.cat]} · ${only?only.length:all.length}종`;
      f=`<div class="only" style="grid-column:1/-1">${all.map(x=>`<label><input type="checkbox" data-only="${pl.id}" value="${x.id}"${!only||only.includes(x.id)?" checked":""}>${esc(x.name)}</label>`).join("")}</div>`}
    else{info=p?`${ICONS[p.icon]} · 점 ${pl.pts.length}개 · ${p.unit==="개"?`${pl.pts.length}개 × ${won(p.price)}`:won(p.price)}`:"제품을 골라 주세요";
      f=`<select data-pf="${pl.id}" aria-label="제품">${prodOpts(pl.prod)}</select><input type="text" data-lb="${pl.id}" value="${esc(pl.label)}" placeholder="고객에게 보일 이름 (비우면 제품 이름)" aria-label="표시 이름">`}
    const extra=(!pl.cat?` · <label><input type="checkbox" data-po="${pl.id}"${pl.pkgOnly?" checked":""}> 패키지 전용</label>`:"")+(ic==="multi"?` · <label><input type="checkbox" data-vt="${pl.id}"${pl.vert?" checked":""}> 세로로</label>`:"");
    return `<div class="pl${pl.id===editing?" ed":""}"><span class="pic">${GN.thumb(p,40)}</span><b>${esc(nameOf(pl))}${ks.map(k=>`<span class="tag">${esc(k)}</span>`).join("")}${pl.pkgOnly?`<span class="tag o">패키지 전용</span>`:""}</b><span class="row"><button class="b${pl.id===editing?" a":""}" type="button" data-edit="${pl.id}">${pl.id===editing?"편집 중":"위치 편집"}</button><button class="b d" type="button" data-del="${pl.id}">삭제</button></span>
      <div class="f">${f}</div><small>${info}${extra}</small></div>`};
  const views={
    place:()=>{const L=cfg.placements.filter(p=>p.room===room).sort((a,b)=>(a.pkgOnly?1:0)-(b.pkgOnly?1:0)||ORDER[catOf(a)]-ORDER[catOf(b)]);
      return `<div class="card"><h2>조명 위치</h2><p class="sub">공간을 고르고 <b>위치 편집</b>을 누른 뒤 도면을 눌러 자리를 찍으세요. <b>고객이 고르는 자리</b>는 위치만 정해 두면 고객이 그 종류 안에서 제품을 고릅니다. 다운라이트 자리는 고객이 개수를 늘리면 누른 순서대로 켜져요.</p>
      <div class="chips">${rooms.map(r=>`<button type="button" data-room="${r.id}" aria-pressed="${r.id===room}">${r.n}<small>${cfg.placements.filter(p=>p.room===r.id).length}</small></button>`).join("")}</div>
      ${L.length?L.map(plCard).join(""):`<p class="sub">아직 이 공간에 넣은 조명이 없어요.</p>`}
      <div class="row" style="margin-top:14px;border-top:1px solid var(--line);padding-top:14px"><select id="newp" aria-label="추가할 항목" style="flex:1">${addOpts()}</select><button class="b p" type="button" id="add">${R[room].n}에 추가</button></div></div>`},
    pkg:()=>{const k=find(cfg.packages,pk);
      const incRow=pl=>{if(pl.cat==="down")return "";
        if(pl.cat){const cur=(k.inc.find(s=>incId(s)===pl.id)||"").split("@")[1]||"";
          return `<label class="sel"><span>${esc(CATN[pl.cat])} 자리</span><select data-kc="${pl.id}" aria-label="${esc(CATN[pl.cat])}"><option value="">포함 안 함</option>${GN.choices(cfg,pl).map(x=>`<option value="${x.id}"${cur===x.id?" selected":""}>${esc(x.name)}</option>`).join("")}</select><button type="button" class="go" data-go="${pl.id}">위치</button></label>`}
        return `<label><input type="checkbox" data-ki="${pl.id}"${k.inc.includes(pl.id)?" checked":""}>${GN.thumb(PRD(pl.prod),24)}<span>${esc(GN.labelOf(pl,PRD(pl.prod)))}</span><button type="button" class="go" data-go="${pl.id}">위치</button></label>`};
      return `<div class="card"><h2>패키지</h2><p class="sub">고객은 패키지를 하나만 고를 수 있어요. 도면에는 고른 패키지의 구성이 모두 표시됩니다.</p>
      <div class="pkgs">${cfg.packages.map(x=>`<button type="button" data-pk="${x.id}" aria-pressed="${x.id===pk}"><i>${esc(String(x.code||x.id).slice(0,2))}</i>${esc(x.name.replace(/^[A-Z0-9]+\.\s*/,""))}</button>`).join("")}<button type="button" id="kadd">+ 패키지</button></div>
      ${k?`<div class="row"><input type="text" data-kn="${k.id}" value="${esc(k.name)}" aria-label="패키지 이름" style="flex:2;min-width:160px"><input type="number" step="10000" data-kp="${k.id}" value="${k.price}" aria-label="패키지 가격" style="flex:1;min-width:110px"><button class="b d" type="button" data-kdel="${k.id}">삭제</button></div>
      <input type="text" data-kt="${k.id}" value="${esc(k.note)}" placeholder="설명 (예: 무선 스위치 포함)" aria-label="설명" style="margin-top:6px">
      <div class="row" style="margin-top:6px"><span style="font-size:13px;color:var(--muted)">카드 글자</span><input type="text" data-kcode="${k.id}" value="${esc(k.code||k.id)}" aria-label="카드에 보이는 글자" style="width:70px"><label style="font-size:13px;display:inline-flex;gap:6px;align-items:center"><input type="checkbox" data-kfan="${k.id}"${k.fanReq?" checked":""}> 거실 실링팬 필수 선택 (보강비는 패키지에 포함)</label></div>
      <input type="text" data-ktip="${k.id}" value="${esc(k.tip||"")}" placeholder="패키지 옵션 아래 안내 (예: 각 방 실링팬 설치 시 도배는 상담 후 결정합니다.)" aria-label="안내 문구" style="margin-top:6px">
      <div class="row" style="margin-top:6px"><span style="font-size:13px;color:var(--muted)">도배 계획</span><select data-kw="${k.id}" aria-label="도배 계획" style="flex:1">${[["none","도배 안 함일 때 보임"],["full","전체 도배 예정일 때 보임"],["","항상 보임"]].map(([v,n])=>`<option value="${v}"${(k.wall||"")===v?" selected":""}>${n}</option>`).join("")}</select></div>
      <div class="tip" style="margin-top:12px"><b>거실 스위치</b> 패키지에 포함된 스위치와, 고객이 바꿀 수 있는 스위치(추가 금액)를 적어요. 바꿀 스위치를 비우면 고객은 바꿀 수 없어요.</div>
      <input type="text" data-ksw="${k.id}" value="${esc(k.sw||"")}" placeholder="포함 스위치 (예: 6구 터치 무선 스위치)" aria-label="포함 스위치">
      ${(k.swUp||[]).map((u,i)=>`<div class="row" style="margin-top:6px"><span style="font-size:13px;color:var(--muted)">변경</span><input type="text" data-kun="${k.id}|${i}" value="${esc(u.name)}" aria-label="바꿀 스위치 이름" style="flex:2;min-width:140px"><input type="number" step="10000" data-kup="${k.id}|${i}" value="${u.price||0}" aria-label="추가 금액" style="flex:1;min-width:100px"><button class="b d" type="button" data-kudel="${k.id}|${i}">삭제</button></div>`).join("")}
      <button class="b" type="button" data-kuadd="${k.id}" style="margin-top:6px">+ 바꿀 스위치 추가</button>
      <div class="row" style="margin-top:6px"><span style="font-size:13px;color:var(--muted)">패키지 사진</span><select data-kimg="${k.id}" aria-label="패키지 사진" style="flex:1">${GN.IMGS.concat(GN.IMGS.includes(k.img)||!k.img?[]:[k.img]).map(i=>`<option value="${i}"${k.img===i?" selected":""}>${i.replace("img/","")}</option>`).join("")}</select>${k.img?`<img src="${esc(k.img)}" alt="" style="width:64px;height:44px;object-fit:cover;border-radius:6px">`:""}</div>
      <div class="tip" style="margin-top:12px"><b>패키지 다운라이트 위치</b> 항목 옆 <b>위치</b>를 누르면 도면에서 바로 고칠 수 있어요. 이 패키지에만 쓰는 위치가 필요하면 아래에서 전용 항목을 추가하세요.</div>
      <div class="row"><select id="kprod" aria-label="전용으로 추가할 제품" style="flex:1">${prodOpts(cfg.products.find(p=>p.icon==="spot")?.id)}</select><select id="kroom" aria-label="공간" style="width:120px">${rooms.map(r=>`<option value="${r.id}">${r.n}</option>`).join("")}</select><button class="b a" type="button" id="kown">이 패키지 전용 추가</button></div>
      <div class="inc">${rooms.map(r=>{const L=cfg.placements.filter(p=>p.room===r.id&&p.cat!=="down");return L.length?`<h3>${r.n}</h3>`+L.map(incRow).join(""):""}).join("")}</div>`:`<p class="sub">패키지가 없어요.</p>`}</div>`},
    prod:()=>`<div class="card"><h2>제품·실링팬</h2><p class="sub">단위가 "개"면 개수만큼 곱해요. <b>패키지 할인가</b>를 넣으면 패키지 고객이 추가로 고를 때 그 가격이 적용됩니다 (0이면 할인 없음). 실링팬 도면 기호는 이름을 보고 자동으로 정해져요.</p>
      <div class="tw"><table><tr><th></th><th>종류</th><th>이름</th><th>단가</th><th>패키지 할인가</th><th>단위</th><th></th></tr>${CATORDER.map(c=>cfg.products.filter(p=>CAT[p.icon]===c)).flat().map(p=>`<tr><td>${GN.thumb(p,30)}</td><td><select data-pi="${p.id}" aria-label="종류">${Object.entries(ICONS).map(([k,n])=>`<option value="${k}"${k===p.icon?" selected":""}>${n}</option>`).join("")}</select></td><td><input type="text" data-pn="${p.id}" value="${esc(p.name)}" aria-label="이름" style="min-width:170px"></td><td><input type="number" step="1000" min="0" data-pp="${p.id}" value="${p.price}" aria-label="단가" style="width:110px"></td><td><input type="number" step="1000" min="0" data-pd="${p.id}" value="${p.pkgPrice||0}" aria-label="패키지 할인가" style="width:110px"></td><td><select data-pu="${p.id}" aria-label="단위" style="width:64px"><option${p.unit==="식"?" selected":""}>식</option><option${p.unit==="개"?" selected":""}>개</option></select></td><td><button class="b d" type="button" data-pdel="${p.id}">삭제</button></td></tr>`).join("")}</table></div>
      <div class="row" style="margin-top:12px"><button class="b p" type="button" id="padd">+ 제품 추가</button><button class="b" type="button" id="wadd">+ 우물조명 추가</button><button class="b" type="button" id="fadd">+ 실링팬 추가</button></div></div>
      <div class="card"><h2>각 방 실링팬 · 도배 선택</h2><p class="sub">도배 안 함을 고른 고객이 안방·침실에 실링팬을 고르면 아래 중 하나를 꼭 골라야 해요.</p><div class="tw"><table><tr><th>이름</th><th>가격</th></tr>${((cfg.paper||{}).items||[]).map((x,i)=>`<tr><td><input type="text" data-ppn="${i}" value="${esc(x.name)}" aria-label="이름"></td><td><input type="number" step="10000" min="0" data-ppp="${i}" value="${x.price||0}" aria-label="가격" style="width:120px"></td></tr>`).join("")}</table></div></div>
      <div class="card"><h2>다운라이트 구간 단가</h2><p class="sub">공간마다 다운라이트를 몇 개까지 제품 단가로 받고, 그 다음부터 개당 얼마를 받을지 정해요. 집중형과 확산형 개수를 합쳐서 셉니다. 켜지 않은 공간은 제품 단가 그대로예요.</p>
      <div class="tw"><table><tr><th>공간</th><th>구간 단가</th><th>몇 개까지 제품 단가</th><th>그 다음부터 개당</th></tr>${rooms.filter(r=>cfg.placements.some(p=>p.room===r.id&&p.cat==="down")).map(r=>{const t=(cfg.tiers||{})[r.id];return `<tr><td><b>${r.n}</b></td><td><input type="checkbox" data-ton="${r.id}"${t?" checked":""} aria-label="${r.n} 구간 단가 쓰기"></td><td><input type="number" min="1" step="1" data-tup="${r.id}" value="${t?t.upto:6}"${t?"":" disabled"} style="width:90px" aria-label="몇 개까지"> 개</td><td><input type="number" min="0" step="1000" data-tov="${r.id}" value="${t?t.over:20000}"${t?"":" disabled"} style="width:120px" aria-label="그 다음부터 개당"> 원</td></tr>`}).join("")}</table></div></div>
      <div class="card"><h2>실링팬 사진</h2><p class="sub">고객이 실링팬을 고르면 도면 아래와 카톡으로 보내는 견적서 이미지에 이 사진이 나와요.</p>${cfg.products.map((p,i)=>p.icon!=="fan"||!p.price?"":`<div class="li"><div class="lh"><b>${esc(p.name)}</b><span style="color:var(--muted);font-size:13px">${won(p.price)}</span></div>${IMGI(`products.${i}.img`,"사진")}</div>`).join("")}</div>
      <div class="card"><h2>TV 매립박스 사진·설명</h2><p class="sub">고객이 TV 매립박스를 고르면 도면 아래에 이 사진과 설명이 나와요. 시공 구성은 한 줄에 하나씩 적어 주세요.</p>
      ${cfg.products.map((p,i)=>p.icon!=="tv"?"":`<div class="li"><div class="lh"><b>${esc(p.name)}</b><span style="color:var(--muted);font-size:13px">${won(p.price)}</span></div>${IMGI(`products.${i}.img`,"사진")}${TI(`products.${i}.desc`,"설명","",3)}<label class="fld"><b>시공 구성</b><textarea data-spec="${p.id}" rows="4">${esc((p.spec||[]).join("\n"))}</textarea></label></div>`).join("")}</div>`,
    opt:()=>`<div class="card"><h2>옵션</h2><p class="sub">옵션은 해당 조명을 골랐을 때만 고객 화면에 나타나요. 우물조명 옵션은 공간마다(거실·주방 따로) 우물조명 바로 아래에 작게 펼쳐집니다. <b>자동</b>은 고객이 고르지 않아도 붙어요 (예: 실링팬 보강). <b>패키지 선택 시</b> 옵션은 체크한 패키지에서만 보여요.</p>
      <div class="tw"><table><tr><th>이름</th><th>가격</th><th>나타나는 때</th><th>자동</th><th></th></tr>${cfg.options.map(o=>`<tr><td><input type="text" data-on="${o.id}" value="${esc(o.name)}" aria-label="이름" style="min-width:170px">${o.when==="well"?`<select data-orm="${o.id}" aria-label="보이는 공간" style="margin-top:4px;font-size:12px">${[["","모든 우물 공간"],["living","거실만"],["kitchen","주방만"]].map(([v,n])=>`<option value="${v}"${((o.rooms||[]).length===1?o.rooms[0]:"")===v?" selected":""}>${n}</option>`).join("")}</select><input type="text" data-oliv="${o.id}" value="${esc((o.names&&o.names.living)||"")}" placeholder="거실에서 보일 이름 (비우면 같음)" aria-label="거실에서 보일 이름" style="min-width:170px;margin-top:4px;font-size:12px"><label style="display:block;font-size:12px;margin-top:4px"><input type="checkbox" data-onp="${o.id}"${o.noPkg?" checked":""}> 패키지 고르면 숨김</label>`:""}<input type="text" data-onote="${o.id}" value="${esc(o.note||"")}" placeholder="안내 문구 (선택)" aria-label="안내 문구" style="min-width:170px;margin-top:4px;font-size:12px"></td><td><input type="number" step="10000" data-op="${o.id}" value="${o.price}" aria-label="가격" style="width:110px"></td><td><select data-ow="${o.id}" aria-label="나타나는 때"><option value="pkg"${o.when==="pkg"?" selected":""}>패키지 선택 시</option>${Object.entries(CATN).map(([k,n])=>`<option value="${k}"${o.when===k?" selected":""}>${n} 선택 시</option>`).join("")}</select>${o.when==="pkg"?`<div class="only">${cfg.packages.map(k=>`<label><input type="checkbox" data-ok="${o.id}" value="${k.id}"${!o.pkgs||!o.pkgs.length||o.pkgs.includes(k.id)?" checked":""}>${esc(k.id)}</label>`).join("")}</div>`:""}</td><td>${o.when==="pkg"?"":`<input type="checkbox" data-oa="${o.id}"${o.auto?" checked":""} aria-label="자동 포함">`}</td><td><button class="b d" type="button" data-odel="${o.id}">삭제</button></td></tr>`).join("")}</table></div>
      <button class="b p" type="button" id="oadd" style="margin-top:12px">+ 옵션 추가</button></div>
      <div class="card"><h2>스위치 (공간별)</h2><p class="sub">고객이 공간마다 스위치를 펼쳐서 고릅니다. 체크한 공간에서만 보여요. 패키지를 고르면 거실 스위치는 패키지에 포함되고, 바꿀 수 있는 스위치는 패키지 탭에서 정합니다. 가격을 비우면 "상담"으로 보여요.</p>
      <div class="tw"><table><tr><th>이름</th><th>가격</th><th>보이는 공간</th><th></th></tr>${cfg.switches.map(s=>`<tr><td><input type="text" data-sn="${s.id}" value="${esc(s.name)}" aria-label="이름"></td><td><input type="number" step="10000" min="0" data-sp="${s.id}" value="${s.price??""}" placeholder="상담" aria-label="가격" style="width:120px"></td><td><div class="only">${rooms.filter(r=>!r.small).map(r=>`<label><input type="checkbox" data-sr="${s.id}" value="${r.id}"${!s.rooms||!s.rooms.length||s.rooms.includes(r.id)?" checked":""}>${r.n}</label>`).join("")}</div></td><td><button class="b d" type="button" data-sdel="${s.id}">삭제</button></td></tr>`).join("")}</table></div>
      <button class="b p" type="button" id="sadd" style="margin-top:12px">+ 스위치 추가</button></div>`,
    text:()=>{const t=cfg.texts||(cfg.texts={});const F=(k,n,big)=>`<label style="display:grid;gap:4px;margin-top:12px"><b style="font-size:13px">${n}</b>${big?`<textarea data-tx="${k}" rows="3" style="font:14px var(--font);padding:8px;border-radius:8px;border:1px solid var(--line-strong)">${esc(t[k])}</textarea>`:`<input type="text" data-tx="${k}" value="${esc(t[k])}">`}</label>`;
      return `<div class="card"><h2>문구</h2><p class="sub">셀프 견적 화면에 보이는 문구입니다. 바꾼 뒤 <b>확정하기</b>를 눌러야 고객 화면에 나타나요. 패키지 이름과 설명은 패키지 탭에서 바꿉니다.</p>${F("quoteTitle","제목")}${F("quoteIntro","제목 아래 안내",true)}<h3 style="margin-top:18px;font-size:14px">첫 화면 · 도배 계획</h3>${F("wallQ","질문")}${F("wallN","도배 안 함")}${F("wallNd","└ 설명")}${F("wallNe","└ 버튼 아래 작은 글씨")}${F("wallF","전체 도배 예정")}${F("wallFd","└ 설명")}${F("wallFe","└ 버튼 아래 작은 글씨")}${F("pkRule","패키지 기준 (패키지 선택 옆·견적서 이미지에 작은 글씨)")}${F("planNote","도면 아래 안내 문구",true)}</div>`},
    support:()=>`<div class="card"><h2>고객센터</h2><p class="sub">고객센터 페이지, 머리글·하단 바·바닥글의 연락처와 모든 카카오톡 상담 버튼에 함께 쓰여요. 바꾼 뒤 <b>확정하기</b>를 눌러야 홈페이지에 나타나요.</p>
      <div class="g2">${TI("support.tel","전화번호","02-000-0000")}${TI("support.kakao","카카오톡 채널 주소","https://pf.kakao.com/...")}${TI("support.youtube","유튜브 주소","https://www.youtube.com/@...")}${TI("support.relay","견적 자동 수신 주소 (구글 Apps Script 웹 앱 주소 · 넣으면 바로 상담 연결을 누를 때 견적이 카톡으로 먼저 와요)","https://script.google.com/macros/s/.../exec")}${TI("support.hours","상담 시간")}${TI("support.as","A/S 안내")}</div>${TI("support.intro","페이지 첫 줄 안내","",2)}</div>
      <div class="card"><h2>회사 정보 (바닥글)</h2><p class="sub">모든 페이지 맨 아래에 보여요. 전화번호는 위의 고객센터 전화번호를 함께 써요.</p><div class="g2">${TI("company.ceo","대표")}${TI("company.biz","사업자등록번호")}${TI("company.extra","추가 줄 (예: TEAM.NEO 사업자번호 / 면허번호)")}${TI("company.hours","바닥글 영업 시간")}</div>${TI("company.addr","주소")}</div>
      <div class="card"><h2>자주 묻는 질문</h2><p class="sub">위에서부터 순서대로 보여요.</p>${LIST("support.faq",(b)=>TI(b+".q","질문")+TI(b+".a","답변","",3),"+ 질문 추가")}</div>`,
    event:()=>`<div class="card"><h2>이벤트</h2><p class="sub">이벤트 페이지에 카드로 보여요. <b>진행 중</b>을 끄면 "종료"로 바뀌고 목록 아래로 내려가요. <b>숨기기</b>를 켜면 지우지 않고 홈페이지에서만 감춰요. 완전히 없애려면 <b>삭제</b>를 누르세요.</p>${TI("eventIntro","페이지 첫 줄 안내","",2)}</div>
      <div class="card">${LIST("events",(b,x)=>`<div class="row" style="gap:18px;flex-wrap:wrap"><label class="fld chk"><input type="checkbox" data-kb="${b}.on"${x.on?" checked":""}> 진행 중</label><label class="fld chk"><input type="checkbox" data-kb="${b}.hide"${x.hide?" checked":""}> 홈페이지에서 숨기기</label></div><label class="fld"><b>아이콘 (사진이 없을 때 보여요)</b><select data-ks="${b}.icon"><option value="">없음</option>${Object.entries(GN.EVICON).map(([k,v])=>`<option value="${k}"${x.icon===k?" selected":""}>${v.n}</option>`).join("")}</select></label><div class="g2">${TI(b+".title","제목")}${TI(b+".period","기간","예: 2026.12.01 ~ 12.31 또는 상시")}</div>${IMGI(b+".img","대표 사진")}${TI(b+".sum","한 줄 소개","",2)}${TI(b+".body","자세한 내용 (줄바꿈 그대로 보여요)","",6)}${x.img?`<button class="b" type="button" data-imgclr="${b}.img" style="margin-top:8px">사진 빼고 아이콘으로 보이기</button>`:""}`,"+ 이벤트 추가")}</div>`,
    cases:()=>`<div class="card"><h2>시공사례 (블로그)</h2><p class="sub">시공사례 페이지는 먼저 블로그 RSS에서 최신 글을 자동으로 불러오고, 불러오지 못하면 아래에 직접 넣은 글을 보여 줘요. 블로그 글 주소와 제목, 대표 사진 주소를 넣어 두면 언제나 보여요.</p>
      <div class="g2">${TI("cases.blog","블로그 주소")}${TI("cases.rss","RSS 주소")}</div></div>
      <div class="card"><h2>직접 넣은 글</h2>${LIST("cases.items",(b)=>`<div class="g2">${TI(b+".title","제목")}${TI(b+".url","글 주소","https://blog.naver.com/zuibi/...")}${TI(b+".date","날짜","2026-12-08")}${TI(b+".author","작성자 (비우면 안 보임)")}</div>${IMGI(b+".img","대표 사진")}${TI(b+".excerpt","요약","",3)}`,"+ 글 추가")}</div>`,
    showroom:()=>`<div class="card"><h2>쇼룸 방문 안내</h2><p class="sub">쇼룸안내 페이지의 방문 정보예요. 네이버 지도 주소를 비우면 주소로 네이버 지도 검색을 열어요.</p>
      ${TI("showroom.addr","주소")}${TI("showroom.map","네이버 지도 주소","https://naver.me/...")}<div class="g2">${TI("showroom.hours","운영 시간")}${TI("showroom.parking","주차")}</div>${TI("showroom.note","안내 문구","",2)}</div>`,
    lt:()=>{if(!window.LT)return `<div class="card"><p class="sub">lt-data.js를 불러오지 못했어요.</p></div>`;ensureLt();
      const fld=(id,f,label,big,ph="")=>TI(`lt.items.${id}.${f}`,label,ph,big);
      const item=(s,it)=>{const id=it.id,o=cfg.lt.items[id],th=(o.imgs||[]).find(Boolean),key=`lt.items.${id}`;
        return `<details class="li ltd" data-lto="${id}"${ltOpen.has(id)?" open":""}><summary>${th?`<img src="${esc(th)}" alt="" class="mini">`:`<span class="mini ph">사진 없음</span>`}<b>${esc(o.n||it.n)}</b><small>${esc(o.t||"")}</small></summary>
        <div class="g2">${fld(id,"n","이름")}${fld(id,"t","작은 제목 (분류)")}</div>
        ${fld(id,"s","카드 요약 (한두 줄)","2")}${fld(id,"ds","상세 설명 (비우면 요약을 보여 줘요)","3")}
        <label class="fld"><b>특징 (한 줄에 하나)</b><textarea data-ltp="${id}" rows="3">${esc((o.pts||[]).join("\n"))}</textarea></label>
        <label class="fld"><b>표 (한 줄에 "항목 | 내용")</b><textarea data-ltt="${id}" rows="3" placeholder="외관 | 마감 테두리 노출">${esc((o.tb||[]).map(r=>r.join(" | ")).join("\n"))}</textarea></label>
        ${fld(id,"nt","아래 작은 안내 (※)","2")}
        <div class="fld"><b>사진 (첫 사진이 카드에 보여요)</b></div>${LIST(key+".imgs",b=>IMGI(b,"사진"),"+ 사진 추가")}
        <div class="row" style="margin-top:10px"><button class="b d" type="button" data-ltreset="${id}">이 품목을 처음 내용으로</button></div></details>`};
      return `<div class="card"><h2>조명설계 페이지</h2><p class="sub">조명설계 페이지의 품목 사진, 이름, 설명을 고칩니다. 바꾼 뒤 <b>확정하기</b>를 눌러야 홈페이지에 나타나요. 사진은 "사진 올리기"로 바로 올리거나 주소(img/... 또는 https://...)를 넣으면 됩니다. 올린 사진은 이 브라우저에 저장되니 너무 많이 올리면 저장이 안 될 수 있어요.</p>
        <p class="sub" style="margin-top:6px"><a href="lighting.html?preview=draft" style="color:var(--teal,#0f6e7c);font-weight:700">확정 전 미리보기 →</a></p></div>
        <div class="card"><h2>로고</h2><p class="sub">분류 소개 칸에 들어가는 로고예요. 스마트폰 카드에도 같은 로고가 쓰여요.</p><div class="g2">${IMGI("lt.logos.interior","조명인테리어 로고")}${IMGI("lt.logos.smart","스마트제어 CCT (스마트싱스) 로고")}</div></div>
        ${LT.SECS.filter(s=>s.items&&s.items.length).map(s=>`<div class="card"><h2>${esc(s.no)} · ${esc(s.name)}</h2>${s.items.map(it=>item(s,it)).join("")}</div>`).join("")}`},
    file:()=>{const g=GH()||{};return `<div class="card"><h2>홈페이지 연결 (GitHub)</h2><p class="sub">연결해 두면 <b>확정하기</b>를 누를 때 내용과 올린 사진이 홈페이지에 함께 올라가요. 1~2분 뒤 방문자 화면에 반영돼요. 토큰은 이 브라우저에만 저장돼요.</p>
      <div class="g2"><label class="fld"><b>저장소 (아이디/저장소이름)</b><input type="text" id="gh-repo" value="${esc(g.repo||"")}" placeholder="예: gongganuri/homepage"></label><label class="fld"><b>브랜치</b><input type="text" id="gh-br" value="${esc(g.branch||"main")}"></label></div>
      <label class="fld"><b>토큰 (GitHub에서 만든 fine-grained token, Contents 읽기·쓰기)</b><input type="password" id="gh-tok" value="${esc(g.token||"")}" autocomplete="off"></label>
      <div class="row"><button class="b p" type="button" id="gh-save">연결 저장하고 확인</button>${g.repo?`<button class="b d" type="button" id="gh-off">연결 끊기</button>`:""}</div><p class="msg" id="gh-msg">${g.repo?`연결됨: ${esc(g.repo)}`:"연결 안 됨 · 확정한 내용은 이 브라우저에만 저장돼요"}</p></div>
      <div class="card"><h2>파일</h2><p class="sub">설정을 파일로 내려받아 보관하거나 다른 브라우저로 옮길 때 써요.</p>
      <div class="row"><button class="b p" type="button" id="exp">설정 파일 내려받기</button><label class="b" style="display:inline-flex;align-items:center;cursor:pointer">설정 파일 불러오기<input type="file" accept="application/json,.json" id="imp" hidden></label><button class="b d" type="button" id="rst">초안을 처음 값으로</button></div>
      <p class="msg" id="fmsg"></p></div>`}
  };
  const render=()=>{side.innerHTML=views[tab]();document.querySelector(".grid").classList.toggle("full",!!FULL[tab]);renderPlan();status()};
  const syncTabs=()=>document.querySelectorAll("#tabs [data-t]").forEach(x=>x.setAttribute("aria-selected",String(x.dataset.t===tab)));
  const startEdit=id=>{const pl=find(cfg.placements,id);if(!pl)return;room=pl.room;editing=id;tab="place";syncTabs()};

  /* 입력 */
  side.addEventListener("input",e=>{const t=e.target,d=t.dataset;
    if(d.lb)find(cfg.placements,d.lb).label=t.value;
    else if(d.pn)PRD(d.pn).name=t.value;
    else if(d.pp)PRD(d.pp).price=+t.value||0;
    else if(d.pd)PRD(d.pd).pkgPrice=+t.value||0;
    else if(d.kn)find(cfg.packages,d.kn).name=t.value;
    else if(d.kp)find(cfg.packages,d.kp).price=+t.value||0;
    else if(d.kt)find(cfg.packages,d.kt).note=t.value;
    else if(d.ksw)find(cfg.packages,d.ksw).sw=t.value;
    else if(d.kcode)find(cfg.packages,d.kcode).code=t.value.trim();
    else if(d.kfan)find(cfg.packages,d.kfan).fanReq=t.checked;
    else if(d.ktip){const k=find(cfg.packages,d.ktip);if(t.value)k.tip=t.value;else delete k.tip}
    else if(d.ppn)cfg.paper.items[+d.ppn].name=t.value;
    else if(d.ppp)cfg.paper.items[+d.ppp].price=+t.value||0;
    else if(d.kun){const[a,i]=d.kun.split("|");find(cfg.packages,a).swUp[+i].name=t.value}
    else if(d.kup){const[a,i]=d.kup.split("|");find(cfg.packages,a).swUp[+i].price=+t.value||0}
    else if(d.onote){const o=find(cfg.options,d.onote);if(t.value)o.note=t.value;else delete o.note}
    else if(d.oliv){const o=find(cfg.options,d.oliv);o.names=o.names||{};if(t.value)o.names.living=t.value;else delete o.names.living}
    else if(d.onp)find(cfg.options,d.onp).noPkg=t.checked;
    else if(d.orm){const o=find(cfg.options,d.orm);if(t.value)o.rooms=[t.value];else delete o.rooms}
    else if(d.on)find(cfg.options,d.on).name=t.value;
    else if(d.op)find(cfg.options,d.op).price=+t.value||0;
    else if(d.sn)find(cfg.switches,d.sn).name=t.value;
    else if(d.tx){cfg.texts=cfg.texts||{};cfg.texts[d.tx]=t.value}
    else if(d.k){if(t.readOnly)return;setP(cfg,d.k,t.value)}
    else if(d.spec)PRD(d.spec).spec=t.value.split("\n").map(x=>x.trim()).filter(Boolean);
    else if(d.tup){cfg.tiers[d.tup].upto=+t.value||1}
    else if(d.tov){cfg.tiers[d.tov].over=+t.value||0}
    else if(d.sp)find(cfg.switches,d.sp).price=t.value===""?null:+t.value;
    else if(d.ltp)cfg.lt.items[d.ltp].pts=t.value.split("\n").map(x=>x.trim()).filter(Boolean);
    else if(d.ltt)cfg.lt.items[d.ltt].tb=t.value.split("\n").map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf("|");return i<0?[x,""]:[x.slice(0,i).trim(),x.slice(i+1).trim()]});
    else return;persist()});
  side.addEventListener("toggle",e=>{const id=e.target.dataset&&e.target.dataset.lto;if(!id)return;e.target.open?ltOpen.add(id):ltOpen.delete(id)},true);
  side.addEventListener("change",e=>{const t=e.target,d=t.dataset;
    if(d.pf){const pl=find(cfg.placements,d.pf),old=PRD(pl.prod),nw=PRD(t.value);pl.prod=t.value;if(old&&nw&&(NPTS[old.icon]||0)!==(NPTS[nw.icon]||0))pl.pts=[];if(NPTS[nw.icon]===1&&!pl.pts.length)pl.pts=[R[pl.room].c.slice()]}
    else if(d.po)find(cfg.placements,d.po).pkgOnly=t.checked;
    else if(d.vt)find(cfg.placements,d.vt).vert=t.checked;
    else if(d.only){const pl=find(cfg.placements,d.only),all=cfg.products.filter(x=>CAT[x.icon]===pl.cat).map(x=>x.id);let s=new Set(pl.only&&pl.only.length?pl.only:all);t.checked?s.add(t.value):s.delete(t.value);pl.only=s.size===all.length?[]:[...s]}
    else if(d.pi)PRD(d.pi).icon=t.value;
    else if(d.pu)PRD(d.pu).unit=t.value;
    else if(d.ki){const k=find(cfg.packages,pk);k.inc=t.checked?[...new Set(k.inc.concat(d.ki))]:k.inc.filter(i=>i!==d.ki)}
    else if(d.kc){const k=find(cfg.packages,pk);k.inc=k.inc.filter(s=>incId(s)!==d.kc);if(t.value)k.inc.push(d.kc+"@"+t.value)}
    else if(d.ow){const o=find(cfg.options,d.ow);o.when=t.value;if(o.when==="pkg")o.auto=false}
    else if(d.ok){const o=find(cfg.options,d.ok),all=cfg.packages.map(k=>k.id);let s=new Set(o.pkgs&&o.pkgs.length?o.pkgs:all);t.checked?s.add(t.value):s.delete(t.value);o.pkgs=s.size===all.length?[]:[...s]}
    else if(d.oa)find(cfg.options,d.oa).auto=t.checked;
    else if(d.kimg)find(cfg.packages,d.kimg).img=t.value;
    else if(d.kw!==undefined&&t.dataset.kw){find(cfg.packages,d.kw).wall=t.value}
    else if(d.kb)setP(cfg,d.kb,t.checked);
    else if(d.ks)setP(cfg,d.ks,t.value);
    else if(d.ton){cfg.tiers=cfg.tiers||{};if(t.checked)cfg.tiers[d.ton]={upto:6,over:20000};else delete cfg.tiers[d.ton]}
    else if(d.up){const f=t.files[0];if(!f)return;shrink(f).then(u=>{setP(cfg,d.up,u);persist();render()});return}
    else if(d.sr){const o=find(cfg.switches,d.sr),all=rooms.filter(r=>!r.small).map(r=>r.id);let st=new Set(o.rooms&&o.rooms.length?o.rooms:all);t.checked?st.add(t.value):st.delete(t.value);o.rooms=st.size===all.length?[]:[...st]}
    else if(t.id==="imp"){const f=t.files[0];if(!f)return;f.text().then(s=>{try{const v=JSON.parse(s);if(!v.products||!v.placements||v.ver!==3)throw 0;cfg=GN.fill(v);cfg.switches=cfg.switches||[];persist();render();document.getElementById("fmsg").textContent="불러왔어요. 확인 후 확정하기를 누르세요."}catch(x){document.getElementById("fmsg").textContent="지금 버전의 셀프 견적 설정 파일이 아니에요."}});return}
    else return;persist();render()});
  side.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
    if(d.room){room=d.room;editing=null}
    else if(d.edit){editing=editing===d.edit?null:d.edit}
    else if(d.go){e.preventDefault();startEdit(d.go)}
    else if(d.pk){pk=d.pk;editing=null}
    else if(d.del){if(!confirmInline(b))return;cfg.placements=cfg.placements.filter(p=>p.id!==d.del);cfg.packages.forEach(k=>k.inc=k.inc.filter(s=>incId(s)!==d.del));if(editing===d.del)editing=null}
    else if(b.id==="add"){const v=document.getElementById("newp").value;let pl;
      if(v.startsWith("cat:")){const c=v.slice(4);pl={id:uid("pl-"),room,cat:c,label:"",pts:c==="fan"?[R[room].c.slice()]:[]}}
      else{const p=PRD(v);pl={id:uid("pl-"),room,prod:v,label:"",pts:NPTS[p.icon]===1?[R[room].c.slice()]:[]}}
      cfg.placements.push(pl);editing=pl.id}
    else if(b.id==="kown"){const k=find(cfg.packages,pk),pid=document.getElementById("kprod").value,rm=document.getElementById("kroom").value,p=PRD(pid);
      const pl={id:uid("pl-"),room:rm,prod:pid,label:`${p.name} (${String(k.id).slice(0,8)} 패키지)`,pts:NPTS[p.icon]===1?[R[rm].c.slice()]:[],pkgOnly:true};cfg.placements.push(pl);k.inc.push(pl.id);startEdit(pl.id)}
    else if(d.pdel){const used=cfg.placements.some(p=>p.prod===d.pdel)||cfg.packages.some(k=>k.inc.some(s=>String(s).split("@")[1]===d.pdel));if(used){b.textContent="위치·패키지에서 먼저 빼 주세요";return}if(!confirmInline(b))return;cfg.products=cfg.products.filter(p=>p.id!==d.pdel)}
    else if(b.id==="padd")cfg.products.push({id:uid("p-"),name:"새 제품",icon:"spot",price:0,unit:"개",pkgPrice:0});
    else if(b.id==="wadd")cfg.products.push({id:uid("p-"),name:"새 우물조명",icon:"well-sq",price:0,unit:"식",pkgPrice:0});
    else if(b.id==="fadd")cfg.products.push({id:uid("p-"),name:"새 실링팬",icon:"fan",price:0,unit:"식",pkgPrice:0});
    else if(d.kdel){if(!confirmInline(b))return;cfg.packages=cfg.packages.filter(k=>k.id!==d.kdel);pk=(cfg.packages[0]||{}).id}
    else if(b.id==="kadd"){const id=String.fromCharCode(65+cfg.packages.length);const k={id:cfg.packages.some(x=>x.id===id)?uid("k"):id,name:"새 패키지",price:0,note:"",inc:[]};cfg.packages.push(k);pk=k.id}
    else if(d.kudel){const[a,i]=d.kudel.split("|");find(cfg.packages,a).swUp.splice(+i,1)}
    else if(d.kuadd){const k=find(cfg.packages,d.kuadd);k.swUp=k.swUp||[];k.swUp.push({id:uid("u"),name:"새 스위치",price:0})}
    else if(d.odel){if(!confirmInline(b))return;cfg.options=cfg.options.filter(o=>o.id!==d.odel)}
    else if(b.id==="oadd")cfg.options.push({id:uid("o-"),name:"새 옵션",price:0,when:"well",auto:false});
    else if(d.sdel){if(!confirmInline(b))return;cfg.switches=cfg.switches.filter(s=>s.id!==d.sdel)}
    else if(d.imgclr)setP(cfg,d.imgclr,"");
    else if(d.ladd){const L=getP(cfg,d.ladd),T={"support.faq":{q:"",a:""},events:{id:uid("ev"),on:true,title:"새 이벤트",period:"",img:"",sum:"",body:""},"cases.items":{title:"",url:"",img:"",excerpt:"",date:"",author:""}};L.push(/\.imgs$/.test(d.ladd)?"":GN.clone(T[d.ladd]||{}))}
    else if(d.ltreset){if(!confirmInline(b))return;delete cfg.lt.items[d.ltreset];ensureLt()}
    else if(d.ldel){if(!confirmInline(b))return;const ks=d.ldel.split("."),i=+ks.pop();getP(cfg,ks.join(".")).splice(i,1)}
    else if(d.lup){const ks=d.lup.split("."),i=+ks.pop(),L=getP(cfg,ks.join("."));[L[i-1],L[i]]=[L[i],L[i-1]]}
    else if(b.id==="sadd")cfg.switches.push({id:uid("sw-"),name:"새 스위치",price:null,rooms:[]});
    else if(b.id==="exp"){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(cfg,null,1)],{type:"application/json"}));a.download="gongannuri-quote-config.json";a.click();document.getElementById("fmsg").textContent="설정 파일을 내려받았어요.";return}
    else if(b.id==="gh-off"){localStorage.removeItem("gn-gh");render();return}
    else if(b.id==="gh-save"){const g={repo:document.getElementById("gh-repo").value.trim().replace(/^https?:\/\/github\.com\//,"").replace(/\/$/,""),branch:document.getElementById("gh-br").value.trim()||"main",token:document.getElementById("gh-tok").value.trim()},m=document.getElementById("gh-msg");
      if(!/^[^/\s]+\/[^/\s]+$/.test(g.repo)||!g.token){m.textContent="저장소(아이디/이름)와 토큰을 넣어 주세요";return}
      m.textContent="확인하는 중…";fetch("https://api.github.com/repos/"+g.repo,{headers:{Authorization:"Bearer "+g.token,Accept:"application/vnd.github+json"}}).then(async r=>{if(!r.ok)throw new Error(r.status===404?"저장소를 찾지 못했어요 (이름이나 토큰 권한 확인)":r.status===401?"토큰이 맞지 않아요":"오류 "+r.status);const j=await r.json();if(j.permissions&&!j.permissions.push)throw new Error("이 토큰으로는 저장소에 쓸 수 없어요");localStorage.setItem("gn-gh",JSON.stringify(g));m.textContent="연결됐어요: "+g.repo+" · 이제 확정하기를 누르면 홈페이지에 올라가요"}).catch(e=>{m.textContent="연결 실패: "+(/fetch|NetworkError|Load failed/i.test(e.message)?"GitHub에 접속하지 못했어요. 미리보기 화면에서는 연결되지 않으니 홈페이지 주소(…github.io/gongganuri-homepage/admin.html)에서 해 주세요. 광고 차단 확장 프로그램이 있으면 잠시 꺼 주세요.":e.message)});return}
    else if(b.id==="rst"){if(!confirmInline(b))return;cfg=GN.reset();editing=null;persist();render();return}
    else return;persist();render()});
  function confirmInline(b){if(b.dataset.sure)return true;const t=b.textContent;b.dataset.sure="1";b.textContent="한 번 더 누르면 실행";setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent=t}},3000);return false}
  document.getElementById("tabs").addEventListener("click",e=>{const b=e.target.closest("[data-t]");if(!b)return;tab=b.dataset.t;editing=null;syncTabs();render()});
  window.addEventListener("storage",status);
  render();
}
