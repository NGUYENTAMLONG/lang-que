// The printed pieces of a northern Vietnamese village, in the inks of Dong Ho folk prints: shell-white paper, brick
// red, sophora yellow, indigo, leaf green and charcoal. Every function returns [outline, paint] (units, y up, feet on 0).
import * as P2 from 'papercraft/lib/paperkit-2d.js';

const { draw2: D, shade, mix, rgba, rng, fillLeaf, fillLimb, limbPoint, fromDrawing, drawnPiece } = P2;
const TAU = Math.PI * 2;

export const C = {
  ground: '#c6c98d', wash: '#afbf7f', washWarm: '#d9d09c', path: '#ead9b0', court: '#cd9069', courtLine: '#a96a49',
  river: '#7db9ab', riverDeep: '#458c86', foam: '#f3efd8', dike: '#b79d66',
  riceA: '#a3c25a', riceB: '#7cab50', riceGold: '#dcbd52', paddy: '#9dc4b0',
  leaf: '#5f9450', leafDark: '#3a6a44', leafLight: '#a0bd5c', bamboo: '#93a94c', banana: '#86b451',
  trunk: '#7a5236', bark: '#93725a', roof: '#b9542f', roofDark: '#8f4229', thatch: '#c59d58',
  wall: '#efdfb3', mud: '#d0a86f', wood: '#80492b', lacquer: '#93301f', gold: '#e0aa3c', stone: '#b8aa8f', brick: '#b8674a',
  ink: '#2b2018', red: '#c43c2a', indigo: '#37597a', brown: '#80502f', pink: '#e98aa1', skin: '#efc59b', straw: '#ecd69c', cream: '#f6ecd2',
};

export const tones = (c, k = 0.1) => (P) => { P.gradient(shade(c, k), shade(c, -k), 0.5); P.felt(0.8); };
const ends = (P, c, a = 0.28) => P.innerShade(shade(c, -0.6), { alpha: a, blurPx: 9 });

/** A leaf that bends: along a quadratic curve, fat in the middle (banana leaves, rice blades, reeds). */
function bentLeaf(g, x, y, L, a, bend, wf, n = 14) {
  const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L - bend * L, cx = x + Math.cos(a) * L * 0.5, cy = y + Math.sin(a) * L * 0.5 + bend * L * 0.35;
  const l = [], r = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, [px, py] = limbPoint(x, y, cx, cy, ex, ey, t), dx = 2 * (1 - t) * (cx - x) + 2 * t * (ex - cx), dy = 2 * (1 - t) * (cy - y) + 2 * t * (ey - cy), k = Math.hypot(dx, dy) || 1;
    const w = L * wf * Math.sin(Math.PI * (0.04 + 0.96 * t) ** 0.85);
    l.push([px - dy / k * w, py + dx / k * w]); r.push([px + dy / k * w, py - dx / k * w]);
  }
  D.poly(g, [...l, ...r.reverse()]);
  return [x, y, cx, cy, ex, ey];
}

// ---- trees -----------------------------------------------------------------------------------------------------------
/** A broad crown of overlapping cut-paper foliage on a trunk that splits into limbs; `roots` adds a banyan's hanging roots. */
export function tree({ w = 7, h = 8, trunk = 0.9, crown = 0.3, leaf = C.leaf, dark = C.leafDark, light = C.leafLight, fruit = null, roots = false, seed = 1, cut = 60 } = {}) {
  const cy = h * (crown + (1 - crown) / 2), rx = w * 0.4, ry = h * (1 - crown) * 0.39, split = h * (crown + 0.1);
  const bumps = (g) => {
    const r = rng(seed * 31);
    D.ell(g, 0, cy, rx, ry);
    for (let i = 0, n = 15; i < n; i++) { const a = i / n * TAU + r() * 0.15, k = w * (0.085 + r() * 0.035); D.ell(g, Math.cos(a) * rx * 0.98, cy + Math.sin(a) * ry * 0.96, k * 1.15, k); }
  };
  const stem = (g) => {
    fillLimb(g, 0, -h * 0.02, trunk * 0.12, split * 0.5, 0, split + h * 0.08, trunk * 1.25, trunk * 0.66);
    for (const s of [-1, 1]) fillLimb(g, s * trunk * 0.3, split * 0.3, s * trunk * 0.7, split * 0.08, s * trunk * 1.15, -0.05, trunk * 0.55, trunk * 0.2);
    for (const [a, k] of [[-1.05, 0.8], [-0.5, 0.9], [0.1, 0.95], [0.6, 0.88], [1.1, 0.8]]) fillLimb(g, 0, split, Math.sin(a) * rx * 0.25, split + ry * 0.5, Math.sin(a) * rx * k, split + Math.cos(a) * ry * 1.25 * k, trunk * 0.5, trunk * 0.12);
    if (roots) {
      const r = rng(seed * 7);
      for (const x of [-0.72, -0.5, -0.33, 0.36, 0.55, 0.74]) fillLimb(g, x * rx, cy - ry * 0.5, x * rx * 1.05, split * 0.6, x * rx * (0.9 + r() * 0.15), -0.05, trunk * 0.16, trunk * 0.22);
      for (const x of [-0.2, 0.18]) fillLimb(g, x * rx, split, x * rx * 1.5, split * 0.5, x * rx * 1.2, -0.05, trunk * 0.3, trunk * 0.42);
    }
  };
  const pts = fromDrawing((g) => { bumps(g); stem(g); }, { w: w * 1.35, h: h * 1.16, res: Math.min(cut, 420 / w), name: 'tree' });
  const paint = (P) => {
    const r = P2.rng(seed * 977), U = w;
    P.gradient(shade(dark, 0.12), shade(dark, -0.16), 0.5); P.felt(1);
    P.layer(stem, roots ? C.bark : C.trunk, { lip: 0.8 });
    P.draw((g) => { g.strokeStyle = rgba('#3a2414', 0.35); g.lineWidth = trunk * 0.05; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * trunk * 0.8, y = r() * split; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + trunk * 0.08, y + split * 0.12, x - trunk * 0.03, y + split * 0.22); g.stroke(); } });
    // foliage: scalloped clumps, dark and low first, light and high last, each a glued sheet with its own shadow
    const clumps = [];
    for (let i = 0; i < 15; i++) { const a = i / 15 * TAU * 1.618, k = Math.sqrt((i + 0.5) / 15) * 0.86; clumps.push([Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k + ry * 0.08]); }
    clumps.sort((p, q) => p[1] - q[1]);
    clumps.forEach(([x, y], i) => {
      const lit = (y - cy) / ry * 0.5 + 0.5, c = lit < 0.45 ? mix(dark, leaf, lit * 2) : mix(leaf, light, (lit - 0.45) * 1.2), k = U * (0.12 + r() * 0.025);
      P.layer((g) => { D.ell(g, x, y, k, k * 0.8); for (let q = 0; q < 8; q++) { const a = q / 8 * TAU; D.ell(g, x + Math.cos(a) * k * 0.8, y + Math.sin(a) * k * 0.62, k * 0.36, k * 0.34); } }, c, { lip: 0.75 });
    });
    const tonesL = [light, mix(light, C.gold, 0.4), dark, leaf];
    P.layer((g) => { for (let i = 0; i < 34; i++) { const a = r() * TAU, k = Math.sqrt(r()) * 0.98, x = Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k; g.fillStyle = tonesL[i % 4]; fillLeaf(g, x, y, U * 0.062, Math.PI / 2 + (x / rx) * 0.9 + (r() - 0.5) * 1.6, 0.32); } }, light, { lip: 0.6, depth: 0.7 });
    if (fruit) P.layer((g) => { for (let i = 0; i < 11; i++) { const a = r() * TAU, k = Math.sqrt(r()) * 0.8; D.ell(g, Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, U * 0.026, U * 0.03); } }, fruit, { lip: 0.9 });
    if (roots) {                                      // the altar every village banyan keeps at its foot
      P.layer((g) => { D.rect(g, -0.75, 0.15, 1.5, 0.8, 0.08); D.poly(g, [[-0.95, 0.95], [0.95, 0.95], [0.6, 1.45], [-0.6, 1.45]]); }, C.lacquer, { lip: 0.9 });
      P.layer((g) => { D.rect(g, -0.45, 0.2, 0.9, 0.6, 0.05); }, C.gold, { lip: 0.7 });
      P.draw((g) => { g.fillStyle = C.ink; D.rect(g, -0.32, 0.22, 0.64, 0.46); g.fillStyle = C.red; D.ell(g, 0, 0.34, 0.16, 0.1); });
      P.glow((g) => { g.fillStyle = '#fff'; D.ell(g, 0, 0.42, 0.14, 0.12); });
    }
    ends(P, dark);
  };
  return [pts, paint];
}

