/* 공간누리 공통 머리글·바닥글. 모든 페이지가 같은 메뉴를 씁니다 (연락처와 회사 정보는 예시) */
(()=>{
  const CO={ceo:"지민교",biz:"209-24-65455",extra:"TEAM.NEO 833-11-02796 / 경기-07224",addr:"경기도 화성시 동탄구 동탄영천로 131 코너원스마트타워 706호",hours:"평일·토요일 8:00~20:00"};
  const SITE={name:"공간누리",tel:"010-3105-1164",kakao:"https://open.kakao.com/o/sME3cxph",youtube:"https://www.youtube.com/@%EA%B3%B5%EA%B0%84%EB%88%84%EB%A6%AC",hours:"평일·토요일 8:00~20:00",blog:"https://blog.naver.com/zuibi",insta:"#insta"};
  /* 관리자 화면에서 확정한 연락처가 있으면 그것을 씁니다 */
  try{let c=JSON.parse(localStorage.getItem("gn-config")||"null");const g=window.GN_PUB;if(g&&(!c||String(c.publishedAt||"")<=String(g.publishedAt||"")))c=g;if(c&&c.support){if(c.support.tel&&c.support.tel!=="02-000-0000")SITE.tel=c.support.tel;if(c.support.kakao&&c.support.kakao!=="#kakao")SITE.kakao=c.support.kakao;if(c.support.youtube)SITE.youtube=c.support.youtube;if(c.support.hours)SITE.hours=c.support.hours}if(c&&c.company)Object.keys(CO).forEach(k=>{if(c.company[k]!=null)CO[k]=c.company[k]});if(c&&c.cases&&c.cases.blog)SITE.blog=c.cases.blog}catch(e){}
  const NAV=[["lighting.html","조명설계"],["smarthome.html","스마트홈"],["quote.html","셀프견적"],["cases.html","시공사례"],["showroom.html","쇼룸안내"],["process.html","진행과정"],["support.html","고객센터"],["event.html","이벤트"]];
  const here=(location.pathname.split("/").pop()||"index.html");
  const cur=h=>h===here?' aria-current="page"':"";
  const logo=`<a class="logo" href="index.html" aria-label="공간누리 처음으로"><img src="img/logo-mark.png" alt="" width="26" height="30">${SITE.name}</a>`;
  const hdLogo=`<a class="logo" href="index.html" aria-label="공간누리 처음으로"><img class="mk" src="img/logo-mark.png" alt="" width="26" height="30"><span class="tx">${SITE.name}</span><img class="st" src="img/logo-d.png" alt="" width="40" height="48"></a>`;
  const hd=`<header class="hd"><div class="wrap in">${hdLogo}<nav class="gnb" aria-label="주 메뉴">${NAV.map(([h,n])=>`<a href="${h}"${cur(h)}>${n}</a>`).join("")}</nav><a class="btn kk sm cta" href="${SITE.kakao}">카카오톡 상담</a><button class="menu-btn" type="button" aria-label="메뉴 열기" aria-expanded="false" aria-controls="drawer"><span></span></button><a class="hd-cs" href="support.html" aria-label="고객센터"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.6"/><rect x="17" y="14" width="4" height="6" rx="1.6"/></svg><span>고객센터</span></a></div></header>
  <div class="drawer" id="drawer" role="dialog" aria-modal="true" aria-label="메뉴"><div class="dim"></div><div class="pn"><div class="top">${logo}<button class="x" type="button" aria-label="메뉴 닫기">×</button></div><nav>${NAV.map(([h,n])=>`<a href="${h}"${cur(h)}>${n}</a>`).join("")}</nav><div class="acts"><a class="btn kk" href="${SITE.kakao}">카카오톡 상담</a><a class="btn" href="tel:${SITE.tel}">전화 ${SITE.tel}</a></div></div></div>`;
  const ft=`<footer class="ft"><div class="wrap">${logo}<p>조명 인테리어 · 스마트홈 · 부분 인테리어</p><div class="links">${NAV.map(([h,n])=>`<a href="${h}">${n}</a>`).join("")}</div><p>공간누리 · 대표 ${CO.ceo} · 사업자등록번호 ${CO.biz}${CO.extra?`<br>${CO.extra}`:""}<br>주소 ${CO.addr}<br>전화 ${SITE.tel} · ${CO.hours}<br><a href="${SITE.youtube}" target="_blank" rel="noopener">유튜브</a> · <a href="${SITE.blog}" target="_blank" rel="noopener">블로그</a></p><small>© 2026 공간누리. All rights reserved. · <a href="admin.html" class="adm">관리자</a></small></div></footer>`;
  const ico={tel:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    calc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11v6M8 15h2M12 15h2"/></svg>',
    talk:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.2 5.9L6.5 20l3.6-2.3c.6.1 1.2.1 1.9.1 5 0 9-3.1 9-6.9S17 4 12 4"/></svg>'};
  const qbar=document.body.dataset.noqbar?"":`<nav class="qbar" aria-label="빠른 메뉴"><a href="tel:${SITE.tel}">${ico.tel}전화</a><a href="quote.html">${ico.calc}셀프견적</a><a class="kk" href="${SITE.kakao}">${ico.talk}카톡상담</a></nav>`;
  document.body.insertAdjacentHTML("afterbegin",hd);
  document.body.insertAdjacentHTML("beforeend",ft+qbar);
  /* 카카오톡 상담 링크는 모두 오픈채팅 주소로 (새 탭) */
  document.querySelectorAll('a[href="#kakao"],[data-kakao],a.kk,.btn.kk').forEach(a=>{if(a.tagName!=="A")return;a.href=SITE.kakao;a.target="_blank";a.rel="noopener"});
  const dr=document.getElementById("drawer"),mb=document.querySelector(".menu-btn");
  const set=o=>{dr.classList.toggle("on",o);mb.setAttribute("aria-expanded",String(o));document.body.style.overflow=o?"hidden":""};
  mb.addEventListener("click",()=>set(true));
  dr.addEventListener("click",e=>{if(e.target.closest(".x,.dim"))set(false)});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")set(false)});
  window.SITE=SITE;
})();
