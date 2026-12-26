/* ÖteKavli Kapışması · oda motoru — aynı dosya hem tarayıcıda hem oyun sunucusunda çalışır.
   Sunucuda dövüşün kendisi de burada yürür (cekirdek verilir); yedek yolda dövüşü oda sahibinin ekranı hesaplar. */
(function(kok){
function motor(Oda,{CH,IDS,cekirdek}){
const rndChar=()=>IDS[Math.floor(Math.random()*IDS.length)];
const ADIM=1/60;
class Engine{
  constructor(api,saved){this.api=api;this.picks={};this.match=null;this.done=false;this.result=null;this.sim=null;if(saved)Object.assign(this,saved);
    if(cekirdek&&this.match&&!this.done)this.basla()}
  reset(){this.dur();this.match=null;this.done=false;this.result=null}
  save(){return{picks:this.picks,match:this.match,done:this.done,result:this.result}}
  start(pids,s){this.dur();const mode=s.mode||'1v1';const P=pids.map(id=>this.api.P(id)).filter(Boolean);
    let list=P.map(p=>({pid:p.pid,label:p.nick,bot:!!p.bot,id:(this.picks[p.pid]&&CH[this.picks[p.pid]])?this.picks[p.pid]:rndChar()}));
    const hedef=mode==='3v3'||mode==='ffa6'?6:4;if(mode!=='1v1'){let n=1;while(list.length<hedef)list.push({pid:'cpu'+(n),label:'Bilgisayar '+(n++),bot:true,id:rndChar()})}
    if(mode==='2v2'||mode==='3v3'){const hum=list.filter(x=>!x.bot),bots=list.filter(x=>x.bot);const A=[],B=[];hum.forEach((h,i)=>(i%2?B:A).push(h));bots.forEach(b=>(A.length<=B.length?A:B).push(b));
      A.forEach(x=>x.team=0);B.forEach(x=>x.team=1);list=[...A,...B]}
    else list.forEach((x,i)=>x.team=i);
    this.match={id:Date.now().toString(36),mode,slots:list};this.done=false;this.result=null;
    if(cekirdek)this.basla()}
  /* ---- sunucuda dövüş: saniyede 60 adım hesap, 30 görüntü ---- */
  basla(){this.dur();const M=this.match,sim=this.sim=cekirdek();
    sim.newMatch(M.slots.map(s=>({id:s.id,team:s.team,label:s.label,pid:s.pid,ctl:s.bot?'ai':'net'})),{mode:M.mode,diff:1,net:true,me:-1,onEnd:t=>this.bitti(M,t)});
    let son=Date.now(),art=0,dur=0;
    this.saat=setInterval(()=>{const n=Date.now();if(this.sim!==sim){return}
      if(!this.api.cevrimici()){son=n;return}
      art=Math.min(.2,art+(n-son)/1000);son=n;
      try{while(art>=ADIM){art-=ADIM;sim.update(ADIM)}this.api.hizli({id:M.id,s:sim.snapshot()})}catch(e){console.error('dövüş',e&&e.stack||e)}
      if(sim.game.over){if(!dur)dur=n;else if(n-dur>11000)this.dur()}},33)}
  dur(){clearInterval(this.saat);this.saat=null;this.sim=null}
  bitti(M,team){setTimeout(()=>{if(this.match!==M||this.done)return;this.done=true;this.result={champ:team};
    this.api.end(siralama(M,team))},9800)}
  tus(pid,d){const g=this.sim&&this.sim.game;if(!g||!d||!d.h)return;const c=d.c||{},R=g.remote[pid];if(!R){g.remote[pid]={h:d.h,c,at:Date.now(),seen:{}};return}
    /* sayfa yenilenince sayaçlar sıfırdan başlar */
    for(const k in R.seen)if((c[k]||0)<R.seen[k])R.seen[k]=c[k]||0;R.h=d.h;R.c=c;R.at=Date.now()}
  onMsg(a,d,p,host,phase){
    if(a==='pick'&&d&&CH[d.c]&&phase==='lobby'){this.picks[p.pid]=d.c;this.api.publish();return}
    if(a==='in'&&phase==='game'){if(cekirdek)this.tus(p.pid,d);else if(typeof window!=='undefined'&&window.netIn)window.netIn(p.pid,d);return}
    if(a==='done'&&host&&!cekirdek&&phase==='game'&&this.match&&!this.done&&d.id===this.match.id){this.done=true;this.result={champ:d.champ,names:d.names};this.api.end(d.rank||[]);return}}
  tick(){return false}
  pub(){return{picks:this.picks,match:this.match,done:this.done,result:this.result}}
  privFor(){return null}
  migrate(o,n){if(this.picks[o]){this.picks[n]=this.picks[o];delete this.picks[o]}if(this.match)this.match.slots.forEach(s=>{if(s.pid===o)s.pid=n});
    const g=this.sim&&this.sim.game;if(g)g.f.forEach(f=>{if(f.pid===o)f.pid=n})}
  leave(){}
}
const siralama=(M,team)=>M.slots.filter(s=>!String(s.pid).startsWith('cpu')).map(s=>({pid:s.pid,nick:s.label,bot:s.bot,score:s.team===team?1:0})).sort((a,b)=>b.score-a.score);
const MODES={'1v1':"1'e 1",'2v2':"2'ye 2",'ffa':'4 kişi, herkes tek','3v3':"3'e 3",'ffa6':'6 kişi, herkes tek'};
const ayar={key:'dovus',sunucu:true,maxPlayers:6,minPlayers:1,bots:true,noLateJoin:true,defaults:{mode:'1v1'},
  canStart:S=>{const n=S.players.length;const m=S.settings.mode||'1v1';if(m==='1v1'&&n!==2)return n<2?"1'e 1 için bir kişi daha gelmeli ya da bilgisayar ekle.":"1'e 1 için odada tam 2 kişi olmalı. Başka bir dövüş türü seç.";if((m==='2v2'||m==='ffa')&&n>4)return`Odada ${n} kişi var; bu tür en fazla 4 kişilik. 3'e 3 ya da 6 kişi tek'i seç.`;return null},
  sanitize(s,o){const r={...o};if(MODES[s.mode])r.mode=s.mode;return r}};
return{Engine,ayar,MODES,siralama};
}
if(typeof module==='object'&&module.exports)module.exports=motor;
else (kok.MOTOR=kok.MOTOR||{}).dovus=motor;
})(typeof self!=='undefined'?self:this);
