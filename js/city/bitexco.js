// The Bitexco tower in its own garden behind the northern towers: a glass bud that swells, narrows and is cut aslant at the top,
// a helipad sticking out of its side, and now and then a helicopter that comes in over the page edge, lands, rests and leaves.
// Round its foot a path under pink cherry trees (the joggers and the delivery riders are in actors.js); the fire in blaze.js.
// Every piece is paper (paperMaterial and one small print), so the batch draws it with the rest of the town.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { tree as treeArt } from '../art.js';
import * as A from './art.js';

const { C } = A, { draw2: D, rng } = P2, PI = Math.PI;
/** Where it stands, how tall, how wide at the foot (half axes), where the pad is. */
export const BX = { x: -6.5, z: -42.8, h: 42, drop: 7, a: 3.7, b: 2.85, pad: 30.6, padR: 2.8, pod: [6, 4.3, 4], ring: [9.4, 5.8], plaza: [-17.2, 5, -51, -36.6] };   // the pad at 73% of the height, as on the real one (191 of 262 m); ring: the garden path round it
/** How wide the bud is at height t (0 foot .. 1 top): a slight swell, then it narrows. */
export const swell = (t) => (1 + 0.12 * Math.sin(PI * Math.min(t, 0.7) / 0.7)) * (1 - 0.5 * t ** 2.2);
/** A point of the lens-shaped floor plan at angle q (q = PI / 2 faces south, the viewer). */
export const plan = (q, s, a = BX.a, b = BX.b) => [a * s * Math.cos(q), b * s * Math.sin(q) * (1 - 0.25 * Math.cos(q) ** 2)];

