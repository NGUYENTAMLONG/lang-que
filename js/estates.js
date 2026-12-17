// East of the old village: the martial-arts school behind the great pagoda, the lodging house with its buffalo shed beside
// it, and the rich man's walled manor next door. This file has the land, the buildings, the people and how they move;
// what is inside the houses is in estate-rooms.js.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import * as A from './art.js';
import { ART } from './furniture.js';
import { tools } from './cast.js';

const { C } = A, { shade, mix, rgba, draw2: D, drawnPiece, pathLine } = P2, PI = Math.PI;

// ---- the land, printed by village.js -------------------------------------------------------------------------------------------
const DOJO = { x0: 73.5, x1: 94.5, z0: -57.4, z1: -43.6 }, MANOR = { x0: 122.6, x1: 153.4, z0: -42.5, z1: -10.9, x: 138 };
const SLEEPERS = { x: 103, z: -49.6 }, INN = { x: 104.5, z: -30.6 }, SHED = { x: 115.6, z: -30.8 };
export const LAND = {
  courts: [[DOJO.x0, DOJO.x1, DOJO.z0, DOJO.z1], [129.6, 147.4, -30.4, -12.6]],
  yards: [[109, -26.4, 11.4, 3.5], [103, -47.4, 5.6, 1.7], [126, -28, 3, 2.4], [150, -28, 3, 3], [138, -8.8, 3.4, 1.6]],
  open: [[84, -51, 13, 10], [109, -28, 12.5, 7], [103, -50, 6.6, 5], [138, -26, 17, 18]],   // no bushes here: [x, z, half-width, half-depth]
  paths: [[[73, -25.6], [68.8, -31], [68.8, -39.6], [73, -45.2], [78, -45]], [[94, -46.6], [99, -47.4], [103, -47.8]],      // round the pagoda to the school, and on to the sleeping house
    [[99, -11.9], [105.5, -14.6], [110.4, -19], [111.2, -24.6]], [[111.6, 0.4], [112.8, -8], [112.4, -16], [111.2, -24.6]],   // off the dike, and up from the river road, to the lodging house
    [[138, 0.4], [138, -6], [138, -12.6]]].map((p) => pathLine(p)),
  plots: [[98.6, 108, -46.2, -41.6, 'green'], [112, 120.6, -58, -47, 'gold'], [112, 120.6, -45.6, -37, 'green'], [126, 150, -57, -46, 'green'], [114, 134.4, -8.2, -2.4, 'green'], [141.6, 151, -8.2, -2.4, 'gold'],
    [106, 122, 17, 24, 'green'], [124, 143, 17, 24, 'gold'], [94, 112, 26, 33.6, 'gold'], [114, 138, 26, 33.6, 'water'], [92, 110, 35.4, 41, 'green'], [112, 130, 35.4, 41, 'gold'],
    [-74, -55, -58, -46, 'green'], [-53, -34, -56, -45, 'gold'], [-32, -12, -50, -42, 'green'], [-32, -10, -63, -52, 'water'], [-6, 16, -64, -53, 'green'], [18, 40, -64, -53, 'gold'], [42, 62, -62, -51, 'green']],
};

