/* Fındık Rallisi — gerçek ölçülerle koddan üretilen araçlar.
   Gövde: yan profil + cam hattı + plan genişliği eğrilerinden kesitlerle örülür (loft).
   Ölçüler gerçek araçlardan: Corolla sedan, Golf hatchback, 4 serisi coupe, MX-5 cabrio,
   Sharan minivan, Transit minibüs, Hilux çift kabin pikap, 50 bg bahçe traktörü. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/jsm/geometries/RoundedBoxGeometry.js';
import {GLTFLoader} from './vendor/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/jsm/libs/meshopt_decoder.module.js';

const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
/* monoton kübik ara değer (taşma yapmaz) */
function mono(P){const n=P.length,x=P.map(p=>p[0]),y=P.map(p=>p[1]),dl=[],m=new Array(n);
  for(let i=0;i<n-1;i++)dl[i]=(y[i+1]-y[i])/(x[i+1]-x[i]);m[0]=dl[0];m[n-1]=dl[n-2];
  for(let i=1;i<n-1;i++)m[i]=dl[i-1]*dl[i]<=0?0:(dl[i-1]+dl[i])/2;
  for(let i=0;i<n-1;i++){if(dl[i]===0){m[i]=0;m[i+1]=0;continue}const a=m[i]/dl[i],b=m[i+1]/dl[i],s=a*a+b*b;if(s>9){const t=3/Math.sqrt(s);m[i]=t*a*dl[i];m[i+1]=t*b*dl[i]}}
  return t=>{if(t<=x[0])return y[0];if(t>=x[n-1])return y[n-1];let i=0;while(t>x[i+1])i++;const h=x[i+1]-x[i],s=(t-x[i])/h,s2=s*s,s3=s2*s;
    return(2*s3-3*s2+1)*y[i]+(s3-2*s2+s)*h*m[i]+(-2*s3+3*s2)*y[i+1]+(s3-s2)*h*m[i+1]}}
const inR=(d,r)=>r&&d>=r[0]&&d<=r[1],inAny=(d,L)=>L&&L.some(r=>inR(d,r));

/* ---------------- araç tanımları (metre) ---------------- */
export const VEHICLES={
  sedan:{name:'Sedan',ref:'Aile sedanı',L:4.63,W:1.78,H:1.43,wb:2.70,fo:0.92,wr:0.315,ww:0.215,sill:0.20,rim:'s5',
    top:[[0,.60],[.08,.73],[.35,.85],[1.20,.97],[1.55,1.19],[1.98,1.41],[2.55,1.43],[3.05,1.36],[3.62,1.04],[3.90,1.02],[4.52,.99],[4.63,.86]],
    belt:[[0,.86],[1.2,.94],[3.6,1.02],[4.63,1.0]],hw:[[0,.78],[.12,.90],[.45,.97],[1.0,1],[3.6,1],[4.2,.97],[4.5,.92],[4.63,.84]],hr:.74,
    ws:[1.20,1.98],rw:[3.05,3.62],side:[[1.50,2.62],[2.72,3.38]],doors:[1.32,2.67,3.55],handles:[2.45,3.4],seat:2.35,hood:1.16,trunk:3.68},
  hatch:{name:'Hatchback',ref:'Kompakt hatchback',L:4.28,W:1.79,H:1.46,wb:2.62,fo:0.89,wr:0.32,ww:0.225,sill:0.20,rim:'s5',
    top:[[0,.62],[.08,.75],[.35,.87],[1.02,1.00],[1.35,1.22],[1.80,1.44],[2.6,1.46],[3.45,1.41],[3.80,1.13],[4.0,1.03],[4.22,.93],[4.28,.80]],
    belt:[[0,.88],[1.0,.95],[3.4,1.03],[4.28,1.0]],hw:[[0,.78],[.12,.90],[.45,.97],[1.0,1],[3.3,1],[3.9,.97],[4.15,.93],[4.28,.86]],hr:.75,
    ws:[1.02,1.80],rw:[3.45,3.96],side:[[1.32,2.45],[2.56,3.34]],doors:[1.25,2.50,3.42],handles:[2.3,3.2],seat:2.15,hood:.98,trunk:3.42},
  coupe:{name:'Coupe',ref:'Spor coupe',L:4.77,W:1.85,H:1.38,wb:2.85,fo:0.86,wr:0.34,ww:0.245,sill:0.17,rim:'s10',
    top:[[0,.57],[.08,.69],[.4,.79],[1.45,.95],[1.85,1.17],[2.40,1.37],[2.95,1.36],[3.4,1.22],[4.05,1.0],[4.65,.97],[4.77,.84]],
    belt:[[0,.82],[1.45,.92],[3.9,.99],[4.77,.98]],hw:[[0,.80],[.12,.91],[.45,.98],[1.1,1],[3.7,1],[4.3,.97],[4.6,.92],[4.77,.85]],hr:.70,
    ws:[1.45,2.40],rw:[3.0,4.05],side:[[1.80,3.30]],doors:[1.60,2.98],handles:[2.85],seat:2.65,hood:1.41,trunk:4.1},
  cabrio:{name:'Cabrio',ref:'Üstü açık roadster',L:3.92,W:1.73,H:1.23,wb:2.31,fo:0.80,wr:0.31,ww:0.205,sill:0.17,rim:'s5',
    top:[[0,.55],[.08,.66],[.35,.74],[1.30,.86],[1.62,1.03],[1.80,1.20],[1.86,1.20],[1.94,.88],[3.0,.88],[3.7,.86],[3.92,.78]],
    belt:[[0,.80],[1.3,.86],[3.92,.86]],hw:[[0,.80],[.12,.91],[.45,.98],[1.0,1],[3.2,1],[3.6,.97],[3.82,.91],[3.92,.84]],hr:.76,
    ws:[1.30,1.94],side:[],open:[1.96,3.02],doors:[1.45,2.78],handles:[2.6],seat:2.42,hood:1.27,trunk:3.12,hoops:true},
  minivan:{name:'Minivan',ref:'7 kişilik minivan',L:4.85,W:1.90,H:1.72,wb:2.92,fo:0.95,wr:0.33,ww:0.225,sill:0.23,rim:'s5',
    top:[[0,.68],[.08,.81],[.45,.95],[1.05,1.08],[1.60,1.48],[2.05,1.70],[3.8,1.72],[4.6,1.68],[4.72,1.55],[4.80,1.12],[4.85,.96]],
    belt:[[0,.95],[1.05,1.05],[4.6,1.12],[4.85,1.10]],hw:[[0,.80],[.12,.91],[.5,.97],[1.0,1],[4.3,1],[4.7,.97],[4.85,.92]],hr:.82,
    ws:[1.05,2.05],rw:[4.60,4.80],side:[[1.55,2.70],[2.82,3.85],[3.96,4.52]],doors:[1.45,2.76,3.90],handles:[2.55,2.95],seat:2.25,hood:1.0,trunk:4.8,rails:true},
  minibus:{name:'Minibüs',ref:'Yüksek tavan minibüs',L:5.53,W:2.06,H:2.45,wb:3.30,fo:1.05,wr:0.35,ww:0.235,sill:0.30,rim:'steel',
    top:[[0,.78],[.08,.92],[.4,1.05],[.85,1.14],[1.10,1.40],[1.60,2.30],[1.95,2.45],[5.40,2.45],[5.53,2.30]],
    belt:[[0,1.05],[.85,1.13],[5.53,1.18]],hw:[[0,.82],[.12,.92],[.5,.98],[1.0,1],[5.3,1],[5.53,.95]],hr:.88,
    ws:[.85,1.95],side:[[1.35,2.15],[2.32,3.15],[3.30,4.15],[4.30,5.25]],doors:[1.25,2.22,3.22],handles:[2.05,2.45],seat:1.75,hood:.82,trunk:5.5,rearWin:true,clad:true},
  pikap:{name:'Pikap',ref:'Çift kabin pikap',L:5.33,W:1.86,H:1.82,wb:3.09,fo:0.93,wr:0.39,ww:0.265,sill:0.42,rim:'s6',
    top:[[0,.86],[.08,.99],[.45,1.10],[1.40,1.22],[1.80,1.55],[2.15,1.80],[3.05,1.80],[3.12,1.70],[3.20,1.25],[5.25,1.23],[5.33,1.12]],
    belt:[[0,1.12],[1.4,1.20],[5.33,1.24]],hw:[[0,.80],[.12,.91],[.5,.97],[1.0,1],[5.1,1],[5.33,.96]],hr:.76,
    ws:[1.40,2.15],rw:[3.04,3.20],side:[[1.75,2.55],[2.66,3.02]],doors:[1.62,2.60,3.08],handles:[2.42,2.95],seat:2.40,hood:1.36,bed:[3.24,5.28],trunk:5.3,clad:true},
  traktor:{name:'Traktör',ref:'Bahçe traktörü (50 bg)',L:3.75,W:1.95,H:2.65,wb:2.10,fo:0.70,wr:0.74,ww:0.42,tractor:true},
};
export const VEH_IDS=['sedan','hatch','coupe','cabrio','minivan','minibus','pikap','traktor'];
export const COLORS=['#c21f2f','#1f4f9a','#e9ebef','#1b1c1f','#7d8590','#2f7d4a','#d9822b','#7a3fc4','#f0c419','#6ea9d6'];

