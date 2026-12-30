// The rooms where friends walk about together (js/online.js is the other end). One Durable Object a room, named by the code in the
// invite link. Nothing here keeps a clock running: a room where nobody stirs is asleep and costs nothing, so whatever must
// outlive a nap is in the sockets' attachments (who, where) or in storage (the sky).
import { DurableObject } from 'cloudflare:workers';

const MOST = 20, SECONDS_PER_HOUR = 9, GONE = 150_000, LINES = 8, LOOKS = 8, SAY = 120, EMOTES = 8;   // GONE: ms without a ping; the rest as in the game
/** The games a room plays together (js/contest.js): wait = the count before it starts, most = how long it may go on, least = players it needs; a race ends at x = line, never sooner than soonest after the start. */
const QUIZ = { wait: 5_000, most: 120_000, least: 1, soonest: 5_000, quiz: true };   // the classrooms' quizzes (js/house.js): ten answers right, the first done wins
/** Two-player games in a house (js/duel.js): cờ gánh moves in turn, a point 0-24 to a point; đấu võ shows both blows at once, 0-2. */
const DUELS = ['co', 'vo'], ASKED = 60_000;
const GAMES = { babi: { wait: 10_000, most: 150_000, least: 2 }, boi: { wait: 5_000, most: 90_000, least: 1, line: 56, soonest: 8_000 }, thuyen: { wait: 5_000, most: 120_000, least: 1, line: 136, soonest: 10_000 }, ...Object.fromEntries(['van', 'chu', 'tinh'].map((k) => [k, QUIZ])) };
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;   // false for NaN too
const whole = (v, n) => Number.isInteger(v) && v >= 0 && v < n;

