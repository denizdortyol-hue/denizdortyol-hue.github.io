/* Blackjack · oyun motoru — aynı dosya hem tarayıcıda hem oyun sunucusunda çalışır.
   Oyun fişiyle oynanır, gerçek para yoktur. 6 desteli sabot; kurpiyer 17'de durur (yumuşak 17 dahil); blackjack 3'e 2 öder;
   ilk iki kartta ikiye katlama, aynı değerde iki kartı bir kez bölme. */
(function(kok){
function motor(Oda){
const {shuffle}=Oda;
const RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const rk=c=>c.slice(1),st=c=>c[0];
const cv=c=>{const r=rk(c);return r==='A'?11:['J','Q','K','10'].includes(r)?10:+r};
function total(cs){let t=0,a=0;for(const c of cs){t+=cv(c);if(rk(c)==='A')a++}while(t>21&&a){t-=10;a--}return{t,soft:a>0}}
const isBJ=cs=>cs.length===2&&total(cs).t===21;
const BET_MS=20000,ACT_MS=25000,MIN=10,MAX=500;

class Engine{
  constructor(api,saved){this.api=api;this.reset();if(saved)Object.assign(this,saved)}
  reset(){this.on=false;this.order=[];this.chips={};this.bet={};this.ready={};this.hands={};this.dealer=[];this.shoe=[];this.phase='bet';this.act=null;this.round=0;this.ev=null;this.evId=0;this.deadline=0;this.nextAt=0;this.say='';this.done=false;this.off={};this.cut=0;this.last={}}
  save(){const {api,...r}=this;return JSON.parse(JSON.stringify(r))}
  start(pids,s){this.reset();this.on=true;this.order=pids.slice();this.rounds=s.rounds;this.start0=s.chips;this.order.forEach(p=>{this.chips[p]=s.chips;this.last[p]=0});this.newShoe();this.newRound()}
  name(pid){return(this.api.P(pid)||{}).nick||'?'}
  isBot(pid){const p=this.api.P(pid);return!p||p.bot}
  offSince(pid,now){const P=this.api.P(pid);if(P&&P.on){delete this.off[pid];return false}this.off[pid]=this.off[pid]||now;return now-this.off[pid]>15000}
  newShoe(){const d=[];for(let k=0;k<6;k++)for(const s of'SHDC')for(const r of RANKS)d.push(s+r);this.shoe=shuffle(d);this.cut=Math.floor(this.shoe.length*.25);this.shuffled=true}
  draw(){if(!this.shoe.length)this.newShoe();return this.shoe.shift()}
  alive(){return this.order.filter(p=>this.chips[p]>=MIN)}
  newRound(){this.round++;this.phase='bet';this.bet={};this.ready={};this.hands={};this.dealer=[];this.act=null;this.res=null;
    if(this.shoe.length<this.cut)this.newShoe();
    this.say=this.shuffled?'Yeni sabot karıldı. Bahisler lütfen!':'Bahisler lütfen!';this.shuffled=false;
    this.deadline=Date.now()+BET_MS;this.botAt=Date.now()+900;this.ev={t:'bet',id:++this.evId}}
  placeBet(pid,amt){if(this.phase!=='bet'||!this.order.includes(pid))return false;amt=Math.round(+amt||0);
    if(amt===0){delete this.bet[pid];delete this.ready[pid];return true}
    if(amt<MIN||amt>Math.min(MAX,this.chips[pid]))return false;this.bet[pid]=amt;this.ready[pid]=1;this.last[pid]=amt;
    if(this.alive().every(p=>this.ready[p]))this.deadline=Math.min(this.deadline,Date.now()+700);return true}
  deal(){const ps=this.order.filter(p=>this.bet[p]);if(!ps.length){this.say='Bu elde bahis yok. Bahisler lütfen!';this.deadline=Date.now()+BET_MS;return}
    for(const p of ps){this.chips[p]-=this.bet[p];this.hands[p]=[{cards:[],bet:this.bet[p]}]}
    for(let k=0;k<2;k++){for(const p of ps)this.hands[p][0].cards.push(this.draw());this.dealer.push(this.draw())}
    this.phase='play';this.ev={t:'deal',id:++this.evId};
    const up=this.dealer[0];
    if(isBJ(this.dealer)){this.say='Kurpiyerde blackjack!';return this.finishDealer(true)}
    for(const p of ps){const h=this.hands[p][0];if(isBJ(h.cards)){h.done=1;h.bj=1}}
    this.say=rk(up)==='A'?'Kurpiyerde As var… blackjack yok, oyun devam!':'Kartlar dağıtıldı.';
    this.advance()}
  /* sıradaki oynanacak eli bulur; kalmadıysa kurpiyer oynar */
  advance(){for(const p of this.order){const hs=this.hands[p];if(!hs)continue;for(let i=0;i<hs.length;i++){if(!hs[i].done){this.act={pid:p,h:i};this.deadline=Date.now()+(this.isBot(p)?0:ACT_MS);this.botAt=Date.now()+1100;return}}}
    this.act=null;this.phase='dealer';this.deadline=0;this.nextAt=Date.now()+900;
    const anyLive=Object.values(this.hands).some(hs=>hs.some(h=>!h.bust&&!h.bj));this.dealerNeed=anyLive;this.say='Kurpiyer kapalı kartını açıyor.'}
  can(pid){const a=this.act;if(!a||a.pid!==pid||this.phase!=='play')return null;const h=this.hands[pid][a.h];const n=this.hands[pid].length;
    return{h,hit:true,stand:true,double:h.cards.length===2&&this.chips[pid]>=h.bet&&!h.splitA,split:h.cards.length===2&&n===1&&cv(h.cards[0])===cv(h.cards[1])&&this.chips[pid]>=h.bet}}
  move(pid,m){const c=this.can(pid);if(!c||!c[m])return false;const h=c.h;
    if(m==='hit'){h.cards.push(this.draw());const t=total(h.cards).t;if(t>21){h.bust=1;h.done=1;this.say=`${this.name(pid)}: ${t}, battı!`}else if(t===21){h.done=1;this.say=`${this.name(pid)}: 21!`}else this.say=`${this.name(pid)} kart istedi: ${t}.`}
    else if(m==='stand'){h.done=1;this.say=`${this.name(pid)} ${total(h.cards).t} ile duruyor.`}
    else if(m==='double'){this.chips[pid]-=h.bet;h.bet*=2;h.dbl=1;h.cards.push(this.draw());h.done=1;const t=total(h.cards).t;if(t>21)h.bust=1;this.say=`${this.name(pid)} ikiye katladı: ${t}${t>21?', battı!':'.'}`}
    else if(m==='split'){this.chips[pid]-=h.bet;const a=h.cards[0],b=h.cards[1],ace=rk(a)==='A';const hs=this.hands[pid];
      hs.splice(0,1,{cards:[a,this.draw()],bet:h.bet,splitA:ace},{cards:[b,this.draw()],bet:h.bet,splitA:ace});
      if(ace)hs.forEach(x=>x.done=1);else hs.forEach(x=>{if(total(x.cards).t===21)x.done=1});this.say=`${this.name(pid)} elini böldü.`}
    this.ev={t:'move',m,pid,id:++this.evId};
    if(h.done||m==='split'){if(m==='split'&&!this.hands[pid][0].done){this.act={pid,h:0};this.deadline=Date.now()+(this.isBot(pid)?0:ACT_MS);this.botAt=Date.now()+1100}else this.advance()}
    else{this.deadline=Date.now()+(this.isBot(pid)?0:ACT_MS);this.botAt=Date.now()+1000}
    return true}
  dealerStep(){const t=total(this.dealer);
    if(this.dealerNeed&&t.t<17){this.dealer.push(this.draw());const n=total(this.dealer).t;this.say=n>21?`Kurpiyer ${n}, battı!`:`Kurpiyer kart çekti: ${n}.`;this.ev={t:'dhit',id:++this.evId};this.nextAt=Date.now()+1000;return}
    this.finishDealer(false)}
  finishDealer(bj){const dt=total(this.dealer).t,dbj=isBJ(this.dealer),res={};
    for(const p of Object.keys(this.hands)){let net=0;const rows=[];for(const h of this.hands[p]){let r,pay=0;const t=total(h.cards).t;const pbj=h.bj&&this.hands[p].length===1;
        if(h.bust){r='bust'}else if(dbj&&pbj){r='push';pay=h.bet}else if(dbj){r='lose'}else if(pbj){r='bj';pay=h.bet*2.5}else if(dt>21||t>dt){r='win';pay=h.bet*2}else if(t===dt){r='push';pay=h.bet}else r='lose';
        pay=Math.floor(pay);this.chips[p]+=pay;net+=pay-h.bet;h.res=r;rows.push(r)}res[p]={net,rows}}
    this.res=res;this.phase='result';this.act=null;this.deadline=0;this.nextAt=Date.now()+6500;
    if(!bj)this.say=dt>21?`Kurpiyer battı (${dt})! Ayakta kalanlar kazanır.`:`Kurpiyer ${dbj?'blackjack':dt} ile duruyor.`;
    this.ev={t:'result',id:++this.evId};this.syncScores()}
  syncScores(){for(const p of this.api.players)if(this.chips[p.pid]!=null)p.score=this.chips[p.pid]}
  finish(){this.done=true;this.phase='end';const rank=this.api.players.filter(p=>this.order.includes(p.pid)).map(p=>({pid:p.pid,nick:p.nick,bot:p.bot,score:this.chips[p.pid]||0})).sort((a,b)=>b.score-a.score);this.rank=rank;this.syncScores();this.api.end(rank)}
  /* bilgisayar: temel stratejinin sadeleştirilmiş hâli */
  botMove(pid){const c=this.can(pid);if(!c)return null;const h=c.h,{t,soft}=total(h.cards),up=cv(this.dealer[0]);
    if(c.split){const r=cv(h.cards[0]);if(r===11||r===8)return'split';if([2,3,6,7,9].includes(r)&&up<=6&&r!==5)return'split'}
    if(c.double&&!soft&&(t===11||(t===10&&up<10)||(t===9&&up>=3&&up<=6)))return'double';
    if(soft){if(t>=19||(t===18&&up<=8))return'stand';return'hit'}
    if(t>=17)return'stand';if(t>=13&&up<=6)return'stand';if(t===12&&up>=4&&up<=6)return'stand';return'hit'}
  botBet(pid){const ch=this.chips[pid];const b=Math.max(MIN,Math.min(MAX,ch,Math.round(ch*(.05+Math.random()*.15)/10)*10));return b}
  onMsg(a,d,p,host,phase){if(phase!=='game')return;const A=this.api;
    if(a==='bet'){if(this.placeBet(p.pid,d.amt))A.publish();return}
    if(['hit','stand','double','split'].includes(a)){if(this.move(p.pid,a))A.publish();return}
    if(a==='endnow'&&host&&!this.done){this.finish();return}}
  migrate(o,n){const i=this.order.indexOf(o);if(i>=0)this.order[i]=n;for(const k of['chips','bet','ready','hands','last'])if(this[k][o]!=null){this[k][n]=this[k][o];delete this[k][o]}if(this.act&&this.act.pid===o)this.act.pid=n}
  leave(pid){const P=this.api.P(pid);if(P)P.nick=P.nick.slice(0,10)+' 🤖'}
  tick(now){if(!this.on||this.done)return false;
    if(this.phase==='bet'){let ch=false;if(now>this.botAt)for(const p of this.alive())if(!this.ready[p]&&this.isBot(p)){this.placeBet(p,this.botBet(p));ch=true}
      if(this.deadline&&now>this.deadline){if(!this.alive().length){this.finish();return true}this.deal();return true}return ch}
    if(this.phase==='play'&&this.act){const pid=this.act.pid;
      if((this.isBot(pid)||this.offSince(pid,now))&&now>this.botAt){const m=this.isBot(pid)?this.botMove(pid):'stand';if(m&&this.move(pid,m))return true}
      if(this.deadline&&now>this.deadline){this.move(pid,'stand');return true}return false}
    if(this.phase==='dealer'&&now>this.nextAt){this.dealerStep();return true}
    if(this.phase==='result'&&now>this.nextAt){if((this.rounds&&this.round>=this.rounds)||!this.alive().length){this.finish();return true}this.newRound();return true}
    return false}
  pub(){if(!this.on)return null;const hide=this.phase==='play';
    return{phase:this.phase,order:this.order,chips:this.chips,bet:this.bet,ready:Object.keys(this.ready),last:this.last,hands:this.hands,act:this.act,
      dealer:hide?[this.dealer[0],null]:this.dealer,dtot:this.dealer.length&&!hide?total(this.dealer).t:null,up:this.dealer[0]?cv(this.dealer[0]):null,
      round:this.round,rounds:this.rounds,start0:this.start0,res:this.res||null,say:this.say,ev:this.ev,deadline:this.deadline,shoe:this.shoe.length,done:this.done,rank:this.rank||null,min:MIN,max:MAX}}
  privFor(){return null}
}

const ayar={key:'blackjack',sunucu:true,maxPlayers:7,minPlayers:1,bots:true,noLateJoin:true,
  defaults:{rounds:10,chips:1000},
  canStart:S=>S.players.length<1?'En az 1 oyuncu gerekiyor.':null,
  sanitize(s,o){const r={...o};if([5,10,20,0].includes(+s.rounds))r.rounds=+s.rounds;if([500,1000,5000].includes(+s.chips))r.chips=+s.chips;return r}};
return {Engine,ayar,RANKS,rk,st,cv,total,isBJ,BET_MS,ACT_MS};
}
if(typeof module==='object'&&module.exports)module.exports=(Oda)=>motor(Oda);
else (kok.MOTOR=kok.MOTOR||{}).blackjack=(Oda)=>motor(Oda);
})(typeof self!=='undefined'?self:this);
