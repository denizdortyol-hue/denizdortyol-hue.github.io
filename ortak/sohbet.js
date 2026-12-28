/* Aile Oyun Salonu · oyun içi sohbet ve sesli sohbet KAPALI (ekranı küçültüyordu).
   Oyunlar bu dosyayı yüklemeye devam eder; burada hiçbir düğme çizilmez.
   Eski sürümlerden gelen sohbet / ses mesajları sessizce yutulur, ekrana bir şey düşmez. */
(function(){
if(window.Sohbet)return;
window.Sohbet={init(){},recv(m){return!!(m&&(m.k==='chat'||m.k==='v'))},room(){},EMO:[]};
})();
