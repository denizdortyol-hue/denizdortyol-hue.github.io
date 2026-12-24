/* ÖteKavli Kapışması'nın dövüş çekirdeğini sunucuya hazırlar: ../dovus/oyun.js dosyasını olduğu gibi alır,
   ekran ve ses yerine boş parçalar vererek bir işlevin içine sarar. Böylece kurallar tek dosyada kalır.
   wrangler her yüklemeden önce kendiliğinden çalıştırır (wrangler.toml → build). */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const kok = new URL('.', import.meta.url);
const src = readFileSync(new URL('../dovus/oyun.js', kok), 'utf8');
mkdirSync(new URL('src/uretilen/', kok), { recursive: true });
writeFileSync(new URL('src/uretilen/dovus-cekirdek.js', kok), `/* KENDİLİĞİNDEN ÜRETİLİR (hazirla.mjs) — elle değiştirme; kaynak: dovus/oyun.js */
const bos = new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : bos, apply: () => bos, construct: () => bos, set: () => true });
export default function cekirdek() {
const window = {}, document = { querySelector: () => bos, querySelectorAll: () => [], createElement: () => bos, addEventListener() { } };
const localStorage = { getItem: () => null, setItem() { } }, location = { search: '' }, addEventListener = () => { }, requestAnimationFrame = () => 0, matchMedia = () => ({ matches: false });
${src}
return { CH, IDS: Object.keys(CH), newMatch, update, snapshot, get game() { return game } };
}
`);
