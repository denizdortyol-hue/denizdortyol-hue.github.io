/* Aile Oyun Salonu · oda sunucusu
   Her oda bir Durable Object: oyunu telefon yerine sunucu yönetir. Oyun kuralları tarayıcıdakiyle aynı motor dosyasından gelir.
   Telefonlar WebSocket ile bağlanır; oda sahibinin telefonu kilitlense ya da interneti gitse de oyun sürer. */
import { MOTORLAR } from './motorlar.js';

const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const BOTNAMES = ['Bilgisayar Ali', 'Bilgisayar Ayşe', 'Bilgisayar Can', 'Bilgisayar Elif'];
const AUTO_CLOSE = 4 * 60 * 1000;      /* oyun bitince oda 4 dk sonra kapanır */
const IDLE_DROP = 12 * 3600 * 1000;    /* kimse yoksa oda 12 saat sonra silinir */
const HOST_SWAP = 45 * 1000;           /* oda sahibi bu kadar yoksa yönetim odadaki başka birine geçer */
const OFF_AFTER = 20 * 1000;           /* bu kadar ses gelmeyen oyuncu "bağlantı yok" görünür */
const MAX_MSG = 32 * 1024;

export class Oda {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env;
    this.socks = new Map();   /* ws -> {pid} */
    this.H = null; this.loaded = false; this.loop = null; this.dirty = false; this.savedAt = 0;
  }

  async load() {
    if (this.loaded) return; this.loaded = true;
    const s = await this.ctx.storage.get('oda');
    if (s && s.key && MOTORLAR[s.key] && !s.st.closed) this.H = kur(this, s.key, s.st.code, null, null, s);
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket bekleniyor', { status: 426 });
    await this.load();
    const key = url.searchParams.get('oyun'), code = url.searchParams.get('kod');
    const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
    server.accept();
    const info = { pid: null, key, code };
    this.socks.set(server, info);
    server.addEventListener('message', ev => { try { this.onWs(server, info, ev.data) } catch (e) { console.error(e) } });
    const bye = () => { this.socks.delete(server); if (info.pid && this.H) this.H.sockGone(info.pid); };
    server.addEventListener('close', bye); server.addEventListener('error', bye);
    this.ensureLoop();
    return new Response(null, { status: 101, webSocket: client });
  }

  send(ws, obj) { try { ws.send(typeof obj === 'string' ? obj : JSON.stringify(obj)) } catch (e) { } }
  toPid(pid, obj) { const s = JSON.stringify(obj); for (const [ws, i] of this.socks) if (i.pid === pid) this.send(ws, s) }
  toAll(obj, except) { const s = JSON.stringify(obj); for (const [ws, i] of this.socks) if (i.pid && i.pid !== except) this.send(ws, s) }
  online(pid) { for (const i of this.socks.values()) if (i.pid === pid) return true; return false }

  onWs(ws, info, data) {
    if (typeof data !== 'string' || data.length > MAX_MSG) return;
    let m; try { m = JSON.parse(data) } catch (e) { return }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ping') { this.send(ws, { t: 'pong', now: Date.now() }); if (info.pid && this.H) this.H.ping(info.pid); return }
    if (m.t === 'hello') {
      const pid = typeof m.pid === 'string' && /^[a-z0-9]{6,20}$/.test(m.pid) ? m.pid : null;
      if (!pid) return this.send(ws, { t: 'err', msg: 'Geçersiz oyuncu.' });
      if (!this.H || this.H.st.closed) {
        if (!m.create) return this.send(ws, { t: 'err', code: 'yok', msg: 'Oda bulunamadı. Kodu kontrol et.' });
        if (!MOTORLAR[info.key]) return this.send(ws, { t: 'err', msg: 'Bu oyun sunucuda yok.' });
        const nick = clean(m.nick, 16); if (!nick) return this.send(ws, { t: 'err', msg: 'Takma adını yaz.' });
        const code = clean(info.code, 6).toUpperCase();
        info.pid = pid; this.H = kur(this, info.key, code, pid, nick, null); this.H.publish(); return;
      }
      if (m.create && this.H.st.hostPid !== pid && !this.H.st.players.some(p => p.pid === pid)) return this.send(ws, { t: 'err', code: 'dolu', msg: 'Bu oda kodu kullanımda.' });
      if (this.H.key !== info.key) return this.send(ws, { t: 'err', msg: 'Bu kod başka bir oyunun odası.' });
      info.pid = pid; this.H.onMsg(Object.assign({}, m, { pid })); return;
    }
    if (!info.pid || !this.H) return;
    m.pid = info.pid;   /* kimse başkası adına hamle yapamaz */
    this.H.onMsg(m);
  }

  ensureLoop() {
    if (this.loop) return;
    this.loop = setInterval(() => {
      try {
        if (this.H) this.H.tick();
        this.bildir();
        if (this.dirty && Date.now() - this.savedAt > 1500) this.persist();
        if (!this.socks.size && this.bOda) return;   /* listeden silinmeden durma */
        if (!this.socks.size && !this.H) { clearInterval(this.loop); this.loop = null }
        if (!this.socks.size && this.H && this.H.st.phase !== 'game') { this.persist(); clearInterval(this.loop); this.loop = null }
      } catch (e) { console.error(e) }
    }, 400);
  }

  /* açık odalar listesine haber ver: değişince (en sık saniyede bir) ve dakikada bir */
  bildir() {
    const now = Date.now(); if (now - (this.bAt || 0) < 1000) return;
    const o = this.H && !this.H.bitti ? this.H.ozet() : null, s = JSON.stringify(o);
    if (s === this.bSon && (!o || now - this.bAt < 60000)) return;
    if (!o && !this.bOda) return;
    const v = o || { ...this.bOda, sil: 1 };
    this.bSon = s; this.bAt = now; this.bOda = o ? { oyun: o.oyun, kod: o.kod } : null;
    this.env.LOBI.get(this.env.LOBI.idFromName('lobi')).fetch('https://lobi/', { method: 'POST', body: JSON.stringify(v) }).catch(() => { this.bSon = null; if (!o) this.bOda = { oyun: v.oyun, kod: v.kod } });
  }

  persist() {
    this.dirty = false; this.savedAt = Date.now();
    if (!this.H) return;
    if (this.H.bitti || this.H.st.closed) { this.ctx.storage.deleteAll().catch(() => { }); return }
    this.ctx.storage.put('oda', this.H.kayit ? this.H.kayit() : { key: this.H.key, st: this.H.st, e: this.H.E.save ? this.H.E.save() : null }).catch(() => { });
    this.ctx.storage.setAlarm(Date.now() + 15 * 60 * 1000).catch(() => { });
  }

  /* ara sıra uyan: süresi dolan odayı kapat, kimse kalmamışsa sil; oyun sürüyorsa saatleri ilerlet */
  async alarm() {
    await this.load();
    if (!this.H) { await this.ctx.storage.deleteAll(); return }
    const st = this.H.st, now = Date.now();
    if (st.closed || now - (this.H.lastAct || st.now || 0) > IDLE_DROP) { this.H.close(); await this.ctx.storage.deleteAll(); return }
    this.H.tick(); this.persist();
  }
}

