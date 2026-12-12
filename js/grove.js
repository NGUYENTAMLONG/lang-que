// Birds over the bamboo grove: swallows and sparrows wheel and swoop above the clumps by day, flap on the climb and glide
// on the way down, chirp when the camera is near, and scatter high when a clump is shaken. Rain and night send them to roost.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { GROVE } from './village.js';

const { draw2: D } = P2;
const body = (c, belly) => P2.drawnPiece((g, ink) => {        // seen from above, head to +x
  g.fillStyle = ink(c); D.poly(g, [[-0.22, 0.25], [-0.62, 0.36], [-0.4, 0.2], [-0.62, 0.04], [-0.22, 0.15]]); D.ell(g, 0, 0.2, 0.32, 0.1); D.ell(g, 0.3, 0.2, 0.1, 0.08);
  g.fillStyle = ink(belly, 'print'); D.ell(g, 0.02, 0.2, 0.18, 0.04); g.fillStyle = ink('#e8a040', 'print'); D.poly(g, [[0.38, 0.22], [0.47, 0.2], [0.38, 0.18]]);
}, { w: 1.3, h: 0.4, name: 'birdBody' });
const wing = (c) => P2.drawnPiece((g, ink) => { g.fillStyle = ink(c); D.poly(g, [[0.14, 0], [-0.12, 0], [-0.42, 0.52], [-0.3, 0.68], [0.08, 0.36]]); }, { w: 1, h: 0.72, name: 'birdWing' });

export function buildBirds(H, env, say) {
  const cx = (GROVE.x0 + GROVE.x1) / 2, cz = (GROVE.z0 + GROVE.z1) / 2, mk = ([pts, paint], back = false) => makeCard(pts, { paint, paper: H.paper, thickness: 0.03, pxPerUnit: 64, back, contact: null, folds: [] });
  const kinds = [['#2a3346', '#f2ede0'], ['#7a5a3a', '#e6d2a8']].map(([c, b]) => ({ b: mk(body(c, b)), w: mk(wing(c), 'mirror') }));
  const birds = [], root = new THREE.Group(); H.scene.add(root);
  for (let i = 0; i < 10; i++) {
    const k = kinds[i < 6 ? 0 : 1], g = new THREE.Group(), bank = new THREE.Group(), flat = new THREE.Group();
    flat.rotation.x = -Math.PI / 2; bank.add(flat); g.add(bank); root.add(g);
    const b = new THREE.Mesh(k.b.geometry, k.b.material); b.position.y = -0.2; flat.add(b);
    const wl = new THREE.Group(), wr = new THREE.Group(); for (const [p, r] of [[wl, 0], [wr, Math.PI]]) { const m = new THREE.Mesh(k.w.geometry, k.w.material); m.castShadow = true; p.add(m); p.rotation.x = r; flat.add(p); }
    g.scale.setScalar(i < 6 ? 1.1 : 0.85);
    birds.push({ g, bank, wl, wr, R: 4 + Math.random() * 6, th: Math.random() * 6.28, w: (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.35), ph: Math.random() * 6.28, ox: (Math.random() - 0.5) * 12, oz: (Math.random() - 0.5) * 10, last: null });
  }
  let t = 0, scare = 0, show = 0, chirp = 6;
  function step(dt) {
    t += dt; scare = Math.max(0, scare - dt);
    const want = !env.indoors && !env.folded && env.night < 0.5 && env.rain < 0.3 ? 1 : 0; show += (want - show) * Math.min(1, dt * 0.8); root.visible = show > 0.02;
    if (!root.visible) return;
    const fast = 1 + (scare > 0 ? 1.2 : 0);
    for (const q of birds) {
      q.th += q.w * dt * fast;
      const R = q.R * (1 + 0.4 * Math.sin(t * 0.37 + q.ph)), x = cx + q.ox + Math.cos(q.th) * R, z = cz + q.oz + Math.sin(q.th) * R * 0.8;
      const y = 11 + 2.5 * Math.sin(q.th * 1.3 + q.ph) + (scare > 0 ? 5 * Math.min(1, scare) : 0) + (1 - show) * 6;
      if (q.last) { const dx = x - q.last[0], dz = z - q.last[2], climb = y - q.last[1]; if (dx * dx + dz * dz > 1e-6) q.g.rotation.y = Math.atan2(-dz, dx);
        const f = climb > -0.004 || scare > 0 ? 0.15 + 0.65 * Math.abs(Math.sin(t * 13 + q.ph)) : 0.18 + Math.sin(t * 2 + q.ph) * 0.05;   // flap on the climb, glide on the way down
        q.wl.rotation.x = f; q.wr.rotation.x = Math.PI - f; q.bank.rotation.x = -Math.sign(q.w) * 0.35; }
      q.g.position.set(x, y, z); q.last = [x, y, z];
    }
    if ((chirp -= dt) <= 0) { chirp = 8 + Math.random() * 8; const q = birds[Math.floor(Math.random() * birds.length)]; if (show > 0.9 && Math.hypot(H.target.x - cx, H.target.z - cz) < 40) say(['Chíp chíp!', 'Líu lo líu lo...', 'Ríu rít!'][Math.floor(Math.random() * 3)], () => q.g.position.toArray()); }
  }
  return { step, scare: () => { scare = 3; } };
}
