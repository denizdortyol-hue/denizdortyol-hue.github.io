/* Fındık Rallisi — Karadeniz fındık bahçesi dağ yolu. three.js ile 3D yarış. */
import * as THREE from 'three';
import {Sky} from './vendor/jsm/objects/Sky.js';
import {RoundedBoxGeometry} from './vendor/jsm/geometries/RoundedBoxGeometry.js';
import {EffectComposer} from './vendor/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/jsm/postprocessing/RenderPass.js';
import {ShaderPass} from './vendor/jsm/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from './vendor/jsm/postprocessing/OutputPass.js';
import {buildVehicle,VEHICLES,VEH_IDS,COLORS} from './araclar.js?v=1';
export {VEHICLES,VEH_IDS,COLORS};

const DBG=new URLSearchParams(location.search).has('debug');
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
let rs=1234567;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647;

/* ---------------- kalite ---------------- */
export let Q=(()=>{try{return localStorage.getItem('yr_q')||'hi'}catch(e){return'hi'}})();let Qset=(()=>{try{return!!localStorage.getItem('yr_q')}catch(e){return false}})();

/* ---------------- sürücüler (ÖteKavli videolarındaki karakterler) ---------------- */
export const DRIVERS={
  hanife:{name:'Hanife',car:'traktor',paint:'#2f8f3a',skin:'#f6dcc0',hair:'scarf',hairCol:'#6a4a3a',shirt:'#bcd6ea',veh:'Fındık traktörü'},
  maksar:{name:'Maksar',car:'pikap',paint:'#5a7a4a',skin:'#e3b48e',hair:'bald',hairCol:'#3a2a20',shirt:'#5a7a4a',veh:'Eski pikap'},
  necla:{name:'Necla',car:'minibus',paint:'#c0507a',skin:'#f0c8a0',hair:'bun',hairCol:'#5a3a28',shirt:'#c0507a',veh:'Çekirdek aile minibüsü'},
  leyla:{name:'Leyla',car:'sedan',paint:'#2f7a6a',skin:'#f4d2b0',hair:'scarf',hairCol:'#2f7a6a',shirt:'#e8a0a0',veh:'Aile sedanı'},
  eniste:{name:'Enişte',car:'kamyonet',paint:'#c98a3a',skin:'#e6b890',hair:'bald',hairCol:'#e6b890',shirt:'#6b4a2a',veh:'Kamyonet'},
  bahattin:{name:'Bahattin',car:'sedan',paint:'#6a6d74',skin:'#e3b48e',hair:'short',hairCol:'#7a7470',shirt:'#4a4d52',veh:'Emektar sedan'},
  merve:{name:'Merve',car:'hatch',paint:'#e6e9f0',skin:'#f6dcc0',hair:'long',hairCol:'#3a2518',shirt:'#dfe2ea',veh:'Kedili hatchback'},
  muco:{name:'Müco',car:'minivan',paint:'#8a4fd0',skin:'#e9c3a0',hair:'long',hairCol:'#a8743f',shirt:'#6a2e44',veh:'Violet Butik minivanı'},
  melo:{name:'Melo',car:'coupe',paint:'#d8263a',skin:'#f6dcc0',hair:'long',hairCol:'#ecd28e',shirt:'#1d1622',veh:'Kırmızı coupe'},
  bade:{name:'Bade',car:'hatch',paint:'#1d1622',skin:'#f0c8a0',hair:'long',hairCol:'#3a2518',shirt:'#1d1622',veh:'Siyah hatchback'},
  nazan:{name:'Nazan',car:'cabrio',paint:'#a9c4dc',skin:'#e6ad84',hair:'long',hairCol:'#f4e6b8',shirt:'#a9c4dc',glasses:true,veh:'Üstü açık cabrio'},
};
export const IDS=Object.keys(DRIVERS);
/* araç tipleri: azami hız (m/sn), ivme, yol tutuş, kütle, boyutlar */
const VT={
  traktor:{vmax:38,acc:11,grip:5.2,mass:1.6,len:4.0,wid:2.1},
  pikap:{vmax:46,acc:12,grip:4.6,mass:1.35,len:5.0,wid:2.1},
  minibus:{vmax:43,acc:11,grip:4.4,mass:1.5,len:5.2,wid:2.1},
  kamyonet:{vmax:44,acc:11.5,grip:4.5,mass:1.55,len:5.3,wid:2.15},
  minivan:{vmax:47,acc:12.5,grip:4.8,mass:1.25,len:4.8,wid:2.0},
  sedan:{vmax:50,acc:13,grip:5.0,mass:1.1,len:4.6,wid:1.9},
  hatch:{vmax:49,acc:14,grip:5.3,mass:0.95,len:4.0,wid:1.85},
  coupe:{vmax:54,acc:14.5,grip:5.1,mass:1.0,len:4.4,wid:1.9},
  cabrio:{vmax:52,acc:14,grip:5.0,mass:1.0,len:4.4,wid:1.9},
};