const kur = (room, key, ...a) => MOTORLAR[key].Ham ? new HamHost(room, key, ...a) : new Host(room, key, ...a);

/* Çarkıfelek ve İsim Şehir: odayı baştan sona oyunun kendi motoru yönetir; burada yalnızca bağlantı, kayıt ve yönetim devri var */
/* listede görünecek özet; odada bağlı kimse yoksa ya da oyun bittiyse oda listelenmez */
function ozet(room, key, code, players, host, enCok, basladi, girilir, acildi) {
  const bagli = players.filter(p => !p.bot && room.online(p.pid)); if (!bagli.length) return null;
  const k = players.find(p => p.pid === host) || bagli[0];
  return { oyun: key, kod: code, kuran: k.nick, kisiler: players.filter(p => !p.bot).map(p => p.nick), n: players.length, enCok, basladi: basladi ? 1 : 0, girilir: girilir && players.length < enCok ? 1 : 0, acildi };
}
const HAM_KOPMA = 12 * 1000;   /* ekranı kapanan oyuncu bu kadar süre oyunda sayılır */
class HamHost {
  constructor(room, key, code, pid, nick, saved) {
    this.room = room; this.key = key; this.code = code; this.lastAct = Date.now(); this.yok = 0; this.bitti = false; this.E = {}; this.acildi = Date.now();
    const net = {
      server: true, alive: () => !this.bitti, online: p => room.online(p),
      state: (h, st) => { room.toAll({ t: 'state', st }); room.dirty = true }, to: (p, o) => room.toPid(p, o),
      addRecent: t => { this.lobi('/cark', { method: 'POST', body: JSON.stringify({ t }) }).catch(() => { }) },
      learn: (h, c, k, a) => room.toPid(h.pid, { t: 'learn', c, k, a }),
      closed: () => { this.bitti = true; room.persist(); if (room.H === this) room.H = null }
    };
    const Ham = MOTORLAR[key].Ham;
    if (key === 'isim') { this.h = new Ham(code, saved ? saved.ham.R.hostPid : pid, nick || '?', null, net); if (saved) { this.h.R = saved.ham.R; this.h.LEARN = saved.ham.learn || {} } }
    else this.h = saved ? new Ham(code, saved.ham.pid, '', saved.ham, net) : new Ham(code, pid, nick, null, net);
    if (this.h.start) this.h.start();
  }
  lobi(yol, o) { const L = this.room.env.LOBI; return L.get(L.idFromName('lobi')).fetch('https://lobi' + yol, o) }
  get st() { const h = this.h; return { code: this.code, closed: !!h.closed, hostPid: h.pid, players: h.oyuncular(), phase: h.evre === 'lobby' || h.evre === 'final' ? 'lobby' : 'game', now: this.lastAct } }
  ozet() { const h = this.h; if (h.evre === 'final') return null; return ozet(this.room, this.key, this.code, h.oyuncular(), h.pid, this.key === 'isim' ? 24 : 12, h.evre !== 'lobby', true, this.acildi) }
  kayit() { return { key: this.key, st: { code: this.code, closed: false }, ham: this.h.kayit() } }
  publish() { this.h.publish() }
  ping(pid) { this.h.onMsg({ t: 'ping', pid }) }
  sockGone(pid) { setTimeout(() => { if (!this.bitti && !this.room.online(pid)) this.h.dus(pid) }, HAM_KOPMA) }
  devret() {
    const n = this.h.oyuncular().find(p => p.pid !== this.h.pid && this.room.online(p.pid)); if (!n) return false;
    this.h.sahipYap(n.pid); this.yok = 0; this.room.toAll({ t: 'note', d: { toast: `Odayı artık ${n.nick} yönetiyor.` } }); return true
  }
  onMsg(m) {
    this.lastAct = Date.now();
    if (m.t === 'fx') { this.room.toAll({ t: 'fx', m: m.m }, m.pid); return }
    if (m.t === 'bye' && m.pid === this.h.pid && !this.devret()) { this.h.close(); return }
    /* Çarkıfelek başlarken son bir ayda çıkan bulmacaları getir */
    if (m.t === 'start' && this.key === 'cark') {
      delete m.gecmis; if (m.pid !== this.h.pid || this.basliyor) return; this.basliyor = true;
      this.lobi('/cark').then(r => r.json()).then(g => { m.gecmis = g }).catch(() => { }).then(() => { this.basliyor = false; if (!this.bitti) this.h.onMsg(m) }); return
    }
    this.h.onMsg(m);
  }
  tick() {
    const now = Date.now();
    if (this.room.online(this.h.pid)) this.yok = 0; else if (!this.yok) this.yok = now; else if (now - this.yok > HOST_SWAP && this.devret()) this.h.publish();
    if (!this.bitti) this.h.tick();
  }
  close() { this.h.close() }
}

