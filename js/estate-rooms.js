// Inside the new houses east of the village (estates.js): rooms built with the Kit of rooms.js. A room may have `seats`,
// where whoever comes in out of the rain or for the night eats, rests or sleeps: [x, z, move of estates.js, height, facing].
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { C, words } from './art.js';

const { mix, rgba, rng, draw2: D } = P2, RED = C.lacquer, WOOD = '#6d4128', BAMBOO = '#b89a55', EAT = 0.24, BED = 1.1;
const SCROLL = (t, c = '#2b2018') => (P) => { P.fill('#f3e6c4'); P.felt(0.6); P.draw((g) => { g.fillStyle = C.lacquer; for (const y of [0, P.box.h - 0.22]) g.fillRect(P.box.x0, y, P.box.w, 0.22); words(g, t, 0, P.box.h / 2, P.box.w * 1.05 / t.length, c); }); };
const PLAQUE = (t) => (P) => { P.fill(RED); P.felt(0.6); P.draw((g) => { g.strokeStyle = '#d9a33a'; g.lineWidth = 0.1; g.strokeRect(P.box.x0 + 0.12, 0.12, P.box.w - 0.24, P.box.h - 0.24); words(g, t, 0, P.box.h / 2, P.box.h * 0.48, '#f6e08a'); }); };
const STRAW = (P) => { const r = rng(6), { box } = P; P.fill('#d3ae58'); P.felt(1); P.draw((g) => { for (let i = 0; i < 900; i++) { const x = box.x0 + r() * box.w, y = r() * box.h, a = r() * 6.28; g.strokeStyle = rgba(['#f1d98c', '#a88236', '#e2c36c'][i % 3], 0.8); g.lineWidth = 0.05; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5); g.stroke(); } }); };
/** A long sleeping platform with `n` places: a pillow and a folded blanket each. Returns where the feet go. */
const berth = (k, x, z, w, n) => { k.divan(x, z, w, 3); const p = w / n, out = []; for (let i = 0; i < n; i++) { const x0 = x - w / 2 + i * p; k.box('#e9dfc4', 0.5, 0.2, 1.1, x0 + 0.4, 1.12, z - 0.2); k.box(['#b5643c', '#4c6b8a', '#5f7a4a'][i % 3], 0.6, 0.26, 1.5, x0 + p - 0.45, 1.12, z - 0.7); out.push([x0 + Math.min(3.35, p - 0.1), z + 0.25, 'ngu', BED, 1]); } return out; };
/** A tray of food on a mat with people round it. */
const meal = (k, x, z, s = 1) => { k.box('#d9b96c', 4.6, 0.05, 3, x, 0, z); k.cut('mamcom', x, 0.05, z, { s }); return [[x - 1.9, z - 0.3, 'an', 0.05, 1], [x + 1.9, z - 0.3, 'an', 0.05, -1], [x - 1.2, z - 1.2, 'an', 0.05, 1], [x + 1.2, z - 1.2, 'an', 0.05, -1]]; };