/* ---------------- sahne ---------------- */
let renderer,scene,camera,composer,gradePass,bloomPass,sun,hemi,sky,pmrem,envRT;
const W0={w:innerWidth,h:innerHeight};
export function init(canvas){
  renderer=new THREE.WebGLRenderer({canvas,antialias:Q==='hi',powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,Q==='hi'?1.6:1));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.62;
  renderer.shadowMap.enabled=Q==='hi';renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0xa3c2cf,0.0017);
  camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,0.3,1400);
  // gökyüzü (fiziksel gökyüzü + çevre ışığı; arabalarda yansıma buradan gelir)
  sky=new Sky();sky.scale.setScalar(4000);scene.add(sky);const su=sky.material.uniforms;su.turbidity.value=4;su.rayleigh.value=2.4;su.mieCoefficient.value=0.004;su.mieDirectionalG.value=0.86;
  const sunDir=new THREE.Vector3().setFromSphericalCoords(1,THREE.MathUtils.degToRad(64),THREE.MathUtils.degToRad(205));su.sunPosition.value.copy(sunDir);
  pmrem=new THREE.PMREMGenerator(renderer);const envScene=new THREE.Scene();const sk2=new Sky();sk2.scale.setScalar(1000);Object.assign(sk2.material.uniforms.sunPosition.value,sunDir);
  for(const k of['turbidity','rayleigh','mieCoefficient','mieDirectionalG'])sk2.material.uniforms[k].value=su[k].value;envScene.add(sk2);
  envRT=pmrem.fromScene(envScene,0.02);scene.environment=envRT.texture;scene.environmentIntensity=0.85;
  hemi=new THREE.HemisphereLight(0xdcecff,0x4a6a30,0.9);scene.add(hemi);
  sun=new THREE.DirectionalLight(0xfff1d8,2.6);sun.position.copy(sunDir).multiplyScalar(160);scene.add(sun);scene.add(sun.target);
  sun.castShadow=Q==='hi';sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=-70;sc.right=70;sc.top=70;sc.bottom=-70;sc.near=10;sc.far=420;sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.04;sun.shadow.radius=4;
  buildWorld();
  if(Q==='hi'){composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
    bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),0.32,0.55,0.92);composer.addPass(bloomPass);
    gradePass=new ShaderPass(GradeShader);composer.addPass(gradePass);composer.addPass(new OutputPass())}
  addEventListener('resize',resize);resize();
}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(composer)composer.setSize(w,h)}
/* renk ayarı + kenar karartma + hızda bulanıklık + gren */
const GradeShader={uniforms:{tDiffuse:{value:null},speed:{value:0},time:{value:0}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float speed;uniform float time;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 c=vec2(.5,.45);vec2 d=vUv-c;float r=length(d);vec4 col=vec4(0.);float bl=speed*smoothstep(.12,.55,r)*.045;
    for(int i=0;i<6;i++){float k=float(i)/5.;col+=texture2D(tDiffuse,vUv-d*bl*k);}col/=6.;
    vec3 x=col.rgb;x=pow(x,vec3(.96));x*=vec3(1.04,1.01,.95);x=mix(vec3(dot(x,vec3(.299,.587,.114))),x,1.08);
    x*=1.-.38*smoothstep(.45,.95,r);x+=(h(vUv*vec2(1600.,900.)+time)-.5)*.025;gl_FragColor=vec4(x,col.a);}`};

/* ---------------- dokular (kodla üretilen) ---------------- */
function noiseCanvas(n,fn){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');const id=g.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const[r,gg,b]=fn(x,y);const i=(y*n+x)*4;id.data[i]=r;id.data[i+1]=gg;id.data[i+2]=b;id.data[i+3]=255}g.putImageData(id,0,0);return c}
function vnoise(){const P=new Uint8Array(512);for(let i=0;i<256;i++)P[i]=i;for(let i=255;i>0;i--){const j=Math.floor(rnd()*(i+1));[P[i],P[j]]=[P[j],P[i]]}for(let i=0;i<256;i++)P[i+256]=P[i];
  const G=(h,x,y)=>((h&1)?x:-x)+((h&2)?y:-y);const f=t=>t*t*t*(t*(t*6-15)+10);
  return(x,y)=>{const X=Math.floor(x)&255,Y=Math.floor(y)&255;x-=Math.floor(x);y-=Math.floor(y);const u=f(x),v=f(y);const a=P[X]+Y,b=P[X+1]+Y;
    return lerp(lerp(G(P[a],x,y),G(P[b],x-1,y),u),lerp(G(P[a+1],x,y-1),G(P[b+1],x-1,y-1),u),v)}}
const N2=vnoise();const fbm=(x,y,o=5)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*N2(x*f,y*f);f*=2;a*=.5}return s};
function heightToNormal(hc,n,str){const g=hc.getContext('2d').getImageData(0,0,n,n).data;const H=(x,y)=>g[(((y+n)%n)*n+((x+n)%n))*4]/255;
  return noiseCanvas(n,(x,y)=>{const dx=(H(x+1,y)-H(x-1,y))*str,dy=(H(x,y+1)-H(x,y-1))*str;const l=Math.hypot(dx,dy,1);return[(-dx/l*.5+.5)*255,(-dy/l*.5+.5)*255,(1/l*.5+.5)*255]})}
function tex(c,rep){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);t.anisotropy=8;return t}

/* ---------------- pist ---------------- */
export const T={pts:[],N:0,halfW:7,len:0};
function buildTrack(){
  // dağ yolu: virajlı, iniş-çıkışlı kapalı tur
  const cp=[[0,0,0],[90,4,-20],[170,10,10],[230,16,80],[210,20,160],[140,18,200],[80,12,170],[40,9,220],[-30,14,250],[-110,22,215],[-160,26,140],[-150,20,70],[-200,14,10],[-170,8,-70],[-90,4,-90],[-40,2,-40]];
  const curve=new THREE.CatmullRomCurve3(cp.map(p=>new THREE.Vector3(p[0]*1.35,p[1]*1.3,p[2]*1.35)),true,'centripetal',0.5);
  const N=1400;T.N=N;T.curve=curve;T.len=curve.getLength();
  for(let i=0;i<N;i++){const u=i/N;const p=curve.getPointAt(u),tg=curve.getTangentAt(u);const r=new THREE.Vector3(-tg.z,0,tg.x).normalize();T.pts.push({p,t:tg,r,k:0,bank:0})}
  for(let i=0;i<N;i++){const a=T.pts[(i-6+N)%N].t,b=T.pts[(i+6)%N].t;const ang=Math.atan2(a.x*b.z-a.z*b.x,a.x*b.x+a.z*b.z);T.pts[i].k=ang/(12*T.len/N)}
  for(let i=0;i<N;i++){let s=0;for(let j=-10;j<=10;j++)s+=T.pts[(i+j+N)%N].k;T.pts[i].ks=s/21;T.pts[i].bank=clamp(-T.pts[i].ks*9,-.12,.12)}
  // arama ızgarası
  T.grid=new Map();const cell=20;T.cell=cell;for(let i=0;i<N;i++){const p=T.pts[i].p;const key=Math.floor(p.x/cell)+','+Math.floor(p.z/cell);if(!T.grid.has(key))T.grid.set(key,[]);T.grid.get(key).push(i)}
}
function nearestAny(x,z){const cx=Math.floor(x/T.cell),cz=Math.floor(z/T.cell);let bi=-1,bd=1e18;for(let r=0;r<=4&&bi<0;r++){for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const L=T.grid.get((cx+a)+','+(cz+b));if(L)for(const i of L){const p=T.pts[i].p;const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;bi=i}}}}return bi<0?0:bi}
function nearestFrom(i0,x,z,win=40){let bi=i0,bd=1e18;for(let k=-win;k<=win;k++){const i=(i0+k+T.N)%T.N;const p=T.pts[i].p;const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;bi=i}}return bi}
/* bir noktanın pist üzerindeki konumu: yan uzaklık, yükseklik */
function trackInfo(i,x,z){const P=T.pts[i],Q2=T.pts[(i+1)%T.N];const dx=x-P.p.x,dz=z-P.p.z;const lat=dx*P.r.x+dz*P.r.z;const fw=dx*P.t.x+dz*P.t.z;const segL=T.len/T.N;const f=clamp(fw/segL,0,1);
  const y=lerp(P.p.y,Q2.p.y,f)+lat*Math.sin(P.bank);return{lat,y}}
function terrainH(x,z){return fbm(x*.006,z*.006,5)*38+fbm(x*.02+7,z*.02,3)*5}
function groundH(x,z){const i=nearestAny(x,z);const P=T.pts[i].p;const d=Math.hypot(x-P.x,z-P.z);const th=terrainH(x,z);const ry=P.y-0.25;const t=clamp((d-T.halfW-3)/26,0,1);const s=t*t*(3-2*t);return lerp(ry,Math.max(th,ry-30),s)}

function buildWorld(){
  buildTrack();
  // --- asfalt: kodla üretilmiş doku, kabartma (normal) ve pürüzlülük haritası
  const n=512;const asH=noiseCanvas(n,(x,y)=>{const v=128+fbm(x*.08,y*.08,4)*90+(rnd()-.5)*70;return[v,v,v]});
  const asC=noiseCanvas(n,(x,y)=>{const v=62+fbm(x*.05,y*.05,4)*26+(rnd()-.5)*22;const s=rnd()<.012?60:0;return[v+s,v+s+2,v+s+6]});
  const g=asC.getContext('2d');g.fillStyle='rgba(240,240,232,.92)';for(let y=0;y<n;y+=128){g.fillRect(n/2-5,y,10,64)}g.fillRect(14,0,10,n);g.fillRect(n-24,0,10,n);
  g.fillStyle='rgba(20,18,16,.35)';for(let i=0;i<40;i++){g.beginPath();g.ellipse(80+rnd()*350,rnd()*n,6+rnd()*16,30+rnd()*60,0,0,7);g.fill()}
  const asR=noiseCanvas(n,(x,y)=>{const v=190+fbm(x*.03+3,y*.03,3)*80;return[v,v,v]});
  const roadMat=new THREE.MeshStandardMaterial({map:tex(asC),normalMap:tex(heightToNormal(asH,n,3)),roughnessMap:tex(asR),roughness:1,metalness:0,normalScale:new THREE.Vector2(.8,.8)});
  roadMat.map.colorSpace=THREE.SRGBColorSpace;roadMat.side=THREE.DoubleSide;roadMat.polygonOffset=true;roadMat.polygonOffsetFactor=-2;roadMat.polygonOffsetUnits=-2;
  const pos=[],uv=[],idx=[];let v=0;const N=T.N;const segL=T.len/N;
  for(let i=0;i<=N;i++){const P=T.pts[i%N];for(const s of[-1,1]){const w=T.halfW*s;pos.push(P.p.x+P.r.x*w,P.p.y+w*Math.sin(P.bank)+0.02,P.p.z+P.r.z*w);uv.push(s<0?0:1,i*segL/14)}if(i<N){idx.push(v,v+2,v+1,v+1,v+2,v+3)}v+=2}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));rg.setIndex(idx);rg.computeVertexNormals();
  const road=new THREE.Mesh(rg,roadMat);road.receiveShadow=true;scene.add(road);
  // --- bordürler (keskin virajlarda kırmızı-beyaz)
  const kc=document.createElement('canvas');kc.width=8;kc.height=64;const kg=kc.getContext('2d');kg.fillStyle='#d92a2a';kg.fillRect(0,0,8,32);kg.fillStyle='#f4f4f0';kg.fillRect(0,32,8,32);
  const kerbMat=new THREE.MeshStandardMaterial({map:tex(kc),roughness:.6,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});kerbMat.map.colorSpace=THREE.SRGBColorSpace;
  for(const side of[-1,1]){const kp=[],ku=[],ki=[];let kv=0;for(let i=0;i<=N;i++){const P=T.pts[i%N];const on=Math.abs(P.ks)>0.006&&Math.sign(-P.ks)===side||Math.abs(P.ks)>0.012;const w0=T.halfW*side,w1=(T.halfW+(on?1.3:0.01))*side;
      for(const w of[w0,w1])kp.push(P.p.x+P.r.x*w,P.p.y+w*Math.sin(P.bank)+0.06,P.p.z+P.r.z*w);ku.push(0,i*segL/4,1,i*segL/4);if(i<N)side>0?ki.push(kv,kv+2,kv+1,kv+1,kv+2,kv+3):ki.push(kv,kv+1,kv+2,kv+1,kv+3,kv+2);kv+=2}
    const kgm=new THREE.BufferGeometry();kgm.setAttribute('position',new THREE.Float32BufferAttribute(kp,3));kgm.setAttribute('uv',new THREE.Float32BufferAttribute(ku,2));kgm.setIndex(ki);kgm.computeVertexNormals();const km=new THREE.Mesh(kgm,kerbMat);km.receiveShadow=true;scene.add(km)}
  // --- arazi: tepeler, yolun etrafında yumuşak geçiş, köşe gölgesi (AO) köşelere ve yol kenarına işlenmiş
  const S=900,R=Q==='hi'?220:150;const tg=new THREE.PlaneGeometry(S,S,R,R);tg.rotateX(-Math.PI/2);const tp=tg.attributes.position;const col=[];
  const cGrass=new THREE.Color('#4f7f2e'),cGrass2=new THREE.Color('#6c9a3a'),cDirt=new THREE.Color('#7a5a3a'),cDark=new THREE.Color('#2c4a1c');
  for(let i=0;i<tp.count;i++){const x=tp.getX(i)+20,z=tp.getZ(i)+80;tp.setX(i,x);tp.setZ(i,z);const ii=nearestAny(x,z);const P=T.pts[ii].p;const d=Math.hypot(x-P.x,z-P.z);const y=groundH(x,z);tp.setY(i,y-(d<T.halfW+2.5?0.9:d<T.halfW+5?0.4:0));
    const c=cGrass.clone().lerp(cGrass2,clamp(fbm(x*.03,z*.03,3)+.5,0,1));if(d<T.halfW+4)c.lerp(cDirt,clamp(1-(d-T.halfW)/4,0,1)*.8);const ao=clamp(1-(d-T.halfW)/3,0,1)*.35;c.lerp(cDark,ao+clamp(-fbm(x*.012,z*.012,2),0,1)*.25);col.push(c.r,c.g,c.b)}
  tg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));tg.computeVertexNormals();
  const grH=noiseCanvas(256,(x,y)=>{const v=128+fbm(x*.2,y*.2,3)*120+(rnd()-.5)*60;return[v,v,v]});const grC=noiseCanvas(256,(x,y)=>{const v=200+fbm(x*.15,y*.15,3)*50+(rnd()-.5)*40;return[v*.9,v,v*.8]});
  const terMat=new THREE.MeshStandardMaterial({vertexColors:true,map:tex(grC,[90,90]),normalMap:tex(heightToNormal(grH,256,4),[90,90]),roughness:.95});terMat.map.colorSpace=THREE.SRGBColorSpace;
  const ter=new THREE.Mesh(tg,terMat);ter.receiveShadow=true;scene.add(ter);
  // uzak dağlar
  const mm=new THREE.MeshStandardMaterial({color:'#5f7f6a',roughness:1,flatShading:true});for(let i=0;i<22;i++){const a=i/22*Math.PI*2,R2=520+rnd()*120;const h=90+rnd()*120;const cg=new THREE.ConeGeometry(110+rnd()*70,h,18,8);const cp2=cg.attributes.position;const sd=rnd()*50;for(let j=0;j<cp2.count;j++){const x=cp2.getX(j),y=cp2.getY(j),z=cp2.getZ(j);const f=1+fbm(x*.02+sd,z*.02+y*.01,3)*.55;cp2.setXYZ(j,x*f,y+fbm(x*.03,z*.03+sd,2)*h*.15,z*f)}cg.computeVertexNormals();const m=new THREE.Mesh(cg,mm);m.position.set(20+Math.cos(a)*R2,h/2-20,80+Math.sin(a)*R2);scene.add(m)}
  // --- fındık ocakları (instanced), yamaçlara sıralı
  const bushG=new THREE.IcosahedronGeometry(1,1);const bp=bushG.attributes.position;for(let i=0;i<bp.count;i++){const s=1+(rnd()-.5)*.35;bp.setXYZ(i,bp.getX(i)*s,bp.getY(i)*s*.85,bp.getZ(i)*s)}bushG.computeVertexNormals();
  const lfC=noiseCanvas(128,(x,y)=>{const v=fbm(x*.2,y*.2,3);return[60+v*40,110+v*70,40+v*30]});
  const bushM=new THREE.MeshStandardMaterial({color:'#ffffff',map:tex(lfC),roughness:.85,flatShading:true});bushM.map.colorSpace=THREE.SRGBColorSpace;
  const trunkM=new THREE.MeshStandardMaterial({color:'#5a3a24',roughness:1});const nB=Q==='hi'?1500:800;
  const bush=new THREE.InstancedMesh(bushG,bushM,nB),trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.18,.28,1.6,5),trunkM,nB);bush.castShadow=Q==='hi';bush.receiveShadow=true;
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),ps=new THREE.Vector3(),cc=new THREE.Color();let k=0,tries=0;
  while(k<nB&&tries<nB*8){tries++;const x=20+(rnd()-.5)*700,z=80+(rnd()-.5)*700;const rowx=Math.round(x/7)*7+(rnd()-.5)*1.2;const ii=nearestAny(rowx,z);const P=T.pts[ii].p;const d=Math.hypot(rowx-P.x,z-P.z);if(d<T.halfW+5)continue;
    const y=groundH(rowx,z);const s=1.6+rnd()*1.4;ps.set(rowx,y+s*.8,z);q.setFromAxisAngle(new THREE.Vector3(0,1,0),rnd()*6);sc.set(s*1.2,s,s*1.2);m4.compose(ps,q,sc);bush.setMatrixAt(k,m4);
    cc.setHSL(.24+rnd()*.06,.45+rnd()*.2,.42+rnd()*.16);bush.setColorAt(k,cc);ps.set(rowx,y+.6,z);sc.set(1,1,1);m4.compose(ps,q,sc);trunk.setMatrixAt(k,m4);k++}
  bush.count=trunk.count=k;scene.add(bush,trunk);
  // --- korkuluk: virajların dış kenarında
  const postG=new THREE.BoxGeometry(.15,.9,.15),postM=new THREE.MeshStandardMaterial({color:'#b8bcc2',metalness:.7,roughness:.35});const nP=Math.floor(N/5);const posts=new THREE.InstancedMesh(postG,postM,nP*2);let pc=0;
  T.rail=new Uint8Array(N);
  for(let i=0;i<N;i+=5){const P=T.pts[i];if(Math.abs(P.ks)<0.004)continue;const side=P.ks>0?-1:1;for(let j=0;j<5;j++)T.rail[(i+j)%N]=side>0?2:1;const w=(T.halfW+2.2)*side;ps.set(P.p.x+P.r.x*w,P.p.y+.45,P.p.z+P.r.z*w);m4.compose(ps,q.identity(),sc.set(1,1,1));posts.setMatrixAt(pc++,m4)}
  posts.count=pc;posts.castShadow=Q==='hi';scene.add(posts);
  // korkuluk bandı
  for(const side of[-1,1]){const rp=[],ri=[];let rv=0,open=false;for(let i=0;i<=N;i++){const P=T.pts[i%N];const on=T.rail[i%N]===(side>0?2:1);if(on){const w=(T.halfW+2.2)*side;for(const h of[.55,.85])rp.push(P.p.x+P.r.x*w,P.p.y+h,P.p.z+P.r.z*w);if(open)ri.push(rv-2,rv,rv-1,rv-1,rv,rv+1);rv+=2;open=true}else open=false}
    const rgm=new THREE.BufferGeometry();rgm.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));rgm.setIndex(ri);rgm.computeVertexNormals();const rm=new THREE.Mesh(rgm,new THREE.MeshStandardMaterial({color:'#d6dade',metalness:.85,roughness:.25,side:THREE.DoubleSide}));scene.add(rm)}
  // --- başlangıç kapısı
  const P0=T.pts[0];const gate=new THREE.Group();const gm=new THREE.MeshStandardMaterial({color:'#8a5a34',roughness:.8});
  for(const s of[-1,1]){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.25,.3,7,8),gm);pole.position.set(P0.r.x*(T.halfW+1.5)*s,3.5,P0.r.z*(T.halfW+1.5)*s);pole.castShadow=true;gate.add(pole)}
  const bc=document.createElement('canvas');bc.width=512;bc.height=96;const bg2=bc.getContext('2d');bg2.fillStyle='#2f6a3a';bg2.fillRect(0,0,512,96);bg2.fillStyle='#ffe9b8';bg2.font='bold 54px sans-serif';bg2.textAlign='center';bg2.fillText('FINDIK RALLİSİ',256,66);
  const btx=new THREE.CanvasTexture(bc);btx.colorSpace=THREE.SRGBColorSpace;const ban=new THREE.Mesh(new THREE.PlaneGeometry(T.halfW*2+3,2.4),new THREE.MeshStandardMaterial({map:btx,side:THREE.DoubleSide,roughness:.7}));ban.position.y=6;gate.add(ban);
  gate.position.copy(P0.p);gate.lookAt(P0.p.clone().add(P0.t));scene.add(gate);
  // başlangıç çizgisi
  const cch=document.createElement('canvas');cch.width=128;cch.height=16;const cg=cch.getContext('2d');for(let i=0;i<16;i++)for(let j=0;j<2;j++){cg.fillStyle=(i+j)%2?'#111':'#eee';cg.fillRect(i*8,j*8,8,8)}
  const line=new THREE.Mesh(new THREE.PlaneGeometry(T.halfW*2,1.6),new THREE.MeshStandardMaterial({map:tex(cch),roughness:.8}));line.rotation.x=-Math.PI/2;line.position.copy(P0.p).y+=.04;line.rotation.z=-Math.atan2(P0.t.x,P0.t.z)+Math.PI/2;scene.add(line);
  buildNuts();buildObstacles();buildParticles();
}

/* ---------------- arabalar (kodla modellenmiş) ---------------- */
const tireM=new THREE.MeshStandardMaterial({color:'#1c1c1e',roughness:.92});const rimM=new THREE.MeshStandardMaterial({color:'#c8ccd2',metalness:.9,roughness:.25});
const glassM=new THREE.MeshPhysicalMaterial({color:'#9fb8c8',metalness:0,roughness:.05,transparent:true,opacity:.42,envMapIntensity:1.6});
const chromeM=new THREE.MeshStandardMaterial({color:'#e8ecf0',metalness:1,roughness:.12});
const headM=new THREE.MeshStandardMaterial({color:'#fff8e0',emissive:'#fff4d0',emissiveIntensity:1.2});const tailM=new THREE.MeshStandardMaterial({color:'#a01010',emissive:'#ff2020',emissiveIntensity:.8});
function paintMat(c){return new THREE.MeshPhysicalMaterial({color:c,metalness:.55,roughness:.32,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.1})}
function wheel(r,w){const g=new THREE.Group();const t=new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,20),tireM);t.rotation.z=Math.PI/2;const rm=new THREE.Mesh(new THREE.CylinderGeometry(r*.62,r*.62,w*1.02,10),rimM);rm.rotation.z=Math.PI/2;g.add(t,rm);g.traverse(o=>{o.castShadow=Q==='hi'});return g}
function driverMesh(D){const g=new THREE.Group();const skin=new THREE.MeshStandardMaterial({color:D.skin,roughness:.7});const hm=new THREE.MeshStandardMaterial({color:D.hairCol,roughness:.8});
  const body=new THREE.Mesh(new RoundedBoxGeometry(.6,.6,.4,2,.12),new THREE.MeshStandardMaterial({color:D.shirt,roughness:.85}));body.position.y=.3;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.2,14,10),skin);head.position.y=.82;g.add(head);
  if(D.hair==='scarf'){const s=new THREE.Mesh(new THREE.SphereGeometry(.235,14,10,0,Math.PI*2,0,Math.PI*.62),hm);s.position.y=.84;s.rotation.x=-.35;g.add(s)}
  else if(D.hair==='long'){const s=new THREE.Mesh(new THREE.SphereGeometry(.215,14,10,0,Math.PI*2,0,Math.PI*.55),hm);s.position.y=.85;g.add(s);const b=new THREE.Mesh(new THREE.BoxGeometry(.34,.4,.12),hm);b.position.set(0,.66,-.14);g.add(b)}
  else if(D.hair==='bun'){const s=new THREE.Mesh(new THREE.SphereGeometry(.212,14,10,0,Math.PI*2,0,Math.PI*.5),hm);s.position.y=.85;g.add(s);const b=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),hm);b.position.set(0,1.0,-.12);g.add(b)}
  else if(D.hair==='short'){const s=new THREE.Mesh(new THREE.SphereGeometry(.21,14,10,0,Math.PI*2,0,Math.PI*.45),hm);s.position.y=.85;g.add(s)}
  return g}
export const EQ={vmax:46,acc:13,grip:5.0,mass:1.2};// tüm araçların gücü eşit
function makeCar(id,vid,color){const D=DRIVERS[id];const A=buildVehicle(vid,color||D.paint,D);const S=A.spec;
  const V={...EQ,len:S.L,wid:S.W,camH:A.camH};
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(S.W*1.45,S.L*1.15),new THREE.MeshBasicMaterial({map:blobTex(),transparent:true,depthWrite:false,opacity:.8}));sh.rotation.x=-Math.PI/2;sh.position.y=.03;A.g.add(sh);
  A.g.traverse(o=>{if(o.isMesh&&Q!=='hi')o.castShadow=false});
  return{g:A.g,body:A.body,wheels:A.wheels,V,D,vid,paint:A.paint,shadow:sh}}
let _blob=null;function blobTex(){if(_blob)return _blob;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const gr=x.createRadialGradient(32,32,2,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.75)');gr.addColorStop(.6,'rgba(0,0,0,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);_blob=new THREE.CanvasTexture(c);return _blob}
/* çarpınca kaportada göçük */
function dent(car,wx,wz,amt){const inv=new THREE.Matrix4().copy(car.body.matrixWorld).invert();car.g.updateMatrixWorld(true);const lp=new THREE.Vector3(wx,car.g.position.y+.8,wz).applyMatrix4(inv);
  car.body.children.forEach(m=>{if(!m.geometry||!m.userData.dent)return;const p=m.geometry.attributes.position;const c=new THREE.Vector3(lp.x-m.position.x,lp.y-m.position.y,lp.z-m.position.z);let ch=false;
    for(let i=0;i<p.count;i++){const dx=p.getX(i)-c.x,dy=p.getY(i)-c.y,dz=p.getZ(i)-c.z;const d2=dx*dx+dy*dy+dz*dz;if(d2<1.2){const f=(1-d2/1.2)*amt;const l=Math.sqrt(d2)||1;p.setXYZ(i,p.getX(i)-dx/l*f,p.getY(i)-dy/l*f*.4,p.getZ(i)-dz/l*f);ch=true}}
    if(ch){p.needsUpdate=true;m.geometry.computeVertexNormals()}})}

/* ---------------- fındıklar ---------------- */
let nutMesh,goldMesh;const nuts=[];
function nutGeo(){const g=new THREE.SphereGeometry(.42,14,10);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>.1)p.setY(i,y*1.25);p.setX(i,p.getX(i)*(1-.18*Math.max(0,y)));p.setZ(i,p.getZ(i)*(1-.18*Math.max(0,y)))}g.computeVertexNormals();const col=[];for(let i=0;i<p.count;i++){const y=p.getY(i);const c=new THREE.Color(y<-.22?'#d9b98a':y>.42?'#5a3216':'#8f5426');col.push(c.r,c.g,c.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}
function buildNuts(){const g=nutGeo();nutMesh=new THREE.InstancedMesh(g,new THREE.MeshPhysicalMaterial({color:'#ffffff',vertexColors:true,roughness:.35,clearcoat:.6,metalness:0}),400);goldMesh=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:'#ffcc33',metalness:1,roughness:.2,emissive:'#7a5200',emissiveIntensity:.6}),40);
  let i=80;while(i<T.N-20){const lane=(rnd()-.5)*T.halfW*1.2;const cnt=3+Math.floor(rnd()*3);const gold=rnd()<.12;for(let k=0;k<cnt;k++){const P=T.pts[(i+k*6)%T.N];nuts.push({i:(i+k*6)%T.N,lat:lane,x:P.p.x+P.r.x*lane,z:P.p.z+P.r.z*lane,y:P.p.y+lane*Math.sin(P.bank)+.9,gold:gold&&k===1,off:0})}i+=50+Math.floor(rnd()*40)}
  scene.add(nutMesh,goldMesh)}
function updNuts(t){let a=0,b=0;const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(1,1,1),p=new THREE.Vector3();
  for(const n of nuts){if(n.off>t)continue;q.setFromAxisAngle(new THREE.Vector3(0,1,0),t*2+n.x);p.set(n.x,n.y+Math.sin(t*3+n.z)*.15,n.z);m4.compose(p,q,s);if(n.gold){if(b<40)goldMesh.setMatrixAt(b++,m4)}else if(a<400)nutMesh.setMatrixAt(a++,m4)}
  nutMesh.count=a;goldMesh.count=b;nutMesh.instanceMatrix.needsUpdate=true;goldMesh.instanceMatrix.needsUpdate=true}

/* ---------------- engeller: kaya, kütük, koni, fındık çuvalı, çamur ---------------- */
export const OBS=[];
function onTrack(i,lat){const P=T.pts[((i%T.N)+T.N)%T.N];return{x:P.p.x+P.r.x*lat,z:P.p.z+P.r.z*lat,y:P.p.y+lat*Math.sin(P.bank),P}}
function buildObstacles(){
  const rC=noiseCanvas(256,(x,y)=>{const v=110+fbm(x*.06,y*.06,5)*120+(Math.random()-.5)*30;return[v*.95,v*.93,v*.88]});const rH=noiseCanvas(256,(x,y)=>{const v=128+fbm(x*.08+3,y*.08,5)*160;return[v,v,v]});
  const rockM=new THREE.MeshStandardMaterial({map:tex(rC),normalMap:tex(heightToNormal(rH,256,5)),roughness:.9});rockM.map.colorSpace=THREE.SRGBColorSpace;
  const bC=noiseCanvas(256,(x,y)=>{const v=70+fbm(x*.02,y*.25,4)*70+(Math.random()-.5)*20;return[v*1.05,v*.78,v*.55]});const bH=noiseCanvas(256,(x,y)=>{const v=128+fbm(x*.03,y*.4,4)*200;return[v,v,v]});
  const barkM=new THREE.MeshStandardMaterial({map:tex(bC),normalMap:tex(heightToNormal(bH,256,6)),roughness:.95});barkM.map.colorSpace=THREE.SRGBColorSpace;
  const ringC=document.createElement('canvas');ringC.width=ringC.height=128;{const g=ringC.getContext('2d');g.fillStyle='#c9a272';g.fillRect(0,0,128,128);g.strokeStyle='rgba(110,70,35,.55)';for(let r=4;r<64;r+=5+Math.random()*3){g.lineWidth=1+Math.random();g.beginPath();g.arc(64,64,r,0,7);g.stroke()}g.strokeStyle='#5a3a20';g.lineWidth=8;g.beginPath();g.arc(64,64,62,0,7);g.stroke()}
  const endM=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(ringC),roughness:.85});endM.map.colorSpace=THREE.SRGBColorSpace;
  const coneM=new THREE.MeshStandardMaterial({color:'#ff5a12',roughness:.45}),whiteM=new THREE.MeshStandardMaterial({color:'#f4f4f4',roughness:.3,emissive:'#333'}),blackM=new THREE.MeshStandardMaterial({color:'#151515',roughness:.8});
  const sC=document.createElement('canvas');sC.width=sC.height=256;{const g=sC.getContext('2d');g.fillStyle='#b9975f';g.fillRect(0,0,256,256);for(let i=0;i<256;i+=4){g.fillStyle='rgba(90,60,25,.25)';g.fillRect(i,0,1.5,256);g.fillRect(0,i,256,1.5)}g.fillStyle='#7a2a1a';g.font='bold 44px sans-serif';g.textAlign='center';g.fillText('FINDIK',128,120);g.font='bold 30px sans-serif';g.fillText('50 KG',128,165)}
  const sackM=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(sC),roughness:1});sackM.map.colorSpace=THREE.SRGBColorSpace;
  const mC=document.createElement('canvas');mC.width=mC.height=256;{const g=mC.getContext('2d');const id=g.createImageData(256,256);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const dx=(x-128)/128,dy=(y-128)/128;const r=Math.hypot(dx,dy)+fbm(x*.03,y*.03,4)*.45;const a=r<.78?1:r<.95?(.95-r)/.17:0;const v=fbm(x*.05+9,y*.05,3);const i=(y*256+x)*4;id.data[i]=78+v*40;id.data[i+1]=55+v*28;id.data[i+2]=32+v*18;id.data[i+3]=a*255}g.putImageData(id,0,0)}
  const mudM=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(mC),transparent:true,depthWrite:false,roughness:.12,metalness:.1,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});mudM.map.colorSpace=THREE.SRGBColorSpace;
  const rockGeo=()=>{const g=new THREE.IcosahedronGeometry(1,3);const p=g.attributes.position;const sd=Math.random()*20;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const f=1+fbm(x*1.3+sd,z*1.3+y,4)*.55;p.setXYZ(i,x*f,y*f*.72,z*f)}g.computeVertexNormals();return g};
  const mk=(o)=>{OBS.push(o);o.home={x:o.x,y:o.y,z:o.z};if(o.mesh){o.mesh.position.set(o.x,o.y,o.z);o.mesh.traverse(m=>{if(m.isMesh){m.castShadow=Q==='hi';m.receiveShadow=true}});scene.add(o.mesh);o.homeRot=o.mesh.rotation.clone()}return o};
  const pat=['kaya','koni','cuval','camur','kutuk','kaya2','cuval','koni','camur','kaya','kutuk','cuval','koni','kaya2','camur','cuval','kaya','koni','kutuk'];
  let k=0;for(let i=150;i<T.N-70;i+=Math.floor((T.N-220)/pat.length)){const type=pat[k++%pat.length];const side=rnd()<.5?-1:1;const yawAt=ii=>{const P=T.pts[ii%T.N];return Math.atan2(P.t.x,P.t.z)};
    if(type==='kaya'||type==='kaya2'){const n=type==='kaya2'?2:1;for(let q=0;q<n;q++){const lat=n===2?(q?1:-1)*(2.6+rnd()*1.6):side*(1.0+rnd()*3.6);const r=.85+rnd()*.45;const ii=i+q*5;const p=onTrack(ii,lat);const m=new THREE.Mesh(rockGeo(),rockM);m.scale.setScalar(r);m.rotation.y=rnd()*6;
      mk({type:'kaya',i:ii,lat,w:r,x:p.x,z:p.z,y:p.y+r*.35,mesh:m,cs:[[0,0,r*.95]],solid:true})}}
    else if(type==='kutuk'){const len=5.4,lat=side*(T.halfW-len/2+.4);const p=onTrack(i,lat);const g=new THREE.Group();const cy=new THREE.Mesh(new THREE.CylinderGeometry(.4,.44,len,18,1,true),barkM);cy.rotation.z=Math.PI/2;g.add(cy);
      for(const e of[-1,1]){const c=new THREE.Mesh(new THREE.CircleGeometry(.42,18),endM);c.position.x=e*len/2;c.rotation.y=e*Math.PI/2;g.add(c)}const br=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,1.2,8),barkM);br.position.set(-side*.8,.4,.2);br.rotation.set(.6,0,.9);g.add(br);
      g.rotation.y=yawAt(i)+Math.PI/2;const P=p.P;const cs=[];for(let t=-2;t<=2;t++){const o=t*len/5*1.0;cs.push([P.r.x*o,P.r.z*o,.62])}mk({type:'kutuk',i,lat,w:len/2,x:p.x,z:p.z,y:p.y+.38,mesh:g,cs,solid:true})}
    else if(type==='koni'){for(let q=0;q<5;q++){const lat=side*(5.6-q*1.15);const ii=i+q*4;const p=onTrack(ii,lat);const g=new THREE.Group();const c=new THREE.Mesh(new THREE.CylinderGeometry(.035,.2,.72,16),coneM);c.position.y=.38;const b=new THREE.Mesh(new THREE.CylinderGeometry(.125,.155,.13,16,1,true),whiteM);b.position.y=.42;const base=new THREE.Mesh(new THREE.BoxGeometry(.46,.04,.46),blackM);base.position.y=.02;g.add(c,b,base);
      mk({type:'koni',i:ii,lat,w:.35,x:p.x,z:p.z,y:p.y,mesh:g,cs:[[0,0,.3]],dyn:true})}}
    else if(type==='cuval'){for(let q=0;q<2;q++){const lat=side*(1.5+q*2.2+rnd());const ii=i+q*3;const p=onTrack(ii,lat);const g=new THREE.Group();const b=new THREE.Mesh(new RoundedBoxGeometry(.62,.8,.42,3,.16),sackM);b.position.y=.4;b.rotation.y=rnd()*3;const tie=new THREE.Mesh(new THREE.TorusGeometry(.1,.03,6,12),new THREE.MeshStandardMaterial({color:'#6a4a24'}));tie.position.y=.82;tie.rotation.x=Math.PI/2;g.add(b,tie);
      mk({type:'cuval',i:ii,lat,w:.45,x:p.x,z:p.z,y:p.y,mesh:g,cs:[[0,0,.45]],dyn:true})}}
    else if(type==='camur'){const lat=side*(.8+rnd()*3);const p=onTrack(i,lat);const m=new THREE.Mesh(new THREE.CircleGeometry(1,32),mudM);m.scale.set(2.8,5,1);m.rotation.set(-Math.PI/2,0,yawAt(i));const P=p.P;
      mk({type:'camur',i,lat,w:2.6,x:p.x,z:p.z,y:p.y+.05,mesh:m,a:2.6,b:4.6,tx:P.t.x,tz:P.t.z,rx:P.r.x,rz:P.r.z})}}
}
export function resetObstacles(){for(const o of OBS){o.dead=false;o.fly=null;o.x=o.home.x;o.z=o.home.z;if(o.mesh){o.mesh.visible=true;o.mesh.position.set(o.home.x,o.home.y,o.home.z);o.mesh.rotation.copy(o.homeRot)}}
  for(let i=nuts.length-1;i>=0;i--){if(nuts[i].temp)nuts.splice(i,1);else nuts[i].off=0}}
function updObs(dt,t){for(const o of OBS){if(o.fly){const f=o.fly;f.t+=dt;f.vy-=18*dt;o.mesh.position.x+=f.vx*dt;o.mesh.position.y+=f.vy*dt;o.mesh.position.z+=f.vz*dt;o.mesh.rotation.x+=f.sx*dt;o.mesh.rotation.z+=f.sz*dt;
    if(o.mesh.position.y<o.home.y){o.mesh.position.y=o.home.y;f.vy*=-.3;f.vx*=.6;f.vz*=.6;f.sx*=.5;f.sz*=.5}if(f.t>2.2){o.mesh.visible=false;o.fly=null}}
    if(o.dead&&race&&race.t-o.deadT>16){let near=false;for(const c of race.cars)if(Math.hypot(c.x-o.home.x,c.z-o.home.z)<30)near=true;if(!near){o.dead=false;o.mesh.visible=true;o.mesh.position.set(o.home.x,o.home.y,o.home.z);o.mesh.rotation.copy(o.homeRot)}}}}
function obsCollide(c){const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),V=c.m.V;const cr=V.wid*.5,cps=[[c.x+fx*V.len*.28,c.z+fz*V.len*.28],[c.x-fx*V.len*.28,c.z-fz*V.len*.28]];
  for(const o of OBS){if(o.dead)continue;const qx=c.x-o.x,qz=c.z-o.z;if(qx*qx+qz*qz>80)continue;
    if(o.type==='camur'){const la=qx*o.rx+qz*o.rz,fw=qx*o.tx+qz*o.tz;if((la/o.a)**2+(fw/o.b)**2<1){if(!(c.mud>0)&&c.me&&Math.abs(c.v)>8){flash('Çamur!');crash(.15)}c.mud=.35}continue}
    for(const[px,pz]of cps)for(const[ox,oz,r]of o.cs){const ex=px-(o.x+ox),ez=pz-(o.z+oz);const d=Math.hypot(ex,ez);if(d>=r+cr||d<.001)continue;const nx=ex/d,nz=ez/d;const into=-(fx*nx+fz*nz)*c.v;
      if(o.solid){const ov=r+cr-d;c.x+=nx*ov;c.z+=nz*ov;if(into>2){c.v*=Math.max(.3,1-into*.03);c.vl+=(nz*fx-nx*fz)*Math.min(6,into*.25);c.yr+=((nx*fz-nz*fx)>0?1:-1)*Math.min(1.5,into*.05);emitSpark(px-nx*cr,c.y+.5,pz-nz*cr,Math.min(14,into|0));
          for(let q=0;q<4;q++)emitDust(px-nx*cr,c.y+.4,pz-nz*cr,o.type==='kutuk'?[.5,.36,.22]:[.6,.6,.58]);if(c.me){crash(into*.05);shakeT=Math.max(shakeT,.2+into*.012);if(into>8)flash(o.type==='kutuk'?'Kütüğe çarptın!':'Kayaya çarptın!')}dent(c.m,px-nx*cr,pz-nz*cr,Math.min(.16,into*.01));c.dmg+=into*.02}
        else c.v*=.96;break}
      else if(o.dyn){o.dead=true;o.deadT=race.t;const sp=Math.max(6,Math.abs(c.v));o.fly={t:0,vx:fx*sp*1.15+nx*2.5,vy:4+Math.random()*3+(o.type==='koni'?2:0),vz:fz*sp*1.15+nz*2.5,sx:(Math.random()-.5)*14,sz:(Math.random()-.5)*14};
        if(o.type==='koni'){c.v*=.97;if(c.me)beep(180,.08,'square',.06)}
        else{c.v*=.84;crash(c.me?.3:.08);for(let q=0;q<10;q++)emitDust(o.x,o.y+.5,o.z,[.62,.48,.3],fx*sp*.2,fz*sp*.2);
          for(let q=0;q<6;q++){const lat=clamp(o.lat+(Math.random()-.5)*5,-T.halfW+1,T.halfW-1);const ii=(o.i+6+q*3)%T.N;const p=onTrack(ii,lat);nuts.push({i:ii,lat,x:p.x,z:p.z,y:p.y+.9,gold:false,off:0,temp:true})}
          if(c.me)flash('Çuval patladı, fındıklar yolda!')}
        break}}}}

/* ---------------- parçacıklar: toz, duman, kıvılcım, fındık kabuğu ---------------- */
let dustPts,sparkPts;const DUST=[],SPARK=[];const MAXD=Q==='hi'?420:200,MAXS=160;
function softTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
function buildParticles(){const mk=(n,size,blend,colr)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(n*3),3));
  const m=new THREE.PointsMaterial({size,map:softTex(),transparent:true,depthWrite:false,vertexColors:true,blending:blend,sizeAttenuation:true});const p=new THREE.Points(g,m);p.frustumCulled=false;scene.add(p);return p};
  dustPts=mk(MAXD,2.6,THREE.NormalBlending);sparkPts=mk(MAXS,.5,THREE.AdditiveBlending)}
function emitDust(x,y,z,col,vx=0,vz=0){if(DUST.length>=MAXD)DUST.shift();DUST.push({x,y,z,vx:vx+(Math.random()-.5)*2,vy:.8+Math.random()*1.4,vz:vz+(Math.random()-.5)*2,life:1,max:.9+Math.random()*.8,c:col})}
function emitSpark(x,y,z,n){for(let i=0;i<n;i++){if(SPARK.length>=MAXS)SPARK.shift();SPARK.push({x,y,z,vx:(Math.random()-.5)*14,vy:Math.random()*7,vz:(Math.random()-.5)*14,life:.5+Math.random()*.4})}}
function updParticles(dt){const dp=dustPts.geometry.attributes.position,dc=dustPts.geometry.attributes.color;let k=0;
  for(let i=DUST.length-1;i>=0;i--){const p=DUST[i];p.life-=dt/p.max;if(p.life<=0){DUST.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx*=.96;p.vz*=.96;p.vy*=.97}
  for(const p of DUST){dp.setXYZ(k,p.x,p.y,p.z);const f=p.life;dc.setXYZ(k,p.c[0]*f,p.c[1]*f,p.c[2]*f);k++}dustPts.geometry.setDrawRange(0,k);dp.needsUpdate=dc.needsUpdate=true;
  const sp=sparkPts.geometry.attributes.position,sc=sparkPts.geometry.attributes.color;k=0;for(let i=SPARK.length-1;i>=0;i--){const p=SPARK[i];p.life-=dt;if(p.life<=0){SPARK.splice(i,1);continue}p.vy-=18*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
  for(const p of SPARK){sp.setXYZ(k,p.x,p.y,p.z);sc.setXYZ(k,1.4*p.life*2,.9*p.life*2,.35*p.life);k++}sparkPts.geometry.setDrawRange(0,k);sp.needsUpdate=sc.needsUpdate=true}

/* ---------------- ses ---------------- */
let AC=null;export let muted=(()=>{try{return localStorage.getItem('yr_mute')==='1'}catch(e){return false}})();
export function setMuted(m){muted=m;try{localStorage.setItem('yr_mute',m?'1':'0')}catch(e){}if(eng)eng.g.gain.value=0}
export function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function beep(f,d,type='square',v=.1,sl=0){const a=ac();if(!a||muted)return;const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,a.currentTime);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+sl),a.currentTime+d);g.gain.setValueAtTime(v,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+d);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+d)}
function crash(v){const a=ac();if(!a||muted)return;const n=a.sampleRate*.35|0,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const s=a.createBufferSource();s.buffer=b;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=1400;const g=a.createGain();g.gain.value=Math.min(.6,v);s.connect(f);f.connect(g);g.connect(a.destination);s.start()}
let eng=null;function engineStart(){const a=ac();if(!a||eng)return;const o1=a.createOscillator(),o2=a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain();o1.type='sawtooth';o2.type='square';f.type='lowpass';f.frequency.value=900;g.gain.value=0;o1.connect(f);o2.connect(f);f.connect(g);g.connect(a.destination);o1.start();o2.start();eng={o1,o2,f,g}}
function engineSet(rpm,thr){if(!eng)return;const a=AC;const fr=40+rpm*130;eng.o1.frequency.setTargetAtTime(fr,a.currentTime,.05);eng.o2.frequency.setTargetAtTime(fr*.5,a.currentTime,.05);eng.f.frequency.setTargetAtTime(500+thr*1400+rpm*400,a.currentTime,.08);eng.g.gain.setTargetAtTime(muted?0:.045+thr*.05,a.currentTime,.1)}
const VB={};function voice(n){const a=ac();if(!a||muted)return;const play=b=>{const s=a.createBufferSource();s.buffer=b;const g=a.createGain();g.gain.value=1.4;s.connect(g);g.connect(a.destination);s.start()};
  if(VB[n])return play(VB[n]);fetch('../dovus/ses/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>new Promise((res,rej)=>a.decodeAudioData(b,res,rej))).then(b=>{VB[n]=b;play(b)}).catch(()=>{})}

/* ---------------- yarış ---------------- */
export let race=null;const tmpV=new THREE.Vector3();
export function newRace(myId,opts={}){
  if(race)race.cars.forEach(c=>scene.remove(c.m.g));
  const pool=IDS.filter(i=>i!==myId).sort(()=>Math.random()-.5);const ids=[...pool.slice(0,5)];ids.splice(5,0,myId);// oyuncu en arkadan başlar
  const vs=VEH_IDS.filter(v=>v!==opts.veh).sort(()=>Math.random()-.5);
  const cars=ids.map((id,k)=>{const me=id===myId;const m=me?makeCar(id,opts.veh||'sedan',opts.color):makeCar(id,vs[k%vs.length],COLORS[(k*3+2)%COLORS.length]);scene.add(m.g);const row=Math.floor(k/2),side=k%2?1:-1;const i=(T.N-14-row*9)%T.N;const P=T.pts[i];const lat=side*3.2;
    const c={id,m,me:id===myId,x:P.p.x+P.r.x*lat,z:P.p.z+P.r.z*lat,y:P.p.y,yaw:Math.atan2(P.t.x,P.t.z),v:0,vl:0,yr:0,si:i,lap:-1,prog:0,nuts:0,spin:0,steer:0,off:false,lastI:i,finished:false,fin:0,ai:{line:(Math.random()-.5)*6,t:Math.random()*10,skill:.86+Math.random()*.12,atkT:0},dmg:0,shotCD:0};return c});
  resetObstacles();race={cars,me:cars.find(c=>c.me),t:-3.6,laps:opts.laps||2,phase:'count',proj:[],diff:opts.diff==null?1:opts.diff,done:false,lastBeep:4};
  race.cars.forEach(c=>{c.prog=progOf(c)});engineStart();return race}
function progOf(c){return c.lap*T.N+c.si}
export const input={steer:0,gas:0,brake:0,fire:false};
function aiDrive(c,dt){const A=c.ai;A.t+=dt;const look=Math.floor(10+c.v*.55);const ti=(c.si+look)%T.N;const P=T.pts[ti];
  // fındığa yönel
  let tl=A.line+Math.sin(A.t*.3)*1.5;let best=null,bd=1e9;for(const n of nuts){if(n.off>race.t)continue;const di=(n.i-c.si+T.N)%T.N;if(di>8&&di<60){const d=di+Math.abs(n.lat-A.line)*3;if(d<bd){bd=d;best=n}}}if(best&&Math.random()<.995)tl=best.lat;
  for(const o of OBS){if(o.dead)continue;const di=(o.i-c.si+T.N)%T.N;if(di<2||di>55)continue;if(o.type==='koni'&&A.skill<.9&&A.t%7<3)continue;const w=o.w+1.3+c.m.V.wid*.5;if(Math.abs(tl-o.lat)<w){const L2=o.lat-w,R2=o.lat+w;tl=(L2>-T.halfW+.8&&(Math.abs(L2-tl)<Math.abs(R2-tl)||R2>T.halfW-.8))?L2:R2}}
  tl=clamp(tl,-T.halfW+1.2,T.halfW-1.2);const tx=P.p.x+P.r.x*tl,tz=P.p.z+P.r.z*tl;let ang=Math.atan2(tx-c.x,tz-c.z)-c.yaw;while(ang>Math.PI)ang-=Math.PI*2;while(ang<-Math.PI)ang+=Math.PI*2;
  let curv=0;for(let k=10;k<70;k+=6)curv=Math.max(curv,Math.abs(T.pts[(c.si+k)%T.N].ks));const kk=Math.max(curv,1e-4)*1.25;const vc=(-kk+Math.sqrt(kk*kk+4*.03*kk*1.9))/(2*.03*kk);const vt=Math.min(c.m.V.vmax,vc)*A.skill*[.84,.93,1.0][race.diff];
  // geride kalan bilgisayar biraz hızlanır
  const lead=race.me.prog-c.prog;const rb=lead>T.N*.12?1.08:lead<-T.N*.2?.94:1;
  return{steer:clamp(ang*2.4,-1,1),gas:c.v<vt*rb?1:0,brake:c.v>vt*rb+4?.6:0,fire:c.nuts>=10&&(A.atkT+=dt)>.8+Math.random()*2}}
function carAhead(c){let best=null,bd=1e9;for(const o of race.cars){if(o===c||o.finished)continue;const d=o.prog-c.prog;if(d>0&&d<bd){bd=d;best=o}}return best&&bd<T.N*.25?best:null}
function fire(c){const tg=carAhead(c);if(!tg){if(c.me)flash('Önünde kimse yok!');return}c.nuts-=10;c.ai.atkT=0;
  for(let k=0;k<10;k++)race.proj.push({x:c.x,y:c.y+1.4,z:c.z,vx:Math.sin(c.yaw)*(c.v+30),vy:5+k*.4,vz:Math.cos(c.yaw)*(c.v+30),tg,owner:c,t:-k*.06,hit:false});
  if(c.me||tg.me)voice('hanife_sp');beep(300,.25,'triangle',.1,500);if(c.me)flash('FINDIK SALDIRISI!');else if(tg.me)flash(`${c.m.D.name} sana fındık saldırısı yaptı!`)}
function updProj(dt){for(const p of race.proj){p.t+=dt;if(p.t<0||p.hit)continue;const T2=p.tg;const dx=T2.x-p.x,dy=T2.y+1-p.y,dz=T2.z-p.z;const d=Math.hypot(dx,dy,dz);const sp=Math.max(40,T2.v+28);
    p.vx=lerp(p.vx,dx/d*sp,.12);p.vy=lerp(p.vy,dy/d*sp,.12)-9*dt;p.vz=lerp(p.vz,dz/d*sp,.12);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    if(d<2.6){p.hit=true;T2.hits=(T2.hits||0)+1;if(!T2.hitT||race.t-T2.hitT>.8){T2.hitT=race.t;T2.spin=1.5;T2.v*=.45;crash(.5);if(T2.me)flash('Fındık yedin! Dönüyorsun…')}emitSpark(p.x,p.y,p.z,4);for(let i=0;i<3;i++)emitDust(p.x,p.y,p.z,[.6,.4,.2])}
    if(p.t>4)p.hit=true}
  race.proj=race.proj.filter(p=>!p.hit)}
let projMesh=null;function drawProj(){if(!projMesh){projMesh=new THREE.InstancedMesh(nutGeo(),new THREE.MeshPhysicalMaterial({color:'#ffffff',vertexColors:true,roughness:.35,clearcoat:.6}),60);projMesh.frustumCulled=false;scene.add(projMesh)}
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(.8,.8,.8),p=new THREE.Vector3();let k=0;for(const pr of race.proj){if(pr.t<0)continue;q.setFromEuler(new THREE.Euler(pr.t*14,pr.t*9,0));p.set(pr.x,pr.y,pr.z);m4.compose(p,q,s);if(k<60)projMesh.setMatrixAt(k++,m4)}projMesh.count=k;projMesh.instanceMatrix.needsUpdate=true}

function physics(c,inp,dt){const V=c.m.V;const ti=trackInfo(c.si,c.x,c.z);c.lat=ti.lat;c.off=Math.abs(ti.lat)>T.halfW+.3;
  const grip=V.grip*(c.off?.55:1);const vmax=V.vmax*(c.off?.55:1)*(c.spin>0?.5:1);
  if(c.spin>0){c.spin-=dt;c.yaw+=dt*9*Math.sign(c.spin+.01)*(c.spin>.2?1:c.spin*5);inp={steer:0,gas:0,brake:.3}}
  // gaz / fren / sürtünme
  let a=inp.gas*V.acc*(1-Math.max(0,c.v)/vmax)-inp.brake*(c.v>0?26:8)-0.0028*c.v*Math.abs(c.v)-(c.off?.6*c.v:0)-(c.mud>0?1.3*c.v:0);if(inp.brake&&c.v<=0.5)a=-inp.brake*6;c.v+=a*dt;if(c.v<-8)c.v=-8;
  // dümen: hızla azalan dönüş açısı, kayma (drift)
  c.steer=lerp(c.steer,inp.steer,clamp(dt*8,0,1));const sv=Math.min(1,Math.abs(c.v)/10);const yawRate=c.steer*(1.9/(1+Math.abs(c.v)*.03))*sv*Math.sign(c.v||1);
  c.yr=lerp(c.yr,yawRate,clamp(dt*grip*(c.mud>0?.35:1),0,1));if(c.mud>0){c.mud-=dt;c.yr+=(Math.random()-.5)*dt*4;if(Math.abs(c.v)>5&&Math.random()<dt*30)emitDust(c.x-Math.sin(c.yaw)*1.5,c.y+.3,c.z-Math.cos(c.yaw)*1.5,[.4,.28,.16],-Math.sin(c.yaw)*3,-Math.cos(c.yaw)*3)}c.yaw+=c.yr*dt;c.vl+=(-c.yr*c.v*.32)*dt;c.vl*=Math.exp(-grip*dt*1.2);c.drift=Math.abs(c.vl)>3.4;
  const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);c.x+=(fx*c.v+fz*c.vl)*dt;c.z+=(fz*c.v-fx*c.vl)*dt;
  // korkuluk / pist dışı sınır
  const ni=nearestFrom(c.si,c.x,c.z);const P=T.pts[ni];const t2=trackInfo(ni,c.x,c.z);const lim=T.rail[ni]?(T.halfW+1.8):(T.halfW+9);
  if(Math.abs(t2.lat)>lim){const s=Math.sign(t2.lat);const over=Math.abs(t2.lat)-lim;c.x-=P.r.x*s*over;c.z-=P.r.z*s*over;const vn=(fx*P.r.x+fz*P.r.z)*c.v*s;if(vn>2){c.v*=.72;crash(vn*.05);emitSpark(c.x+P.r.x*s*1.2,c.y+.6,c.z+P.r.z*s*1.2,10);if(c.me)shakeT=.25;dent(c.m,c.x+P.r.x*s*1.5,c.z+P.r.z*s*1.5,.12)}
    const tang=Math.atan2(P.t.x,P.t.z);let d=tang-c.yaw;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;if(Math.abs(d)<Math.PI/2)c.yaw+=d*.08}
  obsCollide(c);
  // tur sayımı
  const prev=c.si;c.si=ni;if(prev>T.N*.85&&ni<T.N*.15)c.lap++;else if(prev<T.N*.15&&ni>T.N*.85)c.lap--;c.prog=progOf(c);
  c.y=lerp(c.y,t2.y,clamp(dt*12,0,1));
  // fındık toplama
  for(const n of nuts){if(n.off>race.t)continue;if(c.nuts<10&&Math.abs(n.x-c.x)<2.3&&Math.abs(n.z-c.z)<2.3){n.off=n.temp?Infinity:race.t+2.5;c.nuts=Math.min(10,c.nuts+(n.gold?5:1));if(c.me){beep(n.gold?1320:980,.08,'triangle',.08);beep(n.gold?1760:1320,.1,'triangle',.06)}}}
  // toz: pist dışında ve driftte
  if((c.off||c.drift)&&Math.abs(c.v)>8&&Math.random()<dt*(c.off?(Q==='hi'?36:16):(Q==='hi'?14:6))){const bx=c.x-fx*c.m.V.len*.4,bz=c.z-fz*c.m.V.len*.4;emitDust(bx,c.y+.3,bz,c.off?[.55,.42,.3]:[.75,.75,.75],-fx*2,-fz*2)}
  if(c.dmg>2.2&&Math.random()<dt*6){emitDust(c.x+fx*c.m.V.len*.4,c.y+1.2,c.z+fz*c.m.V.len*.4,[.25,.25,.27])}
}
function collide(){const C=race.cars;for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j];const dx=b.x-a.x,dz=b.z-a.z;const d=Math.hypot(dx,dz);const R=(a.m.V.wid+b.m.V.wid)*.5+.55;if(d>=R*1.25||d<.01)continue;
  // iki daireyle (ön/arka) daha doğru çarpışma
  const pa=[[a.x+Math.sin(a.yaw)*a.m.V.len*.25,a.z+Math.cos(a.yaw)*a.m.V.len*.25],[a.x-Math.sin(a.yaw)*a.m.V.len*.25,a.z-Math.cos(a.yaw)*a.m.V.len*.25]],pb=[[b.x+Math.sin(b.yaw)*b.m.V.len*.25,b.z+Math.cos(b.yaw)*b.m.V.len*.25],[b.x-Math.sin(b.yaw)*b.m.V.len*.25,b.z-Math.cos(b.yaw)*b.m.V.len*.25]];
  const r=(a.m.V.wid+b.m.V.wid)*.5;for(const A of pa)for(const B of pb){const ex=B[0]-A[0],ez=B[1]-A[1];const e=Math.hypot(ex,ez);if(e>=r||e<.01)continue;const nx=ex/e,nz=ez/e;const ov=r-e;const ma=a.m.V.mass,mb=b.m.V.mass;const ka=mb/(ma+mb),kb=ma/(ma+mb);
    a.x-=nx*ov*ka;a.z-=nz*ov*ka;b.x+=nx*ov*kb;b.z+=nz*ov*kb;
    const avx=Math.sin(a.yaw)*a.v,avz=Math.cos(a.yaw)*a.v,bvx=Math.sin(b.yaw)*b.v,bvz=Math.cos(b.yaw)*b.v;const rel=(bvx-avx)*nx+(bvz-avz)*nz;
    if(rel<0){const imp=-rel*1.3;a.vl+=(-nx*Math.cos(a.yaw)+nz*Math.sin(a.yaw))*imp*ka*.8;b.vl+=(nx*Math.cos(b.yaw)-nz*Math.sin(b.yaw))*imp*kb*.8;
      a.v-=((Math.sin(a.yaw)*nx+Math.cos(a.yaw)*nz))*imp*ka;b.v+=((Math.sin(b.yaw)*nx+Math.cos(b.yaw)*nz))*imp*kb;
      const crs=(A[0]-a.x)*nz-(A[1]-a.z)*nx;a.yr+=crs*imp*.04*ka;b.yr-=crs*imp*.04*kb;
      if(imp>3){const mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2;emitSpark(mx,(a.y+b.y)/2+.7,mz,Math.min(16,imp*1.5|0));if(a.me||b.me){crash(imp*.06);shakeT=Math.max(shakeT,.15+imp*.01)}dent(a.m,mx,mz,Math.min(.18,imp*.012));dent(b.m,mx,mz,Math.min(.18,imp*.012));a.dmg+=imp*.02;b.dmg+=imp*.02}}}}}

let shakeT=0;const camPos=new THREE.Vector3(),camLook=new THREE.Vector3();let flashFn=null;function flash(s){if(flashFn)flashFn(s)}
export function onFlash(f){flashFn=f}
let fpsN=0,fpsA=0;
export function step(dt,ui){if(!race){idleCam(dt);return}if(camera.view&&camera.view.enabled)camera.clearViewOffset();const R=race;R.t+=dt;
  if(R.phase==='count'){const n=Math.ceil(-R.t);if(n<R.lastBeep&&n>=1){R.lastBeep=n;beep(660,.18,'square',.1);ui.count(n)}if(R.t>=0){R.phase='race';beep(1320,.4,'square',.12);ui.count(0)}}
  for(const c of R.cars){let inp={steer:0,gas:0,brake:0};if(R.phase==='race'&&!c.finished){if(c.me){inp=input;if(input.fire&&c.nuts>=10){fire(c);input.fire=false}}else{inp=aiDrive(c,dt);if(inp.fire)fire(c)}}else if(c.finished)inp={steer:aiDrive(c,dt).steer,gas:.35,brake:0};
    physics(c,inp,dt);if(!c.finished&&c.lap>=R.laps){c.finished=true;c.fin=R.t;if(c.me){R.done=true;ui.finish(rankOf(c))}}}
  collide();updProj(dt);
  // pozisyonlar
  R.order=[...R.cars].sort((a,b)=>(b.finished?1e7-b.fin*100:b.prog)-(a.finished?1e7-a.fin*100:a.prog));
  // ekran
  for(const c of R.cars){const g=c.m.g;g.position.set(c.x,c.y,c.z);g.rotation.set(0,c.yaw,0);const ti=T.pts[c.si];
    const pitch=Math.atan2(T.pts[(c.si+3)%T.N].p.y-T.pts[(c.si-3+T.N)%T.N].p.y,6*T.len/T.N);c.m.body.rotation.set(-pitch*.9+clamp(-c.v*.0,0,0),0,clamp(c.yr*c.v*.012,-.09,.09)+ti.bank*Math.cos(0));
    for(const w of c.m.wheels){w.w.rotation.x+=c.v*dt/w.r;if(w.front)w.piv.rotation.y=c.steer*.45}}
  updNuts(R.t);updObs(dt,R.t);drawProj();updParticles(dt);
  // kamera: arkadan takip, hızla genişleyen görüş açısı
  const me=R.me;const fx=Math.sin(me.yaw),fz=Math.cos(me.yaw);const back=4.6+me.m.V.len*.78,ch=1.25+me.m.V.camH*.85;camPos.set(me.x-fx*back,me.y+ch,me.z-fz*back);camera.position.lerp(camPos,clamp(dt*6,0,1));
  camLook.set(me.x+fx*6,me.y+.6+me.m.V.camH*.45,me.z+fz*6);if(shakeT>0){shakeT-=dt;camera.position.x+=(Math.random()-.5)*shakeT*.8;camera.position.y+=(Math.random()-.5)*shakeT*.6}camera.lookAt(camLook);
  camera.fov=lerp(camera.fov,60+Math.min(18,Math.abs(me.v)*.32),clamp(dt*3,0,1));camera.updateProjectionMatrix();
  sun.position.set(me.x,me.y,me.z).add(sky.material.uniforms.sunPosition.value.clone().multiplyScalar(160));sun.target.position.set(me.x,me.y,me.z);
  engineSet(clamp(Math.abs(me.v)/me.m.V.vmax*4%1.2+Math.abs(me.v)/me.m.V.vmax*.6,0,2),R.phase==='race'?input.gas:0);
  if(gradePass){gradePass.uniforms.speed.value=clamp((Math.abs(me.v)-18)/30,0,1);gradePass.uniforms.time.value=R.t%10}
  // kare hızı düşükse kaliteyi indir
  if(!Qset&&Q==='hi'&&R.phase==='race'){fpsN++;fpsA+=dt;if(fpsN>=180){if(fpsA/fpsN>.026)setQ('normal',false);fpsN=0;fpsA=0}}
  ui.hud(R)}
function rankOf(c){return(race.order||race.cars).indexOf(c)+1}
let idleA=0;function idleCam(dt){const pv=window.__pv;const P=T.pts[pv?34:0].p;
  if(pv){idleA+=dt*.35;const L=pv.V.len,R=L*1.25+3.2;camera.position.set(P.x+Math.cos(idleA)*R,P.y+1.2+pv.V.camH*.55,P.z+Math.sin(idleA)*R);camera.lookAt(P.x,P.y+pv.V.camH*.42,P.z);camera.fov=40;
    camera.setViewOffset(innerWidth,innerHeight,innerWidth>innerHeight*1.2?-innerWidth*.24:0,0,innerWidth,innerHeight)}
  else{idleA+=dt*.12;camera.clearViewOffset();camera.fov=62;camera.position.set(P.x+Math.cos(idleA)*22,P.y+7,P.z+Math.sin(idleA)*22);camera.lookAt(P.x,P.y+1,P.z)}
  camera.updateProjectionMatrix();updNuts(idleA*8);updObs(1/60,idleA)}
export function render(){if(composer)composer.render();else renderer.render(scene,camera)}
export function setQ(q,user){Q=q;if(user){Qset=true;try{localStorage.setItem('yr_q',q)}catch(e){}}if(window.onYQ)window.onYQ(q)}
export function standings(){return race?race.order||race.cars:[]}
export function previewCar(id,vid,color){if(race)return;if(window.__pv)scene.remove(window.__pv.g);const m=makeCar(id,vid||'sedan',color);const P=T.pts[34];m.g.position.copy(P.p);m.g.rotation.y=Math.atan2(P.t.x,P.t.z);scene.add(m.g);window.__pv=m}
export function clearPreview(){if(window.__pv){scene.remove(window.__pv.g);window.__pv=null}}
export function endRace(){if(race){race.cars.forEach(c=>scene.remove(c.m.g));race.proj=[];}race=null;if(eng)eng.g.gain.value=0}
export const TRACK=T;
if(DBG)window.__Y={get race(){return race},input,T,setQ};
