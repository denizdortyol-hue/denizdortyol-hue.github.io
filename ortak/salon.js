/* Aile Oyun Salonu · Aile Ligi ve uygulama kaydı
   Biten her oyunun sonucu bu cihazda saklanır (aos_lig). Ana sayfa açılınca cihazlar kayıtlarını ücretsiz ve herkese açık
   MQTT sunucularında birbirine gösterir, böylece herkes aynı tabloyu görür. Paylaşılan bilgi: takma ad, oyun, puan, tarih. */
(function(){
if(window.Salon)return;
const BASE=(()=>{try{return new URL('.',document.currentScript.src).href}catch(e){return'/ortak/'}})();
const GAMES={isim:'İsim Şehir',cark:'Çarkıfelek',bq:'Bilgi Yarışması',kelime:'Kelime Avı',pisti:'Pişti',sonkart:'Son Kart',blackjack:'Blackjack',rulet:'Rulet',okey:'Okey',dizme:'Taş Dizme',zincir:'Kelime Zinciri',dovus:'ÖteKavli Kapışması',emlak:'Türkiye Emlak',okey101:'101 Okey'};
/* yalnız puanı "yüksek daha iyi" ve oyunlar arası karşılaştırılabilir olanlarda rekor tutulur */
const RECORD=['isim','cark','bq','kelime'];
const KEY='aos_lig',MAX=400,SHARE=120,WIN=3,JOIN=1;
const get=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const low=s=>String(s).toLocaleLowerCase('tr-TR').trim();
const clean=s=>String(s==null?'':s).replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,16);
/* kayıt: {i:oyun kimliği, g:oyun, t:zaman, p:[[ad,puan],...]} — yalnız gerçek oyuncular */
function valid(r){if(!r||typeof r!=='object'||typeof r.i!=='string'||!/^[A-Z0-9]{3,8}-[a-z0-9]{5,12}$/.test(r.i)||!GAMES[r.g]||!Number.isFinite(r.t)||!Array.isArray(r.p))return null;
  if(r.t<1.7e12||r.t>Date.now()+864e5)return null;
  const p=r.p.slice(0,24).map(x=>Array.isArray(x)?[clean(x[0]),Math.round(Number(x[1]))]:null).filter(x=>x&&x[0]&&Number.isFinite(x[1])&&Math.abs(x[1])<1e6);
  return p.length?{i:r.i,g:r.g,t:Math.round(r.t),p}:null}
const all=()=>{const a=get(KEY,[]);return Array.isArray(a)?a:[]};
function merge(list){const cur=all(),ids=new Set(cur.map(r=>r.i));let n=0;for(const x of list){const r=valid(x);if(!r||ids.has(r.i))continue;ids.add(r.i);cur.push(r);n++}
  if(n){cur.sort((a,b)=>b.t-a.t);set(KEY,cur.slice(0,MAX))}return n}
/* oyunların kendi geçmişleri (İsim Şehir, Çarkıfelek ve Bilgi Yarışması eskiden beri tutuyor) */
function importOld(){const L=[];
  for(const g of get('is2_games',[])||[])if(g&&g.players)L.push({i:g.id,g:'isim',t:g.date,p:g.players.map(p=>[p.n,p.s])});
  for(const g of get('cf_games',[])||[])if(g&&g.r)L.push({i:g.id,g:'cark',t:g.at,p:g.r});
  for(const g of get('bq_games',[])||[])if(g&&g.r)L.push({i:g.id,g:'bq',t:g.at,p:g.r});
  return merge(L)}
/* bir oyunda kim kaç lig puanı aldı: kazanan 3, katılan 1; tek kişilik oyun lige girmez */
function pointsOf(r){if(r.p.length<2)return[];const max=Math.max(...r.p.map(x=>x[1])),same=r.p.every(x=>x[1]===max);return r.p.map(x=>({n:x[0],win:!same&&x[1]===max,pt:!same&&x[1]===max?WIN:JOIN}))}
function weekStart(now){const d=new Date(now||Date.now());d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()}
function table(from,to){const m={};for(const r of all()){if(from&&r.t<from||to&&r.t>=to)continue;for(const x of pointsOf(r)){const k=low(x.n),a=m[k]||(m[k]={n:x.n,pt:0,w:0,g:0});a.pt+=x.pt;a.g++;if(x.win)a.w++}}
  return Object.values(m).sort((a,b)=>b.pt-a.pt||b.w-a.w||a.g-b.g||a.n.localeCompare(b.n,'tr'))}
function records(){const out=[];for(const g in GAMES){let best=null;const wins={};let n=0;for(const r of all()){if(r.g!==g)continue;n++;if(RECORD.includes(g))for(const[a,s]of r.p)if(s>0&&(!best||s>best.s))best={n:a,s,t:r.t};for(const x of pointsOf(r))if(x.win){const k=low(x.n);(wins[k]=wins[k]||{n:x.n,w:0}).w++}}
    const top=Object.values(wins).sort((a,b)=>b.w-a.w)[0]||null;if(n)out.push({g,name:GAMES[g],n,best,top})}return out}
function add(rec,meNick){const had=all().some(r=>r.i===rec.i);if(had)return null;if(!merge([rec]))return null;const me=pointsOf(valid(rec)||{p:[]}).find(x=>low(x.n)===low(meNick||''));return me||null}

/* cihazlar arası eşitleme (yalnız ana sayfa çağırır) */
let BROKERS=['wss://mqtt.eclipseprojects.io:443/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt','wss://test.mosquitto.org:8081'];
let TOPIC='aile-oyun-salonu/lig/v1/';
{const q=new URLSearchParams(location.search).get('brokers');if(q&&/^ws:\/\/localhost/.test(q)){BROKERS=q.split(',')}}
function devId(){let d=get('aos_dev','');if(!/^[a-z0-9]{12}$/.test(d)){d=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>'abcdefghijklmnopqrstuvwxyz0123456789'[b%36]).join('');set('aos_dev',d)}return d}
function lib(){return window.mqtt?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src=BASE+'mqtt.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
let syncing=false;
async function sync(onChange,ms){if(syncing)return;syncing=true;try{await lib()}catch(e){syncing=false;return}
  const id=devId(),conns=[];
  const mine=()=>JSON.stringify({v:1,r:all().filter(r=>r.p.length>1).slice(0,SHARE)});let sent='';
  const push=()=>{const s=mine();if(s===sent)return;sent=s;if(all().some(r=>r.p.length>1))conns.forEach(c=>{if(c.connected)try{c.publish(TOPIC+id,s,{qos:1,retain:true})}catch(e){}})};
  BROKERS.forEach(u=>{try{const c=mqtt.connect(u,{clientId:'lig_'+id.slice(0,8)+Math.random().toString(36).slice(2,6),clean:true,reconnectPeriod:0,connectTimeout:7000});conns.push(c);let docs=0;
    c.on('connect',()=>{c.subscribe(TOPIC+'+',{qos:1});if(all().some(r=>r.p.length>1))try{c.publish(TOPIC+id,mine(),{qos:1,retain:true})}catch(e){}});
    c.on('message',(t,b)=>{if(++docs>200||b.length>60000||t===TOPIC+id)return;let m;try{m=JSON.parse(b.toString())}catch(e){return}if(!m||m.v!==1||!Array.isArray(m.r))return;if(merge(m.r.slice(0,SHARE))){onChange&&onChange();clearTimeout(push.t);push.t=setTimeout(push,1500)}});
    c.on('error',()=>{try{c.end(true)}catch(e){}})}catch(e){}});
  setTimeout(()=>{conns.forEach(c=>{try{c.end()}catch(e){}});syncing=false},ms||25000)}

importOld();setInterval(importOld,5000);
window.Salon={GAMES,WIN,JOIN,all,add,merge,importOld,table,records,weekStart,sync,pointsOf};
/* uygulama gibi açılma ve zayıf internette açılabilme; İstanbul 2027 sayfası bunun dışında */
if('serviceWorker'in navigator&&location.protocol==='https:'||/[?&]sw=1/.test(location.search))addEventListener('load',()=>{try{navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{})}catch(e){}});
})();
