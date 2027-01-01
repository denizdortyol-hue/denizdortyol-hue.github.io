/* Aile Oyun Salonu · ortak oda altyapısı
   Asıl yol: oyun Aile Oyun Salonu sunucusunda (Cloudflare) çalışır, telefonlar ona WebSocket ile bağlanır.
   Yedek yol: sunucuya ulaşılamazsa ya da oyun henüz sunucuya taşınmadıysa oda sahibinin tarayıcısı oyunu yönetir, herkes açık bir MQTT sunucusu üzerinden haberleşir.
   Gizli bilgiler (eldeki kartlar, taşlar) her oyuncuya kendi kanalından gönderilir. */
(function(){
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLORS=['#d9705a','#4f9a80','#5f86c4','#8f74b8','#d39a3e','#3f9fa8','#c46489','#6c7fd1','#5d9a52','#c27b3c'];
const col=s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return COLORS[h%COLORS.length]};
const av=(n,bot)=>`<span class="av" style="background:${bot?'#7a7f9e':col(n)}">${bot?'🤖':esc(String(n).charAt(0).toLocaleUpperCase('tr-TR'))}</span>`;
const clean=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'ABCDEFGHJKLMNPRSTUVYZ23456789'[b%29]).join('');
const pidGen=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>b.toString(36).padStart(2,'0')).join('').slice(0,14);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let BROKERS=['wss://mqtt.eclipseprojects.io:443/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt','wss://test.mosquitto.org:8081'];
{const q=new URLSearchParams(location.search).get('brokers');if(q&&/^ws:\/\/localhost/.test(q))BROKERS=q.split(',')}
/* oyun sunucusu adresi: ortak/sunucu.js'den gelir (test için ?sunucu=ws://localhost:8787) */
const SUNUCU=(()=>{const q=new URLSearchParams(location.search).get('sunucu');if(q&&/^wss?:\/\/(localhost|127\.0\.0\.1)/.test(q))return q;return String(window.ODA_SUNUCU||'')})();
const BOTNAMES=['Bilgisayar Ali','Bilgisayar Ayşe','Bilgisayar Can','Bilgisayar Elif'];

/* ortak ses motoru: tek AudioContext; telefon durdurursa (kilit, bildirim, uygulama değişimi) ilk fırsatta yeniden açılır */
window.AOS_AC=window.AOS_AC||(function(){let C=null;const K=window.AudioContext||window.webkitAudioContext;
  function ac(){if(!K)return null;try{if(!C||C.state==='closed')C=new K();if(C.state!=='running')C.resume().catch(()=>{})}catch(e){}return C}
  const wake=()=>{if(C&&C.state!=='running'){try{C.resume().catch(()=>{})}catch(e){}}};
  ['pointerdown','touchend','keydown','click'].forEach(e=>document.addEventListener(e,()=>ac(),true));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});window.addEventListener('pageshow',wake);window.addEventListener('focus',wake);
  setInterval(()=>{if(!document.hidden)wake()},4000);
  return ac})();
let AC=null;const muted=()=>{try{return localStorage.getItem('aos_mute')==='1'}catch(e){return false}};
function noise(d,f,q,v){if(muted())return;try{AC=(window.AOS_AC&&AOS_AC())||AC||new(window.AudioContext||window.webkitAudioContext)();const n=Math.floor(AC.sampleRate*d),b=AC.createBuffer(1,n,AC.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const s=AC.createBufferSource(),bp=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;g.gain.value=v;s.connect(bp);bp.connect(g);g.connect(AC.destination);s.start()}catch(e){}}
function beep(f,d,v=.1,type='sine'){if(muted())return;try{AC=(window.AOS_AC&&AOS_AC())||AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
document.addEventListener('pointerdown',()=>{try{AC=(window.AOS_AC&&AOS_AC())||AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}},{once:true});
const SND={ok:()=>{beep(880,.12);setTimeout(()=>beep(1320,.2),110)},bad:()=>beep(150,.35,.1,'sawtooth'),tick:()=>beep(1500,.03,.05,'square'),tap:()=>beep(660,.06,.07),clack:()=>{noise(.05,2400,1.2,.9);beep(1800,.03,.04,'triangle')},swish:()=>noise(.18,3200,.7,.5),peg:()=>noise(.02,4000,2,.6),win:()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.28,.1,'triangle'),i*130)),turn:()=>{beep(700,.1);if(navigator.vibrate)navigator.vibrate(100)}};
function toast(t){const d=document.createElement('div');d.textContent=t;$('#toasts').appendChild(d);setTimeout(()=>d.remove(),3200);while($('#toasts').children.length>3)$('#toasts').firstChild.remove()}
function confetti(){const cv=$('#confetti'),c=cv.getContext('2d');cv.width=innerWidth;cv.height=innerHeight;const ps=Array.from({length:140},()=>({x:Math.random()*cv.width,y:-20-Math.random()*cv.height*.6,vx:(Math.random()-.5)*2,vy:2+Math.random()*3,r:Math.random()*6,s:6+Math.random()*6,c:['#f2c66d','#fffaf2','#4fa37f','#7fb3e0','#e5989b'][Math.floor(Math.random()*5)]}));let t=0;(function f(){t++;c.clearRect(0,0,cv.width,cv.height);for(const p of ps){p.x+=p.vx;p.y+=p.vy;p.r+=.1;c.save();c.translate(p.x,p.y);c.rotate(p.r);c.fillStyle=p.c;c.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);c.restore()}if(t<240)requestAnimationFrame(f);else c.clearRect(0,0,cv.width,cv.height)})()}
function podiumHTML(rank,meP){const top=rank.slice(0,3),order=[top[1],top[0],top[2]],Hh=[100,150,72],C=['#d9dde6','#f2c66d','#e2b48b'],N=[2,1,3];
  return`<div class="podium">${order.map((p,i)=>p?`<div>${av(p.nick,p.bot)}<div style="margin:4px 0">${esc(p.nick)}</div><i style="height:${Hh[i]}px;background:${C[i]}">${N[i]}</i></div>`:'').join('')}</div>`}
function standHTML(rank,mePid,gains){return`<ul class="stand">${rank.map((p,i)=>`<li class="${p.pid===mePid?'me':''}"><span>${i+1}.</span>${av(p.nick,p.bot)}<span class="nm">${esc(p.nick)}</span>${gains&&gains[p.pid]?`<span class="gn">+${gains[p.pid]}</span>`:''}<span class="sc">${p.score??0}</span></li>`).join('')}</ul>`}

const ODA_BASE=(()=>{try{return new URL('.',document.currentScript.src).href}catch(e){return'../ortak/'}})();
const ODA_HOME=(()=>{try{return new URL('..',ODA_BASE).href}catch(e){return'../'}})();
if(!window.Salon){const x=document.createElement('script');x.src=ODA_BASE+'salon.js?v=1';document.head.appendChild(x)}
if(!window.Ekran){const x=document.createElement('script');x.src=ODA_BASE+'ekran.js?v=1';x.onload=()=>{try{window.__oda&&window.__oda.rerender&&window.__oda.rerender()}catch(e){}};document.head.appendChild(x)}
window.Oda={$,esc,av,col,clean,LS,shuffle,beep,noise,SND,toast,confetti,podiumHTML,standHTML,start,muted};

