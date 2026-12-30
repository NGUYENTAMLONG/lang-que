// The living picture: builds the village, then runs its weather, its people and the paper controls hung over the frame.
import * as THREE from 'three';
import { createHarness } from './harness.js';
import { C } from './art.js';
import { buildVillage, deckY, moundY, MOUND, HILL, POND, RIVER, RIVER_HALF } from './village.js';
import { buildActors } from './actors.js';
import { buildSky } from './sky.js';
import { buildCamera, cameraState, HOME } from './camera.js';
import { buildQuest } from './quest.js';
import { buildRooms } from './rooms.js';
import { buildBirds } from './grove.js';
import { ESTATE_HOUSES, estateStep } from './estates.js';
import { PHONE, lighter } from './device.js';
import { buildSound } from './sound.js';
import { buildBar, buildPhoto } from './share.js';
import { buildBook } from './book.js';
import { buildTet } from './tet.js';
import { buildOnline } from './online.js';
import { openPrints } from './prints.js';
import { buildEmotes, showEmote } from './emote.js';
import { buildPlay } from './play.js';

const $ = (id) => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const Q = new URLSearchParams(location.search);
const env = { hour: +(Q.get('hour') ?? 7), auto: true, secondsPerHour: 9, rain: 0, rainT: +(Q.get('rain') ?? 0), wind: 0.3, windT: +(Q.get('wind') ?? 0.32), night: 0, smoke: 0 };

