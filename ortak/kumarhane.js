/* Aile Oyun Salonu · kumarhane masaları için ortak parçalar (Blackjack, Rulet)
   Kurpiyer çizimi (SVG), oyun fişleri ve ortak görünüm. Yalnızca oyun fişi kullanılır; gerçek para yoktur. */
(function(){
const css=`
.kasa{position:relative;display:flex;align-items:flex-end;justify-content:center;height:132px;margin:0 0 -18px;z-index:2;pointer-events:none}
.kurp{width:150px;height:140px;filter:drop-shadow(0 8px 10px rgba(0,0,0,.35))}
.kurp .bas{transform-origin:75px 70px;animation:kb 3.2s ease-in-out infinite}
.kurp.konus .bas{animation:kk .35s ease-in-out 4}
.kurp .goz{transform-origin:center;animation:kg 4.5s infinite}
.kurp .kol{transform-origin:40px 108px}.kurp .kol2{transform-origin:110px 108px}
.kurp.dagit .kol2{animation:kd .5s ease-out}
@keyframes kb{50%{transform:translateY(-1.5px) rotate(-1deg)}}
@keyframes kk{50%{transform:translateY(-2px) rotate(2deg)}}
@keyframes kg{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes kd{40%{transform:rotate(-22deg)}}
.balon{position:absolute;left:50%;top:6px;transform:translateX(18px);max-width:min(46vw,230px);background:#fffaf2;color:#2a2622;border-radius:16px 16px 16px 4px;padding:8px 12px;font:800 14px/1.3 Outfit,Nunito,sans-serif;box-shadow:0 5px 0 rgba(0,0,0,.18),0 8px 16px rgba(0,0,0,.25);pointer-events:none}
.balon.pop{animation:bp .4s}@keyframes bp{0%{transform:translateX(18px) scale(.6);opacity:0}60%{transform:translateX(18px) scale(1.06)}}
.balon small{display:block;font-size:10px;letter-spacing:1.5px;color:#8a3242;margin-bottom:2px}
.fis{--fc:#f7efe0;--fk:#2f6aa8;width:34px;height:34px;border-radius:50%;display:inline-grid;place-items:center;flex:none;position:relative;
  background:radial-gradient(circle,var(--fc) 0 52%,transparent 53%),repeating-conic-gradient(var(--fk) 0 15deg,#fffaf2 15deg 30deg);
  box-shadow:0 0 0 2px var(--fk),0 2px 0 rgba(0,0,0,.35),0 3px 6px rgba(0,0,0,.35);font:800 11px/1 Outfit,sans-serif;color:#2a2622}
.fis b{font-size:1.05em;letter-spacing:-.3px}
.fis::after{content:"";position:absolute;inset:6px;border-radius:50%;border:1.5px dashed var(--fk);opacity:.7}
.fis b{position:relative;z-index:1}
.fis.f10{--fk:#2f6aa8}.fis.f25{--fk:#2f8f5a}.fis.f50{--fk:#c8463d}.fis.f100{--fk:#2a2622}.fis.f500{--fk:#7a4fa0}.fis.f1000{--fk:#c9a24a}
.yigin{position:relative;display:inline-block;width:34px}
.yigin .fis{position:absolute;left:0}
.fisler{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.fisler button{border:0;background:none;padding:0;cursor:pointer;border-radius:50%;transition:transform .15s}
.fisler button .fis{width:50px;height:50px;font-size:14px}.fisler button .fis::after{inset:10px}
.fisler button:active{transform:scale(.92)}.fisler button:disabled{opacity:.35;cursor:default}
.kumar-felt{background-image:var(--noise),radial-gradient(ellipse at 50% 20%,#2f8a62 0,#1f6a4a 55%,#134531 100%);background-blend-mode:soft-light,normal}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* özgün kurpiyer çizimi: yelek, papyon, isimlik */
const kurpiyer=`<svg class="kurp" id="kurp" viewBox="0 0 150 140" aria-label="Kurpiyer">
 <g class="govde"><path d="M22 140c2-26 18-40 53-40s51 14 53 40z" fill="#fffaf2"/>
  <path d="M22 140c2-26 18-40 53-40l-14 40zM128 140c-2-26-18-40-53-40l14 40z" fill="#1f2a2a"/>
  <path d="M75 100l-9 40h18z" fill="#fffaf2"/><circle cx="75" cy="120" r="1.8" fill="#2a2622"/><circle cx="75" cy="130" r="1.8" fill="#2a2622"/>
  <path d="M64 101l11 7 11-7-3 9-8-4-8 4z" fill="#b5373a"/><circle cx="75" cy="106" r="3" fill="#8a2a2d"/>
  <rect x="94" y="116" width="22" height="9" rx="2" fill="#c9a24a"/><text x="105" y="123" font-family="Outfit,sans-serif" font-size="5.5" font-weight="800" text-anchor="middle" fill="#2a2622">KURPİYER</text></g>
 <path class="kol" d="M28 128c-6-6-8-14-3-18" stroke="#1f2a2a" stroke-width="12" stroke-linecap="round" fill="none"/>
 <path class="kol2" d="M122 128c6-6 8-14 3-18" stroke="#1f2a2a" stroke-width="12" stroke-linecap="round" fill="none"/>
 <g class="bas"><rect x="67" y="84" width="16" height="16" rx="5" fill="#e4b58f"/>
  <ellipse cx="75" cy="62" rx="25" ry="28" fill="#f0c49d"/>
  <ellipse cx="50" cy="64" rx="4" ry="6" fill="#e4b58f"/><ellipse cx="100" cy="64" rx="4" ry="6" fill="#e4b58f"/>
  <path d="M49 58c-2-22 12-32 27-32 17 0 29 10 26 32-3-10-10-16-20-17-9 6-22 8-33 17z" fill="#3b2a20"/>
  <path d="M60 53q6-3 11 0M80 53q6-3 11 0" stroke="#3b2a20" stroke-width="2.4" stroke-linecap="round" fill="none"/>
  <g class="goz"><ellipse cx="65" cy="61" rx="2.6" ry="3.2" fill="#2a2622"/><ellipse cx="86" cy="61" rx="2.6" ry="3.2" fill="#2a2622"/></g>
  <path d="M75 63l-2 8h4" stroke="#c9946d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <path d="M65 77q10 8 20 0" stroke="#8a3242" stroke-width="2.6" stroke-linecap="round" fill="none"/>
  <path d="M66 74q9-3 18 0" stroke="#3b2a20" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".8"/>
  <ellipse cx="58" cy="71" rx="4" ry="2.4" fill="#e89a8a" opacity=".5"/><ellipse cx="93" cy="71" rx="4" ry="2.4" fill="#e89a8a" opacity=".5"/></g>
</svg>`;
const DEG=[1000,500,100,50,25,10];
function fisHTML(v,extra=''){return`<span class="fis f${v}" ${extra}><b>${v>=1000?v/1000+'B':v}</b></span>`}
/* bir miktarı fiş yığınına çevirir (en fazla 8 fiş görünür) */
function yiginHTML(amt){if(!amt)return'';const fs=[];let a=amt;for(const d of DEG){while(a>=d&&fs.length<8){fs.push(d);a-=d}}
  return`<span class="yigin" style="height:${34+(fs.length-1)*4}px">${fs.reverse().map((d,i)=>`<span class="fis f${d}" style="bottom:${i*4}px"><b>${d>=1000?d/1000+'B':d}</b></span>`).join('')}</span>`}
let sonSoz='';
function konus(el,metin){const k=document.getElementById('kurp');if(!el||!metin||metin===sonSoz)return;sonSoz=metin;el.innerHTML=`<small>KURPİYER</small>${metin.replace(/[<>&]/g,'')}`;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');
  if(k){k.classList.remove('konus');void k.getBoundingClientRect();k.classList.add('konus')}}
function dagit(){const k=document.getElementById('kurp');if(!k)return;k.classList.remove('dagit');void k.getBoundingClientRect();k.classList.add('dagit')}
window.KUMAR={kurpiyer,fisHTML,yiginHTML,konus,dagit,DEG};
})();
