/* Çarkıfelek · Canlı — sunucusuz, ücretsiz sürüm.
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
const up=s=>String(s||'').toLocaleUpperCase('tr-TR');
const fold=s=>up(s).replace(/Ç/g,'C').replace(/Ğ/g,'G').replace(/[Iİ]/g,'I').replace(/Ö/g,'O').replace(/Ş/g,'S').replace(/Ü/g,'U').replace(/[ÂÎÛ]/g,m=>({Â:'A',Î:'I',Û:'U'}[m]));
const clean=(s,n)=>String(s||'').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const ALPHA='ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ'.split('');
const VOWELS='AEIİOÖUÜ'.split('');
const CONS=ALPHA.filter(l=>!VOWELS.includes(l));
const isL=c=>ALPHA.includes(c);
const WHEEL=[500,'İFLAS',300,700,200,800,'PAS',400,1000,250,600,350,'İFLAS',500,300,900,200,'PAS',650,400,1500,300,450,750];
const WCOL=['#e07a5f','#6d9dc5','#81b29a','#f2b66d','#9c89b8','#5fa8a0','#e5989b','#7f8fd1','#90be6d','#d4a373','#c77dab','#60a5c9'];
const lum=h=>{const n=parseInt(h.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;return(.299*r+.587*g+.114*b)};
const SEG=360/WHEEL.length;
const TURN_MS=30000,CONS_MS=20000,SOLVE_MS=45000,SPIN_MS=4300,SOLVE_BONUS=500;

function wrapRows(t){const rows=[];let r='';for(const w of t.split(' ')){if(!w)continue;if(w.length>12)return null;if(!r)r=w;else if(r.length+1+w.length<=12)r+=' '+w;else{rows.push(r);r=w}}if(r)rows.push(r);return rows.length&&rows.length<=4?rows:null}
function normPuzzle(t){const s=up(clean(t,60)).replace(/[^A-ZÇĞİÖŞÜ' \-]/g,'').replace(/\s+/g,' ').trim();return s}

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
$('#nick').value=LS.get('cf_nick','')||LS.get('is_nick','')||'';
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
function updConn(){const b=$('#conn');let m=connMsg;if(!m&&S&&!isHost()&&liveAt&&Date.now()-liveAt>20000&&S.phase==='play')m='Oda sahibine ulaşılamıyor, bekleniyor…';if(!connMsg&&hostGone())m=null;b.style.display=m?'block':'none';if(m)b.textContent=m}

function attachClient(code){
  topics=T(code);
  const subs=[topics.state,topics.fx,topics.to(sess.pid)];if(H)subs.push(topics.inbox);
  client.subscribe(subs,{qos:1});
  /* yalnız kendi dinleyicilerimizi kaldır: kütüphanenin iç dinleyicileri silinirse yeniden bağlanınca abonelikler geri gelmiyor ve oyun donuyor */
  (client.__own||[]).forEach(([e,f])=>client.removeListener(e,f));client.__own=[];const on=(e,f)=>{client.__own.push([e,f]);client.on(e,f)};
  on('message',(t,buf,pk)=>{if(!topics||!sess)return;let m;try{m=JSON.parse(buf.toString())}catch(e){return}
    if(t===topics.state){if(!isHost())onState(m,pk&&pk.retain);else if(m&&m.code===H.code&&!m.closed&&(m.ep||0)>(H.st.ep||0))demote(m);else if(m&&m.code===H.code&&!m.closed&&(m.ep||0)<(H.st.ep||0)&&Date.now()-(H.lastPub||0)>300)H.publish()}
    else if(t===topics.fx){if(H){if(m&&m.rl)return;onFx(m);if(m&&m.pid!==sess.pid)relayFx(m,brokerIdx)}else onFx(m)}
    else if(t===topics.to(sess.pid)){if(m.t==='err'){clearTimeout(joinTimer);$('#e-enter').textContent=m.msg;sess=null;saveSess();show('s-enter')}else if(m.t==='kicked')kicked();else if(m.t==='pzok')pzInfo(m);else if(m.t==='yedek'&&m.code===sess.code&&m.st&&(!BK||(m.ep||0)>=(BK.ep||0)))BK=m}
    else if(H&&t===topics.inbox)H.onMsg(m)});
  on('offline',()=>{setConn('Bağlantı koptu, yeniden bağlanılıyor…');if(!discSince)discSince=Date.now()});on('close',()=>{if(!discSince)discSince=Date.now()});
  
  on('connect',()=>{discSince=0;setConn(null);if(H){client.subscribe(topics.inbox,{qos:1});H.publish()}hello()});
}
/* telefon uykusundan ya da kopmadan dönüş: kütüphane kendiliğinden bağlanamazsa bağlantıyı sıfırdan kur */
async function rebuild(){if(rebuilding||!sess||!topics)return;rebuilding=true;setConn('Yeniden bağlanılıyor…');const code=sess.code;
  try{try{client.removeAllListeners();client.end(true)}catch(e){}closeMirrors();await connect([brokerIdx,...[0,1,2,3].filter(i=>i!==brokerIdx)]);if(!sess||sess.code!==code){rebuilding=false;return}discSince=0;attachClient(code);setConn(null);if(H)H.publish();hello()}
  catch(e){discSince=Date.now();setConn('Bağlantı kurulamadı, tekrar deneniyor…')}rebuilding=false}
