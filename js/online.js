// Walking about the village together: a room for friends who have its link (server/worker.js is the other end). Nobody sends where
// they are, only where they are bound: every machine finds the same way there by itself (quest.js), so little goes over the line.
import * as THREE from 'three';
import { person, tools } from './cast.js';
import { PHONE, kept, keep } from './device.js';
import { BOOST, HOP, SPEED } from './quest.js';
import { dialog, toast } from './share.js';
import { buildContest } from './contest.js';
import { EMOTES, showEmote } from './emote.js';

// The public page has no rooms yet: once server/ is on the net, its wss:// address goes here in place of ''
const SERVER = location.hostname.endsWith('.github.io') ? '' : location.origin.replace('http', 'ws');
const LOOKS = [   // as many as LOOKS in server/worker.js
  ['Áo đỏ, tóc chỏm', { shirt: '#c43c2a', pants: '#37597a', hat: 'trai' }], ['Áo hồng, tóc búi', { shirt: '#e98aa1', pants: '#2f2826', hat: 'bun' }],
  ['Áo vàng, nón lá', { shirt: '#e3b04a', pants: '#4a3a30', hat: 'non' }], ['Áo xanh lá, khăn vấn', { shirt: '#3f7d5c', pants: '#2f2826', skirt: true, hat: 'khan' }],
  ['Áo chàm, tóc chỏm', { shirt: '#37597a', pants: '#efe6d2', hat: 'trai', tool: tools.fan }], ['Áo tím, nón lá', { shirt: '#7a4a7c', pants: '#2f2826', skirt: true, hat: 'non' }],
  ['Võ sinh', { shirt: '#f0e6cf', pants: '#f0e6cf', hat: 'vo', sash: '#e0aa3c' }], ['Áo nâu, cài hoa', { shirt: '#8c5b3f', pants: '#37597a', skirt: true, hat: 'hoa' }]];
const LINES = ['Vẫy tay', 'Chào cả nhà!', 'Đi theo tớ!', 'Đợi tớ với!', 'Ra sân đình chơi đi!', 'Sang chợ ăn quà nhé!', 'Hi hi hi!', 'Tớ về đây, hẹn mai nhé!'];   // as many as LINES there; the first is only a wave
const HOME = [-5, 0.4], OFTEN = 0.25;   // OFTEN: s between two messages about the same thing, at the least

const $ = (id) => document.getElementById(id), make = (tag, o) => Object.assign(document.createElement(tag), o);
const secret = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join('');

