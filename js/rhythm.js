// Training to a drum: notes come down three lanes, Đấm - Thủ - Đá, and are struck as they cross the line. Keys ← ↓ → (or
// J K L), or the three big buttons. It keeps its own clock, moved on by the picture's steps, so it stops when the picture does.
const $ = (id) => document.getElementById(id), INK = ['#c43c2a', '#37597a', '#3f7d5c'], NAME = ['Đấm', 'Thủ', 'Đá'];
const LANE = { ArrowLeft: 0, KeyJ: 0, ArrowDown: 1, KeyK: 1, ArrowRight: 2, KeyL: 2 };
export const GOOD = 0.3, PERFECT = 0.14, AHEAD = 1.5;

/** The share of the notes struck (a near one counts for less, and each blow at nothing costs a little) and the stars it earns: none is a lesson to take again. */
export const marks = (list, stray = 0) => { const share = Math.max(0, list.reduce((n, q) => n + (q.mark === 2 ? 1 : q.mark === 1 ? 0.6 : 0), 0) / list.length - stray * 0.015); return { share, stars: share >= 0.9 ? 3 : share >= 0.72 ? 2 : share >= 0.5 ? 1 : 0 }; };

export function buildRhythm({ sound }) {
  const box = document.createElement('section'); box.id = 'rhythm'; box.hidden = true; box.setAttribute('aria-label', 'Tập võ theo nhịp');
  box.innerHTML = `<header><span></span><span role="status"></span></header><canvas></canvas><div>${NAME.map((n, i) => `<button data-lane="${i}">${n}<small>${'←↓→'[i]}</small></button>`).join('')}</div>`; document.body.append(box);
  const [title, state] = box.querySelectorAll('header span'), cv = box.querySelector('canvas'), g = cv.getContext('2d'), pads = [...box.querySelectorAll('button')];
  let run = null, word = '', wordT = 0;
  function strike(lane) {
    if (!run) return; const b = pads[lane]; b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 110);
    const q = run.notes.find((n) => n.lane === lane && n.mark === undefined && Math.abs(n.t - run.t) < GOOD); sound.play('whoosh', { k: 0.25 }); if (!q) { run.stray++; run.struck(lane, 0); return; }
    q.mark = Math.abs(q.t - run.t) < PERFECT ? 2 : 1; q.at = run.t; run.row++; run.best = Math.max(run.best, run.row); word = q.mark === 2 ? ['Tuyệt!', 'Hây!', 'Chuẩn!'][run.row % 3] : 'Được!'; wordT = 0.5; sound.play('thud', { k: q.mark === 2 ? 0.5 : 0.3 }); run.struck(lane, q.mark);
  }
  for (const b of pads) b.addEventListener('pointerdown', (e) => { e.preventDefault(); strike(+b.dataset.lane); });
  for (const b of pads) b.addEventListener('click', (e) => { if (!e.detail) strike(+b.dataset.lane); });   // Enter or Space on a focused button
  addEventListener('keydown', (e) => { if (!run || !(e.code in LANE) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) strike(LANE[e.code]); }, true);

  function draw() {
    const k = Math.min(2, devicePixelRatio), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); } g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = '#e9d9ac'; g.fillRect(0, 0, w, h); const lw = w / 3, line = h - 24, r = Math.min(17, h * 0.13);
    for (let i = 0; i < 3; i++) { g.fillStyle = INK[i]; g.globalAlpha = 0.13; g.fillRect(i * lw + 3, 0, lw - 6, h); g.globalAlpha = 1; g.strokeStyle = INK[i]; g.lineWidth = 3; g.beginPath(); g.arc((i + 0.5) * lw, line, r + 3, 0, 7); g.stroke(); }
    for (const q of run.notes) { const u = (q.t - run.t) / AHEAD; if (u > 1.05 || u < -0.35 || (q.mark && run.t - q.at > 0.2)) continue; const y = line - u * line, x = (q.lane + 0.5) * lw, s = q.mark ? 1 + (run.t - q.at) * 5 : 1;
      g.globalAlpha = q.mark ? 1 - (run.t - q.at) * 5 : q.mark === 0 ? 0.35 : 1; g.fillStyle = q.mark ? '#f0c64f' : INK[q.lane]; g.beginPath(); g.arc(x, y, r * s, 0, 7); g.fill(); g.strokeStyle = '#fff6dd'; g.lineWidth = 2.5; g.stroke(); g.globalAlpha = 1; }
    if (wordT > 0) { g.font = "700 26px Georgia, 'Noto Serif', serif"; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#fff6dd'; g.fillStyle = word === 'Hụt!' ? '#7a6a58' : '#c43c2a'; g.strokeText(word, w / 2, h * 0.4); g.fillText(word, w / 2, h * 0.4); }
  }
  /** notes: [[beat, lane], ...], gap: seconds a beat. led(lane) at each note's own time; struck(lane, mark) at each stroke; done({ share, stars, best }). */
  function start({ name, notes, gap, led = () => {}, struck = () => {}, done, lanes = NAME }) {
    pads.forEach((b, i) => { b.firstChild.textContent = lanes[i]; });   // nhảy sạp (play.js) names them its own way
    run = { t: 0, beat: -1, gap, notes: notes.map(([b, lane]) => ({ t: 3.2 + b * gap, lane })), row: 0, best: 0, stray: 0, led, struck, done }; title.textContent = name; box.hidden = false; document.body.classList.add('drilling'); wordT = 0; draw();
  }
  const stop = () => { run = null; box.hidden = true; document.body.classList.remove('drilling'); };
  function step(dt) {
    if (!run) return; dt = Math.min(dt, 0.1); const t0 = run.t, r = run; r.t += dt; wordT -= dt;
    const beat = Math.floor((r.t - 3.2) / r.gap + 1e-6); if (beat !== r.beat) { r.beat = beat; if (beat >= -3 && beat < 0) { word = ['Ba', 'Hai', 'Một'][beat + 3]; wordT = r.gap * 0.8; } if (beat >= -3) sound.play(beat % 4 ? 'rim' : 'drum', { k: beat % 4 ? 0.25 : 0.4 }); }
    for (const q of r.notes) { if (q.t > t0 && q.t <= r.t) r.led(q.lane); if (q.mark === undefined && r.t - q.t > GOOD) { q.mark = 0; r.row = 0; word = 'Hụt!'; wordT = 0.4; } }
    const left = r.notes.filter((q) => q.mark === undefined).length; state.textContent = r.row > 2 ? `Liền ${r.row} nhịp` : `Còn ${left}`; draw();
    if (!left && r.t > r.notes.at(-1).t + 0.8) { const m = marks(r.notes, r.stray); stop(); r.done({ ...m, best: r.best }); }
  }
  return { start, stop, step, strike, get on() { return !!run; }, get run() { return run; } };
}
