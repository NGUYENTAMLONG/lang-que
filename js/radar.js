// The radar of the night game: the village from above round the hero, turned the way you are looking, and who is after him.
import { PATHS, POND, RIVER, RIVER_HALF, WORLD } from './village.js';

const REACH = 42, K = 3;   // how far it sees, in units; dots to a unit on the printed map

export function buildRadar(V, el) {
  const canvas = el.querySelector('canvas'), g = canvas.getContext('2d'), far = el.querySelector('b'), R = canvas.width / 2, S = R / REACH, X0 = WORLD.x - WORLD.rx, Z0 = WORLD.z - WORLD.rz;
  let map = null;
  function print() {   // once, the first night: nothing in the village moves house
    map = document.createElement('canvas'); map.width = 2 * WORLD.rx * K; map.height = 2 * WORLD.rz * K; const m = map.getContext('2d'); m.scale(K, K); m.translate(-X0, -Z0); m.lineCap = m.lineJoin = 'round';
    const band = (pts, w, c) => { m.strokeStyle = c; m.lineWidth = w; m.beginPath(); for (const [x, z] of pts) m.lineTo(x, z); m.stroke(); }, dot = (x, z, r, c) => { m.fillStyle = c; m.beginPath(); m.arc(x, z, r, 0, 7); m.fill(); };
    m.fillStyle = '#b9bd86'; m.beginPath(); m.roundRect(X0, Z0, 2 * WORLD.rx, 2 * WORLD.rz, 30); m.fill();
    band(RIVER.pts, RIVER_HALF * 2, '#5b8fa8'); m.fillStyle = '#5b8fa8'; m.beginPath(); m.ellipse(POND.x, POND.z, POND.rx, POND.rz, 0, 0, 7); m.fill(); for (const p of PATHS) band(p.pts, 1.6, '#ecd9a6');
    for (const [x, z, r, wall] of V.obstacles) if (!wall) dot(x, z, r, '#5f8a4a'); for (const [x, z, r, wall] of V.obstacles) if (wall) dot(x, z, r, '#7a3a22');
  }
  /** hero, foe: people; safe: [x, z]; yaw: which way the view looks; seen: he is giving chase. */
  return (hero, foe, safe, yaw, seen) => {
    if (!map) print(); const { x: hx, z: hz } = hero.pos, c = Math.cos(yaw), s = Math.sin(yaw);
    const at = (x, z) => { const a = (x - hx) * c - (z - hz) * s, b = (x - hx) * s + (z - hz) * c, k = Math.min(S, (R - 16) / (Math.hypot(a, b) || 1)); return [R + a * k, R + b * k]; };   // whatever is too far off waits at the rim
    const dot = ([x, y], r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#2a120a'; g.lineWidth = 3; g.stroke(); };
    g.save(); g.beginPath(); g.arc(R, R, R - 2, 0, 7); g.clip(); g.fillStyle = '#46553f'; g.fillRect(0, 0, 2 * R, 2 * R);
    g.save(); g.translate(R, R); g.rotate(yaw); g.scale(S, S); g.drawImage(map, X0 - hx, Z0 - hz, 2 * WORLD.rx, 2 * WORLD.rz); g.restore();
    g.fillStyle = 'rgba(28, 30, 58, .34)'; g.fillRect(0, 0, 2 * R, 2 * R); g.strokeStyle = 'rgba(255, 246, 221, .35)'; g.lineWidth = 2; for (const k of [1 / 3, 2 / 3]) { g.beginPath(); g.arc(R, R, R * k, 0, 7); g.stroke(); } g.restore();
    dot(at(...safe), 9, '#f3c65c'); dot(at(foe.pos.x, foe.pos.z), seen ? 15 : 12, seen ? '#ff2a14' : '#c4281a');
    const [a, b] = [hero.head[0] * c - hero.head[1] * s, hero.head[0] * s + hero.head[1] * c]; g.save(); g.translate(R, R); g.rotate(Math.atan2(a, -b)); g.fillStyle = '#fff6dd'; g.strokeStyle = '#2a120a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.fill(); g.stroke(); g.restore();
    far.textContent = `Ba Bị: ${Math.round(Math.hypot(foe.pos.x - hx, foe.pos.z - hz) * 1.4)} bước`;
  };
}
