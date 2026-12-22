const CACHE='spinlab-v6-20261223';
const ASSETS=['./','./index.html','./styles.css','./vendor/three.min.js','./vendor/three.module.js','./vendor/GLTFLoader.js','./vendor/BufferGeometryUtils.js','./vendor/mannequin.glb','./vendor/desk-break.LICENSE.txt','./references.js','./recognition.js','./mechanics.js','./opponent.js','./scene.js','./app.js','./physics.js','./training.js','./manifest.json','./icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('spinlab-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)));}return r;}).catch(async()=>{const cached=await caches.match(e.request);return cached||(e.request.mode==='navigate'?await caches.match('./index.html'):Response.error());}));});
