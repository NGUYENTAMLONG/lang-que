// Storm and flood over the city, for the free view only (not the role play); it shares the paper pieces of disaster.js (`kit`).
// "Gọi bão" brings rain, wind and lightning, and the water spills out of the lake over the streets, then rises (or drag "Mực nước").
// People run indoors; three are caught on low roofs and call for help: touch their pin and a rescue boat comes up the avenue.
// Cars float off, stalls are swept away, scraps drift; touch the town (or "Gọi sét") to bring lightning down where you like.
// "Rút nước" lets it run back into the lake: mud and puddles stay until the picture tidies itself.
import * as THREE from 'three';
import { LAKE, EW, NS } from './map.js';
import { cry } from './cries.js';

const $ = (id) => document.getElementById(id), rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], PI = Math.PI;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const PAGE = { x0: -71, x1: 71, z0: -73, z1: 65 }, RISE = 0.035, DRAIN = 0.07, MEND = 30, DEEP = 2.5;   // DEEP: the water at the top of the gauge (people are 2.8)
const HELP = ['Cứu với!', 'Có ai không?', 'Cứu tôi với!'];
const TRASH = ['#7a9a4a', '#5f7f3a', '#b98a4a', '#e9dfc8', '#c9483e', '#3f6f8a', '#e0aa3c'];

