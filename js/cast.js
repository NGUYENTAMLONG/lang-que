// The villagers and animals: jointed flat paper puppets, as in a shadow theatre. Every part of one is drawn in the same
// frame (feet on y = 0, facing +x) and turns about its own pivot pin; nothing stretches.
import * as THREE from 'three';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { C } from './art.js';

const { draw2: D, shade, mix, fillLimb, fillLeaf, drawnPiece } = P2;
const TAU = Math.PI * 2;
const cache = new Map();   // one print per drawing: a second hen costs no canvas

class Puppet {
  constructor(H, name) { this.H = H; this.name = name; this.node = new THREE.Group(); this.card = new THREE.Group(); this.node.add(this.card); this.j = {}; this.at = {}; }
  /** part(name, draw, { w, h, pin: [x, y], z, on: parent }) */
  part(name, draw, { w, h, pin = [0, 0], z = 0, on = null, key = null, res = 64 } = {}) {
    const id = `${key || this.name}/${name}`;
    if (!cache.has(id)) {
      const [pts, paint] = drawnPiece(draw, { w, h, res: 90, name: id });
      const m = makeCard(pts, { paint, paper: this.H.paper, thickness: 0.05, edgeWidth: 0.045, pxPerUnit: res, back: false, contact: null, folds: [], seed: cache.size + 400 });
      cache.set(id, m);
    }
    const src = cache.get(id), mesh = new THREE.Mesh(src.geometry, src.material), g = new THREE.Group();
    mesh.castShadow = mesh.receiveShadow = true; mesh.userData.card = src.userData.card;
    mesh.position.set(-pin[0], -pin[1], 0); g.add(mesh);
    const p0 = on ? this.at[on] : [0, 0];
    g.position.set(pin[0] - p0[0], pin[1] - p0[1], z); (on ? this.j[on] : this.card).add(g);
    this.j[name] = g; this.at[name] = pin; return this;
  }
}

