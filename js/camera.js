// Looking at the village from any side: from high up, drag (or hold the arrow keys) to fly over it any way, right-drag or
// twist two fingers to turn it, wheel or pinch to come closer; indoors, drag to look round the room. Or ride with a villager, or stand behind the hero of a story or look through their eyes. The village is a model on a turntable: every flat card (people,
// animals, plants) turns with the viewer so it is never seen edge-on; buildings stay put.
import { WORLD } from './village.js';

const D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const HOME = { yaw: 0, pitch: 40, dist: 70, x: 0, z: -9, y: 1.5, lens: 1 };   // y: the height looked at; lens: how much wider than the usual lens
// where to stand with the hero of a story. From high up, any steeper than 54 and paper people become lines
const VIEWS = {
  top: { start: { pitch: 42, dist: 48, y: 1.5, lens: 1 }, pitch: [34, 54], dist: [20, 190] },
  room: { pitch: [12, 62], dist: [10, 70] },
  back: { start: { pitch: 15, dist: 15, y: 2.2, lens: 1.6 }, pitch: [7, 34], dist: [9, 26] },
  eyes: { start: { pitch: 3, dist: 0.1, y: 2.1, lens: 2.2 }, pitch: [-16, 26], dist: [0.1, 0.1] },
};

/** H.cam is what the rest of the game reads: { yaw (radians), dist, at: [x, z], turning }. Make it before they start. */
export const cameraState = () => ({ yaw: 0, dist: HOME.dist, at: [HOME.x, HOME.z], turning: false });

