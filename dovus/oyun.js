/* ÖteKavli Kapışması — ortak oyun çekirdeği (tek cihaz ve çevrim içi oda) */
'use strict';
const $=s=>document.querySelector(s);
const cv=$('#cv'),ctx=cv.getContext('2d');const W=960,H=540,GROUND=474;
const INK='#2a1d16';
const DBG=new URLSearchParams(location.search).has('debug');
const SESDIR=window.SESDIR||'ses/';

/* ---------------- karakterler (ÖteKavli videosundaki görünüşleriyle) ---------------- */
const CH={
  hanife:{name:'Hanife',col:'#ffb43a',look:{skin:'#f6dcc0',scarf:'#6a4a3a',scarf2:'#e0703a',shirt:'#bcd6ea',pants:'#f4f1ea',shoes:'#c9a26a',build:'stout'},h:1.0,spd:1.0,pow:1.1,hp:100,
    sp:{key:'nuts',name:'FINDIK SALDIRISI!',desc:'Çuvalı açar, rakibin kafasına fındık yağdırır.'},quote:'Bu topraklar benim!'},
  maksar:{name:'Maksar',col:'#7cc4ff',look:{skin:'#e3b48e',hair:'halfbald',hairCol:'#3a2a20',moustache:'#2a1d16',shirt:'#5a7a4a',pants:'#3b3f52'},h:1.12,spd:1.0,pow:1.0,hp:100,
    sp:{key:'shake',name:'FINDIK SİLKELEME!',desc:'Ağacı silkeler, rakibin üstüne fındık yağmuru düşer.'},quote:'Ben küstüm!'},
  necla:{name:'Necla',col:'#ff7aa8',look:{skin:'#f0c8a0',glasses:true,hair:'bun',hairCol:'#5a3a28',shirt:'#c0507a',dress:'#7a3a5a',pants:'#f0c8a0'},h:0.98,spd:1.05,pow:0.95,hp:100,
    sp:{key:'family',name:'ÇEKİRDEK AİLE SALDIRISI!',desc:'Kocası, çocukları, yeğenleri koşa koşa rakibe dalar.'},quote:'Hayır, bizim!'},
  leyla:{name:'Leyla',col:'#6fd08a',look:{skin:'#f4d2b0',scarf:'#2f7a6a',scarf2:'#f2c23a',shirt:'#e8a0a0',dress:'#5a6a9a',apron:'#fbf8f2',pants:'#f4d2b0'},h:0.98,spd:1.0,pow:1.0,hp:100,
    sp:{key:'food',name:'YEMEK SALDIRISI!',desc:'Sarma ve börek kokusu rakibin dizlerinin bağını çözer.'},quote:'Sofraya buyurun!'},
  eniste:{name:'Enişte',col:'#ff8a5a',look:{skin:'#e6b890',shine:true,shirt:'#c9a26a',jacket:'#6b4a2a',pants:'#4a3a2a',build:'stout'},h:1.3,spd:0.82,pow:1.25,hp:110,
    sp:{key:'stomp',name:'KİM KIZDIRDI KARIMI?!',desc:'Yere öyle bir basar ki bütün bahçe sallanır.'},quote:'Kim kızdırdı benim karımı?'},
  merve:{name:'Merve',col:'#ff7aa8',look:{skin:'#f6dcc0',hair:'long',hairCol:'#3a2518',shirt:'#dfe2ea',stripes:'#5a6070',pants:'#2f3a5a'},h:0.95,spd:1.15,pow:0.92,hp:100,
    sp:{key:'miyav',name:'MİYAV MİYAV SALDIRISI!',desc:'Kedileri Moçi ile Mavi koşup gelir: Moçi ishal saldırısı yapar, Mavi rakibi bir lokmada yutup geri çıkarır.'},quote:'Anneee!'},
  muco:{name:'Müco',col:'#b07aff',look:{skin:'#e9c3a0',hair:'long',hairCol:'#a8743f',shirt:'#6a2e44',pants:'#2b2633',earrings:true},h:0.95,spd:1.15,pow:0.92,hp:100,
    sp:{key:'butik',name:'VIOLET BUTİK SALDIRISI!',desc:'Butiğini açar, savaştığı herkesin üstüne kıyafet yağdırır. Kıyafetler canı azaltır, üstüne yığıldıkça rakip ağırlaşıp yavaşlar.'},quote:'Aş aş, biz kazandık!'},
  melo:{name:'Melo',col:'#ffd34d',look:{skin:'#f6dcc0',hair:'part',hairCol:'#ecd28e',dress:'#1d1622',shirt:'#1d1622',pants:'#f6dcc0',earrings:true},h:0.93,spd:1.18,pow:0.9,hp:100,
    sp:{key:'sevda',name:'SEVDA SALDIRISI!',desc:'Sevdalısını çağırır: kocaman sakallı adam eşeğiyle rakibin üstüne koşar.'},quote:'Aşkım, seni yerim!'},
  bahattin:{name:'Bahattin',col:'#9aa4b0',look:{skin:'#e3b48e',hair:'short',hairCol:'#7a7470',beard:'#5a5048',moustache:'#2a1d16',shirt:'#4a4d52',pants:'#2b2f3a',build:'stout'},h:1.05,spd:0.9,pow:1.12,hp:105,
    sp:{key:'snore',name:'HORLAMA SALDIRISI!',desc:'Yere uzanıp öyle bir horlar (ve osurur) ki rakip uçup gider.'},quote:'Hrrr… Zzz…'},
  bade:{name:'Bade',col:'#c27ae0',look:{skin:'#f0c8a0',hair:'long',hairCol:'#3a2518',shirt:'#1d1622',pants:'#3b3f52'},h:1.0,spd:1.12,pow:0.92,hp:100,
    sp:{key:'teen',name:'ERGEN SALDIRISI!',desc:'Telefonu çıkarır, emo selfileri gören rakip çığlık atar.'},quote:'Fotoğrafımı kimseye atma!'},
  nazan:{name:'Nazan',col:'#a9c4dc',look:{skin:'#e6ad84',hair:'long',hairCol:'#f4e6b8',sunglasses:true,shirt:'#a9c4dc',dress:'#a9c4dc',pants:'#e6ad84',shoes:'#ffffff'},h:1.0,spd:1.05,pow:1.0,hp:100,
    sp:{key:'terlik',name:'ÇOCUĞUNU DÖVME SALDIRISI!',desc:'Çantasından çocuğunu çıkarır, terliği kapar. Toz bulutunu gören rakip dehşetten donar, sonra terlik ona uçar.'},quote:'Terliği görmedin mi daha?'},
};
const IDS=Object.keys(CH);

/* ---------------- çizim ---------------- */
function shade(hex,k){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;r=Math.round(r*k);g=Math.round(g*k);b=Math.round(b*k);return`rgb(${Math.min(255,r)},${Math.min(255,g)},${Math.min(255,b)})`}
function limb(c,x,y,a1,l1,a2,l2,w,col,d,endR,endCol){const x1=x+Math.sin(a1)*l1*d,y1=y+Math.cos(a1)*l1,x2=x1+Math.sin(a2)*l2*d,y2=y1+Math.cos(a2)*l2;
  c.lineCap='round';c.lineJoin='round';c.strokeStyle=INK;c.lineWidth=w+5;c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  if(endR){c.fillStyle=endCol;c.strokeStyle=INK;c.lineWidth=2.5;c.beginPath();c.ellipse(x2+(endR>6?d*endR*.35:0),y2,endR,endR*(endR>6?.62:1),0,0,7);c.fill();c.stroke()}
  return[x2,y2]}
function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
/* poz: açılar "aşağıdan öne doğru" radyan */
const POSES={
  idle:t=>({fa:[0.8+0.06*Math.sin(t*5),2.5],ba:[0.6,2.3],fl:[0.25,0.05],bl:[-0.2,-0.05],lean:0.04,bob:Math.sin(t*5)*1.5}),
  walk:t=>{const s=Math.sin(t*11);return{fa:[0.8,2.4],ba:[0.6,2.2],fl:[0.45*s,0.1+0.25*Math.max(0,-s)],bl:[-0.45*s,0.1+0.25*Math.max(0,s)],lean:0.08,bob:Math.abs(s)*3}},
  jump:()=>({fa:[1.4,2.4],ba:[-0.6,0.4],fl:[0.9,-0.4],bl:[0.3,-0.8],lean:0,bob:0}),
  punch:p=>{const e=p<.35?p/.35:p<.6?1:1-(p-.6)/.4;return{fa:[0.8+0.77*e,2.5-0.93*e],ba:[0.4,2.2],fl:[0.35,0],bl:[-0.35,0],lean:0.18*e,bob:0}},
  kick:p=>{const e=p<.35?p/.35:p<.6?1:1-(p-.6)/.4;return{fa:[0.3,1.8],ba:[-0.4,1.2],fl:[0.25+1.25*e,0.05+1.55*e*.95],bl:[-0.15,-0.05],lean:-0.2*e,bob:0}},
  block:()=>({fa:[1.35,2.95],ba:[1.1,2.85],fl:[0.3,0.15],bl:[-0.25,0.05],lean:-0.05,bob:2}),
  hit:()=>({fa:[-0.4,0.3],ba:[-0.7,0.1],fl:[0.15,0.1],bl:[-0.3,0],lean:-0.3,bob:0}),
  stun:t=>({fa:[0.15+0.1*Math.sin(t*6),0.2],ba:[-0.1,0.1],fl:[0.12,0.05],bl:[-0.12,0.05],lean:0.15*Math.sin(t*3),bob:2}),
  special:t=>({fa:[2.7+0.15*Math.sin(t*14),3.0],ba:[2.5,2.9],fl:[0.4,0],bl:[-0.4,0],lean:-0.08,bob:0}),
  throw:t=>{const s=Math.sin(t*22);return{fa:[1.6+1.1*(s>0?1:0),1.6+0.6*(s>0?1:0)],ba:[0.5,2.0],fl:[0.35,0],bl:[-0.3,0],lean:0.15,bob:0}},
  win:t=>({fa:[2.9,3.1],ba:[2.6+0.3*Math.sin(t*8),3.0],fl:[0.2,0],bl:[-0.2,0],lean:0,bob:Math.abs(Math.sin(t*8))*6}),
};
function drawFighter(c,F,x,y,d,pose,face,t,opt={}){const L=F.look,s=F.h*(opt.scale||1);const stout=L.build==='stout';
  c.save();c.translate(x,y);if(opt.rot){c.rotate(opt.rot)}c.scale(s,s);
  const bob=pose.bob||0;const hipY=-76+bob*0.5,hipX=0;const lean=pose.lean||0;
  const legW=stout?15:13,armW=stout?12:10.5;const pantsCol=L.pants;
  // gölge çizimini dışarı bırak
  // arka bacak & kol
  const shX=hipX+Math.sin(lean)*58*d,shY=hipY-Math.cos(lean)*58;
  limb(c,hipX-4*d,hipY,pose.bl[0],38,pose.bl[1]-pose.bl[0]*0+pose.bl[0],38,legW,shade(pantsCol===L.skin?L.skin:pantsCol,0.82),d,8,L.shoes?shade(L.shoes,.8):'#3a2a20');
  limb(c,shX-8*d,shY+6,pose.ba[0],29,pose.ba[1],27,armW,shade(L.jacket||L.shirt,0.8),d,6.5,shade(L.skin,.9));
  // gövde
  const tw=stout?60:48;c.save();c.translate(hipX,hipY);c.rotate(lean*d);
  if(L.dress){c.fillStyle=L.dress;c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.moveTo(-tw/2+2,-30);c.lineTo(tw/2-2,-30);c.lineTo(tw/2+9,34);c.lineTo(-tw/2-9,34);c.closePath();c.fill();c.stroke()}
  c.fillStyle=L.shirt;c.strokeStyle=INK;c.lineWidth=3;rrect(c,-tw/2,-62,tw,L.dress?34:68,14);c.fill();
  if(L.stripes){c.save();c.clip();c.strokeStyle=L.stripes;c.lineWidth=4;for(let yy=-54;yy<10;yy+=11){c.beginPath();c.moveTo(-tw,yy);c.lineTo(tw,yy);c.stroke()}c.restore();rrect(c,-tw/2,-62,tw,68,14)}
  c.stroke();
  if(L.jacket){c.fillStyle=L.jacket;rrect(c,-tw/2,-62,tw*0.36,68,12);c.fill();c.stroke();rrect(c,tw/2-tw*0.36,-62,tw*0.36,68,12);c.fill();c.stroke()}
  if(L.apron){c.fillStyle=L.apron;rrect(c,-tw/2+8,-34,tw-16,62,8);c.fill();c.stroke()}
  if(GQ==='hi'){c.save();rrect(c,-tw/2+1.5,-60.5,tw-3,(L.dress?34:68)-3,13);c.clip();const kg=c.createLinearGradient(-tw/2*d,-62,tw/2*d,6);kg.addColorStop(0,'rgba(255,255,255,.22)');kg.addColorStop(.45,'rgba(255,255,255,0)');kg.addColorStop(1,'rgba(20,10,0,.2)');c.fillStyle=kg;c.fillRect(-tw,-64,tw*2,80);
    c.globalAlpha=.07;c.strokeStyle='#000';c.lineWidth=1;for(let k=-tw;k<tw;k+=5){c.beginPath();c.moveTo(k,-62);c.lineTo(k+18,6);c.stroke()}c.restore()}
  if(!L.dress){c.fillStyle=pantsCol;rrect(c,-tw/2+2,-8,tw-4,14,6);c.fill();c.stroke()}
  c.restore();
  // ön bacak
  limb(c,hipX+5*d,hipY,pose.fl[0],38,pose.fl[1],38,legW,pantsCol===L.skin?L.skin:pantsCol,d,8,L.shoes||'#3a2a20');
  // kafa
  const hx=shX+Math.sin(lean)*30*d,hy=shY-30;drawHead(c,L,hx,hy,d,face,t,stout);
  // ön kol
  const hand=limb(c,shX+6*d,shY+6,pose.fa[0],29,pose.fa[1],27,armW,L.jacket||L.shirt,d,6.5,L.skin);
  c.restore();
  return{hx:x+hand[0]*s,hy:y+hand[1]*s,headX:x+hx*s,headY:y+hy*s}}
