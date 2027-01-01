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
  function ses(f){if(!onbellek[f]){const a=new Audio(KOK+f);a.preload='auto';onbellek[f]=a}return onbellek[f]}
  let kuyruk=Promise.resolve();
  function cal(liste){kuyruk=kuyruk.then(()=>new Promise(bitti=>{let i=0;
    const sonraki=()=>{if(i>=liste.length){setTimeout(bitti,250);return}const a=ses(liste[i++]);a.currentTime=0;
      let b=false;const gec=()=>{if(b)return;b=true;setTimeout(sonraki,60)};a.onended=gec;a.onerror=gec;setTimeout(gec,8000);
      a.play().catch(gec)};sonraki()}));return kuyruk}
  function sessiz(){try{return localStorage.getItem('aos_mute')==='1'}catch(e){return false}}
  /* metni söyle: kayıtlı seslerle kurulabiliyorsa onlarla, yoksa yedek (telefonun sesi) */
  window.DalgaSes={hazir:yukle,coz,
    soyle(metin,yedek){if(sessiz())return;const l=coz(metin);if(l&&l.length){l.forEach(ses);cal(l);return true}if(yedek)yedek(metin);return false}};
  /* iOS: ilk dokunuşta ses çalmaya izin al */
  document.addEventListener('pointerdown',()=>{try{const a=new Audio();a.muted=true;a.play().catch(()=>{})}catch(e){}},{once:true});
})();
