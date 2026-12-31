// Everything on wheels: cars folded from card, motorbikes, the bus round the lake, the train overhead, and the signals they
// obey. Traffic keeps right, stops at red, gives way to anybody on the tarmac, and hoots when it is touched.
import * as THREE from 'three';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { C, signalPole } from './art.js';
import { moto } from './cast.js';
import { EW, NS, ROAD, RAIL, onRoad, PIT, pitDepth, inPit } from './map.js';

const { draw2: D, shade, rgba } = P2, LANE = 1.6, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), ease = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

// ---- cars: the outline of one side (rear to front over the roof), which of its slopes are glass, and its windows ------------------
const KINDS = {
  sedan: { W: 2, top: [[-2.5, 0.38], [-2.55, 1.1], [-2.1, 1.28], [-1.5, 2.05], [0.35, 2.05], [1.15, 1.3], [2.3, 1.12], [2.55, 0.9], [2.55, 0.38]], glass: [2, 4], win: [[[-1.75, 1.32], [-1.35, 1.92], [-0.6, 1.92], [-0.6, 1.32]], [[-0.45, 1.32], [-0.45, 1.92], [0.28, 1.92], [0.92, 1.32]]], wheels: [-1.55, 1.55], r: 0.46 },
  hatch: { W: 1.95, top: [[-2, 0.38], [-2.05, 1.3], [-1.75, 2.1], [0.4, 2.1], [1.15, 1.35], [2, 1.15], [2.15, 0.9], [2.15, 0.38]], glass: [1, 3], win: [[[-1.65, 1.4], [-1.5, 1.95], [-0.55, 1.95], [-0.55, 1.4]], [[-0.4, 1.4], [-0.4, 1.95], [0.32, 1.95], [0.92, 1.4]]], wheels: [-1.25, 1.3], r: 0.45 },
  van: { W: 2.15, top: [[-3, 0.4], [-3, 2.9], [1.2, 2.9], [2.2, 1.65], [2.95, 1.45], [3.05, 0.9], [3.05, 0.4]], glass: [2], win: [[[0.25, 1.65], [0.25, 2.6], [1.12, 2.6], [1.85, 1.65]], [[-2.4, 1.85], [-2.4, 2.6], [-1.3, 2.6], [-1.3, 1.85]]], wheels: [-1.9, 1.9], r: 0.5 },
  bus: { W: 2.3, top: [[-4.6, 0.45], [-4.6, 3.5], [4.3, 3.5], [4.6, 2.9], [4.65, 1.2], [4.65, 0.45]], glass: [3], win: [-4.1, -2.75, -1.4, -0.05, 1.3, 2.65].map((x) => [[x, 1.75], [x, 2.95], [x + 1.15, 2.95], [x + 1.15, 1.75]]), wheels: [-2.9, 2.9], r: 0.55 },
  truck: { W: 2.2, top: [[-3.4, 0.55], [-3.4, 3.2], [1.1, 3.2], [1.12, 2.5], [2.3, 2.5], [2.95, 1.5], [3.05, 0.5]], glass: [4], win: [[[1.6, 1.5], [1.6, 2.3], [2.2, 2.3], [2.7, 1.5]]], wheels: [-2.2, 2], r: 0.55 },
  buggy: { W: 1.5, top: [[-1.9, 0.35], [-1.9, 1.05], [-1.7, 1.15], [-1.6, 2.25], [1.2, 2.25], [1.5, 1.15], [1.95, 1.0], [1.95, 0.35]], glass: [4], win: [[[-1.4, 1.2], [-1.4, 2.05], [-0.15, 2.05], [-0.15, 1.2]], [[0.05, 1.2], [0.05, 2.05], [1.05, 2.05], [1.3, 1.2]]], wheels: [-1.2, 1.25], r: 0.36 },
};
KINDS.fire = { ...KINDS.truck }; KINDS.trash = { ...KINDS.truck };   // a truck's shape without the greengrocer's load painted on
const sidePrint = (K, c, trim) => (P) => {
  const { box } = P, night = (g) => { for (const w of K.win) D.poly(g, w); }; P.gradient(shade(c, 0.12), shade(c, -0.1), 0.5); P.felt(0.6);
  if (K === KINDS.truck) P.layer((g) => D.rect(g, -3.3, 0.7, 4.3, 2.42, 0.05), C.cream, { lip: 0.9 });
  if (trim) P.layer((g) => g.fillRect(box.x0 - 1, 1.05, box.w + 2, K === KINDS.bus ? 0.5 : 0.22), trim, { lip: 0.6 });
  P.layer(night, C.glassDark, { lip: 0.4 }); P.draw((g) => { g.fillStyle = rgba('#e8f6f8', 0.5); for (const w of K.win) { const [a, b, q] = w; D.poly(g, [a, b, [(b[0] + q[0]) / 2, b[1]], [a[0] + (q[0] - a[0]) * 0.2, a[1]]]); } }); P.glow((g) => { g.fillStyle = K === KINDS.bus ? '#f0b870' : '#6a4a28'; night(g); });
  P.draw((g) => { g.fillStyle = rgba('#20242a', 0.82); for (const x of K.wheels) D.ell(g, x, K.r, K.r * 1.22, K.r * 1.22); g.fillStyle = rgba(shade(c, -0.45), 0.7); if (K.win.length === 2) { g.fillRect(-0.55, 0.5, 0.04, 1.4); g.fillRect(-0.4, 1.12, 0.3, 0.06); } g.fillStyle = '#fbe9b4'; D.ell(g, box.x1 - 0.22, 0.95, 0.2, 0.13); g.fillStyle = C.red; D.rect(g, box.x0 + 0.03, 0.9, 0.2, 0.22); });
  if (K === KINDS.truck) P.draw((g) => { g.fillStyle = C.leaf; D.ell(g, -1.7, 1.95, 0.55, 0.42); D.ell(g, -0.9, 2.1, 0.45, 0.4); g.fillStyle = C.coral; D.ell(g, -1.2, 1.55, 0.4, 0.34); });
  if (trim === '#c9483e') P.draw((g) => { g.fillStyle = trim; D.rect(g, -0.75, 1.7, 0.26, 0.9); D.rect(g, -1.07, 2.02, 0.9, 0.26); });
};

