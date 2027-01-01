/* Çarkıfelek · Canlı.
   Asıl yol: oyun Aile Oyun Salonu sunucusunda çalışır (ortak/baglan.js). Sunucuya ulaşılamazsa yedek yol:
   Oda sahibinin tarayıcısı oyunu yönetir ve cevabı yalnızca o bilir; herkes ücretsiz, herkese açık bir MQTT sunucusu üzerinden haberleşir. */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLORS=['#e8452c','#1fae6a','#2f6fe0','#9b3fd6','#f08c00','#0aa3b5','#d6336c','#5c7cfa','#2b8a3e','#e67700'];
const col=s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return COLORS[h%COLORS.length]};
const av=n=>`<span class="av" style="background:${col(n)}">${esc(String(n).charAt(0).toLocaleUpperCase('tr-TR'))}</span>`;
let BROKERS=['wss://mqtt.eclipseprojects.io:443/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt','wss://test.mosquitto.org:8081'];
{const q=new URLSearchParams(location.search).get('brokers');if(q&&/^ws:\/\/localhost/.test(q))BROKERS=q.split(',')}
const PREFIX='carkifelek-canli/v1/';
const rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'ABCDEFGHJKLMNPRSTUVYZ23456789'[b%29]).join('');
const pidGen=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>b.toString(36).padStart(2,'0')).join('').slice(0,14);
const{Host,up,fold,clean,ALPHA,VOWELS,CONS,isL,WHEEL,SEG,TURN_MS,CONS_MS,SOLVE_MS,SPIN_MS,wrapRows,normPuzzle}=MOTOR.cark(PUZ,PUZ_CATS);
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const WCOL=['#e07a5f','#6d9dc5','#81b29a','#f2b66d','#9c89b8','#5fa8a0','#e5989b','#7f8fd1','#90be6d','#d4a373','#c77dab','#60a5c9'];
const lum=h=>{const n=parseInt(h.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;return(.299*r+.587*g+.114*b)};
/* ================= çark çizimi ================= */
function wheelSVG(gid){const small=false;const R=200,parts=[];WHEEL.forEach((v,i)=>{const a0=(i*SEG-90-SEG/2)*Math.PI/180,a1=((i+1)*SEG-90-SEG/2)*Math.PI/180;
  const x0=R+R*Math.cos(a0),y0=R+R*Math.sin(a0),x1=R+R*Math.cos(a1),y1=R+R*Math.sin(a1);
  const fill=v==='İFLAS'?'#2f3150':v==='PAS'?'#fff6e4':WCOL[i%WCOL.length];const tc=v==='PAS'||(v!=='İFLAS'&&lum(fill)>165)?'#2b2d42':'#fff';
  parts.push(`<path d="M${R},${R} L${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 0 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z" fill="${fill}" stroke="#f2c66d" stroke-width="2"/>`);
  if(!small){const label=String(v);const fs=label.length>4?17:label.length>3?19:21;
   parts.push(`<g transform="rotate(${i*SEG} ${R} ${R})"><text x="${R}" y="34" text-anchor="middle" font-family="Outfit,Nunito,sans-serif" font-weight="800" font-size="${fs}" fill="${tc}" transform="rotate(90 ${R} 34)" dominant-baseline="middle" style="letter-spacing:-.5px">${[...label].join('')}</text></g>`)}});
  const dots=Array.from({length:WHEEL.length},(_,i)=>{const a=(i*SEG-90-SEG/2)*Math.PI/180;return`<circle cx="${(R+(R-7)*Math.cos(a)).toFixed(1)}" cy="${(R+(R-7)*Math.sin(a)).toFixed(1)}" r="3.6" fill="#e2bf6a" stroke="#7a5a1f" stroke-width="1.2"/>`}).join('');
  return`<svg viewBox="-8 -8 416 416" aria-hidden="true"><circle cx="200" cy="200" r="206" fill="#b58d45"/><circle cx="200" cy="200" r="203" fill="#f2c66d"/><g id="${gid}">${parts.join('')}${dots}</g></svg>`}
/* text written along the radius: rotate so it reads outward */
$('#heroWheel').innerHTML=wheelSVG('hw');$('#wheel').innerHTML=wheelSVG('wg');

/* ================= ses ve ekran ================= */
const IK=window.IKON||{};function muteLbl(){const m=muted();$('#mute').innerHTML=m?(IK.sesKapali||'🔇'):(IK.sesAcik||'🔊');$('#mute').setAttribute('aria-label',m?'Sesi aç':'Sesi kapat')}
muteLbl();$('#mute').addEventListener('click',()=>{try{localStorage.setItem('aos_mute',muted()?'0':'1')}catch(e){}muteLbl()});
$('#hostpin').innerHTML=(IK.kilit||'')+'Oda sahibisin: oyun bitene kadar bu sayfa açık kalsın';if(IK.kupa)$('#kupa1').innerHTML=IK.kupa;
let wlk=null;async function keepAwake(){try{if(wlk&&!wlk.released)return;if('wakeLock'in navigator&&document.visibilityState==='visible')wlk=await navigator.wakeLock.request('screen')}catch(e){}}
/* ================= büyük yazı ================= */
if(LS.get('cf_big',false))document.body.classList.add('big');
const bigLbl=()=>$('#bigtxt').textContent=document.body.classList.contains('big')?'A−':'A+';bigLbl();
$('#bigtxt').addEventListener('click',()=>{LS.set('cf_big',document.body.classList.toggle('big'));bigLbl()});

/* ================= oturum ================= */
let sess=LS.get('cf_sess',null);
const saveSess=()=>LS.set('cf_sess',sess);
$('#nick').value=LS.get('cf_nick','')||LS.get('aos_nick','')||LS.get('is_nick','')||'';
const qp=new URLSearchParams(location.search);
const qCode=(qp.get('oda')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
const qB=Math.min(BROKERS.length-1,Math.max(0,parseInt(qp.get('b')||'0',10)||0));
const testBroker=qp.get('broker');
if(qCode){$('#code').value=qCode;$('#b-create').style.display='none';$('#b-join').textContent='Oyuna katıl'}

/* ================= bağlantı ================= */
let liveAt=0,BK=null,discSince=0,rebuilding=false;let client=null,brokerIdx=0,S=null,stateAt=0,offset=0,topics=null,H=null,joinTimer=null;
function addScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=()=>window.mqtt?res():rej();s.onerror=rej;document.head.appendChild(s)})}
async function loadLib(){if(window.mqtt)return;for(const u of['https://unpkg.com/mqtt@5.16.1/dist/mqtt.min.js','mqtt.min.js']){try{await addScript(u);return}catch(e){}}throw new Error('lib')}
function connectTo(url){return new Promise((res,rej)=>{const c=mqtt.connect(url,{clientId:'cf_'+pidGen(),clean:true,reconnectPeriod:2000,connectTimeout:7000,keepalive:30});let done=false;const t=setTimeout(()=>{if(!done){done=true;c.end(true);rej(new Error('timeout'))}},8000);c.once('connect',()=>{if(done)return;done=true;clearTimeout(t);res(c)});c.once('error',e=>{if(done)return;done=true;clearTimeout(t);c.end(true);rej(e)})})}
async function connect(order){await loadLib();if(testBroker){client=await connectTo(testBroker);brokerIdx=0;return}let last;for(const i of order){try{client=await connectTo(BROKERS[i]);brokerIdx=i;return}catch(e){last=e}}throw last||new Error('no broker')}
const T=code=>({state:PREFIX+code+'/state',inbox:PREFIX+code+'/in',fx:PREFIX+code+'/fx',to:pid=>PREFIX+code+'/to/'+pid});
function pub(topic,obj,retain){const s=JSON.stringify(obj);if(client)try{client.publish(topic,s,{qos:1,retain:!!retain})}catch(e){}
  if(H&&mirrors.length&&topics&&topic!==topics.inbox)mirrors.forEach(m=>{if(m.c&&m.c.connected)try{m.c.publish(topic,s,{qos:1,retain:!!retain})}catch(e){}})}