setInterval(()=>{if(sess&&topics&&client&&!client.connected&&discSince&&Date.now()-discSince>8000)rebuild()},3000);
let lastWake=0;function wakeUp(){if(!sess||!topics||!client)return;const n=Date.now();if(n-lastWake<3000)return;lastWake=n;if(!client.connected||(!isHost()&&stateAt&&n-stateAt>15000)){rebuild();return}hello();if(H)H.publish()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wakeUp()});['online','pageshow','focus'].forEach(x=>window.addEventListener(x,wakeUp));
/* ---------- odayı devralma: oda sahibi kaybolursa yedeği tutan oyuncu oyunu kaldığı yerden sürdürür ---------- */
function demote(m){const h=H;H=null;clearInterval(h.loop);clearTimeout(h.timer);closeMirrors();sess.host=false;saveSess();LS.set('cf_host',null);try{client.unsubscribe(topics.inbox)}catch(e){}S=null;BK=null;onState(m,false);hello();
  const n=m.players&&m.players.find(p=>p.pid===m.hostPid);toast(`Sen yokken oyunu ${n?n.nick:'başka biri'} sürdürdü. Oyuncu olarak devam ediyorsun.`)}
const shift=(o,d)=>{if(typeof o==='number')return o>1.6e12&&o<4e12?o+d:o;if(Array.isArray(o))return o.map(x=>shift(x,d));if(o&&typeof o==='object'){const r={};for(const k in o)r[k]=shift(o[k],d);return r}return o};
const hostGone=()=>!!(S&&sess&&!isHost()&&liveAt&&Date.now()-liveAt>25000&&client&&client.connected);
const canTake=()=>hostGone()&&BK&&BK.code===sess.code&&(BK.ep||0)===(S.ep||0);
function takeOver(){if(!canTake())return;const b=BK;BK=null;const sv=shift({st:b.st,h:b.h},Date.now()-b.now),old=sv.st.hostPid;sv.st.hostPid=sess.pid;sv.st.ep=(b.st.ep||0)+1;const o=sv.st.players.find(p=>p.pid===old);if(o)o.on=false;const me=sv.st.players.find(p=>p.pid===sess.pid);if(!me)return;me.on=true;
  sess.host=true;saveSess();S=null;H=new Host(sess.code,sess.pid,sess.nick,sv);client.subscribe(topics.inbox,{qos:1});H.publish();openMirrors();toast('Oyunu artık sen yönetiyorsun. Bu sayfayı açık tut.')}
setInterval(()=>{let b=$('#devral');if(!hostGone()){if(b)b.style.display='none';return}
  if(!b){b=document.createElement('div');b.id='devral';b.setAttribute('role','alert');b.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:120;max-width:460px;margin:0 auto;background:#fbf5e9;color:#2a2622;border-radius:20px;padding:14px 16px;box-shadow:0 14px 34px rgba(0,0,0,.5);font:700 16px/1.4 Outfit,Nunito,sans-serif;text-align:center';
    b.innerHTML='<div id="dv-t"></div><button id="dv-b" style="margin-top:10px;min-height:50px;width:100%;border:0;border-radius:14px;background:#1f5446;color:#fbf5e9;font:800 17px Outfit,sans-serif;cursor:pointer">Oyunu ben sürdüreyim</button>';document.body.appendChild(b);b.querySelector('#dv-b').onclick=takeOver}
  const n=(S.players.find(p=>p.pid===S.hostPid)||{}).nick||'Oda sahibi',d=S.players.find(p=>p.pid===S.dep),t=canTake();b.style.display='';
  b.querySelector('#dv-t').textContent=t?`${n} bağlantıyı kaybetti. Beklemek istemezsen oyun kaldığı yerden sende devam edebilir.`:d&&d.pid!==sess.pid?`${n} bağlantıyı kaybetti. ${d.nick} kendi telefonundan oyunu sürdürebilir.`:`${n} bağlantıyı kaybetti, dönmesi bekleniyor…`;b.querySelector('#dv-b').style.display=t?'':'none'},1000);
function newerRoom(code,ep){return new Promise(res=>{const t=T(code).state;let done=false;const fin=v=>{if(done)return;done=true;client.removeListener('message',f);try{client.unsubscribe(t)}catch(e){}res(v)};
  const f=(tp,buf)=>{if(tp!==t)return;let m;try{m=JSON.parse(buf.toString())}catch(e){return}fin(!m.closed&&(m.ep||0)>ep)};client.on('message',f);client.subscribe(t,{qos:1});setTimeout(()=>fin(false),1800)})}
function hello(){if(sess&&topics&&!isHost())pub(topics.inbox,{t:'hello',pid:sess.pid,nick:sess.nick})}
setInterval(()=>{if(sess&&topics&&!isHost())pub(topics.inbox,{t:'ping',pid:sess.pid})},8000);
function send(t,extra){if(!sess)return;const m=Object.assign({t,pid:sess.pid},extra||{});if(isHost())H.onMsg(m);else if(topics)pub(topics.inbox,m)}
const isHost=()=>!!(H&&sess&&H.pid===sess.pid);
function roomClosed(msg){try{if(client&&topics)client.unsubscribe([topics.state,topics.fx,topics.inbox,topics.to(sess?sess.pid:'x')])}catch(e){}sess=null;saveSess();S=null;topics=null;show('s-enter');$('#e-enter').textContent=msg||'Oda kapandı.';const b=$('#closebar');if(b)b.style.display='none'}
function leaveRoom(){if(!sess)return;if(isHost()){if(!confirm('Odayı kapatmak istiyor musun? Herkes odadan çıkar.'))return;H.close()}else{send('bye');roomClosed('Odadan ayrıldın.')}}
setInterval(()=>{let b=$('#closebar');if(!S||!sess||S.phase!=='final'||!S.closeAt){if(b)b.style.display='none';return}
  if(!b){b=document.createElement('div');b.id='closebar';b.style.cssText='position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:65;display:none;align-items:center;gap:8px;background:rgba(15,35,28,.92);color:#fff;border-radius:999px;padding:6px 6px 6px 14px;font:700 13px Outfit,Nunito,sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.35);max-width:calc(100% - 100px)';
    b.innerHTML='<span id="cb-t"></span><button id="cb-b" style="min-height:36px;border:0;border-radius:999px;background:#fbf5e9;color:#2a2622;font:800 13px Outfit,sans-serif;padding:0 12px;cursor:pointer;white-space:nowrap"></button>';document.body.appendChild(b);b.querySelector('#cb-b').onclick=leaveRoom}
  const left=Math.max(0,Math.ceil((S.closeAt-(Date.now()-offset))/1000));b.style.display='flex';b.querySelector('#cb-t').textContent=`Oyun bitti · oda ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')} sonra kapanacak`;b.querySelector('#cb-b').textContent=isHost()?'Şimdi kapat':'Ayrıl'},1000);
