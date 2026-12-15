/* 麻麻嚕嚕・雪山主東峰 離線快取 */
const CACHE='mmll-xueshan-v12';
const SHELL=['./','./index.html','./manifest.webmanifest','./apple-touch-icon.png','./favicon-32.png','./icon-192.png','./icon-512.png','./maskable-512.png'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!=='mmll-dem').map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.hostname==='s3.amazonaws.com'&&url.pathname.indexOf('/elevation-tiles-prod/')===0){ // 3D 地形圖磚：快取優先
    e.respondWith(caches.open('mmll-dem').then(async c=>{const hit=await c.match(req);if(hit)return hit;const res=await fetch(req);if(res&&res.ok)c.put(req,res.clone());return res}));
    return;
  }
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
