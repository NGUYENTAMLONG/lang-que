// The townspeople: jointed flat paper puppets like the villagers (feet on y = 0, facing +x), dressed for their trades, and
// the motorbikes they ride. The joint class is a copy of the village's (../cast.js keeps its own to itself).
import * as THREE from 'three';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { C } from './art.js';

const { draw2: D, shade, mix, fillLimb, drawnPiece } = P2, cache = new Map();

export class Puppet {
  constructor(H, name) { this.H = H; this.name = name; this.node = new THREE.Group(); this.card = new THREE.Group(); this.node.add(this.card); this.j = {}; this.at = {}; }
  /** part(name, draw, { w, h, pin: [x, y], z, on: parent, key: share one print between puppets }) */
  part(name, draw, { w, h, pin = [0, 0], z = 0, on = null, key = null, res = 64 } = {}) {
    const id = key || `${this.name}/${name}`;
    if (!cache.has(id)) { const [pts, paint] = drawnPiece(draw, { w, h, res: 90, name: id }); cache.set(id, makeCard(pts, { paint, paper: this.H.paper, thickness: 0.05, edgeWidth: 0.045, pxPerUnit: res, back: false, contact: null, folds: [], seed: cache.size + 700 })); }
    const src = cache.get(id), mesh = new THREE.Mesh(src.geometry, src.material), g = new THREE.Group(), p0 = on ? this.at[on] : [0, 0];
    mesh.castShadow = mesh.receiveShadow = true; mesh.userData.card = src.userData.card; mesh.position.set(-pin[0], -pin[1], 0); g.add(mesh);
    g.position.set(pin[0] - p0[0], pin[1] - p0[1], z); (on ? this.j[on] : this.card).add(g); this.j[name] = g; this.at[name] = pin; return this;
  }
}

