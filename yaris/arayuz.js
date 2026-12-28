/* Fındık Rallisi — yarış ekranı: gösterge, güzergâh çubuğu, köy adları, isim etiketleri + hedef imleci, kontroller. */
const CSS=`
#hud{position:fixed;inset:0;z-index:5;pointer-events:none;display:none;font-family:Outfit,system-ui,sans-serif;color:#fff}
#hud.on{display:block}
#hud .pos{position:absolute;top:max(10px,env(safe-area-inset-top));left:max(60px,calc(env(safe-area-inset-left) + 60px));font:700 44px/1 Fredoka,Outfit;text-shadow:0 3px 0 rgba(0,0,0,.45)}
#hud .pos small{font-size:20px;opacity:.8}
#hud .board{position:absolute;left:max(12px,env(safe-area-inset-left));top:calc(max(10px,env(safe-area-inset-top)) + 58px);font:700 12px Outfit;display:grid;gap:2px}
#hud .board div{background:rgba(0,0,0,.34);padding:2px 8px;border-radius:7px;display:flex;gap:6px}#hud .board div.me{background:rgba(255,211,77,.5);color:#1d1408}#hud .board div.fin{opacity:.75}
#hud .route{position:absolute;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(44vw,420px);text-align:center}
#hud .route .tx{font:800 13px Outfit;text-shadow:0 2px 0 rgba(0,0,0,.5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#hud .route .bar{position:relative;height:8px;margin-top:6px;border-radius:5px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.35)}
#hud .route .bar i{position:absolute;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:rgba(255,255,255,.75)}
#hud .route .bar i.end{width:10px;height:10px;margin:-5px 0 0 -5px;background:repeating-conic-gradient(#111 0 25%,#fff 0 50%) 0 0/5px 5px;border:1px solid #fff;border-radius:2px}
#hud .route .bar b{position:absolute;top:50%;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;border:1.5px solid #000}
#hud .route .bar b.me{width:13px;height:13px;margin:-6.5px 0 0 -6.5px;background:#ffd34d;z-index:2}
#hud .nutc{position:absolute;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));display:flex;align-items:center;gap:8px;background:rgba(0,0,0,.38);padding:6px 12px 6px 8px;border-radius:16px;font:800 22px Outfit}
#hud .nutc .nb{width:96px;height:10px;border-radius:6px;background:rgba(255,255,255,.2);overflow:hidden}#hud .nutc .nb b{display:block;height:100%;width:0;background:linear-gradient(90deg,#c98a3a,#ffd34d);transition:width .2s}
#hud .nutc.full{animation:yrgl .5s infinite alternate}@keyframes yrgl{to{box-shadow:0 0 22px #ffcf3a}}
#hud .tgt{position:absolute;top:calc(max(10px,env(safe-area-inset-top)) + 50px);right:max(12px,env(safe-area-inset-right));font:800 13px Outfit;background:rgba(170,20,20,.7);padding:4px 10px;border-radius:10px;display:none}
#hud .vil{position:absolute;top:24%;left:50%;transform:translate(-50%,-50%);text-align:center;opacity:0;transition:opacity .5s;pointer-events:none}
#hud .vil b{display:block;font:700 clamp(28px,6vw,56px)/1 Fredoka,Outfit;letter-spacing:2px;text-shadow:0 4px 0 rgba(0,0,0,.45);color:#fff6dc}#hud .vil small{font:800 13px Outfit;opacity:.85;letter-spacing:3px}
#hud .spd{position:absolute;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 4px);left:50%;transform:translateX(-50%);font:900 34px/1 Outfit;text-shadow:0 3px 0 rgba(0,0,0,.45);text-align:center}
#hud .spd small{display:block;font:700 12px Outfit;opacity:.8}
#hud .msg{position:absolute;top:36%;left:50%;transform:translate(-50%,-50%);font:700 clamp(18px,3.6vw,36px) Fredoka,Outfit;color:#ffd34d;text-shadow:0 4px 0 rgba(0,0,0,.5);opacity:0;transition:opacity .25s;text-align:center;white-space:nowrap}
#hud .cnt{position:absolute;top:42%;left:50%;transform:translate(-50%,-50%);font:700 120px/1 Fredoka,Outfit;color:#fff;text-shadow:0 6px 0 rgba(0,0,0,.45);display:none}
#lbls{position:fixed;inset:0;z-index:4;pointer-events:none;overflow:hidden;font-family:Outfit,system-ui,sans-serif}
.lbl{position:absolute;left:0;top:0;transform:translate(-50%,-100%);background:rgba(10,14,10,.62);color:#fff;font:800 13px Outfit;padding:2px 9px 3px;border-radius:10px;white-space:nowrap;border:1.5px solid rgba(255,255,255,.55);text-align:center;line-height:1.15;will-change:transform}
.lbl small{display:block;font:700 10px Outfit;opacity:.85}
.lbl:after{content:'';position:absolute;left:50%;bottom:-6px;margin-left:-5px;border:5px solid transparent;border-top-color:rgba(255,255,255,.55);border-bottom:0}
.lbl.kisi{background:rgba(40,25,10,.6);border-color:#ffd34d}.lbl.seyirci{opacity:.85;font-size:11px}
.lbl.hedef{background:rgba(190,20,20,.8);border-color:#ffb3a8}.lbl.hedef:before{content:'🎯 ';}
.lbl.hazir{background:rgba(230,30,20,.92);border-color:#fff;animation:yrhd .4s infinite alternate}@keyframes yrhd{to{box-shadow:0 0 18px #ff3b30}}
.rtc{position:absolute;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;border:3px solid #ff3b30;border-radius:50%;box-shadow:0 0 0 2px rgba(0,0,0,.4);will-change:transform;display:none}
.rtc:before,.rtc:after{content:'';position:absolute;background:#ff3b30;left:50%;top:-10px;width:3px;height:84px;margin-left:-1.5px}.rtc:after{top:50%;left:-10px;height:3px;width:84px;margin:-1.5px 0 0}
#pad{position:fixed;inset:auto 0 0 0;z-index:6;display:none;justify-content:space-between;align-items:flex-end;padding:0 max(14px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));pointer-events:none}
#pad.on{display:flex}#pad .grp{display:flex;gap:12px;align-items:flex-end;pointer-events:auto}
.pb{width:84px;height:84px;border-radius:24px;background:rgba(255,255,255,.2);border:2px solid rgba(255,255,255,.45);color:#fff;display:grid;place-items:center;font:800 28px Outfit;touch-action:none;backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);user-select:none;-webkit-user-select:none}
.pb small{font-size:10px;display:block;margin-top:-6px}.pb.dn{background:rgba(255,255,255,.42)}
.pb.gas{width:96px;height:118px;background:rgba(120,220,90,.35);font-size:20px}.pb.brk{width:78px;height:78px;background:rgba(240,90,80,.32);font-size:15px}
.pb.atk{width:96px;height:64px;font-size:14px;border-radius:20px;background:rgba(120,80,40,.45);opacity:.5}.pb.atk.ready{opacity:1;background:linear-gradient(#ffe066,#ff9a3c);color:#2a1d16;border-color:#fff3a0;animation:yrgl .5s infinite alternate}
body.tiltOn #lft,body.tiltOn #rgt{opacity:.35}
@media (max-height:460px){#hud .pos{font-size:34px}.pb{width:70px;height:70px}.pb.gas{width:82px;height:98px}.pb.brk{width:64px;height:64px}.pb.atk{width:84px;height:54px}#hud .board{font-size:10.5px}}
`;
const HTML=`<div id="lbls"><div class="rtc" id="rtc"></div></div>
<div id="hud"><div class="pos" id="h-pos">6<small>/6</small></div><div class="board" id="h-board"></div>
 <div class="route"><div class="tx" id="h-rt">Çaltumar → Ötekavli</div><div class="bar" id="h-bar"></div></div>
 <div class="nutc" id="h-nut">🌰 <span id="h-nn">0</span><div class="nb"><b id="h-nb"></b></div></div><div class="tgt" id="h-tgt"></div>
 <div class="vil" id="h-vil"><small>KÖYÜ</small><b></b></div><div class="spd"><span id="h-spd">0</span><small>km/sa</small></div><div class="msg" id="h-msg"></div><div class="cnt" id="h-cnt"></div></div>
<div id="pad"><div class="grp"><div class="pb" id="lft" data-k="l">◀</div><div class="pb" id="rgt" data-k="r">▶</div></div>
 <div class="grp"><div class="pb atk" id="atk" data-k="f">🌰 SALDIR<small>10 fındık</small></div><div class="pb brk" data-k="b">FREN</div><div class="pb gas" data-k="g">GAZ</div></div></div>`;
