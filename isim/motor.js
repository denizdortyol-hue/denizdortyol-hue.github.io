/* İsim Şehir · oyun motoru — aynı dosya hem tarayıcıda (isim-sehir sayfası) hem oyun sunucusunda çalışır.
   sozluk: sözlüğü (dict.json) getiren işlev */
(function(kok){
function motor(sozluk){
const CATS={isim:'İsim',sehir:'Şehir',hayvan:'Hayvan',bitki:'Bitki',esya:'Eşya',ulke:'Ülke',meslek:'Meslek',yemek:'Yemek',renk:'Renk',spor:'Spor dalı',marka:'Marka',meyve:'Meyve',oyuncak:'Oyuncak',cizgi:'Çizgi film karakteri'};
const LETTERS='ABCÇDEFGHİKLMNOÖPRSŞTUÜVYZ'.split('');
const HARD=['Ç','Ö','Ü','V','Y'];
const PRESETS={klasik:{cats:['isim','sehir','hayvan','bitki','esya','ulke'],time:90,easy:false,surprise:false},cocuk:{cats:['isim','hayvan','meyve','renk','oyuncak','cizgi'],time:120,easy:true,surprise:true},hizli:{cats:['isim','sehir','hayvan','esya'],time:45,easy:false,surprise:true}};
const tr=s=>String(s||'').toLocaleLowerCase('tr-TR');
const fold=s=>tr(s).replace(/ç/g,'c').replace(/ğ/g,'g').replace(/ı/g,'i').replace(/ö/g,'o').replace(/ş/g,'s').replace(/ü/g,'u').replace(/â/g,'a').replace(/î/g,'i').replace(/û/g,'u');
const clean=(s,n)=>String(s||'').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
const norm=s=>tr(clean(s,60)).replace(/[^\p{L}\p{N} ]/gu,'').replace(/\s+/g,' ').trim();
const key=s=>fold(norm(s)).replace(/ /g,'');
function catName(id,st){if(CATS[id])return CATS[id];const f=(((st||{}).settings||{}).custom||[]).find(x=>x.id===id);return f?f.name:id}
let DICT=null;
async function loadDict(){if(DICT)return DICT;try{const j=await sozluk();const D={};for(const c in j){const m=new Map();for(const w of j[c].split('|')){const k=key(w);if(!k)continue;const o=m.get(k);if(o===undefined)m.set(k,w);else if(![].concat(o).includes(w))m.set(k,[].concat(o,w))}D[c]=m}DICT=D}catch(e){return{}}return DICT}
function lev1(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}return d+(a.length-i)+(b.length-j)<=1}
function lookup(cat,ans,letter,LEARN){const k=key(ans);if(!k)return null;const pick=v=>{const A=[].concat(v);return A.find(x=>firstL(x)===letter)||A[0]};const L=LEARN[cat]||{};if(L[k]&&firstL(L[k])===letter)return{canon:L[k],src:'learn'};const m=DICT&&DICT[cat];if(!m)return null;if(m.has(k))return{canon:pick(m.get(k)),src:'dict'};if(k.length>=5){for(const[kk,w]of m){if(kk[0]===k[0]&&lev1(kk,k)){const c=pick(w);if(firstL(c)===letter)return{canon:c,src:'fuzzy'}}}}return null}
const HAT={'Â':'A','Î':'İ','Û':'U'};
const firstL=s=>{const c=clean(s,60).charAt(0).toLocaleUpperCase('tr-TR');return HAT[c]||c};
/* ilk harf birebir aynı olmalı: S ile Ş, C ile Ç, G ile Ğ, O ile Ö, U ile Ü, I ile İ farklı harflerdir */
function firstOk(ans,letter){const f=firstL(ans);if(!f)return'empty';return f===letter?'ok':'no'}
function decide(r,owner){if(r.letterFail||!r.a)return false;if(r.forced!==undefined)return r.forced;let y=0,n=0;for(const p in(r.votes||{})){if(p===owner)continue;if(r.votes[p]>0)y++;else if(r.votes[p]<0)n++}if(y>n)return true;if(n>y)return false;return r.base}
function scoreH(h){const pids=Object.keys(h.rows),mult=h.special==='double'?2:1;
  for(const c of h.cats){for(const p of pids){const r=h.rows[p][c];r.ok=decide(r,p)}
    const valid=pids.filter(p=>h.rows[p][c].ok),cnt={};for(const p of valid){const k=h.rows[p][c].canon;cnt[k]=(cnt[k]||0)+1}
    for(const p of pids){const r=h.rows[p][c];r.pts=!r.ok?0:((valid.length===1&&pids.length>1)?20:cnt[r.canon]>1?5:10)*mult}}}
class Host{
  constructor(code,pid,nick,from,net){
    this.net=net;this.LEARN=net.learn0?net.learn0():{};this.code=code;this.pid=pid;this.startedAt=Date.now();
    this.R={code,hostPid:pid,players:{},settings:{cats:PRESETS.klasik.cats.slice(),custom:[],time:90,rounds:5,stop:true,easy:false,surprise:false,extra:{}},phase:'lobby',round:0,letter:null,used:[],endsAt:0,stopBy:null,special:null,answers:{},hist:[],carry:{},note:null,gameId:null};
    this.R.players[pid]={pid,nick,last:Date.now(),on:true};
    if(from)this.adopt(from);
  }
  adopt(st){const R=this.R;R.ep=(st.ep||0)+1;R.settings=Object.assign(R.settings,st.settings||{});R.round=st.round||0;R.used=st.used||[];R.letter=st.letter;R.gameId=st.gameId||null;R.phase=(st.phase==='play'||st.phase==='checking')?'results':st.phase;
    for(const p of st.players||[]){R.players[p.pid]=R.players[p.pid]||{pid:p.pid,nick:p.nick,last:Date.now(),on:p.on};R.carry[p.pid]=p.score||0}
    if(st.result){R.hist=[st.result];for(const pid in st.result.rows)for(const c in st.result.rows[pid])R.carry[pid]=(R.carry[pid]||0)-(st.result.rows[pid][c].pts||0)}
    if(R.phase==='results'&&!R.hist.length)R.phase='lobby'}
  start(){loadDict();this.publish();clearInterval(this.hb);if(!this.net.server)this.hb=setInterval(()=>this.beat(),3000)}
  stop(){clearInterval(this.hb);clearTimeout(this.timer)}
  close(){if(this.closed)return;this.closed=true;this.R.closed=true;this.publish();this.stop();this.net.closed(this)}
  kayit(){return{R:this.R,learn:this.net.server?this.LEARN:undefined}}
  /* oyun sunucusu için: oyuncu listesi, evre, yönetimi devretme, bağlantısı kopan oyuncu, saat */
  oyuncular(){return Object.values(this.R.players)}
  get evre(){return this.R.phase}
  sahipYap(pid){this.pid=pid;this.R.hostPid=pid}
  dus(pid){const p=this.R.players[pid];if(p)p.last=1}
  tick(){const n=Date.now();if(n-(this.tk||0)<3000)return;this.tk=n;this.beat()}
  finalEnd(){const R=this.R;let e=R.endsAt;for(const p of Object.values(R.players)){const x=(R.settings.extra||{})[p.pid]||0;if(x&&p.on)e=Math.max(e,R.endsAt+x*1000)}return e}
  personalEnd(pid){return this.R.endsAt+(((this.R.settings.extra||{})[pid])||0)*1000}
  beat(){if(!this.net.alive(this)){clearInterval(this.hb);return}const R=this.R,now=Date.now();let ch=false;for(const p of Object.values(R.players)){const on=(!this.net.server&&p.pid===this.pid)||now-p.last<25000;if(on!==p.on){p.on=on;ch=true}}
    if(R.hostPid!==this.pid)return;
    if(R.phase==='play'&&now>this.finalEnd()+300)return this.endRound();
    if(R.phase==='checking'&&now-(this.checkAt||0)>7000)return this.judge();
    if(R.phase==='final'){if(!R.closeAt){R.closeAt=now+4*60*1000;ch=true}else if(now>R.closeAt)return this.close()}else if(R.closeAt){R.closeAt=0;ch=true}
    if(ch||R.phase==='play'||now-(this.lastPub||0)>8000)this.publish()}
  totals(){const R=this.R,t={};for(const pid in R.players)t[pid]=R.carry[pid]||0;for(const h of R.hist)for(const pid in h.rows)for(const c in h.rows[pid])t[pid]=(t[pid]||0)+(h.rows[pid][c].pts||0);return t}
  funny(){const out=[];for(const h of this.R.hist)for(const pid in h.rows)for(const c of h.cats){const r=h.rows[pid][c];if(r.a&&!r.ok&&!r.letterFail)out.push({n:h.nicks[pid]||'?',c:catName(c,{settings:this.R.settings}),a:r.a,l:h.letter})}
    for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out.slice(0,6)}
  publish(){if(!this.net.alive(this)){clearInterval(this.hb);return}const R=this.R,t=this.totals(),now=Date.now();this.lastPub=now;
    const players=Object.values(R.players).map(p=>({pid:p.pid,nick:p.nick,score:t[p.pid]||0,on:p.on,host:p.pid===R.hostPid,filled:R.phase==='play'?Object.values(R.answers[p.pid]||{}).filter(Boolean).length:undefined})).sort((a,b)=>b.score-a.score||a.nick.localeCompare(b.nick,'tr'));
    const h=R.hist[R.hist.length-1];
    const st={ep:R.ep||0,closed:!!R.closed,closeAt:R.closeAt||0,code:R.code,hostPid:R.hostPid,gameId:R.gameId,phase:R.phase,round:R.round,letter:R.letter,used:R.used,endsAt:R.endsAt,finalEnd:R.phase==='play'?this.finalEnd():0,now,hb:now,stopBy:R.stopBy,special:R.special,settings:R.settings,players,note:R.note,
      result:(R.phase==='results'||R.phase==='final')&&h?h:null};
    if(R.phase==='final'){st.hist=R.hist.map(x=>({letter:x.letter}));st.funny=R.finalFunny||(R.finalFunny=this.funny())}
    this.net.state(this,st)}
  err(pid,msg){this.net.to(pid,{t:'err',msg})}
  learnRound(){const h=this.R.hist[this.R.hist.length-1];if(!h)return;for(const pid in h.rows)for(const c of h.cats){const r=h.rows[pid][c];if(r.ok&&r.src==='none'&&CATS[c])this.ogren(c,key(r.a),r.a)}}
  /* ailenin onayladığı kelimeler (oda sahibinin telefonunda da saklanır) */
  ogren(c,k,a){const L=this.LEARN[c]=this.LEARN[c]||{};if(a)L[k]=a;else delete L[k];this.net.learn(this,c,k,a)}
  ogrenAl(o){if(!o||typeof o!=='object')return;for(const c in o)if(CATS[c]&&o[c]&&typeof o[c]==='object'){const L=this.LEARN[c]=this.LEARN[c]||{};for(const a of Object.values(o[c]).slice(-600)){const t=clean(a,40),k=key(t);if(k)L[k]=t}}}
  onMsg(m){const R=this.R;if(!m||typeof m.pid!=='string'||m.pid.length>20)return;const p=R.players[m.pid];
    if(m.t==='hello'){const nick=clean(m.nick,16);if(!nick)return;
      if(p){p.last=Date.now();if(!p.on){p.on=true;this.publish()}return}
      const same=Object.values(R.players).find(x=>tr(x.nick)===tr(nick));
      if(same){if(this.net.online?!this.net.online(same.pid):same.pid!==this.pid&&(!same.on||Date.now()-same.last>20000)){this.migrate(same.pid,m.pid);return}return this.err(m.pid,'Bu takma ad odada kullanılıyor, başka bir ad seç.')}
      if(Object.keys(R.players).length>=24)return this.err(m.pid,'Oda dolu.');
      R.players[m.pid]={pid:m.pid,nick,last:Date.now(),on:true};this.publish();return}
    if(m.t==='close'&&m.pid===this.pid){this.close();return}
    if(m.t==='bye'){if(p&&m.pid!==this.pid){delete R.players[m.pid];delete R.answers[m.pid];this.publish()}return}
    if(!p)return;p.last=Date.now();const host=m.pid===this.pid;
    switch(m.t){
    case'settings':{if(!host||R.phase!=='lobby')return;const st=R.settings;
      let custom=Array.isArray(m.custom)?m.custom.filter(x=>x&&/^c\d{1,6}$/.test(x.id)).map(x=>({id:x.id,name:clean(x.name,20)})).filter(x=>x.name).slice(0,6):st.custom;
      const ok=id=>CATS[id]||custom.some(x=>x.id===id);
      const cats=Array.isArray(m.cats)?[...new Set(m.cats.filter(ok))].slice(0,10):st.cats.filter(ok);
      R.settings={cats:cats.length>=3?cats:st.cats.filter(ok).length>=3?st.cats.filter(ok):PRESETS.klasik.cats.slice(),custom,
        time:[30,45,60,90,120,180].includes(+m.time)?+m.time:st.time,rounds:[3,5,7,10].includes(+m.rounds)?+m.rounds:st.rounds,
        stop:!!m.stop,easy:!!m.easy,surprise:!!m.surprise,dalga:!!m.dalga,p18:!!m.dalga&&!!m.p18,extra:st.extra||{}};this.publish()}return;
    case'dalga':{if(!host)return;R.settings.dalga=!R.settings.dalga;if(!R.settings.dalga)R.settings.p18=false;this.publish()}return;
    case'p18':{if(!host||!R.settings.dalga)return;R.settings.p18=!R.settings.p18;this.publish()}return;
    case'extra':{if(!host||R.phase!=='lobby'||!R.players[m.target])return;const v=[0,15,30,60].includes(+m.sec)?+m.sec:0;R.settings.extra=Object.assign({},R.settings.extra);if(v)R.settings.extra[m.target]=v;else delete R.settings.extra[m.target];this.publish()}return;
    case'start':if(host&&R.phase==='lobby'){if(this.net.server)this.ogrenAl(m.learn);R.hist=[];R.carry={};R.round=0;R.used=[];R.finalFunny=null;R.gameId=R.code+'-'+Date.now().toString(36);this.startRound()}return;
    case'ans':{if(m.round!==R.round)return;const okTime=R.phase==='play'||R.phase==='checking';if(!okTime||Date.now()>this.personalEnd(m.pid)+2500)return;
      const a={};for(const c of R.settings.cats)a[c]=clean(m.a&&m.a[c],40);const prev=Object.values(R.answers[m.pid]||{}).filter(Boolean).length;R.answers[m.pid]=a;
      if(R.phase==='play'&&Object.values(a).filter(Boolean).length!==prev)this.publishSoon()}return;
    case'stop':{if(R.phase!=='play'||!R.settings.stop||R.stopBy)return;const a=R.answers[m.pid]||{};if(R.settings.cats.some(c=>!a[c]))return;if(Date.now()<R.endsAt-R.roundTime*1000)return;
      R.stopBy=p.nick;R.endsAt=Math.min(R.endsAt,Date.now()+10000);this.arm();this.publish()}return;
    case'vote':{if(R.phase!=='results'||m.target===m.pid)return;const h=R.hist[R.hist.length-1],r=h&&h.rows[m.target]&&h.rows[m.target][m.cat];if(!r||!r.a||r.letterFail)return;
      r.votes=Object.assign({},r.votes);const v=+m.v;if(v===1||v===-1)r.votes[m.pid]=v;else delete r.votes[m.pid];scoreH(h);this.publish()}return;
    case'override':{if(!host||R.phase!=='results')return;const h=R.hist[R.hist.length-1],r=h&&h.rows[m.target]&&h.rows[m.target][m.cat];if(!r||!r.a||r.letterFail)return;
      const cur=decide(r,m.target);r.forced=!cur;r.why=r.forced?'Oda sahibi kabul etti':'Oda sahibi reddetti';
      if(CATS[m.cat])this.ogren(m.cat,key(r.a),r.forced?r.a:null);
      if(r.forced&&!r.canon)r.canon=key(r.a);scoreH(h);this.publish()}return;
    case'next':if(host&&R.phase==='results'){this.learnRound();if(R.round>=R.settings.rounds){R.phase='final';this.publish()}else this.startRound()}return;
    case'endnow':if(host&&R.phase==='results'){this.learnRound();R.phase='final';this.publish()}return;
    case'lobby':if(host&&(R.phase==='final'||R.phase==='results')){R.phase='lobby';R.hist=[];R.carry={};R.round=0;R.used=[];R.letter=null;R.special=null;R.finalFunny=null;this.publish()}return;
    case'kick':if(host&&m.target&&m.target!==this.pid&&R.players[m.target]){delete R.players[m.target];delete R.answers[m.target];if(R.settings.extra)delete R.settings.extra[m.target];this.net.to(m.target,{t:'kicked'});this.publish()}return;
    }
  }
  migrate(o,n){const R=this.R,p=R.players[o];if(this.pid===o)this.sahipYap(n);delete R.players[o];p.pid=n;p.last=Date.now();p.on=true;R.players[n]=p;
    if(R.answers[o]){R.answers[n]=R.answers[o];delete R.answers[o]}if(o in R.carry){R.carry[n]=R.carry[o];delete R.carry[o]}
    const ex=R.settings.extra||{};if(ex[o]){ex[n]=ex[o];delete ex[o]}
    for(const h of R.hist){if(h.rows[o]){h.rows[n]=h.rows[o];delete h.rows[o]}if(h.nicks&&h.nicks[o]){h.nicks[n]=h.nicks[o];delete h.nicks[o]}for(const pid in h.rows)for(const c in h.rows[pid]){const v=h.rows[pid][c].votes;if(v&&o in v){v[n]=v[o];delete v[o]}}}
    this.publish()}
  publishSoon(){if(this.ps)return;this.ps=setTimeout(()=>{this.ps=null;this.publish()},400)}
  arm(){clearTimeout(this.timer);this.timer=setTimeout(()=>this.endRound(),Math.max(0,this.finalEnd()-Date.now()+200))}
  startRound(){const R=this.R,base=R.settings.easy?LETTERS.filter(l=>!HARD.includes(l)):LETTERS,pool=base.filter(l=>!R.used.includes(l)),src=pool.length?pool:base,l=src[Math.floor(Math.random()*src.length)];
    R.used.push(l);R.round++;R.letter=l;R.phase='play';R.stopBy=null;R.note=null;R.answers={};
    R.special=(R.settings.surprise&&R.round>=2&&Math.random()<.35)?(Math.random()<.5?'double':'fast'):null;
    R.roundTime=R.special==='fast'?Math.min(30,R.settings.time):R.settings.time;
    R.endsAt=Date.now()+3500+R.roundTime*1000;this.arm();this.publish()}
  endRound(){const R=this.R;if(R.phase!=='play')return;clearTimeout(this.timer);R.phase='checking';this.checkAt=Date.now();this.publish();setTimeout(async()=>{await loadDict();this.judge()},2500)}
  judge(){const R=this.R;if(R.phase!=='checking')return;const letter=R.letter,cats=R.settings.cats.slice(),rows={};
    for(const pid in R.players){const a=R.answers[pid]||{};rows[pid]={};
      for(const c of cats){const ans=clean(a[c],40);
        if(!ans){rows[pid][c]={a:'',base:false,why:'',pts:0};continue}
        const f=firstOk(ans,letter);if(f==='no'){rows[pid][c]={a:ans,base:false,letterFail:true,why:`"${letter}" harfiyle başlamıyor`,pts:0};continue}
        if(!CATS[c]){rows[pid][c]={a:ans,base:true,src:'custom',canon:key(ans),why:'Ailenin oyuna kalmış',pts:0,pending:true};continue}
        const v=lookup(c,ans,letter,this.LEARN);
        if(v&&firstL(v.canon)===letter)rows[pid][c]={a:ans,base:true,src:v.src,why:v.src==='fuzzy'?`"${v.canon}" olarak kabul edildi`:v.src==='learn'?'Daha önce onaylandı':'Sözlükte var',canon:key(v.canon),pts:0};
        else if(v)rows[pid][c]={a:ans,base:false,letterFail:true,why:`"${letter}" harfiyle başlamıyor`,pts:0};
        else rows[pid][c]={a:ans,base:false,src:'none',why:'Sözlükte yok; aile oylayabilir',canon:key(ans),pts:0,pending:true};
      }}
    const h={round:R.round,letter,cats,special:R.special,rows,nicks:Object.fromEntries(Object.values(R.players).map(p=>[p.pid,p.nick]))};
    scoreH(h);R.hist.push(h);R.phase='results';
    R.note=Object.values(rows).some(r=>Object.values(r).some(x=>x.pending))?'Sarı işaretli cevaplar sözlükte yok ya da sizin kategoriniz. 👍 / 👎 ile oylayın: çoğunluk ne derse o!':null;
    this.publish()}
}
return{Host,CATS,LETTERS,HARD,PRESETS,HAT,tr,fold,clean,norm,key,firstL,decide,scoreH,loadDict};
}
if(typeof module==='object'&&module.exports)module.exports=motor;
else (kok.MOTOR=kok.MOTOR||{}).isim=motor;
})(typeof self!=='undefined'?self:this);