/** Areca palm: a ringed pole, a green shaft, a head of drooping fronds and a string of nuts. */
export function areca({ h = 10, seed = 1, cut = 52 } = {}) {
  const top = h * 0.83, fr = (g) => { for (const [a, L] of [[0.15, 2.5], [0.62, 2.6], [1.1, 2.5], [1.57, 2.3], [2.04, 2.5], [2.52, 2.6], [2.99, 2.5]]) frond(g, 0, top, a, L * h / 10); };
  const frond = (g, x, y, a, L) => {
    const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L * 0.75 - L * 0.28, cx = x + Math.cos(a) * L * 0.45, cy = y + Math.sin(a) * L * 0.8 + L * 0.2;
    fillLimb(g, x, y, cx, cy, ex, ey, 0.22, 0.1);
    for (let k = 2; k <= 9; k++) { const t = k / 9, [px, py] = limbPoint(x, y, cx, cy, ex, ey, t), dir = Math.atan2(ey - cy, ex - cx) * t + Math.atan2(cy - y, cx - x) * (1 - t); for (const s of [-1, 1]) fillLeaf(g, px, py, L * 0.27 * (1.1 - t * 0.4), dir + s * 0.75, 0.2); }
  };
  const stem = (g) => fillLimb(g, 0.1, -0.1, -0.12, h * 0.4, 0, h * 0.74, 0.5, 0.36), shaft = (g) => fillLimb(g, 0, h * 0.72, 0, h * 0.78, 0, top + 0.1, 0.44, 0.3);
  const nuts = (g) => { const r = rng(seed); for (let i = 0; i < 9; i++) D.ell(g, 0.28 + r() * 0.5, h * 0.71 - r() * 0.75, 0.14, 0.17); fillLimb(g, 0, h * 0.73, 0.4, h * 0.73, 0.55, h * 0.64, 0.14, 0.1); };
  const pts = fromDrawing((g) => { stem(g); shaft(g); fr(g); nuts(g); }, { w: h * 0.9, h: h * 1.22, res: cut, name: 'areca' });
  return [pts, (P) => {
    const r = rng(seed * 5); P.gradient(shade(C.leaf, 0.06), shade(C.leafDark, 0.05), 0.5); P.felt(0.8);
    P.layer(stem, '#a88c6a'); P.draw((g) => { g.strokeStyle = rgba('#5c4630', 0.6); g.lineWidth = 0.06; for (let y = 0.5; y < h * 0.72; y += 0.48) { g.beginPath(); g.moveTo(-0.35, y); g.quadraticCurveTo(0, y - 0.1, 0.35, y); g.stroke(); } });
    P.layer((g) => { for (let i = 0; i < 7; i++) fillLeaf(g, (i % 2 ? 0.1 : -0.1), 0.5 + i * 0.5, 0.5, Math.PI / 2 + (i % 2 ? -0.7 : 0.7), 0.4); }, C.leafDark, { lip: 0.8 });   // betel climbing the pole
    P.layer(fr, C.leaf, { lip: 0.9 }); P.draw((g) => { g.strokeStyle = rgba('#dfe3a0', 0.6); g.lineWidth = 0.05; for (const a of [0.15, 0.62, 1.1, 2.04, 2.52, 2.99]) { const L = 2.4 * h / 10; g.beginPath(); g.moveTo(0, top); g.quadraticCurveTo(Math.cos(a) * L * 0.45, top + Math.sin(a) * L * 0.8 + L * 0.2, Math.cos(a) * L, top + Math.sin(a) * L * 0.75 - L * 0.28); g.stroke(); } });
    P.layer(shaft, mix(C.leafLight, C.cream, 0.15), { lip: 0.8 }); P.layer(nuts, '#e08a34', { lip: 0.9 }); void r;
  }];
}

/** Banana clump: a fat pale stem and broad bent leaves, torn by the wind, with a purple bud. */
export function banana({ h = 5.5, seed = 1 } = {}) {
  const r0 = rng(seed), L = h * 0.62, leaves = [[0.3, 0.2], [2.85, 0.2], [0.75, 0.12], [2.4, 0.12], [1.15, 0.05], [1.95, 0.05], [1.55, 0.0]].map(([a, b], i) => [a + (r0() - 0.5) * 0.2, b + 0.06, L * (0.9 + r0() * 0.2), i]);
  const y0 = h * 0.42, stem = (g) => { fillLimb(g, 0, -0.1, 0.05, y0 * 0.5, 0, y0 + 0.25, 0.75, 0.5); fillLimb(g, -0.55, -0.1, -0.6, y0 * 0.3, -0.5, y0 * 0.6, 0.45, 0.3); fillLeaf(g, -0.5, y0 * 0.5, h * 0.3, 2.1, 0.2); };
  const pts = fromDrawing((g) => { stem(g); for (const [a, b, l] of leaves) bentLeaf(g, 0, y0, l, a, b, 0.17); }, { w: h * 1.9, h: h * 1.4, res: 56, name: 'banana' });
  return [pts, (P) => {
    const r = rng(seed * 3), cs = [C.leafDark, shade(C.leaf, -0.05), C.leaf, C.banana, mix(C.banana, C.leafLight, 0.5)];
    tones(C.leaf)(P); P.layer(stem, mix(C.leafLight, C.straw, 0.45), { lip: 0.8 });
    leaves.forEach(([a, b, l], i) => {
      let q; P.layer((g) => { q = bentLeaf(g, 0, y0, l, a, b, 0.17); }, cs[i % 5], { lip: 0.9 });
      P.draw((g) => { g.strokeStyle = rgba('#e9e6a8', 0.75); g.lineWidth = 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(q[2], q[3], q[4], q[5]); g.stroke();
        g.strokeStyle = rgba(shade(cs[i % 5], -0.35), 0.4); g.lineWidth = 0.035; for (let k = 1; k < 9; k++) { const t = k / 9.5, [px, py] = limbPoint(...q, t); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + s * 1.1) * l * 0.15, py + Math.sin(a + s * 1.1) * l * 0.15); g.stroke(); } } });
    });
    P.layer((g) => { fillLimb(g, 0.1, y0 + 0.2, 0.7, y0 + 0.2, 0.72, y0 - 0.3, 0.14, 0.1); fillLeaf(g, 0.72, y0 - 0.2, 0.62, -1.5, 0.3); }, '#7c3550', { lip: 0.9 }); void r;
  }];
}

/** A bamboo clump: arching jointed canes under a mass of small leaves. */
export function bamboo({ h = 9.5, seed = 1, cut = 44 } = {}) {
  const r0 = rng(seed), canes = [-2.6, -1.5, -0.6, 0.5, 1.4, 2.5].map((x, i) => [x * 0.28, x * (0.75 + r0() * 0.25), h * (0.74 + r0() * 0.2), i]);
  const cane = (g) => { for (const [x0, x1, t] of canes) fillLimb(g, x0, -0.1, x0 * 1.4, t * 0.65, x1, t, 0.34, 0.14); };
  const puffs = canes.flatMap(([x0, x1, t]) => [0.6, 0.78, 1].map((k) => { const [x, y] = limbPoint(x0, 0, x0 * 1.4, t * 0.65, x1, t, k); return [x + (r0() - 0.5) * 0.7, y, h * 0.085 * (1.1 + r0() * 0.4)]; }));
  const tufts = (g, r, k) => { for (const [x, y, R] of puffs) for (let i = 0; i < k; i++) { const a = r() * TAU; fillLeaf(g, x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.4, R * 1.15, -Math.PI / 2 + (x >= 0 ? 1 : -1) * (0.2 + r() * 1.1), 0.17); } };
  const pts = fromDrawing((g) => { cane(g); for (const [x, y, R] of puffs) D.ell(g, x, y, R * 1.15, R * 0.8); tufts(g, rng(seed * 9), 5); }, { w: h * 1.2, h: h * 1.25, res: cut, simplify: 1.1, name: 'bamboo' });
  return [pts, (P) => {
    const dk = shade(C.bamboo, -0.32);
    P.gradient(shade(dk, 0.14), shade(dk, -0.12), 0.4); P.felt(0.9);
    P.layer(cane, '#b3a852', { lip: 0.9 });
    P.draw((g) => { g.strokeStyle = rgba('#5d5a22', 0.7); g.lineWidth = 0.07; for (const [x0, x1, t] of canes) for (let k = 0.08; k < 0.75; k += 0.1) { const [x, y] = limbPoint(x0, 0, x0 * 1.4, t * 0.65, x1, t, k); g.beginPath(); g.moveTo(x - 0.2, y); g.lineTo(x + 0.2, y); g.stroke(); } });
    for (let k = 0; k < 3; k++) { const r = rng(seed * 9 + k), part = puffs.filter((_, i) => i % 3 === k); P.layer((g) => { for (const [x, y, R] of part) { D.ell(g, x, y, R * 0.85, R * 0.55); } }, mix(dk, C.bamboo, 0.45 + k * 0.2), { lip: 0.7 }); }
    P.layer((g) => { g.fillStyle = C.bamboo; tufts(g, rng(seed * 9), 4); }, C.bamboo, { lip: 0.7, depth: 0.7 });
    P.layer((g) => { tufts(g, rng(seed * 21), 2); }, mix(C.bamboo, C.leafLight, 0.75), { lip: 0.7, depth: 0.6 });
  }];
}

/** One clump of the grove, seen close: jointed culms with pale sheaths at the nodes, twigs at the upper joints, and
 *  drooping sprays of slender leaves; a few old yellow canes among the green. */