function hall(k) {
  const { w, d, h } = k.r, back = -d / 2;
  for (const x of [-9, 9]) for (const z of [back + 5.4, 4]) k.column(x, z, h, RED, 0.5); k.beam(w - 0.6, h - 0.5, back + 5.4, RED);
  const t = k.altar(0, [[9, 3.6, 2], [8, 2.2, 1.6]]); k.cut('lahan3', 0, ...t[0], { s: 1.05 }); k.offerings(0, t[1], 7); k.sheet(8, 1.5, PLAQUE('THƯỢNG VÕ'), 0, h - 2, back + 0.2); for (const s of [-1, 1]) { k.sheet(2.4, 4.4, SCROLL(s < 0 ? 'NHẪN' : 'TÂM'), s * 6.6, 2.4, back + 0.2); k.cut('binhkhi', s * 11.4, 0, back + 2, { s: 1.15 }); k.solid(s * 11.4, back + 2, 5, 1.2); k.cut('mocnhan', s * 12.4, 0, 1.6, { s: 1.1 }); k.solid(s * 12.4, 1.6, 1, 1); }
  k.thing('Bàn thờ Tổ sư', 0, 4, t[0][1], 2.4, 'Vào võ đường trước hết phải lễ Tổ.'); k.thing('Giá binh khí', -11.4, 2.4, back + 2, 2, 'Đao, thương, côn, kiếm... chỉ để luyện, không để đánh người.'); k.thing('Mộc nhân', 12.4, 2, 1.6, 1.4, 'Cốp! Cốp! Một nghìn đòn mỗi ngày.'); k.thing('Chữ Nhẫn', -6.6, 4.6, back + 0.4, 1.5, 'Nhẫn một lúc, sóng yên biển lặng.');
  k.cut('trong', -12, 0, 6, { s: 1.2 }); k.solid(-12, 6, 3.4, 1); k.thing('Trống lệnh', -12, 2, 6, 1.6, 'Tùng! Giờ luyện công bắt đầu!'); for (let i = 0; i < 10; i++) k.cushion(((i % 5) - 2) * 2.6, 0.2 + Math.floor(i / 5) * 2.4 - 2, i % 2 ? '#c96a3b' : '#dd9a3a'); for (const x of [-4.6, 4.6]) k.lantern(x, h - 3.6, 2);
}
function quarters(k) {
  const { w, d, h } = k.r, back = -d / 2, seats = [];
  k.column(1.4, back + 5.4, h); k.column(1.4, 4.6, h); k.beam(w - 0.4, h - 0.5, back + 5.4); k.sheet(8, 1.1, PLAQUE('TÔN SƯ TRỌNG ĐẠO'), -9, h - 1.7, back + 0.2);
  for (const z of [-2.4, 3]) { k.table(-9.6, z, 12.6, 1.2, 1.15, '#9a6a3e'); for (const x of [-14, -9.6, -5.2]) k.cut('mamcom', x, 1.15, z, { s: 0.8 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = -14.2 + i * 3.1; k.cushion(x, z + s * 1.45, i % 2 ? '#c96a3b' : '#dd9a3a'); seats.push([x, z + s * 1.45, 'an', EAT, i % 2 ? -1 : 1]); } }
  const beds = [-5.6, -1.2, 3.2].flatMap((z) => berth(k, 10, z, 14, 4)); k.cot(-14.6, back + 2, 5, 2.6); k.cot(-8.4, back + 2, 5, 2.6); beds.unshift([-12.4, back + 2.2, 'ngu', 1.2, 1]); beds.push([-6.2, back + 2.2, 'ngu', 1.2, 1]);
  k.cut('bep', -2.2, 0, back + 1.8); k.solid(-2.2, back + 1.8, 3.4, 1.4); k.cut('cui', -15.6, 0, 6.4); k.jars([[-12.6, 6.6, 1], [16.6, 6.4, 1]]); k.cut('binhkhi', 14.6, 0, 6.4, { s: 0.8 }); for (const x of [6, 10, 14]) k.hang('non', x, 4.8); k.sheet(2, 3.4, SCROLL('TỊNH'), 3.4, 3, back + 0.2); k.cut('dendau', 1.4, 0, back + 6.4); k.lantern(-9.6, h - 3, 0.4); k.lantern(10, h - 3, 0.4);
  k.thing('Bàn ăn dài', -9.6, 1.9, 3, 2.6, 'Cơm gạo lứt, đậu phụ, rau muống: ăn chay mà khỏe!'); k.thing('Sạp ngủ tập thể', 10, 1.6, 3.2, 2.6, 'Chăn gấp vuông vức, sáng nào thầy cũng kiểm tra.'); k.thing('Bếp trai phòng', -2.2, 1.6, back + 1.8, 1.6, 'Nồi cơm to cho mười bốn cái bụng đói!');
  return { day: [...seats.slice(0, 10), ...beds.slice(1, 5)], night: beds };
}
function inn(k) {
  const { w, d, h } = k.r, back = -d / 2, rail = 4.4, mid = 12;
  for (const x of [-8, rail]) k.column(x, back + 4.4, h, BAMBOO, 0.26); k.beam(w - 0.4, h - 0.5, back + 4.4, BAMBOO);
  // the boys' side: places to sleep along the wall, a tray of food, the hearth, kites and hats hung up to dry
  const beds = berth(k, -11.4, back + 2.2, 14, 4), m1 = meal(k, -5, 0.8), m2 = meal(k, -12.6, 2.4); k.cut('bep', 0.6, 0, back + 2.2); k.solid(0.6, back + 2.2, 3.6, 1.4); k.cut('cui', 3, 0, back + 3.6, { s: 0.8 }); k.hang('tranhga', -14, 3.8); k.hang('non', -11.6, 4.4); k.hang('non', -10, 4.1); k.sheet(3.6, 1, PLAQUE('NHÀ TRỌ'), -6.6, h - 1.7, back + 0.2); k.hang('nia', -3.6, 3.6); k.cut('vong', -13.4, 0, 5.8, { fixed: true, s: 0.8 }); k.solid(-13.4, 5.8, 5.6, 0.5); k.jars([[-17.6, 0.4, 1.2], [-17.4, 2.2, 0.9]]); k.lantern(-8, h - 3, 0.6); k.cut('dendau', -8.9, 0, 0.6);
  // the stall: deep straw, a bamboo rail with a gap to lead them through, a trough of grass along the wall
  k.sheet(w / 2 - rail, d - 0.4, STRAW, (w / 2 + rail) / 2, 0.02, 0, { flat: true }); for (const [z, l] of [[back + 3.4, 6.4], [5.6, 4]]) { for (const y of [0.8, 1.6]) k.box(BAMBOO, 0.18, 0.18, l, rail, y, z); for (const s of [-1, 1]) k.pole('#8d7438', 0.16, 2.2, rail, 0, z + s * l / 2); k.solid(rail, z, 0.4, l); }
  for (const x of [8, 12.4, 16.6]) k.cut('mang', x, 0, back + 1.2, { s: 1.15 }); k.solid(mid, back + 1.2, 13, 1.4); k.cut('rom', 17.2, 0, 5.6, { s: 1.2 }); k.cut('rom', 6.4, 0, 6.6, { s: 0.7 }); k.lantern(mid, h - 2.8, -1);
  k.thing('Máng cỏ', 12.4, 1.2, back + 1.2, 2.4, 'Cỏ non mới cắt, ăn đi trâu ơi.'); k.thing('Ổ rơm', 17.2, 1.4, 5.6, 1.5, 'Rơm khô ấm sực, nằm lăn ra cũng thích.'); k.thing('Mâm cơm nhà trọ', -5, 1, 0.8, 1.6, 'Cơm nóng, cà muối, canh cua: ăn cho ấm bụng!'); k.thing('Sạp ngủ của lũ trẻ', -11.4, 1.6, back + 2.2, 2.4, 'Mấy anh em chung một chiếu, rúc rích cả đêm.'); k.thing('Bếp lửa', 0.6, 1.6, back + 2.2, 1.6, 'Hơ tay cho khô nào, tí tách... tí tách...');
  return { day: [...m1, ...m2], night: [...beds, ...m1], beasts: [[8.2, -3.6], [14, -3.8], [10.6, -1], [16, -0.6], [8.4, 2.4], [14, 2.8], [12, 5]].map(([x, z], i) => [x, z, 'graze', 0.04, i % 2 ? -1 : 1]) };
}
function manor(k) {
  const { w, d, h } = k.r, back = -d / 2;
  for (const x of [-12.4, -5.2, 5.2, 12.4]) for (const z of [back + 5.2, 4.6]) k.column(x, z, h, RED, 0.46); k.beam(w - 0.6, h - 0.5, back + 5.2, RED); k.beam(w - 0.6, h - 0.4, 4.6, RED);
  const t = k.altar(0, [[8, 4.2, 1.4], [7.4, 3, 1.4], [6.8, 1.9, 1.2]]); k.cut('ngai', 0, ...t[0], { s: 0.95 }); for (const s of [-1, 1]) { k.cut('nen', s * 1.9, ...t[0], { s: 1.1 }); k.cut('daobinh', s * 2.9, ...t[0], { s: 0.75 }); k.cut('hac', s * 4.5, 0, back + 4.6, { s: 0.9 }); k.hang('cau', s * 5.4, 3, { s: 1.1 }); k.cut('daobinh', s * 6.6, 0, back + 2, { s: 1.35 }); } k.cut('dinhdong', 0, ...t[1], { s: 0.6 }); k.offerings(0, t[2], 6.4); k.sheet(7.6, 1.5, PLAQUE('PHÚC LỘC THỌ'), 0, h - 2.2, back + 0.2); k.thing('Gian thờ tổ', 0, 4, t[1][1], 2.6, 'Đồ thờ sơn son thếp vàng, ba đời gìn giữ.');
  k.table(0, 1.2, 2.2, 3.6, 1.5); k.cut('tra', 0, 1.5, 1.2, { s: 1.1 }); k.settle(-2.6, 1.2, 4.6, -1); k.settle(2.6, 1.2, 4.6, 1); k.thing('Tràng kỷ khảm trai', 2.6, 1.8, 1.2, 1.7, 'Trà sen mời khách, chuyện mùa màng.');
  k.divan(-12.4, -0.6, 6.4, 3.8); k.cut('dendau', -14.8, 1.12, -1.4); k.cut('mamcom', -11.4, 1.12, -0.6, { s: 0.9 }); k.thing('Sập gụ chân quỳ', -12.4, 1.4, -0.6, 2.2, 'Gỗ gụ đen bóng, bốn người khiêng không nổi.'); k.cabinet(-14, back + 1.2, 6, 3.8); for (const [x, c] of [[-16, 'gom'], [-14, 'daobinh'], [-12, 'gom']]) k.cut(c, x, 3.8, back + 1.2, { s: 0.8 }); k.thing('Tủ chè khảm xà cừ', -14, 2.4, back + 1.9, 2, 'Ấm chén cổ, chỉ ngày Tết mới bày.'); k.hang('tranhlon', -9.4, 4.4); k.hang('tranhga', -16.6, 5.2, { s: 0.8 });
  for (const z of [back + 2.4, 0.6]) { k.divan(13.6, z, 7, 3.2); k.net(13.6, z, 7, 3.2); k.box('#c43c2a', 1, 0.3, 1.8, 16.2, 1.12, z); } k.thing('Giường màn the', 13.6, 2.2, 0.6, 2.2, 'Chăn gấm gối thêu, êm như mây.'); k.cabinet(8.6, back + 1.1, 3, 4.4, 1.5, 0, '#8a3a22'); k.thing('Rương của hồi môn', 8.6, 2.4, back + 1.8, 1.4, 'Lụa Hà Đông để dành cho cô Út.');
  k.cut('longchim', 7.4, h - 4.6, 4.8, { s: 1.1 }); k.thing('Lồng chim họa mi', 7.4, h - 3.4, 4.8, 1.3, 'Líu lo... líu lo... khách quý đến nhà!'); for (const x of [-8.4, 8.4]) k.cut('cayanh', x, 0, 7, { s: 1 }); k.jars([[17, 6.6, 1.2]]); k.cut('thoc', -16.6, 0, 6.4, { s: 1.2 }); for (const x of [-8.6, 0, 8.6]) k.lantern(x, h - 3.4, x ? 1 : 5);
  const tea = [[-2.5, 0.4, 'tra', 1.1, 1], [2.5, 0.4, 'tra', 1.1, -1], [2.5, 2.2, 'tra', 1.1, -1]]; return { day: tea, night: [[14.4, 0.8, 'ngu', BED, 1], [14.4, back + 2.6, 'ngu', BED, 1], [-11, -0.4, 'ngu', BED, 1]] };
}
function kitchen(k) {
  const { w, d, h } = k.r, back = -d / 2; for (const x of [-4.4, 4.4]) k.column(x, back + 4, h); k.beam(w - 0.4, h - 0.5, back + 4);
  for (const x of [-9, -5.4, -1.8]) k.cut('bep', x, 0, back + 2, { s: x < -8 ? 1.2 : 1 }); k.solid(-5.4, back + 2, 11, 1.6); k.cut('cui', -10.4, 0, back + 4.6); k.cut('xung', 2, 0, back + 2); k.solid(2, back + 2, 2.4, 1); for (const x of [6, 9.6]) { k.shelf(x, back + 0.9, 3.2, 2.4); k.cut('gom', x - 0.5, 2.54, back + 1, { s: 0.8 }); k.cut(x > 8 ? 'quatmoi' : 'gom', x + 0.3, 4.04, back + 1, { s: 0.7 }); }
  k.table(-5.6, 1, 7, 2, 1.5, '#9a6a3e'); for (const [x, n] of [[-8, 'rau'], [-5.8, 'banh'], [-3.4, 'mamcom']]) k.cut(n, x, 1.5, 1, { s: 0.8 }); k.hang('nia', -7, 4.2); k.hang('nia', -4.6, 4.4, { s: 0.8 }); k.hang('non', 1.4, 4.6); k.jars([[10.4, 0.6, 1.4], [10.6, 2.6, 1.1], [9, 3.8, 0.8]]); k.cut('cuilua', -9.6, 0, 4.6); k.solid(-9.6, 4.6, 2, 1); k.cut('thoc', 7, 0, 5); k.lantern(0, h - 2.8, 2);
  const seats = meal(k, 5.4, 1.4); k.thing('Ba bếp củi cháy đều', -5.4, 1.8, back + 2, 2.6, 'Một nồi cơm, một nồi thịt kho, một nồi nước chè!'); k.thing('Bàn thái rau', -5.6, 2, 1, 2, 'Cạch cạch cạch... rau thái nhỏ như tóc.'); k.thing('Chum nước mưa', 10.4, 1.4, 0.6, 1.4, 'Nước mưa hứng từ cây cau, ngọt mát.'); k.thing('Chõ đồ xôi', 2, 2, back + 2, 1.3, 'Xôi gấc cho mâm khách chiều nay.'); return { day: seats, night: [[3.4, 3.6, 'ngu', 0.1, 1], [8, 3.6, 'ngu', 0.1, 1]] };
}
function servants(k) {
  const { w, d, h } = k.r, back = -d / 2; for (const x of [-4.8, 4.8]) k.column(x, back + 4.4, h, BAMBOO, 0.26); k.beam(w - 0.4, h - 0.5, back + 4.4, BAMBOO);
  const beds = [...berth(k, -8, back + 2.2, 10.4, 3), ...berth(k, 7.4, back + 2.2, 10.4, 3), ...berth(k, 9.4, 2, 6.8, 2)], seats = [...meal(k, -1.4, 1.2), ...meal(k, -8.4, 2.4)];
  for (const [n, x, y] of [['non', -11, 4.6], ['non', -9.4, 4.3], ['nia', -6.4, 4.2], ['tranhga', 2, 3.8], ['non', 8, 4.6]]) k.hang(n, x, y); k.cut('cui', -11.6, 0, 5.4); k.jars([[-12, 1.4, 1]]); k.cut('basket', 4.4, 0, 5.4); k.cut('dendau', -4.8, 0, back + 5.4); k.lantern(0, h - 2.8, 0.4);
  k.thing('Sạp của anh em', -8, 1.6, back + 2.2, 2.2, 'Làm cả ngày, đặt lưng là ngáy.'); k.thing('Mâm cơm chung', -1.4, 1, 1.2, 1.6, 'Bát canh sẻ nửa, chuyện kể râm ran.'); k.thing('Nón lá', -10, 4.8, back + 0.4, 1.3, 'Mỗi người một chiếc, treo đúng chỗ kẻo nhầm.'); return { day: seats, night: beds };
}

const cook = { shirt: '#8c5b3f', pants: '#2f2826', skirt: true, yem: true, hat: 'khan' }, INN_ROOM = { name: 'Trong nhà trọ và chuồng trâu', w: 38, d: 17, h: 7.8, wall: 'mud', floor: 'earth', homes: ['tro', 'chuongtrau'], make: inn, who: [{ shirt: '#4c6b8a', pants: '#2f2826', skirt: true, yem: true, hat: 'bun' }, -1.6, -2.6, 'Cô phụ nhà trọ', ['Trâu vào chuồng, trẻ vào mâm, đủ cả rồi!', 'Hơ áo cho khô đi các em.', 'Ngủ lại đây cho ấm, sáng mai hẵng về đê.']] };
export const ESTATE_ROOMS = {
  voduong: { name: 'Trong võ đường', w: 32, d: 19, h: 9.6, wall: 'wood', floor: 'stone', make: hall, who: [{ shirt: '#a87a3a', pants: '#8a6230', hat: 'thayvo', skirt: true }, 3.6, -3.6, 'Sư bá giữ Tổ đường', ['Võ học bắt đầu từ chữ Nhẫn.', 'Con muốn học võ? Quét sân ba tháng đã.']] },
  nhavo: { name: 'Trong trai phòng võ sinh', w: 36, d: 18, h: 8, wall: 'lime', floor: 'tile', make: quarters, who: [{ shirt: '#dd8f2e', pants: '#6a4526', hat: 'vo' }, 0, -4.4, 'Chú nuôi cơm', ['Mưa thì ăn no, ngủ kỹ, mai tập bù!', 'Ai ăn xong tự rửa bát nhé!']] },
  tro: INN_ROOM, chuongtrau: INN_ROOM,
  phuong: { name: 'Trong dinh thự phú ông', w: 38, d: 20, h: 10.2, wall: 'wood', floor: 'tile', make: manor, who: [{ shirt: '#7c3f5d', pants: '#2f2826', skirt: true, hat: 'khan' }, -7.6, 2.4, 'Cụ bà', ['Cụ têm miếng trầu mời khách đây.', 'Nhà này ba đời ăn ở hiền lành mới được thế.']] },
  bepphu: { name: 'Trong nhà bếp', w: 25, d: 15, h: 7.4, wall: 'mud', floor: 'earth', make: kitchen, who: [cook, -3, -2.8, 'Bà bếp', ['Sen đâu, bưng mâm lên nhà trên!', 'Canh sôi rồi, thêm nắm hành là vừa.']] },
  nguoinha: { name: 'Trong nhà gia nhân', w: 28, d: 16, h: 7.2, wall: 'mud', floor: 'earth', make: servants, who: [{ shirt: '#6e5a3a', pants: '#37302c', hat: 'cu' }, 3.4, -1.6, 'Bác Cả già', ['Trời mưa, cả nhà nghỉ tay một bữa.', 'Ăn đi các cháu, việc còn dài.']] },
};