function drawHead(c,L,x,y,d,face,t,stout){const r=stout?27:25;c.save();c.translate(x,y);c.lineWidth=3;c.strokeStyle=INK;
  // arka saç
  if(L.hair==='long'){c.fillStyle=L.hairCol;rrect(c,-r*0.95-d*4,-r*0.6,r*1.9,r*2.05,r*0.7);c.fill();c.stroke()}
  if(L.hair==='bun'){c.fillStyle=L.hairCol;c.beginPath();c.arc(-d*r*0.75,-r*0.75,r*0.48,0,7);c.fill();c.stroke()}
  if(L.scarf){c.fillStyle=L.scarf;c.beginPath();c.arc(-d*2,1,r*1.16,0,7);c.fill();c.stroke();
    c.fillStyle=L.scarf2;for(let i=0;i<7;i++){const a=-2.6+i*0.55;c.beginPath();c.arc(-d*2+Math.cos(a)*r*0.92,1+Math.sin(a)*r*0.92,3.4,0,7);c.fill()}
    c.fillStyle=L.scarf;c.beginPath();c.moveTo(-d*8,r*0.9);c.lineTo(-d*18,r*1.55);c.lineTo(d*2,r*1.2);c.closePath();c.fill();c.stroke()}
  // yüz
  c.fillStyle=L.skin;c.beginPath();if(L.scarf)c.ellipse(d*3,3,r*0.8,r*0.88,0,0,7);else c.arc(0,0,r,0,7);c.fill();c.stroke();
  if(L.shine){c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.ellipse(-d*6,-r*0.55,8,4,-0.4*d,0,7);c.fill()}
  if(L.hair==='short'){c.fillStyle=L.hairCol;c.beginPath();c.arc(0,-2,r*1.02,Math.PI*1.05,Math.PI*1.95);c.quadraticCurveTo(0,-r*0.55,-r*0.98,-r*0.3);c.closePath();c.fill();c.stroke()}
  if(L.hair==='halfbald'){c.fillStyle=L.hairCol;c.beginPath();c.ellipse(-d*r*0.78,-2,r*0.32,r*0.5,0,0,7);c.fill();c.stroke()}
  if(L.hair==='long'||L.hair==='bun'){c.fillStyle=L.hairCol;c.beginPath();c.arc(0,-2,r*1.02,Math.PI*1.04,Math.PI*1.96);c.quadraticCurveTo(d*4,-r*0.45,-r*0.2*d,-r*0.25);c.closePath();c.fill();c.stroke()}
  if(L.hair==='part'){c.fillStyle=L.hairCol;c.beginPath();c.arc(0,-2,r*1.05,Math.PI*0.92,Math.PI*2.08);c.lineTo(r*0.9,r*0.25);c.quadraticCurveTo(d*6,-r*0.5,-r*0.9,r*0.25);c.closePath();c.fill();c.stroke()}
  // yüz ifadesi
  const ex=d*8,ey=-2;c.fillStyle=INK;c.strokeStyle=INK;c.lineWidth=2.6;
  const eye=(px)=>{if(face==='ko'){c.beginPath();c.moveTo(px-4,ey-4);c.lineTo(px+4,ey+4);c.moveTo(px+4,ey-4);c.lineTo(px-4,ey+4);c.stroke()}
    else if(face==='stun'){c.beginPath();for(let a=0;a<9;a+=0.4){const rr=a*0.55;const aa=a+t*10;c.lineTo(px+Math.cos(aa)*rr,ey+Math.sin(aa)*rr)}c.stroke()}
    else if(face==='happy'){c.beginPath();c.arc(px,ey+1,4,Math.PI*1.1,Math.PI*1.9);c.stroke()}
    else if(face==='hurt'){c.beginPath();c.moveTo(px-4,ey-3);c.lineTo(px+3,ey);c.lineTo(px-4,ey+3);c.stroke()}
    else{c.beginPath();c.arc(px,ey,3.4,0,7);c.fill()}};
  eye(ex-d*6);eye(ex+d*7);
  if(L.sunglasses){c.fillStyle='#1d1622';c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.ellipse(ex-d*6,ey,7.5,5.5,0,0,7);c.ellipse(ex+d*8,ey,7.5,5.5,0,0,7);c.fill();c.beginPath();c.moveTo(ex-d*0.5,ey-1);c.lineTo(ex+d*2,ey-1);c.stroke();c.fillStyle='rgba(255,255,255,.5)';c.beginPath();c.arc(ex-d*8,ey-2,1.8,0,7);c.arc(ex+d*6,ey-2,1.8,0,7);c.fill()}
  if(L.glasses){c.lineWidth=2;c.beginPath();c.arc(ex-d*6,ey,7,0,7);c.moveTo(ex+d*14,ey);c.arc(ex+d*7,ey,7,0,7);c.stroke()}
  if(face==='angry'||face==='special'){c.lineWidth=3;c.beginPath();c.moveTo(ex-d*12,ey-11);c.lineTo(ex-d*2,ey-7);c.moveTo(ex+d*2,ey-7);c.lineTo(ex+d*12,ey-11);c.stroke()}
  if(L.beard){c.fillStyle=L.beard;c.strokeStyle=INK;c.lineWidth=2.5;c.beginPath();c.moveTo(-r*0.85,0);c.quadraticCurveTo(-r*0.6,r*1.05,d*4,r*1.12);c.quadraticCurveTo(r*0.75,r*0.95,r*0.92,r*0.05);c.quadraticCurveTo(d*4,r*0.45,-r*0.85,0);c.fill();c.stroke()}
  if(L.moustache){c.fillStyle=L.moustache;c.beginPath();c.ellipse(ex+d*2,ey+11,11,4.5,0,0,7);c.fill()}
  c.lineWidth=2.6;c.beginPath();
  if(face==='happy'||face==='win'){c.arc(ex+d*1,ey+11,7,0.15,Math.PI-0.15)}
  else if(face==='special'||face==='angry'){c.ellipse(ex+d*1,ey+15,5,face==='special'?6:2,0,0,7);c.fillStyle='#8a2a2a';c.fill()}
  else if(face==='hurt'||face==='ko'){c.ellipse(ex+d*1,ey+15,4,5,0,0,7)}
  else{c.moveTo(ex-d*4,ey+14);c.quadraticCurveTo(ex+d*1,ey+17,ex+d*6,ey+13)}
  c.stroke();
  // yanak
  c.fillStyle='rgba(240,110,100,.35)';c.beginPath();c.arc(ex+d*14,ey+8,4.5,0,7);c.fill();
  if(L.earrings){c.fillStyle='#f2c23a';c.strokeStyle=INK;c.lineWidth=1.5;c.beginPath();c.arc(-d*r*0.55,r*0.55,3.2,0,7);c.fill();c.stroke()}
  c.restore()}

/* ---------------- sahne ---------------- */
const bg=document.createElement('canvas');bg.width=W;bg.height=H;
(function paintBG(){const c=bg.getContext('2d');const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#f4c98a');g.addColorStop(0.45,'#e8b27a');g.addColorStop(1,'#c58a5a');c.fillStyle=g;c.fillRect(0,300,W,H-300);
  c.lineWidth=3;c.strokeStyle=INK;
  const mtn=[[-40,300,200,90],[150,300,390,60],[340,300,560,110],[560,300,780,70],[740,300,1000,100]];
  for(const[x0,y0,x1,top]of mtn){c.fillStyle='#8a6a4e';c.beginPath();c.moveTo(x0,y0);c.lineTo((x0+x1)/2,top);c.lineTo(x1,y0);c.closePath();c.fill();c.stroke()}
  c.fillStyle='#7fae5f';c.beginPath();c.moveTo(0,330);c.quadraticCurveTo(240,250,480,310);c.quadraticCurveTo(720,260,960,320);c.lineTo(960,400);c.lineTo(0,400);c.closePath();c.fill();c.stroke();
  // fındık ağaçları
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let row=0;row<3;row++)for(let i=0;i<14;i++){const x=i*74+(row%2)*37+rnd()*16-8,y=318+row*30,r=30+rnd()*10+row*3;
    c.fillStyle='#5a3a24';c.fillRect(x-3,y,6,28);c.strokeRect(x-3,y,6,28);
    c.fillStyle=['#4e8a36','#3f7f2e','#5a9a3e'][(i+row)%3];c.beginPath();c.arc(x,y,r,0,7);c.fill();c.stroke();
    c.fillStyle='rgba(255,255,255,.12)';c.beginPath();c.arc(x-r*0.3,y-r*0.35,r*0.4,0,7);c.fill();
    if(rnd()<0.5){c.fillStyle='#b07840';for(let k=0;k<3;k++){c.beginPath();c.arc(x+(rnd()-0.5)*r,y+(rnd()-0.3)*r*0.6,3,0,7);c.fill()}}}
  // zemin
  c.fillStyle='#5f8f3a';c.fillRect(0,410,W,H-410);c.beginPath();c.moveTo(0,410);c.lineTo(W,410);c.stroke();
  c.fillStyle='#b5753e';c.beginPath();c.moveTo(70,440);c.lineTo(890,440);c.lineTo(940,520);c.lineTo(20,520);c.closePath();c.fill();c.stroke();
  c.fillStyle='rgba(0,0,0,.08)';for(let i=0;i<120;i++){c.fillRect(60+rnd()*840,446+rnd()*70,10,2)}
  // tabela
  c.fillStyle='#5a3a24';c.fillRect(38,370,7,60);c.fillRect(118,370,7,60);c.strokeRect(38,370,7,60);c.strokeRect(118,370,7,60);
  c.fillStyle='#3f7a3a';c.save();c.translate(82,372);c.rotate(-0.06);rrect(c,-52,-18,104,32,5);c.fill();c.stroke();c.fillStyle='#f6e6c8';c.font='700 15px Fredoka,Outfit';c.textAlign='center';c.fillText('ÖTEKAVLİ',0,4);c.restore();
  // çit
  c.fillStyle='#8a5a34';for(let i=0;i<8;i++){const x=650+i*36;c.fillRect(x,384,6,40);c.strokeRect(x,384,6,40)}c.fillRect(646,392,290,6);c.strokeRect(646,392,290,6);c.fillRect(646,408,290,6);c.strokeRect(646,408,290,6);
})();

/* ---------------- ses ---------------- */
let AC=null,muted=localStorage.getItem('dv_mute')==='1';
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function tone(f,dur,type='square',vol=0.12,slide=0){const a=ac();if(!a||muted)return;const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,a.currentTime);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),a.currentTime+dur);g.gain.setValueAtTime(vol,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+dur);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+dur)}
function noise(dur,vol=0.2,freq=900,q=1){const a=ac();if(!a||muted)return;const n=Math.floor(a.sampleRate*dur),b=a.createBuffer(1,n,a.sampleRate),dd=b.getChannelData(0);for(let i=0;i<n;i++)dd[i]=(Math.random()*2-1)*(1-i/n);const s=a.createBufferSource();s.buffer=b;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;const g=a.createGain();g.gain.value=vol;s.connect(f);f.connect(g);g.connect(a.destination);s.start()}
const VB={},VL={},VHAS=new Set(["moci_sp","mavi_sp","nazan_sp","bade_sp", "bahattin_sp", "cooz", "eniste_sp", "hanife_q", "hanife_sp", "leyla_q", "leyla_sp", "maksar_q", "maksar_sp", "melo_q", "melo_sp", "merve_q", "merve_sp", "muco_sp", "necla_q", "necla_sp", "win"]);
function loadVoice(n){if(!VHAS.has(n))return Promise.resolve(null);if(VL[n])return VL[n];const a=ac();if(!a)return Promise.resolve(null);VL[n]=fetch(SESDIR+n+'.mp3?v=1').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(buf=>new Promise((res,rej)=>a.decodeAudioData(buf,res,rej))).then(b=>VB[n]=b).catch(()=>null);return VL[n]}
function voice(n){const a=ac();if(!a||muted)return;const play=b=>{if(!b)return;const src=a.createBufferSource(),g=a.createGain();g.gain.value=1.4;src.buffer=b;src.connect(g);g.connect(a.destination);src.start()};if(VB[n])play(VB[n]);else loadVoice(n).then(play)}
function preloadVoices(ids){if(ids.includes('merve')){loadVoice('moci_sp');loadVoice('mavi_sp')}for(const id of ids){loadVoice(id+'_sp');loadVoice(id+'_q')}loadVoice('win')}
const SFX={meow:()=>{const a=ac();if(!a||muted)return;const o=a.createOscillator(),g=a.createGain();o.type='triangle';const t=a.currentTime;o.frequency.setValueAtTime(520,t);o.frequency.linearRampToValueAtTime(900,t+0.12);o.frequency.linearRampToValueAtTime(420,t+0.42);g.gain.setValueAtTime(0.001,t);g.gain.linearRampToValueAtTime(0.12,t+0.05);g.gain.exponentialRampToValueAtTime(0.001,t+0.45);o.connect(g);g.connect(a.destination);o.start();o.stop(t+0.46)},
  splat:()=>{noise(0.18,0.35,300,0.6);tone(90,0.15,'sine',0.12,-40)},gulp:()=>{tone(180,0.18,'sine',0.2,-120);noise(0.1,0.15,500,1)},hit:()=>{noise(0.12,0.35,700,0.8);tone(140,0.12,'square',0.08,-60)},kick:()=>{noise(0.16,0.4,420,0.7);tone(100,0.15,'square',0.1,-40)},block:()=>{tone(900,0.05,'triangle',0.08);noise(0.05,0.15,2500,2)},
  whoosh:()=>noise(0.1,0.08,1800,0.6),jump:()=>tone(300,0.12,'triangle',0.06,200),tak:()=>{tone(1200,0.04,'square',0.06);noise(0.04,0.12,3000,3)},
  special:()=>{[392,523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,0.18,'square',0.07),i*80))},ko:()=>{tone(220,0.5,'sawtooth',0.1,-150);noise(0.4,0.3,300,0.5)},
  fart:()=>{const a=ac();if(!a||muted)return;const o=a.createOscillator(),g=a.createGain(),lfo=a.createOscillator(),lg=a.createGain();o.type='sawtooth';o.frequency.value=70;lfo.frequency.value=28;lg.gain.value=30;lfo.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(0.18,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+1.1);o.connect(g);g.connect(a.destination);o.start();lfo.start();o.stop(a.currentTime+1.1);lfo.stop(a.currentTime+1.1)},
  scream:()=>tone(900,0.2,'sawtooth',0.07,500),stomp:()=>{tone(60,0.7,'sine',0.35,-30);noise(0.6,0.45,150,0.5)},bell:()=>{tone(880,0.3,'triangle',0.1);setTimeout(()=>tone(1320,0.4,'triangle',0.08),120)}};
function setMuted(m){muted=m;localStorage.setItem('dv_mute',m?'1':'0')}

/* ---------------- giriş ---------------- */
const keysDown=new Set();const touch={};
const KEYMAP=[{left:'KeyA',right:'KeyD',up:'KeyW',block:'KeyS',punch:'KeyF',kick:'KeyG',special:'KeyR'},{left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',block:'ArrowDown',punch:'KeyK',kick:'KeyL',special:'KeyO'}];
addEventListener('keydown',e=>{if(e.repeat)return;keysDown.add(e.code);if(game&&game.running&&/Arrow|Space/.test(e.code))e.preventDefault();if((e.code==='Escape'||e.code==='KeyP')&&window.onPauseKey)window.onPauseKey()});
addEventListener('keyup',e=>keysDown.delete(e.code));
['pointerdown','touchend','keydown'].forEach(ev=>addEventListener(ev,()=>{const a=ac();if(a&&!a.__u){a.__u=1;const b=a.createBuffer(1,1,22050),sN=a.createBufferSource();sN.buffer=b;sN.connect(a.destination);sN.start(0)}},{passive:true}));
addEventListener('blur',()=>{keysDown.clear();for(const k in touch)touch[k]=false});
(function(){const J=$('#joy'),K=$('#jk');let id=null,ox=0,oy=0;
  const setK=(dx,dy)=>{const r=J.clientWidth*0.32;const m=Math.hypot(dx,dy)||1;const k=Math.min(1,r/m);K.style.transform=`translate(${dx*k}px,${dy*k}px)`;
    const t=J.clientWidth*0.12;touch.left=dx<-t;touch.right=dx>t;touch.up=dy<-t*1.6;touch.block=dy>t*1.6&&Math.abs(dx)<t*1.4};
  J.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;try{J.setPointerCapture(id)}catch(_){}const r=J.getBoundingClientRect();ox=r.left+r.width/2;oy=r.top+r.height/2;setK(e.clientX-ox,e.clientY-oy)});
  J.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;e.preventDefault();setK(e.clientX-ox,e.clientY-oy)});
  const end=e=>{if(e.pointerId!==id)return;id=null;K.style.transform='';touch.left=touch.right=touch.up=touch.block=false};
  J.addEventListener('pointerup',end);J.addEventListener('pointercancel',end)})();
