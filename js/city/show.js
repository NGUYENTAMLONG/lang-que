// The night of lights: strings of bulbs over the square, one for each throw of the switch, and cut-paper fireworks over the lake.
import * as THREE from 'three';

const HOT = ['#ff5a3c', '#ffc23c', '#58e0b0', '#ff8ac0', '#7fb8ff', '#fff0c0'].map((c) => new THREE.Color(c).multiplyScalar(1.5));
export function buildShow(H, noise = () => {}) {
  const _o = new THREE.Object3D(), inst = (geo, n) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n); m.frustumCulled = false; H.scene.add(m); for (let i = 0; i < n; i++) m.setColorAt(i, HOT[i % HOT.length]); return m; };
  const PER = 34, bulbs = inst(new THREE.SphereGeometry(0.17, 8, 6), PER * 3), N = 420, bits = inst(new THREE.PlaneGeometry(0.34, 0.5), N), live = [], shells = []; let lit = 0, on = false, wait = 0;
  bulbs.visible = bits.visible = false; let slot = 0;
  const burst = (x, y, z) => { const col = HOT[Math.floor(Math.random() * HOT.length)], col2 = HOT[Math.floor(Math.random() * HOT.length)], n = 58, ring = Math.random() < 0.35; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 * (ring ? 1 : 7.3), u = ring ? 0 : 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - u * u), v = 6 + Math.random() * 1.4, k = slot++ % N; bits.setColorAt(k, i % 3 ? col : col2); live[k] = { x, y, z, vx: Math.cos(a) * r * v, vy: u * v, vz: Math.sin(a) * r * v, t: 0, life: 1.5 + Math.random() * 0.7, r: Math.random() * 6 }; if (ring) { live[k].vy = live[k].vz; live[k].vz *= 0.3; } } bits.instanceColor.needsUpdate = true; };
  /** One rocket from (x, z), or from somewhere on the lake. */
  const rocket = (x = (Math.random() - 0.5) * 26, z = -7 + (Math.random() - 0.5) * 8) => { noise('rocket', x, z); const k = slot++ % N; bits.setColorAt(k, HOT[5]); bits.instanceColor.needsUpdate = true; live[k] = { x, y: 0.5, z, vx: (Math.random() - 0.5) * 1.5, vy: 13 + Math.random() * 4, vz: 0, t: 0, life: 1.15, r: 0, shell: true }; };
  function step(dt, t) {
    bulbs.visible = lit > 0 && !H.folded; if (bulbs.visible) { for (let i = 0; i < PER * 3; i++) { const row = Math.floor(i / PER), u = (i % PER) / (PER - 1), z = 15.6 + row * 4; _o.position.set(-17 + u * 34, 6.6 - Math.abs(Math.sin(u * Math.PI * 3)) * 1.7 + Math.sin(t * 1.4 + i) * 0.05, z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(row < lit ? 0.85 + 0.3 * Math.sin(t * 3 + i * 1.7) : 0); _o.updateMatrix(); bulbs.setMatrixAt(i, _o.matrix); } bulbs.instanceMatrix.needsUpdate = true; }
    if (on && (wait -= dt) <= 0) { wait = 0.35 + Math.random() * 0.8; rocket(); if (Math.random() < 0.3) rocket(); }
    let any = false; for (let k = 0; k < N; k++) { const q = live[k]; if (!q) { _o.scale.setScalar(0); _o.updateMatrix(); bits.setMatrixAt(k, _o.matrix); continue; } any = true; q.t += dt; const drag = q.shell ? 0.2 : 1.5; q.vx *= 1 - drag * dt; q.vy = q.vy * (1 - drag * dt) - (q.shell ? 5 : 3.2) * dt; q.vz *= 1 - drag * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.t > q.life) { live[k] = null; if (q.shell) shells.push([q.x, q.y, q.z]); }
      const s = q.shell ? 0.8 : Math.min(1, (q.life - q.t) * 1.6); _o.position.set(q.x, q.y, q.z); _o.quaternion.copy(H.camera.quaternion); _o.rotateZ(q.r + q.t * 3); _o.scale.set(s * (0.5 + 0.5 * Math.abs(Math.sin(q.t * 9 + q.r))), s, s); _o.updateMatrix(); bits.setMatrixAt(k, _o.matrix); }
    while (shells.length) { const s = shells.pop(); noise('boom', s[0], s[2]); burst(...s); } bits.visible = any; if (any) bits.instanceMatrix.needsUpdate = true;
  }
  return { step, rocket, lights: (n) => { lit = n; }, fire: (yes) => { on = yes; wait = 0; }, get busy() { return live.some(Boolean); } };
}
