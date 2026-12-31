// The emergency services. Whatever burns (a meteor's blast, a lightning strike, a wreck) brings the fire engine in from the edge
// of town: it pulls up on the nearest avenue and plays its hose on the fire until it is out. Whoever was thrown to the ground
// (by a blast or out of a tornado) brings the ambulance: they walk over to it, get in, and are back on their feet a little later.
import * as THREE from 'three';
import { ROAD, inWorld } from './map.js';

export function buildRescue(H, V, env, cast, traffic, kit, ctx) {
  const { fire: truck, aid } = traffic.crew, hurt = [], born = new WeakMap(), pts = Array.from({ length: 14 }, () => new THREE.Vector3());
  const hose = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#d8f0f4' })); hose.frustumCulled = false; hose.visible = false; H.scene.add(hose);
  let clock = 0, poll = 0, spray = 0;
  const idle = (v) => v.gone && !v.duty && !v.wreck;
  const parked = (v) => v.duty && !v.gone && !v.wreck && !v.served && Math.abs(v.halt - v.s) < 0.8 && v.v < 0.4;
  const over = (v) => () => [v.pos.x, v.tall + 1.2, v.pos.z];
  /** The pavement beside a halted vehicle: its right-hand side, where the kerb is. */
  const kerb = (v) => [v.pos.x - v.dz * (ROAD - 1.1), v.pos.z + v.dx * (ROAD - 1.1)];
  kit.onMend.push(() => { for (const v of [truck, aid]) { v.duty = null; v.halt = undefined; if (!v.wreck) v.gone = true; } for (const h of hurt) h.a.hurt = false; hurt.length = 0; hose.visible = false; });

  function step(dt) {
    clock += dt; hose.visible = false; if (env.folded) return;
    for (const a of cast.actors) if (!a.hurt && a.kind === 'person' && ((a.twist && a.twist.down !== undefined) || (a.blow && a.blow.down > 0))) { a.hurt = true; hurt.push({ a, x: a.pos.x, z: a.pos.z, t: clock }); }
    if ((poll -= dt) <= 0) { poll = 0.5;
      const burning = kit.emitters.filter((e) => e.fire > 0.5 && !e.high && inWorld(e.x, e.z, 0.95)); for (const e of burning) if (!born.has(e)) born.set(e, clock);
      const e = idle(truck) && burning.find((q) => clock - born.get(q) > 2); if (e) { traffic.dispatch(truck, e.x, e.z, 6); truck.duty.said = false; }
      if (idle(aid) && hurt.length) { const h = hurt[0]; traffic.dispatch(aid, h.x, h.z, 6); aid.duty.said = false; }
      for (let i = hurt.length - 1; i >= 0; i--) if (clock - hurt[i].t > 60 && !aid.duty) { hurt[i].a.hurt = false; hurt.splice(i, 1); }   // gone off and forgotten
    }
    // the fire engine at work: the hose arcs over to the fire, every flame within reach dies down, then the smoke thins away
    if (parked(truck)) { const d = truck.duty, near = kit.emitters.filter((q) => !q.high && Math.hypot(q.x - d.x, q.z - d.z) < 9);
      if (!d.said) { d.said = true; ctx.say('Cứu hỏa tới rồi! Lùi lại nào!', over(truck)); ctx.sound.play('horn', { at: [truck.pos.x, truck.pos.z], k: 0.3 }); }
      for (const q of near) { if (q.fire > 0) q.fire = Math.max(0, q.fire - dt * 2.4); else { q.smoke = Math.max(0.3, q.smoke - dt * 0.8); q.life = Math.min(q.life ?? 6, 6); } }
      if (near.some((q) => q.fire > 0) && clock - (d.t0 ??= clock) < 30) truck.rest = Math.max(truck.rest, 0.5);   // keep at it while anything still burns (half a minute at most)
      const x0 = truck.pos.x, z0 = truck.pos.z, y0 = 3.4; pts.forEach((p, i) => { const u = i / 13; p.set(x0 + (d.x - x0) * u, y0 + (0.6 - y0) * u + 4 * u * (1 - u) * 2.2, z0 + (d.z - z0) * u); }); hose.geometry.setFromPoints(pts); hose.visible = true;
      if ((spray -= dt) <= 0) { spray = 0.12; ctx.sky.spray(d.x + (Math.random() - 0.5) * 2, d.z + (Math.random() - 0.5) * 2); }
    }
    // the ambulance at the kerb: the hurt within reach walk over and climb in
    if (parked(aid)) { const d = aid.duty, [kx, kz] = kerb(aid);
      if (!d.said) { d.said = true; ctx.say('Ai bị thương? Lên xe, bác sĩ khám cho!', over(aid)); ctx.sound.play('horn', { at: [aid.pos.x, aid.pos.z], k: 0.3 }); }
      let waiting = false;
      for (let i = hurt.length - 1; i >= 0; i--) { const { a } = hurt[i]; if (a.twist || a.blow || a.hidden) continue; const far = Math.hypot(a.pos.x - kx, a.pos.z - kz); if (far > 30) continue;
        if (far < 1.3) { cast.fold(a, false); a.t = 8; a.hurt = false; a.panic = 0; hurt.splice(i, 1); continue; }
        waiting = true; a.panic = 0; if (a.mode !== 'walk' || Math.hypot(a.tx - kx, a.tz - kz) > 0.5) cast.target(a, kx, kz, 'walk'); }
      if (waiting && clock - (d.t0 ??= clock) < 25) aid.rest = Math.max(aid.rest, 0.5);
    }
  }
  return { step, hurt };
}
