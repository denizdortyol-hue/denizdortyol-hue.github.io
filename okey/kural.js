/* Okey kuralları: taşlar, el bitirme kontrolü, bilgisayar oyuncusu */
const OK_COLS=['R','Y','B','K'];
const OK_CNAME={R:'Kırmızı',Y:'Sarı',B:'Mavi',K:'Siyah'};
const tc=id=>id[0],tn=id=>parseInt(id.slice(1,3),10),isFJ=id=>id[0]==='J';
function okDeck(){const d=[];for(const c of OK_COLS)for(let n=1;n<=13;n++)for(const k of'ab')d.push(c+String(n).padStart(2,'0')+k);d.push('J00a','J00b');return d}
function okeyOf(g){const n=tn(g)===13?1:tn(g)+1;return{c:tc(g),n}}
function isWild(id,ok){return!isFJ(id)&&tc(id)===ok.c&&tn(id)===ok.n}
function effVal(id,ok){return isFJ(id)?{c:ok.c,n:ok.n}:{c:tc(id),n:tn(id)}}
/* 14 taş geçerli bir el mi? perler (seri / aynı sayı) ya da 7 çift */
function handGroups(ids,ok){
  let J=0;const cnt={};
  for(const id of ids){if(isWild(id,ok)){J++;continue}const v=effVal(id,ok),k=v.c+v.n;cnt[k]=(cnt[k]||0)+1}
  const keys=[];for(const c of OK_COLS)for(let n=1;n<=13;n++)keys.push([c,n]);
  const get=(c,n)=>cnt[c+n]||0,dec=(c,n)=>{cnt[c+n]--},inc=(c,n)=>{cnt[c+n]=(cnt[c+n]||0)+1};
  let groups=[];
  function first(){for(const[c,n]of keys)if(get(c,n)>0)return[c,n];return null}
  function solve(j){const f=first();if(!f)return j===0||(j>=0&&groups.length>0)||j>=3;const[c,n]=f;
    dec(c,n);
    /* aynı sayı, farklı renk (3-4 taş) */
    const others=OK_COLS.filter(x=>x!==c&&get(x,n)>0);
    for(let mask=0;mask<(1<<others.length);mask++){const pick=others.filter((_,i)=>mask>>i&1);for(const size of[3,4]){const need=size-1-pick.length;if(need<0||need>j)continue;
      pick.forEach(x=>dec(x,n));groups.push({t:'set',n,cs:[c,...pick],j:need});if(solve(j-need))return true;groups.pop();pick.forEach(x=>inc(x,n))}}
    /* seri: aynı renk ardışık; 13'ten sonra 1 gelebilir (12-13-1) */
    const tryRun=(startPos,selfPos)=>{const used=[];let jj=j-(selfPos-startPos);if(jj<0)return false;
      const rec=(pos,len,jl)=>{if(len>=3){groups.push({t:'run',c,a:startPos,len,used:used.slice()});if(solve(jl))return true;groups.pop()}
        if(pos>14||len>=13||(pos===14&&startPos===1))return false;const nn=pos===14?1:pos;
        if(get(c,nn)>0){dec(c,nn);used.push(pos);if(rec(pos+1,len+1,jl))return true;used.pop();inc(c,nn)}
        if(jl>0){if(rec(pos+1,len+1,jl-1))return true}return false};
      return rec(selfPos+1,selfPos-startPos+1,jj)};
    for(let a=Math.max(1,n-j);a<=n;a++){if(tryRun(a,n))return true}
    if(n===1){for(let a=12;a>=2;a--){/* 1 seri sonunda 14 olarak: a..13 gerçek/okey, 14=bu taş */
      const L=14-a+1;let jj=j,ok=true;const took=[];for(let p=a;p<=13;p++){if(get(c,p)>0){dec(c,p);took.push(p)}else if(jj>0)jj--;else{ok=false;break}}
      if(ok){groups.push({t:'run',c,a,len:L,end1:true});if(solve(jj))return true;groups.pop()}took.forEach(p=>inc(c,p))}}
    inc(c,n);return false}
  if(solve(J))return{type:'per',groups};
  /* 7 çift */
  const vals=ids.filter(id=>!isWild(id,ok)).map(id=>{const v=effVal(id,ok);return v.c+v.n});const m={};vals.forEach(v=>m[v]=(m[v]||0)+1);
  let pairs=0,singles=0;for(const v in m){pairs+=Math.floor(m[v]/2);singles+=m[v]%2}
  if(singles<=J&&pairs+singles+Math.floor((J-singles)/2)>=7&&ids.length===14)return{type:'cift'};
  return null}
/* bilgisayar: taşın eldeki işe yararlığı */
function tileUse(id,hand,ok){if(isWild(id,ok))return 99;const v=effVal(id,ok);let s=0;
  for(const o of hand){if(o===id)continue;if(isWild(o,ok))continue;const w=effVal(o,ok);
    if(w.n===v.n&&w.c!==v.c)s+=2;if(w.c===v.c){const d=Math.abs(w.n-v.n);if(d===1)s+=3;else if(d===2)s+=1;else if((v.n===1&&w.n===13)||(v.n===13&&w.n===1))s+=2}if(w.c===v.c&&w.n===v.n)s+=1}
  return s}
function botDiscard(hand,ok){let best=null,bs=1e9;for(const id of hand){const u=tileUse(id,hand,ok)+Math.random()*.5;if(u<bs){bs=u;best=id}}return best}
function winningDiscard(hand,ok){/* 15 taştan biri atılınca kalan 14 geçerli mi */
  const order=hand.slice().sort((a,b)=>(isWild(b,ok)?1:0)-(isWild(a,ok)?1:0));
  for(const id of hand.slice().sort((a,b)=>tileUse(a,hand,ok)-tileUse(b,hand,ok))){const rest=hand.filter(x=>x!==id);if(handGroups(rest,ok))return id}return null}
if(typeof module!=='undefined')module.exports={okDeck,okeyOf,isWild,effVal,handGroups,tileUse,botDiscard,winningDiscard,tc,tn,isFJ};
