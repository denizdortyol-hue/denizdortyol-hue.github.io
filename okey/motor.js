/* Okey · oyun motoru — aynı dosya hem tarayıcıda hem oyun sunucusunda çalışır */
(function(kok){
function motor(Oda,K){
const {shuffle}=Oda;
const {okDeck,okeyOf,isWild,handGroups,tileUse,botDiscard,winningDiscard,isFJ}=K;

class Engine{
  constructor(api,saved){this.api=api;this.reset();if(saved)Object.assign(this,saved)}
  reset(){this.on=false;this.order=[];this.hands={};this.pile=[];this.disc={};this.gos=null;this.ok=null;this.turn=0;this.phase='discard';this.handNo=0;this.scores={};this.ev=null;this.evId=0;this.result=null;this.deadline=0;this.botAt=0;this.starter=-1;this.lastDrawn={};this.done=false;this.off={}}
  save(){const {api,...r}=this;return JSON.parse(JSON.stringify(r))}
  start(pids,s){this.reset();this.on=true;this.order=shuffle(pids.slice());this.timer=s.timer;this.order.forEach(p=>this.scores[p]=0);this.newHand()}
  newHand(){this.handNo++;this.result=null;let d=shuffle(okDeck());const gi=d.findIndex(x=>!isFJ(x));this.gos=d.splice(gi,1)[0];this.ok=okeyOf(this.gos);
    this.starter=(this.starter+1)%4;this.hands={};this.disc={};this.lastDrawn={};
    this.order.forEach((p,i)=>{this.hands[p]=d.splice(0,i===this.starter?15:14);this.disc[p]=[]});this.pile=d;this.turn=this.starter;this.phase='discard';
    this.ev={t:'start',id:++this.evId};this.arm()}
  cur(){return this.order[this.turn]}
  left(pid){const i=this.order.indexOf(pid);return this.order[(i+3)%4]}
  arm(){this.deadline=this.timer?Date.now()+60000:0;this.botAt=Date.now()+1200}
  isBot(pid){const p=this.api.P(pid);return!p||p.bot}
  draw(pid,src){if(pid!==this.cur()||this.phase!=='draw'||this.result)return false;let t;
    if(src==='left'){const L=this.disc[this.left(pid)];if(!L.length)return false;t=L.pop()}else{if(!this.pile.length)return false;t=this.pile.shift()}
    this.hands[pid].push(t);this.lastDrawn[pid]=t;this.phase='discard';this.ev={t:'draw',pid,src,id:++this.evId,tile:src==='left'?t:null};this.deadline=this.timer?Date.now()+60000:0;this.botAt=Date.now()+1100;return true}
  discard(pid,id){if(pid!==this.cur()||this.phase!=='discard'||this.result)return false;const h=this.hands[pid];if(!h.includes(id))return false;
    h.splice(h.indexOf(id),1);this.disc[pid].push(id);this.ev={t:'disc',pid,tile:id,id:++this.evId};
    if(!this.pile.length){this.result={draw:true};this.deadline=0;return true}
    this.turn=(this.turn+1)%4;this.phase='draw';this.arm();return true}
  finish(pid,id){if(pid!==this.cur()||this.phase!=='discard'||this.result)return'x';const h=this.hands[pid];if(!h.includes(id)||h.length!==15)return'x';
    const rest=h.filter(x=>x!==id),g=handGroups(rest,this.ok);if(!g)return'bad';
    const okeyThrown=isWild(id,this.ok),cift=g.type==='cift';let pts=2;if(cift)pts*=2;if(okeyThrown)pts*=2;this.scores[pid]+=pts;
    this.result={pid,type:g.type,okeyThrown,pts,hand:rest,thrown:id};this.ev={t:'win',pid,id:++this.evId};this.deadline=0;this.sync();return'ok'}
  sync(){for(const p of this.api.players)p.score=this.scores[p.pid]||0}
  botTurn(pid){const h=this.hands[pid],ok=this.ok;
    if(this.phase==='draw'){const L=this.disc[this.left(pid)],top=L[L.length-1];let src='pile';
      if(top){const test=h.concat([top]);if(winningDiscard(test,ok)&&winningDiscard(test,ok)!==top)src='left';else if(tileUse(top,test,ok)>=5||isWild(top,ok))src='left'}
      if(src==='pile'&&!this.pile.length)src='left';return this.draw(pid,src)}
    const w=winningDiscard(h,ok);if(w&&this.finish(pid,w)==='ok')return true;return this.discard(pid,botDiscard(h,ok))}
  offline(pid,now){const P=this.api.P(pid);if(!P||P.bot)return false;if(P.on){delete this.off[pid];return false}this.off[pid]=this.off[pid]||now;return now-this.off[pid]>20000}
  tick(now){if(!this.on||this.result)return false;const pid=this.cur();
    if((this.isBot(pid)||this.offline(pid,now))&&now>this.botAt){this.botTurn(pid);return true}
    if(this.deadline&&now>this.deadline){if(this.phase==='draw')this.draw(pid,this.pile.length?'pile':'left');else{const t=this.lastDrawn[pid]&&this.hands[pid].includes(this.lastDrawn[pid])?this.lastDrawn[pid]:botDiscard(this.hands[pid],this.ok);this.discard(pid,t)}return true}return false}
  onMsg(a,d,p,host,phase){if(phase!=='game')return;const A=this.api;
    if(a==='draw'){if(this.draw(p.pid,d.src==='left'?'left':'pile'))A.publish();return}
    if(a==='disc'){if(this.discard(p.pid,String(d.id||'')))A.publish();return}
    if(a==='finish'){const r=this.finish(p.pid,String(d.id||''));if(r==='bad'){A.note(p.pid,{bad:true});return}if(r==='ok')A.publish();return}
    if(a==='next'&&host&&this.result&&!this.done){this.newHand();A.publish();return}
    if(a==='endnow'&&host&&!this.done){this.done=true;this.sync();const rank=this.api.players.filter(x=>this.order.includes(x.pid)).map(x=>({pid:x.pid,nick:x.nick,bot:x.bot,score:this.scores[x.pid]||0})).sort((a,b)=>b.score-a.score);this.rank=rank;if(!this.result)this.result={draw:true,ended:true};A.end(rank);return}}
  migrate(o,n){const i=this.order.indexOf(o);if(i>=0)this.order[i]=n;for(const k of['hands','disc','scores','lastDrawn'])if(this[k]&&this[k][o]!==undefined){this[k][n]=this[k][o];delete this[k][o]}if(this.result&&this.result.pid===o)this.result.pid=n}
  leave(pid){const P=this.api.P(pid);if(P)P.nick=P.nick.slice(0,10)+' 🤖'}
  pub(){if(!this.on)return null;return{order:this.order,turn:this.cur(),phase:this.phase,pileN:this.pile.length,gos:this.gos,ok:this.ok,
    tops:Object.fromEntries(this.order.map(p=>[p,this.disc[p][this.disc[p].length-1]||null])),discs:Object.fromEntries(this.order.map(p=>[p,(this.disc[p]||[]).slice(-40)])),counts:Object.fromEntries(this.order.map(p=>[p,(this.hands[p]||[]).length])),
    ev:this.ev,handNo:this.handNo,scores:this.scores,result:this.result,deadline:this.deadline,done:this.done,rank:this.rank||null}}
  privFor(pid){return{hand:(this.hands[pid]||[]).slice()}}
}

const ayar={key:'okey',sunucu:true,maxPlayers:4,minPlayers:4,bots:true,noLateJoin:true,defaults:{timer:true},
  canStart:S=>S.players.length<4?`Okey 4 kişiyle oynanır. ${4-S.players.length} yer boş; "Bilgisayar ekle"ye bas.`:null,
  sanitize(s,o){return{...o,timer:typeof s.timer==='boolean'?s.timer:o.timer}}};
return {Engine,ayar};
}
if(typeof module==='object'&&module.exports)module.exports=(Oda)=>motor(Oda,require('./kural.js'));
else (kok.MOTOR=kok.MOTOR||{}).okey=(Oda)=>motor(Oda,{okDeck,okeyOf,isWild,handGroups,tileUse,botDiscard,winningDiscard,isFJ});
})(typeof self!=='undefined'?self:this);
