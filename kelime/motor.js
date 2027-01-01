/* Kelime Avı · oyun motoru — aynı dosya hem tarayıcıda hem oyun sunucusunda çalışır */
(function(kok){
function motor(Oda /* {shuffle, clean} */, ek /* {metin:[sozluk.txt, ortak.txt]} (sunucu) ya da {yukle:()=>Promise<[sozluk, ortak]>} (tarayıcı) */){
ek=ek||{};
const up=s=>String(s).toLocaleUpperCase('tr-TR'),low=s=>String(s).toLocaleLowerCase('tr-TR');
const FREQ={a:119,e:89,i:86,n:72,r:69,l:59,ı:51,k:47,d:47,m:37,y:33,u:32,t:30,s:30,b:28,o:25,ü:19,ş:18,z:15,g:13,ç:12,h:11,ğ:9,v:10,c:10,ö:8,p:8,f:5};
const BAG=Object.entries(FREQ).flatMap(([l,f])=>Array(f).fill(l));
const PTS=n=>n<=4?1:n===5?2:n===6?3:n===7?5:11;
/* sözlük: sunucuda motor kurulurken metin olarak hazır gelir (ek.metin); tarayıcıda (eski yol) sayfanın verdiği ek.yukle() ile indirilir */
let WORDS=null,COMMON=null,dictP=null;
function setDict(a,b){WORDS=String(a).split('\n').filter(Boolean).sort((x,y)=>x<y?-1:x>y?1:0);COMMON=new Set(String(b||'').split('\n'))}
if(ek.metin)setDict(ek.metin[0],ek.metin[1]);
function loadDict(){if(WORDS)return Promise.resolve();if(!ek.yukle)return Promise.reject(new Error('sözlük yok'));
  if(!dictP)dictP=Promise.resolve().then(ek.yukle).then(([a,b])=>{setDict(a,b)},e=>{dictP=null;throw e});return dictP}
function lb(p){let lo=0,hi=WORDS.length;while(lo<hi){const m=(lo+hi)>>1;if(WORDS[m]<p)lo=m+1;else hi=m}return lo}
const hasPrefix=p=>{const i=lb(p);return i<WORDS.length&&WORDS[i].startsWith(p)},isWord=w=>{const i=lb(w);return i<WORDS.length&&WORDS[i]===w};
function nbrs(i,n){const r=Math.floor(i/n),c=i%n,o=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const rr=r+dr,cc=c+dc;if(rr>=0&&cc>=0&&rr<n&&cc<n)o.push(rr*n+cc)}return o}
function solve(grid,n){const out=new Set(),used=new Array(n*n).fill(false);
  const dfs=(i,s)=>{if(s.length>=3&&isWord(s))out.add(s);if(s.length>=10)return;for(const j of nbrs(i,n)){if(used[j])continue;const t=s+grid[j];if(!hasPrefix(t))continue;used[j]=true;dfs(j,t);used[j]=false}};
  for(let i=0;i<n*n;i++){used[i]=true;dfs(i,grid[i]);used[i]=false}return out}
function onGrid(grid,n,w){const used=new Array(n*n).fill(false);const L=[...w];const dfs=(i,k)=>{if(grid[i]!==L[k])return false;if(k===L.length-1)return true;used[i]=true;for(const j of nbrs(i,n))if(!used[j]&&dfs(j,k+1)){used[i]=false;return true}used[i]=false;return false};for(let i=0;i<n*n;i++)if(dfs(i,0))return true;return false}
/* serbest seçim modu: harfler yan yana olmak zorunda değil, her harf bir kez kullanılır (harf sayısı yetmeli) */
function sayac(g){const c={};for(const x of g)c[x]=(c[x]||0)+1;return c}
function yeter(c,w){const u={};for(const x of w){u[x]=(u[x]||0)+1;if(u[x]>(c[x]||0))return false}return true}
function solveFree(grid){const c=sayac(grid),out=new Set(),mx=Math.min(grid.length,16);for(const w of WORDS){const L=[...w].length;if(L>=3&&L<=mx&&yeter(c,w))out.add(w)}return out}
/* tablo boyuna göre yeterli sayılan kelime sayısı: bulununca başka tablo denenmez */
const HEDEF={4:60,5:120,6:200,7:300};
function makeGrid(n,free){let best=null,bc=-1;for(let t=0;t<25;t++){const g=Array.from({length:n*n},()=>BAG[Math.floor(Math.random()*BAG.length)]);const vow=g.filter(x=>'aeıioöuü'.includes(x)).length;if(vow<n*n*.3||vow>n*n*.55)continue;const s=free?solveFree(g):solve(g,n);if(s.size>bc){bc=s.size;best={g,s}}if(bc>=(free?0:(HEDEF[n]||120)))break}return best}

/* sayılan kelime uzunlukları: 3…9 ve 10 (10 ve üstü) */
const LENS=[3,4,5,6,7,8,9,10],lenKey=n=>Math.min(n,10),lenOk=(s,n)=>!s||!Array.isArray(s.lens)||s.lens.includes(lenKey(n));
const lensTxt=L=>{if(!Array.isArray(L)||L.length===LENS.length)return'Tüm uzunluklar';const a=L.slice().sort((x,y)=>x-y),parts=[];let i=0;while(i<a.length){let j=i;while(j+1<a.length&&a[j+1]===a[j]+1)j++;const f=a[i],t=a[j];parts.push(f===t?(f===10?'10+':String(f)):`${f}–${t===10?'10+':t}`);i=j+1}return parts.join(', ')+' harf'};
class Engine{
  constructor(api,saved){this.api=api;this.reset();if(saved){Object.assign(this,saved);this.all=null}loadDict().catch(()=>{})}
  reset(){this.on=false;this.phase='idle';this.round=0;this.grid=[];this.n=4;this.found={};this.total={};this.endsAt=0;this.res=null;this.allN=0;this.done=false;this.missed=[]}
  save(){const {api,all,...r}=this;return JSON.parse(JSON.stringify(r))}
  /* sözlük hazırsa tur hemen (senkron) kurulur; değilse (tarayıcı, ilk açılış) sözlük inene kadar 'wait' aşamasında beklenir */
  start(pids,s){this.reset();this.on=true;this.s=s;this.dalga=!!s.dalga;this.p18=!!s.p18;this.free=!!s.serbest;pids.forEach(p=>this.total[p]=0);const r=this.newRound();if(r)return r.then(()=>this.api.publish());this.api.publish()}
  newRound(){this.round++;this.phase='wait';this.res=null;this.api.publish();if(!WORDS)return loadDict().then(()=>this.deal());this.deal()}
  deal(){const n=this.s.size,b=makeGrid(n,this.free);this.n=n;this.grid=b.g;this.all=new Set([...b.s].filter(w=>lenOk(this.s,w.length)));this.allN=this.all.size;this.found={};
    this.api.players.forEach(p=>this.found[p.pid]=[]);this.t0=Date.now()+2500;this.endsAt=this.t0+this.s.time*1000;this.phase='play'}
  ensureAll(){if(!this.all&&this.grid.length&&WORDS)this.all=new Set([...(this.free?solveFree(this.grid):solve(this.grid,this.n))].filter(w=>lenOk(this.s,w.length)))}
  endRound(){if(this.phase!=='play')return;this.ensureAll();this.phase='result';const cnt={};for(const p in this.found)for(const w of this.found[p])cnt[w]=(cnt[w]||0)+1;
    const rows=this.api.players.map(p=>{const ws=(this.found[p.pid]||[]).slice().sort((a,b)=>b.length-a.length||a.localeCompare(b,'tr'));let pts=0;const list=ws.map(w=>{const u=cnt[w]===1&&this.api.players.length>1;const v=PTS(w.length)*(u?2:1);pts+=v;return{w,u,v}});this.total[p.pid]=(this.total[p.pid]||0)+pts;return{pid:p.pid,list,pts}});
    const allF=new Set(Object.keys(cnt));this.missed=[...(this.all||[])].filter(w=>!allF.has(w)&&(COMMON?COMMON.has(w):true)).sort((a,b)=>b.length-a.length).slice(0,18);
    this.res={rows};this.api.players.forEach(p=>p.score=this.total[p.pid]||0);
    if(this.round>=this.s.rounds){this.done=true;const rank=this.api.players.map(p=>({pid:p.pid,nick:p.nick,score:this.total[p.pid]||0})).sort((a,b)=>b.score-a.score);this.rank=rank;this.api.end(rank)}}
  onMsg(a,d,p,host,phase){if(phase!=='game')return;const A=this.api;
    if(a==='dalga'&&host){this.dalga=!this.dalga;A.publish();return}
    if(a==='p18'&&host){this.p18=!this.p18;A.publish();return}
    if(a==='word'&&this.phase==='play'){const w=low(String(d.w||'')).replace(/[^a-zçğıöşü]/g,'').slice(0,16);const f=this.found[p.pid]=this.found[p.pid]||[];
      let r='ok';if(Date.now()>this.endsAt+1500)r='time';else if(w.length<3)r='short';else if(!lenOk(this.s,w.length))r='len';else if(f.includes(w))r='dup';else if(!(this.free?yeter(sayac(this.grid),w):onGrid(this.grid,this.n,w)))r='grid';else if(!WORDS||!isWord(w))r='dict';
      if(r==='ok'){f.push(w);A.publish()}A.note(p.pid,{w,r});return}
    if(a==='stop'&&host&&this.phase==='play'){this.endRound();A.publish();return}
    if(a==='next'&&host&&this.phase==='result'&&!this.done){const r=this.newRound();if(r)r.then(()=>A.publish());else A.publish();return}}
  migrate(o,n){for(const k of['found','total'])if(this[k][o]){this[k][n]=this[k][o];delete this[k][o]}}
  join(pid){this.found[pid]=this.found[pid]||[];this.total[pid]=this.total[pid]||0}
  tick(now){if(this.phase==='play'&&now>this.endsAt+1200){this.endRound();return true}if(this.phase==='play'&&!WORDS){loadDict().catch(()=>{})}return false}
  pub(){if(!this.on)return null;return{lens:this.s&&this.s.lens,phase:this.phase,round:this.round,rounds:this.s&&this.s.rounds,n:this.n,grid:this.phase==='wait'?[]:this.grid,t0:this.t0,endsAt:this.endsAt,counts:Object.fromEntries(Object.entries(this.found).map(([k,v])=>[k,v.length])),allN:this.allN,res:this.res,missed:this.missed,total:this.total,done:this.done,rank:this.rank||null,dalga:!!this.dalga,p18:!!this.p18,serbest:!!this.free}}
  privFor(pid){return{words:(this.found[pid]||[]).slice()}}
}

const ayar={key:'kelime',sunucu:true,maxPlayers:12,minPlayers:1,defaults:{size:4,time:120,rounds:3,lens:[3,4,5,6,7,8,9,10],dalga:false,p18:false,serbest:false},
  sanitize(s,o){const r={...o};if([4,5,6,7].includes(+s.size))r.size=+s.size;if([90,120,180].includes(+s.time))r.time=+s.time;if([1,3,5].includes(+s.rounds))r.rounds=+s.rounds;if(Array.isArray(s.lens)){const L=[...new Set(s.lens.map(Number))].filter(n=>LENS.includes(n)).sort((a,b)=>a-b);if(L.length)r.lens=L}if(typeof s.serbest==='boolean')r.serbest=s.serbest;if(typeof s.dalga==='boolean')r.dalga=s.dalga;if(typeof s.p18==='boolean')r.p18=s.p18&&!!(s.dalga??r.dalga);return r}};
return {makeGrid,Engine,ayar,LENS,lensTxt,nbrs,PTS,up,low,loadDict};
}
if(typeof module==='object'&&module.exports)module.exports=(Oda,ek)=>motor(Oda,ek||{metin:[require('./sozluk.txt'),require('./ortak.txt')]});
else (kok.MOTOR=kok.MOTOR||{})['kelime']=(Oda,ek)=>motor(Oda,ek);
})(typeof self!=='undefined'?self:this);