document.querySelectorAll('#pad .b').forEach(b=>{const k=b.dataset.k;const on=e=>{e.preventDefault();touch[k]=true;b.classList.add('dn');ac()};const off=e=>{touch[k]=false;b.classList.remove('dn')};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)});
const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart'in window;

function humanInput(pi){const m=KEYMAP[pi],o={};for(const k in m)o[k]=keysDown.has(m[k]);if(pi===0&&(!game||!game.twoP||true))for(const k in touch)o[k]=o[k]||!!touch[k];return o}

/* ---------------- dövüşçü ---------------- */
class Fighter{
  constructor(id,slot,team,x0,label){this.id=id;this.C=CH[id];this.slot=slot;this.team=team;this.x0=x0;this.label=label||CH[id].name;this.inp=null;this.reset()}
  reset(){const C=this.C;this.x=this.x0;this.y=GROUND;this.vx=0;this.vy=0;this.d=this.x0<W/2?1:-1;this.hp=C.hp;this.maxHp=C.hp;this.meter=0;this.spUsed=false;
    this.st='idle';this.t=0;this.T=0;this.did=false;this.prev={};this.flash=0;this.face='normal';this.stunT=0;this.aiT=0;this.ai={};this.lying=false;this.phone=false;this.hideT=0;this.eaten=0;this.poopT=0;this.slowT=0;this.cloth=0}
  get grounded(){return this.y>=GROUND-0.5}
  get alive(){return this.st!=='ko'}
  set(st){if(this.st!==st){this.st=st;this.t=0;this.did=false}}
  busy(){return['punch','kick','hit','stun','special','ko','win','throw'].includes(this.st)}
  gain(v){if(this.spUsed)return;this.meter=Math.min(100,this.meter+v)}
}
const ATK={punch:{dur:0.3,a0:0.1,a1:0.2,reach:58,dmg:5,kb:180,hy:-128,stun:0.26},kick:{dur:0.44,a0:0.14,a1:0.26,reach:80,dmg:8,kb:300,hy:-70,stun:0.34}};

/* ---------------- olaylar (çevrim içi oyunda diğer cihazlara da gider) ---------------- */
function playSnd(n,a){if(n==='voice')voice(a[0]);else if(n==='tone')tone(...a);else if(n==='noise')noise(...a);else if(n==='snore')snoreSnd();else if(SFX[n])SFX[n]()}
function snd(n,...a){playSnd(n,a);if(game&&game.net)game.evq.push(['s',n,a])}
function sndLater(ms,n,...a){setTimeout(()=>{if(game&&!game.over)snd(n,...a)},ms)}
function addPart(p){game.parts.push(p);if(game.net)game.evq.push(['q',p])}

/* ---------------- maç ---------------- */
let game=null,last=0;
/* slots: [{id, label, team, ctl:'p0'|'p1'|'ai'|'net', pid}] ; mode: '1v1' | '2v2' | 'ffa' | '3v3' | 'ffa6' */
const TAKIM=m=>m==='2v2'||m==='3v3';
function startPositions(n,mode){if(n<=2)return[300,660];if(n>4)return(mode==='3v3'?[120,235,350,610,725,840]:[110,258,406,554,702,850]).slice(0,n);if(mode==='2v2')return[200,330,630,760];return[170,390,570,790]}
function newMatch(slots,opt={}){const pos=startPositions(slots.length,opt.mode);
  const f=slots.map((s,i)=>{const F=new Fighter(s.id,i,s.team,pos[i],s.label);F.ctl=s.ctl;F.pid=s.pid;return F});
  const teams=[...new Set(f.map(x=>x.team))];
  game={f,mode:opt.mode||'1v1',teams,round:1,wins:{},time:60,phase:'intro',pt:0,fx:[],parts:[],banner:null,shake:0,freeze:0,running:true,paused:false,slow:0,
    diff:opt.diff==null?1:opt.diff,net:!!opt.net,evq:[],onEnd:opt.onEnd||null,me:opt.me==null?0:opt.me,over:false,remote:{}};
  teams.forEach(t=>game.wins[t]=0);
  preloadVoices(slots.map(s=>s.id));startRound();return game}
function startRound(){const g=game;g.f.forEach(f=>f.reset());g.time=60;g.phase='intro';g.pt=0;g.fx=[];g.parts=[];banner(`${g.round}. RAUNT`,g.round===3?'Son raunt!':'',1.6);sndLater(200,'bell')}
function banner(t,s,life=1.4,col){game.banner={t,s,life,col}}
function enemies(f){return game.f.filter(o=>o.team!==f.team&&o.alive)}
function target(f){let best=null,bd=1e9;for(const o of enemies(f)){const d=Math.abs(o.x-f.x)+(o.y<GROUND-1?40:0);if(d<bd){bd=d;best=o}}return best}
function teamName(t){const fs=game.f.filter(f=>f.team===t);if(TAKIM(game.mode))return fs.map(f=>f.label).join(' & ');return fs[0]?fs[0].label:'?'}
function damage(target,src,dmg,kb,stun,opts={}){const g=game;if(!target.alive||g.phase!=='fight')return 0;
  let blocked=target.st==='block'&&target.grounded&&!opts.unblockable&&Math.sign(src.x-target.x)===target.d;
  if(opts.special&&target.st==='block')blocked=true;
  let real=blocked?(opts.special?dmg*0.45:dmg*0.15):dmg;real=Math.round(real*10)/10;
  target.hp=Math.max(0,target.hp-real);
  src.gain(real*(opts.special?0:0.9));target.gain(real*(opts.special?0.5:blocked?0.9:1.3));
  const dir=Math.sign(target.x-src.x)||src.d;
  if(blocked){target.vx=dir*kb*0.4;snd('block');spark(target.x-dir*20,target.y-110*target.C.h,'#bfe6ff',6)}
  else{target.vx=dir*kb;if(opts.launch&&target.grounded)target.vy=-opts.launch;
    if(stun>0){target.set(opts.dizzy?'stun':'hit');target.stunT=stun}target.flash=0.12;spark(target.x-dir*18,target.y-(opts.low?60:115)*target.C.h,'#fff2a0',10);
    if(opts.sfx){if(opts.sfx!=='none')snd(opts.sfx)}else snd(kb>250?'kick':'hit');g.shake=Math.max(g.shake,opts.special?10:4);g.freeze=Math.max(g.freeze,opts.special?0.03:0.05)}
  if(target.hp<=0)ko(target,src);
  return real}
function spark(x,y,col,n){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=120+Math.random()*260;game.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,life:0.35+Math.random()*0.25,col,r:3+Math.random()*3,g:600})}if(game.net)game.evq.push(['p',x,y,col,n])}
function ko(loser,winner){const g=game;if(g.phase!=='fight')return;loser.set('ko');loser.lying=false;loser.phone=false;loser.hideT=0;loser.eaten=0;loser.vy=-380;loser.vx=Math.sign(loser.x-winner.x)*260;snd('ko');
  const alive=new Set(g.f.filter(f=>f.alive).map(f=>f.team));
  if(alive.size<=1){const wt=alive.size?[...alive][0]:winner.team;g.phase='ko';g.pt=0;g.slow=1.2;g.wins[wt]++;g.roundWinner=wt;g.drawRound=false;banner('NAKAVT!',g.f.length>2?`${teamName(wt)} raundu aldı`:'',2.2,'#ff6a4a')}
  else floatTxt(loser.x,loser.y-220*loser.C.h,'ELENDİ!','#ff8a6a')}
function timeUp(){const g=game;g.phase='ko';g.pt=0;const sc={};for(const t of g.teams){const fs=g.f.filter(f=>f.team===t);sc[t]=fs.reduce((a,f)=>a+f.hp/f.maxHp,0)/fs.length}
  const best=Math.max(...Object.values(sc));const top=g.teams.filter(t=>sc[t]>best-0.005);
  if(top.length>1){banner('SÜRE BİTTİ','Berabere!',2.2);g.drawRound=true;g.roundWinner=null}
  else{const wt=top[0];g.wins[wt]++;g.roundWinner=wt;g.drawRound=false;banner('SÜRE BİTTİ',`${teamName(wt)} önde!`,2.2);g.f.forEach(f=>{if(f.team!==wt&&f.alive)f.set('hit')})}}

/* özel saldırılar */
function doSpecial(f){const g=game,o=target(f)||f;f.spUsed=true;f.meter=0;f.set('special');f.T=0;snd('bell');g.freeze=0.7;g.shake=6;
  banner(f.C.sp.name,f.C.name,1.5,f.C.col);g.fx.push({k:'flashName',f,life:0.6});
  const key=f.C.sp.key;
  if(key==='nuts'){g.fx.push({k:'nuts',f,o,t:0,n:0,life:1.6})}
  else if(key==='shake'){g.fx.push({k:'tree',f,o,x:Math.max(110,Math.min(850,o.x)),t:0,life:2.3,drops:0})}
  else if(key==='family'){g.fx.push({k:'family',f,o,t:0,life:3.2,kids:[]})}
  else if(key==='food'){g.fx.push({k:'food',f,o,t:0,life:2.6,x:f.x+f.d*40,hit:false})}
  else if(key==='stomp'){g.fx.push({k:'stomp',f,o,t:0,life:2.0,hit:false})}
  else if(key==='fart'){g.fx.push({k:'fart',f,o,t:0,life:2.6,x:f.x,hit:false});sndLater(900,'fart')}
  else if(key==='snore'){g.fx.push({k:'snore',f,o,t:0,life:3.4,waves:[],n:0})}
  else if(key==='teen'){g.fx.push({k:'teen',f,o,t:0,life:3.0,n:0,cards:[]})}
  else if(key==='butik'){g.fx.push({k:'butik',f,t:0,life:3.4,n:0,d:f.d});sndLater(0,'tone',660,0.12,'triangle',0.08);sndLater(140,'tone',880,0.16,'triangle',0.08)}
  else if(key==='miyav'){g.fx.push({k:'miyav',f,o,t:0,life:4.8,d:f.d});sndLater(0,'meow');sndLater(380,'meow')}
  else if(key==='terlik'){g.fx.push({k:'terlik',f,o,t:0,life:3.2,kx:f.x+f.d*48,d:f.d})}
  else if(key==='sevda'){g.fx.push({k:'sevda',f,o,t:0,life:3.4,x:f.d>0?-120:W+120,d:f.d,hit:false});sndLater(1900,'voice',f.id+'_q')}
  if(key!=='miyav'&&key!=='butik')snd('voice',f.id+'_sp')}
