// Where everything stands in the city: the lake and its red bridge, four avenues round it, low fronts near the water and
// towers behind them. 1 unit ~ 1 cm of card; x right, z toward the first viewer. Returns the places and handles the game uses.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold } from 'papercraft/lib/paperkit-3d.js';
import { tree as treeArt, areca, bush, lotus, flagPole, rainbow, tileRoof } from '../art.js';
import * as A from './art.js';
import { buildCrossings } from './crossings.js';
import { buildBitexco, BX } from './bitexco.js';

const { C } = A, { shade, mix, rgba, rng } = P2, PI = Math.PI;

export const LAKE = { x: 0, z: -7, rx: 15, rz: 7.5 };
export const ISLES = [{ x: -4.6, z: -7.4, rx: 2.4, rz: 1.7 }, { x: 6.6, z: -8, rx: 3.5, rz: 2.3 }];    // the turtle tower's, the temple's
export const BRIDGE = { x: 12.6, z: -8, w: 0.8, len: 6.8, arch: 1.2 };                                   // along x, temple to shore
/** The avenues: centre lines, and half the width of the tarmac and of the pavement beside it. */
export const EW = [10, -21.5], NS = [-23, 23], ROAD = 3.4, KERB = 2.4, RAIL = -26.4;
/** Zebra crossings: `over` is the road they cross; the ones without `lit` have no signal, and traffic gives way. */
export const ZEBRAS = [
  ...EW.flatMap((z) => NS.flatMap((x) => [-1, 1].flatMap((s) => [{ x0: x - ROAD, x1: x + ROAD, z0: z + s * 4.8 - 1.1, z1: z + s * 4.8 + 1.1, over: 'ns', lit: true }, { x0: x + s * 4.8 - 1.1, x1: x + s * 4.8 + 1.1, z0: z - ROAD, z1: z + ROAD, over: 'ew', lit: true }]))),
  ...NS.map((x) => ({ x0: x - ROAD, x1: x + ROAD, z0: -7.2, z1: -4.8, over: 'ns' })), ...EW.map((z) => ({ x0: -1.2, x1: 1.2, z0: z - ROAD, z1: z + ROAD, over: 'ew' })),
];
export const onRoad = (x, z, m = 0) => EW.some((c) => Math.abs(z - c) < ROAD + m) || NS.some((c) => Math.abs(x - c) < ROAD + m);
export const zebraAt = (x, z, m = 0.25) => ZEBRAS.find((q) => x > q.x0 - m && x < q.x1 + m && z > q.z0 - m && z < q.z1 + m);
export const deckY = (x, z) => (Math.abs(z - BRIDGE.z) < BRIDGE.w && Math.abs(x - BRIDGE.x) < BRIDGE.len / 2 ? 0.1 + BRIDGE.arch * Math.cos((x - BRIDGE.x) / BRIDGE.len * PI) : 0);
export const onWater = (x, z, m = 0) => !deckY(x, z) && ((x - LAKE.x) / (LAKE.rx + m)) ** 2 + ((z - LAKE.z) / (LAKE.rz + m)) ** 2 < 1 && !ISLES.some((i) => ((x - i.x) / (i.rx - m)) ** 2 + ((z - i.z) / (i.rz - m)) ** 2 < 1);
export const inWorld = (x, z, m = 1) => (x / (56 * m)) ** 4 + ((z + 2) / (44 * m)) ** 4 < 1;
/** The river past the east side of town, bending away off the sheet at both ends: [town bank, far bank] at z. */
export const river = (z) => { const c = 54 + 0.012 * (z + 3) ** 2; return [c - 2.9, c + 2.9]; };
export const onRiver = (x, z, m = 0) => { const [a, b] = river(z); return x > a - m && x < b + m; };
/** The underpass at the west end of the south avenue: its ramps from x0 down to a and up from b to x1, the lid between, the walls
 *  at z0 and z1, the footpath f0..f1 beside the road (on the north), and D, how deep it goes. */
export const PIT = { x0: -55, a: -46.5, b: -39.5, x1: -31, z0: 5.2, z1: 13.6, f0: 5.35, f1: 6.45, D: 3.9 };
export const pitDepth = (x) => PIT.D * Math.max(0, Math.min(1, (x - PIT.x0) / (PIT.a - PIT.x0), (PIT.x1 - x) / (PIT.x1 - PIT.b)));
export const inPit = (x, z, m = 0) => x > PIT.x0 - m && x < PIT.x1 + m && z > PIT.z0 - m && z < PIT.z1 + m;
/** Where Bờm may not step in the underpass: anywhere in it but its footpath, which he goes down from the east end. */
export const pitWall = (x, z, m = 0) => inPit(x, z, m) && !(z > PIT.f0 + m && z < PIT.f1 - m && x > PIT.x0);
/** The footbridge over the east street: a deck at height y along z, its stairs at xs going up from z = foot to the deck's edge. */
export const OVER = { x: 23.1, z: 29, y: 4.6, len: 13.6, xs: [16.9, 29.3], foot: 21.6, hw: 0.8, sw: 0.6 };
/** How high the footbridge is at (x, z): its deck, its stairs, or 0 off it. */
export const overY = (x, z) => { const o = OVER, top = o.z - o.hw; if (Math.abs(z - o.z) <= o.hw && Math.abs(x - o.x) <= o.len / 2) return o.y; for (const s of o.xs) if (Math.abs(x - s) <= o.sw && z >= o.foot && z < top) return o.y * (z - o.foot) / (top - o.foot); return 0; };

