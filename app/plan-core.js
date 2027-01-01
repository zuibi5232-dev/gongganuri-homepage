/* 도면 자동 견적 계산부: 벽 찾기, 자동 배치, 금액. 화면(plan.js)과 따로 두어 시험하기 쉽게 한다.
   단가·패키지·조명 자리는 홈페이지 셀프 견적(quote-core.js)의 설정을 그대로 쓴다. */
window.PLAN=(()=>{
  const G=window.GN;
  /* 방 종류. t = 셀프 견적에서 본뜰 방, down·kind = 다운라이트 기본 개수와 종류(대표님 완성 배치도 1장 기준, 거실·욕실은 초안) */
  const TYPES=[
    {id:'living',n:'거실',t:'living',down:6},{id:'kitchen',n:'주방·식당',t:'kitchen',down:3,grid:1,kind:'wide'},
    {id:'master',n:'안방',t:'master',down:6,kind:'wide'},{id:'bed1',n:'침실1',t:'bed1',down:8,kind:'wide'},{id:'bed2',n:'침실2',t:'bed2',down:8,kind:'wide'},{id:'bed3',n:'침실3',t:'bed1',down:8,kind:'wide'},
    {id:'hall',n:'현관·복도',t:'hall',down:3,grid:1,kind:'wide'},{id:'bath1',n:'욕실1',t:'bath1',down:0},{id:'bath2',n:'욕실2',t:'bath2',down:0},
    {id:'etc',n:'기타 공간',t:null,down:2,grid:1,many:1}
  ];
  const T=Object.fromEntries(TYPES.map(x=>[x.id,x]));
  const box=poly=>{const p=poly.split(' ').map(s=>s.split(',').map(Number)),X=p.map(a=>a[0]),Y=p.map(a=>a[1]),x=Math.min(...X),y=Math.min(...Y);return[x,y,Math.max(...X)-x,Math.max(...Y)-y]};
  const TB=Object.fromEntries(G.rooms.map(r=>[r.id,box(r.poly)]));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  /* ── 벽 찾기 ── 사진을 흑백으로 나눈 뒤, 누른 자리에서 네모를 벽에 닿을 때까지 넓힌다 */
  const mask=(im)=>{const{data,width:W,height:H}=im,L=new Uint8Array(W*H),h=new Uint32Array(256);
    for(let i=0,j=0;j<L.length;i+=4,j++){const v=(data[i]*3+data[i+1]*6+data[i+2])/10|0;L[j]=v;h[v]++}
    let s=0,med=255;for(let v=0;v<256;v++){s+=h[v];if(s>=L.length/2){med=v;break}}
    const th=Math.min(115,med*.5),D=new Uint8Array(W*H);for(let j=0;j<L.length;j++)D[j]=L[j]<th?1:0;
    /* 집 바깥 테두리: 두꺼운 검은 선(벽)이 모인 첫 줄과 마지막 줄. 바깥의 얇은 치수선과 글자는 세지 않는다 */
    const R=new Uint32Array(H),K=new Uint32Array(W);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const j=y*W+x;if(D[j]&&D[j-1]&&D[j+1]&&D[j-W]&&D[j+W]&&D[j-W-1]&&D[j+W+1]&&D[j-W+1]&&D[j+W-1]){R[y]++;K[x]++}}
    const f=(a,n)=>{let i=0,z=a.length-1;while(i<z&&a[i]<n)i++;while(z>i&&a[z]<n)z--;return[i,z]},[y0,y1]=f(R,W*.04),[x0,x1]=f(K,H*.04);
    return{D,W,H,B:x1-x0>W*.3&&y1-y0>H*.3?[x0,y0,x1,y1]:[0,0,W-1,H-1]}};
  const grow=(m,px,py,t0=3)=>{const{D,W,H,B}=m,at=(x,y)=>x<0||y<0||x>=W||y>=H?0:D[y*W+x];
    let l=Math.round(px)-6,r=l+12,t=Math.round(py)-6,b=t+12;const done={l:0,r:0,t:0,b:0};
    /* 한 변이 벽인가: 두꺼운 검은 선이 변의 30% 이상이거나, 얇은 선이라도 변의 85% 이상(창문·붙박이장) */
    const wall=(k)=>{const v=k==='l'||k==='r',a=v?t:l,z=v?b:r,n=z-a+1,p=k==='l'?l-1:k==='r'?r+1:k==='t'?t-1:b+1,d=k==='l'||k==='t'?-1:1;
      let thick=0,thin=0;for(let q=a;q<=z;q++){let c=0;for(let e=0;e<t0;e++)c+=v?at(p+d*e,q):at(q,p+d*e);if(c===t0)thick++;if(c)thin++}
      return thick>=Math.max(26,n*.3)||(n>=60&&thin>=n*.85)};
    for(let i=0;i<4000;i++){let moved=0;for(const k of['l','r','t','b']){if(done[k])continue;
        if(k==='l'?l<=B[0]+2:k==='t'?t<=B[1]+2:k==='r'?r>=B[2]-2:b>=B[3]-2){done[k]=2;continue}
        if(wall(k)){done[k]=1;continue}
        if(k==='l')l--;else if(k==='r')r++;else if(k==='t')t--;else b++;moved=1}
      if(!moved){/* 다 넓힌 뒤 한 번 더 확인: 짧을 때 글자를 벽으로 본 변은 다시 넓힌다 */let again=0;for(const k in done)if(done[k]===1&&!wall(k)){done[k]=0;again=1}if(!again)break}}
    const open=Object.values(done).some(x=>x===2);
    /* 문이나 드레스룸 틈으로 새어 나갔으면, 안쪽을 가로지르는 두꺼운 벽에서 누른 자리 쪽만 남긴다 */
    const cut=v=>{const a=v?t:l,z=v?b:r,lo=v?l:t,hi=v?r:b,c=Math.round(v?px:py);let A=lo,Z=hi;
      for(let p=lo+8;p<hi-8;p++){if(Math.abs(p-c)<10)continue;let n=0;for(let q=a;q<=z;q++)if(v?at(p-1,q)&&at(p,q)&&at(p+1,q):at(q,p-1)&&at(q,p)&&at(q,p+1))n++;if(n>=(z-a+1)*.5){if(p<c)A=Math.max(A,p+2);else{Z=Math.min(Z,p-2);break}}}return[A,Z]};
    [t,b]=cut(false);[l,r]=cut(true);[t,b]=cut(false);
    return{rect:[l,t,r-l,b-t],open}};
  const iou=(a,b)=>{const w=Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]),h=Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]);if(w<=0||h<=0)return 0;const i=w*h;return i/(a[2]*a[3]+b[2]*b[3]-i)};
  /* AI가 어림한 네모를 벽에 맞춘다. 크게 달라지면 AI 값을 둔다 */
  const snap=(m,rect)=>{const g=grow(m,rect[0]+rect[2]/2,rect[1]+rect[3]/2);return!g.open&&iou(g.rect,rect)>.55?g.rect:rect};

  /* ── 자동 배치 ── 셀프 견적 도면의 자리를 방 크기에 맞춰 옮긴다. win = 창문 쪽(기본 아래) */
  const mapPt=(room,[x,y])=>{const b=TB[T[room.type].t];return inRoom(room,(x-b[0])/b[2],(y-b[1])/b[3])};
  /* 방 안 비율(0~1) → 도면 좌표. 창문 쪽이 아래인 것으로 보고 돌린다 */
  const inRoom=(room,u,v)=>{
    if(room.flip)u=1-u;
    if(room.win==='U'){u=1-u;v=1-v}else if(room.win==='L')[u,v]=[1-v,u];else if(room.win==='R')[u,v]=[v,1-u];
    const[X,Y,W,H]=room.rect;return[X+clamp(u,.02,.98)*W,Y+clamp(v,.02,.98)*H]};
  /* 침실: 창문을 바라보고 양옆 벽 가까이, 모서리마다 2개씩. 가운데는 실링팬 자리로 비운다 */
  const BED=[[.1,.2],[.9,.2],[.1,.84],[.9,.84],[.1,.33],[.9,.33],[.1,.71],[.9,.71]];
  /* 고른 간격: 끝은 간격의 반 */
  const grid=(rect,n)=>{const[X,Y,W,H]=rect;if(n<1)return[];let best=null;
    for(let c=1;c<=n;c++){const r=Math.ceil(n/c),dx=W/c,dy=H/r,s=Math.abs(Math.log(dx/dy))+(c*r-n)*.35;if(!best||s<best.s)best={c,r,s}}
    const out=[];for(let j=0;j<best.r;j++){const left=n-out.length,k=Math.min(best.c,left);for(let i=0;i<k;i++)out.push([X+W*(i+.5)/k,Y+H*(j+.5)/best.r])}return out};
  const KEEP={well:1,bar:1,line:1,tv:1};
  const place=(cfg,room,pl,prod,n)=>{const ty=T[room.type],cat=pl?G.catOfPl(cfg,pl):'down';
    /* 주방은 식탁 자리(아래쪽)의 양옆 벽을 따라 놓는다. 가운데는 싱크대·식탁등 자리 */
    if(cat==='down'&&room.type==='kitchen'&&n<=6){const[X,Y,W,H]=room.rect,rt=Math.ceil(n/2),lt=n-rt,col=(u,k)=>Array.from({length:k},(_,i)=>[X+W*u,Y+H*(.5+.45*(i+.5)/k)]);return[...col(.9,rt),...col(.1,lt)]}
    if(cat==='down'&&/^(bed|master)/.test(room.type)&&n<=8)return BED.slice(0,n).map(([u,v])=>inRoom(room,u,v));
    if(cat==='down'&&(ty.grid||!pl))return grid(room.rect,n);
    let p=pl.pts.map(q=>mapPt(room,q));if(cat==='down'&&prod.unit==='개'&&n!=null)p=n<=p.length?p.slice(0,n):grid(room.rect,n);
    return p};
  /* 그 방에서 고를 수 있는 자리 */
  const slots=(cfg,room)=>{const t=T[room.type].t;return t?cfg.placements.filter(p=>p.room===t&&!p.pkgOnly&&p.cat!=='down'):[]};
  /* 방 상태(sel)와 패키지로 조명 목록을 만든다 → {key,room,pl,p,pts,inc} */
  const layout=(cfg,S)=>{const PR=Object.fromEntries(cfg.products.map(p=>[p.id,p])),PL=Object.fromEntries(cfg.placements.map(p=>[p.id,p])),k=cfg.packages.find(p=>p.id===S.pkg),out=[],miss=[],cover=new Set();
    if(k)k.inc.forEach(s=>{const[id,pr]=String(s).split('@'),pl=PL[id];if(!pl)return;const p=PR[pr||pl.prod];if(!p)return;
      const r=S.rooms.find(x=>x.type===pl.room);if(!r){miss.push(G.labelOf(pl,p));return}
      cover.add(r.id+'|'+id);out.push({key:r.id+'|'+id,room:r,pl,p,pts:place(cfg,r,pl,p,p.unit==='개'?pl.pts.length:null),inc:true})});
    S.rooms.forEach(r=>{const s=r.sel||{};
      slots(cfg,r).forEach(pl=>{const key=r.id+'|'+pl.id;if(cover.has(key))return;const v=(s.pick||{})[pl.id];if(!v)return;const p=PR[pl.cat?v:pl.prod];if(!p)return;
        out.push({key,room:r,pl,p,pts:place(cfg,r,pl,p,null),inc:false})});
      if(s.n>0&&PR[s.down])out.push({key:r.id+'|down',room:r,pl:cfg.placements.find(x=>x.room===T[r.type].t&&x.cat==='down')||null,p:PR[s.down],pts:null,n:s.n,inc:false})});
    out.forEach(a=>{if(!a.pts)a.pts=place(cfg,a.room,a.pl,a.p,a.n)});
    /* 손으로 옮긴 자리 */
    out.forEach(a=>{const mv=(S.moved||{})[a.key];if(mv&&mv.length===a.pts.length)a.pts=mv.map(([u,v])=>[a.room.rect[0]+u*a.room.rect[2],a.room.rect[1]+v*a.room.rect[3]])});
    return{A:out,miss,pkg:k||null}};
  /* 처음 한 번: 패키지가 채우지 않는 방에 기본 다운라이트 */
  const defaults=(cfg,S,only)=>{const k=cfg.packages.find(p=>p.id===S.pkg),PL=Object.fromEntries(cfg.placements.map(p=>[p.id,p])),has=t=>!!k&&k.inc.some(s=>{const pl=PL[String(s).split('@')[0]];if(!pl||pl.room!==t)return false;const c=G.catOfPl(cfg,pl);return c==='down'||c==='multi'||c==='well'});
    S.rooms.forEach(r=>{if(only&&r!==only)return;r.sel={down:T[r.type].kind||'spot',n:has(T[r.type].t)?0:T[r.type].down,pick:{},sw:'',paper:''};
      if(k&&k.fanReq&&r.type==='living')r.sel.pick['l-fan']='f-prime'})};

  /* ── 금액 ── 셀프 견적과 같은 셈법 (부가세 별도) */
  const wellSide=(S,A)=>{const a=A.find(x=>x.room.type==='living'&&G.CAT[x.p.icon]==='well'),r=a&&a.room;if(!a||!(S.width>0))return null;const m=S.width/r.rect[2];
    return Math.max(Math.abs(a.pts[1][0]-a.pts[0][0]),Math.abs(a.pts[1][1]-a.pts[0][1]))*m};
  const calc=(cfg,S)=>{const{A,miss,pkg}=layout(cfg,S),L=[],warn=[],add=(room,name,qty,price,x)=>L.push(Object.assign({room,name,qty,price},x));
    const O=Object.fromEntries(cfg.options.map(o=>[o.id,o]));
    if(pkg)add('',pkg.name,1,pkg.price,{pkg:1});
    A.filter(a=>!a.inc).forEach(a=>{const n=a.p.unit==='개'?a.pts.length:1,u=pkg&&a.p.pkgPrice?a.p.pkgPrice:a.p.price,nm=a.pl&&!a.pl.cat?G.labelOf(a.pl,a.p):a.p.name,down=a.key.endsWith('|down');
      const t=down&&T[a.room.type].t&&(cfg.tiers||{})[T[a.room.type].t];
      if(t&&t.upto&&+t.over<u&&n>t.upto){add(a.room.n,nm,t.upto,u);add(a.room.n,`${nm} (${t.upto+1}개째부터)`,n-t.upto,+t.over)}else add(a.room.n,nm,n,u)});
    const fans=A.filter(a=>a.p.icon==='fan'),free=pkg&&pkg.fanReq&&fans.some(a=>a.room.type==='living')?1:0;
    if(O.boost&&fans.length-free>0)add('',O.boost.name,fans.length-free,O.boost.price);
    if(pkg&&pkg.fanReq&&!fans.some(a=>a.room.type==='living'))warn.push('이 패키지는 거실 실링팬을 골라야 해요');
    const side=wellSide(S,A),hasWell=A.some(a=>a.room.type==='living'&&G.CAT[a.p.icon]==='well');
    if(hasWell){const o=side==null?null:side>=5?O.w5:side>=3.8?O.w38:null;if(o)add('거실',o.name,1,o.price,{auto:1});else if(side==null)warn.push('거실 가로 길이를 넣으면 광폭 우물 추가금을 확인해요')}
    (cfg.options||[]).forEach(o=>{if(!(S.opts||[]).includes(o.id))return;if(!optOk(o,S,pkg,hasWell))return;add('거실',(o.names&&o.names.living)||o.name,1,o.price)});
    S.rooms.forEach(r=>{const s=r.sel||{},fan=fans.some(a=>a.room===r);
      if(s.sw){const up=r.type==='living'&&pkg&&(pkg.swUp||[]).find(x=>'pkg:'+x.id===s.sw),w=!up&&(cfg.switches||[]).find(x=>x.id===s.sw);
        if(up)add(r.n,'스위치 · '+up.name,1,up.price||0);else if(w&&!(pkg&&r.type==='living')){if(w.price==null)warn.push(`${r.n} ${w.name}: 상담 후 금액을 정해 주세요`);else add(r.n,w.name,1,w.price)}}
      const ps=papers(cfg,S,r,pkg);if(fan&&ps.length){const it=ps.find(x=>x.id===s.paper);if(it){if(it.price)add(r.n,'도배 · '+it.name,1,it.price)}else warn.push(`${r.n} 실링팬: 도배를 골라 주세요`)}});
    (S.extra||[]).forEach(e=>{if(e.name&&Number(e.price))add('',e.name,Number(e.qty)||1,Number(e.price),{extra:1})});
    if(miss.length)warn.push(`도면에 방이 없어 그리지 못한 패키지 품목: ${miss.join(', ')}`);
    const sub=L.reduce((a,l)=>a+l.qty*l.price,0),vat=Math.round(sub*.1);return{A,pkg,L,warn,side,sub,vat,total:sub+vat}};
  const optOk=(o,S,pkg,hasWell)=>o.when==='well'&&!o.auto&&!['w38','w5'].includes(o.id)&&hasWell&&!(pkg&&o.noPkg)&&(!o.pkgs||!o.pkgs.length||(!!pkg&&o.pkgs.includes(pkg.id)));
  /* 실링팬을 달 때 함께 고르는 도배 */
  const papers=(cfg,S,r,pkg)=>{const P=cfg.paper||{};if(r.type==='living')return pkg&&pkg.fanPaper?P.living||[]:[];return pkg&&pkg.wall==='full'?[]:(P.rooms||[]).includes(T[r.type].t)?P.items||[]:[]};
  return{TYPES,T,mask,grow,snap,iou,grid,slots,layout,defaults,calc,optOk,papers,clamp,KEEP};
})();
