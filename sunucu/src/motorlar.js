/* Sunucuda çalışan oyunlar: her biri sayfanın kullandığı motor dosyasının aynısı.
   Motorlar ilk kullanıldıklarında kurulur (sözlüklü oyunlar her odada değil, gerektiğinde hazırlanır). */
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const ODA = { clean, shuffle };

import bilgi from '../../bilgi/motor.js';
import dizme from '../../dizme/motor.js';
import pisti from '../../pisti/motor.js';
import sonkart from '../../sonkart/motor.js';
import blackjack from '../../blackjack/motor.js';
import rulet from '../../rulet/motor.js';
import okey from '../../okey/motor.js';
import okey101 from '../../okey101/motor.js';
import kelime from '../../kelime/motor.js';
import zincir from '../../zincir/motor.js';
import emlak from '../../emlak/motor.js';
import cark from '../../carkifelek/motor.js';
import bulmaca from '../../carkifelek/puzzles.js';
import isim from '../../isim/motor.js';
import isimSozluk from '../../isim/dict.json';
import dovus from '../../dovus/motor.js';
import cekirdek from './uretilen/dovus-cekirdek.js';
import sozluk from '../../kelime/sozluk.txt';
import kelimeOrtak from '../../kelime/ortak.txt';
import zKelimeler from '../../zincir/kelimeler.txt';
import zBot from '../../zincir/bot.txt';

const KUR = {
  bq: () => bilgi(ODA), dizme: () => dizme(ODA), pisti: () => pisti(ODA), sonkart: () => sonkart(ODA), blackjack: () => blackjack(ODA), rulet: () => rulet(ODA), okey: () => okey(ODA), okey101: () => okey101(ODA),
  kelime: () => kelime(ODA, { metin: [sozluk, kelimeOrtak] }), zincir: () => zincir(ODA, { metin: [zKelimeler, zBot] }),
  /* kendi oda düzeni olan oyunlar: motor bütün odayı yönetir (oda.js → HamHost) */
  cark: () => ({ Ham: cark(bulmaca.PUZ, bulmaca.PUZ_CATS).Host }), isim: () => { const M = isim(async () => isimSozluk); return { Ham: M.Host } },
  dovus: () => { const { CH, IDS } = cekirdek(); return dovus(ODA, { CH, IDS, cekirdek }) },
  emlak: () => ({ Engine: emlak.Motor, ayar: emlak.ayar }),
};
const hazir = {};
export const OYUNLAR = Object.keys(KUR);
export const MOTORLAR = new Proxy({}, {
  get(_, k) { if (typeof k !== 'string' || !KUR[k]) return undefined; if (!hazir[k]) { const M = KUR[k](); hazir[k] = { Engine: M.Engine, ayar: M.ayar, Ham: M.Ham } } return hazir[k] },
  has(_, k) { return !!KUR[k] }, ownKeys() { return OYUNLAR }, getOwnPropertyDescriptor(_, k) { return KUR[k] ? { enumerable: true, configurable: true } : undefined }
});
