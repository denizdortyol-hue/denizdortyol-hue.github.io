/* Son Kart · oyun motoru — aynı dosya hem tarayıcıda hem oyun sunucusunda çalışır.
   Kart kimliği: renk + değer + '.' + kopya no. Renkler K(ırmızı) S(arı) Y(eşil) M(avi), J = joker.
   Değerler: 0-9, A (atla), T (yön değiştir), D (+2), J (renk seç), 4 (+4 renk seç). */
(function(kok){
function motor(Oda){
const {shuffle}=Oda;
const RENK=['K','S','Y','M'];
const col=c=>c[0],val=c=>c.slice(1).split('.')[0],wild=c=>c[0]==='J';
const pts=c=>{const v=val(c);return wild(c)?50:/^\d$/.test(v)?+v:20};
function deste(){const d=[];for(const r of RENK){d.push(r+'0.0');for(const v of['1','2','3','4','5','6','7','8','9','A','T','D'])for(const k of[0,1])d.push(r+v+'.'+k)}
  for(let k=0;k<4;k++){d.push('JJ.'+k);d.push('J4.'+k)}return d}

class Engine{
  constructor(api,saved){this.api=api;this.reset();if(saved)Object.assign(this,saved)}
  reset(){this.on=false;this.order=[];this.hands={};this.deck=[];this.pile=[];this.color=null;this.dir=1;this.turn=0;this.pend=0;this.pendT=null;this.drawn=null;this.ev=null;this.evId=0;this.total={};this.handNo=0;this.summary=null;this.done=false;this.deadline=0;this.botAt=0;this.dealer=-1;this.said={};this.open=null;this.off={}}
  save(){const {api,...r}=this;return JSON.parse(JSON.stringify(r))}
  start(pids,s){this.reset();this.on=true;this.order=shuffle(pids.slice());this.target=s.target;this.timer=s.timer;this.stack=s.stack;this.tek=s.tek;this.order.forEach(p=>this.total[p]=0);this.newHand()}
  name(pid){return(this.api.P(pid)||{}).nick||'?'}
  isBot(pid){const p=this.api.P(pid);return!p||p.bot}
  cur(){return this.order[this.turn]}
  step(n=1){const L=this.order.length;this.turn=((this.turn+this.dir*n)%L+L)%L}
  top(){return this.pile[this.pile.length-1]}
  take(pid,n){const got=[];for(let i=0;i<n;i++){if(!this.deck.length){const t=this.pile.pop();this.deck=shuffle(this.pile);this.pile=[t]}if(!this.deck.length)break;const c=this.deck.shift();this.hands[pid].push(c);got.push(c)}if(!this.deck.length&&this.pile.length>1){const t=this.pile.pop();this.deck=shuffle(this.pile);this.pile=[t]}return got}
  newHand(){this.handNo++;this.summary=null;this.dealer=(this.dealer+1)%this.order.length;this.deck=shuffle(deste());this.pile=[];this.dir=1;this.pend=0;this.pendT=null;this.drawn=null;this.said={};this.open=null;
    for(const p of this.order)this.hands[p]=[];for(let k=0;k<7;k++)for(const p of this.order)this.hands[p].push(this.deck.shift());
    let c=this.deck.shift();while(wild(c)){this.deck.push(c);this.deck=shuffle(this.deck);c=this.deck.shift()}
    this.pile=[c];this.color=col(c);this.turn=(this.dealer+1)%this.order.length;const v=val(c);let note=null;
    if(v==='A'){note={t:'skip',pid:this.cur()};this.step()}
    else if(v==='T'){if(this.order.length===2){note={t:'skip',pid:this.cur()};this.step()}else{this.dir=-1;this.turn=this.dealer;note={t:'rev'}}}
    else if(v==='D'){const p=this.cur();this.take(p,2);note={t:'draw2',pid:p};this.step()}
    this.ev={t:'start',id:++this.evId,note};this.arm()}
  arm(){this.deadline=this.timer?Date.now()+(this.isBot(this.cur())?0:30000):0;this.botAt=Date.now()+1300}
  canPlay(c){const t=this.top();if(this.pend){if(!this.stack)return false;const tv=val(t);if(tv==='D')return val(c)==='D'||val(c)==='4';if(tv==='4')return val(c)==='4';return false}
    return wild(c)||col(c)===this.color||val(c)===val(t)}
  closeOpen(){if(this.open)this.open=null}
  play(pid,c,ch){const h=this.hands[pid];if(!h||!h.includes(c)||pid!==this.cur()||this.summary)return false;if(this.drawn&&c!==this.drawn)return false;if(!this.canPlay(c))return false;
    if(wild(c)&&!RENK.includes(ch))return false;
    this.closeOpen();h.splice(h.indexOf(c),1);this.pile.push(c);this.drawn=null;this.color=wild(c)?ch:col(c);
    const v=val(c),ev={t:'play',pid,c,color:this.color,id:++this.evId};
    if(h.length===1&&this.tek){if(this.said[pid])ev.tek=1;else this.open=pid}
    delete this.said[pid];
    if(!h.length){this.ev=ev;return this.endHand(pid)}
    const L=this.order.length;
    if(v==='A'){this.step();ev.skip=this.cur();this.step()}
    else if(v==='T'){if(L===2){this.step();ev.skip=this.cur();this.step()}else{this.dir=-this.dir;ev.rev=1;this.step()}}
    else if(v==='D'||v==='4'){const n=v==='D'?2:4;this.step();if(this.stack){this.pend+=n;ev.pend=this.pend}else{const p=this.cur();this.take(p,n);ev.drew={pid:p,n};this.step()}}
    else this.step();
    this.ev=ev;this.arm();return true}
  draw(pid){if(pid!==this.cur()||this.summary||this.drawn)return false;this.closeOpen();delete this.said[pid];
    if(this.pend){const n=this.pend;this.pend=0;this.take(pid,n);this.ev={t:'take',pid,n,id:++this.evId};this.step();this.arm();return true}
    const [c]=this.take(pid,1);if(c&&this.canPlay(c)){this.drawn=c;this.ev={t:'drew',pid,id:++this.evId,can:1};this.deadline=this.timer&&!this.isBot(pid)?Date.now()+20000:0;this.botAt=Date.now()+900;return true}
    this.ev={t:'drew',pid,id:++this.evId};this.step();this.arm();return true}
  pass(pid){if(pid!==this.cur()||!this.drawn)return false;this.drawn=null;this.ev={t:'pass',pid,id:++this.evId};this.step();this.arm();return true}
  sayTek(pid){const h=this.hands[pid];if(!h||!this.tek||this.summary)return false;
    if(this.open===pid){this.open=null;this.ev={t:'tek',pid,id:++this.evId};return true}
    if(h.length===2&&!this.said[pid]){this.said[pid]=1;this.ev={t:'tek',pid,id:++this.evId};return true}return false}
  catchIt(by,who){if(!this.open||this.open!==who||by===who||this.summary)return false;this.open=null;this.take(who,2);this.ev={t:'caught',pid:who,by,id:++this.evId};return true}
  endHand(w){const rows=[];let sum=0;for(const p of this.order){if(p===w)continue;const s=this.hands[p].reduce((a,c)=>a+pts(c),0);sum+=s;rows.push({pid:p,name:this.name(p),left:this.hands[p].length,pts:s})}
    this.total[w]+=sum;rows.unshift({pid:w,name:this.name(w),left:0,pts:0,win:sum});rows.forEach(r=>r.total=this.total[r.pid]);
    const done=this.target===0||this.total[w]>=this.target;this.summary={rows,handNo:this.handNo,winner:w,gain:sum,done};this.deadline=0;this.open=null;this.drawn=null;this.pend=0;this.syncScores();
    if(done){this.done=true;this.finish()}return true}
  syncScores(){for(const p of this.api.players)p.score=this.total[p.pid]||0}
  finish(){const rank=this.api.players.filter(p=>this.order.includes(p.pid)).map(p=>({pid:p.pid,nick:p.nick,bot:p.bot,score:this.total[p.pid]||0})).sort((a,b)=>b.score-a.score);this.rank=rank;this.api.end(rank)}
  /* bilgisayar: oynanabilir kartlardan birini seçer; yoksa çeker */
  bestColor(h){const n={K:0,S:0,Y:0,M:0};h.forEach(c=>{if(!wild(c))n[col(c)]+=1+pts(c)/40});return RENK.slice().sort((a,b)=>n[b]-n[a]||Math.random()-.5)[0]}
  botChoice(pid){const h=this.hands[pid];if(!h)return null;
    const ok=(this.drawn?[this.drawn]:h).filter(c=>this.canPlay(c));if(!ok.length)return null;
    const L=this.order.length,nxt=this.order[((this.turn+this.dir)%L+L)%L],danger=(this.hands[nxt]||[]).length<=2;
    const score=c=>{const v=val(c);let s=0;if(v==='4')s=danger?60:-40;else if(v==='J')s=danger?10:-20;else if(['A','T','D'].includes(v))s=danger?50:15+pts(c)/10;else s=10+(+v)/2;
      if(!wild(c)&&col(c)===this.color)s+=6;return s+Math.random()*3};
    const c=ok.slice().sort((a,b)=>score(b)-score(a))[0];
    return{c,ch:wild(c)?this.bestColor(h.filter(x=>x!==c)):null}}
  botTurn(pid){const m=this.botChoice(pid);if(m)return this.play(pid,m.c,m.ch);if(this.drawn)return this.pass(pid);return this.draw(pid)}
  onMsg(a,d,p,host,phase){if(phase!=='game')return;const A=this.api;
    if(a==='play'){if(this.play(p.pid,String(d.c||''),String(d.ch||'')))A.publish();return}
    if(a==='draw'){if(this.draw(p.pid))A.publish();return}
    if(a==='pass'){if(this.pass(p.pid))A.publish();return}
    if(a==='tek'){if(this.sayTek(p.pid))A.publish();return}
    if(a==='yakala'){if(this.catchIt(p.pid,String(d.who||'')))A.publish();return}
    if(a==='next'&&host&&this.summary&&!this.done){this.newHand();A.publish();return}
    if(a==='endnow'&&host&&!this.done){if(!this.summary)this.summary={rows:[],handNo:this.handNo,done:true};this.done=true;this.syncScores();this.finish();return}}
  migrate(o,n){const i=this.order.indexOf(o);if(i>=0)this.order[i]=n;for(const k of['hands','total','said'])if(this[k][o]!=null){this[k][n]=this[k][o];delete this[k][o]}if(this.open===o)this.open=n}
  leave(pid){const P=this.api.P(pid);if(P)P.nick=P.nick.slice(0,10)+' 🤖'}
  offSince(pid,now){const P=this.api.P(pid);if(P&&P.on){delete this.off[pid];return false}this.off[pid]=this.off[pid]||now;return now-this.off[pid]>15000}
  tick(now){if(!this.on||this.summary)return false;let ch=false;
    /* bilgisayarlar son kartını unutanı yakalar, kendileri de çoğu zaman "Son kart!" der */
    if(this.open){const w=this.open;if(this.openWho!==w){this.openWho=w;this.openAt=now}const since=now-this.openAt;
      if(this.isBot(w)){if(since>700){this.open=null;this.ev={t:'tek',pid:w,id:++this.evId};return true}}
      else{if(since<2500)return false;const b=this.order.find(p=>p!==w&&this.isBot(p));if(b&&this.catchIt(b,w))return true}}
    else this.openWho=null;
    const pid=this.cur();
    if((this.isBot(pid)||this.offSince(pid,now))&&now>this.botAt){if(this.botTurn(pid))return true}
    if(this.deadline&&now>this.deadline){if(this.botTurn(pid))return true}return ch}
  pub(){if(!this.on)return null;
    return{order:this.order,dir:this.dir,turn:this.cur(),dealer:this.order[this.dealer]||null,top:this.top()||null,under:this.pile.slice(-4,-1),color:this.color,deck:this.deck.length,pend:this.pend,drawing:this.drawn?this.cur():null,
      counts:Object.fromEntries(this.order.map(p=>[p,(this.hands[p]||[]).length])),said:Object.keys(this.said),open:this.open,
      total:this.total,ev:this.ev,handNo:this.handNo,target:this.target,stack:this.stack,tek:this.tek,summary:this.summary,deadline:this.deadline,done:this.done,rank:this.rank||null}}
  privFor(pid){return{hand:(this.hands[pid]||[]).slice(),drawn:this.cur()===pid?this.drawn:null}}
}

const ayar={key:'sonkart',sunucu:true,maxPlayers:10,minPlayers:2,bots:true,noLateJoin:true,
  defaults:{target:200,timer:true,stack:true,tek:true},
  canStart:S=>S.players.length<2?'En az 2 oyuncu gerekiyor. Bilgisayar oyuncusu ekleyebilirsin.':null,
  sanitize(s,o){const r={...o};if([0,200,500].includes(+s.target))r.target=+s.target;for(const k of['timer','stack','tek'])if(typeof s[k]==='boolean')r[k]=s[k];return r}};
return {Engine,ayar,RENK,col,val,wild,pts,deste};
}
if(typeof module==='object'&&module.exports)module.exports=(Oda)=>motor(Oda);
else (kok.MOTOR=kok.MOTOR||{}).sonkart=(Oda)=>motor(Oda);
})(typeof self!=='undefined'?self:this);