function start(cfg){
  const K=cfg.key,PREFIX=cfg.prefix;
  document.body.insertAdjacentHTML('afterbegin',`<button id="bigtxt" aria-label="Yazıyı büyüt">A+</button><button id="mute" aria-label="Sesi kapat"></button><div id="conn"></div><div id="toasts"></div><canvas id="confetti"></canvas>`);
  const IK=window.IKON||{};const muteLbl=()=>{const m=muted();$('#mute').innerHTML=m?(IK.sesKapali||'🔇'):(IK.sesAcik||'🔊');$('#mute').setAttribute('aria-label',m?'Sesi aç':'Sesi kapat');$('#mute').setAttribute('aria-pressed',m?'true':'false')};muteLbl();
  $('#mute').addEventListener('click',()=>{try{localStorage.setItem('aos_mute',muted()?'0':'1')}catch(e){}muteLbl()});
  $('#s-game').insertAdjacentHTML('afterbegin',`<div class="hostpin" id="hostpin" style="display:none">${IK.kilit||''}Oda sahibisin: oyun bitene kadar bu sayfa açık kalsın</div>`);
  if(LS.get('aos_big',false))document.body.classList.add('big');
  const bigLbl=()=>$('#bigtxt').textContent=document.body.classList.contains('big')?'A−':'A+';bigLbl();
  $('#bigtxt').addEventListener('click',()=>{LS.set('aos_big',document.body.classList.toggle('big'));bigLbl()});
  /* giriş ekranı */
  $('#s-enter').innerHTML=`<div class="top"><a class="home" href="${ODA_HOME}">← Oyun Salonu</a></div>
  <div class="hero"><div class="ico">${cfg.icon||IK.zar||''}</div><h1>${esc(cfg.title)}</h1><p>${esc(cfg.tagline||'')}</p></div>
  <div class="card"><form id="f-enter"><label class="f" for="nick">Takma adın</label><input class="t" id="nick" maxlength="16" autocomplete="nickname" placeholder="ör. Deniz" required>
  <div id="joinBox"><label class="f" for="code">Oda kodu</label><input class="t" id="code" maxlength="6" autocomplete="off" placeholder="ör. K7M2P" style="text-transform:uppercase;letter-spacing:3px"></div>
  <p class="err" id="e-enter"></p><div class="acts"><button class="btn wide" type="submit" id="b-join">Odaya katıl</button><button class="btn acc wide" type="button" id="b-create">Yeni oda kur</button></div></form>
  <div class="how">${(cfg.how||['Oda kur, linki aileye gönder','Herkes takma adıyla katılsın','Oynayın, eğlenin']).map((h,i)=>`<div><b>${i+1}</b>${esc(h)}</div>`).join('')}</div></div>
  ${cfg.enterExtra||''}`;
  /* lobi */
  $('#s-lobby').innerHTML=`<div class="top"><a class="home" href="${ODA_HOME}">← Oyun Salonu</a><span class="chip" id="l-me"></span></div>
  <div class="card" id="l-share"><div class="code" id="l-code"></div></div>
  <div class="card"><h3 class="h">Oyuncular <span class="mut" id="l-count"></span></h3><ul class="plist" id="l-players"></ul>
  <div class="row" id="l-botrow" style="margin-top:10px;display:none"><button class="btn sm ghost" id="b-addbot">🤖 Bilgisayar ekle</button></div><p class="mut" id="l-pnote" style="margin:8px 0 0;font-weight:700"></p></div>
  ${cfg.settingsHTML?`<div class="card" id="l-settings"><h3 class="h">Ayarlar</h3><div id="l-set">${cfg.settingsHTML}</div><p class="mut" id="l-guest" style="display:none;margin:8px 0 0;font-weight:700">Ayarları oda sahibi seçiyor.</p></div>`:''}
  ${cfg.lobbyExtraHTML||''}
  <button class="btn wide" id="b-start">Oyunu başlat</button><p class="wait" id="l-wait"></p>
  <div class="row" style="margin-top:12px;justify-content:center"><button class="btn ghost sm" id="b-close">Odayı kapat</button></div>`;

  let sess=LS.get(K+'_sess',null);const saveSess=()=>LS.set(K+'_sess',sess);
  $('#nick').value=LS.get('aos_nick','')||LS.get('cf_nick','')||LS.get('is_nick','')||'';
  const qp=new URLSearchParams(location.search),qCode=(qp.get('oda')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
  const qB=Math.min(BROKERS.length-1,Math.max(0,parseInt(qp.get('b')||'0',10)||0)),testBroker=qp.get('broker');
  if(qCode){$('#code').value=qCode;$('#b-create').style.display='none';$('#b-join').textContent='Oyuna katıl'}

  /* mode: 'ws' (sunucu) ya da 'mqtt' (yedek yol) */
  const SRV=!!(SUNUCU&&cfg.sunucu);let mode=sess&&sess.ws&&SRV?'ws':'mqtt';
  let ws=null,wsOpen=false,wsQ=[],wsBack=0,wsLast=0,wsTimer=null,wsWant=false,wsFirst=null;
  function wsUrl(code){return SUNUCU.replace(/\/$/,'')+'/oda?oyun='+encodeURIComponent(K)+'&kod='+encodeURIComponent(code)}
  function wsConnect(){if(!sess)return;wsWant=true;clearTimeout(wsTimer);if(ws){const o=ws;ws=null;wsOpen=false;try{o.close()}catch(e){}}let w;try{w=new WebSocket(wsUrl(sess.code))}catch(e){wsRetry();return}ws=w;
    w.onopen=()=>{if(ws!==w)return;wsOpen=true;wsBack=0;wsLast=Date.now();setConn(null);try{w.send(JSON.stringify({t:'hello',pid:sess.pid,nick:sess.nick,create:!!sess.creating}));wsQ.splice(0).forEach(x=>w.send(x))}catch(e){}};
    w.onmessage=e=>{if(ws!==w)return;wsLast=Date.now();let m;try{m=JSON.parse(e.data)}catch(_){return}onSrv(m)};
    w.onclose=()=>{if(ws!==w)return;ws=null;wsOpen=false;if(wsFirst){const f=wsFirst;wsFirst=null;f(false);return}wsRetry()};w.onerror=()=>{}}
  function wsRetry(){if(!wsWant||!sess)return;setConn('Bağlantı koptu, yeniden bağlanılıyor…');clearTimeout(wsTimer);wsTimer=setTimeout(wsConnect,Math.min(4000,250*Math.pow(2,wsBack++)))}
  function wsStop(){wsWant=false;clearTimeout(wsTimer);if(ws){const o=ws;ws=null;wsOpen=false;try{o.close()}catch(e){}}wsQ=[]}
  function wsSend(obj){const s=JSON.stringify(obj);if(ws&&wsOpen){try{ws.send(s);return}catch(e){}}wsQ.push(s);if(wsQ.length>60)wsQ.shift()}
  /* yarı açık bağlantıyı (sinyal gidip gelmiyor ama kopmuş görünmüyor) 10 saniyede yakala */
  setInterval(()=>{if(mode!=='ws'||!sess||!wsWant)return;if(wsOpen){wsSend({t:'ping'});if(Date.now()-wsLast>10000)wsConnect()}else if(!ws)wsConnect()},3000);
  function onSrv(m){if(!m||typeof m!=='object')return;
    if(m.t==='state'){if(!m.st)return;if(m.st.closed){const h=S&&sess&&S.hostPid===sess.pid;wsStop();roomClosed(h?'Odayı kapattın.':'Oda sahibi odayı kapattı. Yeni bir oyun için yeni oda kurulabilir.');return}
      if(sess.creating){sess.creating=false;saveSess()}if(wsFirst){const f=wsFirst;wsFirst=null;f(true)}onState(m.st,false);return}
    if(m.t==='priv'){if(S&&m.code&&m.code!==S.code)return;P=m.d;render();return}
    if(m.t==='note'){if(m.d&&m.d.toast){toast(m.d.toast);return}if(cfg.onNote)cfg.onNote(m.d,api);return}
    if(m.t==='fx'){onFx(m.m||{});return}
    if(m.t==='rt'){if(cfg.onFast)cfg.onFast(m.m);return}
    if(m.t==='kicked'){wsStop();sess=null;saveSess();S=null;show('s-enter');$('#e-enter').textContent='Odadan çıkarıldın.';return}
    if(m.t==='err'){if(wsFirst){const f=wsFirst;wsFirst=null;f(m);return}wsStop();clearTimeout(joinTimer);sess=null;saveSess();S=null;show('s-enter');$('#e-enter').textContent=m.msg||'Bir sorun çıktı.';return}}
  /* sunucuya ilk bağlantı: true (oda açıldı), false (sunucuya ulaşılamadı) ya da hata mesajı */
  function wsTry(){return new Promise(res=>{let done=false;const fin=v=>{if(done)return;done=true;clearTimeout(t);res(v)};wsFirst=fin;const t=setTimeout(()=>{wsFirst=null;fin(false)},7000);wsConnect()})}
  let liveAt=0,BK=null;let client=null,brokerIdx=0,S=null,P=null,stateAt=0,offset=0,topics=null,H=null,joinTimer=null,prevS=null;
  function addScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=()=>window.mqtt?res():rej();s.onerror=rej;document.head.appendChild(s)})}
  async function loadLib(){if(window.mqtt)return;for(const u of['https://unpkg.com/mqtt@5.16.1/dist/mqtt.min.js',ODA_BASE+'mqtt.min.js']){try{await addScript(u);return}catch(e){}}throw new Error('lib')}
  function connectTo(url){return new Promise((res,rej)=>{const c=mqtt.connect(url,{clientId:K+'_'+pidGen(),clean:true,reconnectPeriod:2000,connectTimeout:7000,keepalive:30});let done=false;const t=setTimeout(()=>{if(!done){done=true;c.end(true);rej(new Error('timeout'))}},8000);c.once('connect',()=>{if(done)return;done=true;clearTimeout(t);res(c)});c.once('error',e=>{if(done)return;done=true;clearTimeout(t);c.end(true);rej(e)})})}
  async function connect(order){await loadLib();if(testBroker){client=await connectTo(testBroker);brokerIdx=0;return}let last;for(const i of order){try{client=await connectTo(BROKERS[i]);brokerIdx=i;return}catch(e){last=e}}throw last||new Error('no broker')}
  const T=code=>({state:PREFIX+code+'/state',inbox:PREFIX+code+'/in',fx:PREFIX+code+'/fx',rt:PREFIX+code+'/rt',to:pid=>PREFIX+code+'/to/'+pid});
  function pubFx(d){if(mode==='ws'){if(sess){wsSend({t:'fx',m:d});setTimeout(()=>onFx(d),0)}return}if(topics)pub(topics.fx,d)}
  function pub(topic,obj,retain){const s=JSON.stringify(obj);if(client&&!client.disconnecting){try{client.publish(topic,s,{qos:1,retain:!!retain},()=>{})}catch(e){}}
    if(H&&mirrors.length&&topics&&topic!==topics.inbox)mirrors.forEach(m=>{if(m.c.connected)try{m.c.publish(topic,s,{qos:1,retain:!!retain},()=>{})}catch(e){}})}
  /* Oda sahibi odayı birden fazla sunucuda birden açar: bir oyuncunun bağlantısı bir sunucuda reddedilirse (ör. aynı evden çok bağlantı) diğerinden girer */
  let mirrors=[];
  function openMirrors(){if(!H||testBroker||!topics)return;BROKERS.forEach((url,i)=>{if(i===brokerIdx||mirrors.some(m=>m.i===i))return;
    connectTo(url).then(c=>{if(!H||!topics||mirrors.some(m=>m.i===i)){try{c.end(true)}catch(e){}return}const m={i,c};mirrors.push(m);const sub=()=>c.subscribe([topics.inbox,topics.fx],{qos:1});sub();
      c.on('message',(t,buf)=>{if(!topics||!H)return;let x;try{x=JSON.parse(buf.toString())}catch(e){return}if(t===topics.inbox)H.onMsg(x);else if(t===topics.fx&&!x.rl&&x.pid!==sess.pid){onFx(x);relayFx(x,i)}});
      c.on('connect',()=>{if(topics&&H){sub();H.publish()}});H.publish()}).catch(()=>{})})}
  function closeMirrors(){mirrors.forEach(m=>{try{m.c.removeAllListeners();m.c.end(true)}catch(e){}});mirrors=[]}
  function relayFx(x,src){if(!topics)return;const s=JSON.stringify(Object.assign({},x,{rl:1}));if(src!==brokerIdx&&client&&!client.disconnecting)try{client.publish(topics.fx,s,{qos:0})}catch(e){}
    mirrors.forEach(m=>{if(m.i!==src&&m.c.connected)try{m.c.publish(topics.fx,s,{qos:0})}catch(e){}})}
  let connMsg=null;function setConn(m){connMsg=m;updConn()}
  function updConn(){const b=$('#conn');let m=connMsg;if(!m&&S&&!isHost()&&liveAt&&Date.now()-liveAt>20000&&S.phase==='game')m=mode==='ws'?'Sunucuya ulaşılamıyor, yeniden bağlanılıyor…':'Oda sahibine ulaşılamıyor, bekleniyor…';if(!m&&S&&sess&&!isHost()&&S.phase==='game'){const me=S.players.find(p=>p.pid===sess.pid);if(me&&!me.on&&!me.bot)m='Geri döndün! Bağlantı yenileniyor, birazdan sıra yine sende…'}if(!connMsg&&hostGone())m=null;b.style.display=m?'block':'none';if(m)b.textContent=m}
  setInterval(updConn,1000);
  const isHost=()=>mode==='ws'?!!(S&&sess&&S.hostPid===sess.pid):!!(H&&sess&&H.pid===sess.pid);
  function attach(code){topics=T(code);const subs=[topics.state,topics.fx,topics.to(sess.pid)];if(cfg.onFast)subs.push(topics.rt);if(H)subs.push(topics.inbox);client.subscribe(subs,{qos:1});
    /* yalnız kendi dinleyicilerimizi kaldır: kütüphanenin iç dinleyicileri silinirse yeniden bağlanınca abonelikler geri gelmiyor ve oyun donuyor */
  (client.__own||[]).forEach(([e,f])=>client.removeListener(e,f));client.__own=[];const on=(e,f)=>{client.__own.push([e,f]);client.on(e,f)};
    on('message',(t,buf,pk)=>{if(!topics||!sess)return;let m;try{m=JSON.parse(buf.toString())}catch(e){return}
      if(t===topics.state){if(!isHost())onState(m,pk&&pk.retain);else if(m&&m.code===H.code&&!m.closed&&(m.ep||0)>(H.st.ep||0))demote(m);else if(m&&m.code===H.code&&!m.closed&&(m.ep||0)<(H.st.ep||0)){if(Date.now()-(H.lastPub||0)>300)H.publish()}else if(m&&m.inst&&H&&m.inst!==H.inst&&m.code===H.code&&(m.born||0)>H.born)takenOver()}
      else if(t===topics.rt){if(!isHost()&&cfg.onFast)cfg.onFast(m)}
      else if(t===topics.fx){if(H){if(m.rl)return;onFx(m);if(m.pid!==sess.pid)relayFx(m,brokerIdx)}else onFx(m)}
      else if(t===topics.to(sess.pid))onPriv(m);
      else if(H&&t===topics.inbox)H.onMsg(m)});
    on('offline',()=>{setConn('Bağlantı koptu, yeniden bağlanılıyor…');if(!discSince)discSince=Date.now()});on('close',()=>{if(!discSince)discSince=Date.now()});
    
    on('connect',()=>{discSince=0;setConn(null);if(H){client.subscribe(topics.inbox,{qos:1});H.publish()}hello()})}
  let tookOver=false;function takenOver(){if(tookOver)return;tookOver=true;try{client.end(true)}catch(e){}H=null;
    const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:200;background:rgba(15,35,28,.94);display:grid;place-items:center;padding:24px;text-align:center;color:#fff;font:700 17px/1.45 Outfit,Nunito,sans-serif';
    d.innerHTML='<div style="max-width:360px"><div style="font:800 24px Fraunces,Georgia,serif;margin-bottom:10px">Oda başka bir pencerede açıldı</div><p>Bu odayı aynı anda iki pencerede yönetemezsin; taşlar karışır. Oyun şimdi diğer pencerede devam ediyor. Bu pencereyi kapatabilirsin.</p><button style="margin-top:14px;min-height:48px;padding:0 22px;border:0;border-radius:14px;background:#d8b15a;color:#2a2622;font:800 16px Outfit,sans-serif;cursor:pointer">Burada devam et</button></div>';
    d.querySelector('button').onclick=()=>location.reload();document.body.appendChild(d)}
  /* ---------- odayı devralma ----------
     Oda sahibi oyunun yedeğini odadaki bir oyuncuya (S.dep) yollar. Oda sahibinin telefonu kapanırsa o oyuncu oyunu kaldığı yerden sürdürür.
     ep: odayı yöneten kaçıncı kişi; büyük olan geçerlidir, eski sahip dönünce oyuncu olarak devam eder. */
  function demote(m){const h=H;H=null;clearInterval(h.loop);closeMirrors();sess.host=false;saveSess();LS.set(K+'_host',null);try{client.unsubscribe(topics.inbox)}catch(e){}
    S=null;P=null;BK=null;if(cfg.onHostChange)cfg.onHostChange();onState(m,false);hello();const n=m.players&&m.players.find(p=>p.pid===m.hostPid);toast(`Sen yokken oyunu ${n?n.nick:'başka biri'} sürdürdü. Oyuncu olarak devam ediyorsun.`)}
  const shift=(o,d)=>{if(typeof o==='number')return o>1.6e12&&o<4e12?o+d:o;if(Array.isArray(o))return o.map(x=>shift(x,d));if(o&&typeof o==='object'){const r={};for(const k in o)r[k]=shift(o[k],d);return r}return o};
  const hostGone=()=>!!(S&&sess&&!isHost()&&liveAt&&Date.now()-liveAt>25000&&client&&client.connected&&S.phase!=='closed');
  const canTake=()=>hostGone()&&BK&&BK.code===sess.code&&BK.inst===S.inst;
  function takeOver(){if(!canTake())return;const b=BK;BK=null;const saved=shift({st:b.st,e:b.e},Date.now()-b.now),old=saved.st.hostPid;
    saved.st.hostPid=sess.pid;saved.st.ep=(b.st.ep||0)+1;const o=saved.st.players.find(p=>p.pid===old);if(o)o.on=false;const me=saved.st.players.find(p=>p.pid===sess.pid);if(!me)return;me.on=true;me.bot=false;
    if(cfg.handoff==='lobby'&&saved.st.phase==='game'){saved.st.phase='lobby';saved.st.closeAt=0}
    sess.host=true;saveSess();S=null;P=null;H=new Host(sess.code,sess.pid,sess.nick,saved);if(cfg.handoff==='lobby'&&H.E.reset)H.E.reset();
    if(cfg.onHostChange)cfg.onHostChange();client.subscribe(topics.inbox,{qos:1});H.publish();openMirrors();toast('Oyunu artık sen yönetiyorsun. Bu sayfayı açık tut.')}
  setInterval(()=>{let b=$('#devral');if(!hostGone()){if(b)b.style.display='none';return}
    if(!b){b=document.createElement('div');b.id='devral';b.setAttribute('role','alert');b.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:120;max-width:460px;margin:0 auto;background:#fbf5e9;color:#2a2622;border-radius:20px;padding:14px 16px;box-shadow:0 14px 34px rgba(0,0,0,.5);font:700 16px/1.4 Outfit,Nunito,sans-serif;text-align:center';
      b.innerHTML='<div id="dv-t"></div><button id="dv-b" style="margin-top:10px;min-height:50px;width:100%;border:0;border-radius:14px;background:#1f5446;color:#fbf5e9;font:800 17px Outfit,sans-serif;cursor:pointer">Oyunu ben sürdüreyim</button>';document.body.appendChild(b);b.querySelector('#dv-b').onclick=takeOver}
    const n=(S.players.find(p=>p.pid===S.hostPid)||{}).nick||'Oda sahibi',d=S.players.find(p=>p.pid===S.dep),t=canTake();b.style.display='';
    b.querySelector('#dv-t').textContent=t?`${n} bağlantıyı kaybetti. Beklemek istemezsen oyun kaldığı yerden sende devam edebilir.`:d&&d.pid!==sess.pid?`${n} bağlantıyı kaybetti. ${d.nick} kendi telefonundan oyunu sürdürebilir.`:`${n} bağlantıyı kaybetti, dönmesi bekleniyor…`;b.querySelector('#dv-b').style.display=t?'':'none'},1000);
  /* sayfayı yenileyen eski sahip: oda bu arada devralındı mı? */
  function newerRoom(code,ep){return new Promise(res=>{const t=T(code).state;let done=false;const fin=v=>{if(done)return;done=true;client.removeListener('message',f);try{client.unsubscribe(t)}catch(e){}res(v)};
    const f=(tp,buf)=>{if(tp!==t)return;let m;try{m=JSON.parse(buf.toString())}catch(e){return}fin(!m.closed&&(m.ep||0)>ep)};client.on('message',f);client.subscribe(t,{qos:1});setTimeout(()=>fin(false),1800)})}
  const AUTO_CLOSE=4*60*1000;
  function roomClosed(msg){wsStop();if(H){clearInterval(H.loop);H=null}setTimeout(closeMirrors,2500);try{if(client&&topics)client.unsubscribe([topics.state,topics.fx,topics.inbox,topics.to(sess?sess.pid:'x')])}catch(e){}
    sess=null;saveSess();S=null;P=null;topics=null;$('#b-join').disabled=$('#b-create').disabled=false;show('s-enter');$('#e-enter').textContent=msg||'Oda kapandı.';const cf=$('#closebar');if(cf)cf.style.display='none'}
  function leaveRoom(){if(!sess)return;if(isHost()){if(!confirm('Odayı kapatmak istiyor musun? Herkes odadan çıkar.'))return;send('close');if(mode==='ws')setTimeout(()=>{if(sess)roomClosed('Odayı kapattın.')},1500)}else{send('bye');if(mode==='ws')setTimeout(()=>roomClosed('Odadan ayrıldın.'),300);else roomClosed('Odadan ayrıldın.')}}
  function hello(){if(sess&&topics&&!isHost())pub(topics.inbox,{t:'hello',pid:sess.pid,nick:sess.nick})}
  setInterval(()=>{if(sess&&topics&&!isHost())pub(topics.inbox,{t:'ping',pid:sess.pid})},8000);
  /* uyku/arka plandan dönüş: bağlantıyı tazele, oda sahibine 'buradayım' de */
  /* mqtt kendi kendine yeniden bağlanamazsa (telefon uykusu sonrası sık olur) bağlantıyı sıfırdan kur */
  let discSince=0,rebuilding=false;
  async function rebuild(){if(rebuilding||!sess||tookOver)return;rebuilding=true;setConn('Yeniden bağlanılıyor…');
    try{const old=client;try{old.removeAllListeners();old.end(true)}catch(e){}const order=[brokerIdx,...BROKERS.map((_,i)=>i).filter(i=>i!==brokerIdx)];await connect(order);discSince=0;attach(sess.code);setConn(null);if(H){H.publish();openMirrors()}hello();if(!isHost())pub(topics.inbox,{t:'ping',pid:sess.pid})}
    catch(e){discSince=Date.now();setConn('Bağlantı kurulamadı, tekrar deneniyor…')}rebuilding=false}
  setInterval(()=>{if(sess&&topics&&client&&!client.connected&&discSince&&Date.now()-discSince>8000)rebuild()},3000);
  let lastWake=0;function wake(force){if(mode==='ws'){if(sess&&wsWant&&(!wsOpen||Date.now()-wsLast>5000))wsConnect();return}if(!sess||!topics||!client)return;const now=Date.now();if(!force&&now-lastWake<3000)return;lastWake=now;
    const stale=!isHost()&&stateAt&&now-stateAt>15000;
    if(!client.connected||stale){rebuild();return}
    hello();if(!isHost())pub(topics.inbox,{t:'ping',pid:sess.pid})}
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wake(true)});
  window.addEventListener('focus',()=>wake());window.addEventListener('online',()=>wake(true));window.addEventListener('pageshow',()=>wake(true));
  setInterval(()=>{if(document.visibilityState!=='visible'||!S||isHost()||!sess)return;const me=S.players&&S.players.find(p=>p.pid===sess.pid);
    if((stateAt&&Date.now()-stateAt>20000)||(me&&!me.on&&!me.bot))wake()},4000);
  function send(t,extra){if(!sess)return;if(mode==='ws'){wsSend(Object.assign({t},extra||{}));return}const m=Object.assign({t,pid:sess.pid},extra||{});if(isHost())H.onMsg(m);else if(topics)pub(topics.inbox,m)}
  function act(a,data){send('g',{a,d:data||{}})}
  function onPriv(m){if(!m)return;if(m.t==='err'){clearTimeout(joinTimer);$('#e-enter').textContent=m.msg;sess=null;saveSess();show('s-enter');return}
    if(m.t==='kicked'){sess=null;saveSess();S=null;show('s-enter');$('#e-enter').textContent='Odadan çıkarıldın.';return}
    if(m.t==='priv'){if(isHost())return;if(S&&m.code&&m.code!==S.code)return;if(S&&S.inst&&m.inst&&m.inst!==S.inst)return;P=m.d;render()}
    if(m.t==='yedek'){if(m.code===sess.code&&m.st&&(!BK||(m.ep||0)>=(BK.ep||0)))BK=m;return}
    if(m.t==='note'){if(m.d&&m.d.toast){toast(m.d.toast);return}if(cfg.onNote)cfg.onNote(m.d,api)}}
  function onState(m,ret){if(!m||!m.code||!sess||m.code!==sess.code)return;if(S&&(m.ep||0)<(S.ep||0))return;if(S&&!m.closed&&m.inst===S.inst&&m.now&&S.now&&m.now<S.now)return;if(m.closed){roomClosed('Oda sahibi odayı kapattı. Yeni bir oyun için yeni oda kurulabilir.');return}
    if(m.players&&!m.players.some(p=>p.pid===sess.pid)){if(S&&S.players.some(p=>p.pid===sess.pid)){sess=null;saveSess();S=null;show('s-enter');$('#e-enter').textContent='Odadan çıkarıldın.';return}hello();return}
    clearTimeout(joinTimer);if(!S||!ret||m.ep!==S.ep||m.now>S.now)liveAt=Date.now();prevS=S;S=m;stateAt=Date.now();if(m.now&&(!ret||!stateAt))offset=Date.now()-m.now;stateAt=Date.now();render();league()}
  /* biten oyunu Aile Ligi'ne yaz */
  let ligId=null;function league(){const r=S&&S.result;if(!r||!r.rank||r.gameId!==S.gameId||ligId===r.gameId||!window.Salon)return;ligId=r.gameId;
    const p=r.rank.filter(x=>{const q=S.players.find(y=>y.pid===x.pid);return q&&!q.bot&&!x.bot}).map(x=>[S.players.find(y=>y.pid===x.pid).nick,x.score||0]);if(!p.length)return;
    const me=Salon.add({i:r.gameId,g:K,t:Date.now(),p},sess.nick);if(me)setTimeout(()=>toast(me.win?`🏆 Aile Ligi: +${me.pt} puan!`:`Aile Ligi: +${me.pt} puan`),2600)}
  const hnow=()=>Date.now()-offset;

  async function enter(create){const nick=clean($('#nick').value,16);if(!nick){$('#e-enter').textContent='Önce takma adını yaz.';return}
    let code=create?rid(5):$('#code').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(!create&&code.length<4){$('#e-enter').textContent='Oda kodunu yaz ya da yeni oda kur.';return}
    LS.set('aos_nick',nick);$('#e-enter').textContent='Bağlanıyor…';$('#b-join').disabled=$('#b-create').disabled=true;
    /* önce oyun sunucusu; ulaşılamazsa (ya da oda eski yöntemle kurulduysa) yedek yol */
    if(SRV&&!testBroker){const old=LS.get(K+'_sess',null);
      for(let tries=0;tries<3;tries++){mode='ws';sess={code,nick,pid:(old&&old.code===code&&old.nick===nick)?old.pid:pidGen(),ws:1,creating:create};saveSess();
        const r=await wsTry();
        if(r===true){$('#b-join').disabled=$('#b-create').disabled=false;$('#e-enter').textContent='';if(create&&$('#b-share'))setTimeout(()=>{},0);return}
        wsStop();
        if(r&&r.code==='dolu'&&create){code=rid(5);continue}
        if(r&&r.code!=='yok'){mode='mqtt';sess=null;saveSess();$('#b-join').disabled=$('#b-create').disabled=false;$('#e-enter').textContent=r.msg||'Bir sorun çıktı.';return}
        break}
      mode='mqtt';sess=null;saveSess();$('#e-enter').textContent='Bağlanıyor…'}
    try{if(!client)await connect(create?BROKERS.map((_,i)=>i):[qB,...BROKERS.map((_,i)=>i).filter(i=>i!==qB)])}catch(e){$('#e-enter').textContent='Oyun sunucusuna bağlanılamadı. İnternetini kontrol edip tekrar dene.';$('#b-join').disabled=$('#b-create').disabled=false;return}
    $('#b-join').disabled=$('#b-create').disabled=false;const old=LS.get(K+'_sess',null);
    mode='mqtt';sess={code,nick,pid:(old&&old.code===code&&old.nick===nick)?old.pid:pidGen(),host:create,b:brokerIdx};saveSess();
    if(H){clearInterval(H.loop);H=null}if(create){H=new Host(code,sess.pid,nick)}attach(code);
    if(create){H.publish();openMirrors()}else{$('#e-enter').textContent='Odaya katılınıyor…';hello();joinTimer=setTimeout(()=>{$('#e-enter').textContent='Oda bulunamadı. Kodu kontrol et; oda sahibinin sayfası açık olmalı.'},12000)}}
  $('#f-enter').addEventListener('submit',e=>{e.preventDefault();enter(false)});
  $('#b-create').addEventListener('click',()=>enter(true));
  /* ana sayfadaki açık odalar listesinden gelindiyse ve takma ad belliyse doğrudan gir */
  if(qCode&&qp.get('gir')&&$('#nick').value&&!(sess&&sess.code===qCode))setTimeout(()=>enter(false),0);

  /* ========== oda sahibi ========== */
  class Host{
    constructor(code,pid,nick,saved){this.code=code;this.pid=pid;this.seen={};this.sentPriv={};this.inst=Math.random().toString(36).slice(2,10);this.born=Date.now();
      this.st={code,phase:'lobby',hostPid:pid,ep:0,dep:null,players:[{pid,nick,on:true,bot:false,score:0}],settings:Object.assign({},cfg.defaults||{}),now:Date.now(),g:null,gameId:null,lobbyInfo:{}};
      this.E=new cfg.Engine(this.hostApi(),saved&&saved.e);
      if(saved){this.st=saved.st;this.st.players.forEach(p=>{if(!p.bot)this.seen[p.pid]=Date.now()})}
      this.loop=setInterval(()=>this.tick(),400)}
    hostApi(){const self=this;return{
      get players(){return self.st.players},get settings(){return self.st.settings},
      P:pid=>self.st.players.find(p=>p.pid===pid),
      publish:()=>self.publish(),priv:(pid,d)=>self.priv(pid,d),note:(pid,d)=>{if(pid===self.pid){if(cfg.onNote)cfg.onNote(d,api)}else pub(topics.to(pid),{t:'note',d})},
      end:(rank)=>self.endGame(rank),shuffle,clean,setLobbyInfo:(k,v)=>{self.st.lobbyInfo[k]=v}}}
    save(){LS.set(K+'_host',{code:this.code,pid:this.pid,st:this.st,e:this.E.save?this.E.save():null})}
    publish(){if(H!==this){clearInterval(this.loop);return}this.st.now=Date.now();this.lastPub=this.st.now;this.st.inst=this.inst;this.st.born=this.born;this.st.g=this.E.pub?this.E.pub():null;
      const dp=this.st.players.find(p=>p.pid===this.st.dep&&p.on&&!p.bot&&p.pid!==this.pid)||this.st.players.find(p=>p.on&&!p.bot&&p.pid!==this.pid);this.st.dep=dp?dp.pid:null;pub(topics.state,this.st,true);
      for(const p of this.st.players){if(p.bot)continue;const d=this.E.privFor?this.E.privFor(p.pid):null;const j=JSON.stringify(d);if(this.sentPriv[p.pid]!==j){this.sentPriv[p.pid]=j;this.priv(p.pid,d)}}
      this.save();this.bkDue=true;onState(JSON.parse(JSON.stringify(this.st)))}
    backup(now){if(!this.bkDue||!this.st.dep||this.st.phase==='closed'||now-(this.bkAt||0)<1200)return;this.bkDue=false;this.bkAt=now;const{g,...st}=this.st;pub(topics.to(this.st.dep),{t:'yedek',code:this.code,inst:this.inst,ep:st.ep||0,now,st,e:this.E.save?this.E.save():null})}
    priv(pid,d){if(H!==this)return;if(pid===this.pid){P=d;render();return}pub(topics.to(pid),{t:'priv',code:this.code,inst:this.inst,d},true)}
    P(pid){return this.st.players.find(p=>p.pid===pid)}
    onMsg(m){if(!m||typeof m!=='object'||typeof m.pid!=='string'||m.pid.length>20)return;const st=this.st,p=this.P(m.pid);
      if(m.t==='hello'){const nick=clean(m.nick,16);if(!nick)return;
        if(p){p.on=true;this.seen[m.pid]=Date.now();this.sentPriv[m.pid]=null;this.publish();return}
        const same=st.players.find(x=>!x.bot&&x.nick.toLocaleLowerCase('tr-TR')===nick.toLocaleLowerCase('tr-TR'));
        if(same){if(same.pid!==this.pid&&(!same.on||Date.now()-(this.seen[same.pid]||0)>20000)){const o=same.pid;same.pid=m.pid;same.on=true;this.seen[m.pid]=Date.now();if(this.E.migrate)this.E.migrate(o,m.pid);this.sentPriv[m.pid]=null;this.publish();return}
          pub(topics.to(m.pid),{t:'err',msg:'Bu takma ad odada kullanılıyor. Başka bir ad dene.'});return}
        const humans=st.players.length;if(humans>=(cfg.maxPlayers||12)){pub(topics.to(m.pid),{t:'err',msg:`Oda dolu (en fazla ${cfg.maxPlayers} kişi).`});return}
        if(st.phase==='game'&&cfg.noLateJoin){pub(topics.to(m.pid),{t:'err',msg:'Oyun başladı. Bu el bitince oda sahibi yeni oyunu başlattığında katılabilirsin.'});return}
        st.players.push({pid:m.pid,nick,on:true,bot:false,score:0});this.seen[m.pid]=Date.now();if(st.phase==='game'&&this.E.join)this.E.join(m.pid);this.publish();return}
      if(!p)return;this.seen[m.pid]=Date.now();if(!p.on&&!p.bot&&m.t!=='leave'){p.on=true;if(this.E.off)delete this.E.off[m.pid];this.publish()}
      if(m.t==='ping'){if(!p.on){p.on=true;this.publish()}return}
      const host=m.pid===this.pid;
      if(m.t==='close'&&host){this.close();return}
      if(m.t==='bye'&&!host){if(st.phase==='game'&&this.E.leave){this.E.leave(m.pid);p.bot=true;p.on=true}else if(st.phase!=='game'){st.players=st.players.filter(x=>x.pid!==m.pid)}else{p.on=false}this.publish();return}
      if(m.t==='settings'&&host&&st.phase==='lobby'){const s=cfg.sanitize?cfg.sanitize(m.s||{},st.settings):m.s;if(s){st.settings=s;this.publish()}return}
      if(m.t==='kick'&&host&&m.who!==this.pid){const k=this.P(m.who);if(!k)return;if(st.phase==='game'&&this.E.leave&&!k.bot){this.E.leave(m.who);k.bot=true;k.on=true;pub(topics.to(m.who),{t:'kicked'});this.publish();return}
        st.players=st.players.filter(x=>x.pid!==m.who);if(!k.bot)pub(topics.to(m.who),{t:'kicked'});if(this.E.removed)this.E.removed(m.who);this.publish();return}
      if(m.t==='addbot'&&host&&st.phase==='lobby'&&cfg.bots){if(st.players.length>=(cfg.maxPlayers||4))return;const used=st.players.map(x=>x.nick);const n=BOTNAMES.find(b=>!used.includes(b))||('Bilgisayar '+st.players.length);st.players.push({pid:'bot'+Math.random().toString(36).slice(2,8),nick:n,on:true,bot:true,score:0});this.publish();return}
      if(m.t==='start'&&host&&st.phase==='lobby'){const n=st.players.length,h=st.players.filter(x=>!x.bot).length;const need=cfg.canStart?cfg.canStart(st):(n>=(cfg.minPlayers||1)?null:`En az ${cfg.minPlayers} oyuncu gerekiyor.`);if(need){toast(need);return}
        st.players.forEach(x=>x.score=0);st.gameId=this.code+'-'+Date.now().toString(36);st.phase='game';this.E.start(st.players.map(x=>x.pid),st.settings);this.publish();return}
      if(m.t==='lobby'&&host&&st.phase==='game'){st.phase='lobby';st.closeAt=0;if(this.E.reset)this.E.reset();this.publish();return}
      if(m.t==='g'&&typeof m.a==='string'){this.E.onMsg(m.a,m.d||{},p,host,st.phase);return}}
    tick(){if(H!==this){clearInterval(this.loop);return}const st=this.st,now=Date.now();let ch=false;this.backup(now);
      for(const p of st.players){if(p.bot)continue;if(p.pid===this.pid){if(!p.on){p.on=true;ch=true}continue}if(!this.seen[p.pid])this.seen[p.pid]=now;if(p.on&&now-this.seen[p.pid]>28000){p.on=false;ch=true}}
      if(this.E.tick&&st.phase==='game'){if(this.E.tick(now))ch=true}
      if(st.closeAt&&st.phase!=='lobby'&&now>st.closeAt&&st.result&&st.result.gameId===st.gameId){this.close();return}
      if(ch||now-(this.lastPub||0)>8000)this.publish()}
    endGame(rank){const st=this.st;for(const r of rank){const p=this.P(r.pid);if(p)p.score=r.score}st.result={rank,gameId:st.gameId};st.closeAt=Date.now()+AUTO_CLOSE;this.publish()}
    close(){if(this.closed)return;this.closed=true;const st=this.st;st.closed=true;st.phase='closed';this.publish();clearInterval(this.loop);const pids=st.players.map(x=>x.pid),T0=topics;
      setTimeout(()=>{for(const c of[client,...mirrors.map(m=>m.c)])try{c.publish(T0.state,'',{qos:1,retain:true});pids.forEach(id=>c.publish(T0.to(id),'',{qos:1,retain:true}))}catch(e){}},1500);LS.set(K+'_host',null);roomClosed('Odayı kapattın.')}
  }
  /* sayfa yenilenince devam */
  (async()=>{if(!sess||(qCode&&qCode!==sess.code))return;if(mode==='ws'){sess.creating=false;saveSess();wsConnect();return}try{await connect([sess.b||0,0,1,2,3].filter((v,i,a)=>a.indexOf(v)===i))}catch(e){return}
    if(sess.host){const h=LS.get(K+'_host',null);if(!h||h.code!==sess.code||h.pid!==sess.pid)return;if(await newerRoom(sess.code,(h.st&&h.st.ep)||0)){sess.host=false;saveSess();LS.set(K+'_host',null);attach(sess.code);hello();return}H=new Host(h.code,h.pid,sess.nick,h);attach(sess.code);H.publish();openMirrors()}else{attach(sess.code);hello()}})();

  /* paylaşım */
  function link(){const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('oda',sess.code);if(brokerIdx)u.searchParams.set('b',brokerIdx);if(testBroker)u.searchParams.set('broker',testBroker);return u.toString()}
  async function copy(t){try{await navigator.clipboard.writeText(t);toast('Link kopyalandı')}catch(e){prompt('Linki kopyala:',t)}}
  $('#b-start').addEventListener('click',()=>send('start'));
  $('#b-close').addEventListener('click',leaveRoom);
  document.addEventListener('click',e=>{const a=e.target.closest('a.home,a[href="../"],a[href="'+ODA_HOME+'"]');if(!a||!sess||!S)return;if(mode==='ws'){send('bye');return}if(isHost()){e.preventDefault();if(confirm('Oyun Salonuna dönersen oda kapanır. Kapatılsın mı?')){send('close');setTimeout(()=>location.href=ODA_HOME,300)}}else send('bye')},true);
  $('#b-addbot').addEventListener('click',()=>send('addbot'));
  $('#l-players').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;const p=S.players.find(x=>x.pid===b.dataset.k);if(p&&(p.bot||confirm(p.nick+' odadan çıkarılsın mı?')))send('kick',{who:b.dataset.k})});

  /* tepkiler */
  let lastFx=0;function fxSend(e){if(!sess||Date.now()-lastFx<700)return;lastFx=Date.now();pubFx({e,n:sess.nick,pid:sess.pid})}
  function onFx(m){if(window.Sohbet&&m&&Sohbet.recv(m))return;const e=String(m.e||'');if(!['😂','👏','😱','🔥','🤔','❤️'].includes(e))return;const d=document.createElement('div');d.className='floaty';d.style.left=(10+Math.random()*70)+'vw';d.innerHTML=`<b>${e}</b><span>${esc(clean(m.n,16))}</span>`;document.body.appendChild(d);setTimeout(()=>d.remove(),2700)}