// ---- heads -----------------------------------------------------------------------------------------------------------------
const face = (g, ink, skin, x = 0.04, y = 2.02, r = 0.29) => {
  g.fillStyle = ink(skin); D.ell(g, x, y, r, r * 1.04); D.rect(g, x - 0.09, y - r - 0.1, 0.18, 0.2); D.ell(g, x + r, y - 0.02, 0.06, 0.06);
  g.fillStyle = ink(C.ink, 'print'); D.ell(g, x + 0.15, y + 0.04, 0.036, 0.05); g.fillStyle = ink('#e08a78', 'print'); D.ell(g, x + 0.08, y - 0.09, 0.07, 0.045);
  g.strokeStyle = ink(C.red, 'print'); g.lineWidth = 0.028; g.lineCap = 'round'; g.beginPath(); g.arc(x + 0.15, y - 0.1, 0.06, Math.PI * 1.15, Math.PI * 1.8); g.stroke();
};
const HAIR = {
  short: (g) => { D.ell(g, -0.03, 2.2, 0.31, 0.17); D.ell(g, -0.2, 2.06, 0.13, 0.2); },
  long: (g) => { D.ell(g, -0.04, 2.2, 0.32, 0.18); g.beginPath(); g.moveTo(-0.34, 2.2); g.quadraticCurveTo(-0.5, 1.8, -0.36, 1.42); g.lineTo(-0.08, 1.5); g.lineTo(-0.06, 2.2); g.fill(); },
  bob: (g) => { D.ell(g, -0.04, 2.18, 0.33, 0.2); D.rect(g, -0.37, 1.8, 0.28, 0.42, 0.1); },
  bun: (g) => { D.ell(g, -0.05, 2.2, 0.31, 0.17); D.ell(g, -0.22, 2.08, 0.12, 0.2); D.ell(g, -0.32, 2.34, 0.15, 0.15); },
  tail: (g) => { D.ell(g, -0.04, 2.2, 0.31, 0.17); D.ell(g, -0.22, 2.1, 0.12, 0.18); fillLimb(g, -0.28, 2.2, -0.62, 2.2, -0.56, 1.75, 0.16, 0.1); },
  afro: (g) => { for (const [x, y] of [[-0.25, 2.1], [-0.2, 2.32], [0.02, 2.4], [0.2, 2.3], [-0.3, 1.95]]) D.ell(g, x, y, 0.2, 0.19); },
  bald: (g) => { D.ell(g, -0.24, 2.02, 0.09, 0.16); },
};
const HATS = {
  cap: (g, ink, c) => { g.fillStyle = ink(c); D.ell(g, 0, 2.24, 0.31, 0.15); D.rect(g, 0.1, 2.14, 0.46, 0.08, 0.04); },
  police: (g, ink, c) => { g.fillStyle = ink(c); D.poly(g, [[-0.42, 2.42], [0.5, 2.42], [0.34, 2.2], [-0.28, 2.2]]); g.fillStyle = ink(C.red); D.rect(g, -0.29, 2.16, 0.62, 0.1); g.fillStyle = ink(C.ink); D.rect(g, 0.16, 2.1, 0.38, 0.08, 0.04); g.fillStyle = ink(C.gold, 'print'); D.ell(g, 0.2, 2.32, 0.06, 0.06); },
  helmet: (g, ink, c) => { g.fillStyle = ink(c); g.beginPath(); g.ellipse(0.01, 2.14, 0.36, 0.34, 0, 0, Math.PI); g.fill(); D.rect(g, -0.4, 2.08, 0.94, 0.09, 0.04); g.fillStyle = ink(shade(c, -0.2), 'print'); D.rect(g, -0.03, 2.2, 0.07, 0.26); },
  moto: (g, ink, c) => { g.fillStyle = ink(c); g.beginPath(); g.ellipse(-0.01, 2.06, 0.37, 0.4, 0, -0.15, Math.PI + 0.5); g.fill(); g.fillStyle = ink(C.cream, 'print'); D.rect(g, -0.34, 2.18, 0.68, 0.07); },
  nurse: (g, ink) => { g.fillStyle = ink('#fbf7ec'); D.poly(g, [[-0.24, 2.3], [0.2, 2.32], [0.14, 2.52], [-0.2, 2.52]]); g.fillStyle = ink(C.red, 'print'); D.rect(g, -0.06, 2.35, 0.04, 0.14); D.rect(g, -0.11, 2.4, 0.14, 0.04); },
  chef: (g, ink) => { g.fillStyle = ink('#fbf7ec'); D.rect(g, -0.26, 2.18, 0.54, 0.24); for (const x of [-0.2, 0.02, 0.22]) D.ell(g, x, 2.52, 0.2, 0.18); },
  beret: (g, ink, c) => { g.fillStyle = ink(c); D.ell(g, -0.1, 2.3, 0.38, 0.13, 0.15); D.ell(g, -0.08, 2.44, 0.04, 0.05); },
  straw: (g, ink, c) => { g.fillStyle = ink(c); D.ell(g, 0, 2.2, 0.58, 0.09); D.ell(g, -0.02, 2.32, 0.27, 0.2); g.fillStyle = ink(C.red, 'print'); D.rect(g, -0.28, 2.22, 0.53, 0.07); },
  non: (g, ink) => { g.fillStyle = ink(C.straw); D.poly(g, [[-0.68, 2.13], [0.74, 2.13], [0.03, 2.72]]); g.fillStyle = ink(shade(C.straw, -0.22), 'print'); for (const k of [0.25, 0.5, 0.75]) { const w = (1 - k) * 0.69; D.rect(g, 0.03 - w, 2.13 + k * 0.56, w * 2, 0.03); } },
  band: (g, ink, c) => { g.fillStyle = ink(c); D.rect(g, -0.3, 2.12, 0.62, 0.11, 0.05); },
  bride: (g, ink) => { g.fillStyle = ink('#fffaf0'); g.beginPath(); g.moveTo(-0.1, 2.4); g.quadraticCurveTo(-0.9, 1.8, -0.8, 0.5); g.lineTo(-0.36, 0.6); g.quadraticCurveTo(-0.4, 1.8, -0.1, 2.2); g.fill(); for (const x of [-0.14, 0, 0.12]) D.ell(g, x, 2.4, 0.08, 0.08); },
};

/**
 * folk(H, name, look): a person of the city. look: shirt, pants, skirt ('short' | 'long' | 'gown'), top ('tee', 'suit', 'coat', 'vest',
 * 'aodai', 'apron'), long (sleeves), hair, dye (its colour), hat [kind, colour], skin, shoes, bag, scarf, specs, tool, brolly (its umbrella's colour).
 */
