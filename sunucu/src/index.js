/* Aile Oyun Salonu sunucusu: /oda?oyun=bq&kod=ABC12 adresine gelen WebSocket'i o odanın Durable Object'ine yollar */
import { MOTORLAR } from './motorlar.js';
export { Oda } from './oda.js';
export { Lobi } from './lobi.js';

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/saglik') return new Response(JSON.stringify({ ok: true, oyunlar: Object.keys(MOTORLAR) }), { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } });
    if (url.pathname === '/odalar' && req.method === 'GET') return env.LOBI.get(env.LOBI.idFromName('lobi')).fetch('https://lobi/');
    if (url.pathname === '/oda') {
      const oyun = url.searchParams.get('oyun') || '', kod = (url.searchParams.get('kod') || '').toUpperCase();
      let var_; try { var_ = !!MOTORLAR[oyun] } catch (e) { console.error('motor kurulamadı', oyun, e && e.stack || e); return new Response('motor kurulamadı', { status: 500 }) }
      if (!var_ || !/^[A-Z0-9]{4,6}$/.test(kod)) return new Response('geçersiz oda', { status: 400 });
      const id = env.ODA.idFromName(oyun + ':' + kod);
      return env.ODA.get(id).fetch(req);
    }
    return new Response('Aile Oyun Salonu sunucusu', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};
