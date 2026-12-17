// Tết: a season laid over the village and taken off again. Peach blossom, kumquats, the New Year pole, red couplets and bunting;
// the pot of bánh chưng on its fire, the scholar writing characters, the lion dance, and fireworks at midnight. Nothing is built until
// it is first switched on, and nothing here stands in anybody's way (no obstacles).
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import * as A from './art.js';
import * as K from './cast.js';
import { ART } from './furniture.js';
import { MOVES } from './estates.js';
import { buildShow } from './city/show.js';
import { kept, keep } from './device.js';
import { SITE, dialog, framed, show as hand, toast } from './share.js';

const { C, words } = A, { draw2: D, drawnPiece, rng, fillLimb, fillLeaf } = P2, $ = (id) => document.getElementById(id);
/** Mồng Một Tết, by the lunar calendar of Vietnam. */
export const DAYS = [['2027-02-06', 'Đinh Mùi'], ['2028-01-26', 'Mậu Thân'], ['2029-02-13', 'Kỷ Dậu'], ['2030-02-02', 'Canh Tuất'], ['2031-01-23', 'Tân Hợi'], ['2032-02-11', 'Nhâm Tý']];
/** The Tết nearest ahead (or up to ten days past): { name, year, left } in whole days, left < 0 once it has begun. */
export function nextTet(now = new Date()) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  for (const [day, name] of DAYS) { const left = Math.round((Date.parse(day) - today) / 864e5); if (left >= -10) return { name, year: +day.slice(0, 4), left }; }
  return null;   // shortcut: the table ends in 2032, then Tết no longer switches itself on; add years when they are near
}
const CHARS = [['福', 'Phúc', 'Phúc lộc đầy nhà'], ['祿', 'Lộc', 'Làm ăn phát đạt'], ['壽', 'Thọ', 'Ông bà khỏe mạnh, sống lâu'], ['安', 'An', 'Cả năm bình an'], ['財', 'Tài', 'Tiền vào như nước'], ['德', 'Đức', 'Ăn ở có đức, con cháu được nhờ'], ['心', 'Tâm', 'Giữ lòng ngay thẳng'], ['忍', 'Nhẫn', 'Một điều nhịn, chín điều lành'], ['學', 'Học', 'Học hành tấn tới'], ['孝', 'Hiếu', 'Kính trên nhường dưới']];
const WISHES = ['Chúc mừng năm mới!', 'An khang thịnh vượng nhé!', 'Năm mới thêm tuổi mới!', 'Tết này vui quá!', 'Chúc cả nhà vạn sự như ý!', 'Mời vào ăn miếng bánh chưng!'], BLOOM = ['#f7a8bd', '#f07a9a', '#ffd6df'];

