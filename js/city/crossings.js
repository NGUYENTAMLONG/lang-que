// The two crossings: an underpass that takes the south avenue's west end down under a planted lid, with a footpath beside the
// road for anybody on foot (Bờm may go down it), and a footbridge over the east street that people climb now and then.
// The underpass is a real hole in the printed ground: ramps, walls and floor are cards below the page. The lid lifts open when
// Bờm walks under it, or for a while when it is touched; rain leaves a puddle at the bottom, a flood fills it.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { C, text } from './art.js';
import { bush } from '../art.js';
import { PIT, OVER, inPit } from './map.js';

const { draw2: D, shade, rgba } = P2, PI = Math.PI, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const CONCRETE = '#cfc8b8', STEEL = '#3f8f86';

// ---- prints ---------------------------------------------------------------------------------------------------------------------
/** The underpass wall, west end at x = 0: concrete panels, white tiles under the lid, grime along the floor. */
function wallArt() {
  const { x0, a, b, x1, D: d } = PIT, A = a - x0, B = b - x0, L = x1 - x0;
  return [[[0, 0], [A, -d], [B, -d], [L, 0]], (P) => {
    P.gradient(shade(CONCRETE, 0.06), shade(CONCRETE, -0.14), 0.5); P.felt(0.7);
    P.layer((g) => { g.fillRect(A, -d + 0.5, B - A, d - 1.1); }, '#e4ebe6', { lip: 0.5 });
    P.draw((g) => { g.fillStyle = rgba('#7a8a86', 0.35); for (let x = A; x < B; x += 0.5) g.fillRect(x, -d + 0.5, 0.025, d - 1.1); for (let y = -d + 0.5; y < -0.6; y += 0.5) g.fillRect(A, y, B - A, 0.025);
      g.fillStyle = rgba('#5a5448', 0.25); for (let x = 1.6; x < L; x += 1.6) if (x < A || x > B) g.fillRect(x, -d, 0.04, d);
      g.strokeStyle = rgba('#3a3530', 0.35); g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, -0.1); g.lineTo(A, -d); g.lineTo(B, -d); g.lineTo(L, -0.1); g.stroke();
      g.fillStyle = C.mustard; for (let x = A + 0.2; x < B; x += 0.8) { g.save(); g.translate(x, -d + 0.25); g.transform(1, 0, 0.6, 1, 0, 0); g.fillRect(0, -0.12, 0.35, 0.24); g.restore(); } });
    P.layer((g) => g.fillRect(-1, -0.3, L + 2, 1), shade(CONCRETE, 0.12), { lip: 0.7 });
  }];
}
/** A piece of the underpass floor, S long: the two lanes, the kerb and the footpath (in steps on a ramp). y runs from the south wall. */
function floorArt(S, steps) {
  const W = PIT.z1 - PIT.z0, y = (z) => PIT.z1 - z;
  return [[[0, 0], [S, 0], [S, W], [0, W]], (P) => {
    P.gradient(C.road, C.roadDark, 0.5); P.felt(0.5);
    P.layer((g) => g.fillRect(-1, y(PIT.f1), S + 2, W), '#b9ae95', { lip: 0.5 }); P.layer((g) => g.fillRect(-1, y(6.6), S + 2, y(PIT.f1) - y(6.6)), C.kerb, { lip: 0.6 });
    P.draw((g) => { g.fillStyle = C.gold; for (let x = 0.4; x < S - 0.6; x += 2.2) g.fillRect(x, y(10) - 0.09, 1.2, 0.18); g.fillStyle = '#f3e7c4'; g.fillRect(-1, y(13.4) + 0.05, S + 2, 0.1); g.fillRect(-1, y(6.6) - 0.2, S + 2, 0.1);
      g.fillStyle = rgba('#3f4348', 0.16); for (let i = 0; i < S * 3; i++) { const lane = i % 2 ? 8.4 : 11.6; D.ell(g, (i * 0.37) % S, y(lane) + Math.sin(i * 7.3) * 0.5, 0.5, 0.2); }
      if (steps) { g.fillStyle = rgba('#5a5040', 0.5); for (let x = 0.2; x < S; x += 0.34) g.fillRect(x, y(PIT.f1), 0.05, W); } });
  }];
}
/** The lid's top: a lawn with a path round it and a bed of flowers. */
const lidTop = (P) => { const { box } = P; P.gradient('#a9c46e', '#8fae5a', 0.5); P.felt(0.8);
  P.layer((g) => { g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, 1.5); g.fillRect(box.x0 - 1, box.y0 + box.h - 0.5, box.w + 2, 1.5); }, '#e3cda0', { lip: 0.6 });
  P.layer((g) => D.ell(g, box.x0 + box.w / 2, box.y0 + box.h / 2, box.w * 0.3, box.h * 0.18), '#7a5a3c', { lip: 0.6 });
  P.draw((g) => { for (let i = 0; i < 70; i++) { const t = i * 2.39996, r = Math.sqrt(i / 70); g.fillStyle = [C.red, C.gold, C.rose, '#fbf7ec'][i % 4]; D.ell(g, box.x0 + box.w / 2 + Math.cos(t) * r * box.w * 0.27, box.y0 + box.h / 2 + Math.sin(t) * r * box.h * 0.16, 0.12, 0.12); } }); };