export function buildFlood(H, V, env, cast, traffic, ctx, kit) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, _o = new THREE.Object3D(), _v = new THREE.Vector3();
  let on = false, level = 0, want = 0, storm = false, user = false, saved = 0, called = 0, maxL = 0, weather = null, evac = false, wet = false, boltT = 9, shaped = -1;
  const span = (L) => { const k = ease(0, 0.3, L); return [lerp(15.6, 118, k), lerp(8, 118, k)]; };   // the water spills out of the lake first, then rises
  const depth = (L) => (L > 0.001 ? 0.07 + Math.max(0, (L - 0.22) / 0.78) * DEEP : 0);
  const inside = (x, z, [rx, rz]) => ((x - LAKE.x) / rx) ** 2 + ((z - LAKE.z) / rz) ** 2 < 1;

  // ---- the water: a sheet cut to the shape of the flood (and to the page), a line of foam at its edge, mud when it has gone ----------
  const sheet = (o) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ transparent: true, ...o })); m.visible = false; H.scene.add(m); return m; };
  const water = sheet({ color: '#4f93a2', opacity: 0.8 }), foam = sheet({ color: '#eef4ea', opacity: 0.92, depthWrite: false }), mud = sheet({ color: '#7d6a4c', opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }); water.receiveShadow = true;
  const JAG = Array.from({ length: 80 }, (_, i) => 1 + 0.025 * Math.sin(i * 1.7) + 0.018 * Math.sin(i * 4.3 + 1));
  const rim = ([rx, rz], k) => JAG.map((j, i) => { const a = i / JAG.length * PI * 2; return new THREE.Vector2(clamp(LAKE.x + Math.cos(a) * rx * j * k, PAGE.x0, PAGE.x1), -clamp(LAKE.z + Math.sin(a) * rz * j * k, PAGE.z0, PAGE.z1)); });
  const cut = (m, r, k0, k1) => { m.geometry.dispose(); const s = new THREE.Shape(rim(r, k1)); if (k0) s.holes.push(new THREE.Path(rim(r, k0))); m.geometry = new THREE.ShapeGeometry(s).rotateX(-PI / 2); };
  const puddles = [], pudMat = new THREE.MeshLambertMaterial({ color: '#6f9aa2', transparent: true, opacity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 });

  // pale strokes riding the current, rings where the rain breaks it
  const stroke = new THREE.Shape(); stroke.moveTo(-0.5, 0); stroke.quadraticCurveTo(0, 0.09, 0.5, 0); stroke.quadraticCurveTo(0, -0.02, -0.5, 0);
  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; H.scene.add(m); return m; };
  const waves = inst(new THREE.ShapeGeometry(stroke, 6).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ color: '#eef4e6', side: THREE.DoubleSide }), 170), lines = [];
  const rings = inst(new THREE.RingGeometry(0.84, 1, 20).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ color: '#eef4ea', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }), 120), drops = [];
  const ring = (x, z, R = 1) => { if (drops.length < 120) drops.push({ x, z, R, t: 0 }); };
  /** Which way the water runs: out of the lake while it rises, back in while it drains, round and about in between, and with the wind. */
  const flow = (x, z) => { const dx = x - LAKE.x, dz = (z - LAKE.z) * 1.6, d = Math.hypot(dx, dz) || 1, out = want > level + 0.01 ? 0.9 : want < level - 0.01 ? -0.8 : 0.12; return [dx / d * out - dz / d * 0.35 + env.wind * 0.5, dz / d * out + dx / d * 0.35]; };

  // ---- the rescue boat: an orange hull, a stripe, a motor, a man in a life vest and his flag ---------------------------------------------
  function hull() {
    const g = new THREE.Group(), s = new THREE.Shape(), m = (geo, c, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c, map: H.paper.map, side: THREE.DoubleSide })); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q; };
    s.moveTo(-1.5, -0.6); s.lineTo(0.9, -0.62); s.quadraticCurveTo(1.7, -0.4, 1.95, 0); s.quadraticCurveTo(1.7, 0.4, 0.9, 0.62); s.lineTo(-1.5, 0.6); s.lineTo(-1.5, -0.6);
    m(new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: false }).rotateX(-PI / 2), '#e8642a'); m(new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false }).rotateX(-PI / 2), '#fff4e0', 0, 0.3).scale.set(1.01, 1, 1.03);
    m(new THREE.ShapeGeometry(s).rotateX(-PI / 2), '#6a3418', 0, 0.42).scale.set(0.88, 1, 0.8); m(new THREE.BoxGeometry(0.4, 0.7, 0.36), '#2f3438', -1.65, 0.55);
    m(new THREE.BoxGeometry(0.5, 0.75, 0.45), '#ff7a1a', -0.9, 0.85); m(new THREE.SphereGeometry(0.24, 10, 8), '#f0c8a0', -0.9, 1.45); m(new THREE.SphereGeometry(0.27, 10, 6, 0, PI * 2, 0, PI / 2), '#fbf7ec', -0.9, 1.5);
    m(new THREE.TorusGeometry(0.32, 0.09, 6, 16), '#fbf7ec', 0.3, 0.62, 0.66); m(new THREE.CylinderGeometry(0.03, 0.03, 1.5), '#3a2a20', -1.35, 1.1, -0.4); m(new THREE.PlaneGeometry(0.55, 0.34), '#c43c2a', -1.08, 1.66, -0.4);
    g.scale.setScalar(1.15); H.scene.add(g); return g;
  }
  const boats = [];
  /** Up the nearest avenue from the edge of the page to the door under the roof, and back the same way. */
  function send(a) {
    const r = a.roof; if (!r || r.boat) return; if (depth(level) < 0.35) { kit.say(a, 'Nước nông quá, xuồng chưa vào được!'); return; } const [dx, dz] = r.door; let best = null;
    for (const z of EW) { const d = Math.abs(dz - z); if (!best || d < best.d) best = { d, p: [dx, z], end: [dx < 0 ? -64 : 64, z] }; }
    for (const x of NS) { const d = Math.abs(dx - x); if (d < best.d) best = { d, p: [x, dz], end: [x, dz < -2 ? -58 : 54] }; }
    const path = [best.end, best.p, r.door], b = { g: hull(), path, i: 1, x: path[0][0], z: path[0][1], yaw: 0, a, state: 'go', t: 0, wake: 0 }; r.boat = b; boats.push(b);
    r.pin.disabled = true; r.pin.lastChild.textContent = 'Xuồng đang tới...'; ctx.sound.play('horn', { k: 0.25 });
  }

  // ---- the people: indoors, or up on a roof waiting for the boat -------------------------------------------------------------------
  const lows = V.towers.filter((t) => t.top <= 9).map((t) => ({ t, q: Object.values(V.places).find((q) => q.h === t.h) })).filter((o) => o.q), doors = Object.values(V.places).map((q) => q.door);
  const far = (a, [x, z]) => Math.hypot(a.pos.x - x, a.pos.z - z);
  function evacuate() {
    evac = true; const people = kit.walkers().filter((a) => !a.roof), free = [...lows]; let n = 0;
    for (const a of people.filter((p) => p.kind === 'person').sort(() => Math.random() - 0.5)) {
      if (n >= 3 || !free.length) break; free.sort((p, q) => far(a, p.q.door) - far(a, q.q.door)); if (far(a, free[0].q.door) > 26) continue;
      const o = free.shift(); n++; a.keep = true; a.maroon = o; a.panic = 40; cast.target(a, ...o.q.door, 'flee');
    }
    called = n; saved = 0; let shout = 0;
    for (const a of people) { if (a.maroon || (a.wet && a.home)) continue; const d = [a.home, ...doors].filter(Boolean).sort((p, q) => far(a, p) - far(a, q))[0]; a.evac = d; a.panic = 25; cast.target(a, ...d, 'flee'); if (shout++ < 3) kit.say(a, cry(a, 'flood')); }
  }
  function release(a) { if (a.maroon) a.maroon.t.h.hold = false; if (a.roof?.pin) a.roof.pin.remove(); a.keep = false; a.maroon = a.roof = a.riding = null; a.hop = 0; a.t = 1; }
  function people(dt, t, y) {
    for (const a of cast.actors) {
      if (a.evac && !a.hidden && (far(a, a.evac) < 0.9 || a.mode !== 'flee')) { a.evac = null; a.panic = 0; cast.fold(a, false); a.t = 1e9; a.indoors = true; }
      if (a.maroon && !a.roof && !a.hidden) {
        if (y < 0.12 && !wet) { release(a); continue; }
        if (far(a, a.maroon.q.door) < 0.9 || a.mode !== 'flee') { const { t: tw, q } = a.maroon; tw.h.hold = true; a.mode = 'idle'; a.t = 99; a.panic = 0;
          a.roof = { t: 0, from: [a.pos.x, a.pos.z], to: [lerp(tw.x, q.door[0], 0.3), lerp(tw.z, q.door[1], 0.3)], top: tw.top + 0.05, door: q.door, cry: 0.5 }; }
      }
      const r = a.roof; if (!r || a.riding) continue;
      if (!r.boat || r.boat.state === 'go') {
        if (y < 0.12 && !r.boat) { r.t -= dt; if (r.t <= 0) { release(a); continue; } } else r.t = Math.min(2, r.t + dt);    // climbs up while the water is there, down when it has gone
        const u = ease(0, 2, r.t); a.pos.x = lerp(r.from[0], r.to[0], u); a.pos.z = lerp(r.from[1], r.to[1], u); a.hop = r.top * u;
        if (r.t >= 2 && !r.pin) { const b = document.createElement('button'); b.className = 'pin help'; b.setAttribute('aria-label', `Gửi xuồng cứu ${a.name}`); b.innerHTML = '<i aria-hidden="true"></i><span>Cứu!</span>'; b.onclick = () => send(a); $('rocks').append(b); r.pin = b; }
        if (r.t >= 2 && (r.cry -= dt) <= 0) { r.cry = rand(4, 7); a.wave = 1.6; a.jump = 0.6; if (!r.boat) kit.say(a, pick(HELP)); }
      }
      if (r.pin) { _v.set(a.pos.x, a.hop + a.P.h * a.s + 0.8, a.pos.z).project(H.camera); const show = on && _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05; r.pin.hidden = !show; if (show) r.pin.style.transform = `translate(${(_v.x + 1) / 2 * innerWidth}px,${(1 - _v.y) / 2 * innerHeight}px) translate(-50%,-100%)`; }
    }
    for (const b of [...boats]) {
      b.t += dt; const a = b.a, r = a.roof, by = Math.max(y, 0.25) - 0.12 + Math.sin(b.t * 3) * 0.05;
      if (b.state !== 'board') { const [tx, tz] = b.path[b.i], dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz), v = 8 * dt;
        if (d <= v) { b.x = tx; b.z = tz; if (++b.i >= b.path.length) { if (b.state === 'go') { b.state = 'board'; b.t = 0; } else { H.scene.remove(b.g); boats.splice(boats.indexOf(b), 1); [a.pos.x, a.pos.z] = r.door; release(a); cast.fold(a, false); a.t = 1e9; a.indoors = true; saved++; ctx.sound.play('chime', { k: 0.3 }); continue; } } }
        else { b.x += dx / d * v; b.z += dz / d * v; const want = Math.atan2(-dz, dx); b.yaw += Math.atan2(Math.sin(want - b.yaw), Math.cos(want - b.yaw)) * Math.min(1, dt * 6); if ((b.wake -= dt) <= 0) { b.wake = 0.16; const c = Math.cos(b.yaw), s = Math.sin(b.yaw); for (const k of [-1, 1]) ring(b.x - c * 2 + s * k * 0.8, b.z + s * 2 + c * k * 0.8, rand(0.5, 0.8)); } } }
      else { const u = Math.min(1, b.t / 1.4); a.pos.x = lerp(r.to[0], b.x, u); a.pos.z = lerp(r.to[1], b.z, u); a.hop = lerp(r.top, by + 0.45, u) + Math.sin(u * PI) * 1.2;      // the jump down into the boat
        if (u >= 1) { a.riding = b; if (r.pin) r.pin.remove(); r.pin = null; a.maroon.t.h.hold = false; kit.say(a, 'Cảm ơn đội cứu hộ!'); b.state = 'back'; b.path.reverse(); b.i = 1; } }
      if (a.riding === b) { a.pos.x = b.x + Math.cos(b.yaw) * 0.6; a.pos.z = b.z - Math.sin(b.yaw) * 0.6; a.hop = by + 0.45; }
      b.g.position.set(b.x, by, b.z); b.g.rotation.set(Math.sin(b.t * 2.6) * 0.04, b.yaw, Math.sin(b.t * 2.3) * 0.05, 'YXZ');
    }
  }

  // ---- what the water takes with it ----------------------------------------------------------------------------------------------
  const floats = [];
  function drift(q, o, col) { const p = q.add({ ...o, float: true, sp: rand(0.6, 1.3), wy: rand(-0.8, 0.8) }, col); floats.push({ q, p }); }
  function sweep(h) {
    if (h.broken) return; h.broken = h.manual = true; H.fold(h, false, 0); kit.hurt(); const { x, z } = h.group.position, cols = kit.palette(h);
    for (let i = 0; i < 6; i++) { const s = rand(0.4, 0.9); drift(kit.shards, { x: x + rand(-1, 1), y: 0, z: z + rand(-1, 1), sx: s, sy: s * rand(0.5, 1), rx: -PI / 2, ry: rand(0, 6), rz: 0 }, pick(cols)); }
    for (let i = 0; i < 2; i++) { const s = rand(0.4, 0.8); drift(kit.blocks, { x: x + rand(-1, 1), y: 0, z: z + rand(-1, 1), s, sy: s * rand(0.5, 0.9), rx: 0, ry: rand(0, 6), rz: 0 }, pick(cols)); }
    ctx.sound.play('splash', { at: [x, z], k: 0.25 });
  }
  function float(v) { if (v.wreck || !v.h.group.visible) return; v.wreck = { float: true, done: true, ph: rand(0, 6), spin: rand(-0.4, 0.4), vx: 0, vz: 0, yaw: v.h.group.rotation.y }; v.h.group.rotation.order = 'YXZ'; v.v = 0; kit.wrecks.push(v); kit.hurt(); ctx.sound.play('splash', { at: [v.pos.x, v.pos.z], k: 0.3 }); }

  // ---- lightning: a jagged white ribbon from the clouds; what it hits burns, falls or jumps ---------------------------------------------------
  const boltMat = new THREE.MeshBasicMaterial({ color: '#fff8d8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }), bolts = [];
  function ribbon(pts, w0, right) { const p = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], wa = w0 * (1 - i / pts.length), wb = w0 * (1 - (i + 1) / pts.length); for (const v of [a.clone().addScaledVector(right, -wa), a.clone().addScaledVector(right, wa), b.clone().addScaledVector(right, wb), a.clone().addScaledVector(right, -wa), b.clone().addScaledVector(right, wb), b.clone().addScaledVector(right, -wb)]) p.push(v.x, v.y, v.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; }
  function strike(x, z) {
    const right = new THREE.Vector3().setFromMatrixColumn(H.camera.matrixWorld, 0), top = [x + rand(-7, 7), z + rand(-7, 7)], pts = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12, j = i && i < 12 ? 1.3 : 0; pts.push(new THREE.Vector3(lerp(top[0], x, u) + rand(-j, j), 44 * (1 - u), lerp(top[1], z, u) + rand(-j, j))); }
    const fork = [pts[4].clone()]; for (let i = 1; i < 6; i++) fork.push(fork[i - 1].clone().add(new THREE.Vector3(rand(-2.2, 2.2), -rand(2.4, 3.6), rand(-2.2, 2.2))));
    const g = new THREE.Group(); g.add(new THREE.Mesh(ribbon(pts, 0.45, right), boltMat), new THREE.Mesh(ribbon(fork, 0.22, right), boltMat)); H.scene.add(g); bolts.push({ g, t: 0 });
    kit.flash(calm ? 0.25 : 0.75); ctx.sound.play('thunder', { at: [x, z], k: 0.9, reach: 160 }); ctx.sound.play('boom', { at: [x, z], k: 0.3 });
    const y = depth(level); for (let i = 0; i < 26; i++) { const a = rand(0, PI * 2), v = rand(2, 7); kit.fires.add({ x, y: y + 0.3, z, vx: Math.cos(a) * v, vy: rand(3, 8), vz: Math.sin(a) * v, s: rand(0.5, 1.2), life: rand(0.3, 0.7), r: 0 }, pick(['#fffbe0', '#ffe58a', '#ffd257', '#bfe8ff'])); }
    if (y > 0.2) for (let i = 0; i < 10; i++) ring(x + rand(-2, 2), z + rand(-2, 2), rand(1.5, 4));
    const tree = V.trees.filter((q) => !q.h.broken).map((q) => [q.h, Math.hypot(q.h.group.position.x - x, q.h.group.position.z - z)]).sort((p, q) => p[1] - q[1])[0];
    if (tree && tree[1] < 3.5) { const p = tree[0].group.position, d = tree[1] || 1; kit.topple(tree[0], p.x, p.z, (p.x - x) / d || 1, (p.z - z) / d, 3.5, 1, 3, true); ctx.sky.leaves(p.x, 3, p.z, { count: 20 }); }
    const tw = V.towers.find((q) => Math.hypot(q.x - x, q.z - z) < q.r * 0.7); if (tw && !tw.h.broken) { kit.emitters.push({ x: tw.x, y: tw.top, z: tw.z, r: 0.8, smoke: 3, fire: 7, acc: 0, facc: 0, life: 14 }); tw.h.spring.v += 1.2; tw.h.spring.atRest = false; kit.hurt(); }
    for (const a of kit.walkers()) { const d = Math.hypot(a.pos.x - x, a.pos.z - z); if (d < 7) { a.jump = 1; if (d < 4) kit.say(a, pick(['Ối sét!', 'Á!', 'Sợ quá!'])); } }
  }

  // ---- every frame --------------------------------------------------------------------------------------------------------------------------
  function step(dt, t) {
    if (on && ctx.quest.on) setOn(false);
    level = want > level ? Math.min(want, level + RISE * dt) : Math.max(want, level - DRAIN * dt); maxL = Math.max(maxL, level);
    const y = depth(level), r = span(level); env.flood = y; if (y > 0.03) env.alarm = Math.max(env.alarm || 0, 1);
    water.visible = foam.visible = y > 0; if (Math.abs(r[0] - shaped) > 0.2) { shaped = r[0]; cut(water, r, 0, 1); cut(foam, r, 0.975, 1.012); }
    water.position.y = y; foam.position.y = y + 0.012; foam.visible = y > 0 && r[0] < 117; water.material.color.set(storm ? '#477f8c' : '#4f93a2');
    if (y > 0 && !wet) { wet = true; mud.material.opacity = 0; for (const p of puddles) H.scene.remove(p); puddles.length = 0; }
    if (wet && level <= 0) {   // drained: mud where it stood, puddles, everyone may come out; the picture tidies itself a little later
      wet = false; evac = false; cut(mud, span(maxL), 0, 0.98); mud.visible = true; mud.position.y = 0.035; mud.material.opacity = 0.4; mud.scale.setScalar(1);
      const R = span(maxL); for (let i = 0; i < 16; i++) { const x = rand(PAGE.x0 + 6, PAGE.x1 - 6), z = rand(PAGE.z0 + 6, PAGE.z1 - 6); if (!inside(x, z, R) || V.onWater(x, z, 1)) continue; const s = new THREE.Shape(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * PI * 2, q = rand(0.7, 1.2); return new THREE.Vector2(Math.cos(a) * q * rand(1.4, 2.6), Math.sin(a) * q); })), m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-PI / 2), pudMat); m.position.set(x, 0.04, z); m.rotation.y = rand(0, 6); H.scene.add(m); puddles.push(m); }
      for (const a of cast.actors) if (a.indoors) { a.indoors = false; a.t = rand(1, 6); }
      maxL = 0; kit.hurt();   // starts the clock even if nothing broke: the mud goes with the mending
    }
    if (y > 0.12 && !evac) evacuate();
    people(dt, t, y);
    // what floats: cars, the scraps of the stalls, leaves and rubbish
    if (y > 0.65) for (const v of traffic.fleet) if (v.box && !v.wreck && Math.random() < dt * 0.4) float(v);
    if (y > 1) for (const h of kit.hinges()) if (!h.broken && h.size < 0.35 && !V.trees.some((q) => q.h === h) && inside(h.group.position.x, h.group.position.z, r) && Math.random() < dt * 0.06) sweep(h);
    if (y > 1.4) for (const q of V.trees) if (Math.random() < dt * 0.15) { q.h.spring.v += 0.6; q.h.spring.atRest = false; }
    if (y > 0.4 && Math.random() < dt * 2) { const c = ctx.cam.now, x = clamp(c.x + rand(-30, 30), PAGE.x0, PAGE.x1), z = clamp(c.z + rand(-24, 24), PAGE.z0, PAGE.z1), s = rand(0.25, 0.6); if (inside(x, z, r)) drift(kit.shards, { x, y, z, sx: s, sy: s * rand(0.4, 1), rx: -PI / 2, ry: rand(0, 6), rz: 0 }, pick(TRASH)); }
    for (const v of kit.wrecks) { const w = v.wreck; if (!w?.float) continue; const [fx, fz] = flow(v.pos.x, v.pos.z);
      if (y > 0.6) { w.vx += (fx * 1.3 - w.vx) * dt; w.vz += (fz * 1.3 - w.vz) * dt; v.pos.x = clamp(v.pos.x + w.vx * dt, PAGE.x0 + 3, PAGE.x1 - 3); v.pos.z = clamp(v.pos.z + w.vz * dt, PAGE.z0 + 3, PAGE.z1 - 3); v.h.group.rotation.y += w.spin * dt;
        for (const tw of V.towers) { const ex = v.pos.x - tw.x, ez = v.pos.z - tw.z, e = Math.hypot(ex, ez), R = tw.r * 0.75 + 1.4; if (e < R && e > 0.01) { v.pos.x = tw.x + ex / e * R; v.pos.z = tw.z + ez / e * R; } } }   // nudged round the buildings
      v.pos.y = Math.max(0.04, y - 0.55 + Math.sin(t * 1.6 + w.ph) * 0.06); const k = y > 0.6 ? 1 : 0.4; v.h.group.rotation.x = Math.sin(t * 1.3 + w.ph) * 0.07 * k; v.h.group.rotation.z = Math.cos(t * 1.1 + w.ph) * 0.05 * k; }
    for (let i = floats.length - 1; i >= 0; i--) { const { q, p } = floats[i]; if (q.P[p.i] !== p || p.gone) { floats.splice(i, 1); continue; }      // its slot went to a newer piece
      if (y < 0.06) { p.float = false; kit.rest(p); p.y = q === kit.blocks ? p.sy * 0.45 : 0.05; floats.splice(i, 1); continue; }
      const [fx, fz] = flow(p.x, p.z); p.x = clamp(p.x + (fx * p.sp + Math.sin(t + p.i) * 0.2) * dt, PAGE.x0, PAGE.x1); p.z = clamp(p.z + (fz * p.sp + Math.cos(t * 0.8 + p.i) * 0.2) * dt, PAGE.z0, PAGE.z1); p.ry += p.wy * dt;
      const b = Math.sin(t * 1.7 + p.i) * 0.04; if (q === kit.shards) { _o.position.set(p.x, y + 0.03 + b, p.z); _o.rotation.set(-PI / 2 + b, p.ry, 0, 'YXZ'); _o.scale.set(p.sx, p.sy, 1); } else { _o.position.set(p.x, y + p.sy * 0.15 + b, p.z); _o.rotation.set(b * 2, p.ry, b, 'YXZ'); _o.scale.set(p.s, p.sy, p.s); }
      _o.updateMatrix(); q.m.setMatrixAt(p.i, _o.matrix); }
    // strokes and rings on the water
    let n = 0; if (y > 0) { const c = ctx.cam.now;
      while (lines.length < 170) lines.push({ x: 0, z: 0, l: rand(0.8, 2.2), p: rand(0, 6), dead: true });
      for (const L of lines) { if (L.dead || !inside(L.x, L.z, r) || Math.hypot(L.x - c.x, L.z - c.z) > 60) { L.x = clamp(c.x + rand(-45, 45), PAGE.x0, PAGE.x1); L.z = clamp(c.z + rand(-36, 36), PAGE.z0, PAGE.z1); L.dead = !inside(L.x, L.z, r); if (L.dead) continue; }
        const [fx, fz] = flow(L.x, L.z); L.x += fx * dt * 0.8; L.z += fz * dt * 0.8; _o.position.set(L.x, y + 0.02, L.z); _o.rotation.set(0, Math.atan2(-fz, fx), 0); _o.scale.set(L.l * (0.5 + 0.5 * Math.sin(t * (1 + env.wind) + L.p)), 1, 1); _o.updateMatrix(); waves.setMatrixAt(n++, _o.matrix); }
      for (let k = env.rain * 50 * dt; k > Math.random(); k--) { const x = c.x + rand(-40, 40), z = c.z + rand(-30, 30); if (inside(x, z, r)) ring(x, z, rand(0.4, 0.9)); } }
    waves.count = n; waves.instanceMatrix.needsUpdate = true;
    let m = 0; for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t += dt / 0.9; if (d.t > 1 || y <= 0) { drops.splice(i, 1); continue; } const s = d.R * (0.15 + 0.85 * d.t); _o.position.set(d.x, y + 0.025, d.z); _o.rotation.set(0, 0, 0); _o.scale.set(s, 1, s); _o.updateMatrix(); rings.setMatrixAt(m++, _o.matrix); }
    rings.count = m; rings.instanceMatrix.needsUpdate = true;
    for (const b of [...bolts]) { b.t += dt; b.g.visible = b.t < 0.08 || (b.t > 0.14 && b.t < 0.32); if (b.t > 0.4) { H.scene.remove(b.g); bolts.splice(bolts.indexOf(b), 1); } }
    if (storm && !calm && (boltT -= dt) <= 0) { boltT = rand(7, 13); const near = V.trees.filter((q) => !q.h.broken && Math.hypot(q.h.group.position.x - ctx.cam.now.x, q.h.group.position.z - ctx.cam.now.z) < 30); if (near.length) { const p = pick(near).h.group.position; strike(p.x + rand(-1, 1), p.z + rand(-1, 1)); } }
    if (mud.visible && !wet && mud.material.opacity > 0 && kit.mendLeft < 3) { mud.material.opacity = Math.max(0, mud.material.opacity - dt * 0.2); pudMat.opacity = mud.material.opacity * 1.7; }
    if (on) { const m = (y * 0.6).toFixed(1).replace('.', ','), note = level <= 0 && want <= 0 ? (kit.damage ? `Phố tự dọn dẹp sau ${Math.ceil(Math.max(0, kit.mendLeft))} giây` : 'Bấm Gọi bão, hoặc kéo Mực nước lên') : `Nước ${want > level + 0.005 ? 'đang dâng' : want < level - 0.005 ? 'đang rút' : 'ngập'}: sâu ${m} m${called ? ` · Đã cứu ${saved}/${called}` : ''}`;
      if ($('floodnote').textContent !== note) $('floodnote').textContent = note; if (!user && document.activeElement !== $('tide')) $('tide').value = Math.round(want * 100); }
  }

  // ---- the buttons ------------------------------------------------------------------------------------------------------------------------------
  function weatherOn(yes) {
    if (yes === storm) return; storm = yes; $('storm').textContent = yes ? 'Tạnh bão' : 'Gọi bão'; $('storm').setAttribute('aria-pressed', yes);
    if (yes) { weather = { rainT: env.rainT, windT: env.windT }; env.rainT = 1; env.windT = 0.95; boltT = 3; ctx.sound.play('thunder', { k: 0.6 }); if (!user) want = Math.max(want, 0.85); }
    else { env.rainT = weather?.rainT ?? 0; env.windT = weather?.windT ?? 0.3; }
  }
  function setOn(yes) {
    on = yes; document.body.classList.toggle('flood', yes); $('floodkit').hidden = !yes; $('rocks').hidden = !yes; $('flood').setAttribute('aria-pressed', yes); $('flood').textContent = yes ? 'Xong, cất bão lũ' : 'Bão lũ';
    if (!yes) { weatherOn(false); want = 0; user = false; }
  }
  $('flood').onclick = () => setOn(!on);
  $('storm').onclick = () => weatherOn(!storm);
  $('drain').onclick = () => { want = 0; user = false; weatherOn(false); };
  $('zap').onclick = () => { const c = ctx.cam.now; strike(c.x + rand(-14, 14), c.z + rand(-10, 10)); };
  $('tide').oninput = (e) => { user = true; want = e.target.value / 100; if (want > 0.3) weatherOn(true); };
  $('tide').onchange = () => { user = false; };
  kit.onMend.push(() => { for (const { p } of floats) { p.float = false; kit.rest(p); } floats.length = 0; for (const p of puddles) H.scene.remove(p); puddles.length = 0; mud.visible = false; });
  /** A touch on the town while the storm panel is open brings lightning down there. */
  function tap(o) {
    if (!on || !o) return false; const at = o.ground || o.water || o.bridge || (o.at && [o.at[0], o.at[2]]) || (o.actor && [o.actor.pos.x, o.actor.pos.z]) || (o.car && [o.car.pos.x, o.car.pos.z]) || (o.place && [o.place.mid[0], o.place.mid[2]]);
    if (!at) return false; strike(at[0], at[1]); return true;
  }
  return { step, tap, strike, send, setOn, get on() { return on; }, get depth() { return depth(level); }, get saved() { return saved; }, get called() { return called; }, boats };
}