// ---- the drawings ---------------------------------------------------------------------------------------------------------------
/** Many shapes cut as ONE sheet: in a drawn piece every fill is a layer of its own, and a tree of a thousand petals took seconds. */
const sheet = (g, draw) => { const p = new Path2D(); draw({ beginPath() {}, closePath: () => p.closePath(), moveTo: (x, y) => p.moveTo(x, y), lineTo: (x, y) => p.lineTo(x, y), fill() {}, ellipse: (x, y, a, b) => { p.moveTo(x + a, y); p.ellipse(x, y, a, b, 0, 0, Math.PI * 2, true); }, arc: (x, y, a) => { p.moveTo(x + a, y); p.arc(x, y, a, 0, Math.PI * 2, true); } }); g.fill(p); };
const peach = (seed) => drawnPiece((g, ink) => {   // bare dark twigs, crowded with blossom
  const r = rng(seed), tips = []; g.fillStyle = ink('#5b3a2c');
  const grow = (g, x, y, a, l, w, n) => { const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; fillLimb(g, x, y, (x + x1) / 2 + (r() - 0.5) * l * 0.25, (y + y1) / 2, x1, y1, w, w * 0.62); if (n) for (const s of [-1, 0.15, 1]) if (n > 1 || r() < 0.85) grow(g, x1, y1, a + s * (0.42 + r() * 0.22), l * (0.66 + r() * 0.14), w * 0.6, n - 1); tips.push([x1, y1], [(x + x1) / 2, (y + y1) / 2]); };
  sheet(g, (p) => grow(p, 0, 0, Math.PI / 2, 1.2, 0.34, 4));
  const all = tips.filter(([, y]) => y > 1.3).flatMap(([x, y]) => [0, 1].map(() => [x + (r() - 0.5) * 0.5, y + (r() - 0.5) * 0.44, 0.13 + r() * 0.07]));   // colour by colour: every change of ink is one more sheet of paper to cut
  ['#f48fab', '#fbb9cb', '#ffe0e8'].forEach((c, q) => { g.fillStyle = ink(c); sheet(g, (p) => all.forEach(([x, y, R], i) => { if (i % 3 === q) for (let k = 0; k < 5; k++) D.ell(p, x + Math.cos(k * 1.257) * R, y + Math.sin(k * 1.257) * R, R * 0.85, R * 0.85); })); });
  g.fillStyle = ink('#c0325a', 'print'); sheet(g, (p) => all.forEach(([x, y, R]) => D.ell(p, x, y, R * 0.4, R * 0.4)));
}, { w: 7.4, h: 6, name: 'peach ' + seed });
const kumquat = () => drawnPiece((g, ink) => { const r = rng(5); g.fillStyle = ink('#3f7d4c'); D.poly(g, [[-1.05, 0.95], [1.05, 0.95], [0.72, 2], [0.12, 3.05], [-0.12, 3.05], [-0.72, 2]]); for (let i = 0; i < 20; i++) D.ell(g, (r() - 0.5) * 1.9 * (1 - i / 26), 1 + i * 0.1, 0.24, 0.2); g.fillStyle = ink('#f29a2e', 'print'); for (let i = 0; i < 34; i++) { const y = 1.02 + r() * 1.75; D.ell(g, (r() - 0.5) * 1.75 * (1.2 - (y - 1) / 2.1), y, 0.1, 0.11); } g.fillStyle = ink('#37597a'); D.poly(g, [[-0.46, 0], [0.46, 0], [0.62, 1], [-0.62, 1]]); g.fillStyle = ink('#f4efe0', 'print'); D.rect(g, -0.56, 0.6, 1.12, 0.1); D.ell(g, 0, 0.36, 0.2, 0.15); }, { w: 2.8, h: 3.3, name: 'kumquat' });
const neu = () => drawnPiece((g, ink) => {        // the New Year pole: a bamboo with its leaves left on at the top, and what keeps bad spirits off
  g.fillStyle = ink('#7f9a4c'); fillLimb(g, 0, 0, 0.1, 5, 0.9, 9.6, 0.24, 0.1); for (const [x, y, a, l] of [[0.3, 7.4, 0.5, 1.3], [0.3, 7.6, 2.5, 1.1], [0.6, 8.6, 0.2, 1.4], [0.6, 8.7, 2.7, 1.2], [0.9, 9.5, 0.9, 1.2], [0.9, 9.5, 2.2, 1], [0.9, 9.5, -0.3, 1.1]]) fillLeaf(g, x, y, l, a, 0.26);
  g.strokeStyle = ink('#7a4a2c'); g.lineWidth = 0.07; g.beginPath(); g.arc(0.2, 6.6, 0.62, 0, 7); g.stroke(); g.fillStyle = ink(C.red); for (const [x, y] of [[0.8, 6.2], [-0.4, 6.2]]) { D.rect(g, x - 0.13, y - 1.2, 0.26, 1.2); } D.ell(g, 0.2, 5.8, 0.26, 0.3); g.fillStyle = ink(C.gold, 'print'); for (const [x, y] of [[0.8, 5.7], [-0.4, 5.7], [0.2, 5.8]]) D.ell(g, x, y, 0.1, 0.12);
}, { w: 5, h: 11, name: 'cay neu' });
const couplet = (text) => [[[-0.5, 0], [0.5, 0], [0.5, 3.3], [-0.5, 3.3]], (P) => { P.fill(C.gold); P.layer((g) => D.rect(g, -0.42, 0.08, 0.84, 3.14), '#c62f1e', { lip: 0.5 }); P.draw((g) => { const w = text.split(' '); w.forEach((s, i) => words(g, s, 0, 3.0 - (i + 0.2) * 3 / w.length, 0.3, '#f9e39a')); }); }];
const arch = () => drawnPiece((g, ink) => { g.fillStyle = ink('#a98a4c'); for (const s of [-1, 1]) D.rect(g, s * 4.7 - 0.11, 0, 0.22, 5.9); g.fillStyle = ink(C.gold); D.rect(g, -4.8, 4.55, 9.6, 1.1, 0.06); g.fillStyle = ink('#c62f1e', 'print'); D.rect(g, -4.68, 4.65, 9.36, 0.9, 0.04); for (const s of [-1, 1]) { g.fillStyle = ink(C.red); D.ell(g, s * 4.7, 4.1, 0.36, 0.42); g.fillStyle = ink(C.gold, 'print'); D.rect(g, s * 4.7 - 0.2, 4.45, 0.4, 0.08); D.rect(g, s * 4.7 - 0.2, 3.7, 0.4, 0.08); } }, { w: 11, h: 6.2, name: 'new year banner' })
  .map((q, i) => (i ? (P) => { q(P); P.draw((g) => words(g, 'CHÚC MỪNG NĂM MỚI', 0, 5.1, 0.66, '#fbe69a')); } : q));
