// How the townspeople live: each at a trade or on a round of their own, over the zebras when the signal lets them, umbrellas
// up in the rain, some home at night and others only just out. `env` is the live weather { hour, night, rain, wind }.
import * as THREE from 'three';
import * as K from '../cast.js';
import { fish } from '../art.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { C, swanBoat, turtle } from './art.js';
import { folk, gear } from './cast.js';
import { LAKE, deckY, onRoad, zebraAt } from './map.js';

const { draw2: D, shade, fillLimb, drawnPiece } = P2, lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
/** Once round the lake, from angle a0: where joggers, tourists and dogs go. */
const round = (a0, dir = 1, rx = 17.1, rz = 9.5, n = 14) => Array.from({ length: n }, (_, i) => { const a = a0 + dir * i / n * Math.PI * 2; return [LAKE.x + Math.cos(a) * rx, LAKE.z + Math.sin(a) * rz]; });

const OWLS = /^(Bác sĩ|Cô y tá|Cô lao công|Anh lễ tân|Nhạc công|Anh lập trình|Mèo)/;   // still up in the small hours

export function buildActors(H, V, env, fx, traffic) {
  const actors = [], door = (k) => V.places[k].door;
  /** opt: home (door it goes in by), area [x0, x1, z0, z1] or route [[x, z], ...], speed, act (idle pose), night: goes home after dark, wet: rain sends it home too. */
  function add(P, name, x, z, opt = {}) {
    const s = P.scale || 1; P.node.scale.setScalar(s); const h = H.popup(null, null, { x, z, node: P.node, height: P.h * s, scale: s, yaw: 0, order: 6 + (36 - z) / 5 + Math.random() });
    const a = { P, h, name, pos: h.group.position, kind: P.kind, speed: 1.7, night: false, wet: false, says: ['...'], s, mode: 'idle', t: 1 + Math.random() * 4, ph: Math.random() * 6, face: 1, flip: 1, gait: 0, tx: x, tz: z, jump: 0, wave: 0, hop: 0, life: Math.random() * 100, ri: 0, hidden: false, home: null, ...opt };
    a.head = [a.look ?? 1, 0]; actors.push(a); return a;
  }
  const man = (n, o) => folk(H, n, o), kid = (n, o) => folk(H, n, { scale: 0.88, ...o }), spot = (x, z, r = 0.7) => [x - r, x + r, z - r * 0.5, z + r * 0.5], METRO = door('metro');

  // ---- at their trades ------------------------------------------------------------------------------------------------------------
  add(man('csgt', { shirt: '#c9a45c', pants: '#b08a44', top: 'shirt', long: true, hat: ['police', '#f3ead2'], tool: gear.baton, shoes: C.ink, brolly: '#e8e0c8' }), 'Chú cảnh sát giao thông', -16.8, 6, { area: spot(-16.8, 5.9, 0.4), act: 'direct', says: ['Đèn đỏ thì dừng lại nhé!', 'Đi đúng vạch kẻ đường nào!', 'Tuýt! Mời xe qua!'] });
  add(man('bacsi', { shirt: '#f8f4e8', pants: '#8fb4b8', top: 'coat', specs: true, tool: gear.clipboard, brolly: C.sky }), 'Bác sĩ', -28, -8.6, { area: spot(-28, -8.4, 0.6), home: door('hosp'), act: 'read', says: ['Nhớ ngủ đủ giấc nhé!', 'Há miệng ra nào, a...!'] });
  add(man('yta', { shirt: '#bfe0dc', pants: '#f3efe2', skirt: 'short', hair: 'bun', hat: ['nurse'], tool: gear.clipboard, brolly: C.sky }), 'Cô y tá', -28.2, -12.4, { area: spot(-28.2, -12.2, 0.7), home: door('hosp'), act: 'read', says: ['Mời người tiếp theo ạ!', 'Tiêm không đau đâu!'] });
  add(man('cogiao', { shirt: '#f4eadb', pants: '#fffaf0', top: 'aodai', hair: 'long', brolly: C.rose }), 'Cô giáo', -28.4, 2, { area: [-29, -27.6, 1, 3], home: door('school'), night: true, act: 'read', says: ['Các em xếp hàng nào!', 'Ai thuộc bài giơ tay!'] });
  for (const [n, dress, x, z, hair, says] of [['hs1', { pants: '#37597a', bag: C.red }, -28, -1.4, 'short', ['Được điểm mười rồi!']], ['hs2', { pants: '#37597a', skirt: 'short', bag: C.rose }, -28.6, -0.4, 'tail', ['Chơi trốn tìm không?']], ['hs3', { pants: '#37597a', bag: C.teal }, -28.2, 0.6, 'afro', ['Đố cậu bắt được tớ!']]]) add(kid(n, { shirt: '#fbf7ec', scarf: C.red, hair, brolly: C.gold, ...dress }), 'Học sinh', x, z, { area: [-29, -27.4, -2.4, 3.6], home: door('school'), night: true, wet: true, speed: 2.8, act: 'play', says });
  add(man('tho1', { shirt: C.navy, pants: '#4a5560', top: 'vest', hat: ['helmet', C.gold], tool: gear.hammer, brolly: null }), 'Chú thợ xây', 33, 18, { area: [31.4, 37, 17, 18.8], home: door('site'), night: true, wet: true, act: 'work', says: ['Hai, ba, nào!', 'Xây cho thẳng hàng!'] });
  add(man('tho2', { shirt: '#8a5a3c', pants: '#4a5560', top: 'vest', hat: ['helmet', '#f3efe2'], hair: 'tail', tool: gear.clipboard, brolly: null }), 'Cô kỹ sư', 38.4, 18.2, { area: [36.6, 40, 17, 18.8], home: door('site'), night: true, wet: true, act: 'read', says: ['Đúng bản vẽ rồi!', 'Thêm hai tầng nữa là xong!'] });
  add(man('baove', { shirt: '#5f86a8', pants: C.navy, top: 'shirt', long: true, hat: ['cap', C.navy], brolly: C.navy }), 'Chú bảo vệ', 15.2, -27.8, { area: [13.4, 16, -28.2, -27.4], act: 'stand', says: ['Xe để bên này nhé!', 'Chào anh chị ạ!'] });
  add(man('laocong', { shirt: C.leaf, pants: '#3f5a44', top: 'vest', hat: ['non'], hair: 'bun', tool: gear.broom, brolly: C.leaf }), 'Cô lao công', -11, 14.8, { area: [-16, -5.4, 14.3, 15.4], home: door('S1'), act: 'sweep', speed: 1.2, says: ['Đừng vứt rác nhé cháu!', 'Phố sạch là vui!'] });
  add(man('hoasi', { shirt: '#b4553f', pants: '#4a3a30', hair: 'bob', hat: ['beret', C.navy], beard: '#6a4a30', tool: gear.easel, brolly: null }), 'Họa sĩ', -17.6, -9.6, { area: spot(-17.6, -9.6, 0.05), home: METRO, night: true, wet: true, act: 'paint', says: ['Ngồi yên tôi vẽ cho!', 'Nắng trên hồ khó vẽ ghê!'] });
  add(man('phache', { shirt: '#5a3d2a', pants: '#37424e', top: 'apron', hair: 'bun', tool: gear.tray, brolly: '#5a3d2a' }), 'Cô pha chế', 28.2, -4.4, { area: spot(28.3, -4.4, 0.5), home: door('cafe'), act: 'tray', says: ['Cà phê trứng đây ạ!', 'Nâu đá hay bạc xỉu?'] });
  add(man('nhacsi', { shirt: C.mustard, pants: '#37597a', hair: 'afro', hat: ['band', C.red], tool: gear.guitar, brolly: null }), 'Nhạc công đường phố', -6.2, 19.6, { area: spot(-6.2, 19.6, 0.1), home: door('S2'), wet: true, act: 'strum', says: ['Tình tang tính tang...', 'Bài tiếp theo tặng cả nhà!'] });
  add(man('phongvien', { shirt: '#a8506a', pants: '#2f3a44', top: 'suit', hair: 'bob', skirt: 'short', tool: gear.mic, brolly: '#a8506a' }), 'Cô phóng viên', 1.8, 17.6, { area: spot(1.8, 17.6, 0.5), home: door('S3'), act: 'talk', says: ['Xin chào khán giả!', 'Phố hôm nay thật nhộn nhịp!'] });
  add(man('bep', { shirt: '#fbf7ec', pants: '#37424e', top: 'apron', hat: ['chef'], brolly: null }), 'Chú bán bún chả', 8.4, 19.7, { area: [7.2, 9.6, 19.5, 19.9], home: [8.4, 20], act: 'cook', speed: 0.8, says: ['Một suất đầy đủ nhé!', 'Quạt than cho hồng nào!'] });
  add(man('che', { shirt: C.teal, pants: '#4a3a44', top: 'apron', hair: 'bun', hat: ['non'], brolly: null }), 'Cô bán chè', 13.6, 20.4, { area: [12.4, 14.8, 20.2, 20.6], home: [13.6, 20.6], act: 'cook', speed: 0.8, says: ['Chè sen long nhãn đây!', 'Thêm đá không em?'] });
  add(man('bong', { shirt: C.rose, pants: '#5a4a6a', hair: 'tail', hat: ['straw', C.straw], tool: gear.balloons, brolly: null }), 'Cô bán bóng bay', 5.4, 4.9, { area: [3.4, 6.6, 4.7, 5.3], home: METRO, night: false, wet: true, speed: 0.9, act: 'stand', says: ['Bóng bay xanh đỏ đây!', 'Giữ chặt kẻo bay mất!'] });
  add(man('hoa', { shirt: '#b0567a', pants: '#3f5a44', hair: 'long', top: 'apron', tool: gear.bouquet, brolly: C.rose }), 'Cô bán hoa', -4.4, 25.8, { area: spot(-4.4, 25.6, 0.8), home: door('S2'), night: true, act: 'tray', says: ['Mua hoa tặng mẹ nhé!', 'Hồng mới cắt sáng nay!'] });
  add(man('banhmi', { shirt: '#e0b26a', pants: '#5a3d2a', top: 'apron', hat: ['cap', C.lacquer], brolly: null }), 'Anh bán bánh mì', 4.4, 25.6, { area: spot(4.4, 25.5, 0.7), home: door('S4'), act: 'cook', says: ['Bánh mì pa-tê nóng giòn!', 'Thêm ớt không?'] });
  add(man('letan', { shirt: C.lacquer, pants: '#2f2a30', top: 'suit', hat: ['cap', C.lacquer], brolly: C.lacquer }), 'Anh lễ tân khách sạn', 34, -27.4, { area: spot(34, -27.4, 0.7), home: door('hotel'), act: 'stand', says: ['Kính chào quý khách!', 'Để tôi xách vali cho ạ!'] });
  add(man('tholdien', { shirt: '#37597a', pants: '#37424e', top: 'vest', hat: ['helmet', '#e9803a'], tool: gear.hammer, brolly: null }), 'Chú thợ điện', -1.6, 21.9, { area: spot(-1.5, 21.9, 0.4), home: door('S3'), act: 'read', says: ['Đèn đóm để chú lo!', 'Cẩn thận điện nhé!'] });
  // ---- at their leisure ------------------------------------------------------------------------------------------------------------
  for (const [n, o, x, z] of [['duongsinh1', { shirt: C.lilac, hair: 'bun', dye: '#c9c4ba' }, 6.2, 17.4], ['duongsinh2', { shirt: C.mint, hair: 'short', dye: '#d8d3c8', beard: '#e8e3d8' }, 8.4, 16.8], ['duongsinh3', { shirt: C.coral, hair: 'bob', dye: '#a9a49a' }, 10.4, 17.6]]) add(man(n, { pants: '#f3ead8', shoes: '#f3efe2', brolly: C.mustard, ...o }), 'Nhóm tập dưỡng sinh', x, z, { area: spot(x, z, 0.12), home: door('S5'), night: true, wet: true, act: 'dance', says: ['Một, hai, ba, bốn!', 'Tập đều cho khỏe!', 'Vươn vai... hít thở...'] });
  for (const [n, o, x, look] of [['co1', { shirt: '#8a6a48', hair: 'bald', dye: '#d8d3c8', beard: '#f0ebe0', specs: true }, -10.7, 1], ['co2', { shirt: '#6f8a7a', hair: 'short', dye: '#d8d3c8', hat: ['beret', '#5a4a3a'] }, -7.3, -1]]) add(man(n, { pants: '#4a4038', brolly: C.navy, ...o }), 'Ông cụ đánh cờ', x, 3.5, { look, area: spot(x, 3.5, 0.05), home: METRO, night: true, wet: true, act: 'chess', says: ['Chiếu tướng!', 'Nước này cao đấy!', 'Cho tôi đi lại một nước!'] });
  add(man('chaybo', { shirt: C.red, pants: '#2f3a44', hair: 'tail', skin: '#d9a679', hat: ['band', C.gold], shoes: C.teal, brolly: null }), 'Cô chạy bộ', 15.4, -2.2, { route: round(0.6, 1), speed: 4.4, brisk: true, home: METRO, wet: true, says: ['Thêm một vòng nữa!', 'Hộc hộc... chào em!'] });
  add(man('chaybo2', { shirt: '#4f8cff', pants: '#2f3a44', hair: 'short', shoes: C.coral, brolly: null }), 'Anh chạy bộ', -12, 1.6, { route: round(2.5, -1), speed: 3.8, brisk: true, home: METRO, wet: true, says: ['Sáng nào cũng chạy!', 'Nhường đường chút nhé!'] });
  add(man('tay1', { shirt: C.sky, pants: '#c9b48a', skin: '#f6d3b4', hair: 'short', dye: '#c98a3a', hat: ['straw', '#e9d9a8'], bag: C.leaf, tool: gear.camera, brolly: C.gold }), 'Khách du lịch', 6, 2.9, { route: round(1.1, 1), speed: 1.5, act: 'film', says: ['Xin chào! Hello!', 'Phở rất ngon!'] });
  add(man('tay2', { shirt: '#f0ece0', pants: C.rose, skirt: 'long', skin: '#8f5f3f', hair: 'afro', dye: '#2a1c14', bag: C.mustard, tool: gear.camera, brolly: C.teal }), 'Cô khách du lịch', 7.4, 2.6, { route: round(1.2, 1), speed: 1.5, act: 'film', says: ['So beautiful!', 'Cho tôi hỏi đường ra hồ?'] });
  add(man('codau', { shirt: '#fffaf0', pants: '#fffaf0', skirt: 'gown', hair: 'bun', hat: ['bride'], tool: gear.bouquet, brolly: '#f3e4da' }), 'Cô dâu', 6.2, -15.4, { area: spot(6.2, -15.4, 0.05), home: METRO, wet: true, night: true, act: 'wave', look: -1, says: ['Chụp nhiều ảnh vào nhé!', 'Hôm nay vui quá!'] });
  add(man('chure', { shirt: '#33414a', pants: '#33414a', top: 'suit', long: true, brolly: null }), 'Chú rể', 7.6, -15.5, { area: spot(7.6, -15.5, 0.05), home: METRO, wet: true, night: true, act: 'stand', look: -1, says: ['Cười lên nào!', 'Cả hai cùng nhìn máy ảnh!'] });
  add(man('thoanh', { shirt: '#4a4a52', pants: '#6a5a48', hair: 'bob', hat: ['cap', '#2f3a44'], tool: gear.camera, brolly: null }), 'Thợ chụp ảnh cưới', 3.2, -15.3, { area: [2.9, 4, -15.5, -15], home: METRO, wet: true, night: true, act: 'film', says: ['Một, hai, ba... cười!', 'Đẹp lắm, thêm một kiểu!'] });
  add(man('laptrinh', { shirt: '#5a5a6a', pants: '#37597a', specs: true, hair: 'short', bag: '#33414a', tool: gear.phone, brolly: C.ink }), 'Anh lập trình viên', 16, -0.4, { area: spot(15.8, -0.3, 0.4), home: door('book'), act: 'phone', says: ['Sửa nốt lỗi này thôi!', 'Chạy được rồi, đừng đụng vào!'] });
  for (const [n, o, x] of [['teen1', { shirt: C.gold, hair: 'afro', pants: '#37597a' }, -12.6], ['teen2', { shirt: C.lilac, hair: 'long', pants: '#5a4a5a', skirt: 'short' }, -10.8]]) add(man(n, { scale: 1.06, tool: gear.phone, brolly: C.coral, ...o }), 'Bạn trẻ đi xem phim', 28, x, { area: spot(28.1, x, 0.5), home: door('cine'), act: 'phone', says: ['Mua bắp rang chưa?', 'Phim sắp chiếu rồi!'] });
  // ---- on their way somewhere -------------------------------------------------------------------------------------------------------------
  const NW = [[-18.2, -16.9], [-18.2, -25.5]], NE = [[18.2, -16.9], [18.2, -25.5]];
  add(man('vpnam', { shirt: '#3f4a58', pants: '#333b46', top: 'suit', long: true, tool: gear.briefcase, brolly: C.ink }), 'Anh nhân viên văn phòng', -15.4, 6, { route: [METRO, [-17.4, -4], ...NW, [-12.4, -27.6], ...[...NW].reverse(), [-17.4, -4]], speed: 2.6, home: door('dieu'), night: true, says: ['Muộn họp mất rồi!', 'Alo, em đang tới đây!'] });
  add(man('vpnu', { shirt: '#e8dfe4', pants: '#4a3a52', top: 'suit', skirt: 'short', hair: 'long', tool: gear.cup, brolly: '#4a3a52' }), 'Chị nhân viên văn phòng', 10.4, -27.6, { route: [[10.4, -27.6], ...[...NE].reverse(), [18.4, -6], [27.6, -6], [28.4, -2.6], [27.6, -6], [18.4, -6], ...NE], speed: 2.3, home: door('mall'), night: true, says: ['Một ly cà phê là tỉnh!', 'Trưa nay ăn gì nhỉ?'] });
  add(man('hangrong', { shirt: '#7c3f2d', pants: '#2f2826', hat: ['non'], hair: 'bun', tool: gear.pole, brolly: null }), 'Cô hàng rong', 2, 14.6, { route: [[3, 14.6], [0, 14.2], [0, 5.8], [-13, 5.4], [-18, 5.2], [-27.4, 5.2], [-28, 4], [-27.4, 5.2], [-18, 5.2], [0, 5.8], [0, 14.2]], speed: 1.9, home: door('S1'), says: ['Ai cốm, ai hoa quả đây!', 'Mua mở hàng đi cô ơi!'] });
  add(man('bogoi', { shirt: C.teal, pants: '#37424e', hat: ['cap', C.teal], tool: gear.parcel, brolly: null }), 'Anh phát bưu phẩm', 17, 14.6, { route: [[16.4, 14.5], [18.2, 14.4], [18.2, 5.6], [18, -4], [18.2, 5.6], [18.2, 14.4], [10, 25.2], [-12, 25.2], [10, 25.2]], speed: 2.8, home: door('S6'), says: ['Có bưu phẩm ạ!', 'Ký nhận giúp em nhé!'] });
  add(man('dicho', { shirt: C.mustard, pants: '#5a3d4a', hair: 'bob', skirt: 'long', tool: gear.bouquet, bag: C.leaf, brolly: C.leaf }), 'Bà đi siêu thị', -4, -27.6, { route: [[-4, -27.6], [8, -27.6], [4.2, -26], [0, -25.4], [0, -17.2], [0, -25.4]], speed: 1.6, home: door('mall'), says: ['Rau hôm nay tươi lắm!', 'Mua thêm quả dưa nữa.'] });
  const dog = add(man('datcho', { shirt: C.coral, pants: '#37597a', hair: 'tail', brolly: C.coral }), 'Cô dắt chó', -14, -13.4, { route: round(3.6, 1, 17.4, 9.8), speed: 2, home: METRO, says: ['Cún ơi, đi từ từ thôi!', 'Nó hiền lắm!'] });
  { const a = add(K.dog(H), 'Cún con', -15, -13, { follow: dog, off: [1.5, 0.35], speed: 2.5, act: 'wag', home: METRO, says: ['Gâu gâu!', 'Ẳng!'] }); a.s = 0.8; a.P.node.scale.setScalar(0.8); }
  add(K.cat(H), 'Mèo quán cà phê', 28.4, -2.8, { area: [27.8, 28.8, -3.4, -1.6], home: door('cafe'), wet: true, speed: 1.4, act: 'lick', says: ['Meo!', 'Méo... cho xin miếng cá!'] });
  add(kid('bi', { shirt: C.red, pants: C.navy, hair: 'bob', brolly: C.gold }), 'Bé Bi', 10.4, 3.2, { area: spot(10.4, 3.1, 0.6), home: METRO, wet: true, act: 'play', speed: 2, says: ['Bóng bay của em đâu rồi?', 'Mua kem cho em nhé!'] });
  // the hero of the story (quest.js): Bờm, up from the village, with a lotus leaf for the rain
  const bom = (() => { const P = K.person(H, 'bom', { shirt: '#c43c2a', pants: '#37597a', hat: 'trai', tool: K.tools.fan }); P.scale = 0.9; P.part('brolly', (g, ink) => { g.fillStyle = ink('#5f8a44'); D.rect(g, -0.04, 1.2, 0.08, 1.9); g.fillStyle = ink(C.leaf); D.ell(g, 0, 3.05, 1.1, 0.36); g.fillStyle = ink(shade(C.leaf, -0.2), 'print'); for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) fillLimb(g, 0, 3.1, a * 0.5, 3.05, a, 2.9, 0.05, 0.02); }, { w: 2.4, h: 3.5, pin: [0, 1.2], z: 0.14 }); P.j.brolly.position.set(0.2, 1.25, 0.14); P.j.brolly.visible = false; return add(P, 'Bờm', 6.2, 5.4, { area: [5.6, 11.4, 4.6, 5.2], speed: 2.2, says: ['Cháu từ làng lên chơi!', 'Phố đông vui quá!'] }); })(); bom.hero = true;

  // ---- on the lake: swan boats, the old turtle, a fish; and a balloon over the roofs ---------------------------------------------------------------
  const loose = ([pts, paint], o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.06, pxPerUnit: 50, back: false, contact: null, folds: [], ...o }); [['#f6efe0', 1], ['#e9b7bd', -1]].forEach(([c, side]) => { const g = new THREE.Group(), m = loose(swanBoat(c)); g.add(m); const P = { node: new THREE.Group(), card: g, j: {}, kind: 'boat', h: 2.4, scale: 0.95 }; P.node.add(g); add(P, 'Thuyền thiên nga', 0, -7 + side * 5, { swan: { side, p: side * 2, w: 0.1 }, says: ['Đạp nào, đạp nào!', 'Mát quá đi!'] }); });
  const afloat = (art, s) => { const g = new THREE.Group(), m = loose(art); g.add(m); g.scale.setScalar(s); g.visible = false; H.scene.add(g); return g; }, old = afloat(turtle(), 1.05), leap = afloat(fish(), 1); let oldT = -6, oldAt = [-8.6, -2.6], fishT = 9, fishAt = [0, 0], fishDir = 1;
  const sky = new THREE.Group(); { const m = loose(drawnPiece((g, ink) => { g.fillStyle = ink('#8a5a3c'); D.rect(g, -0.45, 0, 0.9, 0.6, 0.1); g.fillStyle = ink('#e8dcc0'); fillLimb(g, -0.35, 0.6, -0.7, 1, -1, 1.6, 0.05, 0.05); fillLimb(g, 0.35, 0.6, 0.7, 1, 1, 1.6, 0.05, 0.05); g.fillStyle = ink(C.red); D.ell(g, 0, 3.4, 2, 2.2); g.fillStyle = ink(C.gold); D.ell(g, 0, 3.4, 1.3, 2.2); g.fillStyle = ink(C.cream); D.ell(g, 0, 3.4, 0.55, 2.2); g.fillStyle = ink(C.teal); D.rect(g, -1.95, 3.1, 3.9, 0.5); g.fillStyle = ink(C.red); D.rect(g, -0.5, 1.15, 1, 0.16); }, { w: 4.2, h: 5.7, name: 'balloon' })); sky.add(m); H.scene.add(sky); }

  // ---- behaviour ---------------------------------------------------------------------------------------------------------------------
  const target = (a, x, z, mode) => { a.tx = x; a.tz = z; a.mode = mode; a.stuck = 0; a.homeT = 0; }, rest = (a, t) => { a.mode = 'idle'; a.t = t; };
  const fold = (a, up) => { if (a.hidden === !up) return; a.hidden = !up; a.h.manual = !up; H.fold(a.h, up, 0); };
  /** One step toward the goal, round whatever stands in the way; false while still going. Nobody steps off the kerb but at a zebra, on green. */
  function move(a, dt, sp) {
    const p = a.pos, dx = a.tx - p.x, dz = a.tz - p.z, d = Math.hypot(dx, dz); if (d < 0.14) return true;
    let vx = dx / d, vz = dz / d; const m = Math.min(d, sp * dt);
    for (const [ox, oz, r] of V.obstacles) { const ex = p.x - ox, ez = p.z - oz, e = Math.hypot(ex, ez), R = r + 0.35; if (e > R + 0.8 || e < 1e-3 || Math.hypot(a.tx - ox, a.tz - oz) < R) continue; const toward = -(vx * ex + vz * ez) / e; if (toward <= 0) continue; const side = Math.sign(ex * vz - ez * vx) || 1, k = clamp((R + 0.8 - e) / 0.8, 0, 1); vx = lerp(vx, -ez / e * side, k); vz = lerp(vz, ex / e * side, k); if (e < R) { vx += ex / e * 0.7; vz += ez / e * 0.7; } }
    const l = Math.hypot(vx, vz) || 1; let nx = p.x + vx / l * m, nz = p.z + vz / l * m;
    if (V.onWater(nx, nz, 0.5)) { const q = Math.atan2((nz - LAKE.z) / LAKE.rz, (nx - LAKE.x) / LAKE.rx); nx = LAKE.x + Math.cos(q) * (LAKE.rx + 0.55); nz = LAKE.z + Math.sin(q) * (LAKE.rz + 0.55); }      // along the shore
    a.waits = false; if (!a.panic && onRoad(nx, nz) && !onRoad(p.x, p.z)) { const q = zebraAt(nx, nz, 0.5); if (!q) return true; if (!traffic.mayCross(q, 7 / sp)) { a.waits = true; a.head = [dx, dz]; return false; } }
    const moved = Math.hypot(nx - p.x, nz - p.z); a.stuck = (a.stuck || 0) + (moved < m * 0.3 ? dt : -a.stuck * 0.1); if (moved > 0.002) a.head = [nx - p.x, nz - p.z];
    p.x = nx; p.z = nz; a.ph += moved / (a.P.h * a.s) * 5.2; return a.stuck > 2.5;
  }
  function pose(a, dt) {
    const j = a.P.j, g = a.gait, s = Math.sin(a.ph), t = a.life; let y = 0, tilt = 0;
    if (a.kind === 'person') {
      const run = a.brisk || a.mode === 'flee' ? 0.85 : 0.55, up = j.brolly && env.rain > 0.16 && a.mode !== 'in'; let aF = -s * run * 0.8 * g, aB = s * run * 0.8 * g, head = Math.sin(t * 0.9) * 0.04; if (a.brisk) { aF += 0.7 * g; aB += 0.7 * g; }
      if (g < 0.3) { const q = Math.sin(t * 2.4);
        if (a.act === 'direct') { const k = Math.sin(t * 0.8); aF = k > 0.2 ? 1.6 : k < -0.4 ? 2.6 + Math.sin(t * 7) * 0.2 : 0.4; aB = k < 0.1 ? -1.5 : -0.2; } else if (a.act === 'read') { aF = 0.95 + q * 0.05; head = -0.14; } else if (a.act === 'phone') { aF = 1.15; head = -0.2 + Math.sin(t * 0.7) * 0.06; } else if (a.act === 'film') { aF = aB = 1.45 + Math.sin(t * 0.6) * 0.1; } else if (a.act === 'talk') { aF = 1.35; aB = 0.5 + q * 0.35; head = Math.sin(t * 3) * 0.05; } else if (a.act === 'tray') { aF = 1.3 + q * 0.04; }
        else if (a.act === 'sweep') { aF = 0.5 + q * 0.5; aB = 0.6 + q * 0.4; tilt = -0.08; } else if (a.act === 'paint') { aF = 1.4 + Math.sin(t * 3.1) * 0.25; aB = 0.3; } else if (a.act === 'strum') { aF = 0.75 + Math.sin(t * 9) * 0.22; aB = 1.15; tilt = Math.sin(t * 2.2) * 0.04; y = Math.abs(Math.sin(t * 2.2)) * 0.06; } else if (a.act === 'cook') { aF = 0.9 + Math.sin(t * 5) * 0.35; aB = 0.9; } else if (a.act === 'work') { aF = 1.2 + Math.abs(Math.sin(t * 4)) * 0.9; tilt = -0.08; }
        else if (a.act === 'dance') { const b = H.wind.time * 2.6; aF = 1.6 + Math.sin(b) * 1.2; aB = 1.6 - Math.sin(b) * 1.2; tilt = Math.sin(b * 0.5) * 0.12; y = Math.abs(Math.sin(b)) * 0.12; } else if (a.act === 'chess') { aF = Math.sin(t * 0.7) > 0.5 ? 1.2 : 0.5; head = -0.16; } else if (a.act === 'wave') { aB = 2.4 + Math.sin(t * 3) * 0.2; } else if (a.act === 'play') { aF = 1.6 + Math.sin(t * 7) * 0.5; aB = 1.6 - Math.sin(t * 7) * 0.5; y = Math.abs(Math.sin(t * 4.5)) * 0.35; } }
      if (j.brolly) { j.brolly.visible = up; if (up) { aF = Math.min(aF, 0.9); aF = Math.max(aF, 0.7); j.brolly.rotation.z = H.wind.lean * 1.5 - tilt + Math.sin(t * 2) * 0.03; } }
      if (!up && env.rain > 0.2 && a.mode === 'home') { aF = 2.7; aB = 2.5; } if (a.wave > 0) { a.wave -= dt; aB = 2.5 + Math.sin(t * 11) * 0.4; if (!up) aF = Math.max(aF, 1.2); }
      if (a.panic > 0 && a.mode === 'flee') { aF = 2.6 + Math.sin(t * 15) * 0.45; aB = 2.4 + Math.sin(t * 13 + 1) * 0.45; }   // arms up, running from the meteor
      if (j.pole) { aF = 1.9; aB = 0.2; j.pole.rotation.z = Math.sin(a.ph * 0.5) * 0.04 * g; j.baskL.rotation.z = Math.sin(a.ph + 0.6) * 0.16 * g + H.wind.lean; j.baskR.rotation.z = Math.sin(a.ph) * 0.16 * g + H.wind.lean; } if (j.balloons) j.balloons.rotation.z = Math.sin(t * 1.2) * 0.05 - H.wind.lean * 3;
      j.armF.rotation.z = damp(j.armF.rotation.z, aF, 12, dt); j.armB.rotation.z = damp(j.armB.rotation.z, aB, 12, dt); j.legF.rotation.z = s * run * g; j.legB.rotation.z = -s * run * g; j.head.rotation.z = damp(j.head.rotation.z, head, 8, dt); y += Math.abs(Math.cos(a.ph)) * 0.09 * g; tilt += (a.brisk ? -0.1 : -0.05) * g;
    } else if (j.fF) { j.fF.rotation.z = j.bB.rotation.z = s * 0.6 * g; j.fB.rotation.z = j.bF.rotation.z = -s * 0.6 * g; y = Math.abs(s) * 0.05 * g; let hd = Math.sin(t * 1.1) * 0.05; if (g < 0.3 && a.act === 'lick') hd = Math.max(0, Math.sin(t * 0.6)) * (-0.45 + Math.sin(t * 6) * 0.12); if (a.wave > 0) { a.wave -= dt; hd = 0.35 + Math.sin(t * 14) * 0.12; } j.head.rotation.z = damp(j.head.rotation.z, hd, 8, dt); if (j.tail) j.tail.rotation.z = Math.sin(t * (a.act === 'wag' ? 9 : 2.2)) * (a.act === 'wag' ? 0.42 : 0.22); }
    else { tilt = Math.sin(t * 1.1) * 0.03; y = Math.sin(t * 1.4) * 0.05 - 0.06; }
    if (a.jump > 0) { a.jump = Math.max(0, a.jump - dt * 1.7); y += Math.sin(a.jump * Math.PI) * 0.75 * Math.sqrt(a.P.h) * (a.kind === 'boat' ? 0.25 : 1); }
    const c = a.P.card; c.position.y = y + a.hop; c.rotation.z = damp(c.rotation.z, tilt, 14, dt); const q = Math.hypot(...a.head) || 1, side = (a.head[0] * Math.cos(H.cam.yaw) - a.head[1] * Math.sin(H.cam.yaw)) / q; if (Math.abs(side) > 0.12) a.face = Math.sign(side);
    a.flip = damp(a.flip, a.face, 12, dt); if (Math.abs(a.flip) < 0.3) a.flip = a.face * 0.3; c.scale.x = a.flip;   // a paper flip, never edge-on
  }
  function step(t, dt) {
    old.visible = leap.visible = false; sky.visible = !env.folded; if (env.folded) return;   // the picture is folded flat: nobody stirs
    const dark = env.night > 0.6, late = env.hour > 22.5 || env.hour < 4.8;
    for (const a of actors) {
      a.life += dt; a.gait = damp(a.gait, a.mode === 'idle' || a.mode === 'in' || a.waits ? 0 : 1, 8, dt); const stay = a.keep || env.festival;
      if (a.drive) a.drive(dt);
      else if (a.swan) { const b = a.swan; b.p += dt * b.w * (a.wave > 0 ? 4 : 1); if (a.wave > 0) a.wave -= dt; const u = Math.PI / 2 + Math.sin(b.p) * 1, x = LAKE.x + Math.cos(u) * 12, z = LAKE.z + b.side * Math.sin(u) * 5.5; a.head = [x - a.pos.x || 0.01, z - a.pos.z]; a.pos.x = x; a.pos.z = z; }
      else {
        const go = a.home && !stay && ((a.night && dark) || (late && !OWLS.test(a.name)) || (a.wet && env.rain > 0.3));
        if (a.hidden) { if (!go) { a.t -= dt; if (a.t <= 0) { fold(a, true); a.mode = 'idle'; a.t = 0.8; } } else a.t = Math.random() * 3; }
        else {
          if (go && a.mode !== 'home') target(a, a.home[0] + (Math.random() - 0.5) * 0.6, a.home[1], 'home');
          if (a.mode === 'home') { if (!go) rest(a, 1); else if (move(a, dt, a.speed * (a.brisk ? 1.2 : 2.1)) || (a.homeT += dt) > 16) { a.mode = 'in'; fold(a, false); a.t = Math.random() * 3; } }
          else if (a.mode === 'flee') { if (move(a, dt, a.speed * 2.2)) rest(a, 1); }
          else if (a.mode === 'walk') { if (move(a, dt, a.speed * (env.wind > 0.7 ? 0.85 : 1))) rest(a, a.brisk ? 0 : a.route ? 0.3 + Math.random() * 1.8 : 2 + Math.random() * 5); }
          else { if (!a.keep) a.t -= dt; a.mode = 'idle';
            if (a.follow) { const f = a.follow; if (f.hidden) { if (a.t <= 0) fold(a, false), a.t = 1; } else { const x = f.pos.x + a.off[0], z = f.pos.z + a.off[1]; if (Math.hypot(x - a.pos.x, z - a.pos.z) > 0.9) target(a, x, z, 'walk'); } }
            else if (a.t <= 0) { if (a.route) { a.ri = (a.ri + 1) % a.route.length; target(a, ...a.route[a.ri], 'walk'); } else if (a.area) { const [x0, x1, z0, z1] = a.area; if (x1 - x0 < 0.3) { a.head = [a.look ?? 1, 0]; a.t = 4; } else target(a, lerp(x0, x1, Math.random()), lerp(z0, z1, Math.random()), 'walk'); } else a.t = 3; } }
        }
      }
      a.h.group.visible = !a.unseen && !(a.hidden && a.h.p < 0.06); a.pos.y = 0.04 + (a.swan ? 0 : deckY(a.pos.x, a.pos.z)); pose(a, dt);
    }
    const yaw = H.cam.yaw; oldT += dt; if (oldT > 26) { oldT = -8 - Math.random() * 14; const s = Math.random() < 0.5; oldAt = s ? [-8.8 + Math.random() * 2, -2.6] : [9 + Math.random() * 2, -4.2]; }    // the old turtle comes up to look about
    if (oldT > 0 && oldT < 9) { old.visible = true; const k = Math.min(1, oldT * 0.8, (9 - oldT) * 0.8); old.position.set(oldAt[0] + oldT * 0.16 * Math.cos(yaw), -1.35 + k * 1.3 + Math.sin(t * 1.5) * 0.05, oldAt[1] - oldT * 0.16 * Math.sin(yaw)); old.rotation.y = yaw; if (Math.random() < dt * 1.6) fx.ripple(old.position.x, old.position.z, 1.6); }
    if (fishT < 1.1) { fishT += dt; const u = fishT / 1.1, o = fishDir * (u - 0.5) * 3; leap.visible = u < 1; leap.position.set(fishAt[0] + o * Math.cos(yaw), Math.sin(u * Math.PI) * 2.4 - 0.6, fishAt[1] - o * Math.sin(yaw)); leap.rotation.set(0, yaw, fishDir * (0.9 - u * 1.8)); leap.scale.x = fishDir; if (u >= 1) fx.ripple(leap.position.x, leap.position.z); }
    const w = H.wind.time * 0.035; sky.position.set(Math.cos(w) * 30, 17.5 + Math.sin(H.wind.time * 0.5) * 0.7, -14 + Math.sin(w) * 20); sky.rotation.set(0, yaw, Math.sin(H.wind.time * 0.8) * 0.05 - H.wind.lean);
  }
  /** Touch somebody: they speak and react. */
  function poke(a) { const say = a.says[(a.si = ((a.si ?? -1) + 1)) % a.says.length]; a.jump = 1; a.wave = 1.6; if ((a.kind === 'cat' || a.kind === 'dog') && a.area) target(a, lerp(a.area[0], a.area[1], Math.random()), lerp(a.area[2], a.area[3], Math.random()), 'flee'); return say; }
  const splash = (x, z) => { if (Math.random() < 0.35 && oldT < 0) { oldT = 0; oldAt = [x, z]; return 'Cụ Rùa nổi kìa!'; } fishT = 0; fishAt = [x, z]; fishDir = Math.random() < 0.5 ? -1 : 1; fx.ripple(x - fishDir * 1.5 * Math.cos(H.cam.yaw), z + fishDir * 1.5 * Math.sin(H.cam.yaw)); return null; };
  return { actors, step, poke, splash, fold, target };
}