export function buildCamera(H, V, { actors, onFollow, world = WORLD, wide = { pitch: 47, dist: 270, x: WORLD.x + 11, z: -10 }, orbit = false, tilt = null }) {   // world: where the view may fly (the village's, unless the scene says); wide: the whole-picture view; orbit: from high up a plain drag turns and tilts, the right button slides; tilt: [lowest, steepest] pitch from high up
  VIEWS.top.dist[1] = Math.max(190, wide.dist + 5); if (tilt) VIEWS.top.pitch = tilt;
  const WIDE = wide, LIMIT = { x: world.rx - 8, z: world.rz - 8 };
  const want = { ...HOME }, now = { ...HOME }, canvas = H.renderer.domElement;
  const turning = H.hinges.filter((h) => !h.fixed).map((h) => [h.group, h.group.rotation.y]); let met = actors.length;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let follow = null, hero = null, view = VIEWS.top, away = false, room = 999, fillDir = null, shadowX = 1e9, shadowZ = 0, den = null, kept = null;   // den: the room looked into (rooms.js); kept: the view to come back to
  const flying = new Set(), FLY = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  const slides = () => view === VIEWS.top || view === VIEWS.room;
  // how far back from the hero one can stand before a house is in the way
  const clear = (s, o, pit) => { if (view !== VIEWS.back) return 999; for (let d = 3; d < now.dist; d += 0.8) { const x = now.x + s * Math.cos(pit) * d, z = now.z + o * Math.cos(pit) * d; if (now.y + Math.sin(pit) * d < 5.6 && V.obstacles.some(([a, b, r, wall]) => wall && Math.hypot(x - a, z - b) < r + 0.5)) return Math.max(4, d - 1); } return 999; };
  const stop = () => { if (follow) { follow = null; onFollow(null); } };

  H.setCameraController((t, dt, c) => {
    if (follow) { if (follow.hidden) stop(); else { want.x = follow.pos.x; want.z = follow.pos.z - 1; } }
    if (hero && !away) { want.x = hero.pos.x; want.z = hero.pos.z - (view === VIEWS.top ? 1 : 0); }
    if (flying.size && !hero) { let fx = 0, fy = 0; for (const c of flying) { fx += FLY[c][0]; fy += FLY[c][1]; } const v = now.dist * 0.75 * dt / (Math.hypot(fx, fy) || 1), y = now.yaw * D; stop(); want.x += (Math.cos(y) * fx - Math.sin(y) * fy) * v; want.z -= (Math.sin(y) * fx + Math.cos(y) * fy) * v; inside(); }
    const k = 1 - Math.exp(-dt * 6), y0 = now.yaw;
    for (const q in want) now[q] += (want[q] - now[q]) * k;
    const drift = calm ? 0 : Math.sin(t * 0.21) * 0.5, yaw = (now.yaw + (hero ? 0 : drift)) * D, pit = now.pitch * D, s = Math.sin(yaw), o = Math.cos(yaw);
    room = Math.min(now.dist, room + (clear(s, o, pit) - room) * (1 - Math.exp(-dt * 5))); const dist = room, r = Math.cos(pit) * dist, ahead = Math.max(0, 9 - dist), lift = hero && view !== VIEWS.top ? hero.pos.y - (hero.deep || 0) : 0;
    c.target.set(now.x - s * ahead, 1.5, now.z - o * ahead);
    c.camera.position.set(now.x + s * r, now.y + lift + Math.sin(pit) * dist, now.z + o * r); c.camera.lookAt(c.camera.position.x - s * Math.cos(pit), c.camera.position.y - Math.sin(pit), c.camera.position.z - o * Math.cos(pit));
    const fov = Math.min(74, H.frame.fovY * now.lens), near = clamp(dist * 0.06, 0.3, 5); if (Math.abs(fov - c.camera.fov) > 0.01 || near !== c.camera.near) { c.camera.fov = fov; c.camera.near = near; c.camera.updateProjectionMatrix(); }
    Object.assign(H.cam, { yaw, dist: den ? 70 : hero && view !== VIEWS.top ? 60 : now.dist, turning: Math.abs(now.yaw - y0) > 0.02 }); if (!den) { H.cam.at[0] = now.x; H.cam.at[1] = now.z; }
    for (; met < actors.length; met++) turning.push([actors[met].h.group, 0]);   // whoever came later: friends (online.js), the people of Tết
    for (const [g, y] of turning) g.rotation.y = y + yaw;
    // the lamp that fills the shadows comes round too (the sky module turns the sun), and the shadow map follows the view
    fillDir ??= c.lights.fill.position.clone().sub(c.lights.fill.target.position);
    if (Math.hypot(c.target.x - shadowX, c.target.z - shadowZ) > 1.5) { shadowX = c.target.x; shadowZ = c.target.z; c.fitShadow(c.lights, c.target); }
    c.lights.fill.position.copy(c.lights.fill.target.position); c.lights.fill.position.x += fillDir.x * o + fillDir.z * s; c.lights.fill.position.y += fillDir.y; c.lights.fill.position.z += fillDir.z * o - fillDir.x * s;
  });

  const turn = (dx, dy) => { want.yaw -= dx * 0.32; want.pitch = clamp(want.pitch + dy * 0.12, ...view.pitch); };
  const zoom = (k) => { want.dist = clamp(want.dist * k, ...view.dist); };
  const inside = () => { if (den) { want.x = clamp(want.x, den.x - den.w / 2, den.x + den.w / 2); want.z = clamp(want.z, den.z - den.d / 2, den.z + den.d / 2); return; }
    const m = Math.hypot((want.x - world.x) / LIMIT.x, (want.z - world.z) / LIMIT.z); if (m > 1) { want.x = world.x + (want.x - world.x) / m; want.z = world.z + (want.z - world.z) / m; } };
  const slide = (dx, dy) => {   // in screen pixels: the ground stays under the finger
    if (!slides()) return; stop(); away = true; const u = innerHeight / (2 * now.dist * Math.tan(H.camera.fov * D / 2)), a = -dx / u, b = dy / u / Math.sin(now.pitch * D), y = now.yaw * D;
    want.x += a * Math.cos(y) - b * Math.sin(y); want.z += -a * Math.sin(y) - b * Math.cos(y); inside();
  };

  // ---- fingers and mouse. From high up: one slides, the right button or a two-finger twist turns. Elsewhere the other way about --
  const held = new Map(); let spread = 0;
  const middle = () => { const p = [...held.values()]; return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), a: Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x) }; };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); held.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (held.size === 2) spread = middle().d; });
  canvas.addEventListener('pointermove', (e) => {
    const p = held.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y, m0 = held.size === 2 ? middle() : null; p.x = e.clientX; p.y = e.clientY;
    if (m0) { const m = middle(); slide(m.x - m0.x, m.y - m0.y); const tw = m.a - m0.a; if (Math.abs(tw) < 1) want.yaw += tw / D; if (m.d > 10) { zoom(spread / m.d); spread = m.d; } }
    else if (held.size === 1) (!!(e.buttons & 2 || e.shiftKey) === (view === VIEWS.top && !orbit) ? turn : slide)(dx, dy);
  });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, (e) => held.delete(e.pointerId));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * 0.0012)); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('[role=slider]')) return;
    if (FLY[e.code]) { if (!hero) { flying.add(e.code); e.preventDefault(); } }   // with a hero these keys walk instead
    else if (e.key === 'q' || e.key === 'Q') turn(-70, 0); else if (e.key === 'e' || e.key === 'E') turn(70, 0); else if (e.key === '+' || e.key === '=') zoom(0.88); else if (e.key === '-') zoom(1.14);
  });

  addEventListener('keyup', (e) => flying.delete(e.code)); addEventListener('blur', () => flying.clear());

  return {
    want, now, zoom, slide,
    /** A quarter turn to the next side: +1 counter-clockwise, -1 clockwise. */
    quarter: (d) => { want.yaw = (d > 0 ? Math.floor(want.yaw / 90 + 0.02) + 1 : Math.ceil(want.yaw / 90 - 0.02) - 1) * 90; },
    wide: () => { stop(); Object.assign(want, WIDE); },
    home: () => { stop(); Object.assign(want, den ? den.look : HOME, { yaw: Math.round(want.yaw / 360) * 360 }); },
    /** Ride with the next villager who is out of doors. */
    followNext: (names) => { const list = names.map((n) => actors.find((a) => a.name === n && !a.hidden)).filter(Boolean); if (!list.length) { stop(); return; } follow = list[(list.indexOf(follow) + 1) % list.length]; want.dist = Math.min(want.dist, 38); onFollow(follow); },
    /** Be with the hero of a story ('top', 'back' or 'eyes'), or with nobody again. */
    ride: (a, name = 'top') => { stop(); hero = a; view = VIEWS[name]; away = false; room = 999; Object.assign(want, view.start); },
    back: () => { away = false; },
    /** Look into a room { x, z, w, d, look }, straight on and at once (rooms.js draws a veil over the cut); leave: back to the view before. */
    enter: (r) => { stop(); flying.clear(); kept = { ...want }; den = r; room = 999; if (!hero) view = VIEWS.room; Object.assign(want, hero ? { x: hero.pos.x, z: hero.pos.z, yaw: 0, dist: Math.min(want.dist, 32) } : r.look, { yaw: 0 }); Object.assign(now, want); },
    leave: () => { den = null; flying.clear(); if (!hero) view = VIEWS.top; Object.assign(want, kept, hero ? { x: hero.pos.x, z: hero.pos.z } : {}); Object.assign(now, want); },
    roomAt: (yaw) => clear(Math.sin(yaw * D), Math.cos(yaw * D), now.pitch * D),
    get eyes() { return view === VIEWS.eyes; }, get high() { return view === VIEWS.top; },
    get following() { return follow; },
  };
}
