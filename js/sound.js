// The sound of the picture. Nothing is recorded: rain, river, crickets, cocks, bells, drums and the plucked music are all made
// here out of noise and plain waves, so there is nothing to download and nobody else's recording in it.
import { PaperSound } from 'papercraft/lib/paper-sound.js';
import { kept, keep } from './device.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rand = (a, b) => a + (b - a) * Math.random(), pick = (a) => a[Math.floor(Math.random() * a.length)];

/** The voices: each is (t, to, k) -> when it has died away. `to` is an AudioNode, k its loudness. Works offline too (check_play.py). */
export function voices(ctx) {
  const sr = ctx.sampleRate, hiss = ctx.createBuffer(1, sr * 2, sr); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const gain = (to, t, pts) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); for (const [dt, v] of pts) g.gain.linearRampToValueAtTime(v, t + dt); g.connect(to); return g; };
  const hit = (to, t, k, dur, attack = 0.004) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + attack); g.gain.exponentialRampToValueAtTime(k * 0.001, t + dur); g.connect(to); return g; };
  const filter = (to, type, t, fs, Q = 1) => { const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = Q; f.frequency.setValueAtTime(fs[0][1], t); for (const [dt, v] of fs.slice(1)) f.frequency.exponentialRampToValueAtTime(v, t + dt); f.connect(to); return f; };
  const wave = (to, type, t, dur, fs) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(fs[0][1], t); for (const [dt, v] of fs.slice(1)) o.frequency.exponentialRampToValueAtTime(v, t + dt); o.connect(to); o.start(t); o.stop(t + dur); return o; };
  const noise = (to, t, dur) => { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; s.connect(to); s.start(t, Math.random()); s.stop(t + dur); return s; };
  const puff = (to, t, dur, k, type, fs, Q, attack) => noise(filter(hit(to, t, k, dur, attack), type, t, fs, Q), t, dur);
  const call = (to, t, k, dur, fs, formant, type = 'sawtooth', edge = 0.04) => wave(filter(gain(to, t, [[edge, k], [dur * 0.7, k * 0.8], [dur, 0]]), 'bandpass', t, [[0, formant]], 1.6), type, t, dur + 0.02, fs);
  // a plucked string (Karplus-Strong), one buffer a note, kept
  const strings = new Map(), string = (f, dur, bright) => {
    const id = `${f.toFixed(1)}/${bright}`; if (strings.has(id)) return strings.get(id);
    const N = Math.max(2, Math.round(sr / f - 0.5)), n = Math.round(sr * dur), b = ctx.createBuffer(1, n, sr), y = b.getChannelData(0); let low = 0;
    for (let i = 0; i < N; i++) { low += (Math.random() * 2 - 1 - low) * bright; y[i] = low; } const keepOn = 0.997 - Math.min(0.006, f / 2e5);
    for (let i = N + 1; i < n; i++) y[i] = keepOn * 0.5 * (y[i - N] + y[i - N - 1]); let top = 0; for (const v of y) top = Math.max(top, Math.abs(v)); for (let i = 0; i < n; i++) y[i] *= (1 - (i / n) ** 3) / top;
    const s = { b, rate: f * (N + 0.5) / sr }; strings.set(id, s); return s;
  };
  const V = {
    pluck(t, to, k, f, { bend = 0, bright = 0.5, dur = 2.6 } = {}) { const s = string(f, dur, bright), q = ctx.createBufferSource(); q.buffer = s.b; q.playbackRate.setValueAtTime(s.rate * 2 ** (bend / 12), t); if (bend) q.playbackRate.linearRampToValueAtTime(s.rate, t + 0.16); q.connect(gain(to, t, [[0.002, k], [dur, k]])); q.start(t); return t + dur; },
    flute(t, to, k, f, { dur = 0.6 } = {}) { const g = gain(to, t, [[0.07, k], [dur * 0.8, k * 0.8], [dur + 0.12, 0]]), vib = ctx.createOscillator(), depth = ctx.createGain(), o = wave(g, 'sine', t, dur + 0.15, [[0, f * 0.985], [0.06, f]]), h = ctx.createGain(); h.gain.value = 0.22; h.connect(g); wave(h, 'sine', t, dur + 0.15, [[0, f * 2]]); vib.frequency.value = 5.2; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(f * 0.011, t + Math.min(0.4, dur)); vib.connect(depth); depth.connect(o.frequency); vib.start(t); vib.stop(t + dur + 0.15); puff(to, t, dur, k * 0.12, 'bandpass', [[0, f * 2]], 2, 0.05); return t + dur + 0.2; },
    drum(t, to, k, f = 92) { wave(hit(to, t, k, 0.95), 'sine', t, 1, [[0, f * 1.7], [0.05, f], [0.8, f * 0.82]]); wave(hit(to, t, k * 0.35, 0.35), 'sine', t, 0.4, [[0, f * 2.6], [0.3, f * 2.2]]); puff(to, t, 0.09, k * 0.5, 'lowpass', [[0, 1400], [0.08, 300]], 0.7); return t + 1; },
    rim(t, to, k) { puff(to, t, 0.07, k * 0.8, 'bandpass', [[0, 1700]], 5); wave(hit(to, t, k * 0.4, 0.06), 'triangle', t, 0.08, [[0, 820], [0.05, 640]]); return t + 0.1; },     // "cắc": the stick on the rim
    wood(t, to, k, f = 620) { wave(hit(to, t, k, 0.13), 'sine', t, 0.15, [[0, f * 1.15], [0.03, f]]); wave(hit(to, t, k * 0.3, 0.06), 'sine', t, 0.08, [[0, f * 2.7]]); return t + 0.15; },   // the wooden fish (mõ)
    cymbal(t, to, k) { puff(to, t, 0.7, k * 0.5, 'highpass', [[0, 4200]], 0.7); for (const f of [2210, 3170, 4530, 5880]) wave(hit(to, t, k * 0.07, 0.5), 'square', t, 0.5, [[0, f]]); return t + 0.7; },
    bell(t, to, k, f = 118) { for (const [m, a, d] of [[1, 1, 7], [2.02, 0.6, 5], [2.42, 0.42, 4], [3.01, 0.3, 3], [4.17, 0.2, 2], [5.43, 0.13, 1.2]]) wave(hit(to, t, k * a * 0.45, d, 0.008), 'sine', t, d, [[0, f * m]]); puff(to, t, 0.08, k * 0.3, 'lowpass', [[0, 900]], 0.7); return t + 7; },
    chime(t, to, k) { for (const [dt, f] of [[0, 1047], [0.09, 1319], [0.18, 1568]]) wave(hit(to, t + dt, k, 0.9), 'sine', t + dt, 0.95, [[0, f]]); return t + 1.2; },
    whoosh(t, to, k) { puff(to, t, 0.24, k, 'bandpass', [[0, 500], [0.1, 2100], [0.22, 700]], 1.4, 0.07); return t + 0.25; },
    thud(t, to, k) { wave(hit(to, t, k, 0.16), 'sine', t, 0.18, [[0, 210], [0.12, 90]]); puff(to, t, 0.06, k * 0.7, 'bandpass', [[0, 900]], 1.2); return t + 0.2; },
    sweep(t, to, k) { puff(to, t, 0.42, k, 'bandpass', [[0, 1800], [0.2, 3600], [0.4, 2200]], 0.9, 0.12); return t + 0.45; },
    splash(t, to, k) { puff(to, t, 0.5, k, 'bandpass', [[0, 1900], [0.4, 500]], 0.8, 0.02); for (const dt of [0.14, 0.24, 0.37]) wave(hit(to, t + dt, k * 0.35, 0.08), 'sine', t + dt, 0.1, [[0, rand(500, 800)], [0.07, rand(1000, 1500)]]); return t + 0.6; },
    rustle(t, to, k) { for (let i = 0; i < 6; i++) puff(to, t + i * 0.07 + rand(0, 0.04), 0.16, k * rand(0.4, 1), 'highpass', [[0, rand(2200, 4200)]], 0.7, 0.03); return t + 0.7; },
    thunder(t, to, k) { puff(to, t, 4.2, k * 2.6, 'lowpass', [[0, 420], [0.5, 170], [4, 60]], 0.6, 0.09); puff(to, t + 0.5, 2.4, k * 1.6, 'lowpass', [[0, 240], [2, 70]], 0.6, 0.3); return t + 4.4; },
    rocket(t, to, k) { wave(gain(to, t, [[0.1, k * 0.16], [1, k * 0.05], [1.1, 0]]), 'sine', t, 1.15, [[0, 700], [1.1, 2100]]); return t + 1.2; },
    boom(t, to, k) { wave(hit(to, t, k, 0.6), 'sine', t, 0.65, [[0, 130], [0.4, 42]]); puff(to, t, 0.9, k * 0.6, 'lowpass', [[0, 1500], [0.6, 160]], 0.6); for (let i = 0; i < 14; i++) puff(to, t + 0.25 + i * 0.06 + rand(0, 0.05), 0.035, k * rand(0.05, 0.2), 'highpass', [[0, 3200]], 0.7); return t + 1.3; },
    horn(t, to, k) { for (const dt of [0, 0.2]) for (const f of [392, 494]) wave(gain(to, t + dt, [[0.01, k * 0.3], [0.11, k * 0.25], [0.14, 0]]), 'square', t + dt, 0.15, [[0, f]]); return t + 0.4; },
    thunk(t, to, k) { wave(hit(to, t, k, 0.1), 'triangle', t, 0.12, [[0, 190], [0.08, 110]]); puff(to, t, 0.05, k * 0.4, 'lowpass', [[0, 1200]], 0.7); return t + 0.15; },    // a seal pressed on paper
    // ---- the animals
    rooster(t, to, k) { call(to, t, k * 0.6, 0.2, [[0, 480], [0.18, 620]], 1100); call(to, t + 0.26, k * 0.8, 0.22, [[0, 640], [0.2, 760]], 1300); call(to, t + 0.54, k * 0.7, 0.16, [[0, 700], [0.15, 820]], 1350); call(to, t + 0.74, k, 1.05, [[0, 760], [0.16, 980], [0.6, 900], [1.05, 520]], 1500); return t + 1.9; },
    hen(t, to, k) { for (const [dt, d] of [[0, 0.07], [0.16, 0.07], [0.32, 0.07], [0.5, 0.26]]) call(to, t + dt, k, d, d > 0.1 ? [[0, 520], [0.1, 820], [0.26, 560]] : [[0, 440], [0.07, 380]], 1200, 'sawtooth', 0.012); return t + 0.8; },
    chick(t, to, k) { for (let i = 0; i < 4; i++) { const u = t + i * 0.15 + rand(0, 0.04); wave(hit(to, u, k * 0.5, 0.08, 0.01), 'sine', u, 0.09, [[0, 3300], [0.07, 4300]]); } return t + 0.8; },
    duck(t, to, k) { for (const dt of [0, 0.24, 0.45]) call(to, t + dt, k, 0.15, [[0, 360], [0.14, 250]], 1100, 'sawtooth', 0.015); return t + 0.7; },
    dog(t, to, k) { for (const dt of [0, 0.28]) { call(to, t + dt, k, 0.14, [[0, 300], [0.04, 460], [0.13, 210]], 750, 'sawtooth', 0.01); puff(to, t + dt, 0.1, k * 0.3, 'bandpass', [[0, 900]], 1); } return t + 0.5; },
    cat(t, to, k) { call(to, t, k * 0.7, 0.7, [[0, 480], [0.25, 760], [0.7, 430]], 1400, 'sawtooth', 0.12); return t + 0.8; },
    pig(t, to, k) { for (const dt of [0, 0.2, 0.36]) call(to, t + dt, k, 0.13, [[0, 95], [0.12, 70]], 420, 'square', 0.02); return t + 0.6; },
    buffalo(t, to, k) { call(to, t, k, 1.3, [[0, 92], [0.35, 138], [1.3, 84]], 330, 'sawtooth', 0.22); return t + 1.4; },
    frog(t, to, k) { for (const dt of [0, 0.22]) { const g = gain(to, t + dt, [[0.02, k], [0.11, k * 0.8], [0.15, 0]]), am = ctx.createGain(); am.gain.value = 0.5; am.connect(filter(g, 'bandpass', t + dt, [[0, 640]], 3)); const l = ctx.createOscillator(); l.type = 'square'; l.frequency.value = 58; const d = ctx.createGain(); d.gain.value = 0.5; l.connect(d); d.connect(am.gain); l.start(t + dt); l.stop(t + dt + 0.16); wave(am, 'sawtooth', t + dt, 0.16, [[0, 210], [0.15, 170]]); } return t + 0.5; },
    bird(t, to, k) { const f = rand(2500, 3900), n = 2 + Math.floor(Math.random() * 4), up = Math.random() < 0.5 ? 1.25 : 0.8; for (let i = 0; i < n; i++) { const u = t + i * rand(0.11, 0.16); wave(hit(to, u, k * 0.5, 0.1, 0.015), 'sine', u, 0.11, [[0, f], [0.08, f * up]]); } return t + 0.9; },
  };
  /** The long sounds that never stop, each behind its own gain at 0. */
  V.beds = (to) => {
    const bed = (make) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(to); make(g); return g.gain; }, loop = (g) => { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; s.connect(g); s.start(0, Math.random()); }, lfo = (param, f, depth) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); };
    const tone = (g, type, f, Q = 0.7) => filter(g, type, 0, [[0, f]], Q);
    const night = ctx.createBuffer(1, sr * 4, sr), y = night.getChannelData(0);   // crickets: three of them, each with its own pitch and its own count
    for (const [f, gap, n, a] of [[4150, 0.8, 3, 0.4], [4620, 1, 2, 0.28], [3720, 4 / 3, 4, 0.24]]) for (let t = Math.random() * 0.2; t < 3.6; t += gap) for (let c = 0; c < n; c++) { const i0 = Math.floor((t + c * 0.052) * sr), m = Math.floor(0.034 * sr); for (let i = 0; i < m; i++) if (i0 + i < y.length) y[i0 + i] += a * Math.sin(Math.PI * i / m) ** 2 * Math.sin(2 * Math.PI * f * i / sr); }
    return {
      rain: bed((g) => { loop(tone(tone(g, 'lowpass', 7800), 'highpass', 1100)); const low = ctx.createGain(); low.gain.value = 0.8; low.connect(g); loop(tone(low, 'bandpass', 420, 0.5)); }),
      wind: bed((g) => { const f = tone(g, 'bandpass', 430, 1.1); lfo(f.frequency, 0.13, 190); lfo(f.frequency, 0.31, 80); loop(f); }),
      river: bed((g) => { const f = tone(g, 'bandpass', 760, 0.6); lfo(f.frequency, 0.7, 210); lfo(f.frequency, 1.9, 90); loop(f); }),
      crickets: bed((g) => { const s = ctx.createBufferSource(); s.buffer = night; s.loop = true; s.connect(g); s.start(); }),
      cicadas: bed((g) => { const am = ctx.createGain(); am.gain.value = 0.5; am.connect(g); lfo(am.gain, 41, 0.45); loop(tone(am, 'bandpass', 5300, 9)); }),
      town: bed((g) => { loop(tone(g, 'lowpass', 190)); const hum = ctx.createGain(); hum.gain.value = 0.05; hum.connect(g); loop(tone(hum, 'bandpass', 900, 0.5)); }),
    };
  };
  return V;
}

