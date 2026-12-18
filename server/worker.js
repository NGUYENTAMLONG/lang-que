// The rooms where friends walk about together (js/online.js is the other end). One Durable Object a room, named by the code in the
// invite link. Nothing here keeps a clock running: a room where nobody stirs is asleep and costs nothing, so whatever must
// outlive a nap is in the sockets' attachments (who, where) or in storage (the sky).
import { DurableObject } from 'cloudflare:workers';

const MOST = 20, SECONDS_PER_HOUR = 9, GONE = 150_000, LINES = 8, LOOKS = 8, SAY = 120;   // GONE: ms without a ping; the rest as in the game
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;   // false for NaN too
const whole = (v, n) => Number.isInteger(v) && v >= 0 && v < n;

/** A place and where they are bound from there, or null if it is nowhere in the game. Indoors is a spot of its own far off (AWAY in js/rooms.js). */
function way({ x, z, tx, tz, place, v }) {
  if (typeof place !== 'string' || !/^[A-Za-z0-9]{0,16}$/.test(place)) return null;
  const ok = place ? (a, b) => num(a, -30, 30) && num(b, 570, 630) : (a, b) => num(a, -105, 157) && num(b, -70, 48);
  return ok(x, z) && ok(tx, tz) ? { x, z, tx, tz, place, v: num(v, 0.5, 2.5) ? v : 1 } : null;   // v: how fast, as a multiple of the usual
}
const skyOf = (s) => (s && num(s.hour, 0, 24) && num(s.rain, 0, 1) && num(s.wind, 0, 1) && typeof s.auto === 'boolean' ? { hour: s.hour, rain: s.rain, wind: s.wind, auto: s.auto } : null);
/** One line of at most n letters, with nothing in it that hides, turns the writing round or piles marks up to the ceiling. */
const clean = (s, n) => [...(typeof s === 'string' ? s.slice(0, 300) : '').normalize('NFC').replace(/\s+/g, ' ').replace(/\p{C}/gu, '').replace(/(\p{M}{2})\p{M}+/gu, '$1').trim()].slice(0, n).join('').trim();

export default {
  async fetch(req, env) {
    const code = new URL(req.url).pathname.match(/^\/phong\/([a-z0-9]{16})$/)?.[1];
    if (!code || req.headers.get('Upgrade') !== 'websocket') return new Response('Không có gì ở đây.', { status: 404 });
    if (!(await env.DOOR.limit({ key: req.headers.get('CF-Connecting-IP') ?? '' })).success) return new Response('Từ từ thôi, một phút nữa hãy thử lại.', { status: 429 });   // nobody opens rooms by the hundred
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.pace = new WeakMap(); this.said = new WeakMap(); this.swept = 0; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }

  fetch() {
    this.sweep(); if (this.ctx.getWebSockets().length >= MOST * 2) return new Response('Phòng đang quá tải.', { status: 503 });
    const { 0: client, 1: server } = new WebSocketPair(); this.ctx.acceptWebSocket(server); server.serializeAttachment({ seen: Date.now() });
    return new Response(null, { status: 101, webSocket: client });
  }

  people() { return this.ctx.getWebSockets().map((ws) => [ws, ws.deserializeAttachment()]).filter(([, a]) => a?.id); }
  tell(m, but) { const s = JSON.stringify(m); for (const [ws] of this.people()) if (ws !== but) try { ws.send(s); } catch { /* closing: webSocketClose follows */ } }
  public({ id, name, look, at, x, z, tx, tz, place, v }) { return { id, name, look, x, z, tx, tz, place, v, age: (Date.now() - at) / 1000 }; }
  sky() { const s = this.ctx.storage.kv.get('sky'); return s && { hour: (s.hour + (s.auto ? (Date.now() - s.at) / 1000 / SECONDS_PER_HOUR : 0)) % 24, rain: s.rain, wind: s.wind, auto: s.auto }; }

  async drop(ws, code = 1000, why = '') {
    const { id } = ws.deserializeAttachment() || {}; ws.serializeAttachment({});
    try { ws.close(code, why); } catch { /* closed already */ }
    if (id) { this.tell({ t: 'left', id }); if (!this.people().length) await this.ctx.storage.deleteAll(); }
  }
  /** Whoever lost their line without a goodbye is taken out when somebody else stirs. */
  sweep() {
    const now = Date.now(); if (now - this.swept < 30_000) return; this.swept = now;
    for (const ws of this.ctx.getWebSockets()) if (now - Math.max(ws.deserializeAttachment()?.seen ?? 0, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0) > GONE) this.drop(ws, 4000, 'gone');
  }

  async webSocketMessage(ws, raw) {
    const now = Date.now(), me = ws.deserializeAttachment() || {}, p = this.pace.get(ws);
    if (!p || now - p.t > 1000) this.pace.set(ws, { t: now, n: 1 }); else if (++p.n > 20) return this.drop(ws, 1008, 'too fast');
    let m; try { m = typeof raw === 'string' && raw.length < 600 && JSON.parse(raw); } catch { /* m stays undefined */ }
    if (!m || typeof m !== 'object') return this.drop(ws, 1008, 'bad message');
    this.sweep();

    if (m.t === 'join' && !me.id) {
      const w = way(m), sky = skyOf(m.sky); if (!w || !sky || !whole(m.look, LOOKS) || typeof m.key !== 'string' || !/^[a-z0-9]{16}$/.test(m.key)) return this.drop(ws, 1008, 'bad message');
      for (const [old, a] of this.people()) if (a.key === m.key) await this.drop(old, 4001, 'came back on another line');
      const all = this.people(); if (all.length >= MOST) return this.drop(ws, 4002, 'full');
      const you = { id: Math.max(0, ...all.map(([, a]) => a.id)) + 1, key: m.key, name: clean(m.name, 16) || 'Khách', look: m.look, seen: now, at: now, ...w };
      if (!this.ctx.storage.kv.get('sky')) this.ctx.storage.kv.put('sky', { ...sky, at: now });   // the first one in brings the weather
      ws.serializeAttachment(you); ws.send(JSON.stringify({ t: 'room', you: you.id, name: you.name, sky: this.sky(), all: all.map(([, a]) => this.public(a)) })); this.tell({ t: 'join', ...this.public(you) }, ws);
      return;
    }
    if (!me.id) return this.drop(ws, 1008, 'join first');
    if (m.t === 'go') { const w = way(m); if (!w) return this.drop(ws, 1008, 'bad message'); ws.serializeAttachment({ ...me, ...w, seen: now, at: now }); this.tell({ t: 'go', id: me.id, ...w }, ws); }
    else if (m.t === 'hop') this.tell({ t: 'hop', id: me.id }, ws);
    else if (m.t === 'hi' && whole(m.i, LINES)) this.tell({ t: 'hi', id: me.id, i: m.i }, ws);
    else if (m.t === 'chat') {   // passed on to everybody, whoever said it too, and kept nowhere
      const s = clean(m.s, SAY), said = (this.said.get(ws) ?? []).filter((t) => now - t < 10_000); if (!s || said.length >= 6) return;
      this.said.set(ws, [...said, now]); this.tell({ t: 'chat', id: me.id, s });
    }
    else if (m.t === 'sky' && skyOf(m.sky)) { this.ctx.storage.kv.put('sky', { ...skyOf(m.sky), at: now }); this.tell({ t: 'sky', sky: this.sky() }, ws); }
    else return this.drop(ws, 1008, 'bad message');
  }
  webSocketClose(ws) { return this.drop(ws); }
  webSocketError(ws) { return this.drop(ws); }
}
