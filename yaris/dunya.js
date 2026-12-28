/* Fındık Rallisi — dünya: Çaltumar'dan Ötekavli'ye köy yolu, fındık bahçeleri, köyler, tabelalar. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/jsm/geometries/RoundedBoxGeometry.js';
import {buildVehicle,VEH_IDS,COLORS} from './araclar.js?v=2';

export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
let rs=1234567;export const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647;export function reseed(s){rs=s}
function vnoise(){const P=new Uint8Array(512);for(let i=0;i<256;i++)P[i]=i;for(let i=255;i>0;i--){const j=Math.floor(rnd()*(i+1));[P[i],P[j]]=[P[j],P[i]]}for(let i=0;i<256;i++)P[i+256]=P[i];
  const G=(h,x,y)=>((h&1)?x:-x)+((h&2)?y:-y);const f=t=>t*t*t*(t*(t*6-15)+10);
  return(x,y)=>{const X=Math.floor(x)&255,Y=Math.floor(y)&255;x-=Math.floor(x);y-=Math.floor(y);const u=f(x),v=f(y);const a=P[X]+Y,b=P[X+1]+Y;
    return lerp(lerp(G(P[a],x,y),G(P[b],x-1,y),u),lerp(G(P[a+1],x,y-1),G(P[b+1],x-1,y-1),u),v)}}
const N2=vnoise();export const fbm=(x,y,o=5)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*N2(x*f,y*f);f*=2;a*=.5}return s};
export function cnv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h||w;return c}
export function noiseCanvas(n,fn){const c=cnv(n),g=c.getContext('2d'),id=g.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const[r,gg,b]=fn(x,y);const i=(y*n+x)*4;id.data[i]=r;id.data[i+1]=gg;id.data[i+2]=b;id.data[i+3]=255}g.putImageData(id,0,0);return c}
export function heightToNormal(hc,n,str){const g=hc.getContext('2d').getImageData(0,0,n,n).data;const H=(x,y)=>g[(((y+n)%n)*n+((x+n)%n))*4]/255;
  return noiseCanvas(n,(x,y)=>{const dx=(H(x+1,y)-H(x-1,y))*str,dy=(H(x,y+1)-H(x,y-1))*str;const l=Math.hypot(dx,dy,1);return[(-dx/l*.5+.5)*255,(-dy/l*.5+.5)*255,(1/l*.5+.5)*255]})}
export function tex(c,rep,srgb){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}
function mergeGeos(list){let n=0;const pos=[],nor=[],uv=[],col=[],idx=[];for(const g0 of list){const g=g0.index?g0:g0;const p=g.attributes.position,nm=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color;
    for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(nm.getX(i),nm.getY(i),nm.getZ(i));uv.push(u?u.getX(i):0,u?u.getY(i):0);if(c)col.push(c.getX(i),c.getY(i),c.getZ(i));else col.push(1,1,1)}
    if(g.index)for(let i=0;i<g.index.count;i++)idx.push(g.index.getX(i)+n);else for(let i=0;i<p.count;i++)idx.push(i+n);n+=p.count}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));o.setAttribute('color',new THREE.Float32BufferAttribute(col,3));o.setIndex(idx);return o}
const trUp=s=>s.toLocaleUpperCase('tr-TR');

/* ---------------- güzergâh ---------------- */
export const VILLAGES=['Çaltumar','Eskitam','Alıguru','Karahasan','Pastalıkbaşı','Camyanı','Evbaşı','Aşşakuruk','Ötekavli'];
export const T={pts:[],N:0,halfW:5.2,len:0,seg:1,iStart:0,iFin:0,vil:[],railL:null,railR:null,props:[]};
function buildTrack(){reseed(20261228);
  const K=64,STEP=55;const vilK=VILLAGES.map((_,v)=>1.6+v*((K-1)*STEP*.97-210)/8/STEP);
  const cps=[];let x=0,z=0,y=0,h=0,turn=0;
  for(let k=0;k<=K;k++){cps.push(new THREE.Vector3(x,y,z));const nearV=vilK.some(kv=>Math.abs(k-kv)<1.2);
    let target=(rnd()-.5)*1.25;if(rnd()<.16)target*=1.9;turn=lerp(turn,target,.65);if(nearV)turn*=.25;
    h=clamp(h+turn*.72,-1.05,1.05)*.96;const slope=nearV?.004:(rnd()*.085-.022);x+=Math.cos(h)*STEP;z+=Math.sin(h)*STEP;y+=slope*STEP}
  const curve=new THREE.CatmullRomCurve3(cps,false,'centripetal');T.curve=curve;T.len=curve.getLength();const N=Math.round(T.len/1.25);T.N=N;T.seg=T.len/(N-1);
  for(let i=0;i<N;i++){const u=i/(N-1);const p=curve.getPointAt(u),tg=curve.getTangentAt(u);tg.y=0;tg.normalize();const r=new THREE.Vector3(-tg.z,0,tg.x);T.pts.push({p,t:tg,r,k:0,ks:0,bank:0,up:0})}
  const W=i=>clamp(i,0,N-1);
  for(let i=0;i<N;i++){const a=T.pts[W(i-6)].t,b=T.pts[W(i+6)].t;const ang=Math.atan2(a.x*b.z-a.z*b.x,a.x*b.x+a.z*b.z);T.pts[i].k=ang/(12*T.seg)}
  for(let i=0;i<N;i++){let s=0;for(let j=-10;j<=10;j++)s+=T.pts[W(i+j)].k;const P=T.pts[i];P.ks=s/21;P.bank=clamp(-P.ks*7,-.08,.08)}
  // yamaç yönü: + ise sağ taraf yükselir
  for(let i=0;i<N;i++)T.pts[i].up0=clamp(fbm(i*.0011+3.3,1.7,3)*5,-1,1);for(let i=0;i<N;i++){let s=0,c=0;for(let j=-40;j<=40;j+=4){s+=T.pts[W(i+j)].up0;c++}T.pts[i].up=s/c}
  T.iStart=Math.round(95/T.seg);T.iFin=N-Math.round(125/T.seg);
  T.vil=VILLAGES.map((name,v)=>({name,up:trUp(name),i:Math.round(lerp(T.iStart,T.iFin,v/8))}));
  // arama ızgarası
  T.grid=new Map();const cell=20;T.cell=cell;for(let i=0;i<N;i++){const p=T.pts[i].p;const key=Math.floor(p.x/cell)+','+Math.floor(p.z/cell);if(!T.grid.has(key))T.grid.set(key,[]);T.grid.get(key).push(i)}
  // iç viraj tarafında arazi şeridinin kıvrılmaması için kapsama
  const cov=[new Float32Array(N),new Float32Array(N)];for(let i=0;i<N;i++){const k=T.pts[i].ks;for(const s of[0,1]){const sg=s?1:-1;cov[s][i]=sg*k>0?Math.min(62,.8/Math.abs(k)):62}}
  T.cov=[new Float32Array(N),new Float32Array(N)];for(const s of[0,1])for(let i=0;i<N;i++){let m=99;for(let j=-18;j<=18;j++)m=Math.min(m,cov[s][W(i+j)]);T.cov[s][i]=Math.max(T.halfW+6,m)}
  T.railL=new Uint8Array(N);T.railR=new Uint8Array(N)}
