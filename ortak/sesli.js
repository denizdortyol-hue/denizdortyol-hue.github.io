/* Aile Oyun Salonu · canlı sesli sohbet
   Mikrofonu açan, kapatana kadar odadaki herkesle konuşur (bas-konuş değil).
   Ses telefonlar arasında doğrudan (WebRTC) gider; bağlantıyı kurmak için gereken kısa mesajlar
   odanın mevcut kanalından (sohbet ile aynı yoldan) iletilir. Sunucu yoktur.
   Bazı mobil hatlarda iki telefon doğrudan bağlanamayabilir; o kişi için "bağlanamadı" yazar. */
(function(){
if(window.Sesli)return;
const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']}];
const HB=8000,GONE=26000;
let o=null,code=null,on=false,micOn=false,stream=null,AC=null,panOpen=false,hbT=null,needTap=false;
let peers={},who={},seen=[],speak={},meters={};
const $=s=>document.getElementById(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rid=()=>Math.random().toString(36).slice(2,10);
const me=()=>o&&o.me&&o.me().pid;
const css=`
#sv-btn{position:fixed;right:80px;bottom:16px;z-index:70;width:56px;height:56px;border-radius:50%;border:0;background:linear-gradient(#fffaf0,#efe3c8);color:#6b6457;box-shadow:0 4px 0 #c9b48a,0 10px 22px rgba(0,0,0,.35);display:none;place-items:center;cursor:pointer}
#sv-btn.show{display:grid}#sv-btn svg{width:28px;height:28px}
#sv-btn.in{background:linear-gradient(#5fbf8f,#2f8f63);color:#fff;box-shadow:0 4px 0 #1f6646,0 10px 22px rgba(0,0,0,.35)}
#sv-btn.in.mute{background:linear-gradient(#e7a3a3,#b5434f);box-shadow:0 4px 0 #7d2732,0 10px 22px rgba(0,0,0,.35)}
#sv-btn.talk{animation:svp 1s ease-in-out infinite}@keyframes svp{50%{box-shadow:0 4px 0 #1f6646,0 0 0 8px rgba(95,191,143,.35)}}
#sv-btn i{position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;border-radius:11px;background:#2f8f63;color:#fff;font:800 12px/22px Outfit,Nunito,sans-serif;font-style:normal;padding:0 5px;display:none}
#sv-btn i.on{display:block}
#sv-peek{position:fixed;right:144px;bottom:24px;z-index:70;max-width:min(240px,60vw);background:#fbf5e9;color:#2a2622;border-radius:16px 16px 4px 16px;padding:8px 12px;font:700 14px/1.3 Outfit,Nunito,sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.3);opacity:0;transform:translateY(8px);transition:.25s;pointer-events:none}
#sv-peek.on{opacity:1;transform:none}#sv-peek b{color:#2f8f63}
#sv-pan{position:fixed;right:12px;bottom:84px;z-index:81;width:min(320px,calc(100vw - 24px));background:#fbf5e9;color:#2a2622;border-radius:20px;box-shadow:0 12px 36px rgba(0,0,0,.4);padding:12px 14px 14px;font-family:Outfit,Nunito,sans-serif;display:none}
#sv-pan.on{display:block}
#sv-pan header{display:flex;align-items:center;justify-content:space-between;font:800 18px Fraunces,Georgia,serif;color:#1f5446;margin-bottom:6px}
#sv-pan header button{width:40px;height:40px;border:0;border-radius:50%;background:rgba(0,0,0,.06);font:700 20px/1 Outfit,sans-serif;color:#2a2622;cursor:pointer}
#sv-pan .ppl{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}
#sv-pan .ppl span{display:inline-flex;align-items:center;gap:5px;background:#fff;border:2px solid #e3d6bb;border-radius:999px;padding:4px 10px;font-weight:700;font-size:14px}
#sv-pan .ppl span.talk{border-color:#2f8f63;box-shadow:0 0 0 3px rgba(47,143,99,.25)}
#sv-pan .ppl span.bad{border-color:#b5434f;color:#8a3242}
#sv-pan .mut{color:#7d7468;font-weight:700;font-size:13px;line-height:1.35;margin:0 0 10px}
#sv-pan .row{display:flex;gap:8px}
#sv-pan .row button{flex:1;min-height:48px;border:0;border-radius:14px;font:800 16px Outfit,Nunito,sans-serif;cursor:pointer}
#sv-pan .b1{background:#1f5446;color:#fff}#sv-pan .b1.off{background:#b5434f}
#sv-pan .b2{background:rgba(0,0,0,.08);color:#2a2622}
#sv-pan .tap{display:block;width:100%;margin:0 0 10px;min-height:44px;border:0;border-radius:12px;background:#f2c66d;font:800 15px Outfit,sans-serif;cursor:pointer}`;
const MIC='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="11" y="4" width="10" height="16" rx="5"/><path d="M6 15a10 10 0 0 0 20 0M16 25v4M11 29h10"/></svg>';
const MICX='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="11" y="4" width="10" height="16" rx="5"/><path d="M6 15a10 10 0 0 0 20 0M16 25v4M11 29h10M4 4l24 24"/></svg>';

function build(){if($('sv-btn'))return;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  document.body.insertAdjacentHTML('beforeend',`<button id="sv-btn" aria-label="Sesli sohbet">${MIC}<i></i></button><div id="sv-peek"></div>
  <div id="sv-pan" role="dialog" aria-label="Sesli sohbet"><header>Sesli sohbet<button id="sv-x" aria-label="Kapat">×</button></header><div id="sv-body"></div></div>`);
  $('sv-btn').onclick=()=>{if(!on){join();return}panel(!panOpen)};
  $('sv-x').onclick=()=>panel(false);
  $('sv-body').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.a==='mic')setMic(!micOn);else if(b.dataset.a==='leave'){leave();panel(false)}else if(b.dataset.a==='join')join();else if(b.dataset.a==='tap')unlock()});
}
function panel(v){panOpen=v;$('sv-pan').classList.toggle('on',v);paint()}
function send(d){if(!o||!code)return;o.send(Object.assign({k:'v',id:rid()},d))}
function alive(){const t=Date.now();for(const p in who)if(t-who[p].t>GONE){delete who[p];closePeer(p)}return Object.keys(who)}