/* ---------------- dokular ---------------- */
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function normFromHeight(src,str){const w=src.width,h=src.height,g=src.getContext('2d').getImageData(0,0,w,h).data,o=cv(w,h),oc=o.getContext('2d'),id=oc.createImageData(w,h);
  const H=(x,y)=>g[((((y%h)+h)%h)*w+(((x%w)+w)%w))*4]/255;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(H(x+1,y)-H(x-1,y))*str,dy=(H(x,y+1)-H(x,y-1))*str,l=Math.hypot(dx,dy,1),i=(y*w+x)*4;id.data[i]=(-dx/l*.5+.5)*255;id.data[i+1]=(dy/l*.5+.5)*255;id.data[i+2]=(1/l*.5+.5)*255;id.data[i+3]=255}
  oc.putImageData(id,0,0);return o}
const texCache={};
/* kapı aralıkları, kollar, kaput ve bagaj çizgileri: renk + kabartma haritası */
function bodyDetail(id,S){if(texCache[id])return texCache[id];const W=1024,H=512;const c=cv(W,H),g=c.getContext('2d'),h=cv(W,H),hg=h.getContext('2d');
  g.fillStyle='#ececec';g.fillRect(0,0,W,H);hg.fillStyle='#fff';hg.fillRect(0,0,W,H);
  const U=d=>d/S.L*W,Vy=v=>(1-v)*H;
  const line=(x0,y0,x1,y1,w=3)=>{for(const[ctx,col]of[[g,'rgba(25,25,28,.75)'],[hg,'#000']]){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()}};
  // yan taraflar: sağ v 0..0.36, sol v 0.64..1
  for(const side of[0,1]){const v0=side?0.64:0,v1=side?1:0.36;
    for(const d of S.doors||[])line(U(d),Vy(v0),U(d+(side?-0.02:0.02)),Vy(v1));
    for(const d of S.handles||[]){const vy=side?0.835:0.165;for(const[ctx,col]of[[g,'#3a3c40'],[hg,'#555']]){ctx.fillStyle=col;ctx.fillRect(U(d)-14,Vy(vy)-4,28,8)}g.fillStyle='rgba(255,255,255,.7)';g.fillRect(U(d)-12,Vy(vy)-4,24,2)}
    {const vb=side?0.8:0.2;g.fillStyle='#16171a';g.fillRect(0,Vy(vb)-4,W,8);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(0,Vy(vb)+(side?-4:3),W,1.5)}
    // karakter çizgisi
    const vc=side?0.89:0.11;g.fillStyle='rgba(255,255,255,.9)';g.fillRect(0,Vy(vc)-1,W,2);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,Vy(vc)+1,W,2);hg.fillStyle='#ddd';hg.fillRect(0,Vy(vc)+1,W,2);
    if(S.clad){g.fillStyle='#2a2b2e';const a=side?0.975:0,b=side?1:0.025;g.fillRect(0,Vy(b),W,Vy(a)-Vy(b))}
    // depo kapağı
    const fd=S.L-S.fo-S.wb+0.35+(S.wb*0.18);if(side){g.strokeStyle='rgba(25,25,28,.6)';g.lineWidth=2;g.beginPath();g.arc(U(S.L-1.05),Vy(0.82),11,0,7);g.stroke()}
  }
  // kaput ve bagaj çizgisi (üst yüzey v 0.36..0.64)
  if(S.hood)line(U(S.hood),Vy(0.36),U(S.hood),Vy(0.64));
  if(S.trunk&&S.trunk<S.L-0.1)line(U(S.trunk),Vy(0.36),U(S.trunk),Vy(0.64));
  // ince boya pürüzü
  const im=g.getImageData(0,0,W,H);for(let i=0;i<im.data.length;i+=4){const n=(Math.random()-.5)*6;im.data[i]+=n;im.data[i+1]+=n;im.data[i+2]+=n}g.putImageData(im,0,0);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;const nm=new THREE.CanvasTexture(normFromHeight(h,2.2));nm.anisotropy=8;
  return texCache[id]={map,nm}}