export function nearestAny(x,z){const cx=Math.floor(x/T.cell),cz=Math.floor(z/T.cell);let bi=-1,bd=1e18,found=-1;for(let r=0;r<=6;r++){for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;const L=T.grid.get((cx+a)+','+(cz+b));if(L)for(const i of L){const p=T.pts[i].p;const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;bi=i}}}if(bi>=0){if(found<0)found=r;else if(r>found)break}}
  return bi<0?nearestCoarse(x,z):bi}
export function nearestCoarse(x,z){let bi=0,bd=1e18;for(let i=0;i<T.N;i+=8){const p=T.pts[i].p;const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;bi=i}}for(let i=Math.max(0,bi-8);i<=Math.min(T.N-1,bi+8);i++){const p=T.pts[i].p;const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;bi=i}}return bi}
export function nearestFrom(i0,x,z,win=40){let bi=i0,bd=1e18;for(let k=-win;k<=win;k++){const i=i0+k;if(i<0||i>=T.N)continue;const p=T.pts[i].p;const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;bi=i}}return bi}
export function trackInfo(i,x,z){const P=T.pts[i],Q2=T.pts[Math.min(T.N-1,i+1)];const dx=x-P.p.x,dz=z-P.p.z;const lat=dx*P.r.x+dz*P.r.z;const fw=dx*P.t.x+dz*P.t.z;const f=clamp(fw/T.seg,0,1);
  const y=lerp(P.p.y,Q2.p.y,f)+clamp(lat,-T.halfW,T.halfW)*Math.sin(P.bank);return{lat,y,fw}}
export function onTrack(i,lat){const P=T.pts[clamp(Math.round(i),0,T.N-1)];return{x:P.p.x+P.r.x*lat,z:P.p.z+P.r.z*lat,y:P.p.y+clamp(lat,-T.halfW,T.halfW)*Math.sin(P.bank),P}}
/* arazi yüksekliği: yolun bir yanı yamaç olarak yükselir, öbür yanı dereye iner */
export function hAt(i,lat,x,z){const P=T.pts[i];const s=lat>=0?1:-1;const al=Math.abs(lat);const e=Math.max(0,al-(T.halfW+1.5));const edgeY=P.p.y+clamp(lat,-T.halfW,T.halfW)*Math.sin(P.bank);
  if(al<=T.halfW+.05)return edgeY-.35;
  const u=(s*P.up+1)/2;const n1=fbm(x*.012,z*.012,4),n2=fbm(x*.0025+5,z*.0025,4);
  const rise=e*(.5+n1*.25)+smooth(5,40,e)*n1*9,fall=-e*.3+smooth(5,40,e)*n1*6;
  const far=smooth(60,330,e)*(60+n2*110)*(u*.8+.45);let hh=edgeY-.12+lerp(fall,rise,u)+far;
  if(e<1.7)hh-=.42*Math.sin(Math.PI*e/1.7)*u;if(al<T.halfW+1.5)hh=edgeY-.1-(al-T.halfW)*.04;return hh}
export function groundAt(x,z){const i=nearestAny(x,z);const P=T.pts[i];const lat=(x-P.p.x)*P.r.x+(z-P.p.z)*P.r.z;return hAt(i,lat,x,z)}

/* ---------------- dokular ---------------- */
function asphaltTex(Q){const n=Q==='hi'?1024:512,k=n/1024;const H=noiseCanvas(n,(x,y)=>{const v=128+fbm(x*.09/k,y*.09/k,3)*80+(Math.random()-.5)*110;return[v,v,v]});
  const C=noiseCanvas(n,(x,y)=>{const u=x/n;let v=58+fbm(x*.02/k,y*.02/k,4)*22+(Math.random()-.5)*26;if(Math.random()<.01)v+=50;const wp=[.17,.33,.67,.83].some(c=>Math.abs(u-c)<.045);if(wp)v-=7;return[v,v+1,v+4]});
  const g=C.getContext('2d');
  // yama ve çatlaklar
  for(let i=0;i<5;i++){g.fillStyle=`rgba(${20+Math.random()*12},${20+Math.random()*12},${22+Math.random()*12},.55)`;const w=(60+Math.random()*200)*k,h=(80+Math.random()*300)*k;g.fillRect(Math.random()*(n-w),Math.random()*n,w,h)}
  g.strokeStyle='rgba(15,15,16,.75)';for(let i=0;i<26;i++){g.lineWidth=(1+Math.random()*1.5)*k;g.beginPath();let x=Math.random()*n,y=Math.random()*n;g.moveTo(x,y);for(let j=0;j<8;j++){x+=(Math.random()-.5)*60*k;y+=(Math.random()-.3)*50*k;g.lineTo(x,y)}g.stroke()}
  // yol çizgileri: kenarlarda sürekli, ortada kesik (aşınmış boya)
  const paint=(x0,w,y0,y1)=>{for(let y=y0;y<y1;y+=2){const wear=fbm(x0*.1,y*.05,3);if(wear>.18)continue;g.fillStyle=`rgba(236,236,228,${.82-Math.max(0,wear)*2})`;g.fillRect(x0,y,w,2)}};
  const lw=Math.max(4,12*k);paint(n*.035,lw,0,n);paint(n*.965-lw,lw,0,n);paint(n*.5-lw/2,lw,0,n*.32);
  const R=noiseCanvas(n,(x,y)=>{const u=x/n;let v=200+fbm(x*.03/k+3,y*.03/k,3)*60;if([.17,.33,.67,.83].some(c=>Math.abs(u-c)<.045))v-=40;if(Math.abs(u-.04)<.01||Math.abs(u-.96)<.01||(Math.abs(u-.5)<.008&&y<n*.32))v=120;return[v,v,v]});
  const m=new THREE.MeshStandardMaterial({map:tex(C,null,true),normalMap:tex(heightToNormal(H,n,2.4)),roughnessMap:tex(R),roughness:1,metalness:0,normalScale:new THREE.Vector2(.9,.9)});return m}
function grassTex(){const n=512;const C=noiseCanvas(n,(x,y)=>{const v=fbm(x*.04,y*.04,4),w=Math.random();return[(96+v*50+w*30),(128+v*55+w*36),(52+v*28+w*14)]});
  const g=C.getContext('2d');for(let i=0;i<5000;i++){const x=Math.random()*n,y=Math.random()*n,l=3+Math.random()*7;g.strokeStyle=`hsla(${80+Math.random()*30},${40+Math.random()*25}%,${25+Math.random()*30}%,.7)`;g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*3,y-l);g.stroke()}
  const H=noiseCanvas(n,(x,y)=>{const v=128+fbm(x*.15,y*.15,3)*120+(Math.random()-.5)*80;return[v,v,v]});return{map:tex(C,null,true),nm:tex(heightToNormal(H,n,3))}}