function kicked(){sess=null;saveSess();S=null;show('s-enter');$('#e-enter').textContent='Odadan çıkarıldın.'}
function onState(m,ret){if(!m||!m.code||!sess||m.code!==sess.code)return;if(S&&(m.ep||0)<(S.ep||0))return;if(S&&!m.closed&&(m.ep||0)===(S.ep||0)&&m.now&&S.now&&m.now<S.now)return;if(m.closed){if(!isHost())roomClosed('Oda sahibi odayı kapattı. Yeni bir oyun için yeni oda kurulabilir.');return}
  if(m.players&&!m.players.some(p=>p.pid===sess.pid)){if(S&&S.players.some(p=>p.pid===sess.pid))return kicked();hello();return}
  clearTimeout(joinTimer);if(!S||!ret||m.ep!==S.ep||m.now>S.now)liveAt=Date.now();const prev=S;S=m;stateAt=Date.now();if(m.now&&(!ret||!stateAt))offset=Date.now()-m.now;stateAt=Date.now();render(prev)}
const hnow=()=>Date.now()-offset;

async function enter(create){
  const nick=clean($('#nick').value,16);if(!nick){$('#e-enter').textContent='Takma adını yaz.';return}
  let code=create?rid(5):$('#code').value.toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!create&&code.length<4){$('#e-enter').textContent='Oda kodunu yaz.';return}
  LS.set('cf_nick',nick);$('#e-enter').textContent='Bağlanıyor…';
  $('#b-join').disabled=$('#b-create').disabled=true;
  try{await connect(create?[0,1,2,3]:[qB,...[0,1,2,3].filter(i=>i!==qB)])}catch(e){$('#e-enter').textContent='Sunucuya bağlanılamadı. İnternetini kontrol edip tekrar dene.';$('#b-join').disabled=$('#b-create').disabled=false;return}
  $('#b-join').disabled=$('#b-create').disabled=false;
  const old=LS.get('cf_sess',null);
  sess={code,nick,pid:(old&&old.code===code&&old.nick===nick)?old.pid:pidGen(),host:create,b:brokerIdx};saveSess();
  if(H){clearInterval(H.loop);H=null}if(create){H=new Host(code,sess.pid,nick)}
  attachClient(code);
  if(create){H.publish()}else{$('#e-enter').textContent='Odaya katılınıyor…';hello();joinTimer=setTimeout(()=>{$('#e-enter').textContent='Oda bulunamadı. Kodu ve linki kontrol et; oda sahibinin sayfası açık olmalı.'},12000)}
}
$('#f-enter').addEventListener('submit',e=>{e.preventDefault();enter(false)});
$('#b-create').addEventListener('click',()=>enter(true));