/* Oda sahibi odayı tüm sunucularda birden açar: bir oyuncunun bağlantısı bir sunucuda reddedilirse (ör. aynı evden çok bağlantı) diğerinden girer */
let mirrors=[],mirCode=null;
function mirrorOk(){return H&&topics&&sess&&!testBroker}
function openMirrors(){if(!mirrorOk())return;if(mirCode!==topics.inbox){closeMirrors();mirCode=topics.inbox}const tp=topics;
  BROKERS.forEach((url,i)=>{if(i===brokerIdx||mirrors.some(m=>m.i===i))return;const m={i,c:null};mirrors.push(m);
    connectTo(url).then(c=>{if(!mirrors.includes(m)||topics!==tp){try{c.end(true)}catch(e){}return}m.c=c;const sub=()=>c.subscribe([tp.inbox,tp.fx],{qos:1});sub();
      c.on('message',(t,buf)=>{if(!mirrorOk()||topics!==tp)return;let x;try{x=JSON.parse(buf.toString())}catch(e){return}if(t===tp.inbox)H.onMsg(x);else if(t===tp.fx&&!x.rl&&x.pid!==sess.pid){onFx(x);relayFx(x,i)}});
      c.on('connect',()=>{if(mirrorOk()){sub();H.publish()}});if(mirrorOk())H.publish()}).catch(()=>{const k=mirrors.indexOf(m);if(k>=0)mirrors.splice(k,1)})})}
function closeMirrors(){mirrors.forEach(m=>{try{if(m.c){m.c.removeAllListeners();m.c.end(true)}}catch(e){}});mirrors=[];mirCode=null}
function relayFx(x,src){if(!topics)return;const s=JSON.stringify(Object.assign({},x,{rl:1}));if(src!==brokerIdx&&client)try{client.publish(topics.fx,s,{qos:0})}catch(e){}
  mirrors.forEach(m=>{if(m.i!==src&&m.c&&m.c.connected)try{m.c.publish(topics.fx,s,{qos:0})}catch(e){}})}
setInterval(()=>{if(mirrorOk())openMirrors();else if(mirrors.length&&!H)setTimeout(()=>{if(!H)closeMirrors()},2500)},4000);

let connMsg=null;function setConn(m){connMsg=m;updConn()}
function updConn(){const b=$('#conn');let m=connMsg;if(!m&&S&&!H&&liveAt&&Date.now()-liveAt>20000&&S.phase==='play')m=sess&&sess.ws?'Sunucuya ulaşılamıyor, yeniden bağlanılıyor…':'Oda sahibine ulaşılamıyor, bekleniyor…';if(!connMsg&&hostGone())m=null;b.style.display=m?'block':'none';if(m)b.textContent=m}

function attachClient(code){
  topics=T(code);
  const subs=[topics.state,topics.fx,topics.to(sess.pid)];if(H)subs.push(topics.inbox);
  client.subscribe(subs,{qos:1});
  /* yalnız kendi dinleyicilerimizi kaldır: kütüphanenin iç dinleyicileri silinirse yeniden bağlanınca abonelikler geri gelmiyor ve oyun donuyor */
  (client.__own||[]).forEach(([e,f])=>client.removeListener(e,f));client.__own=[];const on=(e,f)=>{client.__own.push([e,f]);client.on(e,f)};
  on('message',(t,buf,pk)=>{if(!topics||!sess)return;let m;try{m=JSON.parse(buf.toString())}catch(e){return}
    if(t===topics.state){if(!H)onState(m,pk&&pk.retain);else if(m&&m.code===H.code&&!m.closed&&(m.ep||0)>(H.st.ep||0))demote(m);else if(m&&m.code===H.code&&!m.closed&&(m.ep||0)<(H.st.ep||0)&&Date.now()-(H.lastPub||0)>300)H.publish()}
    else if(t===topics.fx){if(H){if(m&&m.rl)return;onFx(m);if(m&&m.pid!==sess.pid)relayFx(m,brokerIdx)}else onFx(m)}
    else if(t===topics.to(sess.pid)){if(m.t==='err'){wsBit();clearTimeout(joinTimer);$('#e-enter').textContent=m.msg;sess=null;saveSess();show('s-enter')}else if(m.t==='kicked')kicked();else if(m.t==='note'&&m.d&&m.d.toast)toast(m.d.toast);else if(m.t==='pzok')pzInfo(m);else if(m.t==='yedek'&&m.code===sess.code&&m.st&&(!BK||(m.ep||0)>=(BK.ep||0)))BK=m}
    else if(H&&t===topics.inbox)H.onMsg(m)});
  on('offline',()=>{setConn('Bağlantı koptu, yeniden bağlanılıyor…');if(!discSince)discSince=Date.now()});on('close',()=>{if(!discSince)discSince=Date.now()});
  
  on('connect',()=>{discSince=0;setConn(null);if(H){client.subscribe(topics.inbox,{qos:1});H.publish()}hello()});
}
/* telefon uykusundan ya da kopmadan dönüş: kütüphane kendiliğinden bağlanamazsa bağlantıyı sıfırdan kur */
async function rebuild(){if(client&&client.ws){client.tazele();return}if(rebuilding||!sess||!topics)return;rebuilding=true;setConn('Yeniden bağlanılıyor…');const code=sess.code;
  try{try{client.removeAllListeners();client.end(true)}catch(e){}closeMirrors();await connect([brokerIdx,...[0,1,2,3].filter(i=>i!==brokerIdx)]);if(!sess||sess.code!==code){rebuilding=false;return}discSince=0;attachClient(code);setConn(null);if(H)H.publish();hello()}
  catch(e){discSince=Date.now();setConn('Bağlantı kurulamadı, tekrar deneniyor…')}rebuilding=false}
setInterval(()=>{if(sess&&topics&&client&&!client.connected&&discSince&&Date.now()-discSince>8000)rebuild()},3000);
let lastWake=0;function wakeUp(){if(!sess||!topics||!client)return;const n=Date.now();if(n-lastWake<3000)return;lastWake=n;if(client.ws){client.tazele();return}if(!client.connected||(!isHost()&&stateAt&&n-stateAt>15000)){rebuild();return}hello();if(H)H.publish()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wakeUp()});['online','pageshow','focus'].forEach(x=>window.addEventListener(x,wakeUp));
/* ---------- odayı devralma: oda sahibi kaybolursa yedeği tutan oyuncu oyunu kaldığı yerden sürdürür ---------- */
function demote(m){const h=H;H=null;clearInterval(h.loop);clearTimeout(h.timer);closeMirrors();sess.host=false;saveSess();LS.set('cf_host',null);try{client.unsubscribe(topics.inbox)}catch(e){}S=null;BK=null;onState(m,false);hello();
  const n=m.players&&m.players.find(p=>p.pid===m.hostPid);toast(`Sen yokken oyunu ${n?n.nick:'başka biri'} sürdürdü. Oyuncu olarak devam ediyorsun.`)}
const shift=(o,d)=>{if(typeof o==='number')return o>1.6e12&&o<4e12?o+d:o;if(Array.isArray(o))return o.map(x=>shift(x,d));if(o&&typeof o==='object'){const r={};for(const k in o)r[k]=shift(o[k],d);return r}return o};
const hostGone=()=>!!(S&&sess&&!sess.ws&&!isHost()&&liveAt&&Date.now()-liveAt>25000&&client&&client.connected);
const canTake=()=>hostGone()&&BK&&BK.code===sess.code&&(BK.ep||0)===(S.ep||0);
function takeOver(){if(!canTake())return;const b=BK;BK=null;const sv=shift({st:b.st,h:b.h},Date.now()-b.now),old=sv.st.hostPid;sv.st.hostPid=sess.pid;sv.st.ep=(b.st.ep||0)+1;const o=sv.st.players.find(p=>p.pid===old);if(o)o.on=false;const me=sv.st.players.find(p=>p.pid===sess.pid);if(!me)return;me.on=true;
  sess.host=true;saveSess();S=null;H=new Host(sess.code,sess.pid,sess.nick,sv,NET);client.subscribe(topics.inbox,{qos:1});H.publish();openMirrors();toast('Oyunu artık sen yönetiyorsun. Bu sayfayı açık tut.')}