export function bambooClump({ h = 13, n = 9, seed = 1, cut = 56 } = {}) {
  const r0 = rng(seed), canes = Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1) - 0.5, top = h * (0.7 + r0() * 0.3) * (1 - Math.abs(u) * 0.3), x0 = u * 1.5 + (r0() - 0.5) * 0.2, x1 = u * h * 0.8 + (r0() - 0.5) * 1.4;
    return { x0, x1, top, cx: x0 + (x1 - x0) * 0.06, cy: top * 0.72, w: 0.24 + r0() * 0.07, old: r0() < 0.18 };
  });
  const at = (c, k) => limbPoint(c.x0, 0, c.cx, c.cy, c.x1, c.top, k);
  // leaves hang in sprays from twigs at the upper joints: [x, y, length, angle, layer]
  const leaves = []; for (const c of canes) for (let k = 0.42; k < 1.01; k += 0.075) {
    const [x, y] = at(c, k), side = (c.x1 - c.x0 >= 0 ? 1 : -1) * (r0() < 0.75 ? 1 : -1), tx = x + side * (0.5 + r0() * 0.9), ty = y - 0.2 - r0() * 0.5;
    for (let i = 0, m = 4 + Math.floor(r0() * 4); i < m; i++) { const t = i / m; leaves.push([lerp2(x, tx, t), lerp2(y, ty, t), 0.75 + r0() * 0.55, -Math.PI / 2 + side * (0.35 + r0() * 0.9), Math.floor(r0() * 3)]); }
  }
  const culms = (g, pick = () => true) => { for (const c of canes) if (pick(c)) fillLimb(g, c.x0, -0.1, c.cx, c.cy, c.x1, c.top, c.w, 0.07); };
  const leafs = (g, L) => { for (const [x, y, l, a, k] of leaves) if (L === undefined || k === L) fillLeaf(g, x, y, l, a, 0.16); };
  const pts = fromDrawing((g) => { culms(g); leafs(g); D.ell(g, 0, 0.05, 1.5, 0.35); }, { w: h * 1.35, h: h * 1.12, res: cut / h * 6, simplify: 1.2, name: 'bambooClump' + seed });
  return [pts, (P) => {
    P.gradient('#5c7a3c', '#2f4a2c', 0.45); P.felt(0.9);
    P.layer((g) => D.ell(g, 0, 0.05, 1.5, 0.35), '#8a6a3c', { lip: 0.6 });                  // the clump's foot of old sheaths
    P.layer((g) => leafs(g, 0), '#3f6b3a', { lip: 0.6 });
    P.layer((g) => culms(g, (c) => !c.old), '#86a246', { lip: 0.9 });
    P.layer((g) => culms(g, (c) => c.old), '#c7b45a', { lip: 0.9 });
    P.draw((g) => {
      for (const c of canes) {
        g.strokeStyle = rgba('#e8f0b0', 0.45); g.lineWidth = c.w * 0.22; g.beginPath(); for (let k = 0.02; k < 0.9; k += 0.04) { const [x, y] = at(c, k); g[k < 0.03 ? 'moveTo' : 'lineTo'](x - c.w * 0.18 * (1 - k), y); } g.stroke();   // the sheen down one side
        for (let k = 0.06, j = 0; k < 0.92; k += 0.055 + k * 0.02, j++) {         // the joints: a dark ring, a pale band, and a papery sheath low down
          const [x, y] = at(c, k), w = c.w * (1 - k * 0.7);
          g.fillStyle = rgba('#3b4a1c', 0.8); g.fillRect(x - w * 0.55, y - 0.035, w * 1.1, 0.07);
          g.fillStyle = rgba('#f2f0c8', 0.55); g.fillRect(x - w * 0.5, y + 0.04, w, 0.05);
          if (k < 0.3 && j % 2 === 0) { g.fillStyle = rgba('#d9b871', 0.85); g.beginPath(); g.moveTo(x - w * 0.55, y); g.lineTo(x + w * 0.6, y); g.lineTo(x + w * 0.1, y + 0.55); g.closePath(); g.fill(); }
          if (k > 0.42) { const s = c.x1 - c.x0 >= 0 ? 1 : -1; g.strokeStyle = rgba('#5d5a22', 0.8); g.lineWidth = 0.05; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 0.7, y - 0.3); g.stroke(); }
        }
      }
    });
    P.layer((g) => leafs(g, 1), '#6f9a44', { lip: 0.6, depth: 0.7 });
    P.layer((g) => leafs(g, 2), '#a5bd5a', { lip: 0.6, depth: 0.6 });
    P.draw((g) => { g.strokeStyle = rgba('#2f4a2c', 0.35); g.lineWidth = 0.025; for (const [x, y, l, a] of leaves) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l * 0.9, y + Math.sin(a) * l * 0.9); g.stroke(); } });   // a vein in every leaf
  }];
}
const lerp2 = (a, b, t) => a + (b - a) * t;
/** An old kapok (cây gạo) in flower: a tall grey trunk on buttress roots, branches in level tiers as the kapok grows them,
 *  bare of leaves in its season and crowded with fat red five-petalled flowers. */
export function kapokOld({ h = 19, seed = 7 } = {}) {
  const r0 = rng(seed), top = h * 0.9, W = h * 1.2, lean = 0.35;
  const tx = (y) => lean * (y / top) ** 2;                                         // the trunk's centre line, a slight lean
  const tw = (y) => lerp2(1.5, 0.3, (y / top) ** 0.8);                              // and its width
  const tiers = [0.3, 0.41, 0.52, 0.62, 0.71, 0.79, 0.87, 0.94].map((k, i) => k * top);
  const limbs = [];                                                                  // [x0, y0, cx, cy, x1, y1, w0]
  tiers.forEach((y, i) => { for (const s of [-1, 1]) { if (i < 2 && r0() < 0.25) continue; const L = W * 0.5 * (1.08 - (y / top) * 0.7) * (0.82 + r0() * 0.28), x0 = tx(y);
    limbs.push([x0, y, x0 + s * L * 0.5, y + 0.1 + r0() * 0.4, x0 + s * L, y + L * (0.1 + r0() * 0.14), tw(y) * 0.5]); } });
  const twigs = [], blooms = [];                                                     // twigs: [x0, y0, x1, y1]; blooms: [x, y, R, layer]
  for (const [x0, y0, cx, cy, x1, y1] of limbs) for (let t = 0.3; t <= 1.001; t += 0.12) {
    const [x, y] = limbPoint(x0, y0, cx, cy, x1, y1, t), a = Math.PI / 2 + (r0() - 0.5) * 1.5, l = 0.6 + r0() * 0.9, ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l;
    twigs.push([x, y, ex, ey]);
    for (let k = 0, m = 2 + Math.floor(r0() * 3); k < m; k++) blooms.push([lerp2(x, ex, 0.4 + r0() * 0.7) + (r0() - 0.5) * 0.3, lerp2(y, ey, 0.4 + r0() * 0.7) + (r0() - 0.5) * 0.25, 0.2 + r0() * 0.12, Math.floor(r0() * 3)]);
  }
  for (let y = top * 0.9; y < top + 0.6; y += 0.35) blooms.push([tx(y) + (r0() - 0.5) * 1.2, y + r0() * 0.4, 0.22 + r0() * 0.1, Math.floor(r0() * 3)]);   // a knot of flowers at the leader
  const trunk = (g) => {
    g.beginPath(); for (let y = 0; y <= top; y += 0.25) g.lineTo(tx(y) - tw(y) / 2, y); for (let y = top; y >= 0; y -= 0.25) g.lineTo(tx(y) + tw(y) / 2, y); g.closePath(); g.fill();
    for (const [s, w, hgt] of [[-1, 2.6, 2.8], [1, 2.4, 3.2], [-1, 1.5, 1.6], [1, 1.7, 1.9]]) D.poly(g, [[s * 0.35, hgt], [s * (0.7 + w * 0.25), hgt * 0.35], [s * (0.75 + w), 0.02], [s * 0.3, -0.05]]);   // buttress roots
  };
  const branches = (g) => { for (const [x0, y0, cx, cy, x1, y1, w0] of limbs) fillLimb(g, x0, y0, cx, cy, x1, y1, w0, 0.09); for (const [x0, y0, x1, y1] of twigs) fillLimb(g, x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1, 0.08, 0.04); };
  const flowers = (g, L, grow = 1) => { for (const [x, y, R, k] of blooms) if (L === undefined || k === L) for (let p = 0; p < 5; p++) { const a = p / 5 * TAU + x; D.ell(g, x + Math.cos(a) * R * 0.5, y + Math.sin(a) * R * 0.5, R * 0.55 * grow, R * 0.34 * grow, a); } };
  const pts = fromDrawing((g) => { trunk(g); branches(g); flowers(g, undefined, 1.1); }, { w: W * 1.15, h: h * 1.08, res: 14, simplify: 1, name: 'kapokOld' + seed });
  return [pts, (P) => {
    P.gradient('#8a7a66', '#5d5044', 0.5); P.felt(0.9);
    P.layer(branches, '#6d5e50', { lip: 0.7 });
    P.layer(trunk, '#7d6d5c', { lip: 1 });
    P.draw((g) => {
      const q = rng(seed * 13);
      for (let i = 0; i < 26; i++) { const off = (q() - 0.5) * 0.9; g.strokeStyle = rgba(q() < 0.5 ? '#3e342b' : '#4c4036', 0.55); g.lineWidth = 0.05 + q() * 0.05; g.beginPath(); for (let y = q() * 2; y < top * (0.45 + q() * 0.5); y += 0.3) g.lineTo(tx(y) + off * tw(y) + Math.sin(y * 3 + i) * 0.05, y); g.stroke(); }   // the furrowed bark
      g.strokeStyle = rgba('#c9bca8', 0.4); g.lineWidth = 0.14; g.beginPath(); for (let y = 0.5; y < top * 0.8; y += 0.3) g.lineTo(tx(y) - tw(y) * 0.32, y); g.stroke();   // light down the sunny side
      g.fillStyle = rgba('#3a3028', 0.85); for (let i = 0; i < 40; i++) { const y = 2 + q() * (top - 3), s = q() < 0.5 ? -1 : 1, x = tx(y) + s * tw(y) * 0.5; D.poly(g, [[x, y - 0.08], [x + s * 0.16, y], [x, y + 0.08]]); }   // the kapok's thorns
      g.fillStyle = rgba('#6f8a4a', 0.5); for (let i = 0; i < 14; i++) D.ell(g, (q() - 0.5) * 1.6, q() * 1.6, 0.25 + q() * 0.25, 0.12 + q() * 0.1);   // moss at the foot
      g.fillStyle = rgba('#5a3a2a', 0.6); for (const [x, y] of twigs) D.ell(g, x, y, 0.07, 0.07);
    });
    P.layer((g) => flowers(g, undefined, 1.12), '#8e1c14', { lip: 0.5 });
    P.layer((g) => flowers(g, 0), '#c8281a', { lip: 0.5, depth: 0.7 });
    P.layer((g) => flowers(g, 1), '#e2402a', { lip: 0.5, depth: 0.7 });
    P.layer((g) => flowers(g, 2), '#f2643a', { lip: 0.5, depth: 0.6 });
    P.draw((g) => { for (const [x, y, R] of blooms) { g.fillStyle = '#f6c64e'; D.ell(g, x, y, R * 0.22, R * 0.22); g.fillStyle = rgba('#fff0c0', 0.7); D.ell(g, x - R * 0.2, y + R * 0.25, R * 0.12, R * 0.08); } });   // stamens and a glint
  }];
}
/** A bamboo shoot pushing up through the litter, wrapped in brown sheaths. */
export const shoot = () => drawnPiece((g, ink) => {
  g.fillStyle = ink('#6e4a2e'); D.poly(g, [[-0.32, 0], [0.32, 0], [0.12, 0.7], [0.02, 1.15], [-0.08, 0.7]]);
  g.fillStyle = ink('#a57a48'); D.poly(g, [[-0.24, 0.18], [0.26, 0.12], [0.06, 0.78], [-0.04, 0.5]]);
  g.fillStyle = ink('#9fb54e'); D.poly(g, [[-0.03, 0.95], [0.06, 0.9], [0.1, 1.32], [0.0, 1.2]]);
  g.fillStyle = ink('#4a301c', 'print'); for (const y of [0.25, 0.45, 0.65]) D.rect(g, -0.22 + y * 0.25, y, 0.4 - y * 0.4, 0.03);
}, { w: 0.8, h: 1.4, name: 'shoot' });
/** Cut canes stacked to dry on two forked stakes. */
export const canePile = () => drawnPiece((g, ink) => {
  g.fillStyle = ink('#7a5a32'); for (const x of [-1.6, 1.6]) { D.rect(g, x - 0.06, 0, 0.12, 1.25); D.poly(g, [[x - 0.25, 1.4], [x - 0.05, 1.15], [x + 0.05, 1.15], [x + 0.25, 1.4], [x + 0.15, 1.42], [x, 1.25], [x - 0.15, 1.42]]); }
  for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) { const y = 0.3 + row * 0.24, x0 = -2.4 + row * 0.12 + i * 0.05; g.fillStyle = ink(row % 2 ? '#b9a85a' : '#c9b86a'); D.rect(g, x0, y + i * 0.02, 4.8 - row * 0.24, 0.2, 0.08); }
  g.fillStyle = ink('#5d5a22', 'print'); for (let x = -2; x < 2.2; x += 0.7) D.rect(g, x, 0.3, 0.04, 0.95);
  g.fillStyle = ink('#efe3b0', 'print'); for (let row = 0; row < 4; row++) D.ell(g, 2.38 - row * 0.12, 0.4 + row * 0.24, 0.08, 0.09);
}, { w: 5.4, h: 1.6, name: 'canePile' });

