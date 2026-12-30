// Games inside the houses, played on the sheet of play.js: a quiz in each classroom (alone, or the whole room at once through
// contest.js), the wooden fish in the pagodas (the drum school's beat, rhythm.js), two coins tossed at the shrine, and a Đông Hồ
// print at the picture-maker's, kept in the notebook.
import { rng } from 'papercraft/lib/paperkit-2d.js';
import { kept } from './device.js';
import { toast } from './share.js';

const INK = '#3a2016', RED = '#c43c2a', GOLD = '#e0aa3c', BOARD = '#2f5a46';
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, r) => a[Math.floor(r() * a.length)];

// ---- the three classrooms' questions: { q, big (a picture word), a, opts } -------------------------------------------------------
const WORDS = [['🐟', 'cá'], ['🐔', 'gà'], ['🐄', 'bò'], ['🌸', 'hoa'], ['🏠', 'nhà'], ['🌙', 'trăng'], ['🦆', 'vịt'], ['🐱', 'mèo'], ['🐶', 'chó'], ['🍚', 'cơm'], ['🌳', 'cây'], ['🐷', 'lợn'], ['🦀', 'cua'], ['🐸', 'ếch'], ['🍌', 'chuối'], ['🥚', 'trứng'], ['☀️', 'nắng'], ['🌧️', 'mưa'], ['🐝', 'ong'], ['⭐', 'sao']];
const HEADS = ['b', 'c', 'd', 'đ', 'g', 'h', 'l', 'm', 'n', 'nh', 't', 'tr', 'ch', 'v', 'x', 's'];
const SAYINGS = [['Công cha như núi ___ Sơn', 'Thái'], ['Ăn quả nhớ kẻ ___ cây', 'trồng'], ['Bầu ơi thương lấy ___ cùng', 'bí'], ['Một cây làm chẳng nên ___', 'non'], ['Có công mài sắt, có ngày nên ___', 'kim'],
  ['Lá lành đùm lá ___', 'rách'], ['Gần mực thì đen, gần đèn thì ___', 'rạng'], ['Tốt gỗ hơn tốt nước ___', 'sơn'], ['Học thầy không tày học ___', 'bạn'], ['Con có cha như nhà có ___', 'nóc'], ['Đi một ngày đàng, học một sàng ___', 'khôn'],
  ['Uống nước nhớ ___', 'nguồn'], ['Muốn sang thì bắc cầu ___', 'kiều'], ['Chuồn chuồn bay thấp thì ___', 'mưa'], ['Ếch kêu uôm uôm, ao chuôm đầy ___', 'nước'], ['Con trâu là đầu ___ nghiệp', 'cơ'], ['Nhiễu điều phủ lấy giá ___', 'gương'], ['Một con ngựa đau, cả tàu bỏ ___', 'cỏ']];
export const ASK = {
  van(r) {   // the word for the picture, among three with another first letter
    const [big, w] = pick(WORDS, r), [, , rest] = w.match(/^(ngh|ng|nh|ch|tr|th|kh|ph|gh|gi|qu|[bcdđghklmnpqrstvx])?(.*)$/), opts = new Set([w]);
    while (opts.size < 4) opts.add(pick(HEADS, r) + rest);
    return { q: 'Chữ nào viết đúng?', big, a: w, opts: shuffle([...opts], r) };
  },
  chu(r) { const [q, a] = pick(SAYINGS, r), opts = new Set([a]); while (opts.size < 4) opts.add(pick(SAYINGS, r)[1]); return { q, a, opts: shuffle([...opts], r) }; },
  tinh(r) {
    const op = Math.floor(r() * 3), n = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1)); let a, b, x;
    if (op === 0) { a = n(1, 20); b = n(1, 20); x = a + b; } else if (op === 1) { a = n(5, 24); b = n(1, a); x = a - b; } else { a = n(2, 9); b = n(2, 9); x = a * b; }
    const opts = new Set([x]); while (opts.size < 4) { const d = x + (n(0, 8) - 4 || 5); if (d >= 0) opts.add(d); }
    return { q: `${a} ${'+−×'[op]} ${b} = ?`, a: x, opts: shuffle([...opts], r) };
  },
};
const ROOM = { L0: 'van', L1: 'chu', L2: 'tinh' };

