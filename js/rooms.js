// Inside the houses. Every room is an open paper stage, far roomier than its house looks from outside, that stands well
// away from the village (at z = AWAY) and is built the first time somebody goes in. Walls are printed on their inner side
// only, so whichever stands between you and the room is not there. One room is out at a time.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { C, tones, pane, doors, words } from './art.js';
import { ART } from './furniture.js';
import { person, tools } from './cast.js';
import { schoolAt } from './village.js';
import { ESTATE_ROOMS } from './estate-rooms.js';

const { shade, mix, rgba, rng, draw2: D } = P2, $ = (id) => document.getElementById(id);
const AWAY = 600, RED = C.lacquer, GILT = '#d9a33a', TIMBER = '#6d4128', BAMBOO = '#b89a55', STONE = C.stone;

// ---- walls and floors ------------------------------------------------------------------------------------------------------
const posts = (P, c, n, t = 0.5) => P.layer((g) => { const { box } = P; for (let i = 0; i <= n; i++) D.rect(g, box.x0 + (box.w - t) * i / n, 0, t, box.h); D.rect(g, box.x0, box.h - t, box.w, t); }, c, { lip: 0.8 });
const WALL = {
  lime: (P) => { tones(C.wall, 0.06)(P); P.layer((g) => g.fillRect(P.box.x0 - 1, -1, P.box.w + 2, 1.9), C.brick, { lip: 0.8 }); P.marks('brick', { color: '#6d3422', alpha: 0.35, size: 0.2, units: true, region: { x0: P.box.x0, x1: P.box.x1, y0: 0, y1: 0.9 } }); posts(P, TIMBER, Math.round(P.box.w / 6)); },
  mud: (P) => { tones(C.mud, 0.1)(P); const r = rng(9), { box } = P; P.draw((g) => { for (let i = 0; i < 140; i++) { g.strokeStyle = rgba(i % 2 ? '#f1d79c' : '#7a5529', 0.4); g.lineWidth = 0.05; const x = box.x0 + r() * box.w, y = r() * box.h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.3, y + (r() - 0.5) * 0.2); g.stroke(); } }); posts(P, BAMBOO, Math.round(box.w / 5), 0.36); },
  wood: (P) => { const { box } = P; tones('#8f4f2d', 0.1)(P); const n = Math.round(box.w / 2.2), w = box.w / n; P.layer((g) => { for (let i = 0; i < n; i++) for (const [y, h] of [[0.9, box.h * 0.34], [box.h * 0.34 + 1.2, box.h * 0.5]]) D.rect(g, box.x0 + i * w + 0.2, y, w - 0.4, h, 0.08); }, '#a5623a', { lip: 0.9 }); P.layer((g) => { D.rect(g, box.x0, 0, box.w, 0.6); D.rect(g, box.x0, box.h - 0.7, box.w, 0.7); }, RED, { lip: 0.9 }); P.draw((g) => { g.fillStyle = GILT; for (let x = box.x0 + 0.5; x < box.x1; x += 0.9) D.ell(g, x, box.h - 0.35, 0.16, 0.1); }); },
};
const FLOOR = {
  tile: (P) => { const { box, r } = P; P.fill('#b9633f'); P.felt(0.6); P.draw((g) => { for (let y = 0; y < box.h; y += 1) for (let x = box.x0; x < box.x1; x += 1) { g.fillStyle = rgba(r() < 0.5 ? '#d98c66' : '#8f4229', 0.12 + r() * 0.22); g.fillRect(x + 0.04, y + 0.04, 0.92, 0.92); } }); },
  earth: (P) => { const { box, r } = P; P.fill('#b8966a'); P.felt(1); P.draw((g) => { for (let i = 0; i < 160; i++) { g.fillStyle = rgba(i % 2 ? '#d9bd8e' : '#8f6f48', 0.2); D.ell(g, box.x0 + r() * box.w, r() * box.h, 0.3 + r() * 1.2, 0.2 + r() * 0.6); } }); },
  stone: (P) => { const { box, r } = P; P.fill('#a39679'); P.felt(0.7); P.draw((g) => { for (let y = 0, q = 0; y < box.h; y += 1.6, q++) for (let x = box.x0 - (q % 2 ? 1.2 : 0); x < box.x1; x += 2.4) { g.fillStyle = rgba(r() < 0.5 ? '#c9bd9f' : '#7f7358', 0.2 + r() * 0.2); g.fillRect(x + 0.05, y + 0.05, 2.3, 1.5); } }); },
};
const MAT = (P) => { P.fill('#d9b96c'); P.draw((g) => { for (let y = 0; y < P.box.h; y += 0.16) { g.fillStyle = rgba('#9c7c34', 0.35); g.fillRect(P.box.x0, y, P.box.w, 0.05); } g.fillStyle = rgba(C.red, 0.7); for (const y of [0.15, P.box.h - 0.35]) g.fillRect(P.box.x0, y, P.box.w, 0.2); }); };
const CARVED = (P) => { tones(RED, 0.08)(P); const { box } = P, n = Math.max(2, Math.round(box.w / 1.4)), w = box.w / n; P.layer((g) => { for (let i = 0; i < n; i++) D.rect(g, box.x0 + i * w + 0.14, 0.24, w - 0.28, box.h - 0.48, 0.08); }, GILT, { lip: 0.7 }); P.layer((g) => { for (let i = 0; i < n; i++) D.rect(g, box.x0 + i * w + 0.24, 0.34, w - 0.48, box.h - 0.68, 0.06); }, shade(RED, -0.15), { lip: 0.6 }); P.draw((g) => { g.fillStyle = GILT; for (let i = 0; i < n; i++) { const x = box.x0 + (i + 0.5) * w; D.ell(g, x, box.h / 2, w * 0.16, box.h * 0.12); for (const s of [-1, 1]) D.ell(g, x + s * w * 0.2, box.h / 2, w * 0.06, box.h * 0.06); } }); };
const PANELLED = (c) => (P) => { tones(c, 0.08)(P); const { box } = P; P.layer((g) => { for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) D.rect(g, box.x0 + 0.16 + i * (box.w - 0.16) / 3, 0.16 + k * (box.h - 0.16) / 2, (box.w - 0.16) / 3 - 0.16, (box.h - 0.16) / 2 - 0.16, 0.06); }, shade(c, 0.14), { lip: 0.9 }); P.draw((g) => { g.fillStyle = GILT; for (const x of [-0.12, 0.12]) D.ell(g, x, box.h / 2, 0.08, 0.08); }); };