if(window.Sohbet)Sohbet.init({send:d=>{if(sess)pubFx(Object.assign(d,{pid:sess.pid,n:sess.nick}))},me:()=>({pid:sess&&sess.pid})});
  document.addEventListener('click',e=>{const b=e.target.closest('.fx button');if(b)fxSend(b.textContent)});

  function show(id){if(id==='s-enter'&&window.Ekran){Ekran.kapat();Ekran.turKapat()}if(window.Sohbet)Sohbet.room(sess&&id!=='s-enter'?sess.code:null);document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));window.scrollTo({top:0})}
  function show2(id){if(!$('#'+id).classList.contains('on'))show(id)}
  const api={get S(){return S},get P(){return P},get me(){return sess&&S?S.players.find(p=>p.pid===sess.pid):null},get pid(){return sess&&sess.pid},get prev(){return prevS},isHost,act,send,hnow,show,toast};
  window.__oda=api;api.rerender=()=>{if(S&&sess)render()};
  let wlock=null;async function keepAwake(){try{if(wlock&&!wlock.released)return;if('wakeLock'in navigator&&document.visibilityState==='visible')wlock=await navigator.wakeLock.request('screen')}catch(e){}}
  function closeBar(){let b=$('#closebar');if(!b){b=document.createElement('div');b.id='closebar';b.style.cssText='position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:96;display:none;align-items:center;gap:8px;background:rgba(15,35,28,.92);color:#fff;border-radius:999px;padding:6px 6px 6px 14px;font:700 13px Outfit,Nunito,sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.35);max-width:calc(100% - 100px)';
      b.innerHTML='<span id="cb-t"></span><button style="min-height:36px;border:0;border-radius:999px;background:#fbf5e9;color:#2a2622;font:800 13px Outfit,sans-serif;padding:0 12px;cursor:pointer;white-space:nowrap" id="cb-b"></button>';document.body.appendChild(b);b.querySelector('#cb-b').onclick=leaveRoom}return b}
  setInterval(()=>{const b=$('#closebar');if(!S||!sess||S.phase!=='game'||!S.result||!S.closeAt){if(b)b.style.display='none';return}const bb=closeBar();const left=Math.max(0,Math.ceil((S.closeAt-hnow())/1000));
    bb.style.display='flex';bb.querySelector('#cb-t').textContent=`Oyun bitti · oda ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')} sonra kapanacak`;bb.querySelector('#cb-b').textContent=isHost()?'Şimdi kapat':'Ayrıl'},1000);
  function render(){if(!S||!sess)return;if(isHost()||S.phase==='game')keepAwake();const hp=$('#hostpin');if(hp)hp.style.display=isHost()&&mode!=='ws'?'':'none';
    if(S.phase==='lobby'){if(window.Ekran){Ekran.kapat();Ekran.turKapat()}show2('s-lobby');renderLobby()}
    else{show2('s-game');try{cfg.render(api)}catch(e){console.error(e)}kutlama()}}
  /* oyun sonu: tüm oyunlarda aynı kutlama ekranı (ortak/ekran.js) */
  function kutlama(){if(!window.Ekran||!S.result||S.result.gameId!==S.gameId||!S.result.rank||!S.result.rank.length)return;
    let x={};try{x=cfg.final?cfg.final(api)||{}:{}}catch(e){console.error(e)}if(x===false)return;
    const rank=x.rank||S.result.rank.map(r=>{const p=S.players.find(q=>q.pid===r.pid);return Object.assign({},r,{nick:r.nick||(p&&p.nick)||'?',bot:r.bot||(p&&p.bot)})});
    Ekran.kutla(Object.assign({oyun:cfg.title,kod:S.code,gameId:S.result.gameId,mePid:sess.pid,meNick:sess.nick,host:isHost(),gecikme:1400,
      onAgain:()=>send('lobby'),onLeave:leaveRoom},x,{rank}))}
  function renderLobby(){const host=isHost();if(window.Ekran)Ekran.paylas($('#l-share'),{baslik:cfg.title,kod:S.code,url:link()});else $('#l-code').textContent=S.code;$('#l-me').textContent=sess.nick+(host?' · oda sahibi':'');
    $('#l-count').textContent=`(${S.players.length}${cfg.maxPlayers?'/'+cfg.maxPlayers:''})`;
    $('#l-players').innerHTML=S.players.map(p=>`<li>${av(p.nick,p.bot)}<span class="nm">${esc(p.nick)}${p.pid===sess.pid?' (sen)':''}</span>${p.pid===S.hostPid?'<span class="tag">oda sahibi</span>':''}${p.bot?'<span class="tag p">bilgisayar</span>':''}${!p.on&&!p.bot?'<span class="tag off">bağlantı yok</span>':''}${host&&p.pid!==sess.pid?`<button class="x" data-k="${esc(p.pid)}" aria-label="Çıkar">✕</button>`:''}</li>`).join('');
    $('#l-botrow').style.display=host&&cfg.bots&&S.players.length<(cfg.maxPlayers||4)?'':'none';
    $('#l-pnote').textContent=cfg.playerNote?cfg.playerNote(S):'';
    if(cfg.settingsHTML){$('#l-set').querySelectorAll('button,input,select').forEach(x=>x.disabled=!host);$('#l-guest').style.display=host?'none':'';if(cfg.showSettings)cfg.showSettings(S.settings,host)}
    if(cfg.renderLobby)cfg.renderLobby(api);
    $('#b-start').style.display=host?'':'none';$('#b-close').textContent=host?'Odayı kapat':'Odadan ayrıl';
    $('#l-wait').textContent=mode==='ws'?(host?'Oyun sunucuda çalışır: telefonun kilitlense ya da bir an internetin gitse de oyun kaldığı yerden sürer.':'Oda sahibinin oyunu başlatması bekleniyor…'):host?'Oyun senin cihazından yönetilir: oyun boyunca bu sayfayı açık tut, telefonu kilitleme.':'Oda sahibinin oyunu başlatması bekleniyor…'}
  api.sendSettings=s=>{if(isHost())send('settings',{s})};
  /* hızlı kanal: oda sahibi saniyede birkaç kez anlık durum yollar (kaybolursa sorun değil) */
  api.fast=obj=>{if(mode==='ws'){if(isHost())wsSend({t:'rt',m:obj});return}if(!isHost()||!topics)return;const s=JSON.stringify(obj);if(client&&!client.disconnecting)try{client.publish(topics.rt,s,{qos:0})}catch(e){}
    mirrors.forEach(m=>{if(m.c&&m.c.connected)try{m.c.publish(topics.rt,s,{qos:0})}catch(e){}})};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S&&(isHost()||S.phase==='game')){wlock=null;keepAwake()}});
  api.mode=()=>mode;if(qp.get('debug')){window.__H=()=>H;window.__C=()=>client}
  return api;
}
})();
