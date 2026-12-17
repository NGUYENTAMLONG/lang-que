// The weather and the hours: light by the clock, cloud and rain, wind in everything that bends, and water that moves.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { RIVER_HALF, POND, riverZ } from './village.js';
import { C } from './art.js';

const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const POST = { exposure: 0.9, tint: [1.0, 1.0, 0.99], saturation: 0.98, haze: '#e6d6a6', hazeStart: 60, hazeEnd: 125, hazeAmount: 0.4, vignette: 0.05, vignetteColor: '#2a1608', shadowTint: '#3a2410', shadowLift: 0.02 };
const M = (o, post) => ({ key: '#ffeccf', ki: 2.8, dir: [-0.8, 0.9, 0.55], fill: '#e8e6e0', fi: 0.85, sky: '#fff0da', skyG: '#b09a74', si: 0.42, leak: '#7d6446', wrap: 0.25, glow: 0.3, lamp: 0, ...o, post: { ...POST, ...post } });
const NIGHT = M({ key: '#b4c6ff', ki: 1.15, dir: [-0.55, 0.9, 0.5], fill: '#7890d0', fi: 0.72, sky: '#3a55b4', skyG: '#1c1f36', si: 0.72, leak: '#26368a', wrap: 0.4, glow: 1.8, lamp: 5.5 }, { exposure: 0.94, tint: [0.98, 0.99, 1.04], saturation: 1.12, haze: '#16245a', hazeStart: 50, hazeEnd: 115, hazeAmount: 0.75, vignette: 0.16, vignetteColor: '#0a0c24', shadowTint: '#141c48', shadowLift: 0.04 });
const DAWN = M({ key: '#ffbf9a', ki: 2.6, dir: [-0.9, 0.42, 0.45], fill: '#a0a6dc', fi: 1.0, sky: '#f0c8d4', skyG: '#7a6a80', si: 0.7, leak: '#8a4a6a', glow: 0.8, lamp: 2 }, { exposure: 0.95, tint: [1.04, 0.98, 1.0], haze: '#f0bfb4', hazeAmount: 0.6 });
const DUSK = M({ key: '#ffa877', ki: 3.0, dir: [0.9, 0.42, 0.45], fill: '#7a6cb0', fi: 1.2, sky: '#b49ad0', skyG: '#5a4a78', si: 0.95, leak: '#7a3f7a', glow: 1.15, lamp: 4 }, { exposure: 1.0, tint: [1.04, 0.97, 1.0], saturation: 1.02, haze: '#d88f88', hazeAmount: 0.6, vignette: 0.12, vignetteColor: '#1a1430', shadowTint: '#2a2050', shadowLift: 0.03 });
const CLOCK = [[0, NIGHT], [4.6, NIGHT], [5.7, DAWN], [7.4, M({})], [11.5, M({ key: '#fff0d6', dir: [-0.3, 1, 0.5], ki: 3.1 })], [14.8, M({ key: '#ffeac4', dir: [0.6, 0.9, 0.55] })],
  [16.9, M({ key: '#ffc284', ki: 3.3, dir: [0.85, 0.58, 0.5], fill: '#c4bcd8', sky: '#ffe0bc', leak: '#9a5030', glow: 0.5 }, { tint: [1.03, 0.99, 0.97], haze: '#f0c890', hazeAmount: 0.5 })], [18.3, DUSK], [19.6, NIGHT], [24, NIGHT]];
const blend = (a, b, k) => { if (k <= 0) return a; if (k >= 1) return b; const o = {}; for (const q in a) { const x = a[q], y = b[q]; o[q] = typeof x === 'number' ? lerp(x, y, k) : typeof x === 'string' ? (x === y ? x : P2.mix(x, y, k)) : Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], k)) : blend(x, y, k); } return o; };
const moodAt = (h) => { for (let i = 1; i < CLOCK.length; i++) if (h <= CLOCK[i][0]) return blend(CLOCK[i - 1][1], CLOCK[i][1], smooth(CLOCK[i - 1][0], CLOCK[i][0], h)); return NIGHT; };
const overcast = (m, n) => ({ ...m, key: P2.mix(m.key, '#b9c6cf', 0.7), ki: m.ki * 0.5, fill: P2.mix(m.fill, '#aebccb', 0.5), fi: m.fi * 1.2, sky: P2.mix(m.sky, '#a9bac6', 0.7 * (1 - n)), si: m.si + 0.28 * (1 - n), leak: P2.mix(m.leak, '#3d5266', 0.6), glow: Math.max(m.glow, 0.95), lamp: Math.max(m.lamp, 2.2),
  post: { ...m.post, saturation: m.post.saturation * 0.84, exposure: m.post.exposure * 0.95, tint: m.post.tint.map((v, i) => v * [0.97, 1.0, 1.04][i]), haze: P2.mix(m.post.haze, '#8fa3ad', 0.7), hazeAmount: Math.min(0.85, m.post.hazeAmount + 0.25) } });