function plateTex(txt){const c=cv(256,56),g=c.getContext('2d');g.fillStyle='#f6f6f2';g.fillRect(0,0,256,56);g.fillStyle='#1d43a8';g.fillRect(0,0,30,56);g.fillStyle='#fff';g.font='bold 15px sans-serif';g.fillText('TR',4,48);
  g.fillStyle='#111';g.font='bold 38px sans-serif';g.textAlign='center';g.fillText(txt,143,42);g.strokeStyle='#111';g.lineWidth=3;g.strokeRect(1.5,1.5,253,53);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function grilleTex(kind){const c=cv(256,96),g=c.getContext('2d');g.fillStyle='#101114';g.fillRect(0,0,256,96);
  if(kind==='mesh'){for(let y=0;y<96;y+=10)for(let x=(y/10)%2*8;x<256;x+=16){g.fillStyle='#2b2d33';g.beginPath();g.moveTo(x,y+5);g.lineTo(x+8,y);g.lineTo(x+16,y+5);g.lineTo(x+8,y+10);g.fill()}}
  else{for(let y=8;y<96;y+=16){g.fillStyle='#9aa0a8';g.fillRect(4,y,248,5);g.fillStyle='#e8ecf0';g.fillRect(4,y,248,1.5)}}
  g.strokeStyle='#c8ccd2';g.lineWidth=6;g.strokeRect(3,3,250,90);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function tyreTex(lug){if(texCache['ty'+lug])return texCache['ty'+lug];const c=cv(512,64),g=c.getContext('2d');g.fillStyle='#202022';g.fillRect(0,0,512,64);
  // v: 0..1 profil boyunca; ortadaki sırt diş deseni
  g.fillStyle='#0f0f10';for(let x=0;x<512;x+=lug?32:16){g.fillRect(x,20,lug?18:6,24)}g.fillStyle='#2c2c2f';g.fillRect(0,30,512,3);
  const h=cv(512,64),hg=h.getContext('2d');hg.fillStyle='#fff';hg.fillRect(0,0,512,64);hg.fillStyle='#000';for(let x=0;x<512;x+=lug?32:16)hg.fillRect(x,20,lug?18:6,24);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const n=new THREE.CanvasTexture(normFromHeight(h,3));return texCache['ty'+lug]={t,n}}

/* ---------------- malzemeler ---------------- */
const M={};function mats(){if(M.ok)return M;M.ok=1;
  M.glass=new THREE.MeshPhysicalMaterial({color:'#121a20',metalness:.2,roughness:.04,transparent:true,opacity:.58,envMapIntensity:1.8,clearcoat:1,clearcoatRoughness:.02});
  M.black=new THREE.MeshStandardMaterial({color:'#141416',roughness:.7,metalness:.1});
  M.plastic=new THREE.MeshStandardMaterial({color:'#1f2023',roughness:.55,metalness:.05});
  M.liner=new THREE.MeshStandardMaterial({color:'#18191b',roughness:.9});
  M.chrome=new THREE.MeshStandardMaterial({color:'#eef1f4',metalness:1,roughness:.08});
  M.alloy=new THREE.MeshStandardMaterial({color:'#b4bac2',metalness:1,roughness:.18});
  M.darkAlloy=new THREE.MeshStandardMaterial({color:'#3b3e44',metalness:.85,roughness:.3});
  M.steel=new THREE.MeshStandardMaterial({color:'#9aa0a6',metalness:.7,roughness:.4});
  M.disc=new THREE.MeshStandardMaterial({color:'#5b5d61',metalness:.9,roughness:.45});
  M.interior=new THREE.MeshStandardMaterial({color:'#1b1a1c',roughness:.85});
  M.seat=new THREE.MeshStandardMaterial({color:'#2a2829',roughness:.8});
  M.head=new THREE.MeshStandardMaterial({color:'#ffffff',emissive:'#f4f8ff',emissiveIntensity:.85,roughness:.2});
  M.headHouse=new THREE.MeshStandardMaterial({color:'#9ea4ab',metalness:1,roughness:.12});
  M.tail=new THREE.MeshPhysicalMaterial({color:'#7a0a0e',emissive:'#ff1a1a',emissiveIntensity:.55,roughness:.15,clearcoat:1});
  M.lens=new THREE.MeshPhysicalMaterial({color:'#ffffff',metalness:0,roughness:.02,transparent:true,opacity:.25,clearcoat:1,envMapIntensity:2});
  M.tail.name='tail';M.amber=new THREE.MeshStandardMaterial({color:'#d07a10',emissive:'#ff9020',emissiveIntensity:.25,roughness:.2});
  const ty=tyreTex(false);M.tyre=new THREE.MeshStandardMaterial({map:ty.t,normalMap:ty.n,roughness:.92,metalness:0});
  const tl=tyreTex(true);M.tyreLug=new THREE.MeshStandardMaterial({map:tl.t,normalMap:tl.n,roughness:.95});
  M.yellowRim=new THREE.MeshStandardMaterial({color:'#e8b21a',metalness:.4,roughness:.45});
  M.grilleBars=new THREE.MeshStandardMaterial({map:grilleTex('bars'),metalness:.6,roughness:.35});
  M.grilleMesh=new THREE.MeshStandardMaterial({map:grilleTex('mesh'),metalness:.3,roughness:.5});
  return M}
function paintMat(col,det){return new THREE.MeshPhysicalMaterial({color:col,map:det?det.map:null,normalMap:det?det.nm:null,normalScale:new THREE.Vector2(.6,.6),metalness:.45,roughness:.34,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.15})}

/* ---------------- tekerlek ---------------- */
const wheelGeoCache={};
function wheelGeo(wr,ww,rimType){const key=wr+'_'+ww+'_'+rimType;if(wheelGeoCache[key])return wheelGeoCache[key];
  const rr=wr*(rimType==='trac'?0.58:0.66);
  // lastik kesiti: iç jant kenarından yanak şişkinliğine, sırta ve diğer yana
  const P=[];const hw=ww/2;const prof=[[rr*0.98,-hw*0.92],[rr*1.06,-hw],[ (rr+wr)/2,-hw*1.04],[wr*0.97,-hw*0.95],[wr,-hw*0.62],[wr,0],[wr,hw*0.62],[wr*0.97,hw*0.95],[(rr+wr)/2,hw*1.04],[rr*1.06,hw],[rr*0.98,hw*0.92]];
  for(const[r,y]of prof)P.push(new THREE.Vector2(r,y));const tyre=new THREE.LatheGeometry(P,40);tyre.rotateZ(Math.PI/2);
  // jant: göbek diski + kollar (delikli şekilden ekstrüzyon)
  const sh=new THREE.Shape();sh.absarc(0,0,rr,0,Math.PI*2,false);
  const n=rimType==='s10'?10:rimType==='s6'?6:rimType==='steel'?8:rimType==='trac'?10:5;
  for(let k=0;k<n;k++){const a=k/n*Math.PI*2,hole=new THREE.Path();
    if(rimType==='steel'||rimType==='trac'){hole.absarc(Math.cos(a)*rr*0.6,Math.sin(a)*rr*0.6,rr*(rimType==='trac'?0.1:0.09),0,Math.PI*2,true)}
    else{const span=Math.PI*2/n*(rimType==='s10'?0.5:0.74)/2,r0=rr*0.34,r1=rr*0.88;hole.moveTo(Math.cos(a-span*0.6)*r0,Math.sin(a-span*0.6)*r0);hole.absarc(0,0,r1,a-span,a+span,false);hole.lineTo(Math.cos(a+span*0.6)*r0,Math.sin(a+span*0.6)*r0);hole.absarc(0,0,r0,a+span*0.6,a-span*0.6,true)}
    sh.holes.push(hole)}
  const rim=new THREE.ExtrudeGeometry(sh,{depth:0.035,bevelEnabled:true,bevelThickness:0.012,bevelSize:0.008,bevelSegments:2,curveSegments:32});rim.rotateY(Math.PI/2);rim.translate(hw*0.55,0,0);
  const barrel=new THREE.CylinderGeometry(rr*0.98,rr*0.98,ww*0.9,28,1,true);barrel.rotateZ(Math.PI/2);
  const disc=new THREE.CylinderGeometry(rr*0.78,rr*0.78,0.025,28);disc.rotateZ(Math.PI/2);disc.translate(-hw*0.1,0,0);
  const cap=new THREE.CylinderGeometry(rr*0.16,rr*0.18,0.05,16);cap.rotateZ(Math.PI/2);cap.translate(hw*0.6,0,0);
  return wheelGeoCache[key]={tyre,rim,barrel,disc,cap,rr}}
function makeWheel(wr,ww,rimType,side,col){const m=mats();const G=wheelGeo(wr,ww,rimType);const g=new THREE.Group();
  const rimMat=rimType==='s10'?M.darkAlloy:rimType==='steel'?M.steel:rimType==='trac'?M.yellowRim:M.alloy;
  const t=new THREE.Mesh(G.tyre,rimType==='trac'?M.tyreLug:M.tyre),r=new THREE.Mesh(G.rim,rimMat),b=new THREE.Mesh(G.barrel,M.disc),d=new THREE.Mesh(G.disc,M.disc),c=new THREE.Mesh(G.cap,rimType==='steel'?M.chrome:rimMat);
  g.add(t,r,b,d,c);if(rimType==='trac')g.add(tractorLugs(wr,ww));
  if(rimType==='s10'){const cal=new THREE.Mesh(new THREE.BoxGeometry(.05,.12,.16),new THREE.MeshStandardMaterial({color:'#c4161c',roughness:.4}));cal.position.set(hw0(ww)*0.1,G.rr*0.55,0);g.add(cal)}
  g.scale.x=side;g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
const hw0=ww=>ww/2;
const lugCache={};function tractorLugs(wr,ww){const k=wr+'_'+ww;if(!lugCache[k]){const pos=[],idx=[];const N=24;let v=0;
  for(let i=0;i<N;i++){for(const s of[-1,1]){const a=i/N*Math.PI*2+(s>0?Math.PI/N:0);const bx=new THREE.BoxGeometry(ww*0.46,0.05,0.09);bx.rotateX(s*0.45);bx.translate(s*ww*0.24,0,0);const m=new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(0,wr+0.02,0));bx.applyMatrix4(m);
    const p=bx.attributes.position,ix=bx.index;for(let j=0;j<p.count;j++)pos.push(p.getX(j),p.getY(j),p.getZ(j));for(let j=0;j<ix.count;j++)idx.push(ix.getX(j)+v);v+=p.count}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();lugCache[k]=g}
  const m=new THREE.Mesh(lugCache[k],new THREE.MeshStandardMaterial({color:'#1a1a1b',roughness:.95}));m.castShadow=true;return m}

/* ---------------- sürücü ---------------- */
export function driverMesh(D,scale=1){const g=new THREE.Group();const skin=new THREE.MeshStandardMaterial({color:D.skin,roughness:.65});const hm=new THREE.MeshStandardMaterial({color:D.hairCol,roughness:.75});
  const sh=new THREE.MeshStandardMaterial({color:D.shirt,roughness:.85});
  const torso=new THREE.Mesh(new RoundedBoxGeometry(.40,.50,.24,3,.09),sh);torso.position.y=.25;g.add(torso);
  for(const s of[-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.05,.32,4,8),sh);arm.position.set(s*.2,.32,.16);arm.rotation.x=-1.1;g.add(arm);const hand=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),skin);hand.position.set(s*.17,.36,.34);g.add(hand)}
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(.05,.055,.08,10),skin);neck.position.y=.54;g.add(neck);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.105,18,14),skin);head.scale.set(.92,1.1,1);head.position.y=.66;g.add(head);
  if(D.hair==='scarf'){const s=new THREE.Mesh(new THREE.SphereGeometry(.125,16,12,0,Math.PI*2,0,Math.PI*.62),hm);s.position.y=.69;s.rotation.x=-.42;g.add(s);const k=new THREE.Mesh(new THREE.ConeGeometry(.07,.12,10),hm);k.position.set(0,.58,-.11);k.rotation.x=2.6;g.add(k)}
  else if(D.hair==='long'){const s=new THREE.Mesh(new THREE.SphereGeometry(.115,16,12,0,Math.PI*2,0,Math.PI*.55),hm);s.position.y=.69;g.add(s);const b=new THREE.Mesh(new RoundedBoxGeometry(.22,.26,.07,2,.03),hm);b.position.set(0,.55,-.09);g.add(b)}
  else if(D.hair==='bun'){const s=new THREE.Mesh(new THREE.SphereGeometry(.112,16,12,0,Math.PI*2,0,Math.PI*.5),hm);s.position.y=.69;g.add(s);const b=new THREE.Mesh(new THREE.SphereGeometry(.05,10,8),hm);b.position.set(0,.79,-.07);g.add(b)}
  else if(D.hair==='short'){const s=new THREE.Mesh(new THREE.SphereGeometry(.11,16,12,0,Math.PI*2,0,Math.PI*.42),hm);s.position.y=.695;g.add(s)}
  if(D.glasses){const gl=new THREE.Mesh(new THREE.BoxGeometry(.17,.035,.02),new THREE.MeshStandardMaterial({color:'#111',metalness:.5,roughness:.2}));gl.position.set(0,.68,.1);g.add(gl)}
  g.scale.setScalar(scale);g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}