/* ================= oda sahibi (oyunu yöneten tarayıcı) ================= */
class Host{
  constructor(code,pid,nick,saved){
    this.code=code;this.pid=pid;this.seen={};this.custom=[];this.answer='';this.timer=null;this.queue=[];this.starter=-1;this.history=[];
    this.st={code,phase:'lobby',now:Date.now(),hostPid:pid,ep:0,dep:null,players:[{pid,nick,score:0,round:0,on:true,pres:false}],
      settings:{rounds:4,cats:['atasozu','deyim','yemek','yer','film','esya','hayvan'],vowel:250,timer:true},
      pz:{},round:0,board:[],used:[],turn:null,step:null,wedge:null,spin:null,angle:0,log:'',logId:0,deadline:0,author:null,cat:'',gameId:null,solving:null};
    if(saved){Object.assign(this,saved.h);this.st=saved.st;if(this.st.step==='spinning'&&this.st.spin)this.timer=setTimeout(()=>this.resolveSpin(this.st.spin.idx),1200)}
    this.loop=setInterval(()=>this.tick(),500);
  }
  save(){LS.set('cf_host',{code:this.code,pid:this.pid,st:this.st,h:{custom:this.custom,answer:this.answer,queue:this.queue,starter:this.starter,history:this.history}})}
  publish(){if(H!==this){clearInterval(this.loop);return}this.st.now=Date.now();this.lastPub=this.st.now;const dp=this.st.players.find(p=>p.pid===this.st.dep&&p.on&&p.pid!==this.pid)||this.st.players.find(p=>p.on&&p.pid!==this.pid);this.st.dep=dp?dp.pid:null;pub(topics.state,this.st,true);this.save();this.bkDue=true;onState(JSON.parse(JSON.stringify(this.st)))}
  P(pid){return this.st.players.find(p=>p.pid===pid)}
  backup(now){if(!this.bkDue||!this.st.dep||now-(this.bkAt||0)<1200)return;this.bkDue=false;this.bkAt=now;pub(topics.to(this.st.dep),{t:'yedek',code:this.code,ep:this.st.ep||0,now,st:this.st,h:{custom:this.custom,answer:this.answer,queue:this.queue,starter:this.starter,history:this.history}})}
  log(txt){this.st.log=txt;this.st.logId++}
  eligible(p){return p.on&&!p.pres&&p.pid!==this.st.author}
  onMsg(m){if(!m||typeof m!=='object'||typeof m.pid!=='string')return;const st=this.st,p=this.P(m.pid);
    if(m.t==='hello'){const nick=clean(m.nick,16);if(!nick)return;
      const same=st.players.find(x=>x.nick.toLocaleLowerCase('tr-TR')===nick.toLocaleLowerCase('tr-TR')&&x.pid!==m.pid);
      if(same&&same.on&&Date.now()-(this.seen[same.pid]||0)<20000){pub(topics.to(m.pid),{t:'err',msg:'Bu takma ad odada kullanılıyor. Başka bir ad dene.'});return}
      if(same){const o=same.pid;same.pid=m.pid;same.on=true;if(st.turn===o)st.turn=m.pid;if(st.author===o)st.author=m.pid;if(st.pz[o]){st.pz[m.pid]=st.pz[o];delete st.pz[o]}this.custom.forEach(x=>{if(x.author===o)x.author=m.pid});this.queue.forEach(x=>{if(x.author===o)x.author=m.pid})}else if(p){p.on=true;p.nick=nick}else{if(st.players.length>=12){pub(topics.to(m.pid),{t:'err',msg:'Oda dolu (en fazla 12 kişi).'});return}st.players.push({pid:m.pid,nick,score:0,round:0,on:true,pres:false})}
      this.seen[m.pid]=Date.now();this.publish();return}
    if(!p)return;this.seen[m.pid]=Date.now();
    if(m.t==='ping'){if(!p.on){p.on=true;this.publish()}return}
    const host=m.pid===this.pid;
    if(m.t==='close'&&host){this.close();return}
    if(m.t==='bye'&&!host){st.players=st.players.filter(x=>x.pid!==m.pid);if(st.phase==='play'&&st.turn===m.pid)this.nextTurn();this.publish();return}
    if(m.t==='settings'&&host&&st.phase==='lobby'){const s=st.settings;
      if([3,4,5,7].includes(m.rounds))s.rounds=m.rounds;if([100,250,500].includes(m.vowel))s.vowel=m.vowel;
      if(Array.isArray(m.cats)){const c=m.cats.filter(x=>PUZ_CATS[x]);s.cats=c}
      if(typeof m.timer==='boolean')s.timer=m.timer;if(typeof m.pres==='boolean')this.P(this.pid).pres=m.pres;this.publish();return}
    if(m.t==='addpz'){const txt=normPuzzle(m.text),cat=clean(m.cat,24)||'Aileden';
      if(!/[A-ZÇĞİÖŞÜ]/.test(txt)||!wrapRows(txt)){pub(topics.to(m.pid),{t:'pzok',ok:false});if(host)pzInfo({ok:false});return}
      if(this.custom.filter(x=>x.author===m.pid).length>=10)return;
      this.custom.push({cat,text:txt,author:m.pid});st.pz[m.pid]=(st.pz[m.pid]||0)+1;
      if(host)pzInfo({ok:true,n:st.pz[m.pid]});else pub(topics.to(m.pid),{t:'pzok',ok:true,n:st.pz[m.pid]});this.publish();return}
    if(m.t==='clrpz'){this.custom=this.custom.filter(x=>x.author!==m.pid);this.queue=this.queue.filter(x=>x.author!==m.pid);delete st.pz[m.pid];if(host)pzInfo({ok:true,n:0,clr:true});else pub(topics.to(m.pid),{t:'pzok',ok:true,n:0,clr:true});this.publish();return}
    if(m.t==='kick'&&host&&m.who!==this.pid){st.players=st.players.filter(x=>x.pid!==m.who);pub(topics.to(m.who),{t:'kicked'});if(st.turn===m.who)this.nextTurn();this.publish();return}
    if(m.t==='start'&&host&&st.phase==='lobby'){if(!st.players.some(x=>!x.pres))return;this.startGame();return}
    if(m.t==='next'&&host&&st.phase==='roundEnd'){this.nextRound();return}
    if(m.t==='endnow'&&host&&(st.phase==='play'||st.phase==='roundEnd')){this.final();return}
    if(m.t==='lobby'&&host&&st.phase==='final'){st.phase='lobby';st.players.forEach(x=>{x.score=0;x.round=0});st.round=0;st.log='';this.publish();return}
    if(m.t==='pass'&&host&&st.phase==='play'&&st.step!=='spinning'){this.log(`${this.P(st.turn)?.nick||'Oyuncu'} pas geçti. Sıra değişti.`);this.nextTurn();this.publish();return}
    if(st.phase!=='play'||m.pid!==st.turn)return;
    if(m.t==='spin'&&st.step==='choose'){if(!this.consLeft())return;
      const idx=Math.floor(Math.random()*WHEEL.length),jit=(Math.random()-.5)*SEG*.7;
      const target=((360-(idx*SEG))%360+360)%360,cur=((st.angle%360)+360)%360;let d=target-cur;if(d<0)d+=360;
      st.angle=st.angle+360*4+d+jit;st.spin={idx,deg:st.angle,at:Date.now(),id:(st.spin?.id||0)+1};st.step='spinning';st.deadline=0;st.solving=null;this.log(`${p.nick} çarkı çeviriyor…`);
      this.publish();clearTimeout(this.timer);this.timer=setTimeout(()=>this.resolveSpin(idx),SPIN_MS);return}
    if(m.t==='letter'&&st.step==='consonant'){const L=up(m.L);if(!CONS.includes(L)||st.used.includes(L))return;
      st.used.push(L);const n=this.count(L);
      if(n>0){const g=st.wedge*n;p.round+=g;this.log(`${L} harfinden ${n} tane var! ${p.nick} +${g}`);st.lastHit={L,id:st.logId};this.refreshBoard();
        if(this.allOpen())return this.win(p,'Son harf de açıldı!');st.step='choose';st.wedge=null;st.deadline=this.dl(TURN_MS)}
      else{this.log(`${L} harfi yok. Sıra değişti.`);st.lastHit={L:null,miss:L,id:st.logId};this.nextTurn()}
      this.publish();return}
    if(m.t==='buy'&&st.step==='choose'){const L=up(m.L);if(!VOWELS.includes(L)||st.used.includes(L)||p.round<st.settings.vowel)return;
      p.round-=st.settings.vowel;st.used.push(L);const n=this.count(L);
      if(n>0){this.log(`${p.nick} ${L} sesli harfini aldı: ${n} tane!`);st.lastHit={L,id:st.logId};this.refreshBoard();if(this.allOpen())return this.win(p,'Son harf de açıldı!');st.deadline=this.dl(TURN_MS)}
      else{this.log(`${L} sesli harfi yok. Sıra değişti.`);st.lastHit={L:null,miss:L,id:st.logId};this.nextTurn()}
      this.publish();return}
    if(m.t==='solving'&&st.step==='choose'){st.solving=p.pid;st.deadline=this.dl(SOLVE_MS);this.log(`${p.nick} bulmacayı tahmin ediyor…`);this.publish();return}
    if(m.t==='solve'&&st.step==='choose'){const g=fold(clean(m.txt,80)).replace(/[^A-Z]/g,''),a=fold(this.answer).replace(/[^A-Z]/g,'');
      if(g&&g===a)return this.win(p,`${p.nick} bildi!`);
      this.log(`“${clean(m.txt,40)}” değil. Sıra değişti.`);st.solving=null;this.nextTurn();this.publish();return}
  }
  dl(ms){return this.st.settings.timer?Date.now()+ms:0}
  count(L){return[...this.answer].filter(c=>c===L).length}
  consLeft(){return[...this.answer].some(c=>CONS.includes(c)&&!this.st.used.includes(c))}
  vowLeft(){return[...this.answer].some(c=>VOWELS.includes(c)&&!this.st.used.includes(c))}
  allOpen(){return![...this.answer].some(c=>isL(c)&&!this.st.used.includes(c))}
  refreshBoard(full){const st=this.st;st.board=wrapRows(this.answer).map(r=>[...r].map(c=>!isL(c)||full||st.used.includes(c)?c:'_').join(''));st.consLeft=this.consLeft();st.vowLeft=this.vowLeft()}
  resolveSpin(idx){const st=this.st;if(st.phase!=='play'||st.step!=='spinning')return;const p=this.P(st.turn),v=WHEEL[idx];
    if(v==='İFLAS'){const lost=p?p.round:0;if(p)p.round=0;this.log(`İFLAS! ${p?.nick||''} ${lost?lost+' puanını kaybetti':'şanssız'}. Sıra değişti.`);st.lastHit={bust:true,id:st.logId};this.nextTurn()}
    else if(v==='PAS'){this.log(`PAS! Sıra değişti.`);this.nextTurn()}
    else{st.wedge=v;st.step='consonant';st.deadline=this.dl(CONS_MS);this.log(`${v} puan! ${p?.nick||''} bir ünsüz harf seçsin.`)}
    this.publish()}
  nextTurn(){const st=this.st,P=st.players;let i=P.findIndex(x=>x.pid===st.turn);
    for(let k=1;k<=P.length;k++){const q=P[(i+k+P.length)%P.length];if(this.eligible(q)){st.turn=q.pid;break}}
    st.step='choose';st.wedge=null;st.solving=null;st.deadline=this.dl(TURN_MS)}
  close(){if(this.closed)return;this.closed=true;const st=this.st;st.closed=true;this.publish();clearInterval(this.loop);clearTimeout(this.timer);const T0=topics,ids=st.players.map(x=>x.pid);
    const MC=mirrors.map(m=>m.c).filter(Boolean);setTimeout(()=>{for(const c of[client,...MC])try{c.publish(T0.state,'',{qos:1,retain:true});ids.forEach(id=>c.publish(T0.to(id),'',{qos:1,retain:true}))}catch(e){}},1500);LS.set('cf_host',null);H=null;roomClosed('Odayı kapattın.')}
  tick(){if(H!==this){clearInterval(this.loop);return}const st=this.st,now=Date.now();let ch=false;this.backup(now);if(now-(this.lastPub||0)>8000)ch=true;
    if(st.phase==='final'){if(!st.closeAt){st.closeAt=now+4*60*1000;ch=true}else if(now>st.closeAt){this.close();return}}else if(st.closeAt){st.closeAt=0;ch=true}
    for(const p of st.players){if(p.pid===this.pid){if(!p.on){p.on=true;ch=true}continue}if(p.on&&now-(this.seen[p.pid]||now)>28000){p.on=false;ch=true}if(!this.seen[p.pid])this.seen[p.pid]=now}
    if(st.phase==='play'){const cur=this.P(st.turn);
      if(st.step!=='spinning'&&(!cur||!this.eligible(cur))){this.nextTurn();ch=true}
      else if(st.deadline&&now>st.deadline&&st.step!=='spinning'){this.log(`${cur?.nick||'Oyuncu'} için süre doldu. Sıra değişti.`);this.nextTurn();ch=true}}
    if(ch)this.publish()}
  pickPuzzles(){const st=this.st,recent=LS.get('cf_recent',[]);
    const pool=PUZ.filter(([c])=>st.settings.cats.includes(c)).map(([c,t])=>({cat:PUZ_CATS[c],text:t,author:null}));
    const fresh=pool.filter(x=>!recent.includes(x.text)),use=(fresh.length>=st.settings.rounds?fresh:pool).sort(()=>Math.random()-.5);
    const cust=this.custom.slice().sort(()=>Math.random()-.5),out=[];
    while(out.length<st.settings.rounds&&(cust.length||use.length)){const takeC=cust.length&&(!use.length||out.length%2===0||cust.length>=st.settings.rounds-out.length);out.push(takeC?cust.shift():use.shift())}
    return out}
  startGame(){const st=this.st;st.players.forEach(x=>{x.score=0;x.round=0});st.round=0;st.gameId=this.code+'-'+Date.now().toString(36);this.history=[];
    this.queue=this.pickPuzzles();if(!this.queue.length){this.queue=[{cat:'Atasözü',text:'DAMLAYA DAMLAYA GÖL OLUR',author:null}]}st.settings.rounds=Math.min(st.settings.rounds,this.queue.length);this.nextRound()}
  nextRound(){const st=this.st;if(st.round>=st.settings.rounds||!this.queue.length)return this.final();
    const pz=this.queue.shift();st.round++;this.answer=pz.text;st.cat=pz.cat;st.author=pz.author&&st.players.some(x=>x.pid===pz.author)?pz.author:null;
    if(!pz.author){const r=LS.get('cf_recent',[]);r.push(pz.text);LS.set('cf_recent',r.slice(-120))}
    st.used=[];st.players.forEach(x=>x.round=0);st.solved=null;st.lastHit=null;this.refreshBoard();
    const P=st.players;if(!P.some(x=>this.eligible(x)))st.author=null;let tries=0;do{this.starter=(this.starter+1)%P.length;tries++}while(!this.eligible(P[this.starter])&&tries<=P.length);
    st.turn=(this.eligible(P[this.starter])?P[this.starter]:P.find(x=>!x.pres)||P[0]).pid;
    st.phase='play';st.step='choose';st.wedge=null;st.solving=null;st.deadline=this.dl(TURN_MS);
    const au=st.author?this.P(st.author):null;this.log(`${st.round}. bulmaca: ${st.cat}${au?' · '+au.nick+' yazdı':''}. Sıra ${this.P(st.turn)?.nick||''}'da!`);this.publish()}
  win(p,msg){const st=this.st,earned=p.round+SOLVE_BONUS;
    const gains={};for(const x of st.players){gains[x.pid]=x.pid===p.pid?earned:0}
    p.score+=earned;st.players.forEach(x=>x.round=0);this.refreshBoard(true);clearTimeout(this.timer);
    st.solved={text:this.answer,cat:st.cat,by:p.pid,nick:p.nick,earned,gains,author:st.author};st.phase='roundEnd';st.step=null;st.deadline=0;this.log(msg);this.publish()}
  final(){const st=this.st;clearTimeout(this.timer);st.phase='final';st.step=null;st.deadline=0;
    const ranked=st.players.filter(x=>!x.pres).slice().sort((a,b)=>b.score-a.score);st.ranked=ranked.map(x=>({nick:x.nick,score:x.score,pid:x.pid}));this.publish()}
}