const YARD = new THREE.Vector3(0, 1.5, -9);
export const nightAt = (h) => 1 - smooth(4.9, 6.4, h) * (1 - smooth(17.8, 19.5, h));

export function buildSky(H, V, env) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: 2.8, seed: 5, wind: [0.96, 0.22], box: { w: 32, d: 30, h: 5.4 } });
  const rain = life.fallers({ count: 1500, cut: 'streak', streak: true, colors: ['#dfe9ec', '#c3d3da', '#f2f5f2'], size: [0.34, 0.55], fall: [11, 14], sway: 0, wind: 1.6, land: 0.05, day: 0, night: 0 });
  const leaves = life.fallers({ count: 120, colors: [C.leafLight, C.gold, C.leaf, '#d98a4a'], size: [0.15, 0.22], fall: [0.35, 0.6], wind: 0.8, land: 6, day: 0.15, night: 0.1 });
  const fly = life.flyers({ count: 22, colors: ['#fff3c4', '#f2a65a', '#f7d9e0', '#f0c64f'], size: 0.17, roam: 1.5, height: [0.5, 1.2], day: 1, night: 0 });
  life.flyers({ count: 60, glow: 2.6, colors: ['#e8ff8a', '#ffe98a'], size: 0.06, roam: 1.8, height: [0.25, 1.1], day: 0, night: 1 });
  life.flock({ size: 7, every: 22, cross: 14, height: 2.9, wing: 0.42, flap: 2.2, day: 1, night: 0 });
  const clouds = life.cloudShadows({ count: 4, size: [7, 12], alpha: 0.13, speed: 0.45, day: 1, night: 0 });
  const smoke = life.puffs({ at: V.smokes, perEmitter: 5, life: 5.5, rise: 0.42, size: [0.22, 0.6], day: 0, night: 0 });
  const mist = life.mist({ count: 9, size: [6, 9], y: 0.6, alpha: 0.16, day: 0, night: 0.5 });
  const burst = life.bursts({ capacity: 160, cut: 'leaf', size: [0.12, 0.2], gravity: 0.9, colors: [C.leafLight, C.leaf, C.gold] });
  const bloom = life.bursts({ capacity: 60, cut: 'petal', size: [0.22, 0.3], gravity: 2.2, drag: 1.4, colors: ['#c8281a', '#e2402a', '#f2643a', '#9e2016'] });   // kapok flowers, falling whole
  const heart = life.bursts({ capacity: 40, cut: () => { const p = []; for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2; p.push([0.032 * 16 * Math.sin(t) ** 3, 0.032 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } return p; }, size: [0.2, 0.32], gravity: -0.6, drag: 1.2, colors: ['#e8467a', '#f27aa0', '#d81d4a'] });
  const drops = life.bursts({ capacity: 60, cut: 'disc', size: [0.06, 0.1], gravity: 3, colors: ['#e9f4f0', '#bfe0d8'] });
  life.reset(H.target);

  // ---- moving water: pale paper strokes that slide down the river, and rings where a drop or a fish breaks it ------------------
  const RUN = 216, N = 216, shape = new THREE.Shape(); shape.moveTo(-0.5, 0); shape.quadraticCurveTo(0, 0.09, 0.5, 0); shape.quadraticCurveTo(0, -0.02, -0.5, 0);
  const wm = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape, 8).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#f5f2de', side: THREE.DoubleSide }), N); wm.name = 'river'; wm.frustumCulled = false; H.scene.add(wm);
  const strokes = Array.from({ length: N }, () => ({ x: -62 + Math.random() * RUN, o: (Math.random() - 0.5) * 2 * (RIVER_HALF - 0.35), l: 0.8 + Math.random() * 1.6, v: 0.5 + Math.random() * 0.6, p: Math.random() * 6 }));
  const RN = 60, rings = [], rm = new THREE.InstancedMesh(new THREE.RingGeometry(0.84, 1, 22).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#f5f2de', side: THREE.DoubleSide, transparent: true, opacity: 0.75, depthWrite: false }), RN); rm.frustumCulled = false; H.scene.add(rm);
  const ripple = (x, z, R = 1) => { if (rings.length < RN) rings.push({ x, z, R, t: 0 }); };
  const view = new THREE.Frustum(), spot = new THREE.Sphere(new THREE.Vector3(), 9);   // the rice in the picture, and what may throw a shadow into it
  const _m = new THREE.Matrix4(), _o = new THREE.Object3D(), dry = new THREE.Color('#ffffff'), damped = new THREE.Color('#a9b4b4');

  // ---- the state the controls set (env.*T are the wanted values) ----------------------------------------------------------------------
  let flash = 0, nextFlash = 3, wet = 0, n = 0, bowT = -1, peak = 0, dripAcc = 0;
  const fadeBow = (up) => { H.fold(V.rainbow, up, 0); };
  function step(t, dt) {
    n++;
    if (env.auto) env.hour = (env.hour + dt / env.secondsPerHour) % 24;
    env.rain = damp(env.rain, env.rainT, 0.9, dt); env.wind = damp(env.wind, env.windT, 1.4, dt); env.night = nightAt(env.hour);
    wet = damp(wet, env.rain, env.rain > wet ? 0.5 : 0.12, dt);
    const day = 1 - env.night, rainy = smooth(0.06, 0.5, env.rain);
    // lightning: only in the heaviest rain, soft, and never for someone who asked for less motion
    if (env.rain > 0.82 && !calm) { nextFlash -= dt; if (nextFlash <= 0) { flash = 1; env.bolt = (env.bolt || 0) + 1; nextFlash = 4 + Math.random() * 7; } } flash = Math.max(0, flash - dt * 2.4);
    if (n % 2 === 0 || flash > 0 || H.cam.turning) {
      let m = moodAt(env.hour); m = blend(m, overcast(m, env.night), rainy);
      if (flash > 0) m = { ...m, ki: m.ki + 1.6 * flash * flash, key: P2.mix(m.key, '#e6edff', flash) };
      // the village turns under a lamp that stays over the viewer's shoulder, as a model turns on its stand
      const cy = Math.cos(H.cam.yaw), sy = Math.sin(H.cam.yaw), [dx, dy, dz] = m.dir, far = H.cam.dist / 70;
      H.mixMood({ ...m, dir: [dx * cy + dz * sy, dy, dz * cy - dx * sy], post: { ...m.post, hazeStart: m.post.hazeStart * far, hazeEnd: m.post.hazeEnd * far } });
    }
    life.setNight(env.night); life.setWind(0.25 + env.wind * 3.2);
    rain.day = rain.night = smooth(0.03, 1, env.rain); leaves.day = 0.08 + 0.92 * smooth(0.25, 1, env.wind) * (1 - rainy * 0.6); leaves.night = leaves.day * 0.5;
    fly.day = 1 - rainy; clouds.day = (1 - rainy) * day; mist.day = Math.max(0.8 * (smooth(4.5, 5.6, env.hour) - smooth(6.6, 8, env.hour)), rainy * 0.5); mist.night = 0.4;
    const cook = Math.max(smooth(5.2, 6, env.hour) - smooth(7, 8.2, env.hour), smooth(15.6, 16.8, env.hour) - smooth(18.8, 20, env.hour), env.smoke > 0 ? 1 : 0); if (env.smoke > 0) env.smoke -= dt; smoke.day = smoke.night = env.folded ? 0 : cook * (1 - rainy * 0.7);
    H.wind.k = 0.35 + env.wind * 2.5; H.wind.lean = env.wind * 0.075 * (0.97 * Math.cos(H.cam.yaw) - 0.22 * Math.sin(H.cam.yaw));   // leaning as seen from here
    life.update(dt, env.indoors ? YARD : H.target);   // indoors the rain and the birds stay out in the village
    V.sheet.material.color.copy(dry).lerp(damped, wet * 0.75);
    for (const { f, x } of V.flags) f.rotation.y = -0.1 + Math.sin(H.wind.time * 2.1 + x) * (0.12 + env.wind * 0.35), f.rotation.z = Math.sin(H.wind.time * 1.3 + x) * 0.05 - 0.25 * (1 - smooth(0, 0.4, env.wind));
    // the rice: a wave of wind across the paddies
    const wt = H.wind.time, amp = 0.05 + env.wind * 0.2;
    const seen = H.cam.dist * 0.62 + 16, [tx, tz] = H.cam.at; _o.rotation.order = 'YXZ'; view.setFromProjectionMatrix(_m.multiplyMatrices(H.camera.projectionMatrix, H.camera.matrixWorldInverse));
    for (const { im, spots } of V.rice) { let i = 0; for (const [x, z, s, yaw, d, r, y = 0.03] of spots) { spot.center.set(x, y, z); if (Math.hypot(x - tx, z - tz) > seen || !view.intersectsSphere(spot)) continue; const p = clamp(d.p * 1.35 - r * 0.35, 0, 1.12), w = Math.sin(wt * 2.2 - x * 0.28 + z * 0.12) + 0.35 * Math.sin(wt * 5 + r * 6); _o.position.set(x, y * Math.min(1, d.p), z); _o.rotation.set(-Math.PI / 2 * (1 - p) + 0.02, yaw + H.cam.yaw, -H.wind.lean * 1.5 - w * amp); _o.scale.setScalar(s); _o.updateMatrix(); im.setMatrixAt(i++, _o.matrix); } im.count = i; im.instanceMatrix.needsUpdate = true; }
    // water
    const flow = 0.8 + env.rain * 0.9 + env.wind * 0.5;
    strokes.forEach((s, i) => { s.x += s.v * flow * dt; if (s.x > RUN - 62) s.x -= RUN; const k = 0.55 + 0.45 * Math.sin(t * 1.2 + s.p); _o.position.set(s.x, 0.05, riverZ(s.x) + s.o + Math.sin(t * 0.6 + s.p) * 0.08); _o.rotation.set(0, 0, 0); _o.scale.set(s.l * k, 1, 1); _o.updateMatrix(); wm.setMatrixAt(i, _o.matrix); }); wm.instanceMatrix.needsUpdate = true;
    dripAcc += env.rain * 44 * dt; while (dripAcc > 1) { dripAcc--; if (Math.random() < 0.7) { const x = -46 + Math.random() * 190; ripple(x, riverZ(x) + (Math.random() - 0.5) * 2 * (RIVER_HALF - 0.3), 0.42); } else { const a = Math.random() * 6.28, k = Math.sqrt(Math.random()) * 0.85; ripple(POND.x + Math.cos(a) * POND.rx * k, POND.z + Math.sin(a) * POND.rz * k, 0.38); } }
    let shown = 0; for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += dt; if (q.t > 1) { rings.splice(i, 1); continue; } const s = q.R * (0.15 + 0.85 * q.t); _m.makeScale(s, 1, s).setPosition(q.x, 0.06, q.z); rm.setMatrixAt(shown++, _m); } rm.count = shown; rm.instanceMatrix.needsUpdate = true;
    // a rainbow stands up when a daytime rain clears, and lies down again
    peak = env.rain > 0.35 ? 1 : peak;
    if (peak && env.rain < 0.12 && env.rainT < 0.1) { peak = 0; if (day > 0.6) { bowT = 24; V.rainbow.group.visible = true; fadeBow(true); } }
    { const g = V.rainbow.group; g.rotation.y = H.cam.yaw; const k = 24 * H.cam.dist / 70; g.position.x = tx - Math.sin(H.cam.yaw) * k; g.position.z = tz - Math.cos(H.cam.yaw) * k; }   // always across from the viewer, as rainbows are
    if (bowT > 0) { bowT -= dt; if (bowT <= 0 || env.rain > 0.3 || day < 0.4 || env.folded) { bowT = -1; fadeBow(false); } } if (bowT < 0 && V.rainbow.p < 0.04 && V.rainbow.group.visible && V.rainbow.spring.atRest) V.rainbow.group.visible = false;
  }
  return { step, ripple, life, leaves: (x, y, z, o) => burst.spawn([x, y, z], { count: 26, speed: [0.7, 1.5], life: [1.4, 2.6], ...o }), bloom: (x, y, z, o) => bloom.spawn([x, y, z], { count: 2, speed: [0.1, 0.4], life: [5, 7], ...o }), hearts: (x, y, z) => heart.spawn([x, y, z], { count: 9, speed: [0.4, 1], life: [2, 3] }), spray: (x, z) => drops.spawn([x, 0.3, z], { count: 12, speed: [0.5, 1], life: [0.5, 0.9] }) };
}
