// The rooms, tried without a browser: `npm test` starts the server on this machine (wrangler dev, nothing on the net), opens
// a few lines to it the way js/online.js does, and checks what comes back. About half a minute; exit code 0 = all passed.
// `node test.mjs ws://host:port` tries a server that is already running instead.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as path } from 'node:path';
import assert from 'node:assert/strict';

const PORT = 8770 + Math.floor(Math.random() * 20), sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const code = () => Array.from({ length: 16 }, () => 'abcdefghijklmnopqrstuvwxyz234567'[Math.floor(Math.random() * 32)]).join('');
let server = null, dir = null, BASE = process.argv[2];
if (!BASE) {
  dir = mkdtempSync(path(tmpdir(), 'lang-que-test-')); BASE = `ws://127.0.0.1:${PORT}`;
  server = spawn('npx', ['wrangler', 'dev', '--port', PORT, '--ip', '127.0.0.1', '--persist-to', dir, '--show-interactive-dev-session=false'], { cwd: import.meta.dirname, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let log = ''; for (const s of [server.stdout, server.stderr]) s.on('data', (d) => { log += d; });
  for (let i = 0; !/Ready on/.test(log); i++) { if (i > 600 || server.exitCode !== null) { console.error(log); process.exit(1); } await sleep(100); }
}
const done = (n) => { if (server) { try { process.kill(-server.pid); } catch { /* gone */ } rmSync(dir, { recursive: true, force: true }); } process.exit(n); };

/** One line to a room: everything it hears is kept in order; next(t) waits for the next message of that kind. */
function line(room) {
  const ws = new WebSocket(`${BASE}/phong/${room}`), got = [], c = { ws, got, closed: null, key: code() };
  ws.onmessage = (e) => got.push(e.data === 'pong' ? { t: 'pong' } : JSON.parse(e.data)); ws.onclose = (e) => { c.closed = e.code; };
  c.open = new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  c.send = (m) => ws.send(typeof m === 'string' ? m : JSON.stringify(m));
  c.next = async (t, ms = 3000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(20)) { const i = got.findIndex((m) => m.t === t); if (i >= 0) return got.splice(i, 1)[0]; } throw new Error(`no '${t}' within ${ms} ms`); };
  c.none = async (t, ms = 400) => { await sleep(ms); assert.ok(!got.some((m) => m.t === t), `did not expect '${t}': ${JSON.stringify(got)}`); };
  c.shut = async (ms = 3000) => { for (const end = Date.now() + ms; Date.now() < end && c.closed === null; ) await sleep(20); return c.closed; };
  return c;
}
const SKY = { hour: 10, rain: 0, wind: 0.3, auto: true };
async function join(room, o = {}) { const c = line(room); await c.open; c.send({ t: 'join', key: c.key, name: 'Bạn', look: 0, x: -5, z: 0.4, tx: -5, tz: 0.4, place: '', v: 1, sky: SKY, ...o }); c.me = await c.next('room'); return c; }

const tests = [];
const test = (name, f) => tests.push([name, f]);

test('join, room, go, hop, hi, emote, ping', async () => {
  const r = code(), a = await join(r, { name: 'An' }), b = await join(r, { name: 'Bình', look: 3 });
  assert.equal(a.me.all.length, 0); assert.equal(b.me.all.length, 1); assert.equal(b.me.all[0].name, 'An'); assert.equal(b.me.game, null); assert.ok(Math.abs(b.me.now - Date.now()) < 5000);
  assert.equal((await a.next('join')).name, 'Bình');
  a.send({ t: 'go', x: 0, z: 0, tx: 10, tz: 2, place: '', v: 9 }); const g = await b.next('go'); assert.equal(g.id, a.me.you); assert.equal(g.v, 1);   // v out of bounds: the usual pace
  a.send({ t: 'hop' }); assert.equal((await b.next('hop')).id, a.me.you); await a.none('hop', 100);   // not back to whoever hopped
  a.send({ t: 'hi', i: 2 }); assert.equal((await b.next('hi')).i, 2);
  a.send({ t: 'emote', i: 7 }); const e = await b.next('emote'); assert.deepEqual([e.id, e.i], [a.me.you, 7]);
  a.send('ping'); await a.next('pong');
  a.ws.close(); assert.equal((await b.next('left')).id, a.me.you); b.ws.close();
});

test('chat: cleaned, to everybody, at most six in ten seconds', async () => {
  const r = code(), a = await join(r), b = await join(r);
  a.send({ t: 'chat', s: '  xin\u0000  chào\u202e  ' }); assert.equal((await b.next('chat')).s, 'xin chào'); assert.equal((await a.next('chat')).s, 'xin chào');
  a.send({ t: 'chat', s: 'a'.repeat(200) }); assert.equal((await b.next('chat')).s.length, 120);
  a.send({ t: 'chat', s: 'e\u0301\u0301\u0301\u0301' }); assert.equal([...(await b.next('chat')).s].length, 3);   // two marks at most
  for (let i = 0; i < 9; i++) a.send({ t: 'chat', s: 'x' + i });
  await sleep(500); assert.equal(b.got.filter((m) => m.t === 'chat').length, 3);   // 3 said already: 3 more get through
  a.ws.close(); b.ws.close();
});

test('bad lines are shut', async () => {
  const r = code(); let c = line(r); await c.open; c.send({ t: 'go', x: 0, z: 0, tx: 0, tz: 0, place: '', v: 1 }); assert.equal(await c.shut(), 1008);   // before join
  c = await join(r); c.send('not json'); assert.equal(await c.shut(), 1008);
  c = await join(r); c.send({ t: 'emote', i: 99 }); assert.equal(await c.shut(), 1008);
  c = await join(r); c.send({ t: 'go', x: 999, z: 0, tx: 0, tz: 0, place: '', v: 1 }); assert.equal(await c.shut(), 1008);   // nowhere in the game
  c = line(r); await c.open; c.send({ t: 'join', key: 'short', name: '', look: 0, x: 0, z: 0, tx: 0, tz: 0, place: '', v: 1, sky: SKY }); assert.equal(await c.shut(), 1008);
  c = await join(r); for (let i = 0; i < 25; i++) c.send({ t: 'hop' }); assert.equal(await c.shut(), 1008);   // too fast
});

test('the same key on a new line takes over', async () => {
  const r = code(), a = await join(r), b = line(r); await b.open;
  b.send({ t: 'join', key: a.key, name: 'Lại', look: 0, x: 0, z: 0, tx: 0, tz: 0, place: '', v: 1, sky: SKY }); await b.next('room'); assert.equal(await a.shut(), 4001); b.ws.close();
});

test('Ba Bị: one of the players, catches only near, game over when all are caught', async () => {
  const r = code(), a = await join(r), b = await join(r);
  a.send({ t: 'play', kind: 'babi' }); const g = await a.next('game'), g2 = await b.next('game');
  assert.equal(g.kind, 'babi'); assert.deepEqual(g.players.sort(), [a.me.you, b.me.you].sort()); assert.ok(g.players.includes(g.it)); assert.equal(g2.it, g.it); assert.ok(g.start - g.now >= 9000);
  a.send({ t: 'play', kind: 'boi' }); await a.none('game', 200);   // one game at a time
  const [it, run] = g.it === a.me.you ? [a, b] : [b, a];
  it.send({ t: 'catch', id: run.me.you }); await it.none('caught', 300);   // before the start
  await sleep(g.start - g.now - 200);
  run.send({ t: 'catch', id: it.me.you }); await run.none('caught', 100);   // only Ba Bị catches
  run.send({ t: 'go', x: 60, z: -20, tx: 60, tz: -20, place: '', v: 1 }); await it.next('go');
  it.send({ t: 'catch', id: run.me.you }); await it.none('caught', 300);   // far off
  it.send({ t: 'go', x: 58, z: -18, tx: 59, tz: -19, place: '', v: 1 }); await run.next('go');
  it.send({ t: 'catch', id: run.me.you }); const c = await run.next('caught'); assert.deepEqual([c.id, c.by], [run.me.you, it.me.you]);
  a.send({ t: 'play', kind: 'boi' }); assert.equal((await b.next('game')).kind, 'boi');   // everybody caught: the room may play again
  a.ws.close(); b.ws.close();
});

test('Ba Bị with four: all play the same game, it goes on until the last one is caught', async () => {
  const r = code(), all = [await join(r), await join(r), await join(r), await join(r)];
  all[0].send({ t: 'play', kind: 'babi' }); const gs = await Promise.all(all.map((c) => c.next('game'))), g = gs[0];
  assert.equal(g.players.length, 4); for (const x of gs) { assert.equal(x.it, g.it); assert.equal(x.start, g.start); }
  const it = all.find((c) => c.me.you === g.it), run = all.filter((c) => c !== it);
  await sleep(g.start - g.now + 100);
  it.send({ t: 'go', x: 30, z: 20, tx: 30, tz: 20, place: '', v: 1 });
  for (const c of run) c.send({ t: 'go', x: 31, z: 20, tx: 31, tz: 20, place: '', v: 1 });
  await sleep(300);
  it.send({ t: 'catch', id: run[0].me.you }); for (const c of all) assert.equal((await c.next('caught')).id, run[0].me.you);
  it.send({ t: 'play', kind: 'boi' }); await it.none('game', 200);   // two still hiding: still on
  run[1].ws.close(); await it.next('left');
  const late = await join(r); assert.equal(late.me.game.kind, 'babi'); assert.ok(!late.me.game.players.includes(late.me.you));   // a latecomer watches
  it.send({ t: 'catch', id: run[2].me.you }); assert.equal((await run[2].next('caught')).id, run[2].me.you);
  it.send({ t: 'play', kind: 'boi' }); assert.equal((await run[0].next('game')).kind, 'boi');   // the last one caught (the other left): over
  for (const c of [...all, late]) c.ws.close();
});

test('a swimming race: no finish too soon or far from the line, then ranked', async () => {
  const r = code(), a = await join(r), b = await join(r);
  a.send({ t: 'play', kind: 'boi' }); const g = await b.next('game'); assert.equal(g.kind, 'boi'); await a.next('game');
  await sleep(g.start - g.now + 1000);
  a.send({ t: 'go', x: 55, z: 6, tx: 57, tz: 6, place: '', v: 1 }); a.send({ t: 'finish' }); await b.none('done', 300);   // a second in: nobody swims that fast
  await sleep(7000);
  b.send({ t: 'go', x: 20, z: 6, tx: 30, tz: 6, place: '', v: 1 }); b.send({ t: 'finish' }); await a.none('done', 300);   // nowhere near the line
  a.send({ t: 'finish' }); const d = await b.next('done'); assert.deepEqual([d.id, d.rank], [a.me.you, 1]); assert.ok(d.ms >= 8000);
  a.send({ t: 'finish' }); await b.none('done', 300);   // once
  const late = await join(r); assert.equal(late.me.game.kind, 'boi'); assert.equal(late.me.game.done.length, 1); assert.ok(!late.me.game.players.includes(late.me.you));   // in time to watch, not to swim
  a.ws.close(); b.ws.close(); late.ws.close();
});

test('a classroom quiz: one at a time, no answers too soon, then ranked', async () => {
  const r = code(), a = await join(r), b = await join(r, { place: 'L2', x: 0, z: 600, tx: 0, tz: 600 });
  b.send({ t: 'play', kind: 'tinh' }); const g = await a.next('game'); assert.equal(g.kind, 'tinh'); assert.equal(g.players.length, 2); await b.next('game');
  a.send({ t: 'play', kind: 'van' }); await a.none('game', 200);   // one game at a time
  await sleep(g.start - g.now + 1000); b.send({ t: 'finish' }); await a.none('done', 300);   // a second in: nobody answers ten that fast
  await sleep(4000); b.send({ t: 'finish' }); const d = await a.next('done'); assert.deepEqual([d.id, d.rank], [b.me.you, 1]);   // indoors is fine for a quiz
  await b.next('done'); a.send({ t: 'finish' }); assert.equal((await b.next('done')).rank, 2);
  a.send({ t: 'play', kind: 'boi' }); assert.equal((await b.next('game')).kind, 'boi');   // both done: over
  a.ws.close(); b.ws.close();
});

test('two in a house: asked, moves in turn, blows hidden till both, quit, and leaving ends it', async () => {
  const r = code(), IN = { place: 'dinh', x: 0, z: 600, tx: 0, tz: 600 }, a = await join(r, IN), b = await join(r, IN), c = await join(r);
  a.send({ t: 'ask', kind: 'co', to: c.me.you }); await c.none('ask', 300);   // not in the same house
  a.send({ t: 'ask', kind: 'co', to: b.me.you }); const q = await b.next('ask'); assert.deepEqual([q.kind, q.from], ['co', a.me.you]);
  b.send({ t: 'yes', from: a.me.you }); const d = await a.next('duel'); assert.deepEqual([d.kind, d.a, d.b], ['co', a.me.you, b.me.you]); await b.next('duel');
  b.send({ t: 'move', m: [5, 10] }); await a.none('move', 300);   // not b's turn
  a.send({ t: 'move', m: [20, 15] }); assert.deepEqual((await b.next('move')).m, [20, 15]);
  a.send({ t: 'move', m: [21, 16] }); await b.none('move', 300);   // twice running
  b.send({ t: 'move', m: [4, 99] }); await a.none('move', 300);   // off the board
  b.send({ t: 'move', m: [4, 9] }); assert.deepEqual((await a.next('move')).m, [4, 9]);
  a.send({ t: 'quit' }); assert.equal((await b.next('quit')).by, a.me.you);
  b.send({ t: 'ask', kind: 'vo', to: a.me.you }); await a.next('ask'); a.send({ t: 'no', from: b.me.you }); assert.equal((await b.next('no')).by, a.me.you);
  a.send({ t: 'yes', from: b.me.you }); await b.none('duel', 300);   // that ask is gone
  b.send({ t: 'ask', kind: 'vo', to: a.me.you }); await a.next('ask'); a.send({ t: 'yes', from: b.me.you }); await a.next('duel'); await b.next('duel');
  a.send({ t: 'pick', i: 2 }); await b.none('picks', 300);   // not shown till both have picked
  a.send({ t: 'pick', i: 0 }); b.send({ t: 'pick', i: 1 }); const p = await a.next('picks'); assert.deepEqual([p.a, p.b], [1, 2]); await b.next('picks');   // a's second pick did not count
  b.send({ t: 'move', m: [0, 5] }); await a.none('move', 300);   // no moves in a fight
  b.ws.close(); assert.equal((await a.next('quit')).by, b.me.you); a.ws.close(); c.ws.close();
});

test('twenty in a room, not twenty-one', async () => {
  const r = code(), all = []; for (let i = 0; i < 20; i++) all.push(await join(r));
  const c = line(r); await c.open; c.send({ t: 'join', key: c.key, name: '', look: 0, x: 0, z: 0, tx: 0, tz: 0, place: '', v: 1, sky: SKY }); assert.equal(await c.shut(), 4002);
  for (const a of all) a.ws.close();
});

let failed = 0;
for (const [name, f] of tests) {
  const t0 = Date.now();
  try { await f(); console.log(`ok   ${name} (${((Date.now() - t0) / 1000).toFixed(1)} s)`); } catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.stack.split('\n').slice(0, 3).join('\n     ')}`); }
}
console.log(failed ? `${failed} of ${tests.length} failed` : `all ${tests.length} passed`);
done(failed ? 1 : 0);