// ---- low plants ------------------------------------------------------------------------------------------------------
export function rice({ w = 1.9, h = 1.35, color = C.riceA, ripe = false, seed = 1 } = {}) {
  const blades = (g, r, n) => { for (let i = 0; i < n; i++) { const t = i / (n - 1) - 0.5; bentLeaf(g, t * w * 0.45, -0.05, h * (0.85 + r() * 0.2), Math.PI / 2 - t * 1.5, Math.abs(t) * 0.5, 0.07); } };
  const ears = (g, r) => { for (let i = 0; i < 6; i++) { const t = i / 5 - 0.5, a = Math.PI / 2 - t * 1.4, x = t * w * 0.45 + Math.cos(a) * h * 0.75, y = Math.sin(a) * h * 0.78; fillLimb(g, x * 0.75, y * 0.8, x, y + 0.1, x + (t >= 0 ? 1 : -1) * 0.26, y - 0.08, 0.07, 0.07); for (let k = 0; k < 4; k++) D.ell(g, x + (t >= 0 ? 1 : -1) * k * 0.08, y + 0.04 - k * 0.04, 0.07, 0.09); } void r; };
  const pts = fromDrawing((g) => { D.rect(g, -w * 0.3, 0, w * 0.6, h * 0.35); blades(g, rng(seed), 9); ears(g, rng(seed)); }, { w: w * 1.9, h: h * 1.4, res: 34, simplify: 1.5, name: 'rice' });
  return [pts, (P) => {
    tones(shade(color, -0.14))(P); P.layer((g) => blades(g, rng(seed), 9), color, { lip: 0.8 }); P.layer((g) => blades(g, rng(seed + 3), 5), mix(color, C.straw, 0.35), { lip: 0.6, depth: 0.6 });
    P.layer((g) => ears(g, rng(seed)), ripe ? C.gold : mix(color, C.straw, 0.6), { lip: 0.8 });
  }];
}
export function reed({ h = 2.6, color = '#88a356', seed = 1 } = {}) {
  const blades = (g, n, s) => { const r = rng(seed + s); for (let i = 0; i < n; i++) { const t = i / (n - 1) - 0.5; bentLeaf(g, t * h * 0.45, -0.05, h * (0.8 + r() * 0.25), Math.PI / 2 - t * 1.3, Math.abs(t) * 0.45, 0.075); } };
  return [fromDrawing((g) => { D.rect(g, -h * 0.26, 0, h * 0.52, h * 0.2); blades(g, 8, 0); blades(g, 5, 2); }, { w: h * 2.3, h: h * 1.35, res: 40, simplify: 1.1, name: 'reed' }),
    (P) => { tones(shade(color, -0.2))(P); P.layer((g) => blades(g, 8, 0), color, { lip: 0.8 }); P.layer((g) => blades(g, 5, 2), mix(color, C.straw, 0.4), { lip: 0.8 }); }];
}
export function bush({ w = 4, h = null, color = C.leaf, flower = null, seed = 1 } = {}) {
  h = h || w * 0.5; const pts = P2.roughen(P2.shape.mound(rng(seed), { w, h, lobes: 6, depth: 0.16 }), rng(seed + 1));
  return [pts, (P) => {
    const r = rng(seed * 13); tones(shade(color, -0.16))(P);
    P.layer(P2.shape.mound(rng(seed + 2), { w: w * 0.74, h: h * 0.72, lobes: 5, depth: 0.16 }), color, { lip: 0.9 });
    P.layer((g) => { for (let i = 0; i < 16; i++) { const x = (r() - 0.5) * w * 0.8, y = h * (0.08 + r() * 0.62); g.fillStyle = i % 3 ? mix(color, C.leafLight, 0.6) : shade(color, -0.25); fillLeaf(g, x, y, w * 0.1, Math.PI / 2 + (r() - 0.5) * 1.8, 0.34); } }, C.leafLight, { lip: 0.6, depth: 0.6 });
    if (flower) P.layer((g) => { for (let i = 0; i < 8; i++) { const x = (r() - 0.5) * w * 0.75, y = h * (0.25 + r() * 0.5); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; D.ell(g, x + Math.cos(a) * w * 0.026, y + Math.sin(a) * w * 0.026, w * 0.024, w * 0.024); } } }, flower, { lip: 0.8, depth: 0.7 });
    P.layer((g) => { for (let i = 0; i < 11; i++) fillLeaf(g, (i / 10 - 0.5) * w * 0.82, -0.05, h * (0.26 + r() * 0.16), Math.PI / 2 + (r() - 0.5) * 0.8, 0.16); }, shade(color, -0.3), { lip: 0.6 });
    ends(P, color);
  }];
}
export function lotus({ h = 1.9, seed = 1, bud = false } = {}) {
  const r0 = rng(seed), lean = (r0() - 0.5) * 0.5;
  return drawnPiece((g, ink) => {
    g.fillStyle = ink(C.leafDark); fillLimb(g, 0, 0, lean, h * 0.4, lean * 0.6, h * 0.72, 0.14, 0.1); fillLimb(g, 0.1, 0, 0.5, h * 0.2, 0.62, h * 0.38, 0.12, 0.1);
    g.fillStyle = ink(C.leaf); D.ell(g, 0.66, h * 0.4, 0.55, 0.22, 0.15); g.fillStyle = ink(C.leafDark); D.ell(g, -0.4, 0.14, 0.5, 0.15);
    const x = lean * 0.6, y = h * 0.66, L = h * 0.3;
    if (bud) { g.fillStyle = ink(C.pink); fillLeaf(g, x, y, L * 1.2, Math.PI / 2, 0.34); g.fillStyle = ink(shade(C.pink, -0.14)); fillLeaf(g, x, y, L * 0.9, Math.PI / 2 + 0.15, 0.22); return; }
    g.fillStyle = ink(shade(C.pink, -0.12)); for (const a of [0.25, 2.9]) fillLeaf(g, x, y, L, a, 0.3);
    g.fillStyle = ink(C.pink); for (const a of [0.75, 2.4]) fillLeaf(g, x, y, L * 1.1, a, 0.32);
    g.fillStyle = ink(mix(C.pink, C.cream, 0.45)); fillLeaf(g, x, y, L * 1.1, Math.PI / 2, 0.36); g.fillStyle = ink(mix(C.pink, C.cream, 0.2)); for (const a of [1.15, 2.0]) fillLeaf(g, x, y, L * 0.85, a, 0.3);
    g.fillStyle = ink(C.gold); D.ell(g, x, y + L * 0.16, L * 0.2, L * 0.12);
  }, { w: 2.6, h: h * 1.05, name: 'lotus' });
}

