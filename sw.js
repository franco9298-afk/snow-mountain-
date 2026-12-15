/* 麻麻嚕嚕・雪山主東峰 離線快取 */
const CACHE='mmll-xueshan-v1';
const SHELL=['./','./index.html','./manifest.webmanifest','./icons/apple-touch-icon.png','./icons/favicon-32.png','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return; // 即時天氣等外部連線直接走網路
  const isPage=req.mode==='navigate';
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=isPage?(await cache.match('./index.html'))||(await cache.match('./')):await cache.match(req,{ignoreSearch:true});
    const net=fetch(req).then(res=>{
      if(res&&res.ok){cache.put(isPage?'./index.html':req,res.clone())}
      return res;
    }).catch(()=>null);
    if(cached){e.waitUntil(net);return cached} // 先用快取秒開，背景更新到最新版
    const res=await net;
    return res||new Response('離線中，且尚未快取此檔案',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  })());
});