export function buildOnline({ H, V, env, cast, cam, quest, rooms, say, sound, clock, fx }) {
  const key = secret(), friends = new Map(), dolls = [], url = new URL(location.href);   // key: who this page is, known to the server alone, so that a broken line can be taken up again
  let hopped = 0, room = null, ws = null, me = null, sky = null, tries = 0, again = 0, beat = 0, heard = true, sent = null, wait = 0, skyWait = 0, skyNew = false;
  const now = () => performance.now() / 1000, place = () => rooms.on || '', tell = (m) => { if (me && ws?.readyState === 1) ws.send(JSON.stringify(m)); };
  const above = (a) => [a.pos.x, a.pos.y + a.P.h * a.s + 0.3 - (a.deep || 0) * 1.1, a.pos.z];

  // ---- the paper dolls: cut the first time somebody wears that costume, and kept for the next one -------------------------------
  function doll(look) {
    let a = dolls.find((d) => d.look === look && !d.player); if (a) return a;
    const P = person(H, 'ban' + look, LOOKS[look][1]); P.scale = 0.86; a = cast.add(P, ...HOME, { story: true, inside: true, nightHome: false, says: ['...'] });
    a.hidden = a.h.manual = true; H.fold(a.h, false, 0); a.look = look; a.tag = $('names').appendChild(make('b', { hidden: true })); dolls.push(a); return a;
  }
  function dress(p, look, called) { const a = doll(LOOKS[look] ? look : 0); a.player = p; a.name = a.tag.textContent = called; a.mode = 'idle'; a.afloat = false; return a; }
  function away(a) { a.player = a.drive = null; a.tag.hidden = true; cast.fold(a, false); }

  // ---- friends --------------------------------------------------------------------------------------------------------------------
  /** Put a friend where the server last heard of them, and as far along their way as they have come since. */
  function catchUp(f) {
    const p = f.a.pos; p.x = f.x; p.z = f.z; f.way = quest.route(f.tx, f.tz, p);
    for (let left = now() - f.since; left > 0 && f.way.length; left -= 0.1) quest.along(f.a, f.way, SPEED * f.v, 0.1);   // in strides: in the water they are slower
  }
  function walk(f, dt) {
    const here = f.place === place(); if (here !== f.here) { f.here = here; if (here) catchUp(f); cast.fold(f.a, here); }   // in another house, or out of doors while you are in: not to be seen
    f.a.mode = here && quest.along(f.a, f.way, SPEED * f.v * ((f.leap -= dt) > 0 ? BOOST : 1), dt) ? 'walk' : 'idle';
  }
  function meet(m) { const f = { ...m, since: now() - m.age, way: [], here: null }; f.a = dress(f, m.look, m.name); f.a.drive = (dt) => walk(f, dt); f.a.pace = m.v; friends.set(m.id, f); }
  function part(id) { const f = friends.get(id); if (f) { away(f.a); friends.delete(id); } }
  function bound(f, m) {
    Object.assign(f, m, { since: now() }); f.a.pace = m.v; if (!f.here || f.place !== place()) return;
    if (Math.hypot(f.a.pos.x - f.x, f.a.pos.z - f.z) > 4) catchUp(f); else f.way = quest.route(f.tx, f.tz, f.a.pos);   // a step or two out is made good on the way
  }
  /** Words over somebody's head, the last ones gone; longer words stay longer. */
  const speak = (a, text) => { if (a.words) a.words.t = 0; a.words = say(text, () => (a.hidden || env.folded ? null : above(a)), 2.4 + text.length * 0.065); };
  const greet = (a, i) => { a.wave = 1.6; a.jump = 1; sound.play('chime', { k: 0.08 }); if (i) speak(a, LINES[i]); };

  // ---- the chat: what has been said since you came in. It is written down here and nowhere else, and gone when you leave ------------
  let unread = 0, spoke = []; const log = $('log'), box = $('chat'), words = box.querySelector('input');
  const clear = () => { log.replaceChildren(); unread = 0; badge(); }, small = () => box.classList.contains('small');
  const badge = () => { const b = $('chatter').lastChild, n = unread > 99 ? '99+' : unread; b.hidden = !unread; b.textContent = n; box.querySelector('header b').textContent = unread ? `Trò chuyện · ${n} tin mới` : 'Trò chuyện'; };
  /** One more line: p is whoever said it, or null for what merely happened. */
  function note(p, text) {
    const end = log.scrollHeight - log.scrollTop - log.clientHeight < 30, l = make('p'), t = make('time', { textContent: new Date().toLocaleTimeString('vi', { hour: '2-digit', minute: '2-digit' }) }); l.append(t);
    if (p) { const i = make('i'); i.style.background = LOOKS[p.look]?.[1].shirt; l.append(i, make('b', { textContent: p === me ? `${me.a.name} (bạn)` : p.name }), ' '); if ((box.hidden || small()) && p !== me) { unread++; badge(); } } else l.className = 'event';
    l.append(text); log.append(l); if (log.childElementCount > 200) log.firstChild.remove(); if (end || p === me) log.scrollTop = log.scrollHeight;
  }
  /** Down to a bar, or full size again: one button, a dash or a square. */
  function shrink(yes) { box.classList.toggle('small', yes); const b = $('shrink'); b.setAttribute('aria-expanded', !yes); b.title = b.ariaLabel = yes ? 'Phóng to khung trò chuyện' : 'Thu nhỏ khung trò chuyện'; if (!yes && !box.hidden) { unread = 0; badge(); log.scrollTop = log.scrollHeight; } }
  function open(yes) { box.hidden = !yes; $('chatter').setAttribute('aria-expanded', yes); if (yes) shrink(false); }
  $('shrink').onclick = () => shrink(!small());
  const tooFast = () => { spoke = spoke.filter((t) => now() - t < 10); if (spoke.length >= 5) { toast('Nói từ từ thôi nhé!'); return true; } spoke.push(now()); };   // the server lets through one more than this
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') e.target.blur(); });   // what is typed here does not steer
  box.querySelector('form').onsubmit = (e) => {
    e.preventDefault(); const s = words.value.trim(); if (!s) return words.blur();
    if (ws?.readyState !== 1) return toast('Đang mất kết nối, chờ một chút nhé.'); if (tooFast()) return;
    tell({ t: 'chat', s }); words.value = ''; if (!PHONE) words.blur();   // the keys walk again; Enter comes back here
  };
  words.placeholder = PHONE ? 'Nhắn cả phòng...' : 'Enter để trò chuyện'; $('chatter').onclick = () => { open(box.hidden); if (!box.hidden) words.focus(); }; $('shut').onclick = () => { open(false); $('chatter').focus(); };
  addEventListener('keydown', (e) => { if (e.key !== 'Enter' || !me?.a || e.isComposing || e.target.closest('button, a, summary, select, input, dialog, [role=slider]')) return; e.preventDefault(); open(true); words.focus(); });

  // ---- following a friend, through doors too -------------------------------------------------------------------------------------------
  let tail = null, tailT = 0; const whom = $('tail').querySelector('select'), tailed = () => { const f = friends.get(tail); whom.replaceChildren(make('option', { value: '', textContent: 'không ai' }), ...[...friends.values()].map((q) => make('option', { value: q.id, textContent: q.name }))); whom.value = f ? tail : ''; $('tail').classList.toggle('on', !!f); $('tail').hidden = !friends.size; };
  function follow(id) { const f = friends.get(id); tail = f ? id : null; tailT = 0; quest.follow(f?.a ?? null); tailed(); if (f) toast(`Đang bám theo ${f.name}. Tự đi là thôi bám.`); }
  $('tail').addEventListener('keydown', (e) => e.stopPropagation()); whom.onchange = () => { follow(+whom.value); whom.blur(); };
  function pursue(dt) {
    const f = friends.get(tail); if (!f) return; if (!quest.led) { tail = null; tailed(); return; }   // the player has gone their own way
    if (f.place === place() || (tailT -= dt) > 0) return; tailT = 0.5;
    if (place()) return rooms.leave(); const [x, z] = V.doors[f.place] ?? [], p = me.a.pos; if (x === undefined) return;
    if (Math.hypot(x - p.x, z - p.z) < 2.2) rooms.enter(f.place); else quest.go(x, z);
  }

  // ---- the line ----------------------------------------------------------------------------------------------------------------------
  let duel = {}; const contest = buildContest({ H, env, cast, quest, rooms, sound, say, tell, note, room: () => ({ me, friends }) });
  $('contests').onclick = () => contest.menu();
  const skyNow = () => ({ hour: env.hour % 24, rain: env.rainT, wind: env.windT, auto: env.auto });
  function setSky(s) { sky = { hour: s.hour, t: now() }; env.rainT = s.rain; env.windT = s.wind; clock(s.auto); }
  const roll = () => { const all = [...friends.values()].map((f) => f.name); $('goal').textContent = all.length ? `${all.length + 1} người: bạn, ${all.slice(0, 4).join(', ')}${all.length > 4 ? '...' : ''}` : 'Mới có mình bạn. Gửi link mời bạn bè nhé!'; tailed(); };
  const HEAR = {
    room(m) {
      const back = !!me, was = tail; tries = 0; hopped = quest.hops; me = { id: m.you, look: kept.look ?? 0 }; for (const id of [...friends.keys()]) part(id);
      if (back) me.a = quest.hero; else { me.a = dress(me, kept.look ?? 0, m.name); $('sort').textContent = 'Phòng chung'; document.body.classList.add('together'); clear(); open(!PHONE); quest.visit(me.a, start(), leave); }
      m.all.forEach(meet); contest.joined(m); setSky(m.sky); sent = null; tail = friends.has(was) ? was : null; if (tail) quest.follow(friends.get(tail).a); else if (quest.led) quest.follow(null); roll(); note(null, back ? 'Đã nối lại với phòng.' : 'Bạn vào phòng.'); if (back) toast('Đã nối lại với phòng.');
    },
    join(m) { meet(m); roll(); toast(`${m.name} vừa vào phòng.`); note(null, `${m.name} vào phòng.`); },
    left(m) { const f = friends.get(m.id); if (!f) return; toast(`${f.name} đã rời phòng.`); note(null, `${f.name} rời phòng.`); part(m.id); if (tail === m.id) quest.follow(tail = null); roll(); },
    go(m) { const f = friends.get(m.id); if (f) bound(f, m); },
    hi(m) { const f = friends.get(m.id); if (!f || !LINES[m.i]) return; note(f, m.i ? LINES[m.i] : 'vẫy tay'); if (f.here) greet(f.a, m.i); },
    chat(m) { const p = m.id === me.id ? me : friends.get(m.id); if (!p) return; note(p, m.s); if (p !== me) sound.play('chime', { k: 0.05 }); if (p === me || p.here) { p.a.wave = Math.max(p.a.wave || 0, 0.7); speak(p.a, m.s); } },
    hop(m) { const f = friends.get(m.id); if (f?.here) { f.a.jump = 1; f.leap = HOP; } },
    sky(m) { setSky(m.sky); },
    emote(m) { const f = friends.get(m.id); if (!f || !EMOTES[m.i]) return; note(f, `${EMOTES[m.i][1]} ${EMOTES[m.i][0].toLowerCase()}`); if (f.here) showEmote(f.a, m.i, { say, sound, hearts: fx.hearts }); },
    ...contest.hear,
    ...Object.fromEntries(['ask', 'no', 'duel', 'move', 'picks', 'quit'].map((t) => [t, (m) => duel[t]?.(m)])),   // games of two (duel.js)
  };
  const start = () => { for (let i = 0; i < 20; i++) { const u = Math.random() * 6.28, x = HOME[0] + Math.cos(u) * 1.8, z = HOME[1] + Math.sin(u) * 1.2; if (quest.free(x, z)) return [x, z]; } return HOME; };
  function connect() {
    clearTimeout(again); const s = ws = new WebSocket(`${SERVER}/phong/${room}`); heard = true;
    s.onopen = () => { const a = me?.a, [x, z] = a ? [a.pos.x, a.pos.z] : HOME; s.send(JSON.stringify({ t: 'join', key, name: kept.name ?? '', look: kept.look ?? 0, x, z, tx: x, tz: z, place: a ? place() : '', v: quest.pace, sky: skyNow() })); };
    s.onmessage = (e) => { if (s !== ws) return; heard = true; if (e.data !== 'pong') { const m = JSON.parse(e.data); HEAR[m.t]?.(m); } };
    s.onclose = (e) => {
      if (s !== ws) return; ws = null;
      if (e.code === 4002) return over('Phòng đã đủ 20 người.'); if (e.code === 4001) return over('Bạn đã vào phòng này ở chỗ khác.');
      if (!me && ++tries > 2) return over('Không nối được với phòng. Máy chủ phòng chung đã bật chưa?');
      if (me && !tries++) toast('Mất kết nối, đang nối lại...'); again = setTimeout(connect, Math.min(15, 2 ** tries) * 500);
    };
  }
  const over = (why) => { if (me) quest.stop(); else leave(); toast(why); };
  /** Out of the room, and the village is your own again. */
  function leave() {
    clearTimeout(again); contest.leave(); const s = ws; ws = null; s?.close(); for (const id of [...friends.keys()]) part(id); if (me?.a) away(me.a); me = room = sky = tail = null; tries = 0; spoke = []; clear(); open(false); words.value = '';
    document.body.classList.remove('together'); $('sort').textContent = 'Nhiệm vụ'; url.searchParams.delete('phong'); history.replaceState(null, '', url);
  }
  setInterval(() => { if (ws?.readyState !== 1) return; if (!heard) { const s = ws; s.onclose({ code: 0 }); s.close(); return; } heard = false; ws.send('ping'); }, 25000);   // no answer since the last one: the line is dead, whatever the browser thinks

  // ---- at the door: a name, a costume; and the link to pass on ---------------------------------------------------------------------------
  let door = null; function ask(code) {
    if (!door) {
      door = dialog('door', '<form method="dialog"><h2></h2><label>Tên của bạn<input name="name" maxlength="16" autocomplete="nickname" placeholder="Khách"></label><fieldset><legend>Trang phục</legend></fieldset><p>Ai có link mời mới vào được phòng. Mọi người trong phòng thấy tên, chỗ bạn đứng và lời bạn nhắn.</p><div><button type="submit" class="go"></button><button type="button" data-close>Để sau</button></div></form>');
      LOOKS.forEach(([title, o], i) => { const l = make('label', { title }), c = make('i'), r = make('input', { type: 'radio', name: 'look', value: i }); c.style.background = `linear-gradient(${o.shirt} 58%, ${o.pants} 58%)`; l.append(r, c, title); door.querySelector('fieldset').append(l); });
      door.querySelector('form').onsubmit = (e) => { const d = new FormData(e.target); keep({ name: d.get('name').trim(), look: +d.get('look') }); room = door.code; url.searchParams.set('phong', room); history.replaceState(null, '', url); toast('Đang vào phòng...'); connect(); };
    }
    door.code = code || secret(); door.querySelector('h2').textContent = code ? 'Bạn được mời vào phòng' : 'Mở phòng chơi cùng bạn bè'; door.querySelector('.go').textContent = code ? 'Vào phòng' : 'Mở phòng';
    door.querySelector('[name=name]').value = kept.name ?? ''; door.querySelectorAll('[name=look]')[LOOKS[kept.look] ? kept.look : 0].checked = true; door.showModal();
  }
  async function invite() {
    const link = `${location.origin}${location.pathname}?phong=${room}`, own = /^(localhost|127\.)/.test(location.hostname) ? '\nLink này chỉ mở được trên chính máy bạn.' : '';
    try { await navigator.clipboard.writeText(link); toast('Đã chép link mời.' + own); } catch { prompt('Chép link này gửi bạn bè:', link); }   // no clipboard on a plain http address
  }
  $('friends').hidden = !SERVER; $('friends').onclick = () => ask(); $('invite').onclick = invite;
  LINES.forEach((text, i) => { const b = make('button', { textContent: text }); b.onclick = () => wave(i); i ? $('lines').append(b) : $('greet').prepend(b); });
  function wave(i = 0) { if (!me?.a || wave.t > now()) return; wave.t = now() + 0.8; greet(me.a, i); note(me, i ? LINES[i] : 'vẫy tay'); tell({ t: 'hi', i }); }
  { const code = url.searchParams.get('phong'); if (SERVER && code) { if (/^[a-z0-9]{16}$/.test(code)) ask(code); else toast('Link mời này không đúng.'); } }

  // ---- every frame ---------------------------------------------------------------------------------------------------------------------------
  const _v = new THREE.Vector3();
  function tag(a) {
    const on = !a.hidden && !env.folded && H.cam.dist < 130 && !a.unseen; if (on) _v.set(...above(a)).project(H.camera); a.tag.hidden = !on || _v.z > 1 || Math.abs(_v.x) > 1 || Math.abs(_v.y) > 1;
    if (!a.tag.hidden) a.tag.style.transform = `translate(${(_v.x + 1) / 2 * innerWidth}px,${(1 - _v.y) / 2 * innerHeight}px) translate(-50%,-100%)`;
  }
  /** Tell the others where you are bound, once it is no longer what they were told. */
  function report(dt) {
    if ((wait -= dt) > 0) return; const p = me.a.pos, [tx, tz] = quest.bound(), here = place();
    if (sent && sent.place === here && sent.v === quest.pace) {
      const ax = tx - p.x, az = tz - p.z, l = Math.hypot(ax, az), sx = sent.tx - p.x, sz = sent.tz - p.z;
      if (Math.hypot(tx - sent.tx, tz - sent.tz) < 0.5) return;
      if (quest.steering && l > 0.5) { const along = (sx * ax + sz * az) / l, off = Math.abs(sx * az - sz * ax) / l; if (along > Math.min(2.5 * sent.v, l - 0.6) && off < 0.5 + along * 0.1) return; }   // keys: still straight on
    }
    wait = OFTEN; sent = { x: p.x, z: p.z, tx, tz, place: here, v: quest.pace }; tell({ t: 'go', ...sent });
  }
  function step(dt) {
    if (!me?.a) return;
    contest.step(dt); if (sky && !contest.night) env.hour = (sky.hour + (env.auto ? (now() - sky.t) / env.secondsPerHour : 0)) % 24;
    skyWait -= dt; if (skyNew && skyWait <= 0) { skyNew = false; skyWait = OFTEN; tell({ t: 'sky', sky: skyNow() }); }
    if (quest.hops !== hopped) { hopped = quest.hops; tell({ t: 'hop' }); }
    pursue(dt); report(dt); tag(me.a); for (const f of friends.values()) tag(f.a);
  }
  /** Somebody here has pulled at the sun, the cloud or the pinwheel: the whole room gets it. */
  const weather = () => { if (me) { sky = { hour: env.hour, t: now() }; skyNew = true; } };
  /** Emote i, seen by the whole room. */
  function emote(i) { if (!me?.a || emote.t > now()) return; emote.t = now() + 0.8; showEmote(me.a, i, { say, sound, hearts: fx.hearts }); note(me, `${EMOTES[i][1]} ${EMOTES[i][0].toLowerCase()}`); tell({ t: 'emote', i }); }
  return { step, weather, wave, emote, contest, ask, chat: (s) => tell({ t: 'chat', s }), send: tell, set duel(h) { duel = h; }, get me() { return me; }, follow, get on() { return !!me; }, get room() { return room; }, get friends() { return friends; }, get line() { return ws; } };
}
