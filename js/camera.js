// Looking at the village from any side: drag to turn it all the way round, wheel or pinch to come closer, right-drag or
// two fingers to slide along, or ride with a villager. The village is a model on a turntable: every flat card (people,
// animals, plants) turns with the viewer so it is never seen edge-on; buildings stay put.
const D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const HOME = { yaw: 0, pitch: 40, dist: 70, x: 0, z: -9 };
const WIDE = { pitch: 47, dist: 118, x: 0, z: 1 };
const LIMIT = { pitch: [34, 54], dist: [26, 118], x: 44, z: 34 };   // any steeper and paper people become lines

/** H.cam is what the rest of the game reads: { yaw (radians), dist, at: [x, z], turning }. Make it before they start. */
export const cameraState = () => ({ yaw: 0, dist: HOME.dist, at: [HOME.x, HOME.z], turning: false });

export function buildCamera(H, { actors, onFollow }) {
  const want = { ...HOME }, now = { ...HOME }, canvas = H.renderer.domElement;
  const turning = H.hinges.filter((h) => !h.fixed).map((h) => [h.group, h.group.rotation.y]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let follow = null, fillDir = null, shadowX = 1e9, shadowZ = 0;
  const stop = () => { if (follow) { follow = null; onFollow(null); } };

  H.setCameraController((t, dt, c) => {
    if (follow) { if (follow.hidden) stop(); else { want.x = follow.pos.x; want.z = follow.pos.z - 1; } }
    const k = 1 - Math.exp(-dt * 6), y0 = now.yaw;
    for (const q in want) now[q] += (want[q] - now[q]) * k;
    const drift = calm ? 0 : Math.sin(t * 0.21) * 0.5, yaw = (now.yaw + drift) * D, pit = now.pitch * D, r = Math.cos(pit) * now.dist;
    c.target.set(now.x, 1.5, now.z);
    c.camera.position.set(now.x + Math.sin(yaw) * r, 1.5 + Math.sin(pit) * now.dist, now.z + Math.cos(yaw) * r); c.camera.lookAt(c.target);
    Object.assign(H.cam, { yaw, dist: now.dist, turning: Math.abs(now.yaw - y0) > 0.02 }); H.cam.at[0] = now.x; H.cam.at[1] = now.z;
    for (const [g, y] of turning) g.rotation.y = y + yaw;
    // the lamp that fills the shadows comes round too (the sky module turns the sun), and the shadow map follows the view
    fillDir ??= c.lights.fill.position.clone().sub(c.lights.fill.target.position);
    if (Math.hypot(now.x - shadowX, now.z - shadowZ) > 1.5) { shadowX = now.x; shadowZ = now.z; c.fitShadow(c.lights, c.target); }
    const s = Math.sin(yaw), o = Math.cos(yaw); c.lights.fill.position.copy(c.lights.fill.target.position); c.lights.fill.position.x += fillDir.x * o + fillDir.z * s; c.lights.fill.position.y += fillDir.y; c.lights.fill.position.z += fillDir.z * o - fillDir.x * s;
  });

  const turn = (dx, dy) => { want.yaw -= dx * 0.32; want.pitch = clamp(want.pitch + dy * 0.12, ...LIMIT.pitch); };
  const zoom = (k) => { want.dist = clamp(want.dist * k, ...LIMIT.dist); };
  const inside = () => { const m = Math.hypot(want.x / LIMIT.x, (want.z + 3) / LIMIT.z); if (m > 1) { want.x /= m; want.z = -3 + (want.z + 3) / m; } };
  const slide = (dx, dy) => {   // in screen pixels: the ground stays under the finger
    stop(); const u = innerHeight / (2 * now.dist * Math.tan(H.camera.fov * D / 2)), a = -dx / u, b = dy / u / Math.sin(now.pitch * D), y = now.yaw * D;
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
    get following() { return follow; },
  };
}
