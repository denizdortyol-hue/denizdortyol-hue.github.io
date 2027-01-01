/* Aile Oyun Salonu · ortak ekranlar
   Tüm oyunlar aynı parçaları kullanır:
   - Ekran.paylas(el, {baslik, kod, url})  : oda kodu, QR kod, WhatsApp / Paylaş / Kopyala
   - Ekran.kutla({...})                     : oyun sonu kutlaması (kürsü, bu oyun, genel puan durumu, sonuç kartı)
   - Ekran.tur({...})                       : el / tur sonu özeti (bu elde kazanılan + genel durum)
   - Ekran.kapat()                          : yeni oyun başlayınca kutlamayı kaldırır
   Genel puan durumu iki parçadır: "Bu oda" (aynı odada art arda oynanan oyunlar) ve "Aile Ligi" (bu hafta, tüm oyunlar). */
(function(){
if(window.Ekran)return;
const BASE=(()=>{try{return new URL('.',document.currentScript.src).href}catch(e){return'/ortak/'}})();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLORS=['#d9705a','#4f9a80','#5f86c4','#8f74b8','#d39a3e','#3f9fa8','#c46489','#6c7fd1','#5d9a52','#c27b3c'];
const col=s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return COLORS[h%COLORS.length]};
const av=(n,bot,big)=>`<span class="ek-av${big?' big':''}" style="background:${bot?'#7a7f9e':col(n)}">${bot?'🤖':esc(String(n||'?').charAt(0).toLocaleUpperCase('tr-TR'))}</span>`;
const low=s=>String(s||'').toLocaleLowerCase('tr-TR').trim();
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const muted=()=>{try{return localStorage.getItem('aos_mute')==='1'}catch(e){return false}};
const IK=()=>window.IKON||{};

const CSS=`
.ek-av{flex:none;width:34px;height:34px;border-radius:50%;display:inline-grid;place-items:center;color:#fff;font:800 17px Outfit,Nunito,sans-serif}
.ek-av.big{width:54px;height:54px;font-size:26px;box-shadow:0 0 0 3px #fbf5e9,0 6px 14px rgba(0,0,0,.3)}
/* paylaş kartı */
.ek-pay{text-align:left}
.ek-pay-ust{display:flex;gap:14px;align-items:center}
.ek-pay-kod{flex:1;min-width:0}
.ek-pay-kod small{display:block;font:800 13px Outfit,Nunito,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#6f665a}
.ek-kod{display:block;font:800 clamp(34px,10vw,44px)/1.1 Outfit,Nunito,sans-serif;letter-spacing:6px;color:#8a3242;font-variant-numeric:tabular-nums;padding:2px 0;cursor:pointer;background:none;border:0;text-align:left}
.ek-pay-kod p{margin:4px 0 0;font:700 14px/1.35 Nunito,system-ui,sans-serif;color:#6f665a}
.ek-qr{flex:none;width:112px;height:112px;border-radius:14px;background:#fff;padding:7px;box-shadow:inset 0 0 0 2px #e8dcc6;display:grid;place-items:center}
.ek-qr svg{width:100%;height:100%;display:block}
.ek-pay-btn{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}
.ek-b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 14px;border:0;border-radius:15px;font:800 16px Outfit,Nunito,sans-serif;cursor:pointer;text-decoration:none;color:#2a2622;background:#f2e8d5;box-shadow:0 4px 0 #d4c4a6;transition:transform .12s}
.ek-b:active{transform:translateY(3px);box-shadow:0 1px 0 #d4c4a6}
.ek-b svg{width:22px;height:22px;flex:none}
.ek-b.wa{grid-column:1/-1;background:linear-gradient(#2fbf62,#1f9d4d);color:#fff;box-shadow:0 4px 0 #157238;font-size:18px;min-height:54px}
.ek-b.alt{background:linear-gradient(#e6c36f,#d8b15a);box-shadow:0 4px 0 #9c7a2e}
.ek-b.yesil{background:linear-gradient(rgba(255,255,255,.14),rgba(0,0,0,.06)),#1f5446;color:#fbf5e9;box-shadow:0 4px 0 #123a30}
.ek-b.tek{grid-column:1/-1}
/* kutlama */
#ek-kutla{position:fixed;inset:0;z-index:90;overflow-y:auto;-webkit-overflow-scrolling:touch;background:radial-gradient(ellipse at 50% -10%,rgba(255,226,150,.35),transparent 55%),linear-gradient(170deg,rgba(33,88,74,.97),rgba(23,59,51,.98));display:none;padding:calc(14px + env(safe-area-inset-top)) 14px calc(110px + env(safe-area-inset-bottom));font-family:Nunito,system-ui,sans-serif;color:#2a2622}
#ek-kutla.on{display:block;animation:ekin .35s ease}
@keyframes ekin{from{opacity:0;transform:scale(.98)}}
#ek-kutla .ek-ic{max-width:560px;margin:0 auto}
.ek-ust{display:flex;align-items:center;margin-bottom:4px;padding-right:170px;min-height:44px}
.ek-ust span{color:#fbf5e9;font:800 14px Outfit,sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.8}
.ek-x{min-height:44px;padding:0 14px;border:0;border-radius:999px;background:rgba(251,245,233,.16);color:#fbf5e9;font:800 14px Outfit,sans-serif;cursor:pointer;white-space:nowrap}
.ek-bas{text-align:center;color:#fbf5e9;padding:2px 0 6px}
.ek-kupa{display:inline-block;width:84px;height:84px;filter:drop-shadow(0 10px 18px rgba(0,0,0,.35));animation:ekzip 1.2s ease-in-out 3}
.ek-kupa svg{width:100%;height:100%}
@keyframes ekzip{50%{transform:translateY(-8px) rotate(-5deg) scale(1.06)}}
.ek-bas h2{font:800 clamp(30px,8.5vw,44px)/1.08 Fraunces,Georgia,serif;margin:6px 0 0;color:#fbf5e9;text-shadow:0 3px 0 rgba(0,0,0,.25)}
.ek-bas p{margin:6px auto 0;max-width:28em;font-weight:700;font-size:16px;opacity:.92}
.ek-kursu{display:flex;align-items:flex-end;justify-content:center;gap:10px;margin:16px 0 0}
.ek-kursu>div{width:min(30%,112px);text-align:center;color:#fbf5e9;font-weight:800}
.ek-kursu .ek-ad{margin:6px 0 2px;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ek-kursu .ek-sk{font:800 14px Outfit,sans-serif;opacity:.9;margin-bottom:6px}
.ek-kursu i{display:grid;place-items:start center;padding-top:8px;border-radius:14px 14px 0 0;font:800 32px Outfit,sans-serif;font-style:normal;color:#2a2622;box-shadow:inset 0 -6px 0 rgba(0,0,0,.08)}
.ek-kart{background:#fbf5e9;border-radius:22px;padding:16px;margin-top:14px;box-shadow:0 6px 0 rgba(20,30,20,.18),0 18px 38px rgba(0,0,0,.28)}
.ek-kart h3{font:800 21px/1.1 Fraunces,Georgia,serif;margin:0 0 10px;color:#1f5446;display:flex;align-items:center;justify-content:space-between;gap:8px}
.ek-kart h3 small{font:800 13px Outfit,sans-serif;color:#6f665a}
.ek-sira{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.ek-sira li{display:flex;align-items:center;gap:10px;background:#fffdf8;border-radius:13px;padding:7px 10px;font-weight:800}
.ek-sira li.me{box-shadow:inset 0 0 0 3px #d8b15a}
.ek-sira li .no{width:26px;text-align:center;font:800 17px Outfit,sans-serif;color:#6f665a}
.ek-sira li .nm{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ek-sira li .sc{font:800 19px Outfit,sans-serif;color:#1f5446;font-variant-numeric:tabular-nums;white-space:nowrap}
.ek-sira li .gn{font:800 14px Outfit,sans-serif;color:#3f8a6a;white-space:nowrap}
.ek-sira li .gn.neg{color:#b5434f}
.ek-sira li .ek-k{font-size:13px;font-weight:800;color:#6f665a;white-space:nowrap}
.ek-sekme{display:flex;gap:6px;margin:-2px 0 10px;background:#f2e8d5;border-radius:14px;padding:4px}
.ek-sekme button{flex:1;min-height:42px;border:0;border-radius:11px;background:none;font:800 15px Outfit,sans-serif;color:#6f665a;cursor:pointer}
.ek-sekme button.on{background:#fff;color:#1f5446;box-shadow:0 2px 6px rgba(0,0,0,.12)}
.ek-not{margin:10px 0 0;font:700 13px/1.4 Nunito,system-ui,sans-serif;color:#6f665a}
.ek-dug{display:grid;gap:10px;margin-top:16px}
.ek-dug .ek-b{min-height:54px;font-size:18px}
.ek-bekle{text-align:center;color:#fbf5e9;font-weight:800;margin:4px 0 0}
#ek-ac,#ek-tac{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));z-index:66;display:none;min-height:48px;padding:0 18px;border:0;border-radius:999px;background:linear-gradient(#e6c36f,#d8b15a);color:#2a2622;font:800 16px Outfit,sans-serif;box-shadow:0 4px 0 #9c7a2e,0 10px 24px rgba(0,0,0,.35);cursor:pointer}
#ek-ac.on,#ek-tac.on{display:block}
#ek-konf{position:fixed;inset:0;pointer-events:none;z-index:95}
/* tur özeti */
#ek-tur{position:fixed;inset:0;z-index:88;background:rgba(12,30,25,.78);display:none;align-items:flex-start;justify-content:center;padding:calc(62px + env(safe-area-inset-top)) 14px calc(100px + env(safe-area-inset-bottom));overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:Nunito,system-ui,sans-serif;color:#2a2622}
#ek-tur.on{display:flex;animation:ekin .3s ease}
#ek-tur .ek-ic{width:min(100%,560px);margin:auto 0}
#ek-tur .ek-tb{text-align:center;color:#fbf5e9;margin-bottom:4px}
#ek-tur .ek-tb small{display:block;font:800 13px Outfit,sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.8}
#ek-tur .ek-tb h2{font:800 30px/1.1 Fraunces,Georgia,serif;margin:4px 0 0;color:#fbf5e9}
#ek-tur .ek-tb p{margin:6px 0 0;font-weight:700;opacity:.92}
html.ek-acik #sb-btn,html.ek-acik #sb-peek,html.ek-acik #sv-btn,html.ek-acik #sv-peek,html.ek-acik #mute,html.ek-acik #bigtxt,html.ek-acik #fsbtn,html.ek-acik #toasts,html.ek-acik #conn{z-index:97!important}html.ek-acik #sb-pan,html.ek-acik #sv-pan{z-index:98!important}
@media (prefers-reduced-motion:reduce){#ek-kutla,#ek-tur,.ek-kupa{animation:none!important}}
`;
function css(){if(document.getElementById('ek-css'))return;const s=document.createElement('style');s.id='ek-css';s.textContent=CSS;document.head.appendChild(s)}

/* ---------- küçük yardımcılar ---------- */
let toastFn=null;
function toast(t){if(toastFn)return toastFn(t);if(window.Oda&&Oda.toast&&document.getElementById('toasts'))return Oda.toast(t);
  const d=document.createElement('div');d.textContent=t;d.style.cssText='position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:120;background:#2a2622;color:#fff;font:800 15px Outfit,Nunito,sans-serif;padding:10px 16px;border-radius:14px;box-shadow:0 6px 18px rgba(0,0,0,.3)';document.body.appendChild(d);setTimeout(()=>d.remove(),2800)}
async function kopyala(t,msg){try{await navigator.clipboard.writeText(t);toast(msg||'Kopyalandı')}catch(e){prompt('Kopyala:',t)}}
const SVG={
 wa:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>',
 pay:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
 kop:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
 kart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>'
};

/* ---------- QR kod (ortak/qr.js gerektiğinde yüklenir) ---------- */
let qrYuk=null;
function qrLib(){if(window.qrcode)return Promise.resolve();if(!qrYuk)qrYuk=new Promise((res,rej)=>{const s=document.createElement('script');s.src=BASE+'qr.js?v=1';s.onload=res;s.onerror=rej;document.head.appendChild(s)});return qrYuk}
function qrSVG(text){const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount();let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c} ${r}h1v1h-1z`;
  return`<svg viewBox="-2 -2 ${n+4} ${n+4}" shape-rendering="crispEdges" role="img" aria-label="Odaya giriş QR kodu"><rect x="-2" y="-2" width="${n+4}" height="${n+4}" fill="#fff"/><path d="${d}" fill="#1c2a25"/></svg>`}

/* ---------- 1. paylaş kartı ---------- */
function paylas(el,o){css();if(!el)return;const key=o.kod+'|'+o.url;if(el.dataset.ek===key)return;el.dataset.ek=key;
  const metin=`${o.baslik} oynuyoruz! Gel, sen de katıl 🎲\nOda kodu: ${o.kod}`;const sh=!!navigator.share;
  el.innerHTML=`<div class="ek-pay"><div class="ek-pay-ust"><div class="ek-pay-kod"><small>Oda kodu</small><button class="ek-kod" type="button" title="Kodu kopyala">${esc(o.kod)}</button>
    <p>Linki aile grubuna gönder ya da yanındakiler kamerayla QR kodu okutsun.</p></div><div class="ek-qr" aria-hidden="false"></div></div>
    <div class="ek-pay-btn"><a class="ek-b wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(metin+'\n'+o.url)}">${SVG.wa}WhatsApp'tan gönder</a>
    ${sh?`<button class="ek-b" type="button" data-k="pay">${SVG.pay}Paylaş</button>`:''}<button class="ek-b${sh?'':' tek'}" type="button" data-k="kop">${SVG.kop}Linki kopyala</button></div></div>`;
  el.querySelector('.ek-kod').onclick=()=>kopyala(o.kod,'Oda kodu kopyalandı');
  el.querySelector('[data-k="kop"]').onclick=()=>kopyala(o.url,'Link kopyalandı');
  const p=el.querySelector('[data-k="pay"]');if(p)p.onclick=async()=>{try{await navigator.share({title:o.baslik,text:metin,url:o.url})}catch(e){if(e&&e.name!=='AbortError')kopyala(o.url,'Link kopyalandı')}};
  const q=el.querySelector('.ek-qr');qrLib().then(()=>{if(el.dataset.ek===key)q.innerHTML=qrSVG(o.url)}).catch(()=>{q.style.display='none'})}

/* ---------- genel puan durumu ---------- */
/* oda kaydı: aynı odada oynanan oyunlar (bilgisayar oyuncular dahil) bu cihazda tutulur */
const OK='aos_oda';
function odaKaydet(kod,gameId,rank,wins){if(!kod||!gameId||!rank||!rank.length)return;const a=LS.get(OK,{})||{};const now=Date.now();
  for(const k in a)if(!a[k]||now-(a[k].t||0)>3*864e5)delete a[k];
  const o=a[kod]||(a[kod]={t:now,g:[]});if(o.g.some(x=>x.i===gameId))return;o.t=now;o.g.push({i:gameId,r:rank.map(p=>[String(p.nick||'?').slice(0,16),Number(p.score)||0,p.bot?1:0]),w:wins?rank.filter(p=>wins.includes(p.pid)).map(p=>String(p.nick||'?').slice(0,16)):undefined});o.g=o.g.slice(-40);LS.set(OK,a)}
function kazananlar(r){if(!r.length)return[];if(r.length===1)return[r[0][0]];const max=Math.max(...r.map(x=>x[1]));if(r.every(x=>x[1]===max))return[];return r.filter(x=>x[1]===max).map(x=>x[0])}
function odaTablo(kod){const o=(LS.get(OK,{})||{})[kod];if(!o)return{n:0,rows:[]};const m={};
  for(const g of o.g){const w=(g.w||kazananlar(g.r)).map(low);for(const[n,s,b]of g.r){const k=low(n),x=m[k]||(m[k]={n,b,w:0,g:0,pt:0});x.g++;if(w.includes(k)){x.w++;x.pt+=3}else x.pt+=1}}
  return{n:o.g.length,rows:Object.values(m).sort((a,b)=>b.w-a.w||b.pt-a.pt||a.n.localeCompare(b.n,'tr'))}}
function genelHTML(kod,meNick,sekme){const t=odaTablo(kod),me=low(meNick);
  const L=window.Salon?Salon.table(Salon.weekStart()):[];
  const oda=t.rows.length?`<ul class="ek-sira">${t.rows.map((x,i)=>`<li class="${low(x.n)===me?'me':''}"><span class="no">${i+1}</span>${av(x.n,x.b)}<span class="nm">${esc(x.n)}</span><span class="ek-k">${x.g} oyun</span><span class="sc">${x.w} 🏆</span></li>`).join('')}</ul><p class="ek-not">Bu odada oynanan ${t.n} oyun. Sıralama galibiyete göre; eşitlikte kazanan 3, katılan 1 puan alır.</p>`:'<p class="ek-not">Bu odada henüz biten oyun yok.</p>';
  const lig=L.length?`<ul class="ek-sira">${L.slice(0,10).map((x,i)=>`<li class="${low(x.n)===me?'me':''}"><span class="no">${['🥇','🥈','🥉'][i]||i+1}</span>${av(x.n)}<span class="nm">${esc(x.n)}</span><span class="ek-k">${x.w} galibiyet</span><span class="sc">${x.pt}</span></li>`).join('')}</ul><p class="ek-not">Bu haftanın tüm oyunları: kazanan 3, katılan 1 puan. Tablonun tamamı Oyun Salonu ana sayfasında.</p>`:'<p class="ek-not">Bu hafta Aile Ligi\'ne yazılan oyun yok. En az iki kişiyle oynanan oyunlar lige yazılır.</p>';
  return`<div class="ek-kart" data-genel><h3>Genel puan durumu</h3><div class="ek-sekme" role="tablist"><button type="button" data-s="oda" class="${sekme!=='lig'?'on':''}">Bu oda</button><button type="button" data-s="lig" class="${sekme==='lig'?'on':''}">Aile Ligi · bu hafta</button></div>
    <div data-p="oda" style="${sekme==='lig'?'display:none':''}">${oda}</div><div data-p="lig" style="${sekme!=='lig'?'display:none':''}">${lig}</div></div>`}
function sekmeBagla(root){root.querySelectorAll('[data-genel] .ek-sekme button').forEach(b=>b.onclick=()=>{const k=b.closest('[data-genel]');k.querySelectorAll('.ek-sekme button').forEach(x=>x.classList.toggle('on',x===b));k.querySelectorAll('[data-p]').forEach(p=>p.style.display=p.dataset.p===b.dataset.s?'':'none');LS.set('aos_ek_sekme',b.dataset.s)})}

/* ---------- ses ve konfeti ---------- */
/* ortak ses motoru: tek AudioContext; telefon durdurursa (kilit, bildirim, uygulama değişimi) ilk fırsatta yeniden açılır */
window.AOS_AC=window.AOS_AC||(function(){let C=null;const K=window.AudioContext||window.webkitAudioContext;
  function ac(){if(!K)return null;try{if(!C||C.state==='closed')C=new K();if(C.state!=='running')C.resume().catch(()=>{})}catch(e){}return C}
  const wake=()=>{if(C&&C.state!=='running'){try{C.resume().catch(()=>{})}catch(e){}}};
  ['pointerdown','touchend','keydown','click'].forEach(e=>document.addEventListener(e,()=>ac(),true));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});window.addEventListener('pageshow',wake);window.addEventListener('focus',wake);
  setInterval(()=>{if(!document.hidden)wake()},4000);
  return ac})();
let AC=null;
function ton(f,t0,d,v,type){try{AC=(window.AOS_AC&&AOS_AC())||AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+t0;o.type=type||'triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.05)}catch(e){}}
function fanfar(){if(muted())return;[[523,0],[659,.14],[784,.28],[1047,.42]].forEach(([f,t])=>ton(f,t,.3,.11));[[784,.72],[1047,.72],[1319,.72]].forEach(([f,t])=>ton(f,t,1.1,.07));ton(392,.72,1.1,.06,'sine')}
function konfeti(sure){const cv=document.getElementById('ek-konf')||(()=>{const c=document.createElement('canvas');c.id='ek-konf';document.body.appendChild(c);return c})();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const c=cv.getContext('2d');cv.width=innerWidth;cv.height=innerHeight;
  const C=['#f2c66d','#fffaf2','#4fa37f','#7fb3e0','#e5989b','#d8b15a'];const ps=Array.from({length:170},()=>({x:Math.random()*cv.width,y:-20-Math.random()*cv.height*.7,vx:(Math.random()-.5)*2.2,vy:2+Math.random()*3.2,r:Math.random()*6,s:6+Math.random()*7,c:C[Math.floor(Math.random()*C.length)]}));
  let t=0;const T=sure||300;(function f(){t++;c.clearRect(0,0,cv.width,cv.height);for(const p of ps){p.x+=p.vx;p.y+=p.vy;p.r+=.1;if(p.y>cv.height+20&&t<T-120){p.y=-20;p.x=Math.random()*cv.width}c.save();c.translate(p.x,p.y);c.rotate(p.r);c.fillStyle=p.c;c.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);c.restore()}if(t<T)requestAnimationFrame(f);else c.clearRect(0,0,cv.width,cv.height)})()}

/* ---------- sonuç kartı (paylaşılabilir görsel) ---------- */
function kartCiz(o){const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
  const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#21584a');g.addColorStop(1,'#173b33');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.fillStyle='rgba(255,255,255,.05)';for(let i=-H;i<W;i+=80){c.beginPath();c.moveTo(i,0);c.lineTo(i+40,0);c.lineTo(i+40+H,H);c.lineTo(i+H,H);c.fill()}
  const F=(w,s,serif)=>`${w} ${s}px ${serif?"Fraunces, Georgia, serif":"Outfit, Nunito, sans-serif"}`;const rr=(x,y,w,h,r)=>{c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fill()};
  c.textAlign='center';c.fillStyle='#d8b15a';c.font=F(800,34);c.fillText('AİLE OYUN SALONU',W/2,96);
  c.fillStyle='#fbf5e9';c.font=F(800,92,1);c.fillText(o.oyun,W/2,196);
  c.globalAlpha=.85;c.font=F(700,36);c.fillText(new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'}),W/2,252);c.globalAlpha=1;
  c.font=F(800,54,1);c.fillText(o.baslik.slice(0,32),W/2,340);
  const R=o.rank,top=[R[1],R[0],R[2]],hs=[230,320,170],cols=['#d9dde6','#f2c66d','#e2b48b'],nums=['2','1','3'];
  top.forEach((p,i)=>{if(!p)return;const x=W/2+(i-1)*290,base=800,h=hs[i];c.fillStyle=cols[i];rr(x-120,base-h,240,h,[28,28,0,0]);
    c.fillStyle='#2a2622';c.font=F(800,90);c.fillText(nums[i],x,base-h+100);c.fillStyle='#fbf5e9';c.font=F(800,44);c.fillText(String(p.nick).slice(0,11),x,base-h-64);c.font=F(700,34);const s=o.fmt(p);if(s)c.fillText(s,x,base-h-20)});
  c.fillStyle='#fbf5e9';rr(80,840,W-160,430,36);c.textAlign='left';
  R.slice(0,7).forEach((p,i)=>{const y=908+i*56;c.fillStyle='#6f665a';c.font=F(800,36);c.fillText((i+1)+'.',120,y);c.fillStyle='#2a2622';c.fillText(String(p.nick).slice(0,18),180,y);c.textAlign='right';c.fillStyle='#1f5446';c.fillText(o.fmt(p)||'',W-120,y);c.textAlign='left'});
  c.textAlign='center';c.fillStyle='#fbf5e9';c.globalAlpha=.85;c.font=F(700,32);c.fillText('denizdortyol-hue.github.io',W/2,1316);return cv}
async function kartPaylas(o){const cv=kartCiz(o),txt=`${o.oyun} · ${o.baslik} 🏆\n`+o.rank.map((p,i)=>`${i+1}. ${p.nick}${o.fmt(p)?' — '+o.fmt(p):''}`).join('\n');
  try{const blob=await new Promise(r=>cv.toBlob(r,'image/png'));const ad=o.oyun.toLocaleLowerCase('tr-TR').replace(/[^a-z0-9ğüşıöç]+/g,'-')+'-sonuc.png';const file=new File([blob],ad,{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:txt});return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=ad;document.body.appendChild(a);a.click();a.remove();toast('Sonuç kartı indirildi. WhatsApp\'tan paylaşabilirsin.')}
  catch(e){if(e&&e.name==='AbortError')return;location.href='https://wa.me/?text='+encodeURIComponent(txt)}}

function durum(){const a=document.getElementById('ek-kutla'),b=document.getElementById('ek-tur');document.documentElement.classList.toggle('ek-acik',!!((a&&a.classList.contains('on'))||(b&&b.classList.contains('on'))))}
/* ---------- 2. oyun sonu kutlaması ---------- */
let K=null;   /* {gameId, o} */
function kutla(o){css();if(!o||!o.rank||!o.rank.length)return;const fmt=o.fmt||(p=>`${p.score??0} puan`);o.fmt=fmt;
  const ilk=!K||K.gameId!==o.gameId;if(ilk&&o.kod&&o.gameId)odaKaydet(o.kod,o.gameId,o.rank,o.kazanan);
  const R=o.rank,me=o.mePid,meP=R.find(p=>p.pid===me);
  const w=o.kazanan||kazananlar(R.map(p=>[p.pid,Number(p.score)||0])),wn=R.filter(p=>w.includes(p.pid));
  const baslik=o.baslik||(!wn.length?'Berabere!':wn.some(p=>p.pid===me)?(wn.length>1?'Kazandınız!':'Kazandın!'):wn.length>1?`${wn.map(p=>p.nick).join(' ve ')} kazandı!`:`${wn[0].nick} kazandı!`);
  const alt=o.alt!=null?o.alt:!wn.length?'Puanlar eşit, kazanan yok.':meP&&!wn.some(p=>p.pid===me)&&R.length>1?`Sen ${R.indexOf(meP)+1}. oldun. Bir dahakine!`:'';
  let root=document.getElementById('ek-kutla');if(!root){root=document.createElement('div');root.id='ek-kutla';root.setAttribute('role','dialog');root.setAttribute('aria-label','Oyun sonucu');document.body.appendChild(root)}
  let ac=document.getElementById('ek-ac');if(!ac){ac=document.createElement('button');ac.id='ek-ac';ac.type='button';ac.textContent='🏆 Sonuçları göster';ac.onclick=()=>{root.classList.add('on');ac.classList.remove('on');durum()};document.body.appendChild(ac)}
  const sk=root.scrollTop;const top=R.slice(0,3),order=R.length>1?[top[1],top[0],top[2]]:[top[0]],Hh=R.length>1?[92,132,66]:[132],C=R.length>1?['#d9dde6','#f2c66d','#e2b48b']:['#f2c66d'],N=R.length>1?[2,1,3]:[1];
  root.innerHTML=`<div class="ek-ic"><div class="ek-ust"><span>${esc(o.oyun)}</span></div>
   <div class="ek-bas"><div class="ek-kupa">${IK().kupa||'🏆'}</div><h2>${esc(baslik)}</h2>${alt?`<p>${esc(alt)}</p>`:''}</div>
   <div class="ek-kursu">${order.map((p,i)=>p?`<div>${av(p.nick,p.bot,1)}<div class="ek-ad">${esc(p.nick)}</div><div class="ek-sk">${esc(fmt(p))}</div><i style="height:${Hh[i]}px;background:${C[i]}">${N[i]}</i></div>`:'').join('')}</div>
   <div class="ek-kart"><h3>Bu oyun${o.birim?`<small>${esc(o.birim)}</small>`:''}</h3><ul class="ek-sira">${R.map((p,i)=>`<li class="${p.pid===me?'me':''}"><span class="no">${['🥇','🥈','🥉'][i]||i+1}</span>${av(p.nick,p.bot)}<span class="nm">${esc(p.nick)}${p.pid===me?' (sen)':''}</span><span class="sc">${esc(fmt(p))}</span></li>`).join('')}</ul>${o.not?`<p class="ek-not">${esc(o.not)}</p>`:''}</div>
   ${o.ekHTML?`<div class="ek-kart">${o.ekHTML}</div>`:''}
   ${genelHTML(o.kod,meP?meP.nick:o.meNick,LS.get('aos_ek_sekme','oda'))}
   <div class="ek-dug">${o.host?`<button class="ek-b alt" type="button" data-k="again">${esc(o.againText||'Tekrar oyna')}</button>`:`<p class="ek-bekle">${esc(o.bekleText||'Oda sahibi yeni oyunu başlatabilir.')}</p>`}
    <button class="ek-b yesil" type="button" data-k="kart">${SVG.kart}Sonuç kartını paylaş</button>
    <div class="ek-pay-btn" style="margin-top:0"><button class="ek-b${o.onLeave?'':' tek'}" type="button" data-k="gizle">Masaya bak</button>${o.onLeave?`<button class="ek-b" type="button" data-k="leave">${o.host?'Odayı kapat':'Odadan ayrıl'}</button>`:''}</div></div></div>`;
  sekmeBagla(root);
  root.querySelector('[data-k="gizle"]').onclick=()=>{root.classList.remove('on');ac.classList.add('on');durum()};
  const a=root.querySelector('[data-k="again"]');if(a)a.onclick=()=>{a.disabled=true;o.onAgain&&o.onAgain()};
  const l=root.querySelector('[data-k="leave"]');if(l)l.onclick=()=>o.onLeave();
  root.querySelector('[data-k="kart"]').onclick=()=>kartPaylas({oyun:o.oyun,baslik,rank:R,fmt});
  if(ilk){K={gameId:o.gameId};turKapat();const go=()=>{root.classList.add('on');ac.classList.remove('on');root.scrollTop=0;durum();konfeti();fanfar();if(navigator.vibrate)navigator.vibrate([80,60,160])};if(o.gecikme)setTimeout(()=>{if(K&&K.gameId===o.gameId)go()},o.gecikme);else go()}
  else root.scrollTop=sk}
function kapat(){K=null;const r=document.getElementById('ek-kutla');if(r){r.classList.remove('on');r.innerHTML=''}const a=document.getElementById('ek-ac');if(a)a.classList.remove('on');durum()}

/* ---------- 3. el / tur sonu özeti ---------- */
let TK=null;
/* o: {ust:'2. el bitti', baslik, alt, ekHTML, rank:[{pid,nick,bot,score}] (genel durum), gains:{pid:+n}, fmt, mePid, buton:{text,onClick}|null, bekleText, gecikme, key} */
function tur(o){css();let root=document.getElementById('ek-tur');if(!root){root=document.createElement('div');root.id='ek-tur';root.setAttribute('role','dialog');document.body.appendChild(root)}
  const fmt=o.fmt||(p=>String(p.score??0)),me=o.mePid,g=o.gains||{},B=!o.buton?[]:Array.isArray(o.buton)?o.buton:[o.buton];const yeni=TK!==o.key;TK=o.key;const sk=root.scrollTop;
  let ac=document.getElementById('ek-tac');if(!ac){ac=document.createElement('button');ac.id='ek-tac';ac.type='button';ac.textContent='📋 Özeti göster';ac.onclick=()=>{root.classList.add('on');ac.classList.remove('on');durum()};document.body.appendChild(ac)}
  root.innerHTML=`<div class="ek-ic"><div class="ek-tb">${o.ust?`<small>${esc(o.ust)}</small>`:''}<h2>${esc(o.baslik||'')}</h2>${o.alt?`<p>${esc(o.alt)}</p>`:''}</div>
   ${o.ekHTML?`<div class="ek-kart">${o.ekHTML}</div>`:''}
   ${o.rank&&o.rank.length?`<div class="ek-kart"><h3>${esc(o.genelBaslik||'Genel durum')}${o.birim?`<small>${esc(o.birim)}</small>`:''}</h3><ul class="ek-sira">${o.rank.map((p,i)=>{const d=g[p.pid];return`<li class="${p.pid===me?'me':''}"><span class="no">${i+1}</span>${av(p.nick,p.bot)}<span class="nm">${esc(p.nick)}${p.pid===me?' (sen)':''}</span>${d?`<span class="gn${d<0?' neg':''}">${d>0?'+':''}${esc(d)}</span>`:''}<span class="sc">${esc(fmt(p))}</span></li>`}).join('')}</ul>${o.not?`<p class="ek-not">${esc(o.not)}</p>`:''}</div>`:''}
   <div class="ek-dug">${B.length?B.map((x,i)=>`<button class="ek-b ${i?'':'alt'}" type="button" data-i="${i}">${esc(x.text)}</button>`).join(''):`<p class="ek-bekle">${esc(o.bekleText||'Oda sahibi devam ettirecek…')}</p>`}<button class="ek-b" type="button" data-k="gizle">Masaya bak</button></div></div>`;
  root.querySelector('[data-k="gizle"]').onclick=()=>{root.classList.remove('on');ac.classList.add('on');durum()};
  root.querySelectorAll('.ek-dug [data-i]').forEach(b=>b.onclick=()=>{const x=B[+b.dataset.i];if(x.confirm&&!confirm(x.confirm))return;b.disabled=true;x.onClick()});
  if(yeni){ac.classList.remove('on');const go=()=>{if(TK!==o.key)return;root.classList.add('on');root.scrollTop=0;durum()};if(o.gecikme)setTimeout(go,o.gecikme);else go()}else root.scrollTop=sk}
function turKapat(){TK=null;const r=document.getElementById('ek-tur');if(r)r.classList.remove('on');const a=document.getElementById('ek-tac');if(a)a.classList.remove('on');durum()}

window.Ekran={paylas,kutla,kapat,tur,turKapat,konfeti,fanfar,odaTablo,genelHTML,kartPaylas,av,esc,setToast:f=>{toastFn=f}};
})();
