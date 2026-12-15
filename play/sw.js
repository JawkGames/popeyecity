
const id='jawk-'+"2107b548f7969f767b28c10ac050da3286488d1a35f727cd3ac7f870755d4875"
self.addEventListener('install',e=>e.waitUntil(caches.open(id).then(cache=>cache.addAll(["index.html","bay.png","crew.png","icon.png","kit.png","moves.png","story.png","weapons.png","assets/index-C21X5_yq.css","assets/index-JAqPmrOh.js","assets/web-BRyQnIQQ.js","assets/web-H3S22jh8.js"]))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('jawk-')&&k!==id).map(k=>caches.delete(k))))))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope)){
 e.respondWith(caches.open(id).then(async c=>await c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreVary:true})||fetch(e.request)))
 }
})