/* oda sahibi sayfayı yenilerse kaldığı yerden devam */
(async()=>{const h=LS.get('cf_host',null);if(!sess||!sess.host||!h||h.code!==sess.code||h.pid!==sess.pid)return;
  try{await connect([sess.b||0,0,1,2,3])}catch(e){return}if(await newerRoom(sess.code,(h.st&&h.st.ep)||0)){sess.host=false;saveSess();LS.set('cf_host',null);attachClient(sess.code);hello();return}H=new Host(h.code,h.pid,sess.nick,h);attachClient(sess.code);H.publish()})();
/* oyuncu sayfayı yenilerse odaya geri dön */
(async()=>{if(!sess||sess.host||(qCode&&qCode!==sess.code))return;try{await connect([sess.b||0,0,1,2,3])}catch(e){return}attachClient(sess.code);hello()})();

/* ================= ses ================= */
function muted(){try{return localStorage.getItem('aos_mute')==='1'}catch(e){return false}}
let AC=null;function peg(){if(muted())return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const n=Math.floor(AC.sampleRate*.025),b=AC.createBuffer(1,n,AC.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=3500;f.Q.value=2;g.gain.value=.8;s.connect(f);f.connect(g);g.connect(AC.destination);s.start()}catch(e){}}
function beep(f,d,v=.1,type='sine'){if(muted())return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
const sDing=()=>{beep(880,.15);setTimeout(()=>beep(1320,.25),120)};
const sBuzz=()=>beep(130,.4,.12,'sawtooth');
const sWin=()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.3,.1,'triangle'),i*130));
const sTick=()=>{peg();const p=$('.pointer');if(p){p.style.setProperty('--pr','-14deg');clearTimeout(sTick.t);sTick.t=setTimeout(()=>p.style.setProperty('--pr','0deg'),70)}};

