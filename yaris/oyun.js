/* Fındık Rallisi — Çaltumar'dan Ötekavli'ye köy yolu yarışı. three.js ile 3D. */
import * as THREE from 'three';
import {Sky} from './vendor/jsm/objects/Sky.js';
import {RoundedBoxGeometry} from './vendor/jsm/geometries/RoundedBoxGeometry.js';
import {EffectComposer} from './vendor/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/jsm/postprocessing/RenderPass.js';
import {ShaderPass} from './vendor/jsm/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from './vendor/jsm/postprocessing/OutputPass.js';
import {buildVehicle,VEHICLES,VEH_IDS,COLORS,preloadVehicles,vehicleReady,fixNormals} from './araclar.js?v=3';
import {buildWorld,T,VILLAGES,nearestFrom,trackInfo,onTrack,hAt,groundAt,clamp,lerp,rnd,reseed,fbm,noiseCanvas,heightToNormal,tex} from './dunya.js?v=1';
import {makePerson,EXTRA} from './insanlar.js?v=1';
import {EngineVoice,RoadSounds,engineType} from './ses.js?v=1';
export {VEHICLES,VEH_IDS,COLORS,VILLAGES};

const DBG=new URLSearchParams(location.search).has('debug');
export let Q=(()=>{try{return localStorage.getItem('yr_q')||'hi'}catch(e){return'hi'}})();let Qset=(()=>{try{return!!localStorage.getItem('yr_q')}catch(e){return false}})();

/* ---------------- karakterler (ÖteKavli videolarındaki aile) ---------------- */
export const DRIVERS={
  hanife:{name:'Hanife',car:'traktor',paint:'#2f8f3a',skin:'#f0cfae',hair:'scarf',hairCol:'#7a4a2a',shirt:'#bcd6ea'},
  maksar:{name:'Maksar',car:'pikap',paint:'#5a7a4a',skin:'#e3b48e',hair:'short',hairCol:'#2a1d14',shirt:'#5a7a4a'},
  necla:{name:'Necla',car:'minibus',paint:'#c0507a',skin:'#f0c8a0',hair:'bun',hairCol:'#5a3a28',shirt:'#c0507a'},
  leyla:{name:'Leyla',car:'sedan',paint:'#2f7a6a',skin:'#f4d2b0',hair:'scarf',hairCol:'#2f7a6a',shirt:'#e8a0a0'},
  eniste:{name:'Enişte',car:'pikap',paint:'#c98a3a',skin:'#e6b890',hair:'short',hairCol:'#8a8580',shirt:'#6b4a2a'},
  bahattin:{name:'Bahattin',car:'sedan',paint:'#6a6d74',skin:'#e3b48e',hair:'short',hairCol:'#7a7470',shirt:'#4a4d52'},
  merve:{name:'Merve',car:'hatch',paint:'#e6e9f0',skin:'#f6dcc0',hair:'bun',hairCol:'#3a2518',shirt:'#1d1d22'},
  muco:{name:'Müco',car:'minivan',paint:'#8a4fd0',skin:'#e9c3a0',hair:'long',hairCol:'#a8743f',shirt:'#6a2e44'},
  melo:{name:'Melo',car:'coupe',paint:'#d8263a',skin:'#f6dcc0',hair:'long',hairCol:'#ecd28e',shirt:'#1d1622'},
  bade:{name:'Bade',car:'hatch',paint:'#1d1622',skin:'#f0c8a0',hair:'long',hairCol:'#3a2518',shirt:'#1d1622'},
  nazan:{name:'Nazan',car:'cabrio',paint:'#a9c4dc',skin:'#e6ad84',hair:'long',hairCol:'#f4e6b8',shirt:'#a9c4dc',glasses:true},
};
export const IDS=Object.keys(DRIVERS);
export const EQ={vmax:46,acc:13,grip:5.0,mass:1.2};// tüm araçların gücü eşit

/* ---------------- sahne ---------------- */
let READY=Promise.resolve();export function ready(){return READY}
let renderer,scene,camera,composer,gradePass,sun,sky,sunDir;const finPeople=[];
export function init(canvas){
  renderer=new THREE.WebGLRenderer({canvas,antialias:Q==='hi',powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,Q==='hi'?1.6:1));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.66;
  renderer.shadowMap.enabled=Q==='hi';renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0xaec6d2,Q==='hi'?0.002:0.0028);
  camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,0.3,1600);
  sky=new Sky();sky.scale.setScalar(1300);sky.frustumCulled=false;scene.add(sky);const su=sky.material.uniforms;su.turbidity.value=5;su.rayleigh.value=2.2;su.mieCoefficient.value=0.005;su.mieDirectionalG.value=0.86;
  sunDir=new THREE.Vector3().setFromSphericalCoords(1,THREE.MathUtils.degToRad(58),THREE.MathUtils.degToRad(150));su.sunPosition.value.copy(sunDir);
  // çevre yansıması: gökyüzü + yeşil-kahve zemin (arabaların alt yüzeyleri yeri yansıtsın)
  const pm=new THREE.PMREMGenerator(renderer);const es=new THREE.Scene();const sk2=new Sky();sk2.scale.setScalar(1000);sk2.material.uniforms.sunPosition.value.copy(sunDir);for(const k of['turbidity','rayleigh','mieCoefficient','mieDirectionalG'])sk2.material.uniforms[k].value=su[k].value;es.add(sk2);
  const gd=new THREE.Mesh(new THREE.CircleGeometry(900,32),new THREE.MeshBasicMaterial({color:'#3f4a2c'}));gd.rotation.x=-Math.PI/2;gd.position.y=-6;es.add(gd);const hz=new THREE.Mesh(new THREE.CylinderGeometry(800,800,120,32,1,true),new THREE.MeshBasicMaterial({color:'#5d7656',side:THREE.BackSide}));hz.position.y=50;es.add(hz);
  scene.environment=pm.fromScene(es,0.03).texture;scene.environmentIntensity=0.9;
  scene.add(new THREE.HemisphereLight(0xd6e6f2,0x56663a,0.95));
  sun=new THREE.DirectionalLight(0xfff0d6,2.7);scene.add(sun,sun.target);sun.castShadow=Q==='hi';sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=-75;sc.right=75;sc.top=75;sc.bottom=-75;sc.near=10;sc.far=460;sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.05;
  READY=preloadVehicles(VEH_IDS);buildWorld(scene,Q);buildNuts();buildObstacles();buildParticles();
  // finişte dede ve babanne
  const F=T.finSpot;const dede=makePerson('dede',Object.assign({flag:true},EXTRA.dede)),bab=makePerson('babanne',EXTRA.babanne);
  dede.g.position.set(F.x,F.y,F.z);dede.g.rotation.y=F.face;dede.setMode('flag');bab.g.position.set(F.x+F.t.x*1.6+F.r.x*.4,F.y,F.z+F.t.z*1.6+F.r.z*.4);bab.g.rotation.y=F.face;bab.setMode('cheer');
  for(const p of[dede,bab]){p.g.userData.y0=p.g.position.y;scene.add(p.g);finPeople.push(p)}
  if(Q==='hi'){composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));composer.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);if(!(c.r>=0.&&c.r<1e4)||!(c.g>=0.&&c.g<1e4)||!(c.b>=0.&&c.b<1e4))c=vec4(0.,0.,0.,1.);gl_FragColor=c;}'}));composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),0.25,0.5,0.93));gradePass=new ShaderPass(GradeShader);composer.addPass(gradePass);composer.addPass(new OutputPass())}
  addEventListener('resize',resize);resize()}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(composer)composer.setSize(w,h)}