const KIDCOL=[['#ffcf4a','#3a2518'],['#ff7a8a','#5a3a20'],['#6fd08a','#2a1d16'],['#7cc4ff','#a8743f'],['#b07aff','#3a2518'],['#6a8ab0','#8a8480']];
function updFx(dt){const g=game;for(const e of g.fx){e.life-=dt;e.t=(e.t||0)+dt;const f=e.f,o=e.o;
  if(e.k==='nuts'){if(e.t>0.45&&e.n<10&&e.t>0.45+e.n*0.09){e.n++;f.set('throw');const sx=f.x+f.d*30,sy=f.y-150*f.C.h;const tx=o.x+(Math.random()-0.5)*30,ty=o.y-130*o.C.h;const T=0.42;
      g.fx.push({k:'nut',x:sx,y:sy,vx:(tx-sx)/T,vy:(ty-sy)/T-0.5*900*T,g:900,life:1.2,owner:f,target:o,dmg:3.3,spin:Math.random()*6})}
    if(e.t>1.5&&f.st==='throw')f.set('idle')}
  else if(e.k==='nut'){e.vy+=e.g*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.spin+=dt*14;const T=e.target;
    if(!e.hit&&Math.abs(e.x-T.x)<30*T.C.h&&e.y>T.y-190*T.C.h&&e.y<T.y-20){e.hit=true;e.life=0;damage(T,e.owner,e.dmg,70,0.22,{special:true,sfx:'tak'});floatTxt(e.x,e.y-10,'TAK!','#ffe066')}
    if(e.y>GROUND+10){e.life=0}}
  else if(e.k==='tree'){if(e.t<0.4)f.set('special');if(e.t>0.4)e.x+=Math.sign(o.x-e.x)*Math.min(Math.abs(o.x-e.x),150*dt);if(e.t>0.5&&e.t<2.0&&e.t>0.5+e.drops*0.11){e.drops++;g.fx.push({k:'nut',x:e.x+(Math.random()-0.5)*110,y:150,vx:0,vy:60,g:1300,life:1.4,owner:f,target:o,dmg:3,spin:Math.random()*6})}
    if(e.t>2.05&&f.st==='special')f.set('idle')}
  else if(e.k==='family'){if(e.t<0.6&&f.st!=='special')f.set('special');if(e.t>0.6&&f.st==='special')f.set('idle');
    const n=Math.floor((e.t-0.4)/0.22);while(e.kids.length<6&&e.kids.length<=n&&e.t>0.4){const i=e.kids.length;const adult=i===5;e.kids.push({x:f.d>0?-60:W+60,d:f.d,h:adult?1.0:0.62,adult,i,hit:false,ph:Math.random()*6,look:adult?{skin:'#d9a47a',hair:'short',hairCol:'#8a8480',moustache:'#4a4038',shirt:'#6a8ab0',pants:'#3b3f52'}:{skin:i%2?'#f0c8a0':'#e3b48e',hair:i%2?'part':'long',hairCol:KIDCOL[i][1],shirt:KIDCOL[i][0],pants:'#3f6fb5'}})}
    for(const k of e.kids){k.x+=k.d*560*dt;k.ph+=dt*12;k.hits=k.hits||{};for(const en of enemies(f)){if(!k.hits[en.slot]&&Math.abs(k.x-en.x)<36){k.hits[en.slot]=1;damage(en,f,k.adult?8:5,k.adult?320:90,0.3,{special:true,low:true});floatTxt(en.x,en.y-200*en.C.h,k.adult?'KOCA!':'HOP!','#ffd34d')}}}}
  else if(e.k==='food'){if(e.t<0.5){f.set('special')}else if(f.st==='special')f.set('idle');
    if(e.t>0.5&&!e.hit){e.x+=f.d*380*dt;if(Math.random()<0.5)addPart({x:e.x,y:GROUND-110-Math.random()*40,vx:(Math.random()-0.5)*30,vy:-40-Math.random()*40,life:0.9,col:'rgba(255,230,190,.65)',r:8+Math.random()*8,g:-20,smoke:true});
      if(Math.abs(e.x-o.x)<50){e.hit=true;damage(o,f,12,40,2.2,{special:true,unblockable:true,dizzy:true});o.face='stun';floatTxt(o.x,o.y-210*o.C.h,'Mmmm… sarma!','#fff2c0');for(let i=0;i<6;i++)addPart({x:o.x+(Math.random()-0.5)*50,y:o.y-200*o.C.h,vx:(Math.random()-0.5)*60,vy:-70,life:1.4,col:'#ff6a8a',r:6,g:-10,heart:true})}
      if(e.x<-40||e.x>W+40)e.hit=true}}
  else if(e.k==='stomp'){if(e.t<0.35){f.set('special');if(f.grounded&&e.t<0.1)f.vy=-520}
    if(!e.landed&&e.t>0.35&&f.grounded){e.landed=true;e.lt=e.t;snd('stomp');g.shake=18;e.wx=f.x;f.set('idle');floatTxt(f.x,GROUND-260,'GÜM!','#ff8a5a')}
    if(e.landed){const r=(e.t-e.lt)*620;e.r=r;e.hits=e.hits||{};for(const en of enemies(f)){if(!e.hits[en.slot]&&Math.abs(en.x-e.wx)<r+20&&Math.abs(en.x-e.wx)>r-80){e.hits[en.slot]=1;if(en.grounded)damage(en,f,26,420,0.8,{special:true,unblockable:true,launch:520,low:true});else floatTxt(en.x,en.y-200,'Kaçtı!','#bfe6ff')}}}}
  else if(e.k==='fart'){if(e.t<0.6)f.set('special');else if(f.st==='special')f.set('idle');
    if(e.t>0.5){if(!e.cx){e.cx=f.x-f.d*20;}e.cx+=Math.sign(o.x-e.cx)*Math.min(Math.abs(o.x-e.cx),260*dt);e.r=Math.min(150,(e.t-0.5)*260);
      e.hits=e.hits||{};for(const en of enemies(f)){if(!e.hits[en.slot]&&Math.abs(en.x-e.cx)<e.r*0.8){e.hits[en.slot]=1;damage(en,f,18,60,2.4,{special:true,unblockable:true,dizzy:true,sfx:'none'});en.face='stun';floatTxt(en.x,en.y-210*en.C.h,'Pöff!','#9ee06a')}}}}
  else if(e.k==='snore'){f.set('special');f.lying=e.t<2.9;if(e.t>2.9){f.lying=false;f.set('idle')}
    if(e.t>0.5&&e.n<4&&e.t>0.5+e.n*0.55){e.n++;e.waves.push({x:f.x+f.d*50,r:10,hit:false,last:e.n===4});snd('snore')}
    for(const w of e.waves){w.x+=f.d*360*dt;w.r+=40*dt;w.hits=w.hits||{};for(const en of enemies(f)){if(!w.hits[en.slot]&&Math.abs(w.x-en.x)<40){w.hits[en.slot]=1;if(w.last){damage(en,f,8,420,0.5,{special:true,unblockable:true,launch:300});floatTxt(en.x,en.y-200*en.C.h,'PÖFF!','#9ee06a')}else{damage(en,f,6,160,0.25,{special:true,unblockable:true});floatTxt(en.x,en.y-200*en.C.h,'HRRR!','#e6eef8')}}}}}
  else if(e.k==='teen'){if(e.t<2.4){f.set('special');f.phone=true}else{f.phone=false;if(f.st==='special')f.set('idle')}
    if(e.t>0.5&&e.n<4&&e.t>0.5+e.n*0.42){e.n++;g.fx.push({k:'camflash',life:0.18});snd('tone',1800,0.05,'square',0.05);snd('noise',0.08,0.15,4000,1);
      e.cards.push({x:f.x+f.d*40,y:f.y-170*f.C.h,vx:f.d*520,rot:0,hit:false,i:e.n})}
    for(const c of e.cards){if(c.hit)continue;c.x+=c.vx*dt;c.rot+=dt*8;if(Math.abs(c.x-o.x)<40){c.hit=true;damage(o,f,c.i===4?8:5,c.i===4?300:100,c.i===4?1.4:0.25,{special:true,dizzy:c.i===4,sfx:'scream'});floatTxt(o.x,o.y-210*o.C.h,c.i===4?'AAAAA!':'Iyy!','#e6b0ff')}}}
  else if(e.k==='butik'){if(e.t<0.6)f.set('special');else if(e.t<2.5){if(f.st!=='throw'&&f.st!=='special')f.set('throw')}else if(f.st==='throw'||f.st==='special')f.set('idle');
    const ens=enemies(f);if(e.t>0.6&&e.n<10&&e.t>0.6+e.n*0.18&&ens.length){const T=ens[e.n%ens.length];e.n++;const sx=f.x+f.d*26,sy=f.y-160*f.C.h,tx=T.x+(Math.random()-0.5)*20,ty=T.y-150*T.C.h,TT=0.5;
      g.fx.push({k:'cloth',x:sx,y:sy,vx:(tx-sx)/TT,vy:(ty-sy)/TT-0.5*900*TT,g:900,life:1.3,owner:f,target:T,spin:Math.random()*6,kind:e.n%6,col:CLOTHCOL[e.n%CLOTHCOL.length]});snd('whoosh')}}
  else if(e.k==='cloth'){e.vy+=e.g*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.spin+=dt*9;const T=e.target;if(!e.hit&&T.alive&&Math.abs(e.x-T.x)<36*T.C.h&&e.y>T.y-215*T.C.h&&e.y<T.y-10){e.hit=true;e.life=0;damage(T,e.owner,3,60,0.15,{special:true,sfx:'tak'});T.cloth=Math.min(7,(T.cloth||0)+1);T.slowT=6;if(Math.random()<0.45)floatTxt(T.x,T.y-220*T.C.h,['Yeni sezon!','%50 indirim!','Dene bunu!','Tam beden!'][Math.random()*4|0],'#d9a8ff')}if(e.y>GROUND+10)e.life=0}
  else if(e.k==='miyav'){const d=e.d;if(e.t<0.8)f.set('special');else if(f.st==='special')f.set('idle');
    if(!e.mo){e.mo={x:f.x-d*90,ph:0,st:'run'};e.ma={x:(d>0?-80:W+80),ph:0,st:'wait'}}
    const T=o&&o.alive?o:null;const mo=e.mo,ma=e.ma;
    // Moçi: koş, arkanı dön, kuyruk kalk, ishal
    if(e.t>0.3&&mo.st==='run'){const tx=T?T.x-d*95:f.x+d*200;mo.x+=Math.sign(tx-mo.x)*Math.min(Math.abs(tx-mo.x),430*dt);mo.ph+=dt*16;if(Math.abs(tx-mo.x)<4){mo.st='tail';mo.t0=e.t;snd('voice','moci_sp')}}
    if(mo.st==='tail'&&e.t-mo.t0>0.45&&!e.poop){e.poop=1;g.fx.push({k:'poop',x:mo.x-d*14,y:GROUND-46,vx:d*420,vy:-430,g:900,life:1.4,owner:f,target:T||f,spin:0})}
    if(mo.st==='tail'&&e.t-mo.t0>1.05){mo.st='leave'}
    if(mo.st==='leave'){mo.x-=d*480*dt;mo.ph+=dt*16}
    // Mavi: koş, ağzını aç, yut, çiğne, geri çıkar
    if(e.t>1.6&&ma.st==='wait'){ma.st='run'}
    if(ma.st==='run'){const tx=T?T.x-d*70:f.x+d*240;ma.x+=Math.sign(tx-ma.x)*Math.min(Math.abs(tx-ma.x),520*dt);ma.ph+=dt*18;if(Math.abs(tx-ma.x)<4){ma.st='open';ma.t0=e.t;snd('voice','mavi_sp')}}
    if(ma.st==='open'&&e.t-ma.t0>0.55){ma.st='chew';ma.t0=e.t;if(T){T.eaten=1;T.vx=0;T.set('stun');T.stunT=1.2;e.eat=T;snd('gulp');floatTxt(ma.x+d*40,GROUND-140,'HAM!','#ffd34d')}}
    if(ma.st==='chew'){if(e.eat){e.eat.x=ma.x+d*30;e.eat.y=GROUND}if(e.t-ma.t0>0.75){ma.st='out';ma.t0=e.t;ma.d=-d;if(e.eat){const V=e.eat;V.eaten=0;V.x=Math.max(60,Math.min(W-60,ma.x+d*75));damage(V,f,14,d*380,0.6,{special:true,unblockable:true,launch:420,sfx:'splat'});floatTxt(V.x,GROUND-200,'PIT!','#c98a4a');e.eat=null}}}
    if(ma.st==='out'&&e.t-ma.t0>0.35){ma.x-=d*560*dt;ma.ph+=dt*18}
    if(e.life<0.05&&e.eat){e.eat.eaten=0;e.eat=null}}
  else if(e.k==='poop'){e.vy+=e.g*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.spin+=dt*10;const T=e.target;if(!e.hit&&T!==e.owner&&Math.abs(e.x-T.x)<34*T.C.h&&e.y>T.y-215*T.C.h&&e.y<T.y-20){e.hit=true;e.life=0;damage(T,e.owner,8,60,1.5,{special:true,unblockable:true,dizzy:true,sfx:'splat'});T.poopT=2.2;floatTxt(T.x,T.y-225*T.C.h,'İĞRENÇ!','#a8742e')}if(e.y>GROUND+10)e.life=0}
  else if(e.k==='terlik'){if(e.t<0.72)f.set('special');else if(e.t<1.7){f.set('special');f.hideT=1}else{f.hideT=0;if(f.st==='special')f.set('idle')}
    if(e.t>0.45&&!e.puff){e.puff=1;spark(e.kx,GROUND-60,'#fff6e0',12);snd('noise',0.12,0.3,1200,0.6)}
    if(e.t>0.7&&e.t<1.7&&Math.random()<dt*10){snd('tone',300+Math.random()*500,0.05,'square',0.05);floatTxt(f.x+f.d*20+(Math.random()-0.5)*70,GROUND-170-Math.random()*40,['ŞAK!','PAT!','ŞAP!'][Math.random()*3|0],'#ff9a3a')}
    if(e.t>0.9&&!e.scare){e.scare=1;for(const en of enemies(f)){if(Math.abs(en.x-f.x)<620){damage(en,f,10,30,1.8,{special:true,unblockable:true,dizzy:true,sfx:'scream'});en.face='stun';floatTxt(en.x,en.y-215*en.C.h,'Dehşet!','#ffd34d')}}}
    if(e.t>1.75&&!e.thrown){e.thrown=1;const T=target(f);if(T){const sx=f.x+f.d*30,sy=f.y-150*f.C.h,tx=T.x,ty=T.y-120*T.C.h,TT=0.45;g.fx.push({k:'slip',x:sx,y:sy,vx:(tx-sx)/TT,vy:(ty-sy)/TT-0.5*900*TT,g:900,life:1.2,owner:f,target:T,spin:0})}}}
  else if(e.k==='slip'){e.vy+=e.g*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.spin+=dt*18;const T=e.target;if(!e.hit&&Math.abs(e.x-T.x)<34*T.C.h&&e.y>T.y-200*T.C.h&&e.y<T.y-10){e.hit=true;e.life=0;damage(T,e.owner,13,360,0.5,{special:true,launch:260,sfx:'kick'});floatTxt(e.x,e.y-12,'TERLİK!','#ff9a3a')}if(e.y>GROUND+10)e.life=0}
  else if(e.k==='sevda'){if(e.t<0.8)f.set('special');else if(f.st==='special')f.set('idle');
    if(e.t>0.8){e.x+=e.d*470*dt;if(Math.random()<dt*8)addPart({x:e.x,y:GROUND-200,vx:-e.d*40,vy:-50,life:1.2,col:'#ff6a8a',r:6,g:-10,heart:true});
      e.hits=e.hits||{};for(const en of enemies(f)){if(!e.hits[en.slot]&&Math.abs(e.x-en.x)<70){e.hits[en.slot]=1;damage(en,f,24,520,0.8,{special:true,unblockable:true,launch:460});floatTxt(en.x,en.y-220,'AŞKIM!','#ff8ab0')}}}}
  else if(e.k==='txt'){e.y-=40*dt}
 }
 g.fx=g.fx.filter(e=>e.life>0)}
const CLOTHCOL=['#b07aff','#ff7aa8','#ffd34d','#7cc4ff','#6fd08a','#ff8a5a','#1d1622'];
function drawCloth(c,k,col,s){c.save();c.scale(s,s);c.fillStyle=col;c.strokeStyle=INK;c.lineWidth=2.2;c.beginPath();
  if(k===0){c.moveTo(-8,-14);c.lineTo(8,-14);c.lineTo(16,14);c.lineTo(-16,14);c.closePath()}            // elbise
  else if(k===1){c.moveTo(-14,-10);c.lineTo(-6,-14);c.lineTo(6,-14);c.lineTo(14,-10);c.lineTo(10,-3);c.lineTo(8,-5);c.lineTo(8,12);c.lineTo(-8,12);c.lineTo(-8,-5);c.lineTo(-10,-3);c.closePath()} // tişört
  else if(k===2){c.moveTo(-16,-4);c.quadraticCurveTo(0,-12,16,-4);c.lineTo(14,4);c.quadraticCurveTo(0,-4,-14,4);c.closePath()} // eşarp
  else if(k===3){c.moveTo(-12,6);c.lineTo(-12,-2);c.quadraticCurveTo(-4,-4,4,4);c.lineTo(12,4);c.lineTo(12,8);c.lineTo(-12,8);c.closePath()} // topuklu
  else if(k===4){c.ellipse(0,2,16,6,0,0,7);c.moveTo(9,0);c.ellipse(0,-3,9,8,0,Math.PI,0)}               // şapka
  else{c.moveTo(0,-12);c.quadraticCurveTo(5,-12,4,-7);c.lineTo(0,-4);c.lineTo(15,6);c.lineTo(-15,6);c.lineTo(0,-4)} // askı
  c.fill();c.stroke();if(k===0||k===1){c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1.5;c.beginPath();c.moveTo(-6,0);c.lineTo(6,0);c.stroke()}c.restore()}
function drawBoutique(c,x,y){c.save();c.translate(x,y);c.strokeStyle=INK;c.lineWidth=3;c.fillStyle='#8a8a92';c.fillRect(-58,-150,6,150);c.strokeRect(-58,-150,6,150);c.fillRect(52,-150,6,150);c.strokeRect(52,-150,6,150);
  c.fillRect(-60,-152,120,6);c.strokeRect(-60,-152,120,6);for(let i=0;i<6;i++){c.save();c.translate(-46+i*18,-140);drawCloth(c,i%2?0:1,CLOTHCOL[i],0.95);c.restore()}
  c.fillStyle='#6a2e8a';rrect(c,-70,-196,140,34,8);c.fill();c.stroke();c.fillStyle='#fff3fb';c.font='700 17px Fredoka,Outfit';c.textAlign='center';c.fillText('VIOLET BUTİK',0,-173);c.restore()}
