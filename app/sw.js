const C='gnapp-1d007bb1';
const F=['./','cloud.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(x=>new Request(x,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gnapp-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// 사진: 받아 둔 것이 있으면 그것을, 없으면 열려 있는 앱에 물어서 드라이브에서 받는다
const ask=(c,id)=>new Promise(ok=>{const m=new MessageChannel();const t=setTimeout(()=>ok(null),60000);m.port1.onmessage=e=>{clearTimeout(t);ok(e.data.err?null:e.data)};c.postMessage({blob:id},[m.port2])});
const busy={};
async function file(url,id){const c=await caches.open('gnfiles'),h=await c.match(url);if(h)return h;
const w=(await self.clients.matchAll({type:'window'})).filter(x=>!x.url.includes('/_blob/'));for(const x of w){const r=await ask(x,id);if(r){const k=new Response(r.buf,{headers:{'content-type':r.type}});await c.put(url,k.clone());return k}}
return new Response('사진을 불러오지 못했어요. 앱을 연 채로 다시 눌러 주세요.',{status:404,headers:{'content-type':'text/plain;charset=utf-8'}})}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
const b=u.pathname.match(/\/_blob\/([^/]+)$/);if(b&&u.origin===location.origin){const k=u.origin+u.pathname;e.respondWith((busy[k]=busy[k]||file(k,decodeURIComponent(b[1])).finally(()=>delete busy[k])).then(r=>r.clone()));return}if(e.request.method!=='GET'||u.origin!==location.origin)return;
e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('./'):Response.error()))))});
