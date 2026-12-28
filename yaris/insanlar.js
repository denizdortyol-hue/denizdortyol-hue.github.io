/* Fındık Rallisi — tam boy karakterler: bekleme, yürüme, el sallama, alkış, damalı bayrak sallama. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/jsm/geometries/RoundedBoxGeometry.js';

/* yarışçı olmayan iki karakter: finişte bayrağı sallayan dede ve babanne */
export const EXTRA={
  dede:{name:'Dede',skin:'#e6b48e',hair:'cap',hairCol:'#e9e9e4',cap:'#4a4a46',shirt:'#d8d2c2',vest:'#5b4b3b',pants:'#4c4b48',shoes:'#2a211b',mustache:true},
  babanne:{name:'Babanne',skin:'#efc6a2',hair:'scarf',hairCol:'#f3f1ea',shirt:'#7b5b70',skirt:'#3d3946',shoes:'#2a211b'},
};
/* yarışçıların kıyafet ayrıntıları (pantolon, ayakkabı vb.) */
const LOOK={hanife:{pants:'#f2f0ea',shoes:'#c9a27a'},merve:{pants:'#1f2228',shoes:'#e8e8e8'},muco:{skirt:'#6a2e44',shoes:'#222'},melo:{pants:'#2b3550'},bade:{pants:'#15131a',shoes:'#111'},
  nazan:{skirt:'#a9c4dc',shoes:'#f4f4f4'},necla:{skirt:'#5a3a4a'},leyla:{skirt:'#3b4a5c'},maksar:{pants:'#3d4a32',beard:true},eniste:{pants:'#4a3a2a',mustache:true},bahattin:{pants:'#33363c',mustache:true}};