// ---- buildings -----------------------------------------------------------------------------------------------------------------
/** A front with a name board hung over the door. */
const board = (front, text, y = 0.66) => (P) => { front(P); const { h } = P.box, w = text.length * 0.37 + 0.6; P.layer((g) => D.rect(g, -w / 2, h * y, w, 0.8, 0.06), C.gold, { lip: 1 }); P.layer((g) => D.rect(g, -w / 2 + 0.1, h * y + 0.1, w - 0.2, 0.6, 0.04), C.lacquer, { lip: 0.6 }); P.draw((g) => A.words(g, text, 0, h * y + 0.4, 0.46, '#f6e08a')); };
/** An open-fronted cattle shed: deep shade, straw, bamboo posts and rails. */
const shedFront = (P) => {
  const { box, r } = P, w = box.w, h = box.h; P.gradient('#4a3622', '#2e2116', 0.5); P.felt(0.8);
  P.layer((g) => { g.beginPath(); g.moveTo(box.x0, 0); for (let x = box.x0; x <= box.x1 + 0.2; x += 0.3) g.lineTo(x, 0.5 + r() * 0.35); g.lineTo(box.x1, 0); g.fill(); }, '#d9b75c', { lip: 0.8 });
  P.draw((g) => { for (let i = 0; i < 150; i++) { g.strokeStyle = rgba(i % 2 ? '#f5e3ad' : '#9c7c34', 0.7); g.lineWidth = 0.04; const x = box.x0 + r() * w, y = r() * 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 0.5, y + r() * 0.24); g.stroke(); } });
  P.layer((g) => { for (const y of [0.75, 1.25]) D.rect(g, box.x0, y, w, 0.13); }, '#b89a55', { lip: 0.9 });
  P.layer((g) => { for (let i = 0; i <= 4; i++) D.rect(g, box.x0 + (w - 0.26) * i / 4, 0, 0.26, h); D.rect(g, box.x0 - 1, h - 0.26, w + 2, 0.4); }, '#a98a4c', { lip: 1 });
};
/** A plank granary, its little door high up, and the sign for full measures. */
const barnFront = (P) => {
  const { box } = P, w = box.w, h = box.h; A.tones('#9a6a3e', 0.1)(P); P.draw((g) => { g.fillStyle = rgba('#4d2c16', 0.5); for (let x = box.x0; x < box.x1; x += 0.42) g.fillRect(x, 0, 0.05, h); });
  P.layer((g) => { for (const x of [box.x0, -w * 0.2, w * 0.2 - 0.2, box.x1 - 0.24]) D.rect(g, x, 0, 0.24, h); D.rect(g, box.x0, 0.3, w, 0.22); D.rect(g, box.x0, h - 0.3, w, 0.3); }, C.wood, { lip: 0.9 });
  P.layer((g) => D.rect(g, -w * 0.15, 0.6, w * 0.3, h * 0.5), '#6b4226', { lip: 0.8 }); P.layer((g) => { g.save(); g.translate(0, h * 0.36); g.rotate(PI / 4); g.fillRect(-0.42, -0.42, 0.84, 0.84); g.restore(); }, C.red, { lip: 0.8 }); P.draw((g) => A.words(g, 'THÓC', 0, h * 0.36, 0.3, '#f6e08a'));
};
/** The rich man's house: lime end bays with round moon windows, three bays of carved folding doors, lacquered posts. */
const manorFront = (P) => {
  const { box } = P, w = box.w, h = box.h, bay = w * 0.2; A.tones('#f4ead0', 0.05)(P);
  for (const s of [-1, 1]) { const x = s * w * 0.4; P.layer((g) => D.ell(g, x, h * 0.5, 0.86, 0.86), C.wood, { lip: 0.9 }); P.layer((g) => D.ell(g, x, h * 0.5, 0.7, 0.7), '#f3bd5c', { lip: 0, shadow: 0.6 }); P.glow((g) => { g.fillStyle = '#fff'; D.ell(g, x, h * 0.5, 0.7, 0.7); });
    P.draw((g) => { g.fillStyle = C.lacquer; for (const k of [-0.36, 0, 0.36]) { D.rect(g, x + k - 0.04, h * 0.5 - 0.62, 0.08, 1.24); D.rect(g, x - 0.62, h * 0.5 + k - 0.04, 1.24, 0.08); } }); }
  for (const i of [-1, 0, 1]) { const x0 = i * bay - bay / 2 + 0.18, bw = bay - 0.36, n = 4, p = bw / n; P.layer((g) => D.rect(g, x0, 0.5, bw, h * 0.68), '#f2b957', { lip: 0, shadow: 0.5 }); P.glow((g) => { g.fillStyle = '#fff'; for (let q = 0; q < n; q++) g.fillRect(x0 + q * p + 0.1, h * 0.46, p - 0.2, h * 0.24); });
    P.layer((g) => { for (let q = 0; q < n; q++) { D.rect(g, x0 + q * p + 0.02, 0.5, p - 0.04, h * 0.33); D.rect(g, x0 + q * p + 0.02, h * 0.71, p - 0.04, 0.2); for (const k of [0.02, p - 0.1]) D.rect(g, x0 + q * p + k, 0.5, 0.08, h * 0.66); } }, '#7a3a20', { lip: 0.9 });
    P.draw((g) => { for (let q = 0; q < n; q++) { const x = x0 + q * p; g.fillStyle = '#a9623a'; D.rect(g, x + 0.12, 0.62, p - 0.24, h * 0.24, 0.04); g.fillStyle = C.gold; D.ell(g, x + p / 2, 0.62 + h * 0.12, 0.09, 0.14); g.fillStyle = '#5e2c1a'; for (let y = h * 0.5; y < h * 0.7; y += 0.2) D.rect(g, x + 0.1, y, p - 0.2, 0.035); D.rect(g, x + p / 2 - 0.02, h * 0.46, 0.04, h * 0.24); } }); }
  P.layer((g) => { D.rect(g, box.x0 - 1, h - 0.5, w + 2, 0.6); for (const k of [-1.5, -0.5, 0.5, 1.5]) D.rect(g, k * bay - 0.18, 0.4, 0.36, h); }, C.lacquer, { lip: 1, shadow: 1.2 });
  P.draw((g) => { g.fillStyle = C.gold; for (let x = box.x0 + 0.3; x < box.x1; x += 0.5) D.ell(g, x, h - 0.26, 0.1, 0.07); }); P.layer((g) => { for (const k of [-0.5, 0.5]) D.rect(g, k * bay - 0.13, h * 0.3, 0.26, h * 0.4, 0.03); }, C.gold, { lip: 0.7 });
  P.layer((g) => D.rect(g, box.x0 - 1, -1, w + 2, 1.42), C.stone, { lip: 1 }); P.draw((g) => { g.fillStyle = rgba('#6f6450', 0.4); for (let x = box.x0; x < box.x1; x += 0.8) D.rect(g, x, 0, 0.04, 0.42); D.rect(g, -bay / 2, 0.14, bay, 0.04); D.rect(g, -bay / 2, 0.28, bay, 0.04); });
};
/** The ridge of the manor: a lime coping, curled at the ends, with a sun between clouds. */
const ridge = (w) => drawnPiece((g, ink) => { g.fillStyle = ink(mix(C.cream, C.stone, 0.4)); D.rect(g, -w / 2, 0, w, 0.36, 0.05); for (const s of [-1, 1]) { P2.fillLimb(g, s * w * 0.44, 0.2, s * w * 0.5, 0.4, s * w * 0.515, 1.05, 0.44, 0.14); for (const k of [0.09, 0.16]) D.ell(g, s * w * k, 0.42, 0.5, 0.26); } g.fillStyle = ink(C.red); D.ell(g, 0, 0.72, 0.42, 0.42); g.fillStyle = ink(C.gold, 'print'); D.ell(g, 0, 0.72, 0.24, 0.24); }, { w: w * 1.1, h: 1.3, name: 'manor ridge' });
const banner = (text, c) => drawnPiece((g, ink) => { g.fillStyle = ink(C.gold); D.rect(g, 0, 0, 1.7, 3.4, 0.03); D.poly(g, [[0, 0.02], [0.85, -0.02], [1.7, 0.02], [1.7, 0.3], [0, 0.3]]); g.fillStyle = ink(c); D.rect(g, 0.12, 0.16, 1.46, 3.1); }, { w: 3.6, h: 3.5, name: 'banner' }).map((q, i) => (i ? (P) => { q(P); P.draw((g) => A.words(g, text, 0.85, 1.75, 1, '#f6e08a')); } : q));