/** What a room is built with. Local places: x right, z toward the door, (0, 0) the middle of the floor; f = -1: left and right changed over. */
class Kit {
  constructor(H, r) { Object.assign(this, { H, r, g: new THREE.Group(), turn: [], rects: [], things: [], f: 1 }); this.g.position.z = AWAY; H.scene.add(this.g); }
  static mats = new Map(); static cuts = new Map();
  paper(c) { if (!Kit.mats.has(c)) Kit.mats.set(c, paperMaterial({ color: c, map: this.H.paper.map, normalMap: this.H.paper.normalMap })); return Kit.mats.get(c); }
  put(m, x, y, z, ry = 0) { m.position.set(x * this.f, y, z); m.rotation.y = ry * this.f; this.g.add(m); return m; }
  box(c, w, h, d, x, y, z, ry = 0) { const m = this.put(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.paper(c)), x, y + h / 2, z, ry); m.castShadow = m.receiveShadow = true; return m; }
  pole(c, rad, h, x, y, z, top = rad) { const m = this.put(new THREE.Mesh(new THREE.CylinderGeometry(top, rad, h, 14), this.paper(c)), x, y + h / 2, z); m.castShadow = m.receiveShadow = true; return m; }
  /** A printed sheet w x h facing +z, its foot at y (lying: on the floor instead). */
  sheet(w, h, paint, x, y, z, { ry = 0, res = 0.6, flat = false, down = false } = {}) {
    const pts = P2.shape.rect(w, h), m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))), this.H.printed(pts, paint, { res })[0]);
    m.receiveShadow = true; m.userData.setGlow = (v) => { if (m.material.emissiveMap) m.material.emissiveIntensity = v; };
    this.put(m, x, y, flat ? z + h / 2 : z, ry); if (flat) m.rotation.x = -Math.PI / 2; if (down) m.rotation.x = Math.PI / 2; return m;
  }
  /** A cut-out of furniture.js; it turns with the viewer unless it is `fixed` facing `ry`. */
  cut(name, x, y, z, { s = 1, fixed = false, ry = 0 } = {}) {
    if (!Kit.cuts.has(name)) { const [pts, paint] = ART[name](); Kit.cuts.set(name, makeCard(pts, { paint, ...this.H.cardOpts(0, 0), back: false, contact: null, folds: ['bottom'] })); }
    const src = Kit.cuts.get(name), m = new THREE.Mesh(src.geometry, src.material); m.userData.setGlow = src.userData.setGlow; m.castShadow = m.receiveShadow = true; m.scale.setScalar(s); this.put(m, x, y, z, ry); if (!fixed) this.turn.push(m); return m;
  }
  hang(name, x, y, o = {}) { return this.cut(name, x, y, -this.r.d / 2 + 0.16, { fixed: true, ...o }); }
  solid(x, z, w, d) { x *= this.f; this.rects.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]); }
  thing(name, x, y, z, rad, says) { this.things.push({ name, at: [x * this.f, y, z + AWAY], rad, says }); }

  // ---- furniture -------------------------------------------------------------------------------------------------------------
  table(x, z, w, d, h, c = TIMBER) { this.box(c, w, 0.2, d, x, h - 0.2, z); for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(shade(c, -0.15), 0.22, h - 0.2, 0.22, x + a * (w / 2 - 0.25), 0, z + b * (d / 2 - 0.25)); this.solid(x, z, w, d); }
  /** A long carved seat (truong ky), its back toward `side` (-1 left, +1 right). */
  settle(x, z, len, side) { this.box(TIMBER, 1.3, 0.2, len, x, 1, z); this.box(shade(TIMBER, -0.1), 0.16, 1.5, len, x + side * 0.6, 1.1, z); for (const k of [-1, 1]) { this.box(TIMBER, 1.3, 1, 0.2, x, 0, z + k * (len / 2 - 0.2)); this.box(TIMBER, 1.2, 0.7, 0.16, x, 1.2, z + k * (len / 2 - 0.1)); } this.solid(x, z, 1.4, len); }
  /** A low platform bed with a mat. */
  divan(x, z, w, d, c = TIMBER) { this.box(c, w, 0.4, d, x, 0.7, z); this.sheet(w - 0.3, d - 0.3, MAT, x, 1.12, z, { flat: true }); this.sheet(w, 0.7, CARVED, x, 0.2, z + d / 2 + 0.02); for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(shade(c, -0.2), 0.4, 0.75, 0.4, x + a * (w / 2 - 0.2), 0, z + b * (d / 2 - 0.2)); this.solid(x, z, w, d); }
  cot(x, z, w, d) { this.box(BAMBOO, w, 0.18, d, x, 1, z); for (let i = 0; i < d / 0.3 - 1; i++) this.box(i % 2 ? '#c9ac66' : '#a88a48', w - 0.1, 0.06, 0.24, x, 1.18, z - d / 2 + 0.22 + i * 0.3); for (const a of [-1, 1]) for (const b of [-1, 1]) this.pole(shade(BAMBOO, -0.2), 0.13, 1, x + a * (w / 2 - 0.2), 0, z + b * (d / 2 - 0.2)); this.box('#c96a5a', 1.2, 0.35, 1, x - w / 2 + 0.9, 1.22, z); this.solid(x, z, w, d); }
  net(x, z, w, d) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 3.4, d), new THREE.MeshLambertMaterial({ color: '#f4efe0', transparent: true, opacity: 0.32, depthWrite: false })); this.put(m, x, 3.1, z); for (const a of [-1, 1]) for (const b of [-1, 1]) this.pole(BAMBOO, 0.08, 4.8, x + a * w / 2, 0, z + b * d / 2); }
  cabinet(x, z, w, h, d = 1.6, ry = 0, c = '#7a3f24') { this.box(shade(c, -0.1), w, h, d, x, 0, z, ry); const f = this.sheet(w, h, PANELLED(c), x + Math.sin(ry) * (d / 2 + 0.03), 0, z + Math.cos(ry) * (d / 2 + 0.03), { ry }); this.solid(x, z, ry ? d : w, ry ? w : d); return f; }
  /** A stepped altar against the back wall: `steps` [[width, height, depth], ...] from the back one forward. Returns each top [y, z]. */
  altar(x, steps) { let z = -this.r.d / 2 + 0.5; const z0 = z, out = []; for (const [w, h, d] of steps) { this.box(shade(RED, -0.1), w, h, d, x, 0, z + d / 2); this.sheet(w, h, this.r.wall === 'mud' ? PANELLED('#8a5a34') : CARVED, x, 0, z + d + 0.02); this.box(GILT, w + 0.3, 0.14, d + 0.1, x, h - 0.02, z + d / 2); out.push([h + 0.12, z + d / 2]); z += d; } const w = Math.max(...steps.map((q) => q[0])); this.solid(x, (z0 + z) / 2, w, z - z0); return out; }
  offerings(x, [y, z], w) { this.cut('huong', x, y, z); for (const s of [-1, 1]) { this.cut('nen', x + s * w * 0.2, y, z, { s: 0.9 }); this.cut(s < 0 ? 'senbinh' : 'quatmoi', x + s * w * 0.36, y, z + 0.05, { s: 0.85 }); } }
  column(x, z, h, c = TIMBER, rad = 0.36) { this.pole(STONE, rad * 1.7, 0.4, x, 0, z, rad * 1.4); this.pole(c, rad, h - 0.4, x, 0.4, z, rad * 0.9); if (c === RED) for (const y of [1.2, h * 0.62]) this.pole(GILT, rad * 1.04, 0.16, x, y, z); this.solid(x, z, rad * 3, rad * 3); }
  beam(w, y, z, c = TIMBER) { this.box(c, w, 0.4, 0.4, 0, y, z); }
  lantern(x, y, z) { this.cut('denlong', x, y, z); }
  jars(list) { for (const [x, z, s] of list) { this.cut('jar', x, 0, z, { s }); this.solid(x, z, 1.3 * s, 1); } }
  cushion(x, z, c = GILT) { this.pole(c, 0.75, 0.28, x, 0, z); }
  shelf(x, z, w, y, h = 0) { for (const k of [0, 1.5]) this.box(BAMBOO, w, 0.14, 1.2, x, y + k, z); for (const s of [-1, 1]) this.box(shade(BAMBOO, -0.2), 0.16, y + 1.6 + h, 0.16, x + s * w / 2, 0, z); this.solid(x, z, w, 1.2); }
}

