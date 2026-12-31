// Earthquakes, for the free view only (not the role play); it shares the paper pieces of disaster.js (`kit`).
// Touch the town (or "Gây động đất") and the ground shakes from there: the frame rattles, rings run out across the page, the
// street cracks open, everything on a hinge wobbles and the weaker things fold, towers sway and shed their faces, some catch
// fire (the fire truck comes). People duck with their arms over their heads or run for open ground, and some are knocked
// down (the ambulance comes). Aftershocks follow. The picture mends itself later, or at once with "Dựng lại phố".
import * as THREE from 'three';
import { onWater, LAKE } from './map.js';
import { cry } from './cries.js';

const $ = (id) => document.getElementById(id), rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], PI = Math.PI;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const REACH = 30, RINGS = 8, CRACKS = 60, SEG = 7;
const DUST = ['#bfae92', '#a89a84', '#c9b9a0', '#97897a'], CHIPS = ['#cfc8b8', '#b9b2a2', '#e4dccb', '#9a9284', '#d9694a'];
const DUCK = ['Núp dưới bàn mau!', 'Ôm đầu vào!', 'Ngồi thụp xuống!'], STILL = ['Hết rung chưa nhỉ?', 'Tim tôi vẫn còn rung!', 'Phù... hú vía!', 'Đứng dậy được chưa?'];