async function main() {
  await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 30)));   // let the loading card paint first
  const prints = await openPrints();   // the last visit's prints, if nothing has changed since
  const H = createHarness(lighter({
    bounds: { x0: -100, x1: 172, z0: -88, z1: 66 }, ground: C.ground, heroHeight: 2.8, stock: '#faf3e4',
    view: { pitch: HOME.pitch, dist: HOME.dist, target: [HOME.x, 1.5, HOME.z], fov: 26 }, turntable: true, roam: true,
    light: { keyDir: [-0.8, 0.9, 0.55], mapSize: 2048, target: new THREE.Vector3(0, 0, -14), leak: '#9a6a30' },
    lens: { taps: 14, ao: 0, sharpen: 0, msaa: 2, contrast: 1.06, focusBand: 0.62, ramp: 0.4, maxBlur: 7 }, quality: { blocker: 6, filter: 12 }, moods: {},
  }));
  H.cam = cameraState();
  const photo = buildPhoto({ H, sound: { play: (...a) => sound.play(...a) } });
  const V = buildVillage(H);
  let sky, quest, rooms, birds, book, tet, online, play, rescale = 0; const above = (a) => [a.pos.x, a.pos.y + a.P.h * a.s * 0.8 + 0.3 + (a.up || 0), a.pos.z];
  const fx = { ripple: (...a) => sky.ripple(...a), plunge: ({ pos: { x, z } }) => { sky.spray(x, z); sound.play('splash', { at: [x, z], k: 0.2 }); }, hearts: (a) => sky.hearts(...above(a)), say: (t, a) => { if (!a.hidden) say(t, () => above(a)); }, chat: (t, a) => { if (quest && !quest.on) fx.say(t, a); },
    drum: () => { const d = V.schoolDrum.spring; d.v += 2; d.atRest = false; d.locked = true; drums([-38, -20]); if (Math.hypot(cam.want.x + 38, cam.want.z + 20) < 50 && !rooms?.on) say('Tùng! Tùng! Tùng!', () => V.houses.trongtruong.mid); } };   // the school drum strikes itself (actors.js)
  const cast = buildActors(H, V, env, fx);
  const near = (k) => [V.houses[k].mid[0], V.houses[k].mid[2]], sound = buildSound({ H, env, actors: cast.actors, land: { water: (x, z) => RIVER.dist(x, z), pond: [POND.x, POND.z], bells: [near('chua'), near('chualon')] } });
  const drums = (at, k = 0.4) => { for (const wait of [0, 0.42, 0.84]) sound.play('drum', { at, k, wait }); };
  H.renderer.shadowMap.autoUpdate = false; let frame = 0, far = false;
  // from afar nobody sees how thick the paper is: leaving the cut edges out halves the drawing calls of the whole picture
  const edges = () => { if (H.cam.dist > (PHONE ? 60 : 120) === far) return; far = !far; H.scene.traverse((m) => { const own = m.userData.whole ?? m.material; if (m.isMesh && own.length) own[1].visible = !far; }); };
  H.onStep((t, dt) => { if (rescale) { H.setRenderScale(rescale); rescale = 0; }   // here, before the frame is drawn: resizing clears the canvas
    edges(); if (frame++ % (far ? 6 : 3) === 0 || H.cam.turning) H.renderer.shadowMap.needsUpdate = true; if (!sky) return; sky.step(t, dt); quest?.step(dt); online?.step(dt); rooms?.step(t, dt); cast.step(t, dt); birds?.step(dt); estateStep(V, env, dt); petals(dt); sound.step(dt); heard(dt); ui(dt); book?.step(dt); tet?.step(dt); play?.step(dt); photo.step(); });
  let fall = 1; const petals = (dt) => { if ((fall -= dt) > 0) return; fall = (1.2 + Math.random() * 3) / (1 + env.wind + env.rain); if (env.indoors || env.folded) return; const [x, z] = V.gao; sky.bloom(x + (Math.random() - 0.5) * 11, moundY(x, z) + 8 + Math.random() * 8, z + (Math.random() - 0.5) * 3, { count: 1 }); };   // now and then the old kapok drops a flower
  // ---- sounds that follow from what is seen: doors, the hero's feet, the chase, the count of the training yard
  let inside = null, feet = 0, foot = 0, tick = 0; const YARD = [84, -51];
  function heard(dt) {
    if (!rooms) return; if (rooms.on !== inside) { inside = rooms.on; sound.play('thunk', { k: 0.3 }); sound.flap(!!inside, 0.8); }
    if (quest?.on && quest.hero.mode === 'walk' && (feet -= dt) <= 0) { const { pos: { x, z }, afloat } = quest.hero; feet = afloat ? 0.48 : 0.27 / quest.pace; sound.foot(foot++, rooms.on || deckY(x, z) ? 'wood' : afloat || env.rain > 0.3 ? 'water' : 'grass'); }
    if (quest?.night?.seen > 0 && !quest.night.over) { const n = Math.floor(performance.now() / 430); if (n !== tick) { tick = n; sound.play('drum', { k: 0.3, f: 62 }); } return; }
    env.quiet = !!quest?.dojo.busy; if (env.quiet) return;
    const n = Math.floor(cast.beat / 0.8); if (n !== tick) { tick = n; if (!rooms.on && H.cam.dist < 110 && Math.hypot(H.target.x - YARD[0], H.target.z - YARD[1]) < 45 && actors.some((a) => a.act === 'quyen' && !a.hidden && a.mode === 'idle')) sound.play(n % 4 ? 'whoosh' : 'drum', { at: YARD, k: n % 4 ? 0.07 : 0.2 }); }
  }
  addEventListener('click', (e) => { if (e.target.closest?.('button, summary, a')) sound.play('thunk', { k: 0.12 }); });
  H.start();
  sky = buildSky(H, V, env); birds = buildBirds(H, env, (...a) => say(...a));
  const { actors } = cast;
  const FRIENDS = ['Cô gánh hàng', 'Trâu và cậu bé thổi sáo', 'Bác lái đò', 'Chú đạp xe', 'Cu Tí', 'Con vàng', 'Bà đi chợ', 'Sư thầy quét lá', 'Trâu đầu đàn', 'Bé thả diều', 'Chú quăng chài', 'Thầy giáo', 'Cô học trò', 'Cô hái măng', 'Võ sư', 'Đại sư huynh múa côn', 'Phú ông', 'Chị Sen bưng mâm'];
  const cam = buildCamera(H, V, { actors, onFollow: (a) => { $('follow').setAttribute('aria-pressed', !!a); $('followname').textContent = a ? a.name : 'Đi theo'; } });
  $('left').onclick = () => cam.quarter(1); $('right').onclick = () => cam.quarter(-1); $('in').onclick = () => cam.zoom(0.8); $('out').onclick = () => cam.zoom(1.25);
  $('wide').onclick = () => { const far = cam.want.dist > 100; far ? cam.home() : cam.wide(); };
  $('follow').onclick = () => cam.followNext(FRIENDS); $('home').onclick = () => cam.home();

  // ---- the paper controls --------------------------------------------------------------------------------------------------
  const rays = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? 42 : 58; rays.push(`${Math.cos(a) * r} ${Math.sin(a) * r}`); } $('rays').setAttribute('d', 'M' + rays.join('L') + 'z');
  const hideHint = () => $('hint').classList.add('off');
  function slider(el, { get, set: put, drag, key }) {
    let from = null; const set = (v) => { put(v); online?.weather(); };
    el.addEventListener('pointerdown', (e) => { if (e.button > 0) return; from = { x: e.clientX, y: e.clientY, v: get() }; el.setPointerCapture(e.pointerId); el.focus({ preventScroll: true }); e.preventDefault(); hideHint(); });
    el.addEventListener('pointermove', (e) => { if (from) set(drag(e.clientX - from.x, e.clientY - from.y, from.v)); });
    for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, () => { from = null; });
    el.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: 3, PageDown: -3 }[e.key]; if (d) { set(get() + d * key); e.preventDefault(); hideHint(); } });
  }
  const setHour = (v) => { env.hour = ((v % 24) + 24) % 24; };
  slider($('sun'), { get: () => env.hour, set: setHour, key: 0.5, drag: (dx, dy, v) => clamp(v + dx / $('wire').clientWidth * 24, 0, 23.99) });
  slider($('rain'), { get: () => env.rainT, set: (v) => { env.rainT = clamp(v, 0, 1); }, key: 0.1, drag: (dx, dy, v) => v + dy / 150 });
  slider($('wind'), { get: () => env.windT, set: (v) => { env.windT = clamp(v, 0, 1); }, key: 0.1, drag: (dx, dy, v) => v + dy / 150 });
  const setAuto = (on) => { env.auto = on; $('auto').textContent = on ? 'Dừng giờ' : 'Giờ trôi'; $('auto').setAttribute('aria-pressed', on); }; setAuto(!Q.has('hour'));
  $('auto').onclick = () => { setAuto(!env.auto); online?.weather(); };
  let open = true; $('fold').onclick = () => { open = !open; env.folded = !open; H.setOpen(open); sound.flap(open, 1); $('fold').textContent = open ? 'Gấp tranh' : 'Mở tranh'; };
  const PART = [[4.5, 'Đêm khuya'], [6.5, 'Bình minh'], [10.5, 'Buổi sáng'], [13.5, 'Buổi trưa'], [16.5, 'Buổi chiều'], [18.8, 'Hoàng hôn'], [22, 'Buổi tối'], [25, 'Đêm khuya']];
  let spin = 0, uiT = 0, status = '';
  function ui(dt) {
    spin += dt * (30 + env.wind * 900) * (0.3 + env.wind); $('pin').setAttribute('transform', `rotate(${spin % 360})`);
    const u = env.hour / 24, w = $('wire').clientWidth, s = $('sun').style; s.left = u * w + 'px'; s.top = 5 + 25 * 4 * u * (1 - u) * 0.98 - 12 + 'px';
    $('sunart').style.opacity = env.night > 0.5 ? 0 : 1; $('moonart').style.opacity = env.night > 0.5 ? 1 : 0;
    $('wind').style.setProperty('--pull', env.windT); $('rain').style.setProperty('--pull', env.rainT); $('drips').style.opacity = clamp(env.rainT * 3, 0, 1);
    for (const b of [...bubbles]) { b.t -= dt; const q = b.at(), p = q && project(q); b.el.hidden = !p || p.behind; if (p) b.el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-120%)`; if (b.t <= 0) { b.el.remove(); bubbles.delete(b); } }
    if ((uiT -= dt) > 0) return; uiT = 0.25;
    const hh = Math.floor(env.hour), mm = Math.floor((env.hour - hh) * 6) * 10, clock = `${hh}:${String(mm).padStart(2, '0')}`; $('clock').textContent = clock;
    const sk = env.rainT > 0.75 ? 'mưa rào' : env.rainT > 0.35 ? 'mưa' : env.rainT > 0.08 ? 'mưa phùn' : env.night > 0.5 ? 'trời quang' : 'nắng', wi = env.windT > 0.75 ? 'gió to' : env.windT > 0.4 ? 'gió lộng' : env.windT > 0.12 ? 'gió nhẹ' : 'lặng gió';
    const st = `${PART.find(([h]) => env.hour < h)[1]}, ${sk}, ${wi}`; if (st !== status) $('status').textContent = status = st;
    for (const [id, v, txt] of [['sun', env.hour.toFixed(1), clock], ['rain', Math.round(env.rainT * 100), sk], ['wind', Math.round(env.windT * 100), wi]]) { $(id).setAttribute('aria-valuenow', v); $(id).setAttribute('aria-valuetext', txt); }
  }

  // ---- touching the picture: the nearest thing under the pointer answers ------------------------------------------------------------
  const canvas = H.renderer.domElement, _v = new THREE.Vector3(), bubbles = new Set();
  const project = ([x, y, z]) => { _v.set(x, y, z).project(H.camera); return { x: (_v.x + 1) / 2 * innerWidth, y: (1 - _v.y) / 2 * innerHeight, behind: _v.z > 1 }; };
  const houses = [['dinh', 'Đình làng', 5], ['A', 'Nhà ngói ba gian', 3.4], ['B', 'Nhà tranh', 3.2], ['C', 'Nhà tranh', 3.2], ['D', 'Nhà ngói bên sông', 3.4], ['E', 'Nhà tranh', 3.2], ['F', 'Nhà tranh', 3.2], ['chua', 'Chùa làng', 4], ['gate', 'Cổng làng', 3.4], ['mieu', 'Miếu nhỏ', 2], ['trong', 'Trống hội', 1.3], ['S0', 'Hàng hoa quả', 2.4], ['S1', 'Hàng rau', 2.4], ['S2', 'Hàng bánh', 2.4], ['chualon', 'Chùa lớn', 7], ['L0', 'Lớp vỡ lòng', 3.2], ['L1', 'Lớp học chữ', 3.2], ['L2', 'Lớp học tính', 3.2], ['trongtruong', 'Trống trường', 1.3], ['leu', 'Lều coi măng', 2.4], ['doi', 'Nhà trên đồi', 3], ...ESTATE_HOUSES];
  function hit(mx, my) {
    let best = null, bd = 1; const u0 = innerHeight / (2 * Math.tan(H.camera.fov * Math.PI / 360)), dir = H.camera.getWorldDirection(new THREE.Vector3());
    const near = (x, y, z, rad, o) => { const far = _v.set(x, y, z).sub(H.camera.position).dot(dir); if (far < 0.5) return; const p = project([x, y, z]), d = Math.hypot(p.x - mx, p.y - my) / Math.max(22, rad * u0 / far); if (d < bd) { bd = d; best = o; } };
    for (const a of actors) if (a.h.group.visible && a.h.p > 0.5 && !(quest?.on && a === quest.hero)) near(a.pos.x, a.pos.y + a.P.h * a.s * 0.5 + a.hop + (a.up || 0), a.pos.z, Math.max(0.8, a.P.h * a.s * 0.5), { name: a.name, actor: a });
    if (best) return best;
    if (rooms.on) { for (const t of rooms.things) near(...t.at, t.rad, { name: t.name, thing: t, at: t.at }); const g = !best && H.groundAt(mx / innerWidth * 2 - 1, 1 - my / innerHeight * 2); return g ? { ground: [g.x, g.z] } : best; }
    for (const t of V.trees) { const top = t.h.group.position.y + { banyan: 8, areca: 7.5, bamboo: 5, grove: 7, gao: 13, banana: 3, tree: 4.4, kapok: 7.5 }[t.kind] * (t.h.pivot.children[0].scale.x || 1); near(t.h.x, top, t.h.z, { banyan: 4.6, areca: 1.8, bamboo: 3, grove: 2.6, gao: 5, banana: 2, tree: 2.5, kapok: 4 }[t.kind], { name: t.name, tree: t, at: [t.h.x, top, t.h.z] }); }
    for (const [k, name, rad, answer] of houses) { const [x, y, z] = V.houses[k].mid; near(x, y * 0.85, z, rad, { name, house: k, answer, at: [x, y * 1.5, z], tip: rooms.has(k) ? `${name} · bấm để vào` : name }); }
    if (best) return best;
    let g = H.groundAt(mx / innerWidth * 2 - 1, 1 - my / innerHeight * 2); if (!g) return null;
    { const c = H.camera.position, q = _v; for (let y = Math.min(Math.max(MOUND.h, HILL.h), c.y); y > 0; y -= 0.1) { q.lerpVectors(c, g, (c.y - y) / c.y); if (moundY(q.x, q.z) >= y) { g = q.clone(); break; } } }   // the dike stands in the way of the page
    if (deckY(g.x, g.z)) return { name: 'Cầu tre', bridge: [g.x, g.z] };
    if (RIVER.dist(g.x, g.z) < RIVER_HALF || ((g.x - POND.x) / POND.rx) ** 2 + ((g.z - POND.z) / POND.rz) ** 2 < 0.9) return { name: RIVER.dist(g.x, g.z) < RIVER_HALF ? 'Sông' : 'Ao sen', water: [g.x, g.z] };
    return Math.hypot(g.x + 10, g.z + 4.6) < 1.8 ? { name: 'Giếng làng', well: true, at: [-10, 2.6, -4.6] } : { ground: [g.x, g.z] };
  }
  const say = (text, at, t = 2.1) => { const el = document.createElement('div'); el.innerHTML = '<span></span>'; el.firstChild.textContent = text; $('bubbles').append(el); const b = { el, at, t }; bubbles.add(b); return b; };
  function touch(o) {
    if (!o) return;
    hideHint();
    if (o.house && rooms.has(o.house)) rooms.offer(o.house);
    if (o.thing) say(o.thing.says, () => o.at);
    else if (o.actor?.player) online.wave();   // a friend (online.js): wave to them
    else if (o.actor) { const a = o.actor; sound.voiceOf(a); book.meet(a); tet.touched(a); const line = cast.poke(a); say(tet.wish(a) ?? line, () => [a.pos.x, a.pos.y + a.P.h * a.s + a.hop + 0.3, a.pos.z]); }
    else if (o.tree?.kind === 'gao') { const [x, y, z] = o.at; for (let i = 0; i < 8; i++) sky.bloom(x + (Math.random() - 0.5) * 12, y - 2 - Math.random() * 5, z + (Math.random() - 0.5) * 4, { count: 3 }); const s = o.tree.h.spring; s.v += 1.4; s.atRest = false; s.locked = true; cast.scareBirds(); sound.play('rustle', { k: 0.2 }); book.stamp('kapok', [x, y - 4, z], 9); say(['Hoa gạo rơi đỏ cả một góc đồi...', 'Tháng ba hoa gạo nở đỏ trời!'][Math.floor(Math.random() * 2)], () => o.at); }
    else if (o.tree?.kind === 'grove') { const [x, y, z] = o.at; for (const k of [0, 1, 2]) sky.leaves(x + (Math.random() - 0.5) * 3, y + 2 + k * 1.5, z + (Math.random() - 0.5) * 2, { count: 22, life: [3, 4.6], colors: ['#a5bd5a', '#86a246', '#c7b45a', '#d8c68a'] }); const s = o.tree.h.spring; s.v += 3.2; s.atRest = false; s.locked = true; birds.scare(); cast.scareBirds(); sound.play('rustle', { k: 0.35 }); say(['Rì rào... rì rào...', 'Kẽo kẹt...', 'Lá tre rụng lả tả!'][Math.floor(Math.random() * 3)], () => o.at); }
    else if (o.tree) { sky.leaves(...o.at); o.tree.h.spring.v += 2.2; o.tree.h.spring.atRest = false; o.tree.h.spring.locked = true; cast.scareBirds(); sound.play('rustle', { k: 0.25 }); say('Xào xạc...', () => o.at); }
    else if (o.house === 'dinh') { drums([o.at[0], o.at[2]]); say('Tùng! Tùng! Tùng!', () => o.at); sky.leaves(-4, 8, -15, { count: 40, colors: [C.red, C.gold, C.pink, C.indigo] }); for (const a of actors) if (a.kind === 'person' && !a.hidden) { a.jump = 1; a.wave = 2; } }
    else if (o.house === 'chua' || o.house === 'chualon') { for (const wait of [0, 2.2]) sound.play('bell', { at: [o.at[0], o.at[2]], k: 0.4, wait, f: o.house === 'chua' ? 147 : 110 }); book.stamp('temple', o.at, 5); say('Boong... boong...', () => o.at); sky.leaves(...o.at, { count: 14, colors: [C.gold, C.leafLight] }); }
    else if (o.house === 'trongtruong') { drums([-38, -20]); say('Tùng! Tùng! Tùng! Vào lớp!', () => o.at); V.schoolDrum.spring.v += 2; V.schoolDrum.spring.atRest = false; V.schoolDrum.spring.locked = true; for (const a of actors) if (a.bed && !a.hidden) a.jump = 1; }
    else if (o.house?.[0] === 'L') { say(['A, ă, â, b, c...', 'Quê hương là chùm khế ngọt...', 'Hai cộng ba là năm!'][o.house[1]], () => o.at); }
    else if (o.house === 'trong') { sound.play('drum', { k: 0.55, f: 84 }); say('Tùng!', () => o.at); sky.leaves(...o.at, { count: 18, colors: [C.red, C.gold, C.pink] }); V.drum.spring.v += 2; V.drum.spring.atRest = false; V.drum.spring.locked = true; }
    else if (o.house === 'mieu') { sound.play('wood', { k: 0.3 }); sound.play('wood', { k: 0.3, wait: 0.5 }); say('Nén nhang thơm...', () => o.at); }
    else if (o.house === 'gate') { say('Mời vào làng chơi!', () => o.at); }
    else if (o.house && o.house[0] === 'S') { say(['Hoa quả ngon đây!', 'Rau tươi đây!', 'Bánh nóng hổi đây!'][o.house[1]], () => o.at); sky.leaves(...o.at, { count: 16, colors: ['#e0813c', '#7fae4c', C.gold, C.red] }); }
    else if (o.answer) { if (o.house === 'chuongtrau') sound.play('buffalo', { k: 0.5 }); if (o.house === 'voduong') drums(YARD, 0.3); say(o.answer, () => o.at); }
    else if (o.house) { env.smoke = 10; say('Thổi cơm thôi!', () => o.at); }
    else if (o.water) { sound.play('splash', { k: 0.35 }); cast.splash(...o.water); sky.spray(...o.water); }
    else if (o.well) { sound.play('splash', { k: 0.25, wait: 0.5 }); say('Ùm... nước trong vắt!', () => o.at); }
    else if (o.bridge) { sound.play('wood', { k: 0.15, f: 300 }); sound.play('wood', { k: 0.12, f: 260, wait: 0.25 }); say('Cót két...', () => [o.bridge[0], 2.6, o.bridge[1]]); }
    else if (!rooms.on) { sky.leaves(o.ground[0], 0.4, o.ground[1], { count: 8, scale: 0.8 }); }
  }
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : null; hideHint(); });
  canvas.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7) { const o = hit(e.clientX, e.clientY); quest.on ? quest.command(o) : touch(o); } down = null; });
  canvas.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') { $('tip').style.opacity = 0; return; } const o = hit(e.clientX, e.clientY), n = o && (o.tip || o.name); canvas.classList.toggle('hot', !!n); const tip = $('tip'); tip.style.opacity = n ? 1 : 0; if (n) { tip.textContent = n; tip.style.transform = `translate(${e.clientX + 16}px,${e.clientY + 14}px)`; } });
  canvas.addEventListener('pointerleave', () => { $('tip').style.opacity = 0; });

  // ---- keep it smooth: drop the drawing size when the frame rate sags ----------------------------------------------------------------
  const LEAST = PHONE ? 0.5 : 0.6;
  let scale = PHONE ? 0.85 : 1, count = 0, t0 = 0, lastF = performance.now();
  const watch = (now) => { if (now - lastF > 400 || document.hidden) { count = 0; t0 = now; } lastF = now; count++;
    if (now - t0 > 2500) { const fps = count / (now - t0) * 1000; window.__fps = fps; if (fps < 38 && scale > LEAST && performance.now() - born > 9000) { scale = Math.max(LEAST, scale - 0.12); rescale = window.__scale = scale; } count = 0; t0 = now; } requestAnimationFrame(watch); };
  const born = performance.now(); requestAnimationFrame(watch);
  rooms = buildRooms({ H, V, env, cast, cam, hero: () => (quest?.on ? quest.hero : null), moved: (x, z) => quest.moved(x, z) });
  prints.done();
  $('loading').classList.add('off'); setTimeout(hideHint, 14000);
  book = buildBook({ H, V, env, photo, sound, project, rooms });
  quest = buildQuest({ H, V, env, cast, cam, sky, say, touch, clock: setAuto, rooms, sound, book });
  buildBar({ sound, place: 'làng' });
  for (const b of document.querySelectorAll('#games button')) b.addEventListener('click', () => { $('games').open = false; });
  $('games').addEventListener('toggle', hideHint);
  tet = buildTet({ H, V, env, cast, cam, sky, sound, say, book });
  online = buildOnline({ H, V, env, cast, cam, quest, rooms, say, sound, clock: setAuto, fx });
  buildEmotes({ can: () => quest.on && !quest.talking, pick: (i) => (online.on ? online.emote(i) : showEmote(quest.hero, i, { say, sound, hearts: fx.hearts })) });
  play = buildPlay({ H, V, env, cast, cam, sky, sound, say, quest, book, rooms, online });
  window.__game = { H, V, env, actors, cast, sky, cam, hit, touch, project, quest, rooms, sound, photo, book, tet, online, play };
}
main().catch((e) => { console.error(e); document.querySelector('#loading p').textContent = 'Máy này chưa mở được tranh 3D (cần trình duyệt hỗ trợ WebGL 2).'; });
