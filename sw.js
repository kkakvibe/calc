const CACHE = 'calc-v27.01.01.03.47';
const HOME = new URL('./', self.location.href).href;
const INDEX = HOME + 'index.html';
// 놀자 친구 그림과 효과음: 하나쯤 없어도 앱은 설치돼야 해서 따로 받음
const ART = ['tiger','rabbit','bear','cat','dog','mouse','ox','dragon','snake','horse','sheep','monkey','chicken','pig','frog','dino','penguin','turtle'].flatMap(a=>[1,2,3,4,5].map(n=>'friends/'+a+'-'+n+'.webp')).concat(['licenses/ofl-dongle.txt', 'licenses/ofl-gaegu.txt', 'licenses/cc-by-sa-3.0.txt', 'licenses/cc-by-4.0.txt', 'licenses/cc0-1.0.txt', 'snd/fx-0.wav', 'snd/fx-1.wav', 'snd/fx-2.wav', 'snd/fx-3.wav', 'snd/fx-4.wav', 'snd/fx-5.wav', 'snd/fx-6.wav', 'snd/fx-7.wav', 'snd/fx-8.wav', 'snd/fx-start.wav']);
const FILES = ['manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png','icons/favicon-48.png', 'splash/0e0802.webp', 'splash/28ad54.webp', 'splash/2bab11.webp', 'splash/39db07.webp', 'splash/3a54d9.webp', 'splash/9e2f55.webp', 'splash/a17b00.webp', 'splash/b42427.webp', 'splash/dongle.woff2'];
async function page(req, cache) {
  let response;
  try {
    // 저장해 둔 화면이 있으면 인터넷은 4초만 기다림
    const slow = await cache.match(INDEX) ? {signal:AbortSignal.timeout(4000)} : {};
    response = await fetch(req,{cache:'no-store',...slow});
    if (response.ok && response.headers.get('content-type')?.includes('text/html') &&
        (await response.clone().text()).includes('const VERSION =')) {
      await cache.put(INDEX,response.clone()).catch(()=>{});
      return response;
    }
  } catch (_) {}
  return await cache.match(INDEX) || response || Response.error();
}
self.addEventListener('install', e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await page(INDEX,cache);
  if (!await cache.match(INDEX)) throw Error('Missing calculator');
  await cache.addAll(FILES.map(f=>new Request(HOME+f,{cache:'reload'})));
  await Promise.all(ART.map(f=>cache.add(new Request(HOME+f,{cache:'reload'})).catch(()=>{})));
})()));
// 화면에서 [바꾸기]를 눌렀을 때만 새 버전으로 바꿔요
self.addEventListener('message', e=>{ if(e.data==='skip') self.skipWaiting(); });
self.addEventListener('activate', e=>e.waitUntil((async()=>{
  for (const k of await caches.keys()) if(k.startsWith('calc-v') && k!==CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const u=new URL(req.url), path=u.origin+u.pathname;
  if(path===HOME || path===INDEX){
    e.respondWith(caches.open(CACHE).then(cache=>page(req,cache)));
  } else if ([...FILES,...ART].some(f=>HOME+f===path)){
    e.respondWith((async()=>{
      const cache=await caches.open(CACHE), hit=await cache.match(req);
      if(hit)return hit;
      const r=await fetch(req);
      if(r.ok || r.type==='opaque')await cache.put(req,r.clone()).catch(()=>{});
      return r;
    })());
  }
});