/** Everything that stands on the new land. `k` is the tool box of buildVillage. */
export function buildEstates({ H, V, house, once, stamp, tree, solid, card, parts }) {
  const { mango, longan, flame, areca, ban, ban2, bam, hay, jar, wall, fence } = parts, fix = (h) => { h.fixed = true; return h; }, lamp = A.lanternPaint(A.lantern()), post = (x, z) => H.glowing(once(lamp, x, z, {}).group);
  const tile = { gable: A.brickGable(), roof: A.tileRoof(C.roofDark, 7), roofColor: C.roofDark, curl: 0.3 }, straw = { gable: A.mudGable, roof: A.thatchRoof, roofColor: C.thatch, curl: 0.3 };
  const trees = { mango: [mango, 'Cây xoài', 'tree', 1], longan: [longan, 'Cây nhãn', 'tree', 1], flame: [flame, 'Cây phượng', 'tree', 1], areca: [areca, 'Cây cau', 'areca', 0.5], ban: [ban, 'Cây chuối', 'banana', 0.6], ban2: [ban2, 'Cây chuối', 'banana', 0.6], bam: [bam[0], 'Khóm tre', 'bamboo', 1.3], bam2: [bam[1], 'Khóm tre', 'bamboo', 1.3] };
  const plant = (list) => { for (const [t, x, z, s = 1] of list) { const [f, name, kind, rad] = trees[t]; tree(f(x, z, { scale: s, sway: 1 }), name, kind); solid(x, z, rad); } };
  const prop = (name) => { const f = stamp(ART[name]()); return (x, z, rad, o = {}) => { const h = f(x, z, o); if (rad) solid(x, z, rad); return h; }; };
  const rack = prop('binhkhi'), dummy = prop('mocnhan'), pot = prop('cayanh'), logs = prop('cui');

  // the martial-arts school: the hall at the back, the brick yard before it, and the house where they eat and sleep
  house('voduong', { x: 84, z: -58.6, w: 13, d: 5.2, wallH: 3.8, roofH: 3.6, over: 1.3, front: board(A.dinhFront, 'VÕ ĐƯỜNG'), gable: A.brickGable('#c9622f'), roof: A.tileRoof('#8c7a3a', 8), roofColor: '#8c7a3a', curl: 1.6, ridge: A.ridgeDragons(10.4) });
  house('nhavo', { x: SLEEPERS.x, z: SLEEPERS.z, w: 9.6, d: 4.6, wallH: 3, roofH: 2.7, over: 0.7, ...tile, front: board(A.brickFront('#e8c583'), 'TRAI PHÒNG') });
  for (const x of [74.8, 93.2]) { const h = once(A.flagPole(7), x, -44.4, { sway: 0.06 }), f = new THREE.Group(); f.add(card(banner('VÕ', C.red), { folds: [], back: 'mirror' })); f.position.set(0.08, 3.4, 0.08); h.pivot.add(f); V.flags.push({ f, x }); solid(x, -44.4, 0.4); }
  rack(76, -56.4, 1.4); rack(92.2, -56.4, 1.4); dummy(92, -49.4, 0.5); V.dummy = dummy(92.4, -46.2, 0.5); post(79.4, -57); post(88.6, -57);
  { const spots = [[0, 0], [1.5, 0.5], [3, -0.1], [0.5, 1.6], [2.1, 1.9], [3.5, 1.5]], g = new THREE.Group(), m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.28, 1.6, 10).translate(0, 0.8, 0), new THREE.MeshLambertMaterial({ color: '#9a6f42', map: H.paper.map }), spots.length), q = new THREE.Matrix4();   // the plum-blossom posts
    spots.forEach(([x, z], i) => { m.setMatrixAt(i, q.makeTranslation(x, 0, z)); solid(77 + x, -48.6 + z, 0.35); }); m.castShadow = m.receiveShadow = true; g.add(m); fix(H.popup(null, null, { x: 77, z: -48.6, yaw: 0, node: g, height: 1.6, level: true })); }
  plant([['longan', 70.6, -51, 1.15], ['flame', 71, -57.4, 1.1], ['bam', 66.4, -62, 1], ['bam2', 97.6, -61.6, 1], ['areca', 97, -56, 1], ['areca', 109.6, -50.6, 1.05], ['mango', 109.4, -56, 1], ['ban', 98, -54.6, 0.8]]);
  jar(97.2, -49.2); jar(98, -48.4, { scale: 0.75 }); logs(109, -47.8, 0.9);

  // the lodging house and its buffalo shed
  house('tro', { x: INN.x, z: INN.z, w: 10, d: 4.6, wallH: 3.1, roofH: 3, over: 0.8, ...straw, front: board(A.mudFront, 'NHÀ TRỌ', 0.7) });
  house('chuongtrau', { x: SHED.x, z: SHED.z, w: 8.2, d: 4, wallH: 2.6, roofH: 2.3, over: 0.8, ...straw, front: shedFront });
  fix(once(A.signBoard('NHÀ TRỌ'), 111.8, -21.8, { level: true })); for (const s of [-1, 1]) solid(111.8 + s * 2.5, -21.8, 0.3);
  prop('mang')(117.6, -26, 1.2); once(hay, 120, -24.6, { cross: true }); solid(120, -24.6, 1.6); for (const [x, z, y] of [[116.4, -23, 0.05], [121.2, -28.4, 1.5]]) fix(fence(x, z, { yaw: y, level: true }));
  jar(99.8, -27.8); jar(100.7, -27.2, { scale: 0.75 }); post(109.9, -28.2);
  plant([['ban', 100.6, -37.6, 0.95], ['ban2', 106.8, -37.8, 1], ['areca', 98.2, -36.8, 1], ['bam', 110.4, -39.4, 0.9], ['longan', 119.6, -35.8, 0.9]]);

  // the rich man's manor: the great house at the head of a brick court, four small houses round it, a wall and a gate
  const { x } = MANOR, side = { w: 7.4, d: 3.8, wallH: 2.8, roofH: 2.5, over: 0.6 };
  house('phuong', { x, z: -31, w: 14.6, d: 5.8, wallH: 3.9, roofH: 3.8, over: 1.3, front: manorFront, gable: A.brickGable('#f1e6c8'), roof: A.tileRoof('#a8452a', 9), roofColor: '#a8452a', curl: 1, ridge: ridge(13.4) });
  house('bepphu', { ...side, x: 127.2, z: -21, yaw: PI / 2, ...tile, front: board(A.brickFront(), 'NHÀ BẾP') });
  house('nguoinha', { ...side, x: 149, z: -21, yaw: -PI / 2, ...straw, front: A.mudFront });
  house('khothoc', { x: 126, z: -32.6, w: 4.6, d: 3.6, wallH: 2.7, roofH: 2.4, over: 0.5, ...straw, front: barnFront });
  house('quangia', { x: 150, z: -32.6, w: 4.8, d: 3.8, wallH: 2.8, roofH: 2.2, over: 0.5, ...tile, front: A.brickFront('#eadcb4') });
  house('congphu', { x, z: MANOR.z1, w: 6.8, d: 1.6, wallH: 4.3, roofH: 1.2, over: 0.5, front: A.gateFront, gable: A.brickGable('#f1e6c8'), roof: A.tileRoof('#a8452a', 4), roofColor: '#a8452a', curl: 0.9, holes: { front: [A.archHole()] }, posts: [-2.6, 2.6] });
  { const piece = stamp(A.wallPiece(4.02, 1.5)), run = (px, pz, yaw) => { fix(piece(px, pz, { yaw, level: true })); for (const t of [-1.4, 0, 1.4]) solid(px + t * Math.cos(yaw), pz + t * Math.sin(yaw), 0.7); };
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) run(x + s * (5.4 + i * 4), MANOR.z1, 0); for (let i = 0; i < 8; i++) run(s < 0 ? MANOR.x0 : MANOR.x1, MANOR.z1 - 2 - i * 4, PI / 2); } }
  once(ART.nonbo(), x, -17.4, { cross: 'half' }).big = true; solid(x, -17.4, 1.7); once(ART.chimcau(), 147.2, -14.4, {}); solid(147.2, -14.4, 0.5); once(ART.phoilua(), 150.4, -27.2, { yaw: 0.1 });
  for (const [px, pz] of [[132.6, -29], [135.4, -29.4], [140.6, -29.4], [143.4, -29], [133.2, -13.8], [142.8, -13.8]]) pot(px, pz, 0.5);
  for (const s of [-1, 1]) { post(x + s * 3.6, -12.8); post(x + s * 8.4, -29.6); }
  logs(130.2, -14.2, 1); prop('thot')(132.4, -15.2, 0.5); for (const [px, pz, s] of [[128.6, -25.8, 1.2], [129.6, -26.3, 1], [128.2, -26.9, 0.85]]) { jar(px, pz, { scale: s }); solid(px, pz, 0.6); }
  once(hay, 124.8, -27.2, { cross: true }); solid(124.8, -27.2, 1.6);
  plant([['areca', 130.4, -27.8, 1], ['areca', 145.8, -27.8, 1], ['areca', 129.6, -9.4, 1], ['areca', 146.4, -9.4, 1], ['ban', 131.4, -39.6], ['ban2', 135.8, -40.2, 1.05], ['ban', 141, -39.8], ['ban2', 145.6, -40.2], ['mango', 126, -39.4, 1.1], ['longan', 150.6, -39, 1.1], ['flame', 151, -14.6, 0.85], ['bam', 157, -30, 1], ['bam2', 120.4, -14, 0.9]]);
  // the new rice drying on the court: taken in before the rain (estateStep)
  { const [w, d] = [6.4, 6.6], pts = P2.roughen(P2.shape.rect(w, d), P2.rng(4), { amp: 0.16 }), m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))).rotateX(-PI / 2), H.printed(pts, (P) => { P.fill('#e2b84a'); P.felt(0.9); P.draw((g) => { for (let i = 0; i < 24; i++) { g.strokeStyle = rgba(i % 2 ? '#f6dc84' : '#b98a2c', 0.75); g.lineWidth = 0.1; g.beginPath(); for (let a = 0; a <= 12; a++) g.lineTo(-w / 2 + w * a / 12, 0.2 + i * d / 24 + Math.sin(a * 1.1 + i * 0.2) * 0.05); g.stroke(); } }); })[0]);
    m.receiveShadow = true; m.position.set(142.6, 0.06, -20.2); H.scene.add(m); V.grain = m; }
  V.smokes.push([125.2, 5, -19.4], [104, 6, -32.8], [103, 5.6, -51.8]);
  V.lamps = [[84, 3, -51], [108, 2.8, -26.6], [x, 3, -24]];   // one travelling lamp serves them all (rooms.js)
}

