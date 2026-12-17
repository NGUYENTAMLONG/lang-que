// Where everything stands: the printed ground, the communal house, three homes, the banyan, well, pond, river, fields.
// 1 unit ~ 1 cm of card; x right, z toward the viewer. Returns the places and handles the game animates.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold, prismFold } from 'papercraft/lib/paperkit-3d.js';
import * as A from './art.js';
import { LAND, buildEstates } from './estates.js';

const { C } = A, { shade, mix, rgba, rng, draw2: D } = P2;

export const RIVER_HALF = 3.4, RIVER = P2.pathLine([[-112, 2.0], [-98, 2.8], [-86, 2.6], [-60, 3.6], [-44, 4.2], [-28, 5.0], [-14, 4.0], [0, 4.9], [13, 4.1], [27, 5.2], [44, 4.3], [60, 4.8], [78, 4.0], [94, 4.9], [112, 4.2], [130, 4.6], [148, 4.1], [170, 4.8]].map(([x, z]) => [x, z + RIVER_HALF - 2]));   // widened toward the far bank
export const POND = { x: 16.2, z: -2.0, rx: 5.2, rz: 2.35 };
const GROVE_PATH = P2.pathLine([[-43.6, -11], [-50, -14.2], [-55.5, -17.4], [-60.5, -21], [-64, -22.4], [-68.6, -26.4], [-73, -31.6]]);
export const PATHS = [
  P2.pathLine([[-108, -2.2], [-96, -1.6], [-84, -1.4], [-70, -1], [-56, -0.6], [-40, 0.2], [-26, 0.9], [-14, 0.2], [-5, 0.9], [4, 0.6], [12, 1.2], [26, 0.9], [44, 0.4], [58, 0.8], [74, 0.2], [92, 0.6], [112, 0.2], [132, 0.6], [154, 0.2]]),       // along the bank
  P2.pathLine([[-5, 2.2], [-5.6, -2], [-4.6, -6], [-4, -11]]),                                                      // landing stage to the court
  P2.pathLine([[-4.8, -3], [1, -3.4], [6, -3.6], [9, -6]]), P2.pathLine([[-4.8, -3.4], [-10, -2.6], [-16, -1.6], [-21, -2.4]]),
  P2.pathLine([[9, -4.5], [13, -6.2], [18, -6.4], [22, -7.2]]), P2.pathLine([[4, -12], [12, -14.6], [17, -18], [18, -28], [21, -40], [22, -56]]), P2.pathLine([[-9, -13], [-13, -8], [-16, -5]]),
  P2.pathLine([[9, 0.8], [9, 8], [9, 13], [9.6, 22], [10.4, 30], [12, 46], [12.4, 54]]),                                       // over the bamboo bridge, through the gate
  P2.pathLine([[-108, 12.2], [-96, 12.8], [-84, 12.6], [-70, 13.2], [-56, 13], [-38, 12.4], [-22, 13], [-6, 12.4], [9, 12.8], [24, 12.4], [38, 13], [58, 12.2], [76, 12.9], [94, 12.3], [112, 12.8], [132, 12.4], [154, 12.8]]),      // along the far bank
  P2.pathLine([[34, 0.9], [38, -1.4], [43, -1.6]]), P2.pathLine([[-38, 0.3], [-42, -5], [-43.6, -11]]),             // to the pagoda; to the shrine
  P2.pathLine([[59, 0.8], [62.5, -2.4], [63.6, -7.4], [66.4, -11], [72, -12.4], [78, -11.8], [88, -12.6], [99, -11.9]]),      // up on to the dike and along the top of it
  P2.pathLine([[-43.6, -11], [-40.4, -12.6], [-38, -15]]), P2.pathLine([[-29.6, -16], [-22, -15.6], [-14, -15.9], [-11.2, -16.2]]),   // to the school, from the shrine and from the communal house
  P2.pathLine([[-80, -1.3], [-82.6, -5.6], [-85.4, -10.4], [-88.4, -15.2], [-89.6, -18.6]]),   // up the hill to the white house
  GROVE_PATH,   // into the bamboo grove, past the shoot-watcher's hut
  P2.pathLine([[84, -12.4], [84.4, -18], [84, -24]]), P2.pathLine([[63.6, -7.4], [62.4, -16], [64.5, -24.6], [73, -25.6]]),         // down to the great pagoda: over the dike, or round it
  ...LAND.paths,   // to the martial-arts school, the lodging house and the manor
];
/** The bamboo bridge: where it stands, and how high its deck is at (x, z) (0 off it). */
export const BRIDGE = { x: 9, z: 5.8, w: 1.5, len: 10.6, arch: 1.5 };
export const deckY = (x, z) => { const u = (z - BRIDGE.z) / BRIDGE.len; return Math.abs(x - BRIDGE.x) < BRIDGE.w && Math.abs(u) < 0.5 ? BRIDGE.arch * Math.cos(u * Math.PI) + 0.08 : 0; };
/** The old dike east of the village: an earth bank, flat and grassy on top, running along `line`. */
export const MOUND = { line: P2.pathLine([[71, -12.6], [78, -11.8], [88, -12.6], [99, -11.9]]), flat: 4.4, foot: 10, h: 4.4 };
export const dikeY = (x, z) => { if (x < 60 || x > 110 || z < -23.5 || z > -1) return 0; const t = Math.min(1, Math.max(0, (MOUND.foot - MOUND.line.dist(x, z)) / (MOUND.foot - MOUND.flat))); return MOUND.h * t * t * (3 - 2 * t); };
/** How high one stands at (x, z): on the bridge, on the dike, or on the page. */
/** The hill west of the bamboo grove: a broad grassy dome, a lime-washed house and an old kapok on its crown. */
export const HILL = { x: -89, z: -21, rx: 15, rz: 13.5, flat: 0.32, h: 5.6, house: [-91.6, -23.4], tree: [-85.2, -23.6] };
export const hillY = (x, z) => { const d = Math.hypot((x - HILL.x) / HILL.rx, (z - HILL.z) / HILL.rz); if (d >= 1) return 0; const t = Math.min(1, (1 - d) / (1 - HILL.flat)); return HILL.h * t * t * (3 - 2 * t) * (1 + 0.04 * Math.sin(x * 0.7) * Math.sin(z * 0.6)); };
export const moundY = (x, z) => dikeY(x, z) || hillY(x, z);
export const landY = (x, z) => deckY(x, z) || moundY(x, z);
export const WORLD = { x: 26, z: -11, rx: 130, rz: 58 };
/** Inside the hedge that closes the village on every side (m < 1: further in). */
export const inWorld = (x, z, m = 1) => ((x - WORLD.x) / (WORLD.rx * m)) ** 4 + ((z - WORLD.z) / (WORLD.rz * m)) ** 4 < 1;
const bank = new Map();   // asked hundreds of times a frame, so each eighth of a unit is looked up once
export const riverZ = (x) => { const k = Math.round(x * 8); let b = bank.get(k); if (b === undefined) { let bd = 1e9; for (const [px, pz] of RIVER.pts) { const d = Math.abs(px - k / 8); if (d < bd) { bd = d; b = pz; } } bank.set(k, b); } return b; };
// paddies: [x0, x1, z0, z1, crop]
export const PLOTS = [
  [15, 25.4, -21.4, -15.4, 'water'], [26, 38.5, -21.6, -15.2, 'green'], [19.5, 29, -29, -22.2, 'gold'], [29.6, 44, -29.5, -22.2, 'green'], [20.5, 31, -38, -29.8, 'green'], [31.6, 50, -39, -30.2, 'gold'],
  [5, 16.4, -30, -23.6, 'green'], [5, 18, -38.5, -30.8, 'water'], [-8, 4.2, -37, -28.4, 'gold'], [-22, -9, -36, -27.6, 'green'],
  [-50, -24, -41, -32.4, 'water'], [39.5, 53, -21.4, -14.8, 'gold'],
  [-50, -31, 25, 32, 'gold'], [-29.8, -14, 24.4, 31.6, 'green'], [-12.8, 5.6, 25.4, 32.2, 'water'], [15, 29, 25, 31.6, 'green'], [30.2, 50, 24.6, 32, 'gold'],
  [-44, -26, 33, 39.6, 'green'], [-24.6, -6, 32.8, 40, 'gold'], [15.6, 33, 32.8, 39.6, 'water'], [34.4, 46, 33.2, 39, 'green'],
  [55, 60.6, -21.6, -13.4, 'green'], [54.4, 66.6, -34, -26.4, 'gold'], [56, 66.8, -44.6, -35.6, 'green'], [30, 52, -49, -41, 'green'], [-4, 16, -49, -41, 'gold'],
  [-98, -78, 18.6, 26, 'gold'], [-74, -56, 20, 28, 'green'], [-70, -54, 29.5, 35.5, 'gold'], [56, 71, 17, 24, 'green'], [73, 88, 17, 24, 'gold'], [90, 103, 16.6, 23, 'water'], [54, 70, 26, 33.6, 'water'], [72, 92, 26, 33.6, 'green'], [48, 68, 35.4, 42, 'gold'], [70, 88, 35.4, 41, 'green'],
  ...LAND.plots,
];
/** The village school, left of the communal house: three thatched classrooms round a yard with the flag in the middle. */
export const SCHOOL = { x: -38, z: -20.6, x0: -47, x1: -29.4, z0: -26.4, z1: -15.2, gate: [-38, -14.2] };
/** The school day by the clock: 'out' in the yard, 'in' class, 'home' (before school, the midday meal, after it). */
export const schoolAt = (h) => (h < 6.5 || h >= 17 || (h >= 11.5 && h < 13) ? 'home' : h < 7.3 || (h >= 9.3 && h < 10) || (h >= 14.8 && h < 15.4) || h >= 16.6 ? 'out' : 'in');
/** The bamboo grove west of the school: clumps standing apart, each on its own litter of old leaves; a hut in the clearing. */
export const GROVE = { x0: -77, x1: -50, z0: -38, z1: -6, hut: [-64.2, -25.6], exit: [-50, -14.2] };
export const CLUMPS = (() => { const q = P2.rng(77), out = []; for (let x = GROVE.x0 + 3.6; x < GROVE.x1 - 2; x += 6.6) for (let z = GROVE.z0 + 3.6; z < GROVE.z1 - 1.5; z += 6.6) {
  const X = x + (q() - 0.5) * 2.6, Z = z + (q() - 0.5) * 2.4; if (inWorld(X, Z, 0.97) && GROVE_PATH.dist(X, Z) > 3 && Math.hypot(X - GROVE.hut[0], Z - GROVE.hut[1]) > 5.5) out.push([X, Z, 0.85 + q() * 0.3]); } return out; })();   // [x, z, scale]
