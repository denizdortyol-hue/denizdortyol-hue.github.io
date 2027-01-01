/* Çarkıfelek · oyun motoru — aynı dosya hem tarayıcıda hem oyun sunucusunda çalışır */
(function(kok){
function motor(PUZ,PUZ_CATS){
const up=s=>String(s||'').toLocaleUpperCase('tr-TR');
const fold=s=>up(s).replace(/Ç/g,'C').replace(/Ğ/g,'G').replace(/[Iİ]/g,'I').replace(/Ö/g,'O').replace(/Ş/g,'S').replace(/Ü/g,'U').replace(/[ÂÎÛ]/g,m=>({Â:'A',Î:'I',Û:'U'}[m]));
const clean=(s,n)=>String(s||'').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
const ALPHA='ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ'.split('');
const VOWELS='AEIİOÖUÜ'.split('');
const CONS=ALPHA.filter(l=>!VOWELS.includes(l));
const isL=c=>ALPHA.includes(c);
const WHEEL=[500,'İFLAS',300,700,200,800,'PAS',400,1000,250,600,350,'İFLAS',500,300,900,200,'PAS',650,400,1500,300,450,750];
const SEG=360/WHEEL.length;
const TURN_MS=30000,CONS_MS=20000,SOLVE_MS=45000,SPIN_MS=4300,SOLVE_BONUS=500;

function wrapRows(t){const rows=[];let r='';for(const w of t.split(' ')){if(!w)continue;if(w.length>12)return null;if(!r)r=w;else if(r.length+1+w.length<=12)r+=' '+w;else{rows.push(r);r=w}}if(r)rows.push(r);return rows.length&&rows.length<=4?rows:null}
function normPuzzle(t){const s=up(clean(t,60)).replace(/[^A-ZÇĞİÖŞÜ' \-]/g,'').replace(/\s+/g,' ').trim();return s}

const TEKRAR=30*24*3600*1000;
class Host{
  constructor(code,pid,nick,saved,net){
    this.net=net;this.code=code;this.pid=pid;this.seen={};this.custom=[];this.answer='';this.timer=null;this.queue=[];this.starter=-1;this.history=[];
    this.st={code,phase:'lobby',now:Date.now(),hostPid:pid,ep:0,dep:null,players:[{pid,nick,score:0,round:0,on:true,pres:false}],
      settings:{rounds:4,cats:['atasozu','deyim','yemek','yer','film','esya','hayvan'],vowel:250,timer:true},
      pz:{},round:0,board:[],used:[],turn:null,step:null,wedge:null,spin:null,angle:0,log:'',logId:0,deadline:0,author:null,cat:'',gameId:null,solving:null};
    if(saved){Object.assign(this,saved.h);this.st=saved.st;if(this.st.step==='spinning'&&this.st.spin)this.timer=setTimeout(()=>this.resolveSpin(this.st.spin.idx),1200)}
    if(!net.server)this.loop=setInterval(()=>this.tick(),500);
  }
  kayit(){return{code:this.code,pid:this.pid,st:this.st,h:{custom:this.custom,answer:this.answer,queue:this.queue,starter:this.starter,history:this.history}}}
  publish(){if(!this.net.alive(this)){clearInterval(this.loop);return}this.st.now=Date.now();this.lastPub=this.st.now;
    if(!this.net.server){const dp=this.st.players.find(p=>p.pid===this.st.dep&&p.on&&p.pid!==this.pid)||this.st.players.find(p=>p.on&&p.pid!==this.pid);this.st.dep=dp?dp.pid:null;this.bkDue=true}
    this.net.state(this,this.st)}
  /* oyun sunucusu için: oyuncu listesi, evre, yönetimi devretme, bağlantısı kopan oyuncu */
  oyuncular(){return this.st.players}
  get evre(){return this.st.phase}
  sahipYap(pid){this.pid=pid;this.st.hostPid=pid}
  dus(pid){this.seen[pid]=1}
  P(pid){return this.st.players.find(p=>p.pid===pid)}
  backup(now){if(!this.bkDue||!this.st.dep||now-(this.bkAt||0)<1200)return;this.bkDue=false;this.bkAt=now;this.net.to(this.st.dep,{t:'yedek',code:this.code,ep:this.st.ep||0,now,st:this.st,h:{custom:this.custom,answer:this.answer,queue:this.queue,starter:this.starter,history:this.history}})}
  log(txt){this.st.log=txt;this.st.logId++}
  eligible(p){return p.on&&!p.pres&&p.pid!==this.st.author}
  onMsg(m){if(!m||typeof m!=='object'||typeof m.pid!=='string')return;const st=this.st,p=this.P(m.pid);
    if(m.t==='hello'){const nick=clean(m.nick,16);if(!nick)return;
      const same=st.players.find(x=>x.nick.toLocaleLowerCase('tr-TR')===nick.toLocaleLowerCase('tr-TR')&&x.pid!==m.pid);
      if(same&&same.on&&(this.net.online?this.net.online(same.pid):Date.now()-(this.seen[same.pid]||0)<20000)){this.net.to(m.pid,{t:'err',msg:'Bu takma ad odada kullanılıyor. Başka bir ad dene.'});return}
      if(same){const o=same.pid;same.pid=m.pid;same.on=true;if(this.net.server&&this.pid===o)this.sahipYap(m.pid);if(st.turn===o)st.turn=m.pid;if(st.author===o)st.author=m.pid;if(st.pz[o]){st.pz[m.pid]=st.pz[o];delete st.pz[o]}this.custom.forEach(x=>{if(x.author===o)x.author=m.pid});this.queue.forEach(x=>{if(x.author===o)x.author=m.pid})}else if(p){p.on=true;p.nick=nick}else{if(st.players.length>=12){this.net.to(m.pid,{t:'err',msg:'Oda dolu (en fazla 12 kişi).'});return}st.players.push({pid:m.pid,nick,score:0,round:0,on:true,pres:false})}
      this.seen[m.pid]=Date.now();this.publish();return}
    if(!p)return;this.seen[m.pid]=Date.now();
    if(m.t==='ping'){if(!p.on){p.on=true;this.publish()}return}
    const host=m.pid===this.pid;
    if(m.t==='close'&&host){this.close();return}
    if(m.t==='bye'&&!host){st.players=st.players.filter(x=>x.pid!==m.pid);if(st.phase==='play'&&st.turn===m.pid)this.nextTurn();this.publish();return}
    if(m.t==='settings'&&host&&st.phase==='lobby'){const s=st.settings;
      if([3,4,5,7].includes(m.rounds))s.rounds=m.rounds;if([100,250,500].includes(m.vowel))s.vowel=m.vowel;
      if(Array.isArray(m.cats)){const c=m.cats.filter(x=>PUZ_CATS[x]);s.cats=c}
      if(typeof m.timer==='boolean')s.timer=m.timer;if(typeof m.dalga==='boolean')s.dalga=m.dalga;if(typeof m.p18==='boolean')s.p18=m.p18&&!!s.dalga;if(typeof m.pres==='boolean')this.P(this.pid).pres=m.pres;this.publish();return}
    if(m.t==='addpz'){const txt=normPuzzle(m.text),cat=clean(m.cat,24)||'Aileden';
      if(!/[A-ZÇĞİÖŞÜ]/.test(txt)||!wrapRows(txt)){this.net.to(m.pid,{t:'pzok',ok:false});return}
      if(this.custom.filter(x=>x.author===m.pid).length>=10)return;
      this.custom.push({cat,text:txt,author:m.pid});st.pz[m.pid]=(st.pz[m.pid]||0)+1;
      this.net.to(m.pid,{t:'pzok',ok:true,n:st.pz[m.pid]});this.publish();return}
    if(m.t==='clrpz'){this.custom=this.custom.filter(x=>x.author!==m.pid);this.queue=this.queue.filter(x=>x.author!==m.pid);delete st.pz[m.pid];this.net.to(m.pid,{t:'pzok',ok:true,n:0,clr:true});this.publish();return}
    if(m.t==='kick'&&host&&m.who!==this.pid){st.players=st.players.filter(x=>x.pid!==m.who);this.net.to(m.who,{t:'kicked'});if(st.turn===m.who)this.nextTurn();this.publish();return}
    if(m.t==='start'&&host&&st.phase==='lobby'){if(!st.players.some(x=>!x.pres))return;if(this.net.server){const n=Date.now();this.eski=Object.assign({},m.gecmis);for(const x of Array.isArray(m.recent)?m.recent.slice(-300):[])if(typeof x==='string'&&!this.eski[x])this.eski[x]=n-TEKRAR/2}this.startGame();return}
    if(m.t==='dalga'&&host){st.settings.dalga=!st.settings.dalga;if(!st.settings.dalga)st.settings.p18=false;this.publish();return}
    if(m.t==='p18'&&host&&st.settings.dalga){st.settings.p18=!st.settings.p18;this.publish();return}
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
    if(v==='İFLAS'){const lost=p?p.round:0;if(p)p.round=0;this.log(`İFLAS! ${p?.nick||''} ${lost?lost+' puanını kaybetti':'şanssız'}. Sıra değişti.`);st.lastHit={bust:true,id:st.logId,pid:p?p.pid:null,lost};this.nextTurn()}
    else if(v==='PAS'){this.log(`PAS! Sıra değişti.`);st.lastHit={pas:true,id:st.logId};this.nextTurn()}
    else{st.wedge=v;st.step='consonant';st.deadline=this.dl(CONS_MS);this.log(`${v} puan! ${p?.nick||''} bir ünsüz harf seçsin.`)}
    this.publish()}
  nextTurn(){const st=this.st,P=st.players;let i=P.findIndex(x=>x.pid===st.turn);
    for(let k=1;k<=P.length;k++){const q=P[(i+k+P.length)%P.length];if(this.eligible(q)){st.turn=q.pid;break}}
    st.step='choose';st.wedge=null;st.solving=null;st.deadline=this.dl(TURN_MS)}
  close(){if(this.closed)return;this.closed=true;this.st.closed=true;this.publish();clearInterval(this.loop);clearTimeout(this.timer);this.net.closed(this)}
  tick(){if(!this.net.alive(this)){clearInterval(this.loop);return}const st=this.st,now=Date.now();let ch=false;if(!this.net.server)this.backup(now);if(now-(this.lastPub||0)>8000)ch=true;
    if(st.phase==='final'){if(!st.closeAt){st.closeAt=now+4*60*1000;ch=true}else if(now>st.closeAt){this.close();return}}else if(st.closeAt){st.closeAt=0;ch=true}
    for(const p of st.players){if(!this.net.server&&p.pid===this.pid){if(!p.on){p.on=true;ch=true}continue}if(p.on&&now-(this.seen[p.pid]||now)>28000){p.on=false;ch=true}if(!this.seen[p.pid])this.seen[p.pid]=now}
    if(st.phase==='play'){const cur=this.P(st.turn);
      if(st.step!=='spinning'&&(!cur||!this.eligible(cur))){this.nextTurn();ch=true}
      else if(st.deadline&&now>st.deadline&&st.step!=='spinning'){this.log(`${cur?.nick||'Oyuncu'} için süre doldu. Sıra değişti.`);this.nextTurn();ch=true}}
    if(ch)this.publish()}
  pickPuzzles(){const st=this.st,gec=(this.net.server?this.eski:this.net.recent())||{},now=Date.now();
    const pool=PUZ.filter(([c])=>st.settings.cats.includes(c)).map(([c,t])=>({cat:PUZ_CATS[c],text:t,author:null}));
    /* çıkan bulmaca bir ay boyunca bir daha çıkmaz; seçilen kategorilerde yenisi kalmadıysa en eski çıkandan başlanır */
    const kar=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},yeni=x=>!(now-(gec[x.text]||0)<TEKRAR);
    const use=kar(pool.filter(yeni)).concat(pool.filter(x=>!yeni(x)).sort((a,b)=>gec[a.text]-gec[b.text]));
    const cust=this.custom.slice().sort(()=>Math.random()-.5),out=[];
    while(out.length<st.settings.rounds&&(cust.length||use.length)){const takeC=cust.length&&(!use.length||out.length%2===0||cust.length>=st.settings.rounds-out.length);out.push(takeC?cust.shift():use.shift())}
    return out}
  startGame(){const st=this.st;st.players.forEach(x=>{x.score=0;x.round=0});st.round=0;st.gameId=this.code+'-'+Date.now().toString(36);this.history=[];
    this.queue=this.pickPuzzles();if(!this.queue.length){this.queue=[{cat:'Atasözü',text:'DAMLAYA DAMLAYA GÖL OLUR',author:null}]}st.settings.rounds=Math.min(st.settings.rounds,this.queue.length);this.nextRound()}
  nextRound(){const st=this.st;if(st.round>=st.settings.rounds||!this.queue.length)return this.final();
    const pz=this.queue.shift();st.round++;this.answer=pz.text;st.cat=pz.cat;st.author=pz.author&&st.players.some(x=>x.pid===pz.author)?pz.author:null;
    if(!pz.author)this.net.addRecent(pz.text);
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
return{Host,up,fold,clean,ALPHA,VOWELS,CONS,isL,WHEEL,SEG,TURN_MS,CONS_MS,SOLVE_MS,SPIN_MS,SOLVE_BONUS,wrapRows,normPuzzle};
}
if(typeof module==='object'&&module.exports)module.exports=motor;
else (kok.MOTOR=kok.MOTOR||{}).cark=motor;
})(typeof self!=='undefined'?self:this);