/** Once a frame: the rice on the court is spread in dry daylight only (or as much of it as the story leaves: V.stacks). */
export const estateStep = (V, env, dt) => { const k = V.stacks ?? (env.rain < 0.12 && env.night < 0.4 && !env.folded ? 1 : 0), s = V.grain.scale; s.x = s.z = s.x + (k - s.x) * Math.min(1, dt * 2.2); V.grain.visible = s.x > 0.02; };

// ---- how they move: [arm front, arm back, leg front, leg back, lean, height, height of the perch] ---------------------------------
const FORM = [[1.35, 1.35, 0, 0, 0, 0], [0.9, 0.5, 0.6, -0.6, 0, -0.17], [1.6, -0.7, 0.75, -0.65, -0.05, -0.22], [-0.6, 1.6, 0.75, -0.65, -0.05, -0.22], [0.8, -0.8, 1.75, -0.05, 0.14, 0], [2.5, 0.5, 0.9, -0.7, 0.04, -0.28], [1.5, 1.5, 0.5, -0.9, -0.16, -0.26], [2.6, 2.6, 1.1, -0.5, 0, 0.75]];
const BOUT = [[1.6, -0.6, 0.7, -0.6, -0.08, -0.18], [-0.5, 1.6, 0.7, -0.6, -0.08, -0.18], [0.8, -0.8, 1.7, 0, 0.14, 0], [2.2, 1.4, 0.5, -0.5, 0.06, -0.12], [1.5, 2.3, 0.4, -0.6, 0.14, -0.12], [1.9, 1.6, 0.2, -0.8, 0.24, -0.1]];
/** The lesson of dojo.js: while it is on, the class strikes as it is told, and the hero as the player does. Strokes by lane: punch, guard, kick. */
export const FORMS = { guard: FORM[0], hit: [[FORM[2], FORM[3]], [FORM[5], FORM[6]], [FORM[4]]] }, LESSON = { on: false, all: FORM[0], me: FORM[0] };
const sin = Math.sin, up = (x) => Math.max(0, x), SIT = [1.5, 1.35, -0.02, -0.62];
export const MOVES = {
  quyen: (a, T) => (LESSON.on ? LESSON.all : FORM[Math.floor(T / 0.8) % 8]), tap: () => LESSON.me,                                         // the form, all together on one beat
  dau: (a, T) => BOUT[(Math.floor(T / 0.55) + a.turn * 3) % 6],                            // sparring: one strikes while the other gives way
  moc: (a, T) => (T % 5 > 4.2 ? FORM[4] : [1.35 + 0.5 * sin(T * 9), 1.35 - 0.5 * sin(T * 9), 0.5, -0.5, -0.04, -0.12]),
  con: (a, T) => { a.P.j.con.rotation.z = T % 6 < 4.4 ? T * 8 : 1.5; return T % 6 < 4.4 ? [1.5 + 0.5 * sin(T * 4), 1.2 - 0.4 * sin(T * 4), 0.5 + 0.3 * sin(T * 2), -0.5, 0, -0.14] : FORM[2]; },
  hac: (a) => [1.55, -1.55, 1.45, 0.03, 0.06 * sin(a.life * 0.9), 0, 1.62],                 // the crane, on one leg on a post
  day: (a) => [1.5 + 0.35 * sin(a.life * 0.8), -0.45, 0, 0, 0, 0], gac: () => [0.45, 0.1, 0, 0, 0, 0],
  bo: (a) => { const k = (a.life * 0.75) % 1, h = k < 0.65 ? k / 0.65 : 1 - (k - 0.65) / 0.35; return [0.7 + 2.1 * h, 0.7 + 2 * h, 0.35, -0.35, -0.3 + 0.36 * h, -0.05]; },
  cao: (a) => { const s = sin(a.life * 2.2); return [1 + 0.45 * s, 0.8 + 0.45 * s, 0.3, -0.3, -0.14 - 0.06 * s, -0.04]; },
  rai: (a) => { const k = up(sin(a.life * 1.8)); return [0.6 + 1.3 * k, 1, 0, 0, -0.08 * k, 0]; },
  tuoi: (a) => [1.1 + 0.2 * sin(a.life * 2), 0.9, 0.1, -0.1, -0.16, 0], ghi: (a) => [1.35 + 0.1 * sin(a.life * 9), 1.3, 0, 0, 0, 0],
  theu: (a) => [1.1 + 0.3 * up(sin(a.life * 2.4)), 1.1, ...SIT], tra: (a) => [1 + 1.1 * up(sin(a.life * 0.7)), 0.5, ...SIT], an: (a) => [1 + 1 * up(sin(a.life * 2.3)), 1.1, ...SIT],
  ngu: (a) => [0.15, 0.1 + 0.03 * sin(a.life * 1.3), 0.06, 0, PI / 2 * a.face, 0.3 + 0.02 * sin(a.life * 1.3)],   // flat on their backs, breathing
};
/** What guests say at table and in bed. */
export const AT_HOME = { an: ['Cơm nóng canh ngọt, ngon quá!', 'Cho con xin bát nữa ạ!', 'Mưa thế này ngồi ăn là nhất!'], ngu: ['Khò... khò...', 'Zzz... năm phút nữa thôi...'], tra: ['Trà sen thơm quá.', 'Nghe mưa rơi mái ngói, thích thật.'] };