/* ---------- arayüz ---------- */
function paint(){const b=$('sv-btn');if(!b)return;const others=alive();
  b.classList.toggle('in',on);b.classList.toggle('mute',on&&!micOn);b.classList.toggle('talk',on&&micOn&&!!speak.me);
  b.innerHTML=(on&&!micOn?MICX:MIC)+'<i></i>';const i=b.querySelector('i');const n=others.length+(on?1:0);i.textContent=n;i.classList.toggle('on',n>0);
  b.setAttribute('aria-label',on?(micOn?'Sesli sohbet: mikrofon açık':'Sesli sohbet: mikrofon kapalı'):'Sesli sohbete katıl');
  if(!panOpen)return;const body=$('sv-body');
  const chip=(pid,n,mic)=>{const P=peers[pid],bad=P&&P.bad,talk=speak[pid];return`<span class="${talk?'talk':''}${bad?' bad':''}">${mic?'🎤':'🔇'} ${esc(n)}${bad?' · bağlanamadı':P&&P.pc&&P.pc.connectionState!=='connected'&&on?' · bağlanıyor…':''}</span>`};
  let h=`<div class="ppl">${on?`<span class="${speak.me?'talk':''}">${micOn?'🎤':'🔇'} Sen</span>`:''}${others.map(p=>chip(p,who[p].n,who[p].mic)).join('')}${!on&&!others.length?'<span>Henüz kimse yok</span>':''}</div>`;
  if(needTap)h+=`<button class="tap" data-a="tap">🔊 Sesi duymak için dokun</button>`;
  if(!on)h+=`<p class="mut">Katılınca mikrofonun açılır ve sen kapatana kadar açık kalır. Kulaklık takarsan oyun sesleri konuşmaya karışmaz.</p><div class="row"><button class="b1" data-a="join">Katıl</button></div>`;
  else h+=`<p class="mut">${stream?(micOn?'Mikrofonun açık: herkes seni duyuyor.':'Mikrofonun kapalı: seni kimse duymuyor, sen herkesi duyuyorsun.'):'Mikrofon izni verilmedi; yalnız dinliyorsun. İzin verip yeniden katılabilirsin.'}${Object.values(peers).some(p=>p.bad)?' Kırmızı görünen kişiyle ağ izin vermediği için ses kurulamadı.':''}</p>
    <div class="row">${stream?`<button class="b1${micOn?'':' off'}" data-a="mic">${micOn?'Mikrofonu kapat':'Mikrofonu aç'}</button>`:''}<button class="b2" data-a="leave">Ayrıl</button></div>`;
  body.innerHTML=h}