setInterval(()=>{let b=$('#devral');if(!hostGone()){if(b)b.style.display='none';return}
  if(!b){b=document.createElement('div');b.id='devral';b.setAttribute('role','alert');b.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:120;max-width:460px;margin:0 auto;background:#fbf5e9;color:#2a2622;border-radius:20px;padding:14px 16px;box-shadow:0 14px 34px rgba(0,0,0,.5);font:700 16px/1.4 Outfit,Nunito,sans-serif;text-align:center';
    b.innerHTML='<div id="dv-t"></div><button id="dv-b" style="margin-top:10px;min-height:50px;width:100%;border:0;border-radius:14px;background:#1f5446;color:#fbf5e9;font:800 17px Outfit,sans-serif;cursor:pointer">Oyunu ben sürdüreyim</button>';document.body.appendChild(b);b.querySelector('#dv-b').onclick=takeOver}
  const n=(S.players.find(p=>p.pid===S.hostPid)||{}).nick||'Oda sahibi',d=S.players.find(p=>p.pid===S.dep),t=canTake();b.style.display='';
  b.querySelector('#dv-t').textContent=t?`${n} bağlantıyı kaybetti. Beklemek istemezsen oyun kaldığı yerden sende devam edebilir.`:d&&d.pid!==sess.pid?`${n} bağlantıyı kaybetti. ${d.nick} kendi telefonundan oyunu sürdürebilir.`:`${n} bağlantıyı kaybetti, dönmesi bekleniyor…`;b.querySelector('#dv-b').style.display=t?'':'none'},1000);
function newerRoom(code,ep){return new Promise(res=>{const t=T(code).state;let done=false;const fin=v=>{if(done)return;done=true;client.removeListener('message',f);try{client.unsubscribe(t)}catch(e){}res(v)};
  const f=(tp,buf)=>{if(tp!==t)return;let m;try{m=JSON.parse(buf.toString())}catch(e){return}fin(!m.closed&&(m.ep||0)>ep)};client.on('message',f);client.subscribe(t,{qos:1});setTimeout(()=>fin(false),1800)})}
function hello(){if(sess&&topics&&!H)pub(topics.inbox,{t:'hello',pid:sess.pid,nick:sess.nick})}
setInterval(()=>{if(sess&&topics&&!H&&!sess.ws)pub(topics.inbox,{t:'ping',pid:sess.pid})},8000);
function send(t,extra){if(!sess)return;const m=Object.assign({t,pid:sess.pid},extra||{});if(H)H.onMsg(m);else if(topics)pub(topics.inbox,m)}
const isHost=()=>!!(sess&&(H?H.pid===sess.pid:sess.ws&&S&&S.hostPid===sess.pid));
/* sunucu bağlantısını bitir (odadan çıkınca) */
function wsBit(){if(client&&client.ws){const c=client;client=null;c.end()}}
function roomClosed(msg){try{if(client&&topics)client.unsubscribe([topics.state,topics.fx,topics.inbox,topics.to(sess?sess.pid:'x')])}catch(e){}wsBit();sess=null;saveSess();S=null;topics=null;show('s-enter');$('#e-enter').textContent=msg||'Oda kapandı.';const b=$('#closebar');if(b)b.style.display='none'}
function leaveRoom(){if(!sess)return;if(isHost()){if(!confirm('Odayı kapatmak istiyor musun? Herkes odadan çıkar.'))return;if(H)H.close();else{send('close');setTimeout(()=>{if(sess)roomClosed('Odayı kapattın.')},1500)}}else{send('bye');roomClosed('Odadan ayrıldın.')}}
setInterval(()=>{let b=$('#closebar');if(!S||!sess||S.phase!=='final'||!S.closeAt){if(b)b.style.display='none';return}
  if(!b){b=document.createElement('div');b.id='closebar';b.style.cssText='position:fixed;left:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:96;display:none;align-items:center;gap:8px;background:rgba(15,35,28,.92);color:#fff;border-radius:999px;padding:6px 6px 6px 14px;font:700 13px Outfit,Nunito,sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.35);max-width:calc(100% - 160px)';
    b.innerHTML='<span id="cb-t"></span><button id="cb-b" style="min-height:36px;border:0;border-radius:999px;background:#fbf5e9;color:#2a2622;font:800 13px Outfit,sans-serif;padding:0 12px;cursor:pointer;white-space:nowrap"></button>';document.body.appendChild(b);b.querySelector('#cb-b').onclick=leaveRoom}
  const left=Math.max(0,Math.ceil((S.closeAt-(Date.now()-offset))/1000));b.style.display='flex';b.querySelector('#cb-t').textContent=`Oyun bitti · oda ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')} sonra kapanacak`;b.querySelector('#cb-b').textContent=isHost()?'Şimdi kapat':'Ayrıl'},1000);
function kicked(){wsBit();sess=null;saveSess();S=null;show('s-enter');$('#e-enter').textContent='Odadan çıkarıldın.'}
function onState(m,ret){if(!m||!m.code||!sess||m.code!==sess.code)return;if(S&&(m.ep||0)<(S.ep||0))return;if(S&&!m.closed&&(m.ep||0)===(S.ep||0)&&m.now&&S.now&&m.now<S.now)return;if(m.closed){if(!H)roomClosed(isHost()?'Odayı kapattın.':'Oda sahibi odayı kapattı. Yeni bir oyun için yeni oda kurulabilir.');return}
  if(m.players&&!m.players.some(p=>p.pid===sess.pid)){if(S&&S.players.some(p=>p.pid===sess.pid))return kicked();hello();return}
  clearTimeout(joinTimer);if(!S||!ret||m.ep!==S.ep||m.now>S.now)liveAt=Date.now();const prev=S;S=m;stateAt=Date.now();if(m.now&&(!ret||!stateAt))offset=Date.now()-m.now;stateAt=Date.now();render(prev)}
const hnow=()=>Date.now()-offset;

async function enter(create){
  const nick=clean($('#nick').value,16);if(!nick){$('#e-enter').textContent='Takma adını yaz.';return}
  let code=create?rid(5):$('#code').value.toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!create&&code.length<4){$('#e-enter').textContent='Oda kodunu yaz.';return}
  LS.set('cf_nick',nick);$('#e-enter').textContent='Bağlanıyor…';
  $('#b-join').disabled=$('#b-create').disabled=true;
  /* önce oyun sunucusu; ulaşılamazsa ya da oda eski yöntemle kurulduysa yedek yol */
  if(window.Baglan&&Baglan.acik&&!testBroker){const od=LS.get('cf_sess',null);let r=null;
    for(let k=0;k<3;k++){const pid=od&&od.code===code&&od.nick===nick?od.pid:pidGen();r=await Baglan.gir({oyun:'cark',code,pid,nick,create,T});
      if(r.client){wsBit();client=r.client;S=null;H=null;sess={code,nick,pid,ws:1};saveSess();$('#b-join').disabled=$('#b-create').disabled=false;$('#e-enter').textContent='';attachClient(code);hello();return}
      if(create&&r.kod==='dolu'){code=rid(5);continue}break}
    if(r.msg&&r.kod!=='yok'){$('#e-enter').textContent=r.msg;$('#b-join').disabled=$('#b-create').disabled=false;return}}
  try{await connect(create?[0,1,2,3]:[qB,...[0,1,2,3].filter(i=>i!==qB)])}catch(e){$('#e-enter').textContent='Sunucuya bağlanılamadı. İnternetini kontrol edip tekrar dene.';$('#b-join').disabled=$('#b-create').disabled=false;return}
  $('#b-join').disabled=$('#b-create').disabled=false;
  const old=LS.get('cf_sess',null);
  sess={code,nick,pid:(old&&old.code===code&&old.nick===nick)?old.pid:pidGen(),host:create,b:brokerIdx};saveSess();
  if(H){clearInterval(H.loop);H=null}if(create){H=new Host(code,sess.pid,nick,null,NET)}
  attachClient(code);
  if(create){H.publish()}else{$('#e-enter').textContent='Odaya katılınıyor…';hello();joinTimer=setTimeout(()=>{$('#e-enter').textContent='Oda bulunamadı. Kodu ve linki kontrol et; oda sahibinin sayfası açık olmalı.'},12000)}
}
$('#f-enter').addEventListener('submit',e=>{e.preventDefault();enter(false)});
$('#b-create').addEventListener('click',()=>enter(true));
/* açık odalar listesinden gelindiyse ve takma ad belliyse doğrudan gir */
if(qCode&&qp.get('gir')&&$('#nick').value&&!(sess&&sess.code===qCode))setTimeout(()=>enter(false),0);

/* yedek yolda oda sahibinin tarayıcısı motoru bu bağlantıyla çalıştırır */
const NET={alive:h=>H===h,
  state(h,st){pub(topics.state,st,true);LS.set('cf_host',h.kayit());onState(JSON.parse(JSON.stringify(st)))},
  to(pid,o){if(sess&&pid===sess.pid){if(o.t==='pzok')pzInfo(o);return}pub(topics.to(pid),o)},
  recent:gecmis,addRecent,
  closed(h){const T0=topics,ids=h.st.players.map(x=>x.pid),MC=mirrors.map(m=>m.c).filter(Boolean),c0=client;setTimeout(()=>{for(const c of[c0,...MC])try{c.publish(T0.state,'',{qos:1,retain:true});ids.forEach(id=>c.publish(T0.to(id),'',{qos:1,retain:true}))}catch(e){}},1500);LS.set('cf_host',null);H=null;roomClosed('Odayı kapattın.')}};
