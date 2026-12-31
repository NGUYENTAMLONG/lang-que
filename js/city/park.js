// The morning park in motion: children on the swings and the seesaw, a shuttlecock kicked to and fro, a kite on the wind, and
// pigeons that peck about the lawn and take off when somebody walks into them (or they are touched, or the sky falls); and the
// ball on the street pitch, passed along the ground from child to child (touch the pitch: a shot at goal).
import * as THREE from 'three';

export function buildPark(H, V, env, actors) {
  const pk = V.park, [k1, k2] = V.kickers, kid = V.kiter, nest = V.places.chim.mid, pts = Array.from({ length: 12 }, () => new THREE.Vector3());
  const up = (a) => a && !a.hidden && a.h.p > 0.5 && a.mode === 'idle', day = () => env.hour > 7 && env.hour < 18.5;
  let scared = 0, from = k1, fly = 0, ballFrom = null, ballTo = null, roll = 0, shot = 0;
  /** The whole flock up for a few seconds. */
  const shoo = () => { scared = 6 + Math.random() * 2; };

  function birds(dt, t) {
    if (scared <= 0 && (env.alarm > 0.5 || actors.some((a) => !a.hidden && a.mode !== 'idle' && a.mode !== 'in' && Math.hypot(a.pos.x - nest[0], a.pos.z - nest[2]) < 2.2))) shoo();
    scared -= dt;
    for (const b of pk.birds) {
      const u = b.userData; u.up = Math.min(1, Math.max(0, u.up + (scared > 0 ? dt * 1.2 : -dt * 0.45))); const air = u.up > 0.02; u.st.visible = !air; u.fl.visible = air;
      if (air) { const k = u.up * u.up * (3 - 2 * u.up); b.position.set(u.x + (Math.sin(t * 0.6 + u.t) * 2.5 + Math.sign(u.x || 1) * 3) * k, k * (5 + u.t), u.z + Math.cos(t * 0.5 + u.t) * 1.5 * k); u.fl.scale.y = 0.7 + Math.abs(Math.sin(t * 15 + u.t * 4)) * 0.45; }
      else { if (Math.random() < dt * 0.25) { u.x = Math.max(-1.8, Math.min(1.8, u.x + (Math.random() - 0.5) * 0.5)); b.scale.x = -b.scale.x; } b.position.set(u.x, 0, u.z); u.st.rotation.z = -Math.max(0, Math.sin(t * 3 + u.t * 2)) * 0.45; }   // peck, peck, hop
    }
  }

  function step(dt, t) {
    const out = !env.folded, d = day();
    for (const [i, s] of pk.swings.entries()) { s.visible = d; s.rotation.z = Math.sin(t * 1.9 + i * 1.3) * 0.5; }
    pk.seesaw.visible = d; pk.seesaw.rotation.z = Math.sin(t * 1.5) * 0.26;
    birds(dt, t); ball(dt, out); pk.wires.visible = out && pk.pole.p > 0.9;
    // the kite rides the wind above the child who holds it; the string sags between them
    const kite = out && up(kid); pk.kite.visible = pk.line.visible = kite;
    if (kite) {
      const w = 0.5 + env.wind, x = kid.pos.x - 4 + Math.sin(t * 0.5) * 1.2 * w, y = 10 + Math.sin(t * 0.7) * 0.8 + w * 2.5, z = kid.pos.z - 6 + Math.cos(t * 0.4) * w;
      pk.kite.position.set(x, y, z); pk.kite.rotation.set(0, H.cam.yaw, Math.sin(t * 1.1) * 0.15 * w - H.wind.lean);
      const hx = kid.pos.x + 0.25 * kid.face * Math.cos(H.cam.yaw), hz = kid.pos.z - 0.25 * kid.face * Math.sin(H.cam.yaw), hy = 2.5 * kid.s;
      pts.forEach((p, i) => { const u = i / 11; p.set(hx + (x - hx) * u, hy + (y - 0.45 - hy) * u - 1.4 * 4 * u * (1 - u), hz + (z - hz) * u); });
      pk.line.geometry.setFromPoints(pts);
    }
    // the shuttlecock: one kick lifts it over to the other, who kicks it back
    const play = out && up(k1) && up(k2); pk.shuttle.visible = play;
    if (play) {
      const to = from === k1 ? k2 : k1; fly += dt / 1.3; if (fly >= 1) { fly = 0; from = to; to.kick = 0.45; }
      const a = from === k1 ? k1 : k2, b = from === k1 ? k2 : k1, u = fly, foot = (p) => [p.pos.x, p.pos.z];
      const [ax, az] = foot(a), [bx, bz] = foot(b); pk.shuttle.position.set(ax + (bx - ax) * u, 0.55 + Math.sin(u * Math.PI) * 3.2, az + (bz - az) * u); pk.shuttle.rotation.set(0, H.cam.yaw, u * 6);
    }
  }
  /** The ball: one child passes to another along the ground, a hop or two on the way; a shot flies into the goalkeeper's net. */
  const GOAL = [-0.25, 34.5];   // the net the goalkeeper keeps: they pick the ball out after
  function ball(dt, out) {
    const kids = V.ballers.filter(up), b = V.ball; b.visible = out && kids.length >= 2; if (!b.visible) { ballFrom = null; return; }
    if (!kids.includes(ballFrom)) { ballFrom = kids[0]; ballTo = null; } if (!ballTo || !kids.includes(ballTo) || ballTo === ballFrom) { const rest = kids.filter((k) => k !== ballFrom); ballTo = rest[Math.floor(Math.random() * rest.length)]; roll = 0; ballFrom.kick = 0.45; }
    const [ax, az] = [ballFrom.pos.x, ballFrom.pos.z], [bx, bz] = shot > 0 ? GOAL : [ballTo.pos.x, ballTo.pos.z], d = Math.hypot(bx - ax, bz - az) || 1;
    roll += dt * (shot > 0 ? 7 : 3.4) / d; const u = Math.min(1, roll), hop = shot > 0 ? Math.sin(u * Math.PI) * 0.9 : Math.abs(Math.sin(u * Math.PI * 2)) * 0.25;
    b.position.set(ax + (bx - ax) * u, 0.02 + hop, az + (bz - az) * u); b.rotation.set(0, H.cam.yaw, -roll * 9);
    if (u >= 1) { if (shot > 0) { shot = 0; ballFrom = V.ballers[V.ballers.length - 1]; } else ballFrom = ballTo; ballTo = null; }
  }
  const shoot = () => { if (V.ball.visible) { shot = 1; roll = 0; ballFrom.kick = 0.45; } };
  return { step, shoo, shoot };
}
