// The city: builds it, then runs its weather, traffic and people and the paper controls hung over the frame. It stands apart
// from the village (../main.js): only the village's camera, sky and harness are used here, as they are.
import * as THREE from 'three';
import { createHarness } from '../harness.js';
import { openPrints } from '../prints.js';
import { buildSky } from '../sky.js';
import { buildCamera, cameraState } from '../camera.js';
import { C } from './art.js';
import { buildCity, deckY, onWater, onRoad, onRiver, LAKE } from './map.js';
import { buildTraffic } from './traffic.js';
import { buildActors } from './actors.js';
import { buildShow } from './show.js';
import { buildQuest } from './quest.js';
import { oneDraw } from './batch.js';
import { buildDisaster } from './disaster.js';
import { buildFlood } from './flood.js';
import { buildTornado } from './tornado.js';
import { buildQuake } from './quake.js';
import { buildBlaze } from './blaze.js';
import { buildRoam } from './roam.js';
import { buildPark } from './park.js';
import { buildRescue } from './rescue.js';
import { PHONE, lighter } from '../device.js';
import { buildSound } from '../sound.js';
import { buildBar, buildPhoto, pace } from '../share.js';

const $ = (id) => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), Q = new URLSearchParams(location.search);
const HOME = { yaw: 0, pitch: 31, dist: 112, x: 0, z: -9, y: 2.5, lens: 1.2 };
const env = { hour: +(Q.get('hour') ?? 8), auto: true, secondsPerHour: 9, rain: 0, rainT: +(Q.get('rain') ?? 0), wind: 0.3, windT: +(Q.get('wind') ?? 0.3), night: 0, smoke: 0 };

/** Every card is cut as two or three meshes in one: the face, the cut edge, the mirrored back. Let the edge and the back take
 *  their colour from the face's print instead, so a card is one drawing call: half the work for a town of a thousand cards. */
function onePiece(scene) {
  const done = new Set();
  scene.traverse((m) => {
    if (!m.isMesh || !Array.isArray(m.material)) return; const g = m.geometry, box = m.userData.card?.box;
    if (!done.has(g)) {
      if (g.groups.some((q) => q.materialIndex > 1) && !box) return; done.add(g); const uv = g.attributes.uv, p = g.attributes.position;
      for (const { start, count, materialIndex: k } of g.groups) if (k) for (let j = start; j < start + count; j++) { const i = g.index ? g.index.getX(j) : j; uv.setXY(i, k === 2 ? 2 * box.x0 + box.w - p.getX(i) : p.getX(i), p.getY(i)); }
      uv.needsUpdate = true; g.clearGroups();
    }
    m.material = m.material[0];
  });
}

