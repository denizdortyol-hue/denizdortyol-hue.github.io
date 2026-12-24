/* Taş Dizme · oyun motoru — aynı dosya hem tarayıcıda hem oyun sunucusunda çalışır */
(function(kok){
function motor(Oda){
const {shuffle}=Oda;
const ROWC=['R','Y','B','K'];
const tc=id=>id[0],tn=id=>parseInt(id.slice(1,3),10),isJ=id=>!!id&&id[0]==='J';
function deck(){const d=[];for(const c of ROWC)for(let n=1;n<=12;n++)for(const k of'ab')d.push(c+String(n).padStart(2,'0')+k);d.push('J00a','J00b');return d}
/* her yerin sahibi belli: sütun = sayı (base+c), sıra = renk */
function slotsFor(b,base,t){if(!t)return[];
  if(isJ(t)){const o=[];b.forEach((col,c)=>col.forEach((x,r)=>{if(!x.up)o.push([c,r])}));return o}
  const n=tn(t);if(n<base||n>base+5)return[];const c=n-base,r=ROWC.indexOf(tc(t)),x=b[c][r];
  return(!x.up||isJ(x.t))?[[c,r]]:[]}

class Engine{
  constructor(api,saved){this.api=api;this.reset();if(saved)Object.assign(this,saved)}
  reset(){this.on=false;this.order=[];this.boards={};this.base={};this.pile=[];this.disc=[];this.hand=null;this.turn=0;this.phase='draw';this.handNo=0;this.wins={};this.ev=null;this.evId=0;this.result=null;this.deadline=0;this.botAt=0;this.starter=-1;this.done=false;this.off={};this.target=3}
  save(){const {api,...r}=this;return JSON.parse(JSON.stringify(r))}
  start(pids,s){this.reset();this.on=true;this.order=shuffle(pids.slice()).slice(0,2);this.timer=s.timer;this.target=s.target||3;this.order.forEach(p=>this.wins[p]=0);this.newHand()}
  newHand(){this.handNo++;this.result=null;const d=shuffle(deck());this.starter=(this.starter+1)%2;
    this.order.forEach((p,i)=>{this.base[p]=i===this.starter?1:7;const b=[];for(let c=0;c<6;c++){b.push([]);for(let r=0;r<4;r++)b[c].push({t:d.pop(),up:false})}this.boards[p]=b});
    this.pile=d;this.disc=[];this.hand=null;this.turn=this.starter;this.phase='draw';this.ev={t:'start',id:++this.evId};this.arm()}
  cur(){return this.order[this.turn]}
  arm(){this.deadline=this.timer?Date.now()+45000:0;this.botAt=Date.now()+1300}
  isBot(pid){const p=this.api.P(pid);return!p||p.bot}
  refill(){if(this.pile.length)return true;if(this.disc.length<=1)return false;const top=this.disc.pop();this.pile=shuffle(this.disc);this.disc=[top];return true}
  draw(pid,src){if(pid!==this.cur()||this.phase!=='draw'||this.result)return false;
    if(src==='disc'){if(!this.disc.length)return false;this.hand=this.disc.pop()}else{if(!this.refill()){this.result={draw:true};this.deadline=0;return true}this.hand=this.pile.pop()}
    this.phase='place';this.ev={t:'draw',pid,src,tile:this.hand,id:++this.evId};this.deadline=this.timer?Date.now()+45000:0;this.botAt=Date.now()+1000;return true}
  place(pid,c,r){if(pid!==this.cur()||this.phase!=='place'||this.result)return false;const b=this.boards[pid];
    if(!slotsFor(b,this.base[pid],this.hand).some(([x,y])=>x===c&&y===r))return false;
    const cell=b[c][r],out=cell.t,swap=cell.up,put=this.hand;cell.t=put;cell.up=true;this.hand=out;
    this.ev={t:'place',pid,c,r,tile:put,got:out,swap,id:++this.evId};
    if(b.every(col=>col.every(x=>x.up))){this.disc.push(this.hand);this.hand=null;this.wins[pid]++;this.sync();const o=this.order.find(p=>p!==pid);this.result={pid,left:this.left(o)};this.ev={t:'win',pid,c,r,tile:put,id:++this.evId};this.deadline=0;
      if(this.wins[pid]>=this.target)this.finishGame()}
    else{this.deadline=this.timer?Date.now()+45000:0;this.botAt=Date.now()+950}return true}
  left(pid){return this.boards[pid]?this.boards[pid].flat().filter(x=>!x.up).length:0}
  toss(pid,force){if(pid!==this.cur()||this.phase!=='place'||this.result||!this.hand)return false;if(!force&&slotsFor(this.boards[pid],this.base[pid],this.hand).length)return false;
    this.disc.push(this.hand);this.ev={t:'toss',pid,tile:this.hand,id:++this.evId};this.hand=null;this.turn=(this.turn+1)%2;this.phase='draw';this.arm();return true}
  sync(){for(const p of this.api.players)p.score=this.wins[p.pid]||0}
  ranks(){return this.api.players.filter(x=>this.order.includes(x.pid)).map(x=>({pid:x.pid,nick:x.nick,bot:x.bot,score:this.wins[x.pid]||0})).sort((a,b)=>b.score-a.score)}
  finishGame(){this.done=true;this.sync();this.rank=this.ranks();this.api.end(this.rank)}
  botTurn(pid){const b=this.boards[pid],base=this.base[pid];
    if(this.phase==='draw'){const top=this.disc[this.disc.length-1];return this.draw(pid,top&&slotsFor(b,base,top).length?'disc':'pile')}
    const s=slotsFor(b,base,this.hand);if(!s.length)return this.toss(pid,true);
    let pick=s[0];if(s.length>1){let best=-1;for(const[c,r]of s){const miss=b[c].filter(x=>!x.up).length+Math.random()*.5;if(miss>best){best=miss;pick=[c,r]}}}
    return this.place(pid,pick[0],pick[1])}
  offline(pid,now){const P=this.api.P(pid);if(!P||P.bot)return false;if(P.on){delete this.off[pid];return false}this.off[pid]=this.off[pid]||now;return now-this.off[pid]>15000}
  tick(now){if(!this.on||this.result)return false;const pid=this.cur();
    if((this.isBot(pid)||this.offline(pid,now))&&now>this.botAt){this.botTurn(pid);return true}
    if(this.deadline&&now>this.deadline){this.botTurn(pid);return true}
    if(this.phase==='place'&&this.hand&&!slotsFor(this.boards[pid],this.base[pid],this.hand).length&&now>this.botAt+1400){this.toss(pid,true);return true}
    return false}
  onMsg(a,d,p,host,phase){if(phase!=='game')return;const A=this.api;
    if(a==='draw'){if(this.draw(p.pid,d.src==='disc'?'disc':'pile'))A.publish();return}
    if(a==='place'){if(this.place(p.pid,+d.c,+d.r))A.publish();return}
    if(a==='toss'){if(this.toss(p.pid))A.publish();return}
    if(a==='next'&&host&&this.result&&!this.done){this.newHand();A.publish();return}
    if(a==='endnow'&&host&&!this.done){if(!this.result)this.result={draw:true,ended:true};this.finishGame();return}}
  migrate(o,n){const i=this.order.indexOf(o);if(i>=0)this.order[i]=n;for(const k of['boards','base','wins'])if(this[k]&&this[k][o]!==undefined){this[k][n]=this[k][o];delete this[k][o]}if(this.result&&this.result.pid===o)this.result.pid=n}
  leave(pid){const P=this.api.P(pid);if(P)P.nick=P.nick.slice(0,10)+' (bilgisayar)'}
  pub(){if(!this.on)return null;const bv={};for(const p of this.order)bv[p]=this.boards[p].map(col=>col.map(x=>x.up?x.t:null));
    return{order:this.order,turn:this.cur(),phase:this.phase,pileN:this.pile.length,disc:this.disc[this.disc.length-1]||null,hand:this.hand,boards:bv,base:this.base,
      ev:this.ev,handNo:this.handNo,wins:this.wins,target:this.target,result:this.result,deadline:this.deadline,done:this.done,rank:this.rank||null}}
  privFor(){return{}}
}

const ayar={key:'dizme',sunucu:true,maxPlayers:2,minPlayers:2,bots:true,noLateJoin:true,defaults:{timer:false,target:3},
  canStart:S=>S.players.length<2?'Taş Dizme 2 kişiyle oynanır. "Bilgisayar ekle"ye basabilirsin.':null,
  sanitize(s,o){const t=[1,3,5].includes(+s.target)?+s.target:o.target;return{...o,timer:typeof s.timer==='boolean'?s.timer:o.timer,target:t}}};
return {Engine,ayar,ROWC,tc,tn,isJ,deck,slotsFor};
}
if(typeof module==='object'&&module.exports)module.exports=(Oda)=>motor(Oda);
else (kok.MOTOR=kok.MOTOR||{}).dizme=(Oda)=>motor(Oda);
})(typeof self!=='undefined'?self:this);