/* ================= ekran ================= */
function show(id){if(window.Sohbet)Sohbet.room(sess&&id!=='s-enter'?sess.code:null);document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));window.scrollTo({top:0})}
function toast(t){const d=document.createElement('div');d.textContent=t;$('#toasts').appendChild(d);setTimeout(()=>d.remove(),3500)}
function link(){const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('oda',sess.code);if(brokerIdx)u.searchParams.set('b',brokerIdx);if(testBroker)u.searchParams.set('broker',testBroker);return u.toString()}
$('#b-share').addEventListener('click',async()=>{const url=link();if(navigator.share){try{await navigator.share({title:'Çarkıfelek',text:`Çarkıfelek oynuyoruz! Oda kodu: ${sess.code}`,url});return}catch(e){}}copy(url)});
$('#b-copy').addEventListener('click',()=>copy(link()));
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Link kopyalandı')}catch(e){prompt('Linki kopyala:',t)}}

let lastPhase=null,lastLog=-1,lastBoard=null,wheelAngle=0,spinAnim=null,lastSpin=0,lastRoundShown=null;
function render(prev){if(!S||!sess)return;const bl=$('#b-leave');if(bl)bl.textContent=isHost()?'Odayı kapat':'Odadan ayrıl';const ph=S.phase;$('#hostpin').style.display=isHost()?'':'none';if(isHost()||ph==='play')keepAwake();
  $('#hostbar').style.display=isHost()&&ph==='play'?'flex':'none';
  if(ph==='lobby'){show2('s-lobby');renderLobby()}
  else if(ph==='play'||ph==='roundEnd'){show2('s-play');renderPlay(prev);renderRound()}
  else if(ph==='final'){$('#ov-round').classList.remove('on');if(lastPhase!=='final'){show('s-final');renderFinal()}}
  if(ph!=='roundEnd')$('#ov-round').classList.remove('on');
  lastPhase=ph}