// ---- people ------------------------------------------------------------------------------------------------------------
const face = (g, ink, x = 0.04, y = 2.02, r = 0.29) => {
  g.fillStyle = ink(C.skin); D.ell(g, x, y, r, r * 1.04); D.rect(g, x - 0.09, y - r - 0.1, 0.18, 0.2);
  g.fillStyle = ink('#e8927a', 'print'); D.ell(g, x + 0.05, y - 0.08, 0.06, 0.04); D.ell(g, x + 0.24, y - 0.08, 0.04, 0.04);
  g.fillStyle = ink(C.ink, 'print'); D.ell(g, x + 0.1, y + 0.02, 0.032, 0.04); D.ell(g, x + 0.22, y + 0.02, 0.026, 0.036);
  g.strokeStyle = ink(C.red, 'print'); g.lineWidth = 0.028; g.lineCap = 'round'; g.beginPath(); g.arc(x + 0.15, y - 0.1, 0.06, Math.PI * 1.15, Math.PI * 1.8); g.stroke();
};
const HATS = {
  babi: (g, ink) => {     // ông Ba Bị: a grey-green face under wild hair, red eyes, fangs over a black grin
    g.fillStyle = ink('#59604a'); D.ell(g, 0.04, 2.02, 0.32, 0.33);
    g.fillStyle = ink('#2a2622'); D.poly(g, [[-0.34, 1.9], [-0.46, 2.3], [-0.3, 2.22], [-0.26, 2.5], [-0.1, 2.32], [0.02, 2.56], [0.1, 2.32], [0.26, 2.46], [0.24, 2.24], [0.4, 2.3], [0.3, 2.1], [0.1, 2.2], [-0.2, 2.1], [-0.3, 1.85]]);
    g.fillStyle = ink('#ff2a10'); D.ell(g, 0.12, 2.06, 0.06, 0.05); D.ell(g, 0.25, 2.06, 0.05, 0.045);
    g.fillStyle = ink('#14100e', 'print'); D.poly(g, [[0.04, 2.16], [0.2, 2.1], [0.2, 2.13]]); D.poly(g, [[0.2, 2.13], [0.32, 2.16], [0.3, 2.12]]); D.ell(g, 0.18, 1.86, 0.13, 0.06);
    g.fillStyle = ink('#f4efe0', 'print'); D.poly(g, [[0.09, 1.9], [0.13, 1.9], [0.11, 1.78]]); D.poly(g, [[0.23, 1.9], [0.27, 1.9], [0.25, 1.78]]);
    g.fillStyle = ink('#2a2622'); D.poly(g, [[-0.1, 1.82], [0.3, 1.78], [0.12, 1.6], [0.0, 1.66]]);   // a scraggly beard
  },
  non: (g, ink) => { g.fillStyle = ink(C.ink); D.ell(g, -0.04, 2.1, 0.31, 0.26); g.fillStyle = ink(C.straw); D.poly(g, [[-0.68, 2.13], [0.74, 2.13], [0.05, 2.72], [0.0, 2.72]]); g.fillStyle = ink(shade(C.straw, -0.22), 'print'); for (const k of [0.25, 0.5, 0.75]) { const y = 2.13 + k * 0.56, w = (1 - k) * 0.69; D.rect(g, 0.03 - w, y, w * 2, 0.03); } },
  khan: (g, ink) => { g.fillStyle = ink('#f0ede2'); D.ell(g, -0.1, 2.02, 0.2, 0.26); g.fillStyle = ink('#3a2a3a'); D.ell(g, 0, 2.2, 0.34, 0.14); D.ell(g, -0.22, 2.13, 0.16, 0.16); },        // a headscarf
  bun: (g, ink) => { g.fillStyle = ink(C.ink); D.ell(g, -0.06, 2.2, 0.29, 0.16); D.ell(g, -0.24, 2.08, 0.13, 0.22); D.ell(g, -0.34, 2.14, 0.11, 0.11); },
  trai: (g, ink) => { g.fillStyle = ink(C.ink); D.ell(g, -0.02, 2.24, 0.16, 0.11); D.ell(g, 0.1, 2.32, 0.06, 0.12, -0.5); },                                   // the folk-print boy's tuft
  cu: (g, ink) => { g.fillStyle = ink('#f2eee2'); D.ell(g, -0.08, 2.2, 0.28, 0.14); D.ell(g, 0.14, 1.78, 0.14, 0.2); g.fillStyle = ink('#3a2a3a'); D.ell(g, -0.02, 2.22, 0.33, 0.1); },   // an elder: turban and white beard
};
HATS.vo = (g, ink) => { g.fillStyle = ink('#dba982'); D.ell(g, -0.02, 2.16, 0.27, 0.16); D.ell(g, -0.16, 2.04, 0.15, 0.2); g.fillStyle = ink('#8a6248', 'print'); for (const x of [-0.08, 0, 0.08]) for (const y of [2.2, 2.26]) D.ell(g, x + 0.06, y, 0.018, 0.018); };   // a fighting monk: cropped close, the six marks on the crown
HATS.thayvo = (g, ink) => { HATS.vo(g, ink); g.fillStyle = ink('#f4f1e6'); D.poly(g, [[-0.02, 1.86], [0.34, 1.86], [0.26, 1.3], [0.12, 1.1]]); D.ell(g, 0.15, 1.86, 0.2, 0.07); for (const x of [0.06, 0.24]) D.ell(g, x, 2.12, 0.07, 0.03); };   // the old master: white brows, a long white beard
HATS.phu = (g, ink) => { g.fillStyle = ink(C.ink); D.ell(g, -0.18, 2.06, 0.16, 0.2); g.fillStyle = ink('#22222c'); D.ell(g, 0.02, 2.24, 0.36, 0.15); g.fillStyle = ink('#3b3b4a', 'print'); for (const y of [2.18, 2.25, 2.31]) D.rect(g, -0.3, y, 0.64, 0.025); g.fillStyle = ink(C.ink); D.ell(g, 0.17, 1.89, 0.15, 0.035); D.ell(g, 0.18, 1.72, 0.06, 0.09); };   // a man of means: the wound turban, a thin moustache
HATS.hoa = (g, ink) => { HATS.bun(g, ink); g.fillStyle = ink(C.gold); D.rect(g, -0.42, 2.28, 0.3, 0.05); g.fillStyle = ink(C.red); for (let i = 0; i < 5; i++) D.ell(g, -0.2 + Math.cos(i * 1.256) * 0.08, 2.32 + Math.sin(i * 1.256) * 0.08, 0.06, 0.06); g.fillStyle = ink(C.gold, 'print'); D.ell(g, -0.2, 2.32, 0.045, 0.045); };   // a flower and a gold pin in the bun
HATS.su = (g, ink) => { g.fillStyle = ink(shade(C.skin, 0.12)); D.ell(g, 0.0, 2.2, 0.24, 0.12); };   // a monk's shaven head
export function person(H, name, { shirt = C.brown, pants = '#3a2d2a', skirt = false, hat = 'non', scale = 1, bare = false, yem = false, sash = null, tool = null } = {}) {
  const P = new Puppet(H, name), arm = (g, ink) => { g.fillStyle = ink(C.skin); fillLimb(g, 0, 1.66, 0.04, 1.3, 0.12, 0.98, 0.17, 0.13); g.fillStyle = ink(shirt); if (bare) return; fillLimb(g, 0, 1.68, 0.03, 1.42, 0.08, 1.2, 0.26, 0.27); };
  const leg = (dark) => (g, ink) => { g.fillStyle = ink(C.skin); fillLimb(g, 0, 0.6, 0, 0.3, 0.01, 0.06, 0.17, 0.14); D.ell(g, 0.07, 0.06, 0.17, 0.075); g.fillStyle = ink(dark ? shade(pants, -0.2) : pants); fillLimb(g, 0, 1.0, 0, 0.7, 0, 0.36, 0.27, 0.25); };
  P.part('armB', arm, { w: 0.8, h: 1.85, pin: [0, 1.62], z: -0.12 });
  P.part('legB', leg(true), { w: 0.7, h: 1.15, pin: [-0.06, 0.92], z: -0.08 });
  P.part('legF', leg(false), { w: 0.7, h: 1.15, pin: [0.05, 0.92], z: -0.04 });
  P.part('body', (g, ink) => {
    if (bare) { g.fillStyle = ink(C.skin); D.rect(g, -0.3, 0.8, 0.6, 0.96, 0.24); g.fillStyle = ink(C.red); D.poly(g, [[-0.26, 1.5], [0.02, 1.76], [0.3, 1.5], [0.26, 0.95], [-0.22, 0.95]]); g.fillStyle = ink(pants); D.rect(g, -0.31, 0.72, 0.62, 0.34, 0.1); return; }
    g.fillStyle = ink(pants); D.rect(g, -0.28, 0.72, 0.56, 0.4, 0.1);
    if (skirt) { g.fillStyle = ink(pants); D.poly(g, [[-0.24, 1.2], [0.24, 1.2], [0.42, 0.22], [-0.42, 0.22]]); g.fillStyle = ink(shade(pants, 0.3), 'print'); for (const x of [-0.2, 0, 0.2]) D.rect(g, x, 0.26, 0.025, 0.8); }
    g.fillStyle = ink(shirt); D.poly(g, [[-0.26, 1.78], [0.26, 1.78], [0.38, 0.86], [-0.38, 0.86]]); D.ell(g, 0, 1.7, 0.32, 0.16);
    if (yem) { g.fillStyle = ink(C.red); D.poly(g, [[0, 1.78], [0.24, 1.78], [0.28, 1.2], [0.02, 1.1]]); }
    g.fillStyle = ink(mix(shirt, C.cream, 0.5), 'print'); D.rect(g, yem ? -0.04 : 0.1, 0.92, 0.03, 0.84); g.fillStyle = ink(sash || (yem ? C.gold : mix(shirt, C.cream, 0.35))); D.rect(g, -0.34, 1.1, 0.68, sash ? 0.15 : 0.1); if (sash) D.poly(g, [[0.12, 1.14], [0.26, 1.14], [0.34, 0.6], [0.2, 0.6]]);
  }, { w: 1.1, h: 1.95, pin: [0, 0.9], z: 0 });
  P.part('head', (g, ink) => { face(g, ink); HATS[hat](g, ink); }, { w: 1.6, h: 2.85, pin: [0, 1.76], z: 0.04, on: null });
  P.part('armF', arm, { w: 0.8, h: 1.85, pin: [0.02, 1.62], z: 0.09 });
  if (tool) tool(P);
  P.node.scale.setScalar(1);
  P.kind = 'person'; P.h = 2.75; P.scale = scale;
  return P;
}
const yoke = (P, left, right) => {     // the shoulder pole and what hangs from its ends
    P.part('pole', (g, ink) => { g.fillStyle = ink('#b88a48'); g.beginPath(); g.moveTo(-1.45, 1.78); g.quadraticCurveTo(0, 2.04, 1.45, 1.78); g.lineTo(1.45, 1.68); g.quadraticCurveTo(0, 1.9, -1.45, 1.68); g.fill(); }, { w: 3.1, h: 2.1, pin: [0, 1.8], z: 0.13 });
    P.part('baskL', left, { w: 1, h: 1.8, pin: [0, 1.7], z: 0.02, on: 'pole' }); P.j.baskL.position.x = -1.38;
    P.part('baskR', right, { w: 1, h: 1.8, pin: [0, 1.7], z: 0.02, on: 'pole' }); P.j.baskR.position.x = 1.38;
};
const basket = (fill) => (g, ink) => { g.fillStyle = ink('#c79a56'); D.poly(g, [[-0.04, 1.72], [0.04, 1.72], [0.4, 0.76], [-0.4, 0.76]]); g.fillStyle = ink(fill); D.ell(g, -0.16, 0.82, 0.22, 0.18); D.ell(g, 0.14, 0.82, 0.24, 0.2); g.fillStyle = ink('#a5743a'); D.poly(g, [[-0.46, 0.8], [0.46, 0.8], [0.32, 0.36], [-0.32, 0.36]]); g.fillStyle = ink('#dcb877', 'print'); for (const y of [0.48, 0.6, 0.7]) D.rect(g, -0.4, y, 0.8, 0.035); };
const pail = (g, ink) => { g.fillStyle = ink('#c9b17a'); D.rect(g, -0.035, 0.8, 0.07, 0.95); g.fillStyle = ink('#9fd0cc'); D.ell(g, 0, 0.82, 0.34, 0.09); g.fillStyle = ink('#9a6a3e'); D.poly(g, [[-0.38, 0.82], [0.38, 0.82], [0.3, 0.3], [-0.3, 0.3]]); g.fillStyle = ink('#5e3c20', 'print'); for (const y of [0.42, 0.68]) D.rect(g, -0.36, y, 0.72, 0.05); };   // a water pail
export const tools = {
  ganh: (P) => yoke(P, basket('#e0813c'), basket('#7fae4c')), ganhnuoc: (P) => yoke(P, pail, pail),
  con: (P) => P.part('con', (g, ink) => { g.fillStyle = ink('#b98a45'); D.rect(g, 0.06, -0.1, 0.1, 3.3, 0.04); g.fillStyle = ink(C.red); D.rect(g, 0.05, -0.1, 0.12, 0.26); D.rect(g, 0.05, 2.94, 0.12, 0.26); }, { w: 0.6, h: 3.4, pin: [0.1, 1.05], z: 0.04, on: 'armF' }),   // a fighting staff
  mam: (P) => P.part('mam', (g, ink) => { g.fillStyle = ink('#f4efe0'); for (const x of [0.42, 0.74, 1.04]) D.ell(g, x, 1.36, 0.17, 0.12); g.fillStyle = ink('#7fae4c'); D.ell(g, 0.42, 1.44, 0.12, 0.06); g.fillStyle = ink('#e0813c'); D.ell(g, 0.74, 1.45, 0.12, 0.07); g.fillStyle = ink('#fbf8ee'); D.ell(g, 1.04, 1.46, 0.12, 0.09); g.fillStyle = ink('#b5713a'); D.rect(g, 0.2, 1.18, 1.08, 0.13, 0.05); }, { w: 2.8, h: 1.8, pin: [0.4, 1.2], z: 0.12, on: 'body' }),   // a tray of dishes, held level
  riu: (P) => P.part('tool', (g, ink) => { g.fillStyle = ink('#a87d45'); fillLimb(g, 0.02, 1.0, 0.4, 1.05, 1.05, 1.1, 0.1, 0.09); g.fillStyle = ink('#7c868a'); D.poly(g, [[0.9, 1.24], [1.14, 1.2], [1.24, 0.72], [0.8, 0.76]]); }, { w: 2.7, h: 1.4, pin: [0.1, 1.0], z: 0.03, on: 'armF' }),
  cao: (P) => P.part('tool', (g, ink) => { g.fillStyle = ink('#a87d45'); fillLimb(g, 0.0, 1.5, 0.5, 0.85, 1.0, 0.2, 0.09, 0.08); g.fillStyle = ink('#8d6232'); D.rect(g, 0.72, 0.12, 0.6, 0.12); for (let i = 0; i < 4; i++) D.rect(g, 0.74 + i * 0.17, 0, 0.06, 0.16); }, { w: 2.8, h: 1.7, pin: [0.1, 1.2], z: 0.03, on: 'armF' }),   // a wooden rake
  thung: (P) => P.part('tool', (g, ink) => { g.save(); g.translate(0.16, -0.62); pail(g, ink); g.restore(); }, { w: 1.4, h: 1.3, pin: [0.1, 1.0], z: 0.03, on: 'armF' }),
  so: (P) => P.part('tool', (g, ink) => { g.fillStyle = ink('#37597a'); D.rect(g, 0.0, 0.72, 0.56, 0.44, 0.03); g.fillStyle = ink('#f6ecd2'); D.rect(g, 0.06, 0.78, 0.46, 0.36); g.fillStyle = ink(C.ink, 'print'); for (const y of [0.86, 0.95, 1.04]) D.rect(g, 0.12, y, 0.34, 0.03); }, { w: 1.3, h: 1.3, pin: [0.12, 1.0], z: 0.03, on: 'armB' }),   // the account book
  hoe: (P) => P.part('tool', (g, ink) => { g.fillStyle = ink('#a87d45'); fillLimb(g, -0.5, 0.95, 0.2, 1.1, 1.1, 1.3, 0.09, 0.08); g.fillStyle = ink('#6c7274'); D.poly(g, [[1.02, 1.36], [1.18, 1.34], [1.16, 0.85], [0.96, 0.9]]); }, { w: 2.6, h: 1.5, pin: [0, 1.05], z: 0.03, on: 'armF' }),
  cane: (P) => P.part('tool', (g, ink) => { g.fillStyle = ink('#6d4527'); D.rect(g, 0.1, 0, 0.09, 1.1, 0.04); D.ell(g, 0.15, 1.08, 0.12, 0.08); }, { w: 0.7, h: 1.25, pin: [0.1, 1.0], z: 0.02, on: 'armF' }),
  pole: (P) => P.part('tool', (g, ink) => { g.fillStyle = ink('#b99a52'); D.rect(g, 0.06, 0.0, 0.1, 3.4, 0.05); }, { w: 0.6, h: 3.5, pin: [0.1, 1.2], z: 0.03, on: 'armF' }),
  flute: (P) => P.part('tool', (g, ink) => { g.fillStyle = ink('#c9a24e'); fillLimb(g, 0.1, 1.72, 0.5, 1.8, 0.95, 1.9, 0.09, 0.09); }, { w: 2.1, h: 2.05, pin: [0, 1.62], z: 0.06 }),
  broom: (P) => P.part('tool', (g, ink) => { g.fillStyle = ink('#a87d45'); fillLimb(g, 0.05, 1.5, 0.3, 0.9, 0.5, 0.45, 0.09, 0.08); g.fillStyle = ink('#c9a24e'); D.poly(g, [[0.42, 0.5], [0.6, 0.46], [0.95, 0.04], [0.4, 0.0]]); }, { w: 2.1, h: 1.6, pin: [0.1, 1.2], z: 0.03, on: 'armF' }),
  rod: (P) => P.part('tool', (g, ink) => { g.fillStyle = ink('#9c7c40'); fillLimb(g, 0.45, 1.2, 1.7, 2.15, 3.2, 2.55, 0.07, 0.035); g.fillStyle = ink('#f4efe0'); D.rect(g, 3.16, 0.12, 0.06, 2.42); g.fillStyle = ink(C.red); D.ell(g, 3.19, 0.14, 0.07, 0.1); }, { w: 7, h: 2.8, pin: [0, 1.62], z: 0.11 }),   // a fishing rod, held out over the water
  bao: (P) => P.part('bao', (g, ink) => { g.fillStyle = ink('#7d6c4c'); D.ell(g, -0.72, 1.2, 0.55, 0.62); D.poly(g, [[-0.9, 1.7], [-0.55, 1.7], [-0.62, 2.0], [-0.84, 2.0]]); g.fillStyle = ink('#5c4c32', 'print'); D.rect(g, -0.92, 1.68, 0.4, 0.07); D.rect(g, -1.0, 1.0, 0.28, 0.24, 0.04); g.fillStyle = ink('#a89470', 'print'); D.rect(g, -0.6, 1.3, 0.22, 0.2, 0.03); }, { w: 2.8, h: 2.2, pin: [0, 0.9], z: -0.12, on: 'body' }),   // the big sack on his back
  dig: (P) => { tools.hoe(P); P.part('gui', (g, ink) => { g.fillStyle = ink('#b98445'); D.poly(g, [[-0.78, 1.72], [-0.3, 1.72], [-0.36, 0.95], [-0.68, 0.95]]); g.fillStyle = ink('#e3bd7c', 'print'); for (const y of [1.1, 1.3, 1.5]) D.rect(g, -0.74, y, 0.42, 0.035); g.fillStyle = ink('#6e4a2e'); D.poly(g, [[-0.66, 1.72], [-0.56, 1.98], [-0.46, 1.72]]); }, { w: 1.7, h: 2.1, pin: [0, 0.9], z: -0.1, on: 'body' }); },   // a hoe, and a basket of shoots on the back
  fan: (P) => P.part('tool', (g, ink) => { g.fillStyle = ink(C.straw); D.ell(g, 0.22, 0.86, 0.3, 0.26); g.fillStyle = ink(C.red, 'print'); D.ell(g, 0.22, 0.86, 0.12, 0.1); }, { w: 1.1, h: 1.3, pin: [0.12, 1.0], z: 0.03, on: 'armF' }),
};