export function folk(H, name, { shirt = C.teal, pants = '#37424e', skirt = null, top = 'tee', long = false, hair = 'short', dye = C.ink, hat = null, skin = C.skin, shoes = '#3a3230', bag = null, scarf = null, specs = false, beard = null, tool = null, brolly = C.red, scale = 1.16 } = {}) {
  const P = new Puppet(H, 'city-' + name), arm = (g, ink) => { g.fillStyle = ink(skin); fillLimb(g, 0, 1.66, 0.04, 1.3, 0.12, 0.98, 0.17, 0.13); g.fillStyle = ink(shirt); if (long || top === 'suit' || top === 'coat' || top === 'aodai') fillLimb(g, 0, 1.68, 0.03, 1.36, 0.1, 1.08, 0.26, 0.21); else fillLimb(g, 0, 1.68, 0.02, 1.52, 0.05, 1.38, 0.26, 0.27); };
  const bare = skirt === 'short' || skirt === 'gown', leg = (dark) => (g, ink) => { g.fillStyle = ink(bare ? skin : dark ? shade(pants, -0.18) : pants); fillLimb(g, 0, 1.0, 0, 0.6, 0.01, 0.12, 0.26, 0.17); g.fillStyle = ink(shoes); D.ell(g, 0.08, 0.08, 0.2, 0.09); D.rect(g, -0.1, 0, 0.36, 0.07, 0.03); };
  P.part('armB', arm, { w: 0.8, h: 1.85, pin: [0, 1.62], z: -0.12 }); P.part('legB', leg(true), { w: 0.8, h: 1.15, pin: [-0.06, 0.92], z: -0.08 }); P.part('legF', leg(false), { w: 0.8, h: 1.15, pin: [0.05, 0.92], z: -0.04 });
  P.part('body', (g, ink) => {
    if (bag) { g.fillStyle = ink(bag); D.rect(g, -0.62, 1.02, 0.42, 0.68, 0.12); g.fillStyle = ink(shade(bag, 0.25)); D.rect(g, -0.66, 1.1, 0.24, 0.28, 0.06); }
    g.fillStyle = ink(pants); D.rect(g, -0.27, 0.72, 0.54, 0.42, 0.1);
    if (skirt) { g.fillStyle = ink(skirt === 'gown' ? shirt : pants); const [lo, w] = skirt === 'short' ? [0.6, 0.4] : skirt === 'long' ? [0.2, 0.44] : [0.06, 0.78]; D.poly(g, [[-0.25, 1.2], [0.25, 1.2], [w, lo], [-w, lo]]); if (skirt === 'gown') { g.fillStyle = ink(shade(shirt, -0.08), 'print'); for (const y of [0.25, 0.5, 0.75]) D.rect(g, -0.7, y, 1.4, 0.03); } }
    g.fillStyle = ink(shirt);
    if (top === 'aodai') { D.poly(g, [[-0.24, 1.78], [0.24, 1.78], [0.3, 1.1], [0.42, 0.2], [0.06, 0.16], [0.02, 0.95], [-0.04, 0.95], [-0.1, 0.16], [-0.42, 0.2], [-0.29, 1.1]]); D.ell(g, 0, 1.72, 0.29, 0.14); g.fillStyle = ink(shade(shirt, 0.3), 'print'); for (const [x, y] of [[0.16, 1.3], [0.22, 0.8], [0.26, 0.45], [-0.2, 0.6]]) D.ell(g, x, y, 0.06, 0.06); }
    else { const lo = top === 'coat' ? 0.5 : 0.92; D.poly(g, [[-0.27, 1.78], [0.27, 1.78], [top === 'coat' ? 0.4 : 0.33, lo], [top === 'coat' ? -0.4 : -0.33, lo]]); D.ell(g, 0, 1.7, 0.32, 0.16); }
    if (top === 'suit' || top === 'coat') { g.fillStyle = ink('#fbf7ec'); D.poly(g, [[0.04, 1.82], [0.28, 1.8], [0.22, 1.28]]); g.fillStyle = ink(top === 'suit' ? C.red : C.sky); D.poly(g, [[0.13, 1.76], [0.21, 1.76], [0.22, 1.36], [0.16, 1.36]]); if (top === 'coat') { g.strokeStyle = ink('#4a5558', 'print'); g.lineWidth = 0.035; g.beginPath(); g.arc(0.06, 1.62, 0.2, Math.PI, Math.PI * 1.9); g.stroke(); g.fillStyle = ink(shade(shirt, -0.12), 'print'); D.rect(g, -0.1, 0.8, 0.24, 0.2); } }
    if (top === 'vest') { g.fillStyle = ink('#e9803a'); D.poly(g, [[-0.28, 1.8], [0.28, 1.8], [0.35, 1], [-0.35, 1]]); g.fillStyle = ink('#f5ecb0'); D.rect(g, -0.34, 1.14, 0.68, 0.1); D.rect(g, -0.31, 1.42, 0.62, 0.1); D.rect(g, 0.06, 1.02, 0.08, 0.78); }
    if (top === 'apron') { g.fillStyle = ink('#fbf7ec'); D.poly(g, [[-0.04, 1.6], [0.28, 1.6], [0.38, 0.6], [-0.2, 0.6]]); D.rect(g, 0.02, 1.5, 0.05, 0.3); g.fillStyle = ink(C.teal, 'print'); D.rect(g, 0.02, 0.9, 0.2, 0.16); }
    if (top === 'tee') { g.fillStyle = ink(mix(shirt, C.cream, 0.45), 'print'); D.rect(g, -0.34, 1.2, 0.68, 0.06); D.rect(g, -0.34, 1.32, 0.68, 0.03); }
    if (scarf) { g.fillStyle = ink(scarf); D.poly(g, [[-0.2, 1.82], [0.24, 1.82], [0.2, 1.66], [0.12, 1.36], [0.02, 1.64], [-0.18, 1.7]]); }
    if (bag) { g.fillStyle = ink(shade(bag, -0.2)); fillLimb(g, -0.18, 1.78, 0.04, 1.5, -0.16, 1.15, 0.08, 0.08); }
  }, { w: 1.9, h: 1.95, pin: [0, 0.9] });
  P.part('head', (g, ink) => { if (hair === 'long' || hair === 'bob') { g.fillStyle = ink(dye); D.rect(g, -0.34, 1.7, 0.3, 0.4, 0.1); } face(g, ink, skin); if (hair !== 'none') { g.fillStyle = ink(dye); HAIR[hair](g); } if (beard) { g.fillStyle = ink(beard); D.ell(g, 0.14, 1.8, 0.15, 0.16); } if (specs) { g.strokeStyle = ink(C.ink, 'print'); g.lineWidth = 0.035; g.beginPath(); g.arc(0.2, 2.05, 0.09, 0, 7); g.moveTo(0.11, 2.06); g.lineTo(-0.16, 2.08); g.stroke(); } if (hat) HATS[hat[0]](g, ink, hat[1] || C.red); }, { w: 2.1, h: 2.9, pin: [0, 1.76], z: 0.04 });
  P.part('armF', arm, { w: 0.8, h: 1.85, pin: [0.02, 1.62], z: 0.09 });
  tool?.(P);
  if (brolly) { P.part('brolly', (g, ink) => { g.fillStyle = ink('#5a4a3a'); D.rect(g, -0.035, 1.2, 0.07, 2.1); g.fillStyle = ink(brolly); g.beginPath(); g.ellipse(0, 2.95, 1.12, 0.72, 0, 0, Math.PI); g.fill(); g.fillStyle = ink(shade(brolly, 0.28)); g.beginPath(); g.ellipse(0, 2.95, 0.4, 0.72, 0, 0, Math.PI); g.fill(); for (const x of [-0.75, 0, 0.75]) { g.fillStyle = ink(brolly, 'print'); D.ell(g, x, 2.95, 0.36, 0.08); } D.ell(g, 0, 3.7, 0.05, 0.1); }, { w: 2.4, h: 3.9, pin: [0, 1.2], z: 0.14, key: 'brolly' + brolly }); P.j.brolly.position.set(0.2, 1.25, 0.14); P.j.brolly.visible = false; }
  P.kind = 'person'; P.h = 2.75; P.scale = scale; return P;
}

