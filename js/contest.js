// Games a room plays together (server/worker.js keeps the time and the score): "Trốn ông Ba Bị", one of the players picked by
// the server to be Ba Bị; and races down the river, swimming or rowing, from the bridge to the red poles. Whoever is in the room
// when a game starts plays it; whoever comes in later watches.
import * as THREE from 'three';
import { riverZ } from './village.js';
import { keep, kept } from './device.js';
import { dialog, fixPace, toast } from './share.js';
import { rng } from 'papercraft/lib/paperkit-2d.js';

const make = (tag, o) => Object.assign(document.createElement(tag), o);
/** name, what it is, how many it needs: as GAMES in server/worker.js */
export const KINDS = { babi: ['Trốn ông Ba Bị', 'Máy chủ chọn một người làm ông Ba Bị đi bắt. Ai trốn được đến hết giờ là thắng. Mọi cửa nhà đều đóng.', 2], boi: ['Đua bơi', 'Bơi xuôi dòng từ chân cầu tới cột cờ đỏ.', 1], thuyen: ['Đua thuyền', 'Chèo thuyền xuôi dòng, xa gấp ba đường bơi.', 1],
  van: ['Thi đánh vần', '', 1], chu: ['Thi điền ca dao', '', 1], tinh: ['Thi tính nhẩm', '', 1] };   // the quizzes start from their classroom (house.js), not from the menu