// ---- animals -----------------------------------------------------------------------------------------------------------
const spiral = (g, x, y, r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 1.6, k = r * (1 - i / 48); (i ? g.lineTo : g.moveTo).call(g, x + Math.cos(a) * k, y + Math.sin(a) * k); } g.stroke(); };
const legs4 = (P, draw, o, xB, xF, pinY, dx = 0.12) => { P.part('bB', draw, { ...o, pin: [0, pinY], z: -0.07 }); P.j.bB.position.x = xB - dx; P.part('fB', draw, { ...o, pin: [0, pinY], z: -0.07 }); P.j.fB.position.x = xF - dx; };
const legs4F = (P, draw, o, xB, xF, pinY, dx = 0.12) => { P.part('bF', draw, { ...o, pin: [0, pinY], z: -0.03 }); P.j.bF.position.x = xB + dx; P.part('fF', draw, { ...o, pin: [0, pinY], z: -0.03 }); P.j.fF.position.x = xF + dx; };

export function dog(H) {
  const P = new Puppet(H, 'dog'), c = '#d99a4c', leg = (g, ink) => { g.fillStyle = ink(shade(c, -0.1)); fillLimb(g, 0, 0.72, 0.02, 0.4, 0, 0.08, 0.26, 0.16); D.ell(g, 0.05, 0.07, 0.15, 0.07); };
  legs4(P, leg, { w: 0.7, h: 0.9 }, -0.55, 0.5, 0.62); legs4F(P, leg, { w: 0.7, h: 0.9 }, -0.55, 0.5, 0.62);
  P.part('tail', (g, ink) => { g.fillStyle = ink(shade(c, -0.15)); fillLimb(g, -0.7, 0.95, -1.0, 1.1, -0.92, 1.45, 0.2, 0.14); }, { w: 2.3, h: 1.6, pin: [-0.72, 0.95], z: -0.02 });
  P.part('body', (g, ink) => { g.fillStyle = ink(c); D.ell(g, -0.05, 0.82, 0.82, 0.36); D.ell(g, 0.55, 0.92, 0.36, 0.36); g.fillStyle = ink(mix(c, C.cream, 0.6)); D.ell(g, 0.6, 0.72, 0.22, 0.2); g.fillStyle = ink(shade(c, -0.28)); D.ell(g, -0.3, 1.0, 0.34, 0.14); g.fillStyle = ink(C.red); D.poly(g, [[0.48, 1.22], [0.88, 1.06], [0.82, 0.94], [0.42, 1.08]]); }, { w: 2, h: 1.4, pin: [0, 0.7] });
  P.part('head', (g, ink) => { g.fillStyle = ink(shade(c, -0.25)); D.poly(g, [[0.5, 1.4], [0.45, 1.86], [0.78, 1.58]]); g.fillStyle = ink(c); D.ell(g, 0.78, 1.34, 0.36, 0.32); g.fillStyle = ink(mix(c, C.cream, 0.6)); D.ell(g, 1.06, 1.24, 0.24, 0.16); g.fillStyle = ink(shade(c, -0.3)); D.poly(g, [[0.66, 1.5], [0.68, 1.92], [0.94, 1.6]]); g.fillStyle = ink(C.ink); D.ell(g, 1.26, 1.29, 0.08, 0.07); g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.92, 1.42, 0.05, 0.06); }, { w: 2.8, h: 2, pin: [0.6, 1.2], z: 0.05 });
  P.kind = 'dog'; P.h = 1.9; return P;
}
export function cat(H) {
  const P = new Puppet(H, 'cat'), c = '#f1e6cc', leg = (g, ink) => { g.fillStyle = ink(shade(c, -0.1)); fillLimb(g, 0, 0.5, 0.01, 0.3, 0, 0.06, 0.2, 0.13); D.ell(g, 0.04, 0.05, 0.11, 0.05); };
  legs4(P, leg, { w: 0.5, h: 0.65 }, -0.4, 0.35, 0.45, 0.08); legs4F(P, leg, { w: 0.5, h: 0.65 }, -0.4, 0.35, 0.45, 0.08);
  P.part('tail', (g, ink) => { g.fillStyle = ink('#33291f'); fillLimb(g, -0.5, 0.65, -0.95, 0.75, -0.8, 1.25, 0.15, 0.13); }, { w: 2, h: 1.4, pin: [-0.5, 0.65], z: -0.02 });
  P.part('body', (g, ink) => { g.fillStyle = ink(c); D.ell(g, 0, 0.6, 0.58, 0.28); g.fillStyle = ink('#33291f'); D.ell(g, -0.2, 0.72, 0.28, 0.15); g.fillStyle = ink('#d98b43'); D.ell(g, 0.2, 0.68, 0.18, 0.12); }, { w: 1.3, h: 1, pin: [0, 0.5] });
  P.part('head', (g, ink) => { g.fillStyle = ink('#33291f'); D.poly(g, [[0.3, 1.0], [0.28, 1.34], [0.52, 1.14]]); D.poly(g, [[0.6, 1.14], [0.82, 1.36], [0.84, 1.0]]); g.fillStyle = ink(c); D.ell(g, 0.56, 0.94, 0.32, 0.27); g.fillStyle = ink('#d98b43'); D.ell(g, 0.42, 1.08, 0.15, 0.1); g.fillStyle = ink('#7fae4c', 'print'); D.ell(g, 0.48, 0.97, 0.055, 0.065); D.ell(g, 0.7, 0.97, 0.055, 0.065); g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.49, 0.97, 0.022, 0.055); D.ell(g, 0.71, 0.97, 0.022, 0.055); g.fillStyle = ink(C.pink, 'print'); D.ell(g, 0.6, 0.86, 0.04, 0.03); }, { w: 1.9, h: 1.45, pin: [0.4, 0.8], z: 0.05 });
  P.kind = 'cat'; P.h = 1.4; return P;
}
export function pig(H, name = 'pig', k = 1) {                       // the Dong Ho pig: yin-yang whorls and all
  const P = new Puppet(H, 'pig'), c = '#e3a191', leg = (g, ink) => { g.fillStyle = ink(shade(c, -0.14)); fillLimb(g, 0, 0.55, 0, 0.3, 0.02, 0.08, 0.32, 0.24); g.fillStyle = ink(C.ink); D.rect(g, -0.12, 0, 0.28, 0.12, 0.03); };
  legs4(P, leg, { w: 0.8, h: 0.85 }, -0.65, 0.55, 0.5); legs4F(P, leg, { w: 0.8, h: 0.85 }, -0.65, 0.55, 0.5);
  P.part('tail', (g, ink) => { g.fillStyle = ink(shade(c, -0.2)); fillLimb(g, -1.0, 0.95, -1.4, 0.85, -1.3, 1.25, 0.12, 0.1); }, { w: 3, h: 1.4, pin: [-1.0, 0.95], z: -0.02 });
  P.part('body', (g, ink) => {
    g.fillStyle = ink(c); D.ell(g, -0.05, 0.86, 1.1, 0.6); g.fillStyle = ink(C.ink); g.beginPath(); g.ellipse(-0.1, 1.2, 0.85, 0.24, 0, 0, Math.PI); g.fill();
    g.fillStyle = ink(shade(c, 0.35)); D.ell(g, 0, 0.5, 0.75, 0.2);
    for (const [x, r] of [[-0.6, 0.27], [0.35, 0.25]]) { g.fillStyle = ink(C.cream); D.ell(g, x, 0.9, r, r); g.fillStyle = ink(C.ink, 'print'); g.beginPath(); g.arc(x, 0.9, r * 0.78, Math.PI / 2, Math.PI * 1.5); g.fill(); D.ell(g, x, 0.9 + r * 0.39, r * 0.39, r * 0.39); g.fillStyle = ink(C.cream, 'print'); D.ell(g, x, 0.9 - r * 0.39, r * 0.39, r * 0.39); g.fillStyle = ink(C.red, 'print'); D.ell(g, x, 0.9 + r * 0.39, r * 0.12, r * 0.12); D.ell(g, x, 0.9 - r * 0.39, r * 0.12, r * 0.12); }
  }, { w: 2.5, h: 1.6, pin: [0, 0.7] });
  P.part('head', (g, ink) => { g.fillStyle = ink(c); D.ell(g, 1.02, 0.95, 0.5, 0.44); g.fillStyle = ink(shade(c, -0.2)); D.poly(g, [[0.7, 1.1], [0.55, 1.55], [1.02, 1.3]]); g.fillStyle = ink(shade(c, 0.2)); D.ell(g, 1.46, 0.86, 0.16, 0.22); g.fillStyle = ink(C.ink, 'print'); D.ell(g, 1.43, 0.92, 0.035, 0.06); D.ell(g, 1.52, 0.9, 0.03, 0.055); D.ell(g, 1.16, 1.1, 0.06, 0.065); g.strokeStyle = ink(C.ink, 'print'); g.lineWidth = 0.035; g.beginPath(); g.arc(1.2, 0.86, 0.22, Math.PI * 1.2, Math.PI * 1.75); g.stroke(); }, { w: 3.4, h: 1.7, pin: [0.75, 0.95], z: 0.05 });
  P.kind = 'pig'; P.h = 1.6; P.scale = k; return P;
}
export function buffalo(H) {
  const P = new Puppet(H, 'buffalo'), c = '#6b5d5a', leg = (g, ink) => { g.fillStyle = ink(shade(c, -0.2)); fillLimb(g, 0, 1.15, 0, 0.6, 0, 0.15, 0.5, 0.32); g.fillStyle = ink(C.ink); D.rect(g, -0.18, 0, 0.38, 0.18, 0.04); };
  legs4(P, leg, { w: 0.9, h: 1.45 }, -1.0, 0.95, 1.0, 0.18); legs4F(P, leg, { w: 0.9, h: 1.45 }, -1.0, 0.95, 1.0, 0.18);
  P.part('tail', (g, ink) => { g.fillStyle = ink(shade(c, -0.2)); fillLimb(g, -1.55, 1.75, -1.85, 1.3, -1.75, 0.75, 0.14, 0.12); D.ell(g, -1.75, 0.7, 0.13, 0.22); }, { w: 4.2, h: 2, pin: [-1.55, 1.75], z: -0.02 });
  P.part('body', (g, ink) => { g.fillStyle = ink(c); D.ell(g, -0.1, 1.5, 1.6, 0.74); D.ell(g, 0.95, 1.6, 0.7, 0.66); g.fillStyle = ink(shade(c, 0.16)); D.ell(g, -0.2, 1.15, 1.0, 0.3); g.strokeStyle = ink(C.ink, 'print'); for (const [x, y] of [[-1.0, 1.55], [0.85, 1.6]]) spiral(g, x, y, 0.26, 0.05, ink(shade(c, -0.45), 'print')); g.fillStyle = ink(C.red); D.rect(g, -0.55, 1.95, 1.0, 0.34, 0.1); g.fillStyle = ink(C.gold); D.rect(g, -0.5, 2.0, 0.9, 0.08); }, { w: 3.8, h: 2.45, pin: [0, 1.3] });
  P.part('head', (g, ink) => {
    g.fillStyle = ink(mix(C.cream, C.stone, 0.6)); fillLimb(g, 1.75, 2.2, 1.4, 2.75, 1.0, 2.65, 0.26, 0.06); fillLimb(g, 1.95, 2.2, 2.4, 2.8, 2.15, 3.15, 0.26, 0.06);
    g.fillStyle = ink(shade(c, -0.2)); fillLeaf(g, 1.6, 2.0, 0.75, 2.9, 0.25); g.fillStyle = ink(c); D.ell(g, 1.82, 1.88, 0.5, 0.46); D.ell(g, 2.12, 1.55, 0.34, 0.36); g.fillStyle = ink(shade(c, 0.3)); D.ell(g, 2.24, 1.42, 0.26, 0.2); g.fillStyle = ink(C.ink, 'print'); D.ell(g, 2.3, 1.46, 0.05, 0.06); D.ell(g, 1.98, 1.96, 0.07, 0.08); g.fillStyle = ink(C.cream, 'print'); D.ell(g, 2.0, 1.99, 0.025, 0.025);
  }, { w: 5.2, h: 3.3, pin: [1.4, 1.8], z: 0.05 });
  P.kind = 'buffalo'; P.h = 3; return P;
}
export function hen(H, { name = 'hen', body = '#c5703a', wing = '#8e4a2a', tail = '#5a3626', rooster = false, scale = 1 } = {}) {
  const P = new Puppet(H, name), leg = (g, ink) => { g.fillStyle = ink('#e0a040'); D.rect(g, -0.04, 0.02, 0.09, 0.36); D.poly(g, [[-0.1, 0], [0.18, 0], [0.03, 0.1]]); };
  P.part('lB', leg, { w: 0.5, h: 0.5, pin: [0, 0.34], z: -0.05 }); P.j.lB.position.x = -0.1; P.part('lF', leg, { w: 0.5, h: 0.5, pin: [0, 0.34], z: -0.03 }); P.j.lF.position.x = 0.08;
  P.part('body', (g, ink) => {
    if (rooster) { [[2.5, '#2f5d57'], [2.2, '#37597a'], [1.95, '#2b2018'], [2.8, '#b5452f']].forEach(([a, c], i) => { g.fillStyle = ink(c); fillLeaf(g, -0.35, 0.62, 0.95 - i * 0.05, a, 0.16); }); } else { g.fillStyle = ink(tail); fillLeaf(g, -0.3, 0.6, 0.55, 2.4, 0.24); fillLeaf(g, -0.3, 0.6, 0.5, 2.75, 0.22); }
    g.fillStyle = ink(body); D.ell(g, 0, 0.6, 0.48, 0.34); g.beginPath(); g.ellipse(0.28, 0.78, 0.24, 0.4, -0.45, 0, TAU); g.fill(); g.fillStyle = ink(wing); D.ell(g, -0.1, 0.62, 0.28, 0.19, 0.25); g.fillStyle = ink(C.gold, 'print'); for (const x of [-0.24, -0.1, 0.04]) D.ell(g, x, 0.58, 0.04, 0.07);
  }, { w: 2.6, h: 1.6, pin: [0, 0.5] });
  P.part('head', (g, ink) => { g.fillStyle = ink('#e8b04a'); D.poly(g, [[0.6, 1.14], [0.84, 1.06], [0.6, 1.0]]); g.fillStyle = ink(C.red); for (const [x, y, r] of rooster ? [[0.32, 1.34, 0.12], [0.45, 1.42, 0.13], [0.58, 1.34, 0.11], [0.58, 0.9, 0.1]] : [[0.4, 1.28, 0.08], [0.5, 1.3, 0.08], [0.58, 0.96, 0.06]]) D.ell(g, x, y, r, r * 1.15); g.fillStyle = ink(rooster ? '#e0932f' : mix(body, C.straw, 0.25)); D.ell(g, 0.46, 1.1, 0.21, 0.2); D.ell(g, 0.4, 0.92, 0.17, 0.2); g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.53, 1.14, 0.04, 0.045); }, { w: 1.8, h: 1.65, pin: [0.3, 0.85], z: 0.05 });
  P.kind = rooster ? 'rooster' : 'hen'; P.h = 1.4; P.scale = scale; return P;
}
export function chick(H) {
  const P = new Puppet(H, 'chick'), leg = (g, ink) => { g.fillStyle = ink('#e0803a'); D.rect(g, -0.03, 0, 0.08, 0.2); };
  P.part('lB', leg, { w: 0.3, h: 0.3, pin: [0, 0.18], z: -0.05 }); P.j.lB.position.x = -0.06; P.part('lF', leg, { w: 0.3, h: 0.3, pin: [0, 0.18], z: -0.03 }); P.j.lF.position.x = 0.06;
  P.part('body', (g, ink) => { g.fillStyle = ink('#f0c64f'); D.ell(g, 0, 0.36, 0.28, 0.22); g.fillStyle = ink('#d9a233'); D.ell(g, -0.06, 0.36, 0.14, 0.1); }, { w: 0.8, h: 0.7, pin: [0, 0.3] });
  P.part('head', (g, ink) => { g.fillStyle = ink('#e0803a'); D.poly(g, [[0.36, 0.64], [0.5, 0.59], [0.36, 0.54]]); g.fillStyle = ink('#f5d061'); D.ell(g, 0.22, 0.6, 0.18, 0.17); g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.29, 0.63, 0.03, 0.035); }, { w: 1.1, h: 0.85, pin: [0.14, 0.48], z: 0.05 });
  P.kind = 'chick'; P.h = 0.8; return P;
}
export function duck(H, { name = 'duck', body = '#f4ead2', head = '#f4ead2', wing = '#dccfae', scale = 1 } = {}) {
  const P = new Puppet(H, name);
  P.part('body', (g, ink) => { g.fillStyle = ink(shade(wing, -0.12)); D.poly(g, [[-0.5, 0.3], [-0.95, 0.62], [-0.45, 0.55]]); g.fillStyle = ink(body); D.ell(g, 0, 0.3, 0.66, 0.32); D.rect(g, -0.5, 0, 1, 0.3, 0.14); g.fillStyle = ink(wing); D.ell(g, -0.12, 0.4, 0.38, 0.18, -0.15); }, { w: 2.3, h: 0.9, pin: [0, 0.2] });
  P.part('head', (g, ink) => { g.fillStyle = ink('#e8963a'); D.ell(g, 0.82, 0.86, 0.22, 0.08); g.fillStyle = ink(head); g.beginPath(); g.ellipse(0.48, 0.6, 0.15, 0.32, -0.15, 0, TAU); g.fill(); D.ell(g, 0.56, 0.92, 0.22, 0.2); g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.64, 0.97, 0.04, 0.045); }, { w: 2.2, h: 1.2, pin: [0.42, 0.45], z: 0.05 });
  P.kind = 'duck'; P.h = 1.1; P.scale = scale; return P;
}
export function egret(H) {
  const P = new Puppet(H, 'egret'), c = '#faf6ea';
  P.part('lB', (g, ink) => { g.fillStyle = ink('#4b4438'); D.rect(g, -0.12, 0, 0.08, 0.9); D.rect(g, 0.06, 0, 0.08, 0.9); D.rect(g, -0.12, 0.7, 0.26, 0.2); }, { w: 0.6, h: 1, pin: [0, 0.85], z: -0.04 });
  P.part('body', (g, ink) => { g.fillStyle = ink(c); D.ell(g, -0.05, 1.02, 0.6, 0.28, 0.2); g.fillStyle = ink('#e2dcc8'); D.ell(g, -0.2, 1.0, 0.4, 0.16, 0.25); }, { w: 1.6, h: 1.5, pin: [0, 0.95] });
  P.part('head', (g, ink) => { g.fillStyle = ink('#e0a23c'); D.poly(g, [[0.7, 2.06], [1.12, 1.92], [0.68, 1.92]]); g.fillStyle = ink(c); fillLimb(g, 0.36, 1.1, 0.86, 1.5, 0.48, 1.95, 0.24, 0.16); D.ell(g, 0.56, 1.98, 0.21, 0.15); fillLeaf(g, 0.5, 2.0, 0.4, 2.9, 0.12); g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.64, 2.02, 0.035, 0.035); }, { w: 2.4, h: 2.2, pin: [0.35, 1.1], z: 0.04 });
  const wing = (g, ink) => { g.fillStyle = ink(c); D.poly(g, [[-0.7, 1.05], [0.35, 1.05], [0.1, 1.9], [-0.5, 2.15], [-0.9, 1.95]]); g.fillStyle = ink('#cfc7b0', 'print'); D.poly(g, [[-0.9, 1.95], [-0.5, 2.15], [-0.3, 2.1], [-0.75, 1.6]]); };
  P.part('wing', wing, { w: 2, h: 2.3, pin: [0, 1.1], z: 0.06 });
  P.kind = 'egret'; P.h = 2; return P;
}
export function frog(H) {
  const P = new Puppet(H, 'frog');
  P.part('body', (g, ink) => { g.fillStyle = ink('#4f8f3e'); D.ell(g, -0.2, 0.2, 0.3, 0.2); D.ell(g, 0.1, 0.32, 0.36, 0.26); D.ell(g, 0.28, 0.56, 0.12, 0.12); D.rect(g, -0.45, 0, 0.8, 0.14, 0.06); g.fillStyle = ink('#c9d98a'); D.ell(g, 0.2, 0.22, 0.2, 0.12); g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.31, 0.58, 0.05, 0.05); }, { w: 1.1, h: 0.75, pin: [0, 0.1] });
  P.kind = 'frog'; P.h = 0.7; return P;
}