const pot = () => drawnPiece((g, ink) => {        // a big iron pot of cakes on three bricks, the fire under it
  g.fillStyle = ink('#8a4a30'); for (const x of [-1.05, 0, 1.05]) D.rect(g, x - 0.24, 0, 0.48, 0.62, 0.04); g.fillStyle = ink('#f08a34'); for (const [x, l] of [[-0.62, 0.8], [-0.2, 1], [0.3, 0.9], [0.7, 0.8]]) fillLeaf(g, x, 0.05, l, Math.PI / 2, 0.3); g.fillStyle = ink('#f7cf52', 'print'); for (const [x, l] of [[-0.5, 0.5], [0.05, 0.6], [0.55, 0.5]]) fillLeaf(g, x, 0.05, l, Math.PI / 2, 0.18);
  g.fillStyle = ink('#3c3a3a'); D.poly(g, [[-1.25, 0.6], [1.25, 0.6], [1.35, 2.1], [-1.35, 2.1]]); D.rect(g, -1.6, 1.6, 3.2, 0.18, 0.08); g.fillStyle = ink('#57534f', 'print'); D.rect(g, -1.28, 1.96, 2.56, 0.14); for (const [x, t] of [[-0.8, 0], [-0.05, 0.06], [0.72, -0.03]]) { g.fillStyle = ink('#4f7f3e'); D.rect(g, x - 0.36, 2.0 + t, 0.72, 0.62, 0.05); g.fillStyle = ink('#d9c98a', 'print'); D.rect(g, x - 0.04, 2.02 + t, 0.08, 0.58); D.rect(g, x - 0.34, 2.28 + t, 0.68, 0.07); }
}, { w: 3.6, h: 2.9, name: 'banh chung' });
const stall = () => drawnPiece((g, ink) => { g.fillStyle = ink('#a98a4c'); for (const x of [-1.9, 1.75]) D.rect(g, x, 0, 0.15, 3.3); D.rect(g, -2, 3.05, 4, 0.12); g.fillStyle = ink('#c62f1e'); for (const x of [-1.2, 0, 1.2]) D.rect(g, x - 0.48, 1.35, 0.96, 1.75); }, { w: 4.4, h: 3.5, name: 'calligraphy stall' }).map((q, i) => (i ? (P) => { q(P); P.draw((g) => { for (const [x, t] of [[-1.2, 'Phúc'], [0, 'Lộc'], [1.2, 'Thọ']]) words(g, t, x, 2.24, 0.31, '#1f1714'); }); } : q));
const desk = () => drawnPiece((g, ink) => { g.fillStyle = ink('#7a4a2c'); D.rect(g, -0.9, 0.4, 1.8, 0.14); for (const x of [-0.8, 0.68]) D.rect(g, x, 0, 0.12, 0.42); g.fillStyle = ink('#c62f1e'); D.rect(g, -0.5, 0.54, 0.9, 0.07); g.fillStyle = ink('#22201f'); D.rect(g, 0.5, 0.54, 0.3, 0.16, 0.03); }, { w: 2.2, h: 0.9, name: 'writing desk' });