// ---- what they carry ----------------------------------------------------------------------------------------------------------
const held = (name, draw, o) => (P) => P.part('tool', draw, { z: 0.03, on: 'armF', key: 'tool-' + name, ...o });
export const gear = {
  baton: held('baton', (g, ink) => { g.fillStyle = ink(C.cream); D.rect(g, 0.06, 0.95, 0.12, 0.28, 0.03); g.fillStyle = ink(C.red); D.rect(g, 0.06, 0.3, 0.12, 0.66, 0.04); g.fillStyle = ink(C.cream, 'print'); D.rect(g, 0.06, 0.5, 0.12, 0.1); D.rect(g, 0.06, 0.72, 0.12, 0.1); }, { w: 0.6, h: 1.4, pin: [0.12, 1.02] }),
  cup: held('cup', (g, ink) => { g.fillStyle = ink(C.cream); D.poly(g, [[0.06, 1.12], [0.32, 1.12], [0.28, 0.76], [0.1, 0.76]]); g.fillStyle = ink('#5a3d2a'); D.rect(g, 0.04, 1.08, 0.3, 0.08, 0.03); g.fillStyle = ink(C.teal, 'print'); D.rect(g, 0.09, 0.86, 0.2, 0.12); }, { w: 0.8, h: 1.3, pin: [0.12, 1.0] }),
  phone: held('phone', (g, ink) => { g.fillStyle = ink('#33414a'); D.rect(g, 0.1, 0.86, 0.16, 0.34, 0.04); g.fillStyle = ink('#bfe0e8'); D.rect(g, 0.13, 0.9, 0.1, 0.25); }, { w: 0.7, h: 1.3, pin: [0.12, 1.0] }),
  briefcase: held('case', (g, ink) => { g.fillStyle = ink('#6d4527'); D.rect(g, -0.18, 0.36, 0.72, 0.48, 0.07); D.rect(g, 0.06, 0.8, 0.26, 0.12, 0.04); g.fillStyle = ink(C.gold, 'print'); D.rect(g, 0.12, 0.62, 0.12, 0.08); }, { w: 1.3, h: 1.1, pin: [0.16, 0.95] }),
  camera: held('camera', (g, ink) => { g.fillStyle = ink('#33414a'); D.rect(g, 0.04, 0.82, 0.42, 0.28, 0.05); D.rect(g, 0.14, 1.06, 0.16, 0.1); g.fillStyle = ink('#9fb6bd'); D.ell(g, 0.46, 0.96, 0.1, 0.1); }, { w: 1.2, h: 1.3, pin: [0.12, 0.98] }),
  broom: held('broom', (g, ink) => { g.fillStyle = ink('#a87d45'); fillLimb(g, 0.05, 1.6, 0.3, 0.9, 0.5, 0.45, 0.09, 0.08); g.fillStyle = ink(C.leaf); D.poly(g, [[0.42, 0.5], [0.62, 0.46], [1, 0.04], [0.38, 0]]); }, { w: 2.1, h: 1.7, pin: [0.1, 1.2] }),
  clipboard: held('board', (g, ink) => { g.fillStyle = ink('#8a5a3c'); D.rect(g, 0.02, 0.76, 0.36, 0.5, 0.04); g.fillStyle = ink(C.cream); D.rect(g, 0.06, 0.8, 0.28, 0.4); g.fillStyle = ink('#7a8a90', 'print'); for (const y of [0.88, 0.98, 1.08]) D.rect(g, 0.1, y, 0.2, 0.025); }, { w: 0.9, h: 1.35, pin: [0.12, 0.98] }),
  tray: held('tray', (g, ink) => { g.fillStyle = ink('#7a4a2c'); D.ell(g, 0.36, 0.98, 0.44, 0.07); g.fillStyle = ink(C.cream); D.rect(g, 0.14, 1, 0.17, 0.24, 0.03); D.rect(g, 0.44, 1, 0.17, 0.24, 0.03); g.fillStyle = ink('#5a3d2a', 'print'); D.rect(g, 0.14, 1.16, 0.17, 0.06); D.rect(g, 0.44, 1.16, 0.17, 0.06); }, { w: 1.8, h: 1.35, pin: [0.12, 1.0] }),
  hammer: held('hammer', (g, ink) => { g.fillStyle = ink('#a87d45'); D.rect(g, 0.08, 0.4, 0.09, 0.8, 0.03); g.fillStyle = ink('#6c7274'); D.rect(g, -0.1, 0.34, 0.46, 0.2, 0.04); }, { w: 0.9, h: 1.3, pin: [0.12, 1.02] }),
  parcel: (P) => P.part('tool', (g, ink) => { g.fillStyle = ink('#c79a56'); D.rect(g, 0.16, 0.9, 0.72, 0.6, 0.04); g.fillStyle = ink('#e6c98e'); D.rect(g, 0.46, 0.9, 0.12, 0.6); }, { w: 1.9, h: 1.6, pin: [0, 1.2], z: 0.06, key: 'tool-parcel' }),
  fan: held('fan', (g, ink) => { g.fillStyle = ink('#c9483e'); g.beginPath(); g.moveTo(0.12, 1.0); g.arc(0.12, 1.0, 0.52, 0.3, 1.5); g.closePath(); g.fill(); g.fillStyle = ink(C.gold, 'print'); g.beginPath(); g.arc(0.12, 1.0, 0.46, 0.3, 1.5); g.arc(0.12, 1.0, 0.38, 1.5, 0.3, true); g.fill(); }, { w: 1.4, h: 1.6, pin: [0.12, 1.0] }),
  scissors: held('scissors', (g, ink) => { g.fillStyle = ink('#9aa2a4'); D.poly(g, [[0.1, 1.0], [0.16, 1.0], [0.46, 1.16], [0.44, 1.2]]); D.poly(g, [[0.1, 1.04], [0.16, 1.02], [0.44, 1.02], [0.44, 1.06]]); g.fillStyle = ink(C.red); D.ell(g, 0.06, 0.98, 0.06, 0.06); D.ell(g, 0.1, 0.9, 0.06, 0.06); }, { w: 1.0, h: 1.3, pin: [0.12, 1.0] }),
  rod: held('rod', (g, ink) => { g.fillStyle = ink('#8a6a3a'); fillLimb(g, 0.1, 1.0, 1.0, 1.75, 2.1, 2.35, 0.06, 0.03); g.fillStyle = ink('#e8e0cc'); D.rect(g, 2.09, 0.05, 0.016, 2.28); g.fillStyle = ink(C.red); D.ell(g, 2.1, 0.3, 0.05, 0.08); }, { w: 4.6, h: 2.6, pin: [0.12, 1.0] }),
  mic: held('mic', (g, ink) => { g.fillStyle = ink('#33414a'); D.rect(g, 0.08, 0.84, 0.1, 0.4, 0.03); g.fillStyle = ink(C.red); D.ell(g, 0.13, 1.3, 0.12, 0.14); }, { w: 0.6, h: 1.5, pin: [0.12, 1.0] }),
  bouquet: held('flowers', (g, ink) => { g.fillStyle = ink(C.leaf); D.poly(g, [[0.04, 0.86], [0.2, 0.86], [0.36, 1.24], [-0.1, 1.24]]); [[C.red, 0, 1.3], [C.rose, 0.16, 1.4], [C.gold, 0.3, 1.28], [C.cream, 0.12, 1.22]].forEach(([c, x, y]) => { g.fillStyle = ink(c); D.ell(g, x, y, 0.12, 0.12); }); }, { w: 0.9, h: 1.6, pin: [0.12, 1.0] }),
  guitar: (P) => P.part('tool', (g, ink) => { g.fillStyle = ink('#6d4527'); fillLimb(g, 0.2, 1.3, 0.6, 1.5, 1, 1.72, 0.1, 0.09); D.rect(g, 0.95, 1.66, 0.2, 0.16, 0.03); g.fillStyle = ink('#c98443'); D.ell(g, -0.08, 1.14, 0.34, 0.28); D.ell(g, 0.2, 1.28, 0.24, 0.2); g.fillStyle = ink('#4a2a18', 'print'); D.ell(g, 0.1, 1.22, 0.1, 0.1); }, { w: 2.4, h: 1.95, pin: [0, 1.2], z: 0.06, key: 'tool-guitar' }),
  easel: (P) => { P.part('easel', (g, ink) => { g.fillStyle = ink('#8a5a3c'); fillLimb(g, 1.1, 0, 1.2, 1.2, 1.3, 2.4, 0.09, 0.07); fillLimb(g, 1.7, 0, 1.55, 1.2, 1.4, 2.4, 0.09, 0.07); D.rect(g, 1, 0.95, 0.84, 0.09); g.fillStyle = ink(C.cream); D.rect(g, 0.98, 1.02, 0.9, 1.1, 0.03); g.fillStyle = ink(C.lake); D.rect(g, 1.06, 1.1, 0.74, 0.34); g.fillStyle = ink(C.leaf); D.ell(g, 1.25, 1.62, 0.2, 0.24); g.fillStyle = ink(C.red); D.ell(g, 1.6, 1.8, 0.12, 0.12); }, { w: 4, h: 2.5, z: -0.02, key: 'tool-easel' }); gear.brush(P); },
  brush: held('brush', (g, ink) => { g.fillStyle = ink('#a87d45'); D.rect(g, 0.1, 0.9, 0.06, 0.44, 0.02); g.fillStyle = ink(C.red); D.ell(g, 0.13, 1.4, 0.07, 0.1); }, { w: 0.5, h: 1.6, pin: [0.12, 1.0] }),
  balloons: (P) => P.part('balloons', (g, ink) => { g.strokeStyle = ink('#e8dcc0'); g.lineWidth = 0.035; for (const x of [-0.45, 0, 0.45]) { g.beginPath(); g.moveTo(0.2, 1.1); g.lineTo(0.3 + x, 3.3); g.stroke(); } [[C.red, -0.2, 3.55], [C.gold, 0.32, 3.85], [C.teal, 0.82, 3.5]].forEach(([c, x, y]) => { g.fillStyle = ink(c); D.ell(g, x, y, 0.33, 0.4); g.fillStyle = ink(shade(c, 0.35), 'print'); D.ell(g, x + 0.1, y + 0.14, 0.07, 0.1); }); }, { w: 2.4, h: 4.4, pin: [0.2, 1.1], z: -0.1, key: 'tool-balloons' }),
  pole: (P) => { P.part('pole', (g, ink) => { g.fillStyle = ink('#b88a48'); g.beginPath(); g.moveTo(-1.45, 1.78); g.quadraticCurveTo(0, 2.04, 1.45, 1.78); g.lineTo(1.45, 1.68); g.quadraticCurveTo(0, 1.9, -1.45, 1.68); g.fill(); }, { w: 3.1, h: 2.1, pin: [0, 1.8], z: 0.13, key: 'tool-pole' });
    const basket = (fill) => (g, ink) => { g.fillStyle = ink('#c79a56'); D.poly(g, [[-0.04, 1.72], [0.04, 1.72], [0.4, 0.76], [-0.4, 0.76]]); g.fillStyle = ink(fill); D.ell(g, -0.16, 0.82, 0.22, 0.18); D.ell(g, 0.14, 0.82, 0.24, 0.2); g.fillStyle = ink('#a5743a'); D.poly(g, [[-0.46, 0.8], [0.46, 0.8], [0.32, 0.36], [-0.32, 0.36]]); }; for (const [n, c, x] of [['baskL', C.rose, -1.38], ['baskR', C.gold, 1.38]]) { P.part(n, basket(c), { w: 1, h: 1.8, pin: [0, 1.7], z: 0.02, on: 'pole', key: 'tool-' + n }); P.j[n].position.x = x; } },
};

