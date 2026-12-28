/* Fındık Rallisi — gerçek ölçülerle koddan üretilen araçlar.
   Gövde: yan profil + cam hattı + plan genişliği eğrilerinden kesitlerle örülür (loft).
   Ölçüler gerçek araçlardan: Corolla sedan, Golf hatchback, 4 serisi coupe, MX-5 cabrio,
   Sharan minivan, Transit minibüs, Hilux çift kabin pikap, 50 bg bahçe traktörü. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/jsm/geometries/RoundedBoxGeometry.js';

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
export function buildVehicle(vid,color,D){const S=VEHICLES[vid];mats();if(S.tractor)return buildTractor(S,color,D);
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

/* ---------------- traktör ---------------- */
function buildTractor(S,color,D){const g=new THREE.Group(),body=new THREE.Group();g.add(body);const paint=paintMat(color,null);paint.metalness=.3;paint.roughness=.38;
  const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0,sh=true)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=sh;m.receiveShadow=true;body.add(m);return m};
  const zR=-1.05,zF=1.05;// arka ve ön dingil (orijin ortada)
  // motor kaputu
  const hood=add(new RoundedBoxGeometry(.86,.62,1.95,4,.13),paint,0,1.20,.62);hood.userData.dent=true;
  add(new RoundedBoxGeometry(.80,.06,1.9,2,.03),new THREE.MeshStandardMaterial({color:'#f1f1ee',roughness:.4}),0,1.52,.62);
  add(new THREE.PlaneGeometry(.66,.46),M.grilleBars,0,1.18,1.605);
  for(const s of[-1,1]){add(new THREE.CylinderGeometry(.075,.075,.05,16),M.head,s*.3,1.38,1.6,Math.PI/2,0,0,false);add(new THREE.CylinderGeometry(.09,.09,.04,16),M.chrome,s*.3,1.38,1.585,Math.PI/2,0,0,false)}
  // şasi, motor bloğu, ön ağırlıklar, aks
  add(new THREE.BoxGeometry(.62,.42,2.1),M.darkAlloy,0,.76,.55);add(new RoundedBoxGeometry(.9,.34,.32,2,.05),M.black,0,.62,1.72);
  add(new THREE.BoxGeometry(1.35,.12,.16),M.black,0,.45,zF);
  // platform ve çamurluklar
  add(new THREE.BoxGeometry(1.25,.08,1.35),M.black,0,1.0,-.85);
  for(const s of[-1,1]){const fg=new THREE.CylinderGeometry(.84,.84,.5,28,1,true,-Math.PI*.15,Math.PI*1.05);fg.rotateZ(Math.PI/2);const f=new THREE.Mesh(fg,paint);f.material.side=THREE.DoubleSide;f.position.set(s*.86,.74,zR);f.castShadow=true;body.add(f);
    const ff=new THREE.CylinderGeometry(.5,.5,.3,20,1,true,0,Math.PI*.8);ff.rotateZ(Math.PI/2);const f2=new THREE.Mesh(ff,paint);f2.position.set(s*.74,.43,zF);body.add(f2)}
  // kabin: direkler, tavan, camlar
  const post=new THREE.BoxGeometry(.07,1.5,.07);for(const x of[-.66,.66])for(const z of[-.25,-1.48])add(post,M.black,x,1.78,z);
  add(new RoundedBoxGeometry(1.55,.12,1.55,3,.05),new THREE.MeshStandardMaterial({color:'#f1f1ee',roughness:.4}),0,2.58,-.86);
  const gl=M.glass;add(new THREE.PlaneGeometry(1.3,1.35),gl,0,1.8,-.25,0,0,0,false);add(new THREE.PlaneGeometry(1.3,1.35),gl,0,1.8,-1.48,0,Math.PI,0,false);
  for(const s of[-1,1])add(new THREE.PlaneGeometry(1.2,1.2),gl,s*.66,1.85,-.86,0,s*Math.PI/2,0,false);
  // koltuk, direksiyon, egzoz
  add(new RoundedBoxGeometry(.5,.12,.45,2,.04),M.seat,0,1.32,-1.0);add(new RoundedBoxGeometry(.5,.55,.1,2,.04),M.seat,0,1.6,-1.25,-.15);
  add(new THREE.CylinderGeometry(.025,.025,.5,8),M.black,0,1.55,-.45,.5);add(new THREE.TorusGeometry(.19,.022,8,24),M.black,0,1.78,-.55,-.9);
  add(new THREE.CylinderGeometry(.05,.05,1.1,12),M.black,.3,2.0,.15);add(new THREE.CylinderGeometry(.06,.05,.12,12),M.chrome,.3,2.58,.15);
  for(const s of[-1,1])add(new RoundedBoxGeometry(.14,.1,.08,2,.03),M.tail,s*.7,1.15,-1.5,0,0,0,false);
  let drv=null;if(D){drv=driverMesh(D);drv.position.set(0,1.38-.0,-1.0);body.add(drv)}
  const wheels=[];for(const[z,r,w,x]of[[zR,.74,.42,.86],[zF,.43,.26,.74]])for(const s of[-1,1]){const piv=new THREE.Group();piv.position.set(s*x,r,z);const wh=makeWheel(r,w,'trac',s);piv.add(wh);g.add(piv);wheels.push({piv,w:wh,r,front:z>0})}
  return{g,body,wheels,spec:S,paint,driver:drv,camH:S.H*.85}}
