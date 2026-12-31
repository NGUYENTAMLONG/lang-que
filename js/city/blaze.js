// The Bitexco tower on fire: a blast on an upper floor (an electrical fault), flames that spread floor to floor under black smoke,
// glass raining down, people running clear of the garden; then two fire helicopters come in from the page edges, hover beside the
// flames and play water on them until the last one is out. What falls burning at the foot is the fire engine's (rescue.js).
// The particles are the meteor's (disaster.js kit), so a fire costs no new drawing calls but the water drops (one) and two jets.
import * as THREE from 'three';
import { BX, swell, plan } from './bitexco.js';
import { cry } from './cries.js';

const PI = Math.PI, G = 9, rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
const FLAME = ['#ffe27a', '#ffb43a', '#ff7a1f', '#f04a1a'], GLASS = ['#cdeaf2', '#9fcfdc', '#eef9fc', '#7fb0c2'], SOOT = ['#3a3532', '#55504a', '#2a2624', '#6b6560'], STEAM = ['#f4f6f6', '#e6ecec', '#dfe6e8'];
const SAFE = [[-19.3, -31], [-19.3, -24], [-19.3, -38]];   // the west pavement: where the garden runs to

export function buildBlaze(H, V, env, cast, ctx, kit) {
  const B = V.bitexco, btn = document.getElementById('blaze'), crew = B.crew, fires = [], queue = [], drops = [], _v = new THREE.Vector3(), _o = new THREE.Object3D();
  let on = false, clock = 0, pop = 0, said = false, settle = 0;
  const N = 420, water = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.85 }), N);
  water.frustumCulled = false; water.count = 0; H.scene.add(water);
  const jets = crew.map(() => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 12 }, () => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: '#e6f7ff' })); l.frustumCulled = false; l.visible = false; H.scene.add(l); return l; });
  crew.forEach((c, i) => Object.assign(c, { state: 'away', side: i ? -1 : 1, acc: 0, f: null }));

  const standing = () => !B.h.broken && !B.h.manual && B.h.p > 0.9;
  /** A point `off` out from the glass at angle q (PI / 2 faces the viewer), height y. */
  function at(q, y, off = 0.35) { const [x, z] = plan(q, swell(y / BX.h)), nx = Math.cos(q) / BX.a, nz = Math.sin(q) / BX.b, n = Math.hypot(nx, nz); return [BX.x + x + nx / n * off, y, BX.z + z + nz / n * off]; }
  function ignite(q, y, k = 1) { y = Math.min(y, BX.h - BX.drop - 1); const [x, , z] = at(q, y); const e = { x, y: y - 0.4, z, r: 0.75, smoke: 5, fire: 7 * k, acc: 0, facc: 0, high: true }; kit.emitters.push(e); fires.push({ e, q, y }); }
  /** A burst: flame, soot, and window glass thrown out and raining down. */
  function boom(x, y, z, k) {
    const dx = x - BX.x, dz = z - BX.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    for (let i = 0; i < 36 * k; i++) { const a = rand(0, 2 * PI), v = rand(2, 7) * k; kit.fires.add({ x, y, z, vx: Math.cos(a) * v + ux * 3, vy: rand(-1, 4), vz: Math.sin(a) * v + uz * 3, s: rand(1.2, 2.4) * k, life: rand(0.5, 1.1), r: rand(-0.4, 0.4) }, pick(FLAME)); }
    for (let i = 0; i < 12 * k; i++) { const a = rand(0, 2 * PI), v = rand(0.5, 2.5); kit.puffs.add({ x, y, z, vx: Math.cos(a) * v + ux, vy: rand(0.5, 2), vz: Math.sin(a) * v + uz, s0: 1.4, s1: rand(3, 5) * k, life: rand(4, 6) }, pick(SOOT)); }
    for (let i = 0; i < 28 * k; i++) { const s = rand(0.25, 0.6), v = rand(2, 7); kit.shards.add({ x, y, z, vx: ux * v + rand(-2, 2), vy: rand(0, 4), vz: uz * v + rand(-2, 2), sx: s, sy: s * rand(0.6, 1.2), rx: rand(0, 6), ry: rand(0, 6), rz: rand(0, 6), wx: rand(-7, 7), wy: rand(-5, 5), wz: rand(-7, 7), fl: rand(1.5, 3.5) }, pick(GLASS)); }
    kit.flash(0.35 * k); ctx.sound.play('boom', { at: [x, z], k: Math.min(0.9, 0.3 + 0.4 * k), reach: 140 });
  }
  function panic() {
    let n = 0;
    for (const a of kit.walkers()) { const d = Math.hypot(a.pos.x - BX.x, a.pos.z - BX.z); if (d > 30 || a.blow) continue;
      let tx, tz; if (a.pos.z < -36) [tx, tz] = SAFE.reduce((b, s) => (Math.hypot(s[0] - a.pos.x, s[1] - a.pos.z) < Math.hypot(b[0] - a.pos.x, b[1] - a.pos.z) ? s : b));
      else { tx = a.pos.x + (a.pos.x - BX.x) / d * rand(10, 16); tz = Math.min(50, a.pos.z + (a.pos.z - BX.z) / d * rand(10, 16)); }
      a.jump = 1; a.panic = 12; cast.target(a, tx + rand(-1, 1), tz + rand(-1.5, 1.5), 'flee'); if (n++ < 5) kit.say(a, cry(a, 'fire')); }
  }

  function start() {
    if (on || !standing() || env.folded) return false;
    on = true; clock = 0; pop = 2; said = false; B.burning = true; kit.hurt(); kit.setMend(1e9);   // nothing mends while it burns
    const q0 = PI / 2 + rand(-0.5, 0.5), y0 = BX.h * rand(0.56, 0.64), [x, y, z] = at(q0, y0, 0.6); boom(x, y, z, 1.5); ignite(q0, y0, 1.2);
    for (const [t, dq, dy] of [[1.2, 0.42, 0.3], [2.2, -0.45, 1.2], [3.3, 0.1, 2.6], [4.5, 0.8, -1.2], [5.8, -0.85, 1.8], [7, 0.4, 4]]) queue.push({ t, q: q0 + dq, y: y0 + dy });
    kit.emitters.push({ x: BX.x + Math.cos(q0) * BX.pod[0] * 0.7, y: BX.pod[2], z: BX.z + Math.sin(q0) * BX.pod[1] * 0.7 + 0.6, r: 0.9, smoke: 2.5, fire: 5, acc: 0, facc: 0 });   // what fell burning onto the podium
    panic(); env.alarm = Math.max(env.alarm || 0, 14);
    crew.forEach((c, i) => { c.state = 'wait'; c.t = 1.4 + i * 0.9; });
    if (!ctx.cam.following && !ctx.quest?.on) Object.assign(ctx.cam.want, { x: BX.x + 2, z: -30, dist: 92, pitch: 18, yaw: -14, y: 24 });   // look up at it
    btn.disabled = true; btn.textContent = 'Đang chữa cháy...'; return true;
  }
  function leave(c, i) { jets[i].visible = false; c.f = null; if (c.state === 'wait') c.state = 'away'; else if (c.state === 'in' || c.state === 'spray') { c.state = 'out'; c.exit = new THREE.Vector3(BX.x + c.side * 85, BX.pad + 6, BX.z + rand(2, 10)); } }
  function finish(cheer) {
    on = false; B.burning = false; queue.length = 0; crew.forEach(leave); settle = 5; btn.disabled = false; btn.textContent = 'Cháy tháp';
    for (const f of fires) { f.e.fire = 0; f.e.smoke = Math.min(f.e.smoke, 1.2); f.e.life ??= 6; } fires.length = 0; kit.hurt();   // the picture mends half a minute later: the glass on the ground
    if (!cheer) return;
    ctx.say('Lửa tắt rồi! Hoan hô đội cứu hỏa!', () => [BX.x, 8, BX.z + BX.pod[1] + 2]); ctx.sound.play('chime', { k: 0.3 });
    for (const a of kit.walkers()) if (Math.hypot(a.pos.x - BX.x, a.pos.z - BX.z) < 40) { a.panic = 0; a.jump = 1; a.wave = 2; }
  }
  /** The fire this helicopter should fight: the fiercest one the other is not on. */
  function choose(c) { const other = crew.find((o) => o !== c)?.f, list = fires.filter((f) => f.e.fire > 0).sort((p, q) => q.e.fire - p.e.fire); return list.find((f) => f !== other) || list[0] || null; }
  function spray(c, i, f, dt) {
    c.g.updateMatrixWorld(true); const n = c.body.localToWorld(_v.set(1.75, 0.35, 0)), tx = f.e.x, ty = f.e.y + 0.6, tz = f.e.z, T = 0.6, vx = (tx - n.x) / T, vy = (ty - n.y) / T + 0.5 * G * T, vz = (tz - n.z) / T;
    for (c.acc += dt * 90; c.acc > 1; c.acc--) if (drops.length < N) drops.push({ x: n.x, y: n.y, z: n.z, vx: vx + rand(-0.5, 0.5), vy: vy + rand(-0.4, 0.4), vz: vz + rand(-0.5, 0.5), t: 0, T: T * rand(1, 1.15) });
    const pts = jets[i].geometry.attributes.position; for (let k = 0; k < 12; k++) { const s = k / 11 * T; pts.setXYZ(k, n.x + vx * s, n.y + vy * s - 0.5 * G * s * s, n.z + vz * s); } pts.needsUpdate = true; jets[i].visible = true;
    for (const q of fires) if (q.e.fire > 0) { const d = Math.hypot(q.e.x - tx, q.e.y - f.e.y, q.e.z - tz); if (d < 2.4) { q.hosed = true; q.e.fire = Math.max(0, q.e.fire - dt * (q === f ? 1.6 : 0.5)); if (q.e.fire === 0) { q.e.smoke = 1.4; q.e.life = 7; } } }   // put out: steam a while, then nothing
    if (Math.random() < dt * 6) kit.puffs.add({ x: tx, y: ty, z: tz, vx: 0, vy: rand(0.8, 1.6), vz: 0, s0: 0.6, s1: rand(1.6, 2.6), life: rand(1.5, 2.5) }, pick(STEAM));
  }

  function step(dt, t) {
    if (env.folded) { crew.forEach((c, i) => { c.g.visible = false; c.state = 'away'; jets[i].visible = false; }); return; }
    if (settle > 0 && (settle -= dt) <= 0 && ctx.cam.want.y > 3) ctx.cam.want.y = 2.5;   // after the fire: the view comes down to the street again
    if (on && !standing()) finish(false);   // knocked down while burning: the fire goes with it (the emitters stay till the picture mends)
    for (const f of fires) f.hosed = false;
    if (on) {
      clock += dt;
      for (let i = queue.length - 1; i >= 0; i--) if (clock >= queue[i].t) { const p = queue.splice(i, 1)[0]; ignite(p.q, p.y); if (Math.random() < 0.6) boom(...at(p.q, p.y, 0.6), 0.6); }
      if ((pop -= dt) <= 0) { pop = rand(1.8, 3.4); const f = pick(fires.filter((q) => q.e.fire > 2)); if (f) boom(...at(f.q, f.y + rand(-0.5, 1), 0.6), 0.45); }   // windows bursting in the heat
    }
    crew.forEach((c, i) => {
      if (c.state === 'away') return;
      if (c.state === 'wait') { if ((c.t -= dt) > 0) return; c.state = 'in'; c.g.visible = true; c.g.position.set(BX.x + c.side * 80, BX.pad - 2, BX.z + rand(6, 12)); c.speed = 11; c.yaw = c.side > 0 ? PI : 0; }
      if (c.state === 'in' || c.state === 'spray') {
        if (!c.f || c.f.e.fire <= 0) c.f = choose(c);
        if (!c.f) leave(c, i);
        else { const f = c.f, q = f.q + (i ? -0.32 : 0.32), [px, pz] = plan(q, swell(f.y / BX.h)), S = _v.set(BX.x + px + Math.cos(q) * 6.5, f.y + 1.6, BX.z + pz + Math.sin(q) * 6.5);
          if (c.state === 'in') { if (B.fly(c, S, 12, dt) < 0.8) { c.state = 'spray'; if (!said) { said = true; ctx.say('Trực thăng cứu hỏa tới rồi! Tránh xa ra!', () => [c.g.position.x, c.g.position.y + 2.4, c.g.position.z]); ctx.sound.play('horn', { k: 0.3 }); } } }
          else { B.fly(c, S, 3, dt); c.yaw = B.steer(c.yaw, Math.atan2(-(f.e.z - c.g.position.z), f.e.x - c.g.position.x), dt * 2); c.tilt *= 1 - Math.min(1, dt * 3); spray(c, i, f, dt); } }
      } else jets[i].visible = false;
      if (c.state === 'out' && B.fly(c, c.exit, 13, dt) < 2) { c.state = 'away'; c.g.visible = false; return; }
      if (c.state !== 'spray') jets[i].visible = false;
      B.pose(c, t, dt);
    });
    if (on) { for (const f of fires) if (f.e.fire > 0 && !f.hosed) f.e.fire = Math.min(11, f.e.fire + dt * 0.3);   // left alone, a fire grows
      if (!queue.length && fires.length && fires.every((f) => f.e.fire <= 0)) finish(true); }
    // the water
    for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t += dt; d.vy -= G * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.t > d.T || d.y < 0) drops.splice(i, 1); }
    if (drops.length || water.count) { drops.forEach((d, i) => { _o.position.set(d.x, d.y, d.z); _o.updateMatrix(); water.setMatrixAt(i, _o.matrix); }); water.count = drops.length; water.instanceMatrix.needsUpdate = true; }
  }
  kit.onMend.push(() => { if (on) finish(false); });
  btn.onclick = () => start();
  return { start, step, fires, crew, drops, get on() { return on; } };
}