// ---- buildings --------------------------------------------------------------------------------------------------------
/** Overlapping scalloped clay tiles under a pale lime ridge, weathered darker toward the eave. */
export const tileRoof = (color, rows = 6) => (P) => {
  const { box } = P; P.gradient(shade(color, 0.08), shade(color, -0.12), 0); P.felt(0.8);
  P2.scallopTiles(P, box, { color, rows });
  const r = rng(5); P.draw((g) => { for (let i = 0; i < 26; i++) { g.fillStyle = rgba(i % 2 ? '#5f6b3a' : '#4a2a1c', 0.16); D.ell(g, box.x0 + r() * box.w, box.y0 + r() * box.h * 0.8, box.w * 0.03, box.w * 0.016); } });   // moss and rain stains
  P.layer((g) => g.fillRect(box.x0 - 1, box.y1 - 0.34, box.w + 2, 1), mix(C.cream, C.stone, 0.35), { rim: 0.8, lip: 0.8 });
  ends(P, color, 0.22);
};
/** Rice-straw thatch: shaggy courses, the eave one the darkest. */
export const thatchRoof = (P) => {
  const { box, r } = P; P.gradient(shade(C.thatch, -0.06), shade(C.thatch, -0.22), 0); P.felt(0.8);
  const n = 5; for (let k = 0; k < n; k++) {
    const y = box.y0 + box.h * k / n, c = mix(shade(C.thatch, -0.16), shade(C.straw, -0.04), k / n);
    P.layer((g) => { g.beginPath(); g.moveTo(box.x0 - 1, box.y1 + 1); g.lineTo(box.x0 - 1, y + 0.2); for (let x = box.x0 - 0.1; x < box.x1 + 0.4; x += 0.32) { g.lineTo(x + 0.1, y - 0.02 - r() * 0.16); g.lineTo(x + 0.32, y + 0.22 + r() * 0.1); } g.lineTo(box.x1 + 1, box.y1 + 1); g.closePath(); g.fill(); }, c, { lip: 0.7 });
  }
  P.draw((g) => { g.lineCap = 'round'; for (let i = 0; i < 130; i++) { const x = box.x0 + r() * box.w, y = box.y0 + r() * box.h; g.strokeStyle = rgba(i % 2 ? '#7d5c2a' : '#f5e3ad', 0.4); g.lineWidth = 0.035; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 0.12, y - 0.34 - r() * 0.3); g.stroke(); } });
  P.layer((g) => { g.fillRect(box.x0 - 1, box.y1 - 0.4, box.w + 2, 1); }, shade(C.thatch, -0.25), { lip: 0.8 });
  P.draw((g) => { g.strokeStyle = rgba('#e9cf8c', 0.8); g.lineWidth = 0.08; for (let x = box.x0; x < box.x1; x += 0.7) { g.beginPath(); g.moveTo(x, box.y1 - 0.4); g.lineTo(x + 0.35, box.y1); g.moveTo(x + 0.35, box.y1 - 0.4); g.lineTo(x, box.y1); g.stroke(); } });
};
export const pane = (P, x, y, w, h, bars = 4, frame = C.wood) => {      // a wooden lattice window with lamplight behind it
  P.layer((g) => D.rect(g, x - 0.12, y - 0.12, w + 0.24, h + 0.24, 0.04), frame, { lip: 0.9 });
  P.layer((g) => D.rect(g, x, y, w, h), '#f3bd5c', { lip: 0, shadow: 0.6 });
  P.glow((g) => { g.fillStyle = '#fff'; g.fillRect(x, y, w, h); });
  P.draw((g) => { g.fillStyle = shade(frame, -0.2); for (let i = 1; i < bars; i++) D.rect(g, x + w * i / bars - 0.035, y, 0.07, h); D.rect(g, x, y + h * 0.5 - 0.03, w, 0.06); });
  P.glow((g) => { g.globalCompositeOperation = 'destination-out'; for (let i = 1; i < bars; i++) g.fillRect(x + w * i / bars - 0.035, y, 0.07, h); g.globalCompositeOperation = 'source-over'; });
};
export const doors = (P, x, w, h, y = 0.3, c = C.wood) => {            // a pair of plank doors, one ajar
  P.layer((g) => D.rect(g, x - w / 2 - 0.12, y, w + 0.24, h + 0.14, 0.04), shade(c, -0.22), { lip: 0.8 });
  P.layer((g) => D.rect(g, x - w / 2, y, w * 0.2, h), '#f0b552', { lip: 0, shadow: 0.4 }); P.glow((g) => { g.fillStyle = '#fff'; g.fillRect(x - w / 2, y, w * 0.2, h); });
  P.layer((g) => { D.rect(g, x - w * 0.3, y, w * 0.38, h); D.rect(g, x + w * 0.1, y, w * 0.4, h); }, c, { lip: 0.9 });
  P.draw((g) => { g.fillStyle = rgba('#2b160a', 0.45); for (const k of [-0.17, -0.04, 0.23, 0.36]) D.rect(g, x + w * k, y + 0.06, 0.03, h - 0.12); g.fillStyle = C.gold; D.ell(g, x + w * 0.03, y + h * 0.5, 0.07, 0.07); D.ell(g, x + w * 0.15, y + h * 0.5, 0.07, 0.07); });
};
/** The three-bay brick house: lime wall, timber doors, lattice windows, a brick plinth and porch posts. */
export const brickFront = (wall = C.wall) => (P) => {
  const { box } = P, w = box.w, h = box.h; tones(wall, 0.07)(P);
  P.draw((g) => { const r = rng(3); for (let i = 0; i < 14; i++) { g.fillStyle = rgba(i % 2 ? '#fff6dc' : '#b79a63', 0.28); D.ell(g, box.x0 + r() * w, r() * h, 0.4 + r() * 0.5, 0.15 + r() * 0.2); } });
  doors(P, 0, w * 0.21, h * 0.62, 0.34);
  for (const s of [-1, 1]) pane(P, s * w * 0.3 - w * 0.07, h * 0.34, w * 0.14, h * 0.34);
  P.layer((g) => g.fillRect(box.x0 - 1, -1, w + 2, 1.36), C.brick, { lip: 0.9 }); P.marks('brick', { color: '#6d3422', alpha: 0.4, size: 0.14, units: true, region: { x0: box.x0, x1: box.x1, y0: 0, y1: 0.36 } });
  P.layer((g) => { for (const k of [-0.46, -0.155, 0.155, 0.46]) D.rect(g, k * w - 0.14, 0.3, 0.28, h); D.rect(g, box.x0 - 1, h - 0.34, w + 2, 0.4); }, C.wood, { lip: 0.9 });
  P.layer((g) => { for (const k of [-0.46, -0.155, 0.155, 0.46]) D.rect(g, k * w - 0.22, 0.28, 0.44, 0.2, 0.05); }, C.stone, { lip: 0.8 });
  P.layer((g) => { D.rect(g, -w * 0.1 + 0.02, h * 0.74, w * 0.2 - 0.04, 0.3, 0.05); }, C.red, { lip: 0.9 }); P.draw((g) => { g.fillStyle = C.gold; for (const k of [-0.06, -0.02, 0.02, 0.06]) D.rect(g, k * w - 0.08, h * 0.74 + 0.08, 0.16, 0.14); });   // a red couplet board over the door
  ends(P, wall);
};
export const brickGable = (wall = C.wall) => (P) => { tones(shade(wall, -0.06), 0.07)(P); P.layer((g) => g.fillRect(P.box.x0 - 1, -1, P.box.w + 2, 1.36), C.brick, { lip: 0.8 }); ends(P, wall); };
/** The poor man's house: straw-and-mud walls on a bamboo lath, a plank door, one small window. */
export const mudFront = (P) => {
  const { box, r } = P, w = box.w, h = box.h; tones(C.mud, 0.1)(P);
  P.draw((g) => { g.strokeStyle = rgba('#8a6436', 0.3); g.lineWidth = 0.05; for (let x = box.x0 + 0.3; x < box.x1; x += 0.5) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 0.1, h); g.stroke(); } for (let i = 0; i < 46; i++) { g.strokeStyle = rgba(i % 2 ? '#f1d79c' : '#7a5529', 0.45); const x = box.x0 + r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.2, y + (r() - 0.5) * 0.14); g.stroke(); } });
  doors(P, -w * 0.12, w * 0.22, h * 0.6, 0.12, '#95693f'); pane(P, w * 0.18, h * 0.36, w * 0.17, h * 0.26, 5, '#95693f');
  P.layer((g) => { for (const k of [-0.46, 0.46]) D.rect(g, k * w - 0.13, 0, 0.26, h); D.rect(g, box.x0 - 1, h - 0.24, w + 2, 0.3); }, '#a98a4c', { lip: 0.9 });
  P.layer((g) => { D.ell(g, w * 0.38, h * 0.45, 0.26, 0.34); }, '#e08a34', { lip: 0.9 });   // corn hung to dry
  ends(P, C.mud);
};
export const mudGable = (P) => { tones(shade(C.mud, -0.08))(P); ends(P, C.mud); };
/** The communal house: lacquered columns, panelled doors, lattice lights, a gilded board, a stone terrace. */
export const dinhFront = (P) => {
  const { box } = P, w = box.w, h = box.h, n = w < 6 ? 3 : 5, bay = (w - 0.7) / n, col = (i) => box.x0 + 0.35 + i * bay;
  tones('#a5623a', 0.1)(P);
  for (let i = 0; i < n; i++) {
    const x = col(i) + 0.32, bw = bay - 0.64;
    P.layer((g) => D.rect(g, x, 0.55, bw, h * 0.66), '#6d371f', { lip: 0.6 });
    const k = 4; P.layer((g) => { for (let q = 0; q < k; q++) D.rect(g, x + 0.06 + q * (bw - 0.06) / k, 0.6, (bw - 0.06) / k - 0.07, h * 0.66 - 0.1, 0.03); }, '#8a4a29', { lip: 0.9 });
    P.layer((g) => { for (let q = 0; q < k; q++) D.rect(g, x + 0.14 + q * (bw - 0.06) / k, 0.55 + h * 0.34, (bw - 0.06) / k - 0.23, h * 0.25); }, '#f2b957', { lip: 0, shadow: 0.5 });
    P.glow((g) => { g.fillStyle = '#fff'; for (let q = 0; q < k; q++) g.fillRect(x + 0.14 + q * (bw - 0.06) / k, 0.55 + h * 0.34, (bw - 0.06) / k - 0.23, h * 0.25); });
    P.draw((g) => { g.fillStyle = rgba('#4d2412', 0.85); for (let q = 0; q < k; q++) { const px = x + 0.14 + q * (bw - 0.06) / k, pw = (bw - 0.06) / k - 0.23; D.rect(g, px, 0.55 + h * 0.34 + h * 0.12, pw, 0.05); D.rect(g, px + pw / 2 - 0.025, 0.55 + h * 0.34, 0.05, h * 0.25); } });
  }
  P.layer((g) => { D.rect(g, box.x0 - 1, h - 0.62, w + 2, 0.7); }, '#5e2c1a', { lip: 0.8 });
  P.draw((g) => { g.fillStyle = C.gold; for (let x = box.x0 + 0.3; x < box.x1; x += 0.46) D.ell(g, x, h - 0.42, 0.09, 0.06); });
  P.layer((g) => { for (let i = 0; i <= n; i++) D.rect(g, col(i) - 0.24, 0.4, 0.48, h); }, C.lacquer, { lip: 1, shadow: 1.2 });
  P.draw((g) => { g.fillStyle = C.gold; for (let i = 0; i <= n; i++) { D.rect(g, col(i) - 0.24, h * 0.62, 0.48, 0.07); D.rect(g, col(i) - 0.24, h * 0.3, 0.48, 0.07); } });
  P.layer((g) => { D.rect(g, box.x0 - 1, -1, w + 2, 1.45); }, C.stone, { lip: 1 }); P.draw((g) => { g.fillStyle = rgba('#6f6450', 0.35); for (let x = box.x0; x < box.x1; x += 0.9) D.rect(g, x, 0, 0.04, 0.45); });
  if (w < 6) { ends(P, '#a5623a'); return; }   // a shrine has no board
  P.layer((g) => D.rect(g, -1.3, h * 0.66, 2.6, 0.72, 0.06), C.red, { lip: 1, shadow: 1.3 });
  P.layer((g) => { D.rect(g, -1.18, h * 0.66 + 0.1, 2.36, 0.07); D.rect(g, -1.18, h * 0.66 + 0.55, 2.36, 0.07); for (const x of [-0.75, 0, 0.75]) { D.rect(g, x - 0.17, h * 0.66 + 0.24, 0.34, 0.08); D.rect(g, x - 0.17, h * 0.66 + 0.38, 0.34, 0.07); D.rect(g, x - 0.04, h * 0.66 + 0.2, 0.08, 0.32); } }, C.gold, { lip: 0.5, depth: 0.6 });
  ends(P, '#a5623a');
};
/** The ridge of the communal house: two dragons turned toward a flaming sun. */
export const ridgeDragons = (w) => drawnPiece((g, ink) => {
  g.fillStyle = ink(mix(C.cream, C.stone, 0.4)); D.rect(g, -w / 2, 0, w, 0.42, 0.06);
  for (const s of [-1, 1]) {
    g.fillStyle = ink(mix(C.leafDark, C.river, 0.35)); for (let k = 0; k < 4; k++) D.ell(g, s * (w * 0.42 - k * w * 0.078), 0.52 + (k % 2) * 0.16 + k * 0.05, w * 0.055, 0.3 + (k % 2) * 0.06);
    g.fillStyle = ink(C.gold); for (let k = 0; k < 4; k++) D.poly(g, [[s * (w * 0.42 - k * w * 0.078) - 0.22, 0.72 + k * 0.06], [s * (w * 0.42 - k * w * 0.078) + 0.22, 0.72 + k * 0.06], [s * (w * 0.43 - k * w * 0.078), 1.1 + k * 0.07]]);
    g.fillStyle = ink(mix(C.leafDark, C.river, 0.5)); D.ell(g, s * w * 0.125, 0.82, 0.48, 0.42); fillLimb(g, s * w * 0.13, 0.5, s * w * 0.14, 0.6, s * w * 0.13, 0.8, 0.6, 0.6);
    g.fillStyle = ink(C.gold); fillLimb(g, s * w * 0.14, 1.05, s * w * 0.18, 1.3, s * w * 0.2, 1.55, 0.2, 0.08); D.poly(g, [[s * (w * 0.125 - 0.4), 0.8], [s * (w * 0.125 - 0.75), 0.66], [s * (w * 0.125 - 0.36), 0.58]]);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, s * (w * 0.125 - 0.16), 0.92, 0.07, 0.08);
    g.fillStyle = ink(mix(C.cream, C.stone, 0.3)); fillLimb(g, s * w * 0.46, 0.2, s * w * 0.5, 0.5, s * w * 0.53, 1.2, 0.5, 0.16);
  }
  g.fillStyle = ink(C.gold); for (let k = 0; k < 7; k++) fillLeaf(g, 0, 0.76, 0.82, k / 6 * Math.PI, 0.16);
  g.fillStyle = ink(C.red); D.ell(g, 0, 0.76, 0.4, 0.4);
}, { w: w * 1.2, h: 1.9, name: 'dragons' });