const MOCI={fur:'#a3a6ab',dark:'#73767c',belly:'#c9cbcf',eye:'#d9902a',nose:'#c98a8a',tail:'#8f9298',fat:1,s:1.25};
const MAVI={fur:'#fbf8f2',dark:'#d98a3a',belly:'#ffffff',eye:'#e0a030',nose:'#f4a3b4',tail:'#d98a3a',brows:1,rings:1,bigEars:1,s:1.2};
function drawPoop(c,s){c.save();c.scale(s,s);c.fillStyle='#7a4a1e';c.strokeStyle=INK;c.lineWidth=2;for(const[y,r]of[[6,13],[-4,10],[-12,6.5]]){c.beginPath();c.ellipse(0,y,r,r*.62,0,0,7);c.fill();c.stroke()}c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.arc(-4,-5,2.5,0,7);c.fill();c.restore()}
function drawCat(c,x,y,d,L,pose,ph,t){c.save();c.translate(x,y);c.scale(d*L.s,L.s);c.strokeStyle=INK;c.lineWidth=2.6;const run=pose==='run',bw=L.fat?46:40,bh=L.fat?24:19;
  const bob=run?Math.abs(Math.sin(ph))*4:0;const by=-30-bob;
  // kuyruk
  c.lineCap='round';const tu=pose==='tail'?1:0;c.strokeStyle=INK;c.lineWidth=11;c.beginPath();c.moveTo(-bw*.9,by-4);c.quadraticCurveTo(-bw*1.5,by-(tu?60:20)+Math.sin(t*6)*6,-bw*1.15,by-(tu?80:38));c.stroke();c.strokeStyle=L.tail;c.lineWidth=7;c.stroke();
  if(L.rings){c.strokeStyle='rgba(120,60,10,.55)';c.lineWidth=7;c.setLineDash([3,6]);c.stroke();c.setLineDash([])}
  // bacaklar
  c.strokeStyle=INK;c.lineWidth=2.6;for(const[lx,k]of[[-bw*.55,0],[-bw*.25,1],[bw*.35,2],[bw*.62,3]]){const sw=run?Math.sin(ph+k*1.6)*7:0;c.fillStyle=L.fur;rrect(c,lx-5+sw*.5,by+6,10,-(by+6),4);c.fill();c.stroke()}
  // gövde
  c.fillStyle=L.fur;c.beginPath();c.ellipse(0,by,bw,bh+(pose==='chew'?8:0),0,0,7);c.fill();c.stroke();
  c.fillStyle=L.belly;c.beginPath();c.ellipse(4,by+bh*.45,bw*.6,bh*.42,0,0,Math.PI);c.fill();
  if(L.fat){c.strokeStyle=L.dark;c.lineWidth=3;for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(i*12-6,by-bh+3);c.quadraticCurveTo(i*12,by-bh*.3,i*12-4,by+2);c.stroke()}c.strokeStyle=INK;c.lineWidth=2.6}
  if(L.brows){c.fillStyle=L.dark;c.beginPath();c.ellipse(-bw*.55,by-4,10,8,0,0,7);c.fill()}
  // kafa
  const hx=bw*.95,hy=by-bh*.9;const open=pose==='open';c.fillStyle=L.fur;
  const er=L.bigEars?15:11;for(const ex of[-10,8]){c.beginPath();c.moveTo(hx+ex-er*.6,hy-14);c.lineTo(hx+ex,hy-14-er*1.5);c.lineTo(hx+ex+er*.6,hy-14);c.closePath();c.fill();c.stroke();c.fillStyle='#f4a3b4';c.beginPath();c.moveTo(hx+ex-er*.3,hy-15);c.lineTo(hx+ex,hy-14-er*1.1);c.lineTo(hx+ex+er*.3,hy-15);c.closePath();c.fill();c.fillStyle=L.fur}
  c.beginPath();c.ellipse(hx,hy,L.fat?24:21,L.fat?21:19,0,0,7);c.fill();c.stroke();
  if(L.brows){c.fillStyle=L.dark;c.beginPath();c.ellipse(hx-4,hy-12,6,4,-0.3,0,7);c.ellipse(hx+9,hy-12,6,4,0.3,0,7);c.fill()}
  if(L.fat){c.strokeStyle=L.dark;c.lineWidth=2.5;for(const k of[-6,0,6]){c.beginPath();c.moveTo(hx+k,hy-19);c.lineTo(hx+k,hy-11);c.stroke()}c.strokeStyle=INK;c.lineWidth=2.6}
  // gözler
  c.fillStyle=L.eye;for(const ex of[-3,11]){c.beginPath();c.ellipse(hx+ex,hy-3,5,open?6:5,0,0,7);c.fill();c.stroke();c.fillStyle=INK;c.beginPath();c.ellipse(hx+ex+1,hy-3,1.8,4,0,0,7);c.fill();c.fillStyle=L.eye}
  c.fillStyle=L.nose;c.beginPath();c.moveTo(hx+13,hy+5);c.lineTo(hx+19,hy+5);c.lineTo(hx+16,hy+9);c.closePath();c.fill();
  if(open){c.fillStyle='#8a2a2a';c.beginPath();c.ellipse(hx+12,hy+16,14,15,0,0,7);c.fill();c.stroke();c.fillStyle='#ff8a9a';c.beginPath();c.ellipse(hx+12,hy+24,8,5,0,0,7);c.fill();c.fillStyle='#fff';for(const tx of[4,18]){c.beginPath();c.moveTo(hx+tx-2,hy+3);c.lineTo(hx+tx,hy+9);c.lineTo(hx+tx+2,hy+3);c.fill()}}
  else{c.beginPath();c.moveTo(hx+11,hy+11);c.quadraticCurveTo(hx+14,hy+14,hx+16,hy+11);c.quadraticCurveTo(hx+18,hy+14,hx+21,hy+11);c.stroke()}
  c.lineWidth=1.3;for(const k of[-1,1]){c.beginPath();c.moveTo(hx+20,hy+7+k*2);c.lineTo(hx+36,hy+5+k*6);c.stroke()}
  c.restore()}
const KID={skin:'#f0c8a0',hair:'part',hairCol:'#5a3a20',shirt:'#ffcf4a',pants:'#3f6fb5'};
function drawSlipper(c){c.fillStyle='#3a7ad0';c.strokeStyle=INK;c.lineWidth=2.5;c.beginPath();c.ellipse(0,0,20,9,0,0,7);c.fill();c.stroke();c.fillStyle='#e8eef8';c.beginPath();c.ellipse(-4,0,13,5,0,0,7);c.fill();c.strokeStyle='#ffcf4a';c.lineWidth=4;c.beginPath();c.moveTo(4,-8);c.quadraticCurveTo(10,0,4,8);c.stroke()}
function drawSevda(c,x,y,d,t){const b=Math.abs(Math.sin(t*14))*6;c.save();c.translate(x,y-b);c.strokeStyle=INK;c.lineWidth=3;
  // eşek
  c.fillStyle='#9a9aa2';for(const lx of[-38,-20,22,38]){const a=Math.sin(t*14+lx)*0.4;c.save();c.translate(lx*d,-46);c.rotate(a);c.fillRect(-4,0,8,46);c.strokeRect(-4,0,8,46);c.restore()}
  c.beginPath();c.ellipse(0,-62,58,26,0,0,7);c.fill();c.stroke();c.fillStyle='#d8d8de';c.beginPath();c.ellipse(0,-52,40,12,0,0,7);c.fill();
  c.fillStyle='#9a9aa2';c.save();c.translate(54*d,-84);c.rotate(-0.5*d);c.beginPath();c.ellipse(0,0,14,24,0,0,7);c.fill();c.stroke();c.restore();
  c.beginPath();c.ellipse(70*d,-104,16,22,0.6*d,0,7);c.fill();c.stroke();for(const ex of[-6,6]){c.beginPath();c.ellipse((62+ex)*d,-132,5,17,-0.2*d,0,7);c.fill();c.stroke()}
  c.fillStyle=INK;c.beginPath();c.arc(72*d,-108,2.5,0,7);c.fill();c.fillStyle='#5a5a60';c.beginPath();c.moveTo(-56*d,-66);c.lineTo(-74*d,-48+Math.sin(t*20)*6);c.lineTo(-60*d,-58);c.fill();
  c.restore();
  // sakallı sevdalı
  drawFighter(c,{look:{skin:'#d9a47a',hair:'short',hairCol:'#1d1622',beard:'#1d1622',moustache:'#1d1622',shirt:'#7a4a2a',pants:'#3b3f52',build:'stout'},h:1.15},x-6*d,y-62-b,d,{fa:[2.4,2.8],ba:[1.2,1.8],fl:[1.3,0.6],bl:[1.1,0.4],lean:0.15,bob:0},'happy',t)}
function snoreSnd(){const a=ac();if(!a||muted)return;const o=a.createOscillator(),g=a.createGain(),lf=a.createOscillator(),lg=a.createGain();o.type='sawtooth';o.frequency.value=85;lf.frequency.value=34;lg.gain.value=25;lf.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(0.001,a.currentTime);g.gain.linearRampToValueAtTime(0.16,a.currentTime+0.25);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+0.55);o.connect(g);g.connect(a.destination);o.start();lf.start();o.stop(a.currentTime+0.6);lf.stop(a.currentTime+0.6)}
function floatTxt(x,y,t,col){game.fx.push({k:'txt',x,y,s:t,col,life:0.9})}
function drawFx(c){const g=game;for(const e of g.fx){
  if(e.k==='nut'){c.save();c.translate(e.x,e.y);c.rotate(e.spin);c.fillStyle='#a8642e';c.strokeStyle=INK;c.lineWidth=2.5;c.beginPath();c.arc(0,0,9,0,7);c.fill();c.stroke();c.fillStyle='#f0d8a8';c.beginPath();c.ellipse(5,0,4,6,0,0,7);c.fill();c.stroke();c.restore()}
  else if(e.k==='tree'){const a=Math.min(1,e.t*4)*Math.min(1,e.life*3);const sh=e.t>0.4&&e.t<2?Math.sin(e.t*40)*6:0;c.save();c.globalAlpha=a;c.translate(e.x+sh,0);
    c.strokeStyle=INK;c.lineWidth=3;c.fillStyle='#5a3a24';c.fillRect(-9,170,18,60);c.strokeRect(-9,170,18,60);c.fillStyle='#3f7f2e';for(const[x,y,r]of[[0,120,70],[-60,145,48],[60,140,52],[0,80,46]]){c.beginPath();c.arc(x,y,r,0,7);c.fill();c.stroke()}
    c.fillStyle='#b07840';for(let i=0;i<9;i++){c.beginPath();c.arc(Math.cos(i*1.7)*60,130+Math.sin(i*2.3)*30,5,0,7);c.fill();c.stroke()}c.restore()}
  else if(e.k==='family'){for(const k of e.kids){drawFighter(c,{look:k.look,h:k.h},k.x,GROUND+4,k.d,POSES.walk(k.ph/11),'angry',k.ph)}}
  else if(e.k==='food'&&!e.hit&&e.t>0.5){c.save();c.translate(e.x,GROUND-130);c.fillStyle='#d8d8e0';c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.ellipse(0,0,40,12,0,0,7);c.fill();c.stroke();
    c.fillStyle='#4e7a3a';for(let i=0;i<4;i++){rrect(c,-28+i*13,-12,11,7,3);c.fill();c.stroke()}c.fillStyle='#e8b45a';rrect(c,6,-14,22,9,4);c.fill();c.stroke();c.restore()}
  else if(e.k==='stomp'&&e.landed&&e.r<1100){c.save();c.strokeStyle='rgba(255,220,140,.9)';c.lineWidth=8;for(const s of[-1,1]){const x=e.wx+s*e.r;c.beginPath();c.moveTo(x-s*40,GROUND+8);c.quadraticCurveTo(x,GROUND-50,x+s*12,GROUND+8);c.stroke()}
    c.fillStyle='rgba(120,80,40,.6)';for(const s of[-1,1]){for(let i=0;i<3;i++){c.beginPath();c.arc(e.wx+s*(e.r-i*24),GROUND-8-i*6,8-i*2,0,7);c.fill()}}c.restore()}
  else if(e.k==='fart'&&e.r){c.save();const a=Math.min(1,e.life);for(let i=0;i<9;i++){const ang=i*0.7+e.t*1.5;const rr=e.r*(0.45+0.35*Math.sin(i*1.3+e.t*2));c.fillStyle=`rgba(${120+i*6},${200-i*4},70,${0.38*a})`;c.beginPath();c.arc(e.cx+Math.cos(ang)*rr*0.6,GROUND-100+Math.sin(ang)*rr*0.45,e.r*0.55,0,7);c.fill()}
    c.strokeStyle=`rgba(60,110,30,${0.6*a})`;c.lineWidth=3;for(let i=0;i<4;i++){const x=e.cx-40+i*26;c.beginPath();c.moveTo(x,GROUND-60);c.bezierCurveTo(x-10,GROUND-90,x+10,GROUND-110,x,GROUND-140-(e.t*30%20));c.stroke()}c.restore()}
  else if(e.k==='snore'){const f=e.f;c.save();c.font='700 30px Fredoka,Outfit';c.textAlign='center';c.lineWidth=5;c.strokeStyle=INK;for(let i=0;i<3;i++){const tt=(e.t*1.2+i*0.33)%1;const zx=f.x-f.d*10+tt*30,zy=f.y-60-tt*90;c.globalAlpha=1-tt;c.strokeText('Z',zx,zy);c.fillStyle='#e6eef8';c.fillText('Z',zx,zy)}c.globalAlpha=1;
    for(const w of e.waves){if(w.x<-80||w.x>W+80)continue;c.strokeStyle=w.last?'rgba(140,210,90,.85)':'rgba(230,240,255,.85)';c.lineWidth=7;for(let k=0;k<3;k++){c.beginPath();c.arc(w.x-f.d*k*16,GROUND-60,w.r+28+k*10,f.d>0?-0.9:Math.PI-0.9,f.d>0?0.9:Math.PI+0.9);c.stroke()}}c.restore()}
  else if(e.k==='teen'){for(const cd of e.cards){if(cd.hit)continue;c.save();c.translate(cd.x,cd.y);c.rotate(Math.sin(cd.rot)*0.4);c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=3;rrect(c,-24,-28,48,56,4);c.fill();c.stroke();
      c.fillStyle='#2a2440';c.fillRect(-18,-22,36,34);c.fillStyle='#f0c8a0';c.beginPath();c.arc(0,-3,10,0,7);c.fill();c.fillStyle='#1d1622';c.beginPath();c.arc(0,-8,12,Math.PI,0);c.fill();c.fillRect(-12,-8,5,18);
      c.fillStyle='#1d1622';c.fillRect(-6,-4,4,2);c.fillRect(3,-4,4,2);c.strokeStyle='#1d1622';c.lineWidth=1.5;c.beginPath();c.moveTo(-4,-2);c.lineTo(-4,4);c.moveTo(5,-2);c.lineTo(5,5);c.stroke();
      c.fillStyle='#1d1622';c.font='700 8px Outfit';c.textAlign='center';c.fillText(['#mood','#yalnızım','#kimse','#anlamaz'][cd.i-1]||'#emo',0,24);c.restore()}}
  else if(e.k==='camflash'){c.save();c.globalAlpha=Math.max(0,e.life/0.18)*0.75;c.fillStyle='#fff';c.fillRect(0,0,W,H);c.restore()}
  else if(e.k==='sevda'&&e.t>0.8){drawSevda(c,e.x,GROUND+4,e.d,e.t)}
  else if(e.k==='miyav'&&e.mo){const d=e.d;const mo=e.mo,ma=e.ma;
    if(e.t>0.3&&mo.x>-120&&mo.x<W+120)drawCat(c,mo.x,GROUND+4,mo.st==='tail'?-d:mo.st==='leave'?-d:d,MOCI,mo.st==='tail'?'tail':'run',mo.ph,e.t);
    if(ma.st!=='wait'&&ma.x>-120&&ma.x<W+120)drawCat(c,ma.x,GROUND+4,ma.st==='chew'||ma.st==='out'?-d:d,MAVI,ma.st==='open'?'open':ma.st==='chew'?'chew':ma.st==='out'&&e.t-ma.t0<=0.35?'tail':'run',ma.ph,e.t)}
  else if(e.k==='butik'){const f=e.f;const a=Math.min(1,e.t*4)*Math.min(1,e.life*2.5);const bx=f.x-f.d*70;c.save();c.globalAlpha=a;drawBoutique(c,bx,GROUND+4);c.restore()}
  else if(e.k==='cloth'){c.save();c.translate(e.x,e.y);c.rotate(Math.sin(e.spin)*0.8);drawCloth(c,e.kind,e.col,1);c.restore()}
  else if(e.k==='poop'){c.save();c.translate(e.x,e.y);c.rotate(Math.sin(e.spin)*0.4);drawPoop(c,1);c.restore()}
  else if(e.k==='terlik'){const f=e.f,t=e.t;if(t>0.45&&t<0.75){c.save();c.globalAlpha=.9;drawFighter(c,{look:KID,h:.6},e.kx,GROUND+4,-e.d,POSES.idle(t),'happy',t);c.restore()}
    if(t>0.7&&t<1.75){const cx=(f.x+e.kx)/2,cy=GROUND-95;c.save();c.strokeStyle=INK;c.lineWidth=3;for(let i=0;i<9;i++){const a=i*0.7+t*9,r=58+Math.sin(t*20+i)*10;c.fillStyle=i%2?'#f2e2c4':'#e6cfa4';c.beginPath();c.arc(cx+Math.cos(a)*r*.75,cy+Math.sin(a)*r*.55,32,0,7);c.fill();c.stroke()}
      c.fillStyle='#ffe066';for(let i=0;i<4;i++){const a=t*7+i*1.6;star(c,cx+Math.cos(a)*70,cy-30+Math.sin(a)*40,9)}
      const sa=t*30;c.save();c.translate(cx+Math.cos(sa)*55,cy+Math.sin(sa)*35);c.rotate(sa);drawSlipper(c);c.restore();c.restore()}
    if(t>1.75&&t<3.1){c.save();c.globalAlpha=Math.min(1,(3.1-t)*2);drawFighter(c,{look:KID,h:.6},e.kx,GROUND+4,-e.d,POSES.stun(t),'hurt',t);c.restore()}}
  else if(e.k==='slip'){c.save();c.translate(e.x,e.y);c.rotate(e.spin);drawSlipper(c);c.restore()}
  else if(e.k==='txt'){c.save();c.globalAlpha=Math.min(1,e.life*2);c.font='700 30px Fredoka,Outfit';c.textAlign='center';c.lineWidth=6;c.strokeStyle=INK;c.strokeText(e.s,e.x,e.y);c.fillStyle=e.col;c.fillText(e.s,e.x,e.y);c.restore()}
  else if(e.k==='flashName'){c.save();c.globalAlpha=Math.max(0,e.life)*0.6;c.fillStyle='#fff8d0';c.fillRect(0,0,W,H);c.restore()}
 }}