/* fındık yaprağı: yuvarlak-sivri, kenarı dişli; arada fındık salkımları */
function leafAtlas(){const n=512,c=cnv(n),g=c.getContext('2d');
  const leaf=(x,y,s,a,h,l)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);g.beginPath();g.moveTo(0,22);
    for(let i=0;i<=24;i++){const t=i/24,ang=-Math.PI/2+(t-.5)*Math.PI*1.92;const rr=(1-Math.pow(Math.abs(t-.5)*2,3))*15+2;const ser=(i%2?1.6:0);const px=Math.cos(ang)*(rr+ser)*.95,py=Math.sin(ang)*(rr+ser)*1.25-2-(t>.42&&t<.58?6*(1-Math.abs(t-.5)*12.5):0);g.lineTo(px,py)}
    g.closePath();const gr=g.createLinearGradient(-15,-20,15,20);gr.addColorStop(0,`hsl(${h},${48}%,${l+8}%)`);gr.addColorStop(1,`hsl(${h+6},${55}%,${l-6}%)`);g.fillStyle=gr;g.fill();
    g.strokeStyle=`hsla(${h},40%,${l+18}%,.7)`;g.lineWidth=1;g.beginPath();g.moveTo(0,20);g.lineTo(0,-26);g.stroke();for(let k=-3;k<=3;k++){if(!k)continue;g.beginPath();g.moveTo(0,k*5);g.lineTo(Math.sign(k)*11,k*5-6);g.moveTo(0,k*5);g.lineTo(-Math.sign(k)*11,k*5-6);g.stroke()}g.restore()};
  for(let i=0;i<120;i++){const r=Math.sqrt(Math.random())*n*.47,a=Math.random()*7;leaf(n/2+Math.cos(a)*r,n/2+Math.sin(a)*r,1.2+Math.random()*1.1,Math.random()*7,88+Math.random()*22,24+Math.random()*16)}
  for(let i=0;i<9;i++){const x=n*.2+Math.random()*n*.6,y=n*.2+Math.random()*n*.6;for(let j=0;j<3;j++){const ox=x+(j-1)*9,oy=y+Math.abs(j-1)*4;g.fillStyle='#9fbf5a';g.beginPath();g.ellipse(ox,oy,7,10,0,0,7);g.fill();g.fillStyle='#8a5a2a';g.beginPath();g.ellipse(ox,oy-6,4.5,4,0,0,7);g.fill()}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function barkTex(){const C=noiseCanvas(128,(x,y)=>{const v=70+fbm(x*.08,y*.01,3)*60+(Math.random()-.5)*20;return[v*.95,v*.85,v*.72]});return tex(C,null,true)}
function signTex(lines,opt={}){const c=cnv(1024,opt.h||360),g=c.getContext('2d');g.fillStyle=opt.bg||'#f7f7f2';g.fillRect(0,0,c.width,c.height);g.strokeStyle=opt.fg||'#111';g.lineWidth=opt.bw||22;g.strokeRect(26,26,c.width-52,c.height-52);
  g.fillStyle=opt.fg||'#111';g.textAlign='center';g.textBaseline='middle';const L=lines.length;lines.forEach((t,i)=>{let fs=opt.fs||170;g.font=`bold ${fs}px "Arial Narrow",Arial,sans-serif`;while(g.measureText(t).width>c.width-120&&fs>40){fs-=6;g.font=`bold ${fs}px "Arial Narrow",Arial,sans-serif`}g.fillText(t,c.width/2,c.height*(i+.5)/L+6)});
  if(opt.strike){g.strokeStyle='#d01818';g.lineWidth=34;g.beginPath();g.moveTo(70,c.height-60);g.lineTo(c.width-70,60);g.stroke()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function roadTextTex(txt){const c=cnv(1024,512),g=c.getContext('2d');g.clearRect(0,0,1024,512);g.save();g.scale(1,2.3);g.fillStyle='rgba(240,240,232,.92)';g.textAlign='center';g.textBaseline='middle';let fs=200;g.font=`bold ${fs}px Arial,sans-serif`;while(g.measureText(txt).width>960&&fs>60){fs-=8;g.font=`bold ${fs}px Arial,sans-serif`}g.fillText(txt,512,111);g.restore();
  const id=g.getImageData(0,0,1024,512);for(let i=0;i<id.data.length;i+=4){if(id.data[i+3]&&Math.random()<.18)id.data[i+3]*=.4}g.putImageData(id,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function checkerTex(nx,ny){const c=cnv(nx*16,ny*16),g=c.getContext('2d');for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){g.fillStyle=(i+j)%2?'#111':'#f2f2f2';g.fillRect(i*16,j*16,16,16)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;return t}
function wallTex(plaster,win,floorsGround){const c=cnv(512),g=c.getContext('2d');g.fillStyle=plaster;g.fillRect(0,0,512,512);const im=g.getImageData(0,0,512,512);for(let i=0;i<im.data.length;i+=4){const n=(Math.random()-.5)*14;im.data[i]+=n;im.data[i+1]+=n;im.data[i+2]+=n}g.putImageData(im,0,0);
  g.fillStyle='rgba(0,0,0,.08)';g.fillRect(0,488,512,24);g.fillStyle='rgba(90,70,50,.12)';for(let i=0;i<6;i++)g.fillRect(Math.random()*512,300+Math.random()*200,3,120);
  for(let k=0;k<3;k++){const x=40+k*160,y=130,w=100,h=200;g.fillStyle='#f4f1ea';g.fillRect(x-8,y-8,w+16,h+20);const gr=g.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,'#5b6f80');gr.addColorStop(.5,'#26323c');gr.addColorStop(1,'#3d4a55');g.fillStyle=gr;g.fillRect(x,y,w,h);
    g.fillStyle=win;g.fillRect(x+w/2-3,y,6,h);g.fillRect(x,y+h*.38,w,6);g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.moveTo(x+6,y+6);g.lineTo(x+30,y+6);g.lineTo(x+6,y+60);g.fill();if(Math.random()<.5){g.fillStyle='rgba(220,200,170,.55)';g.fillRect(x+4,y+4,22,h-8)}
    g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x-10,y+h+12,w+20,6)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapT=THREE.RepeatWrapping;t.wrapS=THREE.RepeatWrapping;return t}
function plankTex(){const c=cnv(256),g=c.getContext('2d');for(let y=0;y<256;y+=16){const l=28+Math.random()*12;g.fillStyle=`hsl(25,${38+Math.random()*10}%,${l}%)`;g.fillRect(0,y,256,16);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,y+14,256,2);for(let i=0;i<14;i++){g.fillStyle='rgba(0,0,0,.08)';g.fillRect(Math.random()*256,y+Math.random()*12,40+Math.random()*80,1)}}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function stoneTex(){const c=cnv(256),g=c.getContext('2d');g.fillStyle='#6e6a62';g.fillRect(0,0,256,256);for(let y=0;y<256;y+=28)for(let x=-(y/28%2)*24;x<256;x+=48){const l=40+Math.random()*25;g.fillStyle=`hsl(35,${8+Math.random()*8}%,${l}%)`;g.beginPath();g.roundRect(x+2,y+2,44,24,6);g.fill()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function tinTex(col){const c=cnv(256,64),g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,256,64);for(let x=0;x<256;x+=10){g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x,0,3,64);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+6,0,3,64)}for(let i=0;i<14;i++){g.fillStyle='rgba(120,60,20,.18)';g.fillRect(Math.random()*256,Math.random()*64,12+Math.random()*30,4+Math.random()*10)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function nutTarpTex(){const c=cnv(512),g=c.getContext('2d');g.fillStyle='#2f5f8a';g.fillRect(0,0,512,512);for(let i=0;i<9000;i++){const x=10+Math.random()*492,y=10+Math.random()*492;g.fillStyle=`hsl(${24+Math.random()*10},${50+Math.random()*20}%,${26+Math.random()*16}%)`;g.beginPath();g.ellipse(x,y,4.2,3.6,Math.random()*3,0,7);g.fill();g.fillStyle='rgba(255,230,190,.3)';g.fillRect(x-1,y-2,2,1.5)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}

/* ---------------- fındık ocağı (çok gövdeli çalı) ---------------- */
function hazelGeos(cards){const stems=[],leaves=[];const C=new THREE.Vector3(0,2.25,0);
  for(let k=0;k<7;k++){const a=k/7*Math.PI*2+Math.random()*.5,tilt=.18+Math.random()*.2,h=2.1+Math.random()*.6;const g=new THREE.CylinderGeometry(.035,.065,h,5,1);g.translate(0,h/2,0);g.rotateZ(tilt);g.rotateY(a);g.translate(Math.cos(a)*.18,0,-Math.sin(a)*.18);stems.push(g)}
  const pos=[],nor=[],uv=[],col=[],idx=[];let v=0;const up=new THREE.Vector3(0,1,0);
  for(let c=0;c<cards;c++){const th=Math.random()*Math.PI*2,ph=Math.acos(1-Math.random()*1.55);const n=new THREE.Vector3(Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th));
    const ctr=new THREE.Vector3(n.x*1.85,n.y*1.45,n.z*1.85).add(C);let u=new THREE.Vector3().crossVectors(up,n);if(u.lengthSq()<.01)u.set(1,0,0);u.normalize();let w=new THREE.Vector3().crossVectors(n,u);const rot=Math.random()*6.28;const cu=u.clone().multiplyScalar(Math.cos(rot)).addScaledVector(w,Math.sin(rot)),cw=w.clone().multiplyScalar(Math.cos(rot)).addScaledVector(u,-Math.sin(rot));
    const s=1.25+Math.random()*.5;const corners=[[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]];
    for(const[a,b,uu,vv]of corners){const p=ctr.clone().addScaledVector(cu,a*s*.5).addScaledVector(cw,b*s*.5);pos.push(p.x,p.y,p.z);const nn=p.clone().sub(C);nn.x/=1.85;nn.y/=1.45;nn.z/=1.85;nn.normalize();nor.push(nn.x,nn.y,nn.z);uv.push(uu,vv);const ao=clamp(.45+(p.y-.6)/3.4,0.42,1.05);col.push(ao,ao,ao)}
    idx.push(v,v+1,v+2,v,v+2,v+3);v+=4}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));lg.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));lg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));lg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));lg.setIndex(idx);
  const core=new THREE.IcosahedronGeometry(1,1);core.scale(1.5,1.15,1.5);core.translate(0,2.2,0);{const p=core.attributes.position,cc=[];for(let i=0;i<p.count;i++){const a=clamp(.3+(p.getY(i)-1.2)/3,0.25,.6);cc.push(a,a,a)}core.setAttribute('color',new THREE.Float32BufferAttribute(cc,3))}
  return{stems:mergeGeos(stems.map(g=>g.toNonIndexed())),leaves:mergeGeos([lg,core.toNonIndexed()])}}

