/* Gemini ile üretilen görseller repoya eklendikçe ilgili değeri true yapın. Görsel yokken CSS ile çizilen doku kullanılır. */
window.GORSEL={
  kece:false,   // img/doku-kece.webp  (512x512, kenarları birleşen keçe dokusu)
  ahsap:false   // img/doku-ahsap.webp (1024x512, kenarları birleşen ahşap dokusu)
};
(function(){var h=document.documentElement,g=window.GORSEL;if(g.kece)h.classList.add('has-kece');if(g.ahsap)h.classList.add('has-ahsap')})();