/* yapay zekâ */
function range(f,o,k){return ATK[k].reach*Math.max(1,f.C.h*0.95)+24*o.C.h}
function aiInput(f,dt){const o=target(f),g=game;const I={};if(!o)return I;const D=[{react:0.42,blk:0.12,agg:0.45},{react:0.26,blk:0.3,agg:0.6},{react:0.14,blk:0.55,agg:0.75}][g.diff];
  const dist=Math.abs(o.x-f.x),toward=o.x>f.x?'right':'left',away=o.x>f.x?'left':'right';f.aiT-=dt;const A=f.ai;
  if(f.meter>=100&&!f.spUsed&&Math.random()<dt*(1.2+g.diff)){const k=f.C.sp.key;const ok=k==='nuts'||k==='shake'||k==='stomp'||k==='family'||k==='snore'||k==='sevda'||k==='terlik'||k==='miyav'||k==='butik'||dist<420;if(ok){I.special=true;return I}}
  if((o.st==='punch'||o.st==='kick')&&dist<120&&!A.blockDecided){A.blockDecided=true;A.blocking=Math.random()<D.blk}
  if(o.st!=='punch'&&o.st!=='kick')A.blockDecided=false;
  if(A.blocking&&(o.st==='punch'||o.st==='kick')){I.block=true;return I}A.blocking=false;
  if(f.aiT<=0){f.aiT=D.react*(0.6+Math.random()*0.8);
    const want=Math.random()<0.5?'punch':'kick';const rg=range(f,o,want)-6;
    if(dist>rg){A.mv=Math.random()<D.agg+0.25?toward:(Math.random()<0.25?away:null);A.atk=Math.random()<D.agg?want:null;A.jump=Math.random()<0.07}
    else{A.mv=Math.random()<0.15?away:null;A.atk=Math.random()<D.agg+0.15?want:null;A.jump=Math.random()<0.04}}
  if(A.mv)I[A.mv]=true;if(A.atk&&dist<range(f,o,A.atk)-6){I[A.atk]=true;A.atk=null}if(A.jump){I.up=true;A.jump=false}
  return I}
/* uzaktaki oyuncunun girişi: basılı tuşlar + vuruş sayaçları (hızlı dokunuşlar kaybolmasın) */
function netInputFor(f){const R=game.remote[f.pid];if(!R||Date.now()-R.at>3500)return null;const I={left:!!R.h.l,right:!!R.h.r,block:!!R.h.b};
  for(const k of['up','punch','kick','special']){const c=R.c[k]||0;R.seen=R.seen||{};if(c>(R.seen[k]||0)){R.seen[k]=c;I[k]=true}}return I}
function inputFor(f,dt){if(f.ctl==='ai')return aiInput(f,dt);if(f.ctl==='p0')return humanInput(0);if(f.ctl==='p1')return humanInput(1);
  if(f.ctl==='net'){const r=netInputFor(f);return r||aiInput(f,dt)}return{}}

function updFighter(f,inp,dt){const g=game,o=target(f);f.t+=dt;f.T+=dt;if(f.flash>0)f.flash-=dt;if(f.slowT>0){f.slowT-=dt;if(f.slowT<=0)f.cloth=0}
  const pv=f.prev;const press=k=>inp[k]&&!pv[k];f.prev={...inp};
  const canAct=g.phase==='fight'&&!f.busy();
  if(o&&f.alive&&f.st!=='win'&&g.phase==='fight'&&!f.busy())f.d=o.x>f.x?1:-1;
  if(g.phase==='fight'&&f.alive){
    if(press('special')&&f.meter>=100&&!f.spUsed&&f.st!=='stun'&&f.st!=='hit'){doSpecial(f);return}
    if(canAct){
      if(press('punch')){f.set('punch');snd('whoosh')}
      else if(press('kick')){f.set('kick');snd('whoosh')}
      else if(inp.block&&f.grounded){f.set('block');f.vx*=0.6}
      else{let mv=(inp.right?1:0)-(inp.left?1:0);
        const sl=f.slowT>0?Math.max(0.45,1-0.1*f.cloth):1;if(press('up')&&f.grounded){f.vy=-700*(sl<1?0.82:1);f.vx=mv*230*f.C.spd*sl;snd('jump')}
        if(f.grounded){f.vx=mv*(mv===f.d?235:190)*f.C.spd*sl;f.set(mv?'walk':'idle')}else f.set('jump')}
    }else if(f.st==='block'&&!inp.block)f.set('idle');
  }
  // saldırı zamanlaması: menzildeki bütün rakiplere
  const A=ATK[f.st];if(A){if(f.grounded)f.vx*=0.8;
    if(!f.did&&f.t>=A.a0&&f.t<=A.a1){const hy=f.y+A.hy*f.C.h;
      for(const en of enemies(f)){const reach=range(f,en,f.st);const dx=(en.x-f.x)*f.d;const top=en.y-185*en.C.h,bot=en.y;
        if(dx>-10&&dx<reach&&hy>top-10&&hy<bot+10){f.did=true;damage(en,f,A.dmg*f.C.pow,A.kb,A.stun)}}}
    if(f.t>=A.dur)f.set(f.grounded?'idle':'jump')}
  if(f.st==='hit'||f.st==='stun'){f.stunT-=dt;if(f.st==='stun'){f.face='stun'}if(f.stunT<=0){f.set('idle');f.face='normal'}}
  // fizik
  f.vy+=1900*dt;f.y+=f.vy*dt;f.x+=f.vx*dt;
  if(f.y>=GROUND){f.y=GROUND;f.vy=0;if(f.st==='jump')f.set('idle');if(f.st==='ko'||f.st==='hit'||f.st==='stun')f.vx*=Math.pow(0.002,dt);}
  if(f.st==='hit'&&f.grounded)f.vx*=Math.pow(0.01,dt);
  f.x=Math.max(50,Math.min(W-50,f.x));
}
function separate(){const F=game.f;for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){const a=F[i],b=F[j];if(!a.alive||!b.alive||a.lying||b.lying||a.team===b.team)continue;
  const min=(a.team===b.team?34:48)*(a.C.h+b.C.h)/2;const dx=b.x-a.x;if(Math.abs(dx)<min&&Math.abs(a.y-b.y)<140){const p=(min-Math.abs(dx))/2*Math.sign(dx||(i-j));a.x-=p;b.x+=p;a.x=Math.max(50,Math.min(W-50,a.x));b.x=Math.max(50,Math.min(W-50,b.x))}}}

function update(dt){const g=game;if(!g||g.paused)return;
  if(g.banner){g.banner.life-=dt;if(g.banner.life<=0)g.banner=null}
  if(g.shake>0)g.shake=Math.max(0,g.shake-dt*30);
  for(const p of g.parts){p.life-=dt;p.vy+=(p.g||0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}g.parts=g.parts.filter(p=>p.life>0);
  if(g.freeze>0){g.freeze-=dt;updFx(dt*0.15);return}
  if(g.slow>0){g.slow-=dt;dt*=0.35}
  g.pt+=dt;
  if(g.phase==='intro'&&g.pt>1.7){g.phase='fight';g.pt=0;banner('KAPIŞ!','',0.9,'#ffd34d')}
  if(g.phase==='fight'){g.time-=dt;if(g.time<=0){g.time=0;timeUp()}}
  const inps=g.f.map(f=>g.phase==='fight'&&f.alive?inputFor(f,dt):{});
  g.f.forEach((f,i)=>updFighter(f,inps[i],dt));separate();updFx(dt);
  if(g.phase==='ko'){if(g.pt>1.4&&!g.drawRound)for(const f of g.f){if(f.alive&&f.team===g.roundWinner&&f.st!=='win'){f.set('win');f.face='happy'}}
    if(g.pt>3.2){const champ=g.teams.find(t=>g.wins[t]>=2);if(champ!=null)endMatch(champ);else{g.round++;startRound()}}}}
function endMatch(team){const g=game;if(g.over)return;g.over=true;g.running=false;g.champ=team;g.overAt=performance.now();
  const W_=g.f.find(f=>f.team===team);sndLater(300,'voice',VHAS.has(W_.id+'_q')?W_.id+'_q':'win');if(VHAS.has(W_.id+'_q'))sndLater(2100,'voice','win');
  if(g.net)g.evq.push(['end',team]);if(g.onEnd)g.onEnd(team)}


/* ---------------- maç sonu: dede ve babaanne gelip ÖteKavli'nin tapusunu kazanana verir ---------------- */
const BUYUKLER={
  dede:{name:'Dede',col:'#c9a26a',h:1.0,look:{skin:'#e6bc96',hair:'halfbald',hairCol:'#ecebe6',moustache:'#f2f0ea',glasses:true,shirt:'#e9e3d2',jacket:'#6a5a48',pants:'#55565e',shoes:'#3a2a20'}},
  babaanne:{name:'Babaanne',col:'#c27ae0',h:0.9,look:{skin:'#f0caa6',scarf:'#f4f1ea',scarf2:'#8a3242',glasses:true,shirt:'#7a5a8a',dress:'#4a3d5c',apron:'#e9dfc8',pants:'#f0caa6',shoes:'#3a2a20',build:'stout'}}};
const TAPU_SURE=9.2;
const eas=x=>x<0?0:x>1?1:1-Math.pow(1-x,2.2);
function balon(c,x,y,txt){c.save();c.font='700 17px Fredoka,Outfit';const w=c.measureText(txt).width+24;const bx=Math.max(8,Math.min(W-w-8,x-w/2));
  c.fillStyle='#fffaf0';c.strokeStyle=INK;c.lineWidth=3;rrect(c,bx,y-42,w,34,14);c.fill();c.stroke();
  c.beginPath();c.moveTo(x-8,y-9);c.lineTo(x,y+4);c.lineTo(x+6,y-9);c.closePath();c.fill();c.stroke();c.fillStyle='#fffaf0';c.fillRect(x-7,y-12,12,5);
  c.fillStyle=INK;c.textAlign='left';c.fillText(txt,bx+12,y-19);c.restore()}
function rulo(c,x,y,a,s=1){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.strokeStyle=INK;c.lineWidth=2.5;
  c.fillStyle='#f3e2b8';rrect(c,-24,-8,48,16,7);c.fill();c.stroke();c.fillStyle='#e0c48a';c.beginPath();c.ellipse(-24,0,4,8,0,0,7);c.fill();c.stroke();c.beginPath();c.ellipse(24,0,4,8,0,0,7);c.fill();c.stroke();
  c.fillStyle='#b5373a';c.fillRect(-3,-8.5,6,17);c.beginPath();c.arc(0,9,4.5,0,7);c.fill();c.stroke();c.restore()}
function drawTapu(c,g,e){if(e>TAPU_SURE+4)return;
  const kaz=g.f.filter(f=>f.team===g.champ),K=kaz.find(f=>f.alive)||kaz[0];if(!K)return;
  const takim=kaz.length>1,ad=kaz.map(f=>f.label).join(' & ');
  const sagdan=K.x<W/2,yon=sagdan?-1:1,kx=K.x;
  const hedefD=Math.max(60,Math.min(W-60,kx-yon*100)),hedefB=Math.max(60,Math.min(W-60,kx-yon*178));
  const bas=sagdan?W+90:-90,yur=3.4;
  const pD=eas((e-1.6)/yur),pB=eas((e-1.9)/yur);
  const xD=bas+(hedefD-bas)*pD,xB=bas+(hedefB-bas)*pB;
  if(e>=1.6&&!g._tapuSes){g._tapuSes=1;try{[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,0.18,'triangle',0.09),i*170))}catch(_){}}
  const yurD=pD>0&&pD<1,yurB=pB>0&&pB<1,T=e;
  /* babaanne: bastonuyla */
  const poseB=yurB?Object.assign(POSES.walk(T*0.55),{lean:0.24}):Object.assign(POSES.idle(T*0.6),{lean:0.18,fa:[0.55,1.3]});
  if(yurB)poseB.fa=[0.55,1.3];
  c.fillStyle='rgba(40,25,10,.3)';c.beginPath();c.ellipse(xB,GROUND+6,30,8,0,0,7);c.ellipse(xD,GROUND+6,32,8,0,0,7);c.fill();
  const hb=drawFighter(c,BUYUKLER.babaanne,xB,GROUND,yon,poseB,e>5?'happy':'normal',T,{});
  c.save();c.strokeStyle='#6b4423';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(hb.hx,hb.hy-6);c.lineTo(hb.hx+yon*8,GROUND);c.stroke();
  c.beginPath();c.arc(hb.hx-yon*5,hb.hy-6,6,Math.PI,0,yon<0);c.stroke();c.restore();
  /* dede: elinde tapu rulosu */
  const ver=e>5.6&&e<6.6,verildi=e>=6.3;
  const poseD=yurD?Object.assign(POSES.walk(T*0.5),{lean:0.2}):Object.assign(POSES.idle(T*0.6),{lean:0.14});
  poseD.fa=ver?[1.55,1.6]:[0.7,1.9];
  const hd=drawFighter(c,BUYUKLER.dede,xD,GROUND,yon,poseD,e>5?'happy':'normal',T,{});
  if(!verildi)rulo(c,hd.hx+yon*6,hd.hy-4,yon*0.3,0.9);
  else{const K2=K;const hx=K2.x+yon*6,hy=K2.y-235*K2.C.h-Math.abs(Math.sin(T*8))*5;rulo(c,hx,hy,Math.sin(T*6)*0.15,1.1)}
  /* konuşmalar */
  if(e>4.3&&e<5.5)balon(c,hb.headX,hb.headY-34,takim?'Maşallah çocuklarım!':'Maşallah evladım!');
  if(e>5.6&&e<7.4)balon(c,hd.headX,hd.headY-34,takim?'ÖteKavli artık sizin!':'ÖteKavli artık senin!');
}
function drawTapuKart(c,g,e){if(e>TAPU_SURE+4||e<6.7)return;const kaz=g.f.filter(f=>f.team===g.champ);if(!kaz.length)return;const takim=kaz.length>1,ad=kaz.map(f=>f.label).join(' & ');
  /* tapu senedi */
  {const p=eas((e-6.7)/0.6),cx=W/2,cy=258,w=430,h=220;c.save();c.translate(cx,cy);c.scale(0.4+0.6*p,0.4+0.6*p);c.rotate((1-p)*-0.3);c.globalAlpha=Math.min(1,p*1.6);
    c.fillStyle='rgba(0,0,0,.25)';rrect(c,-w/2+6,-h/2+8,w,h,16);c.fill();
    const gr=c.createLinearGradient(0,-h/2,0,h/2);gr.addColorStop(0,'#fbf0d2');gr.addColorStop(1,'#ecd9a8');c.fillStyle=gr;c.strokeStyle=INK;c.lineWidth=4;rrect(c,-w/2,-h/2,w,h,16);c.fill();c.stroke();
    c.strokeStyle='#b08a3e';c.lineWidth=2;rrect(c,-w/2+12,-h/2+12,w-24,h-24,10);c.stroke();
    c.textAlign='center';c.fillStyle='#8a3242';c.font='700 34px Fredoka,Outfit';c.fillText('TAPU SENEDİ',0,-h/2+52);
    c.fillStyle=INK;c.font='700 19px Fredoka,Outfit';c.fillText('ÖteKavli Fındık Bahçesi',0,-h/2+88);
    c.font='600 15px Fredoka,Outfit';c.fillStyle='#5a4630';c.fillText(takim?'Malikleri:':'Maliki:',0,-h/2+120);
    let fs=28;c.font=`700 ${fs}px Fredoka,Outfit`;while(c.measureText(ad).width>w-60&&fs>14){fs-=2;c.font=`700 ${fs}px Fredoka,Outfit`}c.fillStyle='#1f5446';c.fillText(ad,0,-h/2+154);
    c.font='600 13px Fredoka,Outfit';c.fillStyle='#5a4630';c.fillText('Veren: Dede ve Babaanne',-w/4+10,h/2-26);
    if(e>=7.4){const q=eas((e-7.4)/0.25);c.save();c.translate(w/2-62,h/2-44);c.rotate(-0.25);c.scale(2.2-1.2*q,2.2-1.2*q);c.globalAlpha=Math.min(1,q*1.5)*0.9;
      c.strokeStyle='#c0272d';c.lineWidth=4;c.beginPath();c.arc(0,0,46,0,7);c.stroke();c.lineWidth=2;c.beginPath();c.arc(0,0,39,0,7);c.stroke();
      c.fillStyle='#c0272d';c.font='700 13px Fredoka,Outfit';c.fillText('ONAYLANDI',0,5);c.font='700 9px Fredoka,Outfit';c.fillText('★ ÖTEKAVLİ ★',0,-14);c.fillText('TAPU',0,22);c.restore();
      if(!g._muhur){g._muhur=1;try{noise(0.12,0.4,500,0.9);setTimeout(()=>tone(880,0.4,'triangle',0.1),120)}catch(_){}}}
    c.restore();
    /* fındık ve konfeti yağmuru */
    const t=e-6.7;c.save();for(let i=0;i<46;i++){const sx=((i*137.5)%W),sp=170+(i*53)%160,y=-30+t*sp-((i*71)%300);if(y<-20||y>GROUND)continue;const x=sx+Math.sin(t*2+i)*24;
      if(i%3===0){c.fillStyle='#9a6234';c.strokeStyle=INK;c.lineWidth=1.5;c.beginPath();c.ellipse(x,y,7,8,t*3+i,0,7);c.fill();c.stroke();c.fillStyle='#c48a52';c.beginPath();c.ellipse(x,y-5,6,3,t*3+i,0,7);c.fill()}
      else{c.fillStyle=TEAMCOL[i%TEAMCOL.length];c.save();c.translate(x,y);c.rotate(t*4+i);c.fillRect(-5,-3,10,6);c.restore()}}c.restore()}}