let peekT=0;function peek(t){const k=$('sv-peek');if(!k)return;k.innerHTML=t;k.classList.add('on');clearTimeout(peekT);peekT=setTimeout(()=>k.classList.remove('on'),4000)}

/* ---------- ses ölçer (konuşan kişi) ---------- */
function meter(id,ms){try{if(!AC)return;const src=AC.createMediaStreamSource(ms),an=AC.createAnalyser();an.fftSize=512;src.connect(an);meters[id]={an,buf:new Uint8Array(an.fftSize)}}catch(e){}}
setInterval(()=>{let ch=false;for(const id in meters){const m=meters[id];m.an.getByteTimeDomainData(m.buf);let s=0;for(const v of m.buf){const d=(v-128)/128;s+=d*d}const lvl=Math.sqrt(s/m.buf.length);
    const t=lvl>0.045&&(id!=='me'||micOn);if(!!speak[id]!==t){speak[id]=t;ch=true}}if(ch)paint()},200);

/* ---------- bağlantılar ---------- */
function audioEl(pid){let a=document.getElementById('sv-a-'+pid);if(!a){a=document.createElement('audio');a.id='sv-a-'+pid;a.autoplay=true;a.setAttribute('playsinline','');a.style.display='none';document.body.appendChild(a)}return a}
function closePeer(pid){const P=peers[pid];if(P){try{P.pc&&P.pc.close()}catch(e){}clearTimeout(P.retry)}delete peers[pid];delete meters[pid];delete speak[pid];const a=document.getElementById('sv-a-'+pid);if(a){a.srcObject=null;a.remove()}}
function makePc(pid){closePeer(pid);const pc=new RTCPeerConnection({iceServers:ICE});const P={pc,pend:[],bad:false};peers[pid]=P;
  if(stream)stream.getTracks().forEach(t=>pc.addTrack(t,stream));else pc.addTransceiver('audio',{direction:'recvonly'});
  pc.onicecandidate=e=>{if(e.candidate)send({t:'ice',to:pid,c:e.candidate.toJSON()})};
  pc.ontrack=e=>{const ms=e.streams&&e.streams[0]||new MediaStream([e.track]);const a=audioEl(pid);a.srcObject=ms;const pr=a.play();if(pr&&pr.catch)pr.catch(()=>{needTap=true;paint()});meter(pid,ms)};
  pc.onconnectionstatechange=()=>{const s=pc.connectionState;if(peers[pid]!==P)return;
    if(s==='connected'){P.bad=false;P.tries=0}
    if(s==='failed'){P.bad=true;P.tries=(P.tries||0)+1;if(me()<pid&&P.tries<3)P.retry=setTimeout(()=>{if(on&&who[pid]){const t=P.tries;call(pid);if(peers[pid])peers[pid].tries=t}},3000)}
    paint()};
  return P}