/* bu telefonda son 30 günde çıkan bulmacalar: {metin: zaman} */
function gecmis(){let g=LS.get('cf_gecmis',null);const n=Date.now();if(!g||typeof g!=='object'){g={};(LS.get('cf_recent',[])||[]).forEach(t=>g[t]=n-15*864e5)}for(const k in g)if(n-g[k]>30*864e5)delete g[k];return g}
function addRecent(t){const g=gecmis();g[t]=Date.now();LS.set('cf_gecmis',g)}

/* oda sahibi sayfayı yenilerse kaldığı yerden devam */
(async()=>{const h=LS.get('cf_host',null);if(!sess||!sess.host||!h||h.code!==sess.code||h.pid!==sess.pid)return;
  try{await connect([sess.b||0,0,1,2,3])}catch(e){return}if(await newerRoom(sess.code,(h.st&&h.st.ep)||0)){sess.host=false;saveSess();LS.set('cf_host',null);attachClient(sess.code);hello();return}H=new Host(h.code,h.pid,sess.nick,h,NET);attachClient(sess.code);H.publish()})();
/* oyuncu sayfayı yenilerse odaya geri dön */
(async()=>{if(!sess||sess.host||(qCode&&qCode!==sess.code))return;
  if(sess.ws){if(!window.Baglan||!Baglan.acik)return;const r=await Baglan.gir({oyun:'cark',code:sess.code,pid:sess.pid,nick:sess.nick,T,israr:true});if(r.client&&sess){client=r.client;attachClient(sess.code);hello()}else if(r.msg){sess=null;saveSess();if(!qCode)$('#e-enter').textContent=r.kod==='yok'?'Önceki oda kapanmış.':r.msg}return}
  try{await connect([sess.b||0,0,1,2,3])}catch(e){return}attachClient(sess.code);hello()})();

/* ================= ses ================= */
function muted(){try{return localStorage.getItem('aos_mute')==='1'}catch(e){return false}}
/* ortak ses motoru: tek AudioContext; telefon durdurursa (kilit, bildirim, uygulama değişimi) ilk fırsatta yeniden açılır */
window.AOS_AC=window.AOS_AC||(function(){let C=null;const K=window.AudioContext||window.webkitAudioContext;
  function ac(){if(!K)return null;try{if(!C||C.state==='closed')C=new K();if(C.state!=='running')C.resume().catch(()=>{})}catch(e){}return C}
  const wake=()=>{if(C&&C.state!=='running'){try{C.resume().catch(()=>{})}catch(e){}}};
  ['pointerdown','touchend','keydown','click'].forEach(e=>document.addEventListener(e,()=>ac(),true));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});window.addEventListener('pageshow',wake);window.addEventListener('focus',wake);
  setInterval(()=>{if(!document.hidden)wake()},4000);
  return ac})();
let AC=null;function peg(){if(muted())return;try{AC=(window.AOS_AC&&AOS_AC())||AC||new(window.AudioContext||window.webkitAudioContext)();const n=Math.floor(AC.sampleRate*.025),b=AC.createBuffer(1,n,AC.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=3500;f.Q.value=2;g.gain.value=.8;s.connect(f);f.connect(g);g.connect(AC.destination);s.start()}catch(e){}}
function beep(f,d,v=.1,type='sine'){if(muted())return;try{AC=(window.AOS_AC&&AOS_AC())||AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
const sDing=()=>{beep(880,.15);setTimeout(()=>beep(1320,.25),120)};
const sBuzz=()=>beep(130,.4,.12,'sawtooth');
/* "daaat": kısık trompet sesi. notalar: [başlangıç sn, süre sn, frekans, bitiş frekansı] */
function daat(notalar,v=.3){if(muted())return;try{AC=(window.AOS_AC&&AOS_AC())||AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();daatCal(AC,notalar,v)}catch(e){}}
function daatCal(A,notalar,v){const t0=A.currentTime+.02;for(const[bas,sure,f,son]of notalar){const t=t0+bas,b=t+sure,g=A.createGain(),lp=A.createBiquadFilter();
  lp.type='lowpass';lp.Q.value=4;lp.frequency.setValueAtTime(350,t);lp.frequency.linearRampToValueAtTime(1900,t+Math.min(.12,sure*.35));lp.frequency.linearRampToValueAtTime(600,b);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.025);g.gain.setValueAtTime(v,Math.max(t+.03,b-.12));g.gain.linearRampToValueAtTime(.0001,b);lp.connect(g);g.connect(A.destination);
  const tit=A.createOscillator(),td=A.createGain();tit.frequency.value=6;td.gain.setValueAtTime(0,t);td.gain.linearRampToValueAtTime(sure>.5?f*.03:0,b);tit.connect(td);tit.start(t);tit.stop(b);
  for(const k of[1,1.006,.5]){const o=A.createOscillator(),og=A.createGain();o.type='sawtooth';og.gain.value=k===.5?.5:.4;o.frequency.setValueAtTime(f*k,t);o.frequency.setValueAtTime(f*k,t+sure*.35);o.frequency.linearRampToValueAtTime(son*k,b);td.connect(o.frequency);o.connect(og);og.connect(lp);o.start(t);o.stop(b)}}}
const sPas=()=>daat([[0,.75,233,196]]);
const sIflas=()=>daat([[0,.3,294,290],[.34,.3,277,273],[.68,.3,262,258],[1.02,1.35,247,175]]);
/* alkış: birbirine karışan yüzlerce kısa el çırpma; bir kez hesaplanıp saklanır */
const alkisB={};
function alkisYap(A,sn){const R=A.sampleRate,n=Math.floor(R*sn),b=A.createBuffer(2,n,R);
  for(let c=0;c<2;c++){const d=b.getChannelData(c),kisi=Array.from({length:26},()=>({h:.15+Math.random()*.09,f:Math.random()*.2,w:2*Math.PI*(900+Math.random()*1500)/R,g:.25+Math.random()*.75}));
    for(const k of kisi)for(let t=k.f*sn*.25;t<sn-.05;t+=k.h*(.85+Math.random()*.3)){const i0=Math.floor(t*R),L=Math.floor(R*.028),x=t/sn,zarf=Math.min(1,x*8+.25)*(x>.6?Math.pow((1-x)/.4,1.3):1),r=.94,a1=2*r*Math.cos(k.w),a2=-r*r;let y1=0,y2=0;
      for(let i=0;i<L&&i0+i<n;i++){const y=(Math.random()*2-1)*Math.exp(-i/(R*.0045))+a1*y1+a2*y2;y2=y1;y1=y;d[i0+i]+=y*k.g*zarf*.05}}}
  return b}
function sesAc(){if(muted())return null;try{AC=(window.AOS_AC&&AOS_AC())||AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}catch(e){return null}}
function alkis(sn,v=.8){const A=sesAc();if(!A)return;try{const s=A.createBufferSource(),g=A.createGain();s.buffer=alkisB[sn]=alkisB[sn]||alkisYap(A,sn);g.gain.value=v;s.connect(g);g.connect(A.destination);s.start()}catch(e){}}
/* ıslık: 0 = "fiyuv fiyuu", 1 = uzun tribün ıslığı */
function islik(tur){const A=sesAc();if(A)try{islikCal(A,tur)}catch(e){}}
function islikCal(A,tur){const t0=A.currentTime+.02,P=tur?[[0,.9,[2100,2900,2850,2300]]]:[[0,.32,[1500,2300,3000]],[.42,.6,[1600,2900,2000,1300]]];
  for(const[bas,sure,F]of P){const t=t0+bas,o=A.createOscillator(),g=A.createGain(),l=A.createOscillator(),lg=A.createGain();o.frequency.setValueAtTime(F[0],t);F.slice(1).forEach((f,i)=>o.frequency.linearRampToValueAtTime(f,t+sure*(i+1)/(F.length-1)));
    l.frequency.value=tur?28:9;lg.gain.value=tur?90:25;l.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.11,t+.05);g.gain.setValueAtTime(.11,t+sure*.75);g.gain.linearRampToValueAtTime(.0001,t+sure);o.connect(g);g.connect(A.destination);o.start(t);l.start(t);o.stop(t+sure+.02);l.stop(t+sure+.02)}}
/* oyun bitince: fanfar, alkış, ıslıklar, art arda konfeti ve havai fişek */
function kutlama(){alkis(6,.9);
  [[500,0],[1500,1],[2700,0],[3900,1]].forEach(([ms,t])=>setTimeout(()=>islik(t),ms));if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  for(let i=0;i<9;i++)setTimeout(()=>{if(S&&S.phase==='final')fisek()},400+i*600)}
function fisek(){const d=document.createElement('div'),r=['#ffc93c','#ff7a8a','#7fd0ff','#8be0a0','#fff'][Math.floor(Math.random()*5)];d.className='fisek';d.style.cssText=`left:${10+Math.random()*80}vw;top:${8+Math.random()*42}vh;color:${r}`;
  d.innerHTML=Array.from({length:14},(_,i)=>`<i style="--a:${i*360/14}deg;--u:${60+Math.random()*50}px"></i>`).join('');document.body.appendChild(d);setTimeout(()=>d.remove(),1300)}
const sWin=()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.3,.1,'triangle'),i*130));
const sTick=()=>{peg();const p=$('.pointer');if(p){p.style.setProperty('--pr','-14deg');clearTimeout(sTick.t);sTick.t=setTimeout(()=>p.style.setProperty('--pr','0deg'),70)}};

