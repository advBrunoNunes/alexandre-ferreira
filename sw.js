const C="ficha-v27",F=["./","index.html","pdf.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","guia.html","anamnese.html"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith("ficha-")).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==self.location.origin)return;
const rede=fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{}))}return r});
e.waitUntil(rede.catch(()=>{}));
const copia=()=>caches.match(e.request).then(r=>r||(e.request.mode==="navigate"?caches.match("index.html"):undefined));
const limite=new Promise(ok=>setTimeout(ok,3000)).then(copia).then(r=>r||rede);
e.respondWith(Promise.race([rede.then(r=>r.ok?r:copia().then(c=>c||r)),limite]).catch(()=>copia().then(r=>r||Response.error())))});
