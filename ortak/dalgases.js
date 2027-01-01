/* ortak ses motoru: tek AudioContext; telefon durdurursa (kilit, bildirim, uygulama değişimi) ilk fırsatta yeniden açılır */
window.AOS_AC=window.AOS_AC||(function(){let C=null;const K=window.AudioContext||window.webkitAudioContext;
  function ac(){if(!K)return null;try{if(!C||C.state==='closed')C=new K();if(C.state!=='running')C.resume().catch(()=>{})}catch(e){}return C}
  const wake=()=>{if(C&&C.state!=='running'){try{C.resume().catch(()=>{})}catch(e){}}};
  ['pointerdown','touchend','keydown','click'].forEach(e=>document.addEventListener(e,()=>ac(),true));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});window.addEventListener('pageshow',wake);window.addEventListener('focus',wake);
  setInterval(()=>{if(!document.hidden)wake()},4000);
  return ac})();
/* Dalga modu sesleri: ElevenLabs ile önceden seslendirilmiş parçalar (ses/dalga/).
   Bir cümle, kayıtlı parçalardan ve aile adlarından kurulabiliyorsa o kayıtlar arka arkaya çalınır;
   kurulamıyorsa (ör. listede olmayan bir ad) telefonun kendi sesiyle okunur. */
(function(){
  const KOK=new URL('../ses/dalga/',document.currentScript.src).href;
  let M=null,yuk=null;const onbellek={};
  const norm=s=>s.toLocaleLowerCase('tr').replace(/[.,!?…:;"']/g,' ').replace(/\s+/g,' ').trim();
  function yukle(){if(!yuk)yuk=fetch(KOK+'manifest.json?v=1').then(r=>r.json()).then(j=>{M=j;
    M._seg=Object.entries(j.parca).map(([t,f])=>({w:norm(t).split(' '),f}));
    const ad={};for(const tur of ['dalga','kazan'])for(const [a,f] of Object.entries(j.ad[tur]||{}))(ad[norm(a)]=ad[norm(a)]||{})[tur]=f;
    for(const [t,a] of Object.entries(j.takma||{}))if(ad[norm(a)])ad[norm(t)]=ad[norm(a)];
    M._ad=Object.entries(ad).map(([a,f])=>({w:a.split(' '),f}));M._ara={};for(const [t,f] of Object.entries(j.ara||{}))M._ara[norm(t)]=f}).catch(()=>{M=null});return yuk}
  yukle();
  /* cümleyi parça ve adlara böl (en az parçalı çözüm) */
  function coz(metin){if(!M)return null;const w=norm(metin).split(' ').filter(Boolean),n=w.length,kazan=/kazan/.test(norm(metin)),ara=Math.random()<0.4;
    const en=new Array(n+1).fill(null);en[0]=[];
    for(let i=0;i<n;i++){if(!en[i])continue;
      for(const s of M._seg){const k=s.w.length;if(i+k<=n&&s.w.every((x,j)=>w[i+j]===x)){const yol=en[i].concat(s.f);if(!en[i+k]||en[i+k].length>yol.length)en[i+k]=yol}}
      for(const ad of M._ad){const k=ad.w.length;if(i+k<=n&&ad.w.every((x,j)=>w[i+j]===x)){let F=ad.f;const ar=M._ara[ad.w.join(' ')];if(ar&&ara)F=ar;const f=(kazan?F.kazan:F.dalga)||F.dalga||F.kazan;const yol=en[i].concat(f);if(!en[i+k]||en[i+k].length>yol.length)en[i+k]=yol}}}
    return en[n]}
  /* çalma: önce ortak ses motoru (Web Audio) — telefonda oyun seslerini kesmez; olmazsa <audio> */
  const tampon={};
  function acAl(){try{return window.AOS_AC?AOS_AC():null}catch(e){return null}}
  function yukleT(f){const C=acAl();if(!C)return Promise.reject();if(!tampon[f])tampon[f]=fetch(KOK+f).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>C.decodeAudioData(b,ok,no)));tampon[f].catch(()=>{delete tampon[f]});return tampon[f]}
  function ses(f){if(!onbellek[f]){const a=new Audio(KOK+f);a.preload='auto';onbellek[f]=a}return onbellek[f]}
  function calAudio(f){return new Promise(bitti=>{const a=ses(f);a.currentTime=0;let b=false;const gec=()=>{if(b)return;b=true;bitti()};a.onended=gec;a.onerror=gec;setTimeout(gec,8000);a.play().catch(gec)})}
  function calBir(f){const C=acAl();if(!C||C.state!=='running')return calAudio(f);
    return yukleT(f).then(buf=>new Promise(bitti=>{try{const s=C.createBufferSource(),g=C.createGain();g.gain.value=1;s.buffer=buf;s.connect(g);g.connect(C.destination);let b=false;const gec=()=>{if(b)return;b=true;bitti()};s.onended=gec;setTimeout(gec,buf.duration*1000+1500);s.start()}catch(e){bitti()}}),()=>calAudio(f))}
  let kuyruk=Promise.resolve();
  function cal(liste){liste.forEach(f=>{yukleT(f).catch(()=>{})});kuyruk=kuyruk.then(async()=>{for(const f of liste){await calBir(f);await new Promise(r=>setTimeout(r,60))}await new Promise(r=>setTimeout(r,250))});return kuyruk}
  function sessiz(){try{return localStorage.getItem('aos_mute')==='1'}catch(e){return false}}
  /* metni söyle: kayıtlı seslerle kurulabiliyorsa onlarla, yoksa yedek (telefonun sesi) */
  window.DalgaSes={hazir:yukle,coz,
    soyle(metin,yedek){if(sessiz())return;const l=coz(metin);if(l&&l.length){cal(l);return true}if(yedek)yedek(metin);return false}};
  
})();