/* ================= ekran ================= */
function show(id){if(id==='s-enter'&&window.Ekran){Ekran.kapat();Ekran.turKapat()}if(window.Sohbet)Sohbet.room(sess&&id!=='s-enter'?sess.code:null);document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));window.scrollTo({top:0})}
function toast(t){const d=document.createElement('div');d.textContent=t;$('#toasts').appendChild(d);setTimeout(()=>d.remove(),3500)}
function link(){const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('oda',sess.code);if(brokerIdx&&!sess.ws)u.searchParams.set('b',brokerIdx);if(testBroker)u.searchParams.set('broker',testBroker);return u.toString()}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Link kopyalandı')}catch(e){prompt('Linki kopyala:',t)}}

let lastPhase=null,lastLog=-1,lastBoard=null,wheelAngle=0,spinAnim=null,lastSpin=0,lastRoundShown=null;
function render(prev){if(!S||!sess)return;const bl=$('#b-leave');if(bl)bl.textContent=isHost()?'Odayı kapat':'Odadan ayrıl';const ph=S.phase;$('#hostpin').style.display=H?'':'none';if(isHost()||ph==='play')keepAwake();
  $('#hostbar').style.display=isHost()&&ph==='play'?'flex':'none';dalgaBtn();
  if(ph==='lobby'){show2('s-lobby');renderLobby()}
  else if(ph==='play'||ph==='roundEnd'){show2('s-play');renderPlay(prev);renderRound()}
  else if(ph==='final'){if(!$('#s-play').classList.contains('on')){show('s-play');try{renderPlay(prev)}catch(e){}}renderFinal()}
  if(ph!=='roundEnd'&&window.Ekran)Ekran.turKapat();if(ph!=='final'&&window.Ekran)Ekran.kapat();
  lastPhase=ph}
function show2(id){if(!$('#'+id).classList.contains('on'))show(id)}

/* lobi */
const catsEl=$('#l-cats');catsEl.innerHTML=Object.entries(PUZ_CATS).map(([k,v])=>`<button data-c="${k}">${v}</button>`).join('');
function curSettings(){return{rounds:+($('#l-rounds button.on')?.dataset.v||4),vowel:+($('#l-vowel button.on')?.dataset.v||250),cats:[...document.querySelectorAll('#l-cats button.on')].map(b=>b.dataset.c),timer:$('#l-timer').checked,pres:$('#l-pres').checked,dalga:$('#l-dalga').checked,p18:$('#l-dalga').checked&&$('#l-p18').checked}}
function sendSettings(){if(isHost())send('settings',curSettings())}
document.querySelectorAll('#l-rounds button,#l-vowel button').forEach(b=>b.addEventListener('click',()=>{b.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));sendSettings()}));
catsEl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;b.classList.toggle('on');if(!catsEl.querySelector('.on'))b.classList.add('on');sendSettings()});
$('#l-timer').addEventListener('change',sendSettings);$('#l-dalga').addEventListener('change',()=>{if($('#l-dalga').checked)konus('Dalga modu açık');$('#w-p18').style.display=$('#l-dalga').checked?'':'none';sendSettings()});$('#l-p18').addEventListener('change',sendSettings);
$('#b-dalga').addEventListener('click',()=>{if(S&&!S.settings.dalga)konus('Dalga modu açık');send('dalga')});$('#b-p18').addEventListener('click',()=>send('p18'));$('#l-pres').addEventListener('change',sendSettings);
$('#b-start').addEventListener('click',()=>send('start',sess&&sess.ws?{recent:Object.entries(gecmis()).sort((a,b)=>a[1]-b[1]).slice(-300).map(x=>x[0])}:{}));
$('#b-leave').addEventListener('click',leaveRoom);
document.addEventListener('click',e=>{const a=e.target.closest('a.home');if(!a||!sess||!S)return;if(sess.ws){send('bye');return}if(isHost()){e.preventDefault();if(confirm('Oyun Salonuna dönersen oda kapanır. Kapatılsın mı?')){H.close();setTimeout(()=>location.href='../',300)}}else send('bye')},true);
$('#b-pz').addEventListener('click',()=>{if(/[qwxQWX]/.test($('#pz-text').value)){$('#e-pz').textContent='Türkçede Q, W, X harfleri yok; bu harfleri kullanmadan yaz.';return}const txt=normPuzzle($('#pz-text').value);if(!txt||!wrapRows(txt)){$('#e-pz').textContent='Kelimeler en fazla 12 harf olmalı ve tahtaya (4 satır) sığmalı.';return}$('#e-pz').textContent='';const ct=clean($('#pz-cat').value,24);send('addpz',{text:txt,cat:ct});const L=mine().filter(x=>x.t!==txt);L.unshift({t:txt,c:ct});LS.set('cf_mine',L.slice(0,30));added.add(txt);$('#pz-text').value='';renderMine()});
/* daha önce yazılan bulmacalar bu cihazda saklanır; yeni odada tek dokunuşla eklenir */
const mine=()=>{const a=LS.get('cf_mine',[]);return Array.isArray(a)?a:[]};let added=new Set(),addedRoom=null;
function renderMine(){const L=mine(),b=$('#pz-mine');if(S&&S.code!==addedRoom){addedRoom=S.code;added=new Set()}const left=L.filter(x=>!added.has(x.t));b.style.display=left.length?'':'none';b.textContent=`Kayıtlı bulmacalarımı ekle (${Math.min(10,left.length)})`;
  /* kayıtlı bulmacaların listesi: tek tek ya da hepsi silinebilir */
  const k=$('#pz-kayit');k.style.display=L.length?'':'none';$('#pz-ksum').textContent=`Kayıtlı bulmacalarım (${L.length})`;
  $('#pz-list').innerHTML=L.map((x,i)=>`<li><div>${esc(x.t)}${x.c?`<small>${esc(x.c)}</small>`:''}</div><button data-i="${i}" aria-label="${esc(x.t)} bulmacasını sil" title="Sil">🗑</button></li>`).join('')}
$('#pz-list').addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(!b)return;const L=mine(),x=L[+b.dataset.i];if(!x)return;
  if(!confirm(`"${x.t}" kayıtlı bulmacalarından silinsin mi?`))return;LS.set('cf_mine',L.filter(y=>y.t!==x.t));$('#pz-info').textContent='Bulmaca silindi.';renderMine()});