// ---- the people ----------------------------------------------------------------------------------------------------------------
export function peopleOfEstates({ add, man, child, label, D: door, K, H }) {
  const here = (x, z) => ({ area: [x, x, z, z], still: true }), put = (name, P, x, z, o) => label(add(P, x, z, { inside: true, chat: true, ...o }), name);
  // the school trains morning and afternoon; the midday meal, rain and night are for the sleeping house
  const drill = (h) => ((h >= 5 && h < 11.5) || (h >= 13.5 && h < 18.2) ? 'out' : 'in'), robe = { shirt: '#dd8f2e', pants: '#6a4526', hat: 'vo' }, vs = (n, x, z, o, looks = {}, P) => put(n, P || man(`vosinh${looks.sash || ''}`, { ...robe, sash: C.red, ...looks }), x, z, { home: door.nhavo, sched: drill, speed: 1.7, look: 1, ...here(x, z), ...o });
  vs('Võ sư', 87.6, -55, { still: false, look: 0, speed: 1, act: 'day', area: null, route: [[87.6, -55], [86.2, -49], [82.6, -48.6], [86.4, -52.6], [87, -56.2], [79, -56.2]], cry: 'Mưa rồi, thu quyền! Cả lớp vào trai phòng!', says: ['Tấn phải vững như bàn thạch!', 'Học võ để giữ mình, không để hiếp người.', 'Một! Hai! Ba! Xuất quyền!', 'Hít sâu... khí tụ đan điền.'] }, {}, man('vosu', { shirt: '#8f3a22', pants: '#4a3020', hat: 'thayvo', sash: C.gold, scale: 1.24 }));
  [['Chú Tâm', ['Hây! Hây a!', 'Con tập đến bài quyền thứ ba rồi!']], ['Chú Tuệ', ['Mỏi chân quá mà không dám kêu...', 'Hây a!']], ['Chú Minh', ['Một ngày không tập, tay chân buồn lắm!', 'Hây!']], ['Chú Thiện', ['Thầy bảo tâm tịnh thì quyền mới mạnh.', 'Hây a!']], ['Chú Nhân', ['Cú đá này con luyện nửa năm đấy!', 'Hây! Hây!']], ['Chú Dũng', ['Mai con đấu với đại sư huynh!', 'Hây a!']]]
    .forEach(([n, says], i) => vs(n, 78.4 + (i % 3) * 3.1, i < 3 ? -54.2 : -51, { act: 'quyen', says }));
  vs('Chú Hổ', 87.2, -51.4, { act: 'dau', turn: 0, says: ['Đỡ này! Mãnh hổ xuất sơn!', 'Sư đệ thủ kín lắm!'] }); vs('Chú Long', 89.3, -51.4, { act: 'dau', turn: 1, look: -1, says: ['Hụt rồi nhé! Thần long bãi vĩ!', 'Sư huynh nhẹ tay thôi!'] }, { sash: '#37597a' });
  vs('Chú Kiên', 90.5, -49.4, { act: 'moc', says: ['Chín trăm chín chín... một nghìn!', 'Mộc nhân này cứng hơn tay con...'] }, { sash: '#37597a' });
  vs('Chú Hạc', 79.1, -46.7, { act: 'hac', says: ['Bạch hạc lưỡng sí... đừng chọc con cười!', 'Đứng một chân trên mai hoa thung, ngã là quét sân cả tháng.'] }, { sash: '#37597a' });
  vs('Đại sư huynh múa côn', 90.6, -54.2, { act: 'con', says: ['Côn pháp Thiếu Lâm, gió mưa không lọt!', 'Vù... vù... vù!'] }, {}, man('vosinhcon', { ...robe, sash: C.gold, tool: tools.con }));
  vs('Chú Bền gánh nước', 99, -47.2, { still: false, look: 0, speed: 1.8, area: null, route: [[99, -47.2], [95.4, -45], [88, -43], [78, -43], [73, -44.8], [78, -43], [88, -43], [95.4, -45]], says: ['Gánh nước cũng là luyện công!', 'Không được sánh giọt nào!'] }, {}, man('vosinhnuoc', { ...robe, sash: C.red, tool: tools.ganhnuoc }));
  vs('Chú tiểu Bi', 75.4, -52.6, { act: 'quyen', says: ['Em cũng biết đấm! Hây... ối!', 'Lớn lên em giỏi như đại sư huynh!'] }, {}, child('chutieu', { ...robe, sash: C.gold }));

  // the lodging house
  put('Bà chủ trọ', man('chutro', { shirt: '#7c3f2d', pants: '#2f2826', yem: true, hat: 'khan', tool: tools.broom }), 104, -27.4, { area: [101.6, 108.6, -28.4, -25.4], home: door.tro, act: 'sweep', speed: 1.2, cry: 'Mưa rồi, vào đây các cháu ơi, có cơm nóng!', says: ['Phòng khô, cơm nóng, vào nghỉ chân nào!', 'Trâu cứ buộc ở chuồng, có rơm sẵn rồi.', 'Mấy đứa chăn trâu ngoan như con tôi vậy.'] });
  put('Bác giữ chuồng', man('giuchuong', { shirt: '#5f7a4a', pants: '#3b2f2a', hat: 'non', tool: tools.cao }), 115.4, -27.6, { area: [113.4, 119, -28, -26.8], home: door.chuongtrau, act: 'cao', speed: 1, says: ['Rơm mới, cỏ non, trâu nào cũng béo.', 'Con trâu là đầu cơ nghiệp mà.'] });

  // the manor: the family, and a household always on its feet
  const F = { home: door.phuong }, G = { home: door.nguoinha, speed: 2.2 }, B = { home: door.bepphu, speed: 2.2 }, x = MANOR.x;
  const ong = put('Phú ông', man('phuong', { shirt: '#6a2c5a', pants: '#efe6d2', hat: 'phu', sash: C.gold, tool: tools.fan, scale: 1.24 }), 138, -27.6, { ...F, speed: 0.9, act: 'fan', route: [[138, -27.6], [133.4, -24], [134.6, -19.6], [141, -15.2], [144, -16.4], [138.4, -24]], cry: 'Cất thóc mau, ướt hết bây giờ!', says: ['Bờm ơi, ta đổi ba bò chín trâu lấy quạt mo nhé?', 'Ao sâu cá mè mà thằng Bờm cũng chẳng ưng!', 'Thôi thì... đổi nắm xôi vậy, Bờm cười rồi!', 'Năm nay thóc chật kho, phải thưởng cho cả nhà.'] });
  put('Bà phú ông', man('phuba', { shirt: '#2f6d62', pants: '#2f2826', skirt: true, yem: true, hat: 'hoa' }), 141, -27.4, { ...F, speed: 0.9, act: 'fan', area: [135, 143, -28, -26], says: ['Sen ơi, mâm cơm khách xong chưa con?', 'Trầu têm cánh phượng để bà mời khách.', 'Sân còn sót lá kìa, quét lại đi con.'] });
  put('Cô Út thêu khăn', man('cout', { shirt: '#f0a9bb', pants: '#7c3f5d', skirt: true, hat: 'hoa', scale: 1.08 }), 145.9, -24.6, { ...F, ...here(145.9, -24.6), look: -1, speed: 1.2, act: 'theu', says: ['Thêu xong đôi uyên ương này là vừa Tết.', 'Ai thổi sáo trên đê mà hay thế nhỉ?', 'Mũi kim đi, sợi chỉ theo...'] });
  put('Ông quản gia', man('quangia', { shirt: '#37404a', pants: '#e6dcc4', hat: 'phu', tool: tools.so }), 147.6, -29.6, { home: door.quangia, speed: 1.9, act: 'ghi', route: [[147.6, -29.6], [140, -24.6], [131, -24.4], [128.2, -29.4], [131, -20], [143.6, -15], [146.4, -20]], says: ['Kho còn ba trăm thúng thóc, ghi sổ rồi ạ.', 'Nhanh tay lên, chiều nay ông có khách!', 'Ai làm việc nấy, đừng đứng buôn chuyện!'] });
  put('Chị Sen bưng mâm', man('sen', { shirt: '#b5643c', pants: '#2f2826', skirt: true, hat: 'bun', tool: tools.mam }), 128.8, -21, { ...B, speed: 2.5, route: [[128.8, -21], [131.4, -25.8], [137, -28.8], [131.4, -25.8], [128.8, -21], [136, -22.4], [146.6, -21], [136, -22.4]], says: ['Mâm cơm nóng đây, xin tránh đường ạ!', 'Dạ, con bưng lên ngay!', 'Một ngày chạy trăm vòng sân...'] });
  put('U già cho gà ăn', man('ugia', { shirt: '#6b4a3a', pants: '#2f2826', skirt: true, hat: 'khan' }), 130.6, -18, { ...B, speed: 0.9, act: 'rai', area: [130.2, 133, -19.4, -17], says: ['Cục... cục... cục, ăn cho béo nào!', 'U ở nhà này từ hồi ông còn bé tí.'] });
  put('Anh Tí gánh nước', man('tinuoc', { shirt: '#4c6b8a', pants: '#37302c', hat: 'khan', tool: tools.ganhnuoc }), 138, -12.8, { ...G, route: [[138, -13.6], [134, -17.6], [130.6, -24.6], [134, -17.6], [138, -13.6], [138, -5], [138, -0.4], [138, -5]], says: ['Nước sông trong lắm, đầy chum rồi đây!', 'Nặng nhưng mà khỏe người!'] });
  put('Chị Đào quét sân', man('dao', { shirt: '#c96a7b', pants: '#37597a', hat: 'khan', tool: tools.broom }), 135.6, -20, { ...G, speed: 1.3, act: 'sweep', area: [133.6, 137.4, -25.4, -19.6], says: ['Quét chỗ này lá lại rụng chỗ kia!', 'Sân sạch bong rồi bà ơi!'] });
  put('Anh Mộc bổ củi', man('moc', { shirt: '#80502f', pants: '#2f3a3a', hat: 'trai', tool: tools.riu }), 133.6, -15.2, { ...G, ...here(133.6, -15.2), look: -1, act: 'bo', says: ['Hây... dô! Chẻ đôi!', 'Củi này đun cả tháng không hết.'] });
  put('Chị Lúa cào thóc', man('lua', { shirt: '#e3b04a', pants: '#4a3a30', yem: true, hat: 'non', tool: tools.cao }), 141, -22, { ...G, speed: 0.7, act: 'cao', area: [140.2, 144.6, -25.6, -20.8], cry: 'Mưa! Mưa! Chạy thóc mọi người ơi!', says: ['Thóc được nắng, giòn tanh tách!', 'Đảo đều tay kẻo mẻ dưới không khô.'] });
  put('Bác làm vườn', man('vuon', { shirt: '#5f7a4a', pants: '#3b2f2a', hat: 'non', tool: tools.thung }), 136, -14.8, { ...G, speed: 1.1, act: 'tuoi', area: [134.6, 142, -15, -14.4], says: ['Cây thế này uốn mười năm mới được đấy.', 'Tưới sáng, tưới chiều, hoa nở đúng Tết.'] });
  put('Anh Cả gác cổng', man('gac', { shirt: '#93301f', pants: '#2f2826', hat: 'khan', tool: tools.con }), 140.9, -8.9, { ...G, ...here(140.9, -8.9), look: -1, act: 'gac', says: ['Ai vào dinh xin báo tên!', 'Khách quý thì mời vào uống nước.'] });
  put('Bé Mận quạt hầu', child('man', { shirt: '#e98aa1', pants: '#2f5d57', hat: 'bun', tool: tools.fan }), 137, -27, { ...G, speed: 1.8, act: 'fan', follow: ong, off: [-1.5, 0.4], says: ['Con quạt cho ông mát ạ!', 'Ông đi nhanh quá, chờ con với!'] });
  const hen = label(add(K.hen(H), 131.8, -18.4, { area: [130, 134, -19.8, -16.6], home: [128.8, -17.8], speed: 1.5, act: 'peck', says: ['Cục tác!'] }), 'Gà mái'); for (const s of [-1, 1]) label(add(K.chick(H), 131.8, -18, { follow: hen, off: [s * 0.6, 0.5], area: [130, 134, -19.8, -16.6], home: [128.8 + s * 0.4, -17.4], speed: 2.4, act: 'peck', says: ['Chiếp chiếp!'] }), 'Gà con');
  label(add(K.dog(H), 140, -13, { area: [135.4, 141, -14.4, -12.8], home: [146.6, -28.8], speed: 2.4, act: 'wag', says: ['Gâu! Gâu gâu!'] }), 'Con mực');
}

/** For the pointer: [key, name, radius, what it answers]. */
export const ESTATE_HOUSES = [['voduong', 'Võ đường', 4.6, 'Hây! Hây! Hây a!'], ['nhavo', 'Trai phòng của võ sinh', 3.4, 'Cơm chay chín rồi, rửa tay nào!'], ['tro', 'Nhà trọ', 3.6, 'Còn phòng, mời vào nghỉ chân!'], ['chuongtrau', 'Chuồng trâu', 3, 'Nghé ọ... ùm bò...'], ['phuong', 'Dinh thự phú ông', 5.4, 'Quý khách xơi nước, xơi trầu!'], ['bepphu', 'Nhà bếp', 2.8, 'Xèo xèo... thơm phức!'], ['nguoinha', 'Nhà gia nhân', 2.8, 'Xong việc rồi, ngả lưng tí đã.'], ['khothoc', 'Kho thóc', 2.2, 'Thóc đầy đến nóc!'], ['quangia', 'Nhà ông quản gia', 2.2, 'Lách cách... tiếng bàn tính.'], ['congphu', 'Cổng dinh phú ông', 3, 'Cổng gỗ lim kêu kẽo kẹt...']];
