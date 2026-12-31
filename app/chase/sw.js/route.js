// Narrow worker scope to /chase. Never cache votes, other Bidroom routes, or video.
export function GET() {
  return new Response(`
const NAME='bidroom-chase-ny-27-v7';
const files=['/chase',...['show.js','show.css','remote.js','screen.js','screen.css','donner.js','donner/pine.jpg','donner/wagon.jpg','donner/desert.jpg','donner/camp.jpg','donner/mary.png','donner/winter.jpg','donner/vista.jpg','donner/diary.jpg','donner/breens.jpg','stories.js','phone.js','phone.css','qr.js','film.js','film.css','barlow.ttf','alps.webp','finish.webp','pogi.webp'].map(f=>'/chase/'+f)];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(NAME);
  await cache.addAll(files.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith('bidroom-chase-ny-27-')&&key!==NAME) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const {request}=event, url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==location.origin||!files.includes(url.pathname)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(NAME);
    try {
      const fresh=await fetch(request,{signal:AbortSignal.timeout(3800)});
      if(fresh.ok) { await cache.put(url.pathname,fresh.clone()); return fresh; }
      return await cache.match(url.pathname)||fresh;
    } catch { return await cache.match(url.pathname)||Response.error(); }
  })());
});`,{headers:{'Content-Type':'text/javascript','Cache-Control':'no-store','Service-Worker-Allowed':'/chase'}});
}
