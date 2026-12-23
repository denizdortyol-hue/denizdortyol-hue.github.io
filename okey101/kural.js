/* 101 Okey kuralları: taşlar, per çözümleme, en iyi açılış (otomatik toplam), işleme, puanlama, bilgisayar oyuncusu ve oyun motoru.
   Klasik Okey'den (okey/kural.js) bağımsızdır; taş gösterimi aynıdır: 'R07a' = Kırmızı 7 (a/b iki kopya), 'J00a' = sahte okey. */
(function(){
const COLS=['R','Y','B','K'];
const CNAME={R:'Kırmızı',Y:'Sarı',B:'Mavi',K:'Siyah'};
const tc=id=>id[0],tn=id=>parseInt(id.slice(1,3),10),isFJ=id=>id[0]==='J';
const TILE_RE=/^([RYBK](0[1-9]|1[0-3])|J00)[ab]$/;
const OPEN_MIN=101,PAIR_MIN=5,PEN=101,NOT_OPEN=202;
function deck(){const d=[];for(const c of COLS)for(let n=1;n<=13;n++)for(const k of'ab')d.push(c+String(n).padStart(2,'0')+k);d.push('J00a','J00b');return d}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function okeyOf(g){const n=tn(g)===13?1:tn(g)+1;return{c:tc(g),n}}
/* gerçek okey (joker): göstergenin bir üstü, aynı renk */
function isWild(id,ok){return!!ok&&!isFJ(id)&&tc(id)===ok.c&&tn(id)===ok.n}
/* sahte okey, okeyin yerine geçtiği taşın kendisi gibi davranır */
function effVal(id,ok){return isFJ(id)?{c:ok.c,n:ok.n}:{c:tc(id),n:tn(id)}}
/* elde kalan taşın ceza değeri: okey 101, diğerleri üzerindeki sayı (sahte okey: okeyin sayısı) */
function tileVal(id,ok){return isWild(id,ok)?PEN:effVal(id,ok).n}
const posVal=p=>p===14?1:p;
function tname(id,ok){if(isWild(id,ok))return'Okey';const v=effVal(id,ok);return CNAME[v.c]+' '+v.n+(isFJ(id)?' (sahte okey)':'')}

/* ---------- per çözümleme ----------
   seri: aynı renk, art arda en az 3 taş. 1 yalnız başta olur (1-2-3); en büyük seri 11-12-13'te biter. 12-13-1 ve 13-1-2 olmaz.
   küt (grup): aynı sayı, farklı renk, 3 ya da 4 taş. Okey her taşın yerine geçer. Taşların sırası önemsizdir;
   en yüksek değeri veren yorum seçilir. */
function parseMeld(ids,ok){
  if(!Array.isArray(ids)||ids.length<3||ids.length>13||new Set(ids).size!==ids.length)return null;
  const W=ids.filter(t=>isWild(t,ok)),R=ids.filter(t=>!isWild(t,ok));if(!R.length)return null;
  const vs=R.map(t=>effVal(t,ok));let best=null;
  if(ids.length<=4&&vs.every(v=>v.n===vs[0].n)&&new Set(vs.map(v=>v.c)).size===vs.length){const n=vs[0].n;best={t:'set',n,tiles:[...R,...W],val:n*ids.length}}
  if(vs.every(v=>v.c===vs[0].c)){const c=vs[0].c,has1=vs.some(v=>v.n===1);
    for(const hi of [false]){const pos=vs.map(v=>v.n===1&&hi?14:v.n);if(new Set(pos).size!==pos.length)continue;
      let a=Math.min(...pos),b=Math.max(...pos);const gaps=b-a+1-pos.length;if(gaps>W.length)continue;let extra=W.length-gaps;
      while(extra>0){if(b<13)b++;else if(a>1)a--;else break;extra--}
      if(extra>0||(a===1&&b===14)||b-a+1>13)continue;
      const byPos={};R.forEach((t,i)=>byPos[pos[i]]=t);let wi=0;const tiles=[];let val=0;for(let p=a;p<=b;p++){tiles.push(byPos[p]||W[wi++]);val+=posVal(p)}
      if(!best||val>best.val)best={t:'run',c,a,b,tiles,val}}}
  return best}
/* çift: aynı renk ve sayıda iki taş; okey her taşla çift olur */
function parsePair(ids,ok){if(!Array.isArray(ids)||ids.length!==2||ids[0]===ids[1])return null;const[x,y]=ids;
  if(isWild(x,ok)||isWild(y,ok))return{t:'pair',tiles:[x,y],val:0};const a=effVal(x,ok),b=effVal(y,ok);return a.c===b.c&&a.n===b.n?{t:'pair',tiles:[x,y],val:0}:null}
function meldVal(m){if(m.t==='set')return m.n*m.tiles.length;if(m.t==='run'){let v=0;for(let p=m.a;p<=m.b;p++)v+=posVal(p);return v}return 0}

/* ---------- işleme ----------
   açmış oyuncu masadaki herhangi bir seriyi iki ucundan uzatabilir, 3'lü kütü 4'e tamamlayabilir.
   masadaki okeyin yerine geçtiği gerçek taşı koyan okeyi eline alır (k:'swap'). Çiftlere taş işlenmez. */
function islePlan(t,m,ok){if(!m)return null;const w=isWild(t,ok);
  /* çift: tek taş işlenmez; yalnız çiftteki okeyin yerine geçtiği gerçek taş konup okey alınabilir */
  if(m.t==='pair'){if(w)return null;const wi=m.tiles.map(x=>isWild(x,ok));if(wi[0]===wi[1])return null;const i=wi[0]?0:1,o=effVal(m.tiles[1-i],ok),v=effVal(t,ok);return o.c===v.c&&o.n===v.n?{k:'swap',i}:null}
  if(m.t==='set'){if(w)return m.tiles.length<4?{k:'add'}:null;const v=effVal(t,ok);if(v.n!==m.n)return null;
    if(m.tiles.some(x=>!isWild(x,ok)&&effVal(x,ok).c===v.c))return null;if(m.tiles.length<4)return{k:'add'};
    const wi=m.tiles.findIndex(x=>isWild(x,ok));return wi>=0?{k:'swap',i:wi}:null}
  const len=m.b-m.a+1;
  if(w){if(len>=13)return null;if(m.b<13)return{k:'R'};if(m.a>1)return{k:'L'};return null}
  const v=effVal(t,ok);if(v.c!==m.c)return null;
  for(let p=m.a;p<=m.b;p++){const x=m.tiles[p-m.a];if(isWild(x,ok)&&posVal(p)===v.n)return{k:'swap',i:p-m.a}}
  if(len>=13)return null;
  if(m.a>1&&v.n===m.a-1)return{k:'L'};
  if(m.b<13&&v.n===m.b+1)return{k:'R'};
  return null}
function applyIsle(m,t,plan){if(plan.k==='swap'){const old=m.tiles[plan.i];m.tiles[plan.i]=t;return old}
  if(m.t==='set'){m.tiles.push(t);return null}if(plan.k==='L'){m.a--;m.tiles.unshift(t)}else{m.b++;m.tiles.push(t)}return null}
/* işlek taş: masadaki bir pere eklenebilen (uzatan / tamamlayan) taş. Okeyin yerine konabilmesi işlek sayılmaz. */
function isIslek(t,table,ok){return(table||[]).some(m=>{const p=islePlan(t,m,ok);return p&&p.k!=='swap'})}

/* ---------- en iyi açılış ----------
   Eldeki taşlarla, birbirine karışmayan perlerin toplamını en büyük yapan dizilişi bulur (ezberli geri izleme).
   must: bu taş mutlaka perlerden birinde olmalı (yandan alınan taş). */
const NEG={v:-1e9,w:0,m:[]};
function bestOpen(hand,ok,must){
  const pool={},cnt=new Array(52).fill(0),wild=[];
  for(const t of hand){if(isWild(t,ok)){wild.push(t);continue}const v=effVal(t,ok),k=COLS.indexOf(v.c)*13+v.n-1;cnt[k]++;(pool[k]=pool[k]||[]).push(t)}
  const W0=wild.length;let mk=-2;if(must!=null&&hand.includes(must)){if(isWild(must,ok))mk=-1;else{const v=effVal(must,ok);mk=COLS.indexOf(v.c)*13+v.n-1}}
  const memo=new Map();const better=(a,b)=>a.v>b.v||(a.v===b.v&&a.w<b.w);
  function solve(i,W,md){while(i<52&&cnt[i]===0)i++;
    if(i===52){if(mk===-1&&W===W0)return NEG;if(mk>=0&&!md)return NEG;return{v:0,w:0,m:[]}}
    const key=i+'|'+W+'|'+(md?1:0)+'|'+cnt.slice(i).join('');const hit=memo.get(key);if(hit)return hit;
    const c=Math.floor(i/13),n=i%13+1;let best=NEG;
    const take=(r,val,wu,meld)=>{if(r.v<0&&r!==undefined&&r.v<=NEG.v)return;const x={v:r.v+val,w:r.w+wu,m:[meld,...r.m]};if(better(x,best))best=x};
    /* 1) bu taşı kullanma */
    if(!(i===mk&&!md&&cnt[i]===1)){cnt[i]--;const r=solve(i,W,md);cnt[i]++;if(better(r,best))best=r}
    const md1=md||i===mk;
    /* 2) küt: aynı sayı, farklı renkler */
    const others=[];for(let c2=0;c2<4;c2++){if(c2===c)continue;const k2=c2*13+n-1;if(cnt[k2]>0)others.push(k2)}
    for(let mask=0;mask<(1<<others.length);mask++){const S=others.filter((_,j)=>mask>>j&1);
      for(let w=0;w<=Math.min(W,2);w++){const size=1+S.length+w;if(size<3||size>4)continue;
        cnt[i]--;S.forEach(k=>cnt[k]--);const r=solve(i,W-w,md1||S.includes(mk));S.forEach(k=>cnt[k]++);cnt[i]++;
        if(r.v>NEG.v)take(r,n*size,w,{t:'set',keys:[i,...S,...Array(w).fill(-1)]})}}
    /* 3) seri: bu taş en küçük gerçek taş; yukarı doğru uzar (taş yoksa okey) */
    {const keys=[i],dec=[i];cnt[i]--;let wu=0,mdr=md1,val=n;
      for(let p=n+1;;p++){const L=p-n,b=p-1;
        if(L>=1){const maxLeft=b===13?Math.min(W-wu,n-1):0;
          for(let lw=0;lw<=maxLeft;lw++){if(L+lw<3)continue;if(L+lw>13)break;let lv=0;for(let q=n-lw;q<n;q++)lv+=q;
            const r=solve(i,W-wu-lw,mdr);if(r.v>NEG.v)take(r,val+lv,wu+lw,{t:'run',keys:[...Array(lw).fill(-1),...keys]})}}
        if(p>13)break;const q=c*13+p-1;
        if(cnt[q]>0){cnt[q]--;dec.push(q);keys.push(q);if(q===mk)mdr=true}else if(W-wu>0){wu++;keys.push(-1)}else break;val+=p}
      dec.forEach(k=>cnt[k]++)}
    memo.set(key,best);return best}
  const r=solve(0,W0,false);if(r.v<0)return{v:-1,w:0,melds:[],ok:false};
  /* anahtarları gerçek taşlara çevir; zorunlu taş ilk kullanılsın */
  const P={};for(const k in pool){P[k]=pool[k].slice();if(+k===mk){P[k].sort((a,b)=>(a===must?-1:0)-(b===must?-1:0))}}
  const WL=wild.slice();if(mk===-1)WL.sort((a,b)=>(a===must?-1:0)-(b===must?-1:0));
  const melds=r.m.map(m=>m.keys.map(k=>k===-1?WL.shift():P[k].shift()));
  return{v:r.v,w:r.w,melds,ok:true}}
function sumOf(groups,ok){return groups.reduce((s,g)=>{const m=parseMeld(g,ok);return s+(m?m.val:0)},0)}
/* açılış planı: en az 101 ve elde atmak için en az 1 taş kalsın */
function openPlanSeri(hand,ok,must,min){const need=min==null?OPEN_MIN:min;const b=bestOpen(hand,ok,must);if(!b.ok||b.v<need)return null;
  const used=b.melds.reduce((s,g)=>s+g.length,0);if(used<hand.length)return{groups:b.melds,v:b.v};
  const order=hand.filter(t=>t!==must).sort((x,y)=>tileVal(x,ok)-tileVal(y,ok));
  for(const t of order){const b2=bestOpen(hand.filter(x=>x!==t),ok,must);if(b2.ok&&b2.v>=need)return{groups:b2.melds,v:b2.v}}return null}
function bestPairs(hand,ok){const W=hand.filter(t=>isWild(t,ok)),g={};
  for(const t of hand){if(isWild(t,ok))continue;const v=effVal(t,ok),k=v.c+v.n;(g[k]=g[k]||[]).push(t)}
  const pairs=[],singles=[];for(const k in g){const a=g[k].slice();while(a.length>=2)pairs.push([a.pop(),a.pop()]);if(a.length)singles.push(a[0])}
  singles.sort((x,y)=>tileVal(y,ok)-tileVal(x,ok));const w=W.slice();while(w.length&&singles.length)pairs.push([singles.shift(),w.pop()]);
  if(w.length>=2)pairs.push([w.pop(),w.pop()]);return pairs}
function openPlanCift(hand,ok,must,min){let pairs=bestPairs(hand,ok);if(must&&!pairs.some(p=>p.includes(must)))return null;
  if(pairs.length*2>=hand.length){const i=pairs.findIndex(p=>!p.includes(must));if(i<0)return null;pairs=pairs.slice();pairs.splice(i,1)}
  return pairs.length>=(min==null?PAIR_MIN:min)?{groups:pairs}:null}
/* bilgisayar: taşın eldeki işe yararlığı */
function tileUse(id,hand,ok){if(isWild(id,ok))return 99;const v=effVal(id,ok);let s=0;
  for(const o of hand){if(o===id||isWild(o,ok))continue;const w=effVal(o,ok);
    if(w.n===v.n&&w.c!==v.c)s+=2;if(w.c===v.c){const d=Math.abs(w.n-v.n);if(d===1)s+=3;else if(d===2)s+=1}if(w.c===v.c&&w.n===v.n)s+=1}
  return s}

/* ========== oyun motoru (oda sahibinin tarayıcısında çalışır) ========== */
const MOVE_MS=40000,BOT_MS=750,OFF_MS=15000;
const okArr=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(x=>typeof x==='string'&&TILE_RE.test(x));
class Engine{
  constructor(api,saved){this.api=api;this.reset();if(saved)Object.assign(this,saved)}
  reset(){this.on=false;this.order=[];this.hands={};this.disc={};this.pile=[];this.gos=null;this.ok=null;this.turn=0;this.phase='draw';this.took=null;this.table=[];this.mid=0;
    this.opened={};this.openTurn={};this.pen={};this.turnNo=0;this.handNo=0;this.nHands=5;this.totals={};this.history=[];this.summary=null;this.done=false;this.rank=null;
    this.log=[];this.evId=0;this.deadline=0;this.botAt=0;this.starter=-1;this.timer=true;this.off={};this.mode='normal';this.hi={seri:0,seriBy:null,cift:0,ciftBy:null}}
  save(){const{api,...r}=this;return JSON.parse(JSON.stringify(r))}
  start(pids,s){this.reset();this.on=true;this.order=shuffle(pids.slice());this.timer=s.timer!==false;this.nHands=[1,3,5,7,11].includes(+s.hands)?+s.hands:5;this.mode=s.acilis==='katla'?'katla':'normal';this.order.forEach(p=>this.totals[p]=0);this.newHand()}
  newHand(){this.handNo++;this.summary=null;const d=shuffle(deck());const gi=d.findIndex(x=>!isFJ(x));this.gos=d.splice(gi,1)[0];this.ok=okeyOf(this.gos);
    this.starter=(this.starter+1)%this.order.length;this.hands={};this.disc={};this.table=[];this.opened={};this.openTurn={};this.pen={};this.took=null;this.hi={seri:0,seriBy:null,cift:0,ciftBy:null};
    this.order.forEach((p,i)=>{this.hands[p]=d.splice(0,i===this.starter?22:21);this.disc[p]=[];this.pen[p]=[]});this.pile=d;
    this.turn=this.starter;this.phase='play';this.turnNo=1;this.ev({t:'start'});this.arm()}
  ev(e){e.id=++this.evId;this.log.push(e);if(this.log.length>10)this.log.shift();return e}
  cur(){return this.order[this.turn]}
  left(pid){const i=this.order.indexOf(pid);return this.order[(i+this.order.length-1)%this.order.length]}
  leftTop(pid){const L=this.disc[this.left(pid)]||[];return L[L.length-1]||null}
  arm(){this.deadline=this.timer?Date.now()+MOVE_MS:0;this.botAt=Date.now()+BOT_MS+300}
  bump(){if(this.timer)this.deadline=Date.now()+MOVE_MS}
  isBot(pid){const p=this.api.P(pid);return!p||p.bot}
  my(pid){return pid===this.cur()&&!this.summary&&!this.done}
  /* açma sınırı: normalde herkes 101 / 5 çift; katlamalıda o eldeki en yüksek açılışın bir fazlası */
  /* çift indirebilir mi: çiftle açan her zaman; seriyle açan, o elde masada çiftle açan biri varsa */
  canLayPairs(pid){const k=this.opened[pid];return k==='cift'||(k==='seri'&&Object.values(this.opened).includes('cift'))}
  need(kind){const hi=this.hi||{};if(kind==='cift')return this.mode==='katla'?Math.max(PAIR_MIN,(hi.cift||0)+1):PAIR_MIN;return this.mode==='katla'?Math.max(OPEN_MIN,(hi.seri||0)+1):OPEN_MIN}
  needText(kind){const hi=this.hi||{},n=this.need(kind),by=kind==='cift'?hi.ciftBy:hi.seriBy,nm=by&&this.api.P(by)?this.api.P(by).nick:'';
    if(kind==='cift')return hi.cift&&this.mode==='katla'?`Çiftle açmak için en az ${n} çift gerekir (${nm} ${hi.cift} çiftle açtı).`:`Çiftle açmak için en az ${n} çift gerekir.`;
    return hi.seri&&this.mode==='katla'?`açmak için en az ${n} gerekir (${nm} ${hi.seri} ile açtı).`:`açmak için en az ${n} gerekir.`}
  /* --- hamleler: başarılıysa true, değilse açıklama --- */
  draw(pid){if(!this.my(pid)||this.phase!=='draw')return'Şu an taş çekemezsin.';if(!this.pile.length)return'Ortada taş kalmadı.';
    const t=this.pile.shift();this.hands[pid].push(t);this.phase='play';this.ev({t:'draw',pid});this.bump();return true}
  take(pid){if(!this.my(pid)||this.phase!=='draw')return'Şu an yandan taş alamazsın.';const L=this.disc[this.left(pid)];if(!L.length)return'Yanda alınacak taş yok.';
    const t=L.pop();this.hands[pid].push(t);this.phase='took';this.took=t;this.ev({t:'take',pid,tile:t});this.bump();return true}
  giveBack(pid){if(!this.my(pid)||this.phase!=='took')return'Geri bırakılacak taş yok.';const h=this.hands[pid],t=this.took;if(!h.includes(t))return'Taş zaten kullanıldı.';
    h.splice(h.indexOf(t),1);this.disc[this.left(pid)].push(t);this.took=null;this.phase='draw';this.ev({t:'back',pid,tile:t});this.bump();return true}
  canAct(pid){return this.my(pid)&&(this.phase==='play'||this.phase==='took')}
  usedTook(ids){if(this.phase==='took'&&ids.includes(this.took)){this.phase='play';this.took=null}}
  checkIds(pid,ids){const h=this.hands[pid];if(new Set(ids).size!==ids.length)return'Aynı taş iki kez seçilmiş.';if(!ids.every(t=>h.includes(t)))return'Bu taşlar elinde değil.';
    if(h.length-ids.length<1)return'Elinde atmak için en az bir taş kalmalı.';if(this.phase==='took'&&!ids.includes(this.took))return'Yandan aldığın taşı bu hamlede kullanmalısın.';return null}
  addMelds(pid,ms){const h=this.hands[pid];for(const m of ms){for(const t of m.tiles)h.splice(h.indexOf(t),1);const o={id:++this.mid,o:pid,t:m.t,tiles:m.tiles.slice()};
    if(m.t==='run'){o.c=m.c;o.a=m.a;o.b=m.b}if(m.t==='set')o.n=m.n;this.table.push(o)}}
  open(pid,groups,kind){if(!this.canAct(pid))return'Şu an açamazsın.';if(this.opened[pid])return'Zaten açtın.';
    if(!Array.isArray(groups)||!groups.length||groups.length>11||!groups.every(g=>okArr(g,13)))return'Geçersiz per.';
    const ids=groups.flat(),e=this.checkIds(pid,ids);if(e)return e;let ms;
    if(kind==='cift'){ms=groups.map(g=>parsePair(g,this.ok));if(ms.some(m=>!m))return'Her çift aynı iki taştan (ya da okeyden) oluşmalı.';if(ms.length<this.need('cift'))return this.needText('cift')}
    else{ms=groups.map(g=>parseMeld(g,this.ok));if(ms.some(m=>!m))return'Perlerden biri geçerli değil.';const v=ms.reduce((s,m)=>s+m.val,0);if(v<this.need('seri'))return`Toplam ${v}: ${this.needText('seri')}`}
    this.addMelds(pid,ms);this.opened[pid]=kind==='cift'?'cift':'seri';this.openTurn[pid]=this.turnNo;this.usedTook(ids);
    {const val=kind==='cift'?ms.length:ms.reduce((s,m)=>s+m.val,0),hi=this.hi;if(kind==='cift'){if(val>hi.cift){hi.cift=val;hi.ciftBy=pid}}else if(val>hi.seri){hi.seri=val;hi.seriBy=pid}}
    this.ev({t:'open',pid,kind:this.opened[pid],val:kind==='cift'?ms.length:ms.reduce((s,m)=>s+m.val,0)});this.bump();return true}
  lay(pid,groups){if(!this.canAct(pid))return'Şu an per indiremezsin.';const k=this.opened[pid];if(!k)return'Önce açman gerekir.';
    if(!Array.isArray(groups)||!groups.length||groups.length>11||!groups.every(g=>okArr(g,13)))return'Geçersiz per.';
    const ids=groups.flat(),e=this.checkIds(pid,ids);if(e)return e;
    const cp=this.canLayPairs(pid);let bad=null;
    const ms=groups.map(g=>{if(g.length===2){if(!cp){bad='Seriyle açan, masada çiftle açan biri yokken çift indiremez.';return null}const m=parsePair(g,this.ok);if(!m)bad='Çift aynı iki taştan (ya da okeyden) oluşmalı.';return m}
      if(k==='cift'){bad='Çiftle açan yalnız çift indirebilir.';return null}const m=parseMeld(g,this.ok);if(!m)bad='Per geçerli değil.';return m});
    if(ms.some(m=>!m))return bad||'Per geçerli değil.';
    this.addMelds(pid,ms);this.usedTook(ids);this.ev({t:'lay',pid,n:ms.length});this.bump();return true}
  isle(pid,t,mid){if(!this.canAct(pid))return'Şu an taş işleyemezsin.';if(!this.opened[pid])return'Taş işlemek için önce açman gerekir.';const h=this.hands[pid];
    if(typeof t!=='string'||!h.includes(t))return'Bu taş elinde değil.';if(this.phase==='took'&&t!==this.took)return'Önce yandan aldığın taşı kullanmalısın.';
    const m=this.table.find(x=>x.id===mid);if(!m)return'Per bulunamadı.';const plan=islePlan(t,m,this.ok);if(!plan)return'Bu taş bu pere işlenmez.';
    if(plan.k!=='swap'&&h.length<2)return'Elinde atmak için en az bir taş kalmalı.';
    h.splice(h.indexOf(t),1);const back=applyIsle(m,t,plan);if(back)h.push(back);this.usedTook([t]);this.ev({t:'isle',pid,tile:t,swap:!!back,owner:m.o});this.bump();return true}
  discard(pid,t){if(!this.my(pid))return'Sıra sende değil.';if(this.phase==='took')return'Yandan aldığın taşı kullanmadan taş atamazsın. Kullanmayacaksan "Geri bırak".';
    if(this.phase!=='play')return'Önce taş çekmelisin.';const h=this.hands[pid];if(typeof t!=='string'||!h.includes(t))return'Bu taş elinde değil.';
    h.splice(h.indexOf(t),1);const fin=h.length===0;let pen=null;
    if(!fin){if(isWild(t,this.ok))pen='okey';else if(isIslek(t,this.table,this.ok))pen='islek'}
    if(pen)this.pen[pid].push({k:pen,t});this.disc[pid].push(t);this.ev({t:'disc',pid,tile:t,pen});
    if(fin)return this.endHand(pid,t);
    if(!this.pile.length)return this.endHand(null,null);
    this.turn=(this.turn+1)%this.order.length;this.turnNo++;this.phase='draw';this.took=null;this.arm();return true}
  endHand(fin,last){const ok=this.ok,reasons=[];
    if(fin){if(this.openTurn[fin]===this.turnNo)reasons.push('elden');if(this.opened[fin]==='cift')reasons.push('cift');if(isWild(last,ok))reasons.push('okey')}
    const m=2**reasons.length,rows=[];
    for(const p of this.order){const h=this.hands[p]||[],kalan=h.reduce((s,t)=>s+tileVal(t,ok),0),op=this.opened[p]||null,isF=p===fin;
      const base=isF?-PEN:op?kalan:NOT_OPEN,islek=this.pen[p].filter(x=>x.k==='islek').length*PEN,okeyAt=this.pen[p].filter(x=>x.k==='okey').length*PEN;
      const sum=base*m+islek+okeyAt;this.totals[p]=(this.totals[p]||0)+sum;
      rows.push({pid:p,fin:isF,opened:op,kalan:isF?0:kalan,okeyInHand:h.filter(t=>isWild(t,ok)).length,base,m,islek,okeyAt,sum,total:this.totals[p],left:h.slice()})}
    this.summary={handNo:this.handNo,fin,reasons,m,rows,done:this.handNo>=this.nHands};this.history.push({handNo:this.handNo,s:Object.fromEntries(rows.map(r=>[r.pid,r.sum]))});
    this.deadline=0;this.phase='end';this.ev({t:'end',pid:fin});if(this.summary.done){this.done=true;this.finish()}return true}
  ranking(){return this.api.players.filter(p=>this.order.includes(p.pid)).map(p=>({pid:p.pid,nick:p.nick,bot:p.bot,ceza:this.totals[p.pid]||0,score:-(this.totals[p.pid]||0)})).sort((a,b)=>a.ceza-b.ceza)}
  finish(){this.rank=this.ranking();this.api.end(this.rank)}
  /* --- bilgisayar --- */
  botOpen(pid,hand,must){const ok=this.ok,s=openPlanSeri(hand,ok,must,this.need('seri'));if(s)return{groups:s.groups,kind:'seri'};const c=openPlanCift(hand,ok,must,this.need('cift'));if(c)return{groups:c.groups,kind:'cift'};return null}
  botLay(pid,hand,must){const ok=this.ok,k=this.opened[pid];
    if(k==='cift'){let pr=bestPairs(hand,ok);if(must)pr=pr.filter(p=>p.includes(must));if(pr.length*2>=hand.length)pr=pr.slice(0,pr.length-1);return pr.length?pr:null}
    const b=bestOpen(hand,ok,must);let ms=b.ok?b.melds.slice():[];
    /* masada çiftle açan varsa kalan taşlardaki çiftler de iner */
    if(this.canLayPairs(pid)){const used=new Set(ms.flat());const rest=hand.filter(t=>!used.has(t));let pr=bestPairs(rest,ok).filter(p=>!p.some(t=>isWild(t,ok)));
      if(must&&!b.ok){pr=pr.filter(p=>p.includes(must))}ms=ms.concat(pr)}
    if(must&&!ms.some(g=>g.includes(must)))return null;
    if(ms.reduce((s,g)=>s+g.length,0)>=hand.length){ms.sort((x,y)=>x.length-y.length||sumOf([x],ok)-sumOf([y],ok));const i=ms.findIndex(g=>!g.includes(must));if(i<0)return null;ms.splice(i,1)}return ms.length?ms:null}
  botIsle(pid,hand,only){const ok=this.ok;const cands=(only?[only]:hand.slice().sort((a,b)=>(isWild(a,ok)?1:0)-(isWild(b,ok)?1:0)));
    for(const t of cands){if(isWild(t,ok)&&hand.length<=2&&!only)continue;for(const m of this.table){const p=islePlan(t,m,ok);if(!p)continue;if(p.k!=='swap'&&hand.length<2)continue;return{t,m:m.id}}}return null}
  canTake(pid,top){return this.botWantsTake(pid,top)}
  botWantsTake(pid,top){const h=this.hands[pid],test=h.concat([top]),ok=this.ok;
    if(!this.opened[pid])return!!this.botOpen(pid,test,top);
    if(this.table.some(m=>islePlan(top,m,ok)))return true;return!!this.botLay(pid,test,top)}
  botDiscardTile(pid){const h=this.hands[pid],ok=this.ok;if(h.length===1)return h[0];
    const safe=h.filter(t=>!isWild(t,ok)&&!isIslek(t,this.table,ok));const op=!!this.opened[pid];
    const score=t=>op?tileUse(t,h,ok)*3-tileVal(t,ok)/2:tileUse(t,h,ok)*3+tileVal(t,ok)/13;
    if(safe.length)return safe.slice().sort((a,b)=>score(a)-score(b))[0];
    const nonW=h.filter(t=>!isWild(t,ok));if(nonW.length)return nonW.sort((a,b)=>tileVal(a,ok)-tileVal(b,ok))[0];return h[0]}
  botStep(pid){const h=this.hands[pid];
    if(this.phase==='draw'){const top=this.leftTop(pid);if(top&&this.pile.length&&this.botWantsTake(pid,top)&&this.take(pid)===true)return true;return this.draw(pid)===true||(!this.pile.length&&this.take(pid)===true)}
    if(this.phase==='took'){const t=this.took;
      if(!this.opened[pid]){const o=this.botOpen(pid,h,t);if(o&&this.open(pid,o.groups,o.kind)===true)return true}
      else{const is=this.botIsle(pid,h,t);if(is&&this.isle(pid,is.t,is.m)===true)return true;const l=this.botLay(pid,h,t);if(l&&this.lay(pid,l)===true)return true}
      return this.giveBack(pid)===true}
    if(this.phase!=='play')return false;
    if(!this.opened[pid]){const o=this.botOpen(pid,h,null);if(o&&this.open(pid,o.groups,o.kind)===true)return true}
    else{const l=this.botLay(pid,h,null);if(l&&this.lay(pid,l)===true)return true;const is=this.botIsle(pid,h,null);if(is&&this.isle(pid,is.t,is.m)===true)return true}
    return this.discard(pid,this.botDiscardTile(pid))===true}
  offSince(pid,now){const P=this.api.P(pid);if(!P||P.bot)return false;if(P.on){delete this.off[pid];return false}this.off[pid]=this.off[pid]||now;return now-this.off[pid]>OFF_MS}
  tick(now){if(!this.on||this.summary||this.done)return false;const pid=this.cur();
    const auto=this.isBot(pid)||this.offSince(pid,now)||(this.deadline&&now>this.deadline);
    if(auto&&now>this.botAt){this.botAt=now+BOT_MS;if(!this.botStep(pid)){/* emniyet: asla takılma */const h=this.hands[pid];if(this.phase==='took')this.giveBack(pid);else if(this.phase==='draw')this.draw(pid);else if(h.length)this.discard(pid,h[0])}return true}
    return false}
  onMsg(a,d,p,host,phase){if(phase!=='game')return;const A=this.api,pid=p.pid;let r=null;
    if(a==='draw')r=this.draw(pid);else if(a==='take')r=this.take(pid);
    else if(a==='back')r=this.giveBack(pid);else if(a==='open')r=this.open(pid,d.g,d.k==='cift'?'cift':'seri');else if(a==='lay')r=this.lay(pid,d.g);
    else if(a==='isle')r=this.isle(pid,String(d.t||''),+d.m);else if(a==='disc')r=this.discard(pid,String(d.t||''));
    else if(a==='next'&&host&&this.summary&&!this.done){this.newHand();A.publish();return}
    else if(a==='endnow'&&host&&!this.done){this.done=true;if(!this.summary)this.summary={handNo:this.handNo,ended:true,rows:[],reasons:[],m:1,done:true};this.deadline=0;this.finish();return}
    else return;
    if(r===true)A.publish();else if(r&&A.note)A.note(pid,{err:r})}
  migrate(o,n){const i=this.order.indexOf(o);if(i>=0)this.order[i]=n;for(const k of['hands','disc','opened','openTurn','totals','pen','off'])if(this[k]&&this[k][o]!==undefined){this[k][n]=this[k][o];delete this[k][o]}
    this.table.forEach(m=>{if(m.o===o)m.o=n});this.history.forEach(h=>{if(h.s[o]!==undefined){h.s[n]=h.s[o];delete h.s[o]}});
    if(this.hi){if(this.hi.seriBy===o)this.hi.seriBy=n;if(this.hi.ciftBy===o)this.hi.ciftBy=n}
    if(this.summary){if(this.summary.fin===o)this.summary.fin=n;(this.summary.rows||[]).forEach(r=>{if(r.pid===o)r.pid=n})}}
  leave(pid){const P=this.api.P(pid);if(P)P.nick=P.nick.slice(0,10)+' 🤖'}
  pub(){if(!this.on)return null;const O=this.order;
    return{order:O,turn:this.cur(),phase:this.phase,took:this.took,pileN:this.pile.length,gos:this.gos,ok:this.ok,table:this.table,
      tops:Object.fromEntries(O.map(p=>[p,(this.disc[p]||[]).slice(-1)[0]||null])),discs:Object.fromEntries(O.map(p=>[p,(this.disc[p]||[]).slice(-30)])),
      counts:Object.fromEntries(O.map(p=>[p,(this.hands[p]||[]).length])),opened:this.opened,openTurn:this.openTurn,turnNo:this.turnNo,
      pen:Object.fromEntries(O.map(p=>[p,(this.pen[p]||[]).length*PEN])),totals:this.totals,history:this.history,handNo:this.handNo,nHands:this.nHands,
      log:this.log,summary:this.summary,deadline:this.deadline,done:this.done,rank:this.rank,timer:this.timer,
      mode:this.mode,hi:this.hi,need:{seri:this.need('seri'),cift:this.need('cift')},pairsOpen:Object.values(this.opened).includes('cift')}}
  privFor(pid){return{hand:(this.hands[pid]||[]).slice()}}
}
const K101={COLS,CNAME,tc,tn,isFJ,deck,shuffle,okeyOf,isWild,effVal,tileVal,tname,posVal,parseMeld,parsePair,meldVal,islePlan,applyIsle,isIslek,bestOpen,sumOf,openPlanSeri,openPlanCift,bestPairs,tileUse,Engine,
  OPEN_MIN,PAIR_MIN,PEN,NOT_OPEN,MOVE_MS};
if(typeof module!=='undefined'&&module.exports)module.exports=K101;else window.K101=K101;
})();
