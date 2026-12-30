// Games of two, inside a house, on the sheet of play.js: cờ gánh in the communal house, against the keeper or a friend in there with
// you; đấu võ at the school of arms, against the master or a friend. Online the server (worker.js) passes the moves on in turn, and
// keeps each blow until both are in, so that nobody sees the other's coming.
import { kept, keep } from './device.js';
import { dialog, toast } from './share.js';

const INK = '#3a2016', RED = '#c43c2a', GOLD = '#e0aa3c', DARK = '#2f3a4a';

// ---- cờ gánh: 25 points, r * 5 + c; the diagonals run through the points where r + c is even -----------------------------------
const N = 25, rc = (p) => [Math.floor(p / 5), p % 5], at = (r, c) => (r < 0 || c < 0 || r > 4 || c > 4 ? -1 : r * 5 + c);
const DIRS = (p) => { const [r, c] = rc(p); return [[0, 1], [1, 0], ...((r + c) % 2 ? [] : [[1, 1], [1, -1]])]; };   // one of each opposite pair
export const NEAR = Array.from({ length: N }, (_, p) => { const [r, c] = rc(p); return DIRS(p).flatMap(([a, b]) => [at(r + a, c + b), at(r - a, c - b)]).filter((q) => q >= 0); });
const PAIRS = Array.from({ length: N }, (_, p) => { const [r, c] = rc(p); return DIRS(p).map(([a, b]) => [at(r + a, c + b), at(r - a, c - b)]).filter(([x, y]) => x >= 0 && y >= 0); });
/** 0 empty; 1 starts at the bottom and moves first, 2 at the top. Eight each: a row of five, its two ends, and the middle row's end on your right. */
export function setup() { const b = Array(N).fill(0); for (let c = 0; c < 5; c++) { b[at(4, c)] = 1; b[at(0, c)] = 2; } b[at(3, 0)] = b[at(3, 4)] = b[at(2, 4)] = 1; b[at(1, 0)] = b[at(1, 4)] = b[at(2, 0)] = 2; return b; }
export const moves = (b, s) => b.flatMap((v, p) => (v === s ? NEAR[p].filter((q) => !b[q]).map((q) => [p, q]) : []));
export const count = (b, s) => b.reduce((n, v) => n + (v === s), 0);
/** The board after a move, and the points that changed hands: "gánh", stepping in between two of theirs on a line takes both; "vây",
 *  any group of theirs left with nowhere to go is yours. */
export function play(b, [p, q]) {
  const s = b[p], o = 3 - s, n = b.slice(), won = []; n[p] = 0; n[q] = s;
  for (const [x, y] of PAIRS[q]) if (n[x] === o && n[y] === o) { n[x] = n[y] = s; won.push(x, y); }
  const seen = new Set();
  for (let i = 0; i < N; i++) {
    if (n[i] !== o || seen.has(i)) continue; const group = [i]; let free = false; seen.add(i);
    for (let k = 0; k < group.length; k++) for (const j of NEAR[group[k]]) { if (!n[j]) free = true; else if (n[j] === o && !seen.has(j)) { seen.add(j); group.push(j); } }
    if (!free) for (const j of group) { n[j] = s; won.push(j); }
  }
  return [n, won];
}
/** The keeper looks two moves ahead: what a move wins him, less the best the other side can answer with. */
export function think(b, s) {
  let best = null, top = -Infinity; const score = (k) => count(k, s) - count(k, 3 - s);
  for (const m of moves(b, s)) {
    const [n] = play(b, m), rs = moves(n, 3 - s); let worst = rs.length ? Infinity : score(n);
    for (const r of rs) worst = Math.min(worst, score(play(n, r)[0]));
    const v = worst + Math.random() * 0.5; if (v > top) { top = v; best = m; }
  }
  return best;
}