// ---- the rooms, one builder for each kind of house --------------------------------------------------------------------------
/** A well-to-do family's three bays: the ancestors in the middle, the guests before them, beds on one side, work on the other. */
function brickHome(k, craft) {
  const { w, d, h } = k.r, back = -d / 2;
  for (const x of [-4.6, 4.6]) for (const z of [back + 4.2, 3.4]) k.column(x, z, h); k.beam(w - 0.4, h - 0.6, back + 4.2); k.beam(w - 0.4, h - 0.3, back + 0.3);
  const tops = k.altar(0, [[6, 3.6, 1.1], [5.4, 2.5, 1.2]]); k.cut('ngai', 0, ...tops[0], { s: 0.75 }); for (const s of [-1, 1]) k.cut('daobinh', s * 2.3, ...tops[0], { s: 0.6 }); k.offerings(0, tops[1], 5.4);
  k.hang('hoanhphi', 0, h - 1.75); for (const s of [-1, 1]) k.hang('cau', s * 3.7, 2.6); k.thing('Bàn thờ gia tiên', 0, 3.2, tops[1][1], 2, 'Thắp nén hương thơm nhớ ông bà.');
  k.table(0, 0.3, 2, 3.2, 1.5); k.cut('tra', 0, 1.5, 0.3); k.settle(-2.4, 0.3, 4, -1); k.settle(2.4, 0.3, 4, 1); k.thing('Trường kỷ và bàn trà', 0, 1.6, 0.3, 1.6, 'Mời bác xơi chén trà xanh!');
  k.divan(-9, -1.6, 5, 3.6); k.cut('dendau', -10.6, 1.12, -2.2); k.cut('sach', -8, 1.12, -1.8, { s: 0.8 }); k.thing('Sập gụ', -9, 1.2, -1.6, 1.8, 'Sập gụ mát rượi, ngả lưng một lát.');
  k.cabinet(-9, back + 1.2, 5, 3.4); k.cut('gom', -10, 3.4, back + 1.2); k.cut('daobinh', -8, 3.4, back + 1.2, { s: 0.7 }); k.thing('Tủ chè', -9, 2.4, back + 1.8, 1.6, 'Tủ chè khảm trai của cụ để lại.');
  k.cot(9.2, back + 3, 5.4, 3.6); k.net(9.2, back + 3, 5.4, 3.6); k.thing('Giường màn', 9.2, 1.8, back + 3, 1.8, 'Buông màn kẻo muỗi đốt!');
  k.hang('tranhlon', -6.4, 3.6); k.hang('tranhga', 6.4, 3.6); k.jars([[-11.6, 4.6, 1.2], [-10, 5.4, 0.9]]); k.cut('thoc', -8.2, 0, 5.2, { s: 1.1 });
  if (craft === 'luoi') { k.cut('luoi', 10.6, 0, 1.4); k.hang('non', 11.2, 4.6); k.cut('rau', 8.6, 0, 3.4); k.cut('luoi', 11.4, 0, 4, { s: 0.8 }); k.thing('Vó bắt cá', 10.6, 2.4, 1.4, 1.8, 'Nước lên, tối nay đi cất vó thôi!'); }
  else { k.cut('cuilua', 9.6, 0, 2.6, { s: 1.1 }); k.solid(9.6, 2.6, 2, 1); k.cut('nia', 11.6, 0, 4.4); k.cut('basket', 7.6, 0, 4.8); k.thing('Cối xay', 9.6, 1.4, 2.6, 1.4, 'Ù ù... xay bột làm bánh đây!'); }
  k.lantern(-4.6, h - 3.4, back + 4.7); k.lantern(4.6, h - 3.4, back + 4.7);
}
/** A poor family's thatched house: beaten earth, a cot, a hammock, the hearth, and each home's own trade. */
function thatchHome(k, trade) {
  const { w, d, h } = k.r, back = -d / 2;
  for (const x of [-3.8, 3.8]) k.column(x, back + 3.6, h, BAMBOO, 0.24); k.beam(w - 0.4, h - 0.5, back + 3.6, BAMBOO); k.beam(w - 0.4, h - 0.2, back + 0.3, BAMBOO);
  const top = k.altar(0, [[4, 3, 1.2]])[0]; k.offerings(0, top, 4); k.hang('tranhga', 0, 4); k.thing('Bàn thờ nhỏ', 0, 3.4, top[1], 1.4, 'Nhà nghèo, lòng thành là quý.');
  k.cot(-7.6, back + 2.4, 5, 3.2); k.thing('Chõng tre', -7.6, 1.4, back + 2.4, 1.7, 'Cót két... chõng tre mát lưng.'); k.hang('nia', -5, 3.4); k.hang('non', -9, 4); k.hang('non', -7.2, 4.4);
  k.cut('bep', 7.6, 0, back + 2.6); k.solid(7.6, back + 2.6, 3.4, 1.6); k.cut('cui', 9.6, 0, back + 4.6); k.shelf(6.6, back + 0.8, 3.4, 3); k.cut('gom', 6, 3.14, back + 0.9, { s: 0.8 }); k.cut('gom', 7.4, 4.64, back + 0.9, { s: 0.7 }); k.thing('Bếp củi ba ông đầu rau', 7.6, 1.6, back + 2.6, 1.8, 'Nồi cơm sôi lục bục, thơm quá!'); k.jars([[10, back + 1, 1.1], [9.8, 1.2, 1.2]]);
  k.sheet(4.4, 3.2, MAT, 0, 0.03, 1.4, { flat: true }); k.cut('mamcom', 0, 0.04, 1.4); for (const [x, z] of [[-2.8, 1.2], [2.8, 1.2]]) k.cushion(x, z, '#b98445'); k.thing('Mâm cơm', 0, 0.8, 1.4, 1.3, 'Cơm dẻo canh ngọt, mời cả nhà ăn cơm!');
  k.cut('dendau', 3.8, 0, back + 5); 
  const L = -7.4, R = 7.4, z = 3.4;
  if (trade === 'bom') { k.cut('vong', L, 0, 2.4, { fixed: true }); k.solid(L, 2.4, 7, 0.6); k.hang('dieu', 3.4, 4.4, { s: 0.8 }); k.cut('sach', R, 0, z); k.cut('thoc', R + 2, 0, z + 0.6); k.thing('Võng của Bờm', L, 1.4, 2.4, 2, 'Kẽo cà kẽo kẹt, võng đưa Bờm ngủ.'); }
  else if (trade === 'det') { k.cut('khungcui', L, 0, 2); k.solid(L, 2, 4, 1); k.cut('basket', L + 3, 0, z); k.cut('thoc', R, 0, z); k.thing('Khung cửi', L, 2.4, 2, 2, 'Lách cách, lách cách, thoi đưa!'); }
  else if (trade === 'nong') { k.cut('vong', L, 0, 2.4, { fixed: true }); k.solid(L, 2.4, 7, 0.6); k.cut('cuilua', R, 0, z); k.solid(R, z, 2, 1); for (const x of [-9.4, -7.6, -5.8]) k.cut('thoc', x, 0, 5.4, { s: 1.1 }); k.thing('Cối xay lúa', R, 1.4, z, 1.5, 'Vụ này thóc đầy bồ!'); }
  else { k.table(L, 2, 4.6, 2.2, 1.5, BAMBOO); k.cut('tranhlon', L - 1.2, 1.5, 2, { s: 0.6 }); k.cut('tranhga', L + 1, 1.5, 2, { s: 0.6 }); for (const [x, q] of [[-4.4, 'tranhlon'], [3, 'tranhlon'], [-2.4, 'tranhga']]) k.hang(q, x, 4, { s: 0.75 }); k.cut('gom', R, 0, z, { s: 1.2 }); k.thing('Tranh Đông Hồ', L, 2.4, 2, 2, 'Lợn đàn, gà đàn, in trên giấy điệp đấy!'); }
}
function communal(k) {
  const { w, d, h } = k.r, back = -d / 2;
  for (const x of [-13, -6, 6, 13]) for (const z of [back + 5, 3]) k.column(x, z, h, RED, 0.6); k.beam(w - 0.6, h - 0.5, back + 5, RED);
  const t = k.altar(0, [[9, 4.6, 1.8], [8.4, 3.2, 1.6], [7.6, 2, 1.6]]); k.cut('ngai', 0, ...t[0], { s: 1.15 }); for (const s of [-1, 1]) { k.cut('nen', s * 2.4, ...t[0], { s: 1.3 }); k.cut('daobinh', s * 3.5, ...t[1], { s: 0.9 }); k.cut('hac', s * 6.2, 0, back + 5.8, { s: 1.15 }); k.solid(s * 6.2, back + 5.8, 1.6, 1); k.cut('long', s * 4.9, 0, back + 3.2); k.cut('batbuu', s * 9.6, 0, back + 2.4); k.solid(s * 9.6, back + 2.4, 4, 0.8); k.hang('cau', s * 8, 4.4, { s: 1.05 }); }
  k.cut('dinhdong', 0, ...t[1], { s: 0.7 }); k.offerings(0, t[2], 7.6); k.hang('hoanhphi', 0, h - 2.2, { s: 1.4 });
  k.thing('Hương án thờ Thành hoàng', 0, 5, t[1][1], 3, 'Nơi thờ Thành hoàng, người có công lập làng.'); k.thing('Hạc đứng trên lưng rùa', -6.2, 2.8, back + 5.8, 1.6, 'Hạc chầu trên lưng rùa, trăm năm bền vững.'); k.thing('Bộ bát bửu', 9.6, 3, back + 2.4, 2, 'Tám món binh khí rước trong ngày hội.');
  for (const s of [-1, 1]) { k.divan(s * 9.5, 2.4, 6, 3.6); k.cut('tra', s * 9.5, 1.12, 2.4); k.cut('tra', s * 8, 1.12, 2.8, { s: 0.8 }); k.divan(s * 9.5, 7, 6, 2.8); k.cut('mamcom', s * 9.5, 1.12, 7); }
  k.thing('Chiếu của các cụ', -9.5, 1.4, 2.4, 2.2, 'Các cụ ngồi bàn việc làng ở đây.'); k.cut('trong', -16, 0, -2, { s: 1.5 }); k.solid(-16, -2, 4, 1); k.thing('Trống cái', -16, 2.4, -2, 2, 'Tùng! Tùng! Tùng!'); k.cut('chuong', 16, 0, -2, { s: 0.9 }); k.solid(16, -2, 4, 1); k.thing('Chuông đồng', 16, 2.6, -2, 2, 'Boong...');
  for (const x of [-9.5, 9.5]) k.lantern(x, h - 3.6, 3.2);
}
/** A pagoda's hall of worship: three Buddhas on a stepped altar, arhats along the sides, the bell and the drum. `big`: the great one. */
function pagoda(k, big) {
  const { w, d, h } = k.r, back = -d / 2, cx = w * 0.17, side = w / 2 - 3;
  for (const x of big ? [-cx * 2, -cx, cx, cx * 2] : [-cx, cx]) for (const z of [back + 6.6, 3.4]) k.column(x, z, h, RED, big ? 0.62 : 0.5); k.beam(w - 0.6, h - 0.5, back + 6.6, RED);
  const W = big ? 15 : 11, t = k.altar(0, [[W, 3.8, 2.2], [W - 1, 2.5, 1.7], [W - 2, 1.5, 1.5]]);
  k.cut('buddha', 0, ...t[0], { s: big ? 1.15 : 0.95 }); for (const s of [-1, 1]) { k.cut('buddha', s * W * 0.31, ...t[0], { s: big ? 0.9 : 0.72 }); k.cut('senbinh', s * W * 0.16, ...t[1], { s: 1 }); k.cut('lahan' + (s > 0 ? 2 : 3), s * W * 0.36, ...t[1], { s: 0.48 }); k.cut('phuon', s * (W / 2 + 1), h - 7.4, back + 1.4); k.hang('cau', s * (W / 2 + 2.6), 3.4, { s: 1.05 }); }
  k.offerings(0, t[2], W - 2); k.hang('hoanhphi', 0, h - 1.9, { s: 1.3 }); k.thing('Tam thế Phật', 0, 5.6, t[0][1], 3, 'Nam mô A Di Đà Phật.');
  k.cut('dinhdong', 0, 0, back + 8, { s: 1 }); k.solid(0, back + 8, 2.6, 1.2); k.thing('Đỉnh đồng', 0, 2, back + 8, 1.6, 'Khói trầm thơm ngát cả gian thờ.');
  k.cut('mo', -3.4, 0, back + 8, { s: 0.9 }); k.thing('Mõ', -3.4, 0.9, back + 8, 1.1, 'Cốc... cốc... cốc...'); for (let i = 0; i < (big ? 12 : 6); i++) { const n = big ? 6 : 3; k.cushion(((i % n) - (n - 1) / 2) * 2.5, back + (big ? 11 : 10.2) + Math.floor(i / n) * 2.2, i % 2 ? '#c96a3b' : GILT); }
  const rows = big ? 5 : 3; for (const s of [-1, 1]) { for (let i = 0; i < rows; i++) { const z = back + 2 + i * 2.9; k.box(shade(STONE, -0.1), 2.4, 1.1, 2.2, s * (w / 2 - 1.6), 0, z); k.cut(['lahan', 'lahan2', 'lahan3'][(i + (s > 0)) % 3], s * (w / 2 - 1.6), 1.1, z, { s: 0.62 }); k.solid(s * (w / 2 - 1.6), z, 2.4, 2.2); } }
  k.thing('Các vị La Hán', -side - 1.4, 3, back + 4.9, 2.4, 'Mỗi vị một dáng, hiền từ lắm.');
  k.cut('chuong', -side, 0, d / 2 - 3.6, { s: big ? 1.15 : 0.9 }); k.solid(-side, d / 2 - 3.6, 4, 1); k.thing('Đại hồng chung', -side, 3, d / 2 - 3.6, 2, 'Boong... boong...'); k.cut('trong', side, 0, d / 2 - 3.6, { s: 1.4 }); k.solid(side, d / 2 - 3.6, 4, 1); k.thing('Trống chùa', side, 2.2, d / 2 - 3.6, 2, 'Tùng... tùng...');
  if (big) for (const s of [-1, 1]) { k.cut('hophap', s * (cx * 2 + 1.6), 0, back + 3); k.solid(s * (cx * 2 + 1.6), back + 3, 2.6, 1.2); k.cut('hac', s * 9.6, 0, back + 6.8); k.thing('Tượng Hộ pháp', s * (cx * 2 + 1.6), 3.6, back + 3, 2, 'Ông Khuyến Thiện, ông Trừng Ác canh cửa Phật.'); }
  for (const x of [-cx, cx]) k.lantern(x, h - 3.6, 3.6);
}
function shrine(k) {
  const { w, d, h } = k.r, back = -d / 2; for (const s of [-1, 1]) k.column(s * 4.6, back + 4, h, RED, 0.4); k.beam(w - 0.4, h - 0.5, back + 4, RED);
  const t = k.altar(0, [[6.4, 3, 1.8], [5.6, 1.8, 1.5]]); k.cut('mau', 0, ...t[0], { s: 0.62 }); for (const s of [-1, 1]) { k.cut('nen', s * 1.6, ...t[0], { s: 1.1 }); k.cut('daobinh', s * 2.5, ...t[0], { s: 0.6 }); k.hang('cau', s * 4, 1.8); k.cushion(s * 1.3, 1.6, C.red); } k.offerings(0, t[1], 5.6); k.hang('hoanhphi', 0, h - 1.6, { s: 0.9 }); k.thing('Ban thờ Mẫu', 0, 4, t[0][1], 2, 'Cầu cho mưa thuận gió hòa.');
  k.cut('ngua', -6, 0, -1); k.solid(-6, -1, 3, 0.8); k.thing('Ngựa giấy', -6, 2, -1, 1.6, 'Ngựa giấy cúng Thánh, trắng như bông.'); k.cut('long', 6, 0, -1.6); k.jars([[6.4, 1.8, 0.8]]); k.lantern(-3, h - 3.2, 1); k.lantern(3, h - 3.2, 1);
}
function stall(k, kind) {
  const { w, d, h } = k.r, back = -d / 2, goods = { qua: ['basket', 'quatmoi', 'thoc'], rau: ['rau', 'rau', 'basket'], banh: ['banh', 'banh', 'thoc'] }[kind];
  for (const x of [-5, 5]) k.column(x, 2.6, h, BAMBOO, 0.24);
  for (const x of [-5.6, 0, 5.6]) { k.shelf(x, back + 1, 4.4, 1.6); for (const [dx, y] of [[-1.2, 1.74], [1, 1.74], [0, 3.24]]) k.cut(goods[(dx > 0) + (y > 3)], x + dx, y, back + 1.1, { s: 0.8 }); }
  k.table(-1.6, -0.6, 8, 2, 1.7, '#b88a52'); for (let i = 0; i < 4; i++) k.cut(goods[i % 3], -4.6 + i * 2, 1.7, -0.6, { s: 0.85 }); k.thing({ qua: 'Sạp hoa quả', rau: 'Sạp rau tươi', banh: 'Sạp bánh quê' }[kind], -1.6, 2.4, -0.6, 2.4, { qua: 'Cam, bưởi, hồng... ngọt lịm!', rau: 'Rau muống, rau cải còn đẫm sương!', banh: 'Bánh đa, bánh đúc, bánh gai đây!' }[kind]);
  if (kind === 'banh') { k.cut('bep', 6.4, 0, -0.6); k.cut('xung', 4.2, 0, 0.2); k.solid(5.4, -0.4, 4.4, 1.4); k.thing('Chõ xôi', 4.2, 2, 0.2, 1.4, 'Xôi vừa chín tới, nghi ngút khói!'); } else { k.cut('nia', 5.6, 0, -0.6); k.cut('basket', 6.6, 0, 0.6); k.jars([[4.4, -0.2, 0.9]]); }
  k.table(5, 3.6, 3, 1.2, 0.9, BAMBOO); k.cut('tra', 5, 0.9, 3.6, { s: 0.8 }); for (const x of [-7.4, -5.8]) k.cut(goods[0], x, 0, 3.4); k.hang('non', -3, 4.4); k.hang('nia', 3, 3.8); k.lantern(-5, h - 3, 3); k.lantern(5, h - 3, 3);
}
/** A village classroom: the green chalkboard and the teacher's platform, a slogan over them, rows of desks with the pupils at work. */
const BOARD = (lines) => (P) => { const { box, r } = P; P.fill('#2f5a46'); P.felt(0.7); P.draw((g) => { for (let i = 0; i < 40; i++) { g.fillStyle = rgba('#e8efe6', 0.06); D.ell(g, box.x0 + r() * box.w, r() * box.h, 0.3 + r() * 1.2, 0.1 + r() * 0.3); } lines.forEach((t, i) => words(g, t, box.x0 + 0.5, box.h - 0.5 - i * 0.86, i ? 0.56 : 0.62, i ? '#f2f2e6' : '#f4dc84', 'left', i ? 'normal' : 'bold')); }); };
const SLOGAN = (t) => (P) => { P.fill(C.red); P.felt(0.6); P.draw((g) => words(g, t, 0, P.box.h / 2, P.box.h * 0.5, '#f6e08a')); };
const pupil = [{ shirt: '#f6f1e2', pants: '#37597a', hat: 'trai' }, { shirt: '#f6f1e2', pants: '#2f2826', hat: 'bun' }, { shirt: '#e9e1c8', pants: '#37597a', hat: 'khan' }, { shirt: '#f6f1e2', pants: '#4a3a30', hat: 'trai' }];
function school(k, lines) {
  const { H, r } = k, { w, d, h } = r, back = -d / 2; k.pupils = [];
  k.box(TIMBER, 10.6, 4.3, 0.2, 0, 1.9, back + 0.12); k.sheet(10, 3.7, BOARD(lines), 0, 2.2, back + 0.25, { res: 1 }); k.box('#b88a52', 10.2, 0.14, 0.4, 0, 2.06, back + 0.42);
  k.sheet(11, 0.9, SLOGAN('TIÊN HỌC LỄ — HẬU HỌC VĂN'), 0, h - 1.25, back + 0.2); k.thing('Bảng đen', 0, 4, back + 0.4, 3, lines[0] + ': ' + lines[1].replace(/ {2,}/g, ' '));
  k.box('#8a5a34', 12, 0.4, 2.6, 0, 0, back + 1.5); k.solid(0, back + 1.5, 12, 2.6);
  k.table(7.8, back + 4.4, 3.4, 1.8, 1.7); k.cut('sach', 7.2, 1.7, back + 4.4, { s: 0.7 }); k.cut('dendau', 8.8, 1.7, back + 4.4); k.box(TIMBER, 1.1, 1, 1, 7.8, 0, back + 5.8); k.solid(7.8, back + 5.8, 1.1, 1);
  k.thing('Bàn của thầy', 7.8, 2.2, back + 4.4, 1.6, 'Sổ điểm, lọ mực tím và cây thước kẻ.');
  let n = 0; for (const z of [-2.6, 0.6, 3.8]) for (const cx of [-5, 5]) {
    k.table(cx, z, 7, 1.3, 1.45, '#9a6a3e'); k.box('#8a5a34', 7, 0.16, 0.7, cx, 0.86, z + 1.15); for (const s of [-1, 1]) k.box(shade('#8a5a34', -0.15), 0.18, 0.86, 0.5, cx + s * 3.1, 0, z + 1.15); k.solid(cx, z + 1.15, 7, 0.7);
    for (const dx of [-1.8, 1.8]) { const P = person(H, 'pupil-' + r.id + n, pupil[n % 4]); P.node.scale.setScalar(0.95); k.put(P.node, cx + dx, 0.2, z + 1.15); k.turn.push(P.node); k.pupils.push(P); P.j.legF.rotation.z = 1.5; P.j.legB.rotation.z = 1.35; k.cut('sach', cx + dx + 0.6, 1.45, z, { s: 0.42 }); n++; }
  }
  k.thing('Bàn ghế học trò', -5, 2, 0.6, 2.4, 'Mỗi bàn hai trò, ngồi ngay ngắn chép bài.');
  k.shelf(-10.2, back + 1, 2.6, 1.8); k.cut('sach', -10.2, 1.94, back + 1.1, { s: 0.8 }); k.cut('sach', -10.2, 3.44, back + 1.1, { s: 0.8 }); k.thing('Tủ sách', -10.2, 2.6, back + 1, 1.4, 'Quốc văn giáo khoa thư, sách tính đố...');
  for (const x of [-7, 7]) k.hang('non', x, 4.6); k.jars([[10.4, 5.6, 1]]); k.lantern(-5, h - 3.2, 1); k.lantern(5, h - 3.2, 1);
}