const QUIZ = new Set(['van', 'chu', 'tinh']);
const START = 16, LINE = { boi: 56, thuyen: 136 }, REACH = 1.5, NIGHT = 21.5;
const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** room(): { me, friends } as they are now (online.js); tell(m) sends; note(p, text) writes in the chat. */
export function buildContest({ H, env, cast, quest, rooms, sound, say, tell, note, room }) {
  let g = null, after = 0, asked = 0, line = null, wasHour = null; const boats = new Map(), tried = new Map();
  const babi = cast.actors.find((a) => a.name === 'Ông Ba Bị');
  const box = document.body.appendChild(make('section', { id: 'contest', hidden: true })); box.setAttribute('aria-label', 'Trò chơi chung');
  box.innerHTML = '<header><b></b><span role="timer"></span></header><p></p><ol></ol>'; const [title, timer] = box.querySelector('header').children, say2 = box.querySelector('p'), list = box.querySelector('ol');
  const left = (ms) => ms - g.skew - Date.now();   // ms from now to that moment of the server's clock
  const me = () => room().me, mine = () => !!g && g.players.includes(me()?.id), here = (id) => id === me()?.id || room().friends.has(id);
  const doll = (id) => (id === me()?.id ? me().a : room().friends.get(id)?.a);
  const name = (id) => (id === me()?.id ? 'Bạn' : room().friends.get(id)?.name ?? 'Một bạn đã về');
  const race = () => g && g.kind !== 'babi', quiz = () => g && QUIZ.has(g.kind);
  let onQuiz = null;   // house.js: opens the quiz, (kind, seed, ms to the start, done)

  // ---- the menu -----------------------------------------------------------------------------------------------------------------
  let d = null; function menu() {
    if (g) return toast('Đang có một trò chơi rồi, chờ xong ván này nhé.');
    d ??= dialog('games-room', `<h2>Chơi cùng cả phòng</h2><div class="pick">${Object.entries(KINDS).filter(([k]) => !QUIZ.has(k)).map(([k, [n, w]]) => `<button data-kind="${k}">${n}<small>${w}</small></button>`).join('')}</div><p><button data-close>Để sau</button></p>`);
    for (const b of d.querySelectorAll('[data-kind]')) b.onclick = () => { const k = b.dataset.kind, n = room().friends.size + 1; if (n < KINDS[k][2]) return toast(`${KINDS[k][0]} cần ít nhất ${KINDS[k][2]} người. Mời thêm bạn nhé!`); d.close(); play(k); };
    d.showModal();
  }
  function play(k) { if (g) return toast('Đang có một trò chơi rồi, chờ xong ván này nhé.'); tell({ t: 'play', kind: k }); toast('Đang gọi cả phòng...'); }

  // ---- the start and finish poles over the river; a boat for each rower ----------------------------------------------------------
  function poles() {
    if (line) return line; line = new THREE.Group(); const wood = new THREE.MeshLambertMaterial({ color: '#7a4a2c' }), pole = new THREE.CylinderGeometry(0.09, 0.11, 3.4, 6);
    const flag = (text, red) => { const c = make('canvas', { width: 512, height: 96 }), q = c.getContext('2d'); q.fillStyle = red ? '#c43c2a' : '#e0aa3c'; q.fillRect(0, 0, 512, 96); q.fillStyle = '#fff6dd'; q.font = "700 54px Georgia, 'Noto Serif', serif"; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, 256, 50); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: t }); };
    for (const [x, text, red] of [[START, 'XUẤT PHÁT', false], [LINE.boi, 'ĐÍCH ĐUA BƠI', true], [LINE.thuyen, 'ĐÍCH ĐUA THUYỀN', true]]) {
      const z = riverZ(x); for (const s of [-1, 1]) { const m = new THREE.Mesh(pole, wood); m.position.set(x, 1.7, z + s * 4.4); m.castShadow = true; line.add(m); }
      const m = flag(text, red); for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.1), m); b.position.set(x + s * 0.01, 3, z); b.rotation.y = s * Math.PI / 2; line.add(b); }   // a face each way, so it never reads backwards
    }
    H.scene.add(line); return line;
  }
  const hull = (() => { const s = new THREE.Shape(); s.moveTo(-1.3, 0); s.quadraticCurveTo(-0.6, 0.5, 0, 0.5); s.quadraticCurveTo(0.6, 0.5, 1.4, 0); s.quadraticCurveTo(0.6, -0.5, 0, -0.5); s.quadraticCurveTo(-0.6, -0.5, -1.3, 0); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, -0.12, 0); return geo; })();
  const paint = ['#8a5a34', '#9c6a3a', '#7a4a2c', '#a5733f'].map((c) => new THREE.MeshLambertMaterial({ color: c }));
  function boat(id) { let b = boats.get(id); if (!b) { b = new THREE.Mesh(hull, paint[id % paint.length]); b.castShadow = true; H.scene.add(b); boats.set(id, b); } return b; }

  // ---- what the server says ------------------------------------------------------------------------------------------------------
  function begin(m) {
    end(true); g = { ...m, skew: m.now - Date.now(), over: false }; after = 0; tried.clear(); box.hidden = false; title.textContent = KINDS[g.kind][0]; timer.textContent = '';
    note(null, `${name(g.by)} mở ván ${KINDS[g.kind][0]}.`); sound.play('drum', { k: 0.3 });
    if (!mine()) { say2.textContent = 'Bạn vào sau khi ván đã bắt đầu: ngồi xem nhé.'; return draw(); }
    if (g.kind === 'babi') {
      env.shut = true; if (rooms.on) rooms.leave(); wasHour = env.hour; quest.follow(null);
      fixPace(g.it === me().id ? 1.15 : 1); babi.drive = chase; cast.fold(babi, true);   // Ba Bị a little quicker than the rest
      const r = rng(g.start), hide = quest.spot(r, null), lair = hide && quest.spot(r, [...hide, 30, 60], undefined, hide, false);   // seeded by the start: the same two places for everybody
      if (lair) { const i = g.players.indexOf(me().id), u = i * 2.4, x = hide[0] + Math.cos(u) * 1.2, z = hide[1] + Math.sin(u) * 1.2; quest.moved(...(g.it === me().id ? lair : quest.free(x, z) ? [x, z] : hide)); }   // all who hide start together, round one spot
      say2.textContent = g.it === me().id ? 'Bạn là ông Ba Bị! Đếm đến mười rồi đi bắt mọi người.' : `${name(g.it)} là ông Ba Bị! Chạy đi trốn mau!`;
    } else if (quiz()) {
      say2.textContent = 'Trả lời đúng 10 câu. Ai xong trước là nhất!'; const g0 = g; onQuiz?.(g.kind, g.start, left(g.start), () => { if (g === g0 && !g.over) tell({ t: 'finish' }); });
    } else {
      const i = g.players.indexOf(me().id), n = g.players.length, x = START - 1.6 * Math.floor(i / 8), z = riverZ(START) - 2.6 + 5.2 * ((i % 8) + 0.5) / Math.min(8, n);
      if (rooms.on) rooms.leave(); quest.follow(null); quest.moved(x, z); quest.river = true; me().a.head = [1, 0]; fixPace(0); poles();
      say2.textContent = g.kind === 'boi' ? `Bơi xuôi dòng tới cột cờ đỏ (${LINE.boi - START} sải). Đường dài, đừng lạc vào bờ!` : `Chèo xuôi dòng tới cột cờ đỏ thứ hai (${LINE.thuyen - START} sải).`;
    }
    draw();
  }
  const HEAR = {
    game: begin,
    caught(m) {
      if (!g) return; g.caught.push(m.id); const a = doll(m.id); note(null, `${name(m.by)} bắt được ${name(m.id)}!`); sound.play('boom', { k: 0.3 });
      if (a) { a.jump = 1; setTimeout(() => cast.fold(a, false), 600); } if (babi && !babi.hidden) { babi.wave = 2; say('Hà hà! Vào bị đi!', () => [babi.pos.x, babi.pos.y + 3.2, babi.pos.z]); }
      if (m.id === me()?.id) toast('Bạn bị ông Ba Bị bắt rồi! Ngồi trong bị xem mọi người trốn nhé.'); draw();
    },
    done(m) {
      if (!g) return; g.done.push({ id: m.id, ms: m.ms }); note(null, `${name(m.id)} ${quiz() ? 'nộp bài' : 'về đích'} thứ ${m.rank}, ${(m.ms / 1000).toFixed(1)} giây.`); sound.play('chime', { k: 0.2 });
      if (m.id === me()?.id) { toast(`${quiz() ? 'Nộp bài' : 'Về đích'} thứ ${m.rank}! ${(m.ms / 1000).toFixed(1)} giây.`); const best = kept.best?.[g.kind]; if (!best || m.ms < best) { keep({ best: { ...kept.best, [g.kind]: m.ms } }); if (best) toast(`Kỷ lục mới của bạn: ${(m.ms / 1000).toFixed(1)} giây!`); } }
      const a = doll(m.id); if (a) { a.jump = 1; a.wave = 1.5; } draw();
    },
  };
  /** The room as it was when you came in. */
  function joined(m) { if (m.game && !(g && g.start === m.game.start)) begin({ ...m.game, now: m.now }); }   // a line taken up again: the same game goes on

  // ---- ông Ba Bị: the shape of whoever plays him, every frame ------------------------------------------------------------------
  function chase() {
    const a = g && doll(g.it); if (!a) { babi.mode = 'idle'; return; }
    babi.pos.x = a.pos.x; babi.pos.z = a.pos.z; babi.head = a.head; babi.mode = a.mode; babi.jump = Math.max(babi.jump || 0, a.jump || 0);
  }
  function hunt(dt) {
    const a = doll(g.it), cold = left(g.start) > 0; if (a && !a.hidden) cast.fold(a, false);
    if (env.hour !== NIGHT) env.hour = NIGHT;
    if (g.it !== me().id) return;
    if (cold) { fixPace(0); return; } fixPace(1.15);
    for (const id of g.players) {
      if (id === g.it || g.caught.includes(id) || !here(id)) continue; const b = doll(id); if (!b || b.hidden) continue;
      const t = tried.get(id) || 0; if (Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z) < REACH && performance.now() - t > 700) { tried.set(id, performance.now()); tell({ t: 'catch', id }); }
    }
  }
  function swim() {
    const a = me().a, done = g.done.some((q) => q.id === me().id);
    if (left(g.start) <= 0 && !g.go) { g.go = true; fixPace(1); toast(g.kind === 'boi' ? 'Bơi!' : 'Chèo!'); sound.play('drum', { k: 0.45 }); }
    if (g.go && !done && a.pos.x >= LINE[g.kind] && performance.now() - asked > 1000) { asked = performance.now(); tell({ t: 'finish' }); }
  }
  function row() {   // every player in a boat while out on the water
    for (const id of g.players) { const a = doll(id); if (!a) continue; a.oars = true; const b = boat(id); b.visible = !!a.rowing && !a.hidden && !env.folded; if (!b.visible) continue; b.position.set(a.pos.x, 0, a.pos.z); b.rotation.y = Math.atan2(-(a.head?.[1] ?? 0), a.head?.[0] ?? 1); }
  }

  function draw() {
    if (!g) return; const rows = [];
    if (g.kind === 'babi') for (const id of g.players) { if (!here(id) && id !== g.it) continue; rows.push([id === g.it ? `👹 ${name(id)}` : name(id), id === g.it ? 'Ba Bị' : g.caught.includes(id) ? 'bị bắt' : 'đang trốn', g.caught.includes(id)]); }
    else { for (const q of g.done) rows.push([name(q.id), `${(q.ms / 1000).toFixed(1)} giây`, false]); for (const id of g.players) if (!g.done.some((q) => q.id === id) && here(id)) rows.push([name(id), g.over ? (quiz() ? 'chưa xong' : 'chưa về') : quiz() ? 'đang làm bài' : g.kind === 'boi' ? 'đang bơi' : 'đang chèo', true]); }
    list.replaceChildren(...rows.map(([n, s, dim]) => { const l = make('li', { className: dim ? 'dim' : '' }); l.append(make('b', { textContent: n }), make('span', { textContent: s })); return l; }));
    list.className = race() ? 'ranked' : '';
  }
  /** Out of time or nobody left: who won, and everything as it was. */
  function finish() {
    g.over = true; after = 8; const out = g.players.filter((id) => id !== g.it && here(id) && !g.caught.includes(id));
    let text; if (g.kind === 'babi') text = out.length ? `Hết giờ! ${out.map(name).join(', ')} trốn thoát.` : `${name(g.it)} (ông Ba Bị) bắt được tất cả!`;
    else text = g.done.length ? `${name(g.done[0].id)} ${quiz() ? 'làm xong trước nhất' : 'về nhất'}! ${(g.done[0].ms / 1000).toFixed(1)} giây.` : quiz() ? 'Hết giờ, chưa ai làm xong.' : 'Hết giờ, chưa ai về đích.';
    say2.textContent = text; note(null, text); toast(text); sound.play('chime', { k: 0.3 }); end(false); draw();
  }
  /** Put back what the game changed (the panel stays a while if `all` is false). */
  function end(all) {
    if (!g) return; fixPace(null); env.shut = false; quest.river = false; if (babi?.drive === chase) { babi.drive = null; cast.fold(babi, false); }
    if (wasHour !== null) { env.hour = wasHour; wasHour = null; }
    for (const id of g.players) { const a = doll(id); if (!a) continue; a.oars = false; if (a.hidden && (id === me()?.id || room().friends.get(id)?.here)) cast.fold(a, true); }
    for (const b of boats.values()) b.visible = false; if (line) line.visible = false;
    if (all) { g = null; box.hidden = true; }
  }

  function step(dt) {
    if (!g) return;
    if (g.over) { if ((after -= dt) <= 0) { g = null; box.hidden = true; } return; }
    const t = left(g.start), alive = g.players.filter(here);
    timer.textContent = t > 0 ? `Bắt đầu sau ${Math.ceil(t / 1000)}` : `Còn ${clock(left(g.end))}`;
    if (line) line.visible = race() && !env.indoors;
    const gone = g.kind === 'babi' ? !here(g.it) || alive.every((id) => id === g.it || g.caught.includes(id)) : alive.every((id) => g.done.some((q) => q.id === id));
    if (left(g.end) <= 0 || gone) return finish();
    if (!mine()) return;
    if (g.kind === 'babi') hunt(dt); else if (!quiz()) { swim(); if (g.kind === 'thuyen') row(); }
    if (Math.floor(t / 1000) !== Math.floor((t + dt * 1000) / 1000) && t > 0 && t < 3500) sound.play('rim', { k: 0.3 });
  }
  return { menu, play, set quiz(f) { onQuiz = f; }, step, hear: HEAR, joined, leave: () => end(true), get night() { return !!g && !g.over && g.kind === 'babi' && mine(); }, get on() { return !!g && !g.over; } };
}