/* ---------------- yapılar ---------------- */
function hipRoof(w,d,h){const hw=w/2,hd=d/2,r=Math.max(0,(w-d)/2);const v=[[-hw,0,-hd],[hw,0,-hd],[hw,0,hd],[-hw,0,hd],[-r,h,0],[r,h,0]];const P=[];const tri=(a,b,c,u)=>{for(const k of[a,b,c])P.push(...v[k])};
  tri(0,4,1);tri(1,4,5);tri(1,5,2);tri(2,5,3);tri(3,5,4);tri(3,4,0);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
  const uv=[];for(let i=0;i<P.length;i+=3)uv.push((P[i]+P[i+2])*.25,P[i+1]*.6+(Math.abs(P[i+2])+Math.abs(P[i]))*.1);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g}
let MAT=null;function mats(){if(MAT)return MAT;MAT={};
  MAT.walls=['#efe9dc','#f3ead2','#e8e4dd','#f1dfc4','#e5ece6','#f4f0e8'].map(c=>new THREE.MeshStandardMaterial({map:wallTex(c,'#f4f1ea'),roughness:.9}));
  MAT.roofs=['#9c3426','#3f6e4a','#7f878d','#8a2f2f','#4a5f78'].map(c=>new THREE.MeshStandardMaterial({map:tinTex(c),roughness:.45,metalness:.55,side:THREE.DoubleSide}));
  MAT.plank=new THREE.MeshStandardMaterial({map:plankTex(),roughness:.85});MAT.stone=new THREE.MeshStandardMaterial({map:stoneTex(),roughness:.95});
  MAT.white=new THREE.MeshStandardMaterial({color:'#f2f2ee',roughness:.6});MAT.dark=new THREE.MeshStandardMaterial({color:'#2a2622',roughness:.8});MAT.door=new THREE.MeshStandardMaterial({color:'#6b4426',roughness:.6});
  MAT.metal=new THREE.MeshStandardMaterial({color:'#b9bec4',metalness:.8,roughness:.35});MAT.pole=new THREE.MeshStandardMaterial({color:'#8b8f88',roughness:.85});MAT.wood=new THREE.MeshStandardMaterial({color:'#6a4b30',roughness:.9});
  MAT.tarp=new THREE.MeshStandardMaterial({map:nutTarpTex(),roughness:.8,polygonOffset:true,polygonOffsetFactor:-4});MAT.lead=new THREE.MeshStandardMaterial({color:'#9aa2a8',metalness:.7,roughness:.35});
  return MAT}
