// Looking at the village from any side: drag to turn it all the way round, wheel or pinch to come closer, right-drag or
// two fingers to slide along, ride with a villager, or stand behind the hero of a story or look through their eyes. The village is a model on a turntable: every flat card (people,
// animals, plants) turns with the viewer so it is never seen edge-on; buildings stay put.
const D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const HOME = { yaw: 0, pitch: 40, dist: 70, x: 0, z: -9, y: 1.5, lens: 1 };   // y: the height looked at; lens: how much wider than the usual lens
const WIDE = { pitch: 47, dist: 118, x: 0, z: 1 };
const LIMIT = { x: 44, z: 34 };
// where to stand with the hero of a story. From high up, any steeper than 54 and paper people become lines
const VIEWS = {
  top: { start: { pitch: 42, dist: 48, y: 1.5, lens: 1 }, pitch: [34, 54], dist: [26, 118] },
  back: { start: { pitch: 15, dist: 15, y: 2.2, lens: 1.6 }, pitch: [7, 34], dist: [9, 26] },
  eyes: { start: { pitch: 3, dist: 0.1, y: 2.1, lens: 2.2 }, pitch: [-16, 26], dist: [0.1, 0.1] },
};

/** H.cam is what the rest of the game reads: { yaw (radians), dist, at: [x, z], turning }. Make it before they start. */
export const cameraState = () => ({ yaw: 0, dist: HOME.dist, at: [HOME.x, HOME.z], turning: false });