/* ---------------- görsel efektler (kalite: yüksek / normal) ---------------- */
let GQ=(()=>{try{return localStorage.getItem('dv_q')||'hi'}catch(e){return'hi'}})(),GQset=(()=>{try{return!!localStorage.getItem('dv_q')}catch(e){return false}})();
function setGQ(q,user){GQ=q;if(user){GQset=true;try{localStorage.setItem('dv_q',q)}catch(e){}}if(window.onGQ)window.onGQ(q)}
let fpsT=0,fpsN=0,fpsAcc=0;
function fpsWatch(dt){if(GQset||GQ!=='hi'||!game||game.phase!=='fight')return;fpsN++;fpsAcc+=dt;if(fpsN>=150){const avg=fpsAcc/fpsN;fpsN=0;fpsAcc=0;if(avg>0.024)setGQ('normal',false)}}
const sun={x:760,y:96};
function skyMix(g){if(!g)return 0;const r=Math.min(3,g.round||1);return Math.min(1,((r-1)*60+(60-(g.time||60)))/150)}
function lerpC(a,b,t){const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16);const r=(A>>16)+((B>>16)-(A>>16))*t,gg=(A>>8&255)+((B>>8&255)-(A>>8&255))*t,bb=(A&255)+((B&255)-(A&255))*t;return`rgb(${r|0},${gg|0},${bb|0})`}
const clouds=[];(function(){for(let i=0;i<5;i++){const cv=document.createElement('canvas');cv.width=220;cv.height=90;const c=cv.getContext('2d');c.fillStyle='#fff6e6';for(let k=0;k<7;k++){c.globalAlpha=.55;c.beginPath();c.ellipse(40+k*24+Math.sin(k*1.7+i)*8,52-Math.abs(Math.sin(k*1.3+i))*20,26+(k%3)*8,18+(k%2)*6,0,0,7);c.fill()}
  clouds.push({cv,x:i*230+Math.random()*80,y:30+(i%3)*42,v:6+i*2.2,s:.7+(i%3)*.22})}})();
function drawSky(c,g){const m=skyMix(g);const gr=c.createLinearGradient(0,0,0,300);gr.addColorStop(0,lerpC('#f4c98a','#e98a72',m));gr.addColorStop(.55,lerpC('#efbd84','#f0a070',m));gr.addColorStop(1,lerpC('#e8b27a','#e8a06a',m));c.fillStyle=gr;c.fillRect(0,0,W,300);
  const sy=sun.y+m*60;const sg=c.createRadialGradient(sun.x,sy,10,sun.x,sy,130);sg.addColorStop(0,'rgba(255,248,215,.95)');sg.addColorStop(.3,'rgba(255,236,190,.55)');sg.addColorStop(1,'rgba(255,230,180,0)');c.fillStyle=sg;c.fillRect(sun.x-140,sy-140,280,280);
  c.fillStyle='rgba(255,246,214,.95)';c.beginPath();c.arc(sun.x,sy,40,0,7);c.fill();
  const now=performance.now()/1000;for(const cl of clouds){const x=((cl.x+now*cl.v)%(W+260))-230;c.save();c.globalAlpha=GQ==='hi'?.85:.6;c.drawImage(cl.cv,x,cl.y,220*cl.s,90*cl.s);c.restore()}}
function godRays(c){const now=performance.now()/1000;const m=skyMix(game);c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<6;i++){const a=2.05+i*0.17+Math.sin(now*.25+i)*0.03;const len=900,wd=0.035+0.02*Math.sin(i*2.3);const sy=sun.y+m*60;
    const gr=c.createLinearGradient(sun.x,sy,sun.x+Math.cos(a)*len,sy+Math.sin(a)*len);const al=(0.07+0.04*Math.sin(now*.7+i*1.9))*(1-m*.4);gr.addColorStop(0,`rgba(255,240,200,${al})`);gr.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=gr;
    c.beginPath();c.moveTo(sun.x,sy);c.lineTo(sun.x+Math.cos(a-wd)*len,sy+Math.sin(a-wd)*len);c.lineTo(sun.x+Math.cos(a+wd)*len,sy+Math.sin(a+wd)*len);c.closePath();c.fill()}
  c.restore()}
function softShadow(c,x,y,rw,sc){c.save();c.translate(x,y);c.scale(1,.28);const r=rw*sc*1.25;const gr=c.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,'rgba(30,18,6,.5)');gr.addColorStop(.45,'rgba(30,18,6,.28)');gr.addColorStop(1,'rgba(30,18,6,0)');c.fillStyle=gr;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.restore()}
/* toz, yaprak: her cihazda yerel (ağ trafiği yok) */
const LP=[];
function landDust(f){const air=f.y<GROUND-6;if(f._air&&!air){const n=GQ==='hi'?10:5;for(let i=0;i<n;i++){const s=i%2?1:-1;LP.push({x:f.x+s*Math.random()*30,y:GROUND+2,vx:s*(60+Math.random()*120),vy:-40-Math.random()*60,life:.5+Math.random()*.3,r:5+Math.random()*7,col:'rgba(150,110,70,.45)',dust:1})}}f._air=air;
  if(f.st==='ko'&&!f._kod){f._kod=1}if(f.st!=='ko')f._kod=0}
let leaves=null;
function ambient(c,g){const dt=1/60;if(GQ==='hi'){if(!leaves){leaves=[];for(let i=0;i<9;i++)leaves.push({x:Math.random()*W,y:Math.random()*H,v:20+Math.random()*25,ph:Math.random()*6,s:.7+Math.random()*.6,col:['#5a9a3e','#8aa43a','#b07840'][i%3]})}
    const now=performance.now()/1000;for(const l of leaves){l.y+=l.v*dt;l.x+=Math.sin(now*1.3+l.ph)*0.6-0.25;if(l.y>GROUND+20){l.y=-10;l.x=Math.random()*W}c.save();c.translate(l.x,l.y);c.rotate(Math.sin(now*2+l.ph)*1.2);c.scale(l.s,l.s);c.fillStyle=l.col;c.beginPath();c.ellipse(0,0,7,3.2,0,0,7);c.fill();c.restore()}
    // rüzgârla sallanan çimen
    c.save();c.strokeStyle='#4f8a2e';c.lineWidth=2.2;for(let i=0;i<70;i++){const x=(i*14.3+7)%W,b=412+(i*7%22),h=8+(i*5%9);const sw=Math.sin(now*1.6+i*.7)*3;c.beginPath();c.moveTo(x,b);c.quadraticCurveTo(x+sw*.5,b-h*.6,x+sw,b-h);c.stroke()}c.restore()}
  for(const p of LP){p.life-=dt;p.vy+=120*dt;p.vx*=.96;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=dt*14;c.globalAlpha=Math.max(0,Math.min(1,p.life*2));c.fillStyle=p.col;c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill()}c.globalAlpha=1;
  for(let i=LP.length-1;i>=0;i--)if(LP[i].life<=0)LP.splice(i,1)}
/* hareket bulanıklığı: hızlı giderken arkada soluk izler */
function motionGhost(c,f){f._h=f._h||[];f._h.unshift([f.x,f.y]);if(f._h.length>6)f._h.pop();const sp=Math.abs(f.vx);if(sp<300||f.lying||f.st==='ko'||!f._h[4])return;
  for(const [k,al] of[[4,.12],[2,.2]]){const [hx,hy]=f._h[k];c.save();c.globalAlpha=al;drawFighter(c,f.C,hx,hy+(f.st==='ko'?-10:0),f.d,poseFor(f),'hurt',f.T,{});c.restore()}}
function swingLines(c,g){for(const f of g.f){const A=ATK[f.st];if(!A||f.t<A.a0*.6||f.t>A.a1+.06)continue;const k=f.st==='kick';const cx=f.x+f.d*(k?55:48)*f.C.h,cy=f.y+(k?-70:-128)*f.C.h;c.save();c.strokeStyle='rgba(255,255,255,.75)';c.lineCap='round';
    for(let i=0;i<3;i++){c.lineWidth=3-i*.7;c.beginPath();const r=(k?46:34)+i*9;const a0=f.d>0?-0.7:Math.PI+0.7;c.arc(cx-f.d*18,cy,r,f.d>0?a0:a0-0.9,f.d>0?a0+0.9:a0,false);c.stroke()}c.restore()}}
/* renk ayarı + kenar karartma + gren */
let grain=null;
function grade(c,g){const m=skyMix(g);c.save();
  c.globalCompositeOperation='soft-light';c.fillStyle=`rgba(255,${150-m*40|0},${90-m*30|0},${.22+m*.18})`;c.fillRect(0,0,W,H);
  if(g.round>=3&&g.phase!=='intro'){c.globalCompositeOperation='multiply';c.fillStyle='rgba(255,215,200,.18)';c.fillRect(0,0,W,H)}
  c.globalCompositeOperation='source-over';const vg=c.createRadialGradient(W/2,H*.48,H*.35,W/2,H*.5,H*.95);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,`rgba(30,12,0,${.32+(g.round>=3?.1:0)})`);c.fillStyle=vg;c.fillRect(0,0,W,H);
  if(g.phase==='ko'&&g.pt<1.3&&!g.drawRound){c.globalCompositeOperation='saturation';c.fillStyle=`rgba(128,128,128,${Math.max(0,.85-g.pt*.6)})`;c.fillRect(0,0,W,H)}
  if(GQ==='hi'){if(!grain){grain=document.createElement('canvas');grain.width=grain.height=160;const gc=grain.getContext('2d'),id=gc.createImageData(160,160);for(let i=0;i<id.data.length;i+=4){const v=Math.random()*255|0;id.data[i]=id.data[i+1]=id.data[i+2]=v;id.data[i+3]=255}gc.putImageData(id,0,0);grain.pat=c.createPattern(grain,'repeat')}
    c.globalCompositeOperation='overlay';c.globalAlpha=.05;c.translate(Math.random()*160|0,Math.random()*160|0);c.fillStyle=grain.pat;c.fillRect(-160,-160,W+320,H+320)}
  c.restore()}

