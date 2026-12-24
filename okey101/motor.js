/* 101 Okey · oyun motoru — aynı dosya hem tarayıcıda hem oyun sunucusunda çalışır.
   Kurallar ve Engine kural.js içinde (K101); burada sunucunun ve sayfanın kullandığı oda ayarları var. */
(function(kok){
function motor(Oda,K101){
  const {Engine}=K101;
  const ayar={key:'okey101',sunucu:true,maxPlayers:4,minPlayers:4,bots:true,noLateJoin:true,defaults:{hands:5,timer:true,acilis:'normal'},
    canStart:S=>S.players.length<4?`101 Okey 4 kişiyle oynanır. ${4-S.players.length} yer boş; "Bilgisayar ekle"ye bas.`:null,
    sanitize(s,o){const r={...o};if([1,3,5,7,11].includes(+s.hands))r.hands=+s.hands;if(s.acilis==='normal'||s.acilis==='katla')r.acilis=s.acilis;if(typeof s.timer==='boolean')r.timer=s.timer;return r}};
  return {Engine,ayar,K101};
}
if(typeof module==='object'&&module.exports)module.exports=(Oda)=>motor(Oda,require('./kural.js'));
else (kok.MOTOR=kok.MOTOR||{}).okey101=(Oda)=>motor(Oda,kok.K101);
})(typeof self!=='undefined'?self:this);
