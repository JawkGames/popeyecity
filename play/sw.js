
const id='jawk-'+"b222d7629a091b48cb7c3d7cf60de6520400936e68dc8e42a7b5760deba3693f"
self.addEventListener('install',e=>e.waitUntil(caches.open(id).then(cache=>cache.addAll(["index.html","icon.png","story.png","world/house1.webp","world/house10.webp","world/house2.webp","world/house3.webp","world/house4.webp","world/house5.webp","world/house6.webp","world/house7.webp","world/house8.webp","world/house9.webp","world/road1.webp","world/road10.webp","world/road2.webp","world/road3.webp","world/road4.webp","world/road5.webp","world/road6.webp","world/road7.webp","world/road8.webp","world/road9.webp","world/vista1.webp","world/vista10.webp","world/vista2.webp","world/vista3.webp","world/vista4.webp","world/vista5.webp","world/vista6.webp","world/vista7.webp","world/vista8.webp","world/vista9.webp","fighters/bruiser.png","fighters/captain.png","fighters/hood.png","fighters/kicker.png","fighters/kit-runner.png","fighters/strongman.png","music/m_b1.mp3","music/m_b2.mp3","music/m_b3.mp3","music/m_b4.mp3","music/m_b5.mp3","music/m_b6.mp3","music/m_b7.mp3","music/m_b8.mp3","music/m_b9.mp3","music/m_boss.mp3","assets/index-BDTAXcym.css","assets/index-BwvLDseL.js","assets/web-C2BGljQk.js","assets/web-COQweDuF.js"]))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('jawk-')&&k!==id).map(k=>caches.delete(k))))))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope)){
 e.respondWith(caches.open(id).then(async c=>await c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreVary:true})||fetch(e.request)))
 }
})
