/* 관리자 화면 잠금: 비밀번호를 맞게 넣어야 관리자 화면이 보입니다.
   비밀번호 자체는 저장하지 않고 SHA-256 값만 둡니다. 실제로 홈페이지를 바꾸는 권한은
   각 브라우저에만 저장된 GitHub 토큰에 있습니다. 비밀번호를 바꾸려면 아래 HASH 값을 바꿉니다. */
(()=>{
  const HASH="67f44b108f7819e7108d2d38d6de5bb1ff6461228a60f095e82f17389ff24de7";
  const KEY="gn-admin-ok";
  /* SHA-256 (http 주소에서도 동작하도록 직접 계산) */
  const sha256=str=>{const K=[],H=[1779033703,3144134277,1013904242,2773480762,1359893119,2600822924,528734635,1541459225];
    let n=2,c=0;while(c<64){let p=1;for(let i=2;i*i<=n;i++)if(n%i===0){p=0;break}if(p){K[c++]=(Math.pow(n,1/3)%1)*4294967296|0}n++}
    const b=new TextEncoder().encode(str),l=b.length,w=new Uint8Array(((l+9+63)>>6)<<6);w.set(b);w[l]=0x80;const bits=l*8;
    for(let i=0;i<4;i++)w[w.length-1-i]=(bits>>>(i*8))&255;
    const r=(x,s)=>(x>>>s)|(x<<(32-s)),W=new Array(64);
    for(let o=0;o<w.length;o+=64){for(let i=0;i<16;i++)W[i]=(w[o+i*4]<<24)|(w[o+i*4+1]<<16)|(w[o+i*4+2]<<8)|w[o+i*4+3];
      for(let i=16;i<64;i++){const s0=r(W[i-15],7)^r(W[i-15],18)^(W[i-15]>>>3),s1=r(W[i-2],17)^r(W[i-2],19)^(W[i-2]>>>10);W[i]=(W[i-16]+s0+W[i-7]+s1)|0}
      let [a,bb,cc,d,e,f,g,h]=H;
      for(let i=0;i<64;i++){const t1=(h+(r(e,6)^r(e,11)^r(e,25))+((e&f)^(~e&g))+K[i]+W[i])|0,t2=((r(a,2)^r(a,13)^r(a,22))+((a&bb)^(a&cc)^(bb&cc)))|0;h=g;g=f;f=e;e=(d+t1)|0;d=cc;cc=bb;bb=a;a=(t1+t2)|0}
      H[0]=(H[0]+a)|0;H[1]=(H[1]+bb)|0;H[2]=(H[2]+cc)|0;H[3]=(H[3]+d)|0;H[4]=(H[4]+e)|0;H[5]=(H[5]+f)|0;H[6]=(H[6]+g)|0;H[7]=(H[7]+h)|0}
    return H.map(x=>(x>>>0).toString(16).padStart(8,"0")).join("")};
  if(sessionStorage.getItem(KEY)===HASH)return;
  const d=document.createElement("div");d.id="admlock";
  d.innerHTML=`<style>#admlock{position:fixed;inset:0;z-index:9999;background:#17222a;display:grid;place-items:center;font-family:Pretendard Variable,Pretendard,system-ui,sans-serif}#admlock form{background:#fff;border-radius:16px;padding:28px 24px;width:min(90vw,340px);display:grid;gap:12px;box-shadow:0 20px 50px rgb(0 0 0/.3)}#admlock img{height:40px;width:auto;justify-self:center}#admlock h1{margin:0;font-size:18px;text-align:center;color:#17222a}#admlock input{height:46px;border:1px solid #cfd6db;border-radius:10px;padding:0 14px;font-size:16px}#admlock button{height:46px;border:0;border-radius:10px;background:#0f6e7c;color:#fff;font-size:15px;font-weight:700;cursor:pointer}#admlock p{margin:0;min-height:18px;font-size:13px;color:#b3261e;text-align:center}#admlock a{font-size:13px;color:#6b7780;text-align:center}</style>
  <form autocomplete="off"><img src="img/logo-d.png" alt="공간누리"><h1>관리자 로그인</h1><input type="password" placeholder="비밀번호" aria-label="비밀번호" autofocus><button type="submit">들어가기</button><p></p><a href="index.html">홈페이지로 돌아가기</a></form>`;
  const add=()=>{document.body.appendChild(d);const f=d.querySelector("form"),i=f.querySelector("input"),m=f.querySelector("p");i.focus();
    f.addEventListener("submit",e=>{e.preventDefault();if(sha256(i.value)===HASH){sessionStorage.setItem(KEY,HASH);d.remove()}else{m.textContent="비밀번호가 맞지 않아요";i.select()}})};
  document.body?add():document.addEventListener("DOMContentLoaded",add);
})();