export function buildCamera(H, V, { actors, onFollow }) {
  const want = { ...HOME }, now = { ...HOME }, canvas = H.renderer.domElement;
  const turning = H.hinges.filter((h) => !h.fixed).map((h) => [h.group, h.group.rotation.y]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let follow = null, hero = null, view = VIEWS.top, away = false, room = 99, fillDir = null, shadowX = 1e9, shadowZ = 0;
  // how far back from the hero one can stand before a house is in the way
  const clear = (s, o, pit) => { if (view !== VIEWS.back) return 99; for (let d = 3; d < now.dist; d += 0.8) { const x = now.x + s * Math.cos(pit) * d, z = now.z + o * Math.cos(pit) * d; if (now.y + Math.sin(pit) * d < 5.6 && V.obstacles.some(([a, b, r, wall]) => wall && Math.hypot(x - a, z - b) < r + 0.5)) return Math.max(4, d - 1); } return 99; };
  const stop = () => { if (follow) { follow = null; onFollow(null); } };

  H.setCameraController((t, dt, c) => {
    if (follow) { if (follow.hidden) stop(); else { want.x = follow.pos.x; want.z = follow.pos.z - 1; } }
    if (hero && !away) { want.x = hero.pos.x; want.z = hero.pos.z - (view === VIEWS.top ? 1 : 0); }
    const k = 1 - Math.exp(-dt * 6), y0 = now.yaw;
    for (const q in want) now[q] += (want[q] - now[q]) * k;
    const drift = calm ? 0 : Math.sin(t * 0.21) * 0.5, yaw = (now.yaw + (hero ? 0 : drift)) * D, pit = now.pitch * D, s = Math.sin(yaw), o = Math.cos(yaw);
    room = Math.min(now.dist, room + (clear(s, o, pit) - room) * (1 - Math.exp(-dt * 5))); const dist = room, r = Math.cos(pit) * dist, ahead = Math.max(0, 9 - dist), lift = view === VIEWS.eyes && hero ? hero.pos.y : 0;
    c.target.set(now.x - s * ahead, 1.5, now.z - o * ahead);
    c.camera.position.set(now.x + s * r, now.y + lift + Math.sin(pit) * dist, now.z + o * r); c.camera.lookAt(c.camera.position.x - s * Math.cos(pit), c.camera.position.y - Math.sin(pit), c.camera.position.z - o * Math.cos(pit));
    const fov = Math.min(74, H.frame.fovY * now.lens), near = clamp(dist * 0.06, 0.3, 5); if (Math.abs(fov - c.camera.fov) > 0.01 || near !== c.camera.near) { c.camera.fov = fov; c.camera.near = near; c.camera.updateProjectionMatrix(); }
    Object.assign(H.cam, { yaw, dist: hero && view !== VIEWS.top ? 60 : now.dist, turning: Math.abs(now.yaw - y0) > 0.02 }); H.cam.at[0] = now.x; H.cam.at[1] = now.z;
    for (const [g, y] of turning) g.rotation.y = y + yaw;
    // the lamp that fills the shadows comes round too (the sky module turns the sun), and the shadow map follows the view
    fillDir ??= c.lights.fill.position.clone().sub(c.lights.fill.target.position);
    if (Math.hypot(c.target.x - shadowX, c.target.z - shadowZ) > 1.5) { shadowX = c.target.x; shadowZ = c.target.z; c.fitShadow(c.lights, c.target); }
    c.lights.fill.position.copy(c.lights.fill.target.position); c.lights.fill.position.x += fillDir.x * o + fillDir.z * s; c.lights.fill.position.y += fillDir.y; c.lights.fill.position.z += fillDir.z * o - fillDir.x * s;
  });

  const turn = (dx, dy) => { want.yaw -= dx * 0.32; want.pitch = clamp(want.pitch + dy * 0.12, ...view.pitch); };
  const zoom = (k) => { want.dist = clamp(want.dist * k, ...view.dist); };
  const inside = () => { const m = Math.hypot(want.x / LIMIT.x, (want.z + 3) / LIMIT.z); if (m > 1) { want.x /= m; want.z = -3 + (want.z + 3) / m; } };
  const slide = (dx, dy) => {   // in screen pixels: the ground stays under the finger
    if (view !== VIEWS.top) return; stop(); away = true; const u = innerHeight / (2 * now.dist * Math.tan(H.camera.fov * D / 2)), a = -dx / u, b = dy / u / Math.sin(now.pitch * D), y = now.yaw * D;
    want.x += a * Math.cos(y) - b * Math.sin(y); want.z += -a * Math.sin(y) - b * Math.cos(y); inside();
  };

  // ---- fingers and mouse: one turns, the right button or two fingers slide and pinch ---------------------------------------
  const held = new Map(); let spread = 0;
  const middle = () => { const p = [...held.values()]; return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) }; };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); held.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (held.size === 2) spread = middle().d; });
  canvas.addEventListener('pointermove', (e) => {
    const p = held.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y, m0 = held.size === 2 ? middle() : null; p.x = e.clientX; p.y = e.clientY;
    if (m0) { const m = middle(); slide(m.x - m0.x, m.y - m0.y); if (m.d > 10) { zoom(spread / m.d); spread = m.d; } }
    else if (held.size === 1) (e.buttons & 2 || e.shiftKey ? slide : turn)(dx, dy);
  });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, (e) => held.delete(e.pointerId));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * 0.0012)); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('[role=slider], button')) return;
    const step = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    if (step && hero) return;   // the arrows walk the hero
    if (step) { slide(...step); e.preventDefault(); } else if (e.key === 'q' || e.key === 'Q') turn(-70, 0); else if (e.key === 'e' || e.key === 'E') turn(70, 0); else if (e.key === '+' || e.key === '=') zoom(0.88); else if (e.key === '-') zoom(1.14);
  });

  return {
    want, now, zoom, slide,
    /** A quarter turn to the next side: +1 counter-clockwise, -1 clockwise. */
    quarter: (d) => { want.yaw = (d > 0 ? Math.floor(want.yaw / 90 + 0.02) + 1 : Math.ceil(want.yaw / 90 - 0.02) - 1) * 90; },
    wide: () => { stop(); Object.assign(want, WIDE); },
    home: () => { stop(); Object.assign(want, HOME, { yaw: Math.round(want.yaw / 360) * 360 }); },
    /** Ride with the next villager who is out of doors. */
    followNext: (names) => { const list = names.map((n) => actors.find((a) => a.name === n && !a.hidden)).filter(Boolean); if (!list.length) { stop(); return; } follow = list[(list.indexOf(follow) + 1) % list.length]; want.dist = Math.min(want.dist, 38); onFollow(follow); },
    /** Be with the hero of a story ('top', 'back' or 'eyes'), or with nobody again. */
    ride: (a, name = 'top') => { stop(); hero = a; view = VIEWS[name]; away = false; room = 99; Object.assign(want, view.start); },
    back: () => { away = false; },
    roomAt: (yaw) => clear(Math.sin(yaw * D), Math.cos(yaw * D), now.pitch * D),
    get eyes() { return view === VIEWS.eyes; }, get high() { return view === VIEWS.top; },
    get following() { return follow; },
  };
}