class Host {
  constructor(room, key, code, pid, nick, saved) {
    this.room = room; this.key = key; this.code = code; this.M = MOTORLAR[key];
    const A = this.M.ayar; this.cfg = A;
    this.seen = {}; this.sentPriv = {}; this.lastAct = this.acildi = Date.now(); this.lastPub = 0;
    if (saved) { this.st = saved.st; this.st.players.forEach(p => { if (!p.bot) { p.on = false } }) }
    else this.st = { code, phase: 'lobby', hostPid: pid, ep: 0, players: [{ pid, nick, on: true, bot: false, score: 0 }], settings: Object.assign({}, A.defaults || {}), now: Date.now(), g: null, gameId: null, lobbyInfo: {}, sunucu: 1 };
    this.st.sunucu = 1;
    this.E = new this.M.Engine(this.hostApi(), saved && saved.e);
    if (pid) this.seen[pid] = Date.now();
  }
  hostApi() {
    const self = this; return {
      get players() { return self.st.players }, get settings() { return self.st.settings },
      P: pid => self.st.players.find(p => p.pid === pid),
      publish: () => self.publish(), priv: (pid, d) => self.priv(pid, d),
      note: (pid, d) => self.room.toPid(pid, { t: 'note', d }),
      hizli: m => self.room.toAll({ t: 'rt', m }), cevrimici: () => self.st.players.some(p => !p.bot && self.room.online(p.pid)),
      end: rank => self.endGame(rank), shuffle, clean, setLobbyInfo: (k, v) => { self.st.lobbyInfo[k] = v }
    }
  }
  P(pid) { return this.st.players.find(p => p.pid === pid) }
  ozet() { const st = this.st, oyunda = st.phase === 'game'; if (st.closed || (oyunda && st.result && st.result.gameId === st.gameId)) return null; return ozet(this.room, this.key, this.code, st.players, st.hostPid, this.cfg.maxPlayers || 12, oyunda, !oyunda || !this.cfg.noLateJoin, this.acildi) }
  publish() {
    const st = this.st; st.now = Date.now(); this.lastPub = st.now; st.g = this.E.pub ? this.E.pub() : null;
    this.room.toAll({ t: 'state', st });
    for (const p of st.players) {
      if (p.bot) continue; const d = this.E.privFor ? this.E.privFor(p.pid) : null; const j = JSON.stringify(d);
      if (this.sentPriv[p.pid] !== j) { this.sentPriv[p.pid] = j; this.room.toPid(p.pid, { t: 'priv', code: this.code, d }) }
    }
    this.room.dirty = true;
  }
  priv(pid, d) { this.room.toPid(pid, { t: 'priv', code: this.code, d }) }
  ping(pid) { this.seen[pid] = Date.now(); const p = this.P(pid); if (p && !p.on && !p.bot) { p.on = true; if (this.E.off) delete this.E.off[pid]; this.publish() } }
  sockGone(pid) {
    setTimeout(() => { const p = this.P(pid); if (p && p.on && !p.bot && !this.room.online(pid)) { p.on = false; this.publish() } }, 3000);
  }
  onMsg(m) {
    const st = this.st, p = this.P(m.pid), cfg = this.cfg; this.lastAct = Date.now();
    if (m.t === 'hello') {
      const nick = clean(m.nick, 16); if (!nick) return;
      this.sentPriv[m.pid] = null;
      if (p) { p.on = true; this.seen[m.pid] = Date.now(); this.publish(); return }
      const same = st.players.find(x => !x.bot && x.nick.toLocaleLowerCase('tr-TR') === nick.toLocaleLowerCase('tr-TR'));
      if (same) {
        if (!same.on || !this.room.online(same.pid)) { const o = same.pid; same.pid = m.pid; same.on = true; this.seen[m.pid] = Date.now(); if (st.hostPid === o) st.hostPid = m.pid; if (this.E.migrate) this.E.migrate(o, m.pid); this.publish(); return }
        this.room.toPid(m.pid, { t: 'err', msg: 'Bu takma ad odada kullanılıyor. Başka bir ad dene.' }); return
      }
      if (st.players.length >= (cfg.maxPlayers || 12)) { this.room.toPid(m.pid, { t: 'err', msg: `Oda dolu (en fazla ${cfg.maxPlayers} kişi).` }); return }
      if (st.phase === 'game' && cfg.noLateJoin) { this.room.toPid(m.pid, { t: 'err', msg: 'Oyun başladı. Bu el bitince oda sahibi yeni oyunu başlattığında katılabilirsin.' }); return }
      st.players.push({ pid: m.pid, nick, on: true, bot: false, score: 0 }); this.seen[m.pid] = Date.now();
      if (st.phase === 'game' && this.E.join) this.E.join(m.pid); this.publish(); return
    }
    if (!p) return; this.seen[m.pid] = Date.now();
    if (!p.on && !p.bot && m.t !== 'bye') { p.on = true; if (this.E.off) delete this.E.off[m.pid]; this.publish() }
    const host = m.pid === st.hostPid;
    if (m.t === 'close' && host) { this.close(); return }
    if (m.t === 'bye') {
      if (st.phase === 'game' && this.E.leave) { this.E.leave(m.pid); p.bot = true; p.on = true }
      else if (st.phase !== 'game') { st.players = st.players.filter(x => x.pid !== m.pid); if (this.E.removed) this.E.removed(m.pid) }
      else p.on = false;
      if (host) this.swapHost(true);
      this.publish(); return
    }
    if (m.t === 'settings' && host && st.phase === 'lobby') { const s = cfg.sanitize ? cfg.sanitize(m.s || {}, st.settings) : null; if (s) { st.settings = s; this.publish() } return }
    if (m.t === 'kick' && host && m.who !== m.pid) {
      const k = this.P(m.who); if (!k) return;
      if (st.phase === 'game' && this.E.leave && !k.bot) { this.E.leave(m.who); k.bot = true; k.on = true; this.room.toPid(m.who, { t: 'kicked' }); this.publish(); return }
      st.players = st.players.filter(x => x.pid !== m.who); if (!k.bot) this.room.toPid(m.who, { t: 'kicked' }); if (this.E.removed) this.E.removed(m.who); this.publish(); return
    }
    if (m.t === 'addbot' && host && st.phase === 'lobby' && cfg.bots) {
      if (st.players.length >= (cfg.maxPlayers || 4)) return; const used = st.players.map(x => x.nick);
      const n = BOTNAMES.find(b => !used.includes(b)) || ('Bilgisayar ' + st.players.length);
      st.players.push({ pid: 'bot' + Math.random().toString(36).slice(2, 8), nick: n, on: true, bot: true, score: 0 }); this.publish(); return
    }
    if (m.t === 'start' && host && st.phase === 'lobby') {
      const n = st.players.length; const need = cfg.canStart ? cfg.canStart(st) : (n >= (cfg.minPlayers || 1) ? null : `En az ${cfg.minPlayers} oyuncu gerekiyor.`);
      if (need) { this.room.toPid(m.pid, { t: 'note', d: { toast: need } }); return }
      st.players.forEach(x => x.score = 0); st.gameId = this.code + '-' + Date.now().toString(36); st.phase = 'game'; st.result = null; st.closeAt = 0;
      this.E.start(st.players.map(x => x.pid), st.settings); this.publish(); return
    }
    if (m.t === 'lobby' && host && st.phase === 'game') { st.phase = 'lobby'; st.closeAt = 0; if (this.E.reset) this.E.reset(); this.publish(); return }
    if (m.t === 'rt' && host && this.key !== 'dovus') { this.room.toAll({ t: 'rt', m: m.m }, m.pid); return }
    if (m.t === 'fx') { this.room.toAll({ t: 'fx', m: m.m }, m.pid); return }
    if (m.t === 'g' && typeof m.a === 'string') { this.E.onMsg(m.a, m.d || {}, p, host, st.phase); return }
  }
  /* oda sahibi uzun süre yoksa ya da ayrıldıysa, ayarları ve "başlat"ı odadaki başka biri yönetir */
  swapHost(now) {
    const st = this.st, h = this.P(st.hostPid);
    const away = !h || h.bot || (!h.on && Date.now() - (this.seen[st.hostPid] || 0) > HOST_SWAP);
    if (!now && !away) return false;
    const n = st.players.find(x => !x.bot && x.on && x.pid !== st.hostPid); if (!n) return false;
    st.hostPid = n.pid; this.room.toAll({ t: 'note', d: { toast: `Odayı artık ${n.nick} yönetiyor.` } }); return true
  }
  tick() {
    const st = this.st, now = Date.now(); let ch = false;
    for (const p of st.players) {
      if (p.bot) continue; if (!this.seen[p.pid]) this.seen[p.pid] = now;
      const live = this.room.online(p.pid);
      if (p.on && !live && now - this.seen[p.pid] > 3000) { p.on = false; ch = true }
      else if (p.on && now - this.seen[p.pid] > OFF_AFTER) { p.on = false; ch = true }
    }
    if (this.swapHost(false)) ch = true;
    if (this.E.tick && st.phase === 'game') { if (this.E.tick(now)) ch = true }
    if (st.closeAt && st.phase !== 'lobby' && now > st.closeAt && st.result && st.result.gameId === st.gameId) { this.close(); return }
    if (ch || now - this.lastPub > 10000) this.publish();
  }
  endGame(rank) { const st = this.st; for (const r of rank) { const p = this.P(r.pid); if (p) p.score = r.score } st.result = { rank, gameId: st.gameId }; st.closeAt = Date.now() + AUTO_CLOSE; this.publish() }
  close() { const st = this.st; if (st.closed) return; if (this.E.dur) this.E.dur(); st.closed = true; st.phase = 'closed'; this.room.toAll({ t: 'state', st: Object.assign({}, st, { g: null }) }); this.room.persist(); this.room.H = null }
}
