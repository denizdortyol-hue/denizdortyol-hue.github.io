/* Aile Oyun Salonu · sunucu bağlantısı
   Çarkıfelek ve İsim Şehir gibi kendi sayfa kodu olan oyunlar için: oyun sunucusuna WebSocket ile bağlanır ve
   sayfaya eski (mqtt) istemciyle aynı arayüzü verir. Kopunca kendiliğinden yeniden bağlanır. */
(function(){
const SUNUCU=(()=>{const q=new URLSearchParams(location.search).get('sunucu');if(q&&/^wss?:\/\/(localhost|127\.0\.0\.1)/.test(q))return q;return String(window.ODA_SUNUCU||'')})().replace(/\/$/,'');
/* → {client} ya da {kod,msg} (sunucu reddetti) ya da {} (ulaşılamadı). israr: ulaşılamazsa vazgeçme, denemeyi sürdür */
function gir({oyun,code,pid,nick,create,T,israr}){return new Promise(coz=>{
  const tp=T(code),url=SUNUCU+'/oda?oyun='+encodeURIComponent(oyun)+'&kod='+encodeURIComponent(code);
  let ws=null,son=0,geri=0,bitti=false,ilk=true,kur=!!create,q=[],L={},tekrar=null,sonDurum=null;
  const emit=(e,...a)=>(L[e]||[]).slice().forEach(f=>{try{f(...a)}catch(x){console.error(x)}});
  const yolla=(s,kalici)=>{if(ws&&c.connected){try{ws.send(s);return}catch(e){}}if(kalici){q.push(s);if(q.length>60)q.shift()}};
  const c={ws:true,connected:false,
    /* sayfa dinlemeye başlayınca son durumu hemen ver */
    on(e,f){(L[e]=L[e]||[]).push(f);if(e==='message'&&sonDurum)setTimeout(()=>{if(!bitti&&sonDurum)f(tp.state,sonDurum)},0);return c},removeListener(e,f){L[e]=(L[e]||[]).filter(x=>x!==f);return c},removeAllListeners(){L={};return c},subscribe(){},unsubscribe(){},
    publish(t,s){if(t===tp.inbox)yolla(s,!/"t":"(hello|ping|ans)"/.test(s));else if(t===tp.fx){yolla('{"t":"fx","m":'+s+'}');setTimeout(()=>emit('message',tp.fx,s),0)}},
    tazele(){if(!bitti&&(!c.connected||Date.now()-son>5000))baglan()},
    end(){bitti=true;clearTimeout(tekrar);clearInterval(nabiz);L={};c.connected=false;const o=ws;ws=null;if(o)setTimeout(()=>{try{o.close()}catch(e){}},50)}};
  const sonuc=r=>{if(!ilk)return;ilk=false;clearTimeout(sure);if(!r.client)c.end();coz(r)};
  function dene(){if(bitti)return;clearTimeout(tekrar);tekrar=setTimeout(baglan,Math.min(4000,250*Math.pow(2,geri++)))}
  function baglan(){if(bitti)return;clearTimeout(tekrar);if(ws){const o=ws;ws=null;c.connected=false;try{o.close()}catch(e){}}
    let w;try{w=new WebSocket(url)}catch(e){dene();return}ws=w;son=Date.now();
    w.onopen=()=>{if(ws!==w)return;c.connected=true;geri=0;son=Date.now();w.send(JSON.stringify({t:'hello',pid,nick,create:kur}));q.splice(0).forEach(x=>w.send(x));if(!ilk)emit('connect')};
    w.onmessage=e=>{if(ws!==w)return;son=Date.now();let m;try{m=JSON.parse(e.data)}catch(x){return}
      if(m.t==='pong')return;
      if(m.t==='state'){kur=false;sonDurum=JSON.stringify(m.st);if(ilk)sonuc({client:c});emit('message',tp.state,sonDurum);return}
      if(m.t==='fx'){emit('message',tp.fx,JSON.stringify(m.m||{}));return}
      if(m.t==='err'&&ilk){sonuc({kod:m.code,msg:m.msg||'Bir sorun çıktı.'});return}
      emit('message',tp.to(pid),e.data)};
    w.onclose=()=>{if(ws!==w)return;ws=null;c.connected=false;if(ilk&&!israr){sonuc({});return}emit('offline');dene()};w.onerror=()=>{}}
  /* yarı açık bağlantıyı 10 saniyede yakala */
  const nabiz=setInterval(()=>{if(bitti)return;if(c.connected){yolla('{"t":"ping"}');if(Date.now()-son>10000)baglan()}else if(ws&&Date.now()-son>8000)baglan()},3000);
  const sure=israr?0:setTimeout(()=>sonuc({}),7000);
  baglan()})}
window.Baglan={acik:!!SUNUCU,gir};
})();
