/* Kelime Zinciri · oyun motoru — aynı dosya hem tarayıcıda hem oyun sunucusunda çalışır */
(function(kok){
function motor(Oda /* {shuffle, clean} */, ek /* {metin:[kelimeler.txt, bot.txt]} (sunucu) ya da {yukle:()=>Promise<[kelimeler, bot]>} (tarayıcı) */){
ek=ek||{};
const {shuffle}=Oda;
const up=s=>String(s).toLocaleUpperCase('tr-TR'),low=s=>String(s).toLocaleLowerCase('tr-TR');
/* sözlük: sunucuda motor kurulurken metin olarak hazır gelir (ek.metin); tarayıcıda (eski yol) sayfanın verdiği ek.yukle() ile indirilir */
let WORDS=null,COMMON=null,dictP=null;
function setDict(a,b){WORDS=new Set(String(a).split('\n').filter(Boolean));COMMON=String(b||'').split('\n').filter(Boolean)}
if(ek.metin){setDict(ek.metin[0],ek.metin[1]);dictP=Promise.resolve()}
function loadDict(){if(dictP)return dictP;if(!ek.yukle)return Promise.resolve();dictP=Promise.resolve().then(ek.yukle).then(([a,b])=>{setDict(a,b)}).catch(()=>{dictP=null});return dictP}
/* not: buradaki clean, Oda.clean değil; kelimeyi küçük harfe çevirip harf dışı her şeyi atan oyuna özel temizleyici (sayfa da bunu kullanır) */
const clean=s=>low(String(s||'').trim()).replace(/[^a-zçğıöşüâîû]/g,'').replace(/â/g,'a').replace(/î/g,'i').replace(/û/g,'u');
const lastL=w=>w[w.length-1];

class Engine{
  constructor(api,saved){this.api=api;this.usedAll=[];this.reset();if(saved)Object.assign(this,saved);loadDict()}
  reset(){this.on=false;this.order=[];this.alive=[];this.turn=0;this.chain=[];this.letter=null;this.deadline=0;this.ev=null;this.evId=0;this.done=false;this.result=null;this.outOrder=[];this.words={};this.botAt=0;this.botPlan=null}
  save(){const {api,botPlan,...r}=this;return JSON.parse(JSON.stringify(r))}
  start(pids,s){this.reset();this.on=true;this.s=s;this.order=shuffle(pids.slice());this.alive=this.order.slice();this.order.forEach(p=>this.words[p]=0);this.turn=0;this.letter=null;
    this.ev={t:'start',id:++this.evId};this.arm(2500)}
  cur(){return this.alive[this.turn%this.alive.length]}
  arm(extra=0){this.deadline=Date.now()+this.s.time*1000+extra;this.botPlan=null}
  isBot(p){const P=this.api.P(p);return!P||P.bot}
  check(w){if(!WORDS)return{ok:false,soft:1,why:'Sözlük yükleniyor, bir saniye sonra tekrar gönder'};
    if(w.length<2)return{ok:false,soft:1,why:'Kelime en az 2 harf olmalı'};
    if(this.letter&&w[0]!==this.letter)return{ok:false,why:`${up(w)} ${up(this.letter)} ile başlamıyor`};
    if(lastL(w)==='ğ')return{ok:false,why:'ğ ile biten kelime olmaz'};
    if(this.usedAll.includes(w))return{ok:false,why:`${up(w)} daha önce söylendi`};
    if(!WORDS.has(w))return{ok:false,soft:1,why:`${up(w)} sözlükte yok. Yalın hâliyle yaz (EVLER değil EV) ya da başka kelime dene`};return{ok:true}}
  say(pid,raw){if(!this.on||this.done||pid!==this.cur())return false;const w=clean(raw);if(!w)return false;const c=this.check(w);
    if(!c.ok){if(c.soft){this.api.note&&this.api.note(pid,{msg:c.why,w});return false}this.eliminate(pid,c.why,w);return true}
    this.usedAll.push(w);this.chain.push({w,p:pid});this.words[pid]=(this.words[pid]||0)+1;this.letter=lastL(w);
    this.ev={t:'ok',pid,w,id:++this.evId};this.next();return true}
  eliminate(pid,why,w){const len=this.alive.length,idx=this.alive.indexOf(pid);if(idx<0)return;const curIdx=this.turn%len,isCur=idx===curIdx;
    this.alive.splice(idx,1);this.outOrder.push(pid);this.ev={t:'out',pid,why,w:w||null,id:++this.evId};
    if(this.alive.length<=1){this.finish();return}
    this.turn=isCur?idx%this.alive.length:(idx<curIdx?curIdx-1:curIdx);if(isCur)this.arm(1800)}
  next(){this.turn=(this.turn+1)%this.alive.length;this.arm(600)}
  finish(){this.done=true;this.deadline=0;const win=this.alive[0]||null;const ranking=[...(win?[win]:[]),...this.outOrder.slice().reverse()];
    const rank=ranking.map((pid,i)=>{const P=this.api.P(pid)||{nick:'?'};return{pid,nick:P.nick,bot:P.bot,score:(this.words[pid]||0)+(i===0&&win?5:0)}});
    for(const r of rank){const P=this.api.P(r.pid);if(P)P.score=r.score}this.result={win};this.rank=rank;this.ev={t:'end',pid:win,id:++this.evId};this.api.end(rank)}
  botWord(){const L=this.letter;const pool=COMMON||[];let c=pool.filter(w=>(!L||w[0]===L)&&lastL(w)!=='ğ'&&!this.usedAll.includes(w)&&(!WORDS||WORDS.has(w)));
    if(!c.length&&WORDS){c=[];for(const w of WORDS){if((!L||w[0]===L)&&w.length>=3&&lastL(w)!=='ğ'&&!this.usedAll.includes(w)){c.push(w);if(c.length>200)break}}}
    return c.length?c[Math.floor(Math.random()*c.length)]:null}
  tick(now){if(!this.on||this.done)return false;const pid=this.cur();
    if(now>this.deadline+700){this.eliminate(pid,'Süre doldu');return true}
    if(this.isBot(pid)){if(!WORDS)return false;if(!this.botPlan){const fail=Math.random()<0.07;const left=this.deadline-now;this.botPlan={at:now+(fail?left+1000:Math.min(left-1200,1800+Math.random()*3500)),w:fail?null:this.botWord()}}
      if(this.botPlan.w&&now>this.botPlan.at){this.say(pid,this.botPlan.w);return true}}
    return false}
  onMsg(a,d,p,host,phase){if(phase!=='game')return;const A=this.api;
    if(a==='say'){if(this.say(p.pid,d.w))A.publish();return}
    if(a==='endnow'&&host&&!this.done){this.finish();return}}
  migrate(o,n){for(const k of['order','alive','outOrder'])this[k]=this[k].map(x=>x===o?n:x);if(this.words[o]!==undefined){this.words[n]=this.words[o];delete this.words[o]}this.chain.forEach(c=>{if(c.p===o)c.p=n})}
  leave(pid){if(this.alive.includes(pid)&&!this.done){this.eliminate(pid,'Oyundan ayrıldı');}}
  pub(){if(!this.on)return null;return{order:this.order,alive:this.alive,turn:this.cur(),letter:this.letter,chain:this.chain.slice(-40),chainN:this.chain.length,deadline:this.deadline,time:this.s.time,ev:this.ev,done:this.done,result:this.result,rank:this.rank||null,words:this.words,usedN:this.usedAll.length}}
  privFor(){return{}}
}

const ayar={key:'zincir',sunucu:true,maxPlayers:12,minPlayers:2,bots:true,defaults:{time:10},
  canStart:S=>S.players.length<2?'En az 2 oyuncu gerekli. "Bilgisayar ekle"ye basabilirsin.':null,
  sanitize(s,o){const r={...o};if([10,15,20].includes(+s.time))r.time=+s.time;return r}};
return {Engine,ayar,clean,lastL,up,low,loadDict};
}
if(typeof module==='object'&&module.exports)module.exports=(Oda,ek)=>motor(Oda,ek||{metin:[require('./kelimeler.txt'),require('./bot.txt')]});
else (kok.MOTOR=kok.MOTOR||{})['zincir']=(Oda,ek)=>motor(Oda,ek);
})(typeof self!=='undefined'?self:this);