/* ---------------- gövde örgüsü ---------------- */
function loftBody(S,id,col){const fTop=mono(S.top),fBelt=mono(S.belt),fHw=mono(S.hw);const W2=S.W/2,L=S.L,zc=L/2-S.fo-S.wb/2;
  const fSill=mono([[0,S.sill+.12],[.45,S.sill],[L-.55,S.sill],[L,S.sill+.15]]);const ax=[S.fo,S.fo+S.wb];const R=S.wr+0.07;
  const yb=d=>{let y=fSill(d);for(const a of ax){const dz=d-a;if(Math.abs(dz)<R)y=Math.max(y,S.wr+Math.sqrt(R*R-dz*dz))}return Math.min(y,Math.min(fBelt(d),fTop(d))-0.1)};
  let ds=[];for(let d=0;d<=L+1e-6;d+=0.045)ds.push(d);ds.push(L);
  for(const r of[S.ws,S.rw,S.open,S.bed,...(S.side||[])])if(r)ds.push(r[0],r[1]);for(const a of ax)for(let k=-8;k<=8;k++)ds.push(a+k*R/8);
  ds=ds.filter(d=>d>=0&&d<=L).sort((a,b)=>a-b).filter((d,i,A)=>i===0||d-A[i-1]>0.006);
  const NJ=21,pos=[],uv=[],fs=[];
  for(const d of ds){const yT=fTop(d),yB=Math.min(fBelt(d),yT),gh=yT-yB,f=clamp(gh/0.28,0,1),hw=fHw(d)*W2,hr=Math.min(S.hr*W2,hw*0.93),y0=yb(d),c=lerp(.03,.035,f);fs.push(f);
    const lo=[[hw*.95,y0],[hw*.995,y0+.3*(yB-y0)],[hw,y0+.62*(yB-y0)],[hw*.99,yB-.03],[hw*.965,yB]];
    const G=[[lerp(hw*.95,hr,.3),yB+gh*.35],[lerp(hw*.95,hr,.75),yB+gh*.78],[hr,yT-.025*f],[hr*.72,yT+c*.55],[hr*.38,yT+c*.88]];
    const F=[[hw*.978,yT-.012],[hw*.94,yT+c*.3],[hw*.86,yT+c*.55],[hw*.62,yT+c*.8],[hw*.3,yT+c*.95]];
    const right=[...lo,...G.map((p,i)=>[lerp(F[i][0],p[0],f),lerp(F[i][1],p[1],f)])];
    const ring=[...right,[0,yT+c],...right.slice().reverse().map(p=>[-p[0],p[1]])];
    const z=L/2-d-zc;ring.forEach((p,j)=>{pos.push(p[0],p[1],z);uv.push(d/L,j/(NJ-1))})}
  const NS=ds.length,P=(k,j)=>k*NJ+j;const groups={paint:[],glass:[],liner:[]};
  for(let k=0;k<NS-1;k++){const dm=(ds[k]+ds[k+1])/2,fm=Math.min(fs[k],fs[k+1]);for(let j=0;j<NJ-1;j++){const sj=j<10?j:19-j;
    if(S.open&&inR(dm,S.open)&&sj>=4)continue;
    let g='paint';if((sj===4||sj===5)&&fm>0.45&&inAny(dm,S.side))g='glass';
    else if(sj>=8&&(inR(dm,S.ws)||inR(dm,S.rw)))g='glass';
    else if(S.bed&&inR(dm,S.bed)&&sj>=6)g='liner';
    else if(S.ws&&(sj===4||sj===5)&&inR(dm,S.ws)&&dm>S.ws[0]+(S.ws[1]-S.ws[0])*0.45&&fm>0.35&&!S.open)g='glass';
    const a=P(k,j),b=P(k,j+1),cc=P(k+1,j),dd=P(k+1,j+1);groups[g].push(a,cc,b,b,cc,dd)}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const idx=[...groups.paint,...groups.glass,...groups.liner];geo.setIndex(idx);geo.addGroup(0,groups.paint.length,0);geo.addGroup(groups.paint.length,groups.glass.length,1);geo.addGroup(groups.paint.length+groups.glass.length,groups.liner.length,2);
  geo.computeVertexNormals();
  // ön ve arka kapak
  const cap=(k,front)=>{const cp=[],ci=[];const z=pos[P(k,0)*3+2];let cy=0;for(let j=0;j<NJ;j++)cy+=pos[P(k,j)*3+1];cy/=NJ;cp.push(0,cy,z);for(let j=0;j<NJ;j++)cp.push(pos[P(k,j)*3],pos[P(k,j)*3+1],z);
    for(let j=0;j<NJ-1;j++)front?ci.push(0,j+1,j+2):ci.push(0,j+2,j+1);front?ci.push(0,NJ,1):ci.push(0,1,NJ);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(cp,3));g.setIndex(ci);g.computeVertexNormals();return g};
  return{geo,capF:cap(0,true),capR:cap(NS-1,false),fTop,fBelt,fHw,yb,zc,W2}}