$('#pz-delall').addEventListener('click',()=>{const n=mine().length;if(!n)return;if(!confirm(`Bu telefonda kayıtlı ${n} bulmacanın hepsi silinsin mi? Bu geri alınamaz.`))return;LS.set('cf_mine',[]);$('#pz-info').textContent='Kayıtlı bulmacaların silindi.';renderMine()});
$('#pz-mine').addEventListener('click',()=>{const n=(S&&S.pz[sess.pid])||0;mine().filter(x=>!added.has(x.t)).slice(0,Math.max(0,10-n)).forEach(x=>{added.add(x.t);send('addpz',{text:x.t,cat:x.c})});renderMine()});
$('#b-pzclr').addEventListener('click',()=>{added=new Set();send('clrpz');renderMine()});
function pzInfo(m){if(!m.ok){$('#e-pz').textContent='Bu bulmaca tahtaya sığmıyor.';return}$('#pz-info').textContent=m.clr?'Bulmacaların bu odadan geri çekildi.':`Eklendi! Senin ${m.n} bulmacan sırada. Kimseye göstermedik 🤫`}
function renderLobby(){const host=isHost(),s=S.settings;renderMine();
  if(window.Ekran)Ekran.paylas($('#l-share'),{baslik:'Çarkıfelek',kod:S.code,url:link()});else $('#l-code').textContent=S.code;$('#l-me').innerHTML=esc(sess.nick)+(host?' · oda sahibi':'');
  const real=S.players.filter(p=>!p.pres);$('#l-count').textContent=`(${S.players.length})`;
  $('#l-players').innerHTML=S.players.map(p=>`<li>${av(p.nick)}<span class="nm">${esc(p.nick)}${p.on?'':' <span class="mut">(çevrimdışı)</span>'}</span>${p.pid===S.hostPid?'<span class="tag">oda sahibi</span>':''}${p.pres?'<span class="tag p">sunucu</span>':''}${S.pz[p.pid]?`<span class="tag p">✍️ ${S.pz[p.pid]}</span>`:''}${host&&p.pid!==sess.pid?`<button data-k="${p.pid}" aria-label="Çıkar">✕</button>`:''}</li>`).join('');
  $('#l-players').querySelectorAll('button[data-k]').forEach(b=>b.onclick=()=>{if(confirm('Bu oyuncu odadan çıkarılsın mı?'))send('kick',{who:b.dataset.k})});
  $('#l-hostonly').style.display=host?'':'none';$('#l-guestnote').style.display=host?'none':'';
  document.querySelectorAll('#l-rounds button').forEach(b=>b.classList.toggle('on',+b.dataset.v===s.rounds));
  document.querySelectorAll('#l-vowel button').forEach(b=>b.classList.toggle('on',+b.dataset.v===s.vowel));
  document.querySelectorAll('#l-cats button').forEach(b=>b.classList.toggle('on',s.cats.includes(b.dataset.c)));
  $('#l-timer').checked=s.timer;$('#l-dalga').checked=!!s.dalga;$('#l-p18').checked=!!s.p18;$('#w-p18').style.display=s.dalga?'':'none';$('#l-pres').checked=!!S.players.find(p=>p.pid===S.hostPid)?.pres;
  const pzn=Object.values(S.pz).reduce((a,b)=>a+b,0);
  $('#l-summary').textContent=`${s.rounds} bulmaca · sesli harf ${s.vowel} · ${s.timer?'süreli':'süresiz'} · ${s.cats.map(c=>PUZ_CATS[c]).join(', ')}${pzn?` · ailenin yazdığı ${pzn} bulmaca`:''}`;
  $('#b-start').style.display=host?'':'none';$('#b-start').disabled=!real.length;$('#b-start').textContent=real.length<2?'Oyunu başlat (tek kişi de olur)':'Oyunu başlat';
  $('#l-wait').style.display='';$('#l-wait').textContent=sess.ws&&host?'Oyun sunucuda çalışır: telefonun kilitlense ya da bir an internetin gitse de oyun kaldığı yerden sürer.':host?'Oyun senin cihazından yönetilir: oyun boyunca bu sayfayı açık tut, telefonu kilitleme.':'Oda sahibinin oyunu başlatması bekleniyor…'}

/* oyun */
function renderPlay(prev){const me=S.players.find(p=>p.pid===sess.pid)||{},cur=S.players.find(p=>p.pid===S.turn),mine=S.turn===sess.pid&&S.phase==='play';
  $('#p-round').textContent=`Bulmaca ${S.round}/${S.settings.rounds}`;
  $('#p-me').textContent=`${me.nick||''} · toplam ${me.score||0}`;
  const au=S.author?S.players.find(p=>p.pid===S.author):null;
  $('#p-cat').textContent=S.cat+(au?` · ${au.nick} yazdı`:'');
  /* tahta */
  const rows=S.board||[],pad=[];const nRows=4,top=Math.floor((nRows-rows.length)/2);
  const old=lastBoard;let html='';
  for(let r=0;r<nRows;r++){const line=rows[r-top];let cells='';
    if(line==null){for(let c=0;c<12;c++)cells+='<div class="tl"></div>'}
    else{const left=Math.floor((12-line.length)/2);for(let c=0;c<12;c++){const ch=line[c-left];
      if(ch==null||ch===' ')cells+='<div class="tl"></div>';
      else if(ch==='_')cells+='<div class="tl h"></div>';
      else if(!isL(ch))cells+=`<div class="tl p">${esc(ch)}</div>`;
      else{const was=old&&old[r-top]&&old[r-top][c-left];const isNew=old&&was==='_';cells+=`<div class="tl l${isNew?' new':''}" ${isNew?`style="animation-delay:${(c*0.08).toFixed(2)}s"`:''}>${ch}</div>`}}}
    html+=`<div class="brow">${cells}</div>`}
  const bj=JSON.stringify(rows);if(bj!==JSON.stringify(old)||!$('#board').innerHTML){$('#board').innerHTML=html;lastBoard=rows}
  /* harfler */
  $('#used').innerHTML=ALPHA.map(l=>{const u=S.used.includes(l),hit=u&&rows.some(r=>r.includes(l));return`<span class="${hit?'hit':u?'u':''}">${l}</span>`}).join('');
  /* oyuncular */
  $('#pstrip').innerHTML=S.players.filter(p=>!p.pres).map(p=>`<div class="pc${p.pid===S.turn&&S.phase==='play'?' cur':''}${p.on?'':' off'}${p.pid===S.author?' au':''}">${av(p.nick)}<div class="nm">${esc(p.nick)}${p.pid===sess.pid?' (sen)':''}</div><div class="rm">${p.round}</div><div class="tt">toplam ${p.score}</div></div>`).join('');
  const cc=$('#pstrip .cur');if(cc&&S.logId!==lastLog)cc.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'});
  /* duyuru */
  if(S.logId!==lastLog){const lg=$('#log');lg.textContent=S.log;lg.classList.remove('big');void lg.offsetWidth;lg.classList.add('big');
    if(lastLog>=0&&S.lastHit&&S.lastHit.id===S.logId){if(S.lastHit.L)sDing();else if(S.lastHit.bust){sIflas();dalgaIflas(S.lastHit)}else if(S.lastHit.pas)sPas();else if(S.lastHit.miss)sBuzz()}
    if(lastLog>=0&&mine&&prev&&prev.turn!==S.turn&&S.step==='choose'){beep(660,.12);if(navigator.vibrate)navigator.vibrate(120)}
    lastLog=S.logId}
  /* çark */
  if(S.spin&&S.spin.id!==lastSpin){lastSpin=S.spin.id;const el=hnow()-S.spin.at;if(el>SPIN_MS-200||!prev)setWheel(S.spin.deg);else {animateWheel(S.spin.deg,SPIN_MS-el);const wb=$('.wheelbox').getBoundingClientRect();if(wb.top>innerHeight-120||wb.bottom<80)$('.wheelbox').scrollIntoView({behavior:'smooth',block:'center'})}}
  else if(!spinAnim&&S.angle!==undefined&&Math.abs(wheelAngle-S.angle)>0.5&&!S.spin)setWheel(S.angle);
  $('#wcenter').textContent=S.step==='consonant'&&S.wedge?S.wedge:S.step==='spinning'?'…':'ÇARK';
  renderAct(mine,cur,me)}
