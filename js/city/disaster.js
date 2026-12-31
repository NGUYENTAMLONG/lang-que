// Meteors on the city, for the free view only (not the role play). Pins stand over chosen spots; touch one and a burning rock
// comes down on it: a flash, the page shakes, a ring of dust runs out, the buildings near it lean, tear into paper scraps and fold
// flat, people run screaming, cars are thrown on their backs. Smoke and flames stay on the ruins until the picture mends itself
// (MEND seconds after the last blast) or "Dựng lại phố" is pressed. Everything is cut paper: scraps, blocks, flat flames, puffs.
import * as THREE from 'three';
import { onWater } from './map.js';
import { cry } from './cries.js';

const $ = (id) => document.getElementById(id), rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], PI = Math.PI;
const R = 9, FALL = 2.4, MEND = 30, G = 20;   // blast radius, seconds in the sky, seconds before the picture mends, gravity
/** Where the pins stand: a place of the map by its key, or [key, name, x, z, pin height] for open ground. */
const SPOTS = [['square', 'Quảng trường', 2.8, 20.6, 2.5], ['lake', 'Giữa hồ', 1.6, -5.4, 2], ['cross', 'Ngã tư Hồ Đông', 23, 10, 2.5], 'mall', 'bank', 'hotel', 'cine', 'w2', 'ne', 's2', 'dieu', 'nw2', 'over', 'ham', ['bitexco', 'Tháp Bitexco', -6.5, -42.8, 24]];
const FIRE = ['#ffd257', '#ffb03a', '#ff8a2a', '#ff5a1f', '#e8361a', '#fff2b0'], SMOKE = ['#3a3532', '#4a4440', '#5c5550', '#6e6762'], DUST = ['#bfae92', '#a89a84', '#c9b9a0', '#97897a'];