/** An old bicycle; the rider is a person seated on it (actors.js), the wheels turn with the way covered. */
export function bike(H) {
  const P = new Puppet(H, 'bike'), wheel = (g, ink) => { g.fillStyle = ink('#2f2a28'); D.ell(g, 0, 0.6, 0.6, 0.6); g.fillStyle = ink('#d8cfb6'); D.ell(g, 0, 0.6, 0.47, 0.47); g.strokeStyle = ink('#5a5048', 'print'); g.lineWidth = 0.035; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; g.beginPath(); g.moveTo(Math.cos(a) * 0.47, 0.6 + Math.sin(a) * 0.47); g.lineTo(-Math.cos(a) * 0.47, 0.6 - Math.sin(a) * 0.47); g.stroke(); } g.fillStyle = ink('#8a3a2a', 'print'); D.ell(g, 0, 0.6, 0.1, 0.1); };
  P.part('wB', wheel, { w: 1.4, h: 1.4, pin: [0, 0.6], z: -0.04, key: 'bike' }); P.j.wB.position.x = -0.95; P.part('wF', wheel, { w: 1.4, h: 1.4, pin: [0, 0.6], z: -0.04, key: 'bike' }); P.j.wF.position.x = 0.95;
  P.part('body', (g, ink) => { g.fillStyle = ink('#37597a'); for (const [a, b, c, d] of [[-0.95, 0.6, -0.2, 0.5], [-0.95, 0.6, -0.35, 1.3], [-0.35, 1.35, -0.18, 0.5], [-0.18, 0.5, 0.68, 1.3], [-0.35, 1.25, 0.7, 1.32], [0.95, 0.6, 0.64, 1.7]]) fillLimb(g, a, b, (a + c) / 2, (b + d) / 2, c, d, 0.13, 0.13); g.fillStyle = ink(C.ink); D.ell(g, -0.38, 1.42, 0.26, 0.09); fillLimb(g, 0.64, 1.68, 0.5, 1.8, 0.36, 1.74, 0.1, 0.1); g.fillStyle = ink('#c79a56'); D.rect(g, -1.15, 1.2, 0.6, 0.12); D.poly(g, [[-1.3, 1.7], [-0.6, 1.7], [-0.7, 1.28], [-1.2, 1.28]]); fillLimb(g, -0.95, 0.6, -0.9, 1, -0.85, 1.25, 0.08, 0.08); g.fillStyle = ink('#7fae4c'); D.ell(g, -0.95, 1.72, 0.32, 0.14); }, { w: 2.8, h: 2, pin: [0, 0] });
  P.kind = 'bike'; P.h = 3; return P;
}