function addShadow(o){o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});return o}
function house(kind){const M=mats();const g=new THREE.Group();const pick=a=>a[Math.floor(Math.random()*a.length)];
  if(kind==='serender'){const s=2.6;for(const x of[-1,1])for(const z of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,1.9,8),M.wood);p.position.set(x*s*.4,.95,z*s*.4);g.add(p);const d=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.08,14),M.stone);d.position.set(x*s*.4,1.92,z*s*.4);g.add(d)}
    const b=new THREE.Mesh(new THREE.BoxGeometry(s,2,s),M.plank);b.position.y=3;g.add(b);const r=new THREE.Mesh(hipRoof(s+1,s+1,1.6),pick(M.roofs));r.position.y=4;g.add(r);return{g:addShadow(g),r:2.6}}
  if(kind==='cami'){const w=9,d=12,h=6;const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M.walls[0]);b.position.y=h/2;g.add(b);const r=new THREE.Mesh(hipRoof(w+1.2,d+1.2,2.6),M.roofs[1]);r.position.y=h;r.rotation.y=Math.PI/2;g.add(r);
    const mn=new THREE.Group();const sh=new THREE.Mesh(new THREE.CylinderGeometry(.75,.85,17,12),M.white);sh.position.y=8.5;mn.add(sh);const bal=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.0,.5,14),M.white);bal.position.y=14;mn.add(bal);const sh2=new THREE.Mesh(new THREE.CylinderGeometry(.6,.7,4,12),M.white);sh2.position.y=19;mn.add(sh2);const cone=new THREE.Mesh(new THREE.ConeGeometry(.75,3.6,12),M.lead);cone.position.y=22.8;mn.add(cone);mn.position.set(w/2+1,0,d/2-1.5);g.add(mn);
    const dr=new THREE.Mesh(new THREE.BoxGeometry(1.8,2.6,.1),M.door);dr.position.set(0,1.3,d/2+.06);g.add(dr);return{g:addShadow(g),r:9}}
  if(kind==='kahve'){const w=9,d=6,h=3.2;const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),pick(M.walls));b.position.y=h/2;g.add(b);const r=new THREE.Mesh(hipRoof(w+1,d+1,1.4),M.roofs[0]);r.position.y=h;g.add(r);
    const aw=new THREE.Mesh(new THREE.BoxGeometry(w,.08,2.4),new THREE.MeshStandardMaterial({color:'#b8322a',roughness:.7}));aw.position.set(0,2.7,d/2+1.2);aw.rotation.x=.15;g.add(aw);
    const st=signTexSmall('KAHVEHANE');const sg=new THREE.Mesh(new THREE.PlaneGeometry(4,.8),new THREE.MeshStandardMaterial({map:st}));sg.position.set(0,3.6,d/2+.52);g.add(sg);
    for(let k=0;k<3;k++){const tb=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.05,14),M.white);tb.position.set(-3+k*3,.75,d/2+3);g.add(tb);const lg=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.75,6),M.metal);lg.position.set(-3+k*3,.37,d/2+3);g.add(lg);
      for(const s of[-1,1]){const ch=new THREE.Mesh(new THREE.BoxGeometry(.42,.06,.42),new THREE.MeshStandardMaterial({color:'#c9a35a'}));ch.position.set(-3+k*3+s*.75,.45,d/2+3);g.add(ch);const bk=new THREE.Mesh(new THREE.BoxGeometry(.06,.5,.42),ch.material);bk.position.set(-3+k*3+s*.96,.7,d/2+3);g.add(bk)}}
    return{g:addShadow(g),r:8}}
  const wood=kind==='ahsap';const w=7.5+Math.random()*3,d=6.5+Math.random()*2.5,fl=wood?2:(2+Math.floor(Math.random()*2)),fh=2.9;
  const plinth=new THREE.Mesh(new THREE.BoxGeometry(w+.3,4,d+.3),M.stone);plinth.position.y=-1.6;g.add(plinth);
  for(let f=0;f<fl;f++){const m=wood&&f>0?M.plank:pick(M.walls);const b=new THREE.Mesh(new THREE.BoxGeometry(w,fh,d),m);b.position.y=.4+fh*f+fh/2;g.add(b);if(wood&&f>0){for(const s of[-1,1]){const wn=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.4),new THREE.MeshStandardMaterial({color:'#2c3840',roughness:.1,metalness:.4}));wn.position.set(s*w*.25,.4+fh*f+fh/2,d/2+.02);g.add(wn);const fr=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.6),M.white);fr.position.set(s*w*.25,.4+fh*f+fh/2,d/2+.01);g.add(fr)}}}
  const H=.4+fh*fl;const slab=new THREE.Mesh(new THREE.BoxGeometry(w+.5,.22,d+.5),M.white);slab.position.y=H;g.add(slab);const r=new THREE.Mesh(hipRoof(w+1.4,d+1.4,1.8+Math.random()*.8),pick(M.roofs));r.position.y=H+.1;g.add(r);
  const ch=new THREE.Mesh(new THREE.BoxGeometry(.6,1.6,.6),M.walls[0]);ch.position.set(w*.25,H+1.4,-d*.2);g.add(ch);
  if(fl>=2){const bw=w*.62;const bal=new THREE.Mesh(new THREE.BoxGeometry(bw,.18,1.4),M.white);bal.position.set(0,.4+fh,d/2+.7);g.add(bal);for(let k=0;k<=Math.floor(bw/.3);k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.05,.9,.05),wood?M.wood:M.metal);b.position.set(-bw/2+k*.3,.4+fh+.5,d/2+1.35);g.add(b)}const rail=new THREE.Mesh(new THREE.BoxGeometry(bw,.07,.07),wood?M.wood:M.metal);rail.position.set(0,.4+fh+.95,d/2+1.35);g.add(rail)}
  const dr=new THREE.Mesh(new THREE.BoxGeometry(1.1,2.2,.1),M.door);dr.position.set(-w*.25,.4+1.1,d/2+.06);g.add(dr);
  return{g:addShadow(g),r:Math.max(w,d)*.62}}