export function buildDisaster(H, V, env, cast, traffic, ctx) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, _o = new THREE.Object3D(), _c = new THREE.Color(), _v = new THREE.Vector3(), cv = H.renderer.domElement;
  const spots = SPOTS.map((s) => { if (Array.isArray(s)) { const [key, name, x, z, y] = s; return { key, name, x, z, y }; } const q = V.places[s]; return q && { key: s, name: q.name, x: q.mid[0], z: q.mid[2], y: q.mid[1] + 1.2 }; }).filter(Boolean);

  // ---- the pieces: one instanced mesh each, a ring of slots reused oldest first ------------------------------------------------------------
  function pool(geo, mat, n, shadow = false) {
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = shadow; _o.scale.setScalar(0); _o.updateMatrix();
    for (let i = 0; i < n; i++) { m.setMatrixAt(i, _o.matrix); m.setColorAt(i, _c.set('#fff')); } H.scene.add(m); const P = []; let k = 0;
    return { m, P, add(o, col) { const i = k; k = (k + 1) % n; P[i] = { i, t: 0, ...o }; m.setColorAt(i, _c.set(col)); m.instanceColor.needsUpdate = true; return P[i]; } };
  }
  const scrap = new THREE.Shape([[-0.5, -0.32], [0.05, -0.5], [0.5, -0.24], [0.38, 0.36], [-0.1, 0.5], [-0.46, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)));
  const flame = new THREE.Shape(); flame.moveTo(0, 1.25); flame.quadraticCurveTo(0.55, 0.5, 0.34, 0.12); flame.quadraticCurveTo(0, -0.14, -0.34, 0.12); flame.quadraticCurveTo(-0.55, 0.5, 0, 1.25);
  const paperMat = (o) => new THREE.MeshLambertMaterial({ map: H.paper.map, ...o });
  const shards = pool(new THREE.ShapeGeometry(scrap), paperMat({ side: THREE.DoubleSide }), 900, true);
  const blocks = pool(new THREE.BoxGeometry(1, 1, 1), paperMat({}), 260, true);
  const fires = pool(new THREE.ShapeGeometry(flame, 6).translate(0, -0.3, 0), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), 420);
  const puffs = pool(new THREE.CircleGeometry(0.5, 9), paperMat({ side: THREE.DoubleSide }), 420);
  const light = new THREE.PointLight('#ff8a3a', 0, 70, 1.3); light.position.set(0, -50, 0); H.scene.add(light);   // here from the start: a light added later recompiles every material

  // ---- the falling rock, its warning ring and its shadow; the ring of dust; the craters ------------------------------------------------------
  const rockGeo = new THREE.IcosahedronGeometry(2, 0), rockMat = new THREE.MeshLambertMaterial({ color: '#4a3a2e', emissive: '#ff5a1a', emissiveIntensity: 0.55, flatShading: true });
  const auraMat = new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const ringGeo = new THREE.RingGeometry(2.3, 3, 40).rotateX(-PI / 2), shadeGeo = new THREE.CircleGeometry(3, 32).rotateX(-PI / 2), waveGeo = new THREE.RingGeometry(0.9, 1, 64).rotateX(-PI / 2);
  const flat = (geo, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o })); H.scene.add(m); return m; };
  const rocks = [], waves = [], craters = [], emitters = [], falls = [], wrecks = [], blown = [], later = [], onMend = [];
  let shake = 0, flash = 0, mendT = 0, on = false, damage = false;
  const jag = (r, k, n = 18, off = 0) => new THREE.Shape(Array.from({ length: n }, (_, i) => { const a = (i + off) / n * PI * 2, q = r * (1 - k + k * 2 * Math.random()); return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); }));
  const layer = (geo, mat, y, k) => { const m = new THREE.Mesh(geo.rotateX(-PI / 2), mat); m.position.y = y; m.receiveShadow = true; mat.polygonOffset = true; mat.polygonOffsetFactor = -1 - k; mat.polygonOffsetUnits = -4 - k; return m; };
  function crater(x, z) {
    const g = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: '#ff7a2a', toneMapped: false }); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6;
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + rand(-0.2, 0.2), l = rand(4.4, 6.6), w = rand(0.4, 0.8); g.add(layer(new THREE.ShapeGeometry(new THREE.Shape([[0, -w], [l, 0], [0, w]].map(([u, v]) => new THREE.Vector2(Math.cos(a) * u - Math.sin(a) * v, Math.sin(a) * u + Math.cos(a) * v)))), new THREE.MeshLambertMaterial({ color: '#4d3d30' }), 0.04, 0)); }   // soot thrown out in rays
    g.add(layer(new THREE.ShapeGeometry(jag(3.7, 0.12)), new THREE.MeshLambertMaterial({ color: '#7a6248' }), 0.045, 1), layer(new THREE.ShapeGeometry(jag(2.9, 0.16)), new THREE.MeshLambertMaterial({ color: '#3a2c22' }), 0.05, 2), layer(new THREE.ShapeGeometry(jag(1.9, 0.2)), new THREE.MeshLambertMaterial({ color: '#1e1612' }), 0.055, 3));
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + rand(-0.3, 0.3), pts = []; let r = 0.7, b = a; while (r < rand(2.6, 4.2)) { pts.push([Math.cos(b) * r, Math.sin(b) * r]); r += 0.45; b += rand(-0.25, 0.25); }      // glowing cracks
      const s = new THREE.Shape([...pts.map(([u, v], j) => new THREE.Vector2(u - Math.sin(a) * 0.09 * (1 - j / pts.length), v + Math.cos(a) * 0.09 * (1 - j / pts.length))), ...pts.reverse().map(([u, v]) => new THREE.Vector2(u, v))]); g.add(layer(new THREE.ShapeGeometry(s), glow, 0.06, 4)); }
    g.add(layer(new THREE.ShapeGeometry(jag(1.05, 0.25, 12)), glow, 0.062, 5)); H.scene.add(g);
    for (let i = 0; i < 26; i++) { const a = rand(0, PI * 2), r = rand(2.2, 3.6), s = rand(0.3, 0.75); rest(blocks.add({ x: x + Math.cos(a) * r, y: s * 0.4, z: z + Math.sin(a) * r, s, sy: s * rand(0.5, 1), ry: rand(0, 6), rx: rand(-0.4, 0.4), rz: rand(-0.4, 0.4) }, pick(['#7a6248', '#5c4a3a', '#9a8468', '#6b6b66']))); }
    craters.push({ g, glow, t: 0, k: 1 });
  }

  // ---- what happens -------------------------------------------------------------------------------------------------------------------
  const rest = (p) => { p.still = true; return p; };
  const say = (a, line) => ctx.say(line, () => [a.pos.x, a.pos.y + a.P.h * a.s + a.hop + 0.3, a.pos.z]);
  const walkers = () => cast.actors.filter((a) => !a.hidden && !a.swan && !a.drive && !a.hero && a.h.group.visible && a.kind !== 'boat');
  const away = (a, x, z, k = 1) => { const dx = a.pos.x - x, dz = a.pos.z - z, d = Math.hypot(dx, dz) || 1, far = rand(14, 22) * k; return [Math.max(-60, Math.min(60, a.pos.x + dx / d * far)), Math.max(-60, Math.min(54, a.pos.z + dz / d * far))]; };
  function panic(x, z, inner) {
    const near = walkers().map((a) => [a, Math.hypot(a.pos.x - x, a.pos.z - z)]).filter(([, d]) => d < 34 && d >= inner).sort((p, q) => p[1] - q[1]);
    near.forEach(([a], i) => later.push({ t: rand(0.1, 0.9), f: () => { if (a.blow) return; a.jump = 1; a.panic = 10; cast.target(a, ...away(a, x, z), 'flee'); if (i < 3) say(a, cry(a, 'meteor')); } }));
  }
  /** One rock, from up and to the left of the view, onto (x, z). */
  function drop(x, z, glide = true) {
    const c = H.camera.position, ray = new THREE.Vector3(rand(-0.95, -0.6), 0.95, 0.5).unproject(H.camera).sub(c).normalize(), up = 24 + Math.random() * 10, k = (up - c.y) / ray.y;
    const from = k > 0 && k < 160 ? c.clone().addScaledVector(ray, k) : c.clone().addScaledVector(ray, 45); if (glide && !ctx.cam.following) Object.assign(ctx.cam.want, { x, z: Math.max(-20, z) });   // glide over to watch (not past the north edge: the page ends there)
    const rock = new THREE.Group(), aura = new THREE.Mesh(rockGeo, auraMat); rock.add(new THREE.Mesh(rockGeo, rockMat), aura); aura.scale.setScalar(1.45); H.scene.add(rock);
    rocks.push({ x, z, t: 0, from, to: new THREE.Vector3(x, 0.6, z), rock, aura, ring: flat(ringGeo, { color: '#e8361a' }), shade: flat(shadeGeo, { color: '#1a0e08', opacity: 0 }) });
    rocks.at(-1).ring.position.set(x, 0.08, z); rocks.at(-1).shade.position.set(x, 0.07, z);
    env.alarm = Math.max(env.alarm || 0, 14); ctx.sound.play('thunder', { at: [x, z], k: 0.35, reach: 120 }); ctx.sound.play('whoosh', { k: 0.3, wait: FALL - 0.5 }); panic(x, z, 0);
  }
  function hinges() {   // everything that stands on a hinge and may fall, but the people, the traffic and the rainbow
    const skip = new Set([...cast.actors.map((a) => a.h), ...traffic.fleet.map((v) => v.h), V.rainbow, V.pit?.h, ...V.towers.map((t) => t.h)]);   // the underpass is dug in: it never folds
    return H.hinges.filter((h) => !skip.has(h) && h.group.parent === H.scene);
  }
  function palette(h) {
    if (h.colors) return h.colors; const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 3; const out = ['#f6efe0', '#e9dfc8'];
    h.group.traverse((m) => { const im = m.material?.map?.image; if (out.length < 9 && im instanceof HTMLCanvasElement) { g.drawImage(im, 0, 0, 3, 3); const d = g.getImageData(0, 0, 3, 3).data; for (const i of [0, 16, 32]) out.push(`rgb(${d[i]},${d[i + 1]},${d[i + 2]})`); } });
    return (h.colors = out);
  }
  /** Something tall gives way: it leans from the blast, sheds scraps and blocks, folds flat, and smokes and burns till mended. */
  function topple(h, x0, z0, ux, uz, top, r, push, burn) {
    if (h.broken) return; h.broken = h.manual = true; damage = true; falls.push({ h, ux, uz, t: 0, top });
    const cols = palette(h), n = Math.round(Math.min(110, Math.max(top > 4 ? 24 : 8, top * r * 1.6)));
    for (let i = 0; i < n; i++) { const y = rand(0.3, top), s = rand(0.45, 1.3) * Math.min(1.4, 0.5 + r * 0.15), out = push * rand(0.5, 1.2), lift = rand(2, 7) * (0.4 + y / top); later.push({ t: rand(0, 0.5) * (y / top), f: () => shards.add({ x: x0 + rand(-r, r) * 0.7, y, z: z0 + rand(-r, r) * 0.7, vx: ux * out + rand(-2.5, 2.5), vy: lift, vz: uz * out + rand(-2.5, 2.5), sx: s, sy: s * rand(0.5, 1.1), rx: rand(0, 6), ry: rand(0, 6), rz: rand(0, 6), wx: rand(-7, 7), wy: rand(-5, 5), wz: rand(-7, 7), fl: rand(1.5, 3.5) }, pick(cols)) }); }
    for (let i = 0; i < Math.min(18, n / 5); i++) { const s = rand(0.35, 0.95); blocks.add({ x: x0 + rand(-r, r) * 0.6, y: rand(0.5, top * 0.8), z: z0 + rand(-r, r) * 0.6, vx: ux * push * rand(0.3, 0.8) + rand(-2, 2), vy: rand(1, 5), vz: uz * push * rand(0.3, 0.8) + rand(-2, 2), s, sy: s * rand(0.6, 1), rx: 0, ry: rand(0, 6), rz: 0, wx: rand(-6, 6), wz: rand(-6, 6) }, pick(cols)); }
    for (let i = 0; i < Math.min(16, 4 + top); i++) { const a = rand(0, PI * 2), v = rand(1.5, 4); puffs.add({ x: x0 + Math.cos(a) * r * 0.5, y: rand(0.4, 1.2), z: z0 + Math.sin(a) * r * 0.5, vx: Math.cos(a) * v, vy: rand(0.2, 0.8), vz: Math.sin(a) * v, s0: 1, s1: rand(2.6, 4.2), life: rand(3, 5) }, pick(DUST)); }
    if (top > 3) emitters.push({ x: x0, z: z0, r: r * 0.5, smoke: 2 + top * 0.15, fire: burn ? 5 + top * 0.3 : 0, acc: 0, facc: 0 });
    ctx.sound.play('thud', { at: [x0, z0], k: 0.4, reach: 90 }); ctx.sound.play('rustle', { at: [x0, z0], k: 0.35, wait: 0.15, reach: 90 });
  }
  function blast(x, z) {
    const wet = onWater(x, z, 0.5); flash = calm ? 0.3 : 1; shake = calm ? 0 : 1; light.position.set(x, 4, z); light.intensity = 160;
    ctx.sound.play('boom', { at: [x, z], k: 0.9, reach: 140 }); ctx.sound.play('thunder', { at: [x, z], k: 0.6, reach: 140, wait: 0.1 }); if (wet) ctx.sound.play('splash', { at: [x, z], k: 0.9, reach: 140 });
    for (const [o, d, c] of [[0, 1, '#fff3d6'], [0.25, 0.7, wet ? '#e8f4f0' : '#c9b394']]) { const m = flat(waveGeo, { color: c, opacity: 0.9 }); m.position.set(x, 0.1, z); waves.push({ m, t: -o, k: d }); }
    // the fireball, the column of smoke, the earth thrown up (or water, on the lake)
    for (let i = 0; i < 60; i++) { const a = rand(0, PI * 2), v = rand(1, 9); fires.add({ x, y: rand(0.5, 3), z, vx: Math.cos(a) * v, vy: rand(4, 15), vz: Math.sin(a) * v, s: rand(2.6, 5.2), life: rand(0.6, 1.3), r: rand(-0.4, 0.4) }, pick(FIRE)); }
    for (let i = 0; i < 40; i++) { const a = rand(0, PI * 2), v = rand(0, 2); puffs.add({ x: x + rand(-1.5, 1.5), y: rand(1, 4), z: z + rand(-1.5, 1.5), vx: Math.cos(a) * v, vy: rand(4, 10), vz: Math.sin(a) * v, s0: rand(2, 3), s1: rand(6, 10), life: rand(5, 8) }, pick(wet ? ['#eef3ee', '#d9e4e0', '#c3d3d0'] : SMOKE)); }
    for (let i = 0; i < 44; i++) { const a = rand(0, PI * 2), v = rand(6, 14); puffs.add({ x: x + Math.cos(a) * 1.5, y: rand(0.3, 1.4), z: z + Math.sin(a) * 1.5, vx: Math.cos(a) * v, vy: rand(0, 0.8), vz: Math.sin(a) * v, s0: 1.6, s1: rand(4, 6.5), life: rand(3.5, 6) }, pick(wet ? ['#e8f0ec', '#cfdcd8'] : DUST)); }
    if (wet) { for (let i = 0; i < 70; i++) { const a = rand(0, PI * 2), v = rand(1, 6), s = rand(0.3, 0.7); shards.add({ x, y: 0.5, z, vx: Math.cos(a) * v, vy: rand(8, 17), vz: Math.sin(a) * v, sx: s, sy: s, rx: 0, ry: 0, rz: 0, wx: rand(-6, 6), wy: 0, wz: rand(-6, 6), fl: 0, drop: true }, pick(['#dff0f0', '#bfe0e4', '#9cc8d0', '#ffffff'])); }
      for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; ctx.sky.ripple(x + Math.cos(a) * rand(1, 5), z + Math.sin(a) * rand(1, 4), rand(1, 3)); } }
    else { crater(x, z); for (let i = 0; i < 60; i++) { const a = rand(0, PI * 2), v = rand(3, 10), s = rand(0.25, 0.7); blocks.add({ x, y: 0.6, z, vx: Math.cos(a) * v, vy: rand(5, 13), vz: Math.sin(a) * v, s, sy: s * rand(0.6, 1), rx: 0, ry: rand(0, 6), rz: 0, wx: rand(-8, 8), wz: rand(-8, 8) }, pick(['#7a6248', '#5c4a3a', '#9a8468', '#6b6b66', '#3a3532'])); }
      emitters.push({ x, z, r: 1.6, smoke: 6, fire: 12, acc: 0, facc: 0 }); }
    // what stands near it falls, later the farther it is
    for (const t of V.towers) { const d = Math.hypot(t.x - x, t.z - z); if (d - t.r * 0.6 < R) { const ux = (t.x - x) / (d || 1), uz = (t.z - z) / (d || 1); later.push({ t: d / 30, f: () => topple(t.h, t.x, t.z, ux, uz, t.top, t.r, 7 * (1.3 - d / (R + t.r)), Math.random() < 0.7) }); } else if (d < R + 14) later.push({ t: d / 30, f: () => { t.h.spring.v += 1.4; t.h.spring.atRest = false; } }); }
    for (const h of hinges()) { const p = h.group.position, d = Math.hypot(p.x - x, p.z - z); if (d < R * 0.95) { const ux = (p.x - x) / (d || 1), uz = (p.z - z) / (d || 1); later.push({ t: d / 30, f: () => { topple(h, p.x, p.z, ux, uz, 3, 1, 5, false); if (V.trees.some((q) => q.h === h)) ctx.sky.leaves(p.x, 3, p.z, { count: 22 }); } }); } else if (d < R + 10) later.push({ t: d / 30, f: () => { h.spring.v += 1.8; h.spring.atRest = false; } }); }
    for (const v of traffic.fleet) { if (v.wreck || !v.h.group.visible) continue; const d = Math.hypot(v.pos.x - x, v.pos.z - z); if (d > R * 1.35) continue; const ux = (v.pos.x - x) / (d || 1), uz = (v.pos.z - z) / (d || 1), k = 1.4 - d / (R * 1.35), vy = rand(8, 12) * k + 3, roll = v.box ? pick([PI / 2, -PI / 2, PI]) : pick([PI / 2, -PI / 2]), tall = v.box ? Math.max(...v.K.top.map((q) => q[1])) : 0;
      v.wreck = { vx: ux * rand(6, 10) * k, vy, vz: uz * rand(6, 10) * k, T: 2 * vy / G, roll: roll + pick([0, 2 * PI]), rest: roll === PI ? tall : v.box ? v.w / 2 : 0.06, rest0: roll, y0: v.pos.y, t: 0, yaw: v.h.group.rotation.y }; v.h.group.rotation.order = 'YXZ'; v.v = 0; wrecks.push(v); damage = true; }
    for (const a of walkers()) { const d = Math.hypot(a.pos.x - x, a.pos.z - z); if (d > R * 1.2) continue; const ux = (a.pos.x - x) / (d || 1), uz = (a.pos.z - z) / (d || 1), k = 1.3 - d / (R * 1.2);
      knock(a, ux * rand(5, 9) * k, rand(5, 8) * k + 2, uz * rand(5, 9) * k); if (Math.random() < 0.4) say(a, pick(['Á á á!', 'Ối!', 'Cứu với!', 'Nổ rồi!'])); }
    panic(x, z, R * 1.2); env.alarm = Math.max(env.alarm || 0, 12); mendT = MEND;
  }
  /** Off their feet: thrown (vx, vy, vz), down on the ground a while, then up and running. */
  function knock(a, vx, vy, vz) { if (a.blow) return; a.blow = { vx, vy, vz, t: 0, down: 0, side: Math.random() < 0.5 ? -1 : 1 }; a.mode = 'idle'; a.t = 99; blown.push(a); }
  /** The picture mends itself: the scraps fade, the craters close, everything stands up again one after another. */
  function mend() {
    for (const f of onMend) f();
    for (const p of [...shards.P, ...blocks.P]) if (p && !p.gone) p.fade = p.fade ?? 1;
    emitters.length = 0; for (const c of craters) c.closing = true; for (const r of rocks) r.t = 99;
    let i = 0; for (const h of H.hinges) if (h.broken) { h.broken = h.manual = false; h.group.rotation.x = h.group.rotation.z = 0; H.fold(h, true, 0.3 + i++ * 0.08); }
    falls.length = 0; for (const v of wrecks) { v.wreck = null; v.h.group.rotation.set(0, v.yaw ?? 0, 0, 'XYZ'); v.gone = true; v.s = 0; v.v = 0; } wrecks.length = 0;
    env.alarm = 0; damage = false; mendT = 0; if (i) ctx.sound.play('chime', { k: 0.3 });
  }

  // ---- every frame ------------------------------------------------------------------------------------------------------------------------------
  function bill(p, s, sy = s) { _o.position.set(p.x, p.y, p.z); _o.quaternion.copy(H.camera.quaternion); _o.rotateZ(p.r || 0); _o.scale.set(s, sy, s); _o.updateMatrix(); }
  function step(dt, t) {
    if (on && ctx.quest.on) setOn(false);
    for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) { const f = later[i].f; later.splice(i, 1); f(); }
    if (env.alarm > 0) env.alarm -= dt;
    for (const r of [...rocks]) {
      r.t += dt; const u = Math.min(1, r.t / FALL), e = 0.3 * u + 0.7 * u * u; r.rock.position.lerpVectors(r.from, r.to, e); r.rock.rotation.set(t * 3, t * 2.2, t * 1.4); r.aura.scale.setScalar(1.4 + Math.sin(t * 30) * 0.12);
      r.ring.material.opacity = 0.45 + 0.45 * Math.sin(t * 12); r.ring.scale.setScalar(1.2 - u * 0.5); r.shade.material.opacity = u * u * 0.45; r.shade.scale.setScalar(0.4 + u);
      for (let k = 0; k < 4; k++) fires.add({ x: r.rock.position.x + rand(-1.2, 1.2), y: r.rock.position.y + rand(-1.2, 1.2), z: r.rock.position.z + rand(-1.2, 1.2), vx: 0, vy: 0, vz: 0, s: rand(2.2, 3.6), life: rand(0.35, 0.6), r: rand(-1, 1) }, pick(FIRE));
      for (let k = 0; k < 2; k++) puffs.add({ x: r.rock.position.x + rand(-0.6, 0.6), y: r.rock.position.y + rand(-0.6, 0.6), z: r.rock.position.z + rand(-0.6, 0.6), vx: 0, vy: 0.3, vz: 0, s0: 1.8, s1: rand(3.6, 5), life: rand(1.8, 3) }, pick(SMOKE));
      if (u >= 1) { H.scene.remove(r.rock, r.ring, r.shade); rocks.splice(rocks.indexOf(r), 1); if (r.t < FALL + 1) blast(r.x, r.z); }
    }
    for (const w of [...waves]) { w.t += dt; const u = w.t / 0.9; if (u < 0) continue; w.m.scale.setScalar(1 + u * 30 * w.k); w.m.material.opacity = Math.max(0, 0.9 * (1 - u)); if (u >= 1) { H.scene.remove(w.m); waves.splice(waves.indexOf(w), 1); } }
    for (const c of [...craters]) { c.t += dt; c.glow.color.set('#ff7a2a').lerp(_c.set('#2a1b14'), Math.min(1, c.t / 9)); if (c.closing) { c.k -= dt * 0.8; c.g.scale.setScalar(Math.max(0.001, c.k)); if (c.k <= 0) { H.scene.remove(c.g); craters.splice(craters.indexOf(c), 1); } } }
    for (const f of [...falls]) { f.t += dt; const h = f.h, lean = f.t < 0.35 ? f.t / 0.35 * 0.38 : Math.max(0, 0.38 - (f.t - 0.35) * 0.4), yaw = h.group.rotation.y, lx = f.ux * Math.cos(yaw) - f.uz * Math.sin(yaw), lz = f.ux * Math.sin(yaw) + f.uz * Math.cos(yaw), j = f.t < 0.45 ? Math.sin(f.t * 70) * 0.03 : 0;
      h.group.rotation.order = 'YXZ'; h.group.rotation.x = lz * lean + j; h.group.rotation.z = -lx * lean - j; if (f.t > 0.3 && !f.down) { f.down = true; H.fold(h, false, 0); h.update(0); h.spring.v = -3; } if (f.t > 1.4) falls.splice(falls.indexOf(f), 1); }
    for (const v of wrecks) { const w = v.wreck; if (!w || w.done) continue; w.t += dt; const u = Math.min(1, w.t / w.T); v.pos.x += w.vx * dt * (1 - u * 0.3); v.pos.z += w.vz * dt * (1 - u * 0.3); v.pos.y = w.y0 + w.vy * w.t - G * w.t * w.t / 2 + w.rest * u; v.h.group.rotation.x = w.roll * u;
      if (u >= 1) { w.done = true; v.pos.y = w.rest + 0.04; v.h.group.rotation.x = w.rest0; ctx.sound.play('thud', { at: [v.pos.x, v.pos.z], k: 0.4 }); emitters.push({ x: v.pos.x, z: v.pos.z, y: 0.6, r: 0.6, smoke: 1.5, fire: Math.random() < 0.6 ? 3 : 0, acc: 0, facc: 0 }); } }
    for (const a of [...blown]) { const b = a.blow, c = a.P.card; b.t += dt;
      if (!b.down) { a.pos.x += b.vx * dt; a.pos.z += b.vz * dt; b.vy -= G * dt; a.hop = Math.max(0, a.hop + b.vy * dt); c.rotation.z = b.side * Math.min(PI / 2, b.t * 5); if (a.hop === 0 && b.vy < 0) b.down = 0.01; }
      else { b.down += dt; c.rotation.z = b.side * PI / 2 * Math.max(0, Math.min(1, (2.2 - b.down) / 0.4)); if (b.down > 2.2) { a.blow = null; blown.splice(blown.indexOf(a), 1); a.panic = 10; cast.target(a, ...away(a, a.pos.x - b.vx, a.pos.z - b.vz), 'flee'); } } }
    for (const a of cast.actors) if (a.panic > 0 && (a.panic -= dt) <= 0) a.panic = 0;
    // the pieces
    for (const p of shards.P) { if (!p || p.gone || p.float) continue; p.t += dt; let s = 1;   // floating ones are flood.js's
      if (!p.still) { p.vy = Math.max(p.drop ? -30 : -5.5, p.vy - (p.drop ? G : 9) * dt); const drag = p.drop ? 0 : 1.1; p.vx *= 1 - drag * dt; p.vz *= 1 - drag * dt; p.x += (p.vx + Math.sin(p.t * p.fl * 2) * p.fl * 0.4) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt;
        if (p.y <= 0.05 && p.vy < 0) { if (p.drop || onWater(p.x, p.z)) { p.gone = true; if (Math.random() < 0.15) ctx.sky.ripple(p.x, p.z, 0.5); s = 0; } else { rest(p); p.y = 0.05 + Math.random() * 0.03; p.rx = -PI / 2 + rand(-0.15, 0.15); p.rz = 0; } } }
      if (p.fade !== undefined) { p.fade -= dt * 0.8; s = Math.max(0, p.fade); if (s === 0) p.gone = true; }
      _o.position.set(p.x, p.y, p.z); _o.rotation.set(p.rx, p.ry, p.rz); _o.scale.set(p.sx * s, p.sy * s, s); if (p.gone) _o.scale.setScalar(0); _o.updateMatrix(); shards.m.setMatrixAt(p.i, _o.matrix); }
    for (const p of blocks.P) { if (!p || p.gone || p.float) continue; let s = 1;
      if (!p.still) { p.vy -= G * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; p.rz += p.wz * dt; if (p.y <= p.sy * 0.5 && p.vy < 0) { if (onWater(p.x, p.z)) { p.gone = true; ctx.sky.ripple(p.x, p.z, 0.7); } else if (p.vy < -5) { p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; p.y = p.sy * 0.5; } else { rest(p); p.y = p.sy * 0.45; p.rx = rand(-0.3, 0.3); p.rz = rand(-0.3, 0.3); } } }
      if (p.fade !== undefined) { p.fade -= dt * 0.8; s = Math.max(0, p.fade); if (s === 0) p.gone = true; }
      _o.position.set(p.x, p.y, p.z); _o.rotation.set(p.rx, p.ry, p.rz); _o.scale.set(p.s * s, p.sy * s, p.s * s); if (p.gone) _o.scale.setScalar(0); _o.updateMatrix(); blocks.m.setMatrixAt(p.i, _o.matrix); }
    for (let i = emitters.length - 1; i >= 0; i--) if ((emitters[i].life -= dt) <= 0) emitters.splice(i, 1);   // life: undefined burns till mended
    for (const e of emitters) { e.acc += e.smoke * dt; e.facc += e.fire * dt;
      while (e.acc > 1) { e.acc--; puffs.add({ x: e.x + rand(-e.r, e.r), y: (e.y ?? 0.4) + 0.4, z: e.z + rand(-e.r, e.r), vx: env.wind * 1.2, vy: rand(1.2, 2.4), vz: rand(-0.2, 0.2), s0: rand(0.6, 1.1), s1: rand(2.2, 3.6), life: rand(3.5, 5.5) }, pick(SMOKE)); }
      while (e.facc > 1) { e.facc--; fires.add({ x: e.x + rand(-e.r, e.r), y: (e.y ?? 0) + rand(0.2, 0.6), z: e.z + rand(-e.r, e.r), vx: 0, vy: rand(0.6, 1.8), vz: 0, s: rand(0.7, 1.5), life: rand(0.5, 0.9), r: rand(-0.3, 0.3) }, pick(FIRE)); } }
    for (const p of fires.P) { if (!p || p.gone) continue; p.t += dt; const u = p.t / p.life; if (u >= 1) { p.gone = true; _o.scale.setScalar(0); _o.updateMatrix(); fires.m.setMatrixAt(p.i, _o.matrix); continue; }
      p.vx *= 1 - 2 * dt; p.vz *= 1 - 2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = p.s * Math.sin(Math.min(1, u * 3 + 0.2) * PI / 2) * (1 - u * u) * (0.85 + 0.15 * Math.sin(p.t * 40 + p.i)); bill(p, s * 0.8, s); fires.m.setMatrixAt(p.i, _o.matrix); }
    for (const p of puffs.P) { if (!p || p.gone) continue; p.t += dt; const u = p.t / p.life; if (u >= 1) { p.gone = true; _o.scale.setScalar(0); _o.updateMatrix(); puffs.m.setMatrixAt(p.i, _o.matrix); continue; }
      p.vx *= 1 - 1.4 * dt; p.vz *= 1 - 1.4 * dt; p.vy *= 1 - 0.3 * dt; p.x += (p.vx + env.wind * 0.6) * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = (p.s0 + (p.s1 - p.s0) * Math.sqrt(u)) * Math.min(1, (1 - u) * 4); p.r = (p.r ?? Math.random() * 6) + dt * 0.3; bill(p, s); puffs.m.setMatrixAt(p.i, _o.matrix); }
    for (const q of [shards, blocks, fires, puffs]) if (q.P.some((p) => p && (!p.gone || !p.flushed))) { q.m.instanceMatrix.needsUpdate = true; for (const p of q.P) if (p?.gone) p.flushed = true; }
    // the flash, the light of the blast, the shaking page
    flash = Math.max(0, flash - dt * 1.6); $('flash').style.opacity = (flash * flash).toFixed(3); light.intensity *= Math.exp(-dt * 2.2); if (light.intensity < 1) light.intensity = 0; else if (emitters.length) light.intensity += Math.sin(t * 23) * 1.5;
    shake = Math.max(0, shake - dt * 1.3); cv.style.transform = shake > 0 ? `translate(${(Math.random() - 0.5) * 18 * shake}px,${(Math.random() - 0.5) * 14 * shake}px) scale(${1 + 0.03 * shake})` : '';
    if (damage && !rocks.length && !(env.flood > 0) && (mendT -= dt) <= 0) mend();   // not while the streets are under water
    if (on) { box.classList.toggle('busy', rocks.length > 0 || flash > 0 || shake > 0.2); for (const s of spots) { _v.set(s.x, s.y, s.z).project(H.camera); const el = s.el, show = _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05; el.hidden = !show; if (show) el.style.transform = `translate(${(_v.x + 1) / 2 * innerWidth}px,${(1 - _v.y) / 2 * innerHeight}px) translate(-50%,-100%)`; }
      const n = $('doomnote'), txt = damage ? `Phố tự dựng lại sau ${Math.ceil(Math.max(0, mendT))} giây` : 'Chạm vào một ghim để thả thiên thạch'; if (n.textContent !== txt) n.textContent = txt; }
  }

  // ---- the buttons ------------------------------------------------------------------------------------------------------------------------------
  const box = $('rocks');
  for (const s of spots) { const b = document.createElement('button'); b.className = 'pin'; b.setAttribute('aria-label', 'Thả thiên thạch xuống ' + s.name); b.innerHTML = '<i aria-hidden="true"></i><span></span>'; b.lastChild.textContent = s.name; b.onclick = () => drop(s.x, s.z); box.append(b); s.el = b; }
  function setOn(yes) { on = yes; box.hidden = $('doomkit').hidden = !yes; document.body.classList.toggle('doom', yes); $('doom').setAttribute('aria-pressed', yes); $('doom').textContent = yes ? 'Xong, cất thiên thạch' : 'Thiên thạch'; }
  $('doom').onclick = () => setOn(!on);
  $('shower').onclick = () => { const left = spots.filter((s) => s.key !== 'lake').sort(() => Math.random() - 0.5).slice(0, 5); left.forEach((s, i) => later.push({ t: i * 0.9, f: () => drop(s.x, s.z, false) })); };
  $('mend').onclick = () => mend();
  /** What flood.js shares: the paper pieces, the falling, the flash, and the mending. */
  const kit = { shards, blocks, fires, puffs, emitters, wrecks, topple, knock, say, walkers, hinges, palette, rest, onMend, mend, flash: (v) => { flash = Math.max(flash, v); }, hurt: () => { damage = true; mendT = MEND; }, setMend: (s) => { mendT = s; }, get mendLeft() { return mendT; }, get damage() { return damage; } };
  return { step, drop, mend, setOn, spots, kit, get on() { return on; }, get damage() { return damage; } };
}
