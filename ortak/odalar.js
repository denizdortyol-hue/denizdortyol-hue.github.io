/* Ana sayfa · açık odalar: oyun sunucusundaki odaları gösterir, tek dokunuşla katılınır. Açık oda yoksa bölüm gizlidir. */
(function(){
const q=new URLSearchParams(location.search).get('sunucu'),yerel=q&&/^wss?:\/\/(localhost|127\.0\.0\.1)/.test(q);
const S=(yerel?q:String(window.ODA_SUNUCU||'')).replace(/^ws/,'http').replace(/\/$/,'');if(!S)return;
const OYUN={isim:['İsim Şehir','isim-sehir/'],cark:['Çarkıfelek','carkifelek/'],bq:['Bilgi Yarışması','bilgi/'],kelime:['Kelime Avı','kelime/'],zincir:['Kelime Zinciri','zincir/'],pisti:['Pişti','pisti/'],sonkart:['Son Kart','sonkart/'],blackjack:['Blackjack','blackjack/'],rulet:['Rulet','rulet/'],okey:['Okey','okey/'],okey101:['101 Okey','okey101/'],dizme:['Taş Dizme','dizme/'],emlak:['Türkiye Emlak','emlak/'],dovus:['ÖteKavli Kapışması','dovus/oda/']};
const kutu=document.getElementById('odalar'),ul=document.getElementById('odl');let son='',t=null;
const el=(n,x)=>{const e=document.createElement(n);if(x!=null)e.textContent=x;return e};
function ciz(L){L=L.filter(o=>OYUN[o.oyun]);const j=JSON.stringify(L);if(j===son)return;son=j;kutu.hidden=!L.length;
  ul.replaceChildren(...L.map(o=>{const[ad,yol]=OYUN[o.oyun],li=el('li'),d=el('div');d.append(el('b',ad),el('small',`${(o.kisiler||[]).join(', ')} · ${o.n}/${o.enCok} kişi${o.basladi?' · oyun sürüyor':' · oyuncu bekliyor'}`));li.append(d);
    if(o.girilir){const a=el('a','Katıl');a.href=yol+'?oda='+encodeURIComponent(o.kod)+'&gir=1'+(yerel?'&sunucu='+q:'');a.setAttribute('aria-label',`${o.kuran} adlı kişinin ${ad} odasına katıl`);li.append(a)}else li.append(el('i',o.n>=o.enCok?'Dolu':'Oyunda'));return li}))}
async function bak(){clearTimeout(t);if(document.visibilityState!=='visible')return;
  try{const c=new AbortController(),z=setTimeout(()=>c.abort(),6000);const r=await fetch(S+'/odalar',{signal:c.signal,cache:'no-store'});clearTimeout(z);if(r.ok)ciz((await r.json()).odalar||[])}catch(e){}
  clearTimeout(t);t=setTimeout(bak,8000)}
document.addEventListener('visibilitychange',bak);window.addEventListener('pageshow',bak);bak();
})();