const BRIGHT = [0, 2, 5, 7, 9], DARK = [0, 3, 5, 7, 10], KIND = { rooster: 'rooster', hen: 'hen', chick: 'chick', duck: 'duck', dog: 'dog', cat: 'cat', pig: 'pig', buffalo: 'buffalo', frog: 'frog', egret: 'bird' };
const MODES = [['Đủ tiếng', 'Đang bật: tiếng làng và nhạc'], ['Không nhạc', 'Chỉ còn tiếng làng, không nhạc'], ['Tắt tiếng', 'Đã tắt tiếng']];

/** land: { water(x, z) -> how far the river is, pond: [x, z], bells: [[x, z]...], town } ; actors: whose calls are heard. */
export function buildSound({ H, env, actors = [], land = {} }) {
  const paper = new PaperSound({ volume: 0.8 }); let ctx = null, V, beds, out, dry, mode = clamp(kept.sound ?? 0, 0, 2), bedT = 0, next = {}, hour = env.hour, bolt = 0, phrase = 0, motif = null, tune = null;
  const on = () => ctx && ctx.state === 'running' && mode < 2;
  function wake() {     // browsers let a page make a sound only once somebody has touched it
    if (mode === 2) return; if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    try { ctx = paper.unlock(); } catch { return; }
    const press = ctx.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 4; press.connect(ctx.destination); out = ctx.createGain(); out.gain.value = 0.9; out.connect(press);
    const room = ctx.createConvolver(), wet = ctx.createGain(), n = ctx.sampleRate * 1.6, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (const c of [0, 1]) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } room.buffer = ir; wet.gain.value = 0.16; room.connect(wet); wet.connect(out);
    dry = ctx.createGain(); dry.connect(out); dry.connect(room); V = voices(ctx); beds = V.beds(out); phrase = ctx.currentTime + 2.5;
  }
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { capture: true });
  document.addEventListener('visibilitychange', () => { if (ctx && mode < 2) document.hidden ? ctx.suspend() : ctx.resume(); });

  /** Where a sound stands in the picture: quieter far off, left or right as it is seen. */
  function place(at, reach = 26) {
    const g = ctx.createGain(), p = ctx.createStereoPanner(); let k = env.indoors ? 0.25 : 1;
    if (at) { const dx = at[0] - H.target.x, dz = at[1] - H.target.z, r = reach + H.cam.dist * 0.25, y = H.cam.yaw; k = 1 / (1 + (Math.hypot(dx, dz) / r) ** 2); p.pan.value = clamp((dx * Math.cos(y) - dz * Math.sin(y)) / (r * 1.6), -0.8, 0.8); if (k < 0.04) return null; }
    g.gain.value = k; g.connect(p); p.connect(dry); return g;
  }
  /** play('drum', { at: [x, z], k, wait, f }) : one sound now. */
  function play(name, { at = null, k = 0.4, wait = 0, f, reach } = {}) { if (!on()) return; const to = place(at, reach); if (!to) return; const end = V[name](ctx.currentTime + 0.01 + wait, to, k, f); setTimeout(() => to.disconnect(), (end - ctx.currentTime + 0.5) * 1000); }
  const calls = (kind) => actors.filter((a) => a.kind === kind && !a.hidden), from = (a) => [a.pos.x, a.pos.z];
  const voiceOf = (a) => { if (KIND[a.kind]) play(KIND[a.kind], { at: from(a), k: { buffalo: 0.5, bird: 0.15, chick: 0.1 }[KIND[a.kind]] || 0.22 }); };

  // ---- the music: short phrases on a plucked string, made up as they go from five notes, with long rests; a phrase often comes back changed
  function compose() {
    const feast = env.tet || env.festival, dark = env.night > 0.6 && !feast, scale = dark ? DARK : BRIGHT, beat = feast ? 0.3 : dark ? 0.62 : 0.46, note = (d) => 261.63 * 2 ** ((scale[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5) + (feast ? 2 : 0)) / 12);
    if (!motif || Math.random() < 0.45) { let d = pick([0, 2, 3, 5]); motif = Array.from({ length: 7 + Math.floor(Math.random() * 5) }, () => { d = clamp(d + pick([-2, -1, -1, 1, 1, 2, 0]), -3, 8); return [d, pick(feast ? [1, 1, 1, 2] : [1, 1, 2, 2, 3])]; }); } else motif = motif.map(([d, l]) => [Math.random() < 0.25 ? clamp(d + pick([-1, 1]), -3, 8) : d, l]);
    const k = feast ? 0.17 : 0.13, boy = !env.indoors && calls('buffalo').find((a) => a.rider && Math.hypot(a.pos.x - H.target.x, a.pos.z - H.target.z) < 26 && H.cam.dist < 85); let t = ctx.currentTime + 0.1; const t0 = t;
    const to = ctx.createGain(); to.gain.value = env.indoors ? 0.7 : 1; to.connect(dry); tune = to;
    motif.forEach(([d, l], i) => { const last = i === motif.length - 1, f = note(last ? (Math.abs(d) > 3 ? 5 : 0) : d), len = (last ? 4 : l) * beat;
      if (boy) V.flute(t, to, 0.07, f * 2, { dur: len * 0.92 }); else { V.pluck(t, to, k * (i % 3 ? 0.8 : 1), f, { bend: Math.random() < 0.22 ? -pick([1, 2]) : 0, bright: 0.55 }); if (last) V.pluck(t + 0.05, to, k * 0.5, f * 2); if (i % 4 === 0) V.pluck(t, to, k * 0.7, note(d > 3 ? -5 : -2) / 2, { bright: 0.25, dur: 3.4 }); }
      t += len; });
    setTimeout(() => to.disconnect(), (t - t0 + 4) * 1000); phrase = t + (feast ? rand(1, 3) : rand(5, 13));
  }

  const every = (id, gap, dt, fn) => { next[id] ??= rand(gap[0], gap[1]) * 0.5; if ((next[id] -= dt) <= 0) { next[id] = rand(...gap); fn(); } };
  function step(dt) {
    const h0 = hour; hour = env.hour; if (!on()) return;
    const rain = env.rain, night = env.night, open = !env.indoors && !env.folded, x = H.target.x, z = H.target.z, near = clamp(1.25 - H.cam.dist / 190, 0.25, 1);
    if ((bedT -= dt) <= 0) { bedT = 0.25; const set = (p, v) => p.setTargetAtTime(v, ctx.currentTime, 0.5), hush = open ? 1 : 0.3;
      set(beds.rain, rain > 0.02 ? (0.02 + 0.15 * rain) * (open ? 1 : 0.4) : 0); set(beds.wind, Math.max(0, env.wind - 0.15) ** 1.4 * 0.3 * hush);
      set(beds.river, land.water && open ? 0.07 * near / (1 + (land.water(x, z) / 14) ** 2) * (1 + rain) : 0);
      set(beds.crickets, land.town ? 0.03 * night * (1 - rain) : 0.14 * night * clamp(1 - rain * 2) * hush); set(beds.cicadas, !land.town && !env.tet && open ? 0.12 * clamp((hour - 9) / 2) * clamp((16.5 - hour) / 1.5) * clamp(1 - rain * 4) : 0);
      set(beds.town, land.town ? 0.2 * (1 - night * 0.55) * hush : 0); }
    if (env.bolt !== bolt) { bolt = env.bolt; play('thunder', { k: 0.5, wait: rand(0.3, 1.2) }); }
    if (mode === 0 && ctx.currentTime > phrase && !env.folded && !env.quiet) compose();
    if (!open || land.town) return;
    for (const h of [5, 18]) if (h0 < h && hour >= h && hour - h0 < 1) for (let i = 0; i < 3; i++) for (const at of land.bells || []) play('bell', { at, k: 0.3, wait: i * 2.6, reach: 60 });   // the pagodas, at dawn and at dusk
    if (hour > 4.4 && hour < 6.6) every('rooster', [2.5, 5], dt, () => { const r = calls('rooster')[0]; play('rooster', { at: r ? from(r) : [12, -6], k: 0.2, reach: 60 }); });
    if (night < 0.4 && rain < 0.3) every('bird', [1.5, 6], dt, () => play('bird', { at: [x + rand(-25, 25), z + rand(-20, 10)], k: 0.07 }));
    if (rain > 0.12 || night > 0.6) every('frog', rain > 0.12 ? [0.5, 2] : [2, 7], dt, () => play('frog', { at: Math.random() < 0.6 && land.pond ? land.pond : [x + rand(-30, 30), z + rand(-5, 25)], k: 0.12 }));
    if (night < 0.6) every('beast', [5, 12], dt, () => { const a = pick(actors.filter((b) => KIND[b.kind] && b.kind !== 'rooster' && !b.hidden && Math.hypot(b.pos.x - x, b.pos.z - z) < 30)); if (a) voiceOf(a); });
    else every('dog', [14, 30], dt, () => play('dog', { at: [x + rand(-40, 40), z + rand(-30, 20)], k: 0.09 }));
    if (env.festival) every('fete', [1.9, 2.1], dt, () => { for (const [wait, n] of [[0, 'drum'], [0.4, 'drum'], [0.8, 'rim'], [1, 'rim'], [1.2, 'drum']]) play(n, { at: [1.5, -12], k: 0.3, wait }); });
  }
  function toggle() { mode = (mode + 1) % 3; keep({ sound: mode }); if (mode === 2) ctx?.suspend(); else wake(); if (mode && tune) { tune.gain.value = 0; phrase = ctx?.currentTime || 0; } return MODES[mode]; }
  return { step, play, voiceOf, toggle, wake, flap: (up = true, size = 0.5) => { if (on()) paper.flap({ up, size }); }, foot: (i, surface = 'grass') => { if (on()) paper.step({ surface, foot: i }); }, get label() { return MODES[mode]; }, get mode() { return mode; }, get ctx() { return ctx; }, get beds() { return beds; } };
}