/* ---------------- araç kurucu ---------------- */
export function buildVehicle(vid,color,D){if(CACHE[vid])return buildModel(vid,color,D);return buildProcedural(vid,color,D)}
function buildProcedural(vid,color,D){const S=VEHICLES[vid];mats();if(S.tractor)return buildTractor(S,color,D);
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);const det=bodyDetail(vid,S);const paint=paintMat(color,det);
  const B=loftBody(S,vid,color);const L=S.L,zc=B.zc,Z=d=>L/2-d-zc;
  const shell=new THREE.Mesh(B.geo,[paint,M.glass,M.liner]);shell.castShadow=true;shell.receiveShadow=true;shell.userData.dent=true;body.add(shell);
  const pc=paintMat(color,null);const cf=new THREE.Mesh(B.capF,pc),cr=new THREE.Mesh(B.capR,pc);cf.castShadow=cr.castShadow=true;body.add(cf,cr);
  const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0,shadow=true)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=shadow;body.add(m);return m};
  const W2=B.W2;
  // alt gövde ve çamurluk içleri
  add(new THREE.BoxGeometry(W2*1.8,.06,L-0.5),M.black,0,S.sill+.03,Z(L/2),0,0,0,false);
  for(const a of[S.fo,S.fo+S.wb]){const lin=new THREE.CylinderGeometry(S.wr+.06,S.wr+.06,W2*1.9,20,1,true,0,Math.PI);lin.rotateZ(Math.PI/2);const m=new THREE.Mesh(lin,M.black);m.material=M.black;m.material.side=THREE.DoubleSide;m.position.set(0,S.wr,Z(a));body.add(m)}
  // tamponlar (alt plastik), ızgara, farlar, stoplar, plakalar
  const yF0=B.yb(0.05),yF1=B.fTop(0.05),yR0=B.yb(L-0.05),yR1=B.fTop(L-0.05);const zF=Z(0),zR=Z(L);
  add(new RoundedBoxGeometry(W2*1.3,.07,.1,2,.03),M.plastic,0,yF0+.04,zF-.04);add(new RoundedBoxGeometry(W2*1.25,.08,.1,2,.03),M.plastic,0,yR0+.05,zR+.04);
  const gy=lerp(yF0,yF1,.55),gw=vid==='minibus'?W2*1.2:vid==='pikap'?W2*1.15:W2*0.8,gh=vid==='pikap'||vid==='minibus'?.26:.13;
  add(new RoundedBoxGeometry(gw,gh,.05,2,.02),vid==='pikap'||vid==='minibus'?M.grilleBars:M.grilleMesh,0,gy,zF+.0);
  add(new RoundedBoxGeometry(W2*1.05,.08,.04,2,.02),M.grilleMesh,0,yF0+.16,zF+.0);
  const hy=lerp(yF0,yF1,.84),hx=B.fHw(0)*W2-.24;
  for(const s of[-1,1]){add(new RoundedBoxGeometry(.40,.10,.16,3,.035),M.headHouse,s*hx,hy,zF-.07,0,s*.22,0,false);
    add(new RoundedBoxGeometry(.38,.085,.03,2,.012),M.lens,s*hx,hy,zF+.005,0,s*.22,0,false);
    add(new RoundedBoxGeometry(.30,.018,.02,1,.008),M.head,s*(hx+.0),hy-.025,zF+.0,0,s*.22,0,false);
    add(new THREE.CylinderGeometry(.036,.036,.02,14),M.head,s*(hx-.08),hy+.005,zF-.01,Math.PI/2,0,0,false);
    add(new THREE.CylinderGeometry(.036,.036,.02,14),M.chrome,s*(hx+.07),hy+.005,zF-.02,Math.PI/2,0,0,false);
    const ty=lerp(yR0,yR1,.8),tx=B.fHw(L)*W2-.25;add(new RoundedBoxGeometry(.44,.10,.10,3,.035),M.tail,s*tx,ty,zR+.035,0,-s*.2,0,false);
    add(new RoundedBoxGeometry(.2,.03,.02,1,.01),M.lens,s*tx,ty-.02,zR-.015,0,-s*.2,0,false);
    const md=S.ws[0]+(S.ws[1]-S.ws[0])*.5,mx=B.fHw(md)*W2,my=B.fBelt(md)+.07;add(new RoundedBoxGeometry(.11,.12,.2,3,.045),paint,s*(mx+.1),my,Z(md)-.02,0,s*.12,0);add(new THREE.BoxGeometry(.06,.035,.07),M.black,s*(mx+.03),my-.02,Z(md))}
  const pt=plateTex(vid==='minibus'?'61 FR 053':vid==='pikap'?'52 FN 1907':'34 FR 2027');const pm=new THREE.MeshStandardMaterial({map:pt,roughness:.4,metalness:.2});
  add(new THREE.PlaneGeometry(.52,.115),pm,0,yF0+.2,zF+.045,0,0,0,false);const rp=add(new THREE.PlaneGeometry(.52,.115),pm,0,lerp(yR0,yR1,.4),zR-.02,0,Math.PI,0,false);
  // egzoz
  add(new THREE.CylinderGeometry(.04,.04,.2,12),M.chrome,W2*.5,yR0+.02,zR+.05,Math.PI/2,0,0,false);
  // tavan rayları, kasa kenarları, rollbar
  if(S.rails)for(const s of[-1,1])add(new RoundedBoxGeometry(.05,.05,L*.55,2,.02),M.chrome,s*S.hr*W2*.92,S.H+.03,Z(L*.6));
  if(S.bed){const y=B.fTop(S.bed[0]+.2)+.02;for(const s of[-1,1])add(new RoundedBoxGeometry(.06,.05,S.bed[1]-S.bed[0],2,.02),M.black,s*B.fHw(4)*W2*.9,y,Z((S.bed[0]+S.bed[1])/2));add(new RoundedBoxGeometry(W2*1.55,.08,.06,2,.02),M.black,0,y,Z(S.bed[0]+.02))}
  if(S.rearWin){add(new THREE.PlaneGeometry(W2*.75,.7),M.glass,-W2*.45,S.H-.75,zR-.01,0,Math.PI,0,false);add(new THREE.PlaneGeometry(W2*.75,.7),M.glass,W2*.45,S.H-.75,zR-.01,0,Math.PI,0,false)}
  // iç mekân: koyu kabin, koltuklar, gösterge paneli, direksiyon
  const c0=S.ws[0]+.25,c1=S.rw?S.rw[0]+0.1:(S.open?S.open[1]-.05:(S.bed?S.bed[0]-.15:L-.4));const by=B.fBelt(S.seat);
  add(new THREE.BoxGeometry(W2*1.75,Math.max(.2,by-.28-S.sill),c1-c0),M.interior,0,(S.sill+by-.28)/2+.02,Z((c0+c1)/2),0,0,0,false);
  add(new RoundedBoxGeometry(W2*1.7,.12,.35,2,.04),M.interior,0,by-.02,Z(S.ws[0]+.45),0,0,0,false);
  const dx=W2*.43;const sz=Z(S.seat);
  for(const s of[-1,1]){add(new RoundedBoxGeometry(.48,.62,.12,3,.05),M.seat,s*dx,by-.05,sz-.28,-.18,0,0,false);add(new RoundedBoxGeometry(.26,.16,.1,2,.04),M.seat,s*dx,by+.36,sz-.3,0,0,0,false)}
  const sw=add(new THREE.TorusGeometry(.17,.02,8,24),M.black,dx,by+.06,sz+.42,-.45,0,0,false);
  if(S.hoops)for(const s of[-1,1])add(new THREE.TorusGeometry(.2,.03,8,20,Math.PI),M.chrome,s*dx,by+.02,sz-.42,0,0,0);
  // sürücü
  let drv=null;if(D){const hy2=Math.min(by+.44,B.fTop(S.seat)-.14);drv=driverMesh(D);drv.position.set(dx,hy2-.66,sz-.12);body.add(drv)}
  // tekerlekler
  const wheels=[];const tr=W2-S.ww/2-.04;
  for(const a of[S.fo,S.fo+S.wb])for(const s of[-1,1]){const piv=new THREE.Group();piv.position.set(s*tr,S.wr,Z(a));const w=makeWheel(S.wr,S.ww,S.rim,s);piv.add(w);g.add(piv);wheels.push({piv,w,r:S.wr,front:a===S.fo})}
  return{g,body,wheels,spec:S,paint,driver:drv,camH:S.H}}

