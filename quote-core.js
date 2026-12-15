/* 공간누리 셀프 견적 공통 코드: 도면, 아이콘(공간누리 Studio 1.0.40 도면 기호 기준), 기본 설정.
   고객 화면(quote.html)과 관리자 화면(admin.html)이 함께 씁니다. */
window.GN=(()=>{
  const won=n=>Math.round(n).toLocaleString("ko-KR")+"원";
  /* 도면 이미지와 공간 (평면도 1408×1117 좌표) */
  const PLAN={src:"img/plan-new.jpg",x:150,y:190,w:1100,h:765};
  const rooms=[
    {id:"living",n:"거실",poly:"615,600 945,600 945,936 615,936",c:[780,767],cover:[780,752,90,44]},
    {id:"kitchen",n:"주방·식당",poly:"555,205 890,205 890,552 945,552 945,600 615,600 615,552 555,552",c:[775,445],cover:[775,445,130,40]},
    {id:"master",n:"안방",poly:"950,440 1226,440 1226,830 950,830",c:[1088,635],cover:[1092,700,80,44]},
    {id:"bed1",n:"침실1",poly:"168,650 398,650 398,936 168,936",c:[283,792],cover:[287,783,100,44]},
    {id:"bed2",n:"침실2",poly:"405,650 610,650 610,875 560,875 560,936 405,936",c:[508,792],cover:[510,783,100,44]},
    {id:"hall",n:"현관·복도",poly:"222,428 386,428 386,552 615,552 615,642 258,642 258,552 222,552",c:[312,492],cover:[310,495,70,40]},
    {id:"bath1",n:"욕실1",poly:"390,385 512,385 512,546 390,546",c:[462,476],cover:[462,476,64,34],small:1},
    {id:"bath2",n:"욕실2",poly:"984,440 1106,440 1106,546 984,546",c:[1050,476],cover:[1050,476,64,34],small:1}
  ];
  const R=Object.fromEntries(rooms.map(r=>[r.id,r]));
  const ICONS={"well-sq":"사각 우물조명","well-rd":"라운드 우물조명",spot:"집중형 다운라이트",wide:"확산형 다운라이트",multi:"멀티도트",fan:"실링팬",bar:"간접조명 (라인바)",line:"라인조명",tv:"TV 매립박스"};
  const CAT={"well-sq":"well","well-rd":"well",spot:"down",wide:"down",multi:"multi",fan:"fan",bar:"bar",line:"line",tv:"tv"};
  const CATN={well:"우물조명",down:"다운라이트",multi:"멀티도트",fan:"실링팬",bar:"간접조명",line:"라인조명",tv:"TV 매립박스"};
  const CATORDER=["well","down","multi","fan","bar","line","tv"];
  const EXCL={well:1,fan:1,line:1,tv:1};
  const NPTS={"well-sq":2,"well-rd":2,bar:2,line:2,tv:2,fan:1};
  const HOWTO={down:"다운라이트를 놓을 수 있는 자리를 하나씩 누르세요. 고객이 개수를 늘리면 누른 순서대로 켜집니다. 다시 누르면 지워집니다","well-sq":"모서리 두 곳을 차례로 누르세요","well-rd":"모서리 두 곳을 차례로 누르세요",bar:"시작점과 끝점을 누르세요. 빛은 방 안쪽으로 퍼집니다",line:"시작점과 끝점을 누르세요",tv:"벽을 따라 시작점과 끝점을 누르세요",fan:"설치할 자리를 누르세요 (보통 방 한가운데)",spot:"설치할 자리를 하나씩 누르세요. 다시 누르면 지워집니다",wide:"설치할 자리를 하나씩 누르세요. 다시 누르면 지워집니다",multi:"설치할 자리를 하나씩 누르세요. 다시 누르면 지워집니다"};

  /* 기본 설정 (ver 2). 관리자 화면에서 "확정"하면 그 값으로 바뀝니다.
     배치(placement) 종류: prod = 정해진 제품 하나 / cat = 고객이 그 종류 안에서 고름(우물·실링팬·라인·TV) / cat "down" = 다운라이트 자리(고객이 개수를 고름) */
  const P=(id,name,icon,price,unit="식")=>({id,name,icon,price,unit,pkgPrice:0});
  const F=(id,room,prod,pts,x={})=>Object.assign({id,room,prod,label:"",pts},x);
  const C=(id,room,cat,pts,x={})=>Object.assign({id,room,cat,label:"",pts},x);
  /* TV 매립박스 사진과 설명 (노션 "TV 매립박스 제작 안내" 기준) */
  const TVX={
    tv1:{img:"img/tv/tv1.jpg",desc:"TV 후면의 브라켓과 배선을 벽면 안에 매립해 돌출을 줄이는 기본형입니다. TV와 벽면이 자연스럽게 어우러지는 미니멀한 거실을 만듭니다.",spec:["TV 매립박스 제작 및 설치","전기 배선 및 UTP 통신선 포설","TV 설치 위치에 맞춘 매립 구조 시공"]},
    tv2:{img:"img/tv/tv2.jpg",desc:"일반형에 하단 간접조명을 더한 디자인입니다. 벽면 아래로 은은하게 퍼지는 빛이 TV 벽면에 입체감을 더합니다.",spec:["TV 매립박스 제작 및 설치","전기 배선 및 UTP 통신선 포설","TV 벽면 하단 LED 간접조명","간접조명 설치를 위한 하단 구조 시공"]},
    tv3:{img:"img/tv/tv3.jpg",desc:"매립박스와 하단 간접조명, 선반을 조합한 시공입니다. 수평 선반과 은은한 빛으로 정돈된 거실을 연출합니다. 사운드바가 있다면 추천합니다.",spec:["TV 매립박스 제작 및 설치","전기 배선 및 UTP 통신선 포설","TV 벽면 하단 LED 간접조명","하단 선반 구조 제작 및 설치"]}
  };
  const DEFAULT={
    ver:3,rev:11,
    products:[
      P("w-sq","무몰딩 사각 우물조명","well-sq",650000),P("w-rd","무몰딩 라운드 우물조명","well-rd",750000),
      P("w-film","목공+필름 심플 우물조명","well-sq",600000),P("w-film-rd","목공+필름 라운드 우물조명","well-rd",850000),P("w-pvc","PVC 한방 라운드 우물조명","well-rd",490000),P("w-kitchen","주방 우물조명 (거실 동일 디자인)","well-sq",500000),P("w-kflat","우물천장 평탄화","well-sq",500000),
      P("spot","2인치 집중형 다운라이트","spot",25000,"개"),P("wide","2인치 확산형 다운라이트","wide",25000,"개"),P("multi","사각 멀티도트 일반형 (10구)","multi",80000,"개"),
      P("f-air","에어라트론 실링팬","fan",820000),P("f-radarc","레이더 커넥트","fan",600000),P("f-cessna","세스나 커넥트 CTC","fan",600000),P("f-kotara","루씨에어 코타라 CTC","fan",550000),P("f-radar3","루씨에어 레이더3 실링팬","fan",500000),
      P("f-noble","로슬러 노블리프 실링팬","fan",370000),P("f-prime","로슬러 프라임3 실링팬","fan",280000),P("f-mook","비브르디 무크 실링팬","fan",250000),P("f-basic","비브르디 베이직 실링팬","fan",250000),P("f-egg","비브르디 에그 실링팬","fan",200000),
      P("cove","커튼박스 간접조명","bar",80000),P("shoe","신발장 간접조명 (센서형)","bar",80000),P("bath","화장실 간접조명 (센서형)","bar",70000),P("dress","드레스룸 간접조명 (센서형)","bar",350000),P("upper","싱크대 상부장 간접조명 (T3)","bar",80000),
      P("kwing","라인조명 날개형 · 주방 4m","line",750000),P("ktrim","라인조명 인쇼타입 · 주방 4m","line",1050000),P("hline","라인조명 인쇼타입 · 복도 8m 이하","line",1600000),
      Object.assign(P("tv1","일반형 TV 매립박스","tv",900000),TVX.tv1),Object.assign(P("tv2","간접조명형 TV 매립박스 (하부)","tv",1100000),TVX.tv2),Object.assign(P("tv3","간접조명+하단 선반형 TV 매립박스","tv",1200000),TVX.tv3)
    ],
    placements:[
      /* 거실 */
      C("l-well","living","well",[[684,660],[880,880]],{only:["w-sq","w-rd","w-film","w-film-rd","w-pvc"]}),C("l-fan","living","fan",[[782,770]]),
      C("l-down","living","down",[[641,681],[922,681],[641,908],[922,908],[641,792],[922,792]]),
      F("l-multi-in","living","multi",[[712,690],[852,690],[712,850],[852,850]],{label:"멀티도트 · 우물 안"}),
      F("l-multi-out","living","multi",[[649,688],[918,688],[649,845],[918,845]],{label:"멀티도트 · 우물 밖",vert:true}),
      F("l-cove","living","cove",[[626,926],[934,926]]),C("l-tv","living","tv",[[624,705],[624,845]]),
      /* 패키지 전용 (고객이 따로 고르지 않음) */
      F("pA-wide","living","wide",[[678,652],[885,652],[678,681],[885,681],[678,709],[885,709],[678,849],[885,849],[678,878],[885,878],[678,906],[885,906]],{label:"확산형 다운라이트 (A 패키지)",pkgOnly:true}),
      F("pA-spot","living","spot",[[641,681],[922,681],[641,792],[922,792],[641,908],[922,908]],{label:"집중형 다운라이트 (A 패키지)",pkgOnly:true}),
      F("p-spot6","living","spot",[[645,694],[918,694],[645,792],[918,792],[645,881],[918,881]],{label:"집중형 다운라이트 · 우물 둘레",pkgOnly:true}),
      F("p-kspot","kitchen","spot",[[856,410],[856,498]],{label:"집중형 다운라이트 · 주방",pkgOnly:true}),
      F("p-hspot","hall","spot",[[440,616],[516,616]],{label:"집중형 다운라이트 · 복도",pkgOnly:true}),
      /* 주방 */
      C("k-down","kitchen","down",[[850,382],[850,452],[850,527],[599,482],[732,482],[784,482]]),
      C("k-well","kitchen","well",[[620,400],[810,565]],{only:["w-kitchen","w-kflat"]}),F("k-upper","kitchen","upper",[[688,260],[885,260]]),C("k-line","kitchen","line",[[620,420],[800,420]],{only:["kwing","ktrim"]}),
      /* 안방 */
      C("m-down","master","down",[[1008,593],[1164,593],[1008,799],[1164,799],[1008,628],[1164,628],[1008,761],[1164,761]]),
      C("m-fan","master","fan",[[1086,694]]),F("m-cove","master","cove",[[958,826],[1118,826]]),F("m-dress","master","dress",[[1083,218],[1083,425]]),
      /* 침실 */
      C("b1-down","bed1","down",[[218,706],[338,706],[218,900],[338,900],[218,741],[338,741],[218,870],[338,870]]),
      C("b1-fan","bed1","fan",[[278,803]]),F("b1-cove","bed1","cove",[[178,928],[390,928]]),
      C("b2-down","bed2","down",[[455,706],[560,706],[455,900],[560,900],[455,741],[560,741],[455,870],[560,870]]),
      C("b2-fan","bed2","fan",[[508,803]]),F("b2-cove","bed2","cove",[[415,928],[552,928]]),
      /* 현관·복도, 욕실 */
      F("h-shoe","hall","shoe",[[250,430],[250,542]]),F("h-line","hall","hline",[[272,580],[600,580]]),
      F("ba1","bath1","bath",[[399,442],[399,540]]),F("ba2","bath2","bath",[[989,448],[989,545]])
    ],
    /* 패키지 구성: 배치 id, 고객 선택형 배치는 "배치id@제품id" */
    packages:[
      {id:"A",img:"img/pkg/a2.jpg",name:"A. 다운라이트 가성비",price:420000,note:"거실 다운라이트 18구, 거실 스위치 회로 연결 포함",wall:"none",inc:["pA-wide","pA-spot"]},
      {id:"B",img:"img/pkg/b2.jpg",wall:"none",name:"B. 목공+필름 우물조명",price:1150000,note:"6구 터치 무선 스위치 포함",sw:"6구 터치 무선 스위치",swUp:[{id:"ks",name:"유선스위치 (KS)",price:100000},{id:"eu",name:"유선스위치 (유럽형)",price:150000}],inc:["l-well@w-film","p-spot6","l-cove","h-shoe","ba1","ba2","p-kspot","p-hspot"]},
      {id:"AF",code:"A",img:"img/pkg/a2.jpg",name:"A. 다운라이트 가성비 + 실링팬",price:800000,note:"거실 다운라이트 18구, 거실 스위치 회로 연결 포함, 실링팬(로슬러 프라임3)·천장 보강 포함",wall:"none",inc:["l-fan@f-prime","pA-wide","pA-spot"]},
      {id:"BF",code:"B",img:"img/pkg/b2.jpg",wall:"none",name:"B. 목공+필름 우물조명 + 실링팬",price:1530000,note:"6구 터치 무선 스위치 포함, 실링팬(로슬러 프라임3)·천장 보강 포함",sw:"6구 터치 무선 스위치",swUp:[{id:"ks",name:"유선스위치 (KS)",price:100000},{id:"eu",name:"유선스위치 (유럽형)",price:150000}],inc:["l-fan@f-prime","l-well@w-film","p-spot6","l-cove","h-shoe","ba1","ba2","p-kspot","p-hspot"]},
      {id:"C",img:"img/pkg/c2.jpg",wall:"full",name:"C. 무몰딩 사각 우물조명",price:1300000,note:"6구 터치 무선 스위치 포함",sw:"6구 터치 무선 스위치",swUp:[{id:"ks",name:"유선스위치 (KS)",price:100000},{id:"eu",name:"유선스위치 (유럽형)",price:150000}],inc:["l-well@w-sq","l-multi-out","l-cove","h-shoe","ba1","ba2","p-hspot"]},
      {id:"D",img:"img/pkg/d2.jpg",wall:"full",name:"D. 무몰딩 라운드 우물조명",price:1300000,note:"6구 터치 무선 스위치 포함",sw:"6구 터치 무선 스위치",swUp:[{id:"ks",name:"유선스위치 (KS)",price:100000},{id:"eu",name:"유선스위치 (유럽형)",price:150000}],inc:["l-well@w-rd","p-spot6","l-cove","h-shoe","ba1","ba2","p-kspot","p-hspot"]},
      {id:"CF",code:"C",img:"img/pkg/c2.jpg",wall:"full",name:"C. 무몰딩 사각 우물조명 + 실링팬",price:1680000,note:"6구 터치 무선 스위치 포함, 실링팬(로슬러 프라임3)·천장 보강 포함",sw:"6구 터치 무선 스위치",swUp:[{id:"ks",name:"유선스위치 (KS)",price:100000},{id:"eu",name:"유선스위치 (유럽형)",price:150000}],inc:["l-fan@f-prime","l-well@w-sq","l-multi-out","l-cove","h-shoe","ba1","ba2","p-hspot"]},
      {id:"DF",code:"D",img:"img/pkg/d2.jpg",wall:"full",name:"D. 무몰딩 라운드 우물조명 + 실링팬",price:1680000,note:"6구 터치 무선 스위치 포함, 실링팬(로슬러 프라임3)·천장 보강 포함",sw:"6구 터치 무선 스위치",swUp:[{id:"ks",name:"유선스위치 (KS)",price:100000},{id:"eu",name:"유선스위치 (유럽형)",price:150000}],inc:["l-fan@f-prime","l-well@w-rd","p-spot6","l-cove","h-shoe","ba1","ba2","p-kspot","p-hspot"]}
    ],
    /* when: 그 종류를 골랐을 때 / "pkg": 패키지를 골랐을 때 (pkgs에 적힌 패키지만, 비우면 전부) */
    options:[
      {id:"t3",name:"T3 간접조명 1줄 추가",price:150000,when:"well",auto:false,rooms:["living"]},
      {id:"w38",name:"광폭 우물 (한 면 3.8m 이상)",price:100000,when:"well",auto:false,rooms:["living"]},
      {id:"w5",name:"광폭 우물 (한 면 5m 이상)",price:200000,when:"well",auto:false,rooms:["living"]},
      {id:"shrink",name:"우물 사이즈 축소",price:300000,when:"well",auto:false,rooms:["living"],names:{living:"우물 사이즈 축소 / ㄷ자"}},
      {id:"flat",name:"우물천장 평탄화",price:550000,when:"well",auto:false,rooms:["living"],noPkg:true},
      {id:"boost",name:"실링팬 고강도 보강 설치",price:100000,when:"fan",auto:true},
      {id:"ks",name:"유선스위치 변경 (KS) · 거실 적용",price:100000,when:"pkg",auto:false,pkgs:["A","AF"]},
      {id:"b-silk",name:"우물천장 안쪽 도배 (실크)",price:300000,when:"pkg",auto:false,pkgs:["B","BF"],note:"광폭 우물천장은 현장 확인 후 추가 비용이 발생할 수 있습니다."},
      {id:"c-rd",name:"우물조명 라운드 변경",price:50000,when:"pkg",auto:false,pkgs:["C","CF"]},
      {id:"d-sq",name:"우물조명 사각 변경",price:-50000,when:"pkg",auto:false,pkgs:["D","DF"]},
      {id:"tvfilm",name:"필름 마감형 디자인 변경",price:200000,when:"tv",auto:false}
    ],
    /* 다운라이트 구간 단가: 그 공간에서 upto개까지는 제품 단가, 그 다음부터 개당 over원 */
    tiers:{master:{upto:6,over:20000},bed1:{upto:6,over:20000},bed2:{upto:6,over:20000}},
    /* 고객 화면 문구 (관리자 화면의 문구 탭에서 바꿈) */
    texts:{
      quoteTitle:"우리 집 조명, 3분 셀프 견적",
      quoteIntro:"인테리어 계획에 맞춰 먼저 천장 도배 여부를 골라 주세요. 계획에 맞는 조명 패키지를 보여 드리고, 예상 금액을 바로 계산해 드립니다.",
      wallQ:"천장 도배 계획이 있나요?",wallN:"도배 안 함",wallNd:"지금 천장은 그대로 두고 조명만 시공해요.",wallNe:"도배 없이 시공하는 패키지 보기",wallF:"전체 도배 예정",wallFd:"인테리어하면서 천장 도배를 새로 해요. 무몰딩 우물조명도 고를 수 있어요.",wallFe:"도배와 함께 시공하는 패키지 보기",
      wellRule:"※ 우물조명 제작 기준(패키지·셀프 견적 공통): 우물천장 네 면 길이의 합 13m 이하, 우물 깊이 8cm 이상. 기준을 넘으면 현장 확인 후 금액이 달라질 수 있어요.",
      planNote:"예시 도면입니다. 공간별 견적은 기존 회로를 그대로 사용하는 기준입니다. 예상 금액이며, 방문 실측 또는 상담을 거쳐 확정됩니다. 모든 금액은 부가세 별도입니다."
    },
    /* 패키지 없이 고를 때의 스위치. 가격을 비우면 "상담 후 결정" */
    switches:[
      {id:"sw-remote",name:"리모컨",price:30000,rooms:["living","kitchen","master","bed1","bed2"]},
      {id:"sw-wireless",name:"무선스위치",price:90000,rooms:["living","kitchen","master","bed1","bed2"]},
      {id:"sw-ks",name:"유선스위치 (KS) [가벽]",price:150000,rooms:["living"]},
      {id:"sw-room",name:"유선스위치 [각방 가벽]",price:null,rooms:["master","bed1","bed2"]},
      {id:"sw-eu",name:"유선스위치 (유럽형) [가벽]",price:200000,rooms:["living","kitchen","master","bed1","bed2"]}
    ]
  };
  /* 고객센터 · 쇼룸 · 이벤트 · 시공사례 (관리자 화면에서 바꿈) */
  DEFAULT.support={tel:"010-3105-1164",kakao:"https://open.kakao.com/o/sME3cxph",youtube:"https://www.youtube.com/@%EA%B3%B5%EA%B0%84%EB%88%84%EB%A6%AC",hours:"평일·토요일 8:00~20:00",as:"시공 후 1년 무상 점검",intro:"궁금한 점은 카카오톡이 가장 빠릅니다. 자주 묻는 질문도 확인해 보세요.",
    faq:[{q:"셀프 견적 금액이 최종 금액인가요?",a:"예상 금액입니다. 방문 실측 또는 상담을 거쳐 확정됩니다."},{q:"기존 회로를 그대로 쓰나요?",a:"셀프 견적은 기존 회로를 쓰는 기준입니다. 회로 추가가 필요하면 상담 때 안내합니다."},{q:"시공은 며칠 걸리나요?",a:"패키지 기준 보통 하루, 범위가 크면 이틀입니다."},{q:"살면서 시공할 수 있나요?",a:"가능합니다. 다만 먼지가 상당히 발생하여 보양 작업은 필수입니다."},{q:"부가세가 포함된 금액인가요?",a:"모든 금액은 부가세 별도입니다."}]};
  DEFAULT.company={ceo:"지민교",biz:"209-24-65455",extra:"TEAM.NEO 833-11-02796 / 경기-07224",addr:"경기도 화성시 동탄구 동탄영천로 131 코너원스마트타워 706호",hours:"평일 8:00~20:00"};
  DEFAULT.showroom={addr:"경기도 화성시 동탄구 동탄영천로 131 코너원스마트타워 706호",map:"https://naver.me/52cMduFg",hours:"평일 10:00~18:00 · 토요일 예약제",parking:"주차 가능",note:"쇼룸은 예약제로 운영됩니다. 시공 전에 조명 색온도와 배치, 스위치를 직접 켜 보고 1:1로 상담받아 보세요."};
  DEFAULT.eventIntro="공간누리에서 진행 중인 이벤트입니다. 참여하고 혜택도 받아 가세요.";
  DEFAULT.events=[
    {id:"ev1",on:true,icon:"bouquet",title:"시공 후기 이벤트",period:"상시",img:"",sum:"시공 후 블로그나 카페에 후기를 남겨 주시면 감사 선물을 드립니다.",body:"참여 방법\n1. 시공 후 사진과 함께 후기를 작성해 주세요.\n2. 후기 주소를 카카오톡 채널로 보내 주세요.\n3. 확인 후 선물을 보내 드립니다.\n\n※ 이벤트 내용은 예시입니다. 관리자 화면에서 바꿔 주세요."},
    {id:"ev2",on:true,icon:"gift",title:"신혼부부 할인",period:"상시",img:"",sum:"청첩장 또는 혼인 관계를 인증하시면 조명 패키지를 할인해 드립니다.",body:"대상: 결혼 예정이거나 결혼 1년 이내인 고객\n혜택: 조명 패키지 할인 (금액은 상담 때 안내)\n\n※ 이벤트 내용은 예시입니다. 관리자 화면에서 바꿔 주세요."}];
  /* 이벤트 아이콘 (선 그림) */
  const EVICON={
    bouquet:{n:"꽃다발",svg:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="17" cy="13" r="5"/><circle cx="31" cy="12" r="5"/><circle cx="24" cy="7.5" r="4.5"/><circle cx="17" cy="13" r="1.6" fill="currentColor"/><circle cx="31" cy="12" r="1.6" fill="currentColor"/><circle cx="24" cy="7.5" r="1.4" fill="currentColor"/><path d="M18 18l5 10M30 17l-5 11M24 12v16"/><path d="M12 20c3 0 6 2 7 5M36 19c-3 0-6 2-7 5"/><path d="M14 26h20l-7 17h-6z"/><path d="M20 31c2 1.5 6 1.5 8 0"/></svg>'},
    gift:{n:"선물상자",svg:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="18" width="32" height="8" rx="1.5"/><path d="M11 26v15a1.5 1.5 0 0 0 1.5 1.5h23A1.5 1.5 0 0 0 37 41V26"/><path d="M24 18v24.5"/><path d="M24 18c-2-6-10-9-11-4-.7 3.5 6 4 11 4zM24 18c2-6 10-9 11-4 .7 3.5-6 4-11 4z"/></svg>'}
  };
  DEFAULT.cases={blog:"https://blog.naver.com/zuibi",rss:"https://rss.blog.naver.com/zuibi.xml",items:[]};
  /* 저장: 관리자는 초안(draft)을 고치고, "확정"하면 고객 화면용(published)으로 복사됩니다 */
  const KEY="gn-config",DRAFT="gn-config-draft";
  const clone=o=>JSON.parse(JSON.stringify(o));
  const read=k=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");if(v&&v.ver===3&&v.products&&v.placements)return v}catch(e){}return null};
  const IMGS=["img/pkg/a2.jpg","img/pkg/b2.jpg","img/pkg/c2.jpg","img/pkg/d2.jpg","img/pkg/a.jpg","img/pkg/b.jpg","img/pkg/c.jpg","img/pkg/d.jpg","img/down.jpg","img/well-film.jpg","img/well-sq.jpg","img/cove.jpg","img/multi.jpg","img/line.jpg","img/bath.jpg","img/shoe.jpg"];
  const OLDIMG={A:"img/down.jpg",B:"img/well-film.jpg",C:"img/well-sq.jpg",D:"img/cove.jpg"};
  const fill=v=>{if(!v)return v;v.texts=Object.assign(clone(DEFAULT.texts),v.texts||{});
    if(!(v.rev>=2)){
      v.packages.forEach(k=>{const d=DEFAULT.packages.find(x=>x.id===k.id);if(d&&(!k.img||k.img===OLDIMG[k.id]))k.img=d.img});
      v.products.forEach(p=>{const d=DEFAULT.products.find(x=>x.id===p.id);if(d&&TVX[p.id]){Object.assign(p,TVX[p.id]);if(/^TV 매립박스/.test(p.name))p.name=d.name}});
      if(!v.options.some(o=>o.id==="tvfilm"))v.options.push(clone(DEFAULT.options.find(o=>o.id==="tvfilm")))}
    if(!(v.rev>=3)){v.rev=3;(v.events||[]).forEach(e=>{const d=DEFAULT.events.find(x=>x.id===e.id);if(d&&(e.img==="img/pkg/c.jpg"||e.img==="img/pkg/d.jpg")){e.img="";e.icon=d.icon}})}
    if(!(v.rev>=4)){v.rev=4;const u=v.support||{};if(!u.tel||u.tel==="02-000-0000")u.tel="010-3105-1164";if(!u.kakao||u.kakao==="#kakao")u.kakao="https://open.kakao.com/o/sME3cxph";if(!u.hours||u.hours==="평일 9:00~18:00")u.hours="평일·토요일 8:00~20:00";(u.faq||[]).forEach(f=>{if(f.a==="가능합니다. 가구 보양 후 진행하고 당일 청소까지 합니다.")f.a="가능합니다. 다만 먼지가 상당히 발생하여 보양 작업은 필수입니다."});v.support=u}
    if(!(v.rev>=5)){v.rev=5;v.products=(v.products||[]).filter(p=>p.id!=="w-line-rd"&&p.id!=="w-film-ext");
      const SW={"sw-remote":[30000,"리모컨"],"sw-wireless":[90000,"무선스위치"],"sw-ks":[150000,"유선스위치 (KS) [가벽]"],"sw-eu":[200000,"유선스위치 (유럽형) [가벽]"]};
      (v.switches||[]).forEach(w=>{const d=SW[w.id];if(d){w.price=d[0];w.name=d[1]}})}
    if(!(v.rev>=6)){v.rev=6;const dp=id=>DEFAULT.packages.find(x=>x.id===id);
      (v.packages||[]).forEach(k=>{if((k.id==="C"||k.id==="D")&&k.price===1350000)k.price=1300000;
        if((k.id==="C"||k.id==="D")&&/유선 스위치/.test(k.note||""))k.note=dp(k.id).note;
        const d=dp(k.id);if(d&&d.sw&&k.sw==null){k.sw=d.sw;k.swUp=clone(d.swUp)}});
      const os=v.options||(v.options=[]),fo=id=>os.find(o=>o.id===id);
      if(fo("ks")&&JSON.stringify(fo("ks").pkgs)==='["A","B"]')fo("ks").pkgs=["A"];
      if(fo("flat"))fo("flat").noPkg=true;if(fo("shrink")&&!fo("shrink").names)fo("shrink").names={living:"우물 사이즈 축소 / ㄷ자"};
      ["b-silk","c-rd","d-sq"].forEach(id=>{if(!fo(id)){const d=clone(DEFAULT.options.find(o=>o.id===id));const i=os.findIndex(o=>o.id==="tvfilm");i<0?os.push(d):os.splice(i,0,d)}})}
    if(!(v.rev>=7)){v.rev=7;const ps=v.products||(v.products=[]);
      if(!ps.some(p=>p.id==="w-kitchen"))ps.push(clone(DEFAULT.products.find(p=>p.id==="w-kitchen")));
      (v.placements||[]).forEach(pl=>{if(pl.id==="k-well")pl.only=["w-kitchen"];
        else if(pl.cat==="well"&&(!pl.only||!pl.only.length))pl.only=ps.filter(p=>CAT[p.icon]==="well"&&p.id!=="w-kitchen").map(p=>p.id)});
      const os=v.options||(v.options=[]);os.forEach(o=>{if(["t3","w38","w5","shrink","flat"].includes(o.id)&&!o.rooms)o.rooms=["living"]});}
    if(!(v.rev>=8)){v.rev=8;const ps=v.products||(v.products=[]);
      if(!ps.some(p=>p.id==="w-kflat"))ps.push(clone(DEFAULT.products.find(p=>p.id==="w-kflat")));
      (v.placements||[]).forEach(pl=>{if(pl.id==="k-well")pl.only=["w-kitchen","w-kflat"]});
      v.options=(v.options||[]).filter(o=>o.id!=="kflat")}
    if(!(v.rev>=9)){v.rev=9;const r=v.showroom;if(r){if(!r.addr||/○○/.test(r.addr))r.addr=DEFAULT.showroom.addr;if(!r.map)r.map=DEFAULT.showroom.map}}
    if(!(v.rev>=10)){v.rev=10;const W={A:"none",B:"none",C:"full",D:"full"};
      if(v.texts&&v.texts.quoteIntro==="패키지를 고르고 공간별로 필요한 조명만 더하면 예상 금액이 바로 계산됩니다.")v.texts.quoteIntro=DEFAULT.texts.quoteIntro;
      (v.packages||[]).forEach(k=>{const d=DEFAULT.packages.find(x=>x.id===k.id);if(!d)return;
        if(k.wall==null)k.wall=W[k.id];if(k.fanProd==null){k.fanProd=d.fanProd;k.fanAdd=d.fanAdd}
        if(k.img==="img/pkg/"+k.id.toLowerCase()+".jpg")k.img=d.img;
        if(k.id==="A"){k.inc=(k.inc||[]).filter(x=>!/^l-fan@/.test(x));if(k.price===1100000)k.price=d.price;if(k.name==="A. 실링팬+도배 가성비")k.name=d.name;if(/도배 포함/.test(k.note||""))k.note=d.note}})}
    if(!(v.rev>=11)){v.rev=11;const ps=v.packages||(v.packages=[]);ps.forEach(k=>{delete k.fanProd;delete k.fanAdd});
      ["AF","BF","CF","DF"].forEach(id=>{if(ps.some(k=>k.id===id))return;const b=ps.find(k=>k.id===id[0]),d=DEFAULT.packages.find(k=>k.id===id);if(!d)return;
        const n=clone(b||d);Object.assign(n,{id,code:id[0],name:(b?b.name:d.name.replace(/ \+ 실링팬$/,""))+" + 실링팬",price:(b?b.price:d.price-380000)+380000,inc:["l-fan@f-prime"].concat((b||d).inc.filter(x=>!/^l-fan@/.test(x))),note:(b?b.note:"")?b.note+", 실링팬(로슬러 프라임3)·천장 보강 포함":d.note});if(b&&b.img)n.img=b.img;ps.push(n)});
      const ORD=["A","B","AF","BF","C","D","CF","DF"];ps.sort((x,y)=>{const a=ORD.indexOf(x.id),b=ORD.indexOf(y.id);return (a<0?99:a)-(b<0?99:b)});
      (v.options||[]).forEach(o=>{if(o.when==="pkg"&&o.pkgs&&o.pkgs.length)["A","B","C","D"].forEach(b=>{if(o.pkgs.includes(b)&&!o.pkgs.includes(b+"F"))o.pkgs.push(b+"F")})});
      const t=v.texts||{};if(/실링팬 설치 여부와/.test(t.quoteIntro||""))t.quoteIntro=DEFAULT.texts.quoteIntro;if(/\(A·B 패키지\)/.test(t.wallNd||""))t.wallNd=DEFAULT.texts.wallNd;if(/\(무몰딩 C·D 패키지\)/.test(t.wallFd||""))t.wallFd=DEFAULT.texts.wallFd}
    ["tiers","support","company","showroom","eventIntro","events","cases"].forEach(k=>{if(v[k]==null)v[k]=clone(DEFAULT[k])});
    v.support=Object.assign(clone(DEFAULT.support),v.support);v.showroom=Object.assign(clone(DEFAULT.showroom),v.showroom);v.company=Object.assign(clone(DEFAULT.company),v.company);v.cases=Object.assign(clone(DEFAULT.cases),v.cases);
    v.packages.forEach((k,i)=>{if(!k.img){const d=DEFAULT.packages.find(x=>x.id===k.id);k.img=d?d.img:IMGS[i%IMGS.length]}});return v};
  /* 방문자: 홈페이지에 공개된 설정(site-config.js). 관리자 브라우저: 방금 확정한 내용이 더 새로우면 그것 */
  const pub=()=>{const g=window.GN_PUB;return g&&g.ver===3&&g.products&&g.placements?clone(g):null};
  const best=()=>{const a=pub(),b=read(KEY);if(a&&b)return String(b.publishedAt||"")>String(a.publishedAt||"")?b:a;return a||b};
  const load=()=>fill(best())||fill(clone(DEFAULT));
  const loadDraft=()=>fill(read(DRAFT))||load();
  const saveDraft=c=>{try{localStorage.setItem(DRAFT,JSON.stringify(c))}catch(e){}};
  const publish=c=>{const v=clone(c);v.publishedAt=new Date().toISOString();try{localStorage.setItem(KEY,JSON.stringify(v));localStorage.setItem(DRAFT,JSON.stringify(v))}catch(e){}return v};
  const reset=()=>{try{localStorage.removeItem(DRAFT)}catch(e){}return fill(clone(DEFAULT))};

  /* ── 도면 기호 (Studio 1.0.40 ProductSymbol 기준) ── */
  const FAN={
    standard:{blade:"M -3 -4 C -3.5 -9 -5.7 -15 -6 -24 C -6.6 -33 -5 -47 -2 -50 Q 0 -52 2 -50 C 5 -47 6.6 -33 6 -24 C 5.7 -15 3.5 -9 3 -4 Z",hub:5.4},
    aeratron:{silhouette:"M -5.5 -14.5 C -6 -23 -6.5 -37 -5.2 -44 C -4.8 -47 -1.3 -51 0.4 -48.8 C 8.6 -38 9.4 -24 5.6 -10 C 4.7 -6.6 5.6 -4.7 8.2 -2.1 C 10.5 0.2 13.4 1.8 15.2 2.7 C 24.3 7.3 35.5 13 41.4 18 C 43.3 19.6 44.7 23.8 42.3 24.5 C 27.9 25.8 17.1 19.4 5.7 9.6 C 3.4 7.6 2.1 6.9 0.3 7.2 C -3 7.7 -5.9 9.6 -9.8 11.8 C -18.4 17 -30 24.3 -36.4 26.4 C -39 27.4 -43.6 26 -42.4 23.7 C -37 12 -26.8 4.8 -11.4 0 C -8.4 -0.9 -7.5 -1.9 -6.7 -3.8 C -5.6 -6.6 -5.1 -10.4 -5.5 -14.5 Z",seamPath:"M -5.5 -14.5 C -1.4 -17.8 3.7 -13.7 5.6 -10 M 15.2 2.7 C 15.3 7.6 10.7 9.8 5.7 9.6 M -9.8 11.8 C -14.3 9.6 -13.6 4.8 -11.4 0"},
    nobleLeaf:{silhouette:"M -0.4 -3.7 C -7.5 -9 -13.5 -14.5 -20 -17.4 C -26.7 -20.7 -34.7 -23.2 -41.1 -25 Q -43 -25.6 -43 -23 C -30.6 -11 -18.9 -4.1 -3.2 1.8 C -4.3 11.5 -6.4 20.1 -4.7 30.1 C -3.8 35.8 -2.7 42.5 -1.2 47.3 Q -0.1 49.1 1.3 47.3 C 2.7 43.4 4.1 35.8 4.9 30.1 C 6.3 20.3 4.5 11.5 3.1 1.8 C 19.6 -4.4 31.3 -11 43 -23.1 Q 43.2 -25.5 41.3 -25 C 34.5 -23.1 26.5 -20.6 20.1 -17.4 C 13.7 -14.4 7.3 -9.1 -0.4 -3.7 Z"},
    kotara:{silhouette:"M -7.01 -4.05 C -3.5 -8.98 -6.13 -26.06 -4.16 -38.76 C -3.72 -43.36 -3.29 -49.06 -1.53 -50.15 C 0.22 -51.25 2.63 -48.84 4.38 -45.99 C 11.61 -36.13 12.04 -26.5 7.88 -17.3 C 5.47 -11.83 3.94 -7.01 7.01 -4.05 C 9.53 1.45 25.64 7.72 35.65 15.78 C 39.41 18.46 44.13 21.68 44.2 23.75 C 44.27 25.81 40.98 26.69 37.64 26.79 C 25.49 28.12 16.93 23.68 11.04 15.48 C 7.5 10.65 4.1 6.92 0 8.09 C -6.02 7.52 -19.5 18.34 -31.49 22.99 C -35.69 24.91 -40.84 27.37 -42.67 26.4 C -44.49 25.43 -43.61 22.14 -42.02 19.2 C -37.1 8.02 -28.97 2.82 -18.93 1.82 C -12.98 1.17 -8.04 0.09 -7.01 -4.05 Z",seam:[-7.01,-4.05]},
    cessna:{blade:"M 3.8 -3.5 C 9.3 -5 19.8 -10.5 26.2 -12.8 C 29.7 -14 32.1 -12.8 32.1 -10.2 C 32.4 -5 30 0.6 26.5 3.8 C 24.2 5.8 21 6.1 17.5 5.8 C 12.5 5.5 7.9 4.1 3.8 3.5 Z",bladeAngle:-9,hub:6.7,ringLight:true},
    mook:{blade:"M 4 -4.4 C 9.3 -5.2 19 -7.8 27.1 -10.2 C 29.2 -10.8 30.3 -9.6 30.3 -8.2 C 30.3 -5.5 29.9 -2.3 28.9 2.6 C 28.6 4.4 27.4 5.2 25.5 5.2 C 17.5 4.9 10.5 3.5 4 3.5 Z",bladeAngle:-20,hub:8,ringLight:true,whiteRing:true},
    egg:{egg:true}
  };
  FAN.center={...FAN.standard,centerLight:true};
  const fanProfile=(name="")=>/레이더\s*커넥트|세스나/.test(name)?FAN.cessna:name.includes("에어라트론")?FAN.aeratron:name.includes("무크")?FAN.mook:name.includes("에그")?FAN.egg:name.includes("노블리프")?FAN.nobleLeaf:name.includes("코타라")?FAN.kotara:FAN.standard;
  const S='vector-effect="non-scaling-stroke"';
  const fanSvg=(name,x,y,s=1,spin)=>{const f=fanProfile(name),st=`stroke="#6d726e" stroke-width="1" ${S}`,fill=f.whiteRing?"#f6f8f7":"#e9eae5",r=50;let g="";
    if(f.egg)g=`<circle r="${r*1.32}" fill="url(#fanEgg)"/><circle r="${r*.93}" fill="#fff6df" ${st}/><circle r="${r*.75}" fill="#fff0c3" stroke="#b17d34" stroke-width="1" ${S}/><circle r="${r*.37}" fill="${fill}" ${st}/>`;
    else{if(f.ringLight)g+=`<circle r="${r}" fill="url(#${f.whiteRing?"fanRingW":"fanRing"})"/><circle r="${r*.79}" fill="none" stroke="${f.whiteRing?"#8c9791":"#928166"}" stroke-width="${r*.094}"/><circle r="${r*.79}" fill="none" stroke="${f.whiteRing?"#fff":"#ffefd1"}" stroke-width="${r*.057}"/>`;
      if(f.silhouette){g+=`<path d="${f.silhouette}" fill="${fill}" ${st}/>`;if(f.seamPath)g+=`<path d="${f.seamPath}" fill="none" stroke="#818982" stroke-width=".75" ${S}/>`;if(f.seam)g+=[0,120,240].map(a=>`<line x2="${f.seam[0]}" y2="${f.seam[1]}" transform="rotate(${a})" stroke="#9aa39d" stroke-width=".65" ${S}/>`).join("")}
      else{g+=[0,120,240].map(a=>`<path d="${f.blade}" transform="rotate(${a+(f.bladeAngle||0)})" fill="${fill}" ${st}/>`).join("");
        g+=f.centerLight?`<circle r="${r*.42}" fill="url(#fanCenter)"/><circle r="${r*.115}" fill="#fdd67a" stroke="#ad9157" stroke-width=".75" ${S}/>`:`<circle r="${f.hub}" fill="#f2f3ef" ${st}/>`}}
    return `<g transform="translate(${x} ${y}) scale(${s})"><circle r="46" fill="#18222a" fill-opacity=".04"/>${spin?`<g class="spin">${g}<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="5s" repeatCount="indefinite"/></g>`:g}</g>`};
  const dl=(kind,[x,y],s=1)=>{const r=9;const c=kind==="wide"?{edge:"#3d747d",core:"#d9eeed",glow:"glowDiffuse",spread:2.5}:{edge:"#926421",core:"#eab352",glow:"glowSpot",spread:1.9};const st=`stroke="${c.edge}" stroke-width="1" ${S}`;
    return `<g transform="translate(${x} ${y}) scale(${s})"><circle r="${r*c.spread}" fill="url(#${c.glow})"/><circle r="${r*.9}" fill="${kind==="wide"?c.core:"#faf9f4"}" ${st}/><line x1="${-r*.9}" x2="${-r*.67}" ${st}/><line x1="${r*.67}" x2="${r*.9}" ${st}/>${kind==="wide"?`<circle r="${r*.52}" fill="#eef8f6" ${st}/>`:`<circle r="${r*.44}" fill="${c.core}"/>`}</g>`};
  const md=([x,y],s=1,v)=>{const w=42,h=10;return `<g transform="translate(${x} ${y}) scale(${s})${v?" rotate(90)":""}"><circle r="${w*1.15}" fill="url(#glowDot)"/><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${h*.12}" fill="#fff0ae" stroke="#242424" stroke-width="1" ${S}/></g>`};
  let clipN=0;
  const well=(rd,[[a,b],[c,d]])=>{const x=Math.min(a,c),y=Math.min(b,d),w=Math.abs(c-a),h=Math.abs(d-b),r=Math.min(w,h)/2,rx=rd?r*.45:r*.05,inset=r*.18,id="wc"+(++clipN);
    return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/></clipPath><g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fffdf6" fill-opacity=".55"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="#ffc24d" stroke-opacity=".85" stroke-width="${r*.9}" filter="url(#soft)"/></g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="#5f4a2c" stroke-width="1.4" ${S}/>`};
  const bar=([[a,b],[c,d]],toward,line)=>{const horiz=Math.abs(c-a)>=Math.abs(d-b),t=line?9:7,x=Math.min(a,c),y=Math.min(b,d),len=horiz?Math.abs(c-a):Math.abs(d-b);
    const rx=horiz?x:x-t/2,ry=horiz?y-t/2:y,W=horiz?len:t,H=horiz?t:len;let g="";
    if(line)g+=`<ellipse cx="${horiz?x+len/2:x}" cy="${horiz?y:y+len/2}" rx="${horiz?len*.64:36}" ry="${horiz?36:len*.64}" fill="url(#glowLine)"/>`;
    else{const dep=46,[tx,ty]=toward||[a+1,b+1],dir=horiz?(ty>y?1:-1):(tx>x?1:-1),gid=horiz?(dir>0?"beamD":"beamU"):(dir>0?"beamR":"beamL");
      g+=horiz?`<rect x="${x}" y="${dir>0?y:y-dep}" width="${len}" height="${dep}" fill="url(#${gid})"/>`:`<rect x="${dir>0?x:x-dep}" y="${y}" width="${dep}" height="${len}" fill="url(#${gid})"/>`}
    g+=`<rect x="${rx}" y="${ry}" width="${W}" height="${H}" rx="${line?1.5:2.5}" fill="${line?"#f8d571":"#ffe3a0"}" stroke="${line?"#ba9441":"#92713c"}" stroke-width="1" ${S}/>`;
    if(line)g+=horiz?`<line x1="${x+4}" y1="${y}" x2="${x+len-4}" y2="${y}" stroke="#ba9441" stroke-width="1" stroke-dasharray="4 3" ${S}/>`:`<line x1="${x}" y1="${y+4}" x2="${x}" y2="${y+len-4}" stroke="#ba9441" stroke-width="1" stroke-dasharray="4 3" ${S}/>`;
    return g};
  const tv=([[a,b],[c,d]])=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#ffc966" stroke-width="22" stroke-opacity=".55" filter="url(#soft)"/><line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#2b3238" stroke-width="11"/><line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#56616a" stroke-width="5"/>`;
  /* prod: 제품, pts: 점, o: {ghost, toward} */
  const draw=(prod,pts,o={})=>{if(!prod||!pts||!pts.length)return "";const i=prod.icon;let g="";
    if(i==="spot"||i==="wide")g=pts.map(p=>dl(i,p)).join("");
    else if(i==="multi")g=pts.map(p=>md(p,1,o.vert)).join("");
    else if(i==="fan")g=fanSvg(prod.name,pts[0][0],pts[0][1],1,o.spin);
    else if(pts.length>=2){if(i==="well-sq"||i==="well-rd")g=well(i==="well-rd",pts);else if(i==="bar")g=bar(pts,o.toward);else if(i==="line")g=bar(pts,null,true);else if(i==="tv")g=tv(pts)}
    return o.ghost?`<g opacity=".28">${g}</g>`:g};
  /* 카드에 쓰는 큰 아이콘 */
  const thumb=(prod,h=58)=>{const i=prod?prod.icon:"bar";let g="";
    if(i==="well-sq"||i==="well-rd")g=well(i==="well-rd",[[-46,-30],[46,30]]);
    else if(i==="spot"||i==="wide")g=dl(i,[0,0],2.3);
    else if(i==="multi")g=md([0,0],1.9);
    else if(i==="fan")g=fanSvg(prod.name,0,0,.68);
    else if(i==="bar")g=bar([[-44,-14],[44,-14]],[0,30]);
    else if(i==="line")g=bar([[-44,0],[44,0]],null,true);
    else if(i==="tv")g=tv([[-40,0],[40,0]]);
    return `<svg class="th" viewBox="-60 -38 120 76" height="${h}" aria-hidden="true">${g}</svg>`};
  const defs=`<defs>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
    <radialGradient id="glowSpot"><stop offset="0" stop-color="#ffcd53" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="glowDiffuse"><stop offset="0" stop-color="#9edbd6" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="glowDot"><stop offset="0" stop-color="#ffdc7a" stop-opacity=".38"/><stop offset="1" stop-color="#fff1ad" stop-opacity="0"/></radialGradient>
    <radialGradient id="glowLine"><stop offset="0" stop-color="#f9cf52" stop-opacity=".42"/><stop offset=".55" stop-color="#f9d45b" stop-opacity=".2"/><stop offset="1" stop-color="#ffdf7a" stop-opacity="0"/></radialGradient>
    <radialGradient id="fanRing"><stop offset=".61" stop-color="#edbd72" stop-opacity="0"/><stop offset=".74" stop-color="#edbd72" stop-opacity=".3"/><stop offset=".86" stop-color="#edbd72" stop-opacity=".23"/><stop offset="1" stop-color="#edbd72" stop-opacity="0"/></radialGradient>
    <radialGradient id="fanRingW"><stop offset=".64" stop-color="#fff" stop-opacity="0"/><stop offset=".79" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="fanCenter"><stop offset="0" stop-color="#ffdd8b" stop-opacity=".68"/><stop offset="1" stop-color="#ffdd8b" stop-opacity="0"/></radialGradient>
    <radialGradient id="fanEgg"><stop offset=".38" stop-color="#ffdb8c" stop-opacity=".12"/><stop offset=".71" stop-color="#ffd777" stop-opacity=".4"/><stop offset="1" stop-color="#ffdb8c" stop-opacity="0"/></radialGradient>
    <linearGradient id="beamD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc556" stop-opacity=".5"/><stop offset=".3" stop-color="#ffd47a" stop-opacity=".33"/><stop offset=".66" stop-color="#ffe4ac" stop-opacity=".14"/><stop offset="1" stop-color="#fff1cf" stop-opacity="0"/></linearGradient>
    <linearGradient id="beamU" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffc556" stop-opacity=".5"/><stop offset=".3" stop-color="#ffd47a" stop-opacity=".33"/><stop offset=".66" stop-color="#ffe4ac" stop-opacity=".14"/><stop offset="1" stop-color="#fff1cf" stop-opacity="0"/></linearGradient>
    <linearGradient id="beamR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffc556" stop-opacity=".5"/><stop offset=".3" stop-color="#ffd47a" stop-opacity=".33"/><stop offset=".66" stop-color="#ffe4ac" stop-opacity=".14"/><stop offset="1" stop-color="#fff1cf" stop-opacity="0"/></linearGradient>
    <linearGradient id="beamL" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ffc556" stop-opacity=".5"/><stop offset=".3" stop-color="#ffd47a" stop-opacity=".33"/><stop offset=".66" stop-color="#ffe4ac" stop-opacity=".14"/><stop offset="1" stop-color="#fff1cf" stop-opacity="0"/></linearGradient>
    <radialGradient id="wash" cx=".5" cy=".5" r=".65"><stop offset="0" stop-color="#ffe7b0" stop-opacity=".45"/><stop offset=".75" stop-color="#ffd890" stop-opacity=".2"/><stop offset="1" stop-color="#ffcf7a" stop-opacity=".08"/></radialGradient>
  </defs>`;
  const pageDefs=`<svg width="0" height="0" style="position:absolute" aria-hidden="true">${defs}</svg>`;

  /* 계산 도우미 */
  const prodOf=(cfg,pl)=>cfg.products.find(p=>p.id===pl.prod);
  const qtyOf=(pl,prod)=>prod&&prod.unit==="개"?pl.pts.length:1;
  const labelOf=(pl,prod)=>pl.label||(prod?prod.name:"(제품 없음)");
  const catOfPl=(cfg,pl)=>pl.cat||(()=>{const p=prodOf(cfg,pl);return p?CAT[p.icon]:"bar"})();
  const choices=(cfg,pl)=>pl.cat?cfg.products.filter(p=>(pl.cat==="down"?(p.icon==="spot"||p.icon==="wide"):CAT[p.icon]===pl.cat)&&(!pl.only||!pl.only.length||pl.only.includes(p.id))):[];
  const SLOT_NEAR=26;
  const CATICON={well:"well-sq",fan:"fan",line:"line",tv:"tv",down:"spot",multi:"multi",bar:"bar"};
  const iconOfPl=(cfg,pl)=>{if(pl.cat)return pl.cat==="down"?"down":CATICON[pl.cat];const p=prodOf(cfg,pl);return p?p.icon:"bar"};
  const countOf=(pl,prod)=>prod&&prod.unit==="개"?`${pl.pts.length}개`:"";
  const POINTISH={spot:1,wide:1,multi:1,fan:1};
  const overlap=(cfg,a,b)=>{const pa=prodOf(cfg,a),pb=prodOf(cfg,b);if(!pa||!pb||a.room!==b.room||!POINTISH[pa.icon]||!POINTISH[pb.icon])return false;
    const near=(pa.icon==="fan"||pb.icon==="fan")?44:26;return a.pts.some(([x,y])=>b.pts.some(([u,v])=>Math.hypot(x-u,y-v)<near))};
  /* 패키지 구성 목록: 같은 제품은 합쳐서 "○○ 2곳", 개수형은 "○○ 6개" */
  const pkgList=(cfg,k)=>{const m=new Map();(k?k.inc:[]).forEach(x=>{const[id,pr]=String(x).split("@"),pl=cfg.placements.find(p=>p.id===id);if(!pl)return;const p=cfg.products.find(q=>q.id===(pr||pl.prod));if(!p)return;
      const e=m.get(p.id)||{p,n:0,q:0};e.n++;e.q+=p.unit==="개"?pl.pts.length:1;m.set(p.id,e)});
    return [...m.values()].map(({p,n,q})=>p.unit==="개"?`${p.name.replace(/^2인치\s*/,"")} ${q}개`:`${p.name}${n>1?` ${n}곳`:""}`)};
  /* 다운라이트 구간 단가: 공간별 개수 n, 기본 단가 u → 합계 */
  const tierAmt=(cfg,room,startIdx,n,u)=>{const t=(cfg.tiers||{})[room];if(!t||!t.upto||t.over==null||t.over==="")return u*n;let s=0;for(let i=startIdx;i<startIdx+n;i++)s+=i<t.upto?u:Math.min(u,+t.over);return s};
  const planImg=`<image href="${PLAN.src}" x="${PLAN.x}" y="${PLAN.y}" width="${PLAN.w}" height="${PLAN.h}"/>`;
  const viewBox=`${PLAN.x} ${PLAN.y} ${PLAN.w} ${PLAN.h}`;
  return {EVICON,fill,tierAmt,TVX,won,PLAN,rooms,R,ICONS,CAT,CATN,CATORDER,EXCL,NPTS,HOWTO,DEFAULT,load,loadDraft,saveDraft,publish,reset,clone,defs,pageDefs,draw,thumb,prodOf,qtyOf,labelOf,countOf,overlap,pkgList,IMGS,catOfPl,choices,SLOT_NEAR,CATICON,iconOfPl,planImg,viewBox};
})();
