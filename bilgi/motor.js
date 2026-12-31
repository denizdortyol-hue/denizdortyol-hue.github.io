/* Aile Bilgi Yarışması · oyun motoru
   Aynı dosya hem tarayıcıda hem oyun sunucusunda çalışır: oyunun kuralları burada, ekran index.html'de. */
(function(kok){
function motor(Oda,SB){
const {shuffle,clean}=Oda;const QS=SB.QS,Q_CATS=SB.Q_CATS;const ALLC=Object.keys(Q_CATS);
const AY=30*864e5;
/* soru metninden kısa kimlik */
const hq=s=>{let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
const JOK={yy:'½ Yarı yarıya',cift:'✌️ Çift cevap',pas:'⏭️ Pas'};

class Engine{
  constructor(api,saved){this.api=api;this.custom=[];this.roomSeen={};this.pseen={};this.reset();if(saved)Object.assign(this,saved);
    if(!this.roomSeen||typeof this.roomSeen!=='object')this.roomSeen={};if(!this.pseen||typeof this.pseen!=='object')this.pseen={};delete this.asked}
  reset(){this.phase='idle';this.qs=[];this.i=-1;this.picks={};this.deadline=0;this.rev=null;this.scores={};this.streak={};this.revAt=0;this.stats={};
    this.mode='klasik';this.alive=[];this.out={};this.jok={};this.hide={};this.dbl={};this.solo=false;this.repeat=0;this.rank=null}
  save(){const {api,...rest}=this;return JSON.parse(JSON.stringify(rest))}
  isAlive(pid){return this.mode!=='turnuva'||this.alive.includes(pid)}
  over(){return this.mode==='turnuva'&&(this.alive.length===0||(!this.solo&&this.alive.length<=1))}
  start(pids,s){this.reset();const now=Date.now(),lim=now-AY;this.mode=s.mode==='turnuva'?'turnuva':'klasik';this.dalga=!!s.dalga;this.p18=!!s.p18;
    /* son 30 günde bu odada ya da odadaki herhangi birinin telefonunda sorulan sorular (her telefon kendi geçmişini lobide yollar) */
    const seen={},add=(h,t)=>{if(t>lim&&!(seen[h]>=t))seen[h]=t};
    for(const pid of pids){const L=this.pseen[pid];if(L)for(const h in L)add(h,L[h])}
    for(const h in this.roomSeen)add(h,this.roomSeen[h]);
    const pool=QS.filter(q=>s.cats.includes(q[0])&&(s.level!=='easy'||q[1]===1||q[0]==='cocuk')).map(q=>({cat:Q_CATS[q[0]],q:q[2],a:q[3],w:q.slice(4),author:null,h:hq(q[2])}));
    /* önce 30 gündür kimsenin görmediği sorular; onlar biterse en uzun süredir sorulmayanlar */
    const fresh=shuffle(pool.filter(x=>!seen[x.h])),old=pool.filter(x=>seen[x.h]).sort((x,y)=>seen[x.h]-seen[y.h]),bank=fresh.concat(old);
    const want=this.mode==='turnuva'?50:s.count;
    const cust=shuffle(this.custom.filter(x=>!this.roomSeen[hq(x.q)]).map(x=>({cat:'Aileden',q:x.q,a:x.a,w:x.w,author:x.author})));
    const list=[];while(list.length<want&&(cust.length||bank.length)){const useC=cust.length&&(!bank.length||list.length%2===1||cust.length>=want-list.length);list.push(useC?cust.shift():bank.shift())}
    this.repeat=list.filter(x=>x.h&&seen[x.h]).length;
    this.qs=list.map(x=>{const opts=shuffle([x.a,...x.w]);return{cat:x.cat,q:x.q,opts,c:opts.indexOf(x.a),author:x.author}});
    const humans=this.api.players.filter(p=>pids.includes(p.pid)&&!p.bot).map(p=>p.pid);
    if(this.mode==='turnuva'){this.alive=humans.slice();this.solo=humans.length<2;humans.forEach(p=>this.jok[p]={yy:0,cift:0,pas:0})}
    pids.forEach(p=>{this.scores[p]=0;this.streak[p]=0;this.stats[p]={ok:0,fast:0}});this.next()}
  eligible(){const q=this.qs[this.i];return this.api.players.filter(p=>p.on&&!p.bot&&(!q||p.pid!==q.author)&&this.isAlive(p.pid))}
  next(){this.i++;if(this.i>=this.qs.length||this.over())return this.finish();this.phase='q';this.picks={};this.hide={};this.dbl={};this.rev=null;this.t0=Date.now()+1500;this.deadline=this.t0+this.api.settings.time*1000;
    const now=Date.now(),lim=now-AY;this.roomSeen[hq(this.qs[this.i].q)]=now;for(const h in this.roomSeen)if(this.roomSeen[h]<lim)delete this.roomSeen[h]}
  reveal(){const q=this.qs[this.i];if(!q||this.phase!=='q')return;this.phase='reveal';this.revAt=Date.now();const counts=[0,0,0,0],res={},T=this.api.settings.time*1000,tur=this.mode==='turnuva';
    for(const p of this.api.players){const pk=this.picks[p.pid];if(this.scores[p.pid]==null){this.scores[p.pid]=0;this.streak[p.pid]=0;this.stats[p.pid]={ok:0,fast:0}}
      if(tur&&!this.alive.includes(p.pid)){res[p.pid]={watch:true,pts:0};continue}
      if(p.pid===q.author){res[p.pid]={author:true,pts:0};continue}
      if(pk&&pk.pas){res[p.pid]={pas:true,pts:0};continue}
      if(!pk){this.streak[p.pid]=0;res[p.pid]={none:true,pts:0};continue}counts[pk.o]++;
      const ok=pk.o===q.c;let pts=0;if(ok){const left=Math.max(0,Math.min(1,(this.deadline-pk.t)/T));pts=Math.round((500+500*left)/10)*10;this.streak[p.pid]++;if(this.streak[p.pid]>=3)pts+=100;this.stats[p.pid].ok++}else this.streak[p.pid]=0;
      this.scores[p.pid]+=pts;res[p.pid]={o:pk.o,ok,pts,st:this.streak[p.pid],ms:pk.t-this.t0}}
    const fastest=Object.entries(res).filter(([,r])=>r.ok).sort((a,b)=>a[1].ms-b[1].ms)[0];if(fastest)this.stats[fastest[0]].fast++;
    let outNow=[],saved=false;
    if(tur){const lose=this.alive.filter(pid=>{const r=res[pid];return r&&!r.ok&&!r.pas&&!r.author});
      /* kalanların hepsi yanılırsa kimse elenmez (tek kişilik turnuva hariç) */
      if(!this.solo&&lose.length&&lose.length===this.alive.length)saved=true;
      else{outNow=lose;lose.forEach(pid=>{this.out[pid]=this.i+1;res[pid].out=true});this.alive=this.alive.filter(pid=>!lose.includes(pid))}}
    this.rev={c:q.c,counts,res,fastest:fastest?fastest[0]:null,outNow,saved};this.api.players.forEach(p=>p.score=this.scores[p.pid]||0)}
  finish(){this.phase='final';const tur=this.mode==='turnuva',sc=pid=>this.scores[pid]||0,al=pid=>this.alive.includes(pid)?1:0;
    const rank=this.api.players.slice().sort((a,b)=>tur?(al(b.pid)-al(a.pid))||((this.out[b.pid]||0)-(this.out[a.pid]||0))||(sc(b.pid)-sc(a.pid)):sc(b.pid)-sc(a.pid))
      .map(p=>({pid:p.pid,nick:p.nick,score:sc(p.pid),ok:(this.stats[p.pid]||{}).ok||0,fast:(this.stats[p.pid]||{}).fast||0,outQ:this.out[p.pid]||0,alive:!!al(p.pid)}));
    this.rank=rank;this.api.end(rank)}
  onMsg(a,d,p,host,phase){const A=this.api;
    if(a==='seen'){const o={},now=Date.now();let n=0;if(d&&d.h&&typeof d.h==='object')for(const k in d.h){if(++n>5000)break;const hr=+d.h[k];if(/^[0-9a-z]{1,8}$/.test(k)&&hr>=0&&hr<=24*30)o[k]=now-hr*36e5}this.pseen[p.pid]=o;return}
    if(a==='addq'&&phase==='lobby'){const q=clean(d.q,140),c=clean(d.a,50),w=[d.w1,d.w2,d.w3].map(x=>clean(x,50));
      if(!q||!c||w.some(x=>!x)||new Set([c,...w].map(x=>x.toLocaleLowerCase('tr-TR'))).size<4){A.note(p.pid,{err:'Soruyu, doğru cevabı ve birbirinden farklı üç yanlış cevabı yaz.'});return}
      if(this.custom.filter(x=>x.author===p.pid).length>=15)return;this.custom.push({q,a:c,w,author:p.pid});
      A.setLobbyInfo('custom',this.countBy());A.note(p.pid,{ok:true,mine:this.custom.filter(x=>x.author===p.pid).map(x=>x.q)});A.publish();return}
    if(a==='clrq'){this.custom=this.custom.filter(x=>x.author!==p.pid);A.setLobbyInfo('custom',this.countBy());A.note(p.pid,{ok:true,mine:[]});A.publish();return}
    if(phase!=='game')return;
    if(a==='pick'&&this.phase==='q'){const q=this.qs[this.i],o=+d.o,now=Date.now();if(!q||p.pid===q.author||this.picks[p.pid]||!this.isAlive(p.pid)||!(o>=0&&o<4)||now<this.t0)return;
      if((this.hide[p.pid]||[]).includes(o))return;const db=this.dbl[p.pid];
      if(db){if(db.w===o)return;if(db.w==null&&o!==q.c){db.w=o;A.publish();return}}
      this.picks[p.pid]={o,t:Math.min(now,this.deadline)};
      if(this.eligible().every(x=>this.picks[x.pid]))this.reveal();A.publish();return}
    if(a==='joker'&&this.phase==='q'&&this.mode==='turnuva'){const q=this.qs[this.i],J=this.jok[p.pid],j=d.j,now=Date.now();
      if(!q||!J||!(j in JOK)||J[j]||!this.isAlive(p.pid)||this.picks[p.pid]||p.pid===q.author||now<this.t0||now>this.deadline)return;
      if(j==='yy')this.hide[p.pid]=shuffle([0,1,2,3].filter(i=>i!==q.c)).slice(0,2);
      else if(j==='cift')this.dbl[p.pid]={w:null};
      else this.picks[p.pid]={pas:true,t:Math.min(now,this.deadline)};
      J[j]=this.i+1;if(j==='pas'&&this.eligible().every(x=>this.picks[x.pid]))this.reveal();A.publish();return}
    if(a==='dalga'&&host&&this.mode==='turnuva'){this.dalga=!this.dalga;A.publish();return}
    if(a==='p18'&&host&&this.mode==='turnuva'){this.p18=!this.p18;A.publish();return}
    if(a==='next'&&host&&this.phase==='reveal'){this.next();A.publish();return}
    if(a==='skip'&&host&&this.phase==='q'){this.reveal();A.publish();return}
    if(a==='end'&&host&&(this.phase==='q'||this.phase==='reveal')){if(this.phase==='q')this.reveal();this.finish();return}}
  countBy(){const c={};for(const x of this.custom)c[x.author]=(c[x.author]||0)+1;return c}
  migrate(o,n){for(const k of['scores','streak','stats','picks','out','jok','hide','dbl','pseen'])if(this[k]&&o in this[k]){this[k][n]=this[k][o];delete this[k][o]}this.alive=this.alive.map(x=>x===o?n:x);
    this.custom.forEach(x=>{if(x.author===o)x.author=n});this.qs.forEach(x=>{if(x.author===o)x.author=n});if(this.rev&&this.rev.res[o]){this.rev.res[n]=this.rev.res[o];delete this.rev.res[o]}if(this.rev&&this.rev.outNow)this.rev.outNow=this.rev.outNow.map(x=>x===o?n:x);this.api.setLobbyInfo('custom',this.countBy())}
  removed(pid){this.custom=this.custom.filter(x=>x.author!==pid);delete this.pseen[pid];this.api.setLobbyInfo('custom',this.countBy())}
  tick(now){if(this.phase==='q'&&now>this.deadline+300){this.reveal();return true}
    if(this.phase==='reveal'&&this.api.settings.auto&&now-this.revAt>9000){this.next();return true}return false}
  pub(){if(this.phase==='idle')return null;const q=this.qs[this.i]||{};
    return{phase:this.phase,i:this.i,n:this.qs.length,cat:q.cat,q:q.q,opts:q.opts,author:q.author,t0:this.t0,deadline:this.deadline,answered:Object.keys(this.picks),rev:this.phase==='reveal'||this.phase==='final'?this.rev:null,scores:this.scores,rank:this.rank||null,
      mode:this.mode,alive:this.alive,out:this.out,over:this.over(),repeat:this.repeat,dalga:!!this.dalga,p18:!!this.p18}}
  privFor(pid){const pk=this.picks[pid],db=this.dbl[pid];return{pick:pk&&!pk.pas?pk.o:null,pas:!!(pk&&pk.pas),hide:this.hide[pid]||[],jok:this.jok[pid]||null,dbl:db?(db.w==null?-1:db.w):null}}
}


const ayar={key:'bq',sunucu:true,maxPlayers:16,minPlayers:1,
  defaults:{mode:'klasik',count:10,time:20,cats:ALLC.filter(c=>c!=='cocuk'),level:'mix',auto:true,dalga:false,p18:false},
  sanitize(s,old){const o={...old};if([5,10,15,20].includes(+s.count))o.count=+s.count;if([10,20,30].includes(+s.time))o.time=+s.time;if(Array.isArray(s.cats)){const c=s.cats.filter(x=>Q_CATS[x]);if(c.length)o.cats=c}if(['mix','easy'].includes(s.level))o.level=s.level;if(typeof s.auto==='boolean')o.auto=s.auto;if(['klasik','turnuva'].includes(s.mode))o.mode=s.mode;if(typeof s.dalga==='boolean')o.dalga=s.dalga;if(typeof s.p18==='boolean')o.p18=s.p18;return o}};
return {Engine,ayar,hq,AY,JOK,ALLC};
}
if(typeof module==='object'&&module.exports)module.exports=(Oda)=>motor(Oda,require('./sorular.js'));
else (kok.MOTOR=kok.MOTOR||{}).bq=(Oda)=>motor(Oda,{QS:kok.QS,Q_CATS:kok.Q_CATS});
})(typeof self!=='undefined'?self:this);
