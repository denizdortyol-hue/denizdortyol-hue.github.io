/* Türkiye Emlak · oyun motoru (kurallar + bilgisayar oyuncusu)
   Tarayıcıda oda sahibinin cihazında çalışır; node ile de test edilebilir.
   Klasik emlak ticareti oyununun resmi kuralları: alım, açık artırma, kira, eşit inşa, ev/otel stoğu,
   ipotek (%10 faiz), hapis, Şans/Hazine kartları, vergi, oyuncular arası takas, iflas. */
(function(root){
'use strict';
const SALARY=200,START=1500,JAILFINE=50,HOUSES=32,HOTELS=12;
const GR={
  brown:{n:'Kahverengi',c:'#8b5a3c',h:50},lblue:{n:'Açık mavi',c:'#86cde8',h:50},pink:{n:'Pembe',c:'#cf5c9c',h:100},orange:{n:'Turuncu',c:'#ee8a2e',h:100},
  red:{n:'Kırmızı',c:'#d33b3b',h:150},yellow:{n:'Sarı',c:'#eec62b',h:150},green:{n:'Yeşil',c:'#2f9658',h:200},dblue:{n:'Lacivert',c:'#2b4b9e',h:200}};
const SQ=[
  {t:'go',n:'Başlangıç'},
  {t:'prop',n:'Kars',g:'brown',p:60,r:[2,10,30,90,160,250]},
  {t:'hz',n:'Hazine'},
  {t:'prop',n:'Erzurum',g:'brown',p:60,r:[4,20,60,180,320,450]},
  {t:'tax',n:'Gelir Vergisi',a:200},
  {t:'rail',n:'Otogar',p:200},
  {t:'prop',n:'Rize',g:'lblue',p:100,r:[6,30,90,270,400,550]},
  {t:'sans',n:'Şans'},
  {t:'prop',n:'Trabzon',g:'lblue',p:100,r:[6,30,90,270,400,550]},
  {t:'prop',n:'Samsun',g:'lblue',p:120,r:[8,40,100,300,450,600]},
  {t:'jail',n:'Hapis'},
  {t:'prop',n:'Eskişehir',g:'pink',p:140,r:[10,50,150,450,625,750]},
  {t:'util',n:'Elektrik İdaresi',p:150},
  {t:'prop',n:'Kayseri',g:'pink',p:140,r:[10,50,150,450,625,750]},
  {t:'prop',n:'Konya',g:'pink',p:160,r:[12,60,180,500,700,900]},
  {t:'rail',n:'Tren Garı',p:200},
  {t:'prop',n:'Mardin',g:'orange',p:180,r:[14,70,200,550,750,950]},
  {t:'hz',n:'Hazine'},
  {t:'prop',n:'Şanlıurfa',g:'orange',p:180,r:[14,70,200,550,750,950]},
  {t:'prop',n:'Gaziantep',g:'orange',p:200,r:[16,80,220,600,800,1000]},
  {t:'park',n:'Ücretsiz Otopark'},
  {t:'prop',n:'Hatay',g:'red',p:220,r:[18,90,250,700,875,1050]},
  {t:'sans',n:'Şans'},
  {t:'prop',n:'Mersin',g:'red',p:220,r:[18,90,250,700,875,1050]},
  {t:'prop',n:'Adana',g:'red',p:240,r:[20,100,300,750,925,1100]},
  {t:'rail',n:'Liman',p:200},
  {t:'prop',n:'Edirne',g:'yellow',p:260,r:[22,110,330,800,975,1150]},
  {t:'prop',n:'Kocaeli',g:'yellow',p:260,r:[22,110,330,800,975,1150]},
  {t:'util',n:'Su İdaresi',p:150},
  {t:'prop',n:'Bursa',g:'yellow',p:280,r:[24,120,360,850,1025,1200]},
  {t:'gojail',n:'Hapse Gir'},
  {t:'prop',n:'Muğla',g:'green',p:300,r:[26,130,390,900,1100,1275]},
  {t:'prop',n:'Antalya',g:'green',p:300,r:[26,130,390,900,1100,1275]},
  {t:'hz',n:'Hazine'},
  {t:'prop',n:'İzmir',g:'green',p:320,r:[28,150,450,1000,1200,1400]},
  {t:'rail',n:'Havalimanı',p:200},
  {t:'sans',n:'Şans'},
  {t:'prop',n:'Ankara',g:'dblue',p:350,r:[35,175,500,1100,1300,1500]},
  {t:'tax',n:'Lüks Vergisi',a:100},
  {t:'prop',n:'İstanbul',g:'dblue',p:400,r:[50,200,600,1400,1700,2000]},
];
const RAILS=[5,15,25,35],UTILS=[12,28];
const GSQ={};SQ.forEach((s,i)=>{if(s.g)(GSQ[s.g]=GSQ[s.g]||[]).push(i)});
const owns=i=>SQ[i]&&(SQ[i].t==='prop'||SQ[i].t==='rail'||SQ[i].t==='util');
const SANS=[
  {k:'goto',to:0,m:'Başlangıç noktasına ilerle ve maaşını al.'},
  {k:'goto',to:24,m:'Adana\'ya ilerle. Başlangıçtan geçersen maaşını al.'},
  {k:'goto',to:11,m:'Eskişehir\'e ilerle. Başlangıçtan geçersen maaşını al.'},
  {k:'goto',to:5,m:'Otogar\'a git. Başlangıçtan geçersen maaşını al.'},
  {k:'goto',to:39,m:'İstanbul\'a ilerle.'},
  {k:'nearU',m:'En yakın idareye ilerle. Sahibi varsa zarları at, gelen sayının 10 katını öde.'},
  {k:'nearR',m:'En yakın ulaşım noktasına (otogar, gar, liman, havalimanı) ilerle. Sahibi varsa kiranın iki katını öde.'},
  {k:'nearR',m:'En yakın ulaşım noktasına (otogar, gar, liman, havalimanı) ilerle. Sahibi varsa kiranın iki katını öde.'},
  {k:'gain',a:50,m:'Bankadan kâr payı geldi: ₺50 al.'},
  {k:'jailfree',m:'Hapisten çıkış kartı! İstediğin zaman kullanabilir ya da takasla satabilirsin.'},
  {k:'back',n:3,m:'3 kare geri git.'},
  {k:'jail',m:'Doğruca hapse gir. Başlangıçtan geçme, maaş alma.'},
  {k:'repair',h:25,o:100,m:'Binalarına genel bakım: ev başına ₺25, otel başına ₺100 öde.'},
  {k:'pay',a:15,m:'Köprüde hız cezası: ₺15 öde.'},
  {k:'payEach',a:50,m:'Site yöneticisi seçildin. Her oyuncuya ₺50 öde.'},
  {k:'gain',a:150,m:'Konut kredinin vadesi doldu: ₺150 al.'}];
const HAZ=[
  {k:'goto',to:0,m:'Başlangıç noktasına ilerle ve maaşını al.'},
  {k:'gain',a:200,m:'Banka senin lehine hata yaptı: ₺200 al.'},
  {k:'pay',a:50,m:'Doktor ücreti: ₺50 öde.'},
  {k:'gain',a:50,m:'Hisse satışından ₺50 kazandın.'},
  {k:'jailfree',m:'Hapisten çıkış kartı! İstediğin zaman kullanabilir ya da takasla satabilirsin.'},
  {k:'jail',m:'Doğruca hapse gir. Başlangıçtan geçme, maaş alma.'},
  {k:'gain',a:100,m:'Tatil birikiminin vadesi doldu: ₺100 al.'},
  {k:'gain',a:20,m:'Vergi iadesi: ₺20 al.'},
  {k:'collectEach',a:10,m:'Doğum günün kutlu olsun! Her oyuncudan ₺10 al.'},
  {k:'gain',a:100,m:'Hayat sigortanın vadesi doldu: ₺100 al.'},
  {k:'pay',a:100,m:'Hastane masrafı: ₺100 öde.'},
  {k:'pay',a:50,m:'Okul taksiti: ₺50 öde.'},
  {k:'gain',a:25,m:'Danışmanlık ücreti: ₺25 al.'},
  {k:'repair',h:40,o:115,m:'Mahallede yol çalışması: ev başına ₺40, otel başına ₺115 öde.'},
  {k:'gain',a:10,m:'Güzellik yarışmasında ikinci oldun: ₺10 al.'},
  {k:'gain',a:100,m:'Mirastan ₺100 kaldı.'}];
const DECKN={sans:'Şans',hz:'Hazine'};
const TL=n=>'₺'+String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
function die(){try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%6+1}catch(e){return Math.floor(Math.random()*6)+1}}
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const sum=a=>a.reduce((x,y)=>x+y,0);

/* ---- durum üzerinde çalışan yardımcılar (arayüz de kullanır; st: own, hs, mort, houses, hotels, pl) ---- */
const H={
  full(st,pid,g){return GSQ[g].every(i=>st.own[i]===pid)},
  gBuilt(st,g){return GSQ[g].some(i=>(st.hs[i]||0)>0)},
  mortCost(i){return Math.ceil(SQ[i].p/2*1.1)},
  mortFee(i){return Math.ceil(SQ[i].p/2*0.1)},
  bval(i,hs){const h=GR[SQ[i].g].h;return(hs===5?5:hs)*h},
  canBuild(st,pid,i){const s=SQ[i];if(!s||s.t!=='prop'||st.own[i]!==pid)return'Senin değil';if(!H.full(st,pid,s.g))return'Önce renk grubunun hepsine sahip olmalısın';
    const G=GSQ[s.g];if(G.some(j=>st.mort[j]))return'Gruptaki ipotekli arsayı önce kurtar';const hs=st.hs[i]||0;if(hs>=5)return'Otel var, daha fazla inşa edilemez';
    if(hs>Math.min(...G.map(j=>st.hs[j]||0)))return'Eşit inşa kuralı: önce gruptaki diğer arsalara ev dik';
    if(hs===4){if(st.hotels<1)return'Bankada otel kalmadı'}else if(st.houses<1)return'Bankada ev kalmadı';
    if(st.pl[pid].cash<GR[s.g].h)return'Paran yetmiyor';return null},
  canSell(st,pid,i){const s=SQ[i];if(!s||s.t!=='prop'||st.own[i]!==pid)return'Senin değil';const hs=st.hs[i]||0;if(!hs)return'Bina yok';
    const G=GSQ[s.g];if(hs<Math.max(...G.map(j=>st.hs[j]||0)))return'Eşit satış kuralı: önce en çok binası olan arsadan sat';
    if(hs===5&&st.houses<4)return'Oteli bozmak için bankada 4 ev yok; grubun tüm binalarını birlikte sat';return null},
  canMort(st,pid,i){if(!owns(i)||st.own[i]!==pid)return'Senin değil';if(st.mort[i])return'Zaten ipotekli';if(SQ[i].g&&H.gBuilt(st,SQ[i].g))return'Önce bu gruptaki binaları sat';return null},
  canUnmort(st,pid,i){if(!owns(i)||st.own[i]!==pid)return'Senin değil';if(!st.mort[i])return'İpotekli değil';if(st.pl[pid].cash<H.mortCost(i))return'Paran yetmiyor';return null},
  rentShown(st,i,diceSum){const s=SQ[i],o=st.own[i];if(o==null||st.mort[i])return 0;
    if(s.t==='prop'){const hs=st.hs[i]||0;return hs?s.r[hs]:s.r[0]*(H.full(st,o,s.g)?2:1)}
    if(s.t==='rail'){const n=RAILS.filter(j=>st.own[j]===o).length;return 25*Math.pow(2,n-1)}
    if(s.t==='util'){const n=UTILS.filter(j=>st.own[j]===o).length;return(n===2?10:4)*(diceSum||0)}return 0},
  worth(st,pid){const p=st.pl[pid];if(!p||p.out)return 0;let w=p.cash;for(const k in st.own)if(st.own[k]===pid){const i=+k;w+=st.mort[i]?SQ[i].p/2:SQ[i].p;if(st.hs[i])w+=H.bval(i,st.hs[i])}return w},
  maxRaise(st,pid){const p=st.pl[pid];let w=p.cash;for(const k in st.own)if(st.own[k]===pid){const i=+k;if(!st.mort[i])w+=SQ[i].p/2;if(st.hs[i])w+=H.bval(i,st.hs[i])/2}return w},
  mine(st,pid){return Object.keys(st.own).map(Number).filter(i=>st.own[i]===pid).sort((a,b)=>a-b)}
};

class Motor{
  constructor(api,saved){this.api=api;this.reset();if(saved)Object.assign(this,saved)}
  reset(){Object.assign(this,{on:false,order:[],pl:{},own:{},hs:{},mort:{},houses:HOUSES,hotels:HOTELS,turn:0,phase:'roll',again:false,dice:null,pendBuy:null,
    debts:[],mq:[],aq:[],auc:null,trades:[],tid:0,decks:{sans:[],hz:[]},log:[],lid:0,ev:null,evId:0,done:false,rank:null,endAt:0,timeUp:false,set:{},outOrder:[],
    botAt:0,off:{},bm:{},turnNo:0,card:null})}
  save(){const{api,...r}=this;return JSON.parse(JSON.stringify(r))}
  now(){return this.api.now?this.api.now():Date.now()}
  nick(pid){const p=this.api.P(pid);return p?p.nick:'?'}
  isBot(pid){const p=this.api.P(pid);return!p||p.bot}
  say(t){this.log.push({id:++this.lid,t});if(this.log.length>60)this.log.shift()}
  fx(o){this.ev=Object.assign({id:++this.evId},o)}
  cur(){return this.order[this.turn]}
  alive(){return this.order.filter(p=>!this.pl[p].out)}
  blocked(){return this.debts.length>0||this.mq.length>0||!!this.auc||this.aq.length>0}
  arm(d){this.botAt=this.now()+(d==null?900:d)}

  start(pids,s){this.reset();this.on=true;this.set={dsal:!!s.dsal,tl:+s.tl||0};this.order=shuf(pids.slice());
    this.order.forEach((p,i)=>this.pl[p]={cash:START,pos:0,jail:0,jfc:[],out:false,dbl:0,col:i});
    this.decks.sans=shuf(SANS.map((_,i)=>i));this.decks.hz=shuf(HAZ.map((_,i)=>i));
    if(this.set.tl)this.endAt=this.now()+this.set.tl*60000;
    this.say(`Oyun başladı! Herkes ${TL(START)} ile başlıyor. İlk sıra: ${this.nick(this.cur())}.`);this.startTurn()}
  startTurn(){this.phase='roll';this.again=false;this.pendBuy=null;this.pl[this.cur()].dbl=0;this.turnNo++;this.arm()}
  nextTurn(){if(this.done)return;if(this.timeUp)return this.finish('Süre doldu');
    if(this.alive().length<=1)return this.finish();
    let g=0;do{this.turn=(this.turn+1)%this.order.length}while(this.pl[this.cur()].out&&g++<20);this.startTurn()}

  /* ---- para ---- */
  pay(from,to,amt,why){amt=Math.round(amt);if(amt<=0)return;
    if(from==null){this.pl[to].cash+=amt;return}
    const p=this.pl[from];if(p.cash>=amt){p.cash-=amt;if(to!=null)this.pl[to].cash+=amt;this.say(`${this.nick(from)} ${to!=null?this.nick(to)+' adlı oyuncuya ':'bankaya '}${TL(amt)} ödedi${why?' ('+why+')':''}.`)}
    else{this.debts.push({from,to:to==null?null:to,amt,why:why||''});this.say(`${this.nick(from)} ${TL(amt)} borcu ödeyemiyor${why?' ('+why+')':''}. Para bulması gerekiyor.`)}}
  salary(pid,exact){const a=SALARY*(exact&&this.set.dsal?2:1);this.pl[pid].cash+=a;this.say(`${this.nick(pid)} Başlangıç'${exact?'a geldi':'tan geçti'}: ${TL(a)} maaş${exact&&this.set.dsal?' (tam üstüne geldiği için çift)':''}.`)}

  /* ---- hareket ---- */
  roll(pid){if(pid!==this.cur()||this.blocked()||this.done)return false;if(!(this.phase==='roll'||(this.phase==='end'&&this.again)))return false;
    const d=[die(),die()],dbl=d[0]===d[1],n=d[0]+d[1],p=this.pl[pid];this.dice=d;this.fx({t:'dice',d,pid});this.again=false;this.phase='move';
    if(p.jail>0){
      if(dbl){p.jail=0;this.say(`${this.nick(pid)} ${d[0]}-${d[1]} çift attı ve hapisten çıktı!`);this.move(pid,n)}
      else if(p.jail>=3){p.jail=0;this.say(`${this.nick(pid)} üçüncü denemede de çift atamadı (${d[0]}-${d[1]}). ${TL(JAILFINE)} ödeyip çıkıyor.`);this.pay(pid,null,JAILFINE,'hapis cezası');this.move(pid,n)}
      else{p.jail++;this.say(`${this.nick(pid)} ${d[0]}-${d[1]} attı, çift gelmedi. Hapiste kalıyor.`)}}
    else{
      if(dbl){p.dbl++;if(p.dbl>=3){this.say(`${this.nick(pid)} üst üste 3 kez çift attı! Doğruca hapse.`);this.toJail(pid);this.phase='end';this.arm();return true}}
      this.say(`${this.nick(pid)} ${d[0]}-${d[1]} attı${dbl?' (çift!)':''}.`);this.again=dbl;this.move(pid,n)}
    if(this.phase==='move')this.phase='end';if(p.jail>0||p.out)this.again=false;this.arm();return true}
  move(pid,n){const p=this.pl[pid];let np=p.pos+n;if(np>=40){np-=40;this.salary(pid,np===0)}p.pos=np;this.land(pid)}
  moveTo(pid,to,opt){const p=this.pl[pid];if(to<p.pos)this.salary(pid,to===0);p.pos=to;this.land(pid,opt)}
  toJail(pid){const p=this.pl[pid];p.pos=10;p.jail=1;p.dbl=0;if(pid===this.cur())this.again=false;this.fx({t:'jail',pid})}
  land(pid,opt){opt=opt||{};const p=this.pl[pid],i=p.pos,s=SQ[i];this.fx({t:'land',pid,i,d:this.dice});
    if(owns(i)){const o=this.own[i];
      if(o==null){if(pid===this.cur()){this.phase='buy';this.pendBuy=i}this.say(`${this.nick(pid)} ${s.n} karesine geldi. Sahibi yok: ${TL(s.p)}.`)}
      else if(o===pid)this.say(`${this.nick(pid)} kendi mülkü ${s.n} karesinde.`);
      else if(this.mort[i])this.say(`${this.nick(pid)} ${s.n} karesine geldi. İpotekli olduğu için kira yok.`);
      else{let r;
        if(s.t==='util'&&opt.util10){const d=[die(),die()];r=10*(d[0]+d[1]);this.say(`${this.nick(pid)} idare için zar attı: ${d[0]}-${d[1]}.`);this.fx({t:'dice',d,pid,x:1})}
        else{r=H.rentShown(this,i,this.dice?this.dice[0]+this.dice[1]:7);if(opt.mult)r*=opt.mult}
        this.pay(pid,o,r,s.n+' kirası')}}
    else if(s.t==='tax')this.pay(pid,null,s.a,s.n);
    else if(s.t==='sans'||s.t==='hz')this.draw(pid,s.t);
    else if(s.t==='gojail'){this.say(`${this.nick(pid)} Hapse Gir karesine geldi!`);this.toJail(pid)}
    else if(s.t==='park')this.say(`${this.nick(pid)} Ücretsiz Otopark'ta dinleniyor.`);
    else if(s.t==='jail')this.say(`${this.nick(pid)} hapishaneyi ziyaret ediyor.`)}
  draw(pid,deck){const D=this.decks[deck];const idx=D.shift(),c=(deck==='sans'?SANS:HAZ)[idx];if(c.k==='jailfree')this.pl[pid].jfc.push({d:deck,i:idx});else D.push(idx);
    this.card={id:this.evId+1,deck,m:c.m,pid};this.fx({t:'card',deck,m:c.m,pid});this.say(`${this.nick(pid)} ${DECKN[deck]} kartı çekti: “${c.m}”`);
    const p=this.pl[pid];
    switch(c.k){
      case'goto':this.moveTo(pid,c.to);break;
      case'nearR':{const to=RAILS.find(r=>r>p.pos);this.moveTo(pid,to==null?RAILS[0]:to,{mult:2});break}
      case'nearU':{const to=UTILS.find(r=>r>p.pos);this.moveTo(pid,to==null?UTILS[0]:to,{util10:true});break}
      case'gain':p.cash+=c.a;break;
      case'pay':this.pay(pid,null,c.a,DECKN[deck]+' kartı');break;
      case'back':p.pos=(p.pos-3+40)%40;this.land(pid);break;
      case'jail':this.toJail(pid);break;
      case'repair':{let h=0,o=0;for(const k in this.own)if(this.own[k]===pid){const x=this.hs[k]||0;if(x===5)o++;else h+=x}const t=h*c.h+o*c.o;if(t>0)this.pay(pid,null,t,'bina bakımı');else this.say(`${this.nick(pid)} binası olmadığı için bir şey ödemedi.`);break}
      case'payEach':for(const o of this.alive())if(o!==pid)this.pay(pid,o,c.a,'site yöneticiliği');break;
      case'collectEach':for(const o of this.alive())if(o!==pid)this.pay(o,pid,c.a,'doğum günü hediyesi');break;
    }}

  /* ---- alım ve açık artırma ---- */
  buy(pid){if(pid!==this.cur()||this.phase!=='buy'||this.pendBuy==null)return false;const i=this.pendBuy,s=SQ[i],p=this.pl[pid];if(p.cash<s.p||this.own[i]!=null)return false;
    p.cash-=s.p;this.own[i]=pid;this.say(`${this.nick(pid)} ${s.n} aldı (${TL(s.p)}).`);this.fx({t:'buy',pid,i});this.pendBuy=null;this.phase='end';this.arm();return true}
  decline(pid){if(pid!==this.cur()||this.phase!=='buy'||this.pendBuy==null)return false;const i=this.pendBuy;this.pendBuy=null;this.phase='end';
    this.say(`${this.nick(pid)} ${SQ[i].n} almadı. Açık artırmaya çıkıyor!`);this.startAuc(i);return true}
  startAuc(i){this.auc={sq:i,bid:0,by:null,endAt:this.now()+15000,passed:[],n:0};this.fx({t:'auc',i});this.arm(1500)}
  bid(pid,amt){const a=this.auc;amt=Math.floor(+amt||0);if(!a||!this.pl[pid]||this.pl[pid].out||a.passed.includes(pid)||a.by===pid)return false;
    if(amt<=a.bid||amt<10||amt>this.pl[pid].cash)return false;a.bid=amt;a.by=pid;a.n++;a.endAt=Math.max(a.endAt,this.now()+8000);this.fx({t:'bid',pid,amt});
    if(this.aucDone())this.endAuc();return true}
  passAuc(pid){const a=this.auc;if(!a||!this.pl[pid]||this.pl[pid].out||a.passed.includes(pid)||a.by===pid)return false;a.passed.push(pid);if(this.aucDone())this.endAuc();return true}
  aucDone(){const a=this.auc;return this.alive().every(p=>p===a.by||a.passed.includes(p))}
  endAuc(){const a=this.auc;if(!a)return;this.auc=null;const s=SQ[a.sq];
    if(a.by&&!this.pl[a.by].out){this.own[a.sq]=a.by;this.say(`Açık artırma bitti: ${s.n} ${TL(a.bid)} karşılığında ${this.nick(a.by)} oyuncusunun.`);this.fx({t:'aucwin',pid:a.by,i:a.sq,amt:a.bid});
      if(this.pl[a.by].cash>=a.bid)this.pl[a.by].cash-=a.bid;else this.pay(a.by,null,a.bid,'açık artırma')}
    else this.say(`Açık artırmada kimse teklif vermedi. ${s.n} bankada kaldı.`);
    this.resume()}

  /* ---- inşa, satış, ipotek ---- */
  build(pid,i){if(this.done||H.canBuild(this,pid,i))return false;const g=SQ[i].g,c=GR[g].h,p=this.pl[pid];p.cash-=c;
    if(this.hs[i]===4){this.hs[i]=5;this.hotels--;this.houses+=4;this.say(`${this.nick(pid)} ${SQ[i].n} üzerine otel dikti (${TL(c)}).`)}
    else{this.hs[i]=(this.hs[i]||0)+1;this.houses--;this.say(`${this.nick(pid)} ${SQ[i].n} üzerine ${this.hs[i]}. evi dikti (${TL(c)}).`)}this.fx({t:'build',pid,i});return true}
  sell(pid,i){if(this.done||H.canSell(this,pid,i))return false;const g=SQ[i].g,r=GR[g].h/2,p=this.pl[pid];p.cash+=r;
    if(this.hs[i]===5){this.hs[i]=4;this.hotels++;this.houses-=4;this.say(`${this.nick(pid)} ${SQ[i].n} üzerindeki oteli bankaya sattı (${TL(r)}).`)}
    else{this.hs[i]--;this.houses++;this.say(`${this.nick(pid)} ${SQ[i].n} üzerindeki bir evi bankaya sattı (${TL(r)}).`)}this.resume();return true}
  sellAll(pid,g){if(this.done||!GR[g]||!H.full(this,pid,g)||!H.gBuilt(this,g))return false;let t=0;
    for(const i of GSQ[g]){const x=this.hs[i]||0;if(!x)continue;t+=H.bval(i,x)/2;if(x===5)this.hotels++;else this.houses+=x;this.hs[i]=0}
    this.pl[pid].cash+=t;this.say(`${this.nick(pid)} ${GR[g].n} grubundaki tüm binaları bankaya sattı (${TL(t)}).`);this.resume();return true}
  mortgage(pid,i){if(this.done||H.canMort(this,pid,i))return false;this.mort[i]=true;this.pl[pid].cash+=SQ[i].p/2;this.say(`${this.nick(pid)} ${SQ[i].n} ipotek etti (${TL(SQ[i].p/2)}).`);this.resume();return true}
  unmortgage(pid,i){if(this.done||H.canUnmort(this,pid,i))return false;const c=H.mortCost(i);this.pl[pid].cash-=c;this.mort[i]=false;this.say(`${this.nick(pid)} ${SQ[i].n} ipoteğini kaldırdı (${TL(c)}).`);return true}

  /* ---- hapis ---- */
  jailPay(pid){const p=this.pl[pid];if(pid!==this.cur()||this.phase!=='roll'||!p.jail||p.cash<JAILFINE||this.blocked())return false;p.cash-=JAILFINE;p.jail=0;this.say(`${this.nick(pid)} ${TL(JAILFINE)} ödeyip hapisten çıktı. Şimdi zar atacak.`);this.arm();return true}
  jailCard(pid){const p=this.pl[pid];if(pid!==this.cur()||this.phase!=='roll'||!p.jail||!p.jfc.length||this.blocked())return false;const c=p.jfc.pop();this.decks[c.d].push(c.i);p.jail=0;this.say(`${this.nick(pid)} hapisten çıkış kartını kullandı.`);this.arm();return true}
  end(pid){if(pid!==this.cur()||this.phase!=='end'||this.again||this.blocked()||this.done)return false;this.nextTurn();return true}

  /* ---- borç ve iflas ---- */
  payDebt(pid){const k=this.debts.findIndex(d=>d.from===pid);if(k<0)return false;const d=this.debts[k],p=this.pl[pid];if(p.cash<d.amt)return false;
    p.cash-=d.amt;if(d.to!=null&&this.pl[d.to]&&!this.pl[d.to].out)this.pl[d.to].cash+=d.amt;this.debts.splice(k,1);
    this.say(`${this.nick(pid)} borcunu ödedi: ${TL(d.amt)} ${d.to!=null?this.nick(d.to)+' adlı oyuncuya':'bankaya'}.`);this.resume();return true}
  bankrupt(pid){const d=this.debts.find(x=>x.from===pid);if(!d)return false;const need=sum(this.debts.filter(x=>x.from===pid).map(x=>x.amt));if(H.maxRaise(this,pid)>=need)return false;
    this.goBroke(pid,d.to!=null&&this.pl[d.to]&&!this.pl[d.to].out?d.to:null);return true}
  goBroke(pid,cred){const p=this.pl[pid];
    for(const k in this.own)if(this.own[k]===pid){const i=+k,x=this.hs[i]||0;if(x){p.cash+=H.bval(i,x)/2;if(x===5)this.hotels++;else this.houses+=x;this.hs[i]=0}}
    const mine=H.mine(this,pid);
    if(cred){const c=this.pl[cred];c.cash+=p.cash;for(const i of mine){this.own[i]=cred;if(this.mort[i])this.mq.push({pid:cred,sq:i})}c.jfc.push(...p.jfc);
      this.say(`${this.nick(pid)} iflas etti! Tüm parası ve mülkleri ${this.nick(cred)} oyuncusuna geçti.`)}
    else{for(const i of mine){delete this.own[i];this.mort[i]=false;this.aq.push(i)}for(const c of p.jfc)this.decks[c.d].push(c.i);
      this.say(`${this.nick(pid)} bankaya karşı iflas etti! Mülkleri sırayla açık artırmaya çıkacak.`)}
    p.cash=0;p.jfc=[];p.out=true;p.jail=0;this.outOrder.push(pid);this.fx({t:'broke',pid});
    this.debts=this.debts.filter(x=>x.from!==pid);this.debts.forEach(x=>{if(x.to===pid)x.to=null});
    this.mq=this.mq.filter(x=>x.pid!==pid);this.trades=this.trades.filter(t=>t.from!==pid&&t.to!==pid);
    if(this.auc){if(this.auc.by===pid){this.auc.by=null;this.auc.bid=0}if(this.aucDone())this.endAuc()}
    if(this.alive().length<=1){this.finish();return}this.resume()}
  resume(){if(this.done)return;this.mq=this.mq.filter(m=>this.own[m.sq]===m.pid&&this.mort[m.sq]);
    if(this.debts.length||this.mq.length||this.auc)return;
    if(this.aq.length){this.startAuc(this.aq.shift());return}
    if(this.pl[this.cur()].out){this.nextTurn();return}this.arm()}

  /* ---- ipotekli mülk devri: %10 faiz ya da hemen kurtarma ---- */
  mdec(pid,i,lift){const k=this.mq.findIndex(m=>m.pid===pid&&m.sq===i);if(k<0)return false;const p=this.pl[pid];
    if(lift){const c=H.mortCost(i);if(p.cash<c)return false;p.cash-=c;this.mort[i]=false;this.say(`${this.nick(pid)} devraldığı ${SQ[i].n} ipoteğini hemen kaldırdı (${TL(c)}).`)}
    else this.pay(pid,null,H.mortFee(i),SQ[i].n+' ipotek faizi');
    this.mq.splice(k,1);this.resume();return true}

  /* ---- takas ---- */
  cleanTrade(pid,d){const ints=a=>Array.isArray(a)?[...new Set(a.map(x=>Math.floor(+x)).filter(x=>owns(x)))].slice(0,28):[];const n=x=>Math.max(0,Math.floor(+x||0));
    return{from:pid,to:String(d.to||''),gc:n(d.gc),gp:ints(d.gp),gj:Math.min(2,n(d.gj)),rc:n(d.rc),rp:ints(d.rp),rj:Math.min(2,n(d.rj))}}
  tradeErr(t){const A=this.pl[t.from],B=this.pl[t.to];if(!A||!B||A.out||B.out||t.from===t.to)return'Geçersiz oyuncu';
    if(!t.gc&&!t.gp.length&&!t.gj&&!t.rc&&!t.rp.length&&!t.rj)return'Teklif boş';
    if(t.gp.some(i=>this.own[i]!==t.from))return'Teklif edilen mülk artık sende değil';if(t.rp.some(i=>this.own[i]!==t.to))return'İstenen mülk artık onda değil';
    const gs=[...t.gp,...t.rp].map(i=>SQ[i].g).filter(Boolean);if(gs.some(g=>H.gBuilt(this,g)))return'Binası olan renk grubundaki arsalar takas edilemez; önce binaları sat';
    if(t.gc>A.cash)return`${this.nick(t.from)} için para yetmiyor`;if(t.rc>B.cash)return`${this.nick(t.to)} için para yetmiyor`;
    if(t.gj>A.jfc.length||t.rj>B.jfc.length)return'Hapisten çıkış kartı yok';return null}
  propose(pid,d){if(this.done)return false;const t=this.cleanTrade(pid,d);const e=this.tradeErr(t);if(e)return e;
    this.trades=this.trades.filter(x=>x.from!==pid);t.id=++this.tid;t.at=this.now();this.trades.push(t);this.say(`${this.nick(pid)}, ${this.nick(t.to)} oyuncusuna takas teklif etti.`);this.fx({t:'trade',to:t.to,from:pid,id:t.id});this.arm(1800);return true}
  respond(pid,id,ok){const k=this.trades.findIndex(t=>t.id===id&&t.to===pid);if(k<0)return false;const t=this.trades[k];this.trades.splice(k,1);
    if(!ok){this.say(`${this.nick(pid)} takas teklifini reddetti.`);this.fx({t:'tradeno',to:t.from,id});return true}
    const e=this.tradeErr(t);if(e){this.say('Takas yapılamadı: '+e);return true}
    const A=this.pl[t.from],B=this.pl[t.to];A.cash+=t.rc-t.gc;B.cash+=t.gc-t.rc;
    for(const i of t.gp){this.own[i]=t.to;if(this.mort[i])this.mq.push({pid:t.to,sq:i})}
    for(const i of t.rp){this.own[i]=t.from;if(this.mort[i])this.mq.push({pid:t.from,sq:i})}
    for(let j=0;j<t.gj;j++)B.jfc.push(A.jfc.pop());for(let j=0;j<t.rj;j++)A.jfc.push(B.jfc.pop());
    this.say(`Takas tamam: ${this.nick(t.from)} ⇄ ${this.nick(t.to)}. ${this.tradeText(t)}`);this.fx({t:'tradeok',a:t.from,b:t.to});this.resume();return true}
  cancelTrade(pid,id){const k=this.trades.findIndex(t=>t.id===id&&t.from===pid);if(k<0)return false;this.trades.splice(k,1);return true}
  tradeText(t){const side=(c,p,j)=>[...p.map(i=>SQ[i].n),c?TL(c):'',j?j+' hapis kartı':''].filter(Boolean).join(', ')||'hiçbir şey';
    return`${this.nick(t.from)} verdi: ${side(t.gc,t.gp,t.gj)}; ${this.nick(t.to)} verdi: ${side(t.rc,t.rp,t.rj)}.`}

  finish(why){if(this.done)return;this.done=true;this.phase='over';this.auc=null;
    const al=this.alive().sort((a,b)=>H.worth(this,b)-H.worth(this,a));const out=this.outOrder.slice().reverse();
    this.rank=[...al,...out].map(pid=>{const P=this.api.P(pid)||{};return{pid,nick:P.nick||'?',bot:!!P.bot,score:this.pl[pid].out?0:Math.round(H.worth(this,pid))}});
    this.say(`${why?why+'. ':''}Oyun bitti! Kazanan: ${this.rank[0].nick}.`);this.api.end(this.rank)}

  /* ---- odadan gelen mesajlar ---- */
  onMsg(a,d,p,host,phase){if(phase!=='game'||!this.on||!p)return;const pid=p.pid,A=this.api;let ok=false;
    if(a==='endnow'&&host&&!this.done){this.finish('Oda sahibi oyunu bitirdi');A.publish();return}
    if(this.done||!this.pl[pid])return;
    const i=Math.floor(+d.sq);
    switch(a){
      case'roll':ok=this.roll(pid);break;case'buy':ok=this.buy(pid);break;case'decline':ok=this.decline(pid);break;
      case'bid':ok=this.bid(pid,d.amt);break;case'pass':ok=this.passAuc(pid);break;case'end':ok=this.end(pid);break;
      case'build':ok=this.build(pid,i);break;case'sell':ok=this.sell(pid,i);break;case'sellall':ok=this.sellAll(pid,String(d.g||''));break;
      case'mort':ok=this.mortgage(pid,i);break;case'unmort':ok=this.unmortgage(pid,i);break;
      case'jailpay':ok=this.jailPay(pid);break;case'jailcard':ok=this.jailCard(pid);break;
      case'paydebt':ok=this.payDebt(pid);break;case'bankrupt':ok=this.bankrupt(pid);break;
      case'mdec':ok=this.mdec(pid,i,!!d.lift);break;
      case'trade':{const r=this.propose(pid,d);ok=r===true;if(typeof r==='string'&&A.note)A.note(pid,{err:r});break}
      case'tresp':ok=this.respond(pid,+d.id,!!d.ok);break;case'tcancel':ok=this.cancelTrade(pid,+d.id);break;
    }
    if(ok)A.publish()}
  migrate(o,n){const sw=x=>x===o?n:x;this.order=this.order.map(sw);if(this.pl[o]){this.pl[n]=this.pl[o];delete this.pl[o]}
    for(const k in this.own)this.own[k]=sw(this.own[k]);this.debts.forEach(d=>{d.from=sw(d.from);d.to=sw(d.to)});this.mq.forEach(m=>m.pid=sw(m.pid));
    this.trades.forEach(t=>{t.from=sw(t.from);t.to=sw(t.to)});if(this.auc){this.auc.by=sw(this.auc.by);this.auc.passed=this.auc.passed.map(sw)}this.outOrder=this.outOrder.map(sw)}
  leave(pid){const P=this.api.P(pid);if(P&&!/🤖$/.test(P.nick))P.nick=P.nick.slice(0,12)+' 🤖'}
  offFor(pid,now){const P=this.api.P(pid);if(!P||P.bot)return 1e9;if(P.on){delete this.off[pid];return 0}this.off[pid]=this.off[pid]||now;return now-this.off[pid]}
  auto(pid,now){return this.isBot(pid)||this.offFor(pid,now)>20000}

  pub(){if(!this.on)return null;return{order:this.order,pl:this.pl,own:this.own,hs:this.hs,mort:this.mort,houses:this.houses,hotels:this.hotels,turn:this.cur(),phase:this.phase,again:this.again,
    dice:this.dice,pendBuy:this.pendBuy,debts:this.debts,mq:this.mq,auc:this.auc,aq:this.aq.length,trades:this.trades,log:this.log.slice(-30),ev:this.ev,card:this.card,done:this.done,rank:this.rank,
    endAt:this.endAt,timeUp:this.timeUp,set:this.set,turnNo:this.turnNo,outOrder:this.outOrder}}

  /* ================= bilgisayar oyuncusu ================= */
  tick(now){if(!this.on||this.done)return false;
    if(this.endAt&&!this.timeUp&&now>this.endAt){this.timeUp=true;this.say('Süre doldu! Bu tur bitince oyun sona erecek ve en zengin oyuncu kazanacak.');return true}
    if(this.auc&&now>this.auc.endAt){this.endAuc();return true}
    if(now<this.botAt)return false;
    for(const d of this.debts)if(this.auto(d.from,now)){this.botDebt(d.from);this.arm(700);return true}
    for(const m of this.mq)if(this.auto(m.pid,now)){const c=H.mortCost(m.sq);this.mdec(m.pid,m.sq,this.pl[m.pid].cash-c>400);this.arm(700);return true}
    if(this.auc){const a=this.auc;for(const pid of shuf(this.alive()))if(pid!==a.by&&!a.passed.includes(pid)&&this.auto(pid,now)){this.botBid(pid);this.arm(600+Math.random()*900);return true}return false}
    for(const t of this.trades)if(this.auto(t.to,now)&&now-(t.at||0)>1500){const ok=this.isBot(t.to)&&this.botEval(t.to,t)>=25;this.respond(t.to,t.id,ok);this.arm(800);return true}
    if(this.aq.length||this.debts.length||this.mq.length)return false;
    const pid=this.cur();if(this.auto(pid,now)){const did=this.botTurn(pid);this.arm(did==='slow'?1300:900);return!!did}
    return false}
  reserve(pid){/* rakiplerin evli arsalarına göre elde tutulacak para */let mx=0;for(const k in this.own){const o=this.own[k];if(o!==pid&&(this.hs[k]||0)>0)mx=Math.max(mx,H.rentShown(this,+k))}return Math.min(600,120+Math.round(mx*0.5))}
  value(pid,i){const s=SQ[i];let v=s.p;
    if(s.t==='prop'){const G=GSQ[s.g],mineN=G.filter(j=>this.own[j]===pid).length,others=[...new Set(G.filter(j=>this.own[j]!=null&&this.own[j]!==pid).map(j=>this.own[j]))];
      if(mineN===G.length-1&&!others.length)v*=2.1;else if(others.length===1&&G.filter(j=>this.own[j]===others[0]).length===G.length-1)v*=1.6;else if(mineN&&!others.length)v*=1.35;else if(mineN)v*=1.1}
    else if(s.t==='rail')v*=1.05+0.2*RAILS.filter(j=>this.own[j]===pid).length;else v*=0.85;return v}
  botBid(pid){const a=this.auc,s=SQ[a.sq],p=this.pl[pid];const mx=Math.min(this.value(pid,a.sq),p.cash-40);
    const inc=a.bid<100?10:a.bid<300?20:50;let b=a.bid?a.bid+inc:Math.max(10,Math.round(s.p*0.4/10)*10);
    if(b<=mx&&b<=p.cash)this.bid(pid,b);else this.passAuc(pid)}
  botTurn(pid){const p=this.pl[pid];
    if(this.phase==='buy'){const i=this.pendBuy,s=SQ[i];const v=this.value(pid,i);
      if(p.cash>=s.p&&(p.cash-s.p>=this.reserve(pid)*0.6||(v>s.p*1.3&&p.cash>=s.p)))this.buy(pid);else this.decline(pid);return'slow'}
    if(this.phase==='roll'){if(this.botManage(pid))return true;
      if(p.jail>0){const danger=this.reserve(pid)>250;if(!danger||this.turnNo<20){if(p.jfc.length){this.jailCard(pid);return true}if(p.cash>=JAILFINE+this.reserve(pid)){this.jailPay(pid);return true}}}
      this.roll(pid);return'slow'}
    if(this.phase==='end'){if(this.again){if(this.botManage(pid))return true;this.roll(pid);return'slow'}
      if(this.botManage(pid))return true;if(this.botPropose(pid))return'slow';this.end(pid);return true}
    return false}
  botManage(pid){const p=this.pl[pid],res=this.reserve(pid);
    /* önce tam setlerdeki ipotekleri kurtar */
    const mine=H.mine(this,pid);
    for(const i of mine)if(this.mort[i]&&SQ[i].g&&H.full(this,pid,SQ[i].g)&&p.cash-H.mortCost(i)>=res){this.unmortgage(pid,i);return true}
    /* inşa: en kârlı gruptan başlayarak eşit dik */
    const gs=Object.keys(GR).filter(g=>H.full(this,pid,g)).sort((a,b)=>GR[b].h-GR[a].h||(GSQ[b][0]-GSQ[a][0]));
    for(const g of gs){const G=GSQ[g].slice().sort((a,b)=>(this.hs[a]||0)-(this.hs[b]||0)||b-a);for(const i of G){if(!H.canBuild(this,pid,i)&&p.cash-GR[g].h>=res){this.build(pid,i);return true}}}
    for(const i of mine)if(this.mort[i]&&p.cash-H.mortCost(i)>=res+300){this.unmortgage(pid,i);return true}
    return false}
  botDebt(pid){const need=sum(this.debts.filter(x=>x.from===pid).map(x=>x.amt)),p=this.pl[pid];const d=this.debts.find(x=>x.from===pid);
    if(p.cash>=d.amt){this.payDebt(pid);return}
    if(H.maxRaise(this,pid)<need){this.bankrupt(pid);return}
    const mine=H.mine(this,pid),free=i=>!this.mort[i]&&!(SQ[i].g&&H.gBuilt(this,SQ[i].g));
    const inFull=i=>SQ[i].g&&H.full(this,pid,SQ[i].g);
    let c=mine.filter(i=>free(i)&&!inFull(i)).sort((a,b)=>SQ[a].p-SQ[b].p);if(c.length){this.mortgage(pid,c[0]);return}
    const built=Object.keys(GR).filter(g=>H.full(this,pid,g)&&H.gBuilt(this,g));
    if(built.length){const g=built.sort((a,b)=>GR[a].h-GR[b].h)[0];const i=GSQ[g].slice().sort((a,b)=>(this.hs[b]||0)-(this.hs[a]||0))[0];if(!this.sell(pid,i))this.sellAll(pid,g);return}
    c=mine.filter(free).sort((a,b)=>SQ[a].p-SQ[b].p);if(c.length){this.mortgage(pid,c[0]);return}
    this.bankrupt(pid)}
  /* takası alıcının gözünden puanla */
  botEval(me,t){const giver=t.from===me?t.to:t.from;const getP=t.to===me?t.gp:t.rp,giveP=t.to===me?t.rp:t.gp,getC=t.to===me?t.gc:t.rc,giveC=t.to===me?t.rc:t.gc,getJ=t.to===me?t.gj:t.rj,giveJ=t.to===me?t.rj:t.gj;
    if(this.pl[me].cash-giveC<0)return-1e9;
    const after=Object.assign({},this.own);getP.forEach(i=>after[i]=me);giveP.forEach(i=>after[i]=giver);
    const st={own:after},fullIn=(o,pid,g)=>GSQ[g].every(i=>o[i]===pid);
    const pv=i=>SQ[i].p*(this.mort[i]?0.5:1)-(this.mort[i]?H.mortFee(i):0);
    let sc=sum(getP.map(pv))-sum(giveP.map(pv))+getC-giveC+40*(getJ-giveJ);
    for(const g of Object.keys(GR)){const mv=sum(GSQ[g].map(i=>SQ[i].p))*1.2;
      sc+=((fullIn(after,me,g)?1:0)-(fullIn(this.own,me,g)?1:0))*mv;sc-=((fullIn(after,giver,g)?1:0)-(fullIn(this.own,giver,g)?1:0))*mv*0.8}
    const rr=o=>RAILS.filter(i=>o[i]===me).length;sc+=(rr(after)-rr(this.own))*30;
    if(this.pl[me].cash-giveC<80&&giveC>0)sc-=100;return sc}
  botPropose(pid){const bm=this.bm[pid]=this.bm[pid]||{last:0,tries:{}};if(this.turnNo-bm.last<4||Math.random()<0.4)return false;
    const p=this.pl[pid];
    for(const g of Object.keys(GR)){const G=GSQ[g],mine=G.filter(i=>this.own[i]===pid);if(!mine.length||mine.length<G.length-1)continue;
      const miss=G.filter(i=>this.own[i]!==pid);if(miss.length!==1)continue;const i=miss[0],o=this.own[i];if(o==null||this.pl[o].out||this.mort[i]||H.gBuilt(this,g))continue;
      const key=o+':'+i,tr=bm.tries[key]||0;if(tr>=3)continue;
      /* karşı tarafa işine yarayacak bir mülk varsa takasla, yoksa para teklif et */
      const theirs=H.mine(this,o);let swap=null;
      for(const j of H.mine(this,pid)){if(G.includes(j)||this.mort[j]||(SQ[j].g&&H.gBuilt(this,SQ[j].g)))continue;const gj=SQ[j].g;if(!gj)continue;
        const GJ=GSQ[gj];if(GJ.filter(x=>this.own[x]===o).length===GJ.length-1){swap=j;break}}
      /* karşı tarafın kabul edeceği en düşük parayı hesapla, üstüne her denemede biraz ekle */
      const need=x=>Math.max(0,Math.ceil((30-this.botEval(o,this.cleanTrade(pid,x)))/10)*10)+tr*40;
      let t;if(swap!=null){t={to:o,gp:[swap],gc:0,rp:[i]};t.gc=need(t);if(t.gc>p.cash-100)continue}
      else{t={to:o,gc:0,rp:[i]};t.gc=Math.max(Math.round(SQ[i].p*1.5/10)*10,need(t));if(p.cash-t.gc<this.reserve(pid))continue}
      const ct=this.cleanTrade(pid,t);if(this.tradeErr(ct))continue;if(this.botEval(pid,ct)<0)continue;
      bm.tries[key]=tr+1;bm.last=this.turnNo;this.propose(pid,t);return true}
    return false}
}

/* oda ayarları: sayfa da oyun sunucusu da bunları kullanır */
const ayar={key:'emlak',sunucu:true,maxPlayers:6,minPlayers:2,bots:true,noLateJoin:true,defaults:{dsal:false,tl:0},
  canStart:S=>S.players.length<2?'En az 2 oyuncu gerekiyor. Bilgisayar oyuncusu ekleyebilirsin.':null,
  sanitize(s,o){const r={...o};if([0,30,60,90].includes(+s.tl))r.tl=+s.tl;if(typeof s.dsal==='boolean')r.dsal=s.dsal;return r}};
const API={Motor,SQ,GR,GSQ,RAILS,UTILS,SANS,HAZ,H,TL,owns,SALARY,START,JAILFINE,HOUSES,HOTELS,ayar};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Emlak=API;
})(typeof window!=='undefined'?window:globalThis);