// ---- things in the yard -------------------------------------------------------------------------------------------------
export function haystack({ w = 3.6, h = 4.6 } = {}) {
  const dome = (k, y0) => { const p = [[-w / 2 * k, y0], [w / 2 * k, y0]]; for (let i = 1; i < 22; i++) { const a = i / 22 * Math.PI; p.push([Math.cos(a) * w / 2 * k * (1 + 0.1 * Math.sin(a)), y0 + Math.sin(a) ** 0.8 * (h * 0.86 - y0)]); } return p; };
  return [fromDrawing((g) => { D.poly(g, dome(1, 0)); D.rect(g, -0.12, h * 0.7, 0.24, h * 0.3); D.ell(g, 0, h * 0.86, 0.4, 0.2); }, { w: w * 1.3, h: h * 1.05, name: 'haystack' }), (P) => {
    const { r } = P; tones(shade(C.thatch, -0.08), 0.14)(P); P.layer((g) => D.rect(g, -0.12, h * 0.8, 0.24, h), C.wood);
    for (let k = 0; k < 4; k++) { const y = h * (0.12 + k * 0.19); P.layer((g) => { g.beginPath(); g.moveTo(-w, h * 2); for (let x = -w * 0.7; x < w * 0.7; x += 0.24) { g.lineTo(x, y + (x / w) ** 2 * 1.6 - r() * 0.2); g.lineTo(x + 0.12, y + (x / w) ** 2 * 1.6 + 0.16); } g.lineTo(w, h * 2); g.closePath(); g.save(); g.clip(); D.poly(g, dome(0.98 - k * 0.02, 0)); g.restore(); }, mix(C.thatch, C.straw, 0.15 + k * 0.22), { lip: 0.8 }); }
    P.draw((g) => { g.lineCap = 'round'; g.lineWidth = 0.04; for (let i = 0; i < 90; i++) { g.strokeStyle = rgba(i % 2 ? '#8a6528' : '#fbeeb8', 0.5); const x = (r() - 0.5) * w, y = r() * h * 0.85; g.beginPath(); g.moveTo(x, y); g.lineTo(x + x * 0.08, y - 0.4); g.stroke(); } });
    P.layer((g) => D.ell(g, 0, h * 0.86, 0.4, 0.2), shade(C.thatch, -0.2), { lip: 0.9 }); ends(P, C.thatch);
  }];
}
export const jar = (h = 1.4, c = '#8a5a3c') => drawnPiece((g, ink) => {
  g.fillStyle = ink(c); D.ell(g, 0, h * 0.46, h * 0.42, h * 0.46); D.rect(g, -h * 0.28, 0, h * 0.56, h * 0.3); D.rect(g, -h * 0.3, h * 0.78, h * 0.6, h * 0.16, 0.06);
  g.fillStyle = ink(shade(c, 0.22), 'print'); D.ell(g, -h * 0.16, h * 0.56, h * 0.08, h * 0.2); g.fillStyle = ink(shade(c, -0.35), 'print'); D.rect(g, -h * 0.4, h * 0.42, h * 0.8, 0.05); D.ell(g, 0, h * 0.94, h * 0.26, 0.05);
}, { w: h * 1.1, h: h * 1.02, name: 'jar' });
export const lantern = (h = 4) => drawnPiece((g, ink) => {
  g.fillStyle = ink(C.wood); D.rect(g, -0.11, 0, 0.22, h * 0.95, 0.05); D.rect(g, -0.3, 0, 0.6, 0.2, 0.05); fillLimb(g, 0, h * 0.9, 0.5, h * 0.98, 0.75, h * 0.86, 0.16, 0.12);
  g.fillStyle = ink(C.red); D.ell(g, 0.75, h * 0.68, 0.44, 0.52); D.rect(g, 0.71, h * 0.74, 0.08, h * 0.14);
  g.fillStyle = ink('#f3bd5c'); D.rect(g, 0.5, h * 0.79, 0.5, 0.12, 0.04); D.rect(g, 0.5, h * 0.545, 0.5, 0.12, 0.04); D.rect(g, 0.7, h * 0.45, 0.1, 0.42);
  g.fillStyle = ink(shade(C.red, -0.25), 'print'); D.rect(g, 0.73, h * 0.56, 0.04, h * 0.24); D.ell(g, 0.6, h * 0.68, 0.02, 0.44); D.ell(g, 0.9, h * 0.68, 0.02, 0.44);
}, { w: 2.6, h, name: 'lantern' });
export const lanternPaint = (piece, h = 4) => [piece[0], (P) => { piece[1](P); P.glow((g) => { g.fillStyle = '#ff9a5a'; D.ell(g, 0.75, h * 0.68, 0.4, 0.48); }); }];
export const flagPole = (h = 8) => drawnPiece((g, ink) => {
  g.fillStyle = ink('#b09a58'); D.rect(g, -0.1, 0, 0.2, h, 0.08); g.fillStyle = ink(C.red); D.ell(g, 0, h - 0.05, 0.18, 0.18); g.fillStyle = ink(C.stone); D.rect(g, -0.35, 0, 0.7, 0.35, 0.06);
}, { w: 1, h: h * 1.03, name: 'flag pole' });
export const wallPiece = (w = 4, h = 1.2) => drawnPiece((g, ink) => {       // a low brick yard wall with a lime coping
  g.fillStyle = ink(C.brick); D.rect(g, -w / 2, 0, w, h * 0.85); g.fillStyle = ink(mix(C.cream, C.stone, 0.3)); D.rect(g, -w / 2, h * 0.78, w, h * 0.22, 0.05);
  g.fillStyle = ink(shade(C.brick, -0.3), 'print'); for (let y = 0.1; y < h * 0.74; y += 0.22) for (let x = -w / 2 + ((y * 100 | 0) % 2 ? 0.1 : 0.32); x < w / 2; x += 0.5) D.rect(g, x, y, 0.4, 0.04);
  g.fillStyle = ink('#f1b7a0', 'print'); for (let x = -w / 2 + 0.4; x < w / 2; x += 0.9) D.rect(g, x, 0.34, 0.3, 0.1);
}, { w: w + 0.1, h: h * 1.02, name: 'wall' });
export const boatHull = (w = 5.4) => drawnPiece((g, ink) => {
  g.fillStyle = ink('#8a5f36'); g.beginPath(); g.moveTo(-w / 2, 0.95); g.quadraticCurveTo(-w * 0.3, -0.05, 0, 0); g.quadraticCurveTo(w * 0.3, -0.05, w / 2, 0.95); g.quadraticCurveTo(w * 0.25, 0.5, 0, 0.5); g.quadraticCurveTo(-w * 0.25, 0.5, -w / 2, 0.95); g.fill();
  g.fillStyle = ink('#c69a5a'); g.beginPath(); g.moveTo(-w / 2, 1.0); g.quadraticCurveTo(-w * 0.25, 0.46, 0, 0.46); g.quadraticCurveTo(w * 0.25, 0.46, w / 2, 1.0); g.lineTo(w / 2 - 0.02, 0.8); g.quadraticCurveTo(w * 0.25, 0.3, 0, 0.3); g.quadraticCurveTo(-w * 0.25, 0.3, -w / 2 + 0.02, 0.8); g.fill();
  g.fillStyle = ink(C.ink, 'print'); for (const s of [-1, 1]) D.ell(g, s * w * 0.4, 0.6, 0.06, 0.06);
}, { w: w + 0.1, h: 1.1, name: 'boat' });
export const boatRoof = () => drawnPiece((g, ink) => {                        // the sampan's woven arch
  g.fillStyle = ink('#b58b4b'); g.beginPath(); g.moveTo(-0.95, 0); g.lineTo(-0.95, 0.5); g.quadraticCurveTo(-0.9, 1.25, 0, 1.25); g.quadraticCurveTo(0.9, 1.25, 0.95, 0.5); g.lineTo(0.95, 0); g.fill();
  g.fillStyle = ink('#8d6730', 'print'); for (let x = -0.8; x < 0.9; x += 0.26) D.rect(g, x, 0.02, 0.05, 1.15); for (const y of [0.3, 0.62, 0.94]) D.rect(g, -0.95, y, 1.9, 0.05);
}, { w: 2, h: 1.3, name: 'boat roof' });
export const kite = () => drawnPiece((g, ink) => {
  g.fillStyle = ink(C.red); g.beginPath(); g.moveTo(-1.7, 0.75); g.quadraticCurveTo(-0.9, 1.85, 0, 1.75); g.quadraticCurveTo(0.9, 1.85, 1.7, 0.75); g.quadraticCurveTo(0.8, 1.05, 0, 0.75); g.quadraticCurveTo(-0.8, 1.05, -1.7, 0.75); g.fill();
  g.fillStyle = ink(C.gold); g.beginPath(); g.moveTo(-1.1, 1.12); g.quadraticCurveTo(0, 1.95, 1.1, 1.12); g.quadraticCurveTo(0, 1.3, -1.1, 1.12); g.fill();
  g.fillStyle = ink(C.cream); D.ell(g, 0, 1.25, 0.28, 0.28); g.fillStyle = ink(C.indigo); D.ell(g, 0, 1.25, 0.14, 0.14);
  g.fillStyle = ink(C.red); fillLimb(g, -0.1, 0.9, -0.5, 0.4, -0.3, 0.05, 0.2, 0.12); fillLimb(g, 0.1, 0.9, 0.5, 0.4, 0.3, 0.05, 0.2, 0.12);
}, { w: 3.5, h: 2, name: 'kite' });
export const fish = () => drawnPiece((g, ink) => {
  g.fillStyle = ink(C.red); D.poly(g, [[-0.3, 0.4], [-0.85, 0.72], [-0.75, 0.4], [-0.85, 0.08]]); D.ell(g, 0.1, 0.4, 0.55, 0.28); g.fillStyle = ink(C.gold); D.ell(g, 0.1, 0.3, 0.4, 0.14); g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.45, 0.46, 0.06, 0.06);
}, { w: 1.9, h: 0.85, name: 'fish' });
/** A five-colour rainbow cut from card (it rises behind the fields when the rain clears). */
export function rainbow({ w = 30, h = 10 } = {}) {
  const cols = ['#c9473a', '#e08d3e', '#e6c25a', '#7aa65c', '#4f88a0', '#7a6a9e'], band = 0.42, arc = (k) => Array.from({ length: 49 }, (_, i) => { const a = Math.PI * i / 48; return [Math.cos(a) * w / 2 * k, Math.sin(a) * h * k]; });
  return [[...arc(1), ...arc(1 - band).reverse()], (P) => { P.fill(cols[0]); cols.forEach((c, i) => { if (i) P.layer([...arc(1 - band * i / 6), [-0.001, 0]], c, { lip: 0.6, shadow: 0.6 }); }); P.felt(0.7); }];
}