function signTexSmall(t){const c=cnv(512,102),g=c.getContext('2d');g.fillStyle='#1e3d6e';g.fillRect(0,0,512,102);g.fillStyle='#fff';g.font='bold 62px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,256,54);const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;return x}
function placeBasis(o,pos,xAxis,yAxis,zAxis){const m=new THREE.Matrix4().makeBasis(xAxis,yAxis,zAxis);m.setPosition(pos);o.matrixAutoUpdate=false;o.matrix.copy(m);o.matrixWorldNeedsUpdate=true;return o}

/* ---------------- dünyayı kur ---------------- */
export function buildWorld(scene,Q){buildTrack();const N=T.N,hw=T.halfW;const hi=Q==='hi';
  // --- yol
  const roadMat=asphaltTex(Q);roadMat.polygonOffset=true;roadMat.polygonOffsetFactor=-2;roadMat.polygonOffsetUnits=-2;
  {const pos=[],uv=[],idx=[];let v=0;for(let i=0;i<N;i++){const P=T.pts[i];for(const s of[-1,1]){const w=hw*s;pos.push(P.p.x+P.r.x*w,P.p.y+w*Math.sin(P.bank),P.p.z+P.r.z*w);uv.push(s<0?0:1,i*T.seg/14)}if(i<N-1)idx.push(v,v+1,v+2,v+1,v+3,v+2);v+=2}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,roadMat);m.receiveShadow=true;scene.add(m)}
  // --- yol kenarı şeridi + uzak arazi (aynı malzeme, dünya koordinatlı doku)
  const G=grassTex();const terMat=new THREE.MeshStandardMaterial({vertexColors:true,map:G.map,normalMap:G.nm,roughness:.95});
  terMat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvec4 wpX=modelMatrix*vec4(position,1.0);\n#ifdef USE_MAP\nvMapUv=wpX.xz*0.33;\n#endif\n#ifdef USE_NORMALMAP\nvNormalMapUv=wpX.xz*0.33;\n#endif')};
  const cGrass=new THREE.Color('#6c8f3e'),cGrass2=new THREE.Color('#87a24a'),cDirt=new THREE.Color('#7d6448'),cGravel=new THREE.Color('#8e8578'),cDark=new THREE.Color('#33461f'),cDitch=new THREE.Color('#4d4535');
  const offs=[.02,.7,1.4,1.75,2.5,3.6,5,7.5,11,16,22,30,40,50,62];
  const colAt=(o,x,z,u)=>{const c=cGrass.clone().lerp(cGrass2,clamp(fbm(x*.03,z*.03,3)+.5,0,1));if(o<1.45)return cGravel.clone().lerp(cDirt,clamp(fbm(x*.2,z*.2,2)+.3,0,1)*.6);if(o<2.6&&u>.5)return cDitch.clone();if(o<4)c.lerp(cDirt,.35);c.lerp(cDark,clamp(fbm(x*.015+9,z*.015,3)+.15,0,1)*.45);return c};
  for(let c0=0;c0<N-1;c0+=240){const pos=[],col=[],idx=[];let v=0;const c1=Math.min(N-1,c0+240);
    for(const s of[-1,1]){const base=v;let rows=0;for(let i=c0;i<=c1;i+=2){const P=T.pts[i];const cv=T.cov[s>0?1:0][i];const u=(s*P.up+1)/2;
        for(const o of offs){const l=Math.min(hw+o,cv);const x=P.p.x+P.r.x*l*s,z=P.p.z+P.r.z*l*s;let y=hAt(i,l*s,x,z);if(o<.05)y=P.p.y+s*hw*Math.sin(P.bank)-.03;pos.push(x,y,z);const cc=colAt(o,x,z,u);col.push(cc.r,cc.g,cc.b)}rows++}
      const W=offs.length;for(let r=0;r<rows-1;r++)for(let j=0;j<W-1;j++){const a=base+r*W+j,b=a+1,c=a+W,d=c+1;s>0?idx.push(a,b,c,b,d,c):idx.push(a,c,b,b,c,d)}v=base+rows*W}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,terMat);m.receiveShadow=true;scene.add(m)}
  {let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const P of T.pts){x0=Math.min(x0,P.p.x);x1=Math.max(x1,P.p.x);z0=Math.min(z0,P.p.z);z1=Math.max(z1,P.p.z)}const M=420;x0-=M;x1+=M;z0-=M;z1+=M;const res=hi?12:16;const nx=Math.ceil((x1-x0)/res),nz=Math.ceil((z1-z0)/res);
    const g=new THREE.PlaneGeometry(nx*res,nz*res,nx,nz);g.rotateX(-Math.PI/2);g.translate((x0+x1)/2,0,(z0+z1)/2);const p=g.attributes.position;const col=[];
    for(let k=0;k<p.count;k++){const x=p.getX(k),z=p.getZ(k);const i=nearestCoarse(x,z);const P=T.pts[i];const dx=x-P.p.x,dz=z-P.p.z;let lat=dx*P.r.x+dz*P.r.z;const fw=dx*P.t.x+dz*P.t.z;let y,push=0;
      if((i===N-1&&fw>2)||(i===0&&fw<-2)){const e=Math.hypot(lat,fw);y=hAt(i,(lat>=0?1:-1)*e,x,z);if(e<30)y=Math.min(y,P.p.y-1.5)}else{y=hAt(i,lat,x,z);const cv=T.cov[lat>=0?1:0][i];push=-8*(1-smooth(cv-12,cv,Math.abs(lat)))}
      p.setY(k,y+push);const c=cGrass.clone().lerp(cGrass2,clamp(fbm(x*.01,z*.01,3)+.5,0,1)).lerp(cDark,clamp(fbm(x*.006+4,z*.006,3)+.2,0,1)*.5);col.push(c.r,c.g,c.b)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();const m=new THREE.Mesh(g,terMat);m.receiveShadow=true;scene.add(m)}
  // --- köy bölgeleri (bahçe sıklığı için)
  const inVillage=i=>T.vil.some(v=>Math.abs(i-v.i)<95);const vilNear=i=>T.vil.find(v=>Math.abs(i-v.i)<95);
  const occ=[];const free=(x,z,r)=>occ.every(o=>(o.x-x)**2+(o.z-z)**2>(o.r+r)**2);
  // --- köyler: evler, cami, serender, kahvehane, fındık sergisi, park etmiş araç, tabelalar, yol yazısı
  reseed(77);const tarpGeo=new THREE.PlaneGeometry(4,6);
  T.vil.forEach((V,vi)=>{const list=['ev','ev','ev','ahsap','ev','serender','ev','ahsap','ev'];if([2,4,6].includes(vi))list.push('cami');if(vi===8||vi===3)list.push('kahve');
    let tries=0;for(const kind of list){let ok=false;while(!ok&&tries++<200){const i=clamp(V.i+Math.round((rnd()-.5)*170),5,N-5);const s=rnd()<.5?-1:1;const P=T.pts[i];const e=hw+(kind==='serender'?6:9)+rnd()*(kind==='cami'?14:20);if(e>T.cov[s>0?1:0][i]-4)continue;
        const x=P.p.x+P.r.x*e*s,z=P.p.z+P.r.z*e*s;const H=house(kind);if(!free(x,z,H.r))continue;occ.push({x,z,r:H.r});const y=hAt(i,e*s,x,z);H.g.position.set(x,y-.05,z);H.g.rotation.y=Math.atan2(-P.r.x*s,-P.r.z*s);scene.add(H.g);ok=true}}
    // fındık sergisi
    for(let k=0;k<2;k++){const i=clamp(V.i+Math.round((rnd()-.5)*120),5,N-5),s=rnd()<.5?-1:1,P=T.pts[i],e=hw+4.2;const x=P.p.x+P.r.x*e*s,z=P.p.z+P.r.z*e*s;if(!free(x,z,3.5))continue;occ.push({x,z,r:3.5});const m=new THREE.Mesh(tarpGeo,mats().tarp);m.receiveShadow=true;placeBasis(m,new THREE.Vector3(x,hAt(i,e*s,x,z)+.06,z),P.r,P.t,new THREE.Vector3().crossVectors(P.r,P.t));scene.add(m)}
    // park etmiş araç
    if(vi>0&&vi<8){const i=clamp(V.i+Math.round((rnd()-.3)*80),5,N-5),s=rnd()<.5?-1:1,P=T.pts[i],e=hw+3.3;const x=P.p.x+P.r.x*e*s,z=P.p.z+P.r.z*e*s;if(free(x,z,3)){occ.push({x,z,r:3});const vid=VEH_IDS[Math.floor(rnd()*VEH_IDS.length)];const A=buildVehicle(vid,COLORS[Math.floor(rnd()*COLORS.length)],null);A.g.position.set(x,hAt(i,e*s,x,z)+.02,z);A.g.rotation.y=Math.atan2(P.t.x,P.t.z)+(rnd()<.5?0:Math.PI);A.g.traverse(o=>{if(o.isMesh)o.castShadow=hi});scene.add(A.g);T.props.push({x,z,r:2.6})}}
    // giriş ve çıkış tabelası (yolun sağında), yola boyalı köy adı
    const sign=(i,lines,opt,side=1)=>{const P=T.pts[clamp(i,0,N-1)];const l=(hw+1.7)*side;const x=P.p.x+P.r.x*l,z=P.p.z+P.r.z*l;const y=hAt(P===T.pts[0]?0:clamp(i,0,N-1),l,x,z);const grp=new THREE.Group();
      for(const o of[-.75,.75]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,2.6,8),mats().metal);post.position.set(o,1.3,0);grp.add(post)}
      const pl=new THREE.Mesh(new THREE.PlaneGeometry(2.3,.81),new THREE.MeshStandardMaterial({map:signTex(lines,opt),roughness:.5}));pl.position.y=2.25;pl.position.z=.03;grp.add(pl);const bk=new THREE.Mesh(new THREE.PlaneGeometry(2.3,.81),new THREE.MeshStandardMaterial({color:'#8a8f94',metalness:.6,roughness:.5}));bk.position.y=2.25;bk.rotation.y=Math.PI;grp.add(bk);
      const back=P.t.clone().negate();placeBasis(grp,new THREE.Vector3(x,y,z),side>0?P.r.clone():P.r.clone(),new THREE.Vector3(0,1,0),back);grp.traverse(o=>{if(o.isMesh)o.castShadow=hi});scene.add(grp)};
    if(vi>0)sign(V.i-75,[V.up]);if(vi<8)sign(V.i+75,[V.up],{strike:true});
    if(vi>0){const i=clamp(V.i-48,0,N-1),P=T.pts[i];const m=new THREE.Mesh(new THREE.PlaneGeometry(hw*1.6,10),new THREE.MeshStandardMaterial({map:roadTextTex(V.up),transparent:true,roughness:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));
      placeBasis(m,new THREE.Vector3(P.p.x,P.p.y+.03,P.p.z),P.r,P.t,new THREE.Vector3(0,1,0));scene.add(m)}
    if(vi===0){sign(T.iStart+140,['ÖTEKAVLİ  '+((T.iFin-T.iStart)*T.seg/1000).toFixed(1).replace('.',',')+' km','ESKİTAM  '+((T.vil[1].i-T.iStart-140)*T.seg/1000).toFixed(1).replace('.',',')+' km'],{bg:'#1e4d8c',fg:'#ffffff',h:420,fs:120,bw:14})}
  });
  // --- korkuluk: yamacın aşağı indiği tarafta, köy dışında
  {const postG=new THREE.BoxGeometry(.12,.85,.12);const cnt=[];for(let i=0;i<N;i++){const P=T.pts[i];if(inVillage(i)||i<T.iStart+20)continue;if(P.up<-.25){T.railL[i]=1}if(P.up>.25){T.railR[i]=1}}
    const posts=new THREE.InstancedMesh(postG,mats().metal,Math.ceil(N/3)*2);let pc=0;const m4=new THREE.Matrix4();
    for(const side of[-1,1]){const R=side>0?T.railR:T.railL;const rp=[],ri=[];let rv=0,open=false;for(let i=0;i<N;i++){if(!R[i]){open=false;continue}const P=T.pts[i];const l=(hw+1.25)*side;const x=P.p.x+P.r.x*l,z=P.p.z+P.r.z*l,y=P.p.y+side*hw*Math.sin(P.bank);
        if(i%3===0&&pc<posts.count){m4.makeTranslation(x,y+.4,z);posts.setMatrixAt(pc++,m4)}for(const h of[.5,.82])rp.push(x,y+h,z);if(open)ri.push(rv-2,rv,rv-1,rv-1,rv,rv+1);rv+=2;open=true}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));g.setIndex(ri);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:'#d4d8dc',metalness:.85,roughness:.28,side:THREE.DoubleSide}));m.castShadow=hi;scene.add(m)}
    posts.count=pc;posts.castShadow=hi;scene.add(posts)}
  // --- elektrik direkleri ve teller
  {const poleG=new THREE.CylinderGeometry(.11,.15,8.5,8);const armG=new THREE.BoxGeometry(1.8,.1,.1);const tops=[];const pls=new THREE.InstancedMesh(poleG,mats().pole,Math.ceil(N/36)+2),arms=new THREE.InstancedMesh(armG,mats().wood,Math.ceil(N/36)+2);let k=0;const m4=new THREE.Matrix4(),q=new THREE.Quaternion();
    for(let i=4;i<N;i+=36){const P=T.pts[i];const s=P.up>0?1:-1;const l=(hw+3.2)*s;const x=P.p.x+P.r.x*l,z=P.p.z+P.r.z*l;const y=hAt(i,l,x,z);q.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(P.r.x,P.r.z)+Math.PI/2);
      m4.compose(new THREE.Vector3(x,y+4.25,z),q,new THREE.Vector3(1,1,1));pls.setMatrixAt(k,m4);m4.compose(new THREE.Vector3(x,y+8.1,z),q,new THREE.Vector3(1,1,1));arms.setMatrixAt(k,m4);k++;tops.push({x,y:y+8.2,z,r:P.r,s})}
    pls.count=arms.count=k;pls.castShadow=hi;scene.add(pls,arms);const lp=[];for(let j=0;j<tops.length-1;j++){const a=tops[j],b=tops[j+1];if(Math.hypot(a.x-b.x,a.z-b.z)>70)continue;for(const o of[-.8,0,.8]){for(let t=0;t<8;t++){const t0=t/8,t1=(t+1)/8;const pa=(u)=>[lerp(a.x,b.x,u)+a.r.x*o,lerp(a.y,b.y,u)-Math.sin(u*Math.PI)*1.1,lerp(a.z,b.z,u)+a.r.z*o];lp.push(...pa(t0),...pa(t1))}}}
    const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));scene.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:'#222'})))}
  // --- başlangıç ve finiş takları, damalı çizgiler
  const arch=(i,text,col)=>{const P=T.pts[i];const g=new THREE.Group();for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.45,7,.45),new THREE.MeshStandardMaterial({color:col,roughness:.6}));p.position.set(s*(hw+1.4),3.5,0);g.add(p)}
    const c=cnv(1024,128),x=c.getContext('2d');x.fillStyle=col;x.fillRect(0,0,1024,128);x.fillStyle='#fff6dc';x.font='bold 84px Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,512,68);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    const b=new THREE.Mesh(new THREE.BoxGeometry(hw*2+3.4,1.4,.25),[0,0,0,0,1,1].map(k=>k?new THREE.MeshStandardMaterial({map:t,roughness:.6}):new THREE.MeshStandardMaterial({color:col})));b.position.y=6.4;g.add(b);
    placeBasis(g,P.p.clone(),P.r,new THREE.Vector3(0,1,0),P.t.clone().negate());g.traverse(o=>{if(o.isMesh)o.castShadow=hi});scene.add(g);
    const ln=new THREE.Mesh(new THREE.PlaneGeometry(hw*2,1.6),new THREE.MeshStandardMaterial({map:checkerTex(14,2),roughness:.7,polygonOffset:true,polygonOffsetFactor:-6}));placeBasis(ln,new THREE.Vector3(P.p.x,P.p.y+.03,P.p.z),P.r,P.t,new THREE.Vector3(0,1,0));scene.add(ln)};
  arch(T.iStart,'ÇALTUMAR · START','#2f6a3a');arch(T.iFin,'ÖTEKAVLİ · FİNİŞ','#8a2a1e');
  // yol sonu: Ötekavli meydanı duvarı
  {const P=T.pts[N-1];const w=new THREE.Mesh(new THREE.BoxGeometry(hw*2+4,1.1,1),mats().stone);placeBasis(w,P.p.clone().addScaledVector(P.t,1.2).add(new THREE.Vector3(0,.5,0)),P.r,new THREE.Vector3(0,1,0),P.t.clone().negate());scene.add(w)}
  {const P=T.pts[T.iFin+6];const s=1,l=(hw+1.9)*s;T.finSpot={x:P.p.x+P.r.x*l,z:P.p.z+P.r.z*l,y:hAt(T.iFin+6,l,P.p.x+P.r.x*l,P.p.z+P.r.z*l),face:Math.atan2(-P.r.x*s-P.t.x*.6,-P.r.z*s-P.t.z*.6),r:P.r,t:P.t}}
  // --- fındık bahçeleri: yakında yapraklı ocaklar, uzakta yuvarlak kümeler (parça parça, görünmeyen kısım çizilmez)
  reseed(4242);const leafMat=new THREE.MeshStandardMaterial({map:leafAtlas(),alphaTest:.42,side:THREE.DoubleSide,vertexColors:true,roughness:.78});const stemMat=new THREE.MeshStandardMaterial({map:barkTex(),roughness:.95});
  const HG=hazelGeos(hi?30:18);const farG=new THREE.IcosahedronGeometry(1,1);farG.scale(2.1,1.6,2.1);farG.translate(0,1.9,0);const farMat=new THREE.MeshStandardMaterial({color:'#4f7a2c',roughness:.9,flatShading:false});
  const near=[],far=[];
  for(let i=6;i<N-4;i+=4){const P=T.pts[i];const vz=vilNear(i);for(const s of[-1,1]){const cv=T.cov[s>0?1:0][i];
      for(let e=hw+8+((i/4)%2)*2.5;e<190;e+=e<80?5:6.5){const jx=(rnd()-.5)*1.4,jz=(rnd()-.5)*1.4;if(fbm(i*.01+s*7,e*.02,3)<-.32)continue;if(vz&&e<45&&rnd()<.8)continue;const l=e*s;const x=P.p.x+P.r.x*l+jx,z=P.p.z+P.r.z*l+jz;if(occ.length&&!free(x,z,2.4))continue;if(T.props.length&&!T.props.every(o=>(o.x-x)**2+(o.z-z)**2>16))continue;
        const y=e<cv-1?hAt(i,l,x,z):groundAt(x,z);(e<(hi?82:62)?near:far).push([x,y,z,i])}}}
  const chunk=(arr,make)=>{const by=new Map();for(const a of arr){const k=Math.floor(a[3]/220);if(!by.has(k))by.set(k,[]);by.get(k).push(a)}for(const L of by.values())make(L)};
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),ps=new THREE.Vector3(),cc=new THREE.Color();
  chunk(near,L=>{const lv=new THREE.InstancedMesh(HG.leaves,leafMat,L.length),st=new THREE.InstancedMesh(HG.stems,stemMat,L.length);L.forEach((a,k)=>{const s=.85+rnd()*.45;q.setFromAxisAngle(new THREE.Vector3(0,1,0),rnd()*6.28);ps.set(a[0],a[1]-.1,a[2]);sc.set(s,s*(.9+rnd()*.25),s);m4.compose(ps,q,sc);lv.setMatrixAt(k,m4);st.setMatrixAt(k,m4);cc.setHSL(.23+rnd()*.05,.35+rnd()*.25,.42+rnd()*.14);lv.setColorAt(k,cc)});
    lv.computeBoundingSphere();st.computeBoundingSphere();lv.castShadow=hi;lv.receiveShadow=true;st.castShadow=false;scene.add(lv,st)});
  chunk(far,L=>{const m=new THREE.InstancedMesh(farG,farMat,L.length);L.forEach((a,k)=>{const s=.85+rnd()*.5;q.setFromAxisAngle(new THREE.Vector3(0,1,0),rnd()*6.28);ps.set(a[0],a[1],a[2]);sc.set(s,s,s);m4.compose(ps,q,sc);m.setMatrixAt(k,m4);cc.setHSL(.24+rnd()*.05,.38+rnd()*.2,.32+rnd()*.1);m.setColorAt(k,cc)});m.computeBoundingSphere();scene.add(m)});
  // --- seyrek kestane / kızılağaç ağaçları
  {const tr=[];for(let i=10;i<N;i+=55){for(const s of[-1,1]){if(rnd()<.45)continue;const e=hw+14+rnd()*60,l=e*s,P=T.pts[i],x=P.p.x+P.r.x*l,z=P.p.z+P.r.z*l;if(!free(x,z,4))continue;tr.push([x,groundAt(x,z),z])}}
    const trunk=new THREE.CylinderGeometry(.22,.38,7,7);trunk.translate(0,3.5,0);const crown=hazelGeos(hi?40:22).leaves;crown.scale(1.9,2.4,1.9);crown.translate(0,1.8,0);
    const tI=new THREE.InstancedMesh(trunk,stemMat,tr.length),cI=new THREE.InstancedMesh(crown,leafMat,tr.length);tr.forEach((a,k)=>{const s=.9+rnd()*.5;q.setFromAxisAngle(new THREE.Vector3(0,1,0),rnd()*6);m4.compose(ps.set(a[0],a[1],a[2]),q,sc.set(s,s,s));tI.setMatrixAt(k,m4);cI.setMatrixAt(k,m4);cc.setHSL(.27,.4,.34+rnd()*.1);cI.setColorAt(k,cc)});cI.castShadow=hi;tI.castShadow=hi;scene.add(tI,cI)}
  return T}
