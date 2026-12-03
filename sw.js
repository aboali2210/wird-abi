const V='wirdi-v5',FILES=['./','index.html','style.css','app.js','manifest.webmanifest','pages.json','surahs.json','qcf-index.json','UthmanicHafs.woff2','icon-192.png','icon-512.png','icon-180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.ok&&/qcf\d+\.bin/.test(e.request.url)){const c=res.clone();caches.open(V).then(x=>x.put(e.request,c));}return res;}))));
