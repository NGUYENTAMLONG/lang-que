// A short story to play in town, "Bờm lên phố": Bờm gets off the bus with a present from the village. Walk with the arrow
// keys, or point at where to go; Bờm uses the zebras and waits for the green, as the policeman teaches.
import * as THREE from 'three';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { C } from './art.js';
import { inWorld, onRoad, zebraAt, pitWall, inPit } from './map.js';
import { buildPace, pace } from '../share.js';

const $ = (id) => document.getElementById(id), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), { draw2: D, shade, drawnPiece } = P2;
const START = [9.8, 4], SPEED = 5.4, LOST = [[-14.2, -15.8, C.red], [17.8, -10.6, C.gold], [9.2, -6.9, C.teal]], LAKE = [0, -5];

export function buildQuest({ H, V, env, cast, cam, sky, say, touch, clock, traffic, show }) {
  const { actors, fold } = cast, hero = actors.find((a) => a.hero), named = (n) => actors.find((a) => a.name === n), home = hero.area;
  let roaming = false, on = false, step = -1, lines = null, hourTo = null, beats = 0, party = 0, orbit = false, asked = 0;

  // ---- finding the way: one-unit squares, spread out from Bờm; the tarmac is closed except at the zebras --------------------------
  const X0 = -55, Z0 = -44, W = 111, N = W * 86, free = (x, z, m = 0) => inWorld(x, z, 0.955) && !V.onWater(x, z, 0.25 + m) && !pitWall(x, z, 0.25 + m) && (inPit(x, z) || !V.obstacles.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 0.1 + m)), kerb = (x, z, m = 0) => free(x, z, m) && (!onRoad(x, z, 0.1) || !!zebraAt(x, z, 0));
  let open = null; const at = (i) => [X0 + i % W, Z0 + Math.floor(i / W)], sees = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < d; s += 0.3) if (!kerb(a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d, 0.08)) return false; return true; };
  function route(tx, tz) {
    open ??= Uint8Array.from({ length: N }, (_, i) => +kerb(...at(i), 0.15)); const me = [hero.pos.x, hero.pos.z], from = new Int32Array(N).fill(-1), queue = []; let seed = -1, best = -1, bd = 1e9;
    for (let i = 0; i < N; i++) if (open[i]) { const d = Math.hypot(at(i)[0] - me[0], at(i)[1] - me[1]); if (d < bd) { bd = d; seed = i; } } from[seed] = seed; queue.push(seed); bd = 1e9;
    for (let q = 0; q < queue.length; q++) { const i = queue[q], [x, z] = at(i), d = Math.hypot(x - tx, z - tz); if (d < bd) { bd = d; best = i; } for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const j = i + dx + dz * W; if (open[j] && from[j] < 0 && open[i + dx] && open[i + dz * W]) { from[j] = i; queue.push(j); } } }
    const pts = []; for (let i = best; i !== seed; i = from[i]) pts.push(at(i)); pts.push(at(seed)); pts.reverse(); if (bd < 1.5 && free(tx, tz)) pts.push([tx, tz]);
    const out = []; let here = me, k = 0; while (k < pts.length) { let j = pts.length - 1; while (j > k && !sees(here, pts[j])) j--; out.push(here = pts[j]); k = j + 1; } return out;
  }

  // ---- Bờm walks: keys first, else along the way pointed out -----------------------------------------------------------------------------
  const keys = new Set(), KEY = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump' }; let path = [], errand = null, chase = null, again = 0, stuck = 0, leap = 0;
  const go = (x, z, then = null, who = null) => { path = route(x, z); errand = then; chase = who; again = 0.8; stuck = 0; }, halt = () => { path = []; errand = chase = null; };
  const walk = (dx, dz) => { const p = hero.pos, ok = (x, z) => free(x, z) || !free(p.x, p.z), x0 = p.x, z0 = p.z; if (ok(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; } else if (ok(p.x + dx, p.z)) p.x += dx; else if (ok(p.x, p.z + dz)) p.z += dz; const mx = p.x - x0, mz = p.z - z0, m = Math.hypot(mx, mz); if (m > 1e-4) { hero.head = [mx, mz]; hero.ph += m / (hero.P.h * hero.s) * 5.2; } return m; };
  function drive(dt) {
    const fx = keys.has('right') - keys.has('left'), fy = keys.has('up') - keys.has('down'), yaw = H.cam.yaw; let moved = 0; if (asked > 0) asked -= dt;
    if (leap > 0) leap -= dt; else if (keys.has('jump') && !lines) { leap = 1 / 1.7; hero.jump = 1; }   // as in ../quest.js: hop after hop, faster in the air
    if (lines) halt();
    else if (fx || fy) { halt(); cam.back(); if (!cam.high && fy >= 0) cam.want.yaw -= fx * (cam.eyes ? 105 : 55) * dt; const sx = cam.eyes ? 0 : fx, l = Math.hypot(sx, fy) || 1; if (sx || fy) moved = walk((Math.cos(yaw) * sx - Math.sin(yaw) * fy) / l * SPEED * pace() * (leap > 0 ? 1.6 : 1) * dt, (-Math.sin(yaw) * sx - Math.cos(yaw) * fy) / l * SPEED * pace() * (leap > 0 ? 1.6 : 1) * dt); }
    else if (path.length) {
      const [tx, tz] = path[0], dx = tx - hero.pos.x, dz = tz - hero.pos.z, d = Math.hypot(dx, dz), m = Math.min(d, SPEED * pace() * (leap > 0 ? 1.6 : 1) * dt), nx = hero.pos.x + dx / (d || 1) * 0.5, nz = hero.pos.z + dz / (d || 1) * 0.5, q = onRoad(nx, nz) && !onRoad(hero.pos.x, hero.pos.z) && zebraAt(nx, nz, 0.4);
      if (q && !traffic.mayCross(q, 1.8 / Math.min(1, pace()))) { hero.head = [dx, dz]; if (asked <= 0) { asked = 5; say('Chờ đèn xanh đã!', () => over(hero)); } }
      else { if (chase && (again -= dt) <= 0 && !onRoad(hero.pos.x, hero.pos.z)) { path = route(chase.pos.x, chase.pos.z); again = 0.8; }
        if (d > 1e-3) { moved = walk(dx / d * m, dz / d * m); if (!cam.high) { const want = Math.atan2(-dx, -dz) * 180 / Math.PI, off = ((want - cam.want.yaw) % 360 + 540) % 360 - 180; if (d > 1 || path.length > 1) cam.want.yaw += off * (1 - Math.exp(-dt * 1.8)); } }
        stuck = moved < m * 0.3 ? stuck + dt : 0; if (d < 0.2 || stuck > 0.8) { path.shift(); stuck = 0; } if (chase && Math.hypot(chase.pos.x - hero.pos.x, chase.pos.z - hero.pos.z) < 1.8) path = []; if (!path.length) { const f = errand; halt(); f?.(); } }
    }
    hero.mode = moved > 1e-4 ? 'walk' : 'idle'; hero.unseen = cam.eyes;
  }
  /** Point at something (what main.js's hit() found): Bờm goes there, and does what touching it does. */
  function command(o) {
    if (!o || lines || orbit) return; cam.back();
    if (o.actor && !o.actor.swan) go(o.actor.pos.x, o.actor.pos.z, () => { if (!lines) touch(o); }, o.actor); else if (o.car || o.water || o.actor) touch(o);
    else if (o.ground || o.bridge) { const [x, z] = o.ground || o.bridge; sky.ripple(x, z, 0.8); go(x, z); }
    else { const [x, z] = o.place?.door || [o.at[0], o.at[2]]; go(x, z, () => { if (o.place?.key === 'tu' && STEPS[step]?.box) pull(); else touch(o); }); }
  }

  // ---- three lost balloons, then trailing over Bờm's head -----------------------------------------------------------------------------------
  const balloons = LOST.map(([x, z, c]) => { const [pts, paint] = drawnPiece((g, k) => { g.fillStyle = k('#e8dcc0'); D.rect(g, -0.025, 0, 0.05, 1.5); g.fillStyle = k(c); D.poly(g, [[-0.12, 1.3], [0.12, 1.3], [0, 1.52]]); D.ell(g, 0, 2.05, 0.56, 0.66); g.fillStyle = k(shade(c, 0.4), 'print'); D.ell(g, 0.2, 2.28, 0.12, 0.17); }, { w: 1.3, h: 2.8, name: 'balloon' + c }), m = makeCard(pts, { paint, paper: H.paper, thickness: 0.05, pxPerUnit: 50, back: false, contact: null, folds: [] }), g = new THREE.Group(); g.add(m); g.visible = false; H.scene.add(g); return { g, x, z, of: null }; });
  const far = (a) => Math.hypot(a.pos.x - hero.pos.x, a.pos.z - hero.pos.z), found = () => balloons.filter((b) => b.of).length, over = (a) => [a.pos.x, a.P.h * a.s + a.pos.y, a.pos.z];
  function float(dt, t) { balloons.forEach((b, i) => { b.g.visible = on && step >= 2 && !env.folded; if (!b.g.visible) return; const a = b.of, yaw = H.cam.yaw, o = (i - 1) * 0.75, x = a ? a.pos.x + o * Math.cos(yaw) : b.x, z = a ? a.pos.z - o * Math.sin(yaw) - 0.1 : b.z, y = a ? a.P.h * a.s * 0.62 + (i === 1 ? 0.5 : 0) : 1.1; b.g.position.set(a ? damp(b.g.position.x, x, 5, dt) : x, damp(b.g.position.y, y + Math.sin(t * 1.6 + i * 2) * 0.16, 4, dt), a ? damp(b.g.position.z, z, 5, dt) : z); b.g.rotation.set(0, yaw, Math.sin(t * 1.1 + i) * 0.1 - H.wind.lean * 2); if (a === hero && cam.eyes) b.g.visible = false; }); }

  // ---- what happens, in order ---------------------------------------------------------------------------------------------------------------
  const cop = named('Chú cảnh sát giao thông'), doc = named('Bác sĩ'), bi = named('Bé Bi'), spark = named('Chú thợ điện'), BOX = { place: V.places.tu, at: V.places.tu.mid };
  const STEPS = [
    { goal: () => 'Hỏi đường chú cảnh sát giao thông ở ngã tư', who: cop, hour: 8.6, talk: [['Chú cảnh sát giao thông', 'Chào cháu! Cháu ở quê mới lên à? Cần chú giúp gì nào?'], ['Bờm', 'Cháu mang cốm làng lên biếu bác sĩ ở bệnh viện ạ!'], ['Chú cảnh sát giao thông', 'Bệnh viện ngay bên kia đường. Nhớ nhé: đi đúng vạch kẻ, chờ đèn xanh rồi hãy qua!']] },
    { goal: () => 'Qua đường đúng vạch, tìm bác sĩ ở cửa bệnh viện', who: doc, hour: 10.4, talk: [['Bác sĩ', 'Ôi, cốm làng thơm quá! Bác cảm ơn cả làng nhé.'], ['Bác sĩ', 'À, Bé Bi ngoài hồ vừa tuột tay bay mất ba quả bóng, khóc mãi. Cháu tìm giúp em với!'], ['Bờm', 'Cháu đi tìm ngay ạ!']] },
    { goal: () => `Tìm bóng bay quanh hồ (${found()}/3)`, hour: 14, enter: () => { for (const b of balloons) { b.of = null; b.g.position.set(b.x, 1.1, b.z); } }, where: () => { const b = balloons.filter((q) => !q.of).sort((p, q) => Math.hypot(p.x - hero.pos.x, p.z - hero.pos.z) - Math.hypot(q.x - hero.pos.x, q.z - hero.pos.z))[0]; return b && [b.x, 3.6, b.z]; },
      tick: () => { for (const b of balloons) if (!b.of && Math.hypot(b.x - hero.pos.x, b.z - hero.pos.z) < 1.9) { b.of = hero; hero.jump = hero.wave = 1; say('Bắt được rồi!', () => over(hero)); sky.leaves(b.x, 3, b.z, { count: 14, colors: [C.red, C.gold, C.teal] }); } if (found() === 3) next(); } },
    { goal: () => 'Mang bóng bay về cho Bé Bi bên hồ', who: bi, hour: 16.6, talk: [['Bé Bi', 'A, bóng bay của em! Em cảm ơn anh Bờm!'], ['Bé Bi', 'Tối nay có đêm ánh sáng đấy, mà chú thợ điện loay hoay mãi chưa xong. Anh ra quảng trường giúp chú ấy đi!']], done: () => { for (const b of balloons) b.of = bi; } },
    { goal: () => 'Sang quảng trường gặp chú thợ điện', who: spark, hour: 18.2, talk: [['Chú thợ điện', 'Dây đèn mắc xong cả rồi, mà cầu dao nặng quá, một mình chú gạt không nổi.'], ['Bờm', 'Để cháu! Ở làng cháu gióng trống quen rồi ạ!'], ['Chú thợ điện', 'Thế thì gạt giúp chú ba nhát thật mạnh nào!']] },
    { goal: () => `Gạt cầu dao ở tủ điện (${beats}/3)`, hour: 19.4, box: true, enter: () => { beats = 0; }, where: () => BOX.at, tick: () => { $('act').hidden = Math.hypot(hero.pos.x - BOX.at[0], hero.pos.z - BOX.at[2]) > 3; } },
  ];
  function enter(i) { for (const s of STEPS) if (s.who) s.who.keep = false; step = i; const s = STEPS[i]; if (!s) return; if (s.who) { s.who.keep = true; if (s.who.hidden) { fold(s.who, true); s.who.mode = 'idle'; } } s.enter?.(); hourTo = s.hour; if (s.hour < 18) env.rainT = Math.min(env.rainT, 0.3); }
  const next = () => { STEPS[step].done?.(); enter(step + 1); };
  function pull() { if (!STEPS[step]?.box || $('act').hidden) return; hero.wave = 0.7; hero.jump = 1; show.lights(++beats); say(['Tạch!', 'Tạch! Sáng rồi!', 'Bừng sáng!'][beats - 1], () => BOX.at); sky.leaves(BOX.at[0], 3, BOX.at[2], { count: 22, colors: [C.gold, C.cream] }); show.rocket(BOX.at[0] + 4, 24); if (beats === 3) { $('act').hidden = true; step = STEPS.length; setTimeout(() => { if (on && step === STEPS.length && !party) festival(); }, 900); } }

  // ---- the night of lights: the whole town comes down to the shore, and fireworks go up over the lake -----------------------------------------
  const crowd = actors.filter((a) => a.kind === 'person' && !a.hero && !a.stay), gathered = () => crowd.some((a) => a.was);
  function gather(yes) { crowd.forEach((a, i) => { if (yes === !!a.was) return; const cols = Math.ceil(crowd.length / 4), x = -13 + (i % cols) * 26 / (cols - 1) + Math.floor(i / cols) * 0.6, z = 2.4 + Math.floor(i / cols) * 1.15, was = a.was; fold(a, false); a.mode = 'idle'; a.t = 9; if (yes) a.was = { pos: [a.pos.x, a.pos.z], area: a.area, route: a.route, act: a.act, look: a.look }; else a.was = null; setTimeout(() => { [a.pos.x, a.pos.z] = yes ? [x, z] : was.pos; Object.assign(a, yes ? { area: [x - 0.35, x + 0.35, z - 0.2, z + 0.2], route: null, act: i % 3 ? 'play' : 'dance' } : { area: was.area, route: was.route, act: was.act, look: was.look }); a.t = 0.1; }, 1000 + i * 50); }); }
  function festival() {
    env.festival = true; env.rainT = 0; env.windT = Math.min(env.windT, 0.3); hourTo = 20.6; party = 0.001; show.fire(true); gather(true); cam.ride(null); orbit = true; hero.unseen = false; [hero.pos.x, hero.pos.z] = [0.6, 5.6]; hero.drive = null; hero.keep = true; hero.mode = 'idle'; hero.area = null; hero.act = 'play';
    Object.assign(cam.want, { x: LAKE[0], z: LAKE[1], y: 8, dist: 66, pitch: 19, yaw: Math.round(cam.want.yaw / 360) * 360 }); $('goal').textContent = wasGoal = 'Đêm ánh sáng, cả phố cùng vui!'; document.body.classList.add('party');
    setTimeout(() => { if (on && party) speak([['Chú thợ điện', 'Cả thành phố sáng rực rồi! Cảm ơn Bờm nhé, khách quý của phố!'], ['Bờm', 'Đẹp quá! Cháu phải về kể cho cả làng nghe mới được!']], () => stop(), true); }, 13000);
  }

  // ---- speaking ---------------------------------------------------------------------------------------------------------------------------------
  let after = null, li = 0, replay = false;
  function speak(list, then, last = false) { lines = list; li = -1; after = then; replay = last; halt(); keys.clear(); document.body.classList.add('talking'); $('talk').hidden = false; turnPage(); }
  function turnPage() { if (++li >= lines.length) { const f = after; lines = null; $('talk').hidden = true; document.body.classList.remove('talking'); f?.(); return; } const [who, text] = lines[li], end = li === lines.length - 1; $('who').textContent = who; $('line').textContent = text; $('next').textContent = !end ? 'Tiếp' : replay ? 'Dạo chơi trong phố' : step < 0 ? 'Bắt đầu' : who === 'Bờm' ? 'Đi thôi' : 'Vâng ạ'; $('again').hidden = !(end && replay); $('next').focus({ preventScroll: true }); const a = who === 'Bờm' ? hero : named(who); if (a) { a.wave = 1; a.jump = 1; } }
  $('next').onclick = turnPage; $('again').onclick = () => { $('talk').hidden = true; document.body.classList.remove('talking'); lines = null; start(); };

  // ---- beginning and ending ------------------------------------------------------------------------------------------------------------------------
  const views = [...document.querySelectorAll('[data-view]')], look = (v) => { if (orbit) return; cam.ride(hero, v); for (const b of views) b.setAttribute('aria-pressed', b.dataset.view === v); }; for (const b of views) b.onclick = () => look(b.dataset.view);
  function clear() { halt(); keys.clear(); if (gathered()) gather(false); env.festival = false; show.fire(false); show.lights(0); orbit = false; party = 0; document.body.classList.remove('party'); hourTo = null; $('act').hidden = $('mark').hidden = true; for (const a of actors) a.unseen = false; Object.assign(hero, { unseen: false, act: null, area: home, keep: false }); for (const { h } of cards) if (h.manual) { h.manual = false; if (!env.folded) H.fold(h, true, 0); } enter(-1); }
  function start() {
    clear(); on = true; roaming = false; document.body.classList.remove('roam'); clock(false); document.body.classList.add('quest'); [hero.pos.x, hero.pos.z] = START; if (hero.hidden) fold(hero, true); hero.drive = drive; cam.want.yaw = Math.round(cam.want.yaw / 360) * 360; look('back'); hourTo = 8;
    speak([['Bờm lên phố', 'Bạn là Bờm, vừa xuống xe buýt với túi cốm của làng. Bấm xuống đất hay vào ai đó để Bờm đi tới, hoặc dùng các phím mũi tên. Cứ theo dấu chấm than vàng nhé!'], ['Bờm lên phố', 'Đổi góc nhìn bằng nút Trên cao, Theo sau hoặc Mắt Bờm. Ở phố đông xe: bấm vào đâu Bờm cũng tự đi đúng vạch và chờ đèn xanh.']], () => enter(0));
  }
  /** No story: Bờm walks the town as long as one likes, and the little panel (roam.js) brings the disasters down close by. */
  function roam() {
    clear(); on = roaming = true; document.body.classList.add('quest', 'roam'); [hero.pos.x, hero.pos.z] = START; if (hero.hidden) fold(hero, true); hero.drive = drive; cam.want.yaw = Math.round(cam.want.yaw / 360) * 360; look('back');
    $('goal').textContent = wasGoal = 'Dạo phố tự do, gọi thiên tai ở bảng nhỏ';
    speak([['Bờm xem thiên tai', 'Bạn là Bờm, đi khắp phố bằng phím mũi tên hoặc bấm xuống đất. Bảng nhỏ có bản đồ: chạm vào đó để chọn chỗ (không chọn thì là ngay trước mặt Bờm), rồi bấm Thiên thạch, Động đất, Lốc xoáy, Bão lũ hay Cháy tháp.'], ['Bờm xem thiên tai', 'Kéo chuột để xoay nhìn quanh, lăn chuột để lại gần. Đổi kiểu nhìn bằng Trên cao, Theo sau hoặc Mắt Bờm để xem cận cảnh.']], null);
  }
  function stop() { roaming = false; document.body.classList.remove('roam'); clear(); on = false; hero.drive = null; hero.mode = 'idle'; hero.t = 1; [hero.pos.x, hero.pos.z] = START; cam.ride(null); cam.home(); clock(true); document.body.classList.remove('quest'); }
  buildPace(); $('play').onclick = start; $('roam').onclick = roam; $('quit').onclick = stop; $('act').onclick = pull;
  addEventListener('keydown', (e) => { if (!on || lines || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('[role=slider]')) return; if (e.code === 'Space' && !$('act').hidden) { if (!e.repeat) pull(); e.preventDefault(); } else if (KEY[e.code] && !(e.code === 'Space' && e.target.closest?.('button, input, select, summary, a'))) { keys.add(KEY[e.code]); e.preventDefault(); } else if (/^Digit[123]$/.test(e.code)) look(['top', 'back', 'eyes'][e.code[5] - 1]); });
  addEventListener('click', (e) => { const b = e.target.closest?.('#quest button, #cam button, #plate button, #chat button'); if (on && e.detail && b === document.activeElement) b.blur(); });   // pressed with the mouse: or Space and Enter would press it again
  addEventListener('keyup', (e) => keys.delete(KEY[e.code])); addEventListener('blur', () => keys.clear());

  // ---- every frame ------------------------------------------------------------------------------------------------------------------------------------
  const _v = new THREE.Vector3(); let tidy = 0, wasGoal = '', time = 0; const moving = new Set([...actors, ...traffic.fleet].map((a) => a.h)), cards = H.hinges.filter((h) => !h.fixed && h !== V.rainbow && !moving.has(h)).map((h) => ({ h, R: { tree: [2.6, 6.5], areca: [1.2, 7] }[V.trees.find((t) => t.h === h)?.kind] ?? (Object.values(V.places).some((q) => q.h === h && q.key !== 'tu') ? [2.4, 3.8] : null) }));
  function unveil() { const c = H.camera.position, hx = hero.pos.x, hz = hero.pos.z, dx = c.x - hx, dz = c.z - hz, d = Math.hypot(dx, dz) || 1; for (const { h, R } of cards) { const s = ((h.x - hx) * dx + (h.z - hz) * dz) / d, side = Math.abs((h.x - hx) * dz - (h.z - hz) * dx) / d, block = !cam.eyes && !orbit && s > 0.4 && s < d + 2 && ((R && side < R[0] && 1 + (c.y - 1) * s / d < R[1]) || (!cam.high && s > d - 6 && side < 1.6)); if (block !== !!h.manual) { h.manual = block; H.fold(h, !block, 0); } }
    for (const a of actors) if (!a.hero) { const s = ((a.pos.x - hx) * dx + (a.pos.z - hz) * dz) / d, side = Math.abs((a.pos.x - hx) * dz - (a.pos.z - hz) * dx) / d; a.unseen = !cam.eyes && !cam.high && !orbit && s > 0.3 && s < d && side < 0.9; } }   // a passer-by in front of Bờm is left out of the picture
  function pin() {
    const s = STEPS[step], p = !lines && s && (s.who ? over(s.who) : s.where?.()), m = $('mark'); m.hidden = !p; if (!p) return; const w = innerWidth, h = innerHeight; _v.set(p[0], p[1] + 0.5, p[2]).applyMatrix4(H.camera.matrixWorldInverse); const behind = _v.z > -0.3; _v.applyMatrix4(H.camera.projectionMatrix); let x = (_v.x + 1) / 2 * w, y = (1 - _v.y) / 2 * h; if (behind) { x = w - x; y = h * 3; }
    const bx = Math.min(w - 70, Math.max(70, x)), by = Math.min(h - 150, Math.max(120, y)), out = Math.hypot(x - bx, y - by) > 2; m.style.transform = `translate(${bx}px,${by}px) translate(-50%,-100%) translateY(${Math.sin(performance.now() / 260) * 5}px)`; m.querySelector('.pin').style.transform = `rotate(${out ? Math.atan2(y - by, x - bx) * 180 / Math.PI - 90 : 0}deg)`; m.lastChild.textContent = `${Math.round(Math.hypot(p[0] - hero.pos.x, p[2] - hero.pos.z) * 1.4)} bước`;
  }
  function tick(dt) {
    time += dt; float(dt, time); if (!on || env.folded) return; if (hourTo !== null) { const gap = hourTo - env.hour; env.hour = damp(env.hour, hourTo, 0.9, dt); if (Math.abs(gap) < 0.03) hourTo = null; }
    const s = STEPS[step]; if (s && !lines) {
      const w = s.who, ar = w?.area; if (ar && !w.hidden && !w.blow && !w.twist && w.mode !== 'flee' && Math.hypot(w.pos.x - (ar[0] + ar[1]) / 2, w.pos.z - (ar[2] + ar[3]) / 2) > 6) { fold(w, false); [w.pos.x, w.pos.z] = [(ar[0] + ar[1]) / 2, (ar[2] + ar[3]) / 2]; w.mode = 'idle'; w.panic = 0; w.t = 0.6; }   // a disaster ran them off: back to their post, where Bờm can find them (actors.js unfolds them)
      if (s.who && far(s.who) < 2.6) { const a = s.who, dx = a.pos.x - hero.pos.x, dz = a.pos.z - hero.pos.z; hero.head = [dx, dz]; a.head = [-dx, -dz]; a.mode = 'idle'; speak(s.talk, next); if (!cam.high) { const to = ((Math.atan2(-dx, -dz) * 180 / Math.PI - cam.want.yaw) % 360 + 540) % 360 - 180; cam.want.yaw += cam.eyes ? to : [to - 60, to + 60].sort((p, q) => cam.roomAt(cam.want.yaw + q) - cam.roomAt(cam.want.yaw + p) || Math.abs(p) - Math.abs(q))[0]; } } else s.tick?.();
      const g = STEPS[step]?.goal() ?? ''; if (g !== wasGoal) $('goal').textContent = wasGoal = g;
    }
    if (party) { party += dt; cam.want.yaw += Math.cos(party * 0.22) * 4 * dt; } if ((tidy -= dt) <= 0) { tidy = 0.2; unveil(); } pin();
  }
  return { step: tick, command, start, roam, stop, get roaming() { return roaming; }, free, route, get on() { return on; }, get at() { return step; }, get orbit() { return orbit; }, get target() { const s = STEPS[step]; return s && (s.who ? over(s.who) : s.where?.()); }, get talking() { return !!lines; }, hero };
}