function show2(id){if(!$('#'+id).classList.contains('on'))show(id)}

/* lobi */
const catsEl=$('#l-cats');catsEl.innerHTML=Object.entries(PUZ_CATS).map(([k,v])=>`<button data-c="${k}">${v}</button>`).join('');
function curSettings(){return{rounds:+($('#l-rounds button.on')?.dataset.v||4),vowel:+($('#l-vowel button.on')?.dataset.v||250),cats:[...document.querySelectorAll('#l-cats button.on')].map(b=>b.dataset.c),timer:$('#l-timer').checked,pres:$('#l-pres').checked}}
function sendSettings(){if(isHost())send('settings',curSettings())}
document.querySelectorAll('#l-rounds button,#l-vowel button').forEach(b=>b.addEventListener('click',()=>{b.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));sendSettings()}));
catsEl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;b.classList.toggle('on');if(!catsEl.querySelector('.on'))b.classList.add('on');sendSettings()});
$('#l-timer').addEventListener('change',sendSettings);$('#l-pres').addEventListener('change',sendSettings);
$('#b-start').addEventListener('click',()=>send('start'));
$('#b-leave').addEventListener('click',leaveRoom);
document.addEventListener('click',e=>{const a=e.target.closest('a.home');if(!a||!sess||!S)return;if(isHost()){e.preventDefault();if(confirm('Oyun Salonuna dönersen oda kapanır. Kapatılsın mı?')){H.close();setTimeout(()=>location.href='../',300)}}else send('bye')},true);
$('#b-pz').addEventListener('click',()=>{if(/[qwxQWX]/.test($('#pz-text').value)){$('#e-pz').textContent='Türkçede Q, W, X harfleri yok; bu harfleri kullanmadan yaz.';return}const txt=normPuzzle($('#pz-text').value);if(!txt||!wrapRows(txt)){$('#e-pz').textContent='Kelimeler en fazla 12 harf olmalı ve tahtaya (4 satır) sığmalı.';return}$('#e-pz').textContent='';const ct=clean($('#pz-cat').value,24);send('addpz',{text:txt,cat:ct});const L=mine().filter(x=>x.t!==txt);L.unshift({t:txt,c:ct});LS.set('cf_mine',L.slice(0,30));added.add(txt);$('#pz-text').value='';renderMine()});
/* daha önce yazılan bulmacalar bu cihazda saklanır; yeni odada tek dokunuşla eklenir */
const mine=()=>{const a=LS.get('cf_mine',[]);return Array.isArray(a)?a:[]};let added=new Set(),addedRoom=null;
function renderMine(){const L=mine(),b=$('#pz-mine');if(S&&S.code!==addedRoom){addedRoom=S.code;added=new Set()}const left=L.filter(x=>!added.has(x.t));b.style.display=left.length?'':'none';b.textContent=`Kayıtlı bulmacalarımı ekle (${Math.min(10,left.length)})`}
$('#pz-mine').addEventListener('click',()=>{const n=(S&&S.pz[sess.pid])||0;mine().filter(x=>!added.has(x.t)).slice(0,Math.max(0,10-n)).forEach(x=>{added.add(x.t);send('addpz',{text:x.t,cat:x.c})});renderMine()});
$('#b-pzclr').addEventListener('click',()=>{added=new Set();send('clrpz');renderMine()});
function pzInfo(m){if(!m.ok){$('#e-pz').textContent='Bu bulmaca tahtaya sığmıyor.';return}$('#pz-info').textContent=m.clr?'Bulmacaların silindi.':`Eklendi! Senin ${m.n} bulmacan sırada. Kimseye göstermedik 🤫`}
function renderLobby(){const host=isHost(),s=S.settings;renderMine();
  $('#l-code').textContent=S.code;$('#l-me').innerHTML=esc(sess.nick)+(host?' · oda sahibi':'');
  const real=S.players.filter(p=>!p.pres);$('#l-count').textContent=`(${S.players.length})`;
  $('#l-players').innerHTML=S.players.map(p=>`<li>${av(p.nick)}<span class="nm">${esc(p.nick)}${p.on?'':' <span class="mut">(çevrimdışı)</span>'}</span>${p.pid===S.hostPid?'<span class="tag">oda sahibi</span>':''}${p.pres?'<span class="tag p">sunucu</span>':''}${S.pz[p.pid]?`<span class="tag p">✍️ ${S.pz[p.pid]}</span>`:''}${host&&p.pid!==sess.pid?`<button data-k="${p.pid}" aria-label="Çıkar">✕</button>`:''}</li>`).join('');
  $('#l-players').querySelectorAll('button[data-k]').forEach(b=>b.onclick=()=>{if(confirm('Bu oyuncu odadan çıkarılsın mı?'))send('kick',{who:b.dataset.k})});
  $('#l-hostonly').style.display=host?'':'none';$('#l-guestnote').style.display=host?'none':'';
  document.querySelectorAll('#l-rounds button').forEach(b=>b.classList.toggle('on',+b.dataset.v===s.rounds));
  document.querySelectorAll('#l-vowel button').forEach(b=>b.classList.toggle('on',+b.dataset.v===s.vowel));
  document.querySelectorAll('#l-cats button').forEach(b=>b.classList.toggle('on',s.cats.includes(b.dataset.c)));
  $('#l-timer').checked=s.timer;$('#l-pres').checked=!!S.players.find(p=>p.pid===S.hostPid)?.pres;
  const pzn=Object.values(S.pz).reduce((a,b)=>a+b,0);
  $('#l-summary').textContent=`${s.rounds} bulmaca · sesli harf ${s.vowel} · ${s.timer?'süreli':'süresiz'} · ${s.cats.map(c=>PUZ_CATS[c]).join(', ')}${pzn?` · ailenin yazdığı ${pzn} bulmaca`:''}`;
  $('#b-start').style.display=host?'':'none';$('#b-start').disabled=!real.length;$('#b-start').textContent=real.length<2?'Oyunu başlat (tek kişi de olur)':'Oyunu başlat';
  $('#l-wait').style.display='';$('#l-wait').textContent=host?'Oyun senin cihazından yönetilir: oyun boyunca bu sayfayı açık tut, telefonu kilitleme.':'Oda sahibinin oyunu başlatması bekleniyor…'}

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
    if(lastLog>=0&&S.lastHit&&S.lastHit.id===S.logId){if(S.lastHit.L)sDing();else if(S.lastHit.miss||S.lastHit.bust)sBuzz()}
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
function renderRound(){const ov=$('#ov-round');if(S.phase!=='roundEnd'||!S.solved){return}
  const s=S.solved,key=S.gameId+'-'+S.round;
  $('#r-cat').textContent=s.cat;$('#r-text').textContent=s.text;
  $('#r-who').innerHTML=`🎉 <b>${esc(s.nick)}</b> çözdü ve <b>+${s.earned}</b> puan kazandı!`;
  const P=S.players.filter(p=>!p.pres).slice().sort((a,b)=>b.score-a.score);
  $('#r-stand').innerHTML=P.map((p,i)=>`<li class="${p.pid===sess.pid?'me':''}"><span>${i+1}.</span>${av(p.nick)}<span class="nm">${esc(p.nick)}</span>${s.gains[p.pid]?`<span class="gn">+${s.gains[p.pid]}</span>`:''}<span class="sc">${p.score}</span></li>`).join('');
  const last=S.round>=S.settings.rounds;$('#b-next').textContent=last?'Sonuçları göster':'Sonraki bulmaca';
  $('#b-next').style.display=isHost()?'':'none';$('#r-wait').style.display=isHost()?'none':'';
  if(lastRoundShown!==key){lastRoundShown=key;setTimeout(()=>{if(S.phase==='roundEnd'){ov.classList.add('on');sWin();if(s.by===sess.pid)confetti()}},1400)}}
