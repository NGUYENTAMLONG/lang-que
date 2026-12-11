// How the villagers and animals live: each walks its own round, runs for shelter from the rain, goes home at night,
// and answers when it is touched. Positions in world units; `env` is the live weather { hour, night, rain, wind }.
import * as THREE from 'three';
import * as K from './cast.js';
import { C, boatHull, boatRoof, kite, fish } from './art.js';
import { BRIDGE, POND, deckY, riverZ } from './village.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';

const TAU = Math.PI * 2, lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function buildActors(H, V, env, fx) {
  const actors = [];
  /** An actor: puppet P at (x, z). opt: home [x, z] (shelter), area [x0, x1, z0, z1] or route [[x, z], ...], speed,
   *  shelterAt (how much rain sends it home), nightHome, inside (folds away at home), act(a, dt) (idle pose), says. */
  function add(P, x, z, opt = {}) {
    const s = P.scale || 1; P.node.scale.setScalar(s);
    const h = H.popup(null, null, { x, z, node: P.node, height: P.h * s, scale: s, yaw: 0, order: 6 + (36 - z) / 5 + Math.random() }); 
    const a = { P, h, pos: h.group.position, kind: P.kind, speed: 1.5, shelterAt: 0.28, nightHome: true, inside: false, says: ['...'], ...opt, s, mode: 'idle', t: 1 + Math.random() * 4, ph: Math.random() * 6, face: opt.face || 1, flip: opt.face || 1, gait: 0, tx: x, tz: z, jump: 0, hop: 0, life: Math.random() * 100, ri: 0, hidden: false };
    a.home0 = [x, z]; a.head = [a.face, 0]; actors.push(a); return a;
  }
  const label = (a, name) => { a.name = name; return a; };

  // ---- the cast -----------------------------------------------------------------------------------------------------------
  const man = (n, o) => K.person(H, n, { scale: 1.16, ...o }), child = (n, o) => { const P = K.person(H, n, o); P.scale = 0.86; return P; };
  const D = V.doors;
  label(add(man('ganh', { shirt: '#7c3f2d', pants: '#2f2826', yem: true, tool: K.tools.ganh }), -6, -1, { route: [[-5, -1.5], [-4.6, -7], [-2, -11.6], [3.4, -7.4], [7.4, -4.6], [3, -3], [-5, -1.5], [-13, -2.2], [-18, -1.2], [-10, -1.6]], home: D.A, inside: true, speed: 2.0, says: ['Ai mua gì không?', 'Cau tươi đây!', 'Rau mới hái đây!'] }), 'Cô gánh hàng');
  label(add(man('giengg', { shirt: '#8c5b3f', pants: '#37597a', skirt: true, hat: 'khan' }), -7.6, -4.6, { area: [-8, -6.4, -5.2, -3.6], home: D.C, inside: true, face: -1, act: 'draw', says: ['Nước giếng mát lắm!', 'Trời này giặt đồ thích ghê!'] }), 'Cô gánh nước');
  label(add(man('cu', { shirt: '#4b4a58', pants: '#efe6d2', hat: 'cu', tool: K.tools.fan }), -13, -9.4, { area: [-14.5, -11.6, -9.8, -8.6], home: D.dinh, inside: true, speed: 0.8, act: 'fan', says: ['Ngày xưa làng mình...', 'Mát quá, ngồi đây hóng gió!'] }), 'Cụ đồ');
  label(add(man('nong1', { shirt: C.brown, pants: '#4a3a30', tool: null }), 18.2, -17.4, { area: [16.4, 22, -19.4, -16.2], home: [20.6, -14.1], inside: true, speed: 0.9, act: 'plant', says: ['Lúa năm nay tốt lắm!', 'Cấy nốt thửa này thôi!'] }), 'Cô thợ cấy');
  label(add(man('nong2', { shirt: C.indigo, pants: '#3b2f2a', yem: false }), 21, -18.6, { area: [16.4, 22, -19.8, -16.2], home: [20.6, -14.1], inside: true, speed: 0.9, act: 'plant', says: ['Một nắng hai sương...', 'Nghỉ tay uống nước đã!'] }), 'Bác thợ cấy');
  const be1 = label(add(child('be1', { hat: 'trai', bare: true, pants: '#2f5d57' }), -6, -13, { area: [-9.4, 1.6, -15.2, -11.4], home: D.dinh, inside: true, speed: 3.2, act: 'play', says: ['Bắt em đi!', 'Hi hi hi!', 'Ra đình chơi đi!'] }), 'Cu Tí');
  label(add(child('be2', { shirt: '#c96a7b', pants: '#37597a', hat: 'bun' }), -2, -12.4, { area: [-9.4, 1.6, -15.2, -11.4], home: D.dinh, inside: true, speed: 3, act: 'play', says: ['Cho chơi với!', 'Ô ăn quan không?'] }), 'Bé Na');
  // the hero of the story (quest.js): an ordinary village child until the story begins
  const bom = label(add(child('bom', { shirt: '#c43c2a', pants: '#37597a', hat: 'trai', tool: K.tools.fan }), -6, 0.2, { area: [-8, -3.4, -2.4, 0.4], home: D.C, inside: true, speed: 2.2, says: ['Cháu là Bờm đây!', 'Quạt mo của cháu đấy!'] }), 'Bờm'); bom.hero = true;
  // the boy with the flute, on the buffalo
  const trau = label(add(K.buffalo(H), -17.5, 0.3, { area: [-24, -10, -0.5, 0.8], home: [-14.6, -9.4], speed: 0.9, shelterAt: 0.4, nightHome: true, act: 'graze', says: ['Nghé ọ!', 'Ùm bò...'] }), 'Trâu và cậu bé thổi sáo');
  { const R = child('muc', { shirt: '#e3b04a', pants: '#8e3f2b', hat: 'trai', tool: K.tools.flute }); R.node.scale.setScalar(0.8); R.node.position.set(-0.1, 1.45, 0.14); trau.P.card.add(R.node); R.j.legF.rotation.z = 0.9; R.j.legB.rotation.z = 0.5; R.j.armF.rotation.z = 1.35; R.j.armB.rotation.z = 1.2; trau.rider = R; }
  label(add(K.dog(H), 5.4, -4.6, { area: [2.4, 12.6, -5.6, -2.6], home: [7.4, -6.6], speed: 2.4, act: 'wag', says: ['Gâu gâu!', 'Gâu!'] }), 'Con vàng');
  label(add(K.cat(H), 11.4, -5.6, { area: [9.4, 13.2, -6.4, -4.2], home: [11.2, -6.9], speed: 1.6, act: 'lick', shelterAt: 0.1, nightHome: false, says: ['Meo!', 'Méo...'] }), 'Mèo tam thể');
  label(add(K.pig(H), 23.6, -5.6, { area: [22, 25.6, -6.4, -4.8], home: [23.4, -6.6], speed: 0.9, act: 'root', nightHome: false, shelterAt: 0.6, says: ['Ụt ịt!', 'Éc éc!'] }), 'Lợn Đông Hồ');
  label(add(K.pig(H, 'pig2', 0.6), 24.8, -5.2, { area: [22, 25.8, -6.4, -4.6], home: [25, -6.6], speed: 1.3, act: 'root', nightHome: false, shelterAt: 0.6, says: ['Ịt ịt!'] }), 'Lợn con');
  const roost = [14.3, -8.2];
  label(add(K.hen(H, { name: 'rooster', rooster: true, body: '#c2542f', wing: '#8f3524', scale: 1.15 }), 0.6, -7.2, { area: [-2.6, 4, -9.6, -5.6], home: [4, -8.6], speed: 1.9, act: 'peck', says: ['Ò ó o o...!', 'Cục cục!'] }), 'Gà trống');
  const hen = label(add(K.hen(H), 12.6, -8, { area: [10.6, 15.6, -7, -4.6], home: roost, speed: 1.5, act: 'peck', says: ['Cục tác!', 'Cục ta cục tác!'] }), 'Gà mái');
  for (let i = 0; i < 5; i++) label(add(K.chick(H), 12 + i * 0.5, -7.4, { follow: hen, off: [(i - 2) * 0.62, 0.5 + (i % 2) * 0.35], area: [10, 16, -7.6, -4], home: [roost[0] + (i - 2) * 0.4, roost[1] + 0.4], speed: 2.4, act: 'peck', says: ['Chiếp chiếp!'] }), 'Gà con');
  label(add(K.hen(H, { name: 'hen2', body: '#e6d5ae', wing: '#c9a877', tail: '#8a6a45', scale: 0.95 }), -19, -1.2, { area: [-24.5, -18.4, -2, -0.4], home: [-23.8, -2.2], speed: 1.5, act: 'peck', says: ['Cục tác!'] }), 'Gà mơ');
  label(add(K.hen(H, { name: 'hen3', body: '#51413a', wing: '#33291f', tail: '#2b2018', scale: 0.95 }), 19.4, -6, { area: [17.6, 21, -6.6, -5], home: [18.6, -7.4], speed: 1.5, act: 'peck', says: ['Quác!', 'Cục cục!'] }), 'Gà ri');
  // on the water
  const ducks = [[0.5, 0.4, {}], [0.62, 2.4, { name: 'duckg', body: '#cbb79a', head: '#2f6b57', wing: '#8a7560' }], [0.4, 4.3, {}]];
  for (const [k, p, o] of ducks) label(add(K.duck(H, o), POND.x, POND.z, { swim: { k, p }, says: ['Cạp cạp!', 'Quạc quạc!'], name: 'Vịt' }), 'Vịt bầu');
  for (let i = 0; i < 3; i++) label(add(K.duck(H, { name: i ? 'duckling' : 'duck', ...(i ? { body: '#f0cf6a', head: '#f0cf6a', wing: '#dbb04a', scale: 0.55 } : {}) }), 2 - i * 1.7, 4, { river: { x: 2 - i * (i ? 1.25 : 0) - (i ? 0.5 : 0), v: 0.75, z: -0.9 }, says: ['Cạp cạp!'] }), i ? 'Vịt con' : 'Vịt mẹ');
  for (const [x, z, f] of [[17, -20, 1], [24.2, -16.4, -1], [-27, -18.6, 1]]) label(add(K.egret(H), x, z, { area: [x - 1.5, x + 1.5, z - 0.6, z + 0.6], face: f, speed: 0.8, act: 'stand', shelterAt: 2, nightHome: false, egret: true, says: ['Quác!'] }), 'Cò trắng');
  const frogs = [[11.8, 0.4], [20.4, 0.3], [-1, 1.2]].map(([x, z], i) => label(add(K.frog(H), x, z, { area: [x - 1.6, x + 1.6, z - 0.3, z + 0.3], frog: true, shelterAt: 2, nightHome: false, says: ['Ộp ộp!', 'Ếch ộp!'], face: i % 2 ? -1 : 1 }), 'Ếch'));
  // ---- across the river -----------------------------------------------------------------------------------------------------
  label(add(man('dicho', { shirt: '#3f6d5c', pants: '#2f2826', skirt: true, hat: 'non' }), 3, 0.6, { route: [[9, 0.7], [9, 4.4], [9, 8.4], [4, 12.5], [-6, 13], [-14, 14], [-21, 13.6], [-12, 12.8], [3, 12.6], [9, 8.4], [9, 4.4], [9, 0.7], [2, 0.6], [-4.6, -1], [-4.4, -7], [-4.6, -1], [4, 0.6]], home: D.A, inside: true, speed: 1.9, says: ['Đi chợ đây!', 'Phiên chợ hôm nay đông ghê!'] }), 'Bà đi chợ');
  label(add(man('ban1', { shirt: '#a5482f', pants: '#37302c', yem: true, hat: 'khan' }), -9, 14.8, { area: [-10.6, -7, 14, 15], home: [-9.6, 16.4], inside: true, speed: 0.7, act: 'fan', says: ['Cam ngọt đây!', 'Mua mở hàng đi nào!'] }), 'Cô bán hoa quả');
  label(add(man('ban2', { shirt: '#4c6b8a', pants: '#3a2d2a', skirt: true, hat: 'non' }), -17, 15, { area: [-18.8, -14.6, 14.2, 15.2], home: [-16.4, 16.9], inside: true, speed: 0.7, act: 'fan', says: ['Rau sạch vườn nhà!', 'Bún riêu nóng đây!'] }), 'Cô bán rau');
  label(add(man('ban3', { shirt: '#6e5a3a', pants: '#2f3a3a', hat: 'khan' }), -23.6, 14.4, { area: [-25, -21.6, 13.8, 14.8], home: [-23.2, 16.3], inside: true, speed: 0.7, act: 'fan', says: ['Bánh đa, bánh đúc!', 'Ăn quà không cháu?'] }), 'Bà bán bánh');
  label(add(man('su', { shirt: '#a87a3a', pants: '#8a6230', hat: 'su', skirt: true, tool: K.tools.broom }), 41.6, -2, { area: [40.2, 43, -5, 1.4], home: D.chua, inside: true, speed: 0.8, act: 'sweep', says: ['A Di Đà Phật.', 'Lá đa rụng đầy sân chùa...'] }), 'Sư thầy quét lá');
  label(add(man('nong3', { shirt: '#5f7a4a', pants: '#3b2f2a' }), -6, 27.4, { area: [-11, 3.6, 26.4, 31], home: [-2, 24.2], speed: 0.9, act: 'plant', nightHome: true, inside: true, says: ['Vụ này chắc được mùa!', 'Cố nốt luống này thôi!'] }), 'Cô cấy lúa');
  label(add(child('be3', { shirt: '#e3b04a', pants: '#37597a', hat: 'trai' }), 12, 15, { area: [5, 19, 13.6, 18.4], home: D.D, inside: true, speed: 3, act: 'play', says: ['Trốn tìm không?', 'Em ở đây nè!'] }), 'Cu Bi');
  const bikeA = label(add(K.bike(H), -30, 12.6, { route: [[-44, 12.6], [-20, 12.4], [2, 12.2], [24, 12.2], [46, 12.6], [24, 12.6], [0, 12.6], [-22, 12.8]], home: D.E, inside: true, speed: 4, shelterAt: 0.4, says: ['Kính coong!', 'Tránh đường cho tôi nhé!'] }), 'Chú đạp xe');
  { const R = man('xe', { shirt: '#f0e6cf', pants: '#37597a', hat: 'non' }); R.node.scale.setScalar(0.92); R.node.position.set(-0.42, 0.62, 0.02); bikeA.P.card.add(R.node); R.j.armF.rotation.z = 1.1; R.j.armB.rotation.z = 1.0; bikeA.rider = R; }
  label(add(K.buffalo(H), -44, -2.4, { area: [-48, -38, -3.8, -1.2], home: [-48.6, -6.8], speed: 0.8, shelterAt: 0.5, act: 'graze', says: ['Nghé ọ!'] }), 'Trâu gặm cỏ');
  label(add(K.dog(H), 27, 14, { area: [22, 31, 13.4, 14.8], home: [27.6, 15], speed: 2.4, act: 'wag', says: ['Gâu gâu!', 'Ẳng ẳng!'] }), 'Con vện');
  label(add(K.hen(H), -36, 14.6, { area: [-41, -34.6, 13.6, 15.2], home: [-40, 15.6], speed: 1.5, act: 'peck', says: ['Cục tác!'] }), 'Gà mái');
  label(add(K.hen(H, { name: 'hen2', body: '#e6d5ae', wing: '#c9a877', tail: '#8a6a45', scale: 0.95 }), 37, 15, { area: [35, 41, 13.8, 15.2], home: [39.6, 15.4], speed: 1.5, act: 'peck', says: ['Cục cục!'] }), 'Gà mơ');
  for (const [x, z, f] of [[-8, 30, 1], [24, 35, -1], [36, -24, 1]]) label(add(K.egret(H), x, z, { area: [x - 1.5, x + 1.5, z - 0.6, z + 0.6], face: f, speed: 0.8, act: 'stand', shelterAt: 2, nightHome: false, egret: true, says: ['Quác!'] }), 'Cò trắng');
  // the sampan and its boatman
  const boat = (() => { const g = new THREE.Group(), mk = ([pts, paint], o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.06, pxPerUnit: 52, back: false, contact: null, folds: [], ...o });
    const hull = mk(boatHull()), roof = mk(boatRoof()), hullB = new THREE.Mesh(hull.geometry, hull.material); hullB.position.set(0, 0.04, -0.5); hullB.castShadow = true; roof.position.set(-0.5, 0.42, -0.1); hull.position.z = 0.22; g.add(hullB, roof, hull);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#6b4726' })); floor.scale.set(2.5, 1, 0.42); floor.position.set(0, 0.42, -0.14); g.add(floor);
    const P = man('lai', { shirt: '#5b4636', pants: '#33414a', tool: K.tools.pole }); P.node.position.set(1.55, 0.35, -0.12); P.node.scale.setScalar(0.92); g.add(P.node);
    const rig = { node: new THREE.Group(), card: g, j: P.j, kind: 'boat', h: 3 }; rig.node.add(g); rig.scale = 1;
    return label(add(rig, -16, 4.2, { boat: { x: -16, v: 1.15 }, says: ['Đò ơi!', 'Ai sang sông không?'] }), 'Bác lái đò'); })();

  // ---- the kite, high over the court, and its string --------------------------------------------------------------------------
  const [kp, kpaint] = kite(), km = makeCard(kp, { paint: kpaint, paper: H.paper, thickness: 0.05, pxPerUnit: 48, back: false, contact: null, folds: [] }), kg = new THREE.Group(); kg.add(km); km.position.y = -1.1; kg.scale.setScalar(1.25); kg.visible = false; H.scene.add(kg);
  const strN = 16, strG = new THREE.BufferGeometry(); strG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(strN * 3), 3));
  const str = new THREE.Line(strG, new THREE.LineBasicMaterial({ color: '#fff6dd', transparent: true, opacity: 0.75 })); str.frustumCulled = false; str.visible = false; H.scene.add(str);
  let kiteK = 0;
  // a fish that leaps when the water is touched
  const [fp, fpaint] = fish(), fm = makeCard(fp, { paint: fpaint, paper: H.paper, thickness: 0.05, pxPerUnit: 56, back: false, contact: null, folds: [] }), fishG = new THREE.Group(); fm.position.y = -0.4; fishG.add(fm); fishG.visible = false; H.scene.add(fishG); let fishT = 9, fishAt = [0, 0], fishDir = 1;

  // ---- behaviour ----------------------------------------------------------------------------------------------------------------
  const target = (a, x, z, mode) => { a.tx = x; a.tz = z; a.mode = mode; a.stuck = 0; a.homeT = 0; };
  const rest = (a, t) => { a.mode = 'idle'; a.t = t; };
  const fold = (a, up) => { if (a.hidden === !up) return; a.hidden = !up; a.h.manual = !up; H.fold(a.h, up, 0); };
  function move(a, dt, sp) {
    const p = a.pos, dx = a.tx - p.x, dz = a.tz - p.z, d = Math.hypot(dx, dz);
    if (d < 0.12) return true;
    let vx = dx / d, vz = dz / d; const m = Math.min(d, sp * dt);
    for (const [ox, oz, r] of V.obstacles) {       // slide round whatever stands in the way, on the side nearer the goal
      const ex = p.x - ox, ez = p.z - oz, e = Math.hypot(ex, ez), R = r + 0.35;
      if (e > R + 0.8 || e < 1e-3 || Math.hypot(a.tx - ox, a.tz - oz) < R) continue;
      const toward = -(vx * ex + vz * ez) / e; if (toward <= 0) continue;
      const side = Math.sign(ex * vz - ez * vx) || 1, k = clamp((R + 0.8 - e) / 0.8, 0, 1);
      vx = lerp(vx, -ez / e * side, k); vz = lerp(vz, ex / e * side, k); if (e < R) { vx += ex / e * 0.7; vz += ez / e * 0.7; }
    }
    const l = Math.hypot(vx, vz) || 1; let nx = p.x + vx / l * m, nz = p.z + vz / l * m;
    if (V.onWater(nx, nz, 0.35) && !V.onWater(p.x, p.z, 0.35) && !a.sail) { nz = p.z + (nz > POND.z && Math.abs(nx - POND.x) < 7 && nz < 1 ? 1 : -1) * m; if (V.onWater(nx, nz, 0.3)) { nx = p.x; nz = p.z; } }
    const moved = Math.hypot(nx - p.x, nz - p.z); a.stuck = (a.stuck || 0) + (moved < m * 0.3 ? dt : -a.stuck * 0.1);
    if (moved > 0.002) a.head = [nx - p.x, nz - p.z];
    p.x = nx; p.z = nz; a.ph += moved / (a.P.h * a.s) * 5.2; a.dist = d;
    return a.stuck > 2.5;
  }
  function pose(a, dt) {          // swing the limbs about their pins
    const j = a.P.j, g = a.gait, s = Math.sin(a.ph), t = a.life; let y = 0, tilt = 0;
    if (a.kind === 'person') {
      const run = a.mode === 'flee' || a.mode === 'home' ? 0.85 : 0.55;
      let aF = -s * run * 0.8 * g, aB = s * run * 0.8 * g, head = Math.sin(t * 0.9) * 0.04, body = 0;
      if (g < 0.3 && a.mode === 'idle') {
        if (a.act === 'plant') { const k = 0.5 + 0.5 * Math.sin(t * 2.1); tilt = -0.28 - 0.3 * k; aF = 0.8 + 0.5 * k; aB = 0.5 + 0.7 * (1 - k); }
        else if (a.act === 'draw') { aF = 1.1 + Math.sin(t * 2.6) * 0.6; aB = 1.1 - Math.sin(t * 2.6) * 0.6; tilt = -0.06; }
        else if (a.act === 'sweep') { aF = 0.5 + Math.sin(t * 2.4) * 0.5; aB = 0.6 + Math.sin(t * 2.4) * 0.4; tilt = -0.08; }
        else if (a.act === 'fan') { aF = 1.0 + Math.sin(t * 5) * 0.35; }
        else if (a.act === 'play') { aF = 1.6 + Math.sin(t * 7) * 0.5; aB = 1.6 - Math.sin(t * 7) * 0.5; y = Math.abs(Math.sin(t * 4.5)) * 0.35; }
      }
      if (a.wave > 0) { a.wave -= dt; aF = 2.5 + Math.sin(t * 11) * 0.4; }
      if (a.mode === 'home' && env.rain > 0.2) { aF = 2.7; aB = 2.5; }           // hands over the head
      if (j.pole) { aF = 1.9; aB = 0.2; j.pole.rotation.z = Math.sin(a.ph * 0.5) * 0.04 * g; j.baskL.rotation.z = Math.sin(a.ph + 0.6) * 0.16 * g + H.wind.lean; j.baskR.rotation.z = Math.sin(a.ph) * 0.16 * g + H.wind.lean; }
      j.armF.rotation.z = damp(j.armF.rotation.z, aF, 12, dt); j.armB.rotation.z = damp(j.armB.rotation.z, aB, 12, dt);
      j.legF.rotation.z = s * run * g; j.legB.rotation.z = -s * run * g; j.head.rotation.z = damp(j.head.rotation.z, head, 8, dt); y += Math.abs(Math.cos(a.ph)) * 0.09 * g; tilt += -0.05 * g; void body;
    } else if (a.kind === 'bike') {
      j.wB.rotation.z = j.wF.rotation.z = -a.ph * 1.6; const R = a.rider, k = a.ph * 0.8; R.j.legF.rotation.z = 0.75 + Math.sin(k) * 0.45; R.j.legB.rotation.z = 0.75 - Math.sin(k) * 0.45; R.j.head.rotation.z = Math.sin(t * 0.9) * 0.05; tilt = Math.sin(a.ph * 0.4) * 0.02;
    } else if (j.fF) {            // four legs
      const w = a.kind === 'buffalo' ? 0.35 : 0.6; j.fF.rotation.z = s * w * g; j.bB.rotation.z = s * w * g; j.fB.rotation.z = -s * w * g; j.bF.rotation.z = -s * w * g; y = Math.abs(s) * 0.05 * g;
      const idle = g < 0.3; let hd = Math.sin(t * 1.1) * 0.05;
      if (idle && a.act === 'graze') hd = -0.35 + Math.sin(t * 1.6) * 0.14; if (idle && a.act === 'root') hd = -0.3 + Math.sin(t * 3) * 0.16; if (idle && a.act === 'lick') hd = Math.max(0, Math.sin(t * 0.6)) * (-0.45 + Math.sin(t * 6) * 0.12);
      if (a.asleep) { hd = -0.5; y -= a.P.h * 0.12; } if (a.wave > 0) { a.wave -= dt; hd = 0.35 + Math.sin(t * 14) * 0.12; }
      j.head.rotation.z = damp(j.head.rotation.z, hd, 8, dt); if (j.tail) j.tail.rotation.z = Math.sin(t * (a.act === 'wag' ? (a.wave > 0 ? 18 : 8) : 2.2)) * (a.act === 'wag' ? 0.42 : 0.22);
      if (a.rider) { const R = a.rider; R.j.head.rotation.z = Math.sin(t * 1.7) * 0.08; R.node.visible = a.mode !== 'in'; }
    } else if (a.kind === 'egret') {
      j.lB.visible = a.hop < 0.05; const fl = a.hop > 0.05; j.wing.rotation.z = fl ? Math.sin(t * 13) * 0.5 : damp(j.wing.rotation.z, 0, 6, dt); j.wing.scale.y = fl ? (Math.sin(t * 13) > 0 ? 1 : -1) : 1; j.wing.visible = fl; j.head.rotation.z = fl ? -0.5 : Math.max(0, Math.sin(t * 0.8)) * -0.5; tilt = fl ? -0.15 : 0;
    } else if (j.lF) {            // birds on foot
      j.lF.rotation.z = s * 0.7 * g; j.lB.rotation.z = -s * 0.7 * g; y = Math.abs(s) * 0.08 * g * a.P.h;
      const peck = a.act === 'peck' && g < 0.3 && Math.sin(t * 0.9) > -0.2; tilt = peck ? -0.35 * Math.max(0, Math.sin(t * 7)) : 0; j.head.rotation.z = peck ? -0.5 * Math.max(0, Math.sin(t * 7)) : g * Math.sin(a.ph * 2) * 0.12;
      if (a.wave > 0) { a.wave -= dt; tilt = 0; j.head.rotation.z = 0.4; } if (a.asleep) { tilt = 0; j.head.rotation.z = -0.6; }
    } else if (a.kind === 'duck') { tilt = Math.sin(t * 1.6) * 0.05; y = Math.sin(t * 2) * 0.03 - 0.05; j.head.rotation.z = a.dive > 0 ? -1.1 : Math.sin(t * 1.3) * 0.12; if (a.dive > 0) { a.dive -= dt; tilt = -0.8; } }
    else if (a.kind === 'boat') { tilt = Math.sin(t * 1.1) * 0.025; y = Math.sin(t * 1.4) * 0.05; const k = Math.sin(t * 1.5); j.armF.rotation.z = 0.7 + k * 0.45; j.armB.rotation.z = 0.8 + k * 0.4; }
    if (a.jump > 0) { a.jump = Math.max(0, a.jump - dt * 1.7); y += Math.sin(a.jump * Math.PI) * 0.75 * Math.sqrt(a.P.h); }
    if (a.frog && a.mode === 'walk') y += Math.abs(Math.sin(a.ph)) * 0.8;
    const c = a.P.card; c.position.y = y + a.hop; c.rotation.z = damp(c.rotation.z, tilt, 14, dt);
    { const q = Math.hypot(...a.head) || 1, s2 = (a.head[0] * Math.cos(H.cam.yaw) - a.head[1] * Math.sin(H.cam.yaw)) / q; if (Math.abs(s2) > 0.12) a.face = Math.sign(s2); }
    a.flip = damp(a.flip, a.face, 12, dt); if (Math.abs(a.flip) < 0.3) a.flip = a.face * 0.3; c.scale.x = a.flip;   // a paper flip, never edge-on
  }

  function step(t, dt) {
    kg.visible = str.visible = kg.visible && !env.folded; if (env.folded) return;   // the picture is folded flat: nobody stirs
    const wet = env.rain, night = env.night > 0.6;
    for (const a of actors) {
      a.life += dt; a.gait = damp(a.gait, a.mode === 'idle' || a.mode === 'in' ? 0 : 1, 8, dt);
      if (a.frog) { const on = wet > 0.15 && !night; if (on !== !a.hidden || a.first === undefined) { a.first = 1; fold(a, on); } }
      const stay = a.keep || env.festival;      // the story wants this one out of doors: no going in for rain or night
      if (a.drive) a.drive(dt);   // the story moves this one
      else if (a.boat) {               // up and down the river, waiting under the landing in a storm
        const b = a.boat, want = wet > 0.75 ? 0 : 1; b.v = damp(b.v, want * 1.15 * (a.boost > 0 ? 2.4 : 1), 1.5, dt); if (a.boost > 0) a.boost -= dt;
        b.x += b.v * b_dir(b) * dt; a.head = [b_dir(b), 0]; a.pos.set(b.x, a.pos.y, riverZ(b.x) + 0.25);
      } else if (a.river) {
        const b = a.river; b.x += b.v * dt * (wet > 0.3 ? 1.5 : 1); if (b.x > 50) b.x = -52; a.pos.x = b.x; a.pos.z = riverZ(b.x) + b.z + Math.sin(a.life * 0.5) * 0.25; a.head = [1, 0];
      } else if (a.swim) {
        const b = a.swim, w = 0.22 * (wet > 0.3 ? 2 : 1); b.p += w * dt * (a.scare > 0 ? 6 : 1); if (a.scare > 0) a.scare -= dt; const x = POND.x + Math.cos(b.p) * POND.rx * b.k * 0.9, z = POND.z + Math.sin(b.p) * POND.rz * b.k; a.head = [x - a.pos.x || 0.01, z - a.pos.z]; a.pos.x = x; a.pos.z = z; if (Math.random() < dt * 0.08) a.dive = 1.2;
      } else if (a.hidden && !a.frog) {
        if (stay || (wet < a.shelterAt * 0.6 && !(a.nightHome && night))) { a.t -= dt; if (a.t <= 0) { fold(a, true); a.mode = 'idle'; a.t = 0.8; a.asleep = false; } } else a.t = Math.random() * 3;
      } else if (!a.hidden) {
        const goHome = a.home && !stay && (wet > a.shelterAt || (a.nightHome && night));
        if (goHome && a.mode !== 'home' && a.mode !== 'in' && a.mode !== 'flee') { const k = a.inside ? 0.8 : 0.5; target(a, a.home[0] + (Math.random() - 0.5) * k, a.home[1], 'home'); }
        if (a.mode === 'in') { a.asleep = night; if (!goHome) { a.asleep = false; rest(a, 0.5 + Math.random() * 2); } }
        else if (a.mode === 'home') { if (!goHome) rest(a, 1); else if (move(a, dt, a.speed * 2.1) || (a.homeT += dt) > 14) { a.mode = 'in'; if (a.inside) { fold(a, false); a.t = Math.random() * 3; } else if (a.stuck > 2.5) { a.pos.x = a.tx; a.pos.z = a.tz; } } }
        else if (a.mode === 'flee') { if (move(a, dt, a.speed * 2.4)) rest(a, 1 + Math.random()); }
        else if (a.mode === 'walk') { const sp = a.speed * (a.kind === 'person' && env.wind > 0.7 ? 0.8 : 1); if (move(a, dt, sp)) rest(a, a.route ? 0.6 + Math.random() * 2.5 : a.act === 'peck' ? 0.8 + Math.random() * 2.5 : 2 + Math.random() * 5); }
        else if (a.egret && a.fly) { a.hop = damp(a.hop, 5, 1.2, dt); a.way ??= a.face; a.pos.x += a.way * 5 * dt; a.head = [a.way, 0]; if (Math.abs(a.pos.x - a.home0[0]) > 26) { a.way = -a.way; a.fly--; if (a.fly <= 1) a.fly = 0; } }
        else {
          if (a.egret && a.hop > 0) { const dx = a.home0[0] - a.pos.x; if (Math.abs(dx) > 1) { a.head = [Math.sign(dx), 0]; a.pos.x += Math.sign(dx) * 5 * dt; } else a.hop = Math.max(0, a.hop - dt * 2); }
          if (!a.keep) a.t -= dt;
          if (a.follow) { const f = a.follow, x = f.pos.x + a.off[0], z = f.pos.z + a.off[1]; if (Math.hypot(x - a.pos.x, z - a.pos.z) > 0.7) target(a, x, z, 'walk'); }
          else if (a.t <= 0 && a.hop === 0) {
            if (a.route) { a.ri = (a.ri + 1) % a.route.length; target(a, ...a.route[a.ri], 'walk'); }
            else if (a.area) { const [x0, x1, z0, z1] = a.area; target(a, lerp(x0, x1, Math.random()), lerp(z0, z1, Math.random()), 'walk'); } else a.t = 3;
          }
        }
      }
      if (a.inside || a.frog) a.h.group.visible = !a.unseen && !(a.hidden && a.h.p < 0.06);
      a.pos.y = 0.04 + (a.boat || a.river ? 0 : deckY(a.pos.x, a.pos.z));
      pose(a, dt);
    }
    // the kite flies on a fair windy day
    const fly = env.wind > 0.3 && wet < 0.1 && env.night < 0.35 && !be1.hidden ? 1 : 0; kiteK = damp(kiteK, fly, 0.9, dt); kg.visible = str.visible = kiteK > 0.03;
    if (kg.visible) {
      const hx = be1.pos.x + 0.3, hz = be1.pos.z, w = H.wind.time, kx = hx + 3.5 + env.wind * 3 + Math.sin(w * 0.9) * 1.2, ky = 1.5 + kiteK * (7.2 + env.wind * 2) + Math.sin(w * 1.7) * 0.5, kz = hz + 1.5; kg.position.set(kx, ky, kz); kg.rotation.y = H.cam.yaw; kg.rotation.z = -0.25 + Math.sin(w * 1.3) * 0.18; kg.rotation.x = -0.2;
      const p = strG.attributes.position; for (let i = 0; i < strN; i++) { const k = i / (strN - 1); p.setXYZ(i, lerp(hx, kx, k), lerp(1.4, ky - 0.6, k) - Math.sin(k * Math.PI) * 0.9, lerp(hz, kz, k)); } p.needsUpdate = true;
    }
    if (fishT < 1.1) { fishT += dt; const u = fishT / 1.1; fishG.visible = u < 1; { const o = fishDir * (u - 0.5) * 3, y = H.cam.yaw; fishG.position.set(fishAt[0] + o * Math.cos(y), Math.sin(u * Math.PI) * 2.4 - 0.2, fishAt[1] - o * Math.sin(y)); fishG.rotation.y = y; } fishG.rotation.z = fishDir * (0.9 - u * 1.8); fishG.scale.x = fishDir; if (u >= 1) fx.ripple(fishG.position.x, fishG.position.z); }
  }
  const b_dir = (b) => { if (b.dir === undefined) b.dir = 1; if (b.x > BRIDGE.x - 5) b.dir = -1;   // the boat turns back below the bridge
    if (b.x < -40) b.dir = 1; return b.dir; };

  /** Touch an actor: it speaks and reacts. Returns the words. */
  function poke(a) {
    const say = a.says[(a.si = ((a.si ?? -1) + 1)) % a.says.length];
    a.jump = a.kind === 'boat' || a.kind === 'buffalo' ? 0 : 1; a.wave = 1.6;
    if (a.boat) a.boost = 3;
    if (a.swim) a.scare = 2.2;
    if (a.egret) { a.fly = 2; a.mode = 'idle'; }
    const others = { hen: 1, rooster: 1, chick: 1, cat: 1, dog: 1, pig: 1 };
    if (others[a.kind] && a.mode !== 'in' && a.area) { const ang = Math.random() * TAU; target(a, clamp(a.pos.x + Math.cos(ang) * 4, a.area[0] - 1, a.area[1] + 1), clamp(a.pos.z + Math.sin(ang) * 2, a.area[2] - 0.5, a.area[3] + 0.5), 'flee'); }
    if (a.kind === 'dog') for (const b of actors) if ((b.kind === 'hen' || b.kind === 'cat' || b.kind === 'chick') && b.area && b.mode !== 'in' && Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z) < 6) { b.jump = 1; target(b, clamp(b.pos.x + Math.sign(b.pos.x - a.pos.x) * 3, b.area[0], b.area[1]), b.pos.z, 'flee'); }   // everyone scatters from the dog
    return say;
  }
  const splash = (x, z) => { fishT = 0; fishAt = [x, z]; fishDir = Math.random() < 0.5 ? -1 : 1; fx.ripple(x - fishDir * 1.5 * Math.cos(H.cam.yaw), z + fishDir * 1.5 * Math.sin(H.cam.yaw)); };
  return { actors, step, poke, splash, fold, scareBirds: () => actors.forEach((a) => { if (a.egret) { a.fly = 2; a.mode = 'idle'; } }) };
}
