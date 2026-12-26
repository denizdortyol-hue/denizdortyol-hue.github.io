/* Rulet · oyun motoru — aynı dosya hem tarayıcıda hem oyun sunucusunda çalışır.
   Tek sıfırlı (Avrupa) rulet. Oyun fişiyle oynanır, gerçek para yoktur.
   Bahis anahtarları: n17 (tek sayı, 35'e 1) · kirmizi/siyah, tek/cift, dusuk/yuksek (1'e 1) · d1-d3 düzine, s1-s3 sütun (2'ye 1). */
(function(kok){
function motor(Oda){
const WHEEL=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const RED=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
const color=n=>n===0?'y':RED.includes(n)?'k':'s';
const BET_MS=25000,SPIN_MS=7000,SHOW_MS=5500,MIN=10,MAX_TABLE=2000;
function validKey(k){return/^n([0-9]|[12][0-9]|3[0-6])$/.test(k)||['kirmizi','siyah','tek','cift','dusuk','yuksek','d1','d2','d3','s1','s2','s3'].includes(k)}
function wins(k,n){if(k[0]==='n')return+k.slice(1)===n;if(n===0)return false;
  switch(k){case'kirmizi':return color(n)==='k';case'siyah':return color(n)==='s';case'tek':return n%2===1;case'cift':return n%2===0;case'dusuk':return n<=18;case'yuksek':return n>=19;
    case'd1':return n<=12;case'd2':return n>12&&n<=24;case'd3':return n>24;case's1':return n%3===1;case's2':return n%3===2;case's3':return n%3===0}return false}
const odds=k=>k[0]==='n'?35:/^[ds]\d$/.test(k)?2:1;

class Engine{
  constructor(api,saved){this.api=api;this.reset();if(saved)Object.assign(this,saved)}
  reset(){this.on=false;this.order=[];this.chips={};this.bets={};this.ready={};this.phase='bet';this.round=0;this.result=null;this.hist=[];this.res=null;this.ev=null;this.evId=0;this.deadline=0;this.nextAt=0;this.say='';this.done=false;this.lastBets={}}
  save(){const {api,...r}=this;return JSON.parse(JSON.stringify(r))}
  start(pids,s){this.reset();this.on=true;this.order=pids.slice();this.rounds=s.rounds;this.start0=s.chips;this.order.forEach(p=>this.chips[p]=s.chips);this.newRound()}
  name(pid){return(this.api.P(pid)||{}).nick||'?'}
  isBot(pid){const p=this.api.P(pid);return!p||p.bot}
  alive(){return this.order.filter(p=>this.chips[p]+this.staked(p)>=MIN)}
  staked(p){return Object.values(this.bets[p]||{}).reduce((a,b)=>a+b,0)}
  newRound(){this.round++;this.phase='bet';this.bets={};this.ready={};this.res=null;this.result=null;this.say='Bahislerinizi yapın lütfen!';this.deadline=Date.now()+BET_MS;this.botAt=Date.now()+1500;this.ev={t:'bet',id:++this.evId}}
  /* bahis: fişler konduğu anda bakiyeden düşer, geri alınırsa iade edilir */
  put(pid,k,amt){if(this.phase!=='bet'||!this.order.includes(pid)||!validKey(k))return false;amt=Math.round(+amt||0);if(amt<=0||amt>this.chips[pid])return false;
    if(this.staked(pid)+amt>MAX_TABLE)return false;const b=this.bets[pid]=this.bets[pid]||{};b[k]=(b[k]||0)+amt;this.chips[pid]-=amt;delete this.ready[pid];return true}
  clear(pid){if(this.phase!=='bet')return false;const b=this.bets[pid];if(!b)return false;this.chips[pid]+=this.staked(pid);delete this.bets[pid];delete this.ready[pid];return true}
  repeat(pid){if(this.phase!=='bet'||this.bets[pid])return false;const L=this.lastBets[pid];if(!L)return false;const tot=Object.values(L).reduce((a,b)=>a+b,0);if(tot>this.chips[pid])return false;
    for(const[k,v]of Object.entries(L))this.put(pid,k,v);return true}
  done_(pid){if(this.phase!=='bet'||!this.bets[pid])return false;this.ready[pid]=1;if(this.alive().every(p=>this.ready[p]||!this.bets[p]&&this.isBot(p)))this.deadline=Math.min(this.deadline,Date.now()+1500);
    if(this.order.filter(p=>!this.isBot(p)&&this.alive().includes(p)).every(p=>this.ready[p]))this.deadline=Math.min(this.deadline,Date.now()+1500);return true}
  spin(){this.phase='spin';this.result=Math.floor(Math.random()*37);this.spinStart=Date.now();this.nextAt=Date.now()+SPIN_MS;this.deadline=0;
    for(const p of this.order)if(this.bets[p])this.lastBets[p]={...this.bets[p]};
    this.say='Bahisler kapandı! Top dönüyor…';this.ev={t:'spin',id:++this.evId,n:this.result,turn:3+Math.random()}}
  settle(){const n=this.result,res={};
    for(const p of this.order){const b=this.bets[p];if(!b)continue;let back=0,stake=0;const won=[];for(const[k,v]of Object.entries(b)){stake+=v;if(wins(k,n)){back+=v*(odds(k)+1);won.push(k)}}
      this.chips[p]+=back;res[p]={net:back-stake,won}}
    this.res=res;this.hist.unshift(n);this.hist=this.hist.slice(0,14);this.phase='show';this.nextAt=Date.now()+SHOW_MS;
    const cn={k:'kırmızı',s:'siyah',y:'yeşil'}[color(n)];this.say=`${n}, ${cn}${n?', '+(n%2?'tek':'çift'):''}!`;this.ev={t:'result',id:++this.evId,n};this.syncScores()}
  syncScores(){for(const p of this.api.players)if(this.chips[p.pid]!=null)p.score=this.chips[p.pid]+this.staked(p.pid)*(this.phase==='bet'?1:0)}
  finish(){this.done=true;this.phase='end';for(const p of this.order)if(this.bets[p]&&this.res==null)this.chips[p]+=this.staked(p);const rank=this.api.players.filter(p=>this.order.includes(p.pid)).map(p=>({pid:p.pid,nick:p.nick,bot:p.bot,score:this.chips[p.pid]||0})).sort((a,b)=>b.score-a.score);this.rank=rank;for(const p of this.api.players)if(this.chips[p.pid]!=null)p.score=this.chips[p.pid];this.api.end(rank)}
  botBets(pid){const ch=this.chips[pid];if(ch<MIN)return;const budget=Math.max(MIN,Math.min(ch,Math.round(ch*(.05+Math.random()*.15)/10)*10));let left=budget;
    const opts=['kirmizi','siyah','tek','cift','dusuk','yuksek','d1','d2','d3','s1','s2','s3'];let guard=0;
    while(left>=MIN&&guard++<4){const r=Math.random();const k=r<.45?opts[Math.floor(Math.random()*6)]:r<.75?opts[6+Math.floor(Math.random()*6)]:'n'+Math.floor(Math.random()*37);
      const v=Math.min(left,Math.max(MIN,Math.round(left*(.3+Math.random()*.7)/10)*10));if(this.put(pid,k,v))left-=v;else break}this.ready[pid]=1}
  onMsg(a,d,p,host,phase){if(phase!=='game')return;const A=this.api;
    if(a==='put'){if(this.put(p.pid,String(d.k||''),d.amt))A.publish();return}
    if(a==='clear'){if(this.clear(p.pid))A.publish();return}
    if(a==='repeat'){if(this.repeat(p.pid))A.publish();return}
    if(a==='ready'){if(this.done_(p.pid))A.publish();return}
    if(a==='endnow'&&host&&!this.done){this.finish();return}}
  migrate(o,n){const i=this.order.indexOf(o);if(i>=0)this.order[i]=n;for(const k of['chips','bets','ready','lastBets'])if(this[k][o]!=null){this[k][n]=this[k][o];delete this[k][o]}if(this.res&&this.res[o]){this.res[n]=this.res[o];delete this.res[o]}}
  leave(pid){const P=this.api.P(pid);if(P)P.nick=P.nick.slice(0,10)+' 🤖'}
  tick(now){if(!this.on||this.done)return false;
    if(this.phase==='bet'){let ch=false;if(now>this.botAt)for(const p of this.alive())if(this.isBot(p)&&!this.ready[p]){this.botBets(p);ch=true}
      if(this.deadline&&now>this.deadline){if(!this.alive().length){this.finish();return true}
        if(!this.order.some(p=>this.bets[p])){this.say='Bahis yok. Bahislerinizi yapın lütfen!';this.deadline=now+BET_MS;return true}this.spin();return true}return ch}
    if(this.phase==='spin'&&now>this.nextAt){this.settle();return true}
    if(this.phase==='show'&&now>this.nextAt){if((this.rounds&&this.round>=this.rounds)||!this.alive().length){this.finish();return true}this.newRound();return true}
    return false}
  pub(){if(!this.on)return null;const hideN=this.phase==='spin';
    return{phase:this.phase,order:this.order,chips:this.chips,bets:this.bets,ready:Object.keys(this.ready),result:this.result,spinLeft:this.phase==='spin'?Math.max(0,this.nextAt-Date.now()):0,
      hist:this.hist,res:this.res,round:this.round,rounds:this.rounds,start0:this.start0,say:this.say,ev:this.ev,deadline:this.deadline,done:this.done,rank:this.rank||null,min:MIN,max:MAX_TABLE,hasLast:Object.fromEntries(Object.keys(this.lastBets).map(p=>[p,1]))}}
  privFor(){return null}
}
const ayar={key:'rulet',sunucu:true,maxPlayers:10,minPlayers:1,bots:true,noLateJoin:true,
  defaults:{rounds:10,chips:1000},
  canStart:S=>S.players.length<1?'En az 1 oyuncu gerekiyor.':null,
  sanitize(s,o){const r={...o};if([5,10,20,0].includes(+s.rounds))r.rounds=+s.rounds;if([500,1000,5000].includes(+s.chips))r.chips=+s.chips;return r}};
return {Engine,ayar,WHEEL,RED,color,wins,odds,BET_MS,SPIN_MS};
}
if(typeof module==='object'&&module.exports)module.exports=(Oda)=>motor(Oda);
else (kok.MOTOR=kok.MOTOR||{}).rulet=(Oda)=>motor(Oda);
})(typeof self!=='undefined'?self:this);