async function call(pid){if(!on)return;const P=makePc(pid);try{const d=await P.pc.createOffer();await P.pc.setLocalDescription(d);send({t:'sdp',to:pid,d:{type:P.pc.localDescription.type,sdp:P.pc.localDescription.sdp}})}catch(e){P.bad=true;paint()}}
function ensure(pid){if(!on||!who[pid]||peers[pid])return;if(me()<pid)call(pid)}
async function onSdp(pid,d){if(!on||!d||!d.type)return;try{
  if(d.type==='offer'){const P=makePc(pid);await P.pc.setRemoteDescription(d);for(const c of P.pend.splice(0))await P.pc.addIceCandidate(c).catch(()=>{});
    const a=await P.pc.createAnswer();await P.pc.setLocalDescription(a);send({t:'sdp',to:pid,d:{type:P.pc.localDescription.type,sdp:P.pc.localDescription.sdp}})}
  else if(d.type==='answer'){const P=peers[pid];if(!P||P.pc.signalingState!=='have-local-offer')return;await P.pc.setRemoteDescription(d);for(const c of P.pend.splice(0))await P.pc.addIceCandidate(c).catch(()=>{})}
  }catch(e){const P=peers[pid];if(P){P.bad=true;paint()}}}
function onIce(pid,c){const P=peers[pid];if(!P||!c)return;if(P.pc.remoteDescription)P.pc.addIceCandidate(c).catch(()=>{});else P.pend.push(c)}

/* ---------- katıl / ayrıl ---------- */
function unlock(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}needTap=false;document.querySelectorAll('audio[id^="sv-a-"]').forEach(a=>{const p=a.play();if(p&&p.catch)p.catch(()=>{})});paint()}
async function join(){if(on||!code)return;unlock();
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})}catch(e){stream=null}
  if(!code)return;on=true;micOn=!!stream;if(stream)meter('me',stream);
  send({t:'on',mic:micOn});clearInterval(hbT);hbT=setInterval(()=>{send({t:'hi',mic:micOn});alive();paint()},HB);
  alive().forEach(ensure);panel(true);
  if(!stream)peek('Mikrofon izni verilmedi. Şimdilik yalnız dinliyorsun.')}
function leave(silent){if(!on)return;on=false;clearInterval(hbT);if(!silent)send({t:'off'});for(const p in peers)closePeer(p);
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}delete meters.me;speak={};micOn=false;paint()}
function setMic(v){if(!stream)return;micOn=v;stream.getAudioTracks().forEach(t=>t.enabled=v);send({t:'hi',mic:micOn});paint()}

/* ---------- gelen mesajlar ---------- */
function recv(m){if(!m||m.k!=='v')return false;if(m.id){if(seen.includes(m.id))return true;seen.push(m.id);if(seen.length>400)seen=seen.slice(-200)}
  const pid=String(m.pid||'');if(!pid||pid===me())return true;if(m.to&&m.to!==me())return true;const n=String(m.n||'?').slice(0,16);
  if(m.t==='on'||m.t==='hi'){const was=!!who[pid];who[pid]={n,t:Date.now(),mic:!!m.mic};
    if(m.t==='on'){if(on)send({t:'hi',mic:micOn});if(!on&&!was)peek(`<b>${esc(n)}</b> sesli sohbete katıldı · katılmak için 🎤`)}
    if(on)ensure(pid)}
  else if(m.t==='off'){delete who[pid];closePeer(pid)}
  else if(m.t==='sdp'){who[pid]=who[pid]||{n,t:Date.now(),mic:true};who[pid].t=Date.now();onSdp(pid,m.d)}
  else if(m.t==='ice')onIce(pid,m.c);
  paint();return true}
function room(c){c=c||null;if(c===code)return;if(on)leave();code=c;who={};build();$('sv-btn').classList.toggle('show',!!code);if(!code)panel(false);paint()}
window.addEventListener('pagehide',()=>{if(on)leave()});
window.Sesli={init(opts){o=opts;if(document.body)build();else document.addEventListener('DOMContentLoaded',build)},recv,room,join,leave,setMic,
  stats:async()=>{const r={};for(const[k,v]of Object.entries(peers)){if(!v.pc)continue;const st=await v.pc.getStats();st.forEach(x=>{if(x.type==='inbound-rtp'&&x.kind==='audio')r[k]={bytes:x.bytesReceived,level:x.audioLevel}})}return r},
  state:()=>({on,micOn,code,who:Object.keys(who),peers:Object.fromEntries(Object.entries(peers).map(([k,v])=>[k,v.pc?v.pc.connectionState:'?'])),speak:{...speak}})};
})();