const GradeShader={uniforms:{tDiffuse:{value:null},speed:{value:0},time:{value:0}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float speed;uniform float time;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 c=vec2(.5,.45);vec2 d=vUv-c;float r=length(d);vec4 col=vec4(0.);float bl=speed*smoothstep(.15,.6,r)*.04;for(int i=0;i<6;i++){float k=float(i)/5.;col+=texture2D(tDiffuse,vUv-d*bl*k);}col/=6.;
    vec3 x=col.rgb;x*=vec3(1.03,1.01,.97);x=mix(vec3(dot(x,vec3(.299,.587,.114))),x,1.12);x*=1.-.32*smoothstep(.5,1.,r);x+=(h(vUv*vec2(1600.,900.)+time)-.5)*.02;gl_FragColor=vec4(x,col.a);}`};

/* ---------------- arabalar ---------------- */
function blobTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const gr=x.createRadialGradient(32,32,2,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.8)');gr.addColorStop(.6,'rgba(0,0,0,.4)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
let BLOB=null;
function makeCar(id,vid,color){const D=DRIVERS[id];const A=buildVehicle(vid,color||D.paint,D);const S=A.spec;const V={...EQ,len:S.L,wid:S.W,camH:A.camH};
  BLOB=BLOB||blobTex();const sh=new THREE.Mesh(new THREE.PlaneGeometry(S.W*1.5,S.L*1.18),new THREE.MeshBasicMaterial({map:BLOB,transparent:true,depthWrite:false,opacity:.85}));sh.rotation.x=-Math.PI/2;sh.position.y=.04;A.g.add(sh);
  let tail=A.tail||null;A.g.traverse(o=>{if(o.isMesh){if(Q!=='hi')o.castShadow=false;if(!A.tail&&o.material&&o.material.name==='tail'){tail=tail||o.material.clone();o.material=tail}}});
  return{g:A.g,body:A.body,wheels:A.wheels,V,D,vid,paint:A.paint,driver:A.driver,tail}}
function dent(car,wx,wz,amt){car.g.updateMatrixWorld(true);const wp=new THREE.Vector3(wx,car.g.position.y+.8,wz);
  car.body.traverse(m=>{if(!m.isMesh||!m.userData.dent)return;const sc=m.matrixWorld.getMaxScaleOnAxis()||1;const c=m.worldToLocal(wp.clone());const R2=1.2/(sc*sc),am=amt/sc;const p=m.geometry.attributes.position;let ch=false;
    for(let i=0;i<p.count;i++){const dx=p.getX(i)-c.x,dy=p.getY(i)-c.y,dz=p.getZ(i)-c.z;const d2=dx*dx+dy*dy+dz*dz;if(d2<R2){const f=(1-d2/R2)*am;const l=Math.sqrt(d2)||1;p.setXYZ(i,p.getX(i)-dx/l*f,p.getY(i)-dy/l*f*.4,p.getZ(i)-dz/l*f);ch=true}}
    if(ch){p.needsUpdate=true;m.geometry.computeVertexNormals();fixNormals(m.geometry)}})}

/* ---------------- fındıklar ---------------- */
let nutMesh,goldMesh;const nuts=[];
function nutGeo(){const g=new THREE.SphereGeometry(.42,14,10);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>.1)p.setY(i,y*1.25);p.setX(i,p.getX(i)*(1-.18*Math.max(0,y)));p.setZ(i,p.getZ(i)*(1-.18*Math.max(0,y)))}g.computeVertexNormals();
  const col=[];for(let i=0;i<p.count;i++){const y=p.getY(i);const c=new THREE.Color(y<-.22?'#d9b98a':y>.42?'#5a3216':'#8f5426');col.push(c.r,c.g,c.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}
function buildNuts(){const g=nutGeo();nutMesh=new THREE.InstancedMesh(g,new THREE.MeshPhysicalMaterial({color:'#fff',vertexColors:true,roughness:.35,clearcoat:.6}),700);goldMesh=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:'#ffcc33',metalness:1,roughness:.2,emissive:'#7a5200',emissiveIntensity:.6}),80);
  reseed(99);let i=T.iStart+60;while(i<T.iFin-30){const lane=(rnd()-.5)*T.halfW*1.25;const cnt=3+Math.floor(rnd()*3);const gold=rnd()<.12;for(let k=0;k<cnt;k++){const ii=i+k*6;const p=onTrack(ii,lane);nuts.push({i:ii,lat:lane,x:p.x,z:p.z,y:p.y+.9,gold:gold&&k===1,off:0})}i+=55+Math.floor(rnd()*45)}
  nutMesh.frustumCulled=goldMesh.frustumCulled=false;scene.add(nutMesh,goldMesh)}
function updNuts(t){let a=0,b=0;const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(1,1,1),p=new THREE.Vector3(),ax=new THREE.Vector3(0,1,0);const cp=camera.position;
  for(const n of nuts){if(n.off>t)continue;if((n.x-cp.x)**2+(n.z-cp.z)**2>90000)continue;q.setFromAxisAngle(ax,t*2+n.x);p.set(n.x,n.y+Math.sin(t*3+n.z)*.15,n.z);m4.compose(p,q,s);if(n.gold){if(b<80)goldMesh.setMatrixAt(b++,m4)}else if(a<700)nutMesh.setMatrixAt(a++,m4)}
  nutMesh.count=a;goldMesh.count=b;nutMesh.instanceMatrix.needsUpdate=true;goldMesh.instanceMatrix.needsUpdate=true}

/* ---------------- engeller ---------------- */
export const OBS=[];
function buildObstacles(){reseed(555);
  const rC=noiseCanvas(256,(x,y)=>{const v=110+fbm(x*.06,y*.06,5)*120+(Math.random()-.5)*30;return[v*.95,v*.93,v*.88]});const rH=noiseCanvas(256,(x,y)=>{const v=128+fbm(x*.08+3,y*.08,5)*160;return[v,v,v]});
  const rockM=new THREE.MeshStandardMaterial({map:tex(rC,null,true),normalMap:tex(heightToNormal(rH,256,5)),roughness:.9});
  const bC=noiseCanvas(256,(x,y)=>{const v=70+fbm(x*.02,y*.25,4)*70+(Math.random()-.5)*20;return[v*1.05,v*.78,v*.55]});const bH=noiseCanvas(256,(x,y)=>{const v=128+fbm(x*.03,y*.4,4)*200;return[v,v,v]});
  const barkM=new THREE.MeshStandardMaterial({map:tex(bC,null,true),normalMap:tex(heightToNormal(bH,256,6)),roughness:.95});
  const ringC=document.createElement('canvas');ringC.width=ringC.height=128;{const g=ringC.getContext('2d');g.fillStyle='#c9a272';g.fillRect(0,0,128,128);g.strokeStyle='rgba(110,70,35,.55)';for(let r=4;r<64;r+=5+Math.random()*3){g.lineWidth=1+Math.random();g.beginPath();g.arc(64,64,r,0,7);g.stroke()}g.strokeStyle='#5a3a20';g.lineWidth=8;g.beginPath();g.arc(64,64,62,0,7);g.stroke()}
  const endM=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(ringC),roughness:.85});endM.map.colorSpace=THREE.SRGBColorSpace;
  const coneM=new THREE.MeshStandardMaterial({color:'#ff5a12',roughness:.45}),whiteM=new THREE.MeshStandardMaterial({color:'#f4f4f4',roughness:.3,emissive:'#333'}),blackM=new THREE.MeshStandardMaterial({color:'#151515',roughness:.8});
  const sC=document.createElement('canvas');sC.width=sC.height=256;{const g=sC.getContext('2d');g.fillStyle='#b9975f';g.fillRect(0,0,256,256);for(let i=0;i<256;i+=4){g.fillStyle='rgba(90,60,25,.25)';g.fillRect(i,0,1.5,256);g.fillRect(0,i,256,1.5)}g.fillStyle='#7a2a1a';g.font='bold 44px sans-serif';g.textAlign='center';g.fillText('FINDIK',128,120);g.font='bold 30px sans-serif';g.fillText('50 KG',128,165)}
  const sackM=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(sC),roughness:1});sackM.map.colorSpace=THREE.SRGBColorSpace;
  const mC=document.createElement('canvas');mC.width=mC.height=256;{const g=mC.getContext('2d');const id=g.createImageData(256,256);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const dx=(x-128)/128,dy=(y-128)/128;const r=Math.hypot(dx,dy)+fbm(x*.03,y*.03,4)*.45;const a=r<.78?1:r<.95?(.95-r)/.17:0;const v=fbm(x*.05+9,y*.05,3);const i=(y*256+x)*4;id.data[i]=78+v*40;id.data[i+1]=55+v*28;id.data[i+2]=32+v*18;id.data[i+3]=a*255}g.putImageData(id,0,0)}
  const mudM=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(mC),transparent:true,depthWrite:false,roughness:.12,metalness:.1,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});mudM.map.colorSpace=THREE.SRGBColorSpace;
  const rockGeo=()=>{const g=new THREE.IcosahedronGeometry(1,3);const p=g.attributes.position;const sd=Math.random()*20;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const f=1+fbm(x*1.3+sd,z*1.3+y,4)*.55;p.setXYZ(i,x*f,y*f*.72,z*f)}g.computeVertexNormals();return g};
  const mk=o=>{OBS.push(o);o.home={x:o.x,y:o.y,z:o.z};if(o.mesh){o.mesh.position.set(o.x,o.y,o.z);o.mesh.traverse(m=>{if(m.isMesh){m.castShadow=Q==='hi';m.receiveShadow=true}});scene.add(o.mesh);o.homeRot=o.mesh.rotation.clone()}return o};
  const yawAt=ii=>{const P=T.pts[ii];return Math.atan2(P.t.x,P.t.z)};const hw=T.halfW;
  const pat=['kaya','koni','cuval','camur','kutuk','kaya2','cuval','koni','camur','kaya','kutuk','cuval','koni','kaya2','camur','cuval','kaya','koni','kutuk','cuval','camur','kaya','koni','cuval'];
  const inVil=i=>T.vil.some(v=>Math.abs(i-v.i)<70);let k=0;const a=T.iStart+130,b=T.iFin-70,step=Math.floor((b-a)/pat.length);
  for(let i0=a;i0<b;i0+=step){let i=i0;while(inVil(i)&&i<b)i+=10;if(i>=b)break;const type=pat[k++%pat.length];const side=rnd()<.5?-1:1;
    if(type==='kaya'||type==='kaya2'){const n=type==='kaya2'?2:1;for(let q=0;q<n;q++){const lat=n===2?(q?1:-1)*(2.2+rnd()*1.2):side*(.8+rnd()*2.8);const r=.8+rnd()*.4;const ii=i+q*5;const p=onTrack(ii,lat);const m=new THREE.Mesh(rockGeo(),rockM);m.scale.setScalar(r);m.rotation.y=rnd()*6;mk({type:'kaya',i:ii,lat,w:r,x:p.x,z:p.z,y:p.y+r*.35,mesh:m,cs:[[0,0,r*.95]],solid:true})}}
    else if(type==='kutuk'){const len=4.6,lat=side*(hw-len/2+.3);const p=onTrack(i,lat);const g=new THREE.Group();const cy=new THREE.Mesh(new THREE.CylinderGeometry(.38,.42,len,18,1,true),barkM);cy.rotation.z=Math.PI/2;g.add(cy);
      for(const e of[-1,1]){const c=new THREE.Mesh(new THREE.CircleGeometry(.4,18),endM);c.position.x=e*len/2;c.rotation.y=e*Math.PI/2;g.add(c)}g.rotation.y=yawAt(i)+Math.PI/2;const P=p.P;const cs=[];for(let t=-2;t<=2;t++){const o=t*len/5;cs.push([P.r.x*o,P.r.z*o,.6])}mk({type:'kutuk',i,lat,w:len/2,x:p.x,z:p.z,y:p.y+.36,mesh:g,cs,solid:true})}
    else if(type==='koni'){for(let q=0;q<5;q++){const lat=side*(4.6-q*1.0);const ii=i+q*4;const p=onTrack(ii,lat);const g=new THREE.Group();const c=new THREE.Mesh(new THREE.CylinderGeometry(.035,.2,.72,16),coneM);c.position.y=.38;const bb=new THREE.Mesh(new THREE.CylinderGeometry(.125,.155,.13,16,1,true),whiteM);bb.position.y=.42;const base=new THREE.Mesh(new THREE.BoxGeometry(.46,.04,.46),blackM);base.position.y=.02;g.add(c,bb,base);mk({type:'koni',i:ii,lat,w:.35,x:p.x,z:p.z,y:p.y,mesh:g,cs:[[0,0,.3]],dyn:true})}}
    else if(type==='cuval'){for(let q=0;q<2;q++){const lat=side*(1.2+q*2+rnd());const ii=i+q*3;const p=onTrack(ii,lat);const g=new THREE.Group();const bx=new THREE.Mesh(new RoundedBoxGeometry(.62,.8,.42,3,.16),sackM);bx.position.y=.4;bx.rotation.y=rnd()*3;g.add(bx);mk({type:'cuval',i:ii,lat,w:.45,x:p.x,z:p.z,y:p.y,mesh:g,cs:[[0,0,.45]],dyn:true})}}
    else if(type==='camur'){const lat=side*(.6+rnd()*2.4);const p=onTrack(i,lat);const m=new THREE.Mesh(new THREE.CircleGeometry(1,32),mudM);m.scale.set(2.5,4.6,1);m.rotation.set(-Math.PI/2,0,yawAt(i));const P=p.P;mk({type:'camur',i,lat,w:2.4,x:p.x,z:p.z,y:p.y+.05,mesh:m,a:2.4,b:4.3,tx:P.t.x,tz:P.t.z,rx:P.r.x,rz:P.r.z})}}
  for(const pr of T.props)OBS.push({type:'park',i:0,lat:99,w:2.4,x:pr.x,z:pr.z,y:0,cs:[[0,0,pr.r]],solid:true,home:{x:pr.x,y:0,z:pr.z}})}
export function resetObstacles(){for(const o of OBS){o.dead=false;o.fly=null;if(o.mesh){o.mesh.visible=true;o.mesh.position.set(o.home.x,o.home.y,o.home.z);o.mesh.rotation.copy(o.homeRot)}}for(let i=nuts.length-1;i>=0;i--){if(nuts[i].temp)nuts.splice(i,1);else nuts[i].off=0}}
function updObs(dt){for(const o of OBS){if(o.fly){const f=o.fly;f.t+=dt;f.vy-=18*dt;o.mesh.position.x+=f.vx*dt;o.mesh.position.y+=f.vy*dt;o.mesh.position.z+=f.vz*dt;o.mesh.rotation.x+=f.sx*dt;o.mesh.rotation.z+=f.sz*dt;
    if(o.mesh.position.y<o.home.y){o.mesh.position.y=o.home.y;f.vy*=-.3;f.vx*=.6;f.vz*=.6;f.sx*=.5;f.sz*=.5}if(f.t>2.2){o.mesh.visible=false;o.fly=null}}
    if(o.dead&&race&&race.t-o.deadT>14){let near=false;for(const c of race.cars)if(Math.hypot(c.x-o.home.x,c.z-o.home.z)<30)near=true;if(!near){o.dead=false;o.mesh.visible=true;o.mesh.position.set(o.home.x,o.home.y,o.home.z);o.mesh.rotation.copy(o.homeRot)}}}}
function obsCollide(c){const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),V=c.m.V;const cr=V.wid*.5,cps=[[c.x+fx*V.len*.28,c.z+fz*V.len*.28],[c.x-fx*V.len*.28,c.z-fz*V.len*.28]];
  for(const o of OBS){if(o.dead)continue;const qx=c.x-o.x,qz=c.z-o.z;if(qx*qx+qz*qz>80)continue;
    if(o.type==='camur'){const la=qx*o.rx+qz*o.rz,fw=qx*o.tx+qz*o.tz;if((la/o.a)**2+(fw/o.b)**2<1){if(!(c.mud>0)&&c.me&&Math.abs(c.v)>8){flash('Çamur!');crash(.15)}c.mud=.35}continue}
    for(const[px,pz]of cps)for(const[ox,oz,r]of o.cs){const ex=px-(o.x+ox),ez=pz-(o.z+oz);const d=Math.hypot(ex,ez);if(d>=r+cr||d<.001)continue;const nx=ex/d,nz=ez/d;const into=-(fx*nx+fz*nz)*c.v;
      if(o.solid){const ov=r+cr-d;c.x+=nx*ov;c.z+=nz*ov;if(into>2){c.v*=Math.max(.3,1-into*.03);c.vl+=(nz*fx-nx*fz)*Math.min(6,into*.25);c.yr+=((nx*fz-nz*fx)>0?1:-1)*Math.min(1.5,into*.05);emitSpark(px-nx*cr,c.y+.5,pz-nz*cr,Math.min(14,into|0));
          for(let q=0;q<4;q++)emitDust(px-nx*cr,c.y+.4,pz-nz*cr,o.type==='kutuk'?[.5,.36,.22]:[.6,.6,.58]);if(c.me){crash(into*.05);shakeT=Math.max(shakeT,.2+into*.012);if(into>8)flash(o.type==='kutuk'?'Kütüğe çarptın!':o.type==='park'?'Park etmiş arabaya çarptın!':'Kayaya çarptın!')}dent(c.m,px-nx*cr,pz-nz*cr,Math.min(.16,into*.01));c.dmg+=into*.02}else c.v*=.96;break}
      else if(o.dyn){o.dead=true;o.deadT=race.t;const sp=Math.max(6,Math.abs(c.v));o.fly={t:0,vx:fx*sp*1.15+nx*2.5,vy:4+Math.random()*3+(o.type==='koni'?2:0),vz:fz*sp*1.15+nz*2.5,sx:(Math.random()-.5)*14,sz:(Math.random()-.5)*14};
        if(o.type==='koni'){c.v*=.97;if(c.me)beep(180,.08,'square',.06)}
        else{c.v*=.84;if(c.me)crash(.3);for(let q=0;q<10;q++)emitDust(o.x,o.y+.5,o.z,[.62,.48,.3],fx*sp*.2,fz*sp*.2);for(let q=0;q<6;q++){const lat=clamp(o.lat+(Math.random()-.5)*5,-T.halfW+1,T.halfW-1);const ii=Math.min(T.N-2,o.i+6+q*3);const p=onTrack(ii,lat);nuts.push({i:ii,lat,x:p.x,z:p.z,y:p.y+.9,gold:false,off:0,temp:true})}if(c.me)flash('Çuval patladı, fındıklar yolda!')}
        break}}}}

/* ---------------- parçacıklar ---------------- */
let dustPts,sparkPts;const DUST=[],SPARK=[];const MAXD=Q==='hi'?420:200,MAXS=160;
function softTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
function buildParticles(){const mk=(n,size,blend)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(n*3),3));
  const m=new THREE.PointsMaterial({size,map:softTex(),transparent:true,depthWrite:false,vertexColors:true,blending:blend,sizeAttenuation:true});const p=new THREE.Points(g,m);p.frustumCulled=false;scene.add(p);return p};dustPts=mk(MAXD,2.6,THREE.NormalBlending);sparkPts=mk(MAXS,.5,THREE.AdditiveBlending)}
function emitDust(x,y,z,col,vx=0,vz=0){if(DUST.length>=MAXD)DUST.shift();DUST.push({x,y,z,vx:vx+(Math.random()-.5)*2,vy:.8+Math.random()*1.4,vz:vz+(Math.random()-.5)*2,life:1,max:.9+Math.random()*.8,c:col})}
function emitSpark(x,y,z,n){for(let i=0;i<n;i++){if(SPARK.length>=MAXS)SPARK.shift();SPARK.push({x,y,z,vx:(Math.random()-.5)*14,vy:Math.random()*7,vz:(Math.random()-.5)*14,life:.5+Math.random()*.4})}}
function updParticles(dt){const dp=dustPts.geometry.attributes.position,dc=dustPts.geometry.attributes.color;let k=0;
  for(let i=DUST.length-1;i>=0;i--){const p=DUST[i];p.life-=dt/p.max;if(p.life<=0){DUST.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx*=.96;p.vz*=.96;p.vy*=.97}
  for(const p of DUST){dp.setXYZ(k,p.x,p.y,p.z);const f=p.life;dc.setXYZ(k,p.c[0]*f,p.c[1]*f,p.c[2]*f);k++}dustPts.geometry.setDrawRange(0,k);dp.needsUpdate=dc.needsUpdate=true;
  const sp=sparkPts.geometry.attributes.position,scc=sparkPts.geometry.attributes.color;k=0;for(let i=SPARK.length-1;i>=0;i--){const p=SPARK[i];p.life-=dt;if(p.life<=0){SPARK.splice(i,1);continue}p.vy-=18*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
  for(const p of SPARK){sp.setXYZ(k,p.x,p.y,p.z);scc.setXYZ(k,2.8*p.life,1.8*p.life,.35*p.life);k++}sparkPts.geometry.setDrawRange(0,k);sp.needsUpdate=scc.needsUpdate=true}

/* ---------------- ses ---------------- */
let AC=null,master=null;export let muted=(()=>{try{return localStorage.getItem('yr_mute')==='1'}catch(e){return false}})();
export function setMuted(m){muted=m;try{localStorage.setItem('yr_mute',m?'1':'0')}catch(e){}}
export function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.9;const comp=AC.createDynamicsCompressor();master.connect(comp);comp.connect(AC.destination)}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function beep(f,d,type='square',v=.1,sl=0){const a=ac();if(!a||muted)return;const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,a.currentTime);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+sl),a.currentTime+d);g.gain.setValueAtTime(v,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+d);o.connect(g);g.connect(master);o.start();o.stop(a.currentTime+d)}
function crash(v){const a=ac();if(!a||muted)return;const n=a.sampleRate*.4|0,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.2)*(i<200?i/200:1);const s=a.createBufferSource();s.buffer=b;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=1100;const g=a.createGain();g.gain.value=Math.min(.7,v);s.connect(f);f.connect(g);g.connect(master);s.start();
  const o=a.createOscillator();o.type='triangle';o.frequency.setValueAtTime(90,a.currentTime);o.frequency.exponentialRampToValueAtTime(40,a.currentTime+.25);const og=a.createGain();og.gain.setValueAtTime(Math.min(.4,v*.8),a.currentTime);og.gain.exponentialRampToValueAtTime(.001,a.currentTime+.3);o.connect(og);og.connect(master);o.start();o.stop(a.currentTime+.32)}
const VB={};function voice(n){const a=ac();if(!a||muted)return;const play=b=>{const s=a.createBufferSource();s.buffer=b;const g=a.createGain();g.gain.value=1.4;s.connect(g);g.connect(master);s.start()};
  if(VB[n])return play(VB[n]);fetch(new URL('../dovus/ses/'+n+'.mp3',import.meta.url)).then(r=>r.arrayBuffer()).then(b=>new Promise((res,rej)=>a.decodeAudioData(b,res,rej))).then(b=>{VB[n]=b;play(b)}).catch(()=>{})}
let myEng=null,road=null,others=[];
function soundsStart(R){const a=ac();if(!a)return;soundsStop();myEng=new EngineVoice(a,master,engineType(R.me.m.vid),1);road=new RoadSounds(a,master);others=[0,1].map(()=>({v:null,car:null}))}
function soundsStop(){if(myEng)myEng.stop();if(road)road.stop();for(const o of others)if(o.v)o.v.stop();myEng=null;road=null;others=[]}

/* ---------------- yarış ---------------- */
export let race=null;export const input={steer:0,gas:0,brake:0,fire:false};
let NET=null;// online kancaları
/* opts.slots: [{id,veh,col,ctl:'me'|'ai'|'net',pid,label}] (online); yoksa oyuncu + 5 bilgisayar */
export function newRace(myId,opts={}){endRace();NET=opts.net||null;
  let slots=opts.slots;if(!slots){const pool=IDS.filter(i=>i!==myId).sort(()=>Math.random()-.5).slice(0,5);const vs=VEH_IDS.filter(v=>v!==opts.veh).sort(()=>Math.random()-.5);
    slots=pool.map((id,k)=>({id,veh:vs[k%vs.length],col:COLORS[(k*3+2)%COLORS.length],ctl:'ai'}));slots.push({id:myId,veh:opts.veh||'sedan',col:opts.color,ctl:'me'})}
  const cars=slots.map((s,k)=>{const m=makeCar(s.id,s.veh,s.col);scene.add(m.g);const row=Math.floor(k/2),side=k%2?1:-1;const i=T.iStart-8-row*10;const P=T.pts[i];const lat=side*2.5;
    const c={k,id:s.id,label:s.label||DRIVERS[s.id].name,sub:s.sub||'',pid:s.pid,ctl:s.ctl,me:s.ctl==='me',m,x:P.p.x+P.r.x*lat,z:P.p.z+P.r.z*lat,y:P.p.y,yaw:Math.atan2(P.t.x,P.t.z),v:0,vl:0,yr:0,si:i,prog:i,nuts:0,spin:0,steer:0,off:false,finished:false,fin:0,dmg:0,brake:0,ax:0,
      ai:{line:(Math.random()-.5)*4,t:Math.random()*10,skill:.86+Math.random()*.12,atkT:0},net:null};
    if(m.driver)m.driver.visible=false;
    // karakter arabanın sol yanında bekler
    const per=makePerson(s.id,DRIVERS[s.id]);const left=P.r.clone().negate();const w=m.V.wid/2+1.0;per.g.position.set(c.x+left.x*w-P.t.x*.3,P.p.y+(Math.abs(lat-w*Math.sign(-1))>T.halfW?0:0),c.z+left.z*w-P.t.z*.3);per.g.position.y=trackInfo(i,per.g.position.x,per.g.position.z).y;per.g.userData.y0=per.g.position.y;
    per.g.rotation.y=Math.atan2(left.x+P.t.x*.6,left.z+P.t.z*.6);scene.add(per.g);c.person=per;c.door={x:c.x+left.x*(m.V.wid/2+.1),z:c.z+left.z*(m.V.wid/2+.1)};return c});
  const me=cars.find(c=>c.me)||cars[0];
  // seyirciler: yarışmayan aile bireyleri Çaltumar'da başlangıç çizgisinin yanında
  const used=new Set(slots.map(s=>s.id));const crowd=[];let ci=0;for(const id of IDS){if(used.has(id))continue;const i=T.iStart+4+ci*3;const P=T.pts[i];const l=T.halfW+2.2+(ci%2)*1.2;const x=P.p.x+P.r.x*l,z=P.p.z+P.r.z*l;const p=makePerson(id,DRIVERS[id]);p.g.position.set(x,hAt(i,l,x,z),z);p.g.userData.y0=p.g.position.y;p.g.rotation.y=Math.atan2(-P.r.x,-P.r.z);p.setMode(ci%3===0?'cheer':ci%3===1?'wave':'clap');scene.add(p.g);crowd.push(p);ci++}
  resetObstacles();race={cars,me,t:opts.intro===false?-3.6:-10,phase:opts.intro===false?'count':'intro',proj:[],diff:opts.diff==null?1:opts.diff,done:false,lastBeep:4,crowd,online:!!NET,fireSeq:0};
  if(opts.intro===false)for(const c of cars){scene.remove(c.person.g);c.person=null;if(c.m.driver)c.m.driver.visible=true}
  camera.position.set(me.x+20,me.y+6,me.z);soundsStart(race);return race}
function aiDrive(c,dt){const A=c.ai;A.t+=dt;const look=Math.floor(10+c.v*.55);const ti=Math.min(T.N-1,c.si+look);const P=T.pts[ti];
  let tl=A.line+Math.sin(A.t*.3)*1.2;let best=null,bd=1e9;for(const n of nuts){if(n.off>race.t)continue;const di=n.i-c.si;if(di>8&&di<60){const d=di+Math.abs(n.lat-A.line)*3;if(d<bd){bd=d;best=n}}}if(best&&c.nuts<10)tl=best.lat;
  for(const o of OBS){if(o.dead||o.type==='park')continue;const di=o.i-c.si;if(di<2||di>55)continue;if(o.type==='koni'&&A.skill<.9&&A.t%7<3)continue;const w=o.w+1.3+c.m.V.wid*.5;if(Math.abs(tl-o.lat)<w){const L2=o.lat-w,R2=o.lat+w;tl=(L2>-T.halfW+.8&&(Math.abs(L2-tl)<Math.abs(R2-tl)||R2>T.halfW-.8))?L2:R2}}
  tl=clamp(tl,-T.halfW+1.2,T.halfW-1.2);const tx=P.p.x+P.r.x*tl,tz=P.p.z+P.r.z*tl;let ang=Math.atan2(tx-c.x,tz-c.z)-c.yaw;while(ang>Math.PI)ang-=Math.PI*2;while(ang<-Math.PI)ang+=Math.PI*2;
  let curv=0;for(let k=10;k<70;k+=6)curv=Math.max(curv,Math.abs(T.pts[Math.min(T.N-1,c.si+k)].ks));const kk=Math.max(curv,1e-4)*1.25;const vc=(-kk+Math.sqrt(kk*kk+4*.03*kk*1.9))/(2*.03*kk);const vt=Math.min(c.m.V.vmax,vc)*A.skill*[.84,.93,1.0][race.diff];
  const lead=race.me.prog-c.prog;const rb=race.online?1:lead>140?1.08:lead<-220?.94:1;
  return{steer:clamp(ang*2.4,-1,1),gas:c.v<vt*rb?1:0,brake:c.v>vt*rb+4?.6:0,fire:c.nuts>=10&&(A.atkT+=dt)>.8+Math.random()*2}}
function carAhead(c){let best=null,bd=1e9;for(const o of race.cars){if(o===c||o.finished)continue;const d=o.prog-c.prog;if(d>0&&d<bd){bd=d;best=o}}return best&&bd<260?best:null}
function volley(c,tg){for(let k=0;k<10;k++)race.proj.push({x:c.x,y:c.y+1.4,z:c.z,vx:Math.sin(c.yaw)*(c.v+30),vy:5+k*.4,vz:Math.cos(c.yaw)*(c.v+30),tg,owner:c,t:-k*.06,hit:false});
  if(c.me||tg.me)voice('hanife_sp');beep(300,.25,'triangle',.1,500);if(c.me)flash(`FINDIK SALDIRISI → ${tg.label}!`);else if(tg.me)flash(`${c.label} sana fındık saldırısı yaptı!`)}
function fire(c){const tg=carAhead(c);if(!tg){if(c.me)flash('Önünde kimse yok!');return}c.nuts-=10;c.ai.atkT=0;volley(c,tg);if(NET&&NET.onFire&&c.ctl!=='net')NET.onFire(c.k,tg.k)}
export function netFire(from,to){if(!race)return;const a=race.cars[from],b=race.cars[to];if(!a||!b||a.ctl!=='net')return;volley(a,b)}
function updProj(dt){for(const p of race.proj){p.t+=dt;if(p.t<0||p.hit)continue;const T2=p.tg;const dx=T2.x-p.x,dy=T2.y+1-p.y,dz=T2.z-p.z;const d=Math.hypot(dx,dy,dz);const sp=Math.max(40,T2.v+28);
    p.vx=lerp(p.vx,dx/d*sp,.12);p.vy=lerp(p.vy,dy/d*sp,.12)-9*dt;p.vz=lerp(p.vz,dz/d*sp,.12);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    if(d<2.6){p.hit=true;if(T2.ctl!=='net'&&(!T2.hitT||race.t-T2.hitT>.8)){T2.hitT=race.t;T2.spin=1.5;T2.v*=.45;if(T2.me){crash(.5);flash('Fındık yedin! Dönüyorsun…')}}emitSpark(p.x,p.y,p.z,4);for(let i=0;i<3;i++)emitDust(p.x,p.y,p.z,[.6,.4,.2])}
    if(p.t>4)p.hit=true}race.proj=race.proj.filter(p=>!p.hit)}
let projMesh=null;function drawProj(){if(!projMesh){projMesh=new THREE.InstancedMesh(nutGeo(),new THREE.MeshPhysicalMaterial({color:'#fff',vertexColors:true,roughness:.35,clearcoat:.6}),60);projMesh.frustumCulled=false;scene.add(projMesh)}
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(.8,.8,.8),p=new THREE.Vector3();let k=0;for(const pr of race.proj){if(pr.t<0)continue;q.setFromEuler(new THREE.Euler(pr.t*14,pr.t*9,0));p.set(pr.x,pr.y,pr.z);m4.compose(p,q,s);if(k<60)projMesh.setMatrixAt(k++,m4)}projMesh.count=k;projMesh.instanceMatrix.needsUpdate=true}

function physics(c,inp,dt){const V=c.m.V;const ti=trackInfo(c.si,c.x,c.z);c.lat=ti.lat;c.off=Math.abs(ti.lat)>T.halfW+.3;
  const grip=V.grip*(c.off?.55:1);const vmax=V.vmax*(c.off?.55:1)*(c.spin>0?.5:1);
  if(c.spin>0){c.spin-=dt;c.yaw+=dt*9*(c.spin>.2?1:c.spin*5);inp={steer:0,gas:0,brake:.3}}
  const v0=c.v;let a=inp.gas*V.acc*(1-Math.max(0,c.v)/vmax)-inp.brake*(c.v>0?26:8)-0.0028*c.v*Math.abs(c.v)-(c.off?.6*c.v:0)-(c.mud>0?1.3*c.v:0);if(inp.brake&&c.v<=.5)a=-inp.brake*6;c.v+=a*dt;if(c.v<-8)c.v=-8;c.ax=lerp(c.ax,(c.v-v0)/dt,.1);c.brake=inp.brake;c.thr=inp.gas;
  c.steer=lerp(c.steer,inp.steer,clamp(dt*8,0,1));const sv=Math.min(1,Math.abs(c.v)/10);const yawRate=c.steer*(1.9/(1+Math.abs(c.v)*.03))*sv*Math.sign(c.v||1);
  c.yr=lerp(c.yr,yawRate,clamp(dt*grip*(c.mud>0?.35:1),0,1));if(c.mud>0){c.mud-=dt;c.yr+=(Math.random()-.5)*dt*4;if(Math.abs(c.v)>5&&Math.random()<dt*30)emitDust(c.x-Math.sin(c.yaw)*1.5,c.y+.3,c.z-Math.cos(c.yaw)*1.5,[.4,.28,.16],-Math.sin(c.yaw)*3,-Math.cos(c.yaw)*3)}
  c.yaw+=c.yr*dt;c.vl+=(-c.yr*c.v*.32)*dt;c.vl*=Math.exp(-grip*dt*1.2);c.drift=Math.abs(c.vl)>3.4;
  const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);c.x+=(fx*c.v+fz*c.vl)*dt;c.z+=(fz*c.v-fx*c.vl)*dt;
  // korkuluk / yol dışı sınır
  const ni=nearestFrom(c.si,c.x,c.z);const P=T.pts[ni];const t2=trackInfo(ni,c.x,c.z);const side=t2.lat>=0?1:-1;const rail=side>0?T.railR[ni]:T.railL[ni];const lim=rail?T.halfW+1.0:T.halfW+6.5;
  if(Math.abs(t2.lat)>lim){const over=Math.abs(t2.lat)-lim;c.x-=P.r.x*side*over;c.z-=P.r.z*side*over;const vn=(fx*P.r.x+fz*P.r.z)*c.v*side;if(vn>2){c.v*=.72;if(c.me){crash(vn*.05);shakeT=.25}emitSpark(c.x+P.r.x*side*1.2,c.y+.6,c.z+P.r.z*side*1.2,10);dent(c.m,c.x+P.r.x*side*1.5,c.z+P.r.z*side*1.5,.12)}
    const tang=Math.atan2(P.t.x,P.t.z);let d=tang-c.yaw;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;if(Math.abs(d)<Math.PI/2)c.yaw+=d*.08}
  // yolun sonu (Ötekavli meydan duvarı)
  if(ni>=T.N-3&&t2.fw>-1){c.v=Math.min(c.v,0);const back=t2.fw+1;c.x-=P.t.x*back;c.z-=P.t.z*back}
  obsCollide(c);c.si=ni;c.prog=ni+clamp(t2.fw/T.seg,0,1);c.y=lerp(c.y,t2.y,clamp(dt*12,0,1));
  for(const n of nuts){if(n.off>race.t)continue;if(c.nuts<10&&Math.abs(n.x-c.x)<2.3&&Math.abs(n.z-c.z)<2.3){n.off=n.temp?Infinity:race.t+2.5;c.nuts=Math.min(10,c.nuts+(n.gold?5:1));if(c.me){beep(n.gold?1320:980,.08,'triangle',.08);beep(n.gold?1760:1320,.1,'triangle',.06)}}}
  if((c.off||c.drift)&&Math.abs(c.v)>8&&Math.random()<dt*(c.off?(Q==='hi'?36:16):(Q==='hi'?14:6))){const bx=c.x-fx*V.len*.4,bz=c.z-fz*V.len*.4;emitDust(bx,c.y+.3,bz,c.off?[.55,.42,.3]:[.75,.75,.75],-fx*2,-fz*2)}
  if(c.dmg>2.2&&Math.random()<dt*6)emitDust(c.x+fx*V.len*.4,c.y+1.2,c.z+fz*V.len*.4,[.25,.25,.27])}
/* uzaktaki oyuncunun durumu: son bilinen konumdan ileri tahminle yumuşakça izle */
function netFollow(c,dt){const s=c.net;if(!s)return;const age=Math.min(.5,(performance.now()-s.at)/1000);const tx=s.x+Math.sin(s.yaw)*s.v*age,tz=s.z+Math.cos(s.yaw)*s.v*age;
  const k=clamp(dt*9,0,1);if(Math.hypot(tx-c.x,tz-c.z)>25){c.x=tx;c.z=tz}else{c.x=lerp(c.x,tx,k);c.z=lerp(c.z,tz,k)}let dy=s.yaw-c.yaw;while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;c.yaw+=dy*k;
  c.v=s.v;c.steer=s.st;c.nuts=s.n;c.brake=s.b;c.thr=s.g;if(s.f&&!c.finished){c.finished=true;c.fin=s.ft}const ni=nearestFrom(c.si,c.x,c.z);const t2=trackInfo(ni,c.x,c.z);c.si=ni;c.prog=ni+clamp(t2.fw/T.seg,0,1);c.y=lerp(c.y,t2.y,clamp(dt*12,0,1))}
export function netState(k,s){if(!race)return;const c=race.cars[k];if(!c||c.ctl!=='net')return;c.net={x:s[0],z:s[1],yaw:s[2],v:s[3],st:s[4],n:s[5],b:s[6],g:s[7],f:s[8],ft:s[9],at:performance.now()};if(c.person&&race.phase==='race'){scene.remove(c.person.g);c.person=null;if(c.m.driver)c.m.driver.visible=true}}
export function carState(c){return[+c.x.toFixed(2),+c.z.toFixed(2),+c.yaw.toFixed(3),+c.v.toFixed(2),+c.steer.toFixed(2),c.nuts,c.brake?1:0,c.thr?1:0,c.finished?1:0,+c.fin.toFixed(2)]}
export function setRaceTime(t){if(race&&Math.abs(race.t-t)>.35)race.t=lerp(race.t,t,.5)}
function collide(){const C=race.cars;for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j];if(a.ctl==='net'&&b.ctl==='net')continue;const dx=b.x-a.x,dz=b.z-a.z;const d=Math.hypot(dx,dz);const R=(a.m.V.wid+b.m.V.wid)*.5+.55;if(d>=R*1.25+a.m.V.len*.3||d<.01)continue;
  const ends=c=>[[c.x+Math.sin(c.yaw)*c.m.V.len*.25,c.z+Math.cos(c.yaw)*c.m.V.len*.25],[c.x-Math.sin(c.yaw)*c.m.V.len*.25,c.z-Math.cos(c.yaw)*c.m.V.len*.25]];const pa=ends(a),pb=ends(b);
  const r=(a.m.V.wid+b.m.V.wid)*.5;for(const A of pa)for(const B of pb){const ex=B[0]-A[0],ez=B[1]-A[1];const e=Math.hypot(ex,ez);if(e>=r||e<.01)continue;const nx=ex/e,nz=ez/e;const ov=r-e;let ka=.5,kb=.5;if(a.ctl==='net'){ka=0;kb=1}if(b.ctl==='net'){ka=1;kb=0}
    a.x-=nx*ov*ka;a.z-=nz*ov*ka;b.x+=nx*ov*kb;b.z+=nz*ov*kb;
    const rel=(Math.sin(b.yaw)*b.v-Math.sin(a.yaw)*a.v)*nx+(Math.cos(b.yaw)*b.v-Math.cos(a.yaw)*a.v)*nz;
    if(rel<0){const imp=-rel*1.3;a.vl+=(-nx*Math.cos(a.yaw)+nz*Math.sin(a.yaw))*imp*ka*.8;b.vl+=(nx*Math.cos(b.yaw)-nz*Math.sin(b.yaw))*imp*kb*.8;a.v-=(Math.sin(a.yaw)*nx+Math.cos(a.yaw)*nz)*imp*ka;b.v+=(Math.sin(b.yaw)*nx+Math.cos(b.yaw)*nz)*imp*kb;
      const crs=(A[0]-a.x)*nz-(A[1]-a.z)*nx;a.yr+=crs*imp*.04*ka;b.yr-=crs*imp*.04*kb;
      if(imp>3){const mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2;emitSpark(mx,(a.y+b.y)/2+.7,mz,Math.min(16,imp*1.5|0));if(a.me||b.me){crash(imp*.06);shakeT=Math.max(shakeT,.15+imp*.01)}dent(a.m,mx,mz,Math.min(.18,imp*.012));dent(b.m,mx,mz,Math.min(.18,imp*.012));a.dmg+=imp*.02;b.dmg+=imp*.02}}}}}

let shakeT=0;const camPos=new THREE.Vector3(),camLook=new THREE.Vector3(),tmp=new THREE.Vector3();let flashFn=null;function flash(s){if(flashFn)flashFn(s)}
export function onFlash(f){flashFn=f}
let fpsN=0,fpsA=0;
/* köy bilgisi: içinde olunan ya da sıradaki köy, finişe kalan mesafe */
export function where(si){let cur=null,next=null;for(const v of T.vil){if(Math.abs(si-v.i)<75)cur=v;if(v.i>si+75&&!next)next=v}return{cur,next,left:Math.max(0,(T.iFin-si)*T.seg),frac:clamp((si-T.iStart)/(T.iFin-T.iStart),0,1)}}
export function step(dt,ui){for(const p of finPeople)p.update(dt);
  if(!race){idleCam(dt);return}if(camera.view&&camera.view.enabled)camera.clearViewOffset();const R=race;R.t+=dt;for(const p of R.crowd)p.update(dt);
  // giriş: karakterler arabanın yanında bekler, sonra binerler
  if(R.phase==='intro'){for(const c of R.cars){const p=c.person;if(!p)continue;if(R.t>-5.6&&R.t<=-4.5){if(p.mode!=='walk'){p.setMode('walk');p.g.rotation.y=Math.atan2(c.door.x-p.g.position.x,c.door.z-p.g.position.z)}const k=clamp(dt/(-4.5-R.t+dt),0,1);p.g.position.x=lerp(p.g.position.x,c.door.x,k);p.g.position.z=lerp(p.g.position.z,c.door.z,k)}
      else if(R.t>-4.5){scene.remove(p.g);c.person=null;if(c.m.driver)c.m.driver.visible=true;if(c.me)beep(220,.08,'square',.05)}else if(p.mode==='idle'&&Math.random()<dt*.4)p.setMode('wave');else if(p.mode==='wave'&&Math.random()<dt*.6)p.setMode('idle');p.update(dt)}
    if(R.t>=-3.6){R.phase='count'}}
  if(R.phase==='count'){const n=Math.ceil(-R.t);if(n<R.lastBeep&&n>=1&&n<=3){R.lastBeep=n;beep(660,.18,'square',.1);ui.count(n)}if(R.t>=0){R.phase='race';beep(1320,.4,'square',.12);ui.count(0)}}
  for(const c of R.cars){if(c.ctl==='net'){netFollow(c,dt);continue}let inp={steer:0,gas:0,brake:0};
    if(R.phase==='race'&&!c.finished){if(c.me){inp=input;if(input.fire&&c.nuts>=10){fire(c);input.fire=false}}else{inp=aiDrive(c,dt);if(inp.fire)fire(c)}}
    else if(c.finished){const ad=aiDrive(c,dt);inp={steer:ad.steer,gas:c.si<T.iFin+35&&c.v<14?.4:0,brake:c.si>T.iFin+35?.7:0}}
    physics(c,inp,dt);if(!c.finished&&R.phase==='race'&&c.si>=T.iFin){c.finished=true;c.fin=R.t;if(c.me){R.done=true;beep(880,.2,'triangle',.12);setTimeout(()=>beep(1320,.4,'triangle',.12),180);ui.finish(rankOf(c))}}}
  input.fire=false;collide();updProj(dt);
  R.order=[...R.cars].sort((a,b)=>(b.finished?1e7-b.fin*100:b.prog)-(a.finished?1e7-a.fin*100:a.prog));
  for(const c of R.cars){const g=c.m.g;g.position.set(c.x,c.y,c.z);g.rotation.set(0,c.yaw,0);const ti=T.pts[c.si];
    const pitch=Math.atan2(T.pts[Math.min(T.N-1,c.si+3)].p.y-T.pts[Math.max(0,c.si-3)].p.y,6*T.seg);c.m.body.rotation.set(-pitch*.9-clamp(c.ax*.004,-.035,.035),0,clamp(c.yr*c.v*.012,-.08,.08)+ti.bank);
    for(const w of c.m.wheels){w.w.rotation.x+=c.v*dt/w.r;if(w.front)w.piv.rotation.y=c.steer*.45}if(c.m.tail)c.m.tail.emissiveIntensity=c.brake?2.6:.55}
  updNuts(R.t);updObs(dt);drawProj();updParticles(dt);
  // kamera
  const me=R.me;const fx=Math.sin(me.yaw),fz=Math.cos(me.yaw);const back=4.6+me.m.V.len*.78,ch=1.25+me.m.V.camH*.85;camPos.set(me.x-fx*back,me.y+ch,me.z-fz*back);camLook.set(me.x+fx*6,me.y+.6+me.m.V.camH*.45,me.z+fz*6);
  if(R.phase==='intro'){const P=T.pts[T.iStart-6];const u=clamp((R.t+10)/5.6,0,1);const iCam=Math.round(lerp(T.iStart+6,me.si-4,u));const Pc=T.pts[iCam];camera.position.set(Pc.p.x+Pc.r.x*6,Pc.p.y+1.8,Pc.p.z+Pc.r.z*6);
    const look=T.pts[Math.max(0,iCam-5)];camera.lookAt(look.p.x-look.r.x*2.6,look.p.y+1.2,look.p.z-look.r.z*2.6);if(R.t>-4.6){const k=clamp((R.t+4.6)/1.1,0,1);camera.position.lerp(camPos,k*k);camera.lookAt(camLook)}camera.fov=55}
  else{camera.position.lerp(camPos,clamp(dt*6,0,1));if(shakeT>0){shakeT-=dt;camera.position.x+=(Math.random()-.5)*shakeT*.8;camera.position.y+=(Math.random()-.5)*shakeT*.6}camera.lookAt(camLook);camera.fov=lerp(camera.fov,60+Math.min(18,Math.abs(me.v)*.32),clamp(dt*3,0,1))}
  camera.updateProjectionMatrix();
  sun.position.set(me.x,me.y,me.z).addScaledVector(sunDir,180);sun.target.position.set(me.x,me.y,me.z);
  // sesler: kendi motorum + en yakın iki rakip
  if(myEng){const live=R.phase==='race'||R.phase==='count';myEng.update(dt,me.v,live?(me.finished?.2:(R.phase==='count'?input.gas:me.thr||0)):0,muted,1);road.update(Math.abs(me.v),Math.abs(me.vl),me.off,muted);
    const near=R.cars.filter(c=>c!==me).map(c=>({c,d:Math.hypot(c.x-me.x,c.z-me.z)})).sort((a,b)=>a.d-b.d).slice(0,2);
    others.forEach((o,k)=>{const n=near[k];if(!n)return;if(!o.v||o.car!==n.c){if(o.v)o.v.stop();o.v=new EngineVoice(AC,master,engineType(n.c.m.vid),.55);o.car=n.c}
      const rx=(n.c.x-me.x)*Math.cos(me.yaw)-(n.c.z-me.z)*Math.sin(me.yaw);o.v.update(dt,n.c.v,R.phase==='race'?(n.c.thr==null?1:n.c.thr):0,muted,clamp(1-n.d/70,0,1),clamp(-rx/12,-1,1))})}
  if(gradePass){gradePass.uniforms.speed.value=clamp((Math.abs(me.v)-18)/30,0,1);gradePass.uniforms.time.value=R.t%10}
  if(!Qset&&Q==='hi'&&R.phase==='race'){fpsN++;fpsA+=dt;if(fpsN>=180){if(fpsA/fpsN>.026)setQ('normal',false);fpsN=0;fpsA=0}}
  if(ui.labels)ui.labels(labels(R));ui.hud(R)}
/* isim etiketleri: her arabanın üstünde sürücünün adı; vurabileceğin araba kırmızı hedef imleciyle */
function labels(R){const out=[];const me=R.me;const tg=R.phase==='race'&&!me.finished?carAhead(me):null;const w=innerWidth,h=innerHeight;
  const put=(key,x,y,z,text,sub,cls)=>{tmp.set(x,y,z).project(camera);if(tmp.z>1||tmp.z<-1)return;const sx=(tmp.x*.5+.5)*w,sy=(-tmp.y*.5+.5)*h;if(sx<-60||sx>w+60||sy<-40||sy>h+40)return;out.push({key,x:sx,y:sy,text,sub,cls,d:camera.position.distanceTo(tmp.set(x,y,z))})};
  for(const c of R.cars){if(c.person){const p=c.person.g.position;put('p'+c.k,p.x,p.y+2.15,p.z,c.label,c.sub,'kisi');continue}if(c===me)continue;const d=Math.hypot(c.x-me.x,c.z-me.z);if(d>230)continue;const rk=(R.order||R.cars).indexOf(c)+1;put('c'+c.k,c.x,c.y+c.m.V.camH+.85,c.z,c.label,(c.sub?c.sub+' · ':'')+rk+'.',c===tg?(me.nuts>=10?'hedef hazir':'hedef'):'')}
  for(const p of R.crowd){const q=p.g.position;if(camera.position.distanceTo(q)<45)put('s'+p.id,q.x,q.y+2.1,q.z,p.name,'','kisi seyirci')}
  for(const p of finPeople){const q=p.g.position;if(camera.position.distanceTo(q)<70)put('f'+p.id,q.x,q.y+2.2,q.z,p.name,'','kisi')}
  return out}
function rankOf(c){return(race.order||race.cars).indexOf(c)+1}
let idleA=0;const PV_I=()=>T.iStart+40;
function idleCam(dt){const pv=window.__pv;const P=T.pts[pv?PV_I():T.iStart].p;
  if(pv){idleA+=dt*.35;const L=pv.V.len,R=L*1.25+3.2;camera.position.set(P.x+Math.cos(idleA)*R,P.y+1.2+pv.V.camH*.55,P.z+Math.sin(idleA)*R);camera.lookAt(P.x,P.y+pv.V.camH*.42,P.z);camera.fov=40;camera.setViewOffset(innerWidth,innerHeight,innerWidth>innerHeight*1.2?-innerWidth*.24:0,0,innerWidth,innerHeight)}
  else{idleA+=dt*.1;camera.clearViewOffset();camera.fov=58;const i=T.iStart+20;const Pp=T.pts[i];camera.position.set(Pp.p.x+Pp.r.x*14+Math.cos(idleA)*6,Pp.p.y+5.5,Pp.p.z+Pp.r.z*14+Math.sin(idleA)*6);camera.lookAt(T.pts[T.iStart].p.x,T.pts[T.iStart].p.y+2,T.pts[T.iStart].p.z)}
  camera.updateProjectionMatrix();updNuts(idleA*8);updObs(1/60)}
export function render(){sky.position.copy(camera.position);if(composer)composer.render();else renderer.render(scene,camera)}
export function setQ(q,user){Q=q;if(user){Qset=true;try{localStorage.setItem('yr_q',q)}catch(e){}}if(window.onYQ)window.onYQ(q)}
export function standings(){return race?race.order||race.cars:[]}
export function previewCar(id,vid,color){if(race)return;if(!vehicleReady(vid||'sedan')){const tok=window.__pvTok=Math.random();preloadVehicles([vid||'sedan']).then(()=>{if(window.__pvTok===tok)previewCar(id,vid,color)});}if(window.__pv)scene.remove(window.__pv.g);const m=makeCar(id,vid||'sedan',color);const P=T.pts[PV_I()];m.g.position.copy(P.p);m.g.rotation.y=Math.atan2(P.t.x,P.t.z);if(m.driver)m.driver.visible=true;scene.add(m.g);window.__pv=m}
export function clearPreview(){if(window.__pv){scene.remove(window.__pv.g);window.__pv=null}}
export function endRace(){if(race){race.cars.forEach(c=>{scene.remove(c.m.g);if(c.person)scene.remove(c.person.g)});race.crowd.forEach(p=>scene.remove(p.g));race.proj=[]}race=null;soundsStop()}
export const TRACK=T;
if(DBG)window.__Y={get race(){return race},input,T,setQ,where,get scene(){return scene},get camera(){return camera},THREE};
