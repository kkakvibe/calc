const CACHE = 'calc-v26.12.14.10.40';
const HOME = new URL('./', self.location.href).href;
const INDEX = HOME + 'index.html';
const FILES = ['manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png'];
async function page(req, cache) {
  let response;
  try {
    response = await fetch(req,{cache:'no-store'});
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
  await self.skipWaiting();
})()));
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
  } else if (FILES.some(f=>HOME+f===path) || /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith((async()=>{
      const cache=await caches.open(CACHE), hit=await cache.match(req);
      if(hit)return hit;
      const r=await fetch(req);
      if(r.ok || r.type==='opaque')await cache.put(req,r.clone()).catch(()=>{});
      return r;
    })());
  }
});