async function main() {
  await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 30)));   // let the loading card paint first
  const prints = await openPrints();   // the last visit's prints, if nothing has changed since
  const H = createHarness(lighter({
    bounds: { x0: -72, x1: 72, z0: -74, z1: 66 }, ground: C.pave, heroHeight: 2.8, stock: '#faf3e4',
    view: { pitch: HOME.pitch, dist: HOME.dist, target: [HOME.x, 1.5, HOME.z], fov: 26 }, turntable: true, roam: true,
    light: { keyDir: [-0.8, 0.9, 0.55], mapSize: 2048, target: new THREE.Vector3(0, 0, -14), leak: '#8a7a6a' },
    lens: { taps: 14, ao: 0, sharpen: 0, msaa: 2, contrast: 1.06, focusBand: 0.62, ramp: 0.4, maxBlur: 7 }, quality: { blocker: 6, filter: 12 }, moods: {},
  }));
  H.cam = cameraState();
  let sound; const photo = buildPhoto({ H, sound: { play: (...a) => sound.play(...a) } });
  const V = buildCity(H), traffic = buildTraffic(H, V, env);
  let sky, quest, roam, cam, show, rescale = 0, frame = 0, tidy = 0; const fx = { ripple: (...a) => sky.ripple(...a) };
  const cast = buildActors(H, V, env, fx, traffic), { actors } = cast, park = buildPark(H, V, env, actors);
  const doom = buildDisaster(H, V, env, cast, traffic, { get sky() { return sky; }, get sound() { return sound; }, get quest() { return quest; }, get cam() { return cam; }, say: (...a) => say(...a) });
  const flood = buildFlood(H, V, env, cast, traffic, { get sky() { return sky; }, get sound() { return sound; }, get quest() { return quest; }, get cam() { return cam; } }, doom.kit);
  const twist = buildTornado(H, V, env, cast, traffic, { get sky() { return sky; }, get sound() { return sound; }, get quest() { return quest; }, get cam() { return cam; } }, doom.kit);
  const quake = buildQuake(H, V, env, cast, traffic, { get sky() { return sky; }, get sound() { return sound; }, get quest() { return quest; }, get cam() { return cam; } }, doom.kit);
  const blaze = buildBlaze(H, V, env, cast, { get sky() { return sky; }, get sound() { return sound; }, get cam() { return cam; }, get quest() { return quest; }, say: (...a) => say(...a) }, doom.kit);
  V.onFall = (a) => doom.kit.knock(a, (Math.random() - 0.5) * 3, 1, (Math.random() - 0.5) * 3);   // off the footbridge as it folds
  const rescue = buildRescue(H, V, env, cast, traffic, doom.kit, { get sky() { return sky; }, get sound() { return sound; }, say: (...a) => say(...a) });
  H.renderer.shadowMap.autoUpdate = false; onePiece(H.scene);
  H.onStep((t, dt) => {
    if (rescale) { H.setRenderScale(rescale); rescale = 0; }   // here, before the frame is drawn: resizing clears the canvas
    if (frame++ % 3 === 0 || H.cam.turning) H.renderer.shadowMap.needsUpdate = true; if (!quest) return;
    sky.step(t, dt); quest.step(dt); traffic.step(t, dt, actors); cast.step(t, dt); doom.step(dt, t); flood.step(dt, t); twist.step(dt, t); quake.step(dt, t); V.pit.step(dt, t, { env, quest }); V.bitexco.step(dt, t, env); blaze.step(dt, t); roam.step(dt); rescue.step(dt); park.step(dt, t); lake(t, dt); H.folded = env.folded; show.step(dt, t); ui(dt); sound.step(dt); walk(dt); photo.step();
    if (!env.folded) { V.crane.arm.rotation.y += V.crane.v * dt; V.crane.v += (0.12 - V.crane.v) * dt * 0.5; V.crane.arm.position.y = 16; V.crane.arm.rotation.z = Math.sin(t * 0.7) * 0.004 * (1 + env.wind * 3); }
    if ((tidy -= dt) <= 0 && !env.folded) { tidy = 0.2; const c = H.camera.position; quest.on && !quest.orbit ? V.unveil(c, quest.hero.pos.x, quest.hero.pos.z, cam.eyes ? null : 1.2) : V.unveil(c, 0, 0, null); }
  });
  H.start();
  const before = new Set(H.scene.children); sky = buildSky(H, V, env); for (const o of H.scene.children) if (!before.has(o) && o.name === 'river') o.visible = false;   // the village river's ripples
  sound = buildSound({ H, env, actors, land: { town: true, water: (x, z) => Math.max(0, Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) - 1) * LAKE.rx } });
  let feet = 0, foot = 0; const walk = (dt) => { if (quest.on && quest.hero.mode === 'walk' && (feet -= dt) <= 0) { feet = 0.27 / pace(); sound.foot(foot++, env.rain > 0.3 ? 'water' : 'path'); } };
  addEventListener('click', (e) => { if (e.target.closest?.('button, summary, a')) sound.play('thunk', { k: 0.12 }); });
  show = buildShow(H, (name, x, z) => sound.play(name, { at: [x, z], k: name === 'boom' ? 0.4 : 0.3, reach: 70 }));
  const FRIENDS = ['Xe buýt số 9', 'Xích lô', 'Thuyền chở cát', 'Xe cứu hỏa', 'Cô chạy bộ', 'Cô hàng rong', 'Anh giao hàng', 'Khách du lịch', 'Cô dắt chó', 'Anh phát bưu phẩm', 'Cô chở hoa', 'Thuyền thiên nga', 'Anh sinh viên'];
  cam = buildCamera(H, V, { world: { x: 0, z: -3, rx: 52, rz: 42 }, wide: { pitch: 47, dist: 118, x: 0, z: 1 }, orbit: true, tilt: [22, 56], actors: [...actors, ...traffic.fleet], onFollow: (a) => { $('follow').setAttribute('aria-pressed', !!a); $('followname').textContent = a ? a.name : 'Đi theo'; } });
  Object.assign(cam.now, HOME); Object.assign(cam.want, HOME);
  const village = cam.home; cam.home = () => { village(); Object.assign(cam.want, HOME, { yaw: cam.want.yaw }); };
  $('left').onclick = () => cam.quarter(1); $('right').onclick = () => cam.quarter(-1); $('in').onclick = () => cam.zoom(0.8); $('out').onclick = () => cam.zoom(1.25);
  // the dock of play buttons folds to a rail of icons; a phone or a short window starts with it folded, the choice is kept for the next visit
  const dock = (slim, keep) => { $('quest').classList.toggle('slim', slim); const b = $('dockbtn'); b.setAttribute('aria-expanded', !slim); b.title = slim ? 'Mở rộng thanh nút' : 'Thu gọn thanh nút'; b.textContent = slim ? 'Mở rộng' : 'Thu gọn'; if (keep) try { localStorage.setItem('city-dock', slim ? 'slim' : 'wide'); } catch { /* private mode: not kept */ } };
  { let kept = null; try { kept = localStorage.getItem('city-dock'); } catch { /* not kept */ } dock(kept ? kept === 'slim' : innerWidth < 900 || innerHeight < 600); } $('dockbtn').onclick = () => dock(!$('quest').classList.contains('slim'), true);
  $('wide').onclick = () => { cam.want.dist > 115 ? cam.home() : cam.wide(); }; $('follow').onclick = () => cam.followNext(FRIENDS); $('home').onclick = () => cam.home();

  // ---- the lake: pale strokes that rock on the water, rings in the rain ------------------------------------------------------------------
  const LN = 46, shape = new THREE.Shape(); shape.moveTo(-0.5, 0); shape.quadraticCurveTo(0, 0.09, 0.5, 0); shape.quadraticCurveTo(0, -0.02, -0.5, 0);
  const wm = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape, 8).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#eef4e6', side: THREE.DoubleSide }), LN), _o = new THREE.Object3D(); wm.frustumCulled = false; H.scene.add(wm); let drip = 0;
  const strokes = []; while (strokes.length < LN) { const x = LAKE.x + (Math.random() - 0.5) * 2 * LAKE.rx, z = LAKE.z + (Math.random() - 0.5) * 2 * LAKE.rz; if (onWater(x - 1, z, -0.9) && onWater(x + 1, z, -0.9)) strokes.push([x, z, 0.8 + Math.random() * 1.4, Math.random() * 6]); }
  function lake(t, dt) {
    strokes.forEach(([x, z, l, p], i) => { _o.position.set(x + Math.sin(t * 0.5 + p) * 0.5, 0.05, z); _o.scale.set(l * (0.45 + 0.55 * Math.sin(t * (0.9 + env.wind) + p)), 1, 1); _o.updateMatrix(); wm.setMatrixAt(i, _o.matrix); }); wm.instanceMatrix.needsUpdate = true;
    drip += env.rain * 16 * dt; while (drip > 1) { drip--; const a = Math.random() * 6.28, k = Math.sqrt(Math.random()) * 0.92; sky.ripple(LAKE.x + Math.cos(a) * LAKE.rx * k, LAKE.z + Math.sin(a) * LAKE.rz * k, 0.4); }
  }

  // ---- the paper controls -----------------------------------------------------------------------------------------------------------------------
  const rays = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? 42 : 58; rays.push(`${Math.cos(a) * r} ${Math.sin(a) * r}`); } $('rays').setAttribute('d', 'M' + rays.join('L') + 'z');
  const hideHint = () => $('hint').classList.add('off');
  function slider(el, { get, set, drag, key }) {
    let from = null;
    el.addEventListener('pointerdown', (e) => { if (e.button > 0) return; from = { x: e.clientX, y: e.clientY, v: get() }; el.setPointerCapture(e.pointerId); el.focus({ preventScroll: true }); e.preventDefault(); hideHint(); });
    el.addEventListener('pointermove', (e) => { if (from) set(drag(e.clientX - from.x, e.clientY - from.y, from.v)); });
    for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, () => { from = null; });
    el.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: 3, PageDown: -3 }[e.key]; if (d) { set(get() + d * key); e.preventDefault(); hideHint(); } });
  }
  slider($('sun'), { get: () => env.hour, set: (v) => { env.hour = ((v % 24) + 24) % 24; }, key: 0.5, drag: (dx, dy, v) => clamp(v + dx / $('wire').clientWidth * 24, 0, 23.99) });
  for (const k of ['rain', 'wind']) slider($(k), { get: () => env[k + 'T'], set: (v) => { env[k + 'T'] = clamp(v, 0, 1); }, key: 0.1, drag: (dx, dy, v) => v + dy / 150 });
  const setAuto = (on) => { env.auto = on; $('auto').textContent = on ? 'Dừng giờ' : 'Giờ trôi'; $('auto').setAttribute('aria-pressed', on); }; setAuto(!Q.has('hour')); $('auto').onclick = () => setAuto(!env.auto);
  let open = true; $('fold').onclick = () => { open = !open; env.folded = !open; H.setOpen(open); sound.flap(open, 1); $('fold').textContent = open ? 'Gấp tranh' : 'Mở tranh'; };
  const PART = [[4.5, 'Đêm khuya'], [6.5, 'Bình minh'], [10.5, 'Buổi sáng'], [13.5, 'Buổi trưa'], [16.5, 'Buổi chiều'], [18.8, 'Giờ tan tầm'], [22, 'Phố lên đèn'], [25, 'Đêm khuya']]; let spin = 0, uiT = 0, status = '';
  function ui(dt) {
    spin += dt * (30 + env.wind * 900) * (0.3 + env.wind); $('pin').setAttribute('transform', `rotate(${spin % 360})`);
    const u = env.hour / 24, w = $('wire').clientWidth, s = $('sun').style; s.left = u * w + 'px'; s.top = 5 + 25 * 4 * u * (1 - u) * 0.98 - 12 + 'px'; $('sunart').style.opacity = env.night > 0.5 ? 0 : 1; $('moonart').style.opacity = env.night > 0.5 ? 1 : 0;
    $('wind').style.setProperty('--pull', env.windT); $('rain').style.setProperty('--pull', env.rainT); $('drips').style.opacity = clamp(env.rainT * 3, 0, 1);
    for (const b of [...bubbles]) { b.t -= dt; const p = project(b.at()); b.el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-120%)`; if (b.t <= 0) { b.el.remove(); bubbles.delete(b); } }
    if ((uiT -= dt) > 0) return; uiT = 0.25;
    const hh = Math.floor(env.hour), mm = Math.floor((env.hour - hh) * 6) * 10, clock = `${hh}:${String(mm).padStart(2, '0')}`; $('clock').textContent = clock;
    const sk = env.rainT > 0.75 ? 'mưa rào' : env.rainT > 0.35 ? 'mưa' : env.rainT > 0.08 ? 'mưa phùn' : env.night > 0.5 ? 'trời quang' : 'nắng', wi = env.windT > 0.75 ? 'gió to' : env.windT > 0.4 ? 'gió lộng' : env.windT > 0.12 ? 'gió nhẹ' : 'lặng gió', st = `${PART.find(([h]) => env.hour < h)[1]}, ${sk}, ${wi}`; if (st !== status) $('status').textContent = status = st;
    for (const [id, v, txt] of [['sun', env.hour.toFixed(1), clock], ['rain', Math.round(env.rainT * 100), sk], ['wind', Math.round(env.windT * 100), wi]]) { $(id).setAttribute('aria-valuenow', v); $(id).setAttribute('aria-valuetext', txt); }
  }

  // ---- touching the picture: the nearest thing under the pointer answers ---------------------------------------------------------------------------
  const canvas = H.renderer.domElement, _v = new THREE.Vector3(), bubbles = new Set(), project = ([x, y, z]) => { _v.set(x, y, z).project(H.camera); return { x: (_v.x + 1) / 2 * innerWidth, y: (1 - _v.y) / 2 * innerHeight }; };
  function hit(mx, my) {
    let best = null, bd = 1; const u0 = innerHeight / (2 * Math.tan(H.camera.fov * Math.PI / 360)), dir = H.camera.getWorldDirection(new THREE.Vector3());
    const near = (x, y, z, rad, o) => { const far = _v.set(x, y, z).sub(H.camera.position).dot(dir); if (far < 0.5) return; const p = project([x, y, z]), d = Math.hypot(p.x - mx, p.y - my) / Math.max(18, rad * u0 / far); if (d < bd) { bd = d; best = o; } };
    for (const a of actors) if (a.h.group.visible && a.h.p > 0.5 && !(quest.on && a.hero)) near(a.pos.x, a.pos.y + a.P.h * a.s * 0.5 + a.hop, a.pos.z, Math.max(0.8, a.P.h * a.s * 0.5), { name: a.name, actor: a });
    if (best) return best;
    for (const v of traffic.fleet) if (v.h.group.visible && v.k > 0.5) near(v.pos.x, v.pos.y + v.tall * 0.5, v.pos.z, v.box ? v.len * 0.45 : 1.5, { name: v.name, car: v }); if (best) return best;
    for (const s of V.signals) near(s.x, 4, s.z, 1, { name: 'Đèn giao thông', signal: s, at: [s.x, 5, s.z] });
    for (const t of V.trees) if (t.h.p > 0.5) { const top = { areca: 5.4, tree: 4 }[t.kind] * (t.h.pivot.children[0].scale.x || 1); near(t.h.x, top, t.h.z, { areca: 1.5, tree: 2 }[t.kind], { name: t.name, tree: t, at: [t.h.x, top, t.h.z] }); }
    for (const q of Object.values(V.places)) if (q.h.p > 0.5) { const [x, y, z] = q.mid, n = y > 9 ? 3 : 1; for (let i = 0; i < n; i++) near(x, y * (n === 1 ? 0.5 : 0.25 + i * 0.25), z, n === 1 ? q.r : Math.min(q.r, 4.6), { name: q.name, place: q, at: [x, y, z] }); } if (best) return best;
    const g = H.groundAt(mx / innerWidth * 2 - 1, 1 - my / innerHeight * 2); if (!g) return null;
    return deckY(g.x, g.z) ? { name: 'Cầu son', bridge: [g.x, g.z] } : onWater(g.x, g.z) ? { name: 'Hồ', water: [g.x, g.z] } : onRiver(g.x, g.z) && !onRoad(g.x, g.z) ? { name: 'Sông', water: [g.x, g.z] } : { ground: [g.x, g.z] };
  }
  const say = (text, at) => { const el = document.createElement('div'); el.innerHTML = '<span></span>'; el.firstChild.textContent = text; $('bubbles').append(el); bubbles.add({ el, at, t: 2.1 }); }, over = (v) => () => [v.pos.x, v.tall + 0.8, v.pos.z];
  V.hoot = (v) => { sound.play('horn', { at: [v.pos.x, v.pos.z], k: 0.3 }); say(onRoad(quest.hero.pos.x, quest.hero.pos.z) ? 'Bíp bíp! Cẩn thận nhé!' : 'Bíp bíp!', over(v)); };
  const bounce = (h, k = 1) => { h.spring.v += k; h.spring.atRest = false; h.spring.locked = true; }, cheer = (f) => { for (const a of actors) if (a.kind === 'person' && !a.hidden && f(a)) { a.jump = 1; a.wave = 2; } }, PAPER = [C.red, C.gold, C.rose, C.teal];
  const DO = { stage: () => { cheer((a) => Math.hypot(a.pos.x + 4, a.pos.z - 19) < 16); sky.leaves(-8.6, 5, 22, { count: 40, colors: PAPER }); show.rocket(-8, 24); }, school: () => cheer((a) => a.name === 'Học sinh' || a.name === 'Cô giáo'), cine: () => sky.leaves(28.6, 6, -11, { count: 30, colors: [C.gold, C.cream] }), phun: () => { for (let i = 0; i < 4; i++) sky.spray(2 + i * 0.6, 21); }, crane: () => { V.crane.v = 1.1; }, ga: () => { traffic.rail.wait = 0; }, clock: () => { env.hour = (env.hour + 1) % 24; }, den: () => sky.leaves(6, 4, -8, { count: 16, colors: [C.gold, C.leafLight] }), bank: () => sky.leaves(-33, 10, -28, { count: 26, colors: [C.gold] }), chim: () => park.shoo(),
    opera: () => { cheer((a) => Math.hypot(a.pos.x - 22.9, a.pos.z + 28.6) < 6); sky.leaves(22.9, 9, -31, { count: 34, colors: [C.gold, C.red, C.cream] }); }, cho: () => sky.leaves(46.8, 4, 23.6, { count: 20, colors: [C.coral, C.gold, '#d23f6a', C.leaf] }), pitch: () => park.shoot(), ham: () => V.pit.peek(8), bitexco: () => { V.bitexco.call(); const [x, , z] = V.places.bitexco.mid; cheer((q) => Math.hypot(q.pos.x - x, q.pos.z - z) < 10); }, over: () => { for (const a of actors) if (a.up) { a.wave = 2; a.jump = 1; } } };
  function touch(o) {
    if (!o) return; hideHint(); if (flood.tap(o) || twist.tap(o) || quake.tap(o)) return;   // a disaster panel is open: lightning, or a tornado, where it was touched
    if (o.actor) { const a = o.actor; sound.voiceOf(a); say(cast.poke(a), () => [a.pos.x, a.pos.y + a.P.h * a.s + a.hop + 0.3, a.pos.z]); }
    else if (o.car) { sound.play('horn', { k: 0.3 }); say(traffic.poke(o.car), over(o.car)); }
    else if (o.signal) { sound.play('rim', { k: 0.3 }); traffic.skip(); bounce(o.signal.h, 1.6); say('Tạch! Sắp đổi đèn...', () => o.at); }
    else if (o.tree) { sound.play('rustle', { k: 0.25 }); sky.leaves(...o.at); bounce(o.tree.h, 2.2); say('Xào xạc...', () => o.at); }
    else if (o.place) { const q = o.place; q.si = ((q.si ?? -1) + 1) % q.says.length; say(q.says[q.si], () => o.at); bounce(q.h, 0.7); if (/^(food|ngo|S0|xoi|pho)/.test(q.key)) env.smoke = 10; (DO[q.key] || (() => sky.leaves(...o.at, { count: 12, colors: PAPER })))(); }
    else if (o.water) { sound.play('splash', { k: 0.35 }); const w = cast.splash(...o.water); sky.spray(...o.water); if (w) say(w, () => [o.water[0], 2, o.water[1]]); }
    else if (o.bridge) say('Cầu son đỏ thắm!', () => [o.bridge[0], 2.8, o.bridge[1]]);
    else sky.leaves(o.ground[0], 0.4, o.ground[1], { count: 8, scale: 0.8 });
  }
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : null; hideHint(); });
  canvas.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7) { const o = hit(e.clientX, e.clientY); quest.on ? quest.command(o) : touch(o); } down = null; });
  canvas.addEventListener('pointermove', (e) => { const tip = $('tip'); if (e.buttons || e.pointerType === 'touch') { tip.style.opacity = 0; return; } const o = hit(e.clientX, e.clientY), n = o && o.name; canvas.classList.toggle('hot', !!n); tip.style.opacity = n ? 1 : 0; if (n) { tip.textContent = n; tip.style.transform = `translate(${e.clientX + 16}px,${e.clientY + 14}px)`; } });
  canvas.addEventListener('pointerleave', () => { $('tip').style.opacity = 0; });

  // ---- keep it smooth: drop the drawing size when the frame rate sags ---------------------------------------------------------------------------------
  const LEAST = PHONE ? 0.5 : 0.6; let scale = PHONE ? 0.85 : 1, count = 0, t0 = 0, lastF = performance.now(); const born = lastF;
  const watch = (now) => { if (now - lastF > 400 || document.hidden) { count = 0; t0 = now; } lastF = now; count++;
    if (now - t0 > 2500) { const fps = count / (now - t0) * 1000; window.__fps = fps; if (fps < 38 && scale > LEAST && performance.now() - born > 9000) { scale = Math.max(LEAST, scale - 0.12); rescale = window.__scale = scale; } count = 0; t0 = now; } requestAnimationFrame(watch); }; requestAnimationFrame(watch);
  prints.done();
  $('loading').classList.add('off'); setTimeout(hideHint, 14000);
  quest = buildQuest({ H, V, env, cast, cam, sky, say, touch, clock: setAuto, traffic, show });
  roam = buildRoam({ H, V, quest, doom, quake, twist, flood, blaze, say });
  buildBar({ sound, place: 'phố' });
  const drawn = oneDraw(H, V.sheet);
  window.__game = { drawn, H, V, env, actors, cast, sky, cam, hit, touch, project, quest, traffic, show, sound, photo, doom, flood, twist, quake, blaze, roam, park, rescue };
}
main().catch((e) => { console.error(e); document.querySelector('#loading p').textContent = 'Máy này chưa mở được tranh 3D (cần trình duyệt hỗ trợ WebGL 2).'; });