/* ---------------- traktör: 4x4, kabinli, 55 bg bahçe traktörü (U 3,9 · G 1,9 · Y 2,65 m) ---------------- */
function loftRR(secs,segs=6){// yuvarlatılmış dikdörtgen kesitlerden örülmüş gövde (kaput vb.)
  const ring=S=>{const pts=[];const{w,yb,yt,rc}=S;const hw=w/2;const cs=[[hw-rc,yb+rc,-Math.PI/2],[hw-rc,yt-rc,0],[-hw+rc,yt-rc,Math.PI/2],[-hw+rc,yb+rc,Math.PI]];
    for(const[cx,cy,a0]of cs)for(let k=0;k<=segs;k++){const a=a0+k/segs*Math.PI/2;pts.push([cx+Math.cos(a)*rc,cy+Math.sin(a)*rc])}return pts};
  const pos=[],uv=[],idx=[];const R=secs.map(ring);const n=R[0].length;
  secs.forEach((S,i)=>{R[i].forEach((p,j)=>{pos.push(p[0],p[1],S.z);uv.push(j/(n-1),i/(secs.length-1))})});
  for(let i=0;i<secs.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=(i+1)*n+j,d=(i+1)*n+(j+1)%n;idx.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const cap=(i,flip)=>{const S=secs[i],cp=[0,(S.yb+S.yt)/2,S.z],cuv=[.5,.5],ci=[];R[i].forEach(p=>{cp.push(p[0],p[1],S.z);cuv.push(.5+p[0]/S.w,(p[1]-S.yb)/(S.yt-S.yb))});for(let j=0;j<n;j++){const a=1+j,b=1+(j+1)%n;flip?ci.push(0,b,a):ci.push(0,a,b)}const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.Float32BufferAttribute(cp,3));cg.setAttribute('uv',new THREE.Float32BufferAttribute(cuv,2));cg.setIndex(ci);cg.computeVertexNormals();return cg};
  return{side:g,front:cap(secs.length-1,false),back:cap(0,true)}}
function hoodTex(){if(texCache.hood)return texCache.hood;const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,512,256);
  // yan panjur yarıkları ve beyaz şerit (u: kesit çevresi, v: boy)
  for(const u0 of[.06,.56]){for(let k=0;k<7;k++){g.fillStyle='rgba(20,20,22,.85)';g.fillRect(u0*512+10,40+k*12,60,6)}}
  g.fillStyle='rgba(255,255,255,.0)';const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return texCache.hood=t}