// ---- the wider village -------------------------------------------------------------------------------------------------
/** A market stall: dark inside, a plank counter heaped with goods, strings of things hung under the eave. */
export const stallFront = (goods) => (P) => {
  const { box, r } = P, w = box.w, h = box.h; tones('#6b4a30', 0.14)(P);
  P.layer((g) => D.rect(g, box.x0 + 0.2, h * 0.3, w - 0.4, h * 0.6), '#4a3122', { lip: 0.5 });
  P.layer((g) => { for (let i = 0; i < 9; i++) { const x = box.x0 + w * (0.1 + i * 0.1); fillLimb(g, x, h, x, h * 0.85, x, h * 0.78, 0.05, 0.05); D.ell(g, x, h * (0.72 + (i % 2) * 0.05), 0.15, 0.22); } }, goods[0], { lip: 0.8 });
  P.layer((g) => D.rect(g, box.x0 - 1, -1, w + 2, 1 + h * 0.3), '#b88a52', { lip: 0.9 }); P.draw((g) => { g.fillStyle = rgba('#6b4420', 0.5); for (let x = box.x0; x < box.x1; x += 0.42) D.rect(g, x, 0, 0.05, h * 0.28); });
  goods.forEach((c, k) => P.layer((g) => { for (let i = 0; i < 7; i++) { const x = box.x0 + w * (0.08 + (k + 0.15 + i % 4 * 0.2) / goods.length * 0.86); D.ell(g, x, h * (0.33 + (i > 3 ? 0.09 : 0)), 0.2, 0.18); } }, c, { lip: 0.9 }));
  P.layer((g) => { for (const x of [box.x0 + 0.02, box.x1 - 0.26]) D.rect(g, x, 0, 0.24, h); D.rect(g, box.x0 - 1, h - 0.2, w + 2, 0.3); }, '#a98a4c', { lip: 1 }); void r;
  P.glow((g) => { g.fillStyle = '#8a4a1a'; g.fillRect(box.x0 + 0.3, h * 0.48, w - 0.6, h * 0.28); });
};
/** The village gate's face: lime-washed brick, a red board, couplets either side of the arch. */
export const gateFront = (P) => {
  const { box } = P, w = box.w, h = box.h; tones('#e6cf9a', 0.08)(P);
  P.layer((g) => { D.rect(g, box.x0 - 1, -1, w + 2, 1.5); D.rect(g, box.x0 - 1, h - 0.3, w + 2, 0.5); }, C.brick, { lip: 0.9 });
  P.layer((g) => { for (const s of [-1, 1]) D.rect(g, s * w * 0.36 - 0.32, 0.8, 0.64, h - 1.5, 0.05); D.rect(g, -1.5, h - 1.15, 3, 0.66, 0.06); }, C.red, { lip: 1 });
  P.layer((g) => { for (const s of [-1, 1]) for (let y = 1.1; y < h - 1.1; y += 0.5) D.rect(g, s * w * 0.36 - 0.14, y, 0.28, 0.28, 0.05); for (const x of [-0.9, -0.3, 0.3, 0.9]) D.rect(g, x - 0.17, h - 1.0, 0.34, 0.36, 0.05); }, C.gold, { lip: 0.6, depth: 0.6 });
  P.draw((g) => { for (const [x, y] of [[-w * 0.2, 1.6], [w * 0.22, 2.6]]) { g.fillStyle = rgba('#9a7d4a', 0.3); D.ell(g, x, y, 0.5, 0.25); } }); ends(P, '#e6cf9a');
};
export const archHole = (w = 2.8, h = 2.9) => { const p = [[-w / 2, 0.02], [w / 2, 0.02]]; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; p.push([Math.cos(a) * w / 2, h - w / 2 + Math.sin(a) * w / 2]); } return p; };
/** A brick stupa beside the pagoda. */
export const tower = () => drawnPiece((g, ink) => {
  for (let k = 0; k < 4; k++) { const w = 2.3 - k * 0.42, y = k * 2.05; g.fillStyle = ink(mix('#c98a5c', C.cream, k * 0.06)); D.rect(g, -w / 2, y, w, 1.8); g.fillStyle = ink('#5a3220'); D.rect(g, -0.28, y + 0.3, 0.56, 0.75, 0.2); g.fillStyle = ink(C.roofDark); D.poly(g, [[-w / 2 - 0.5, y + 1.85], [-w / 2 - 0.62, y + 2.1], [-w / 2 + 0.1, y + 2.0], [w / 2 - 0.1, y + 2.0], [w / 2 + 0.62, y + 2.1], [w / 2 + 0.5, y + 1.85], [w / 2, y + 1.55], [-w / 2, y + 1.55]]); D.poly(g, [[-w / 2, y + 2.0], [w / 2, y + 2.0], [w / 2 - 0.25, y + 2.2], [-w / 2 + 0.25, y + 2.2]]); }
  g.fillStyle = ink(C.gold); D.poly(g, [[-0.4, 8.1], [0.4, 8.1], [0.06, 9.5], [-0.06, 9.5]]); D.ell(g, 0, 8.6, 0.34, 0.26);
}, { w: 4, h: 9.6, name: 'tower' });
/** The village drum on its stand: a lacquered rim with gold studs round a hide face. */
export const drum = () => drawnPiece((g, ink) => {
  g.fillStyle = ink(C.wood); for (const x of [-1.15, 0.93]) D.rect(g, x, 0, 0.22, 2.5); D.rect(g, -1.3, 0.35, 2.6, 0.2); D.rect(g, -1.3, 2.36, 2.6, 0.2, 0.05);
  g.fillStyle = ink(C.lacquer); D.ell(g, 0, 1.6, 1.12, 1.12); g.fillStyle = ink(C.red); D.ell(g, 0, 1.6, 1.0, 1.0); g.fillStyle = ink(C.cream); D.ell(g, 0, 1.6, 0.78, 0.78);
  g.fillStyle = ink(C.gold, 'print'); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; D.ell(g, Math.cos(a) * 0.92, 1.6 + Math.sin(a) * 0.92, 0.06, 0.06); }
  g.fillStyle = ink(C.red, 'print'); D.ell(g, 0, 1.6, 0.26, 0.26); g.fillStyle = ink(C.gold, 'print'); D.ell(g, 0, 1.6, 0.12, 0.12);
}, { w: 2.9, h: 2.9, name: 'drum' });
export const basket = (c, c2) => drawnPiece((g, ink) => { g.fillStyle = ink(c); for (const x of [-0.5, 0, 0.5]) D.ell(g, x, 0.62, 0.32, 0.28); g.fillStyle = ink(c2); for (const x of [-0.25, 0.25]) D.ell(g, x, 0.8, 0.28, 0.25); g.fillStyle = ink('#b98445'); D.poly(g, [[-0.95, 0.62], [0.95, 0.62], [0.65, 0], [-0.65, 0]]); g.fillStyle = ink('#e3bd7c', 'print'); for (const y of [0.16, 0.32, 0.48]) D.rect(g, -0.9, y, 1.8, 0.05); }, { w: 2.1, h: 1.2, name: 'basket' });
export const bridgeRail = (L, arch) => drawnPiece((g, ink) => {
  const y = (x) => arch * Math.cos(x / L * Math.PI); g.lineCap = 'round';
  g.fillStyle = ink('#a88f4b'); for (let i = -4; i <= 4; i++) { const x = i * L / 8.6; D.rect(g, x - 0.1, 0, 0.2, y(x) + 1.15, 0.06); }
  for (const [o, w, c] of [[0.1, 0.3, '#8f7436'], [1.0, 0.2, '#c8ac5e'], [0.6, 0.13, '#b89a50']]) { g.strokeStyle = ink(c); g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 20; i++) { const x = (i / 20 - 0.5) * (L - 0.3); (i ? g.lineTo : g.moveTo).call(g, x, y(x) + o); } g.stroke(); }
}, { w: L + 0.2, h: arch + 1.5, name: 'bridge rail' });