// ---- two wheels -----------------------------------------------------------------------------------------------------------------
const wheel = (r) => (g, ink) => { g.fillStyle = ink('#2f2a28'); D.ell(g, 0, r, r, r); g.fillStyle = ink('#b9bcb6'); D.ell(g, 0, r, r * 0.55, r * 0.55); g.fillStyle = ink('#6a6f70', 'print'); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; D.poly(g, [[Math.cos(a) * r * 0.5, r + Math.sin(a) * r * 0.5], [Math.cos(a + 0.35) * r * 0.5, r + Math.sin(a + 0.35) * r * 0.5], [-Math.cos(a) * r * 0.5, r - Math.sin(a) * r * 0.5], [-Math.cos(a + 0.35) * r * 0.5, r - Math.sin(a + 0.35) * r * 0.5]]); } };
/** A motorbike and whoever rides it, one card on two turning wheels. load: 'box' (a courier), 'pair', 'flowers', 'child', 'cyclo' (a passenger in a cab out front: with bike); bike: true: a bicycle. */
export function moto(H, name, { body = C.red, shirt = C.navy, pants = '#37424e', helmet = C.gold, load = null, bike = false, skin = C.skin, long = false } = {}) {
  const P = new Puppet(H, 'moto-' + name), r = bike ? 0.52 : 0.42, x = bike ? 0.9 : 0.95;
  for (const [n, s] of [['wB', -1], ['wF', 1]]) { P.part(n, wheel(r), { w: r * 2.1, h: r * 2.1, pin: [0, r], z: -0.05, key: 'wheel' + r }); P.j[n].position.x = s * x; }
  const person = (g, ink, o, c, hel, small = 1) => { const q = (a, b) => [o + a * small, 0.95 + b * small]; const L = (a, b, e, f, h, i, w0, w1) => fillLimb(g, ...q(a, b), ...q(e, f), ...q(h, i), w0 * small, w1 * small);
    g.fillStyle = ink(pants); L(-0.1, 0.2, 0.36, 0.3, 0.42, -0.42, 0.34, 0.2); g.fillStyle = ink('#3a3230'); D.ell(g, ...q(0.5, -0.46), 0.2 * small, 0.09 * small); g.fillStyle = ink(c); g.beginPath(); g.moveTo(...q(-0.3, 0.1)); g.lineTo(...q(0.12, 0.1)); g.lineTo(...q(0.3, 0.95)); g.lineTo(...q(-0.14, 1)); g.fill(); D.ell(g, ...q(0.06, 0.9), 0.24 * small, 0.17 * small);
    g.fillStyle = ink(skin); L(0.12, 0.85, 0.4, 0.5, 0.78, 0.52, 0.16, 0.12); g.fillStyle = ink(c); L(0.12, 0.88, 0.26, 0.66, 0.4, 0.58, 0.22, long ? 0.2 : 0.18); g.fillStyle = ink(skin); D.ell(g, ...q(0.16, 1.24), 0.25 * small, 0.26 * small); g.fillStyle = ink(C.ink, 'print'); D.ell(g, ...q(0.3, 1.26), 0.034 * small, 0.045 * small); if (long) { g.fillStyle = ink(C.ink); L(-0.04, 1.3, -0.3, 1.1, -0.26, 0.7, 0.2, 0.1); } g.fillStyle = ink(hel); g.beginPath(); g.ellipse(...q(0.1, 1.3), 0.33 * small, 0.3 * small, 0, -0.1, Math.PI + 0.35); g.fill(); g.fillStyle = ink(C.cream, 'print'); D.rect(g, ...q(-0.2, 1.36), 0.6 * small, 0.05); };
  P.part('body', (g, ink) => {
    if (load === 'pair') person(g, ink, -0.62, C.rose, C.teal, 0.95);
    if (load === 'box') { g.fillStyle = ink(C.teal); D.rect(g, -1.5, 1.1, 0.95, 0.95, 0.06); g.fillStyle = ink(C.cream, 'print'); D.rect(g, -1.4, 1.5, 0.75, 0.16); }
    if (load === 'flowers') { for (const [c, dx, dy] of [[C.red, 0, 0], [C.gold, 0.3, 0.16], [C.rose, 0.6, 0.02], [C.cream, 0.15, 0.34], [C.red, 0.46, 0.4], [C.lilac, 0.28, 0.6], [C.rose, 0, 0.26]]) { g.fillStyle = ink(c); D.ell(g, -1.4 + dx, 1.45 + dy, 0.25, 0.23); } g.fillStyle = ink('#b98445'); D.poly(g, [[-1.65, 1.4], [-0.6, 1.4], [-0.75, 1], [-1.5, 1]]); }
    if (load === 'cyclo') { g.fillStyle = ink(body); g.beginPath(); g.ellipse(1.0, 1.05, 0.62, 0.95, 0, -0.1, Math.PI * 0.62); g.fill(); D.rect(g, 0.35, 0.55, 1.1, 0.55, 0.12); person(g, ink, 0.62, '#f3efe2', C.straw, 0.9); g.fillStyle = ink(shade(body, -0.25)); D.rect(g, 0.3, 0.5, 1.2, 0.14, 0.05); }
    person(g, ink, load === 'cyclo' ? -0.6 : -0.1, shirt, helmet);
    if (load === 'child') person(g, ink, 0.28, C.gold, C.red, 0.62);
    if (bike) { g.fillStyle = ink(body); for (const [a, b, c, d] of [[-0.9, 0.52, -0.1, 0.5], [-0.9, 0.52, -0.3, 1.02], [-0.3, 1.05, -0.1, 0.5], [-0.1, 0.5, 0.62, 1.1], [-0.3, 1, 0.64, 1.12], [0.9, 0.52, 0.6, 1.5]]) fillLimb(g, a, b, (a + c) / 2, (b + d) / 2, c, d, 0.11, 0.11); g.fillStyle = ink(C.ink); fillLimb(g, 0.6, 1.5, 0.5, 1.58, 0.36, 1.52, 0.09, 0.09); return; }
    g.fillStyle = ink(shade(body, -0.3)); D.rect(g, -0.7, 0.36, 1.2, 0.34, 0.1); g.fillStyle = ink('#9aa0a0'); fillLimb(g, -0.2, 0.42, -0.8, 0.36, -1.3, 0.44, 0.1, 0.13); g.fillStyle = ink('#33302e'); D.rect(g, -1, 0.94, 1.02, 0.2, 0.1);
    g.fillStyle = ink(body); D.poly(g, [[-1.32, 0.98], [-0.5, 0.98], [0.02, 0.6], [0.5, 0.55], [0.72, 1.42], [0.96, 1.4], [0.92, 0.5], [0.2, 0.38], [-0.5, 0.5], [-1, 0.72]]); D.ell(g, 0.94, 0.86, 0.4, 0.12); g.fillStyle = ink('#33302e'); fillLimb(g, 0.8, 1.46, 0.72, 1.6, 0.56, 1.52, 0.1, 0.09); g.fillStyle = ink('#f7e6a8'); D.ell(g, 1.02, 1.28, 0.12, 0.14); g.fillStyle = ink(C.red); D.rect(g, -1.4, 0.86, 0.14, 0.14, 0.03); g.fillStyle = ink(shade(body, 0.35), 'print'); D.rect(g, -0.9, 0.82, 0.6, 0.05);
  }, { w: 3.6, h: 2.75, z: 0, res: 56 });
  P.part('coat', (g, ink) => { g.fillStyle = ink(load === 'pair' ? C.sky : shade(helmet, 0.1)); g.beginPath(); g.moveTo(0.16, 2); g.quadraticCurveTo(0.8, 1.7, 1.05, 1.5); g.lineTo(1, 1.25); g.quadraticCurveTo(0.5, 1.1, 0.4, 0.75); g.lineTo(-1.3, 0.8); g.quadraticCurveTo(-0.9, 1.7, -0.12, 2.02); g.fill(); g.fillStyle = ink('#ffffff', 'print'); g.globalAlpha = 0.3; D.poly(g, [[-0.1, 1.9], [0.1, 1.9], [-0.5, 0.85], [-0.9, 0.85]]); }, { w: 2.8, h: 2.2, z: 0.07, key: 'coat' + (load === 'pair') + helmet, res: 48 }); P.j.coat.visible = false;
  P.kind = bike ? 'bike' : 'moto'; P.h = 2.7; P.scale = 1.1; return P;
}

