/* Fındık Rallisi — motor sesi: devir ve vites modeli, ateşleme harmonikleri, emme ve egzoz gürültüsü,
   vites geçişi, gaz kesince egzoz patlaması; lastik sürtünmesi, rüzgâr, yol uğultusu, çakıl. */
const TYPES={
  benzin:{idle:850,red:6600,gears:[9,17,26,35,46],cyl:4,harm:[1,.75,.5,.55,.28,.32,.16,.2,.1,.12,.07,.08,.05,.05],cut:[350,2600],noise:.11,pops:.4},
  spor:{idle:950,red:7400,gears:[10,19,28,37,46],cyl:6,harm:[1,.55,.62,.35,.4,.25,.22,.18,.14,.12,.1,.08,.07,.06,.05],cut:[450,3600],noise:.13,pops:1},
  dizel:{idle:750,red:4200,gears:[7,13,20,28,37,46],cyl:4,harm:[1,.85,.7,.65,.55,.5,.42,.4,.34,.3,.27,.25,.22,.2,.18,.17,.15,.14],cut:[260,1700],noise:.09,pops:0,knock:.35},
  traktor:{idle:700,red:2500,gears:[5,10,16,23,31,40,46],cyl:3,harm:[1,.9,.85,.7,.65,.55,.5,.48,.42,.4,.36,.33,.3,.28,.26,.24,.22,.2],cut:[200,1200],noise:.08,pops:0,knock:.6},
};
export function engineType(vid){return vid==='traktor'?'traktor':vid==='minibus'||vid==='pikap'?'dizel':vid==='coupe'||vid==='cabrio'?'spor':'benzin'}
let NOISE=null;function noiseBuf(a){if(NOISE)return NOISE;const n=a.sampleRate*2,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);let p=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;p=p*.92+w*.08;d[i]=w*.6+p*1.6}NOISE=b;return b}
function noiseSrc(a){const s=a.createBufferSource();s.buffer=noiseBuf(a);s.loop=true;s.start(0,Math.random()*1.5);return s}
function shaper(a,k){const ws=a.createWaveShaper();const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(x*k)/Math.tanh(k)}ws.curve=c;ws.oversample='2x';return ws}