/* çizim döngüsü */
function render(){const g=game;ctx.save();if(g&&g.shake>0)ctx.translate((Math.random()-0.5)*g.shake,(Math.random()-0.5)*g.shake);drawSky(ctx,g);ctx.drawImage(bg,0,0);if(GQ==='hi')godRays(ctx);
  if(!g){ctx.restore();return}
  for(const f of g.f){softShadow(ctx,f.x,GROUND+6,34*f.C.h,Math.max(0.4,1-(GROUND-f.y)/300));landDust(f)}
  if(GQ==='hi')for(const f of g.f)motionGhost(ctx,f);
  const many=g.f.length>2||g.net||g.view;
  const order=[...g.f].sort((a,b)=>(a.alive?1:0)-(b.alive?1:0));
  for(const f of order){const P=poseFor(f);const face=f.st==='ko'?'ko':f.st==='stun'?'stun':f.st==='hit'?'hurt':f.st==='special'?'special':f.st==='win'?'happy':(f.st==='punch'||f.st==='kick'||f.st==='throw')?'angry':(f.face==='stun'?'stun':'normal');
    const rot=f.st==='ko'?-Math.PI/2*f.d*Math.min(1,f.t*3):f.lying?-Math.PI/2*f.d:0;
    if((f.hideT&&f.st==='special')||f.eaten)continue;
    ctx.save();if(f.flash>0&&Math.floor(f.flash*40)%2)ctx.globalAlpha=0.55;
    if(f.alive&&(f.st==='special'||(f.meter>=100&&!f.spUsed))){ctx.save();ctx.globalAlpha=0.35+0.2*Math.sin(f.T*12);ctx.fillStyle=f.C.col;ctx.beginPath();ctx.ellipse(f.x,f.y-95*f.C.h,62*f.C.h,110*f.C.h,0,0,7);ctx.fill();ctx.restore()}
    const HN=drawFighter(ctx,f.C,f.x,f.y+(f.st==='ko'||f.lying?-10:0),f.d,f.lying?POSES.idle(0):P,f.lying?'happy':face,f.T,{rot});ctx.restore();
    if(f.slowT>0&&f.cloth>0&&f.alive&&!f.lying){for(let i=0;i<f.cloth;i++){const ox=((i*37)%5-2)*9,oy=-(i*11)-(i%2?4:0);ctx.save();ctx.translate((i<3?HN.headX:f.x)+ox,(i<3?HN.headY-18+oy*0.4:f.y-120*f.C.h+oy));ctx.rotate(((i*53)%7-3)*0.15);drawCloth(ctx,(i*2)%6,CLOTHCOL[i%CLOTHCOL.length],0.9);ctx.restore()}}
    if(f.poopT>0&&f.alive){f.poopT-=1/60;ctx.save();ctx.translate(HN.headX+f.d*6,HN.headY+4);drawPoop(ctx,.85);ctx.restore()}
    if(f.phone){ctx.save();ctx.translate(HN.hx,HN.hy-8);ctx.fillStyle='#1d1622';ctx.strokeStyle=INK;ctx.lineWidth=2;rrect(ctx,-9,-16,18,30,4);ctx.fill();ctx.stroke();ctx.fillStyle='#7cc4ff';ctx.fillRect(-6,-12,12,20);ctx.restore()}
    if(f.st==='stun'){ctx.save();ctx.fillStyle='#ffe066';ctx.strokeStyle=INK;ctx.lineWidth=2;for(let i=0;i<3;i++){const a=f.T*5+i*2.1;const x=f.x+Math.cos(a)*30,y=f.y-210*f.C.h+Math.sin(a)*8;star(ctx,x,y,7)}ctx.restore()}
    if(many&&f.alive&&!f.lying){const me=f.slot===g.me;const ty=f.y-205*f.C.h-(f.st==='stun'?22:0);ctx.save();ctx.font='700 15px Fredoka,Outfit';ctx.textAlign='center';const txt=me?'▼ SEN':f.label;const w=ctx.measureText(txt).width+14;
      ctx.fillStyle=TEAMCOL[f.team%TEAMCOL.length];ctx.strokeStyle=INK;ctx.lineWidth=2.5;rrect(ctx,f.x-w/2,ty-17,w,22,8);ctx.fill();ctx.stroke();ctx.fillStyle='#1d1622';ctx.fillText(txt,f.x,ty-1);ctx.restore()}}
  if(g.over&&g.overAt&&g.champ!=null)drawTapu(ctx,g,(performance.now()-g.overAt)/1000);
  drawFx(ctx);swingLines(ctx,g);ambient(ctx,g);
  for(const p of g.parts){ctx.globalAlpha=Math.min(1,p.life*3);if(p.heart){ctx.font='18px serif';ctx.fillText('💗',p.x,p.y)}else{ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill()}}ctx.globalAlpha=1;
  ctx.restore();grade(ctx,g);hud();if(g&&g.over&&g.overAt&&g.champ!=null)drawTapuKart(ctx,g,(performance.now()-g.overAt)/1000);
  if(g.banner){const b=g.banner;const a=Math.min(1,b.life*3);const sc=1+Math.max(0,0.25-(1.6-b.life))*2;ctx.save();ctx.globalAlpha=a;ctx.translate(W/2,H*0.42);ctx.scale(sc,sc);ctx.textAlign='center';
    ctx.font=`700 ${b.t.length>16?50:76}px Fredoka,Outfit`;ctx.lineWidth=12;ctx.strokeStyle=INK;ctx.strokeText(b.t,0,0);ctx.fillStyle=b.col||'#ffd34d';ctx.fillText(b.t,0,0);
    if(b.s){ctx.font='700 30px Fredoka,Outfit';ctx.lineWidth=8;ctx.strokeText(b.s,0,48);ctx.fillStyle='#fff8ec';ctx.fillText(b.s,0,48)}ctx.restore()}}
const TEAMCOL=['#ffcf3a','#7cc4ff','#ff8ab0','#8be05a','#d0a8ff','#ffa45c'];
function star(c,x,y,r){c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*0.45:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.closePath();c.fill();c.stroke()}
function poseFor(f){const s=f.st;if(s==='punch'||s==='kick')return POSES[s](Math.min(1,f.t/ATK[s].dur));if(s==='walk'){const p=POSES.walk(f.T);if(f.vx*f.d<0)p.lean=-0.05;return p}if(s==='ko')return POSES.hit();if(POSES[s])return POSES[s](f.T);return POSES.idle(f.T)}
function hudBar(c,f,x0,y0,bw,bh,L,big){const g=game;
  c.fillStyle=INK;rrect(c,x0-4,y0-4,bw+8,bh+8,10);c.fill();c.fillStyle='#6a2a1e';rrect(c,x0,y0,bw,bh,7);c.fill();
  const hw=bw*f.hp/f.maxHp;const gr=c.createLinearGradient(0,y0,0,y0+bh);gr.addColorStop(0,'#ffe066');gr.addColorStop(1,'#ff9a3c');c.fillStyle=f.hp/f.maxHp<0.25?'#ff5a4a':gr;
  if(hw>0){rrect(c,L?x0+bw-hw:x0,y0,hw,bh,7);c.fill()}
  c.font=`700 ${big?20:15}px Fredoka,Outfit`;c.textAlign=L?'left':'right';c.lineWidth=5;c.strokeStyle=INK;
  let nm=f.label+(f.label!==f.C.name?` · ${f.C.name}`:'')+(f.slot===g.me&&g.f.length===2&&!g.twoP?' (sen)':'');if(!f.alive)nm+=' ✖';
  c.strokeText(nm,L?x0:x0+bw,y0-7);c.fillStyle=g.f.length>2?TEAMCOL[f.team%6]:'#fff8ec';c.fillText(nm,L?x0:x0+bw,y0-7);
  const mw=big?220:Math.min(150,bw*0.7),mx=L?x0:x0+bw-mw,my=y0+bh+8,mh=big?10:7;c.fillStyle=INK;rrect(c,mx-3,my-3,mw+6,mh+6,6);c.fill();c.fillStyle='#4a3a2a';rrect(c,mx,my,mw,mh,4);c.fill();
  if(f.spUsed){c.font='700 12px Fredoka,Outfit';c.fillStyle='#c9b8a0';c.textAlign=L?'left':'right';c.fillText('özel kullanıldı',L?mx+mw+8:mx-8,my+mh)}
  else{const mwf=mw*f.meter/100;c.fillStyle=f.meter>=100?(Math.sin(performance.now()/90)>0?'#fff3a0':'#ffcf3a'):'#5ab0ff';if(mwf>0){rrect(c,L?mx:mx+mw-mwf,my,mwf,mh,4);c.fill()}
    if(f.meter>=100){c.font=`700 ${big?15:12}px Fredoka,Outfit`;c.textAlign=L?'left':'right';c.lineWidth=4;c.strokeText('ÖZEL HAZIR!',L?mx+mw+8:mx-8,my+mh+1);c.fillStyle='#ffd34d';c.fillText('ÖZEL HAZIR!',L?mx+mw+8:mx-8,my+mh+1)}}}
function winDots(c,t,x,y,L){const g=game;for(let i=0;i<2;i++){const cx=L?x-i*22:x+i*22;c.fillStyle=g.wins[t]>i?'#b07840':'rgba(0,0,0,.35)';c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.arc(cx,y,7,0,7);c.fill();c.stroke()}}
function hud(){const g=game;const c=ctx;c.save();
  if(g.f.length<=2){for(const f of g.f){const L=f.slot===0;const bw=360,x0=L?70:W-70-bw,y0=46;hudBar(c,f,x0,y0,bw,22,L,true);winDots(c,f.team,L?x0+bw-10:x0+10,y0+48,L)}}
  else{const half=Math.ceil(g.f.length/2);g.f.forEach((f,i)=>{const L=i<half;const row=L?i:i-half;const bw=330,x0=L?40:W-40-bw,y0=30+row*56;hudBar(c,f,x0,y0,bw,15,L,false)});
    if(TAKIM(g.mode)){const t0=g.f[0].team,t1=g.f[half].team;winDots(c,t0,40+330-10,30+half*56-6,true);winDots(c,t1,W-40-330+10,30+half*56-6,false)}
    else g.f.forEach((f,i)=>{const L=i<half;const row=L?i:i-half;const x0=L?40:W-40-330;winDots(c,f.team,L?x0+330-10:x0+10,30+row*56-13,L)})}
  c.fillStyle=INK;rrect(c,W/2-36,30,72,52,14);c.fill();c.fillStyle='#fff3dc';rrect(c,W/2-32,34,64,44,11);c.fill();c.fillStyle=INK;c.font='700 32px Fredoka,Outfit';c.textAlign='center';c.fillText(Math.ceil(g.time),W/2,68);
  c.restore()}

/* ---------------- çevrim içi: oda sahibi durumu yollar, diğerleri izler ---------------- */
function snapshot(){const g=game;const ev=g.evq;g.evq=[];
  return{ph:g.phase,rd:g.round,w:g.wins,tm:Math.round(g.time*10)/10,bn:g.banner,sk:Math.round(g.shake),ov:g.over?1:0,ch:g.champ,
    f:g.f.map(f=>[Math.round(f.x),Math.round(f.y),Math.round(f.vx),f.d,f.st,Math.round(f.t*100)/100,Math.round(f.hp*10)/10,Math.round(f.meter),f.spUsed?1:0,f.face,f.lying?1:0,f.phone?1:0,Math.max(0,Math.round(f.flash*100)/100),(f.hideT?1:0)|(f.eaten?2:0)|(f.poopT>0?4:0)|((f.slowT>0?(f.cloth||0):0)<<4)]),
    fx:JSON.stringify(g.fx,(k,v)=>v instanceof Fighter?{$f:v.slot}:v),ev}}
function makeView(slots,mode,me){const pos=startPositions(slots.length,mode);const f=slots.map((s,i)=>new Fighter(s.id,i,s.team,pos[i],s.label));const teams=[...new Set(f.map(x=>x.team))];
  game={view:true,f,mode,teams,round:1,wins:{},time:60,phase:'intro',pt:0,fx:[],parts:[],banner:null,shake:0,freeze:0,running:false,paused:false,me,net:false,evq:[],over:false,lastSnap:0};
  teams.forEach(t=>game.wins[t]=0);preloadVoices(slots.map(s=>s.id));return game}
function applySnap(m){const g=game;if(!g||!g.view)return;g.lastSnap=performance.now();g.phase=m.ph;g.round=m.rd;g.wins=m.w;g.time=m.tm;g.banner=m.bn;g.shake=Math.max(g.shake,m.sk);
  m.f.forEach((a,i)=>{const f=g.f[i];if(!f)return;const[x,y,vx,d,st,t,hp,me,su,fc,ly,ph,fl,hb]=a;f.hideT=hb&1?1:0;f.eaten=hb&2?1:0;if(hb&4){if(!(f.poopT>0))f.poopT=2}else f.poopT=0;f.cloth=(hb>>4)&7;f.slowT=f.cloth?1:0;f.tx=x;f.ty=y;if(Math.abs(f.x-x)>120)f.x=x;if(Math.abs(f.y-y)>120)f.y=y;f.vx=vx;f.d=d;
    if(f.st!==st){f.st=st;f.t=t}else if(Math.abs(f.t-t)>0.15)f.t=t;f.hp=hp;f.meter=me;f.spUsed=!!su;f.face=fc;f.lying=!!ly;f.phone=!!ph;f.flash=fl});
  try{const old=g.fx;g.fx=JSON.parse(m.fx,(k,v)=>v&&typeof v==='object'&&v.$f!=null?g.f[v.$f]:v)}catch(e){}
  for(const e of m.ev||[]){if(e[0]==='s')playSnd(e[1],e[2]);else if(e[0]==='p'){const[_,x,y,col,n]=e;for(let i=0;i<n;i++){const a=Math.random()*6.28,v=120+Math.random()*260;g.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,life:0.35+Math.random()*0.25,col,r:3+Math.random()*3,g:600})}}
    else if(e[0]==='q')g.parts.push(e[1]);else if(e[0]==='end'){if(!g.over)g.overAt=performance.now();g.over=true;g.champ=e[1]}}}
function updView(dt){const g=game;if(!g||!g.view)return;if(g.banner){g.banner.life-=dt;if(g.banner.life<=0)g.banner=null}if(g.shake>0)g.shake=Math.max(0,g.shake-dt*30);
  for(const p of g.parts){p.life-=dt;p.vy+=(p.g||0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}g.parts=g.parts.filter(p=>p.life>0);
  const k=Math.min(1,dt*(g.k||14));for(const f of g.f){f.t+=dt;f.T+=dt;if(f.flash>0)f.flash-=dt;if(f.tx!=null){f.x+=(f.tx-f.x)*k;f.y+=(f.ty-f.y)*k}}
  for(const e of g.fx){e.t=(e.t||0)+dt;e.life-=dt;if(e.k==='nut'){e.vy+=e.g*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.spin+=dt*14}else if(e.k==='txt')e.y-=40*dt;else if(e.k==='sevda'&&e.t>0.8)e.x+=e.d*470*dt}}

function loop(ts){requestAnimationFrame(loop);const dt=Math.min(0.05,(ts-last)/1000||0);last=ts;fpsWatch(dt);if(game){if(game.view)updView(dt);else if(game.running)update(dt)}render();if(window.onFrame)window.onFrame(dt)}
requestAnimationFrame(loop);
