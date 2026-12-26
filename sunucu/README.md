# Aile Oyun Salonu sunucusu

Çok oyunculu oyunlar (Bilgi Yarışması, Okey, 101 Okey, Pişti, Son Kart, Blackjack, Rulet, Taş Dizme, Türkiye Emlak, Kelime Avı, Kelime Zinciri, Çarkıfelek, İsim Şehir, ÖteKavli Kapışması) bu sunucuda çalışır.
Her oda bir Cloudflare Durable Object'tir; oyun kuralları sayfaların kullandığı `<oyun>/motor.js` dosyalarının aynısıdır.

- Yükleme: `main`'e her gönderimde GitHub Actions (`.github/workflows/sunucu.yml`) otomatik yükler ve adresi `ortak/sunucu.js`'e yazar.
- Yerelde deneme: `npm i && npx wrangler dev`, sonra oyunu `?sunucu=ws://127.0.0.1:8787` ile aç.
- Sunucuya ulaşılamazsa oyunlar kendiliğinden eski yönteme (oda sahibinin telefonu + açık MQTT sunucuları) döner.
- Ücretsiz plan yeter: ailenin günlük oyun trafiği, Cloudflare'in ücretsiz sınırlarının çok altında kalır.
- İsim Şehir sayfası ayrı depodadır (isim-sehir); kuralları ve sözlüğü buradaki `isim/` klasöründen alır.
- ÖteKavli Kapışması: dövüş `dovus/oyun.js` ile sunucuda hesaplanır (`hazirla.mjs` yüklemeden önce paketler).