export class EngineVoice{
  constructor(a,out,type,vol=1){this.a=a;this.T=TYPES[type]||TYPES.benzin;this.type=type;this.gear=0;this.rpm=this.T.idle;this.shiftT=0;this.lastThr=0;this.popT=0;this.vol=vol;
    const T=this.T,n=T.harm.length,re=new Float32Array(n+1),im=new Float32Array(n+1);for(let i=1;i<=n;i++){const ph=Math.random()*Math.PI*2;re[i]=Math.cos(ph)*T.harm[i-1];im[i]=Math.sin(ph)*T.harm[i-1]}
    const wave=a.createPeriodicWave(re,im,{disableNormalization:false});
    this.o1=a.createOscillator();this.o1.setPeriodicWave(wave);this.o2=a.createOscillator();this.o2.setPeriodicWave(wave);this.o2.detune.value=9;
    this.sub=a.createOscillator();this.sub.type='sine';const subG=a.createGain();subG.gain.value=.55;
    this.mix=a.createGain();this.mix.gain.value=.5;this.o1.connect(this.mix);this.o2.connect(this.mix);this.sub.connect(subG);subG.connect(this.mix);
    // ateşleme vuruntusu: genliği ateşleme frekansında titret
    this.am=a.createGain();this.am.gain.value=.7;this.amOsc=a.createOscillator();this.amOsc.type='sine';this.amDepth=a.createGain();this.amDepth.gain.value=T.knock||.18;this.amOsc.connect(this.amDepth);this.amDepth.connect(this.am.gain);
    this.mix.connect(this.am);this.dist=shaper(a,2.2);this.am.connect(this.dist);
    this.lp=a.createBiquadFilter();this.lp.type='lowpass';this.lp.Q.value=.9;this.body=a.createBiquadFilter();this.body.type='peaking';this.body.frequency.value=type==='traktor'?95:type==='dizel'?110:140;this.body.Q.value=1.1;this.body.gain.value=6;
    this.dist.connect(this.lp);this.lp.connect(this.body);
    // emme/egzoz gürültüsü
    this.nz=noiseSrc(a);this.nbp=a.createBiquadFilter();this.nbp.type='bandpass';this.nbp.Q.value=1.4;this.ng=a.createGain();this.ng.gain.value=0;this.nz.connect(this.nbp);this.nbp.connect(this.ng);
    this.out=a.createGain();this.out.gain.value=0;this.body.connect(this.out);this.ng.connect(this.out);this.pan=a.createStereoPanner?a.createStereoPanner():null;if(this.pan){this.out.connect(this.pan);this.pan.connect(out)}else this.out.connect(out);
    const t=a.currentTime;for(const o of[this.o1,this.o2,this.sub,this.amOsc])o.start(t)}
  /* hız (m/sn), gaz (0..1), yükte mi; döndürür: vites değişti mi */
  update(dt,v,thr,muted,gain=1,pan=0){const T=this.T,a=this.a,t=a.currentTime;const sp=Math.abs(v);let shifted=0;
    // otomatik vites
    const G=T.gears;if(this.shiftT>0)this.shiftT-=dt;else{if(this.gear<G.length-1&&sp>G[this.gear]*.96&&thr>.1){this.gear++;this.shiftT=.18;shifted=1}else if(this.gear>0&&sp<G[this.gear-1]*.6){this.gear--;this.shiftT=.12;shifted=-1}}
    const lo=this.gear?G[this.gear-1]*.6:0,hi=G[this.gear];let target;if(sp<1.5&&this.gear===0)target=T.idle+thr*(T.red-T.idle)*.42;else target=T.idle+(T.red-T.idle)*Math.min(1.04,(sp-lo*.4)/(hi-lo*.4));
    if(this.shiftT>0)target*=.86;this.rpm+=(target-this.rpm)*Math.min(1,dt*(this.shiftT>0?18:7));const thrEff=this.shiftT>0?.15:thr;
    const fire=this.rpm/60*(T.cyl/2),rn=(this.rpm-T.idle)/(T.red-T.idle);
    this.o1.frequency.setTargetAtTime(fire,t,.03);this.o2.frequency.setTargetAtTime(fire,t,.03);this.sub.frequency.setTargetAtTime(fire/2,t,.03);this.amOsc.frequency.setTargetAtTime(fire/2,t,.03);
    this.lp.frequency.setTargetAtTime(T.cut[0]+T.cut[1]*(.25+thrEff*.75)*(.4+rn*.9),t,.05);this.nbp.frequency.setTargetAtTime(500+this.rpm*.35,t,.05);
    this.ng.gain.setTargetAtTime(muted?0:T.noise*(.25+thrEff)*(.3+rn)*gain*this.vol,t,.05);
    this.out.gain.setTargetAtTime(muted?0:(.12+thrEff*.1+rn*.06)*gain*this.vol,t,.06);if(this.pan)this.pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,pan)),t,.1);
    // gaz kesilince egzoz patlaması
    if(!muted&&T.pops&&this.lastThr>.6&&thr<.2&&rn>.5)this.popT=.5;this.lastThr=thr;if(this.popT>0){this.popT-=dt;if(Math.random()<dt*14*T.pops)this.pop(gain)}
    return shifted}
  pop(gain){const a=this.a,t=a.currentTime;const s=a.createBufferSource();s.buffer=noiseBuf(a);const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=180+Math.random()*300;f.Q.value=2;const g=a.createGain();g.gain.setValueAtTime(.28*gain*this.vol,t);g.gain.exponentialRampToValueAtTime(.001,t+.07);s.connect(f);f.connect(g);g.connect(this.pan||this.out.context.destination);s.start(t,Math.random());s.stop(t+.08)}
  stop(){const t=this.a.currentTime;this.out.gain.setTargetAtTime(0,t,.05);setTimeout(()=>{try{for(const o of[this.o1,this.o2,this.sub,this.amOsc,this.nz])o.stop()}catch(e){}try{(this.pan||this.out).disconnect()}catch(e){}},400)}}

/* lastik, rüzgâr, yol uğultusu ve çakıl */
export class RoadSounds{constructor(a,out){this.a=a;const mk=(type,f,q)=>{const s=noiseSrc(a),fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=a.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(out);return g};
    this.skid=mk('bandpass',1500,5);this.wind=mk('lowpass',700,.5);this.rumble=mk('lowpass',140,.7);this.gravel=mk('bandpass',2800,.8)}
  update(sp,slip,off,muted){const t=this.a.currentTime,m=muted?0:1;this.skid.gain.setTargetAtTime(m*Math.min(.16,Math.max(0,slip-2.5)*.035)*(sp>6?1:0),t,.05);this.wind.gain.setTargetAtTime(m*Math.min(.12,sp*sp*.00005),t,.1);
    this.rumble.gain.setTargetAtTime(m*Math.min(.22,sp*.006),t,.1);this.gravel.gain.setTargetAtTime(m*(off&&sp>3?Math.min(.12,sp*.005):0),t,.06)}
  stop(){for(const g of[this.skid,this.wind,this.rumble,this.gravel])g.gain.setTargetAtTime(0,this.a.currentTime,.05)}}
