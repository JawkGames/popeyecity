import { readdirSync, writeFileSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const output = process.argv[2] || "dist";
const files = [
  "index.html",
  "icon.png",
  "story.png",
  ...["world", "fighters", "music"].flatMap((folder) =>
    readdirSync(output + "/" + folder).map((file) => folder + "/" + file),
  ),
  ...readdirSync(output + "/assets").map((f) => "assets/" + f),
];
const hash = createHash("sha256");
for (const file of files) hash.update(readFileSync(output + "/" + file));
writeFileSync(
  output + "/sw.js",
  `
const id='jawk-'+${JSON.stringify(hash.digest("hex"))}
self.addEventListener('install',e=>e.waitUntil(caches.open(id).then(cache=>cache.addAll(${JSON.stringify(files)}))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('jawk-')&&k!==id).map(k=>caches.delete(k))))))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope)){
 e.respondWith(caches.open(id).then(async c=>await c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreVary:true})||fetch(e.request)))
 }
})
`,
);