// ---- the print: the glass all round (bottom 768 px), and four plain squares on top for the pad, steel, roof and crown ------------------------
const PW = 512, PH = 896, FH = 768, FV = FH / PH;
function prints() {
  const c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = e.width = PW / 2; c.height = e.height = PH / 2;   // drawn at full size, printed at half: the town's sheet has little room left
  const g = c.getContext('2d'), ge = e.getContext('2d'), r = rng(41), top = PH - FH; g.scale(0.5, 0.5); ge.scale(0.5, 0.5); ge.fillStyle = '#000'; ge.fillRect(0, 0, PW, PH);
  const sky = g.createLinearGradient(0, top, 0, PH); sky.addColorStop(0, '#c4dbe2'); sky.addColorStop(0.3, '#86afc0'); sky.addColorStop(1, '#4b6f84'); g.fillStyle = sky; g.fillRect(0, top, PW, FH);
  for (let x = 0; x < PW; x += 2) { g.fillStyle = `rgba(255,248,232,${0.2 * Math.max(0, Math.cos((x / PW - 0.58) * 2 * PI))})`; g.fillRect(x, top, 2, FH); }   // the sun on the south-east face
  for (let i = 0; i < 30; i++) { const x = r() * PW, y = top + r() * FH, w = 30 + r() * 90, k = 10 + r() * 26; g.fillStyle = `rgba(255,255,255,${0.06 + r() * 0.12})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y - k); g.lineTo(x + w, y - k + 5 + r() * 8); g.lineTo(x, y + 6); g.fill(); }   // clouds in the glass
  for (let f = 1; f <= 68; f++) { const y = PH - f * FH / 68; g.fillStyle = 'rgba(32,52,64,0.38)'; g.fillRect(0, y - 1.3, PW, 1.3); g.fillStyle = 'rgba(236,244,246,0.3)'; g.fillRect(0, y - 2.4, PW, 1); }
  for (let x = 0; x < PW; x += 8) { g.fillStyle = 'rgba(28,48,60,0.2)'; g.fillRect(x, top, 1, FH); }
  for (const u of [0.25, 0.75]) { g.fillStyle = '#e8eef0'; g.fillRect(u * PW - 2, top, 4, FH); g.fillStyle = 'rgba(40,60,70,0.4)'; g.fillRect(u * PW + 2, top, 2, FH); }   // the steel seams down the narrow ends
  g.fillStyle = '#3c4c56'; g.fillRect(0, top, PW, 5);   // the rim of the crown
  for (let f = 2; f < 68; f++) for (let x = 0; x < PW; x += 8) if (r() < 0.32) { ge.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; ge.fillRect(x + 1, PH - f * FH / 68 - FH / 68 + 2, 7, FH / 68 - 3); }   // lit rooms at night
  // the squares: 0 the pad with its H, 1 steel, 2 the pale steel-glass of the crown, 3 dark (the rotor)
  const sq = (i, col) => { g.fillStyle = col; g.fillRect(i * 128, 0, 128, 128); };
  sq(0, '#59616a'); g.strokeStyle = '#f0d36a'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); g.fillStyle = '#f6f1e2'; g.fillRect(40, 34, 12, 60); g.fillRect(76, 34, 12, 60); g.fillRect(40, 58, 48, 12);
  sq(1, '#a3abae'); g.fillStyle = 'rgba(60,70,74,0.25)'; for (let y = 8; y < 128; y += 14) g.fillRect(128, y, 128, 2); sq(2, '#b4c6cc'); sq(3, '#3e4d57');
  ge.fillStyle = 'rgba(255,240,200,0.9)'; ge.beginPath(); ge.arc(64, 64, 52, 0, 7); ge.lineWidth = 5; ge.strokeStyle = ge.fillStyle; ge.stroke();   // the pad's ring lights
  const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const m = paperMaterial({ map: tex(c), normalMap: null }); m.emissiveMap = tex(e); m.emissive.set('#ffc45a'); m.emissiveIntensity = 0.35; return m;
}
/** The podium's print: a band of shop glass all round, its name on the front, the roof colour in the top rows. */
function podiumPrint() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.scale(0.5, 0.5);
  g.fillStyle = '#c9c2b2'; g.fillRect(0, 0, 512, 16); g.fillStyle = '#e6dfcf'; g.fillRect(0, 16, 512, 14); g.fillStyle = '#5f8798'; g.fillRect(0, 30, 512, 86); g.fillStyle = '#d8d0bf'; g.fillRect(0, 116, 512, 12);
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 34, 512, 22); g.fillStyle = 'rgba(30,45,55,0.5)'; for (let x = 0; x < 512; x += 10) g.fillRect(x, 30, 2, 86); g.fillRect(0, 72, 512, 2);
  g.save(); g.translate(256, 27); g.scale(0.5, 1); g.fillStyle = '#2f4a6b'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('BITEXCO FINANCIAL TOWER', 0, 0); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return paperMaterial({ map: t });
}
/** Squeeze a geometry's UVs into one of the plain squares on top of the print. */
function onSquare(geo, i) {
  const uv = geo.attributes.uv, u0 = (i * 128 + 6) / PW, u1 = ((i + 1) * 128 - 6) / PW, v0 = 1 - 122 / PH, v1 = 1 - 6 / PH;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * (u1 - u0), v0 + uv.getY(k) * (v1 - v0)); return geo;
}
/** A lens-section shell from y = 0 up to top(q), wrapped by v = vOf(y); `cap` closes it with a fan at uv `capUV`. */
function shell({ nq = 64, ny = 48, a, b, sAt, top, vOf, capUV }) {
  const pos = [], uv = [], idx = [], q0 = -PI / 2;   // the seam goes at the back
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nq; i++) { const q = q0 + i / nq * 2 * PI, y = top(q) * j / ny, [x, z] = plan(q, sAt(y), a, b); pos.push(x, y, z); uv.push(i / nq, vOf(y)); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nq; i++) { const p = j * (nq + 1) + i, w = p + 1, n = p + nq + 1, nw = n + 1; idx.push(p, n, w, w, n, nw); }
  const ring = ny * (nq + 1), c = pos.length / 3; let cx = 0, cy = 0, cz = 0; for (let i = 0; i < nq; i++) { cx += pos[(ring + i) * 3]; cy += pos[(ring + i) * 3 + 1]; cz += pos[(ring + i) * 3 + 2]; }
  pos.push(cx / nq, cy / nq, cz / nq); uv.push(...capUV); for (let i = 0; i <= nq; i++) { pos.push(pos[(ring + i) * 3], pos[(ring + i) * 3 + 1], pos[(ring + i) * 3 + 2]); uv.push(...capUV); }
  for (let i = 0; i < nq; i++) idx.push(c, c + 2 + i, c + 1 + i);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}

export function buildBitexco(H, V, card) {
  const [x0, x1, z0, z1] = BX.plaza, inside = (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
  // the plaza was open ground: take away the bushes the scatter left on it (and the cut-out skyline behind, so the garden shows)
  for (const h of H.hinges) if (!h.fixed && h.group.parent === H.scene && inside(h.x, h.z)) h.group.removeFromParent();
  for (let i = V.obstacles.length - 1; i >= 0; i--) if (inside(V.obstacles[i][0], V.obstacles[i][1]) && !V.obstacles[i][3]) V.obstacles.splice(i, 1);
  V.trees = V.trees.filter((t) => !inside(t.x ?? t.h.x, t.z ?? t.h.z));

  const mat = prints(), pod = podiumPrint(), g = new THREE.Group(), mesh = (geo, m = mat) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const crown = [(2 * 128 + 64) / PW, 1 - 64 / PH], [pa, pb, ph] = BX.pod;
  // the bud: highest on the west, cut down towards the pad on the east
  mesh(shell({ a: BX.a, b: BX.b, sAt: (y) => swell(y / BX.h), top: (q) => BX.h - BX.drop * (1 + Math.cos(q)) / 2, vOf: (y) => FV * y / BX.h, capUV: crown }));
  // the podium: a wider lens of shop glass round its foot
  mesh(shell({ nq: 48, ny: 2, a: pa, b: pb, sAt: () => 1, top: () => ph, vOf: (y) => 0.875 * y / ph, capUV: [0.5, 0.95] }), pod);
  // the helipad: a saucer out of the east side, the H on top; the steel spire on the high west corner
  const px = BX.a * swell(BX.pad / BX.h) + BX.padR * 0.55;
  const saucer = mesh(onSquare(new THREE.CylinderGeometry(BX.padR, BX.padR * 0.45, 0.9, 36), 1)); saucer.position.set(px, BX.pad, 0.2);
  const deck = mesh(onSquare(new THREE.CircleGeometry(BX.padR * 0.96, 36), 0)); deck.rotation.x = -PI / 2; deck.position.set(px, BX.pad + 0.47, 0.2);
  const arm = mesh(onSquare(new THREE.CylinderGeometry(0.6, 1.1, 2.2, 10), 1)); arm.rotation.z = PI / 2; arm.position.set(px - BX.padR * 0.9, BX.pad - 0.3, 0.2);
  const spot = new THREE.Object3D(); spot.position.set(px + 0.9, BX.pad + 0.5, 0.2); g.add(spot);   // a little out from the middle, so the nose clears the glass
  const spire = mesh(onSquare(new THREE.CylinderGeometry(0.07, 0.2, 5, 6), 2)); spire.position.set(-BX.a * swell(1) * 0.7, BX.h + 2, 0);
  const red = new THREE.MeshBasicMaterial({ color: '#ff4a36' }), lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), red); lamp.position.set(spire.position.x, BX.h + 4.6, 0); g.add(lamp);
  g.userData.follow = (p) => { g.scale.z = Math.min(1, Math.max(0.03, p)); };   // a solid of paper: it flattens as it folds down onto the page

  const h = H.popup(null, null, { x: BX.x, z: BX.z, node: g, height: 12, level: true, order: 2 }); h.fixed = true; g.traverse((o) => { if (o.material === mat) o.userData.setGlow = (v) => { mat.emissiveIntensity = v; }; }); H.glowing(h.group);
  for (const lx of [-4.4, -1.5, 1.5, 4.4]) V.obstacles.push([BX.x + lx, BX.z, lx ** 2 > 9 ? 2.6 : 4, true]);
  V.places.bitexco = { key: 'bitexco', name: 'Tháp Tài chính Bitexco', h, mid: [BX.x, BX.h, BX.z], door: [BX.x, BX.z + pb + 1.2], r: 5,
    says: ['Cao nhất thành phố đấy!', 'Trực thăng đậu ở cái đĩa kia kìa!', 'Búp sen bằng kính, đẹp chưa!', 'Lên tầng ngắm cảnh xem hồ nào!', 'Hoa anh đào nở hồng cả vườn!'] };
  V.towers.push({ h, x: BX.x, z: BX.z, top: BX.h, r: 4.6 });

  // ---- the garden: pink cherry trees and shade trees round the path, flower beds and benches -----------------------------------------------
  const stamp = ([pts, paint]) => { const materials = H.printed(pts, paint, { cross: true }); return (x, z, o = {}) => H.popup(pts, paint, { materials, x, z, cross: true, ...o }); };
  const kinds = [['Cây hoa anh đào', stamp(treeArt({ w: 5, h: 5.4, seed: 61, trunk: 0.6, crown: 0.36, leaf: '#f3a6c4', dark: '#cf7596', light: '#ffd9e8', fruit: '#fff4f8' }))],
    ['Cây hoa anh đào', stamp(treeArt({ w: 4.4, h: 4.8, seed: 67, trunk: 0.55, crown: 0.34, leaf: '#f7bfd3', dark: '#d98aa6', light: '#fff0f5' }))],
    ['Cây sấu', stamp(treeArt({ w: 5.2, h: 6, seed: 8, trunk: 0.7 }))]];
  const plant = (k, x, z, s = 1) => { const t = kinds[k][1](x, z, { scale: s, sway: 0.8 }); V.trees.push({ h: t, name: kinds[k][0], kind: 'tree' }); V.obstacles.push([x, z, 0.6, false]); };
  for (const [k, x, z, s] of [[0, -14.3, -42.8, 1], [1, 1.3, -42.8, 1], [0, -15.6, -37.9, 0.9], [1, 3.4, -37.6, 0.85], [0, -16.4, -46.6, 1], [1, 4.2, -50.2, 0.95],
    [0, -15.4, -50.3, 1.05], [2, -11.4, -50.6, 1], [1, -7.4, -50.4, 1.1], [2, -3.4, -50.6, 1], [0, 0.6, -50.3, 1.05]]) plant(k, x, z, s);
  const put = (art, x, z, rad, o = {}) => { H.popup(...art, { x, z, ...o }); V.obstacles.push([x, z, rad, false]); };
  [[-12.6, -39.8], [-0.4, -39.8], [-12.6, -45.8], [-0.4, -45.8]].forEach(([x, z], i) => put(A.planter([C.rose, C.gold, C.red, C.rose][i]), x, z, 0.8, { scale: 0.8 }));
  for (const [x, z] of [[-16.5, -40.6], [-16.5, -44.4]]) put(A.bench(), x, z, 0.5);

  // ---- helicopters: a printed side on both faces, a turning rotor; they live in the sky, not on a hinge --------------------------------------------
  const side = (key, hull, stripe, fire) => P2.drawnPiece((q, k) => {
    q.fillStyle = k('#3a4248'); D.rect(q, -1.05, 0, 2, 0.08, 0.04); D.rect(q, -0.75, 0, 0.08, 0.3); D.rect(q, 0.45, 0, 0.08, 0.3); D.rect(q, 0.15, 1.12, 0.16, 0.2); if (fire) D.rect(q, 0.4, 0.3, 1.35, 0.1, 0.04);
    q.fillStyle = k(hull); D.poly(q, [[-0.3, 0.62], [-2.05, 0.82], [-2.05, 0.96], [-0.3, 1.02]]); D.poly(q, [[-2.12, 0.78], [-1.86, 0.86], [-1.98, 1.42], [-2.16, 1.42]]); D.ell(q, 0.25, 0.72, 1, 0.46);
    q.fillStyle = k(stripe, 'print'); D.rect(q, -1.9, 0.82, 2.6, 0.1); D.poly(q, [[-2.1, 1.12], [-1.94, 1.12], [-1.98, 1.42], [-2.14, 1.42]]); if (fire) D.rect(q, -0.5, 0.42, 1.5, 0.1);
    q.fillStyle = k('#4f7f92', 'print'); D.ell(q, 0.82, 0.82, 0.36, 0.24); D.rect(q, -0.4, 0.66, 0.42, 0.28, 0.06);
  }, { w: 4.6, h: 1.6, name: key });
  function copter(key, art) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.visible = false; g.scale.setScalar(1.3); H.scene.add(g);
    for (const s of [1, -1]) { const m = card(key, art, 40); m.position.z = s * 0.05; if (s < 0) m.rotation.y = PI; body.add(m); }
    const rotor = new THREE.Group(), tail = new THREE.Group(); rotor.position.set(0.23, 1.34, 0); tail.position.set(-2.02, 1.12, 0.14); body.add(rotor, tail);
    for (const a of [0, PI / 2]) { const b = new THREE.Mesh(onSquare(new THREE.BoxGeometry(4.6, 0.04, 0.2), 3), mat); b.rotation.y = a; b.castShadow = true; rotor.add(b); }
    tail.add(new THREE.Mesh(onSquare(new THREE.BoxGeometry(0.08, 0.8, 0.04), 3), mat));
    const blink = new THREE.Mesh(lamp.geometry, red); blink.scale.setScalar(0.6); blink.position.set(-0.3, 0.2, 0); body.add(blink);
    return { g, body, rotor, tail, blink, spin: 0, yaw: PI, tilt: 0, speed: 0 };
  }
  const heliArt = side('heli', '#f3efe4', C.red, false), fireArt = side('heliF', '#d23a2a', '#f6efe2', true);
  const pad = copter('heli', heliArt), { g: heli, body, rotor, tail, blink } = pad, crew = [copter('heliF', fireArt), copter('heliF', fireArt)];
  /** Fly copter c towards `to` at up to `top`, nose first; true when it is there. Spin, sway and blink it every frame. */
  const _d = new THREE.Vector3();
  function fly(c, to, top, dt) {
    const d = _d.copy(to).sub(c.g.position), dist = d.length(); c.speed += (Math.min(top, 0.9 * dist + 0.8) - c.speed) * Math.min(1, dt * 1.5);
    if (dist > 1e-3) c.g.position.addScaledVector(d, Math.min(1, c.speed * dt / dist)); if (Math.hypot(d.x, d.z) > 2) c.yaw = steer(c.yaw, Math.atan2(-d.z, d.x), dt);
    c.tilt += (-0.22 * Math.min(1, c.speed / 10) - c.tilt) * Math.min(1, dt * 2); return dist;
  }
  function pose(c, t, dt, landed = false) {
    c.spin += ((landed ? 9 : 42) - c.spin) * Math.min(1, dt * (landed ? 0.5 : 1.2)); c.rotor.rotation.y += c.spin * dt; c.tail.rotation.z += c.spin * 1.6 * dt;
    c.g.rotation.y = c.yaw; c.body.rotation.z = c.tilt + (landed ? 0 : Math.sin(t * 1.7 + c.yaw) * 0.025); c.body.position.y = landed ? 0 : Math.sin(t * 2.1) * 0.06; c.blink.visible = Math.sin(t * 6) > 0.3;
  }
  const steer = (a, b, dt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, dt * 1.6);

  // the flight: away (hidden) -> in -> down -> rest -> up -> out -> away
  const P = new THREE.Vector3(), T = new THREE.Vector3(); let state = 'away', wait = 9;
  const B = { h, heli, spot, crew, fly, pose, steer, burning: false, get state() { return state; } };
  const ok = (env) => !h.broken && !h.manual && h.p > 0.95 && !env.folded && !B.burning;
  function leave() { state = 'up'; T.set(BX.x + (Math.random() < 0.5 ? -84 : 84), BX.pad + 4 + Math.random() * 4, BX.z + (Math.random() - 0.5) * 16); }
  function step(dt, t, env) {
    spot.getWorldPosition(P);
    if (state === 'away') { if ((wait -= dt) <= 0 && ok(env)) { state = 'in'; heli.visible = true; heli.position.set(BX.x + 80, BX.pad + 5, BX.z + 4); pad.speed = 10; pad.yaw = PI; } else return; }
    if (env.folded) { heli.visible = false; state = 'away'; wait = 6; return; }
    if (!ok(env) && (state === 'in' || state === 'down' || state === 'rest')) leave();   // the tower fell, folded, burns or is hidden: go round again later
    if (state === 'in' && fly(pad, T.copy(P).setY(P.y + 2.5), 11, dt) < 0.3) state = 'down';
    else if (state === 'down') { heli.position.x += (P.x - heli.position.x) * Math.min(1, dt * 3); heli.position.z += (P.z - heli.position.z) * Math.min(1, dt * 3); heli.position.y -= Math.max(0.5, (heli.position.y - P.y) * 0.8) * dt; pad.yaw = steer(pad.yaw, PI, dt); pad.tilt *= 1 - Math.min(1, dt * 3); if (heli.position.y <= P.y + 0.02) { state = 'rest'; wait = 9 + Math.random() * 5; } }
    else if (state === 'rest') { heli.position.copy(P); pad.tilt = 0; if ((wait -= dt) <= 0) leave(); }
    else if (state === 'up') { heli.position.y += 2.4 * dt; pad.tilt *= 1 - Math.min(1, dt * 2); if (heli.position.y > P.y + 3.5) { state = 'out'; pad.speed = 2; } }
    else if (state === 'out' && fly(pad, T, 13, dt) < 2) { state = 'away'; heli.visible = false; wait = 30 + Math.random() * 25; return; }
    pose(pad, t, dt, state === 'rest');
  }
  return (V.bitexco = Object.assign(B, { step: (dt, t, env) => { lamp.visible = Math.sin(t * 3) > 0; step(dt, t, env); }, call: () => { if (state === 'away') wait = 0; } }));
}