// ---- the river folk and the school -----------------------------------------------------------------------------------------
/** Words on a print, upright (the print's y runs up): `size` is the letter height in units. */
export const words = (g, text, x, y, size, color, align = 'center', font = 'bold') => { g.save(); g.translate(x, y); g.scale(size / 100, -size / 100); g.font = `${font} 100px Georgia, 'Noto Serif', serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, 0, 0); g.restore(); };
/** A fisherman's throwing net (chài), lead weights round its foot. */
export const castNet = () => drawnPiece((g, ink) => {
  g.fillStyle = ink('#d8cfae'); g.beginPath(); g.moveTo(0, 2.2); g.quadraticCurveTo(-1.3, 1.3, -1.7, 0); g.quadraticCurveTo(0, 0.35, 1.7, 0); g.quadraticCurveTo(1.3, 1.3, 0, 2.2); g.fill();
  g.strokeStyle = ink('#7a6f52', 'print'); g.lineWidth = 0.04; for (let k = -1.5; k <= 1.51; k += 0.3) { g.beginPath(); g.moveTo(0, 2.2); g.lineTo(k, 0.14); g.stroke(); } for (const y of [0.55, 1.05, 1.55]) { g.beginPath(); g.moveTo(-1.55 * (1 - y / 2.3), y); g.quadraticCurveTo(0, y + 0.12, 1.55 * (1 - y / 2.3), y); g.stroke(); }
  g.fillStyle = ink('#4f4a40', 'print'); for (let k = -1.6; k <= 1.61; k += 0.32) D.ell(g, k, 0.08 + 0.05 * (1 - (k / 1.6) ** 2), 0.06, 0.06);
}, { w: 3.6, h: 2.3, name: 'cast net' });
/** The red flag with the yellow star, cut to hang from the right of its pole. */
export const vnFlag = () => drawnPiece((g, ink) => {
  g.fillStyle = ink('#d8261c'); D.rect(g, 0, 0, 3, 2, 0.03); g.fillStyle = ink('#ffcd00', 'print'); const p = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? 0.25 : 0.65; p.push([1.5 + Math.cos(a) * k, 1 + Math.sin(a) * k]); } D.poly(g, p);
}, { w: 6.4, h: 2.1, name: 'flag' });
/** A thatched classroom: mud wall, plank door, two wide windows, and its name on a board over the door. */
export const schoolFront = (label) => (P) => {
  const { box, r } = P, w = box.w, h = box.h; tones(C.mud, 0.1)(P);
  P.draw((g) => { g.strokeStyle = rgba('#8a6436', 0.3); g.lineWidth = 0.05; for (let x = box.x0 + 0.3; x < box.x1; x += 0.5) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 0.1, h); g.stroke(); } });
  doors(P, 0, w * 0.2, h * 0.6, 0.12, '#95693f'); for (const s of [-1, 1]) pane(P, s * w * 0.3 - w * 0.09, h * 0.34, w * 0.18, h * 0.3, 6, '#95693f');
  P.layer((g) => { for (const k of [-0.46, 0.46]) D.rect(g, k * w - 0.13, 0, 0.26, h); D.rect(g, box.x0 - 1, h - 0.24, w + 2, 0.3); }, '#a98a4c', { lip: 0.9 });
  P.layer((g) => D.rect(g, -w * 0.21, h * 0.72, w * 0.42, h * 0.18, 0.05), C.cream, { lip: 0.9 }); P.draw((g) => words(g, label, 0, h * 0.81, h * 0.1, C.red));
  ends(P, C.mud);
};
/** The board over the way into the school yard, on two bamboo posts. */
export const schoolSign = () => [[[-2.75, 0], [-2.35, 0], [-2.35, 2.5], [2.35, 2.5], [2.35, 0], [2.75, 0], [2.75, 3.8], [-2.75, 3.8]], (P) => {
  P.fill('#a98a4c'); P.felt(0.8); P.layer((g) => D.rect(g, -2.55, 2.62, 5.1, 1.04, 0.06), C.cream, { lip: 0.9 }); P.draw((g) => words(g, 'TRƯỜNG LÀNG', 0, 3.14, 0.52, C.red)); P.innerShade('#3a2010', { alpha: 0.3, blurPx: 8 });
}];