export function buildCity(H) {
  const r = rng(77), V = { trees: [], places: {}, obstacles: [], smokes: [], flags: [], rice: [], towers: [], onWater };
  ground(H, V);

  // ---- helpers -----------------------------------------------------------------------------------------------------------
  const cards = new Map(), base = (px = 40) => ({ paper: H.paper, thickness: 0.08, edgeWidth: 0.08, pxPerUnit: px, effects: 1, back: false, contact: null, folds: ['bottom'] });
  /** One print per drawing: `key` again gives another mesh of the same card. */
  const card = (key, art, px) => { if (!cards.has(key)) { const m = makeCard(art[0], { ...base(px), paint: art[1], holes: art[2], seed: cards.size * 7 + 3 }); cards.set(key, m); return m; } const s = cards.get(key), m = new THREE.Mesh(s.geometry, s.material); m.castShadow = m.receiveShadow = true; m.userData.card = s.userData.card; return m; };
  const stamp = ([pts, paint], { cross = false, res = 1 } = {}) => { const materials = H.printed(pts, paint, { cross, res }); return (x, z, o = {}) => H.popup(pts, paint, { materials, x, z, cross, ...o }); };
  const once = ([pts, paint], x, z, o = {}) => H.popup(pts, paint, { x, z, ...o });
  const solid = (x, z, rad, wall = false) => V.obstacles.push([x, z, rad, wall]);
  const rect = (x0, x1, y1) => [[x0, 0], [x1, 0], [x1, y1], [x0, y1]];
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const both = (g, key, art, y, z, turn = 0) => { const a = card(key, art), b = card(key, art), s = new THREE.Group(); a.position.z = 0.05; b.position.z = -0.05; b.rotation.y = PI; s.position.set(0, y, z); s.rotation.y = turn; s.add(a, b); g.add(s); };     // a sign with two faces

  const askew = (yaw) => (Math.abs(yaw) === PI / 2 ? -yaw / 2 : 0);   // a sign on a side street stands half way round, to be read from the lake and along the street

  /** A box of card: front and back share a print, so do the two sides; folded, the sides lie on the back and the lid above. */
  function box(key, { w, d, h, front, side, roof, px = 30 }) {
    const g = new THREE.Group(), f = card(key + 'f', [rect(-w / 2, w / 2, h), front], px), b = card(key + 'f', null, px), walls = [];
    b.rotation.y = PI; b.position.z = -d; g.add(f, b);
    for (const s of [1, -1]) { const pv = new THREE.Group(), m = card(key + 's', [rect(0, d, h), side], px); pv.position.set(s * w / 2, 0, -0.08); if (s < 0) m.position.x = -d; pv.add(m); g.add(pv); walls.push([pv, s]); }
    const lid = new THREE.Group(); lid.position.set(0, h, 0.06); lid.add(card(key + 'r', [rect(-w / 2 - 0.12, w / 2 + 0.12, d + 0.15), roof], Math.min(px, 26))); g.add(lid);
    g.userData.follow = (p) => { const k = ease(0.1, 0.6, p), t = ease(0.45, 0.95, p); for (const [pv, s] of walls) pv.rotation.y = s * (PI - PI / 2 * k); lid.rotation.x = -PI / 2 * t; for (const c of g.children) c.userData.follow?.(p); };
    g.userData.follow(1); return g;
  }
  /** Stand a building up: where it is, what it is called, what it says, and whether it hides things (towers fold out of the way). */
  function raise(key, g, { x, z, w, d, h, yaw = 0, name, says = [], r: rad = null }) {
    const q = H.popup(null, null, { x, z, yaw, node: g, height: Math.min(h, 12), level: true, order: 2 + (1 - (h / 22)) * 5 + r() }); H.glowing(q.group); q.fixed = true;
    const sn = Math.sin(yaw), cs = Math.cos(yaw), n = Math.max(1, Math.ceil(w / 2.4)), k = Math.max(1, Math.round(d / 3.2));
    for (let i = 0; i <= n; i++) for (let j = 0; j < k; j++) { const lx = -w / 2 + w * i / n, lz = -d * (j + 0.5) / k; solid(x + lx * cs + lz * sn, z - lx * sn + lz * cs, d / k * 0.62, true); }
    const mid = [x - sn * d / 2, h, z - cs * d / 2]; V.places[key] = { key, h: q, name, says, mid, door: [x + sn * 1.2, z + cs * 1.2], r: rad ?? Math.max(w / 2, h * 0.42) }; V.towers.push({ h: q, x: mid[0], z: mid[2], top: h, r: Math.hypot(w, d) / 2 }); return q;
  }
  /** A tall or a wide building from one colour scheme, with smaller storeys stacked on it and things standing on the roof. */
  function tower(key, { x, z, yaw = 0, w, d, h, look, roof = 'plain', tiers = [], sign = null, setBack = yaw ? 1.4 : 0.35, top = null, name, says, r: rad }) {
    const face = (o, foot) => A.facade({ ...look, ...o, foot }), g = box(key, { w, d, h, front: face({ name: look.name }, look.foot ?? 2.6), side: face({ name: null, seed: 5 }, look.foot ?? 2.6), roof: A.roofTop(roof, look.wall) }); let y = h, zz = 0, all = h, dd = d;
    tiers.forEach(([tw, td, th], i) => { const t = box(key + 't' + i, { w: tw, d: td, h: th, front: face({ name: null, seed: 8 + i }, 0), side: face({ name: null, seed: 9 + i }, 0), roof: A.roofTop(i % 2 ? 'garden' : 'plain', look.wall) }); zz -= (dd - td) / 2; t.position.set(0, y, zz); g.add(t); y += th; all += th; dd = td; });
    if (sign) both(g, 'sign' + key, sign, y, zz - setBack, askew(yaw)); if (top) both(g, 'top' + key, top, y, zz - dd / 2);
    g.userData.follow(1); return raise(key, g, { x, z, yaw, w, d, h: all, name, says, r: rad });
  }

  // ---- the north side: towers behind the elevated railway, and the shopping centre -------------------------------------------
  tower('dieu', { x: -12.4, z: -29, w: 8.4, d: 7, h: 13, look: { wall: '#c8d6d2', glass: '#6fa9b8', style: 'bands', shop: C.teal, name: 'CÁNH DIỀU', seed: 2 }, tiers: [[6.2, 5, 3.4]], top: A.antenna(3), name: 'Tháp Cánh Diều', says: ['Lên đỉnh ngắm mây nào!', 'Thang máy lên tầng 20!'] });
  tower('trong', { x: -2.4, z: -29.4, w: 8, d: 7, h: 15.5, look: { wall: '#d9b98a', glass: '#4f8296', style: 'fins', trim: '#efd9a8', shop: C.lacquer, name: 'TRỐNG ĐỒNG', seed: 3 }, tiers: [[5.6, 5, 2.6]], top: A.emblem('star', 1.3, C.lacquer), name: 'Tòa nhà Trống Đồng', says: ['Cao nhất phố đấy!', 'Họp ở tầng 18 nhé!'] });
  tower('mall', { x: 10.4, z: -29, w: 13, d: 8, h: 7.6, look: { wall: '#e8d7c0', glass: '#89b9c0', style: 'bands', trim: C.coral, shop: C.coral, pitch: 2.2, bay: 1.8, name: 'SIÊU THỊ LÀNG PHỐ', seed: 4 }, roof: 'garden', sign: A.roofSign('MUA LÀ VUI', { size: 1.15, c: C.coral }), setBack: 7, name: 'Siêu thị', says: ['Giảm giá cuối tuần!', 'Mời cả nhà vào mua sắm!'] });
  tower('nhac', { x: 10, z: -39, w: 9, d: 5, h: 13.5, look: { wall: '#d8a08a', style: 'flat', trim: '#f2d6bd', pitch: 1.5, bay: 1.8, seed: 6 }, name: 'Chung cư Hoa Mai', says: ['Nhà ai nấu cơm thơm thế!'] });
  tower('bank', { x: -33, z: -29, w: 8, d: 7, h: 10.5, look: { wall: '#cfc8b8', style: 'grid', shop: C.navy, name: 'NGÂN HÀNG', seed: 7 }, sign: A.roofSign('HẠT THÓC', { size: 1, c: C.navy }), name: 'Ngân hàng Hạt Thóc', says: ['Tiết kiệm từng hạt thóc!', 'Xin mời lấy số ạ!'] });
  tower('nw', { x: -43.4, z: -27, w: 7, d: 6, h: 12.5, look: { wall: '#a7c9ae', style: 'flat', trim: '#e6efd9', pitch: 1.5, bay: 1.75, seed: 8 }, name: 'Chung cư Cốm Xanh', says: ['Phơi quần áo khô cong!'] });
  tower('nw2', { x: -34, z: -38.4, w: 8, d: 5, h: 15, look: { wall: '#b7c3cf', glass: '#55849a', style: 'bands', seed: 9 }, name: 'Cao ốc văn phòng', says: ['Deadline đến rồi!'] });
  tower('hotel', { x: 33.4, z: -29, w: 8, d: 7, h: 11.5, look: { wall: '#efdcae', style: 'grid', trim: C.gold, shop: C.lacquer, name: 'KHÁCH SẠN', seed: 10 }, sign: A.roofSign('HOA SEN', { size: 1.1, c: '#a8506a' }), name: 'Khách sạn Hoa Sen', says: ['Kính chào quý khách!', 'Phòng nhìn ra hồ còn trống ạ!'] });
  tower('ne', { x: 43.6, z: -27, w: 7, d: 6, h: 14, look: { wall: '#93a9b8', glass: '#5f95a8', style: 'fins', trim: '#d5dee2', seed: 11 }, roof: 'heli', name: 'Tháp Sông Hồng', says: ['Trực thăng sắp hạ cánh!'] });
  tower('ne2', { x: 33, z: -38.6, w: 8, d: 5, h: 16, look: { wall: '#c9a7a0', style: 'grid', seed: 12 }, name: 'Cao ốc Bình Minh', says: ['Tầng nào cũng sáng đèn!'] });
  // ---- the east side: the cinema, a café, the bookshop, flats behind them ----------------------------------------------------------
  tower('cine', { x: 30, z: -11.4, yaw: -PI / 2, w: 8, d: 6.4, h: 6.6, look: { wall: '#6b4a78', glass: '#e3c06a', style: 'bands', trim: C.gold, shop: C.red, name: 'RẠP SAO BĂNG', pitch: 2.4, bay: 2, seed: 13 }, sign: A.emblem('star', 1.1, C.red), name: 'Rạp chiếu phim', says: ['Phim mới: Bờm lên phố!', 'Bắp rang bơ nóng giòn!'] });
  house('cafe', { x: 30, z: -4.6, yaw: -PI / 2, w: 4.6, d: 5, floors: 1, wall: '#cfe0c8', shutter: '#5a3d2a', shop: '#5a3d2a', name: 'CÀ PHÊ', goods: ['#8a5a3c', C.cream, C.mint], seed: 4, sign: A.emblem('cup', 0.8, '#5a3d2a'), title: 'Quán cà phê', says: ['Nâu đá của anh đây!', 'Thơm lừng cả phố!'] });
  tower('book', { x: 30, z: 0.9, yaw: -PI / 2, w: 5.8, d: 5.4, h: 6.2, look: { wall: '#e0b26a', style: 'grid', shop: C.teal, name: 'NHÀ SÁCH', seed: 14 }, name: 'Nhà sách', says: ['Đọc sách miễn phí!', 'Truyện tranh mới về!'] });
  tower('e2', { x: 41.5, z: -11, yaw: -PI / 2, w: 8, d: 6, h: 11, look: { wall: '#cfa27e', style: 'flat', trim: '#f0dcc0', pitch: 1.5, bay: 1.8, seed: 15 }, name: 'Chung cư Hồ Đông', says: ['Ban công nào cũng có hoa!'] });
  tower('e3', { x: 41.5, z: 0, yaw: -PI / 2, w: 8, d: 6, h: 13, look: { wall: '#9fb9b4', glass: '#5c93a0', style: 'bands', seed: 16 }, name: 'Trung tâm công nghệ', says: ['Đang viết phần mềm...'] });
  // ---- the west side: the hospital and the school ---------------------------------------------------------------------------------
  tower('hosp', { x: -30, z: -9.6, yaw: PI / 2, w: 11.4, d: 6.6, h: 7.2, look: { wall: '#f1ede0', glass: '#8fc0c4', style: 'grid', trim: '#bcd8d4', shop: '#c9483e', name: 'BỆNH VIỆN', seed: 17 }, sign: A.emblem('cross', 1.2, '#c9483e'), name: 'Bệnh viện', says: ['Giữ gìn sức khỏe nhé!', 'Xin giữ yên lặng ạ.'] });
  tower('school', { x: -30, z: 0.4, yaw: PI / 2, w: 7, d: 6, h: 5.6, look: { wall: '#ecc868', style: 'grid', trim: '#fff0c4', shop: C.lacquer, name: 'TRƯỜNG HỌC', seed: 18 }, sign: A.emblem('bell', 0.9, C.lacquer), name: 'Trường tiểu học', says: ['Reng reng reng! Ra chơi!', 'A bờ cờ, dắt dê đi học...'] });
  tower('w2', { x: -41.5, z: -10, yaw: PI / 2, w: 8, d: 6, h: 12, look: { wall: '#d7c2d8', style: 'flat', trim: '#f3e6f0', pitch: 1.5, bay: 1.8, seed: 19 }, name: 'Chung cư Hồ Tây', says: ['Nắng chiều đẹp quá!'] });
  tower('w3', { x: -41.5, z: 0.6, yaw: PI / 2, w: 7, d: 6, h: 9.5, look: { wall: '#c7b79a', style: 'grid', seed: 20 }, name: 'Nhà xuất bản', says: ['Báo mới đây!'] });
  // ---- the south side: a row of tube houses behind the square, flats, a tower going up --------------------------------------------------
  [['PHỞ BÒ', C.mustard, C.teal, C.red, 2], ['TẠP HÓA', '#e3b7a0', C.navy, C.teal, 1], ['HOA TƯƠI', '#cfe0c8', C.rose, '#b0567a', 2], ['MAY ĐO', '#e8dfc4', '#7a4a2c', C.lacquer, 2], ['BÁNH MÌ', '#e6a96a', C.teal, '#a8552e', 1], ['CẮT TÓC', '#a9cdd6', C.lacquer, C.navy, 2], ['ĐỒNG HỒ', '#dccb9a', '#4f7f6a', '#5a3d2a', 1]]
    .forEach(([name, wall, shutter, shop, floors], i) => house('S' + i, { x: -13.2 + i * 4.4, z: 27.4 + (i % 2) * 0.3, yaw: PI, w: 4.2, d: 4.6, floors, wall, shutter, shop, name, seed: i + 2, title: ['Quán phở', 'Tiệm tạp hóa', 'Hàng hoa', 'Hiệu may', 'Bánh mì', 'Tiệm cắt tóc', 'Hiệu đồng hồ'][i], says: [['Phở tái nóng hổi!', 'Thêm quẩy không em?'], ['Thiếu gì cứ hỏi!'], ['Hoa tươi mỗi sáng!'], ['May áo dài lấy ngay!'], ['Bánh mì nóng giòn đây!'], ['Cắt gọn nhé anh?'], ['Tích tắc, tích tắc...']][i] }));
  tower('s1', { x: -9, z: 37, yaw: PI, w: 9, d: 5, h: 10, look: { wall: '#b9c7a2', style: 'flat', trim: '#e9efd6', pitch: 1.5, bay: 1.8, seed: 21 }, name: 'Chung cư Nắng Nam', says: ['Gió nam mát rượi!'] });
  tower('s2', { x: 8, z: 36.6, yaw: PI, w: 8, d: 5, h: 12, look: { wall: '#d2c3a6', glass: '#6b9aa8', style: 'fins', seed: 22 }, name: 'Cao ốc Cửa Nam', says: ['Ting! Cửa thang máy mở.'] });
  tower('sw1', { x: -33.4, z: 17.4, yaw: PI, w: 8, d: 6, h: 8.4, look: { wall: '#e0a58c', style: 'flat', trim: '#f7dcc6', pitch: 1.5, bay: 1.8, seed: 23 }, roof: 'garden', name: 'Khu nhà tập thể', says: ['Ai lấy nước không?'] });
  tower('sw2', { x: -43.6, z: 18, yaw: PI, w: 7, d: 6, h: 11.5, look: { wall: '#9fb3c4', glass: '#5d8ca2', style: 'bands', seed: 24 }, name: 'Đài truyền hình', sign: A.roofSign('TV', { size: 1.5, c: C.red }), says: ['Bản tin thời tiết xin phép bắt đầu!'] });
  { const g = box('site', { w: 9, d: 7, h: 10.2, front: A.skeleton, side: A.skeleton, roof: A.roofTop('plain', C.concrete) }); raise('site', g, { x: 34.6, z: 20, yaw: PI, w: 9, d: 7, h: 10.2, name: 'Công trường', says: ['Cẩn thận đầu nhé!', 'Đội mũ bảo hộ vào!'] }); }

  /** A tube house of the old street; also the café. */
  function house(key, { x, z, yaw, w, d, floors, wall, shutter, shop, name, goods, seed, sign = null, title, says }) {
    const h = 3.4 + floors * 1.9, g = box(key, { w, d, h, px: 40, front: A.tubeHouse({ wall, shutter, shop, goods, name, floors, seed }), side: A.sideWall(wall, { seed, rows: floors }), roof: floors % 2 ? A.roofTop('garden', wall, seed) : A.roofTop('plain', wall, seed) });
    if (sign) both(g, 'sign' + key, sign, h, -1.2, askew(yaw)); g.userData.follow(1); raise(key, g, { x, z, yaw, w, d, h, name: title, says });
  }

  // ---- the crane over the building site: its arm goes slowly round -----------------------------------------------------------------
  { const g = new THREE.Group(), m = card('mast', A.mast(16), 26), m2 = card('mast', null); m2.rotation.y = PI / 2; g.add(m, m2); const arm = new THREE.Group(), a = card('jib', A.jib(14), 26), a2 = card('jib', null); a2.rotation.x = PI / 2; a2.position.y = 0.4; a2.scale.y = 0.4; arm.position.y = 16; arm.add(a, a2);
    const rope = new THREE.Mesh(new THREE.BoxGeometry(0.06, 6, 0.06), new THREE.MeshLambertMaterial({ color: '#3a3a3a' })), load = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.9), new THREE.MeshLambertMaterial({ color: '#b8674a', map: H.paper.map })); rope.position.set(9.5, -3, 0); load.position.set(9.5, -6, 0); load.castShadow = true; arm.add(rope, load); g.add(arm);
    const h = H.popup(null, null, { x: 43.4, z: 21.5, node: g, height: 12, level: true }); h.fixed = true; V.crane = { arm, rope, load, v: 0.12, x: 43.4, z: 21.5 }; solid(43.4, 21.5, 1); V.places.crane = { key: 'crane', name: 'Cần cẩu', h, says: ['Kẽo kẹt... nâng lên nào!'], mid: [43.4, 15, 21.5], door: [41, 19], r: 2.4 }; V.towers.push({ h, x: 43.4, z: 21.5, top: 16, r: 1.5 }); }

  // ---- the elevated railway: one beam on its piers, and the station by the shopping centre -----------------------------------------------
  { const g = new THREE.Group(), con = new THREE.MeshLambertMaterial({ color: '#cfc8b8', map: H.paper.map }), red = new THREE.MeshLambertMaterial({ color: C.lacquer, map: H.paper.map }), add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; }, up = [];
    up.push(add(new THREE.BoxGeometry(126, 0.5, 2.5), con, 0, 5.2, 0)); for (const s of [-1, 1]) { up.push(add(new THREE.BoxGeometry(126, 0.5, 0.14), con, 0, 5.7, s * 1.2)); up.push(add(new THREE.BoxGeometry(126, 0.14, 0.16), red, 0, 5.98, s * 1.2)); }
    const pg = new THREE.BoxGeometry(0.9, 5, 0.9).translate(0, 2.5, 0); for (const x of [-56, -46, -37, -29.2, -16.9, -7.4, 2.6, 16.9, 29.2, 38, 47, 56]) { add(pg, con, x, 0, 0); solid(x, RAIL, 0.6); }
    const gl = new THREE.MeshLambertMaterial({ color: C.teal, map: H.paper.map }); up.push(add(new THREE.BoxGeometry(13, 0.2, 4), gl, 9.6, 9.4, 0)); for (const x of [3.6, 15.6]) up.push(add(new THREE.BoxGeometry(0.18, 3.6, 0.18), con, x, 7.6, 1.5), add(new THREE.BoxGeometry(0.18, 3.6, 0.18), con, x, 7.6, -1.5)); up.push(add(new THREE.BoxGeometry(13, 0.5, 1), con, 9.6, 5.4, 1.75), add(new THREE.BoxGeometry(13, 0.5, 1), con, 9.6, 5.4, -1.75));
    for (const m of up) m.userData.y = m.position.y; const all = g.children; g.userData.follow = (p) => { for (const m of all) if (m.userData.y) m.position.y = 0.1 + (m.userData.y - 0.1) * p; else m.scale.y = Math.max(0.02, p); V.railK = p; };
    const h = H.popup(null, null, { x: 0, z: RAIL, yaw: 0, node: g, height: 5, self: true, order: 5 }); h.fixed = true; V.places.ga = { key: 'ga', name: 'Ga trên cao', h, says: ['Tàu sắp vào ga!', 'Xin đứng sau vạch vàng!'], mid: [9.6, 7.6, RAIL], door: [9.6, -25], r: 3 }; }

  // ---- on the lake: the turtle tower, the temple and the red bridge -------------------------------------------------------------------------
  { const [i, j] = ISLES, g = box('tt0', { w: 3, d: 1.9, h: 1.7, front: A.archWall(3), side: A.archWall(2), roof: A.roofTop('plain', '#8d7a56'), px: 40 }), t1 = box('tt1', { w: 2.2, d: 1.4, h: 1.3, front: A.archWall(3), side: A.archWall(2), roof: A.roofTop('plain', '#8d7a56'), px: 40 }), t2 = box('tt2', { w: 1.1, d: 0.9, h: 1.1, front: A.archWall(1), side: A.archWall(1), roof: A.roofTop('plain', '#8d7a56'), px: 40 }); t1.position.set(0, 1.7, -0.25); t2.position.set(0, 1.3, -0.25); t1.add(t2); g.add(t1); g.userData.follow(1);
    const h = H.popup(null, null, { x: i.x, z: i.z + 0.9, node: g, height: 4, level: true }); H.glowing(h.group); h.fixed = true; V.places.thap = { key: 'thap', name: 'Tháp Rùa', h, says: ['Ngày xưa vua trả gươm ở đây...'], mid: [i.x, 4, i.z], door: [i.x, 1.4], r: 2 };
    const b = { w: 4.2, d: 2.4, wallH: 2, roofH: 1.5, overhang: 0.6, paper: H.paper, seed: 9, paints: { front: A.templeFront, gable: (P) => { P.fill('#cfae70'); P.felt(0.8); }, roof: tileRoof(C.roof, 5) }, print: { pxPerUnit: 40 } }, n = boxFold(b), back = new THREE.Mesh(n.userData.parts.front.geometry, n.userData.parts.front.material); back.rotation.y = PI; back.position.z = -2.4; back.castShadow = true; n.add(back);
    const t = H.popup(null, null, { x: j.x - 0.6, z: j.z + 0.5, node: n, height: 3.5, level: true }); H.glowing(t.group); t.fixed = true; V.places.den = { key: 'den', name: 'Đền trên hồ', h: t, says: ['Boong... boong...', 'Cầu bình an cho cả phố.'], mid: [j.x - 0.6, 3, j.z - 0.6], door: [j.x + 2.3, j.z], r: 2 }; for (const x of [4.4, 5.8, 7.2]) solid(x, -8.7, 1.1);
    const { x, z, w, len, arch } = BRIDGE, q = new THREE.Group(), planks = [], rails = [], mat = [C.red, C.lacquer].map((c) => new THREE.MeshLambertMaterial({ color: c, map: H.paper.map })), geo = new THREE.BoxGeometry(w * 2, 0.12, len / 16 * 0.9);
    for (let k = 0; k < 16; k++) { const u = (k + 0.5) / 16 - 0.5, m = new THREE.Mesh(geo, mat[k % 2]); m.position.z = u * len; m.castShadow = m.receiveShadow = true; m.userData.u = u; planks.push(m); q.add(m); }
    for (const s of [-1, 1]) { const pv = new THREE.Group(), m = card('rrail', rails.length ? null : A.redRail(len, arch)); m.rotation.y = PI / 2; pv.position.x = s * w; pv.add(m); q.add(pv); rails.push([pv, s]); }
    q.userData.follow = (p) => { for (const m of planks) m.position.y = 0.06 + arch * Math.cos(m.userData.u * PI) * p; for (const [pv, s] of rails) pv.rotation.z = -s * (1 - p) * 1.5; }; H.popup(null, null, { x, z, yaw: PI / 2, node: q, height: 1.5, self: true }).fixed = true; }

  // ---- trees: shade round the lake, a line along each pavement -------------------------------------------------------------------------------
  const tree = (h, name, kind, x, z, rad) => { V.trees.push({ h, name, kind }); solid(x, z, rad); return h; };
  const kinds = [['Cây sấu', { w: 5.6, h: 6.4, seed: 8, trunk: 0.7 }], ['Cây bằng lăng', { w: 4.8, h: 5.6, seed: 21, trunk: 0.6, leaf: '#a987bf', dark: '#6f7f52', light: '#cfaed6' }], ['Cây phượng', { w: 6, h: 5.6, seed: 33, trunk: 0.7, crown: 0.4, leaf: '#cf5436', dark: '#8f6a35', light: '#ec8450' }], ['Cây liễu', { w: 5, h: 5.2, seed: 41, trunk: 0.6, crown: 0.2, leaf: '#8fae5a', dark: '#5c8046', light: '#c3cf7a' }], ['Cây bàng', { w: 3.8, h: 5, seed: 52, trunk: 0.5, crown: 0.42, leaf: '#6f9f52', dark: '#44733f', light: '#b4c766' }]].map(([n, o]) => [n, stamp(treeArt(o), { cross: true })]);
  const plant = (k, x, z, s = 1) => tree(kinds[k][1](x, z, { scale: s, sway: 0.8 }), kinds[k][0], 'tree', x, z, 0.6);
  for (const [k, x, z, s] of [[0, -16.6, -13, 1], [3, -17.2, -2.4, 0.9], [2, -12.2, 2.6, 0.9], [1, -6.4, 4.6, 0.85], [3, 7.6, 3.8, 0.85], [2, 13.4, 2.2, 0.95], [0, 17, -13.4, 1], [1, 10.6, -15.4, 0.95], [2, 1.6, -16.4, 0.9], [0, -8.6, -15.8, 1], [1, 4.8, -9.6, 0.5], [3, 8.6, -9.4, 0.5]]) plant(k, x, z, s);
  for (const [x, z] of [[-27.4, -15.6], [-27.4, 4.6], [27.4, -15.6], [27.4, 4.4], [-27.6, 25], [27.6, 25], [-18.6, 22], [18.6, 22], [-18.4, 31], [18.4, 31], [-36, 4.3], [36, 4.8], [-45, 4.3], [45, 4.8], [-37, -16], [37, -16], [-46, -16], [46, -16], [-37.6, 15.4], [-48.6, 16]]) plant(4, x, z, 0.85 + r() * 0.2);
  for (const [k, x, z, s] of [[1, -15.6, 18, 0.9], [2, 15.8, 17.8, 0.8], [0, -38.6, 26.6, 1], [1, -47.6, 27, 0.9]]) plant(k, x, z, s);
  const palm = stamp(areca({ h: 6.6 }), { cross: true }); for (const [x, z] of [[28.6, -27.4], [38.2, -27.4], [-28.2, -27.6], [-38.2, -27.4], [19, 16.4]]) tree(palm(x, z, { sway: 1.1 }), 'Cây cau vua', 'areca', x, z, 0.5);

  // ---- street furniture ------------------------------------------------------------------------------------------------------------------------
  const lampArt = stamp(A.streetLamp()); let lampN = 0; for (const [x, z] of [[-11, 5.4], [0, 4.6], [11, 5.4], [-18.6, -8], [18.6, -8], [-11, -17], [11, -17], [-29.4, 4.9], [29, 6.4], [-10, 14.6], [10, 14.6], [-28.8, -18], [28.8, -18], [-40, 14.6], [40, 14.6], [-40, 4.4], [40, 5.6]]) { const h = lampArt(x, z); if (!lampN++) H.glowing(h.group); solid(x, z, 0.3); }
  H.lamp(0, 4.6, 6, 1.1, 18); H.lamp(-17, 4.4, -18, 1, 16); H.lamp(17, 4.4, -18, 1, 16); H.lamp(0, 4.4, 19, 1.2, 18); H.lamp(26, 4.4, 2, 1, 16);
  const seat = stamp(A.bench()); for (const [x, z] of [[-9, 3.6], [4.2, 4.2], [15.8, -1.6], [-17.8, -8.4 + 2], [-4, -16.6], [7.4, -16.8], [-12, 17], [12.6, 16.6], [-33.6, 4.4], [-38.8, 35.6], [-41.4, 28.2]]) { seat(x, z); solid(x, z, 0.5); }
  const pots = [C.red, C.gold, C.rose].map((c) => stamp(A.planter(c))); [[-2.6, 5.2], [2.6, 5.2], [-2.8, 14.8], [2.8, 14.8], [-28.6, -3.6], [28.6, -7.2], [28.6, -2.2], [-28.8, 3.6], [4.4, -27.6], [16.4, -27.4], [-8, -27.6], [-16.6, -27.8], [-6, 24], [6.4, 24]].forEach(([x, z], i) => { pots[i % 3](x, z, { scale: 0.85 }); solid(x, z, 0.9); });
  const bins = stamp(A.bin()); for (const [x, z] of [[-7, 3.9], [17.6, -3.4], [-14, 15.2], [14.4, 15.2], [-28.4, -14]]) { bins(x, z); solid(x, z, 0.35); }
  const bushes = [bush({ w: 3, seed: 4 }), bush({ w: 2.8, seed: 9, flower: C.red, color: '#6f9a4e' }), bush({ w: 2.8, seed: 14, flower: C.gold })].map((p) => stamp(p, { cross: 'half', res: 0.9 }));
  let n = 0; const roomy = (x, z) => !onRoad(x, z, 3) && !onWater(x, z, 2.6) && Math.abs(z - RAIL) > 2 && !V.obstacles.some(([a, b, c]) => Math.hypot(x - a, z - b) < c + 1.1) && !(Math.abs(x) < 17 && z > 13 && z < 27) && !(x > 26 && x < 30) && !(x < -26 && x > -30) && !(x < -28 && z > 24) && !(x > 28 && z > 27.5) && !onRiver(x, z, 2) && !(x > 17 && x < 29 && z < -27) && !(Math.abs(x) < 4.5 && z > 32) && !(x > 42 && z > 15 && z < 29) && !inPit(x, z, 2.5) && !(x > 14 && x < 32 && z > 19 && z < 32);   // 2.6 off the lake keeps the shore path open for Bờm; the park, the old quarter, the river, the opera, the pitch and the market lay out their own
  for (let i = 0; i < 1500 && n < 26; i++) { const x = -52 + r() * 104, z = -40 + r() * 78; if (!inWorld(x, z, 0.94) || !roomy(x, z)) continue; bushes[n % 3](x, z, { scale: 0.6 + r() * 0.35, sway: 0.5 }); solid(x, z, 0.7); n++; }
  const lily = [lotus({ seed: 3 }), lotus({ seed: 8, bud: true, h: 1.6 })].map((p) => stamp(p)); for (let i = 0; i < 12; i++) { const a = i < 7 ? 2.2 + r() * 1.4 : 0.1 + r() * 0.9, k = 0.78 + r() * 0.14; lily[i % 3 ? 0 : 1](LAKE.x + Math.cos(a) * LAKE.rx * k, LAKE.z + Math.sin(a) * LAKE.rz * k, { scale: 0.65 + r() * 0.2, sway: 0.9 }); }
  { const put = (key, art, x, z, name, says, rad, o = {}) => { const h = once(art, x, z, o); H.glowing(h.group); solid(x, z, rad); V.places[key] = { key, name, h, says, mid: [x, 2.6, z], door: [x, z + 1.4], r: 1.8 }; return h; };
    put('bus', A.busStop(), 8.2, 5.8, 'Bến xe buýt', ['Xe số 9 sắp tới!', 'Xếp hàng nào!'], 1.6); put('metro', A.metroGate(), -15.4, 4.4, 'Lối xuống tàu điện', ['Tàu ngầm hướng hồ, mời xuống!'], 1.2); put('clock', A.clockPost(), 0, -18.4 + 1.6, 'Đồng hồ phố', ['Tích tắc! Nhanh nhanh kẻo trễ!'], 0.5);
    put('stage', A.stageBack(), -8.6, 22.4, 'Sân khấu', ['Một, hai, ba, thử mic!', 'Tối nay có hội đấy!'], 2.2); put('kem', A.cart(C.teal, 'KEM', C.rose), 14.2, -0.2 + 4.6, 'Xe kem', ['Kem mút đây!', 'Vị cốm hay vị dừa?'], 1); put('ngo', A.cart(C.coral, 'NGÔ', C.gold), -3.6, 16.4, 'Xe ngô nướng', ['Ngô nướng thơm lừng!'], 1);
    put('phun', A.fountain(), 2.8, 21, 'Đài phun nước', ['Rào rào... mát quá!'], 1.7); V.box = put('tu', A.switchBox(), -3.4, 21.6, 'Tủ điện', ['Tạch! Suỵt, đừng nghịch điện nhé.'], 0.6); }
  // the food stalls on the square
  [[8.4, 21.4, C.red, [C.red, C.gold, C.leaf], 'Hàng bún chả', ['Bún chả nướng than hoa!', 'Chả thơm nức mũi!']], [13.6, 22, C.teal, [C.rose, C.cream, C.mustard], 'Hàng chè', ['Chè sen mát lạnh!', 'Một cốc thập cẩm nhé!']]].forEach(([x, z, c, goods, name, says], i) => {
    const g = boxFold({ w: 4, d: 2.2, wallH: 2.4, roofH: 1, overhang: 0.6, paper: H.paper, seed: 60 + i, paints: { front: A.stall(goods), gable: (P) => { P.fill('#8a6a48'); P.felt(0.8); }, roof: A.awning(c) }, print: { pxPerUnit: 40 } }), h = H.popup(null, null, { x, z, yaw: PI, node: g, height: 3.4, level: true }); H.glowing(h.group); h.fixed = true;
    V.places['food' + i] = { key: 'food' + i, name, h, says, mid: [x, 2.4, z + 1.1], door: [x, z - 1.4], r: 2.2 }; for (const k of [-1.4, 0, 1.4]) solid(x + k, z + 1.1, 1.2); V.smokes.push([x - 0.8, 2.4, z - 0.2]); });
  V.smokes.push([-13.2, 3, 26.6], [-3.6, 2.2, 16.4]);

  // ---- the old quarter, south-east: five tube houses under tiled roofs, and the life of their pavement ---------------------------------------------
  [['HÀNG MÃ', '#e8c860', '#4f7f5a', C.lacquer, [C.red, C.gold, C.rose], 1, 0, 'Hàng mã', ['Đèn lồng, mặt nạ, đủ cả!', 'Trung thu sắp tới rồi!']], ['CÀ PHÊ TRỨNG', '#d9cfb0', '#6a4a2c', '#5a3d2a', ['#8a5a3c', C.cream, C.mustard], 0, 1, 'Cà phê trứng', ['Cà phê trứng béo ngậy!', 'Lên gác ngắm phố nhé!']], ['HÀNG BẠC', '#c9d6c0', '#3f6a7a', C.navy, ['#d8dcdc', C.gold, '#a9b1b3'], 0, 0, 'Hàng bạc', ['Nhẫn bạc chạm tay đây!', 'Vòng bạc cho bé nhé!']], ['Ô MAI', '#e6b9a0', '#4f7f5a', '#a8506a', [C.coral, '#8a3a2a', C.gold], 0, 1, 'Hàng ô mai', ['Ô mai mơ, ô mai sấu!', 'Nếm thử miếng gừng đi!']], ['TRANH GIẤY', '#efe3c4', '#7a4a2c', C.teal, [C.teal, C.red, C.gold], 1, 0, 'Tranh giấy', ['Tranh Đông Hồ đây!', 'Đám cưới chuột vui chưa!']]]
    .forEach(([name, wall, shutter, shop, goods, lantern, cage, title, says], i) => {
      const wallH = i % 2 ? 5.8 : 5.2, n = boxFold({ w: 3.7, d: 4, wallH, roofH: 1.5, overhang: 0.4, paper: H.paper, seed: 80 + i, paints: { front: A.oldFront({ wall, shutter, shop, name, goods, lantern, cage, seed: i + 3 }), gable: A.limeWall(wall, i), roof: tileRoof(i % 2 ? '#9a5238' : '#a8603e', 5) }, print: { pxPerUnit: 40 } }), back = new THREE.Mesh(n.userData.parts.front.geometry, n.userData.parts.front.material);
      back.rotation.y = PI; back.position.z = -4; back.castShadow = true; n.add(back); raise('P' + i, n, { x: 30.6 + i * 3.8, z: 33.6, w: 3.7, d: 4, h: wallH + 1.5, name: title, says });
    });
  { const prop = (key, art, x, z, name, says, rad, y = 1.2) => { const h = once(art, x, z); solid(x, z, rad); V.places[key] = { key, name, h, says, mid: [x, y, z], door: [x, z + 1.4], r: 1.5 }; return h; };
    prop('trada', A.teaStall(), 32.4, 35.4, 'Quán trà đá', ['Trà đá vỉa hè, mời ngồi!', 'Hai nghìn một cốc thôi!'], 0.7); once(A.chessTable(), 37, 35.6); solid(37, 35.6, 0.6);
    prop('xehoa', A.flowerBike(), 39.8, 37.4, 'Xe đạp chở hoa', ['Cúc họa mi đầu mùa đây!', 'Mua bó sen về cắm nhé!'], 0.9); prop('pho', A.phoPot(), 45.6, 34.8, 'Gánh phở', ['Phở gánh, nước ninh từ đêm!', 'Một bát tái lăn nhé!'], 0.8); V.smokes.push([45, 1.3, 34.8]);
    const sc = [A.scooter('#c9483e'), A.scooter('#3f6fb0')].map((a) => stamp(a)); [[39.4, 34.5, 0], [40.7, 34.6, 1], [42, 34.5, 0]].forEach(([x, z, i]) => { sc[i](x, z, { scale: 0.95 }); solid(x, z, 0.6); });
    const pole = once(A.elecPole(), 29.8, 36.4); once(A.elecPole(true), 43.6, 36.2); solid(29.8, 36.4, 0.3); solid(43.6, 36.2, 0.3);
    const wire = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 24; j++) for (const u of [j / 24, (j + 1) / 24]) wire.push(new THREE.Vector3(29.8 + 13.8 * u, 5.66 - i * 0.14 - 4 * (0.4 + i * 0.08) * u * (1 - u), 36.4 - 0.2 * u));   // the cables sag from pole to pole

  // ---- the morning park, south-west: a playground, a yard for the morning exercise, pigeons on the lawn, a kite over it all --------------------------------
    const pk = V.park = { pole, wires: new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: '#2a2624' })) }; H.scene.add(pk.wires);
    prop('slide', A.slide(), -32.6, 29.6, 'Cầu trượt', ['Trượt nào... vèo!', 'Xếp hàng lần lượt nhé!'], 1.5);
    const sw = prop('swing', A.swingFrame(), -31.6, 33.4, 'Xích đu', ['Đẩy cao nữa đi!', 'Bay lên tận mây!'], 1.7, 2);
    pk.swings = [['#e46a5a', '#3a2a20'], [C.gold, '#5a3a20']].map(([c, hair], i) => { const pv = new THREE.Group(), m = card('swing' + i, A.swingSeat(c, hair)); m.position.y = -2.75; pv.add(m); pv.position.set(i ? 0.75 : -0.75, 3.05, 0.05); sw.pivot.add(pv); return pv; });
    const ss = prop('seesaw', A.seesawBase(), -35.4, 34.4, 'Bập bênh', ['Lên nào, xuống nào!', 'Bên kia nặng hơn!'], 1.6, 0.8), pm = card('plank', A.seesawPlank()); pk.seesaw = new THREE.Group(); pm.position.y = -0.41; pk.seesaw.add(pm); pk.seesaw.position.set(0, 0.6, 0.04); ss.pivot.add(pk.seesaw);
    const gym = stamp(A.gymMachine()); for (const [x, z] of [[-48.6, 29.8], [-43.4, 29.6]]) { gym(x, z); solid(x, z, 0.7); }
    prop('xoi', A.cart(C.mustard, 'XÔI', '#efe0a0'), -30.4, 26.4, 'Xe xôi', ['Xôi xéo nóng hổi đây!', 'Thêm hành phi không cháu?'], 1, 2.2); V.smokes.push([-30.6, 2.2, 26.2]);
    // pigeons: one flock, each bird a standing and a flying card (park.js moves them)
    const flock = new THREE.Group(), pa = [A.pigeon(false), A.pigeon(true)]; pk.birds = Array.from({ length: 14 }, () => { const b = new THREE.Group(), st = card('pigeon0', pa[0]), fl = card('pigeon1', pa[1]), x = (r() - 0.5) * 3.4, z = (r() - 0.5) * 1.8; fl.visible = false; b.add(st, fl); b.scale.setScalar(1.25); b.position.set(x, 0, z); b.userData = { x, z, st, fl, up: 0, t: r() * 3 }; flock.add(b); return b; });
    const fh = H.popup(null, null, { x: -39.2, z: 31.2, node: flock, height: 0.6 }); V.places.chim = { key: 'chim', name: 'Đàn bồ câu', h: fh, says: ['Gù gù... gù gù...', 'Phành phạch!'], mid: [-39.2, 0.5, 31.2], door: [-39.2, 32.6], r: 1.8 };
    // the kite and its string, the shuttlecock: loose in the sky, moved by park.js
    pk.kite = new THREE.Group(); const km = card('kite', A.kite()); km.position.y = -1; pk.kite.add(km); pk.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 12 }, () => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: '#3a3026' })); pk.line.frustumCulled = false;
    pk.shuttle = new THREE.Group(); pk.shuttle.add(card('shuttle', A.shuttle())); H.scene.add(pk.kite, pk.line, pk.shuttle); }

  // ---- the river (east): a steel bridge where each avenue crosses it, maize on the far bank -------------------------------------------------------
  { const steel = A.truss(), tm = H.printed(steel[0], steel[1], { holes: steel[2] });
    for (const c of EW) { const [a, b] = river(c), x = (a + b) / 2; let h; for (const s of [-1, 1]) { h = H.popup(steel[0], steel[1], { materials: tm, holes: steel[2], x, z: c + s * 3.6, yaw: 0, order: 3 }); h.fixed = true; }
      V.places['cau' + c] = { key: 'cau' + c, name: 'Cầu sắt', h, says: ['Cầu thép trăm tuổi đấy!', 'Xe qua cầu rầm rầm!', 'Gió sông mát rượi!'], mid: [x, 1.4, c], door: [a - 1, c + 4.6], r: 2.6 }; }
    const maize = [1, 2].map((s) => stamp(A.corn(s), { cross: true }));
    for (let z = -30, i = 0; z < 25; z += 1.7, i++) { const x = river(z)[1] + 1.3; if (EW.some((c) => Math.abs(z - c) < 4.6) || Math.abs(z - RAIL) < 2.4) continue; tree(maize[i % 2](x, z, { scale: 0.62 + r() * 0.14, sway: 0.7 }), 'Bãi ngô ven sông', 'tree', x, z, 0.4); } }
  // ---- the opera house (north-east, under the railway), with posters and lamps on its forecourt ------------------------------------------------------------
  { const w = 8.6, d = 6, h = 6.4, g = box('opera', { w, d, h, front: A.operaWall(true), side: A.operaWall(false), roof: A.roofTop('plain', '#cfc0a0'), px: 34 }); both(g, 'operacrown', A.operaCrown(), h, -d * 0.42); g.userData.follow(1);
    raise('opera', g, { x: 22.9, z: -30.2, w, d, h: h + 3.4, name: 'Nhà hát lớn', says: ['Tối nay diễn nhạc kịch!', 'Mời quý khách vào chỗ ạ!', 'Đô rê mi pha son...'] });
    const post = stamp(A.poster()); for (const x of [20.4, 25.4]) { post(x, -29.1, { scale: 0.9 }); solid(x, -29.1, 0.5); } for (const x of [19.2, 26.6]) { lampArt(x, -28.6); solid(x, -28.6, 0.3); } }
  // ---- the street pitch between the two southern towers: two goals with nets cut through, and the ball (park.js kicks it about) ---------------------------------
  { const gl = A.goal(), gm = H.printed(gl[0], gl[1], { holes: gl[2] }), net = (z, yaw) => { const h = H.popup(gl[0], gl[1], { materials: gm, holes: gl[2], x: -0.25, z, yaw }); h.fixed = true; return h; };
    V.places.pitch = { key: 'pitch', name: 'Sân bóng phủi', h: net(34.3, 0), says: ['Sút đi! Vàooo!', 'Chuyền cho tớ với!', 'Thủ môn bắt dính!'], mid: [-0.25, 1, 37.3], door: [-0.25, 37.3], r: 2.6 }; net(40.4, PI);
    V.ball = new THREE.Group(); V.ball.add(card('ball', A.ball())); H.scene.add(V.ball); }
  // ---- the covered market (east, by the river) and its fruit tables ---------------------------------------------------------------------------------------------
  { const n = boxFold({ w: 4.2, d: 6, wallH: 3.3, roofH: 1.4, overhang: 0.45, paper: H.paper, seed: 91, paints: { front: A.marketFront, gable: A.limeWall('#e3cf9e', 9), roof: tileRoof('#7a8a84', 6) }, print: { pxPerUnit: 40 } }), back = new THREE.Mesh(n.userData.parts.front.geometry, n.userData.parts.front.material);
    back.rotation.y = PI; back.position.z = -6; back.castShadow = true; n.add(back); raise('cho', n, { x: 46.8, z: 23, w: 4.2, d: 6, h: 4.7, name: 'Chợ hoa quả', says: ['Cam Canh ngọt lịm đây!', 'Thanh long ruột đỏ mới về!', 'Mua nhiều chị bớt cho!'] });
    [C.red, C.teal, C.mustard].forEach((c, i) => { const x = 44.6 + i * 2.1; once(A.fruitStall(c), x, 25.3); solid(x, 25.3, 0.9); }); }
  buildCrossings(H, V, card);
  // flags before the bank and the hotel
  const flag = P2.drawnPiece((g, k) => { g.fillStyle = k(C.red); P2.draw2.rect(g, 0, 0, 2.9, 1.9, 0.04); g.fillStyle = k(C.gold); P2.draw2.poly(g, Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 2 * PI + PI / 2, q = i % 2 ? 0.22 : 0.56; return [1.45 + Math.cos(a) * q, 0.95 + Math.sin(a) * q]; })); }, { w: 6, h: 2, name: 'flag' }), pole = flagPole(7);
  for (const [x, z] of [[-17.6, -26.6 + 1.2], [19, 15.4 + 4], [-29, -16.8]]) { const h = once(pole, x, z, { yaw: 0.02, sway: 0.1 }), f = new THREE.Group(), m = card('flag', cards.has('flag') ? null : flag, 40); m.material.forEach?.((q) => { q.side = THREE.DoubleSide; }); f.add(m); f.position.set(0.05, 4.8, 0.08); h.pivot.add(f); V.flags.push({ f, x }); solid(x, z, 0.4); }

  // ---- the rest of the city, all round: cut-out blocks that face the viewer, and a paler skyline behind them -------------------------------------
  // (the ones before the park, the pitch and the old quarter stand low, so those stay in sight)
  const near = [0, 1, 2, 3].map((i) => stamp(A.skyline(10 + i, 6 + i * 0.9, ['#b9b39c', '#a8b5ac', '#c2a58e', '#a3aeb8'][i], i + 2), { res: 0.6 })), NR = 36;
  for (let i = 0; i < NR; i++) { const a = (i + 0.5) / NR * PI * 2, c = Math.cos(a), q = Math.sin(a), k = 1 / ((c / 59) ** 4 + (q / 47) ** 4) ** 0.25, x = c * k, z = -2 + q * k; if (onRoad(x, z, 3) || onRiver(x, z, 2.5)) continue; const h = near[i % 4](x, z, { scale: (0.85 + r() * 0.25) * (z > 30 && (Math.abs(x) > 24 || Math.abs(x) < 6) ? 0.45 : 1), order: 1 + r() }); if (i < 4) H.glowing(h.group); }
  const far = [0, 1, 2].map((i) => stamp(A.skyline(40 - i * 3, 12 + i * 2.5, ['#a9bab4', '#b3b9ae', '#9db2b6'][i], i + 12, true), { res: 0.35 }));
  for (let i = 0; i < 18; i++) { const a = (i + 0.5) / 18 * PI * 2, k = i % 2 ? 1 : 1.14, h = far[i % 3](Math.cos(a) * 76 * k, -2 + Math.sin(a) * 64 * k, { yaw: Math.atan2(-Math.cos(a) * 76, -Math.sin(a) * 64), level: true, order: r() }); h.fixed = true; if (i < 3) H.glowing(h.group); }
  V.rainbow = H.popup(...rainbow({ w: 38, h: 11 }), { x: 4, z: -33, yaw: 0, res: 0.7, level: true }); V.rainbow.manual = true; V.rainbow.group.visible = false;
  buildBitexco(H, V, card);   // last, so the scatter above is laid out as before

  /** Fold down whatever tall thing stands between the eye and (x, z), and stand it up again once it is out of the way. */
  V.unveil = (eye, x, z, wide) => {
    const dx = eye.x - x, dz = eye.z - z, d = Math.hypot(dx, dz) || 1;
    for (const t of V.towers) {
      if (t.h.broken || t.h.hold) continue;   // knocked down (stands up when the picture mends), or somebody waits on its roof
      const s = ((t.x - x) * dx + (t.z - z) * dz) / d, side = Math.abs((t.x - x) * dz - (t.z - z) * dx) / d, down = !!t.h.manual, slack = down ? 1.5 : 0;   // the slack keeps one on the edge from flapping
      const hide = wide !== null && s > 1 && s - t.r < d + 2 && side < t.r + wide + slack && 1.2 + (eye.y - 1.2) * Math.max(0, s - t.r - wide * 0.8) / d < t.top + slack * 0.5;
      if (hide !== down) { t.h.manual = hide; H.fold(t.h, !hide, 0); }
    }
  };
  return V;
}