function mat(c,r=.75){return new THREE.MeshStandardMaterial({color:c,roughness:r})}
function checkerTex(){const c=document.createElement('canvas');c.width=128;c.height=96;const g=c.getContext('2d');for(let i=0;i<8;i++)for(let j=0;j<6;j++){g.fillStyle=(i+j)%2?'#111':'#f4f4f4';g.fillRect(i*16,j*16,16,16)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}

export function makePerson(id,D0){const D=Object.assign({},D0,LOOK[id]||{});const g=new THREE.Group();const skin=mat(D.skin,.6),shirt=mat(D.shirt||'#888',.85),pants=mat(D.pants||'#2b3440',.85),shoe=mat(D.shoes||'#2a2420',.5),hairM=mat(D.hairCol||'#3a2a20',.8);
  const P={};const add=(par,geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;par.add(o);return o};
  // bacaklar
  for(const s of[-1,1]){const hip=new THREE.Group();hip.position.set(s*.1,.92,0);g.add(hip);const leg=add(hip,new THREE.CapsuleGeometry(.075,.7,4,8),D.skirt?skin:pants,0,-.43,0);if(D.skirt)leg.scale.set(.8,1,.8);
    add(hip,new RoundedBoxGeometry(.13,.08,.27,2,.03),shoe,0,-.88,.05);P[s<0?'hL':'hR']=hip}
  if(D.skirt){const sk=add(g,new THREE.CylinderGeometry(.2,.34,.62,16,1,true),mat(D.skirt,.9),0,.76,0);sk.material.side=THREE.DoubleSide}
  // gövde
  const torso=add(g,new RoundedBoxGeometry(.42,.56,.24,3,.09),shirt,0,1.22,0);if(D.vest){add(g,new RoundedBoxGeometry(.44,.42,.26,3,.08),mat(D.vest,.85),0,1.26,0)}
  add(g,new THREE.CylinderGeometry(.05,.055,.09,10),skin,0,1.53,0);
  // kollar
  for(const s of[-1,1]){const sh=new THREE.Group();sh.position.set(s*.25,1.44,0);g.add(sh);add(sh,new THREE.CapsuleGeometry(.055,.42,4,8),shirt,0,-.26,0);add(sh,new THREE.SphereGeometry(.05,10,8),skin,0,-.54,0);P[s<0?'aL':'aR']=sh}
  // baş
  const head=new THREE.Group();head.position.y=1.7;g.add(head);P.head=head;const hd=add(head,new THREE.SphereGeometry(.11,18,14),skin,0,0,0);hd.scale.set(.92,1.1,1);
  for(const s of[-1,1]){add(head,new THREE.SphereGeometry(.014,8,6),mat('#1b1410',.3),s*.038,.02,.098)}add(head,new THREE.SphereGeometry(.016,8,6),skin,0,-.012,.108);
  if(D.mustache)add(head,new RoundedBoxGeometry(.08,.02,.02,1,.008),hairM,0,-.042,.1);if(D.beard)add(head,new THREE.SphereGeometry(.09,12,8,0,Math.PI*2,Math.PI*.55,Math.PI*.45),mat('#2a1d14'),0,-.02,.02);
  const h=D.hair;if(h==='scarf'){const s=add(head,new THREE.SphereGeometry(.128,16,12,0,Math.PI*2,0,Math.PI*.64),hairM,0,.025,-.008);s.rotation.x=-.4;const k=add(head,new THREE.ConeGeometry(.08,.16,10),hairM,0,-.1,-.1);k.rotation.x=2.6}
  else if(h==='long'){add(head,new THREE.SphereGeometry(.118,16,12,0,Math.PI*2,0,Math.PI*.55),hairM,0,.02,0);add(head,new RoundedBoxGeometry(.23,.3,.07,2,.03),hairM,0,-.13,-.09)}
  else if(h==='bun'){add(head,new THREE.SphereGeometry(.115,16,12,0,Math.PI*2,0,Math.PI*.5),hairM,0,.02,0);add(head,new THREE.SphereGeometry(.05,10,8),hairM,0,.12,-.07)}
  else if(h==='short'){add(head,new THREE.SphereGeometry(.113,16,12,0,Math.PI*2,0,Math.PI*.42),hairM,0,.025,0)}
  else if(h==='cap'){add(head,new THREE.SphereGeometry(.113,16,12,0,Math.PI*2,0,Math.PI*.42),hairM,0,.02,0);const cp=add(head,new THREE.CylinderGeometry(.125,.12,.06,18),mat(D.cap||'#444',.8),0,.09,0);const br=add(head,new RoundedBoxGeometry(.16,.015,.08,1,.006),mat(D.cap||'#444',.8),0,.07,.1)}
  if(D.glasses)add(head,new THREE.BoxGeometry(.17,.035,.02),mat('#111',.2),0,.02,.105);
  // damalı bayrak (dede)
  let flag=null;if(D.flag){const pole=new THREE.Group();pole.position.set(0,-.54,0);P.aR.add(pole);add(pole,new THREE.CylinderGeometry(.012,.012,1.3,6),mat('#c8a46a'),0,.5,0);
    const fg=new THREE.PlaneGeometry(.9,.62,12,6);fg.translate(.45,0,0);const fm=new THREE.Mesh(fg,new THREE.MeshStandardMaterial({map:checkerTex(),side:THREE.DoubleSide,roughness:.8}));fm.position.set(0,.95,0);fm.castShadow=true;pole.add(fm);flag={mesh:fm,base:fg.attributes.position.array.slice()}}
  let mode='idle',t=Math.random()*10;
  const api={g,id,name:D.name,setMode(m){mode=m},get mode(){return mode},
    update(dt){t+=dt;const k=Math.sin(t*7.5);P.hL.rotation.x=0;P.hR.rotation.x=0;P.aL.rotation.set(0,0,.08);P.aR.rotation.set(0,0,-.08);P.head.rotation.set(0,0,0);g.position.y=g.userData.y0||g.position.y;
      if(mode==='walk'){P.hL.rotation.x=k*.55;P.hR.rotation.x=-k*.55;P.aL.rotation.x=-k*.45;P.aR.rotation.x=k*.45}
      else if(mode==='wave'){P.aR.rotation.z=-2.6+Math.sin(t*6)*.35;P.head.rotation.y=Math.sin(t*.7)*.2}
      else if(mode==='cheer'){const b=Math.abs(Math.sin(t*5));P.aR.rotation.z=-2.7;P.aL.rotation.z=2.7;P.aL.rotation.x=P.aR.rotation.x=-.2;g.position.y+=b*.06}
      else if(mode==='clap'){const c=Math.abs(Math.sin(t*9));P.aL.rotation.x=P.aR.rotation.x=-1.25;P.aL.rotation.z=.25+c*.35;P.aR.rotation.z=-.25-c*.35}
      else if(mode==='flag'){P.aR.rotation.z=-2.2+Math.sin(t*4.2)*.75;P.aR.rotation.x=-.25;P.head.rotation.y=Math.sin(t*.9)*.25}
      else{P.aL.rotation.x=Math.sin(t*1.3)*.04;P.head.rotation.y=Math.sin(t*.5)*.3}
      if(flag){const p=flag.mesh.geometry.attributes.position;const b=flag.base;for(let i=0;i<p.count;i++){const x=b[i*3];p.setZ(i,Math.sin(x*7-t*10)*.08*x)}p.needsUpdate=true;flag.mesh.geometry.computeVertexNormals()}}};
  return api}
