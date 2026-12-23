/* Aile Oyun Salonu · tam ekran düğmesi
   Her oyun sayfasına bir "tam ekran" düğmesi ekler. Tam ekran seçildiyse başka bir oyuna geçince
   ekrana ilk dokunuşta yeniden tam ekran olur. iPhone Safari tam ekranı desteklemediği için orada
   düğme, siteyi ana ekrana eklemeyi anlatır (ana ekrandan açılınca adres çubuğu olmadan açılır). */
(function(){
if(window.__tamEkran)return;window.__tamEkran=true;
const d=document,el=d.documentElement;
const canFS=!!(el.requestFullscreen||el.webkitRequestFullscreen);
const isFS=()=>!!(d.fullscreenElement||d.webkitFullscreenElement);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const LS={get(){try{return localStorage.getItem('aos_fs')==='1'}catch(e){return false}},set(v){try{localStorage.setItem('aos_fs',v?'1':'0')}catch(e){}}};
const ICO_ON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
const ICO_OFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
function enter(){const f=el.requestFullscreen||el.webkitRequestFullscreen;if(!f)return;try{const r=f.call(el,{navigationUI:'hide'});if(r&&r.catch)r.catch(()=>{})}catch(e){}}
function exit(){const f=d.exitFullscreen||d.webkitExitFullscreen;if(f)try{const r=f.call(d);if(r&&r.catch)r.catch(()=>{})}catch(e){}}
function hint(){let o=d.getElementById('fs-hint');if(o){o.remove();return}
  o=d.createElement('div');o.id='fs-hint';o.setAttribute('role','dialog');
  o.innerHTML='<b>iPhone\'da tam ekran</b>Safari\'de alttaki <span>Paylaş</span> düğmesine bas, <span>Ana Ekrana Ekle</span>yi seç. Oyun Salonu\'nu ana ekrandaki simgeden açınca adres çubuğu olmadan, tam ekran açılır.<button type="button">Tamam</button>';
  o.querySelector('button').onclick=()=>o.remove();d.body.appendChild(o)}
function boot(){
  if(standalone&&!canFS)return; /* ana ekrandan açılmış iPhone: zaten tam ekran */
  const st=d.createElement('style');
  st.textContent=`#fsbtn{position:fixed;top:calc(10px + env(safe-area-inset-top));right:var(--fs-right,112px);z-index:30;width:44px;height:44px;border-radius:14px;background:var(--cream,#fbf5e9);color:var(--ink,#2a2622);display:grid;place-items:center;box-shadow:0 4px 0 rgba(0,0,0,.28);border:0;cursor:pointer;padding:0}
#fsbtn svg{width:22px;height:22px}#fsbtn:active{transform:translateY(2px);box-shadow:0 2px 0 rgba(0,0,0,.28)}
#fs-hint{position:fixed;left:12px;right:12px;top:calc(64px + env(safe-area-inset-top));z-index:60;background:#fffaf0;color:#2a2622;border-radius:18px;padding:16px 16px 12px;box-shadow:0 12px 30px rgba(0,0,0,.35);font:700 16px/1.45 Nunito,Outfit,sans-serif;max-width:420px;margin:0 auto}
#fs-hint b{display:block;font-size:18px;margin-bottom:4px}#fs-hint span{background:#f2c66d;border-radius:6px;padding:0 5px}
#fs-hint button{display:block;margin:10px 0 0 auto;min-height:40px;padding:0 18px;border-radius:12px;border:0;background:#2a2622;color:#fff;font:800 16px Outfit,sans-serif}
.gtop{padding-right:max(158px,var(--fs-pad,0px))!important}
.hostpin{max-width:calc(100% - 152px)!important}
/* dövüş oyununda maç sırasında can çubuklarının üstüne binmesin: menü ve duraklatma ekranında görünür */
body:has(#stage):not(:has(.scr.on)) #fsbtn{display:none}`;
  d.head.appendChild(st);
  const b=d.createElement('button');b.id='fsbtn';b.type='button';
  const paint=()=>{const on=isFS();b.innerHTML=on?ICO_OFF:ICO_ON;b.setAttribute('aria-label',on?'Tam ekrandan çık':'Tam ekran');b.title=on?'Tam ekrandan çık':'Tam ekran'};
  paint();
  b.addEventListener('click',e=>{e.stopPropagation();if(!canFS){hint();return}if(isFS()){LS.set(false);exit()}else{LS.set(true);enter()}});
  const place=()=>{const r=d.getElementById('mute')?'112px':d.getElementById('mute27')?'62px':'12px';b.style.setProperty('--fs-right',r)};place();
  d.body.appendChild(b);
  const onch=()=>{paint();if(!isFS()&&canFS)LS.set(false)};
  d.addEventListener('fullscreenchange',onch);d.addEventListener('webkitfullscreenchange',onch);
  /* başka oyuna geçince: ilk dokunuşta tam ekrana dön */
  if(canFS&&LS.get()&&!isFS()){const again=e=>{if(e.target&&e.target.closest&&e.target.closest('#fsbtn'))return;d.removeEventListener('pointerup',again,true);if(LS.get()&&!isFS())enter()};d.addEventListener('pointerup',again,true)}
  /* sonradan eklenen ses düğmesine göre konumu ayarla */
  setTimeout(place,800);setTimeout(place,2500);
}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',boot);else boot();
})();