const km=m=>m>=1000?(m/1000).toFixed(1).replace('.',',')+' km':Math.round(m/10)*10+' m';
const ek=(n,e)=>{if(/(başı|yanı)$/.test(n))return n+"'na";const v=n.toLocaleLowerCase('tr').match(/[aeıioöuü](?=[^aeıioöuü]*$)/);const son=n.slice(-1).toLocaleLowerCase('tr');const vow='aeıioöuü'.includes(son);const m={a:'a',ı:'a',o:'a',u:'a',e:'e',i:'e',ö:'e',ü:'e'};return n+"'"+(vow?'y':'')+(v?m[v[0]]:'a')};
export function setupRaceUI(Y,opt={}){const $=s=>document.querySelector(s);const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);document.body.insertAdjacentHTML('beforeend',HTML);
  const isTouch=opt.isTouch;let tilt=false,tiltSteer=0;try{tilt=localStorage.getItem('yr_tilt')==='1'}catch(e){}document.body.classList.toggle('tiltOn',tilt);
  addEventListener('deviceorientation',e=>{if(!tilt||e.beta==null)return;const ang=(screen.orientation&&screen.orientation.angle!=null)?screen.orientation.angle:(window.orientation||0);let v=ang===90?e.beta:ang===270||ang===-90?-e.beta:e.gamma;v=v/22;if(Math.abs(v)<.06)v=0;tiltSteer=Math.max(-1,Math.min(1,v))});
  const Tch={};document.querySelectorAll('#pad .pb').forEach(b=>{const k=b.dataset.k;const on=e=>{e.preventDefault();Tch[k]=true;b.classList.add('dn');Y.ac();if(k==='f')Y.input.fire=true};const off=()=>{Tch[k]=false;b.classList.remove('dn')};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)});
  const K=new Set();addEventListener('keydown',e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;K.add(e.code);if(e.code==='Space'){Y.input.fire=true;e.preventDefault()}if(/Arrow/.test(e.code))e.preventDefault()});addEventListener('keyup',e=>K.delete(e.code));addEventListener('blur',()=>{K.clear();for(const k in Tch)Tch[k]=false});
  function readInput(){const l=Tch.l||K.has('ArrowLeft')||K.has('KeyA'),r=Tch.r||K.has('ArrowRight')||K.has('KeyD');let s=(l?1:0)-(r?1:0);if(tilt&&!l&&!r)s=-tiltSteer;Y.input.steer=s;Y.input.gas=(Tch.g||K.has('ArrowUp')||K.has('KeyW'))?1:0;Y.input.brake=(Tch.b||K.has('ArrowDown')||K.has('KeyS'))?1:0}
  async function toggleTilt(){Y.ac();if(!tilt&&window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function'){try{const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted'){alert('Eğerek sürüş için hareket izni gerekiyor.');return tilt}}catch(e){return tilt}}tilt=!tilt;try{localStorage.setItem('yr_tilt',tilt?'1':'0')}catch(e){}document.body.classList.toggle('tiltOn',tilt);return tilt}
  // güzergâh çubuğu
  const bar=$('#h-bar');const T=Y.TRACK;const span=T.iFin-T.iStart;T.vil.forEach((v,i)=>{const d=document.createElement('i');if(i===8)d.className='end';d.style.left=((v.i-T.iStart)/span*100)+'%';d.title=v.name;bar.appendChild(d)});
  const dots=[];let lastVil=null,vilT=0,msgT=0;const pool=new Map();const LB=$('#lbls'),RT=$('#rtc');
  Y.onFlash(s=>{const m=$('#h-msg');m.textContent=s;m.style.opacity=1;msgT=2});
  const ui={count(n){const c=$('#h-cnt');if(n>0){c.style.display='block';c.textContent=n}else{c.textContent='BAŞLA!';setTimeout(()=>c.style.display='none',700)}},finish:opt.onFinish||(()=>{}),
    hud(R){const me=R.me,list=R.order||R.cars,rk=list.indexOf(me)+1;$('#h-pos').innerHTML=`${rk}<small>/${R.cars.length}</small>`;
      $('#h-nn').textContent=me.nuts;$('#h-nb').style.width=Math.min(100,me.nuts*10)+'%';$('#h-nut').classList.toggle('full',me.nuts>=10);$('#atk').classList.toggle('ready',me.nuts>=10);$('#h-spd').textContent=Math.round(Math.abs(me.v)*3.6);
      $('#h-board').innerHTML=list.map((c,i)=>`<div class="${c.me?'me':''}${c.finished?' fin':''}"><b>${i+1}</b>${c.label}${c.finished?' 🏁':''}</div>`).join('');
      const W=Y.where(me.si);$('#h-rt').textContent=me.finished?'Ötekavli · finiş!':W.next?`${ek(W.next.name)} ${km((W.next.i-me.si)*T.seg)} · Ötekavli ${km(W.left)}`:`Ötekavli ${km(W.left)}`;
      while(dots.length<R.cars.length){const b=document.createElement('b');bar.appendChild(b);dots.push(b)}R.cars.forEach((c,i)=>{const d=dots[i];d.className=c.me?'me':'';d.style.background=c.me?'#ffd34d':c.m.paint.color.getStyle();d.style.left=(Math.max(0,Math.min(1,(c.prog-T.iStart)/span))*100)+'%'});
      if(W.cur!==lastVil){lastVil=W.cur;if(W.cur&&R.phase==='race'){const v=$('#h-vil');v.querySelector('b').textContent=W.cur.up;v.querySelector('small').textContent=W.cur.i===T.iFin?'FİNİŞ KÖYÜ':'KÖYÜ';v.style.opacity=1;vilT=2.2}}
      const dt=1/60;if(vilT>0){vilT-=dt;if(vilT<=0)$('#h-vil').style.opacity=0}if(msgT>0){msgT-=dt;if(msgT<=0)$('#h-msg').style.opacity=0}},
    labels(arr){const seen=new Set();let tg=null;for(const L of arr){seen.add(L.key);let el=pool.get(L.key);if(!el){el=document.createElement('div');el.className='lbl';LB.appendChild(el);pool.set(L.key,el)}
        const cls='lbl '+(L.cls||'');if(el.className!==cls)el.className=cls;const html=L.text+(L.sub?`<small>${L.sub}</small>`:'');if(el._h!==html){el.innerHTML=html;el._h=html}
        const sc=Math.max(.62,Math.min(1.15,26/Math.max(8,L.d)));el.style.transform=`translate(${L.x}px,${L.y}px) translate(-50%,-100%) scale(${sc})`;el.style.display='';if(L.cls&&L.cls.includes('hedef'))tg=L}
      for(const[k,el]of pool)if(!seen.has(k))el.style.display='none';
      if(tg){RT.style.display='block';RT.style.transform=`translate(${tg.x}px,${tg.y+Math.max(22,60-tg.d*.6)}px) scale(${Math.max(.5,Math.min(1.1,30/Math.max(10,tg.d)))})`;RT.style.borderColor=tg.cls.includes('hazir')?'#ff3b30':'rgba(255,90,80,.7)';$('#h-tgt').style.display='block';$('#h-tgt').textContent=(tg.cls.includes('hazir')?'🎯 Saldır: ':'🎯 Hedef: ')+tg.text}else{RT.style.display='none';$('#h-tgt').style.display='none'}}};
  function showHUD(on){$('#hud').classList.toggle('on',on);$('#pad').classList.toggle('on',on&&isTouch);$('#lbls').style.display=on?'':'none'}
  return{ui,readInput,showHUD,toggleTilt,get tilt(){return tilt}}}
