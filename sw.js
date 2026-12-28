/* Aile Oyun Salonu · çevrimdışı destek
   Önce hep internetteki güncel dosya denenir; ulaşılamazsa son kaydedilen kopya açılır. Böylece güncellemeler gecikmez. */
const CACHE='salon-v1';
const CORE=['/','/manifest.webmanifest','/ortak/salon.js','/ortak/ikon.js','/ortak/mqtt.min.js','/dovus/','/dovus/oyun.js?v=10'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('salon-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin!==location.origin||u.pathname.startsWith('/avrupa-oyunlari')||r.headers.has('range'))return;
  e.respondWith((async()=>{const c=await caches.open(CACHE),nav=r.mode==='navigate';
    /* davet linkindeki ?oda=... sayfanın kendisini değiştirmez; tek kopya yeter */
    const key=nav?u.origin+u.pathname:r;
    const net=fetch(r).then(x=>{if(x.ok&&x.type==='basic')c.put(key,x.clone()).catch(()=>{});return x});net.catch(()=>{});
    const old=await c.match(key);if(!old)return net;
    /* kopya varsa zayıf internette en çok 5 sn bekle */
    return Promise.race([net.catch(()=>old),new Promise(res=>setTimeout(()=>res(old),5000))])})())});