// ---- the ways through town ---------------------------------------------------------------------------------------------------------
/** A way along right-angled corners [[x, z], ...], rounded; it knows where it must stop for a signal. */
function way(pts, loop = false) {
  const p = [], R = 2.6, n = pts.length, push = (x, z) => { const l = p[p.length - 1]; if (!l) return p.push([x, z]); const d = Math.hypot(x - l[0], z - l[1]), k = Math.max(1, Math.round(d / 0.25)); for (let i = 1; i <= k; i++) p.push([l[0] + (x - l[0]) * i / k, l[1] + (z - l[1]) * i / k]); };
  const toward = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l]; };
  for (let i = 0; i < n; i++) { if (!loop && (i === 0 || i === n - 1)) { push(...pts[i]); continue; } const c = pts[i], a = toward(c, pts[(i + n - 1) % n], R), b = toward(c, pts[(i + 1) % n], R); push(...a); for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; push(u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]); } }
  if (loop) push(...p[0]);
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const len = s[s.length - 1], stops = [], inside = ([x, z]) => EW.some((c) => Math.abs(z - c) < ROAD) && NS.some((c) => Math.abs(x - c) < ROAD);
  const at = (u) => { u = clamp(u, 0, len - 1e-3); let a = 0, b = s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; s[m] <= u ? a = m : b = m; } const t = (u - s[a]) / (s[b] - s[a] || 1), dx = p[b][0] - p[a][0], dz = p[b][1] - p[a][1], l = Math.hypot(dx, dz) || 1; return [p[a][0] + dx * t, p[a][1] + dz * t, dx / l, dz / l]; };
  for (let i = 1; i < p.length; i++) if (inside(p[i]) && !inside(p[i - 1])) { const u = s[i] - 2.9; stops.push({ s: (u + len) % len, axis: Math.abs(at(u)[2]) > 0.7 ? 'ew' : 'ns' }); }
  return { at, len, stops, loop };
}
const east = (c) => c + LANE, west = (c) => c - LANE, south = (c) => c - LANE, north = (c) => c + LANE, [ZA, ZB] = EW, [XA, XB] = NS, X1 = 64, Z0 = -58, Z1 = 54;
const WAYS = {
  e1: way([[-X1, east(ZA)], [X1, east(ZA)]]), w1: way([[X1, west(ZA)], [-X1, west(ZA)]]), e2: way([[-X1, east(ZB)], [X1, east(ZB)]]), w2: way([[X1, west(ZB)], [-X1, west(ZB)]]),
  s1: way([[south(XB), Z0], [south(XB), Z1]]), n1: way([[north(XB), Z1], [north(XB), Z0]]), s2: way([[south(XA), Z0], [south(XA), Z1]]), n2: way([[north(XA), Z1], [north(XA), Z0]]),
  lake: way([[north(XA), east(ZB)], [south(XB), east(ZB)], [south(XB), west(ZA)], [north(XA), west(ZA)]], true),
  t1: way([[-X1, east(ZA)], [south(XA), east(ZA)], [south(XA), Z1]]), t2: way([[X1, west(ZB)], [north(XB), west(ZB)], [north(XB), Z0]]), t3: way([[north(XB), Z1], [north(XB), east(ZA)], [X1, east(ZA)]]),
};

