// Tornadoes over the city, for the free view only (not the role play); it shares the paper pieces of disaster.js (`kit`).
// Touch the town (or "Thả lốc xoáy") and a dark paper cloud gathers over the spot, a funnel of torn paper strips reaches down
// out of it and walks the streets. What it passes is torn up: stalls, trees and signs fold and their scraps are sucked up the
// funnel, roofs tear, cars and people are lifted, carried round and round, and flung out to fall somewhere else. On the lake it
// throws up spray. After a while (or "Tan lốc") the funnel draws back into the cloud; the picture tidies itself later.
import * as THREE from 'three';
import { LAKE, onWater } from './map.js';
import { cry } from './cries.js';

const $ = (id) => document.getElementById(id), rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], PI = Math.PI;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const TOP = 30, LIFE = 40, SPEED = 4.2, MAX = 3, G = 20, LAYERS = 26, ARCS = 3, SKIRT = 7, PUFFS = 34;   // funnel height, seconds on the ground, its walk, how many at once
const PAGE = { x0: -62, x1: 62, z0: -60, z1: 54 };
const STRIP = ['#d9d1c1', '#c6bdab', '#b3aa97', '#a19885', '#8d8676', '#e8e1d2'], SOIL = ['#a8916f', '#9a8466', '#b9a27e', '#86735a'], SPRAY = ['#e6f0ee', '#cfe0de', '#f4f8f4', '#b8d0d0'];
const CLOUD = ['#47443f', '#55514b', '#625d56', '#3c3935', '#6f6961'], DUST = ['#bfae92', '#a89a84', '#c9b9a0', '#97897a'];
const FLY = ['Á á á á!', 'Cứu tôi với!', 'Tôi bay rồi!', 'Thả tôi xuống!', 'Tôi thấy nhà mình từ trên này!', 'Hạ cánh ở đâu đây?!', 'Bay như diều luôn!'], DIZZY = ['Chóng mặt quá...', 'Tôi còn sống!', 'Ối, đau lưng!', 'Đây là đâu thế?', 'Lần sau tôi đi xe buýt!', 'Ai thấy dép tôi không?'];

