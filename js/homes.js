// Games in the village's homes, shops and the manor, on the sheet of play.js; all played alone. Five are a question and four answers
// (choose() below): Bờm's fan, grandma's tale, the shops' change, the bánh chưng's steps, the manor's feast tray. Three have their own
// way: the weaver's colours to remember, the farmer's pestle to the beat (rhythm.js), the fisherman's net to mend.
import { kept } from './device.js';
import { toast } from './share.js';

const INK = '#3a2016', RED = '#c43c2a', GOLD = '#e0aa3c', CREAM = '#f6ecd2';
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
/** The right answer and three others from `pool`, in any order. */
export const four = (a, pool) => shuffle([a, ...shuffle(pool.filter((x) => x !== a)).slice(0, 3)]);

// ---- what the five question games ask ---------------------------------------------------------------------------------------------
const OFFERS = [['ba bò chín trâu', 'trâu'], ['ao sâu cá mè', 'mè'], ['một bè gỗ lim', 'lim'], ['đôi chim đồi mồi', 'mồi'], ['nắm xôi', null]];
const LAUGH = 'Bờm cười, đổi luôn!', NO = (x) => `Chẳng lấy ${x}`;
export const TALES = [
  ['Cây khế', [['Cha mẹ mất, người anh tham lam chia gia tài thế nào?', 'Anh lấy hết, em được cây khế', ['Chia đôi công bằng', 'Em lấy hết của cải', 'Bán hết chia tiền']],
    ['Khế chín, con gì bay đến ăn?', 'Một con chim lạ to lớn', ['Một đàn quạ', 'Con công xòe đuôi', 'Đôi cò trắng']],
    ['Chim nói gì với người em?', 'Ăn một quả, trả cục vàng', ['Ăn một quả, trả một quả', 'Cho ta ăn hết đi', 'Bán khế cho ta']],
    ['Người anh đổi lấy cây khế, may túi thế nào?', 'Túi to mười hai gang', ['Túi ba gang như em', 'Chẳng may túi nào', 'Túi một gang']],
    ['Rồi người anh ra sao?', 'Lấy vàng nhiều quá, rơi xuống biển', ['Giàu nhất vùng', 'Chim không đến nữa', 'Trả cây khế cho em']]]],
  ['Thánh Gióng', [['Cậu bé làng Gióng lên ba tuổi mà thế nào?', 'Chẳng biết nói, biết cười', ['Đã đi học chữ', 'Đánh vật giỏi', 'Hay khóc nhè']],
    ['Nghe sứ giả tìm người đánh giặc, Gióng nói gì?', 'Xin ngựa sắt, roi sắt, giáp sắt', ['Con muốn đi chơi', 'Cho con bát cơm', 'Con sợ giặc lắm']],
    ['Rồi Gióng thế nào?', 'Lớn nhanh như thổi', ['Ngủ một giấc dài', 'Trốn vào rừng sâu', 'Đi học võ ba năm']],
    ['Roi sắt gãy, Gióng làm gì?', 'Nhổ bụi tre quật giặc', ['Bỏ chạy về nhà', 'Xin roi mới', 'Ngồi nghỉ']],
    ['Thắng giặc xong, Gióng đi đâu?', 'Cưỡi ngựa bay về trời', ['Về làm vua', 'Về nhà ngủ', 'Đi buôn xa']]]],
  ['Sự tích trầu cau', [['Hai anh em nhà họ Cao giống nhau thế nào?', 'Giống như hai giọt nước', ['Chẳng giống chút nào', 'Anh cao, em thấp', 'Chỉ giống giọng nói']],
    ['Người em buồn bỏ đi, đến bờ suối thì sao?', 'Hóa thành tảng đá', ['Gặp ông tiên', 'Lấy vợ', 'Đi buôn']],
    ['Người anh đi tìm em, ngồi bên đá thì hóa thành gì?', 'Cây cau', ['Cây đa', 'Bụi tre', 'Cây gạo']],
    ['Người vợ tìm chồng, hóa thành gì quấn lấy cây cau?', 'Dây trầu', ['Dây bìm bìm', 'Dây mướp', 'Dây khoai']],
    ['Nhai trầu, cau với vôi thì thấy gì?', 'Nước đỏ thắm như son', ['Nước xanh như lá', 'Chẳng có gì', 'Ngọt như đường']]]],
];
const SHOPS = { S0: [['cam', 'quả', 3], ['bưởi', 'quả', 8], ['chuối', 'nải', 6], ['ổi', 'quả', 2]], S1: [['rau muống', 'mớ', 3], ['mồng tơi', 'mớ', 2], ['bắp cải', 'cái', 6], ['hành lá', 'mớ', 1]], S2: [['bánh gai', 'chiếc', 4], ['bánh giò', 'chiếc', 5], ['bánh khúc', 'chiếc', 3], ['bánh chưng', 'chiếc', 9]] };
/** A customer: n of something, paid with the next note up (or the one after); how much back. */
export function sale(goods) {
  const [what, unit, price] = pick(goods), n = 1 + Math.floor(Math.random() * 4), sum = n * price, notes = [10, 20, 50, 100].filter((x) => x >= sum), paid = notes[Math.random() < 0.7 ? 0 : Math.min(1, notes.length - 1)], back = paid - sum;
  const opts = new Set([back]); for (const d of shuffle([1, 2, 3, 4, 5, -1, -2, -3, -4, -5, 10, -10])) { if (opts.size === 4) break; if (back + d >= 0) opts.add(back + d); }
  return { q: `Khách mua ${n} ${unit} ${what}, ${price} nghìn một ${unit}. Khách đưa ${paid} nghìn. Trả lại bao nhiêu?`, a: `${back} nghìn`, opts: shuffle([...opts]).map((x) => `${x} nghìn`) };
}
export const STEPS = ['Rửa sạch lá dong', 'Xếp lá vào khuôn', 'Đổ một lớp gạo nếp', 'Rải một lớp đỗ xanh', 'Đặt miếng thịt lợn', 'Phủ đỗ rồi phủ gạo', 'Gói lá, buộc lạt', 'Luộc mười tiếng'];
const DISHES = ['🐔 Gà luộc', '🍚 Xôi gấc', '🍲 Canh măng', '🥟 Nem rán', '🍊 Mâm quả', '🌸 Bình hoa'];
const SLOTS = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];   // the middle, then the four corners of the tray

