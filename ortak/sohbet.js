/* Oda sohbeti: yazılı mesaj, hızlı mesajlar, hızlı emojiler. Tüm oyunlarda ortak. */
(function(){
const HIZLI=['Sıra sende!','Hadi biraz çabuk','Bravo!','Çok şanslısın','Bir dakika, geliyorum','İyi oyundu','Tekrar oynayalım mı?','Hile var bu işte','Bu el benim','Eyvah!'];
const EMO=['😂','👏','😱','🔥','🤔','❤️','😎','😡','😭','🙏','👍','🎉'];
const css=`
#sb-btn{position:fixed;right:14px;bottom:16px;z-index:70;width:56px;height:56px;border-radius:50%;border:0;background:linear-gradient(#fffaf0,#efe3c8);color:#1f5446;box-shadow:0 4px 0 #c9b48a,0 10px 22px rgba(0,0,0,.35);display:none;place-items:center;cursor:pointer}
#sb-btn.on{display:grid}html.sb-on body{padding-bottom:84px}#sb-btn svg{width:28px;height:28px}
#sb-btn i{position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;border-radius:11px;background:#8a3242;color:#fff;font:800 12px/22px Outfit,Nunito,sans-serif;font-style:normal;padding:0 5px;display:none}
#sb-btn i.on{display:block}
#sb-peek{position:fixed;right:78px;bottom:24px;z-index:70;max-width:min(260px,70vw);background:#fbf5e9;color:#2a2622;border-radius:16px 16px 4px 16px;padding:8px 12px;font:700 14px/1.3 Outfit,Nunito,sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.3);opacity:0;transform:translateY(8px);transition:.25s;pointer-events:none}
#sb-peek.on{opacity:1;transform:none}#sb-peek b{color:#8a3242}
#sb-pan{position:fixed;right:0;bottom:0;z-index:80;width:min(420px,100vw);height:min(560px,78vh);background:#fbf5e9;color:#2a2622;border-radius:22px 22px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.4);display:flex;flex-direction:column;transform:translateY(105%);transition:transform .28s ease;font-family:Outfit,Nunito,sans-serif}
@media(min-width:700px){#sb-pan{right:16px;bottom:16px;border-radius:22px}}
#sb-pan.on{transform:none}
#sb-pan header{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 8px;font:800 19px Fraunces,Georgia,serif;color:#1f5446}
#sb-pan header button{width:44px;height:44px;border:0;border-radius:50%;background:rgba(0,0,0,.06);font:700 22px/1 Outfit,sans-serif;color:#2a2622;cursor:pointer}
#sb-list{flex:1;overflow-y:auto;padding:6px 12px;display:flex;flex-direction:column;gap:6px}
#sb-list .m{max-width:82%;align-self:flex-start;background:#fff;border-radius:14px 14px 14px 4px;padding:6px 10px;box-shadow:0 1px 3px rgba(0,0,0,.12);font-weight:600;font-size:15px;line-height:1.3;word-wrap:break-word}
#sb-list .m small{display:block;font-weight:800;font-size:11px;color:#8a3242}
#sb-list .m.me{align-self:flex-end;background:#d9ecdf;border-radius:14px 14px 4px 14px}#sb-list .m.me small{color:#1f5446}
#sb-list .m.e{font-size:30px;line-height:1.1;background:transparent;box-shadow:none;padding:0 4px}
#sb-list .bos{margin:auto;text-align:center;color:#8a7f70;font-weight:700;font-size:14px}
#sb-q{display:flex;gap:6px;overflow-x:auto;padding:6px 12px;scrollbar-width:none}#sb-q::-webkit-scrollbar{display:none}
#sb-q button{flex:none;min-height:38px;border:2px solid #d9c9a6;background:#fff;border-radius:999px;padding:4px 12px;font:700 13px Outfit,Nunito,sans-serif;color:#2a2622;cursor:pointer}
#sb-e{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;padding:2px 12px 6px}
#sb-e button{height:44px;border:0;border-radius:12px;background:rgba(0,0,0,.05);font-size:24px;cursor:pointer}
#sb-e button:active,#sb-q button:active{transform:scale(.94)}
#sb-f{display:flex;gap:8px;padding:6px 12px calc(12px + env(safe-area-inset-bottom))}
#sb-f input{flex:1;min-width:0;height:46px;border:2px solid #d9c9a6;border-radius:14px;padding:0 12px;font:600 16px Outfit,Nunito,sans-serif;background:#fff;color:#2a2622}
#sb-f button{height:46px;min-width:60px;border:0;border-radius:14px;background:#1f5446;color:#fff;font:800 15px Outfit,Nunito,sans-serif;cursor:pointer}
.sb-fly{position:fixed;bottom:100px;z-index:75;pointer-events:none;text-align:center;animation:sbfl 2.6s ease-out forwards}
.sb-fly b{display:block;font-size:44px}.sb-fly span{font:800 12px Outfit,sans-serif;background:#fbf5e9;color:#2a2622;border-radius:999px;padding:1px 8px}
@keyframes sbfl{0%{transform:translateY(20px) scale(.6);opacity:0}15%{transform:none;opacity:1}100%{transform:translateY(-220px);opacity:0}}`;
let o=null,code=null,log=[],unread=0,open=false,last=0,peekT=0;
const $=s=>document.getElementById(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=()=>'sohbet_'+location.pathname+'_'+code;
function save(){try{sessionStorage.setItem(key(),JSON.stringify(log.slice(-60)))}catch(e){}}
function load(){try{log=JSON.parse(sessionStorage.getItem(key())||'[]')}catch(e){log=[]}}
function build(){if($('sb-btn'))return;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  document.body.insertAdjacentHTML('beforeend',`<button id="sb-btn" aria-label="Sohbet"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"><path d="M6 7h20a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H14l-6 5v-5H6a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3z"/><circle cx="11" cy="15" r="1.4" fill="currentColor"/><circle cx="16" cy="15" r="1.4" fill="currentColor"/><circle cx="21" cy="15" r="1.4" fill="currentColor"/></svg><i></i></button><div id="sb-peek"></div>
  <div id="sb-pan" role="dialog" aria-label="Sohbet"><header>Sohbet<button id="sb-x" aria-label="Kapat">×</button></header><div id="sb-list"></div>
  <div id="sb-q">${HIZLI.map(t=>`<button>${esc(t)}</button>`).join('')}</div><div id="sb-e">${EMO.map(e=>`<button>${e}</button>`).join('')}</div>
  <form id="sb-f"><input id="sb-in" maxlength="140" placeholder="Mesaj yaz…" autocomplete="off" enterkeyhint="send"><button>Gönder</button></form></div>`);
  $('sb-btn').onclick=()=>toggle(true);$('sb-x').onclick=()=>toggle(false);
  $('sb-q').onclick=e=>{const b=e.target.closest('button');if(b)send({x:b.textContent})};
  $('sb-e').onclick=e=>{const b=e.target.closest('button');if(b)send({e:b.textContent})};
  $('sb-f').onsubmit=e=>{e.preventDefault();const v=$('sb-in').value.trim();if(v&&send({x:v}))$('sb-in').value=''};
}
function toggle(v){open=v;$('sb-pan').classList.toggle('on',v);$('sb-btn').style.visibility=v?'hidden':'';if(v){unread=0;badge();paint();$('sb-peek').classList.remove('on')}}
function badge(){const i=$('sb-btn').querySelector('i');i.textContent=unread>9?'9+':unread;i.classList.toggle('on',unread>0)}
function paint(){const L=$('sb-list');if(!log.length){L.innerHTML='<div class="bos">Henüz mesaj yok. Aşağıdan hızlı mesaj ya da emoji gönderebilirsin.</div>';return}
  const me=o&&o.me().pid;L.innerHTML=log.map(m=>`<div class="m${m.p===me?' me':''}${m.e?' e':''}">${m.p===me?'':`<small>${esc(m.n)}</small>`}${esc(m.e||m.x)}</div>`).join('');L.scrollTop=L.scrollHeight}
function send(d){if(!o||!code)return false;const t=Date.now();if(t-last<500)return false;last=t;o.send(Object.assign({k:'chat'},d));return true}
function fly(e,n){const d=document.createElement('div');d.className='sb-fly';d.style.left=(8+Math.random()*70)+'vw';d.innerHTML=`<b>${e}</b><span>${esc(n)}</span>`;document.body.appendChild(d);setTimeout(()=>d.remove(),2700)}
function recv(m){if(!m||m.k!=='chat')return false;const n=String(m.n||'?').slice(0,16),p=String(m.pid||'');let x=null,e=null;
  if(m.e){e=String(m.e);if(!EMO.includes(e))return true}else{x=String(m.x||'').replace(/\s+/g,' ').trim().slice(0,140);if(!x)return true}
  log.push({n,p,x,e,t:Date.now()});if(log.length>80)log=log.slice(-60);save();const mine=o&&p===o.me().pid;
  if(e)fly(e,n);
  if(open)paint();else if(!mine){unread++;badge();if(x){const pk=$('sb-peek');pk.innerHTML=`<b>${esc(n)}:</b> ${esc(x)}`;pk.classList.add('on');clearTimeout(peekT);peekT=setTimeout(()=>pk.classList.remove('on'),3500)}}
  return true}
function room(c){c=c||null;if(c===code)return;code=c;build();document.documentElement.classList.toggle('sb-on',!!code);if(!code){$('sb-btn').classList.remove('on');toggle(false);return}load();unread=0;badge();$('sb-btn').classList.add('on');if(open)paint()}
window.Sohbet={init(opts){o=opts;if(document.body)build();else document.addEventListener('DOMContentLoaded',build);if(window.Sesli)Sesli.init(opts)},
  recv(m){if(m&&m.k==='v')return window.Sesli?Sesli.recv(m):true;return recv(m)},
  room(c){room(c);if(window.Sesli)Sesli.room(c)},EMO};
/* canlı sesli sohbet: ayrı dosyada, sohbetin olduğu her oyunda otomatik yüklenir */
{const base=(()=>{try{return new URL('.',document.currentScript.src).href}catch(e){return'/ortak/'}})();const sc=document.createElement('script');sc.src=base+'sesli.js?v=1';
  sc.onload=()=>{if(!window.Sesli)return;if(o)Sesli.init(o);if(code)Sesli.room(code)};(document.head||document.documentElement).appendChild(sc)}
})();