// ---- the printed ground -----------------------------------------------------------------------------------------------------------
function ground(H, V) {
  V.sheet = H.printGround(({ g, X, Z, ppu, rnd, washes, torn, drifts, water }) => {
    const B = H.bounds, bar = (x0, x1, z0, z1, c) => { g.fillStyle = c; g.fillRect(X(x0), Z(z0), (x1 - x0) * ppu, (z1 - z0) * ppu); }, rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], oval = (cx, cz, rx, rz, k = 0.04) => Array.from({ length: 56 }, (_, i) => { const a = i / 56 * Math.PI * 2, q = 1 + k * Math.sin(a * 3 + 1) + k * 0.5 * Math.sin(a * 7); return [cx + Math.cos(a) * rx * q, cz + Math.sin(a) * rz * q]; });
    washes([C.pave, C.paveDark, mix(C.pave, C.cream, 0.5), mix(C.pave, C.lawn, 0.3)]);
    g.strokeStyle = rgba('#8d8066', 0.16); g.lineWidth = 1.2; for (let x = B.x0; x < B.x1; x += 1.4) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), Z(B.z1)); g.stroke(); } for (let z = B.z0; z < B.z1; z += 1.4) { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(X(B.x1), Z(z)); g.stroke(); }
    // lawns behind the fronts, the school yard, the building site, a car park
    for (const q of [[-54, -27, 24.6, 33], [-17, 17, -18.4, -14.2], [27, 33, 27.6, 40], [-27.5, -20, 34, 40], [28, 52, 4.6 - 0.4, 5.6 - 0.4], [-52, -28, 4.2, 5.2]]) torn(rect(...q), C.lawn);
    torn(rect(30, 50, 15.6, 27.4), '#c9a878'); g.fillStyle = rgba('#8a6a40', 0.25); for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(X(30.5 + rnd() * 19), Z(16 + rnd() * 11), (0.2 + rnd() * 0.7) * ppu, (0.1 + rnd() * 0.3) * ppu, rnd() * 3, 0, 7); g.fill(); }
    torn(rect(-52, -27.6, -17.4, -15.9), mix(C.pave, C.brick, 0.3));
    // the morning park: a loop of path round the lawn, the playground's soft mat, a brick yard for the morning exercise with a hopscotch in chalk
    torn(rect(-54, -27.5, 32, 37.6), C.lawn); torn(oval(-39.5, 31.2, 8.6, 4.9, 0.03), '#e3cda0'); torn(oval(-39.5, 31.2, 7.2, 3.6, 0.03), C.lawn); torn(rect(-37.6, -29.4, 28.2, 35.9), '#d98a5e'); torn(rect(-49.8, -42.2, 28.4, 34.6), mix(C.pave, C.brick, 0.35));
    g.lineWidth = 0.05 * ppu; g.strokeStyle = rgba('#7a4a30', 0.25); for (let z = 28.8; z < 34.6; z += 0.6) { g.beginPath(); g.moveTo(X(-49.8), Z(z)); g.lineTo(X(-42.2), Z(z)); g.stroke(); } g.lineWidth = 0.07 * ppu; g.strokeStyle = rgba('#fffaf0', 0.85); for (let i = 0; i < 6; i++) g.strokeRect(X(-48.6 + i * 0.75), Z(33.3), 0.75 * ppu, 0.75 * ppu);
    // the old quarter: worn red brick laid in courses before the houses
    torn(rect(28.9, 49.5, 33.4, 39.4), mix('#b8664a', C.pave, 0.45)); g.lineWidth = 0.04 * ppu; g.strokeStyle = rgba('#7a3a24', 0.22); for (let z = 33.7, row = 0; z < 39.4; z += 0.34, row++) { g.beginPath(); g.moveTo(X(28.9), Z(z)); g.lineTo(X(49.5), Z(z)); for (let x = 29 + (row % 2) * 0.35; x < 49.5; x += 0.7) { g.moveTo(X(x), Z(z)); g.lineTo(X(x), Z(z + 0.34)); } g.stroke(); }
    // the square: a fan of bricks
    torn(rect(-17, 17, 15.2, 25.8), mix('#d9a884', C.pave, 0.35)); g.save(); g.beginPath(); g.rect(X(-17), Z(15.2), 34 * ppu, 10.6 * ppu); g.clip(); for (let k = 1; k < 22; k++) { g.strokeStyle = rgba(k % 2 ? '#a5644a' : '#f4e3c4', 0.4); g.lineWidth = 0.34 * ppu; g.beginPath(); g.arc(X(2.8), Z(21), k * 0.95 * ppu, 0, 7); g.stroke(); } g.restore();
    // the park round the lake
    torn(oval(0, -7, 19.2, 11.6, 0), C.lawn); torn(oval(0, -7, 17.6, 9.9, 0.01), '#e3cda0'); g.strokeStyle = rgba('#b08a5a', 0.4); g.lineWidth = 0.08 * ppu; for (const k of [16.4, 17]) { g.beginPath(); g.ellipse(X(0), Z(-7), k * ppu, (k - 7.7) * ppu, 0, 0, 7); g.stroke(); }
    for (const q of [[-2, 2, 2, 7], [-17, -13.6, 0, 6.5], [16, 20, -9.4, -6.6], [-20, -16, -7.4, -4.8], [-1.6, 1.6, -18.5, -15.6]]) torn(rect(...q), '#e3cda0');
    water(oval(LAKE.x, LAKE.z, LAKE.rx, LAKE.rz, 0.015), { colors: [C.lake, C.lakeDeep], rim: '#d8c9a6', marks: 'ripples', markColor: rgba(C.foam, 0.5), density: 0.7 });
    for (let k = 0; k < 40; k++) { const a = rnd() * 6.28, q = 0.6 + rnd() * 0.32, R = (0.25 + rnd() * 0.32) * ppu; g.fillStyle = rnd() < 0.5 ? C.leafDark : C.leaf; g.beginPath(); g.ellipse(X(LAKE.x + Math.cos(a) * LAKE.rx * q), Z(LAKE.z + Math.sin(a) * LAKE.rz * q), R, R * 0.75, 0, rnd() * 6, rnd() * 6 + 5.7); g.fill(); }
    for (const i of ISLES) { torn(oval(i.x, i.z, i.rx + 0.25, i.rz + 0.25, 0.03), '#d9c79a'); torn(oval(i.x, i.z, i.rx, i.rz, 0.03), C.lawn); }
    // the Bitexco garden: a lawn, a pale path round the tower, paving under it, pink petals fallen on the grass
    { const [x0, x1, z0, z1] = BX.plaza, [rx, rz] = BX.ring; torn(rect(x0, x1, z0, z1), C.lawn); torn(oval(BX.x, BX.z, rx + 1, rz + 0.9, 0.01), '#e6d9bc'); torn(oval(BX.x, BX.z, rx - 0.9, rz - 0.9, 0.01), mix(C.lawn, '#b8cf7a', 0.4)); torn(oval(BX.x, BX.z, BX.pod[0] + 0.8, BX.pod[1] + 0.8, 0.01), mix('#e8e0cc', C.pave, 0.3));
      for (let i = 0; i < 260; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); g.fillStyle = rgba(rnd() < 0.6 ? '#f3a6c4' : '#fff0f5', 0.75); g.beginPath(); g.ellipse(X(x), Z(z), (0.08 + rnd() * 0.1) * ppu, (0.05 + rnd() * 0.06) * ppu, rnd() * 3, 0, 7); g.fill(); } }
    // the opera's forecourt, the market yard, the street pitch; the river and the maize bank beyond it
    torn(rect(18.2, 27.6, -30.6, -27.6), mix('#e8dcc0', C.pave, 0.3)); g.lineWidth = 0.04 * ppu; g.strokeStyle = rgba('#9a8a6a', 0.3); for (let x = 18.6; x < 27.6; x += 0.9) { g.beginPath(); g.moveTo(X(x), Z(-30.6)); g.lineTo(X(x), Z(-27.6)); g.stroke(); }
    torn(rect(43.4, 50, 16.4, 28.4), mix('#c8b89a', C.pave, 0.4));
    torn(rect(-2.6, 2.1, 33.6, 41), '#5f9a4a'); for (let i = 0; i < 7; i += 2) bar(-2.45, 1.95, 33.8 + i, 34.8 + i, rgba('#8fc06a', 0.35)); g.strokeStyle = rgba('#fbfbf2', 0.9); g.lineWidth = 0.08 * ppu; g.strokeRect(X(-2.45), Z(33.8), 4.4 * ppu, 7 * ppu); g.strokeRect(X(-1.45), Z(33.8), 2.4 * ppu, 1.2 * ppu); g.strokeRect(X(-1.45), Z(39.6), 2.4 * ppu, 1.2 * ppu); g.beginPath(); g.moveTo(X(-2.45), Z(37.3)); g.lineTo(X(1.95), Z(37.3)); g.stroke(); g.beginPath(); g.arc(X(-0.25), Z(37.3), 0.9 * ppu, 0, 7); g.stroke();
    const zs = Array.from({ length: 48 }, (_, i) => -50 + i * 2), band = (a, b) => [...zs.map((z) => [river(z)[0] - a, z]), ...zs.map((z) => [river(z)[1] + b, z]).reverse()];   // the river, widened (or narrowed) on either bank
    torn(band(-5, 4), mix(C.lawn, '#c9b878', 0.25));   // the maize bank on the far side
    water(band(0, 0), { colors: ['#7ab0a0', '#4f8a80'], rim: '#cdbf96', rimPts: band(0.4, 0.3), deepPts: band(-1.4, -1.2), marks: 'ripples', markColor: rgba(C.foam, 0.45), density: 0.6 });
    // the avenues: pavement edge, tarmac, lines
    const roads = (m, c, f) => { for (const z of EW) torn(rect(B.x0, B.x1, z - ROAD - m, z + ROAD + m), c, f); for (const x of NS) torn(rect(x - ROAD - m, x + ROAD + m, B.z0, B.z1), c, f); };
    roads(KERB, mix(C.kerb, C.pave, 0.55), 'rgba(0,0,0,0)'); roads(0.22, C.kerb, 'rgba(90,80,60,0.35)'); roads(0, C.road, 'rgba(0,0,0,0)');
    for (const z of EW) bar(B.x0, B.x1, z - ROAD, z + ROAD, C.road); for (const x of NS) bar(x - ROAD, x + ROAD, B.z0, B.z1, C.road);
    g.fillStyle = rgba('#3f4348', 0.1); for (let i = 0; i < 700; i++) { const ew = rnd() < 0.5, u = rnd(), o = (rnd() - 0.5) * 6, x = ew ? B.x0 + u * 144 : NS[i % 2] + o, z = ew ? EW[i % 2] + o : B.z0 + u * 140; g.beginPath(); g.ellipse(X(x), Z(z), (0.3 + rnd()) * ppu, (0.2 + rnd() * 0.5) * ppu, 0, 0, 7); g.fill(); }
    const clearX = (x) => NS.some((c) => Math.abs(x - c) < 6.4), clearZ = (z) => EW.some((c) => Math.abs(z - c) < 6.4), paint = '#f3e7c4';
    for (const z of EW) for (let x = B.x0; x < B.x1; x += 2.2) if (!clearX(x) && !clearX(x + 1.2)) { bar(x, x + 1.2, z - 0.09, z + 0.09, C.gold); } for (const x of NS) for (let z = B.z0; z < B.z1; z += 2.2) if (!clearZ(z) && !clearZ(z + 1.2)) bar(x - 0.09, x + 0.09, z, z + 1.2, C.gold);
    for (const s of [-1, 1]) { for (const z of EW) for (const x of NS) { bar(x + s * 6.2 - 0.12, x + s * 6.2 + 0.12, s > 0 ? z - ROAD + 0.1 : z + 0.1, s > 0 ? z - 0.1 : z + ROAD - 0.1, paint); bar(s > 0 ? x + 0.1 : x - ROAD + 0.1, s > 0 ? x + ROAD - 0.1 : x - 0.1, z + s * 6.2 - 0.12, z + s * 6.2 + 0.12, paint); } }
    for (const q of ZEBRAS) { const w = q.x1 - q.x0, d = q.z1 - q.z0; if (q.over === 'ns') for (let i = 0; i < 7; i++) bar(q.x0 + (i + 0.2) * w / 7, q.x0 + (i + 0.75) * w / 7, q.z0, q.z1, paint); else for (let i = 0; i < 7; i++) bar(q.x0, q.x1, q.z0 + (i + 0.2) * d / 7, q.z0 + (i + 0.75) * d / 7, paint); }
    const dry = (px, py) => { const x = px / ppu + B.x0, z = py / ppu + B.z0; return !onWater(x, z, 0.4) && !onRoad(x, z, 0.3); };
    const green = (x, z) => ((x / 19) ** 2 + ((z + 7) / 11.4) ** 2 < 1 && (x / 17.8) ** 2 + ((z + 7) / 10.1) ** 2 > 1) || (x < -27 && z > 24.6 && z < 37.6 && !(x > -37.6 && z > 28.2 && z < 35.9) && !(x > -49.8 && x < -42.2 && z > 28.4 && z < 34.6));
    drifts((x, y) => { if (!dry(x, y)) return; if (green(x / ppu + B.x0, y / ppu + B.z0)) { g.strokeStyle = rgba(rnd() < 0.5 ? C.leaf : C.leafDark, 0.5); g.lineWidth = 2; g.beginPath(); for (const k of [-1, 0, 1]) { g.moveTo(x + k * 2, y); g.lineTo(x + k * 4, y - 6 - rnd() * 4); } g.stroke(); } else if (rnd() < 0.12) { g.fillStyle = [C.gold, '#b98a4a', C.lilac, C.leafLight][Math.floor(rnd() * 4)]; g.beginPath(); g.ellipse(x, y, 3.2, 1.8, rnd() * 3, 0, 7); g.fill(); } }, { n: 9000 });
  }, { ppu: 24 });
}