// ---- the print: a Đông Hồ pig, one woodblock a colour, the black lines last (drawn in a 240 square) -----------------------------
const BLOCKS = [['vàng hoè', GOLD], ['đỏ son', RED], ['xanh lá', '#3f7d5c'], ['nét đen', '#2a1a12']];
const pig = (q, k) => {
  const ell = (x, y, a, b) => { q.beginPath(); q.ellipse(x, y, a, b, 0, 0, 7); };
  q.fillStyle = BLOCKS[k][1]; q.strokeStyle = BLOCKS[k][1];
  if (k === 0) { ell(128, 138, 76, 46); q.fill(); ell(56, 124, 32, 28); q.fill(); for (const x of [78, 100, 150, 172]) q.fillRect(x - 7, 168, 14, 34); }
  if (k === 1) { q.beginPath(); q.moveTo(50, 100); q.lineTo(70, 84); q.lineTo(74, 108); q.fill(); ell(28, 132, 10, 9); q.fill(); q.beginPath(); q.arc(132, 134, 17, Math.PI / 2, Math.PI * 1.5); q.fill(); }
  if (k === 2) { q.fillRect(14, 202, 212, 10); for (const [x, u] of [[40, -0.6], [118, 0.2], [200, 0.7]]) { q.beginPath(); q.ellipse(x, 196, 16, 6, u, 0, 7); q.fill(); } }
  if (k === 3) {
    q.lineWidth = 4; q.lineCap = 'round'; ell(128, 138, 76, 46); q.stroke(); ell(56, 124, 32, 28); q.stroke(); ell(28, 132, 10, 9); q.stroke();
    for (const x of [78, 100, 150, 172]) q.strokeRect(x - 7, 168, 14, 34); q.beginPath(); q.arc(46, 116, 3.5, 0, 7); q.fill();
    q.beginPath(); q.arc(132, 134, 17, 0, 7); q.stroke(); q.beginPath(); q.arc(132, 125.5, 8.5, -Math.PI / 2, Math.PI / 2); q.arc(132, 142.5, 8.5, -Math.PI / 2, Math.PI / 2, true); q.stroke();
    q.beginPath(); q.moveTo(203, 130); q.bezierCurveTo(222, 118, 222, 146, 210, 140); q.stroke();
  }
};
/** The sheet of paper with the blocks pressed so far, each `off` units out of place. */
function paper(off) {
  const c = Object.assign(document.createElement('canvas'), { width: 240, height: 240 }), q = c.getContext('2d'), r = rng(7);
  q.fillStyle = '#f4e6c4'; q.fillRect(0, 0, 240, 240); for (let i = 0; i < 260; i++) { q.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.4})`; q.fillRect(r() * 240, r() * 240, 1.4, 1.4); }   // điệp: crushed shell, the shimmer of the paper
  off.forEach((d, k) => { q.save(); q.translate(d, 0); pig(q, k); q.restore(); }); return c;
}

/** g, word, state: the sheet (play.js); close() shuts it; online may be null (no room). */
export function buildHouse({ g, word, state, best, sound, quest, book, online, close }) {
  const live = () => !!online?.on;

  // ---- a classroom: ten right answers as fast as you can; a wrong one costs a new question --------------------------------------
  const quiz = (room, name, help) => ({ name, help: `${help} Chọn đáp án (phím 1-4, hoặc chạm).`, room: ROOM[room], house: true,
    reset() { Object.assign(this, { run: false, n: 0, t: 0, q: null, end: '', at: 0, flash: 0, miss: 0, live: null }); },
    get wait() { return (this.at - performance.now()) / 1000; },   // the room's start, by the clock: frames come slow in a tab out of sight
    start(on = null) { this.reset(); this.live = on; this.r = on ? rng(on.seed) : Math.random; this.at = performance.now() + (on ? on.ms : 0); this.q = ASK[this.room](this.r); this.run = true; },   // online: everybody draws from the same numbers
    pick(i) {
      if (!this.run || this.wait > 0 || !this.q.opts.length) return; const ok = this.q.opts[i] === this.q.a;
      if (ok) { this.n++; this.flash = 0.25; sound.play('chime', { k: 0.12 }); } else { this.miss = 0.35; sound.play('thud', { k: 0.3 }); }
      if (this.n >= 10) return this.done(); this.q = ASK[this.room](this.r);
    },
    done() {
      this.run = false; const t = +this.t.toFixed(1); book.stamp('h-hoc'); sound.play('chime', { k: 0.3 });
      if (this.live) { this.live.done(); this.end = `Nộp bài! ${t} giây.`; } else this.end = best(`hoc-${this.room}`, t, false) ? `Kỷ lục mới: ${t} giây!` : `Xong 10 câu: ${t} giây.`;
    },
    key(code) { if (!/^(Digit|Numpad)[1-4]$/.test(code)) return false; this.pick(+code.slice(-1) - 1); return true; },
    tap(x, y) { if (y > 0.42) this.pick((y > 0.71 ? 2 : 0) + (x > 0.5 ? 1 : 0)); },
    step(dt) { this.flash -= dt; this.miss -= dt; if (this.run && this.wait <= 0) this.t += dt; },
    draw(w, h) {
      g.fillStyle = BOARD; g.fillRect(0, 0, w, h); if (this.miss > 0) { g.fillStyle = 'rgba(196,60,42,0.35)'; g.fillRect(0, 0, w, h); }
      state.textContent = `${this.n}/10 câu · ${this.t.toFixed(1)} giây${this.live ? '' : ` · kỷ lục ${kept.folk?.[`hoc-${this.room}`] ?? '–'}`}`;
      if (this.end) return word(this.end, w / 2, h / 2, 20, '#f4dc84'); if (!this.run) return word('Bấm Chơi để bắt đầu', w / 2, h / 2, 18, '#f4dc84');
      if (this.wait > 0) return word(`Cả phòng bắt đầu sau ${Math.ceil(this.wait)}`, w / 2, h / 2, 18, '#f4dc84');
      const q = this.q, top = h * 0.42; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f2f2e6';
      g.font = `700 ${Math.min(22, w / 22)}px Georgia, 'Noto Serif', serif`; g.fillText(q.q, w / 2 + (q.big ? 22 : 0), top * 0.5); if (q.big) { g.font = `${Math.min(34, top * 0.7)}px serif`; g.fillText(q.big, w / 2 - g.measureText(q.q).width / 2 - 30, top * 0.5); }
      q.opts.forEach((o, i) => {
        const x = (i % 2) * w / 2 + 6, y = top + Math.floor(i / 2) * (h - top) / 2 + 4, bw = w / 2 - 12, bh = (h - top) / 2 - 8;
        g.fillStyle = this.flash > 0 && o === q.a ? '#f4dc84' : '#f6ecd2'; g.fillRect(x, y, bw, bh); g.fillStyle = INK; g.font = `700 ${Math.min(20, bh * 0.5)}px Georgia, 'Noto Serif', serif`; g.fillText(`${i + 1}. ${o}`, x + bw / 2, y + bh / 2 + 1);
      });
    } });

  // ---- the pagodas: the wooden fish and the bell, to the drum school's beat ---------------------------------------------------
  const MO = { name: 'Gõ mõ tụng kinh', help: 'Mõ nhỏ (←), chuông (↓), mõ lớn (→) đúng lúc nốt chạm vạch.', sheet: false, house: true,
    reset() {}, start() {
      const notes = []; for (let i = 0; i < 40; i++) if (i % 8 === 0) notes.push([i, 1]); else if (i % 8 !== 7) notes.push([i, i % 2 ? 2 : 0]);   // cốc cốc to each word, the bell to each verse
      quest.rhythm.start({ name: 'Gõ mõ tụng kinh', lanes: ['Mõ nhỏ', 'Chuông', 'Mõ lớn'], notes, gap: 0.5, struck: (l, m) => { if (m) sound.play(l === 1 ? 'bell' : 'wood', { k: 0.35, f: l === 2 ? 440 : undefined }); },
        done: ({ share, stars }) => {
          const n = Math.round(share * 100), stars2 = '★'.repeat(stars) || 'Chưa được sao nào'; toast(`${stars2} · đúng nhịp ${n}%${best('mo', n) && n ? ' · kỷ lục mới!' : ''}`);
          if (stars >= 2) book.stamp('h-mo'); if (live()) online.chat(`🙏 Gõ mõ: ${stars2}, đúng nhịp ${n}%`); close();
        } });
    },
    stop() { quest.rhythm.stop(); }, step(dt) { quest.rhythm.step(dt); }, draw() {} };

  // ---- the shrine: two coins on a red plate ------------------------------------------------------------------------------------
  const QUE = [['Quẻ Thánh', 'Một sấp một ngửa: thánh đồng ý, việc cầu sẽ thuận.'], ['Quẻ Tiếu', 'Hai mặt ngửa: thánh cười, nghĩ thêm rồi xin lại.'], ['Quẻ Âm', 'Hai mặt sấp: chưa phải lúc, cứ thong thả.']];
  const LOI = ['Có công mài sắt, có ngày nên kim.', 'Ở hiền thì lại gặp lành.', 'Thuận buồm xuôi gió.', 'Chậm mà chắc.', 'Sau cơn mưa trời lại sáng.', 'Một điều nhịn, chín điều lành.', 'Kiến tha lâu cũng đầy tổ.', 'Có chí thì nên.'];
  const XIN = { name: 'Xin quẻ âm dương', help: 'Nghĩ thầm điều muốn hỏi, rồi bấm Chơi (Space, hoặc chạm vào đĩa) để tung hai đồng xu.', house: true,
    reset() { Object.assign(this, { t: 0, coins: [true, false], res: null }); },
    start() { if (this.t > 0) return; this.t = 1.4; this.coins = [Math.random() < 0.5, Math.random() < 0.5]; this.res = null; sound.play('whoosh', { k: 0.2 }); },
    press() { this.start(); },
    step(dt) {
      if (!(this.t > 0) || (this.t -= dt) > 0) return; this.t = 0; const [a, b] = this.coins, i = a !== b ? 0 : a ? 1 : 2;
      this.res = [...QUE[i], pick(LOI, Math.random)]; sound.play(i ? 'thunk' : 'chime', { k: 0.3 }); book.stamp('h-que'); if (live()) online.chat(`🪙 Xin được ${QUE[i][0]}. "${this.res[2]}"`);
    },
    draw(w, h) {
      g.fillStyle = '#5a2a1c'; g.fillRect(0, 0, w, h); const cx = w / 2, cy = h * 0.34, R = Math.min(w * 0.24, h * 0.24);
      g.fillStyle = RED; g.beginPath(); g.ellipse(cx, cy, R * 1.4, R * 0.8, 0, 0, 7); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 3; g.stroke();
      this.coins.forEach((up, i) => {
        const x = cx + (i ? 1 : -1) * R * 0.5, y = cy - (this.t > 0 ? Math.sin(this.t / 1.4 * Math.PI) * R * 0.9 : 0), r = R * 0.32, sx = this.t > 0 ? Math.abs(Math.cos(this.t * 18 + i)) : 1;
        g.save(); g.translate(x, y); g.scale(Math.max(0.08, sx), 1); g.fillStyle = up || this.t > 0 ? GOLD : '#9a7a3a'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
        if (up && !(this.t > 0)) { g.fillStyle = '#5a2a1c'; g.fillRect(-r * 0.25, -r * 0.25, r * 0.5, r * 0.5); g.fillStyle = INK; g.font = `700 ${r * 0.42}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [dx, dy, c] of [[0, -0.62, '通'], [0, 0.62, '寶'], [-0.62, 0, '元'], [0.62, 0, '重']]) g.fillText(c, dx * r, dy * r); }
        g.restore();
      });
      state.textContent = this.res ? this.res[0] : ''; if (this.res) { word(this.res[1], w / 2, h * 0.72, Math.min(15, w / 30)); word(`“${this.res[2]}”`, w / 2, h * 0.9, Math.min(14, w / 32), INK); }
      else if (!(this.t > 0)) word('Bấm Chơi để tung xu', w / 2, h * 0.88, 16);
    } };

  // ---- the picture-maker's: press each block when it lies true over the paper ---------------------------------------------------
  const TRANH = { name: 'In tranh Đông Hồ', help: 'Ván khắc trượt qua lại trên giấy dó. Bấm Space (hoặc chạm) lúc ván nằm khớp khung để in. Mỗi màu một ván, ván nét đen in sau cùng.', house: true,
    reset() { Object.assign(this, { off: [], t: 0, x: 0, run: false, end: '' }); this.sheet = paper([]); },
    start() { this.reset(); this.run = true; },
    press() {
      if (!this.run) return; this.off.push(Math.round(this.x)); this.sheet = paper(this.off); sound.play('thunk', { k: 0.45 });
      if (this.off.length < BLOCKS.length) return; this.run = false; const n = Math.round(100 - this.off.reduce((s, d) => s + Math.min(1, Math.abs(d) / 40), 0) / BLOCKS.length * 100);
      this.end = `In xong! Khớp ${n}%${best('tranh', n) ? ' · kỷ lục mới' : ''}`; book.stamp('h-tranh', null, 2.4, this.sheet); sound.play('chime', { k: 0.3 });
    },
    step(dt) { if (this.run) { this.t += dt; this.x = Math.sin(this.t * (1.7 + this.off.length * 0.55)) * 46; } },   // each block slides a little quicker
    draw(w, h) {
      g.fillStyle = '#7a4a2c'; g.fillRect(0, 0, w, h); const s = Math.min(h - 16, w * 0.62), k = s / 240, px = (w - s) / 2, py = (h - s) / 2;
      g.drawImage(this.sheet, px, py, s, s); g.strokeStyle = GOLD; g.lineWidth = 2; g.setLineDash([6, 5]); g.strokeRect(px - 3, py - 3, s + 6, s + 6); g.setLineDash([]);
      const i = this.off.length; state.textContent = i < BLOCKS.length ? `Ván ${i + 1}/${BLOCKS.length}: ${BLOCKS[i][0]}` : 'In xong';
      if (this.run) { g.save(); g.translate(px + this.x * k, py); g.scale(k, k); g.globalAlpha = 0.5; pig(g, i); g.restore(); g.fillStyle = '#3b2416'; g.fillRect(px + this.x * k, py - 7, s, 5); }   // the block's ghost, and its back edge
      if (this.end) word(this.end, w / 2, h - 18, 17); else if (!this.run) word('Bấm Chơi để in', w / 2, h - 18, 17);
    } };

  const games = { L0: quiz('L0', 'Thi đánh vần', 'Nhìn hình, chọn chữ viết đúng. Đúng đủ 10 câu là xong.'), L1: quiz('L1', 'Thi điền ca dao', 'Chọn chữ còn thiếu trong câu ca dao, tục ngữ. Đúng đủ 10 câu là xong.'),
    L2: quiz('L2', 'Thi tính nhẩm', 'Tính nhẩm thật nhanh. Đúng đủ 10 câu là xong.'), chua: MO, chualon: MO, mieu: XIN, F: TRANH };
  return { games };
}