export function buildTraffic(H, V, env) {
  // ---- signals: both avenues together, then both streets -------------------------------------------------------------------------------
  const CYCLE = 25, light = { t: 3 }, when = (t, a, b) => t >= a && t < b;
  const state = (axis) => { const t = axis === 'ew' ? light.t : (light.t + CYCLE / 2) % CYCLE; return when(t, 0, 9) ? 'g' : when(t, 9, 10.6) ? 'y' : 'r'; };
  /** May one start to walk over this zebra now, needing `need` seconds? */
  const mayCross = (q, need = 3) => { if (!q.lit) return true; const t = q.over === 'ns' ? light.t : (light.t + CYCLE / 2) % CYCLE; return when(t, 0, 10.6 - need + 1); };
  const bulbs = { ew: {}, ns: {} }, pole = signalPole(), poleMat = H.printed(...pole), disc = new THREE.CircleGeometry(0.22, 14), COL = { r: '#ff4a32', y: '#ffc23c', g: '#52e08a' };
  for (const a of ['ew', 'ns']) for (const k of 'ryg') bulbs[a][k] = new THREE.MeshBasicMaterial({ color: COL[k] });
  V.signals = []; for (const z of EW) for (const x of NS) for (const [a, dx, dz] of [['ew', -7, 4.3], ['ns', 4.3, 7]]) { const h = H.popup(...pole, { materials: poleMat, x: x + dx, z: z + dz }); 'ryg'.split('').forEach((k, i) => { const m = new THREE.Mesh(disc, bulbs[a][k]); m.position.set(0, 4.55 - i * 0.58, 0.07); h.pivot.add(m); }); V.signals.push({ h, x: x + dx, z: z + dz, axis: a }); V.obstacles.push([x + dx, z + dz, 0.3, false]); }

  // ---- the fleet -----------------------------------------------------------------------------------------------------------------------------
  const fleet = [], prints = new Map(), skinMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: H.paper.map }), lampMat = new THREE.MeshBasicMaterial({ vertexColors: true }), _c = new THREE.Color();
  const tint = (geo, col) => { const n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) _c.set(typeof col === 'function' ? col(i) : col).toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
  const soup = (quads) => { const p = [], uv = []; for (const [a, b, c, d] of quads) { p.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
  function shell(kind, c, trim) {
    const id = kind + c + trim, K = KINDS[kind], w = K.W / 2, n = K.top.length; if (prints.has(id)) return prints.get(id);
    const side = makeCard([...K.top].reverse(), { paint: sidePrint(K, c, trim), paper: H.paper, thickness: 0.07, edgeWidth: 0.06, pxPerUnit: 48, back: false, contact: null, folds: [], seed: prints.size * 3 + 41 }), quads = [], cols = [];
    for (let i = 0; i < n - 1; i++) { const [a, b] = K.top[i], [e, f] = K.top[i + 1]; quads.push([[a, b, w], [e, f, w], [e, f, -w], [a, b, -w]]); cols.push(K.glass.includes(i) ? C.glassDark : shade(kind === 'truck' && i < 3 ? C.cream : c, i === 0 ? -0.12 : 0.05)); }
    const skin = tint(soup(quads), (i) => cols[Math.floor(i / 6)]), x1 = K.top[n - 1][0] + 0.02, x0 = K.top[0][0] - 0.03, q = (x, z, s) => [[x, 0.75, z + 0.22 * s], [x, 0.75, z - 0.22 * s], [x, 1.02, z - 0.22 * s], [x, 1.02, z + 0.22 * s]];
    const lamps = tint(soup([q(x1, w - 0.35, 1), q(x1, 0.35 - w, 1), q(x0, w - 0.35, -1), q(x0, 0.35 - w, -1)]), (i) => (i < 12 ? '#fff0bc' : '#ff3a24')); const s = { side, skin, lamps }; prints.set(id, s); return s;
  }
  function enlist(node, o) { const h = H.popup(null, null, { x: 0, z: 0, node, height: o.tall, self: true, order: 4 + Math.random() * 4 }); h.fixed = true; const v = { h, pos: h.group.position, v: 0, vmax: 6.4, idle: 0, hoot: 0, ph: 0, gone: false, says: ['Bíp bíp!'], side: 0, id: fleet.length, ...o }; fleet.push(v); return v; }
  /** car('sedan', colour, way, where along it 0..1, { name, says, trim, top }) */
  function car(kind, c, w, u, { name = 'Ô tô', says = ['Bíp bíp!', 'Pin pin!'], trim = null, top = null, vmax = 6.2 } = {}) {
    const K = KINDS[kind], S = shell(kind, c, trim), g = new THREE.Group(), body = new THREE.Group(), mk = (geo, mat, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.z = z; m.castShadow = m.receiveShadow = true; body.add(m); return m; };
    mk(S.side.geometry, S.side.material, K.W / 2).userData = S.side.userData; mk(S.side.geometry, S.side.material, -K.W / 2).scale.z = -1; mk(S.skin, skinMat); mk(S.lamps, lampMat).castShadow = false;
    if (top) body.add(top); g.add(body); g.userData.follow = (p) => { body.scale.y = Math.max(0.02, p); };
    return enlist(g, { kind, body, way: WAYS[w], s: u * WAYS[w].len, len: K.top[K.top.length - 1][0] - K.top[0][0], w: K.W, tall: 2, K, name, says, vmax, side: -0.25, box: true });
  }
  const plate = (w, h, d, c, x, y) => { const m = new THREE.Mesh(tint(new THREE.BoxGeometry(w, h, d), c), skinMat); m.position.set(x, y, 0); return m; };
  const taxi = () => plate(0.5, 0.3, 0.9, '#fff3c0', -0.5, 2.2), siren = (x = 0.6, y = 3.02, more = null) => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.8), new THREE.MeshBasicMaterial({ color: '#ff4030' })), b = new THREE.Mesh(a.geometry, new THREE.MeshBasicMaterial({ color: '#4f8cff' })); a.position.set(x, y, 0.45); b.position.set(x, y, -0.45); g.add(a, b); if (more) g.add(more); g.userData.lamps = [a, b]; return g; };
  const bus = car('bus', C.teal, 'lake', 0.35, { name: 'Xe buýt số 9', says: ['Bến tiếp theo: Hồ Gươm Nhỏ!', 'Bíííp! Xin nhường đường!'], trim: C.gold, vmax: 5 });
  let haltS = 0; for (let s = 0; s < WAYS.lake.len; s += 0.25) { const [x, z] = WAYS.lake.at(s); if (Math.abs(z - west(ZA)) < 0.1 && Math.abs(x - 8) < 0.2) haltS = s; } bus.halt = haltS;
  car('sedan', '#e3b02f', 'lake', 0.1, { name: 'Taxi', says: ['Taxi đây! Đi đâu em?', 'Bíp bíp!'], top: taxi() }); car('sedan', '#e3b02f', 'w1', 0.55, { name: 'Taxi', says: ['Xin mời lên xe!', 'Bíp!'], top: taxi() });
  const amb = car('van', '#f6f1e4', 'e2', 0.2, { name: 'Xe cứu thương', says: ['Í o í o í o!', 'Nhường đường cứu người!'], trim: '#c9483e', top: siren(), vmax: 8.5 });
  // on call: out only when the rescue sends them (rescue.js), in from the edge of town and out at the other end
  const ladder = plate(3.8, 0.16, 0.7, '#d8dcd4', -1.1, 3.3), fire = car('fire', '#d0402e', 'e1', 0, { name: 'Xe cứu hỏa', says: ['Cứu hỏa đây! Tránh ra nào!', 'Lửa ở đâu? Có chúng tôi!'], trim: '#f3e7c4', top: siren(1.7, 2.66, ladder), vmax: 9 }), aid = car('van', '#f6f1e4', 'e2', 0, { name: 'Xe cấp cứu 115', says: ['Có ai bị thương không?', 'Bác sĩ tới rồi đây!'], trim: '#c9483e', top: siren(), vmax: 9 });
  for (const v of [fire, aid]) Object.assign(v, { reserve: true, gone: true }); amb.alert = true;
  const trash = car('trash', '#4f8a5a', 'e1', 0, { name: 'Xe rác', says: ['Rác ơi, lên xe nào!', 'Phố sạch cho ngày mai!'], trim: '#f3e7c4', vmax: 4.4 }); Object.assign(trash, { night: true, gone: true });   // only out after dark
  car('buggy', '#f3f0e4', 'lake', 0.75, { name: 'Xe điện quanh hồ', says: ['Một vòng hồ năm phút thôi!', 'Ngồi vững nhé quý khách!'], trim: C.teal, vmax: 3.6 }).w = 2.2;   // counted wide so bikes queue behind it instead of squeezing past on the lake's bends
  car('sedan', '#b8412f', 'e1', 0.15); car('hatch', '#6f9fb0', 'e1', 0.62, { name: 'Ô tô con' }); car('hatch', '#e9dfc6', 'w1', 0.12, { name: 'Ô tô con' }); car('sedan', '#37597a', 'w2', 0.4); car('truck', '#4f8a6a', 'w2', 0.8, { name: 'Xe tải rau quả', says: ['Rau quả về chợ đây!', 'Pin pin!'], vmax: 5 }); car('hatch', '#d98a4a', 's1', 0.3, { name: 'Ô tô con' }); car('sedan', '#8b6a9a', 'n1', 0.65); car('sedan', '#5a6a70', 's2', 0.7); car('hatch', '#c25a7a', 'n2', 0.3, { name: 'Ô tô con' }); car('van', '#d9c69a', 't1', 0.1, { name: 'Xe giao hàng', says: ['Giao hàng tận nơi!', 'Bíp bíp!'] }); car('sedan', '#7aa06a', 't2', 0.3);
  /** Two wheels: a flat card that keeps to its road but never turns its edge to the viewer. */
  function ride(P, w, u, o = {}) { const g = P.node; g.scale.setScalar(P.scale); const v = enlist(g, { kind: P.kind, P, way: WAYS[w], s: u * WAYS[w].len, len: 3.1, w: 0.8, tall: 2.7, name: 'Xe máy', says: ['Píp píp!', 'Cho qua chút nào!'], vmax: 6.6 + Math.random() * 1.6, side: 1.2, face: 1, flip: 1, ...o }); g.userData.follow = (p) => { P.card.rotation.x = -(1 - clamp(p, 0, 1)) * 1.55; }; return v; }
  const M = (n, o) => moto(H, n, o);
  ride(M('ship', { body: C.teal, shirt: C.teal, helmet: C.teal, load: 'box' }), 'e1', 0.3, { name: 'Anh giao hàng', says: ['Đơn của chị đây ạ!', 'Năm phút có mặt!'], vmax: 8.2 }); ride(M('ship2', { body: '#33414a', shirt: C.coral, helmet: C.coral, load: 'box' }), 's1', 0.8, { name: 'Chị giao cơm', says: ['Cơm trưa tới rồi!', 'Trà sữa ít đá đây!'], vmax: 7.8 });
  ride(M('hoa', { body: '#c9b98a', shirt: '#8c5b3f', helmet: C.straw, load: 'flowers', long: true }), 'lake', 0.62, { name: 'Cô chở hoa', says: ['Hoa Tây Tựu đây!', 'Cúc họa mi đầu mùa!'], vmax: 4.8 }); ride(M('doi', { body: C.red, shirt: C.navy, helmet: C.mustard, load: 'pair' }), 'w1', 0.8, { name: 'Đôi bạn trẻ', says: ['Ôm chắc vào nhé!', 'Đi ăn kem thôi!'] }); ride(M('con', { body: '#7a5a9a', shirt: C.rose, helmet: C.lilac, load: 'child', long: true }), 'n2', 0.55, { name: 'Mẹ đón con', says: ['Hôm nay được điểm mười!', 'Về nhà thôi con!'], vmax: 5.4 });
  ride(M('a', { body: C.navy, shirt: '#e8e0cc', helmet: C.red }), 'e2', 0.5); ride(M('b', { body: '#b98a4a', shirt: C.leaf, helmet: C.cream }), 'w2', 0.15); ride(M('c', { body: C.red, shirt: '#5a6a70', helmet: C.navy, long: true }), 'n1', 0.35); ride(M('a', { body: C.navy, shirt: '#e8e0cc', helmet: C.red }), 's2', 0.25); ride(M('b', { body: '#b98a4a', shirt: C.leaf, helmet: C.cream }), 'lake', 0.85); ride(M('c', { body: C.red, shirt: '#5a6a70', helmet: C.navy, long: true }), 't3', 0.2); ride(M('a', { body: C.navy, shirt: '#e8e0cc', helmet: C.red }), 'w1', 0.35); ride(M('doi', { body: C.red, shirt: C.navy, helmet: C.mustard, load: 'pair' }), 'e1', 0.85, { name: 'Đôi bạn trẻ', says: ['Kịp giờ xem phim không?'] }); ride(M('b', { body: '#b98a4a', shirt: C.leaf, helmet: C.cream }), 't2', 0.7);
  ride(M('xichlo', { body: '#2f5a4a', shirt: '#5a6a3a', helmet: C.straw, load: 'cyclo', bike: true }), 'lake', 0.48, { name: 'Xích lô', says: ['Xích lô dạo phố cổ đây!', 'Kính coong! Ngồi vững nhé!'], vmax: 3.4 });
  ride(M('dap', { body: C.teal, shirt: C.gold, helmet: C.straw, bike: true }), 'lake', 0.22, { name: 'Bác đạp xe', says: ['Kính coong!', 'Đạp xe cho khỏe!'], vmax: 4.2 }); ride(M('dap2', { body: C.rose, shirt: '#fbf7ec', helmet: C.ink, bike: true, long: true }), 's2', 0.5, { name: 'Nữ sinh đạp xe', says: ['Kính coong! Trễ học mất!'], vmax: 4.8 });

  // all the wheels and the beams of the headlamps, each in one draw
  const boxes = fleet.filter((v) => v.box), axles = boxes.flatMap((v) => v.K.wheels.map((x) => ({ v, x }))), wheelGeo = new THREE.CylinderGeometry(1, 1, 1, 14).rotateX(Math.PI / 2), hubGeo = new THREE.CylinderGeometry(1, 1, 1, 5).rotateX(Math.PI / 2);
  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; H.scene.add(m); return m; }, tyres = inst(wheelGeo, new THREE.MeshLambertMaterial({ color: '#2b2a2c' }), axles.length), hubs = inst(hubGeo, new THREE.MeshLambertMaterial({ color: '#cfd2cc' }), axles.length); tyres.castShadow = true;
  const beamGeo = new THREE.BufferGeometry(); beamGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.7, 0, 0, 0.7, 5.5, 0, 2, 0, 0, -0.7, 5.5, 0, 2, 5.5, 0, -2], 3)); beamGeo.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.8, 0.42, 1, 0.8, 0.42, 0, 0, 0, 1, 0.8, 0.42, 0, 0, 0, 0, 0, 0], 3));
  const beamMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), beams = inst(beamGeo, beamMat, fleet.length), _o = new THREE.Object3D();

  // ---- the train -------------------------------------------------------------------------------------------------------------------------------------
  const CAR = 8.4, trainSide = makeCard([[-CAR / 2, 0], [CAR / 2, 0], [CAR / 2, 2.1], [-CAR / 2, 2.1]], { paper: H.paper, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 36, back: false, contact: null, folds: [], seed: 5, paint: (P) => { P.fill('#eef0e6'); P.felt(0.5); P.layer((g) => g.fillRect(-5, -1, 10, 1.55), C.leaf, { lip: 0.8 }); P.layer((g) => g.fillRect(-5, 0.55, 10, 0.12), C.gold, { lip: 0.4 }); const w = (g) => { for (const x of [-3.7, -2.3, -0.35, 1.2, 2.6]) g.fillRect(x, 0.9, 1.1, 0.8); }; P.layer(w, C.glassDark, { lip: 0.4 }); P.glow((g) => { g.fillStyle = '#ffd898'; w(g); }); P.draw((g) => { g.fillStyle = rgba('#26302c', 0.5); for (const x of [-1.05, -0.72, 0.9]) g.fillRect(x, 0.1, 0.05, 1.8); }); } });
  const train = new THREE.Group(), core = new THREE.MeshLambertMaterial({ color: '#d9ddd2', map: H.paper.map }), coreGeo = new THREE.BoxGeometry(CAR - 0.1, 2.15, 1.66); for (const i of [-1, 0, 1]) { const b = new THREE.Mesh(coreGeo, core), f = new THREE.Mesh(trainSide.geometry, trainSide.material), k = new THREE.Mesh(trainSide.geometry, trainSide.material); f.position.set(i * CAR, 0, 0.86); k.position.set(i * CAR, 0, -0.86); k.rotation.y = Math.PI; b.position.set(i * CAR, 1.12, 0); b.castShadow = true; if (!i) { f.userData.setGlow = trainSide.userData.setGlow; } train.add(b, f, k); } H.scene.add(train); H.glowing(train);
  const rail = { x: -90, dir: 1, v: 0, wait: 0, stop: 9.6, done: false };

  // ---- every step -------------------------------------------------------------------------------------------------------------------------------------------
  const clearAt = (w, v) => { const [x, z] = w.at(0); return !fleet.some((o) => o !== v && !o.gone && Math.hypot(o.pos.x - x, o.pos.z - z) < 7); };
  function drive(v, dt, walkers) {
    if (v.wreck) return; const w = v.way; if (v.gone) { if ((v.reserve && !v.duty) || (v.night && env.night < 0.5)) return; if (clearAt(w, v)) { v.gone = false; v.s = 0; v.v = v.vmax * 0.6; place(v, 0); } return; }   // placed at once: another way from the same start sees it this frame
    const c = Math.hypot(v.dx, v.dz) ? v : Object.assign(v, { dx: 1, dz: 0 }), front = v.s + v.len / 2; let gap = 60; v.by = null;
    if (!v.duty) for (const q of w.stops) { let d = q.s - front; if (w.loop && d < -w.len / 2) d += w.len; if (d < -0.4 || d > 14) continue; const l = state(q.axis); if (l === 'r' || (l === 'y' && d > v.v * v.v / 14)) { gap = Math.min(gap, d + 0.5); } }
    if (v.bold > 0) v.bold -= dt; else if (!v.duty) for (const o of fleet) { if (o === v || o.gone) continue; const x = o.pos.x - v.pos.x, z = o.pos.z - v.pos.z, f = x * c.dx + z * c.dz; if (f <= 0.1 || f > 16) continue; const al = Math.abs(o.dx * c.dx + o.dz * c.dz), ac = Math.sqrt(Math.max(0, 1 - al * al)), side = Math.abs(z * c.dx - x * c.dz); if (side < v.w / 2 + al * o.w / 2 + ac * o.len / 2 + 0.06) { const g = f - v.len / 2 - al * o.len / 2 - ac * o.w / 2; if (g < gap) { gap = g; v.by = o; } } }
    for (const a of walkers) { const x = a.pos.x - v.pos.x, z = a.pos.z - v.pos.z, f = x * c.dx + z * c.dz, side = Math.abs(z * c.dx - x * c.dz); if (f > 0 && f < 14 && side < v.w / 2 + 1.1) { gap = Math.min(gap, f - v.len / 2 - 0.9); if (a.hero && gap < 1.2 && v.hoot <= 0) { v.hoot = 5; V.hoot?.(v); } } }
    if (env.alarm > 0 && !v.duty) gap = 0;   // a meteor: everybody brakes, but the fire engine and the ambulance
    if (v.halt !== undefined) { const d = v.halt - v.s; if (d > -0.2 && d < 12 && !v.served) { gap = Math.min(gap, d + 0.55); if (d < 0.25) { v.rest = (v.rest ?? 5) - dt; if (v.rest <= 0) { v.served = true; v.rest = 5; } } } else if (d < -3 || d > 14) v.served = false; }
    const goal = Math.min(v.vmax * (1 - env.rain * 0.25), Math.sqrt(12 * Math.max(0, gap - 0.5))); v.v = goal > v.v ? Math.min(goal, v.v + 4.5 * dt) : Math.max(goal, v.v - 14 * dt); if (v.hoot > 0) v.hoot -= dt;
    let o = v.by; for (let i = 0; o && o !== v && i < 8; i++) o = o.by; v.idle = v.v < 0.15 && o === v ? v.idle + dt : 0; if (v.idle > 1 + v.id * 0.13) { v.bold = 1.6; v.idle = 0; }      // a ring of drivers each waiting for the next: one goes
    v.s += v.v * dt; v.ph += v.v * dt; if (v.s >= w.len) { if (w.loop) v.s -= w.len; else { v.gone = true; if (v.reserve) { v.duty = null; v.halt = undefined; } } }
  }
  /** How far the road has sunk under (x, z): the underpass, scaled by how far its page is up. */
  const dip = (x, z) => (inPit(x, z) ? pitDepth(x) * (V.pitK ?? 1) : 0);
  function place(v, dt) {
    if (v.wreck) return;   // thrown by a meteor (disaster.js moves it)
    const [x, z, dx, dz] = v.way.at(v.s), off = v.side; v.dx = dx; v.dz = dz; v.pos.x = x - dz * off; v.pos.z = z + dx * off; v.pos.y = 0.04 - dip(v.pos.x, v.pos.z);
    const k = v.gone ? 0 : v.way.loop ? 1 : ease(v.s / 5) * ease((v.way.len - v.s) / 5); v.k = k; v.h.group.visible = k > 0.02 && !(env.folded && v.h.p < 0.03); v.h.group.scale.setScalar(Math.max(0.02, k)); const head = Math.atan2(-dz, dx);
    if (v.box) { v.yaw = v.yaw === undefined ? head : v.yaw + Math.atan2(Math.sin(head - v.yaw), Math.cos(head - v.yaw)) * (1 - Math.exp(-dt * 9)); v.h.group.rotation.order = 'YXZ'; v.h.group.rotation.y = v.yaw; v.h.group.rotation.z = inPit(v.pos.x, v.pos.z) ? Math.atan((dip(v.pos.x - 0.3, v.pos.z) - dip(v.pos.x + 0.3, v.pos.z)) / 0.6 * Math.cos(v.yaw)) : 0; v.body.position.y = Math.abs(Math.sin(v.ph * 1.3)) * 0.03; v.body.rotation.z = damp(v.body.rotation.z, (v.v - (v.was ?? v.v)) * -0.12, 6, dt); v.was = v.v; return; }
    let rel = Math.atan2(Math.sin(head - H.cam.yaw), Math.cos(head - H.cam.yaw)); const a = Math.abs(rel); if (a > 1.75) v.face = -1; else if (a < 1.4) v.face = 1; if (v.face < 0) rel = Math.atan2(Math.sin(rel + Math.PI), Math.cos(rel + Math.PI));
    v.flip = damp(v.flip, v.face, 12, dt); if (Math.abs(v.flip) < 0.3) v.flip = v.face * 0.3; v.h.group.rotation.y = H.cam.yaw + clamp(rel, -0.75, 0.75); const c = v.P.card, j = v.P.j; c.scale.x = v.flip; j.wB.rotation.z = j.wF.rotation.z = -v.ph * 2; c.position.y = Math.abs(Math.sin(v.ph * 1.7)) * 0.04 + (v.jump > 0 ? Math.sin(v.jump * Math.PI) * 0.6 : 0); if (v.jump > 0) v.jump -= dt * 1.8; c.rotation.z = v.kind === 'bike' ? Math.sin(v.ph * 1.2) * 0.03 : 0; j.coat.visible = env.rain > 0.2 && v.kind !== 'bike';
  }
  function step(t, dt, actors) {
    if (!env.folded) { light.t = (light.t + dt) % CYCLE; const walkers = actors.filter((a) => !a.hidden && !a.up && onRoad(a.pos.x, a.pos.z, -0.2)); for (const v of fleet) drive(v, dt, walkers); }
    for (const a of ['ew', 'ns']) { const s = state(a); for (const k of 'ryg') bulbs[a][k].color.set(COL[k]).multiplyScalar(s === k ? 1 + env.night * 0.5 : 0.22); }
    for (const v of fleet) place(v, dt); lampMat.color.setScalar(0.65 + env.night * 0.9); beamMat.opacity = 0.5 * Math.max(env.night, env.rain * 0.3); beams.visible = beamMat.opacity > 0.03;
    const on = Math.sin(t * 9) > 0; for (const v of [amb, fire, aid]) { const [l0, l1] = v.body.children[v.body.children.length - 1].userData.lamps, lit = v.alert || v.duty; l0.material.color.set(lit && on ? '#ff5a40' : '#7a2018'); l1.material.color.set(lit && !on ? '#7fb0ff' : '#2a3f78'); }
    axles.forEach(({ v, x }, i) => { const p = v.h.group.visible && !v.wreck ? clamp(v.h.p, 0.02, 1) * v.k : 0, r = v.K.r, wx = v.pos.x + Math.cos(v.yaw) * x * v.k, wz = v.pos.z - Math.sin(v.yaw) * x * v.k; _o.position.set(wx, 0.04 + r * p - (v.wreck ? 0 : dip(wx, wz)), wz); _o.rotation.set(0, v.yaw, -v.ph / r, 'YXZ'); _o.scale.set(r * p, r * p, (v.w + 0.12) * v.k || 1e-3); _o.updateMatrix(); tyres.setMatrixAt(i, _o.matrix); _o.scale.set(r * p * 0.5, r * p * 0.5, (v.w + 0.2) * v.k || 1e-3); _o.updateMatrix(); hubs.setMatrixAt(i, _o.matrix); }); tyres.instanceMatrix.needsUpdate = hubs.instanceMatrix.needsUpdate = true;
    if (beams.visible) { fleet.forEach((v, i) => { const s = v.gone || env.folded || v.wreck ? 0 : v.k; _o.position.set(v.pos.x + v.dx * v.len / 2, v.pos.y + 0.05, v.pos.z + v.dz * v.len / 2); _o.rotation.set(0, Math.atan2(-v.dz, v.dx), 0, 'YXZ'); _o.scale.set(s, 1, v.box ? s : s * 0.5); _o.updateMatrix(); beams.setMatrixAt(i, _o.matrix); }); beams.instanceMatrix.needsUpdate = true; }
    // the train: in at one end, a halt at the station, out at the other, and back
    if (!env.folded) { if (rail.wait > 0) rail.wait -= dt; else { const d = (rail.stop - rail.x) * rail.dir, far = !rail.done && d > 0 ? Math.sqrt(8 * d) : 99; rail.v = Math.min(13, rail.v + 4 * dt, Math.max(0.25, far)); rail.x += rail.v * rail.dir * dt; if (!rail.done && d < 0.12) { rail.done = true; rail.v = 0; rail.wait = 4.5; } if (rail.x * rail.dir > 92) { rail.dir *= -1; rail.done = false; rail.v = 10; rail.wait = 9; } } }
    const p = V.railK ?? 1; train.visible = Math.abs(rail.x) < 80 && p > 0.05; train.position.set(rail.x, 0.1 + 5.36 * p, RAIL); train.scale.y = Math.max(0.02, p); train.children.forEach((m) => { m.visible = Math.abs(rail.x + m.position.x) < 59; });
  }
  /** Send a vehicle on call to (x, z): in along the lane nearest it, a halt of `secs` there, then on and away. */
  const lanes = new Map(), lane = (key, pts) => lanes.get(key) || lanes.set(key, way(pts)).get(key);
  function dispatch(v, x, z, secs = 8) {
    const [, c, ax] = [...EW.map((c) => [Math.abs(z - c), c, 'ew']), ...NS.map((c) => [Math.abs(x - c), c, 'ns'])].sort((a, b) => a[0] - b[0])[0];
    const w = ax === 'ew' ? lane('e' + c, [[-X1, east(c)], [X1, east(c)]]) : lane('s' + c, [[south(c), Z0], [south(c), Z1]]);
    return Object.assign(v, { way: w, s: 0, v: 0, gone: true, halt: clamp(ax === 'ew' ? (c === EW[0] && x > PIT.x0 - 3 && x < PIT.x1 + 3 ? (x < (PIT.x0 + PIT.x1) / 2 ? PIT.x0 - 3 : PIT.x1 + 3) : x) + X1 : z - Z0, 8, w.len - 8), served: false, rest: secs, duty: { x, z } });
  }
  const poke = (v) => { v.jump = 1; v.si = ((v.si ?? -1) + 1) % v.says.length; return v.says[v.si]; };
  const skip = () => { light.t = light.t < 9 ? 9 : light.t < CYCLE / 2 + 9 && light.t >= CYCLE / 2 ? CYCLE / 2 + 9 : light.t; };      // a touched signal hurries on
  for (const v of fleet) place(v, 1);
  return { fleet, step, poke, skip, state, mayCross, rail, light, dispatch, crew: { fire, aid, amb, trash } };
}