let solveOpen=false,vowelOpen=false;
function renderAct(mine,cur,me){const a=$('#act'),st=S.step;
  if(S.phase!=='play'){a.innerHTML='';return}
  if(!mine){solveOpen=vowelOpen=false;
    const what=st==='spinning'?'çarkı çeviriyor…':st==='consonant'?`${S.wedge} puan için ünsüz seçiyor…`:S.solving?'bulmacayı tahmin ediyor…':'hamlesini düşünüyor…';
    const watch=S.author===sess.pid?'<div class="wait" style="font-size:15px;opacity:.8">✍️ Bu bulmacayı sen yazdın, bu tur izliyorsun.</div>':me.pres?'<div class="wait" style="font-size:15px;opacity:.8">🎙️ Sunucusun, bu oyunda izliyorsun.</div>':'';
    a.innerHTML=timerHTML()+`<div class="wait">${cur?av(cur.nick)+' ':''}<b>${esc(cur?.nick||'')}</b> ${what}</div>`+watch;return}
  if(st==='spinning'){a.innerHTML=`<div class="wait">Çark dönüyor… 🤞</div>`;return}
  if(st==='consonant'){a.innerHTML=timerHTML()+`<div class="wait">${S.wedge} puan! Bir ünsüz harf seç:</div><div class="keys">${CONS.map(l=>`<button data-l="${l}" ${S.used.includes(l)?'disabled':''}>${l}</button>`).join('')}</div>`;
    a.querySelectorAll('button[data-l]').forEach(b=>b.onclick=()=>{a.querySelectorAll('button').forEach(x=>x.disabled=true);send('letter',{L:b.dataset.l})});return}
  /* choose */
  const canBuy=me.round>=S.settings.vowel&&S.vowLeft,canSpin=S.consLeft;
  if(vowelOpen){a.innerHTML=timerHTML()+`<div class="wait">Hangi sesli harfi alıyorsun? (${S.settings.vowel} puan)</div><div class="keys v">${VOWELS.map(l=>`<button data-l="${l}" ${S.used.includes(l)?'disabled':''}>${l}</button>`).join('')}</div><button class="btn ghost wide sm" style="margin-top:10px" id="b-vback">Vazgeç</button>`;
    a.querySelectorAll('button[data-l]').forEach(b=>b.onclick=()=>{vowelOpen=false;send('buy',{L:b.dataset.l})});$('#b-vback').onclick=()=>{vowelOpen=false;renderAct(mine,cur,me)};return}
  if(solveOpen){if(!$('#solveIn')){a.innerHTML=timerHTML()+`<div class="wait">Bulmacanın tamamını yaz:</div><input class="t" id="solveIn" maxlength="80" autocomplete="off" placeholder="Cevabın…"><div class="row" style="margin-top:10px"><button class="btn grn" id="b-solveGo">Tahmin et</button><button class="btn ghost" id="b-solveBack">Vazgeç</button></div>`;
      const go=()=>{const v=$('#solveIn').value.trim();if(!v)return;solveOpen=false;send('solve',{txt:v})};$('#b-solveGo').onclick=go;$('#solveIn').addEventListener('keydown',e=>{if(e.key==='Enter')go()});$('#b-solveBack').onclick=()=>{solveOpen=false;renderAct(mine,cur,me)};setTimeout(()=>$('#solveIn')?.focus(),50)}
    else updTimer();return}
  a.innerHTML=timerHTML()+`<div class="wait">Sıra sende! 🎉</div><div class="acts">
    <button class="btn wide" id="b-spin" ${canSpin?'':'disabled'}>🎡 Çarkı çevir</button>
    <div class="row"><button class="btn dark" id="b-vowel" ${canBuy?'':'disabled'}>Sesli harf al (${S.settings.vowel})</button><button class="btn grn" id="b-solve">Tahmin et</button></div></div>
    ${!canSpin?'<p class="wait" style="font-size:15px">Ünsüz harf kalmadı! Sesli harf al ya da tahmin et.</p>':''}${!canBuy&&S.vowLeft&&canSpin?`<p class="wait" style="font-size:14px;opacity:.75">Sesli harf için bu turda en az ${S.settings.vowel} puanın olmalı.</p>`:''}`;
  $('#b-spin').onclick=()=>{$('#b-spin').disabled=true;send('spin')};
  $('#b-vowel').onclick=()=>{vowelOpen=true;renderAct(mine,cur,me)};
  $('#b-solve').onclick=()=>{solveOpen=true;send('solving');renderAct(mine,cur,me)}}
function timerHTML(){return S.deadline?`<div class="timer" id="tmr"><i style="width:100%"></i></div>`:''}
function updTimer(){const t=$('#tmr');if(!t||!S||!S.deadline)return;const total=S.solving?SOLVE_MS:S.step==='consonant'?CONS_MS:TURN_MS;const left=Math.max(0,S.deadline-hnow());t.firstChild.style.width=(100*left/total)+'%';t.classList.toggle('low',left<7000)}
setInterval(()=>{updTimer();updConn()},300);

/* çark animasyonu */
function setWheel(d){wheelAngle=d;const g=$('#wg');if(g)g.setAttribute('transform',`rotate(${d} 200 200)`)}
function animateWheel(target,dur){cancelAnimationFrame(spinAnim);const from=wheelAngle,t0=performance.now();let lastSeg=Math.floor(from/SEG);
  const ease=x=>1-Math.pow(1-x,4);
  const f=now=>{const x=Math.min(1,(now-t0)/dur),d=from+(target-from)*ease(x);setWheel(d);const sg=Math.floor(d/SEG);if(sg!==lastSeg){lastSeg=sg;sTick()}if(x<1)spinAnim=requestAnimationFrame(f);else spinAnim=null};spinAnim=requestAnimationFrame(f)}

/* tur sonu */
function renderRound(){if(S.phase!=='roundEnd'||!S.solved){return}
  const s=S.solved,key=S.gameId+'-'+S.round;if(sess.ws&&!s.author&&lastRoundShown!==key)addRecent(s.text);
  const P=S.players.filter(p=>!p.pres).slice().sort((a,b)=>b.score-a.score).map(p=>({pid:p.pid,nick:p.nick,score:p.score}));
  const last=S.round>=S.settings.rounds;
  Ekran.tur({key,ust:`Bulmaca ${S.round}/${S.settings.rounds} çözüldü`,baslik:s.by===sess.pid?'Bulmacayı sen çözdün!':`${s.nick} çözdü!`,alt:`+${s.earned} puan kazandı`,
    ekHTML:dalgaKutu(dalgaSon())+`<div class="mut" style="font-weight:800;text-align:center">${esc(s.cat)}</div><div class="solved" style="text-align:center">${esc(s.text)}</div>`,
    rank:P,gains:s.gains||{},genelBaslik:'Toplam puan',mePid:sess.pid,gecikme:1400,
    buton:isHost()?{text:last?'Sonuçları göster':'Sonraki bulmaca',onClick:()=>send('next')}:null,bekleText:'Oda sahibi sonraki bulmacayı açacak…'});
  if(lastRoundShown!==key){lastRoundShown=key;setTimeout(()=>{if(S.phase==='roundEnd'){sWin();alkis(2.4,.5);setTimeout(()=>islik(0),500);if(s.by===sess.pid)confetti();const dc=dalgaSon();if(dc.length)setTimeout(()=>dc.forEach(konus),1900)}},1400)}}
$('#b-pass').addEventListener('click',()=>send('pass'));
$('#b-endnow').addEventListener('click',()=>{if(confirm('Oyun şimdi bitirilsin mi?'))send('endnow')});

/* final */
function renderFinal(){const R=(S.ranked||[]).map(p=>({...p}));if(!R.length)return;const ilk=lastFinal!==S.gameId;lastFinal=S.gameId;
  Ekran.kutla({oyun:'Çarkıfelek',kod:S.code,gameId:S.gameId,mePid:sess.pid,meNick:sess.nick,rank:R,birim:'puan',host:isHost(),gecikme:600,ekHTML:kazananSoz()?`<div class="dalga" style="margin:0">👑 ${esc(kazananSoz())}!</div>`:'',
    onAgain:()=>send('lobby'),onLeave:leaveRoom});
  if(ilk){setTimeout(kutlama,600);saveGame();const k=kazananSoz();if(k)setTimeout(()=>konus(k),2600)}}
let lastFinal=null;
function saveGame(){if(!S.gameId||!S.ranked||!S.ranked.length)return;const g=LS.get('cf_games',[]);if(g.some(x=>x.id===S.gameId))return;g.unshift({id:S.gameId,at:Date.now(),r:S.ranked.map(x=>[x.nick,x.score])});LS.set('cf_games',g.slice(0,50));renderHist();if(window.Salon){const m=S.players.find(p=>p.pid===sess.pid),n=Salon.add({i:S.gameId,g:'cark',t:Date.now(),p:S.ranked.map(x=>[x.nick,x.score])},m?m.nick:'');if(n)setTimeout(()=>toast(n.win?`🏆 Aile Ligi: +${n.pt} puan!`:`Aile Ligi: +${n.pt} puan`),2600)}}
function renderHist(){const g=LS.get('cf_games',[]);if(!g.length){$('#histCard').style.display='none';return}const w={};g.forEach(x=>{const n=x.r[0]&&x.r[0][0];if(n)w[n]=(w[n]||0)+1});
  $('#histCard').style.display='';$('#hist').innerHTML=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([n,c],i)=>`<li><span>${['🥇','🥈','🥉'][i]||'⭐'} ${esc(n)}</span><span>${c} galibiyet</span></li>`).join('')+`<li class="mut" style="background:none;padding:2px 12px">Toplam ${g.length} oyun oynandı</li>`}