const lidSide = (P) => { P.gradient(shade(CONCRETE, 0.05), shade(CONCRETE, -0.1), 0.5); P.felt(0.6); P.layer((g) => g.fillRect(-20, 0.1, 40, 0.08), C.teal, { lip: 0.4 }); };
/** The beam over each mouth: the name, two lamps, the height limit, a hazard stripe along its foot. x across the road, 0..W. */
function portalArt() {
  const W = PIT.z1 - PIT.z0, lamps = (g) => { for (const x of [0.8, W - 0.8]) D.ell(g, x, 0.42, 0.2, 0.14); };
  return [[[0, -0.55], [W, -0.55], [W, 0.95], [0, 0.95]], (P) => {
    P.gradient(shade(CONCRETE, 0.08), shade(CONCRETE, -0.12), 0.5); P.felt(0.7);
    P.layer((g) => { for (let x = -0.2; x < W; x += 0.5) { g.beginPath(); g.moveTo(x, -0.55); g.lineTo(x + 0.25, -0.55); g.lineTo(x + 0.5, -0.3); g.lineTo(x + 0.25, -0.3); g.fill(); } }, '#2a2624', { lip: 0.3 });
    P.layer((g) => g.fillRect(-1, -0.55, W + 2, 0.25), C.mustard, { lip: 0.3 });
    P.draw((g) => { g.fillStyle = '#2a2624'; for (let x = -0.2; x < W; x += 0.5) { g.beginPath(); g.moveTo(x, -0.55); g.lineTo(x + 0.25, -0.55); g.lineTo(x + 0.5, -0.3); g.lineTo(x + 0.25, -0.3); g.fill(); } });
    P.layer((g) => D.rect(g, W / 2 - 1.9, 0.08, 3.8, 0.7, 0.08), C.teal, { lip: 0.8 }); P.draw((g) => text(g, 'HẦM CHUI', W / 2, 0.44, 0.46, '#fbf1d8'));
    P.layer((g) => D.ell(g, 1.9, 0.44, 0.3, 0.3), C.red, { lip: 0.6 }); P.draw((g) => { g.fillStyle = '#fbf7ec'; D.ell(g, 1.9, 0.44, 0.22, 0.22); text(g, '3,8m', 1.9, 0.44, 0.13, '#2a2624'); });
    P.layer(lamps, '#5a4a30', { lip: 0.4 }); P.glow((g) => { g.fillStyle = '#ffd88a'; lamps(g); text(g, 'HẦM CHUI', W / 2, 0.44, 0.46, '#fff'); });
  }];
}
/** A railing L long and h high, cut through between its posts. */
function railArt(L, h = 1) {
  const holes = []; for (let x = -L / 2 + 0.12; x + 0.32 < L / 2 - 0.08; x += 0.4) holes.push([[x + 0.07, 0.14], [x + 0.3, 0.14], [x + 0.3, h - 0.18], [x + 0.07, h - 0.18]]);
  return [[[-L / 2, 0], [L / 2, 0], [L / 2, h], [-L / 2, h]], (P) => { const { box } = P; P.gradient(shade(STEEL, 0.15), shade(STEEL, -0.1), 0.5); P.felt(0.5); P.layer((g) => g.fillRect(box.x0 - 1, h - 0.16, box.w + 2, 1), C.gold, { lip: 0.6 }); }, holes];
}
/** The deck's face: a green band, gold lines, its name in the middle. */
function fasciaArt(L) {
  return [[[-L / 2, 0], [L / 2, 0], [L / 2, 0.56], [-L / 2, 0.56]], (P) => { const { box } = P; P.gradient('#2f6f7a', '#245a62', 0.5); P.felt(0.5);
    P.layer((g) => { g.fillRect(box.x0 - 1, 0.05, box.w + 2, 0.05); g.fillRect(box.x0 - 1, 0.46, box.w + 2, 0.05); }, C.gold, { lip: 0.4 });
    P.draw((g) => { text(g, 'CẦU VƯỢT', 0, 0.28, 0.3, '#fbf1d8'); for (const x of [-4.6, 4.6]) { g.fillStyle = '#3f6fb0'; D.ell(g, x, 0.28, 0.17, 0.17); g.fillStyle = '#fbf7ec'; D.ell(g, x, 0.36, 0.035, 0.035); g.fillRect(x - 0.025, 0.18, 0.05, 0.15); } });
    P.glow((g) => text(g, 'CẦU VƯỢT', 0, 0.28, 0.3, '#fff')); }];
}
/** The side of a flight of stairs: a concrete string under a railing cut through, `run` along and `rise` up. */
function stairArt(run, rise) {
  const l = (u) => u * rise / run, holes = []; for (let u = 0.3; u + 0.36 < run - 0.15; u += 0.55) holes.push([[u, l(u) + 0.2], [u + 0.36, l(u + 0.36) + 0.2], [u + 0.36, l(u + 0.36) + 0.86], [u, l(u) + 0.86]]);
  return [[[0, -0.4], [run, rise - 0.4], [run, rise + 1.02], [0, 1.02]], (P) => { P.gradient(shade(STEEL, 0.15), shade(STEEL, -0.1), 0.5); P.felt(0.5);
    P.layer((g) => D.poly(g, [[-1, -1.4], [run + 1, rise - 0.4], [run + 1, rise + 0.14], [-1, l(-1) + 0.14]]), CONCRETE, { lip: 0.7 }); P.layer((g) => D.poly(g, [[-1, l(-1) + 0.86], [run + 1, l(run + 1) + 0.86], [run + 1, l(run + 1) + 2], [-1, l(-1) + 2]]), C.gold, { lip: 0.5 }); }, holes];
}

