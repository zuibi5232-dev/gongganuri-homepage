const C='gnapp-c7d404b7';
const F=['./','cloud.js','plan.html','plan-core.js','plan.js','../quote-core.js','../site-config.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(x=>new Request(x,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gnapp-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// 사진: 받아 둔 것이 있으면 그것을, 없으면 열려 있는 앱에 물어서 드라이브에서 받는다
const ask=(c,id)=>new Promise(ok=>{const m=new MessageChannel();const t=setTimeout(()=>ok(null),300000);m.port1.onmessage=e=>{clearTimeout(t);ok(e.data.err?null:e.data)};c.postMessage({blob:id},[m.port2])});
const busy={};
async function file(url,id){if(id.startsWith('ph-'))return await(await caches.open('gnvideo')).match(url)||new Response('',{status:404});const c=await caches.open('gnfiles'),h=await c.match(url);if(h)return h;
const w=(await self.clients.matchAll({type:'window'})).filter(x=>!x.url.includes('/_blob/'));for(const x of w){const r=await ask(x,id);if(r){const k=new Response(r.buf,{headers:{'content-type':r.type}});await c.put(url,k.clone());return k}}
return new Response('사진을 불러오지 못했어요. 앱을 연 채로 다시 눌러 주세요.',{status:404,headers:{'content-type':'text/plain;charset=utf-8'}})}
// 갤러리에서 [공유]로 받은 사진·영상을 잠깐 두고 앱을 연다
async function take(req){try{const L=(await req.formData()).getAll('f').filter(x=>x&&x.size);await caches.delete('gnshare');const c=await caches.open('gnshare');for(let i=0;i<L.length;i++)await c.put('./_share/'+String(i).padStart(3,'0'),new Response(L[i],{headers:{'content-type':L[i].type,'x-name':encodeURIComponent(L[i].name||'')}}))}catch(x){/* 못 받았으면 앱만 연다 */}return Response.redirect(new URL('./#put',self.registration.scope).href,303)}
// 영상은 필요한 부분만 잘라 준다
async function part(r,range){const m=/^bytes=(\d+)-(\d*)$/.exec(range||'');if(!m||!r.ok)return r;const b=await r.blob(),a=+m[1],z=m[2]?Math.min(+m[2],b.size-1):b.size-1;if(a>=b.size)return new Response('',{status:416});return new Response(b.slice(a,z+1),{status:206,headers:{'content-type':r.headers.get('content-type')||'','content-range':`bytes ${a}-${z}/${b.size}`,'accept-ranges':'bytes','content-length':String(z-a+1)}})}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
if(e.request.method==='POST'&&u.origin===location.origin&&u.pathname.endsWith('/put')){e.respondWith(take(e.request));return}
const b=u.pathname.match(/\/_blob\/([^/]+)$/);if(b&&u.origin===location.origin){const k=u.origin+u.pathname;e.respondWith((busy[k]=busy[k]||file(k,decodeURIComponent(b[1])).finally(()=>delete busy[k])).then(r=>part(r.clone(),e.request.headers.get('range'))));return}if(e.request.method!=='GET'||u.origin!==location.origin)return;
e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('./'):Response.error()))))});
