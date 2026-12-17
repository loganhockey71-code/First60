// First 60 offline pack v20
importScripts('./pack.js');
self.addEventListener('install',e=>e.waitUntil(caches.open(PACK_NAME).then(c=>c.addAll(PACK_ASSETS.map(x=>new Request(x,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('first60-')&&k!==PACK_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin||new URL(e.request.url).pathname.startsWith('/api/'))return;if(e.request.mode==='navigate'){e.respondWith(caches.open(PACK_NAME).then(c=>c.match('./index.html')).then(r=>r||fetch(e.request)));return}e.respondWith(caches.open(PACK_NAME).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))});

self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async clients=>{for(const client of clients){await client.navigate('./#alerts');return client.focus()}return self.clients.openWindow('./#alerts')}))});