MOVES.viet = (a) => [1.15 + 0.22 * Math.sin(a.life * 3.1) * Math.max(0, Math.sin(a.life * 0.8)), 0.9, 1.5, 1.35, -0.06, -0.62];            // sitting on the mat, the brush going up and down
MOVES.canhbep = (a) => [1.0 + 0.25 * Math.sin(a.life * 1.3), 0.7, 1.5, 1.35, -0.1, -0.62];
MOVES.vaytay = (a) => [2.3 + 0.5 * Math.sin(a.life * 7), 0.4, 0, 0, 0, Math.abs(Math.sin(a.life * 5)) * 0.22];

/** The red paper with a character on it, as a picture to keep. */
function writeOut([han, name, wish], tet) {
  const w = 900, h = 1180, { c, g, b } = framed(w, h), red = g.createRadialGradient(w / 2 + b, h * 0.42, 60, w / 2 + b, h * 0.45, h * 0.7); red.addColorStop(0, '#d63a24'); red.addColorStop(1, '#a81f14'); g.fillStyle = red; g.fillRect(b, b, w, h);
  const r = rng(Date.now() % 9973); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${i % 2 ? '255,214,120' : '60,0,0'},${0.1 + r() * 0.16})`; g.fillRect(b + r() * w, b + r() * h, 1 + r() * 3, 1 + r() * 3); }   // gold-flecked paper
  g.strokeStyle = '#e9bd55'; g.lineWidth = 5; g.strokeRect(b + 34, b + 34, w - 68, h - 68); g.save(); g.translate(b + w / 2, b + 450); g.rotate(Math.PI / 4); g.lineWidth = 7; g.strokeRect(-285, -285, 570, 570); g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#17100c'; g.shadowColor = 'rgba(255,220,130,.5)'; g.shadowBlur = 10; g.font = "700 430px 'Kaiti SC', 'KaiTi', 'BiauKai', 'DFKai-SB', 'Songti SC', 'Noto Serif CJK SC', 'Noto Serif SC', 'SimSun', serif"; g.fillText(han, b + w / 2, b + 462); g.shadowBlur = 0;
  g.fillStyle = '#ffe9a8'; g.font = "italic 700 92px Georgia, 'Noto Serif', serif"; g.fillText(name, b + w / 2, b + 930); g.font = "400 38px Georgia, 'Noto Serif', serif"; g.fillText(wish, b + w / 2, b + 1014); g.font = "400 25px Georgia, 'Noto Serif', serif"; g.fillText(`Xuân ${tet.name} ${tet.year} · ${SITE}`, b + w / 2, b + 1090);
  hand(c, 'xin-chu', `Chữ ${name}: ${wish}. Chúc mừng năm mới!`);
}

const STALL = [-1, -5.9], FIRE = [3, -3.2], GLOW = [3, 2.4, -1.4];
export function buildTet({ H, V, env, cast, cam, sky, sound, say, book }) {
  const { actors, fold, add, label } = cast, tet = nextTet(), q = new URLSearchParams(location.search).get('tet'); let built = null, busy = false, on = false, last = env.hour, rockets = 0, next = 0, fall = 0, beat = 0, saw = 0;
  const btn = $('tet'); if (!tet) { btn.hidden = true; return { step() {}, touched: () => false, wish: () => null, on: false }; }

  /** One thing at a time with a frame between, so the village keeps moving while it is dressed. */
  async function build() {
    const cards = [], rest = () => new Promise((r) => setTimeout(r, 16)), put = async ([pts, paint], list, o = {}) => { const materials = H.printed(pts, paint, { cross: !!o.cross, res: o.res || 1 }); for (const [x, z, s = 1, more = {}] of list) { const h = H.popup(pts, paint, { materials, x, z, scale: s, ...o, ...more }); h.manual = true; h.group.visible = false; cards.push(h); } await rest(); };
    await put(peach(3), [[-11.2, -15.6, 1.05], [4, -15.2, 0.95], [41.2, -6.4, 0.95], [77, -27, 1.05], [134.2, -24.4, 0.9]], { sway: 0.5 }); await put(peach(11), [[-25.4, -1.4, 0.9], [16.8, -4.6, 0.85], [91, -27, 1.05], [141.8, -24.4, 0.9], [-2.2, 17.4, 1]], { sway: 0.5 });
    await put(kumquat(), [[-7.6, -15.7], [-0.4, -15.7], [6.9, -6.1, 0.8], [11.5, -6.4, 0.8], [135.4, -28.4], [140.6, -28.4], [101.8, -28.6, 0.8], [81.4, -29.4], [86.6, -29.4]], { sway: 0.2 });
    await put(neu(), [[-9.9, -10.6], [114.2, -23.4, 0.9]], { sway: 0.5 }); await put(arch(), [[-4, -10.3]], { level: true }); await put(couplet('Thịt mỡ dưa hành câu đối đỏ'), [[-5.9, -16.2]], { level: true }); await put(couplet('Cây nêu tràng pháo bánh chưng xanh'), [[-2.1, -16.2]], { level: true });
    await put(stall(), [[STALL[0], STALL[1] - 1]], { level: true }); await put(desk(), [[STALL[0] + 0.95, STALL[1] + 0.25]], { level: true }); await put(pot(), [FIRE]); H.glowing(cards.at(-1).group); await put(ART.thoc(), [[FIRE[0] + 2.7, FIRE[1] - 0.6, 0.8]]);
    // strings of little flags from the eaves to the banner
    const pts = []; for (const [a, b] of [[[-10.4, 5.4, -14.2], [-8.7, 5.7, -10.3]], [[-8.7, 5.7, -10.3], [-4, 6.2, -14.4]], [[-4, 6.2, -14.4], [0.7, 5.7, -10.3]], [[0.7, 5.7, -10.3], [2.6, 5.4, -14.2]]]) for (let i = 0; i < 13; i++) { const u = (i + 0.5) / 13; pts.push(a.map((v, k) => v + (b[k] - v) * u - (k === 1 ? Math.sin(u * Math.PI) * 0.7 : 0))); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.22, 0, 0, 0.22, 0, 0, 0, -0.5, 0], 3)); geo.computeVertexNormals(); const flags = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), pts.length), col = [C.red, C.gold, '#3f7d5c', '#37597a', '#e98aa1'].map((c) => new THREE.Color(c)); flags.frustumCulled = false; flags.castShadow = true; pts.forEach((p, i) => flags.setColorAt(i, col[i % 5])); H.scene.add(flags);
    // the people of the season: they are folded away with it
    const who = async (P, x, z, name, o) => { const a = label(add(P, x, z, { story: true, inside: true, nightHome: false, shelterAt: 2, still: true, area: [x, x, z, z], ...o }), name); a.hidden = a.h.manual = true; H.fold(a.h, false, 0); a.tet = true; await rest(); return a; }, man = (n, o) => K.person(H, n, { scale: 1.16, ...o }), kid = (n, o) => { const P = K.person(H, n, o); P.scale = 0.86; return P; };
    const people = [
      await who(man('ongdo', { shirt: '#2f2a30', pants: '#efe6d2', hat: 'cu', tool: K.tools.so }), ...STALL, 'Ông đồ viết chữ', { act: 'viet', look: 1, does: 'chu', says: ['Đầu xuân xin chữ, cả năm may mắn.'] }),
      await who(man('banhba', { shirt: '#6b4a3a', pants: '#2f2826', skirt: true, hat: 'khan' }), FIRE[0] - 2.1, FIRE[1] + 0.2, 'Bà canh nồi bánh', { act: 'canhbep', look: 1, does: 'banh', says: ['Bánh luộc từ chiều, sáng mai mới vớt.', 'Ngồi đây cho ấm, bà kể chuyện Lang Liêu.', 'Lá dong xanh, gạo nếp mới, đỗ, thịt, hành... đủ cả.'] }),
      await who(kid('banhbe', { shirt: '#c43c2a', pants: '#37597a', hat: 'trai' }), FIRE[0] + 1.9, FIRE[1] + 0.5, 'Bé chờ bánh chín', { act: 'canhbep', look: -1, does: 'banh', says: ['Bà ơi, chín chưa ạ?', 'Bà gói riêng cho cháu cái bánh bé xíu!'] }),
      await who(kid('lixi1', { shirt: '#d8321f', pants: '#8e1f16', hat: 'bun' }), -7.4, -8.6, 'Bé áo đỏ', { act: 'vaytay', does: 'lixi', says: ['Cháu chúc bác năm mới mạnh khỏe ạ!', 'Cháu cảm ơn bác ạ!'] }), await who(kid('lixi2', { shirt: '#d8321f', pants: '#2f2826', hat: 'trai' }), 1.5, -8.8, 'Bé áo đỏ', { act: 'vaytay', does: 'lixi', says: ['Chúc cô chú tiền vào như nước ạ!', 'Con để dành mua diều!'] }),
      await who(man('ongdia', { shirt: '#f2c14a', pants: '#c43c2a', hat: 'khan', tool: K.tools.fan, sash: C.red }), -7.8, -12.2, 'Ông Địa', { act: 'vaytay', dance: 1, does: 'lan', says: ['Tùng cắc tùng cắc! Lân vào nhà, lộc vào nhà!'] }), await who(K.lion(H), -4, -12.4, 'Con lân', { act: 'lan', dance: 2, does: 'lan', says: ['Tùng! Cắc! Tùng tùng cắc!'] })];
    for (const a of people) if (a.dance) a.drive = (dt) => { const s = a.life * 0.55, k = a.dance === 2 ? 0 : 1.5, x = -4 + Math.sin(s + k) * 3.6, z = -12.5 + Math.sin((s + k) * 2) * 0.9; a.head = [x - a.pos.x || 0.01, 0]; a.ph += Math.hypot(x - a.pos.x, z - a.pos.z) * 2.6; a.pos.x = x; a.pos.z = z; a.mode = 'walk'; };
    return { cards, people, flags, pts, show: buildShow(H, (n, x, z) => sound.play(n, { at: [x, z], k: n === 'boom' ? 0.45 : 0.3, reach: 80 })), o: new THREE.Object3D() };
  }

  async function set(yes, tell = true) {
    if (yes === on || busy) return; if (yes && !built) { busy = true; built = await build(); busy = false; } on = env.tet = yes; V.lamps = on ? [...V.lamps, GLOW] : V.lamps.filter((q) => q !== GLOW); if (built) { for (const h of built.cards) { h.manual = !on; if (on) h.group.visible = true; if (!env.folded) H.fold(h, on, on ? Math.random() * 0.6 : 0); } if (!on) for (const a of built.people) fold(a, false); }
    btn.setAttribute('aria-pressed', on); btn.title = btn.ariaLabel = on ? 'Cất Tết đi' : 'Đón Tết'; if (on) document.body.dataset.tet = `Tết ${tet.name}`; else delete document.body.dataset.tet; keep({ tet: yes });
    if (tell) { toast(!on ? 'Làng trở lại ngày thường.' : tet.left > 0 ? `Còn ${tet.left} ngày nữa là Tết ${tet.name} ${tet.year}!\nLàng dựng nêu, gói bánh, đợi giao thừa.` : `Chúc mừng năm mới ${tet.name}!`); if (on) for (const [n, wait] of [['drum', 0], ['drum', 0.3], ['cymbal', 0.6], ['drum', 0.9]]) sound.play(n, { k: 0.35, wait }); }
  }
  btn.onclick = async () => { const go = !on; btn.disabled = true; if (go && !built) toast('Đang bày Tết...'); await set(go); if (go) cam.home(); btn.disabled = false; };

  // ---- asking the scholar for a character ------------------------------------------------------------------------------------------------
  let d = null; function ask() {
    d ??= dialog('chars', '<h2>Xin chữ đầu năm</h2><p>Ông đồ trải giấy điều, mài mực. Bạn xin chữ gì?</p><div class="stamps"></div><p><button data-close>Để sau</button></p>'); const box = d.querySelector('.stamps');
    if (!box.children.length) for (const ch of CHARS) { const b = document.createElement('button'); b.innerHTML = '<i></i><span></span>'; b.firstChild.textContent = ch[0]; b.lastChild.textContent = ch[1]; b.title = ch[2]; b.onclick = () => { d.close(); sound.play('sweep', { k: 0.25 }); sound.play('sweep', { k: 0.25, wait: 0.5 }); book.stamp('t-chu'); writeOut(ch, tet); }; box.append(b); } d.showModal(); d.scrollTop = 0;
  }
  /** What touching somebody of the season does beside their words. */
  function touched(a) {
    if (!a.tet) return false; const at = [a.pos.x, a.pos.y + a.P.h * a.s * 0.5, a.pos.z], h = a.P.h * a.s * 0.62;
    if (a.does === 'chu') setTimeout(ask, 700); if (a.does === 'banh') book.stamp('t-banh', [FIRE[0], 1.4, FIRE[1]], 2.2); if (a.does === 'lan') { book.stamp('t-lan', at, h * 1.2); sky.leaves(...at, { count: 30, colors: [C.red, C.gold] }); drums(); }
    if (a.does === 'lixi') { book.stamp('t-lixi', at, h); sky.leaves(at[0], at[1] + 1, at[2], { count: 16, colors: ['#d8321f', C.gold] }); sound.play('chime', { k: 0.2 }); } return true;
  }
  const drums = () => { for (const [n, wait] of [['drum', 0], ['rim', 0.24], ['drum', 0.48], ['drum', 0.72], ['cymbal', 0.72], ['rim', 0.96], ['drum', 1.2], ['cymbal', 1.44]]) sound.play(n, { at: [-4, -12.5], k: n === 'cymbal' ? 0.14 : 0.3, wait }); };

  function step(dt) {
    const h0 = last; last = env.hour; if (!built) return; const { cards, people, flags, pts, show, o } = built; show.step(dt, 0); flags.visible = on && !env.folded && !env.indoors;
    if (!on) { for (const h of cards) if (h.group.visible && h.p < 0.04) h.group.visible = false; return; } if (env.folded) return;
    for (const a of people) { const out = a.dance ? env.rain < 0.25 && env.hour > 7 && env.hour < 22.5 && !env.festival : env.rain < 0.4 || a.does === 'chu'; if (out === a.hidden) fold(a, out); }
    if (flags.visible) { pts.forEach((p, i) => { o.position.set(...p); o.rotation.set(Math.sin(H.wind.time * 3 + i) * (0.15 + env.wind * 0.5), 0, 0); o.updateMatrix(); flags.setMatrixAt(i, o.matrix); }); flags.instanceMatrix.needsUpdate = true; }
    if (env.indoors) return;
    if ((fall -= dt) <= 0) { fall = 0.5 / (0.5 + env.wind); const h = cards[Math.floor(Math.random() * 10)]; if (Math.hypot(h.x - H.target.x, h.z - H.target.z) < 45) sky.leaves(h.x + (Math.random() - 0.5) * 3, 3 + Math.random() * 2, h.z + 0.4, { count: 1, colors: BLOOM, life: [3, 5] }); }
    const lion = people.at(-1), here = Math.hypot(H.target.x + 4, H.target.z + 12.5) < 34 && H.cam.dist < 110; if (!lion.hidden && here && (beat -= dt) <= 0) { beat = 2.4; drums(); }
    if (h0 > 22 && env.hour < 2) { rockets = 28; say('Giao thừa rồi! Chúc mừng năm mới!', () => [-4, 8, -14]); for (const a of actors) if (a.kind === 'person' && !a.hidden) { a.jump = 1; a.wave = 4; } for (const wait of [0, 2.4, 4.8]) sound.play('bell', { k: 0.35, wait }); saw = 0; }
    if (rockets > 0) { rockets -= dt; if ((next -= dt) <= 0) { next = 0.3 + Math.random() * 0.7; const y = H.cam.yaw, s = (Math.random() - 0.5) * 34, b = 8 + Math.random() * 8, x = H.target.x + Math.cos(y) * s - Math.sin(y) * b, z = H.target.z - Math.sin(y) * s - Math.cos(y) * b; show.rocket(x, z); } if ((saw += dt) > 3) book.stamp('t-phao'); }
  }
  if (q === '1' || (q !== '0' && (kept.tet ?? (tet.left <= 7)))) setTimeout(() => set(true, false), 50);
  return { step, set, touched, ask, wish: (a) => (on && a.kind === 'person' && !a.tet && Math.random() < 0.4 ? WISHES[Math.floor(Math.random() * WISHES.length)] : null), get on() { return on; }, get fireworks() { return rockets > 0; }, get people() { return built?.people || []; } };
}