/** Cut a rectangle [x0, x1, z0, z1] out of a flat plane mesh lying on the ground (a hole in the printed page), its print kept in place. */
function punch(mesh, [x0, x1, z0, z1]) {
  const { width: W, height: H } = mesh.geometry.parameters, cx = mesh.position.x, cz = mesh.position.z, v = (x, z) => new THREE.Vector2(x - cx, cz - z);
  const s = new THREE.Shape([v(cx - W / 2, cz + H / 2), v(cx + W / 2, cz + H / 2), v(cx + W / 2, cz - H / 2), v(cx - W / 2, cz - H / 2)]); s.holes.push(new THREE.Path([v(x0, z0), v(x0, z1), v(x1, z1), v(x1, z0)]));
  const g = new THREE.ShapeGeometry(s), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
  mesh.geometry.dispose(); mesh.geometry = g;
}

export function buildCrossings(H, V, card) {
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c, map: H.paper.map }), box = (g, w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const solid = (x, z, r) => V.obstacles.push([x, z, r, false]), concrete = mat(CONCRETE);

  // ---- the underpass -----------------------------------------------------------------------------------------------------------------
  const { x0, a, b, x1, z0, z1, D: d } = PIT, W = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, pit = new THREE.Group();
  for (const m of [V.sheet, H.scene.children.find((o) => o.isMesh && o.geometry.parameters?.width === 800)]) if (m) punch(m, [x0, x1, z0, z1]);
  const wall = (south) => { const m = card('pitwall', wallArt(), 24); m.position.set(x0 - cx, 0, (south ? z1 : z0) - cz); if (south) { m.rotation.y = PI; m.scale.x = -1; } pit.add(m); };
  wall(false); wall(true);
  const S = Math.hypot(a - x0, d), tilt = Math.atan2(d, a - x0), floor = (key, art, x, y, rz) => { const f = new THREE.Group(), m = card(key, art, 22); m.rotation.x = -PI / 2; m.position.z = z1 - cz; f.add(m); f.position.set(x - cx, y + 0.01, 0); f.rotation.z = rz; pit.add(f); };
  floor('pitramp', floorArt(S, true), x0, 0, -tilt); floor('pitramp', null, b, -d, tilt); floor('pitmid', floorArt(b - a, false), a, -d, 0);
  for (const [s, x] of [[-1, a], [1, b]]) { const m = card('pitportal', portalArt(), 30); m.rotation.y = s * PI / 2; m.position.set(x - cx + s * 0.02, 0, (s < 0 ? z0 : z1) - cz); pit.add(m); }
  for (const [xa, xb] of [[x0, a], [b, x1]]) for (const z of [z0 - 0.13, z1 + 0.13]) box(pit, xb - xa, 0.75, 0.26, (xa + xb) / 2 - cx, 0.375, z - cz, concrete);
  // the lid, hinged along its north edge; a lawn and two bushes on it
  const lid = new THREE.Group(), slab = new THREE.Group(), top = 0.35, lw = b - a;
  for (const z of [0, -W]) { const m = card('lidside', [[[-lw / 2, 0], [lw / 2, 0], [lw / 2, top], [-lw / 2, top]], lidSide], 24); m.position.z = z; if (z) m.rotation.y = PI; slab.add(m); }
  const roof = card('lidtop', [[[-lw / 2 - 0.1, 0], [lw / 2 + 0.1, 0], [lw / 2 + 0.1, W + 0.1], [-lw / 2 - 0.1, W + 0.1]], lidTop], 24); roof.rotation.x = -PI / 2; roof.position.set(0, top, 0.05); slab.add(roof);
  for (const [i, x] of [[0, -2.4], [1, 2.4]]) { const m = card('lidbush' + i, bush({ w: 2.2, seed: 4 + i * 5, flower: i ? C.gold : C.red }), 30); m.position.set(x, top, -W / 2); m.scale.setScalar(0.7); slab.add(m); }
  const under = new THREE.Mesh(new THREE.PlaneGeometry(lw, W), new THREE.MeshLambertMaterial({ color: '#4a4640', side: THREE.DoubleSide })); under.rotation.x = PI / 2; under.position.set(0, 0.01, -W / 2); slab.add(under);
  slab.position.z = W; lid.add(slab); lid.position.set((a + b) / 2 - cx, 0, z0 - cz); pit.add(lid);
  // lamps along both walls under the lid, a puddle at the bottom
  const lamp = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.5, 0.16), new THREE.MeshBasicMaterial({ color: '#ffe2a0', side: THREE.DoubleSide, toneMapped: false }), 12), _o = new THREE.Object3D(); let li = 0;
  for (const z of [z0 + 0.03, z1 - 0.03]) for (let x = a + 0.7; x < b - 0.4; x += 1.15) { _o.position.set(x - cx, -1.05, z - cz); _o.updateMatrix(); lamp.setMatrixAt(li++, _o.matrix); } lamp.count = li; pit.add(lamp);
  const puddle = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, W - 0.1), new THREE.MeshLambertMaterial({ color: '#7fa9b4', transparent: true, opacity: 0.82, depthWrite: false })); puddle.rotation.x = -PI / 2; puddle.position.set(0, -d, 0); puddle.visible = false; pit.add(puddle);
  pit.userData.follow = (p) => { pit.scale.y = Math.max(0.02, p); V.pitK = clamp(p, 0, 1); };
  const ph = H.popup(null, null, { x: cx, z: cz, node: pit, height: 1, self: true, order: 5 }); ph.fixed = true; H.glowing(pit);
  V.places.ham = { key: 'ham', name: 'Hầm chui', h: ph, says: ['Xe xuống hầm, bật đèn lên nào!', 'Hầm sâu gần bốn mét đấy!', 'Mở nắp hầm xem bên trong nhé!', 'Đi bộ thì theo lối bên phải!'], mid: [(a + b) / 2, 1.2, cz], door: [x1 + 0.6, (PIT.f0 + PIT.f1) / 2], r: 4.4 };
  let peekT = 0, lidK = 0, wet = 0, jolt = 0;
  V.pit = { h: ph, lid, peek: (s = 8) => { peekT = s; }, jolt: (k) => { jolt = Math.max(jolt, k); },
    step(dt, t, { env, quest }) {
      const hero = quest?.on && quest.hero, under = hero && inPit(hero.pos.x, hero.pos.z) && hero.pos.x > a - 2 && hero.pos.x < b + 2; if (peekT > 0) peekT -= dt;
      lidK = damp(lidK, under || peekT > 0 ? 1 : 0, 2.6, dt); jolt = Math.max(0, jolt - dt * 0.8);
      lid.rotation.x = -1.7 * lidK * lidK * (3 - 2 * lidK) - Math.abs(Math.sin(t * 31)) * 0.06 * jolt; lid.position.y = Math.sin(t * 43) * 0.08 * jolt;
      const want = clamp((env.rain - 0.45) * 2.2, 0, 1) * 0.7 + (env.flood > 0 ? d : 0); wet += clamp(want - wet, -0.12 * dt, (env.flood > 0 ? 0.8 : 0.05) * dt);
      puddle.visible = wet > 0.03; puddle.position.y = -d + wet;
    } };

  // ---- the footbridge ----------------------------------------------------------------------------------------------------------------
  const o = OVER, g = new THREE.Group(), L = o.len, run = o.z - o.hw - o.foot, steel = mat(STEEL);
  box(g, L, 0.32, o.hw * 2, 0, o.y - 0.16, 0, concrete);
  for (const s of [1, -1]) { const f = card('overface', fasciaArt(L), 34); f.position.set(0, o.y - 0.52, s * (o.hw + 0.02)); if (s < 0) f.rotation.y = PI; g.add(f); }
  const railS = card('overrail', railArt(L), 34); railS.position.set(0, o.y, o.hw - 0.04); g.add(railS);
  const railN = card('overrailn', railArt(L - 2.6), 34); railN.position.set(0, o.y, -o.hw + 0.04); railN.rotation.y = PI; g.add(railN);
  for (const s of [-1, 1]) { const m = card('overend', railArt(o.hw * 2 - 0.1), 34); m.position.set(s * (L / 2 - 0.04), o.y, 0); m.rotation.y = s * PI / 2; g.add(m); }
  const steps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), concrete, 24); steps.castShadow = steps.receiveShadow = true; let si = 0;
  for (const sx of o.xs) {
    const x = sx - o.x; for (let i = 0; i < 12; i++) { const y = (i + 1) * o.y / 12; _o.position.set(x, y - 0.1, o.foot + (i + 0.5) * run / 12 - o.z); _o.scale.set(o.sw * 2, 0.2, run / 12 + 0.03); _o.updateMatrix(); steps.setMatrixAt(si++, _o.matrix); }
    for (const s of [-1, 1]) { const m = card('overstair', stairArt(run, o.y), 34); m.position.set(x + s * (o.sw + 0.03), 0, o.foot - o.z); m.rotation.y = s * PI / 2; if (s > 0) m.scale.x = -1; g.add(m); }
    box(g, 0.4, 2.1, 0.4, x, 1.05, o.foot + run * 0.55 - o.z, concrete); solid(sx, o.foot + run * 0.55, 0.35);
  }
  g.add(steps); _o.scale.set(1, 1, 1);
  for (const s of [-1, 1]) { box(g, 0.55, o.y - 0.32, 0.55, s * 4.9, (o.y - 0.32) / 2, 0, steel); solid(o.x + s * 4.9, o.z, 0.45); }
  g.userData.follow = (p) => { g.scale.y = Math.max(0.02, p); };
  const oh = H.popup(null, null, { x: o.x, z: o.z, node: g, height: o.y, self: true, order: 5 }); oh.fixed = true; H.glowing(g);
  V.over = { h: oh }; V.places.over = { key: 'over', name: 'Cầu vượt bộ hành', h: oh, says: ['Đi cầu vượt cho an toàn nhé!', 'Leo bậc thang khỏe chân!', 'Trên này ngắm phố đẹp ghê!'], mid: [o.x, o.y + 0.6, o.z], door: [o.xs[0], o.foot - 0.8], r: 3.2 };
}