/** A place and where they are bound from there, or null if it is nowhere in the game. Indoors is a spot of its own far off (AWAY in js/rooms.js). */
function way({ x, z, tx, tz, place, v }) {
  if (typeof place !== 'string' || !/^[A-Za-z0-9]{0,16}$/.test(place)) return null;
  const ok = place ? (a, b) => num(a, -30, 30) && num(b, 570, 630) : (a, b) => num(a, -105, 157) && num(b, -70, 48);
  return ok(x, z) && ok(tx, tz) ? { x, z, tx, tz, place, v: num(v, 0.5, 2.5) ? v : 1 } : null;   // v: how fast, as a multiple of the usual
}
/** Over: out of time, or nobody left to catch (everybody home, for a race). */
const ended = (g, now, here) => !g || now >= g.end || (g.kind === 'babi' ? !here.includes(g.it) || g.players.every((id) => id === g.it || g.caught.includes(id) || !here.includes(id)) : g.players.every((id) => g.done.some((d) => d.id === id) || !here.includes(id)));
const near = (a, b) => a.place === b.place && Math.min(...[[a.x, a.z], [a.tx, a.tz]].flatMap(([x, z]) => [[b.x, b.z], [b.tx, b.tz]].map(([u, v]) => Math.hypot(x - u, z - v)))) < 6;   // where they were and where they were bound: the server knows no more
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
  /** The one somebody is talking to, by id, and nobody else. */
  to(id, m) { const ws = this.people().find(([, a]) => a.id === id)?.[0]; try { ws?.send(JSON.stringify(m)); } catch { /* closing */ } }
  duels() { return this.ctx.storage.kv.get('duels') ?? []; }
  game(now = Date.now()) { const g = this.ctx.storage.kv.get('game'); return ended(g, now, this.people().map(([, a]) => a.id)) ? null : g; }
  sky() { const s = this.ctx.storage.kv.get('sky'); return s && { hour: (s.hour + (s.auto ? (Date.now() - s.at) / 1000 / SECONDS_PER_HOUR : 0)) % 24, rain: s.rain, wind: s.wind, auto: s.auto }; }

  async drop(ws, code = 1000, why = '') {
    const { id } = ws.deserializeAttachment() || {}; ws.serializeAttachment({});
    try { ws.close(code, why); } catch { /* closed already */ }
    if (id) {
      const d = this.duels(), mine = d.find((q) => q.a === id || q.b === id); if (mine) { this.ctx.storage.kv.put('duels', d.filter((q) => q !== mine)); this.to(mine.a === id ? mine.b : mine.a, { t: 'quit', by: id }); }
      this.tell({ t: 'left', id }); if (!this.people().length) await this.ctx.storage.deleteAll(); }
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
      ws.serializeAttachment(you); ws.send(JSON.stringify({ t: 'room', you: you.id, name: you.name, sky: this.sky(), all: all.map(([, a]) => this.public(a)), game: this.game(now), now })); this.tell({ t: 'join', ...this.public(you) }, ws);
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
    else if (m.t === 'emote' && whole(m.i, EMOTES)) this.tell({ t: 'emote', id: me.id, i: m.i }, ws);
    else if (m.t === 'play' && GAMES[m.kind]) {   // one game at a time; whoever is in the room when it starts plays
      const all = this.people(), G = GAMES[m.kind]; if (this.game(now) || all.length < G.least) return;
      const players = all.map(([, a]) => a.id), g = { kind: m.kind, by: me.id, start: now + G.wait, end: now + G.wait + G.most, players, caught: [], done: [] };
      if (m.kind === 'babi') g.it = players[Math.floor(Math.random() * players.length)];
      this.ctx.storage.kv.put('game', g); this.tell({ t: 'game', ...g, now });
    }
    else if (m.t === 'catch') {   // Ba Bị says he has caught somebody: believed if the game is on and the two were anywhere near each other
      const g = this.game(now), it = this.people().find(([, a]) => a.id === m.id)?.[1];
      if (!g || g.kind !== 'babi' || g.it !== me.id || now < g.start || !it || !g.players.includes(m.id) || g.caught.includes(m.id) || !near(me, it)) return;
      g.caught.push(m.id); this.ctx.storage.kv.put('game', g); this.tell({ t: 'caught', id: m.id, by: me.id });
    }
    else if (m.t === 'finish') {  // past the line (no sooner than anybody could swim it, and from somewhere near it), or the quiz answered
      const g = this.game(now), G = g && GAMES[g.kind];
      if (!g || !(G.line || G.quiz) || !g.players.includes(me.id) || g.done.some((d) => d.id === me.id) || now < g.start + G.soonest || (G.line && (Math.max(me.x, me.tx) < G.line - 4 || me.place))) return;   // shortcut: a quiz's answers are taken on trust, fine among friends; check them here if strangers play
      g.done.push({ id: me.id, ms: now - g.start }); this.ctx.storage.kv.put('game', g); this.tell({ t: 'done', id: me.id, ms: now - g.start, rank: g.done.length });
    }
    else if (m.t === 'ask' && DUELS.includes(m.kind)) {   // to somebody in the same house, neither of you already at a game of two
      const it = this.people().find(([, a]) => a.id === m.to)?.[1], d = this.duels(); if (!it || it.id === me.id || it.place !== me.place || !me.place || d.some((q) => [q.a, q.b].some((x) => x === me.id || x === it.id))) return;
      const asks = (this.ctx.storage.kv.get('asks') ?? []).filter((q) => q.from !== me.id && now - q.at < ASKED); this.ctx.storage.kv.put('asks', [...asks, { kind: m.kind, from: me.id, to: it.id, at: now }]);
      this.to(it.id, { t: 'ask', kind: m.kind, from: me.id });
    }
    else if (m.t === 'yes' || m.t === 'no') {
      const asks = this.ctx.storage.kv.get('asks') ?? [], q = asks.find((x) => x.from === m.from && x.to === me.id && now - x.at < ASKED); if (!q) return;
      this.ctx.storage.kv.put('asks', asks.filter((x) => x !== q)); if (m.t === 'no') return this.to(q.from, { t: 'no', by: me.id });
      const d = this.duels(); if (!this.people().some(([, a]) => a.id === q.from) || d.some((x) => [x.a, x.b].some((y) => y === me.id || y === q.from))) return;
      const g = { kind: q.kind, a: q.from, b: me.id, n: 0, picks: {} }; this.ctx.storage.kv.put('duels', [...d, g]);   // a plays first, from the bottom of the board
      for (const id of [g.a, g.b]) this.to(id, { t: 'duel', kind: g.kind, a: g.a, b: g.b });
    }
    else if (m.t === 'move' || m.t === 'pick' || m.t === 'quit') {
      const d = this.duels(), g = d.find((q) => q.a === me.id || q.b === me.id); if (!g) return; const other = g.a === me.id ? g.b : g.a;
      if (m.t === 'quit') { this.ctx.storage.kv.put('duels', d.filter((q) => q !== g)); return this.to(other, { t: 'quit', by: me.id }); }
      if (m.t === 'move') {   // in turn; where to is a point of the board, whether the move is fair is the two boards' business
        if (g.kind !== 'co' || (g.n % 2 ? g.b : g.a) !== me.id || !Array.isArray(m.m) || m.m.length !== 2 || !m.m.every((p) => Number.isInteger(p) && p >= 0 && p < 25)) return;
        g.n++; this.ctx.storage.kv.put('duels', d); return this.to(other, { t: 'move', m: m.m, by: me.id });
      }
      if (g.kind !== 'vo' || !whole(m.i, 3) || g.picks[me.id] !== undefined) return;   // kept here until both have picked: nobody sees the other's blow coming
      g.picks[me.id] = m.i; if (g.picks[other] !== undefined) { const p = { t: 'picks', a: g.picks[g.a], b: g.picks[g.b] }; g.picks = {}; for (const id of [g.a, g.b]) this.to(id, p); }
      this.ctx.storage.kv.put('duels', d);
    }
    else if (m.t === 'sky' && skyOf(m.sky)) { this.ctx.storage.kv.put('sky', { ...skyOf(m.sky), at: now }); this.tell({ t: 'sky', sky: this.sky() }, ws); }
    else return this.drop(ws, 1008, 'bad message');
  }
  webSocketClose(ws) { return this.drop(ws); }
  webSocketError(ws) { return this.drop(ws); }
}