// who: somebody at home [looks, x, z, name, says]
const granny = { shirt: '#6b4a3a', pants: '#2f2826', skirt: true, hat: 'khan' }, wife = { shirt: '#8c5b3f', pants: '#37597a', yem: true, hat: 'bun' }, monk = { shirt: '#a87a3a', pants: '#8a6230', hat: 'su', skirt: true }, elder = { shirt: '#4b4a58', pants: '#efe6d2', hat: 'cu' };
const CLASS = { w: 24, d: 18, h: 7.6, wall: 'mud', floor: 'earth', point: true }, master = { shirt: '#2f2826', pants: '#efe6d2', hat: 'khan', tool: tools.cane }, HOME = { w: 26, d: 15, h: 8, wall: 'lime', floor: 'tile' }, HUT = { w: 22, d: 14, h: 7, wall: 'mud', floor: 'earth' }, SHOP = { w: 18, d: 11, h: 6.4, wall: 'mud', floor: 'earth' };
const ROOMS = {
  dinh: { name: 'Trong đình làng', w: 38, d: 22, h: 10.5, wall: 'wood', floor: 'tile', make: communal, who: [elder, -4.4, -1.4, 'Ông thủ từ', ['Mời vào đình lễ Thành hoàng.', 'Nhớ bỏ guốc ngoài thềm nhé!']] },
  chua: { name: 'Trong chùa làng', w: 32, d: 19, h: 10, wall: 'wood', floor: 'stone', make: (k) => pagoda(k, false), who: [monk, 4, -0.6, 'Chú tiểu', ['A Di Đà Phật.', 'Thí chủ vào lễ Phật ạ.']] },
  chualon: { name: 'Trong chùa lớn', w: 46, d: 27, h: 12, wall: 'wood', floor: 'stone', make: (k) => pagoda(k, true), who: [monk, 4.4, -5, 'Sư trụ trì', ['Thí chủ thắp nén nhang cầu an.', 'A Di Đà Phật.']] },
  mieu: { name: 'Trong miếu nhỏ', w: 16, d: 11, h: 7.4, wall: 'wood', floor: 'stone', make: shrine, who: [granny, 3.2, 1.4, 'Bà từ', ['Con thắp nén nhang đi con.']] },
  A: { ...HOME, name: 'Trong nhà ngói ba gian', make: (k) => brickHome(k, 'xay'), who: [granny, -5.8, 2.6, 'Bà nội', ['Cháu ăn cơm chưa?', 'Ngồi đây bà kể chuyện cổ tích cho nghe.']] },
  D: { ...HOME, flip: true, name: 'Trong nhà ngói bên sông', make: (k) => brickHome(k, 'luoi'), who: [elder, 6, 3.4, 'Ông chài', ['Hôm nay được mẻ cá to!', 'Vá lưới xong là ra sông.']] },
  B: { ...HUT, name: 'Trong nhà tranh nhà nông', make: (k) => thatchHome(k, 'nong'), who: [wife, 4.4, -2.4, 'Cô nhà nông', ['Cơm sắp chín rồi!', 'Trời này phơi thóc thì tuyệt.']] },
  C: { ...HUT, name: 'Trong nhà Bờm', make: (k) => thatchHome(k, 'bom'), who: [wife, 4.4, -2.4, 'Mẹ Bờm', ['Bờm ơi, về ăn cơm!', 'Nghịch ít thôi con nhé.']] },
  E: { ...HUT, flip: true, name: 'Trong nhà dệt vải', make: (k) => thatchHome(k, 'det'), who: [wife, -4.6, 2.6, 'Cô dệt vải', ['Tấm vải này để may áo Tết.', 'Lách cách suốt ngày vui lắm!']] },
  F: { ...HUT, name: 'Trong nhà làm tranh Đông Hồ', make: (k) => thatchHome(k, 'tranh'), who: [elder, -4, 2.8, 'Nghệ nhân in tranh', ['Màu đỏ này từ sỏi son đấy.', 'Tranh Tết in xong cả rồi!']] },
  S0: { ...SHOP, name: 'Trong hàng hoa quả', make: (k) => stall(k, 'qua'), who: [wife, 1.6, -2.4, 'Chị hàng quả', ['Nếm thử một múi đi!']] },
  S1: { ...SHOP, name: 'Trong hàng rau', make: (k) => stall(k, 'rau'), who: [granny, 1.6, -2.4, 'Bà hàng rau', ['Mua mớ rau ủng hộ bà.']] },
  L0: { ...CLASS, name: 'Trong lớp vỡ lòng', make: (k) => school(k, ['Bài 1: Chữ cái', 'a   ă   â   b   c   d   đ', 'e   ê   g   h   i   k   l', 'o   ô   ơ   u   ư   y']), who: [{ shirt: '#f4efe0', pants: '#2f2826', skirt: true, hat: 'bun' }, -3.6, -7.6, 'Cô giáo', ['Các em đọc theo cô: a, ă, â...', 'Ngồi thẳng lưng, cầm bút cho đúng nào!'], 0.4] },
  L1: { ...CLASS, name: 'Trong lớp học chữ', make: (k) => school(k, ['Tập đọc: Quê hương', 'Quê hương là chùm khế ngọt', 'Cho con trèo hái mỗi ngày.', 'Quê hương là đường đi học...']), who: [master, -3.6, -7.6, 'Thầy đồ', ['Trò nào đọc to bài này?', 'Nét chữ, nết người các trò ạ.'], 0.4] },
  L2: { ...CLASS, name: 'Trong lớp học tính', make: (k) => school(k, ['Số học: cộng và trừ', '2 + 3 = 5        4 + 4 = 8', '7 − 2 = 5        9 − 3 = 6', '3 × 3 = 9        10 : 2 = 5']), who: [master, -3.6, -7.6, 'Thầy giáo', ['Ba nhân ba bằng mấy nào?', 'Học thuộc bảng cửu chương nhé!'], 0.4] },
  S2: { ...SHOP, name: 'Trong hàng bánh', make: (k) => stall(k, 'banh'), who: [wife, 1.6, -2.4, 'Chị hàng bánh', ['Bánh gai mới hấp đây!']] },
  ...ESTATE_ROOMS,
};