$('#b-next').addEventListener('click',()=>send('next'));
$('#b-pass').addEventListener('click',()=>send('pass'));
$('#b-endnow').addEventListener('click',()=>{if(confirm('Oyun şimdi bitirilsin mi?'))send('endnow')});

/* final */
function renderFinal(){const R=S.ranked||[];const top=R.slice(0,3),order=[top[1],top[0],top[2]],Hh=[110,160,80],C=['#d9dde6','#ffc93c','#eab78a'],N=[2,1,3];
  $('#f-win').textContent=R[0]?`${R[0].nick} ${R[0].score} puanla kazandı!`:'';
  $('#podium').innerHTML=order.map((p,i)=>p?`<div>${av(p.nick)}<div style="margin:4px 0">${esc(p.nick)}</div><i style="height:${Hh[i]}px;background:${C[i]}">${N[i]}</i></div>`:'').join('');
  document.querySelectorAll('#podium .av').forEach(e=>e.style.margin='0 auto');
  $('#f-stand').innerHTML=R.map((p,i)=>`<li class="${p.pid===sess.pid?'me':''}"><span>${i+1}.</span>${av(p.nick)}<span class="nm">${esc(p.nick)}</span><span class="sc">${p.score}</span></li>`).join('');
  $('#b-again').style.display=isHost()?'':'none';sWin();confetti();saveGame()}
$('#b-again').addEventListener('click',()=>send('lobby'));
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
