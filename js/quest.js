// A short story to play, "Đêm hội làng": you are Bờm, and the village needs a hand before tonight's festival. Walk with
// the arrow keys, or send Bờm by pointing at the ground or at anybody; watch from above, from behind, or through Bờm's eyes.
import * as THREE from 'three';
import { cloneMaterial } from 'papercraft/lib/paperkit-3d.js';
import { C } from './art.js';
import { deckY, inWorld, WORLD } from './village.js';
import { buildDojo } from './dojo.js';
import { buildRadar } from './radar.js';
import { kept, keep } from './device.js';
import { buildPace, pace } from './share.js';

const $ = (id) => document.getElementById(id), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
export const SPEED = 5.4;   // of whoever is being played, in units a second
export const HOP = 1 / 1.7, BOOST = 1.6;   // a jump lasts as long as actors.js takes over it; in the air one goes this much faster
const START = [-5, 0.4], LOST = [[-29, 13.4], [2.2, 14.8], [16, 11]], COURT = [-4, -13.4];
const DRUM = { name: 'Trống hội', house: 'trong', at: [1.5, 3.3, -12] };

export function buildQuest({ H, V, env, cast, cam, sky, say, touch, clock, rooms, sound, book }) {
  const { actors, fold } = cast, bom = actors.find((a) => a.hero), named = (n) => actors.find((a) => a.name === n);
  let hero = bom;   // Bờm in the festival story, Chú Cuội in the night game
  const chicks = actors.filter((a) => a.kind === 'chick').slice(0, LOST.length), home = { area: bom.area };
  let on = false, left = null, step = -1, lines = null, hourTo = null, beats = 0, found = 0, party = 0, orbit = false;

  // ---- finding the way: one-unit squares, spread out from the hero until they reach the place pointed at ---------------------
  const X0 = Math.floor(WORLD.x - WORLD.rx), Z0 = Math.floor(WORLD.z - WORLD.rz), W = 2 * WORLD.rx + 1, N = W * (2 * WORLD.rz + 1);
  // what is underfoot. Nobody climbs the railing between the bridge and the river: there the two numbers add up to 10 or 11
  const DRY = 1, SHALLOW = 2, DEEP = 3, DECK = 8, SWIM = 0.6, BOAT = 1.5;   // SWIM, BOAT (rowing, contest.js): of the speed on land
  const land = (x, z, m = 0) => !inWorld(x, z, 0.955) || V.obstacles.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 0.1 + m) ? -1 : V.onWater(x, z, 0.25 + m) ? (V.onWater(x, z, -0.5) ? DEEP : SHALLOW) : deckY(x, z) ? DECK : DRY;
  const under = (x, z) => rooms.on ? (rooms.free(x, z) ? DRY : -1) : land(x, z), wet = (s) => s === SHALLOW || s === DEEP;
  const free = (x, z, m = 0) => { if (rooms.on) return rooms.free(x, z); const s = land(x, z, m); return s > 0 && !wet(s); };   // and dry
  let river = false;   // a race down the river (contest.js): deep water only, for everybody's way
  const can = (a, b, swim = true) => b > 0 && (swim || !wet(b)) && (!river || b === DEEP) && a + b !== DECK + SHALLOW && a + b !== DECK + DEEP;
  const known = new Int8Array(N * 16), WQ = W * 4;   // asked of land() once for every quarter of a unit, and remembered: nothing in the village moves house
  const cell = (x, z) => { const a = Math.round((x - X0) * 4), b = Math.round((z - Z0) * 4), i = a + b * WQ; return a < 0 || b < 0 || a >= WQ || i >= known.length ? -1 : (known[i] ||= land(X0 + a / 4, Z0 + b / 4, 0.15)); };
  /** Is this one swimming just now, and how fast does that go? */
  const wade = (a) => { const deep = !rooms.on && cell(a.pos.x, a.pos.z) === DEEP; a.afloat = deep && !a.oars; a.rowing = deep && !!a.oars; return deep ? (a.oars ? BOAT : SWIM) : 1; };
  const at = (i) => [X0 + i % W, Z0 + Math.floor(i / W)];
  /** What going straight from a to b costs: its length, deep water counting double; Infinity if something is in the way. */
  const line = (a, b, swim) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]); let cost = 0, was = cell(...a);
    for (let s = 0; s < d; s += 0.35) { const n = cell(a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d); if (!can(was, n, swim)) return Infinity; cost += n === DEEP ? 0.7 : 0.35; was = n; } return cost;
  };
  const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  /** The way to (tx, tz), over the bridge or swimming, whichever is the shorter (A*, with the open squares in buckets by cost). */
  function route(tx, tz, from = hero.pos, swim = true) {
    if (rooms.on) return [[tx, tz]];   // indoors: straight there, sliding round the furniture
    const me = [from.x, from.z], there = can(DRY, land(tx, tz), swim), d0 = Math.hypot(tx - me[0], tz - me[1]), straight = there ? line(me, [tx, tz], swim) : Infinity;
    if (straight < (d0 < 9 ? Infinity : d0 + 0.5)) return [[tx, tz]];
    const near = (x0, z0) => { let i = -1, bd = 1e9; for (let x = Math.round(x0) - 8; x <= x0 + 8; x++) for (let z = Math.round(z0) - 8; z <= z0 + 8; z++) { const d = Math.hypot(x - x0, z - z0); if (d < bd && cell(x, z) > 0 && (swim || !wet(cell(x, z)))) { bd = d; i = x - X0 + (z - Z0) * W; } } return i; };
    const seed = near(...me), goal = near(tx, tz); if (seed < 0) return [[tx, tz]];
    const [gx, gz] = goal < 0 ? [Math.round(tx), Math.round(tz)] : at(goal), ahead = (x, z) => { const a = Math.abs(x - gx), b = Math.abs(z - gz); return a > b ? 2 * a + b : 2 * b + a; };
    const cost = new Int32Array(N).fill(1e9), back = new Int32Array(N), todo = Array.from({ length: 16 }, () => []);   // a step costs 2, aslant 3, swimming double: never more than 9 buckets on
    let f = ahead(...at(seed)), left = 1, best = seed, bd = 1e9; cost[seed] = 0; todo[f & 15].push(seed);
    for (; left && best !== goal; f++) {
      const q = todo[f & 15];
      for (let k = 0; k < q.length; k++) {
        const i = q[k], [x, z] = at(i); left--; if (cost[i] + ahead(x, z) !== f) continue;   // a shorter way here was found since
        const d = Math.hypot(x - tx, z - tz), on = cell(x, z); if (d < bd) { bd = d; best = i; } if (i === goal) { best = i; break; }
        for (const [dx, dz] of AROUND) {
          const n = cell(x + dx, z + dz); if (!can(on, n, swim) || (dx && dz && !(can(on, cell(x + dx, z), swim) && can(on, cell(x, z + dz), swim)))) continue;
          const j = i + dx + dz * W, c = cost[i] + (dx && dz ? 3 : 2) * (n === DEEP ? 2 : 1); if (c < cost[j]) { cost[j] = c; back[j] = i; todo[c + ahead(x + dx, z + dz) & 15].push(j); left++; }
        }
      }
      q.length = 0;
    }
    const pts = []; for (let i = best; i !== seed; i = back[i]) pts.push([...at(i), cost[i]]); pts.push([...at(seed), 0]); pts.reverse();
    if (there && Math.hypot(pts.at(-1)[0] - tx, pts.at(-1)[1] - tz) < 1.5) pts.push([tx, tz, pts.at(-1)[2] + 3]);
    const out = []; let here = [...me, 0], k = 0;   // corners cut, but never to swim where the way went by the bridge
    while (k < pts.length) { let j = pts.length - 1; while (j > k && line(here, pts[j], swim) > (pts[j][2] - here[2]) / 2 + 1) j--; here = pts[j]; out.push([here[0], here[1]]); k = j + 1; }
    return out;
  }

  /** A random dry spot: anywhere (ring null) or [x, z, nearest, farthest] around a point; ok(x, z) for anything else; from it one can
   *  get to `to` (swimming, unless swim is false). r: the random numbers, the same ones for everybody in a room (contest.js). */
  function spot(r, ring, ok = () => true, to = null, swim = true) {
    for (let i = 0; i < 300; i++) {
      let x, z; if (ring) { const u = r() * 6.2832, d = ring[2] + r() * (ring[3] - ring[2]); x = ring[0] + Math.cos(u) * d; z = ring[1] + Math.sin(u) * d; }
      else { x = WORLD.x + (r() * 2 - 1) * WORLD.rx * 0.85; z = WORLD.z + (r() * 2 - 1) * WORLD.rz * 0.85; }
      if (!inWorld(x, z, 0.85) || !free(x, z, 0.6) || !ok(x, z)) continue;
      if (to) { const p = route(to[0], to[1], { x, z }, swim); if (!p.length || Math.hypot(p.at(-1)[0] - to[0], p.at(-1)[1] - to[1]) > 2.5) continue; }
      return [x, z];
    }
    return null;
  }

  // ---- the hero walks: keys first, else along the way pointed out --------------------------------------------------------------
  const keys = new Set(), KEY = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump' };
  let path = [], errand = null, chase = null, again = 0, stuck = 0, trail = [], led = null, leap = 0, hops = 0;   // led: the friend being followed
  const quick = () => Math.max(pace(), led?.pace ?? 0);   // whoever follows keeps up
  const go = (x, z, then = null, who = null) => { path = route(x, z); errand = then; chase = who; again = 0.6; stuck = 0; };
  const halt = () => { path = []; errand = chase = null; };
  const walk = (dx, dz) => {
    const p = hero.pos, s = under(p.x, p.z), ok = (x, z) => s < 0 || can(s, under(x, z)), x0 = p.x, z0 = p.z;
    if (ok(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; } else if (ok(p.x + dx, p.z)) p.x += dx; else if (ok(p.x, p.z + dz)) p.z += dz;
    const mx = p.x - x0, mz = p.z - z0, m = Math.hypot(mx, mz); if (m > 1e-4) { hero.head = [mx, mz]; hero.ph += m / (hero.P.h * hero.s) * 5.2; }
    const l = trail[trail.length - 1]; if (!l || Math.hypot(l[0] - p.x, l[1] - p.z) > 0.2) { trail.push([p.x, p.z]); if (trail.length > 60) trail.shift(); }
    return m;
  };
  /** Anybody but the hero, a frame along a way found by route(); false once there (or turning a corner). */
  function along(a, way, v, dt) {
    const [tx, tz] = way[0] || [a.pos.x, a.pos.z], dx = tx - a.pos.x, dz = tz - a.pos.z, l = Math.hypot(dx, dz), m = Math.min(l, v * wade(a) * dt); if (l < 0.3) { way.shift(); return false; }
    a.pos.x += dx / l * m; a.pos.z += dz / l * m; a.head = [dx, dz]; a.ph += m / (a.P.h * a.s) * 5.2; return true;
  }
  /** Where the hero is bound: the end of the way pointed out, or as far straight ahead as the keys could take them by and by. */
  function bound() {
    const { x, z } = hero.pos; if (path.length) return path[path.length - 1]; if (!keys.size || hero.mode !== 'walk') return [x, z];
    const l = Math.hypot(...hero.head) || 1, a = hero.head[0] / l, b = hero.head[1] / l; const look = rooms.on ? under : cell; let d = 0, s = look(x, z);
    while (d < 8 * quick()) { const n = look(x + a * (d + 0.5), z + b * (d + 0.5)); if (!can(s, n)) break; s = n; d += 0.5; } return [x + a * d, z + b * d];
  }
  function drive(dt) {
    if (night?.over) { hero.mode = 'idle'; return; }
    if (leap > 0) leap -= dt; else if (keys.has('jump') && !hero.afloat && !lines) { leap = HOP; hero.jump = 1; hops++; sound.flap(true, 0.25); }   // held down: hop after hop
    const fx = keys.has('right') - keys.has('left'), fy = keys.has('up') - keys.has('down'), yaw = H.cam.yaw, stride = SPEED * quick() * wade(hero) * (leap > 0 ? BOOST : 1) * dt; let moved = 0;
    if (led && !path.length && !led.hidden && far(led) > 2.6) go(led.pos.x, led.pos.z, null, led);
    if (lines) halt();
    else if (fx || fy) {
      halt(); led = null; cam.back();
      if (!cam.high && fy >= 0) cam.want.yaw -= fx * (cam.eyes ? 105 : 55) * dt;      // the view swings round behind
      const sx = cam.eyes ? 0 : fx, l = Math.hypot(sx, fy) || 1; if (sx || fy) moved = walk((Math.cos(yaw) * sx - Math.sin(yaw) * fy) / l * stride, (-Math.sin(yaw) * sx - Math.cos(yaw) * fy) / l * stride);
    } else if (path.length) {
      if (chase && (again -= dt) <= 0) { path = route(chase.pos.x, chase.pos.z); again = 0.6; }
      const [tx, tz] = path[0], dx = tx - hero.pos.x, dz = tz - hero.pos.z, d = Math.hypot(dx, dz), m = Math.min(d, stride);
      if (d > 1e-3) { moved = walk(dx / d * m, dz / d * m); if (!cam.high) { const want = Math.atan2(-dx, -dz) * 180 / Math.PI, off = ((want - cam.want.yaw) % 360 + 540) % 360 - 180; if (d > 1 || path.length > 1) cam.want.yaw += off * (1 - Math.exp(-dt * 1.8)); } }
      stuck = moved < m * 0.3 ? stuck + dt : 0;
      if (d < 0.2 || stuck > 0.8) { path.shift(); stuck = 0; }
      if (chase && Math.hypot(chase.pos.x - hero.pos.x, chase.pos.z - hero.pos.z) < 1.8) path = [];
      if (!path.length) { const f = errand; halt(); f?.(); }
    }
    hero.mode = moved > 1e-4 ? 'walk' : 'idle'; hero.unseen = cam.eyes;
  }
  /** Point at something (what main.js's hit() found): Bờm goes there, and does what touching it does. */
  function command(o) {
    if (!o || lines || orbit || dojo.busy) return;
    cam.back(); led = null;
    if (o.actor) go(o.actor.pos.x, o.actor.pos.z, () => { if (!lines) touch(o); }, o.actor);
    else if (o.water) { touch(o); go(...o.water); }
    else if (o.ground || o.bridge) { const [x, z] = o.ground || o.bridge; if (!rooms.on) sky.ripple(x, z, 0.8); go(x, z); }
    else if (o.thing) go(o.at[0], o.at[2], () => touch(o));
    else { const [x, z] = V.doors[o.house] || [o.at[0], o.at[2]]; go(x, z, () => { if (night) { if (!SAFE.includes(o.house)) say('Cửa đóng then cài, cả nhà ngủ cả rồi...', () => over(hero)); } else if (o.house === 'trong' && plan[step]?.drum) beat(); else touch(o); }); }
  }

  // ---- chicks: lost, then trotting behind in a line ---------------------------------------------------------------------------
  function brood(i) {
    const a = chicks[i]; [a.pos.x, a.pos.z] = LOST[i]; a.mode = 'idle'; a.mine = -1;
    a.drive = (dt) => {
      if (a.mine < 0) { a.mode = 'idle'; a.head = [Math.sin(a.life * 0.8) > 0 ? 1 : -1, 0]; return; }
      const p = trail[Math.max(0, trail.length - 1 - (a.mine + 1) * 5)]; if (!p) return;
      const dx = p[0] - a.pos.x, dz = p[1] - a.pos.z, d = Math.hypot(dx, dz), m = Math.min(d, SPEED * 1.15 * quick() * dt); a.mode = d > 0.15 ? 'walk' : 'idle'; if (d < 1e-3) return;
      a.pos.x += dx / d * m; a.pos.z += dz / d * m; a.ph += m * 5; if (d > 0.15) a.head = [dx, dz];
    };
  }

  // ---- what happens, in order --------------------------------------------------------------------------------------------------
  const cu = named('Cụ đồ'), ba = named('Bà bán bánh'), ga = named('Gà mái'), over = (a) => [a.pos.x, a.P.h * a.s + a.pos.y, a.pos.z];
  const STEPS = [
    { goal: () => 'Gặp Cụ đồ dưới gốc cây đa', who: cu, hour: 7.6, talk: [['Cụ đồ', 'Bờm đấy à? Tối nay làng ta mở hội, mà mọi thứ còn ngổn ngang quá!'], ['Bờm', 'Cụ cứ để cháu giúp một tay ạ!'], ['Cụ đồ', 'Ngoan lắm. Cháu qua cầu tre sang chợ, xin Bà bán bánh gói xôi về cúng đình nhé.']] },
    { goal: () => 'Qua cầu tre sang chợ, gặp Bà bán bánh', who: ba, hour: 10, talk: [['Bà bán bánh', 'Xôi nếp nóng hổi đây, bà để phần làng từ sớm rồi.'], ['Bờm', 'Cháu xin bà ạ. Thơm quá!'], ['Bà bán bánh', 'À này, ba chú gà con nhà bên sông đi lạc sang đây. Cháu tiện đường dắt chúng về cho gà mẹ với.']] },
    { goal: () => `Tìm gà con đi lạc (${found}/3)`, hour: 13.5, enter: () => { found = 0; },
      where: () => { const a = chicks.filter((c) => c.mine < 0).sort((p, q) => far(p) - far(q))[0]; return a && over(a); },
      tick: () => { for (const a of chicks) if (a.mine < 0 && far(a) < 1.9) { a.mine = found++; a.jump = 1; sound.play('chick', { k: 0.15 }); hero.wave = 1; say('Chiếp chiếp!', () => over(a)); } if (found === LOST.length) next(); } },
    { goal: () => 'Dắt đàn gà con về với gà mẹ', who: ga, hour: 15.5, talk: [['Gà mái', 'Cục ta cục tác! Cục ta cục tác!'], ['Bờm', 'Đủ cả ba đứa rồi nhé. Lần sau đừng đi xa thế!']], done: () => { for (const a of chicks) { a.drive = null; a.mode = 'idle'; } } },
    { goal: () => 'Mang gói xôi về cho Cụ đồ', who: cu, hour: 17.2, talk: [['Cụ đồ', 'Xôi đây rồi, gà cũng về chuồng rồi. Bờm giỏi quá!'], ['Cụ đồ', 'Trời sắp tối. Cháu ra sân đình gióng ba hồi trống, mời cả làng ra hội nào!']] },
    { goal: () => `Gióng trống ở sân đình (${beats}/3)`, hour: 18.3, drum: true, enter: () => { beats = 0; }, where: () => DRUM.at, tick: () => { $('act').hidden = Math.hypot(hero.pos.x - 1.5, hero.pos.z + 12) > 3; } },
  ];
  let plan = STEPS;
  // the day at the martial-arts school (dojo.js)
  const dojo = buildDojo({ H, V, env, cast, cam, sound, rooms, book, say, q: { hero: () => bom, trail: () => trail, next: () => next(), speak: (...a) => speak(...a), over, named, ride: (v = 'back') => look(v), finish: () => stop(), leaves: (x, y, z) => sky.leaves(x, y, z, { count: 18, colors: ['#c9622f', '#e0a13c', '#8f9a44'] }) } });

  // ---- the night game, "Trốn ông Ba Bị": Cuội slips across the sleeping village to a pagoda; ông Ba Bị walks his round, and when he
  // sees Cuội (in front of him and not hidden by a house or a tree, or close enough to hear) he runs him down. Caught: game over.
  const cuoi = named('Chú Cuội'), babi = named('Ông Ba Bị'), SAFE = ['chua', 'chualon'], ROUND = [[-30, -6], [-12, -3], [-2, -8], [8, -12], [22, -13], [30, -4], [20, -2], [4, -1], [-14, -9], [-26, -12]];
  let night = null, sweep = 0; const radar = buildRadar(V, $('radar')), seeks = () => kept.seek !== 0, scans = () => kept.scan !== 0;   // both on until the player says otherwise
  const smell = () => { for (let i = 0; i < 20; i++) { const u = Math.random() * 6.28, r = 6 + Math.random() * 8, x = hero.pos.x + Math.cos(u) * r, z = hero.pos.z + Math.sin(u) * r; if (free(x, z, 0.15)) return [x, z]; } return null; };   // somewhere near Cuội, not quite where he is
  function switches() { for (const [id, name, yes] of [['seek', 'Ba Bị dò tìm', seeks()], ['scan', 'Radar', scans()]]) { $(id).textContent = `${name}: ${yes ? 'Bật' : 'Tắt'}`; $(id).setAttribute('aria-pressed', yes); } $('hunting').hidden = !night; $('radar').hidden = !night || !scans(); sweep = 0; }
  $('seek').onclick = () => { keep({ seek: +!seeks() }); Object.assign(night, { seen: 0, again: 0, scent: seeks() ? smell() : null }); switches(); };
  $('scan').onclick = () => { keep({ scan: +!scans() }); switches(); };
  const safeAt = () => SAFE.map((k) => V.doors[k]).sort((p, q) => Math.hypot(p[0] - hero.pos.x, p[1] - hero.pos.z) - Math.hypot(q[0] - hero.pos.x, q[1] - hero.pos.z))[0];
  const NIGHT = [{ goal: () => (night.seen > 0 ? 'Ông Ba Bị thấy bạn rồi! Chạy mau!' : 'Lẻn vào chùa trốn đến sáng'), where: () => { const [x, z] = safeAt(); return [x, 3, z]; },
    tick: () => { const [x, z] = safeAt(); if (!night.over && Math.hypot(x - hero.pos.x, z - hero.pos.z) < 2.2) safe(); } }];
  const sight = (p, q, d) => { for (let s = 0.7; s < d - 0.9; s += 0.35) if (!free(p.x + (q.x - p.x) * s / d, p.z + (q.z - p.z) * s / d)) return false; return true; };   // a house, a tree or the river in between hides you; standing against a wall does not
  function stalk(dt) {               // ông Ba Bị, every frame
    const a = babi, n = night; if (!n || lines || (n.over && !n.dawn)) { a.mode = 'idle'; return; }
    const hx = hero.pos.x, hz = hero.pos.z, d = Math.hypot(hx - a.pos.x, hz - a.pos.z);
    if (!n.over) {
      n.t += dt; const hl = Math.hypot(...a.head) || 1, ahead = ((hx - a.pos.x) * a.head[0] + (hz - a.pos.z) * a.head[1]) / hl > d * 0.45;   // within ~63 degrees of where he is looking
      const spot = seeks() && (d < 4.5 || (d < 15 && ahead)) && sight(a.pos, hero.pos, d);
      if (spot && !(n.seen > 0)) { say(['Hà hà! Thằng bé kia, đứng lại!', 'A ha! Ta thấy mày rồi!'][Math.floor(Math.random() * 2)], () => over(a)); a.jump = 1; n.again = 0; n.seen = 1; }
      if (n.seen > 0) n.last = [hx, hz];   // once he has seen Cuội he never lets go: it ends with Cuội in the sack or safe in a pagoda
      if (!(n.seen > 0) && d < 26 && (n.mutter -= dt) <= 0) { n.mutter = 9 + Math.random() * 6; say(['Đứa nào chưa đi ngủ đấy...', 'Hít hà... có mùi trẻ con!', 'Cái bị của ta còn rỗng lắm...'][Math.floor(Math.random() * 3)], () => over(a)); }
      document.body.classList.toggle('hunted', n.seen > 0);
      if (d < 1.2) return caught();
    }
    const chase = n.seen > 0, goal = n.dawn ? n.gate : chase ? n.last : n.scent ?? ROUND[n.bi];
    if (!n.dawn && !chase && (Math.hypot(goal[0] - a.pos.x, goal[1] - a.pos.z) < 1.5 || (n.scent && !n.path.length))) {   // on to the next place of his round; every third time he follows his nose to Cuội instead
      if (n.scent) n.scent = null; else { n.bi = (n.bi + 1) % ROUND.length; if (seeks() && n.bi % 3 === 0) n.scent = smell(); } n.again = 0; }
    if ((n.again -= dt) <= 0) { n.again = chase ? 0.4 : 3; n.path = route(...(n.dawn ? n.gate : chase ? n.last : n.scent ?? ROUND[n.bi]), a.pos, false); }   // he cannot swim
    a.mode = !along(a, n.path, (chase ? 5.1 + Math.min(0.7, n.t * 0.004) : 2.8) * pace(), dt) ? 'idle' : chase ? 'flee' : 'walk';   // a little faster the longer the night goes on
  }
  function caught() {
    const n = night; n.over = true; document.body.classList.remove('hunted'); halt(); keys.clear(); babi.wave = 2.5; babi.jump = 1; sound.play('boom', { k: 0.5 }); hero.jump = 1;
    say('Hà hà hà! Bắt được rồi nhé!', () => over(babi));
    setTimeout(() => { if (night !== n) return; fold(hero, false); document.body.classList.add('caught');
      speak([['Ông Ba Bị', 'Vào bị đi con! Đêm nay ta có món ngon rồi... Hà hà hà!'], ['GAME OVER', 'Chú Cuội đã bị ông Ba Bị bỏ vào bị, mang về ăn thịt mất rồi!']], stop, true); }, 1100);
  }
  function safe() {
    const n = night, [x, z] = safeAt(); n.over = n.dawn = true; n.gate = [x + (x > 60 ? 0 : 6), z + (x > 60 ? 7 : 0)]; n.again = 0; document.body.classList.remove('hunted'); halt(); keys.clear();
    say('Phù... vào được chùa rồi!', () => over(hero)); setTimeout(() => { if (night === n) fold(hero, false); }, 500);
    $('goal').textContent = 'Nấp trong chùa, chờ trời sáng...'; cam.ride(null); Object.assign(cam.want, { x, z, dist: 38, pitch: 30 });
  }
  function dawn() {                  // the cock crows: ông Ba Bị slinks off, and Cuội comes out
    night.dawn = false; sound.play('rooster', { k: 0.3 }); say('Ò ó o o...! Trời sáng rồi, ta đi đây!', () => over(babi)); setTimeout(() => { if (night) fold(babi, false); }, 1200);
    setTimeout(() => { if (!night) return; book.stamp('q-night'); speak([['Chú Cuội', 'Gà gáy rồi! Ông Ba Bị bỏ đi mất rồi.'], ['Sư thầy quét lá', 'Con ở lại chùa ăn sáng rồi hẵng về. Từ nay đừng lang thang đêm hôm nữa nhé!'], ['CHIẾN THẮNG', 'Chú Cuội đã trốn thoát khỏi ông Ba Bị!']], stop, true); }, 2600);
  }
  function hunt() {
    rooms.leave(); clear(); on = true; clock(false); document.body.classList.add('quest'); plan = NIGHT; hero = cuoi; eyes.textContent = 'Mắt Cuội';
    const P = SAFE.map((k) => V.doors[k]), home = spot(Math.random, null, (x, z) => P.every(([u, v]) => Math.hypot(x - u, z - v) > 40), P[0]) ?? [-55.5, -17.4];   // somewhere new every night, never next to a pagoda
    const lair = spot(Math.random, [...home, 30, 60], (x, z) => P.every(([u, v]) => Math.hypot(x - u, z - v) > 12), home, false) ?? ROUND[3];   // out of sight, but he can walk to Cuội
    [hero.pos.x, hero.pos.z] = home; fold(hero, true); hero.mode = 'idle'; hero.drive = drive; trail = [];
    [babi.pos.x, babi.pos.z] = lair; babi.head = [-1, 0]; fold(babi, true); babi.drive = stalk;
    const bi = ROUND.reduce((b, p, i) => (Math.hypot(p[0] - lair[0], p[1] - lair[1]) < Math.hypot(ROUND[b][0] - lair[0], ROUND[b][1] - lair[1]) ? i : b), 0);   // his round goes on from the nearest place on it
    env.hour = 20.8; env.rainT = 0; night = { seen: 0, last: null, bi, path: [], again: 0, t: 0, over: false, dawn: false, mutter: 4, scent: null }; switches();
    cam.want.yaw = Math.round(cam.want.yaw / 360) * 360 + 90; look('back');
    speak([['Trốn ông Ba Bị', 'Đêm đã khuya. Chú Cuội mải chơi trong rừng tre, quên cả đường về...'], ['Trốn ông Ba Bị', 'Ông Ba Bị mắt đỏ rực, nanh nhọn, vác cái bị to tướng đang đi lùng bắt trẻ con quanh làng!'],
      ['Trốn ông Ba Bị', 'Hãy lẻn tới chùa làng ở đầu đông làng (hoặc chùa lớn sau con đê) để trốn đến sáng. Nấp sau nhà, sau cây cho ông ta khỏi thấy. Bị phát hiện thì chạy thật nhanh!']], () => enter(0));
  }

  const far = (a) => Math.hypot(a.pos.x - hero.pos.x, a.pos.z - hero.pos.z);
  function enter(i) {
    for (const s of plan) if (s.who) s.who.keep = false;
    step = i; const s = plan[i]; if (!s) return;
    if (s.who) { s.who.keep = true; if (s.who.hidden) { fold(s.who, true); s.who.mode = 'idle'; } }
    s.enter?.(); hourTo = s.hour ?? null; if (s.rain !== undefined) env.rainT = s.rain; else if (s.hour < 18) env.rainT = Math.min(env.rainT, 0.3);
  }
  const next = () => { plan[step].done?.(); enter(step + 1); };
  function beat() {
    if (!plan[step]?.drum || $('act').hidden) return;
    touch(DRUM); hero.wave = 0.7; if (++beats === 3) { $('act').hidden = true; step = plan.length; setTimeout(() => { if (on && step === plan.length && !party) festival(); }, 900); }
  }

  // ---- the festival: the whole village pops up in the court, and paper lanterns rise into the dark ------------------------------------
  const LN = 46, lg = new THREE.CylinderGeometry(0.34, 0.24, 0.62, 6, 1, true), tint = [], hot = new THREE.Color('#ffb23e').multiplyScalar(1.5), warm = new THREE.Color('#e2521f');
  for (let i = 0; i < lg.attributes.position.count; i++) tint.push(...(lg.attributes.position.getY(i) > 0 ? warm : hot).toArray()); lg.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  const lights = new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), LN), _o = new THREE.Object3D(); lights.frustumCulled = false; lights.visible = false; H.scene.add(lights);
  const sail = Array.from({ length: LN }, (_, i) => ({ x: COURT[0] + (Math.random() - 0.5) * 24, z: COURT[1] + (Math.random() - 0.5) * 13, t: -i * 0.35, v: 0.9 + Math.random() * 0.5 }));
  const crowd = actors.filter((a) => a.kind === 'person' && !a.hero && !a.story);
  const gathered = () => crowd.some((a) => a.was);
  function gather(yes) {       // fold each of them away, then stand them up somewhere else
    crowd.forEach((a, i) => {
      if (yes === !!a.was) return;
      const u = i / crowd.length * Math.PI * 2, x = COURT[0] + Math.cos(u) * 5.6, z = COURT[1] + Math.sin(u) * 2.2, was = a.was; fold(a, false); a.mode = 'idle'; a.t = 9;
      if (yes) a.was = { pos: [a.pos.x, a.pos.z], area: a.area, route: a.route, act: a.act }; else a.was = null;
      setTimeout(() => { [a.pos.x, a.pos.z] = yes ? [x, z] : was.pos; Object.assign(a, yes ? { area: [x - 0.5, x + 0.5, z - 0.3, z + 0.3], route: null, act: 'play' } : { area: was.area, route: was.route, act: was.act }); a.t = 0.1; }, 1000 + i * 130);
    });
  }
  function festival() {
    env.festival = true; env.rainT = 0; env.windT = Math.min(env.windT, 0.3); hourTo = 20.4; party = 0.001; lights.visible = true; sail.forEach((s, i) => { s.t = -1.5 - i * 0.35; });
    gather(true); cam.ride(null); orbit = true; hero.unseen = false; Object.assign(cam.want, { x: COURT[0], z: COURT[1], y: 5.5, dist: 44, pitch: 22, yaw: Math.round(cam.want.yaw / 360) * 360 }); $('goal').textContent = wasGoal = 'Vui hội cùng cả làng!'; document.body.classList.add('party');
    setTimeout(() => { if (on && party) book.stamp('q-fete'); if (on && party) speak([['Cụ đồ', 'Cả làng ra đông đủ rồi! Nhờ có Bờm mà hội năm nay vui quá. Nắm xôi này cụ phần cháu đây.'], ['Hết', 'Phú ông xin đổi nắm xôi… Bờm cười!']], () => stop(), true); }, 12000);
  }

  // ---- speaking ---------------------------------------------------------------------------------------------------------------------
  let after = null, li = 0, replay = false;
  function speak(list, then, last = false) { lines = list; li = -1; after = then; replay = last; halt(); keys.clear(); document.body.classList.add('talking'); $('talk').hidden = false; turnPage(); }
  function turnPage() {
    if (++li >= lines.length) { const f = after; lines = null; $('talk').hidden = true; document.body.classList.remove('talking'); f?.(); return; }
    const [who, text] = lines[li], end = li === lines.length - 1; $('who').textContent = who; $('line').textContent = text;
    $('next').textContent = !end ? 'Tiếp' : replay ? 'Dạo chơi trong làng' : step < 0 ? 'Bắt đầu' : who === 'Bờm' ? 'Đi thôi' : 'Vâng ạ'; $('again').hidden = !(end && replay); $('next').focus({ preventScroll: true });
    const a = who === 'Bờm' ? hero : named(who); if (a) { a.wave = 1; a.jump = 1; }
  }
  $('next').onclick = turnPage; $('again').onclick = () => { $('talk').hidden = true; document.body.classList.remove('talking'); lines = null; (night ? hunt : plan === dojo.steps ? train : start)(); };

  // ---- beginning and ending ------------------------------------------------------------------------------------------------------------
  const views = [...document.querySelectorAll('[data-view]')], eyes = views.find((b) => b.dataset.view === 'eyes');
  const look = (v) => { if (orbit) return; cam.ride(hero, v); for (const b of views) b.setAttribute('aria-pressed', b.dataset.view === v); };
  for (const b of views) b.onclick = () => look(b.dataset.view);
  function clear() { halt(); keys.clear(); if (gathered()) gather(false); env.festival = false; lights.visible = orbit = false; party = 0; document.body.classList.remove('party'); hourTo = null; $('act').hidden = $('mark').hidden = true; hero.unseen = false; hero.afloat = false; led = null; for (const a of chicks) a.drive = null; night = null; plan = STEPS; for (const a of [cuoi, babi]) { a.drive = null; a.mode = 'idle'; fold(a, false); } hero.unseen = false; dojo.reset(); document.body.classList.remove('hunted', 'caught'); for (const q of cards) { if (q.worn) wear(q, false); q.hold = 0; q.thin = false; q.t = null; } switches(); enter(-1); }
  function start() {
    rooms.leave(); clear(); on = true; clock(false); document.body.classList.add('quest'); hero = bom; eyes.textContent = 'Mắt Bờm';
    [hero.pos.x, hero.pos.z] = START; if (hero.hidden) fold(hero, true); hero.drive = drive; trail = []; chicks.forEach((_, i) => brood(i));
    cam.want.yaw = Math.round(cam.want.yaw / 360) * 360; look('back'); hourTo = 7.2;
    speak([['Đêm hội làng', 'Bạn là Bờm. Bấm xuống đất hay vào ai đó để Bờm đi tới, hoặc dùng các phím mũi tên. Cứ đi theo dấu chấm than vàng nhé!'], ['Đêm hội làng', 'Muốn đổi góc nhìn thì bấm Trên cao, Theo sau hoặc Mắt Bờm. Kéo tranh để quay đầu nhìn quanh.']], () => enter(0));
  }
  function train() {
    rooms.leave(); clear(); dojo.begin(); on = true; clock(false); document.body.classList.add('quest'); hero = bom; eyes.textContent = 'Mắt Bờm'; plan = dojo.steps;
    [hero.pos.x, hero.pos.z] = [78, -42.6]; if (hero.hidden) fold(hero, true); hero.drive = drive; trail = []; env.rainT = 0;
    cam.want.yaw = Math.round(cam.want.yaw / 360) * 360; look('back'); if (env.hour > 12 || env.hour < 5) env.hour = 5.6; hourTo = 6.4;
    speak([['Một ngày ở võ đường', 'Gà vừa gáy sáng. Bờm xin mẹ lên võ đường sau chùa lớn học võ, chỉ một ngày thôi mà bao nhiêu là việc!'], ['Một ngày ở võ đường', 'Bấm xuống đất hay vào ai đó để Bờm đi tới, hoặc dùng các phím mũi tên. Cứ theo dấu chấm than vàng nhé!']], () => enter(0));
  }
  /** Just walk about as `who`, with nothing to do (online.js); bye() when the player has had enough. */
  function visit(who, at, bye) {
    rooms.leave(); clear(); on = true; document.body.classList.add('quest'); plan = []; hero = who; left = bye; eyes.textContent = 'Mắt bạn';
    [hero.pos.x, hero.pos.z] = at; fold(hero, true); hero.drive = drive; trail = []; cam.want.yaw = Math.round(cam.want.yaw / 360) * 360; look('back');
  }
  function stop() { const wet = plan === dojo.steps; if (wet) env.rainT = 0; rooms.leave(); clear(); on = false; hero = bom; eyes.textContent = 'Mắt Bờm'; hero.drive = null; hero.mode = 'idle'; hero.t = 1; hero.area = home.area; [hero.pos.x, hero.pos.z] = START; cam.ride(null); cam.home(); clock(true); document.body.classList.remove('quest'); const bye = left; left = null; bye?.(); }
  buildPace(); $('play').onclick = start; $('dojo').onclick = train; $('hunt').onclick = hunt; $('quit').onclick = stop; $('act').onclick = beat;
  addEventListener('keydown', (e) => {
    if (!on || lines || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('[role=slider]')) return;
    if (e.code === 'Space' && !$('act').hidden) { if (!e.repeat) beat(); e.preventDefault(); } else if (/^Digit[123]$/.test(e.code)) look(['top', 'back', 'eyes'][e.code[5] - 1]);
    else if (KEY[e.code] && !(e.code === 'Space' && e.target.closest?.('button, input, select, summary, a'))) { keys.add(KEY[e.code]); e.preventDefault(); }
  });
  addEventListener('click', (e) => { const b = e.target.closest?.('#quest button, #cam button, #plate button, #chat button'); if (on && e.detail && b === document.activeElement) b.blur(); });   // pressed with the mouse: or Space and Enter would press it again

  addEventListener('keyup', (e) => keys.delete(KEY[e.code])); addEventListener('blur', () => keys.clear());

  // ---- every frame --------------------------------------------------------------------------------------------------------------------
  const REACH = { banyan: [5, 12], bamboo: [2.2, 7.5], grove: [2.4, 10], gao: [5, 18], banana: [1.6, 4.4], tree: [2.6, 6.5], kapok: [3.6, 11] }, _v = new THREE.Vector3(); let tidy = 0, wasGoal = '';
  const cards = H.hinges.filter((h) => !h.fixed && !h.big && h !== V.rainbow && !actors.some((a) => a.h === h)).map((h) => ({ h, R: REACH[V.trees.find((t) => t.h === h)?.kind], r: Math.max(0.6, ...V.obstacles.filter((o) => o[0] === h.x && o[1] === h.z).map((o) => o[2])), hold: 0, thin: false, worn: false, t: null }));
  // what is in the way blinks, then stays as a faint ghost of itself: it can be seen through, and still not walked through
  const ghosts = new Map(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ghost = (m) => { if (!ghosts.has(m)) { const c = cloneMaterial(m); c.transparent = true; c.opacity = 0.32; c.alphaTest *= 0.32; c.depthWrite = false; ghosts.set(m, c); } return ghosts.get(m); };
  const wear = (q, thin) => { q.worn = thin; q.h.group.traverse((m) => { if (!m.isMesh) return; const own = m.userData.whole ??= m.material; m.material = !thin ? own : own.length ? own.map(ghost) : ghost(own); }); };
  const blink = (dt) => { for (const q of cards) if (q.t !== null) { q.t -= dt; const now = q.t > 0.1 && q.t < 0.2 ? !q.thin : q.thin; if (now !== q.worn) wear(q, now); if (q.t <= 0) q.t = null; } };   // away, back, away
  function unveil() {            // a tree between you and the hero, anything right against the lens, and, close behind the hero, whatever he runs up against
    const c = H.camera.position, hx = hero.pos.x, hz = hero.pos.z, dx = c.x - hx, dz = c.z - hz, d = Math.hypot(dx, dz) || 1;
    for (const q of cards) {
      const { h, R } = q;
      const s = ((h.x - hx) * dx + (h.z - hz) * dz) / d, side = Math.abs((h.x - hx) * dz - (h.z - hz) * dx) / d;
      const block = !orbit && ((!cam.high && Math.hypot(h.x - hx, h.z - hz) < q.r + 0.9) || (!cam.eyes && s > 0.4 && s < d + 2 && ((R && side < R[0] && 1 + (c.y - 1) * s / d < R[1]) || (!cam.high && s > d - 6 && side < 1.6))));
      q.hold = block ? 0.8 : Math.max(0, q.hold - 0.2); if (q.hold > 0.01 !== q.thin) { q.thin = !q.thin; q.t = calm ? 0 : 0.3; }   // held a moment, so that nothing flickers at the edge of the way
    }
  }
  function pin() {               // the mark over where to go: at the edge of the frame when that is out of sight
    const s = plan[step], p = !lines && !rooms.on && s && (s.who ? over(s.who) : s.where?.()), m = $('mark'); m.hidden = !p; if (!p) return;
    const w = innerWidth, h = innerHeight; _v.set(p[0], p[1] + 0.5, p[2]).applyMatrix4(H.camera.matrixWorldInverse); const behind = _v.z > -0.3; _v.applyMatrix4(H.camera.projectionMatrix);
    let x = (_v.x + 1) / 2 * w, y = (1 - _v.y) / 2 * h; if (behind) { x = w - x; y = h * 3; }
    const bx = Math.min(w - 70, Math.max(70, x)), by = Math.min(h - 150, Math.max(120, y)), out = Math.hypot(x - bx, y - by) > 2;
    m.style.transform = `translate(${bx}px,${by}px) translate(-50%,-100%) translateY(${Math.sin(performance.now() / 260) * 5}px)`;
    m.querySelector('.pin').style.transform = `rotate(${out ? Math.atan2(y - by, x - bx) * 180 / Math.PI - 90 : 0}deg)`; m.lastChild.textContent = `${Math.round(Math.hypot(p[0] - hero.pos.x, p[2] - hero.pos.z) * 1.4)} bước`;
  }
  function tick(dt) {
    if (!on || env.folded) return;
    if (hourTo !== null) { const gap = hourTo - env.hour; env.hour = damp(env.hour, hourTo, 0.9, dt); if (Math.abs(gap) < 0.03) hourTo = null; }
    dojo.step(dt); const s = plan[step];
    if (night?.dawn && night.over) { env.hour += dt * 1.3; if (env.hour >= 24) env.hour -= 24; if (env.hour >= 5.8 && env.hour < 12) dawn(); }
    if (s && !lines) {
      if (s.who && !dojo.busy && far(s.who) < 2.6) { const a = s.who, dx = a.pos.x - hero.pos.x, dz = a.pos.z - hero.pos.z; hero.head = [dx, dz]; a.head = [-dx, -dz]; a.mode = 'idle'; book.meet(a); speak(s.talk, next);
        // seen side on, the two of them, or face to face
        if (!cam.high) { const to = ((Math.atan2(-dx, -dz) * 180 / Math.PI - cam.want.yaw) % 360 + 540) % 360 - 180; cam.want.yaw += cam.eyes ? to : [to - 60, to + 60].sort((p, q) => cam.roomAt(cam.want.yaw + q) - cam.roomAt(cam.want.yaw + p) || Math.abs(p) - Math.abs(q))[0]; } }
      else s.tick?.(dt);
      const g = night?.over ? $('goal').textContent : plan[step]?.goal() ?? ''; if (g !== wasGoal) $('goal').textContent = wasGoal = g;
    }
    if (orbit) cam.want.yaw += Math.cos(party * 0.22) * 4 * dt;      // to and fro before the court
    if (party) {
      party += dt; if (Math.floor(party / 1.6) !== Math.floor((party - dt) / 1.6)) sky.leaves(COURT[0] + (Math.random() - 0.5) * 9, 7, COURT[1], { count: 26, colors: [C.red, C.gold, C.pink, C.indigo] });
      sail.forEach((q, i) => { q.t += dt; if (q.t > 26) q.t = 0; const u = Math.max(0, q.t), k = Math.min(1, u * 1.5) * Math.min(1, (26 - u) / 2); _o.position.set(q.x + Math.sin(u * 0.6 + i) * 0.7 + u * 0.12, 1.5 + u * q.v, q.z + Math.cos(u * 0.5 + i) * 0.4); _o.rotation.set(0, i, Math.sin(u + i) * 0.1); _o.scale.setScalar(q.t > 0 ? k : 0); _o.updateMatrix(); lights.setMatrixAt(i, _o.matrix); }); lights.instanceMatrix.needsUpdate = true;
    }
    if ((tidy -= dt) <= 0) { tidy = 0.2; unveil(); } blink(dt);
    if (night && scans() && (sweep -= dt) <= 0) { sweep = 0.1; radar(hero, babi, safeAt(), H.cam.yaw, night.seen > 0); }
    pin();
  }
  /** Through a door: the hero is somewhere else all at once, and any chicks behind come along. */
  function moved(x, z) { halt(); [hero.pos.x, hero.pos.z] = [x, z]; trail = []; for (const a of chicks) if (a.mine >= 0) [a.pos.x, a.pos.z] = [x, z]; }
  return { step: tick, command, go, moved, start, stop, visit, free, route, along, bound, follow: (a) => { led = a; halt(); }, get led() { return led; }, get hops() { return hops; }, get pace() { return quick(); }, get steering() { return keys.size > 0; }, get on() { return on; }, get at() { return step; }, get target() { const s = plan[step]; return s && (s.who ? over(s.who) : s.where?.()); }, set river(v) { river = v; }, rhythm: dojo.rhythm, get talking() { return !!lines; }, get hero() { return hero; }, get night() { return night; }, hunt, spot, train, dojo };
}