/** Two red eyes that glow in the dark, pinned to a puppet's head. */
let eyeM = null;
export function redEyes(P) {
  if (!eyeM) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.3, '#ff5030'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    eyeM = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: '#ff3a1a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }); }
  for (const x of [0.12, 0.25]) { const s = new THREE.Sprite(eyeM); s.scale.setScalar(0.3); s.position.set(x, 0.3, 0.1); P.j.head.add(s); }
}
/** The dancing lion of Tết: two dancers under one fringed cloth, the front one holding up the great head. */
export function lion(H) {
  const P = new Puppet(H, 'lion'), red = '#d23a22', white = '#fbf3df', leg = (g, ink) => { g.fillStyle = ink(C.gold); fillLimb(g, 0, 1.15, 0.02, 0.62, 0, 0.2, 0.42, 0.34); g.fillStyle = ink(white, 'print'); for (const y of [0.42, 0.72]) D.rect(g, -0.22, y, 0.44, 0.1); g.fillStyle = ink(C.ink); D.ell(g, 0.1, 0.1, 0.26, 0.11); };
  legs4(P, leg, { w: 1, h: 1.4 }, -1.25, 1.0, 1.0, 0.2); legs4F(P, leg, { w: 1, h: 1.4 }, -1.25, 1.0, 1.0, 0.2);
  P.part('tail', (g, ink) => { g.fillStyle = ink(red); fillLimb(g, -1.7, 1.7, -2.2, 2.1, -2.3, 2.6, 0.34, 0.2); g.fillStyle = ink(white); D.ell(g, -2.32, 2.7, 0.28, 0.32); }, { w: 5.6, h: 3.2, pin: [-1.7, 1.7], z: -0.02 });
  P.part('body', (g, ink) => {
    const n = 11; g.fillStyle = ink(white); for (let i = 0; i <= n; i++) D.ell(g, -1.9 + i * 0.32, 0.86, 0.22, 0.3); g.fillStyle = ink(red); D.poly(g, [[-2.0, 0.95], [-2.0, 1.75], [-1.5, 2.12], [-0.4, 2.0], [0.7, 2.25], [1.5, 2.2], [1.6, 0.95]]); D.ell(g, -1.45, 1.6, 0.6, 0.56);
    g.fillStyle = ink(C.gold, 'print'); for (let i = 0; i < 9; i++) for (const y of [1.3, 1.65]) D.ell(g, -1.75 + i * 0.38 + (y > 1.5 ? 0.18 : 0), y, 0.15, 0.09); D.rect(g, -2, 0.98, 3.6, 0.1); g.fillStyle = ink('#3f7d5c', 'print'); for (let i = 0; i < 8; i++) D.ell(g, -1.6 + i * 0.4, 1.98, 0.12, 0.1);
  }, { w: 4.6, h: 2.5, pin: [0, 1.3] });
  P.part('head', (g, ink) => {
    g.fillStyle = ink(white); for (let i = 0; i < 12; i++) { const a = 0.9 + i * 0.4; D.ell(g, 1.95 + Math.cos(a) * 0.92, 2.1 + Math.sin(a) * 0.84, 0.28, 0.26); }
    g.fillStyle = ink(red); D.ell(g, 1.98, 2.15, 0.92, 0.82); g.fillStyle = ink(C.gold); D.ell(g, 1.75, 2.92, 0.2, 0.3); D.ell(g, 2.62, 1.98, 0.36, 0.26); g.fillStyle = ink(white); D.ell(g, 2.3, 1.36, 0.5, 0.2); D.ell(g, 2.2, 1.16, 0.3, 0.26);
    g.fillStyle = ink('#3a1410', 'print'); D.ell(g, 2.42, 1.62, 0.44, 0.17); g.fillStyle = ink(white, 'print'); for (const x of [2.16, 2.34, 2.52, 2.7]) D.rect(g, x, 1.64, 0.1, 0.12); D.ell(g, 2.22, 2.42, 0.27, 0.25); D.ell(g, 2.64, 2.4, 0.19, 0.21); g.fillStyle = ink(C.ink, 'print'); D.ell(g, 2.3, 2.42, 0.11, 0.13); D.ell(g, 2.69, 2.4, 0.08, 0.11);
    g.fillStyle = ink('#3f7d5c', 'print'); D.poly(g, [[1.96, 2.68], [2.48, 2.78], [2.5, 2.66], [1.98, 2.6]]); g.fillStyle = ink(C.gold, 'print'); D.ell(g, 1.66, 2.1, 0.22, 0.22); g.fillStyle = ink(red, 'print'); D.ell(g, 1.66, 2.1, 0.11, 0.11);
  }, { w: 6.6, h: 3.6, pin: [1.3, 1.8], z: 0.06 });
  P.kind = 'lion'; P.h = 3.1; return P;
}