// ---- đấu võ: each blow beats one and loses to one ---------------------------------------------------------------------------------
const BLOW = ['Đấm', 'Đỡ', 'Đá'], ROUND = 4, HP = 5;
export const beats = (x, y) => y === (x + 2) % 3;   // Đấm is quicker than Đá, Đỡ stops Đấm, Đá breaks Đỡ
const WHY = { '0,2': 'Đấm nhanh hơn Đá!', '1,0': 'Đỡ chặn được Đấm!', '2,1': 'Đá phá được Đỡ!' };

/** g, word, state: the sheet (play.js); begin(G, live) opens a game of two with a friend; online may be null (no room). */
export function buildDuel({ g, word, state, sound, book, online, rooms, begin }) {
  const won = (id) => { keep({ folk: { ...kept.folk, [id]: (kept.folk?.[id] ?? 0) + 1 } }); book.stamp(`h-${id}`); sound.play('chime', { k: 0.35 }); };
  const who = (G) => G.live?.name ?? G.foe;

  const CO = { name: 'Cờ gánh', where: 'đình', foe: 'ông thủ từ', invite: 'co', house: true,
    help: 'Chạm quân đỏ của bạn, rồi chạm chỗ trống liền bên theo đường kẻ (hoặc dùng phím mũi tên và Space). Đi vào giữa hai quân địch trên một đường là gánh được cả hai; quân bị vây hết đường đi cũng về tay bạn. Ăn hết quân là thắng.',
    reset() { Object.assign(this, { b: setup(), turn: 1, me: 1, sel: -1, cur: 22, flash: [], ft: 0, run: false, end: '', live: null, wait: 0, plies: 0 }); },
    start(live = null) { this.reset(); this.live = live; this.me = live ? live.side : 1; this.run = true; },
    stop() { if (this.live && this.run) this.live.quit(); this.run = false; },
    view(p) { return this.me === 1 ? p : N - 1 - p; },   // your pieces at the bottom, whichever side you are
    choose(p) {
      if (!this.run || this.turn !== this.me) return;
      if (this.b[p] === this.me) { this.sel = p; sound.play('thunk', { k: 0.15 }); return; }
      if (this.sel < 0 || this.b[p] || !NEAR[this.sel].includes(p)) return; const m = [this.sel, p]; this.go(m); this.live?.send(m);
    },
    go(m) {
      const [b, w] = play(this.b, m); this.b = b; this.flash = [m[1], ...w]; this.ft = 0.7; this.sel = -1; this.plies++; this.turn = 3 - this.turn; sound.play(w.length ? 'drum' : 'thunk', { k: w.length ? 0.3 : 0.2 });
      const mine = count(b, this.me), theirs = count(b, 3 - this.me);
      if (theirs && mine && this.plies < 200) { if (!this.live && this.turn !== this.me) this.wait = 0.8; return; }
      this.run = false; const win = mine > theirs; this.end = !theirs ? 'Bạn ăn hết quân, thắng rồi!' : !mine ? `${who(this)} thắng ván này.` : mine === theirs ? 'Hai bên hòa.' : win ? `Hết 200 nước, bạn hơn quân: thắng!` : `Hết 200 nước, ${who(this)} hơn quân.`;
      if (win) won('co'); this.live?.quit();
    },
    their(m) { if (this.run && this.turn !== this.me && moves(this.b, this.turn).some(([p, q]) => p === m[0] && q === m[1])) this.go(m); },   // shortcut: a move the board does not allow is dropped, and the game waits; fine among friends
    key(code) {
      const d = { ArrowUp: -5, ArrowDown: 5, ArrowLeft: -1, ArrowRight: 1 }[code]; if (d === undefined) return false;
      const v = this.view(this.cur), [r, c] = rc(v), [r2, c2] = rc(v + d); if (v + d >= 0 && v + d < N && (r === r2 || c === c2)) this.cur = this.view(v + d); return true;
    },
    press() { this.choose(this.cur); },
    tap(x, y) {
      const { px, py, s, w, h } = this.geo ?? {}; if (!s) return; const vc = Math.round((x * w - px) / (s / 4)), vr = Math.round((y * h - py) / (s / 4));
      if (vc >= 0 && vc < 5 && vr >= 0 && vr < 5) { this.cur = this.view(vr * 5 + vc); this.choose(this.cur); }
    },
    step(dt) { this.ft -= dt; if (!this.live && this.run && this.turn !== this.me && (this.wait -= dt) <= 0) { const m = think(this.b, this.turn); if (m) this.go(m); } },
    draw(w, h) {
      g.fillStyle = '#c89a5a'; g.fillRect(0, 0, w, h); const s = (Math.min(h, w * 0.62) - 10) / 1.16, px = (w - s) / 2, py = (h - s) / 2, u = s / 4; this.geo = { px, py, s, w, h };
      const xy = (p) => { const [r, c] = rc(this.view(p)); return [px + c * u, py + r * u]; };
      g.strokeStyle = INK; g.lineWidth = 1.6; for (let p = 0; p < N; p++) for (const q of NEAR[p]) if (q > p) { const [a, b] = xy(p), [c, d] = xy(q); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      const r = Math.max(6, u * 0.32), targets = this.sel >= 0 ? NEAR[this.sel].filter((q) => !this.b[q]) : [];
      for (let p = 0; p < N; p++) {
        const [x, y] = xy(p), v = this.b[p];
        if (v) { g.fillStyle = v === this.me ? RED : DARK; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = this.ft > 0 && this.flash.includes(p) ? GOLD : '#f6ecd2'; g.lineWidth = this.ft > 0 && this.flash.includes(p) ? 4 : 2; g.stroke(); }
        if (p === this.sel) { g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 4, 0, 7); g.stroke(); }
        if (targets.includes(p)) { g.fillStyle = GOLD; g.beginPath(); g.arc(x, y, r * 0.35, 0, 7); g.fill(); }
        if (p === this.cur && this.run) { g.setLineDash([3, 3]); g.strokeStyle = '#fff6dd'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r + 7, 0, 7); g.stroke(); g.setLineDash([]); }
      }
      g.textAlign = 'left'; g.font = "700 13px Georgia, 'Noto Serif', serif"; g.fillStyle = INK; g.fillText(`${who(this)}: ${count(this.b, 3 - this.me)}`, 8, 18); g.fillText(`Bạn: ${count(this.b, this.me)}`, 8, h - 10);
      state.textContent = this.end ? `Thắng ${kept.folk?.co ?? 0} ván` : !this.run ? '' : this.turn === this.me ? 'Lượt bạn' : `Lượt ${who(this)}`;
      if (this.end) word(this.end, w / 2, h / 2, 18); else if (!this.run) word('Bấm Chơi để bày quân', w / 2, h / 2, 18);
    } };

  const fighter = (x, y, k, d, pose, belt, hurt) => {   // d: 1 faces right
    g.save(); g.translate(x, y); g.scale(k * d, k); if (hurt) g.rotate(-0.18); g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = 'round';
    const L = (a, b, c, e) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, e); g.stroke(); };
    if (pose === 2) { L(0, -40, -12, 0); L(0, -40, 40, -46); } else { L(0, -40, -12, 0); L(0, -40, 12, 0); }
    L(0, -40, 0, -78); g.fillStyle = belt; g.fillRect(-7, -46, 14, 6);
    if (pose === 0) { L(0, -72, 42, -72); L(0, -72, 10, -60); } else if (pose === 1) { L(0, -72, 14, -66); L(14, -66, 14, -92); L(0, -70, 8, -62); L(8, -62, 8, -88); } else { L(0, -72, 14, -62); L(14, -62, 20, -76); L(0, -72, -8, -60); }
    g.fillStyle = '#f2d2a9'; g.beginPath(); g.arc(0, -92, 9, 0, 7); g.fill(); g.lineWidth = 3; g.stroke(); g.restore();
  };
  const VO = { name: 'Đấu võ', where: 'võ đường', foe: 'võ sư', invite: 'vo', house: true,
    help: 'Mỗi hiệp ra một đòn trong 4 giây: Đấm (← hoặc 1), Đỡ (↓ hoặc 2), Đá (→ hoặc 3), hoặc chạm một phần ba sân. Đỡ chặn được Đấm, Đấm nhanh hơn Đá, Đá phá được Đỡ. Hết 5 máu là thua.',
    reset() { Object.assign(this, { hp: [HP, HP], mine: null, theirs: null, show: 0, t: ROUND, run: false, end: '', seen: [0, 0, 0], live: null, why: '' }); },
    start(live = null) { this.reset(); this.live = live; this.run = true; },
    stop() { if (this.live && this.run) this.live.quit(); this.run = false; },
    choose(i) {
      if (!this.run || this.show > 0 || this.mine !== null) return; this.mine = i; sound.play('whoosh', { k: 0.2 });
      if (this.live) return this.live.send(i);
      const fav = this.seen.indexOf(Math.max(...this.seen)); this.seen[i]++; this.reveal(i, Math.random() < 0.45 ? (fav + 1) % 3 : Math.floor(Math.random() * 3));   // the master reads what you like to throw, now and then
    },
    picks(m) { if (this.run) this.reveal(this.live.side === 1 ? m.a : m.b, this.live.side === 1 ? m.b : m.a); },
    reveal(a, b) {
      this.mine = a; this.theirs = b; this.show = 1.5; this.why = beats(a, b) ? WHY[[a, b]] : beats(b, a) ? WHY[[b, a]] : 'Hai đòn như nhau!';
      if (beats(a, b)) this.hp[1]--; else if (beats(b, a)) this.hp[0]--; sound.play(a === b ? 'whoosh' : 'thud', { k: 0.45 });
    },
    key(code) { const i = { ArrowLeft: 0, Digit1: 0, ArrowDown: 1, Digit2: 1, ArrowRight: 2, Digit3: 2 }[code]; if (i === undefined) return false; this.choose(i); return true; },
    tap(x) { this.choose(Math.min(2, Math.floor(x * 3))); },
    step(dt) {
      if (!this.run) return;
      if (this.show > 0) { if ((this.show -= dt) > 0) return; if (this.hp.every((v) => v > 0)) { this.mine = this.theirs = null; this.t = ROUND; return; } this.run = false; const win = this.hp[1] <= 0 && this.hp[0] > 0;
        this.end = win ? `Bạn hạ được ${who(this)}!` : this.hp[0] <= 0 && this.hp[1] <= 0 ? 'Cả hai cùng ngã: hòa!' : `${who(this)} thắng trận này.`; if (win) won('vo'); this.live?.quit(); return; }
      if (this.mine === null && (this.t -= dt) <= 0) this.choose(Math.floor(Math.random() * 3));   // too slow: a blow thrown at random
    },
    draw(w, h) {
      g.fillStyle = '#d8b878'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8945a'; g.fillRect(0, h * 0.78, w, h * 0.22); const k = Math.min(1, h / 200), base = h * 0.8, gap = this.show > 0 ? w * 0.13 : w * 0.18;
      const hurt = (i) => this.show > 0.6 && this.mine !== null && (i ? beats(this.mine, this.theirs) : beats(this.theirs, this.mine));
      fighter(w / 2 - gap, base, k, 1, this.show > 0 ? this.mine : -1, RED, hurt(0)); fighter(w / 2 + gap, base, k, -1, this.show > 0 ? this.theirs : -1, '#2f2826', hurt(1));
      g.font = "700 13px Georgia, 'Noto Serif', serif"; g.fillStyle = INK; g.textAlign = 'left'; g.fillText(`Bạn ${'♥'.repeat(Math.max(0, this.hp[0]))}`, 8, 18); g.textAlign = 'right'; g.fillText(`${'♥'.repeat(Math.max(0, this.hp[1]))} ${who(this)}`, w - 8, 18);
      if (this.run && this.show <= 0) { g.fillStyle = RED; g.fillRect(w * 0.3, 28, w * 0.4 * Math.max(0, this.t) / ROUND, 5); BLOW.forEach((n, i) => { g.textAlign = 'center'; g.fillStyle = this.mine === i ? RED : INK; g.fillText(`${'←↓→'[i]} ${n}`, w * (i + 0.5) / 3, h - 8); }); }
      if (this.mine !== null && this.show <= 0 && this.run) word('Chờ đối thủ ra đòn...', w / 2, h * 0.4, 15);
      if (this.show > 0) word(`${BLOW[this.mine]} – ${BLOW[this.theirs]}: ${this.why}`, w / 2, h * 0.32, 16);
      state.textContent = this.end ? `Thắng ${kept.folk?.vo ?? 0} trận` : '';
      if (this.end) word(this.end, w / 2, h * 0.32, 18); else if (!this.run) word('Bấm Chơi để vào sàn', w / 2, h * 0.32, 18);
    } };

  // ---- asking a friend, and being asked -------------------------------------------------------------------------------------------
  const games = { co: CO, vo: VO }, name = (id) => online?.friends.get(id)?.name ?? 'Một bạn';
  let pickD = null, askD = null, asked = null;
  function invite(G) {
    const here = [...online.friends.values()].filter((f) => f.here && rooms.on); if (!here.length) return toast(`Chưa có bạn nào ở trong ${G.where}. Rủ bạn vào cùng nhé!`);
    pickD ??= dialog('duel-pick', '<h2></h2><div class="pick"></div><p><button data-close>Thôi</button></p>'); pickD.querySelector('h2').textContent = `Mời ai chơi ${G.name.toLowerCase()}?`;
    pickD.querySelector('.pick').replaceChildren(...here.map((f) => Object.assign(document.createElement('button'), { textContent: f.name, onclick: () => { pickD.close(); online.send({ t: 'ask', kind: G.invite, to: f.id }); toast(`Đã mời ${f.name}. Chờ bạn ấy nhận lời...`); } })));
    pickD.showModal();
  }
  const hear = {
    ask(m) {
      const G = games[m.kind]; if (!G) return; asked = m.from;
      askD ??= dialog('duel-ask', '<h2></h2><p><button class="yes">Nhận lời</button> <button data-close>Thôi</button></p>');
      askD.querySelector('h2').textContent = `${name(m.from)} mời bạn ${G.name.toLowerCase()}`; askD.querySelector('.yes').onclick = () => { online.send({ t: 'yes', from: asked }); asked = null; askD.close(); };
      askD.onclose = () => { if (asked !== null) online.send({ t: 'no', from: asked }); asked = null; }; if (!askD.open) askD.showModal(); sound.play('chime', { k: 0.2 });
    },
    no(m) { toast(`${name(m.by)} chưa muốn chơi lúc này.`); },
    duel(m) {
      const G = games[m.kind], side = m.a === online.me.id ? 1 : 2, other = side === 1 ? m.b : m.a; if (!G) return;
      begin(G, { side, name: name(other), send: (x) => online.send(m.kind === 'co' ? { t: 'move', m: x } : { t: 'pick', i: x }), quit() { online.send({ t: 'quit' }); this.quit = () => {}; } });   // once
      toast(`Vào ván với ${name(other)}!${m.kind === 'co' ? (side === 1 ? ' Bạn đi trước.' : ' Bạn ấy đi trước.') : ''}`);
    },
    move(m) { if (CO.live) CO.their(m.m); },
    picks(m) { if (VO.live) VO.picks(m); },
    // a fight already decided is played out to its end, not called off
    quit(m) { for (const G of Object.values(games)) if (G.live && G.run && !G.hp?.some((v) => v <= 0)) { G.run = false; G.live.quit = () => {}; G.end = `${name(m.by)} đã bỏ ván.`; } },
  };
  if (online) online.duel = hear;
  return { games, invite };
}