renderHist();

/* emoji */
let lastFx=0;$('#fx').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!topics||!sess)return;if(Date.now()-lastFx<700)return;lastFx=Date.now();pub(topics.fx,{pid:sess.pid,e:b.textContent,n:sess.nick})});
function onFx(m){if(window.Sohbet&&m&&Sohbet.recv(m))return;const e=String(m.e||'');if(!['😂','👏','😱','🔥','🤔','❤️'].includes(e))return;const d=document.createElement('div');d.className='floaty';d.style.left=(10+Math.random()*70)+'vw';d.innerHTML=`<b>${e}</b><span>${esc(clean(m.n,16))}</span>`;document.body.appendChild(d);setTimeout(()=>d.remove(),2700)}
if(window.Sohbet)Sohbet.init({send:d=>{if(topics&&sess)pub(topics.fx,Object.assign(d,{pid:sess.pid,n:sess.nick}))},me:()=>({pid:sess&&sess.pid})});
function confetti(){const cv=$('#confetti'),c=cv.getContext('2d');cv.width=innerWidth;cv.height=innerHeight;const ps=Array.from({length:150},()=>({x:Math.random()*cv.width,y:-20-Math.random()*cv.height*.6,vx:(Math.random()-.5)*2,vy:2+Math.random()*3,r:Math.random()*6,s:6+Math.random()*6,c:['#ffc93c','#fff','#1fae6a','#2f6fe0','#e23a4f'][Math.floor(Math.random()*5)]}));let t=0;(function f(){t++;c.clearRect(0,0,cv.width,cv.height);for(const p of ps){p.x+=p.vx;p.y+=p.vy;p.r+=.1;c.save();c.translate(p.x,p.y);c.rotate(p.r);c.fillStyle=p.c;c.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);c.restore()}if(t<260)requestAnimationFrame(f);else c.clearRect(0,0,cv.width,cv.height)})()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S){wlk=null;keepAwake()}});
if(qp.get('debug'))window.__cf={get S(){return S},get H(){return H},send};

/* dalga modu: oda sahibi açar. İFLAS'a düşenle, her bulmaca sonunda toplamda sonuncu olanla sesli dalga geçilir; oyun sonunda kazanan övülür.
   Sözler her oyunda karışık sırayla gelir; her telefonda aynı söz çıkar. */
const DALGA_IF=[n=>`${n} malı iflas etti`,n=>`${n} aptalı yine iflas etti`,n=>`Batık ${n} iflas etti`,n=>`${n} saftiriği parasını çarka yedirdi`,n=>`${n} öküzü iflas etti`,n=>`Beceriksiz ${n} iflas etti`,n=>`${n} şaşkını her şeyi kaybetti`,n=>`${n} sersemi iflasa çevirdi`];
const DALGA_IF18=[n=>`${n} sikiği iflas etti`,n=>`${n} amcığı yine iflas etti`,n=>`${n} götü parasını çarka yedirdi`,n=>`${n} puştu iflas etti`];
const DALGA=[n=>`${n} malı sonuncu`,n=>`${n} aptalı en dipte`,n=>`${n} salağı harfleri bile okuyamıyor`,n=>`${n} öküzü yine sonuncu`,n=>`saf ${n} sonuncu kaldı`,
  n=>`${n} saftiriği çarkı bile çeviremiyor`,n=>`${n} cahili alfabeyi unuttu`,n=>`${n} sersemi sonuncu`,n=>`${n} budalası bulmacadan anlamıyor`,n=>`${n} ahmağı en dipte`,n=>`${n} şaşkını sesli harf satın almayı bilmiyor`];
const DALGA18=[n=>`${n} sikiği sonuncu`,n=>`${n} amcığı en dipte`,n=>`${n} götü yine sonuncu`,n=>`${n} puştu bulmacadan anlamıyor`];
const KAZAN=[n=>`Çarkın efendisi ${n} kazandı`,n=>`Dünyanın en zeki insanı olan ${n} kazandı`,n=>`Yüce hünkârımız ${n} kazandı`,n=>`Destur! ${n} hazretleri kazandı. Selam durun`,
  n=>`Ayağa kalkın! Tartışmasız şampiyon ${n} kazandı`,n=>`Çark bile ${n} önünde eğildi. ${n} kazandı`,n=>`Bulmaca dahisi ${n} yine kazandı, siz hâlâ harf arayın`];
const KAZAN18=[n=>`${n} kazandı. Bokunu yiyin cahiller`,n=>`Destur! ${n} hazretleri kazandı. Selam durun koduğumunun cahilleri`,
  n=>`${n} kazandı. Gidin bir kitap okuyun eşşoğlueşşekler`,n=>`${n} kazandı. Geri kalanınız siktirin gidin`,n=>`Yüce ${n} kazandı. Hepiniz götünüzle düşünüyorsunuz`];
function dalgaSira(seed,len){let h=2166136261;for(const c of String(seed)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}const a=[...Array(len).keys()];for(let i=a.length-1;i>0;i--){h=Math.imul(h^(h>>>15),2246822507)>>>0;const j=h%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const dOn=()=>S&&S.settings&&S.settings.dalga,d18=()=>!!(S&&S.settings&&S.settings.p18),dNick=pid=>(S.players.find(p=>p.pid===pid)||{}).nick||'?';
const dalgaKutu=L=>L.length?`<div class="dalga">${L.map(c=>'😜 '+esc(c)+'!').join('<br>')}</div>`:'';
/* bulmaca sonunda toplamda sonuncular (beraberlikte en çok ikisi; herkes eşitse kimse) */
function dalgaSon(){if(!dOn()||S.phase!=='roundEnd')return[];const P=S.players.filter(p=>!p.pres);if(P.length<2)return[];const min=Math.min(...P.map(p=>p.score));if(P.every(p=>p.score===min))return[];
  const L=d18()?DALGA18:DALGA,sira=dalgaSira(S.gameId,L.length);return P.filter(p=>p.score===min).slice(0,2).map((p,j)=>L[sira[(S.round-1+j)%sira.length]](p.nick))}
let ifN=0;
function dalgaIflas(h){if(!dOn()||!h.pid)return;const L=d18()?DALGA_IF18:DALGA_IF,c=L[dalgaSira(S.gameId+'i',L.length)[(h.id||ifN++)%L.length]](dNick(h.pid));
  let d=$('#dlgpop');if(!d){d=document.createElement('div');d.id='dlgpop';d.className='dalga dlgpop';document.body.appendChild(d)}d.textContent='😜 '+c+'!';d.style.opacity='1';d.style.display='';clearTimeout(d._t);d._t=setTimeout(()=>{d.style.opacity='0';setTimeout(()=>d.style.display='none',400)},3200);setTimeout(()=>konus(c),700)}
function kazananSoz(){if(!dOn()||!S.ranked||S.ranked.length<2)return null;const L=d18()?KAZAN18:KAZAN;return L[dalgaSira(S.gameId+'k',L.length)[0]](S.ranked[0].nick||'?')}
function dalgaBtn(){const bd=$('#b-dalga'),b18=$('#b-p18');if(!bd||!S||!S.settings)return;bd.textContent=S.settings.dalga?'😜 Dalga: açık':'😐 Dalga: kapalı';bd.classList.toggle('on',!!S.settings.dalga);b18.style.display=S.settings.dalga?'':'none';b18.textContent=S.settings.p18?'🔞 +18: açık':'🔞 +18: kapalı';b18.classList.toggle('on',!!S.settings.p18)}
/* sesli söyleme (telefonun Türkçe sesiyle) */
let trSes=null;
function sesSec(){try{const v=speechSynthesis.getVoices();trSes=v.find(x=>/^tr(-|_|$)/i.test(x.lang))||null}catch(e){}}
try{sesSec();speechSynthesis.onvoiceschanged=sesSec}catch(e){}
function konus(t){if(window.DalgaSes){DalgaSes.soyle(t,trKonus);return}trKonus(t)}
function trKonus(t){if(!('speechSynthesis'in window))return;try{if(localStorage.getItem('aos_mute')==='1')return}catch(e){}
  try{const u=new SpeechSynthesisUtterance(t);u.lang='tr-TR';if(trSes)u.voice=trSes;u.rate=1;u.pitch=1.15;u.volume=1;speechSynthesis.speak(u)}catch(e){}}
document.addEventListener('pointerdown',()=>{try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(e){}},{once:true});
