/* Pişti · oyun motoru — aynı dosya hem tarayıcıda hem oyun sunucusunda çalışır */
(function(kok){
function motor(Oda){
const {shuffle}=Oda;
const RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const rk=c=>c.slice(1),st=c=>c[0];
function cardPts(c){let p=0;if(rk(c)==='A'||rk(c)==='J')p++;if(c==='C2')p+=2;if(c==='D10')p+=3;return p}

class Engine{
  constructor(api,saved){this.api=api;this.reset();if(saved)Object.assign(this,saved)}
  reset(){this.on=false;this.order=[];this.hands={};this.table=[];this.closed=0;this.deck=[];this.cap={};this.turn=0;this.last=null;this.ev=null;this.evId=0;this.total={};this.handNo=0;this.summary=null;this.done=false;this.deadline=0;this.botAt=0;this.dealer=-1}
  save(){const {api,...r}=this;return JSON.parse(JSON.stringify(r))}
  teamOf(pid){if(!this.teams)return pid;const i=this.order.indexOf(pid);return 't'+(i%2)}
  units(){return this.teams?['t0','t1']:this.order}
  unitName(u){if(!this.teams)return(this.api.P(u)||{}).nick||'?';const idx=u==='t0'?[0,2]:[1,3];return idx.map(i=>(this.api.P(this.order[i])||{}).nick||'?').join(' & ')}
  start(pids,s){this.reset();this.on=true;this.order=shuffle(pids.slice());this.teams=s.teams&&pids.length===4;this.target=s.target;this.timer=s.timer;this.units().forEach(u=>this.total[u]=0);this.newHand()}
  newHand(){this.handNo++;this.summary=null;this.dealer=(this.dealer+1)%this.order.length;const d=[];for(const s of'SHDC')for(const r of RANKS)d.push(s+r);this.deck=shuffle(d);
    this.table=this.deck.splice(0,4);let guard=0;while(rk(this.table[3])==='J'&&guard++<20){this.deck.splice(Math.floor(Math.random()*this.deck.length),0,this.table.pop());this.table.push(this.deck.shift())}
    this.closed=3;this.cap={};this.units().forEach(u=>this.cap[u]={n:0,pts:0,p10:0,p20:0,c2:0,d10:0});this.last=null;this.deal();this.turn=(this.dealer+1)%this.order.length;this.ev={t:'start',id:++this.evId};this.arm()}
  deal(){for(let k=0;k<4;k++)for(const p of this.order){(this.hands[p]=this.hands[p]||[]).push(this.deck.shift())}}
  arm(){this.deadline=this.timer?Date.now()+(this.isBot(this.cur())?0:40000):0;this.botAt=Date.now()+1100}
  cur(){return this.order[this.turn]}
  isBot(pid){const p=this.api.P(pid);return!p||p.bot}
  play(pid,c){const h=this.hands[pid];if(!h||!h.includes(c)||pid!==this.cur()||this.summary)return false;h.splice(h.indexOf(c),1);
    const top=this.table[this.table.length-1],u=this.teamOf(pid);let ev={t:'play',pid,c,id:++this.evId};
    if(top&&(rk(top)===rk(c)||rk(c)==='J')){const pisti=this.table.length===1&&rk(top)===rk(c);this.table.push(c);const C=this.cap[u];C.n+=this.table.length;
      for(const x of this.table){C.pts+=cardPts(x);if(x==='C2')C.c2=1;if(x==='D10')C.d10=1}
      if(pisti){if(rk(c)==='J')C.p20++;else C.p10++;ev.pisti=rk(c)==='J'?20:10}
      ev.take=this.table.length;this.table=[];this.closed=0;this.last=u}else{this.table.push(c)}
    this.ev=ev;this.turn=(this.turn+1)%this.order.length;
    if(this.order.every(p=>!this.hands[p].length)){if(this.deck.length)this.deal();else return this.endHand()}
    this.arm();return true}
  endHand(){if(this.table.length&&this.last){const C=this.cap[this.last];C.n+=this.table.length;for(const x of this.table){C.pts+=cardPts(x);if(x==='C2')C.c2=1;if(x==='D10')C.d10=1}this.table=[];this.closed=0}
    const U=this.units(),max=Math.max(...U.map(u=>this.cap[u].n)),most=U.filter(u=>this.cap[u].n===max),rows=[];
    for(const u of U){const C=this.cap[u],cards=most.length===1&&most[0]===u?3:0,pisti=C.p10*10+C.p20*20,sum=C.pts+cards+pisti;this.total[u]+=sum;rows.push({u,name:this.unitName(u),n:C.n,cards,pts:C.pts,pisti,p10:C.p10,p20:C.p20,sum,total:this.total[u]})}
    const best=Math.max(...U.map(u=>this.total[u]));const done=this.target===0||(best>=this.target&&U.filter(u=>this.total[u]===best).length===1);
    this.summary={rows,handNo:this.handNo,done};this.deadline=0;this.syncScores();if(done){this.done=true;this.finish()}return true}
  syncScores(){for(const p of this.api.players){const u=this.teamOf(p.pid);p.score=this.total[u]||0}}
  finish(){const rank=this.api.players.filter(p=>this.order.includes(p.pid)).map(p=>({pid:p.pid,nick:p.nick,bot:p.bot,score:this.total[this.teamOf(p.pid)]||0})).sort((a,b)=>b.score-a.score);this.rank=rank;this.api.end(rank)}
  botMove(pid){const h=this.hands[pid];if(!h||!h.length)return;const top=this.table[this.table.length-1];
    if(top){const same=h.filter(c=>rk(c)===rk(top)&&rk(c)!=='J');if(same.length)return same[0];const val=this.table.reduce((a,c)=>a+cardPts(c),0);const j=h.find(c=>rk(c)==='J');if(j&&(this.table.length>=3||val>=2||(rk(top)==='J'&&this.table.length===1)))return j}
    const non=h.filter(c=>rk(c)!=='J');const pool=non.length?non:h;return pool.slice().sort((a,b)=>cardPts(a)-cardPts(b)||Math.random()-.5)[0]}
  onMsg(a,d,p,host,phase){if(phase!=='game')return;const A=this.api;
    if(a==='play'){if(this.play(p.pid,String(d.c||'')))A.publish();return}
    if(a==='next'&&host&&this.summary&&!this.done){this.newHand();A.publish();return}
    if(a==='endnow'&&host&&!this.done){if(!this.summary){this.summary={rows:[],handNo:this.handNo,done:true}}this.done=true;this.syncScores();this.finish();return}}
  migrate(o,n){const i=this.order.indexOf(o);if(i>=0)this.order[i]=n;if(this.hands[o]){this.hands[n]=this.hands[o];delete this.hands[o]}for(const k of['cap','total'])if(this[k][o]!=null){this[k][n]=this[k][o];delete this[k][o]}if(this.last===o)this.last=n}
  leave(pid){const P=this.api.P(pid);if(P)P.nick=P.nick.slice(0,10)+' 🤖'}
  tick(now){if(!this.on||this.summary)return false;const pid=this.cur(),P=this.api.P(pid);
    if((this.isBot(pid)||this.offSince(pid,now))&&now>this.botAt){const c=this.botMove(pid);if(c){this.play(pid,c);return true}}
    if(this.deadline&&now>this.deadline){const c=this.botMove(pid);if(c){this.play(pid,c);return true}}return false}
  offSince(pid,now){this.off=this.off||{};const P=this.api.P(pid);if(P&&P.on){delete this.off[pid];return false}this.off[pid]=this.off[pid]||now;return now-this.off[pid]>15000}
  pub(){if(!this.on)return null;const top=this.table[this.table.length-1];
    return{order:this.order,teams:this.teams,turn:this.cur(),deck:this.deck.length,tableN:this.table.length,top:top||null,under:this.table.slice(-4,-1).map((c,i,arr)=>this.table.length-1-arr.length+i<this.closed?null:c),closed:this.closed,
      counts:Object.fromEntries(this.order.map(p=>[p,(this.hands[p]||[]).length])),cap:this.cap,total:this.total,ev:this.ev,handNo:this.handNo,target:this.target,summary:this.summary,deadline:this.deadline,done:this.done,rank:this.rank||null,last:this.last}}
  privFor(pid){return{hand:(this.hands[pid]||[]).slice()}}
}

const ayar={key:'pisti',sunucu:true,maxPlayers:4,minPlayers:2,bots:true,noLateJoin:true,
  defaults:{target:51,teams:false,timer:true},
  canStart:S=>S.players.length<2?'En az 2 oyuncu gerekiyor. Bilgisayar oyuncusu ekleyebilirsin.':null,
  sanitize(s,o){const r={...o};if([0,51,101].includes(+s.target))r.target=+s.target;if(typeof s.teams==='boolean')r.teams=s.teams;if(typeof s.timer==='boolean')r.timer=s.timer;return r}};
return {Engine,ayar,RANKS,rk,st,cardPts};
}
if(typeof module==='object'&&module.exports)module.exports=(Oda)=>motor(Oda);
else (kok.MOTOR=kok.MOTOR||{}).pisti=(Oda)=>motor(Oda);
})(typeof self!=='undefined'?self:this);