export function buildRooms({ H, V, env, cast, cam, hero, moved }) {
  const { actors, fold } = cast, built = new Map(), title = document.querySelector('#plate strong'), outside = title.textContent;
  let key = null, kit = null, offered = null, offerT = 0, look = 0;
  H.lamp(0, 7, AWAY + 2, 1.5, 34);   // the one lamp that lights whichever room is out
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), paperMaterial({ color: '#4a3524', map: H.paper.map })); yard.position.set(0, -0.5, AWAY); yard.visible = false; yard.receiveShadow = true; H.scene.add(yard);

  function build(id) {
    const r = { x: 0, z: AWAY, id, ...ROOMS[id] }, { w, d, h } = r, k = new Kit(H, r), side = { res: 0.5 };
    r.look = { x: 0, z: AWAY - d * 0.06, y: h * 0.44, pitch: 25, dist: w * 1.2 + d / 2, lens: 1 };
    k.box('#6a4a2e', w + 1, 0.46, d + 1, 0, -0.48, 0); k.sheet(w, d, FLOOR[r.floor], 0, 0, 0, { flat: true, res: 0.8 });
    const windows = (P) => { WALL[r.wall](P); if (w < 30 && r.wall !== 'wood') for (const s of [-1, 1]) pane(P, s * w * 0.4 - 1.1, h * 0.45, 2.2, h * 0.24, 5, r.wall === 'mud' ? '#95693f' : C.wood); };
    k.sheet(w, h, windows, 0, 0, -d / 2); k.sheet(d, h, WALL[r.wall], -w / 2, 0, 0, { ry: Math.PI / 2, ...side }); k.sheet(d, h, WALL[r.wall], w / 2, 0, 0, { ry: -Math.PI / 2, ...side });
    k.sheet(w, h, (P) => { WALL[r.wall](P); doors(P, 0, w * 0.2, h * 0.62, 0.1); }, 0, 0, d / 2, { ry: Math.PI, ...side });
    k.sheet(w, d, (P) => { P.fill(r.wall === 'mud' ? '#a5823f' : '#6d3a24'); P.draw((g) => { g.fillStyle = rgba('#2b160a', 0.5); for (let x = P.box.x0; x < P.box.x1; x += 1.6) g.fillRect(x, 0, 0.3, d); }); }, 0, h, -d / 2, { down: true, res: 0.3 });   // a ceiling, seen only from below
    k.f = r.flip ? -1 : 1; k.seats = r.make(k);
    { const [looks, x, z, name, says, y = 0] = r.who, P = person(H, 'room-' + id, looks), s = 1.16; P.node.scale.setScalar(s); k.put(P.node, x, y, z); k.turn.push(P.node); k.resident = P; P.at = [x * k.f, y, z]; k.solid(x, z, 1, 0.8); let i = 0; k.things.unshift({ name, at: [x * k.f, y + 1.6 * s, z + AWAY], rad: 1.2, get says() { k.wave = 1.6; return says[i++ % says.length]; } }); }
    H.glowing(k.g); return k;
  }

  // ---- villagers who came in out of the rain or for the night stand about in their own house's room ----------------------------
  const spot = (n) => { const { w, d } = kit.r, across = Math.max(2, Math.floor((w * 0.62) / 3)); for (let i = n; i < n + 60; i++) { const x = ((i % across) - (across - 1) / 2) * 3, z = d / 2 - 3.2 - Math.floor(i / across) % 3 * 2.2; if (free(x, z + AWAY) && !actors.some((b) => b.guest && Math.hypot(b.pos.x - x, b.pos.z - z - AWAY) < 1.5)) return [x, z + AWAY]; } return [0, AWAY + d / 2 - 2]; };
  // a room with seats: each takes a free one, at table by day, in bed by night; the animals have theirs in the stall
  const hold = (a, on) => { for (const t of ['tool', 'pole', 'gui', 'con']) if (a.P.j?.[t]) a.P.j[t].visible = on; };   // tools are put down at table and in bed; a fan stays in hand over tea
  const settle = (a, n) => { const s = kit.seats, seat = s && (a.kind === 'person' ? (kit.late ? s.night : s.day) : s.beasts || []).find((q) => !actors.some((b) => b.seat === q)), [x, z] = seat ? [seat[0], seat[1] + AWAY] : spot(n); a.seat = seat; a.pose = a.kind === 'person' && seat?.[2]; a.lift = seat?.[3] || 0; hold(a, !a.pose || a.pose === 'tra'); a.pos.x = x; a.pos.z = z; };
  const welcome = (a, n) => { settle(a, n); a.guest = true; a.drive = () => { a.mode = 'idle'; a.head = [a.seat?.[4] || a.face, 0]; }; fold(a, true); };
  const goodbye = (a) => { if (!a.guest) return; a.guest = false; a.drive = a.seat = a.pose = null; hold(a, true); a.lift = 0; a.mode = 'in'; fold(a, false); a.h.spring.reset(0); [a.pos.x, a.pos.z] = a.home; a.t = 0.2 + Math.random() * 2; };
  function company() {
    const homes = (kit.r.homes || [key]).map((k) => V.doors[k]), late = env.night > 0.6; let n = 0;
    if (kit.late !== late) { kit.late = late; for (const a of actors) if (a.seat) { a.seat = null; settle(a, 0); } }   // bedtime, or morning
    for (const a of actors) if (homes.includes(a.home)) { const plan = a.sched?.(env.hour), stay = !a.keep && !env.festival && !(a.bed && (env.night > 0.6 || plan === 'home')) && (env.rain > a.shelterAt * 0.6 || (a.nightHome && env.night > 0.6) || plan === 'in'); n++; if (a.guest && !stay) goodbye(a); else if (!a.guest && stay && a.hidden && !a.drive) welcome(a, n * 2); }
  }

  const free = (x, z) => { const { w, d } = kit.r, lx = x, lz = z - AWAY; return Math.abs(lx) < w / 2 - 0.8 && Math.abs(lz) < d / 2 - 0.8 && !kit.rects.some(([a, b, c, e]) => lx > a - 0.35 && lx < b + 0.35 && lz > c - 0.35 && lz < e + 0.35); };
  const veil = () => { const el = $('veil'); el.classList.remove('lift'); void el.offsetWidth; el.classList.add('lift'); };
  function offer(id) { if (env.shut) return; offered = id; offerT = 9; $('enter').textContent = `Vào ${ROOMS[id].name.slice(6)}`; $('enter').hidden = false; }
  function enter(id) {
    if (key || env.folded || !ROOMS[id] || env.shut) return;   // env.shut: every door closed while a game is on (contest.js)
    if (!built.has(id)) built.set(id, build(id));
    key = id; kit = built.get(id); kit.g.visible = yard.visible = env.indoors = true; offerT = 0; $('enter').hidden = true; look = 0;
    if (hero()) moved(0, AWAY + kit.r.d / 2 - 1.8);
    cam.enter(kit.r); company(); document.body.classList.add('indoors'); title.textContent = kit.r.name; veil();
  }
  function leave() {
    if (!key) return;
    for (const a of actors) goodbye(a);
    yard.visible = env.indoors = false; drop(key); const door = V.doors[key]; key = kit = null;
    if (hero()) moved(...door);
    cam.leave(); document.body.classList.remove('indoors'); title.textContent = outside; veil();
  }
  /** Free a room's prints when it is left (it is printed again, in a third of a second, if somebody comes back). */
  function drop(id) {
    const k = built.get(id), keep = new Set([...Kit.mats.values(), ...Object.values(H.paper)]); built.delete(id); H.unglow(k.g); H.scene.remove(k.g);
    for (const c of Kit.cuts.values()) keep.add(c.geometry).add(c.material);
    k.g.traverse((o) => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); for (const m of [o.material].flat()) if (m && !keep.has(m)) { for (const v of Object.values(m)) if (v?.isTexture && !keep.has(v)) v.dispose(); m.dispose(); } });
  }
  $('enter').onclick = () => enter(offered); $('leave').onclick = leave;
  addEventListener('keydown', (e) => { if (e.key === 'Escape') leave(); });

  // out of doors the rooms' lamp has nothing to light: it goes to whichever of V.lamps is nearest the view, so the new places cost no light of their own
  let den = null; const ROAM = new THREE.Vector3(0, 7, AWAY + 2);
  function lamp() {
    if (!(den ??= H.lampLights?.find((q) => q.position.z === AWAY + 2))) return; const near = (q) => Math.hypot(q[0] - H.target.x, q[2] - H.target.z), s = !key && V.lamps?.reduce((a, b) => (near(b) < near(a) ? b : a));
    if (s) { den.position.set(...s); den.distance = 17; } else { den.position.copy(ROAM); den.distance = 34; }
  }
  function step(t, dt) {
    lamp(); if (offerT > 0 && (offerT -= dt) <= 0) $('enter').hidden = true;
    if (!key) return;
    for (const m of kit.turn) m.rotation.y = H.cam.yaw;
    const j = kit.resident.j; kit.wave = Math.max(0, (kit.wave || 0) - dt); const late = kit.pupils && schoolAt(env.hour) !== 'in' && env.rain < 0.3;   // class is held by the clock, and through the rain
    j.armF.rotation.z = kit.wave ? 2.5 + Math.sin(t * 11) * 0.4 : kit.r.point && !late ? 2.0 + Math.sin(t * 0.8) * 0.25 : 0.3 + Math.sin(t * 1.3) * 0.2;
    if (kit.pupils) kit.resident.node.position.set(...(late ? [5.4 * kit.f, 0, -kit.r.d / 2 + 4.4] : kit.resident.at));   // after dark the teacher marks the day's work at the desk
    if (kit.pupils) kit.pupils.forEach((P, i) => { P.node.visible = !late; const up = Math.sin(t * 0.35 + i * 2.3) > 0.96; P.j.armF.rotation.z = up ? 2.9 : 0.95 + Math.sin(t * 6 + i) * 0.1; P.j.armB.rotation.z = 0.85; P.j.head.rotation.z = up ? 0.15 : -0.12 + Math.sin(t * 0.7 + i) * 0.05; });   // the class writes; now and then a hand goes up
    j.head.rotation.z = Math.sin(t * 0.9) * 0.05;
    if ((look -= dt) <= 0) { look = 0.5; company(); }
  }
  return { step, offer, enter, leave, has: (id) => id in ROOMS, get on() { return key; }, get things() { return kit.things; }, free };
}