const inGrove = (x, z, m = 0) => x > GROVE.x0 - m && x < GROVE.x1 + m && z > GROVE.z0 - m && z < GROVE.z1 + m;
const COURTS = [[-11.2, 3.2, -18.4, -10.4], [74, 94, -32, -24], ...LAND.courts];   // brick courts: the communal house, the great pagoda, the school of arms, the manor
const CROP = { green: C.riceA, gold: C.riceGold, water: C.paddy };

export function buildVillage(H) {
  const r = rng(2024), V = { riders: [], trees: [], houses: {}, obstacles: [], smokes: [], flags: [], doors: {} };
  const onWater = (x, z, m = 0) => !deckY(x, z) && ((Math.abs(z - riverZ(x)) < RIVER_HALF + m + 2 && RIVER.dist(x, z) < RIVER_HALF + m) || ((x - POND.x) / (POND.rx + m)) ** 2 + ((z - POND.z) / (POND.rz + m)) ** 2 < 1);
  const spans = PATHS.map((p) => [p, Math.min(...p.pts.map((q) => q[0])), Math.max(...p.pts.map((q) => q[0])), Math.min(...p.pts.map((q) => q[1])), Math.max(...p.pts.map((q) => q[1]))]);
  const onPath = (x, z, m = 0.9) => spans.some(([p, x0, x1, z0, z1]) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m && p.dist(x, z) < m);   // the box first: this is asked tens of thousands of times
  const inPlot = (x, z, m = 0) => PLOTS.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
  V.onWater = onWater;

  // ---- the printed ground ----------------------------------------------------------------------------------------------
  const jag = (x0, x1, z0, z1) => { const p = []; const e = (ax, az, bx, bz) => { for (let i = 0; i < 8; i++) { const t = i / 8; p.push([ax + (bx - ax) * t + (r() - 0.5) * 0.35, az + (bz - az) * t + (r() - 0.5) * 0.25]); } }; e(x0, z0, x1, z0); e(x1, z0, x1, z1); e(x1, z1, x0, z1); e(x0, z1, x0, z0); return p; };
  V.sheet = H.printGround(({ g, X, Z, ppu, rnd, washes, torn, bandOf, line, drifts, water }) => {
    washes([C.wash, C.washWarm, mix(C.wash, C.leaf, 0.25), C.ground]);
    // paddies: raised dikes, and the crop's own colour in rows
    for (const [x0, x1, z0, z1, crop] of PLOTS) {
      torn(jag(x0 - 0.5, x1 + 0.5, z0 - 0.45, z1 + 0.45), C.dike, rgba('#f3e6bb', 0.5)); torn(jag(x0, x1, z0, z1), shade(CROP[crop], crop === 'water' ? 0 : -0.12), rgba('#fff5d8', 0.35));
      g.save(); g.beginPath(); g.rect(X(x0 + 0.3), Z(z0 + 0.2), (x1 - x0 - 0.6) * ppu, (z1 - z0 - 0.4) * ppu); g.clip();
      for (let z = z0 + 0.6; z < z1; z += 1.1) { g.strokeStyle = crop === 'water' ? rgba('#f4f6e2', 0.55) : rgba(shade(CROP[crop], -0.35), 0.4); g.lineWidth = (crop === 'water' ? 0.1 : 0.35) * ppu; g.setLineDash(crop === 'water' ? [1.6 * ppu, 2.2 * ppu] : [0.7 * ppu, 0.35 * ppu]); g.beginPath(); g.moveTo(X(x0 + rnd()), Z(z)); g.lineTo(X(x1), Z(z + 0.1)); g.stroke(); }
      g.setLineDash([]); g.restore();
    }
    { torn(jag(GROVE.x0, GROVE.x1, GROVE.z0, GROVE.z1), mix(C.path, '#b39a5a', 0.45), rgba('#fff5d8', 0.3));
      for (const [x, z] of CLUMPS) { const p = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.28, k = 1 + 0.12 * Math.sin(a * 4 + x); p.push([x + Math.cos(a) * 3 * k, z + Math.sin(a) * 2.1 * k]); } torn(p, mix('#9a7a46', C.path, 0.3)); }
      for (let i = 0; i < 5200; i++) { const x = GROVE.x0 + 0.5 + rnd() * (GROVE.x1 - GROVE.x0 - 1), z = GROVE.z0 + 0.5 + rnd() * (GROVE.z1 - GROVE.z0 - 1), a = rnd() * 6.28, l = (0.25 + rnd() * 0.3) * ppu; g.strokeStyle = rgba(['#c9b06a', '#a88a4c', '#8f9a4a', '#d8c68a'][Math.floor(rnd() * 4)], 0.7); g.lineWidth = 0.07 * ppu; g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x) + Math.cos(a) * l, Z(z) + Math.sin(a) * l); g.stroke(); } }   // fallen bamboo leaves
    for (const p of PATHS) { torn(bandOf(p.pts, (t) => 0.78 + 0.12 * Math.sin(t * 40)), C.path, rgba('#fffaf0', 0.55)); line(p.pts, 0.22, rgba('#c9ac78', 0.35)); }
    // yards of beaten earth, and the brick court of the communal house
    const yard = (cx, cz, rx, rz, col) => { const p = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, k = 1 + 0.05 * Math.sin(a * 5 + cx); p.push([cx + Math.cos(a) * rx * k, cz + Math.sin(a) * rz * k]); } torn(p, col); };
    yard(9, -5.4, 5.6, 2.3, C.path); yard(-21, -1.6, 4.4, 1.7, C.path); yard(21.6, -6.4, 5, 2.1, C.path); yard(-10, -5, 2.9, 2.0, mix(C.path, C.stone, 0.5)); yard(-17, -11.2, 3.6, 2.2, mix(C.path, C.brick, 0.15));
    yard(-16.5, 14.6, 12.5, 2.9, C.path); yard(25, 14.8, 4.6, 1.9, C.path); yard(38, 15.4, 4.4, 1.9, C.path); yard(-38, 15, 4.6, 2, C.path); yard(42.4, -2, 3.6, 4.6, mix(C.court, C.path, 0.4)); yard(-43.8, -10.6, 2.6, 1.7, mix(C.path, C.brick, 0.2)); yard(9.6, 24.4, 4.4, 1.6, C.path); for (const y of LAND.yards) yard(...y, C.path);
    { const grass = mix(C.wash, C.leaf, 0.45), pts = MOUND.line.pts; torn(bandOf(pts, MOUND.foot + 0.8), grass); for (const [x, z] of [pts[0], pts[pts.length - 1]]) yard(x, z, MOUND.foot + 0.8, MOUND.foot + 0.8, grass); }
    { const { x0, x1, z0, z1 } = SCHOOL; torn(jag(x0 - 0.6, x1 + 0.6, z0 - 0.5, z1 + 0.4), mix(C.path, C.court, 0.12), rgba('#fffaf0', 0.4)); }
    for (const [cx0, cx1, cz0, cz1] of COURTS) {
    torn([[cx0, cz0], [cx1, cz0], [cx1 + 0.4, cz1], [cx0 - 0.4, cz1]], C.court);
    g.save(); g.beginPath(); g.rect(X(cx0), Z(cz0), (cx1 - cx0) * ppu, (cz1 - cz0) * ppu); g.clip();
    for (let z = cz0, q = 0; z < cz1; z += 0.62, q++) for (let x = cx0 - (q % 2 ? 0.55 : 0); x < cx1; x += 1.1) { g.fillStyle = rgba(rnd() < 0.5 ? '#e2a582' : '#b4704b', 0.22 + rnd() * 0.22); g.fillRect(X(x) + 1.5, Z(z) + 1.5, 1.1 * ppu - 3, 0.62 * ppu - 3); }
    g.restore(); }
    // water: the river, the pond, flagstones on the landing
    torn(bandOf(RIVER.pts, RIVER_HALF + 0.75), '#d8c391'); torn(bandOf(RIVER.pts, RIVER_HALF + 0.3), mix(C.river, C.cream, 0.5));
    torn(bandOf(RIVER.pts, RIVER_HALF), C.river, rgba('#f7f3e0', 0.8)); torn(bandOf(RIVER.pts, RIVER_HALF * 0.58), rgba(C.riverDeep, 0.6), 'rgba(0,0,0,0)'); torn(bandOf(RIVER.pts, RIVER_HALF * 0.24), rgba(shade(C.riverDeep, -0.12), 0.4), 'rgba(0,0,0,0)');
    for (let k = 0; k < 410; k++) { const x = -76 + rnd() * 246, z = riverZ(x) + (rnd() - 0.5) * 3.4, l = 0.6 + rnd() * 1.4; g.strokeStyle = rgba(rnd() < 0.6 ? C.foam : shade(C.riverDeep, -0.1), 0.45); g.lineWidth = 0.08 * ppu; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(x), Z(z)); g.quadraticCurveTo(X(x + l / 2), Z(z + 0.12), X(x + l), Z(z)); g.stroke(); }
    const pond = []; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, k = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 7); pond.push([POND.x + Math.cos(a) * POND.rx * k, POND.z + Math.sin(a) * POND.rz * k]); }
    water(pond, { colors: [C.river, C.riverDeep], rim: '#cbb888', marks: 'ripples', markColor: rgba(C.foam, 0.5), density: 0.7 });
    g.lineWidth = 1; for (let k = 0; k < 26; k++) { const a = rnd() * 6.28, k2 = 0.55 + rnd() * 0.36, x = POND.x + Math.cos(a) * POND.rx * k2, z = POND.z + Math.sin(a) * POND.rz * k2, R = (0.28 + rnd() * 0.34) * ppu; g.fillStyle = rnd() < 0.5 ? C.leafDark : C.leaf; g.beginPath(); g.ellipse(X(x), Z(z), R, R * 0.72, 0, rnd() * 6, rnd() * 6 + 5.7); g.lineTo(X(x), Z(z)); g.fill(); }
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? C.stone : shade(C.stone, -0.1); g.fillRect(X(-6.6), Z(0.9 + i * 0.42), 3.2 * ppu, 0.36 * ppu); g.fillStyle = rgba('#4a3c28', 0.35); g.fillRect(X(-6.6), Z(1.22 + i * 0.42), 3.2 * ppu, 0.06 * ppu); }
    // grass and fallen flowers, in drifts, off the paths and the water
    const free = (px, py) => { const x = px / ppu + H.bounds.x0, z = py / ppu + H.bounds.z0; return !onWater(x, z, 0.9) && !onPath(x, z) && !inPlot(x, z, 0.6) && !COURTS.some(([a, b, c, d]) => x > a - 0.5 && x < b + 0.5 && z > c - 0.4 && z < d + 0.4) && !(x > SCHOOL.x0 - 0.6 && x < SCHOOL.x1 + 0.6 && z > SCHOOL.z0 - 0.5 && z < SCHOOL.z1 + 0.4) && !inGrove(x, z); };
    drifts((x, y) => { if (!free(x, y)) return; g.strokeStyle = rgba(rnd() < 0.5 ? C.leaf : C.leafDark, 0.55); g.lineWidth = 2; g.beginPath(); for (const k of [-1, 0, 1]) { g.moveTo(x + k * 2, y); g.lineTo(x + k * 4, y - 6 - rnd() * 4); } g.stroke(); }, { n: 14000 });
    drifts((x, y) => { if (!free(x, y)) return; g.fillStyle = [C.gold, C.red, '#fbf3df', C.pink][Math.floor(rnd() * 4)]; g.beginPath(); g.arc(x, y, 1.6 + rnd() * 1.4, 0, 7); g.fill(); }, { n: 3400, threshold: 0.72 });
  }, { ppu: 22 });

  // ---- helpers -----------------------------------------------------------------------------------------------------------
  const stamp = ([pts, paint], { cross = false, res = 1 } = {}) => { const materials = H.printed(pts, paint, { cross, res }); return (x, z, o = {}) => H.popup(pts, paint, { materials, x, z, cross, ...o }); };
  const once = ([pts, paint], x, z, o = {}) => H.popup(pts, paint, { x, z, ...o });
  const solid = (x, z, rad, wall = false) => V.obstacles.push([x, z, rad, wall]);   // wall: a house or the well, which hides what is behind it
  const card = ([pts, paint], o = {}) => makeCard(pts, { paint, ...H.cardOpts(0, 0), back: false, contact: null, folds: ['bottom'], ...o });
  /** A gabled house on the kit's box fold, its roof cut to our own outline: `curl` lifts the eave corners (dao dinh). */
  const house = (key, { x, z, w, d, wallH, roofH, over, yaw = 0, front, gable, roof, roofColor, curl = 0, ridge = null, holes = {}, posts = null }) => {
    const base = { ...H.cardOpts(x, z), back: false }, g = boxFold({ w, d, wallH, roofH, overhang: over, paper: H.paper, seed: Math.round(x * 7 + 99), paints: { front, gable, roof: (P) => P.fill(roofColor) }, print: { pxPerUnit: 40 }, holes });
    const parts = g.userData.parts, S = Math.hypot(d / 2, roofH), hw = w / 2 + over, tip = hw + curl * 0.6, rw = hw - curl * 0.9, bot = [], N = 24;
    for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N; bot.push([t * tip, -over + curl * 0.75 * Math.abs(t) ** 5 - (curl ? 0.12 * (1 - t * t) : 0)]); }
    const side = (s) => [0.3, 0.6].map((k) => [s * (tip + (rw - tip) * (1 - (1 - k) ** 2)), -over + curl * 0.75 + (S + over - curl * 0.75) * k]);
    const pts = [...bot, ...(curl ? side(1) : []), [rw, S], [-rw, S], ...(curl ? side(-1).reverse() : [])];
    const fm = makeCard(pts, { ...base, paint: roof, folds: ['top'] }), bm = new THREE.Mesh(fm.geometry, fm.material), wm = new THREE.Mesh(parts.front.geometry, parts.front.material);
    bm.rotation.z = Math.PI; bm.position.y = S; wm.rotation.y = Math.PI; wm.position.z = -d; for (const m of [bm, wm]) { m.castShadow = m.receiveShadow = true; m.userData.card = fm.userData.card; } g.add(wm);   // the far side: the same prints, turned round
    parts.roofFront.remove(parts.roofFront.children[0]); parts.roofFront.add(fm); parts.roofBack.remove(parts.roofBack.children[0]); parts.roofBack.add(bm);
    if (ridge) { const m = card(ridge); g.userData.ridge.add(m); }
    const h = H.popup(null, null, { x, z, yaw, node: g, height: wallH + roofH, level: true });
    H.glowing(h.group); h.fixed = true; V.houses[key] = h; const sn = Math.sin(yaw), cs = Math.cos(yaw); V.doors[key] = [x + sn * 1.05, z + cs * 1.05]; h.mid = [x - sn * d / 2, wallH, z - cs * d / 2];
    if (posts) for (const px of posts) solid(x + px * cs - sn * d / 2, z - px * sn - cs * d / 2, 0.9);
    else for (let i = 0, n = Math.ceil(w / 1.8); i <= n; i++) { const lx = -w / 2 + w * i / n, lz = -d * 0.5; solid(x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw), d * 0.62, true); }
    return h;
  };

  // ---- buildings ---------------------------------------------------------------------------------------------------------
  house('dinh', { x: -4, z: -17.6, w: 13, d: 5.6, wallH: 3.5, roofH: 3.7, over: 1.25, front: A.dinhFront, gable: A.brickGable('#b9784c'), roof: A.tileRoof(C.roof, 9), roofColor: C.roof, curl: 1.5, ridge: A.ridgeDragons(11.6) });
  house('A', { x: 9.2, z: -8.2, w: 8.4, d: 4, wallH: 3.2, roofH: 2.6, over: 0.6, yaw: -0.1, front: A.brickFront(), gable: A.brickGable(), roof: A.tileRoof(mix(C.roof, C.roofDark, 0.5), 7), roofColor: C.roofDark, curl: 0.25 });
  house('B', { x: 21.4, z: -9, w: 6.4, d: 4, wallH: 2.9, roofH: 2.9, over: 0.75, yaw: -0.2, front: A.mudFront, gable: A.mudGable, roof: A.thatchRoof, roofColor: C.thatch, curl: 0.3 });
  house('C', { x: -22, z: -3.6, w: 6.6, d: 3.8, wallH: 2.9, roofH: 2.8, over: 0.7, yaw: 0.2, front: A.mudFront, gable: A.mudGable, roof: A.thatchRoof, roofColor: C.thatch, curl: 0.3 });
  // across the river and at the two ends: more homes, the market, the gate, the pagoda and its stupa, a wayside shrine
  house('D', { x: 25, z: 16.6, w: 8, d: 4, wallH: 3.1, roofH: 2.5, over: 0.6, yaw: Math.PI - 0.08, front: A.brickFront('#e9d2a4'), gable: A.brickGable('#e9d2a4'), roof: A.tileRoof(C.roof, 7), roofColor: C.roof, curl: 0.25 });
  house('E', { x: 38, z: 17.2, w: 6.2, d: 3.8, wallH: 2.8, roofH: 2.8, over: 0.7, yaw: Math.PI + 0.16, front: A.mudFront, gable: A.mudGable, roof: A.thatchRoof, roofColor: C.thatch, curl: 0.3 });
  house('F', { x: -38, z: 16.8, w: 6.4, d: 4, wallH: 2.9, roofH: 2.8, over: 0.7, yaw: Math.PI - 0.14, front: A.mudFront, gable: A.mudGable, roof: A.thatchRoof, roofColor: C.thatch, curl: 0.3 });
  [[-9.6, 17.6, 0.05, ['#e0813c', '#c43c2a', '#7fae4c']], [-16.4, 18.2, 0, ['#7fae4c', '#e8c552', '#d98aa0']], [-23.2, 17.6, -0.08, ['#c9a24e', '#c96a3b', '#8fae5c']]].forEach(([x, z, y, goods], i) => house('S' + i, { x, z, w: 4.6, d: 2.6, wallH: 2.6, roofH: 1.5, over: 0.8, yaw: Math.PI + y, front: A.stallFront(goods), gable: A.mudGable, roof: A.thatchRoof, roofColor: C.thatch }));
  house('gate', { x: 9.6, z: 24.6, w: 7.6, d: 1.7, wallH: 4.4, roofH: 1.2, over: 0.5, front: A.gateFront, gable: A.brickGable('#e6cf9a'), roof: A.tileRoof(C.roofDark, 4), roofColor: C.roofDark, curl: 0.8, holes: { front: [A.archHole()] }, posts: [-2.9, 2.9] });
  house('chua', { x: 45.4, z: -2, w: 9, d: 5, wallH: 3.2, roofH: 3, over: 1, yaw: -Math.PI / 2, front: A.dinhFront, gable: A.brickGable('#c48a55'), roof: A.tileRoof(C.roofDark, 8), roofColor: C.roofDark, curl: 1.2 });
  house('mieu', { x: -44, z: -12, w: 3.8, d: 2.4, wallH: 2, roofH: 1.6, over: 0.6, yaw: 0.25, front: A.dinhFront, gable: A.brickGable('#b9784c'), roof: A.tileRoof(C.roof, 5), roofColor: C.roof, curl: 0.8 });
  // the school: three classrooms, the flag on its pole, the school drum, a board over the way in
  { const { x, z } = SCHOOL, room = { w: 8.4, d: 4.2, wallH: 2.9, roofH: 2.7, over: 0.7, gable: A.mudGable, roof: A.thatchRoof, roofColor: C.thatch, curl: 0.3 };
    house('L0', { ...room, x, z: z - 6, front: A.schoolFront('LỚP VỠ LÒNG') });
    house('L1', { ...room, x: x - 9.4, z: z + 0.4, yaw: Math.PI / 2, front: A.schoolFront('LỚP HỌC CHỮ') });
    house('L2', { ...room, x: x + 9.4, z: z + 0.4, yaw: -Math.PI / 2, front: A.schoolFront('LỚP HỌC TÍNH') });
    const h = once(A.flagPole(9.4), x, z + 1, { sway: 0.05 }), f = new THREE.Group(), m = card(A.vnFlag(), { folds: [], back: 'mirror' }); f.add(m); f.position.set(0.08, 7.2, 0.08); h.pivot.add(f); V.flags.push({ f, x }); solid(x, z + 1, 0.5);
    V.schoolDrum = once(A.drum(), x + 4.6, z - 4.4, {}); solid(x + 4.6, z - 4.4, 0.8); V.houses.trongtruong = { mid: [x + 4.6, 2.2, z - 4.4] }; V.doors.trongtruong = [x + 4.6, z - 3.4];
    once(A.signBoard('TRƯỜNG LÀNG'), ...SCHOOL.gate, { level: true }).fixed = true; for (const s of [-1, 1]) solid(SCHOOL.gate[0] + s * 2.5, SCHOOL.gate[1], 0.3);
    H.lamp(x, 2.6, z, 1.2, 13); }
  // the bridge: planks that lift into an arch, and two bamboo rails
  { const { x, z, w, len, arch } = BRIDGE, g = new THREE.Group(), planks = [], rails = [], mat = [0, 1].map((i) => new THREE.MeshLambertMaterial({ color: ['#b08f4e', '#9c7c40'][i], map: H.paper.map })), geo = new THREE.BoxGeometry(w * 1.75, 0.12, len / 25 * 0.9), [rp, rpaint] = A.bridgeRail(len, arch);
    for (let i = 0; i < 25; i++) { const u = (i + 0.5) / 25 - 0.5, m = new THREE.Mesh(geo, mat[i % 2]); m.position.z = u * len; m.castShadow = m.receiveShadow = true; m.userData.u = u; planks.push(m); g.add(m); }
    for (const s of [-1, 1]) { const pv = new THREE.Group(), m = rails.length ? new THREE.Mesh(rails[0].m.geometry, rails[0].m.material) : makeCard(rp, { paint: rpaint, ...H.cardOpts(0, 0), back: false, contact: null, folds: [] }); m.castShadow = true; m.rotation.y = Math.PI / 2; pv.position.x = s * w * 0.86; pv.add(m); g.add(pv); rails.push({ pv, m, s }); }
    g.userData.follow = (p) => { for (const m of planks) m.position.y = 0.06 + arch * Math.cos(m.userData.u * Math.PI) * p; for (const q of rails) q.pv.rotation.z = -q.s * (1 - p) * 1.5; };
    H.popup(null, null, { x, z, yaw: 0, node: g, height: 1.8, self: true }).fixed = true; }
  V.smokes = [[11.5, 5.4, -10.4], [-23, 5.2, -5.2], [23, 5.4, 18.8], [-39.4, 5.2, 18.8]];
  H.lamp(9.2, 2.6, -5.6, 1.1, 11); H.lamp(-4, 3.2, -14, 1.3, 14); H.lamp(-21.4, 2.4, -1.2, 1, 10); H.lamp(-6.4, 2.8, 0.2, 0.9, 9); H.lamp(-16.4, 2.6, 13.6, 1.2, 14);

  // the well: a brick drum, its frame and bucket
  { const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; pts.push([Math.cos(a) * 1.25, Math.sin(a) * 1.25]); }
    const n = prismFold(pts, { h: 1.15, roof: 'flat', paper: H.paper, paints: { wall: (P) => { P.fill(C.brick); P.felt(0.8); P.marks('brick', { color: '#6d3422', alpha: 0.5, size: 0.2, units: true }); }, roof: (P) => { P.fill(mix(C.cream, C.stone, 0.5)); P.felt(0.7); P.layer((g) => D.ell(g, (P.box.x0 + P.box.x1) / 2, (P.box.y0 + P.box.y1) / 2, 0.82, 0.82), '#2d4a4a', { lip: 0.8 }); } } });
    H.popup(null, null, { x: -10, z: -4.2, yaw: 0.2, node: n, height: 1.2, level: true }).fixed = true;
    once(P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.wood); D.rect(g, -1.5, 0, 0.22, 3.3); D.rect(g, 1.28, 0, 0.22, 3.3); D.rect(g, -1.75, 2.9, 3.5, 0.26, 0.06); g.fillStyle = ink('#c9a24e'); D.rect(g, -0.06, 1.6, 0.1, 1.4); g.fillStyle = ink('#8d6232'); D.poly(g, [[-0.4, 2.0], [0.4, 2.0], [0.28, 1.35], [-0.28, 1.35]]); g.fillStyle = ink(C.gold, 'print'); D.rect(g, -0.38, 1.82, 0.76, 0.06); }, { w: 3.8, h: 3.4, name: 'well frame' }), -10, -5.6, { yaw: 0.2, level: true }).fixed = true; solid(-10, -4.9, 1.9, true); }
  // the pigsty, fence pieces round it
  
  const fence = stamp(P2.drawnPiece((g, ink) => { g.fillStyle = ink('#a88a4c'); for (const y of [0.35, 0.85]) D.rect(g, -1.5, y, 3, 0.16, 0.05); g.fillStyle = ink('#c2a35c'); for (let k = -4; k <= 4; k++) D.rect(g, k * 0.34 - 0.09, 0, 0.19, 1.15 + (k % 2) * 0.08, 0.06); }, { w: 3.1, h: 1.35, name: 'fence' }));
  for (const [x, z, y] of [[25.2, -7.6, -0.15], [22.2, -3.9, 0.06], [25.4, -3.9, -0.08], [-27, -1.6, 0.2], [-16.6, -4.2, -0.4]]) fence(x, z, { yaw: y, level: true }).fixed = true;
  // the yard things
  const hay = A.haystack(); once(hay, 15.6, -9.6, { cross: true }); solid(15.6, -9.6, 1.6); once(hay, -28, -4.6, { cross: true }); solid(-28, -4.6, 1.6);
  const jar = stamp(A.jar()); jar(13.2, -7.2); jar(12.3, -6.7, { scale: 0.75 }); jar(-18.2, -2.6); jar(17.6, -8.4); jar(-12.6, -5.2, { scale: 0.7 });
  const wall = stamp(A.wallPiece(4.2, 1.1)); for (const x of [-13.4, 5.6]) wall(x, -14.6, { yaw: x < 0 ? 0.12 : -0.12, level: true }).fixed = true;
  { const lp = A.lanternPaint(A.lantern()); const h = once(lp, -7.6, 0.2, {}); H.glowing(h.group); for (const [x, z] of [[-11.6, -11], [3.6, -11]]) { const q = once(lp, x, z, {}); H.glowing(q.group); } }
  // the festival drum, at the edge of the court
  V.drum = once(A.drum(), 1.5, -12, {}); solid(1.5, -12, 0.8); V.houses.trong = { mid: [1.5, 2.2, -12] }; V.doors.trong = [0.4, -10.8];
  // five-colour festival flags before the communal house: each flag turns on its pole
  const pole = A.flagPole(7.6), flagArt = ([c0, c1, c2]) => P2.drawnPiece((g, ink) => { for (const [k, c] of [[1.3, c0], [0.98, c1], [0.64, c2], [0.32, C.gold]]) { g.fillStyle = ink(c); D.rect(g, 1.3 - k, 1.3 - k, k * 2, k * 2, 0.06); } g.fillStyle = ink(c0); for (let i = 0; i < 6; i++) { D.poly(g, [[2.5, 0.1 + i * 0.42], [2.95, 0.3 + i * 0.42], [2.5, 0.5 + i * 0.42]]); D.poly(g, [[0.1 + i * 0.42, 0.12], [0.3 + i * 0.42, -0.0], [0.5 + i * 0.42, 0.12]]); } }, { w: 6, h: 2.7, name: 'flag' });
  for (const [x, z, cols] of [[-12.4, -12.6, [C.red, C.gold, C.indigo]], [4.4, -12.6, ['#3f7d5c', C.gold, C.red]]]) {
    const h = once(pole, x, z, { yaw: 0.02, sway: 0.1 }), f = new THREE.Group(), m = card(flagArt(cols), { folds: [], back: 'mirror' }); f.add(m); f.position.set(0.05, 4.7, 0.08); h.pivot.add(f); V.flags.push({ f, x });
  }

  // ---- trees ---------------------------------------------------------------------------------------------------------------
  const tree = (h, name, kind) => { V.trees.push({ h, name, kind }); return h; };
  tree(once(A.tree({ w: 13, h: 12, trunk: 2.1, crown: 0.34, roots: true, seed: 3 }), -17.5, -12.6, { cross: true, sway: 0.25, res: 0.9 }), 'Cây đa', 'banyan'); solid(-17.5, -12.6, 2.2);
  const mango = stamp(A.tree({ w: 6.4, h: 7, seed: 8, trunk: 0.8, fruit: '#e6a93f' }), { cross: true }), longan = stamp(A.tree({ w: 5.4, h: 6, seed: 21, trunk: 0.7, leaf: '#79994c', dark: '#4c6e3c', light: '#b5bf62' }), { cross: true }), flame = stamp(A.tree({ w: 7.4, h: 6.6, seed: 33, trunk: 0.8, crown: 0.42, leaf: '#cf5436', dark: '#8f6a35', light: '#ec8450' }), { cross: true });
  for (const [f, x, z, s, n] of [[mango, 4.2, -9.2, 0.9, 'Cây xoài'], [longan, 18.4, -11.2, 1, 'Cây nhãn'], [mango, -27.2, -8.2, 1.1, 'Cây xoài'], [flame, -30, -13.5, 1.1, 'Cây phượng'], [longan, -10.5, -22.5, 1.15, 'Cây nhãn'], [flame, 6, -17.8, 1.1, 'Cây phượng'], [mango, 30.5, -12, 1.15, 'Cây xoài'], [longan, -33.6, -3.2, 1.1, 'Cây nhãn'], [longan, 33, -5.5, 1.1, 'Cây nhãn'], [mango, 12.5, -20.5, 0.9, 'Cây xoài']]) { tree(f(x, z, { scale: s, sway: 0.8 }), n, 'tree'); solid(x, z, 1); }
  const areca = stamp(A.areca({ h: 9.6 }), { cross: true });
  for (const [x, z, s] of [[3.2, -6.6, 0.9], [14.2, -11.4, 1.1], [-15.2, -5.6, 0.95], [-26.6, -5.2, 0.9], [19.4, -8.6, 0.85], [5.6, -10.4, 1.0]]) { tree(areca(x, z, { scale: s, sway: 1.1 }), 'Cây cau', 'areca'); solid(x, z, 0.5); }
  const ban = stamp(A.banana({ seed: 2 }), { cross: true }), ban2 = stamp(A.banana({ seed: 5, h: 4.6 }), { cross: true });
  for (const [f, x, z, s] of [[ban, 25.8, -10.8, 1], [ban2, 27.8, -9.8, 1], [ban, -16.4, -3.6, 0.8], [ban2, -25.8, -1.2, 0.9], [ban, 1.2, -8.4, 0.75]]) { tree(f(x, z, { scale: s, sway: 1.2 }), 'Cây chuối', 'banana'); solid(x, z, 0.6); }
  const bam = [1, 2].map((s) => stamp(A.bamboo({ seed: s * 4 }), { cross: true, res: 0.8 }));
  [[-24, -13.5, 0.95], [-20.5, -18.5, 1.05], [-16, -24.5, 1], [13.6, -16.2, 0.72], [35.5, -10, 1], [39, -13, 1], [-37, -9, 1.05], [1.5, -25.5, 0.85], [-2.5, -26, 0.9], [33, -1.5, 0.75], [-36, 0, 0.8]].forEach(([x, z, s], i) => { tree(bam[i % 2](x, z, { scale: s, sway: 1.5 }), 'Khóm tre', 'bamboo'); solid(x, z, 1.3); });

  const kapok = A.tree({ w: 9.6, h: 11.5, trunk: 1.2, crown: 0.42, seed: 51, leaf: '#d4573a', dark: '#a03a2a', light: '#f08a5a' });
  tree(once(kapok, -47, -5, { cross: true, sway: 0.4, res: 0.8 }), 'Cây gạo', 'kapok'); solid(-47, -5, 1.2);
  H.popup(...A.tower(), { x: 44.6, z: -12.4, cross: true }).big = true; solid(44.6, -12.4, 1.4, true);   // big: never blinks out of the way (quest.js)
  for (const [f, x, z, s2, n2] of [[mango, 18.4, 17.6, 1, 'Cây xoài'], [longan, 31.6, 18.4, 1.1, 'Cây nhãn'], [flame, 1.4, 17, 1.1, 'Cây phượng'], [mango, -30.6, 18.6, 1.15, 'Cây xoài'], [longan, -45.4, 18.6, 1.1, 'Cây nhãn'], [longan, 40.4, 11.4, 1, 'Cây nhãn'], [mango, 38.6, -9, 1, 'Cây xoài'], [flame, 49, 10.4, 1.1, 'Cây phượng'], [mango, -50, 9.6, 1.1, 'Cây xoài'], [flame, 15.6, 21.8, 0.9, 'Cây phượng']]) { tree(f(x, z, { scale: s2, sway: 0.8 }), n2, 'tree'); solid(x, z, 1); }
  for (const [x, z, s2] of [[20, 19.6, 1], [29.6, 15.4, 0.95], [-33.4, 16.8, 1], [-2.6, 18.6, 1.05], [39.8, 3.2 - 5.6, 1], [42.6, -7.6, 1.05], [-41.2, -9.6, 0.95]]) { tree(areca(x, z, { scale: s2, sway: 1.1 }), 'Cây cau', 'areca'); solid(x, z, 0.5); }
  for (const [f, x, z, s2] of [[ban, 33.8, 16, 0.95], [ban2, 42.8, 18.4, 1], [ban, -43, 17.2, 0.95], [ban2, 20.6, 15.2, 0.8]]) { tree(f(x, z, { scale: s2, sway: 1.2 }), 'Cây chuối', 'banana'); solid(x, z, 0.6); }
  once(hay, -50.4, -10.4, { cross: true }); once(hay, 43.6, 15.4, { cross: true, scale: 0.9 }); solid(43.6, 15.4, 1.4);
  jar(21.4, 14.4); jar(-34.6, 15.4); jar(41.4, 15.2, { scale: 0.8 });
  const bask = [['#e0813c', '#c43c2a'], ['#7fae4c', '#a9c45e'], ['#e8c552', '#d98aa0']].map(([p, q]) => stamp(A.basket(p, q)));
  [[-8, 15.6], [-11.4, 15.8], [-14.6, 16.2], [-18.4, 16.2], [-21.4, 15.6], [-25.2, 15.5], [-13, 12.2], [-20, 11.9]].forEach(([x, z], i) => { bask[i % 3](x, z, { scale: 0.85 }); V.obstacles.push([x, z, 0.5]); });
  for (const x of [5, 14.2]) { wall(x, 24.2, { yaw: 0, level: true, scale: 0.9 }).fixed = true; }
  for (const [x, z] of [[-27.6, 14.6], [3.2, 13.8]]) { const q = once(A.lanternPaint(A.lantern()), x, z, {}); H.glowing(q.group); }

  // ---- east of the village: the old dike, and the great pagoda behind it ---------------------------------------------------------
  // the dike is one sheet of card pushed up from below; whatever stands on it rides up with it (V.riders: [group, height])
  { const W = 50, D2 = 24, cx = 85, cz = -12.2, [face] = H.printed(P2.shape.rect(W, D2), (P) => {
      P.fill(mix(C.wash, C.leaf, 0.45)); P.felt(0.9);
      const step = (w, c) => P.layer((g) => { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); MOUND.line.pts.forEach(([x, z], i) => (i ? g.lineTo : g.moveTo).call(g, x - cx, cz + D2 / 2 - z)); g.stroke(); }, c, { lip: 0.8 });
      step(17.6, shade(C.leaf, -0.14)); step(14.4, shade(C.leaf, -0.02)); step(11.4, mix(C.leaf, C.leafLight, 0.3)); step(8.8, mix(C.leaf, C.leafLight, 0.6));   // the bank in cut-paper terraces, light on top
      const q = rng(88), X = (x) => x - cx, Y = (z) => cz + D2 / 2 - z;
      P.draw((g) => { for (let i = 0; i < 260; i++) { g.fillStyle = rgba([C.leafLight, C.leaf, C.leafDark, C.washWarm][i % 4], 0.2); D.ell(g, (q() - 0.5) * W, q() * D2, 0.5 + q() * 1.6, 0.3 + q() * 0.7, q()); } });
      P.layer((g) => { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = C.path; g.lineWidth = 1.7; for (const p of PATHS) { g.beginPath(); p.pts.forEach(([x, z], i) => (i ? g.lineTo : g.moveTo).call(g, X(x), Y(z))); g.stroke(); } }, C.path, { lip: 0.5 });
      P.draw((g) => { for (let i = 0; i < 2600; i++) { const x = (q() - 0.5) * W, y = q() * D2; if (onPath(x + cx, cz + D2 / 2 - y, 1)) continue; g.strokeStyle = rgba(i % 2 ? C.leafDark : '#8fb956', 0.55); g.lineWidth = 0.05; g.beginPath(); for (const k of [-1, 0, 1]) { g.moveTo(x + k * 0.08, y); g.lineTo(x + k * 0.16, y + 0.3 + q() * 0.2); } g.stroke(); if (i % 22 === 0) { g.fillStyle = [C.gold, '#fbf3df', C.pink][i % 3]; D.ell(g, x, y, 0.1, 0.1); } } });
    }, { res: 0.9 });
    const geo = new THREE.PlaneGeometry(W, D2, 100, 48).rotateX(-Math.PI / 2), p = geo.attributes.position, uv = geo.attributes.uv, keep = [];
    for (let i = 0; i < p.count; i++) { uv.setXY(i, p.getX(i), D2 / 2 - p.getZ(i)); p.setY(i, moundY(p.getX(i) + cx, p.getZ(i) + cz)); }
    const id = geo.index.array; for (let i = 0; i < id.length; i += 3) if ([0, 1, 2].some((k) => p.getY(id[i + k]) > 0.02)) keep.push(id[i], id[i + 1], id[i + 2]);
    geo.setIndex(keep); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, face), g = new THREE.Group(); m.castShadow = m.receiveShadow = true; g.add(m);
    g.userData.follow = (q) => { m.scale.y = Math.max(0.001, q); for (const [o, y] of V.riders) o.position.y = y * q + 0.03; };
    V.mound = H.popup(null, null, { x: cx, z: cz, yaw: 0, node: g, height: 4, self: true }); V.mound.fixed = true; }
  const ride = (h, y = moundY(h.x, h.z)) => { V.riders.push([h.group, y]); return h; };
  // ---- west of the bamboo grove: the hill, another sheet pushed up from below; a lime-washed house and an old kapok on its crown -----
  V.hillRiders = []; const rideHill = (h, y = hillY(h.x, h.z)) => { V.hillRiders.push([h.group, y]); return h; };
  { const W = 2 * HILL.rx + 2, D2 = 2 * HILL.rz + 2, cx = HILL.x, cz = HILL.z, X = (x) => x - cx, Y = (z) => cz + D2 / 2 - z, [kx, kz] = HILL.tree, q = rng(515);
    const [face] = H.printed(P2.shape.rect(W, D2), (P) => {
      P.fill(mix(C.wash, C.leaf, 0.45)); P.felt(0.9);
      for (const [k, c] of [[0.99, shade(C.leaf, -0.12)], [0.8, shade(C.leaf, -0.03)], [0.6, mix(C.leaf, C.leafLight, 0.28)], [0.4, mix(C.leaf, C.leafLight, 0.5)]]) P.layer((g) => D.ell(g, 0, D2 / 2, HILL.rx * k, HILL.rz * k), c, { lip: 0.8 });   // the slope in cut-paper terraces, light on top
      P.draw((g) => { for (let i = 0; i < 160; i++) { g.fillStyle = rgba([C.leafLight, C.leaf, C.leafDark, C.washWarm][i % 4], 0.18); D.ell(g, (q() - 0.5) * W * 0.9, q() * D2, 0.5 + q() * 1.4, 0.3 + q() * 0.6, q()); } });
      P.layer((g) => { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = C.path; g.lineWidth = 1.5; for (const p of PATHS) { g.beginPath(); p.pts.forEach(([x, z], i) => (i ? g.lineTo : g.moveTo).call(g, X(x), Y(z))); g.stroke(); } }, C.path, { lip: 0.5 });
      P.draw((g) => { for (let i = 0; i < 2200; i++) { const x = (q() - 0.5) * W, y = q() * D2; if (onPath(x + cx, cz + D2 / 2 - y, 0.9)) continue; g.strokeStyle = rgba(i % 2 ? C.leafDark : '#8fb956', 0.5); g.lineWidth = 0.045; g.beginPath(); for (const k of [-1, 0, 1]) { g.moveTo(x + k * 0.07, y); g.lineTo(x + k * 0.12, y + 0.18 + q() * 0.12); } g.stroke(); if (i % 18 === 0) { g.fillStyle = [C.gold, '#fbf3df', '#c9a0d8'][i % 3]; D.ell(g, x, y, 0.09, 0.09); } } });   // short grass, and wild flowers
      P.draw((g) => { for (let i = 0; i < 150; i++) { const a = q() * 6.28, d = Math.sqrt(q()) * 5.5; g.fillStyle = ['#c8281a', '#e2402a', '#9e2016', '#f2643a'][i % 4]; for (let p = 0; p < 5; p++) { const b = p / 5 * 6.28 + a; D.ell(g, X(kx) + Math.cos(a) * d + Math.cos(b) * 0.1, Y(kz) + Math.sin(a) * d * 0.8 + Math.sin(b) * 0.1, 0.11, 0.07, b); } } });   // fallen kapok flowers round the foot of the tree
    }, { res: 0.9 });
    const geo = new THREE.PlaneGeometry(W, D2, 72, 64).rotateX(-Math.PI / 2), p = geo.attributes.position, uv = geo.attributes.uv, keep = [];
    for (let i = 0; i < p.count; i++) { uv.setXY(i, p.getX(i), D2 / 2 - p.getZ(i)); p.setY(i, hillY(p.getX(i) + cx, p.getZ(i) + cz)); }
    const id = geo.index.array; for (let i = 0; i < id.length; i += 3) if ([0, 1, 2].some((k) => p.getY(id[i + k]) > 0.02)) keep.push(id[i], id[i + 1], id[i + 2]);
    geo.setIndex(keep); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, face), g = new THREE.Group(); m.castShadow = m.receiveShadow = true; g.add(m);
    g.userData.follow = (k) => { m.scale.y = Math.max(0.001, k); for (const [o, y] of V.hillRiders) o.position.y = y * k + 0.03; };
    V.hill = H.popup(null, null, { x: cx, z: cz, yaw: 0, node: g, height: 5, self: true }); V.hill.fixed = true;
    const [hx, hz] = HILL.house, lime = '#f3efe4', hy = hillY(hx, hz);
    rideHill(house('doi', { x: hx, z: hz, w: 5.6, d: 3.6, wallH: 2.7, roofH: 2.3, over: 0.65, yaw: 0.12, front: A.brickFront(lime), gable: A.brickGable(lime), roof: A.tileRoof('#c4472c', 6), roofColor: '#b8422a', curl: 0.25 }), hy); V.houses.doi.mid[1] += hy;
    tree(rideHill(once(A.kapokOld(), kx, kz, { cross: true, sway: 0.15, res: 0.9 })), 'Cây gạo cổ thụ', 'gao'); solid(kx, kz, 1.7); V.gao = [kx, kz];
    H.lamp(hx, hy + 2.2, hz + 2.2, 0.9, 9);
  }
  house('chualon', { x: 84, z: -31.6, w: 19, d: 7.5, wallH: 4.4, roofH: 4.4, over: 1.5, front: A.dinhFront, gable: A.brickGable('#c48a55'), roof: A.tileRoof(C.roof, 10), roofColor: C.roof, curl: 1.8 });
  { const n = V.obstacles.length; ride(house('chuatren', { x: 84, z: -33, w: 10.5, d: 4.7, wallH: 2.5, roofH: 3, over: 1.2, front: A.dinhFront, gable: A.brickGable('#c48a55'), roof: A.tileRoof(C.roof, 7), roofColor: C.roof, curl: 1.5, ridge: A.ridgeDragons(9) }), 6.1); V.obstacles.length = n; }   // its upper roof
  H.lamp(84, 3.2, -28.6, 1.3, 15);
  for (const x of [71.2, 96.8]) { H.popup(...A.tower(), { x, z: -33.4, cross: true, scale: 1.15 }).big = true; solid(x, -33.4, 1.6, true); }
  for (const x of [75.4, 92.6]) { const q = once(A.lanternPaint(A.lantern()), x, -25, {}); H.glowing(q.group); }
  for (const x of [71.6, 96.4]) wall(x, -24.4, { yaw: 0, level: true }).fixed = true;
  for (const [f, x, z, s, n] of [[flame, 70.4, -27.8, 1.2, 'Cây phượng'], [mango, 71.6, -41.6, 1.1, 'Cây xoài'], [longan, 96.4, -41.6, 1.1, 'Cây nhãn'], [mango, 58, 11, 1.1, 'Cây xoài'], [longan, 74, 11.2, 1.1, 'Cây nhãn'], [flame, 95, 11.4, 1.1, 'Cây phượng'], [flame, 105.5, -2.4, 1.1, 'Cây phượng']]) { tree(f(x, z, { scale: s, sway: 0.8 }), n, 'tree'); solid(x, z, 1); }
  for (const [x, z, s] of [[73.4, -35.8, 1.05], [94.8, -35.8, 1.1], [66.6, 10.8, 1], [86, 10.8, 0.95], [103, 11, 1.05]]) { tree(areca(x, z, { scale: s, sway: 1.1 }), 'Cây cau', 'areca'); solid(x, z, 0.5); }
  [[56.8, -8.4, 1], [66, -48, 1], [105, -5.4, 0.95]].forEach(([x, z, s], i) => { tree(bam[i % 2](x, z, { scale: s, sway: 1.5 }), 'Khóm tre', 'bamboo'); solid(x, z, 1.3); });
  // on the dike itself: a kapok for shade, and thickets down both slopes
  tree(ride(once(A.tree({ w: 7.6, h: 8.4, trunk: 1, crown: 0.42, seed: 71, leaf: '#6f9a4e' }), 100.4, -14.6, { cross: true, sway: 0.5, res: 0.8 })), 'Cây si', 'tree'); solid(100.4, -14.6, 1);
  tree(ride(longan(69.4, -16.4, { scale: 0.9, sway: 0.8 })), 'Cây nhãn', 'tree'); solid(69.4, -16.4, 1);

  buildEstates({ H, V, house, once, stamp, tree, solid, card, parts: { mango, longan, flame, areca, ban, ban2, bam, hay, jar, wall, fence } });

  // ---- low growth ------------------------------------------------------------------------------------------------------------
  const bushes = [A.bush({ w: 3.6, seed: 4 }), A.bush({ w: 3, seed: 9, flower: C.red, color: '#6f9a4e' }), A.bush({ w: 3.2, seed: 14, flower: C.gold })].map((p) => stamp(p, { cross: 'half', res: 0.9 }));
  const reeds = [A.reed({ seed: 2 }), A.reed({ seed: 6, h: 2.1, color: '#a2ad58' })].map((p) => stamp(p)), lotus = [A.lotus({ seed: 3 }), A.lotus({ seed: 8, bud: true, h: 1.6 })].map((p) => stamp(p));
  const blocked = (x, z) => V.obstacles.some(([a, b, c]) => Math.hypot(x - a, z - b) < c + 0.6);
  // open ground that must stay open: [x, z, half-width, half-depth]
  const OPEN = [[-4, -17, 9, 8], [9.2, -5.8, 4.6, 2.6], [-21.5, -1.8, 4.6, 2.5], [22, -6, 6.5, 3.2], [-16.5, 15, 13, 3.6], [25, 15, 5, 3.4], [38, 15.6, 5, 3.4], [-38, 15.2, 5, 3.4], [42.4, -2, 4.6, 5.6], [-43.8, -10.8, 3, 2.4], [9.6, 24.5, 5.5, 2], [84, -31, 13, 9], [SCHOOL.x, SCHOOL.z - 1, 12, 8], ...LAND.open];
  let n = 0; for (let i = 0; i < 7600 && n < 160; i++) { const x = -54 + r() * 208, z = -66 + r() * 110; if (!inWorld(x, z, 0.96) || moundY(x, z) || onWater(x, z, 1.6) || onPath(x, z, 1.5) || inPlot(x, z, 1.1) || blocked(x, z) || OPEN.some(([a, b, c, d]) => Math.abs(x - a) < c && Math.abs(z - b) < d)) continue; bushes[n % 3](x, z, { scale: 0.65 + r() * 0.45, sway: 0.5 }); V.obstacles.push([x, z, 0.7]); n++; }
  for (let i = 0; i < 142; i++) { const x = -53 + (i + r() * 0.8) * 1.44, far = i % 3; if ((Math.abs(x + 5) < 2.8 && far) || Math.abs(x - BRIDGE.x) < 2.4) continue; reeds[i % 2](x, riverZ(x) + (far ? -(RIVER_HALF + 0.35 + r() * 0.3) : RIVER_HALF + 0.45 + r() * 0.6), { scale: 0.55 + r() * 0.4, sway: 1.4 }); }
  for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28 + 0.2, k = 1.1; reeds[i % 2](POND.x + Math.cos(a) * POND.rx * k, POND.z + Math.sin(a) * POND.rz * 1.18, { scale: 0.5 + r() * 0.25, sway: 1.3 }); }
  for (let i = 0; i < 12; i++) { const a = Math.PI * (0.75 + r() * 1.25), k = 0.5 + r() * 0.4; lotus[i % 3 ? 0 : 1](POND.x + Math.cos(a) * POND.rx * k, POND.z + Math.sin(a) * POND.rz * k, { scale: 0.75 + r() * 0.3, sway: 0.9 }); }
  for (let i = 0, k = 0; i < 400 && k < 26; i++) { const x = 63 + r() * 45, z = -21.6 + r() * 19.6, y = moundY(x, z); if (y < 0.5 || y > MOUND.h * 0.9 || onPath(x, z, 1.8) || blocked(x, z)) continue; ride(bushes[k % 3](x, z, { scale: 0.6 + r() * 0.5, sway: 0.5 })); V.obstacles.push([x, z, 0.7]); k++; }
  // the far bank, across from the landing: the leaves at the first view's lower corners
  const big = [A.bush({ w: 5.2, h: 2.6, seed: 41, color: C.leafDark }), A.bush({ w: 4.6, h: 2.2, seed: 47, flower: C.pink })].map((p) => stamp(p, { res: 0.8 }));
  [[-23.5, 9.2, 1.1], [-19, 9.8, 0.9], [22.5, 9.4, 1.1], [17.5, 10, 0.85], [-13.5, 10.2, 0.75], [13.2, 10, 0.7], [-33, 9.4, 1], [33, 9.6, 1]].forEach(([x, z, s], i) => big[i % 2](x, z + 1.5, { scale: s, sway: 0.7 }));
  for (const [x, s] of [[-25, 0.85], [26, 0.9]]) tree(ban(x, 10.8, { scale: s, sway: 1.2 }), 'Cây chuối', 'banana');

  // ---- west of the school: the bamboo grove. Clumps stand apart; shoots push up round each foot; a hut in the clearing ------------
  { const q = rng(303), clump = [1, 2, 3].map((s) => stamp(A.bambooClump({ seed: s * 5, h: 9 + s * 0.7, n: 8 + s }), { cross: true, res: 0.9 })), sh = stamp(A.shoot());
    V.shoots = [];
    CLUMPS.forEach(([x, z, s], i) => {
      tree(clump[i % 3](x, z, { scale: s, sway: 1.8 }), 'Bụi tre', 'grove'); solid(x, z, 1.5);
      for (let k = 0, m = 2 + (i % 2); k < m; k++) { const a = q() * 6.28, d = 2 + q() * 0.6, sx = x + Math.cos(a) * d, sz = z + Math.sin(a) * d * 0.8; if (onPath(sx, sz, 1)) continue; V.shoots.push({ h: sh(sx, sz, { scale: 0.8 + q() * 0.5, sway: 0.2 }), x: sx, z: sz, t: 0 }); }
    });
    const [hx, hz] = GROVE.hut; house('leu', { x: hx, z: hz, w: 3.8, d: 2.8, wallH: 2.1, roofH: 1.9, over: 0.6, yaw: 0.35, front: A.mudFront, gable: A.mudGable, roof: A.thatchRoof, roofColor: C.thatch, curl: 0.2 });
    once(A.canePile(), hx + 4.6, hz + 1.6, { yaw: 0.3 }); solid(hx + 4.6, hz + 1.6, 2);
    bask[1](hx - 1.4, hz + 2.4, { scale: 0.8 }); V.obstacles.push([hx - 1.4, hz + 2.4, 0.5]);
    for (let i = 0; i < 14; i++) { const x = GROVE.x0 + q() * (GROVE.x1 - GROVE.x0), z = GROVE.z0 + q() * (GROVE.z1 - GROVE.z0); if (!inWorld(x, z, 0.94) || onPath(x, z, 1.5) || blocked(x, z)) continue; bushes[i % 3](x, z, { scale: 0.5 + q() * 0.3, sway: 0.5 }); V.obstacles.push([x, z, 0.6]); }   // ferns and saplings between the clumps
    for (let i = 0; i < 26; i++) { const x = -82 + i * 1.12 + q() * 0.6, far = i % 3; reeds[i % 2](x, riverZ(x) + (far ? -(RIVER_HALF + 0.35 + q() * 0.3) : RIVER_HALF + 0.45 + q() * 0.6), { scale: 0.55 + q() * 0.4, sway: 1.4 }); }   // the reeds run on west
  }

  // ---- the edge, on every side: the village's bamboo hedge, then folded paper hills all round -------------------------------------
  const hedge = [A.bamboo({ seed: 4, cut: 22 }), A.tree({ w: 7, h: 7.4, seed: 61, cut: 24, trunk: 0.8 }), A.bamboo({ seed: 8, cut: 22 }), A.areca({ h: 9.6, cut: 24 })].map((p) => stamp(p, { res: 0.6 }));
  const NH = 102; for (let i = 0; i < NH; i++) {
    const a = (i + (r() - 0.5) * 0.5) / NH * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), k = 1 / ((c / (WORLD.rx + 1)) ** 4 + (q / (WORLD.rz + 1.5)) ** 4) ** 0.25, x = WORLD.x + c * k, z = WORLD.z + q * k;
    if (RIVER.dist(x, z) < RIVER_HALF + 1.6 || (Math.abs(x - 11.5) < 2.6 && z > 30)) continue;      // the river and the road run on out
    tree(hedge[[0, 1, 2, 0, 3][i % 5]](x, z, { scale: 0.62 + r() * 0.3, sway: 1 }), ['Khóm tre', 'Cây xoài', 'Khóm tre', 'Khóm tre', 'Cây cau'][i % 5], 'bamboo');
  }
  const hill = (w, h, c, seed) => { const q = rng(seed), p = [[-w / 2, 0], [w / 2, 0]]; for (let i = 24; i >= 0; i--) { const t = i / 24; p.push([(t - 0.5) * w, 0.2 + h * Math.sin(t * Math.PI) ** 0.7 * (0.5 + 0.28 * Math.sin(t * 9 + seed) ** 2 + 0.22 * Math.sin(t * 5 + seed * 2) ** 2 + q() * 0.04)]); } return [p, (P) => { P.gradient(shade(c, 0.14), shade(c, -0.08), 0.1); P.felt(0.8); P.layer(p.map(([x, y]) => [x * 0.9, y * 0.62]), shade(c, -0.06), { lip: 0.8 }); }]; };
  const hills = [hill(40, 9, '#86ab9c', 1), hill(34, 7, '#93b08a', 5), hill(44, 11, '#7ba298', 9)].map((p) => stamp(p, { res: 0.35 }));
  for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * Math.PI * 2, k = i % 2 ? 1 : 1.16; hills[i % 3](WORLD.x + Math.cos(a) * (WORLD.rx + 19) * k, WORLD.z + Math.sin(a) * (WORLD.rz + 19) * k, { yaw: Math.atan2(-Math.cos(a) * (WORLD.rx + 19), -Math.sin(a) * (WORLD.rz + 19)), level: true, order: 1 + r() }).fixed = true; }

  // ---- the rice, one instanced tuft per clump -------------------------------------------------------------------------------------
  V.rice = []; const K = [['green', A.rice({ color: C.riceA, seed: 2 })], ['gold', A.rice({ color: C.riceGold, ripe: true, seed: 5 })], ['grass', A.reed({ h: 1.15, seed: 12, color: '#7fb04e' })]];
  const driver = new Map();
  for (const [kind, [pts, paint]] of K) {
    const spots = [];
    PLOTS.forEach(([x0, x1, z0, z1, crop], pi) => {
      if (crop !== kind && !(crop === 'water' && kind === 'green')) return;
      const wet = crop === 'water', sx = wet ? 2.6 : 2.0, sz = wet ? 2.1 : 1.55;
      if (!driver.has(pi)) driver.set(pi, H.popup(null, null, { x: (x0 + x1) / 2, z: (z0 + z1) / 2, node: new THREE.Group(), height: 1 })), driver.get(pi).fixed = true;
      for (let z = z0 + 0.7, q = 0; z < z1 - 0.2; z += sz, q++) for (let x = x0 + 0.9 + (q % 2) * sx / 2; x < x1 - 0.6; x += sx) { const X = x + (r() - 0.5) * 0.4, Z = z + (r() - 0.5) * 0.25; if (!inWorld(X, Z, 0.98) || onPath(X, Z, 1)) continue; if (wet && pi === 0 && X < 22.5) continue; spots.push([X, Z, (wet ? 0.6 : 1) * (0.85 + r() * 0.3), (r() - 0.5) * 0.6, driver.get(pi), r()]); }
    });
    // the grass of the dike is planted the same way, at the height of the ground under it (the 7th number)
    if (kind === 'grass') { const q = rng(616); for (let i = 0, n = 0; i < 2000 && n < 340; i++) { const x = HILL.x + (q() - 0.5) * 2 * HILL.rx, z = HILL.z + (q() - 0.5) * 2 * HILL.rz, y = hillY(x, z); if (y < 0.25 || onPath(x, z, 1) || Math.hypot(x - HILL.house[0], z - HILL.house[1]) < 4 || Math.hypot(x - HILL.tree[0], z - HILL.tree[1]) < 2.4) continue; spots.push([x, z, 0.38 + q() * 0.3, (q() - 0.5) * 0.6, V.hill, q(), y]); n++; } }   // the hill's grass, kept short
    if (kind === 'grass') for (let i = 0; i < 2400 && spots.length < 620; i++) { const x = 62 + r() * 47, z = -22.5 + r() * 21, y = moundY(x, z); if (y < 0.35 || onPath(x, z, 1.1)) continue; spots.push([x, z, 0.6 + r() * 0.7, (r() - 0.5) * 0.6, V.mound, r(), y]); }
    const m0 = makeCard(pts, { paint, paper: H.paper, thickness: 0.06, pxPerUnit: 52, back: false, seed: 77 }), im = new THREE.InstancedMesh(m0.geometry, m0.material, spots.length);
    im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; H.scene.add(im); V.rice.push({ im, spots });
  }
  // ---- the rainbow after the rain; it waits flat behind the fields ------------------------------------------------------------------
  V.rainbow = H.popup(...A.rainbow({ w: 38, h: 9.6 }), { x: 4, z: -33, yaw: 0, res: 0.7, level: true }); V.rainbow.manual = true; V.rainbow.group.visible = false;
  return V;
}