function buildTractor(S,color,D){mats();const g=new THREE.Group(),body=new THREE.Group();g.add(body);const paint=new THREE.MeshPhysicalMaterial({color,metalness:.35,roughness:.36,clearcoat:.8,clearcoatRoughness:.12,envMapIntensity:1.1});
  const grey=new THREE.MeshStandardMaterial({color:'#4a4d52',metalness:.6,roughness:.45}),dark=new THREE.MeshStandardMaterial({color:'#1c1d20',metalness:.3,roughness:.6}),white=new THREE.MeshStandardMaterial({color:'#efefea',roughness:.35,metalness:.1});
  const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0,par=body)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;par.add(m);return m};
  const zR=-1.07,zF=1.08,rR=.75,rF=.52;
  // motor kaputu: arkadan öne hafifçe daralan, burnu yuvarlak
  const H=loftRR([{z:-.02,w:.9,yb:.86,yt:1.66,rc:.14},{z:.6,w:.9,yb:.86,yt:1.64,rc:.15},{z:1.4,w:.86,yb:.88,yt:1.58,rc:.17},{z:1.86,w:.8,yb:.9,yt:1.5,rc:.2},{z:1.98,w:.7,yb:.94,yt:1.42,rc:.2}],6);
  const hm=add(H.side,paint,0,0,0);hm.userData.dent=true;
  const louver=new THREE.MeshStandardMaterial({color:'#18191b',roughness:.7});for(const s of[-1,1])for(let k=0;k<6;k++)add(new THREE.BoxGeometry(.01,.035,.5),louver,s*.452,1.42-k*.065,.85);
  for(const s of[-1,1]){add(new THREE.BoxGeometry(.012,.05,1.7),white,s*.453,1.55,.95)}
  // ızgara, farlar, ön ağırlıklar
  const grl=new THREE.Mesh(H.front,M.grilleBars);grl.castShadow=true;body.add(grl);
  for(const s of[-1,1]){add(new RoundedBoxGeometry(.16,.08,.05,2,.02),M.headHouse,s*.22,1.33,1.975);add(new RoundedBoxGeometry(.13,.055,.03,2,.012),M.head,s*.22,1.33,1.995)}
  add(new RoundedBoxGeometry(.8,.12,.3,2,.03),grey,0,.82,1.92);for(let k=0;k<7;k++){add(new RoundedBoxGeometry(.11,.36,.34,2,.03),dark,-.33+k*.11,.62,2.05);add(new THREE.TorusGeometry(.04,.012,6,10,Math.PI),M.chrome,-.33+k*.11,.82,2.17,0,0,0)}
  // şasi, motor ve şanzıman gövdesi, ön aks
  add(new RoundedBoxGeometry(.66,.46,2.9,3,.06),grey,0,.64,.35);add(new RoundedBoxGeometry(.5,.3,.7,2,.05),grey,0,.5,1.55);
  add(new THREE.CylinderGeometry(.08,.08,1.5,12),grey,0,rF,zF,0,0,Math.PI/2);for(const s of[-1,1])add(new THREE.CylinderGeometry(.13,.15,.18,14),grey,s*.66,rF,zF,0,0,Math.PI/2);
  add(new THREE.CylinderGeometry(.16,.16,1.15,14),grey,0,rR,zR,0,0,Math.PI/2);
  // yakıt deposu, basamaklar
  add(new RoundedBoxGeometry(.32,.34,.75,3,.08),dark,.55,.82,-.35);for(let k=0;k<2;k++)add(new THREE.BoxGeometry(.32,.04,.2),M.chrome,.78,.42+k*.32,-.25);
  // arka çamurluklar: kalın, kenarı kıvrık
  for(const s of[-1,1]){const fg=new THREE.CylinderGeometry(.86,.86,.56,36,1,true,-Math.PI*.18,Math.PI*1.15);fg.rotateZ(Math.PI/2);const f=add(fg,paint,s*.84,rR,zR);f.material.side=THREE.DoubleSide;f.userData.dent=true;
    const lip=new THREE.TorusGeometry(.86,.025,6,40,Math.PI*1.15);lip.rotateY(Math.PI/2);lip.rotateX(-Math.PI*.18+Math.PI);add(lip,paint,s*1.12,rR,zR,0,0,0);
    add(new THREE.BoxGeometry(.5,.05,1.0),paint,s*.84,1.6,zR+.05);add(new RoundedBoxGeometry(.12,.08,.06,2,.02),M.amber,s*1.0,1.66,zR+.55);add(new RoundedBoxGeometry(.14,.1,.06,2,.02),M.tail,s*1.0,1.5,zR-.88)}
  // kabin: tabla, dikmeler, camlar, tavan
  add(new RoundedBoxGeometry(1.3,.08,1.6,2,.03),dark,0,1.08,-.78);
  const pst=new RoundedBoxGeometry(.07,1.48,.07,2,.025);for(const x of[-.64,.64])for(const z of[-.02,-1.52])add(pst,dark,x,1.84,z);
  const roof=add(new RoundedBoxGeometry(1.6,.16,1.82,4,.07),white,0,2.62,-.78);
  const fr=(w,h)=>new RoundedBoxGeometry(w,h,.03,2,.012);
  add(new THREE.PlaneGeometry(1.24,1.38),M.glass,0,1.86,.0,-.04,0,0);add(new THREE.PlaneGeometry(1.24,1.3),M.glass,0,1.86,-1.53,0,Math.PI,0);
  for(const s of[-1,1]){const p=add(new THREE.PlaneGeometry(1.46,1.36),M.glass,s*.645,1.86,-.77,0,s*Math.PI/2,0);add(new THREE.BoxGeometry(.02,.04,1.46),dark,s*.65,1.2,-.77);add(new THREE.BoxGeometry(.02,.03,.12),M.chrome,s*.66,1.7,-.3)}
  // aynalar, iş lambaları
  for(const s of[-1,1]){add(new THREE.CylinderGeometry(.012,.012,.42,6),dark,s*.86,2.25,-.02,0,0,Math.PI/2);add(new RoundedBoxGeometry(.05,.24,.15,2,.02),dark,s*1.08,2.2,-.02);add(new THREE.PlaneGeometry(.13,.21),new THREE.MeshStandardMaterial({color:'#c9d3da',metalness:1,roughness:.05}),s*1.08,2.2,-.1,0,Math.PI,0);
    for(const z of[.06,-1.62]){add(new RoundedBoxGeometry(.13,.09,.07,2,.02),dark,s*.5,2.56,z);add(new THREE.PlaneGeometry(.1,.06),M.head,s*.5,2.56,z+(z>0?.036:-.036),0,z>0?0:Math.PI,0)}}
  // içerisi: koltuk, direksiyon, gösterge
  add(new RoundedBoxGeometry(.5,.12,.46,2,.04),M.seat,0,1.36,-1.05);add(new RoundedBoxGeometry(.48,.6,.12,2,.04),M.seat,0,1.66,-1.3,-.14);
  add(new THREE.CylinderGeometry(.03,.03,.6,8),dark,0,1.48,-.4,.55);add(new THREE.TorusGeometry(.2,.022,8,24),dark,0,1.75,-.55,-.95);add(new RoundedBoxGeometry(.36,.18,.12,2,.04),dark,0,1.62,-.33,-.4);
  // egzoz (sağ ön dikme yanında), ısı kalkanı
  add(new THREE.CylinderGeometry(.05,.05,1.3,12),dark,-.36,2.1,.12);add(new THREE.CylinderGeometry(.07,.07,.4,12),M.chrome,-.36,2.15,.12);const tip=add(new THREE.CylinderGeometry(.05,.05,.18,12),dark,-.36,2.8,.16,.6);
  // arka: üç nokta bağlantı, kuyruk mili, çeki demiri, plaka
  for(const s of[-1,1]){add(new THREE.BoxGeometry(.06,.06,.75),grey,s*.3,.48,zR-.6,.25);add(new THREE.BoxGeometry(.05,.05,.5),grey,s*.25,.95,zR-.45,-.6)}add(new THREE.CylinderGeometry(.035,.035,.7,8),grey,0,.95,zR-.55,Math.PI/2+.4);add(new THREE.CylinderGeometry(.04,.04,.2,10),M.chrome,0,.62,zR-.65,Math.PI/2);
  const pt=new THREE.Mesh(new THREE.PlaneGeometry(.34,.08),new THREE.MeshStandardMaterial({map:plateTex('61 TR 055'),roughness:.4}));pt.position.set(0,1.3,zR-.71);pt.rotation.y=Math.PI;body.add(pt);
  let drv=null;if(D){drv=driverMesh(D);drv.position.set(0,1.42,-1.05);body.add(drv)}
  const wheels=[];for(const[z,r,w,x]of[[zR,rR,.43,.84],[zF,rF,.3,.78]])for(const s of[-1,1]){const piv=new THREE.Group();piv.position.set(s*x,r,z);const wh=makeWheel(r,w,'trac',s);const spin=new THREE.Group();spin.add(wh);piv.add(spin);g.add(piv);
    if(z>0){const fg=new THREE.CylinderGeometry(r+.08,r+.08,w+.08,24,1,true,-Math.PI*.05,Math.PI*.75);fg.rotateZ(Math.PI/2);const f=new THREE.Mesh(fg,paint);f.material.side=THREE.DoubleSide;f.castShadow=true;piv.add(f)}
    wheels.push({piv,w:spin,r,front:z>0})}
  return{g,body,wheels,spec:Object.assign({},S,{L:3.95,W:1.9,H:2.7}),paint,driver:drv,camH:2.3}}
/* ---------------- hazır modeller (CC0 / CC BY, ayrıntılar KAYNAKLAR.md) ----------------
   Tek parça gövdeli modellerde tekerlekler önceden ayrıldı; boyası dokuda olanlar renk tonuyla yeniden boyanır. */
const MODEL={
  sedan:{f:'sedan',paint:'tex'},hatch:{f:'hatch',paint:'tex'},coupe:{f:'coupe',paint:'tex'},minivan:{f:'minivan',paint:'tex'},
  cabrio:{f:'cabrio',paint:'tex',seat:[.33,.30,-.32]},
  minibus:{f:'minibus',paint:'mat',mat:/^paint$/i,seat:[.5,.78,1.0]},
  pikap:{f:'pikap',paint:'tex',mat:/livery/i,seat:[.42,.62,1.22]}};
const GL=new GLTFLoader();GL.setMeshoptDecoder(MeshoptDecoder);const CACHE={},LOADING={};
export function preloadVehicles(ids){return Promise.all([...new Set(ids)].filter(v=>MODEL[v]).map(v=>LOADING[v]||(LOADING[v]=GL.loadAsync(new URL('./modeller/'+MODEL[v].f+'.glb?v=2',import.meta.url).href).then(g=>{CACHE[v]=prep(v,g.scene)}).catch(e=>{console.warn('araç modeli yüklenemedi',v,e)}))))}
export function vehicleReady(v){return !MODEL[v]||!!CACHE[v]}
function toF32(g,k){const at=g.attributes[k];if(!at||(at.array instanceof Float32Array&&!at.normalized))return;const c=at.itemSize,a=new Float32Array(at.count*c);for(let i=0;i<at.count;i++)for(let j=0;j<c;j++)a[i*c+j]=at.getComponent(i,j);g.setAttribute(k,new THREE.BufferAttribute(a,c))}
export function fixNormals(g){toF32(g,'position');let n=g.attributes.normal;if(!n){g.computeVertexNormals();n=g.attributes.normal}
  if(!(n.array instanceof Float32Array)||n.normalized){const a=new Float32Array(n.count*3);for(let i=0;i<n.count;i++){a[i*3]=n.getX(i);a[i*3+1]=n.getY(i);a[i*3+2]=n.getZ(i)}n=new THREE.BufferAttribute(a,3);g.setAttribute('normal',n)}
  const a=n.array;for(let i=0;i<a.length;i+=3){const x=a[i],y=a[i+1],z=a[i+2],l=Math.hypot(x,y,z);if(!(l>1e-4)){a[i]=0;a[i+1]=1;a[i+2]=0}else if(Math.abs(l-1)>.01){a[i]/=l;a[i+1]/=l;a[i+2]/=l}}n.needsUpdate=true}