/** g, word, state, best: the sheet (play.js); close() shuts it. */
export function buildHomes({ g, word, state, best, sound, quest, close }) {
  /** Lines of text, broken to fit a width, centred round y. */
  function wrap(text, x, y, w, size, color = INK) {
    g.font = `700 ${size}px Georgia, 'Noto Serif', serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; const lines = [];
    for (const word2 of text.split(' ')) { const l = lines.at(-1); if (l !== undefined && g.measureText(`${l} ${word2}`).width <= w) lines[lines.length - 1] = `${l} ${word2}`; else lines.push(word2); }
    lines.forEach((l, i) => g.fillText(l, x, y + (i - (lines.length - 1) / 2) * size * 1.2));
  }
  /** A text in a box, made smaller until it fits. */
  const fit = (text, x, y, w, size) => { let s = size; do { g.font = `700 ${s}px Georgia, 'Noto Serif', serif`; } while (g.measureText(text).width > w && --s > 8); g.fillText(text, x, y); };

  /** A question and four answers, `rounds` times. o.ask(i, game) gives { q, a, opts, said? }; o.again: a wrong answer costs seconds
   *  and the same question stays; o.pic(game, x, y, w, h) draws the top half instead of the words; o.end(right, seconds) says how it went. */
  const choose = (o) => ({ name: o.name, help: `${o.help} Chọn bằng phím 1-4 hoặc chạm.`, house: true,
    reset() { Object.assign(this, { run: false, i: 0, right: 0, t: 0, q: null, end: '', flash: 0, miss: 0, peek: 0, said: '' }); },
    start() { this.reset(); this.run = true; o.begin?.(this); this.q = o.ask(0, this); this.peek = o.peek ?? 0; },
    pick(k) {
      if (!this.run || this.peek > 0) return; const ok = this.q.opts[k] === this.q.a;
      if (ok) { this.right++; this.flash = 0.3; sound.play('chime', { k: 0.12 }); } else { this.miss = 0.35; sound.play('thud', { k: 0.3 }); if (o.again) { this.t += o.again; return; } }
      this.said = ok ? this.q.said ?? '' : `Đúng ra là: ${this.q.a}`; if (++this.i >= o.rounds) return this.done(); this.q = o.ask(this.i, this);
    },
    done() { this.run = false; this.end = o.end(this.right, +this.t.toFixed(1)); sound.play('chime', { k: 0.3 }); },
    key(code) { if (!/^(Digit|Numpad)[1-4]$/.test(code)) return false; this.pick(+code.slice(-1) - 1); return true; },
    tap(x, y) { if (y > 0.5) this.pick((y > 0.75 ? 2 : 0) + (x > 0.5 ? 1 : 0)); },
    step(dt) { this.flash -= dt; this.miss -= dt; if (this.peek > 0) this.peek -= dt; else if (this.run) this.t += dt; },
    draw(w, h) {
      g.fillStyle = o.paper ?? '#e9d9ac'; g.fillRect(0, 0, w, h); if (this.miss > 0) { g.fillStyle = 'rgba(196,60,42,0.3)'; g.fillRect(0, 0, w, h); }
      state.textContent = this.run ? `${this.i + 1}/${o.rounds}${o.again ? ` · ${this.t.toFixed(1)} giây` : ` · đúng ${this.right}`}` : '';
      if (this.end) return wrap(this.end, w / 2, h / 2, w - 30, 17, RED); if (!this.run) return word('Bấm Chơi để bắt đầu', w / 2, h / 2, 18);
      const top = h * 0.5; if (o.pic) o.pic(this, 0, 0, w, top); else { wrap(this.q.q, w / 2, top * 0.45, w - 24, Math.min(17, top / 4)); if (this.said) wrap(this.said, w / 2, top * 0.88, w - 24, Math.min(12, top / 6), '#7a4a2c'); }
      if (this.peek > 0) return word(`Nhớ kỹ nhé... ${Math.ceil(this.peek)}`, w / 2, h * 0.75, 18);
      this.q.opts.forEach((t, i) => {
        const x = (i % 2) * w / 2 + 5, y = top + Math.floor(i / 2) * (h - top) / 2 + 3, bw = w / 2 - 10, bh = (h - top) / 2 - 6;
        g.fillStyle = this.flash > 0 && t === this.q.a ? '#f4dc84' : CREAM; g.fillRect(x, y, bw, bh); g.strokeStyle = GOLD; g.lineWidth = 1.5; g.strokeRect(x, y, bw, bh);
        g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(`${i + 1}. ${t}`, x + bw / 2, y + bh / 2 + 1, bw - 10, Math.min(16, bh * 0.5));
      });
    } });

  const BOM = choose({ name: 'Bờm đổi quạt', rounds: 5, help: 'Phú ông xin đổi đủ thứ lấy cái quạt mo. Bạn là Bờm: trả lời đúng câu ca dao.',
    ask(i) { const [what, no] = OFFERS[i], refusals = OFFERS.filter(([, x]) => x).map(([, x]) => NO(x)); return { q: `Phú ông xin đổi ${what}...`, a: no ? NO(no) : LAUGH, opts: no ? four(NO(no), [...refusals, LAUGH]) : four(LAUGH, refusals), said: no ? `Bờm rằng Bờm chẳng lấy ${no}!` : '' }; },
    end: (n) => { best('bom', n); return n === 5 ? 'Bờm được nắm xôi, cười tít mắt! Đúng cả năm câu.' : `Đúng ${n}/5 câu. Đọc lại bài ca dao Thằng Bờm nhé!`; } });
  const BA = choose({ name: 'Bà kể chuyện', rounds: 5, paper: '#efe2bf', help: 'Bà kể chuyện cổ tích, thỉnh thoảng dừng lại hỏi: rồi sao nữa?',
    begin(G) { G.tale = pick(TALES); },
    ask(i, G) { const [q, a, others] = G.tale[1][i]; return { q: `${i ? '' : `Chuyện "${G.tale[0]}". `}${q}`, a, opts: shuffle([a, ...others]), said: 'Đúng rồi, cháu nhớ giỏi lắm!' }; },
    end: (n) => { best('ba', n); return n >= 4 ? `Bà khen: cháu nhớ chuyện giỏi lắm! Đúng ${n}/5.` : `Đúng ${n}/5. Mai bà kể lại cho mà nghe nhé.`; } });
  const shop = (k) => choose({ name: 'Bán hàng', rounds: 8, again: 3, help: 'Bạn trông hàng giúp. Tính tiền rồi trả lại khách cho đúng, càng nhanh càng tốt (trả sai mất 3 giây).',
    ask: () => sale(SHOPS[k]), end: (n, t) => (best('ban', t, false) ? `Bán xong 8 khách trong ${t} giây. Kỷ lục mới!` : `Bán xong 8 khách trong ${t} giây.`) });
  const BANH = choose({ name: 'Gói bánh chưng', rounds: STEPS.length, again: 2, paper: '#d9e4bf', help: 'Làm đúng từng bước gói bánh chưng, càng nhanh càng tốt (sai mất 2 giây).',
    ask: (i) => ({ q: `Bước ${i + 1}: làm gì tiếp theo?`, a: STEPS[i], opts: four(STEPS[i], STEPS.filter((_, j) => j !== i)), said: i ? `Đã xong: ${STEPS[i - 1].toLowerCase()}` : '' }),
    end: (n, t) => (best('banhchung', t, false) ? `Gói xong bánh chưng trong ${t} giây. Kỷ lục mới!` : `Gói xong bánh chưng trong ${t} giây.`) });
  const MAM = choose({ name: 'Bày mâm cỗ', rounds: 5, peek: 5, paper: '#e8d2a0', help: 'Nhìn kỹ mâm cỗ mẫu trong 5 giây, rồi bày lại từng món đúng chỗ.',
    begin(G) { G.tray = shuffle([...DISHES]).slice(0, 5); },
    ask: (i, G) => ({ a: G.tray[i], opts: four(G.tray[i], DISHES) }),
    pic(G, x, y, w, h) {
      const cx = w / 2, cy = h / 2 + 2, R = Math.min(w * 0.3, h * 0.46), s = R * 0.55; g.fillStyle = RED; g.beginPath(); g.ellipse(cx, cy, R * 1.5, R, 0, 0, 7); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 3; g.stroke();
      SLOTS.forEach(([a, b], i) => {
        const px = cx + a * s * 1.5, py = cy + b * s * 0.85, shown = G.peek > 0 || i < G.i || !G.run; g.fillStyle = i === G.i && G.peek <= 0 && G.run ? '#f4dc84' : CREAM; g.beginPath(); g.arc(px, py, s * 0.42, 0, 7); g.fill();
        g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; const [icon, ...nm] = G.tray[i].split(' ');
        if (shown) { g.font = `${s * 0.36}px serif`; g.fillText(icon, px, py - s * 0.08); g.font = `700 ${Math.max(8, s * 0.17)}px Georgia, serif`; g.fillText(nm.join(' '), px, py + s * 0.22); } else { g.font = `700 ${s * 0.3}px Georgia, serif`; g.fillText(i === G.i ? '?' : `${i + 1}`, px, py); }
      });
    },
    end: (n) => { best('mam', n); return n === 5 ? 'Mâm cỗ bày đẹp như mẫu! Phú ông gật gù khen.' : `Đúng ${n}/5 món. Nhìn lại mâm mẫu rồi bày lại nhé.`; } });

  // ---- the weaver's: watch the shuttle's colours, then throw them in the same order; one more each time ---------------------------
  const THREAD = [['đỏ', RED, 330], ['vàng', GOLD, 392], ['xanh', '#3f7d5c', 440], ['chàm', '#37597a', 523]];
  const DET = { name: 'Dệt hoa văn', house: true, help: 'Xem cô dệt đưa thoi các màu, rồi đưa lại đúng thứ tự (phím 1-4, hoặc chạm vào cuộn chỉ). Mỗi lượt dài thêm một màu.',
    reset() { Object.assign(this, { seq: [], k: 0, si: 0, pt: 0, lit: -1, litT: 0, phase: '', run: false, end: '', rows: [] }); },
    start() { this.reset(); this.run = true; this.more(); },
    more() { this.seq.push(Math.floor(Math.random() * 4)); this.k = this.si = 0; this.pt = 0.8; this.phase = 'show'; },
    light(c, t) { this.lit = c; this.litT = t; sound.play('pluck', { k: 0.3, f: THREAD[c][2] }); },
    pick(c) {
      if (!this.run || this.phase !== 'you') return; this.light(c, 0.25);
      if (c !== this.seq[this.k]) { this.run = false; const n = this.seq.length - 1; sound.play('thud', { k: 0.35 }); this.end = `Lệch thoi rồi! Dệt được ${n} hàng hoa văn.${best('det', n) && n ? ' Kỷ lục mới!' : ''}`; return; }
      if (++this.k === this.seq.length) { this.rows.push([...this.seq]); this.phase = 'wait'; this.pt = 0.9; }
    },
    key(code) { if (!/^(Digit|Numpad)[1-4]$/.test(code)) return false; this.pick(+code.slice(-1) - 1); return true; },
    tap(x, y) { if (y > 0.62) this.pick(Math.min(3, Math.floor(x * 4))); },
    step(dt) {
      this.litT -= dt; if (!this.run || this.phase === 'you' || (this.pt -= dt) > 0) return;
      if (this.phase === 'wait') return this.more(); if (this.si < this.seq.length) { this.light(this.seq[this.si++], 0.4); this.pt = 0.6; } else this.phase = 'you';
    },
    draw(w, h) {
      g.fillStyle = '#c9a66b'; g.fillRect(0, 0, w, h); const top = h * 0.6, cw = w * 0.7, cx = (w - cw) / 2; g.fillStyle = '#efe6d2'; g.fillRect(cx, 6, cw, top - 12);
      const rh = Math.min(10, (top - 16) / Math.max(1, this.rows.length)); this.rows.slice(-Math.floor((top - 16) / rh)).forEach((row, r) => { for (let x = 0; x < cw - 8; x += 12) { g.fillStyle = THREAD[row[Math.floor(x / 12) % row.length]][1]; g.beginPath(); const y = 10 + r * rh + rh / 2; g.moveTo(cx + 4 + x, y); g.lineTo(cx + 10 + x, y - rh / 2 + 1); g.lineTo(cx + 16 + x, y); g.lineTo(cx + 10 + x, y + rh / 2 - 1); g.fill(); } });
      THREAD.forEach(([n, c], i) => { const x = w * (i + 0.5) / 4, y = top + (h - top) / 2, r = Math.min((h - top) * 0.38, w / 10), on = this.lit === i && this.litT > 0; g.fillStyle = c; g.globalAlpha = on ? 1 : 0.55; g.beginPath(); g.arc(x, y, r * (on ? 1.15 : 1), 0, 7); g.fill(); g.globalAlpha = 1; g.strokeStyle = on ? '#fff6dd' : INK; g.lineWidth = on ? 4 : 2; g.stroke(); g.fillStyle = '#fff6dd'; g.font = `700 ${r * 0.6}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${i + 1}`, x, y); });
      state.textContent = this.run ? (this.phase === 'you' ? `Đến lượt bạn: ${this.k}/${this.seq.length}` : 'Xem cô dệt...') : `Kỷ lục ${kept.folk?.det ?? 0} hàng`;
      if (this.end) word(this.end, w / 2, top / 2, 15); else if (!this.run) word('Bấm Chơi để ngồi vào khung cửi', w / 2, top / 2, 16);
    } };

  // ---- the farmer's: the pestle to the beat ---------------------------------------------------------------------------------------
  const GIA = { name: 'Giã gạo', house: true, sheet: false, help: 'Chày trái (←), đảo gạo (↓), chày phải (→) đúng lúc nốt chạm vạch.',
    reset() {}, start() {
      const notes = []; for (let i = 0; i < 40; i++) if (i % 8 === 4) notes.push([i, 1]); else if (i % 4 !== 3) notes.push([i, i % 2 ? 2 : 0]);   // two pestles in turn, a stir of the rice now and then
      quest.rhythm.start({ name: 'Giã gạo', lanes: ['Chày trái', 'Đảo gạo', 'Chày phải'], notes, gap: 0.42, struck: (l, m) => { if (m) sound.play(l === 1 ? 'rustle' : 'thud', { k: 0.35 }); },
        done: ({ share, stars }) => { const n = Math.round(share * 100); toast(`${'★'.repeat(stars) || 'Chưa được sao nào'} · đúng nhịp ${n}%${best('gia', n) && n ? ' · kỷ lục mới!' : ''}`); close(); } });
    },
    stop() { quest.rhythm.stop(); }, step(dt) { quest.rhythm.step(dt); }, draw() {} };

  // ---- the fisherman's: find where the net is torn and mend it ---------------------------------------------------------------------
  const COLS = 8, ROWS = 4, LINKS = [];   // [a, b] knots, r * COLS + c
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { if (c < COLS - 1) LINKS.push([r * COLS + c, r * COLS + c + 1]); if (r < ROWS - 1) LINKS.push([r * COLS + c, (r + 1) * COLS + c]); }
  const LUOI = { name: 'Vá lưới', house: true, help: 'Tìm chỗ lưới rách (chỉ còn hai đầu dây cụt) rồi chạm vào để vá. Chạm nhầm chỗ lành mất 2 giây. Hoặc dùng ← → để chọn mắt lưới, Space để vá.',
    reset() { Object.assign(this, { torn: new Set(), t: 0, cur: 0, run: false, end: '', shake: 0 }); },
    start() { this.reset(); this.torn = new Set(shuffle(LINKS.map((_, i) => i)).slice(0, 8)); this.run = true; },
    mend(i) {
      if (!this.run) return; if (!this.torn.has(i)) { this.t += 2; this.shake = 0.3; sound.play('thud', { k: 0.25 }); return; }
      this.torn.delete(i); sound.play('sweep', { k: 0.15 }); if (this.torn.size) return; this.run = false; const t = +this.t.toFixed(1); this.end = best('luoi', t, false) ? `Vá xong lưới trong ${t} giây. Kỷ lục mới!` : `Vá xong lưới trong ${t} giây.`; sound.play('chime', { k: 0.3 });
    },
    knot(k) { const { x0, y0, dx, dy } = this.geo; return [x0 + (k % COLS) * dx, y0 + Math.floor(k / COLS) * dy]; },
    key(code) { const d = { ArrowLeft: -1, ArrowRight: 1 }[code]; if (!d) return false; this.cur = (this.cur + d + LINKS.length) % LINKS.length; return true; },
    press() { this.mend(this.cur); },
    tap(x, y) { if (!this.geo) return; const { w, h } = this.geo; let bi = -1, bd = Infinity; LINKS.forEach(([a, b], i) => { const [ax, ay] = this.knot(a), [bx, by] = this.knot(b), d = Math.hypot(x * w - (ax + bx) / 2, y * h - (ay + by) / 2); if (d < bd) { bd = d; bi = i; } }); if (bd < this.geo.dx * 0.45) { this.cur = bi; this.mend(bi); } },
    step(dt) { this.shake -= dt; if (this.run) this.t += dt; },
    draw(w, h) {
      g.fillStyle = '#6f9aa0'; g.fillRect(0, 0, w, h); const dx = (w - 40) / (COLS - 1), dy = (h - 40) / (ROWS - 1), sh = this.shake > 0 ? Math.sin(this.shake * 60) * 3 : 0; this.geo = { x0: 20 + sh, y0: 20, dx, dy, w, h };
      g.lineCap = 'round'; LINKS.forEach(([a, b], i) => {
        const [ax, ay] = this.knot(a), [bx, by] = this.knot(b); g.strokeStyle = i === this.cur && this.run ? GOLD : '#e8dcc0'; g.lineWidth = i === this.cur && this.run ? 3 : 2;
        if (!this.torn.has(i)) { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); } else for (const [px, py, qx, qy] of [[ax, ay, bx, by], [bx, by, ax, ay]]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + (qx - px) * 0.28, py + (qy - py) * 0.28 + 3); g.stroke(); }   // two loose ends hanging
      });
      for (let k = 0; k < COLS * ROWS; k++) { const [x, y] = this.knot(k); g.fillStyle = '#7a4a2c'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
      state.textContent = this.run ? `Còn ${this.torn.size} chỗ rách · ${this.t.toFixed(1)} giây` : `Kỷ lục ${kept.folk?.luoi ?? '–'} giây`;
      if (this.end) word(this.end, w / 2, h / 2, 17); else if (!this.run) word('Bấm Chơi để trải lưới', w / 2, h / 2, 18);
    } };

  return { games: { A: BA, B: GIA, C: BOM, D: LUOI, E: DET, S0: shop('S0'), S1: shop('S1'), S2: shop('S2'), bepphu: BANH, phuong: MAM } };
}
