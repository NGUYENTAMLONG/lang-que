// Games of the village and two seasons. The games (nhảy dây, nhảy sạp, ô ăn quan, thả diều, câu cá) are played on a sheet over
// the picture while the camera looks at where the children play them. Trung thu: a star lantern in every hand, a procession
// round the village, a feast laid out in the court. Mùa gặt: the rice turns gold, a reaping match, paddy drying in the yards
// (and taken in when it rains).
import * as THREE from 'three';
import { keep, kept } from './device.js';
import { dialog, toast } from './share.js';
import { buildHouse } from './house.js';
import { buildDuel } from './duel.js';
import { buildHomes } from './homes.js';

const $ = (id) => document.getElementById(id), make = (tag, o) => Object.assign(document.createElement(tag), o), rnd = (a, b) => a + Math.random() * (b - a);
const COURT = [-4, -13.4], POND = [16.2, -2], FIELD = [84, -12], LOOP = [[-4, -8.6], [6, -8], [8.6, -1.6], [1, 1.8], [-10, 1.6], [-14.6, -5]];
const INK = '#3a2016', RED = '#c43c2a', GOLD = '#e0aa3c', PAPER = '#f6ecd2';

export function buildPlay({ H, V, env, cast, cam, sky, sound, say, quest, book, rooms, online }) {
  const best = (id, n, more = true) => { const b = kept.folk?.[id]; if (b === undefined || (more ? n > b : n < b)) { keep({ folk: { ...kept.folk, [id]: n } }); return true; } return false; };
  const look = ([x, z], dist = 30) => { cam.ride?.(null); Object.assign(cam.want, { x, z, dist, pitch: 28 }); };

  // ---- the sheet the games are played on ------------------------------------------------------------------------------------------
  const box = document.body.appendChild(make('section', { id: 'folk', hidden: true })); box.setAttribute('aria-label', 'Trò chơi dân gian');
  box.innerHTML = '<header><b></b><span role="status"></span></header><canvas></canvas><p></p><div><button class="all" hidden>Thi cả phòng</button><button class="go">Chơi</button><button class="shut">Thôi</button></div>';
  const [title, state] = box.querySelector('header').children, cv = box.querySelector('canvas'), g = cv.getContext('2d'), help = box.querySelector('p'), goB = box.querySelector('.go'), allB = box.querySelector('.all');
  let game = null, held = false;
  function open(G) { game = G; title.textContent = G.name; help.textContent = G.help; box.hidden = false; box.classList.toggle('house', !!G.house); goB.hidden = false; allB.hidden = !((G.room || G.invite) && online?.on); allB.textContent = G.room ? 'Thi cả phòng' : 'Mời bạn'; goB.textContent = 'Chơi'; G.reset(); goB.focus({ preventScroll: true }); }
  function close() { game?.stop?.(); game = null; box.hidden = true; held = false; }
  cv.tabIndex = 0; goB.onclick = () => { game.start(); goB.textContent = 'Chơi lại'; cv.focus({ preventScroll: true }); };   // the keys go to the game, not back to the button
  box.querySelector('.shut').onclick = close;
  const press = (yes) => { held = yes; if (yes) game?.press?.(); };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); if (game?.tap) game.tap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); else press(true); });
  addEventListener('pointerup', () => { if (held) press(false); });
  addEventListener('keydown', (e) => {
    if (!game || box.hidden || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, dialog')) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); return; }   // the sheet only: not out of the house as well
    if (game.key?.(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.code === 'Space' && !e.target.closest?.('button')) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) press(true); }
  }, true);
  addEventListener('keyup', (e) => { if (e.code === 'Space' && held) press(false); });
  const fit = () => { const k = Math.min(2, devicePixelRatio), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); } g.setTransform(k, 0, 0, k, 0, 0); return [w, h]; };
  const word = (text, x, y, size = 22, color = RED) => { g.font = `700 ${size}px Georgia, 'Noto Serif', serif`; g.textAlign = 'center'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#fff6dd'; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); };
  const kid = (x, y, shirt, up = 0) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y - 44 - up, 8, 0, 7); g.fill(); g.fillStyle = shirt; g.fillRect(x - 8, y - 36 - up, 16, 20); g.fillStyle = '#37597a'; g.fillRect(x - 7, y - 16 - up, 6, 16); g.fillRect(x + 1, y - 16 - up, 6, 16); };

  // ---- nhảy dây: two turn the rope, you jump it (Space or a tap) --------------------------------------------------------------------
  const DAY = { name: 'Nhảy dây', help: 'Hai bạn quay dây. Bấm Space (hoặc chạm) để nhảy đúng lúc dây sắp chạm đất. Càng nhảy dây càng quay nhanh!', at: COURT,
    reset() { Object.assign(this, { th: Math.PI, w: 3.6, y: 0, vy: 0, n: 0, run: false, end: '' }); },
    start() { this.reset(); this.run = true; },
    press() { if (this.run && this.y === 0) { this.vy = 7.2; sound.play('whoosh', { k: 0.15 }); } },
    step(dt) {
      if (this.y > 0 || this.vy > 0) { this.vy -= 28 * dt; this.y = Math.max(0, this.y + this.vy * dt); if (!this.y) this.vy = 0; }
      if (!this.run) return; const t0 = this.th; this.th += this.w * dt;
      if (Math.floor(t0 / (2 * Math.PI)) !== Math.floor(this.th / (2 * Math.PI))) {   // the rope at the bottom
        if (this.y > 0.12) { this.n++; this.w *= 1.035; sound.play('rim', { k: 0.25 }); } else { this.run = false; sound.play('thud', { k: 0.4 }); this.end = best('day', this.n) && this.n ? `Kỷ lục mới: ${this.n} lần!` : `Vấp dây rồi! ${this.n} lần.`; }
      }
    },
    draw(w, h) {
      const base = h - 30, hand = base - 34, lx = w * 0.18, rx = w * 0.82, cy = hand + Math.cos(this.th) * (base - hand + 4) - Math.max(0, -Math.cos(this.th)) * 70, front = Math.sin(this.th) > 0;
      const rope = () => { g.strokeStyle = '#7a4a2c'; g.lineWidth = 3; g.beginPath(); g.moveTo(lx + 10, hand); g.quadraticCurveTo(w / 2, cy * 2 - hand, rx - 10, hand); g.stroke(); };
      g.fillStyle = '#d9c38a'; g.fillRect(0, base, w, h - base); if (!front) rope(); kid(lx, base, '#3f7d5c'); kid(rx, base, '#7a4a7c'); kid(w / 2, base, RED, this.y * 60); if (front) rope();
      state.textContent = `${this.n} lần · kỷ lục ${kept.folk?.day ?? 0}`; if (this.end) word(this.end, w / 2, 40); else if (!this.run) word('Bấm Chơi để bắt đầu', w / 2, 40, 18);
    } };

  // ---- nhảy sạp: the drum school's beat (rhythm.js) with the bamboo poles' clap -------------------------------------------------------
  const SAP = { name: 'Nhảy sạp', help: 'Sạp tre đóng mở theo nhịp "cắc cắc tùng tùng". Bước trái (←), nhảy (↓), bước phải (→) đúng lúc nốt chạm vạch.', at: COURT, sheet: false,
    reset() {}, start() {
      box.hidden = true; const pat = [0, 1, 2, 1, 0, 0, 2, 2, 1, 0, 1, 2, 0, 1, 2, 1], notes = []; for (let i = 0; i < 32; i++) if (i % 8 !== 7) notes.push([i, pat[i % 16]]);
      quest.rhythm.start({ name: 'Nhảy sạp', lanes: ['Bước trái', 'Nhảy', 'Bước phải'], notes, gap: 0.42, struck: (l, m) => { if (m) sound.play('rim', { k: 0.2 }); },
        done: ({ share, stars, best: row }) => { const n = Math.round(share * 100); toast(`${'★'.repeat(stars) || 'Chưa được sao nào'} · đúng nhịp ${n}% · liền ${row} nhịp${best('sap', n) && n ? ' · kỷ lục mới!' : ''}`); close(); } });
    },
    stop() { quest.rhythm.stop(); }, step(dt) { quest.rhythm.step(dt); }, draw() {} };

  // ---- ô ăn quan: you below, the old man above. 0 and 6 are the mandarins' squares, 1-5 yours, 7-11 his ----------------------------------
  const QUAN = [0, 6], mine = (i) => i >= 1 && i <= 5, his = (i) => i >= 7;
  const OAN = { name: 'Ô ăn quan', help: 'Chọn một ô của bạn (hàng dưới, hoặc phím 1-5), rồi chọn hướng rải (← →, hoặc chạm nửa trái/phải của ô). Ăn quan được 10 điểm, mỗi dân 1 điểm.', at: COURT,
    reset() { Object.assign(this, { s: [0, 5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5], big: [true, false, false, false, false, false, true], score: [0, 0], pick: 0, turn: 0, frames: [], ft: 0, run: false, end: '', msg: '' }); },
    start() { this.reset(); this.run = true; this.msg = 'Lượt bạn'; },
    empty(b, i) { return b.s[i] === 0 && !b.big[i]; },
    /** One move on board b by player p from square i going d (+1 or -1); returns the boards to show, step by step. */
    play(b, p, i, d) {
      const out = [], snap = () => out.push({ s: [...b.s], big: [...b.big], score: [...b.score] }), next = (k) => (k + d + 12) % 12;
      let hand = b.s[i]; b.s[i] = 0; snap();
      for (;;) {
        while (hand) { i = next(i); b.s[i]++; hand--; snap(); }
        const n = next(i);
        if (QUAN.includes(n) && !this.empty(b, n)) break;            // the next square is a mandarin's: the turn is over
        if (!this.empty(b, n)) { hand = b.s[n]; b.s[n] = 0; i = n; snap(); continue; }   // full: pick it up and sow on
        for (let e = n, m = next(n); this.empty(b, e) && !this.empty(b, m); e = next(m), m = next(e)) { b.score[p] += b.s[m] + (b.big[m] ? 10 : 0); b.s[m] = 0; b.big[m] = false; snap(); }   // an empty square, then a full one: eat it, and again
        break;
      }
      return out;
    },
    over(b) { return this.empty(b, 0) && this.empty(b, 6); },
    move(p, i, d) {
      const b = { s: this.s, big: this.big, score: this.score }; this.frames = this.play(b, p, i, d); this.ft = 0; this.turn = 1 - p; this.pick = 0;
      sound.play('rim', { k: 0.15 }); this.msg = p ? 'Lượt bạn' : 'Ông Tư đang nghĩ...';
    },
    /** Before a turn: nobody left on your side, so you lay out five of your own (or the game is over). */
    feed(p) {
      const own = p ? [7, 8, 9, 10, 11] : [1, 2, 3, 4, 5]; if (own.some((k) => this.s[k])) return true;
      if (this.score[p] < 5) return false; this.score[p] -= 5; for (const k of own) this.s[k] = 1; return true;
    },
    think() {   // the old man: every square and both ways, the best take; on a tie, any
      let top = -1, all = []; for (const i of [7, 8, 9, 10, 11]) for (const d of [1, -1]) { if (!this.s[i]) continue; const b = { s: [...this.s], big: [...this.big], score: [...this.score] }; this.play(b, 1, i, d); const v = b.score[1] - this.score[1] + Math.random() * 0.5; if (v > top) { top = v; all = [[i, d]]; } }
      return all[0];
    },
    end2() { for (let k = 1; k < 12; k++) if (k !== 6) { this.score[k < 6 ? 0 : 1] += this.s[k]; this.s[k] = 0; } this.run = false; const [a, b] = this.score; this.end = a > b ? `Bạn thắng ${a} - ${b}!` : a < b ? `Ông Tư thắng ${b} - ${a}.` : `Hòa ${a} - ${b}.`; if (a > b) best('oan', a); sound.play('chime', { k: 0.3 }); },
    step(dt) {
      if (this.frames.length) { if ((this.ft -= dt) <= 0) { this.ft = 0.16; const f = this.frames.shift(); Object.assign(this, { s: f.s, big: f.big, score: f.score }); } return; }
      if (!this.run) return; if (this.over(this)) return this.end2();
      if (!this.feed(this.turn)) return this.end2();
      if (this.turn === 1 && !this.frames.length) { const m = this.think(); if (m) this.move(1, ...m); }
    },
    choose(i, d) { if (!this.run || this.turn || this.frames.length || !mine(i) || !this.s[i]) return; if (!d) { this.pick = i; return; } this.move(0, i, d); },
    key(code) { if (!this.run) return false; const k = /^Digit([1-5])$/.exec(code); if (k) { this.choose(+k[1]); return true; } if (this.pick && (code === 'ArrowLeft' || code === 'ArrowRight')) { this.choose(this.pick, code === 'ArrowLeft' ? -1 : 1); return true; } return false; },
    tap(x, y) { if (!this.run) return; const c = Math.floor((x - 0.1) / 0.16) + 1; if (y > 0.5 && c >= 1 && c <= 5) { const half = (x - 0.1) / 0.16 - (c - 1); this.choose(c, this.pick === c ? (half < 0.5 ? -1 : 1) : 0); } },
    draw(w, h) {
      const x0 = w * 0.1, cw = w * 0.16, top = h * 0.2, ch = h * 0.3, dots = (n, cx, cy, big) => { if (big) { g.fillStyle = RED; g.beginPath(); g.arc(cx, cy - 10, 11, 0, 7); g.fill(); } g.fillStyle = INK; for (let k = 0; k < Math.min(n, 18); k++) { g.beginPath(); g.arc(cx + ((k % 6) - 2.5) * 7, cy + 8 + Math.floor(k / 6) * 7 - (big ? 0 : 12), 2.6, 0, 7); g.fill(); } g.font = '700 12px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#7a4a2c'; g.fillText(n + (big ? '+Q' : ''), cx, cy + ch * 0.42); };
      g.fillStyle = '#d9c38a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a4a2c'; g.lineWidth = 2.5;
      g.beginPath(); g.ellipse(x0, top + ch, cw * 0.55, ch, 0, Math.PI / 2, Math.PI * 1.5); g.stroke(); g.beginPath(); g.ellipse(x0 + 5 * cw, top + ch, cw * 0.55, ch, 0, -Math.PI / 2, Math.PI / 2); g.stroke();
      for (let c = 0; c < 5; c++) for (const r of [0, 1]) { const i = r ? c + 1 : 11 - c; if (i === this.pick) { g.fillStyle = 'rgba(224,170,60,.45)'; g.fillRect(x0 + c * cw, top + r * ch, cw, ch); } g.strokeRect(x0 + c * cw, top + r * ch, cw, ch); dots(this.s[i], x0 + (c + 0.5) * cw, top + (r + 0.5) * ch, false); }
      dots(this.s[0], x0 - cw * 0.28, top + ch, this.big[0]); dots(this.s[6], x0 + 5 * cw + cw * 0.28, top + ch, this.big[6]);
      if (this.pick) { word('◀', x0 + (this.pick - 1) * cw + 10, top + ch * 1.6, 16); word('▶', x0 + this.pick * cw - 10, top + ch * 1.6, 16); }
      state.textContent = `Bạn ${this.score[0]} · Ông Tư ${this.score[1]}`; word(this.end || (this.run ? this.msg : 'Bấm Chơi để bày quân'), w / 2, top - 12, 17);
    } };

  // ---- thả diều: hold to pull the string when the wind lifts, let go before it snaps ---------------------------------------------------
  const DIEU = { name: 'Thả diều', help: 'Giữ Space (hoặc giữ chuột) để kéo dây khi gió lên, thả ra khi dây căng đỏ kẻo đứt. Giữ diều bay cao trong một phút!', at: FIELD,
    reset() { Object.assign(this, { h: 0.3, ten: 0, red: 0, t: 0, high: 0, run: false, end: '' }); },
    start() { this.reset(); this.run = true; },
    gust() { return 0.35 + env.wind * 0.5 + 0.28 * Math.sin(this.t * 0.8) + 0.18 * Math.sin(this.t * 2.3 + 1) + 0.1 * Math.sin(this.t * 5.1); },
    step(dt) {
      if (!this.run) return; this.t += dt; const w = this.gust();
      this.ten += ((held ? w * 1.35 : 0.12) - this.ten) * Math.min(1, dt * 3); this.h = Math.min(1, Math.max(0, this.h + (held ? (w - 0.32) * 0.55 : -0.07) * dt));
      this.red = this.ten > 1 ? this.red + dt : Math.max(0, this.red - dt); if (this.h > 0.55) this.high += dt;
      const stop = (text) => { this.run = false; this.end = text; sound.play('thud', { k: 0.3 }); };
      if (this.red > 0.7) return stop(`Đứt dây rồi! Diều bay cao được ${Math.round(this.high)} giây.`);
      if (this.h <= 0) return stop(`Diều rơi mất rồi! ${Math.round(this.high)} giây.`);
      if (this.t >= 60) { this.run = false; const n = Math.round(this.high); this.end = best('dieu', n) ? `Kỷ lục mới: ${n} giây diều bay cao!` : `Hết giờ! ${n} giây diều bay cao.`; sound.play('chime', { k: 0.3 }); }
    },
    draw(w, h) {
      const sk = g.createLinearGradient(0, 0, 0, h); sk.addColorStop(0, '#9cc7d8'); sk.addColorStop(1, '#f3e2b4'); g.fillStyle = sk; g.fillRect(0, 0, w, h); g.fillStyle = '#8f9a44'; g.fillRect(0, h - 22, w, 22);
      const kx = w * 0.62 + Math.sin(this.t * 1.3) * 18, ky = (1 - this.h) * (h - 60) + 20, hx = w * 0.2, hy = h - 40;
      g.strokeStyle = this.red > 0 ? RED : '#5a4a3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo((hx + kx) / 2, Math.max(hy, ky) - (1 - Math.min(1, this.ten)) * -40, kx, ky); g.stroke();
      g.save(); g.translate(kx, ky); g.rotate(Math.sin(this.t * 2) * 0.15); g.fillStyle = RED; g.beginPath(); g.moveTo(0, -22); g.lineTo(18, 0); g.lineTo(0, 26); g.lineTo(-18, 0); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.moveTo(0, -22); g.lineTo(18, 0); g.lineTo(0, 0); g.fill();
      g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 26); for (let k = 1; k < 6; k++) g.lineTo(Math.sin(this.t * 4 + k) * 6, 26 + k * 9); g.stroke(); g.restore(); kid(hx, h - 22, '#e3b04a');
      g.fillStyle = 'rgba(58,32,22,.2)'; g.fillRect(w - 26, 14, 12, h - 50); const tk = Math.min(1, this.ten / 1.2); g.fillStyle = this.ten > 1 ? RED : this.ten > 0.8 ? GOLD : '#3f7d5c'; g.fillRect(w - 26, 14 + (h - 50) * (1 - tk), 12, (h - 50) * tk);
      state.textContent = this.run ? `${Math.ceil(60 - this.t)} giây · gió ${this.gust() > 0.6 ? 'mạnh' : this.gust() > 0.35 ? 'vừa' : 'lặng'}` : `Kỷ lục ${kept.folk?.dieu ?? 0} giây`; if (this.end) word(this.end, w / 2, h / 2, 17); else if (!this.run) word('Bấm Chơi để thả diều', w / 2, h / 2, 18);
    } };

  // ---- câu cá: cast, wait for the float to go under, strike, reel without breaking the line --------------------------------------------
  const FISH = [['cá rô', 0.25, 0.9], ['cá diếc', 0.3, 0.8], ['cá chép', 1.2, 0.35], ['cá trắm', 2.4, 0.15], ['chiếc dép', 0.2, 0.08]];
  const CA = { name: 'Câu cá', help: 'Bấm để quăng câu. Khi phao chìm, bấm ngay để giật! Rồi giữ để kéo, thả ra khi dây căng đỏ. Câu được bao nhiêu trong hai phút?', at: POND,
    reset() { Object.assign(this, { st: 'idle', t: 0, wait: 0, got: [], ten: 0, pull: 0, fish: null, run: false, end: '', msg: '', left: 120 }); },
    start() { this.reset(); this.run = true; this.st = 'ready'; this.msg = 'Bấm để quăng câu'; },
    press() {
      if (!this.run) return;
      if (this.st === 'ready') { this.st = 'wait'; this.wait = rnd(2, 6); this.msg = 'Chờ cá cắn câu...'; sound.play('whoosh', { k: 0.2 }); sky.ripple?.(POND[0], POND[1] + 1, 1); }
      else if (this.st === 'wait') { this.st = 'ready'; this.msg = 'Giật sớm quá! Quăng lại nào.'; }
      else if (this.st === 'bite') { const r = Math.random() * FISH.reduce((n, f) => n + f[2], 0); let k = 0, a = 0; while ((a += FISH[k][2]) < r) k++; this.fish = FISH[k]; this.st = 'reel'; this.pull = 0; this.ten = 0.3; this.msg = 'Dính rồi! Giữ để kéo...'; sound.play('splash', { k: 0.2 }); }
    },
    step(dt) {
      if (!this.run) return; this.t += dt; if ((this.left -= dt) <= 0) { this.run = false; const kg = this.got.reduce((n, f) => n + f[1], 0); this.end = `Hết giờ! ${this.got.length} con, ${kg.toFixed(1)} cân.`; if (best('ca', +kg.toFixed(1))) this.end += ' Kỷ lục!'; sound.play('chime', { k: 0.3 }); return; }
      if (this.st === 'wait' && (this.wait -= dt) <= 0) { this.st = 'bite'; this.wait = 0.9; this.msg = 'Phao chìm! Bấm mau!'; sound.play('splash', { k: 0.12 }); }
      else if (this.st === 'bite' && (this.wait -= dt) <= 0) { this.st = 'ready'; this.msg = 'Cá ăn mất mồi rồi. Quăng lại nào.'; }
      else if (this.st === 'reel') {
        const fight = this.fish[1] * (0.5 + 0.5 * Math.sin(this.t * 6.3) * Math.sin(this.t * 2.1));
        this.ten += ((held ? 0.55 + fight * 0.45 : 0.1) - this.ten) * Math.min(1, dt * 2.5); if (held) this.pull += dt * 0.42 / (0.6 + this.fish[1] * 0.5);
        if (this.ten > 1) { this.st = 'ready'; this.msg = `Đứt dây! ${this.fish[0]} chạy mất rồi.`; sound.play('thud', { k: 0.3 }); }
        else if (this.pull >= 1) { this.got.push(this.fish); this.st = 'ready'; this.msg = `Được ${this.fish[0]}${this.fish[0] === 'chiếc dép' ? ', ha ha!' : `, ${this.fish[1]} cân!`} Quăng tiếp nào.`; sound.play('chime', { k: 0.25 }); sky.ripple?.(POND[0], POND[1] + 1, 1.4); }
      }
    },
    draw(w, h) {
      g.fillStyle = '#9cc7d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#5b8fa8'; g.fillRect(0, h * 0.42, w, h); g.fillStyle = '#8f9a44'; g.fillRect(0, h - 26, w * 0.3, 26);
      const fx = w * 0.62, fy = h * 0.46 + (this.st === 'bite' ? 9 : Math.sin(this.t * 2) * 2), up = this.st === 'reel';
      g.strokeStyle = '#5a4a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.14, h - 46); g.lineTo(w * 0.36, h * 0.18); g.stroke(); g.lineWidth = 1.2; g.strokeStyle = this.ten > 0.85 ? RED : '#3a2016';
      if (this.st !== 'idle' && this.st !== 'ready') { g.beginPath(); g.moveTo(w * 0.36, h * 0.18); g.lineTo(fx - (up ? this.pull * w * 0.24 : 0), fy); g.stroke(); g.fillStyle = RED; g.beginPath(); g.arc(fx - (up ? this.pull * w * 0.24 : 0), fy, 4, 0, 7); g.fill(); }
      kid(w * 0.12, h - 26, '#37597a');
      if (up) { g.fillStyle = '#3a5a68'; g.beginPath(); g.ellipse(fx - this.pull * w * 0.24 + 10, fy + 20 - this.pull * 6, 16 + this.fish[1] * 6, 6, Math.sin(this.t * 8) * 0.3, 0, 7); g.fill(); g.fillStyle = 'rgba(58,32,22,.2)'; g.fillRect(w - 26, 14, 12, h - 50); g.fillStyle = this.ten > 0.85 ? RED : '#3f7d5c'; g.fillRect(w - 26, 14 + (h - 50) * (1 - this.ten), 12, (h - 50) * this.ten); }
      state.textContent = this.run ? `${Math.ceil(this.left)} giây · ${this.got.length} con` : `Kỷ lục ${kept.folk?.ca ?? 0} cân`; word(this.end || (this.run ? this.msg : 'Bấm Chơi để ra ao'), w / 2, 30, 16);
    } };

  // ---- thi gặt lúa (Mùa gặt): ← → in turn, a sweep of the sickle each; two neighbours reap beside you ---------------------------------------
  const GAT = { name: 'Thi gặt lúa', help: 'Bấm ← rồi → (hoặc chạm nửa trái, nửa phải) thật đều tay để vung liềm. Ai gặt hết 30 khóm trước là thắng!', at: [33, -18],
    reset() { Object.assign(this, { cut: [0, 0, 0], last: 0, t: 0, run: false, end: '' }); },
    start() { this.reset(); this.run = true; },
    swing(side) { if (!this.run || side === this.last) return; this.last = side; this.cut[0] = Math.min(30, this.cut[0] + 1); sound.play('sweep', { k: 0.12 }); },
    key(code) { if (code === 'ArrowLeft' || code === 'ArrowRight') { this.swing(code === 'ArrowLeft' ? 1 : 2); return true; } return false; },
    tap(x) { this.swing(x < 0.5 ? 1 : 2); },
    step(dt) {
      if (!this.run) return; this.t += dt; this.cut[1] = Math.min(30, this.cut[1] + dt * rnd(3.4, 4.6) * 0.5); this.cut[2] = Math.min(30, this.cut[2] + dt * rnd(3, 4.4) * 0.5);
      const win = this.cut.findIndex((c) => c >= 30); if (win < 0) return; this.run = false;
      this.end = win === 0 ? `Bạn gặt nhanh nhất! ${this.t.toFixed(1)} giây.` : `${['', 'Bác Hai', 'Cô Ba'][win]} gặt xong trước rồi!`; if (win === 0) best('gat', +this.t.toFixed(1), false); sound.play('chime', { k: 0.3 });
    },
    draw(w, h) {
      g.fillStyle = '#e7c563'; g.fillRect(0, 0, w, h); ['Bạn', 'Bác Hai', 'Cô Ba'].forEach((n, r) => {
        const y = 40 + r * ((h - 50) / 3); g.fillStyle = INK; g.font = '700 13px Georgia, serif'; g.textAlign = 'left'; g.fillText(n, 8, y + 4);
        for (let k = 0; k < 30; k++) { const x = 70 + k * (w - 90) / 30, done = k < this.cut[r]; g.strokeStyle = done ? '#b08a3a' : '#c9962c'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 14); g.lineTo(x + (done ? 0 : 2), y + (done ? 10 : -10)); g.stroke(); if (!done) { g.fillStyle = '#f0c64f'; g.beginPath(); g.ellipse(x + 3, y - 12, 2.5, 5, 0.4, 0, 7); g.fill(); } }
      });
      state.textContent = `${Math.floor(this.cut[0])}/30 khóm`; if (this.end) word(this.end, w / 2, h / 2, 17); else if (!this.run) word('Bấm Chơi để vào đồng', w / 2, h / 2, 18);
    } };

  const GAMES = { day: DAY, sap: SAP, oan: OAN, dieu: DIEU, ca: CA };
  // ---- the games inside the houses (house.js): "Chơi ở đây" while you are in one, whether on a quest or not --------------------
  const two = buildDuel({ g, word, state, sound, book, online, rooms, begin: (G, live) => { close(); open(G); G.start(live); goB.hidden = allB.hidden = true; cv.focus({ preventScroll: true }); } });   // with a friend: no starting over alone
  const HOUSE = { ...buildHomes({ g, word, state, best, sound, quest, close }).games, ...buildHouse({ g, word, state, best, sound, quest, book, online, close }).games, dinh: two.games.co, voduong: two.games.vo }, hereB = $('here'), launch = (G) => { if (G.sheet === false) { game = G; G.start(); } else open(G); };
  hereB.onclick = () => { const G = HOUSE[rooms.on]; if (G) launch(G); };
  allB.onclick = () => { if (game.room) online.contest.play(game.room); else two.invite(game); };
  if (online) online.contest.quiz = (kind, seed, ms, done) => { const G = Object.values(HOUSE).find((q) => q.room === kind); close(); open(G); G.start({ seed, ms, done }); goB.hidden = allB.hidden = true; cv.focus({ preventScroll: true }); };   // the whole room's quiz: no starting over alone
  let menu = null; $('folk-games').onclick = () => {
    menu ??= dialog('folk-menu', `<h2>Trò chơi dân gian</h2><div class="pick">${Object.entries(GAMES).map(([k, G]) => `<button data-game="${k}">${G.name}<small>${G.help.split('.')[0]}.</small></button>`).join('')}</div><p><button data-close>Để sau</button></p>`);
    for (const b of menu.querySelectorAll('[data-game]')) b.onclick = () => { menu.close(); $('games').open = false; const G = GAMES[b.dataset.game]; look(G.at); if (G.sheet === false) { game = G; G.start(); } else open(G); };
    menu.showModal();
  };

  // ---- Trung thu ------------------------------------------------------------------------------------------------------------------------
  const star = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.1 : 0.24, u = i / 10 * Math.PI * 2 + Math.PI / 2; (i ? s.lineTo : s.moveTo).call(s, Math.cos(u) * r, Math.sin(u) * r); } const geo = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }); geo.translate(0, 0, -0.035); return geo; })();
  const persons = cast.actors.filter((a) => a.kind === 'person'), LAMPS = ['#ffcf4a', '#ff8a3a', '#ff5a5a', '#ffe28a', '#f78ad0'];
  let moon = null; function feast() {
    if (moon) return moon; const lamps = new THREE.InstancedMesh(star, new THREE.MeshBasicMaterial({ color: '#ffffff' }), persons.length + 8), c = new THREE.Color();
    for (let i = 0; i < lamps.count; i++) lamps.setColorAt(i, c.set(LAMPS[i % LAMPS.length]).multiplyScalar(1.5)); lamps.frustumCulled = false; H.scene.add(lamps);
    const table = new THREE.Group(), wood = new THREE.MeshLambertMaterial({ color: '#7a4a2c' }), add = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); m.position.set(x, y, z); m.castShadow = true; table.add(m); return m; };
    add(new THREE.BoxGeometry(3.4, 0.12, 1.5), '#8a5a34', 0, 0.62, 0); for (const [x, z] of [[-1.5, -0.6], [1.5, -0.6], [-1.5, 0.6], [1.5, 0.6]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.12), wood); l.position.set(x, 0.3, z); table.add(l); }
    add(new THREE.CylinderGeometry(0.9, 0.8, 0.08, 16), '#c43c2a', 0, 0.72, 0); add(new THREE.SphereGeometry(0.34, 12, 10), '#9ab84a', 0, 1.06, 0);   // the tray, a pomelo
    const cakes = []; for (let i = 0; i < 6; i++) { const u = i / 6 * Math.PI * 2; cakes.push(add(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 12), i % 2 ? '#c98a3a' : '#f2e2b8', Math.cos(u) * 0.6, 0.81, Math.sin(u) * 0.6)); }
    for (const [x, col] of [[-1.25, '#e3b04a'], [1.25, '#d8487a']]) add(new THREE.SphereGeometry(0.16, 8, 6), col, x, 0.84, 0.3);
    table.position.set(COURT[0], 0, COURT[1] + 1.6); table.visible = false; H.scene.add(table);
    return (moon = { lamps, table, cakes, o: new THREE.Object3D(), walkers: [], party: 0 });
  }
  let mid = false; const march = (a, k) => (dt) => {
    if (moon.party > 0) { const u = k / moon.walkers.length * Math.PI * 2, x = COURT[0] + Math.cos(u) * 4.2, z = COURT[1] + 1.6 + Math.sin(u) * 2.4; a.path = a.path?.length ? a.path : quest.route(x, z, a.pos, false); if (!quest.along(a, a.path, 2.4, dt)) { a.mode = 'idle'; a.head = [COURT[0] - a.pos.x, COURT[1] + 1.6 - a.pos.z]; } else a.mode = 'walk'; return; }
    if (!a.path?.length) { a.wp = ((a.wp ?? k) + 1) % LOOP.length; a.path = quest.route(...LOOP[a.wp], a.pos, false); }
    a.mode = quest.along(a, a.path, 1.7, dt) ? 'walk' : 'idle';
  };
  function moonOn(yes) {
    if (yes === mid) return; mid = yes; const m = feast(); env.festival = yes; m.table.visible = yes; m.lamps.visible = yes; $('moon').setAttribute('aria-pressed', yes); $('phaco').hidden = !yes;
    if (yes) {
      document.body.dataset.tet = 'Tết Trung thu'; if (env.hour < 18.6 && env.hour > 5) env.hour = 19.2; for (const c of m.cakes) c.visible = true;
      m.walkers = persons.filter((a) => !a.hero && !a.story && !a.tet && !a.guest && a.P.scale < 1).slice(0, 14); if (m.walkers.length < 8) m.walkers.push(...persons.filter((a) => !a.hero && !a.story && !a.tet && !a.guest && !m.walkers.includes(a)).slice(0, 10 - m.walkers.length));
      m.walkers.forEach((a, k) => { a.fete = { area: a.area, route: a.route, act: a.act, drive: a.drive }; a.path = null; a.wp = k % LOOP.length; if (a.hidden) cast.fold(a, true); a.drive = march(a, k); });
      toast('Tết Trung thu! Trẻ con rước đèn ông sao quanh làng.\nBấm "Phá cỗ" khi muốn cả làng ra sân đình.'); for (const [n, wait] of [['drum', 0], ['drum', 0.4], ['cymbal', 0.8]]) sound.play(n, { k: 0.3, wait });
    } else {
      delete document.body.dataset.tet; for (const a of m.walkers) { Object.assign(a, a.fete); a.fete = null; a.path = null; a.mode = 'idle'; } m.walkers = []; m.party = 0; toast('Rằm qua rồi, đèn cất đi.');
    }
  }
  $('moon').onclick = () => moonOn(!mid);
  $('phaco').onclick = () => { if (!moon || moon.party > 0) return; moon.party = 14; for (const a of moon.walkers) a.path = null; look([COURT[0], COURT[1] + 1.6], 34); say('Phá cỗ thôi cả làng ơi!', () => [COURT[0], 3.4, COURT[1] + 1.6], 3); sound.play('drum', { k: 0.4 }); };

  // ---- Mùa gặt ---------------------------------------------------------------------------------------------------------------------------
  let ripe = false, crop = null; const MATS = ['A', 'B', 'C'].map((k) => V.doors[k]).filter(Boolean);
  function harvest(yes) {
    if (yes === ripe) return; ripe = yes; $('harvest').setAttribute('aria-pressed', yes); $('gat').hidden = !yes;
    if (!crop) {
      const [green, gold] = V.rice, im = new THREE.InstancedMesh(gold.im.geometry, gold.im.material, green.im.count); im.instanceMatrix.copy(green.im.instanceMatrix); im.frustumCulled = false; im.castShadow = true; im.visible = false; H.scene.add(im);
      const c = make('canvas', { width: 128, height: 128 }), q = c.getContext('2d'); q.fillStyle = '#e7c563'; q.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { q.fillStyle = i % 3 ? '#d4a93e' : '#f3d98a'; q.fillRect(Math.random() * 128, Math.random() * 128, 2, 1.2); }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.MeshLambertMaterial({ map: tex });
      const mats = MATS.map(([x, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z + 2.8); m.receiveShadow = true; m.visible = false; H.scene.add(m); return m; });
      crop = { im, green, entry: { im, spots: green.spots }, mats, wet: false };
    }
    crop.im.visible = yes; crop.green.im.visible = !yes; V.rice[0] = yes ? crop.entry : crop.green; for (const m of crop.mats) m.visible = yes && env.rain < 0.3;   // the wind still moves it (sky.js)
    toast(yes ? 'Mùa gặt! Lúa chín vàng đồng, thóc phơi đầy sân.\nTrời mưa thì nhớ cất thóc nhé!' : 'Hết mùa gặt, ruộng lại xanh.');
  }
  $('harvest').onclick = () => harvest(!ripe); $('gat').onclick = () => { look(GAT.at, 34); open(GAT); };

  function step(dt) {
    const G = !game && !quest.rhythm.on && HOUSE[rooms.on]; if (hereB.hidden === !!G) { hereB.hidden = !G; if (G) hereB.textContent = `Chơi ở đây: ${G.name}`; }
    if (game) { game.step(dt); if (game && !box.hidden) { const [w, h] = fit(); game.draw(w, h); } else if (game?.sheet === false && !quest.rhythm.on) game = null; }   // a game may close itself as it steps
    if (mid && moon) {
      const { lamps, o } = moon; if (moon.party > 0 && (moon.party -= dt) <= 0) { for (const a of moon.walkers) a.path = null; for (const c of moon.cakes) c.visible = true; }
      if (moon.party > 0 && moon.party < 11) for (const c of moon.cakes) c.visible = false;   // eaten
      persons.forEach((a, i) => {
        const on = !a.hidden && !env.folded && !!a.guest === !!env.indoors, f = a.head ? Math.hypot(...a.head) || 1 : 1, hx = a.head ? a.head[0] / f : 1, hz = a.head ? a.head[1] / f : 0;
        o.position.set(a.pos.x + hx * 0.45 - hz * 0.2, a.pos.y + a.P.h * a.s * 0.72 + 0.4 + Math.sin(a.life * 3 + i) * 0.05, a.pos.z + hz * 0.45 + hx * 0.2); o.rotation.set(0, Math.atan2(hx, hz) + Math.PI / 2, Math.sin(a.life * 2 + i) * 0.2); o.scale.setScalar(on ? 1 : 0); o.updateMatrix(); lamps.setMatrixAt(i, o.matrix);
      });
      lamps.instanceMatrix.needsUpdate = true; lamps.visible = !env.folded;
    }
    if (ripe && crop) { const wet = env.rain > 0.3; if (wet !== crop.wet) { crop.wet = wet; for (const m of crop.mats) m.visible = !wet; if (wet) say('Mưa rồi! Cất thóc mau!', () => [MATS[0][0], 3, MATS[0][1] + 2.8], 2.6); } }
  }
  return { step, open: (k) => { const G = GAMES[k] ?? (k === 'gat' ? GAT : null); if (G?.sheet === false) { game = G; G.start(); } else if (G) open(G); }, get game() { return game; }, moon: moonOn, harvest, get trungthu() { return mid; }, get ripe() { return ripe; }, games: { ...GAMES, gat: GAT }, house: HOUSE };
}