function prep(v,scene){scene.updateMatrixWorld(true);scene.traverse(o=>{if(o.isMesh)fixNormals(o.geometry)});const wheels=[];scene.traverse(o=>{if(/^wheel/i.test(o.name)&&!wheels.some(w=>w.name===o.name)&&!(o.parent&&/^wheel/i.test(o.parent.name)))wheels.push(o)});
  const bb=new THREE.Box3();scene.traverse(o=>{if(o.isMesh&&!wheels.some(w=>isUnder(o,w)))bb.expandByObject(o)});const sz=bb.getSize(new THREE.Vector3());
  const wb=new THREE.Box3().setFromObject(wheels[0]);const r=(wb.max.y-wb.min.y)/2;
  // gövdeyi zemine oturt (tekerlek tabanı y=0), merkez: iki dingilin ortası
  const zs=wheels.map(w=>w.getWorldPosition(new THREE.Vector3()).z);const zc=(Math.max(...zs)+Math.min(...zs))/2;const allB=new THREE.Box3().setFromObject(scene);
  return{scene,wheelNames:wheels.map(w=>w.name),r,L:sz.z,W:sz.x,H:allB.max.y-allB.min.y,y0:allB.min.y,zc,wb:Math.max(...zs)-Math.min(...zs)}}
function isUnder(o,p){for(let q=o;q;q=q.parent)if(q===p)return true;return false}
const RCACHE={};
/* dokudaki boya bölgesini bul ve hedef renge boya (gölge ve yansımalar korunur) */
function recolorMap(key,tex,hex,o={}){const DH=o.dh||.075;const k=key+hex;if(RCACHE[k])return RCACHE[k];const img=tex.image;const w=img.width,h=img.height;const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(img,0,0);const id=g.getImageData(0,0,w,h),d=id.data;
  const hsl=(r,gg,b)=>{r/=255;gg/=255;b/=255;const mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),l=(mx+mn)/2;let hh=0,ss=0;if(mx!==mn){const dd=mx-mn;ss=l>.5?dd/(2-mx-mn):dd/(mx+mn);hh=mx===r?(gg-b)/dd+(gg<b?6:0):mx===gg?(b-r)/dd+2:(r-gg)/dd+4;hh/=6}return[hh,ss,l]};
  const hist=new Float32Array(36);for(let i=0;i<d.length;i+=16){const[hh,ss,l]=hsl(d[i],d[i+1],d[i+2]);if(ss>.25&&l>.12&&l<.85)hist[Math.floor(hh*36)%36]+=ss}let pk=0;for(let i=1;i<36;i++)if(hist[i]>hist[pk])pk=i;const h0=(pk+.5)/36;
  const Ls=[],Ss=[];const hd=a=>{let x=Math.abs(a-h0);return Math.min(x,1-x)};for(let i=0;i<d.length;i+=16){const[hh,ss,l]=hsl(d[i],d[i+1],d[i+2]);if(ss>.22&&hd(hh)<.05){Ls.push(l);Ss.push(ss)}}Ls.sort((a,b)=>a-b);Ss.sort((a,b)=>a-b);const L0=Ls[Ls.length>>1]||.5,S0=Ss[Ss.length>>1]||.5;
  const tc=new THREE.Color(hex);const T={};tc.getHSL(T);const kL=T.l>.75?.55:T.l<.2?.45:.9;
  const h2r=(hh,ss,l)=>{const q=l<.5?l*(1+ss):l+ss-l*ss,p=2*l-q;const f=t=>{t=(t+1)%1;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p};return[f(hh+1/3)*255,f(hh)*255,f(hh-1/3)*255]};
  for(let i=0;i<d.length;i+=4){const[hh,ss,l]=hsl(d[i],d[i+1],d[i+2]);const dh=hd(hh);const smin=o.smin||Math.max(.16,S0*.58),lm=L0*(o.lmin||.38);if(ss<smin||dh>DH||l<lm)continue;const wgt=Math.min(1,(DH-dh)/.03)*Math.min(1,(ss-smin)/.06)*Math.min(1,(l-lm)/(L0*.2));const nl=Math.max(0,Math.min(1,T.l+(l-L0)*kL));const ns=T.s<.06?T.s:Math.max(0,Math.min(1,T.s*(ss/S0)));const[r,gg,b]=h2r(T.h,ns,nl);
    d[i]=d[i]+(r-d[i])*wgt;d[i+1]=d[i+1]+(gg-d[i+1])*wgt;d[i+2]=d[i+2]+(b-d[i+2])*wgt}
  g.putImageData(id,0,0);const t=new THREE.CanvasTexture(c);t.flipY=tex.flipY;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=tex.wrapS;t.wrapT=tex.wrapT;t.anisotropy=8;t.channel=tex.channel;return RCACHE[k]=t}
let GLASS=null;
function buildModel(vid,color,D){mats();const C=CACHE[vid],MD=MODEL[vid];const g=new THREE.Group(),body=new THREE.Group();g.add(body);const src=C.scene.clone(true);src.position.set(0,-C.y0,-C.zc);body.add(src);src.updateMatrixWorld(true);
  GLASS=GLASS||new THREE.MeshPhysicalMaterial({color:'#1a232b',metalness:.1,roughness:.04,transparent:true,opacity:.55,envMapIntensity:1.6,clearcoat:1});
  let paint=null,tail=null;const mcache=new Map();
  src.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;const m=o.material;if(mcache.has(m)){o.material=mcache.get(m);if(o.material===paint){o.geometry=o.geometry.clone();o.userData.dent=true}return}let nm=m;
    if((m.transmission>0||/glass/i.test(m.name))&&!/mirror/i.test(m.name))nm=GLASS;
    else if(MD.paint==='tex'&&m.map&&(MD.mat?MD.mat.test(m.name):true)){nm=m.clone();nm.map=recolorMap(vid+(m.name||''),m.map,color,MD.rc);nm.envMapIntensity=1.1;if(!MD.mat){nm.roughness=Math.min(nm.roughness,.6)}paint=paint||nm}
    else if(MD.paint==='mat'&&MD.mat.test(m.name)){nm=new THREE.MeshPhysicalMaterial({color,metalness:.5,roughness:.3,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.1});paint=nm}
    else if(/tail|stop|red/i.test(m.name)){nm=m.clone();nm.name='tail';nm.emissive=new THREE.Color('#ff1a1a');nm.emissiveIntensity=.55;tail=nm}
    mcache.set(m,nm);o.material=nm;if(nm===paint&&!wheelOf(o)){o.geometry=o.geometry.clone();o.userData.dent=true}});
  function wheelOf(o){for(let q=o;q;q=q.parent)if(/^wheel/i.test(q.name))return true;return false}
  const wheels=[];for(const wn of C.wheelNames){const w=src.getObjectByName(wn);if(!w)continue;w.updateMatrixWorld(true);const wp=new THREE.Vector3(),wq=new THREE.Quaternion(),ws=new THREE.Vector3();w.matrixWorld.decompose(wp,wq,ws);
    // gövdenin yerel koordinatına göre konum
    const lp=body.worldToLocal(wp.clone());w.parent.remove(w);w.position.set(0,0,0);w.quaternion.copy(wq);w.scale.copy(ws);const piv=new THREE.Group();piv.position.copy(lp);const spin=new THREE.Group();spin.add(w);piv.add(spin);g.add(piv);wheels.push({piv,w:spin,r:C.r,front:lp.z>0})}
  let drv=null;if(D&&MD.seat){drv=driverMesh(D);drv.position.set(MD.seat[0],MD.seat[1],MD.seat[2]);body.add(drv)}
  if(!paint)paint=new THREE.MeshStandardMaterial({color});
  const S=Object.assign({},VEHICLES[vid],{L:C.L,W:C.W*.88,H:C.H,wr:C.r,wb:C.wb});return{g,body,wheels,spec:S,paint,driver:drv,camH:C.H,tail}}
