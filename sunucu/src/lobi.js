/* Aile Oyun Salonu · açık odalar listesi
   Tek bir Durable Object: her oda değişince ve dakikada bir kendini bildirir; ana sayfa /odalar adresinden okur. */
const OMUR = 150 * 1000;   /* bu kadar süredir haber gelmeyen oda listeden düşer */
export class Lobi {
  constructor(ctx) { this.ctx = ctx }
  async fetch(req) {
    const now = Date.now();
    const yol = new URL(req.url).pathname;
    /* Çarkıfelek'te çıkan bulmacalar: bütün odalar ortak, 30 gün saklanır */
    if (yol === '/cark') {
      const g = (await this.ctx.storage.get('cark')) || {};
      if (req.method === 'POST') { const { t } = await req.json(); for (const k in g) if (now - g[k] > 30 * 86400e3) delete g[k]; if (t) g[String(t).slice(0, 80)] = now; await this.ctx.storage.put('cark', g) }
      return Response.json(g);
    }
    if (req.method === 'POST') {
      const o = await req.json(), k = 'o:' + o.oyun + ':' + o.kod;
      if (o.sil) await this.ctx.storage.delete(k); else await this.ctx.storage.put(k, { ...o, at: now });
      return new Response('ok');
    }
    const hepsi = await this.ctx.storage.list({ prefix: 'o:', limit: 200 }), odalar = [], eski = [];
    for (const [k, o] of hepsi) { if (now - o.at > OMUR) eski.push(k); else { const { at, ...r } = o; odalar.push(r) } }
    if (eski.length) await this.ctx.storage.delete(eski.slice(0, 128));
    odalar.sort((a, b) => (a.basladi - b.basladi) || (b.acildi - a.acildi));
    return Response.json({ odalar }, { headers: { 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });
  }
}