export function buildTornado(H, V, env, cast, traffic, ctx, kit) {
  const _o = new THREE.Object3D();
  let on = false, weather = null, lifted = 0, carried = 0;
  const twisters = [], people = [], cars = [];

  // ---- the paper: strips of the funnel (open bands of a cylinder), torn discs of the cloud --------------------------------------------
  const inst = (geo, mat, n, shadow) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = shadow; m.count = 0; for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color('#fff')); H.scene.add(m); return m; };
  const strips = inst(new THREE.CylinderGeometry(1.06, 0.94, 1, 12, 1, true, 0, 2.3), new THREE.MeshLambertMaterial({ map: H.paper.map, side: THREE.DoubleSide }), (MAX + 2) * (LAYERS * ARCS + SKIRT), true);
  const torn = new THREE.Shape(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * PI * 2, q = 0.5 * (0.84 + 0.16 * Math.sin(i * 2.7)); return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); }));
  const cloud = inst(new THREE.ShapeGeometry(torn), new THREE.MeshLambertMaterial({ map: H.paper.map, side: THREE.DoubleSide }), (MAX + 2) * PUFFS, false);

  /** The funnel at height y: where its middle is and how wide it is (k: how grown it is, 0..1). */
  const core = (T, y) => { const u = clamp(y / TOP, 0, 1), b = Math.pow(u, 1.4), w = Math.sin(T.age * 1.3 + u * 4) * 0.9 * u * (1 - u) * 4; return [lerp(T.x, T.hx, b) + w * Math.cos(T.ph), lerp(T.z, T.hz, b) + w * Math.sin(T.ph)]; };
  const width = (T, y) => lerp(1.1, 9.5, Math.pow(clamp(y / TOP, 0, 1), 1.9)) * (0.4 + 0.6 * T.k);

  function drop(x, z, glide = true) {
    x = clamp(x, PAGE.x0, PAGE.x1); z = clamp(z, PAGE.z0, PAGE.z1);
    if (twisters.filter((T) => T.state !== 'up').length >= MAX) twisters.find((T) => T.state !== 'up').state = 'up';   // the oldest draws back up
    while (twisters.length >= MAX + 2) twisters.shift().gone = true;   // room in the strips for MAX + 2 at most
    const T = { x, z, hx: x + rand(-3, 3), hz: z + rand(-3, 3), tx: x, tz: z, vx: 0, vz: 0, age: 0, life: LIFE, state: 'form', k: 0, rope: 0, sky: 0, ph: rand(0, 6), next: rand(3, 5), roar: 0, rip: 0, scare: 0,
      arcs: [], puffs: [] };
    for (let l = 0; l < LAYERS; l++) for (let j = 0; j < ARCS; j++) { const u = (l + 0.5) / LAYERS; T.arcs.push({ u, a: rand(0, PI * 2), w: (5.2 - 3 * u) * rand(0.85, 1.15), r: rand(0.9, 1.12), c: u < 0.22 ? pick(SOIL) : pick(STRIP) }); }
    for (let j = 0; j < SKIRT; j++) T.arcs.push({ skirt: true, u: rand(0.005, 0.05), a: rand(0, PI * 2), w: rand(3.5, 5), r: rand(2.2, 3.4), c: pick(SOIL) });
    for (let j = 0; j < PUFFS; j++) { const R = Math.sqrt(Math.random()) * 15; T.puffs.push({ R, a: rand(0, PI * 2), y: TOP - 0.5 + R * 0.12 + rand(0, 1.6), s: rand(4, 8) * (0.7 + R / 30), c: pick(CLOUD), w: 0.5 - R * 0.02 }); }
    twisters.push(T); paint();
    if (glide && !ctx.cam.following) Object.assign(ctx.cam.want, { x, z: Math.max(-20, z), dist: Math.max(ctx.cam.want.dist, 70) });
    ctx.sound.play('thunder', { at: [x, z], k: 0.6, reach: 140 }); env.alarm = Math.max(env.alarm || 0, 6); storm(true);
  }
  function paint() {   // the colours of every strip and puff, in the order step() draws them
    let i = 0, n = 0; for (const T of twisters) { for (const a of T.arcs) strips.setColorAt(i++, new THREE.Color(a.c)); for (const p of T.puffs) cloud.setColorAt(n++, new THREE.Color(p.c)); }
    strips.instanceColor.needsUpdate = cloud.instanceColor.needsUpdate = true;
  }
  function storm(yes) {
    if (yes && !weather) { weather = { rainT: env.rainT, windT: env.windT }; env.rainT = Math.max(env.rainT, 0.4); env.windT = 1; }
    else if (!yes && weather) { env.rainT = weather.rainT; env.windT = weather.windT; weather = null; }
  }

  // ---- what it takes up --------------------------------------------------------------------------------------------------------------------
  const away = (a, x, z) => { const dx = a.pos.x - x, dz = a.pos.z - z, d = Math.hypot(dx, dz) || 1, f = rand(14, 22); return [clamp(a.pos.x + dx / d * f, -60, 60), clamp(a.pos.z + dz / d * f, -60, 54)]; };
  const free = (a) => !a.twist && !a.roof && !a.riding && !a.blow && !a.maroon;
  function grab(a, T) {
    a.twist = { T, a: Math.atan2(a.pos.z - T.z, a.pos.x - T.x), r: Math.hypot(a.pos.x - T.x, a.pos.z - T.z), y: a.hop, t: 0, up: rand(7, 19), hold: rand(3.5, 6.5), spin: rand(5, 9) * (Math.random() < 0.5 ? -1 : 1), side: Math.random() < 0.5 ? -1 : 1 };
    a.keep = true; a.mode = 'idle'; a.t = 99; a.panic = 0; people.push(a); lifted++; if (Math.random() < 0.6) kit.say(a, pick(FLY));
  }
  function lift(v, T) {
    v.wreck = { twist: true, done: true, T, a: Math.atan2(v.pos.z - T.z, v.pos.x - T.x), r: Math.hypot(v.pos.x - T.x, v.pos.z - T.z), y: v.pos.y, t: 0, up: rand(4, 13), hold: rand(3, 6), wx: rand(-4, 4), wz: rand(-4, 4), yaw: v.h.group.rotation.y };
    v.h.group.rotation.order = 'YXZ'; v.v = 0; kit.wrecks.push(v); cars.push(v); carried++; ctx.sound.play('thud', { at: [v.pos.x, v.pos.z], k: 0.3 });
  }
  /** Round and up the funnel, then flung out: the same for a person (o.twist) and a car (o.wreck). */
  function carry(w, dt) {
    const T = w.T; w.t += dt;
    if (!w.fly) {
      const [cx, cz] = core(T, w.y), R = width(T, w.y) * 1.15; w.r += (R - w.r) * Math.min(1, dt * 2); w.a += (12 / Math.max(1.2, w.r)) * dt; w.y += (w.up - w.y) * dt * 0.7;
      w.x = cx + Math.cos(w.a) * w.r; w.z = cz + Math.sin(w.a) * w.r;
      if (w.t > w.hold || T.state === 'up' || T.gone) { const s = 12 * 0.8; w.fly = { vx: -Math.sin(w.a) * s + Math.cos(w.a) * 4, vz: Math.cos(w.a) * s + Math.sin(w.a) * 4, vy: rand(2, 5) }; }
    } else { const f = w.fly; f.vy -= G * 0.55 * dt; f.vx *= 1 - 0.4 * dt; f.vz *= 1 - 0.4 * dt; w.x = clamp(w.x + f.vx * dt, PAGE.x0, PAGE.x1); w.z = clamp(w.z + f.vz * dt, PAGE.z0, PAGE.z1); w.y = Math.max(0, w.y + f.vy * dt);
      const dx = w.x - LAKE.x, dz = w.z - LAKE.z, m = Math.hypot(dx / LAKE.rx, dz / LAKE.rz) || 1, k = Math.min(1, dt * 4);   // carried to the shore as it comes down: nobody drops into the lake
      if (w.y < 6 && m < 1.15) { w.x = lerp(w.x, LAKE.x + dx / m * 1.15, k); w.z = lerp(w.z, LAKE.z + dz / m * 1.15, k); } }
    return w.fly && w.y <= 0;
  }
  function folk(dt) {
    for (const a of [...people]) { const w = a.twist, c = a.P.card;
      if (w.down === undefined) {
        const landed = carry(w, dt); a.pos.x = w.x; a.pos.z = w.z; a.hop = w.y; c.rotation.z = w.t * w.spin * (w.fly ? 0.5 : 1); const f = Math.cos(w.t * 7); c.scale.x = Math.sign(f || 1) * Math.max(0.2, Math.abs(f));
        if (landed) { w.down = 0; ctx.sound.play('thud', { at: [w.x, w.z], k: 0.25 }); for (let i = 0; i < 5; i++) kit.puffs.add({ x: w.x, y: 0.3, z: w.z, vx: rand(-2, 2), vy: rand(0.2, 0.8), vz: rand(-2, 2), s0: 0.6, s1: rand(1.6, 2.4), life: rand(1.5, 2.5) }, pick(DUST)); }
      } else { w.down += dt; a.hop = 0; c.rotation.z = w.side * PI / 2 * clamp((2.6 - w.down) / 0.4, 0, 1);
        if (w.down > 2.6) { people.splice(people.indexOf(a), 1); a.twist = null; a.keep = false; a.panic = 6; kit.say(a, pick(DIZZY)); const T = w.T; cast.target(a, ...away(a, T.x, T.z), 'flee'); } }
    }
  }
  function wheels(dt) {
    for (const v of [...cars]) { const w = v.wreck; if (!w?.twist) { cars.splice(cars.indexOf(v), 1); continue; }   // mended meanwhile
      const landed = carry(w, dt); v.pos.x = w.x; v.pos.z = w.z;
      if (!landed) { v.pos.y = w.y; v.h.group.rotation.x += w.wx * dt; v.h.group.rotation.z += w.wz * dt; v.h.group.rotation.y += 2 * dt; continue; }
      const roll = v.box ? pick([PI / 2, -PI / 2, PI, PI]) : pick([PI / 2, -PI / 2]), tall = v.box ? Math.max(...v.K.top.map((q) => q[1])) : 0;
      v.h.group.rotation.x = roll; v.h.group.rotation.z = 0; v.pos.y = (roll === PI ? tall : v.box ? v.w / 2 : 0.06) + 0.04; w.twist = false; cars.splice(cars.indexOf(v), 1);
      ctx.sound.play('thud', { at: [w.x, w.z], k: 0.45 }); kit.emitters.push({ x: w.x, z: w.z, y: 0.6, r: 0.6, smoke: 1.5, fire: Math.random() < 0.3 ? 3 : 0, acc: 0, facc: 0 });
      for (let i = 0; i < 8; i++) kit.puffs.add({ x: w.x, y: 0.4, z: w.z, vx: rand(-3, 3), vy: rand(0.2, 1), vz: rand(-3, 3), s0: 1, s1: rand(2.5, 3.5), life: rand(2, 3) }, pick(DUST));
    }
  }
  /** Tear up what stands in its way, a few times a second. */
  function rip(T) {
    const r0 = width(T, 0) + 1.6, n0 = kit.emitters.length;
    for (const h of kit.hinges()) { if (h.broken) continue; const p = h.group.position, d = Math.hypot(p.x - T.x, p.z - T.z), tree = V.trees.some((q) => q.h === h);
      if (d < r0 + (tree ? 1.6 : 0.6)) { const ux = (p.x - T.x) / (d || 1), uz = (p.z - T.z) / (d || 1); kit.topple(h, p.x, p.z, -uz, ux, tree ? 4 : 2.5, 1, 4, false); if (tree) ctx.sky.leaves(p.x, 3, p.z, { count: 26 }); }
      else if (d < r0 + 7) { h.spring.v += 0.5; h.spring.atRest = false; } }
    for (const t of V.towers) { if (t.h.broken || t.h.hold) continue; const d = Math.hypot(t.x - T.x, t.z - T.z);
      if (d - t.r * 0.6 < r0 + 0.5) kit.topple(t.h, t.x, t.z, -(t.z - T.z) / (d || 1), (t.x - T.x) / (d || 1), t.top, t.r, 5, false);
      else if (d < t.r + 9) { t.h.spring.v += 0.4; t.h.spring.atRest = false; } }
    kit.emitters.length = n0;   // torn down, not burning: no smoke rising from the ruins
    for (const v of traffic.fleet) if (!v.wreck && !v.gone && v.h.group.visible && Math.hypot(v.pos.x - T.x, v.pos.z - T.z) < r0 + 1.2) lift(v, T);
    for (const a of kit.walkers()) if (free(a) && Math.hypot(a.pos.x - T.x, a.pos.z - T.z) < r0 + 0.8) grab(a, T);
  }
  function scare(T) {
    let n = 0; for (const a of kit.walkers()) { if (!free(a) || a.panic > 0) continue; const d = Math.hypot(a.pos.x - T.x, a.pos.z - T.z); if (d > 28) continue; a.panic = 8; a.jump = 1; cast.target(a, ...away(a, T.x, T.z), 'flee'); if (n++ < 2) kit.say(a, cry(a, 'twist')); }
  }
  /** The wind of the funnel on every loose scrap and block near it (meteor scraps too): round, in and up, and out at the top. */
  function suck(T, dt) {
    const pull = T.k * (T.state === 'on' ? 1 : 0.5);
    for (const q of [kit.shards, kit.blocks]) { const heavy = q === kit.blocks;
      for (const p of q.P) { if (!p || p.gone || p.float || p.fade !== undefined) continue; const [cx, cz] = core(T, p.y), dx = p.x - cx, dz = p.z - cz, r = Math.hypot(dx, dz) || 0.01, R = width(T, p.y);
        if (r > R + 8) continue;
        if (p.still) { if (r < R + 2.5 && Math.random() < dt * 4) { p.still = false; p.vy = rand(3, 7); p.vx ??= 0; p.vz ??= 0; p.fl ??= rand(1, 3); p.wx ??= rand(-6, 6); p.wy ??= rand(-4, 4); p.wz ??= rand(-6, 6); } else continue; }
        p.tw = (p.tw || 0) + dt; p.tl ??= rand(4, 9); const tx = -dz / r, tz = dx / r, ix = -dx / r, iz = -dz / r, hold = p.tw < p.tl && p.y < TOP * 0.85;
        const vt = (16 * (r < R ? r / R : R / r) + 3) * pull, inw = hold ? (r > R * 0.85 ? 7 : -3) : -9, k = Math.min(1, dt * 4);
        p.vx += (tx * vt + ix * inw + T.vx - p.vx) * k; p.vz += (tz * vt + iz * inw + T.vz - p.vz) * k;
        if (hold) p.vy += (heavy ? 27 : 15) * pull * dt * (r < R * 1.4 ? 1 : 0.4);
        if (!heavy && p.vy > 9) p.vy = 9; }
    }
  }

  // ---- every frame ------------------------------------------------------------------------------------------------------------------------
  function step(dt, t) {
    if (on && ctx.quest.on) setOn(false);
    let si = 0, ci = 0;
    for (const T of [...twisters]) {
      T.age += dt;
      if (T.state === 'form') { T.sky = Math.min(1, T.sky + dt / 1.2); if (T.sky >= 1) { T.rope = Math.min(1, T.rope + dt / 2); T.k = T.rope; } if (T.rope >= 1) { T.state = 'on'; ctx.sound.play('boom', { at: [T.x, T.z], k: 0.35 }); scare(T); for (let i = 0; i < 30; i++) { const a = rand(0, PI * 2), v = rand(4, 9); kit.puffs.add({ x: T.x, y: 0.4, z: T.z, vx: Math.cos(a) * v, vy: rand(0.2, 1), vz: Math.sin(a) * v, s0: 1.4, s1: rand(3.5, 5.5), life: rand(2.5, 4) }, pick(DUST)); } } }
      else if (T.state === 'on') { if ((T.life -= dt) <= 0) T.state = 'up'; }
      else { T.rope = Math.max(0, T.rope - dt / 2.4); T.k = Math.min(T.k, 0.3 + T.rope * 0.7); if (T.rope <= 0) T.sky = Math.max(0, T.sky - dt / 1.5); if (T.rope <= 0 && T.sky <= 0) { T.gone = true; twisters.splice(twisters.indexOf(T), 1); paint(); continue; } }
      // its walk: towards the people nearby, or somewhere else, never off the page
      if (T.state === 'on') {
        if ((T.next -= dt) <= 0) { T.next = rand(5, 9); const near = kit.walkers().filter((a) => free(a) && Math.hypot(a.pos.x - T.x, a.pos.z - T.z) < 34), a = near.length && Math.random() < 0.6 ? pick(near) : null; [T.tx, T.tz] = a ? [a.pos.x, a.pos.z] : [T.x + rand(-26, 26), T.z + rand(-22, 22)]; T.tx = clamp(T.tx, PAGE.x0, PAGE.x1); T.tz = clamp(T.tz, PAGE.z0, PAGE.z1); }
        const dx = T.tx - T.x, dz = T.tz - T.z, d = Math.hypot(dx, dz), s = d > 1 ? SPEED : 0; T.vx += ((d ? dx / d : 0) * s + Math.sin(T.age * 0.7) * 1.2 - T.vx) * Math.min(1, dt); T.vz += ((d ? dz / d : 0) * s + Math.cos(T.age * 0.6) * 1.2 - T.vz) * Math.min(1, dt);
        T.x = clamp(T.x + T.vx * dt, PAGE.x0, PAGE.x1); T.z = clamp(T.z + T.vz * dt, PAGE.z0, PAGE.z1);
        const r1 = width(T, 0) + 1.6; for (const a of kit.walkers()) { if (!free(a)) continue; const dx = T.x - a.pos.x, dz = T.z - a.pos.z, d = Math.hypot(dx, dz) || 1; if (d < r1 + 7) { const k = Math.min(d - r1 * 0.5, (1 - (d - r1) / 7) * 5 * dt); a.pos.x += dx / d * k; a.pos.z += dz / d * k; } }   // the wind drags whoever is near towards it
        if ((T.rip -= dt) <= 0) { T.rip = 0.12; rip(T); } if ((T.scare -= dt) <= 0) { T.scare = 1.5; scare(T); }
        // dust (or spray, on the lake) whirled up at its foot, and scraps of the ground for the wind to carry
        const wet = onWater(T.x, T.z, 1), r0 = width(T, 0);
        for (let n = dt * 22; n > Math.random(); n--) { const a = rand(0, PI * 2), r = r0 * rand(1, 2.6), v = rand(5, 9); kit.puffs.add({ x: T.x + Math.cos(a) * r, y: rand(0.2, 1.4), z: T.z + Math.sin(a) * r, vx: -Math.sin(a) * v + T.vx, vy: rand(0.6, 2.4), vz: Math.cos(a) * v + T.vz, s0: rand(1, 1.6), s1: rand(2.6, 4.2), life: rand(1.4, 2.4) }, pick(wet ? SPRAY : DUST)); }
        for (let n = dt * (wet ? 6 : 26); n > Math.random(); n--) { const a = rand(0, PI * 2), r = r0 * rand(1.5, 3), s = rand(0.3, 0.8); kit.shards.add({ x: T.x + Math.cos(a) * r, y: 0.2, z: T.z + Math.sin(a) * r, vx: 0, vy: rand(2, 5), vz: 0, sx: s, sy: s * rand(0.5, 1), rx: rand(0, 6), ry: rand(0, 6), rz: rand(0, 6), wx: rand(-8, 8), wy: rand(-5, 5), wz: rand(-8, 8), fl: rand(1, 3) }, pick(wet ? SPRAY : [...SOIL, '#7a9a4a', '#5f7f3a', '#e9dfc8'])); }
        for (let n = dt * 14; n > Math.random(); n--) { const y = rand(2, TOP * 0.8), [cx, cz] = core(T, y), a = rand(0, PI * 2), r = width(T, y) * rand(1.05, 1.5), v = 14, s = rand(0.35, 0.9); kit.shards.add({ x: cx + Math.cos(a) * r, y, z: cz + Math.sin(a) * r, vx: -Math.sin(a) * v, vy: rand(0, 3), vz: Math.cos(a) * v, sx: s, sy: s * rand(0.5, 1), rx: rand(0, 6), ry: rand(0, 6), rz: rand(0, 6), wx: rand(-9, 9), wy: rand(-6, 6), wz: rand(-9, 9), fl: rand(1, 3) }, pick(wet ? SPRAY : [...STRIP, ...SOIL, '#7a9a4a', '#c9483e', '#e0aa3c'])); }
        if (wet && Math.random() < dt * 6) ctx.sky.ripple(T.x + rand(-3, 3), T.z + rand(-3, 3), rand(1, 2.5));
        if ((T.roar -= dt) <= 0) { T.roar = 0.9; ctx.sound.play('whoosh', { at: [T.x, T.z], k: 0.4, reach: 100 }); if (Math.random() < 0.5) ctx.sound.play('rustle', { at: [T.x, T.z], k: 0.3, reach: 80 }); }
      }
      // the top of the funnel lags behind its foot, as a real one bends
      const lag = 1 - Math.exp(-dt * 0.8); T.hx += (T.x - T.vx * 2.5 - T.hx) * lag; T.hz += (T.z - T.vz * 2.5 - T.hz) * lag;
      if (T.state !== 'form' && T.rope > 0.4) suck(T, dt);
      // draw it: the strips spin round the bent middle, the lowest first to go when it draws back up
      for (const a of T.arcs) {
        const y = a.u * TOP, show = a.skirt ? T.state === 'on' && T.rope >= 1 : a.u > 1 - T.rope, [cx, cz] = core(T, y), R = (a.skirt ? width(T, 0) : width(T, y)) * a.r * (1 + 0.08 * Math.sin(t * 3 + a.a * 5));
        const [ux, uz] = core(T, y + 1); _o.position.set(cx, y + (a.skirt ? 0.4 : 0), cz); _o.rotation.set(Math.atan(uz - cz), a.a + t * a.w, -Math.atan(ux - cx), 'XZY');
        _o.scale.set(R, show ? (a.skirt ? 1.1 : TOP / LAYERS * 1.7) : 0, R); _o.updateMatrix(); strips.setMatrixAt(si++, _o.matrix);
      }
      for (const p of T.puffs) {
        const [cx, cz] = core(T, TOP), a = p.a + t * p.w * 0.6, s = p.s * T.sky * (1 + 0.05 * Math.sin(t + p.a)); _o.position.set(cx + Math.cos(a) * p.R, p.y + (1 - T.sky) * 4, cz + Math.sin(a) * p.R);
        _o.quaternion.copy(H.camera.quaternion); _o.rotateZ(p.a); _o.scale.set(s, s * 0.7, s); _o.updateMatrix(); cloud.setMatrixAt(ci++, _o.matrix);
      }
    }
    strips.count = si; cloud.count = ci; strips.instanceMatrix.needsUpdate = cloud.instanceMatrix.needsUpdate = true;
    folk(dt); wheels(dt);
    const busy = twisters.length || people.length || cars.length; if (busy) { kit.hurt(); env.alarm = Math.max(env.alarm || 0, 1); } else storm(false);
    if (on) { const live = twisters.filter((T) => T.state !== 'up').length, note = live ? `${live} cơn lốc đang quét qua phố · Đã cuốn bay ${lifted} người, ${carried} xe` : kit.damage ? `Phố tự dọn dẹp sau ${Math.ceil(Math.max(0, kit.mendLeft))} giây` : 'Chạm vào phố để thả lốc xoáy xuống';
      if ($('twistnote').textContent !== note) $('twistnote').textContent = note; }
  }

  // ---- the buttons ------------------------------------------------------------------------------------------------------------------------------
  function calm() { for (const T of twisters) if (T.state !== 'up') T.state = 'up'; }
  function setOn(yes) { on = yes; document.body.classList.toggle('twist', yes); $('twistkit').hidden = !yes; $('twist').setAttribute('aria-pressed', yes); $('twist').textContent = yes ? 'Xong, cất lốc xoáy' : 'Lốc xoáy'; if (!yes) calm(); else { lifted = 0; carried = 0; } }
  $('twist').onclick = () => setOn(!on);
  $('twister').onclick = () => { const c = ctx.cam.now; drop(c.x + rand(-10, 10), c.z + rand(-8, 8)); };
  $('calm').onclick = calm;
  kit.onMend.push(() => { for (const a of people) { a.twist = null; a.keep = false; a.hop = 0; a.t = 1; } people.length = 0; cars.length = 0; });
  /** A touch on the town while the panel is open brings a tornado down there. */
  function tap(o) {
    if (!on || !o) return false; const at = o.ground || o.water || o.bridge || (o.at && [o.at[0], o.at[2]]) || (o.actor && [o.actor.pos.x, o.actor.pos.z]) || (o.car && [o.car.pos.x, o.car.pos.z]) || (o.place && [o.place.mid[0], o.place.mid[2]]);
    if (!at) return false; drop(at[0], at[1]); return true;
  }
  return { step, tap, drop, calm, setOn, twisters, people, cars, get on() { return on; }, get lifted() { return lifted; }, get carried() { return carried; } };
}