export function buildQuake(H, V, env, cast, traffic, ctx, kit) {
  const cv = H.renderer.domElement, _o = new THREE.Object3D();
  let on = false, mag = 0.75, shocks = [], felled = 0, downed = 0, tick = 0, rumble = 0;

  // ---- what draws: rings running out over the ground, cracks torn in it --------------------------------------------------------------
  const ringMat = new THREE.MeshBasicMaterial({ color: '#7a5a3a', transparent: true, depthWrite: false }), rings = [];
  for (let i = 0; i < RINGS; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 72).rotateX(-PI / 2), ringMat.clone()); m.visible = false; H.scene.add(m); rings.push({ m, t: 9 }); }
  const crackMat = new THREE.MeshBasicMaterial({ color: '#2e241c', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const crackGeo = new THREE.BufferGeometry(), cpos = new Float32Array(CRACKS * SEG * 6 * 3); crackGeo.setAttribute('position', new THREE.BufferAttribute(cpos, 3)); crackGeo.setDrawRange(0, 0);
  const crackMesh = new THREE.Mesh(crackGeo, crackMat); crackMesh.frustumCulled = false; crackMesh.renderOrder = 1; H.scene.add(crackMesh);
  let cracks = [];   // { pts: [[x, z, w]...], grow }
  /** A jagged crack out from (x, z): a ribbon of SEG pieces that narrows to its tip, kept off the water. */
  function tear(x, z, a, len) {
    if (cracks.length >= CRACKS) return; const pts = [[x, z, rand(0.35, 0.6)]];
    for (let i = 1; i <= SEG; i++) { a += rand(-0.6, 0.6); const [px, pz] = pts[i - 1], nx = px + Math.cos(a) * len / SEG, nz = pz + Math.sin(a) * len / SEG; if (onWater(nx, nz, 0.4)) break; pts.push([nx, nz, pts[0][2] * (1 - i / SEG) + 0.04]); }
    if (pts.length > 1) cracks.push({ pts, grow: 0 });
  }
  function drawCracks(dt) {
    let n = 0; const put = (x, z) => { cpos[n++] = x; cpos[n++] = 0.055; cpos[n++] = z; };
    for (const c of cracks) { c.grow = Math.min(1, c.grow + dt * 1.4); const last = 1 + (c.pts.length - 2) * c.grow;
      for (let i = 1; i < c.pts.length && i <= Math.ceil(last); i++) { const [x0, z0, w0] = c.pts[i - 1], k = Math.min(1, last - i + 1), x1 = x0 + (c.pts[i][0] - x0) * k, z1 = z0 + (c.pts[i][1] - z0) * k, w1 = c.pts[i][2];
        const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
        put(x0 + nx * w0 / 2, z0 + nz * w0 / 2); put(x0 - nx * w0 / 2, z0 - nz * w0 / 2); put(x1 + nx * w1 / 2, z1 + nz * w1 / 2); put(x0 - nx * w0 / 2, z0 - nz * w0 / 2); put(x1 - nx * w1 / 2, z1 - nz * w1 / 2); put(x1 + nx * w1 / 2, z1 + nz * w1 / 2); } }
    crackGeo.setDrawRange(0, n / 3); crackGeo.attributes.position.needsUpdate = true;
  }

  // ---- the shaking ---------------------------------------------------------------------------------------------------------------------
  /** How hard a shock shakes at time t into it: a sharp rise, a long rolling tail. */
  const swell = (s) => clamp(s.t / 0.7, 0, 1) * Math.pow(clamp(1 - s.t / s.dur, 0, 1), 0.8);
  /** How hard the ground shakes at (x, z) now, 0..~1. */
  const at = (x, z) => shocks.reduce((q, s) => q + s.k * swell(s) / (1 + (Math.hypot(x - s.x, z - s.z) / REACH) ** 2), 0);
  function shake(x, z, k = mag, after = false) {
    const s = { x, z, k, t: 0, dur: after ? rand(3, 5) : rand(8, 11), next: after ? 99 : rand(5, 8), afters: after ? 0 : 2 + Math.floor(Math.random() * 2), ring: 0, said: 0 };
    shocks.push(s); env.alarm = Math.max(env.alarm || 0, s.dur + 4);
    ctx.sound.play('boom', { at: [x, z], k: 0.35 * k, reach: 140 }); ctx.sound.play('thunder', { at: [x, z], k: 0.6 * k, reach: 160, wait: 0.2 });
    const n = after ? 2 : Math.round(5 + k * 5); for (let i = 0; i < n; i++) tear(x + rand(-1, 1), z + rand(-1, 1), i / n * PI * 2 + rand(-0.3, 0.3), rand(6, 14) * (0.5 + k * 0.6));
    if (!after) { scare(s); if (!ctx.cam.following && !ctx.quest.on) Object.assign(ctx.cam.want, { x, z: Math.max(-20, z), dist: Math.max(ctx.cam.want.dist, 60) }); }
    kit.hurt();
  }
  const away = (a, x, z) => { const dx = a.pos.x - x, dz = a.pos.z - z, d = Math.hypot(dx, dz) || 1, f = rand(8, 14); return [clamp(a.pos.x + dx / d * f, -58, 58), clamp(a.pos.z + dz / d * f, -40, 50)]; };
  /** Everyone near: a jump, then down with arms over the head, or a run for open ground; a few shout. */
  function scare(s) {
    let said = 0; for (const a of kit.walkers()) { if (a.blow || a.twist) continue; const d = Math.hypot(a.pos.x - s.x, a.pos.z - s.z); if (d > REACH * 1.6) continue;
      a.jump = 1; if (Math.random() < 0.4) { a.duck = rand(4, 8); a.mode = 'idle'; a.t = a.duck + 0.5; if (said < 4 && Math.random() < 0.5) { kit.say(a, pick(DUCK)); said++; } }
      else { a.panic = 9; cast.target(a, ...away(a, s.x, s.z), 'flee'); if (said < 4 && Math.random() < 0.6) { kit.say(a, cry(a, 'quake')); said++; } } }
  }
  /** What the shaking does, a few times a second, where it is strong enough. */
  function jolt() {
    for (const h of kit.hinges()) { if (h.broken) continue; const p = h.group.position, q = at(p.x, p.z); if (q < 0.08) continue;
      h.spring.v += q * rand(0.5, 1.4) * (Math.random() < 0.5 ? 1 : -1); h.spring.atRest = false;
      const tree = V.trees.some((t) => t.h === h), odds = (q - 0.42) * (tree ? 0.05 : h === V.over?.h ? 0.06 : 0.16);
      if (odds > 0 && Math.random() < odds) { const a = rand(0, PI * 2); kit.topple(h, p.x, p.z, Math.cos(a), Math.sin(a), tree ? 4 : 3, 1, 2, Math.random() < 0.15); felled++; if (tree) ctx.sky.leaves(p.x, 3, p.z, { count: 18 }); } }
    for (const t of V.towers) { if (t.h.broken || t.h.hold) continue; const q = at(t.x, t.z); if (q < 0.08) continue; t.h.spring.v += q * rand(0.3, 0.9) * (Math.random() < 0.5 ? 1 : -1); t.h.spring.atRest = false;
      if (Math.random() < q * 0.5) chips(t, q);
      if (q > 0.6 && Math.random() < (q - 0.6) * 0.07) { const a = rand(0, PI * 2); kit.topple(t.h, t.x, t.z, Math.cos(a), Math.sin(a), t.top, t.r, 2.5, Math.random() < 0.45); felled++; } }
    for (const a of kit.walkers()) { if (a.blow || a.twist) continue; const q = at(a.pos.x, a.pos.z); if (q > 0.45 && Math.random() < (q - 0.45) * (a.duck > 0 ? 0.04 : 0.16)) { const b = rand(0, PI * 2); kit.knock(a, Math.cos(b) * rand(1, 3), rand(2, 4), Math.sin(b) * rand(1, 3)); downed++; if (Math.random() < 0.5) kit.say(a, pick(['Ối giời ơi!', 'Á, trượt chân!', 'Cái đất nó đẩy tôi!', 'Ngã sấp mặt rồi!'])); } }
  }
  /** Scraps of a tower's face shaken loose: they drop down its side, dust where they land. */
  function chips(t, q) {
    const n = 1 + Math.floor(q * 4); for (let i = 0; i < n; i++) { const a = rand(0, PI * 2), s = rand(0.3, 0.8);
      kit.shards.add({ x: t.x + Math.cos(a) * t.r * 0.55, y: rand(t.top * 0.4, t.top), z: t.z + Math.sin(a) * t.r * 0.55, vx: Math.cos(a) * rand(0.5, 2), vy: rand(0, 1.5), vz: Math.sin(a) * rand(0.5, 2), sx: s, sy: s * rand(0.5, 1), rx: rand(0, 6), ry: rand(0, 6), rz: rand(0, 6), wx: rand(-6, 6), wy: rand(-4, 4), wz: rand(-6, 6), fl: rand(0.5, 2) }, pick(CHIPS)); }
    if (Math.random() < 0.5) { const a = rand(0, PI * 2); kit.puffs.add({ x: t.x + Math.cos(a) * t.r * 0.6, y: 0.4, z: t.z + Math.sin(a) * t.r * 0.6, vx: Math.cos(a), vy: rand(0.2, 0.6), vz: Math.sin(a), s0: 1, s1: rand(2.4, 3.6), life: rand(2, 3) }, pick(DUST)); }
  }

  // ---- every frame (after the meteor's step: the frame's shake here wins) ------------------------------------------------------------------
  function step(dt, t) {
    if (on && ctx.quest.on) setOn(false);
    for (const s of [...shocks]) { s.t += dt;
      if ((s.ring -= dt) <= 0 && s.t < s.dur * 0.8) { s.ring = 0.55; const r = rings.find((q) => q.t > 3); if (r) { r.t = 0; r.x = s.x; r.z = s.z; r.k = s.k * swell(s); } }
      if (s.afters > 0 && (s.next -= dt) <= 0) { s.afters--; s.next = rand(6, 10); shake(s.x + rand(-12, 12), s.z + rand(-10, 10), s.k * rand(0.4, 0.65), true); }
      if (s.t > s.dur && s.afters <= 0) { shocks.splice(shocks.indexOf(s), 1); if (!shocks.length) calmDown(); } }
    const c = ctx.cam.now, q = Math.min(1.2, at(c.x, c.z) + shocks.reduce((m, s) => Math.max(m, s.k * swell(s) * 0.35), 0)); env.quake = q;
    for (const r of rings) { r.t += dt; const u = r.t / 3; r.m.visible = u < 1; if (!r.m.visible) continue; const R = 2 + r.t * 22; r.m.position.set(r.x, 0.07, r.z); r.m.scale.set(R, 1, R); r.m.material.opacity = (1 - u) * 0.55 * r.k; }
    drawCracks(dt);
    if (q > 0.01) {
      // the frame rocks and rolls (the meteor's step cleared it this frame), the cars rattle, the lid of the underpass bangs
      cv.style.transform = `translate(${(Math.sin(t * 41) + Math.sin(t * 23.7)) * 7 * q}px,${(Math.sin(t * 33 + 1) + Math.sin(t * 17.3)) * 5 * q}px) rotate(${Math.sin(t * 19) * 0.5 * q}deg)`;
      for (const v of traffic.fleet) { if (v.wreck || !v.h.group.visible) continue; const k = at(v.pos.x, v.pos.z); if (k < 0.05) continue; if (v.box) { v.body.position.y += Math.abs(Math.sin(t * 37 + v.pos.x)) * 0.18 * k; v.body.rotation.x = Math.sin(t * 29 + v.pos.z) * 0.06 * k; } else if (Math.random() < dt * k * 2) v.jump = 0.6; }
      V.pit?.jolt(at(-43, 9.4)); traffic.rail.wait = Math.max(traffic.rail.wait, 1);
      if (Math.random() < dt * q * 10) ctx.sky.ripple(LAKE.x + rand(-0.8, 0.8) * LAKE.rx, LAKE.z + rand(-0.8, 0.8) * LAKE.rz, rand(0.6, 1.6));
      if ((tick -= dt) <= 0) { tick = 0.2; jolt(); }
      if ((rumble -= dt) <= 0) { rumble = 0.8; const s = shocks[0]; if (s) { ctx.sound.play('thunder', { at: [s.x, s.z], k: 0.25 * q, reach: 140 }); if (Math.random() < 0.6) ctx.sound.play('rustle', { at: [s.x, s.z], k: 0.25 * q, reach: 90 }); } }
      for (const a of kit.walkers()) if (!a.blow && !a.twist && a.panic > 0 && Math.random() < dt * 0.06) kit.say(a, cry(a, 'quake'));
      kit.hurt();
    } else for (const v of traffic.fleet) if (v.body && v.body.rotation.x) v.body.rotation.x = 0;
    if (on) { const note = shocks.length ? `Đang rung chấn · Đã đổ ${felled} công trình, ${downed} người ngã` : kit.damage ? `Phố tự dọn dẹp sau ${Math.ceil(Math.max(0, kit.mendLeft))} giây` : 'Chạm vào phố để chọn tâm chấn';
      if ($('quakenote').textContent !== note) $('quakenote').textContent = note; }
  }
  function calmDown() {
    env.quake = 0; let n = 0; for (const a of kit.walkers()) { if (a.duck > 0) a.duck = Math.min(a.duck, rand(0.2, 1.2)); if (n < 2 && Math.random() < 0.2 && !a.blow) { kit.say(a, pick(STILL)); n++; } }
  }
  function still() { for (const s of shocks) { s.t = Math.max(s.t, s.dur - 1); s.afters = 0; } }

  // ---- the buttons ------------------------------------------------------------------------------------------------------------------------------
  function setOn(yes) { on = yes; document.body.classList.toggle('quake', yes); $('quakekit').hidden = !yes; $('quake').setAttribute('aria-pressed', yes); $('quake').textContent = yes ? 'Xong, thôi động đất' : 'Động đất'; if (!yes) still(); else { felled = 0; downed = 0; } }
  $('quake').onclick = () => setOn(!on);
  $('quaker').onclick = () => { const c = ctx.cam.now; shake(c.x + rand(-8, 8), c.z + rand(-6, 6)); };
  $('still').onclick = still;
  $('quakefix').onclick = () => kit.mend();
  const level = $('quakemag'); level.oninput = () => { mag = level.value / 100; }; mag = level.value / 100;
  kit.onMend.push(() => { cracks = []; drawCracks(0); });
  /** A touch on the town while the panel is open: the quake starts there. */
  function tap(o) {
    if (!on || !o) return false; const p = o.ground || o.water || o.bridge || (o.at && [o.at[0], o.at[2]]) || (o.actor && [o.actor.pos.x, o.actor.pos.z]) || (o.car && [o.car.pos.x, o.car.pos.z]) || (o.place && [o.place.mid[0], o.place.mid[2]]);
    if (!p) return false; shake(p[0], p[1]); return true;
  }
  return { step, tap, shake, still, setOn, at, get on() { return on; }, get shocks() { return shocks; }, get cracks() { return cracks; }, get felled() { return felled; }, get downed() { return downed; } };
}
