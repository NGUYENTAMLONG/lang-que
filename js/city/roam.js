// Bờm's disaster panel, while Bờm roams the town free (quest.js roam()): a little map with Bờm on it as a red dot and the way the
// camera looks; touch the map to pick a spot, or leave it to the street just in front of Bờm, then bring a meteor, an earthquake,
// a tornado, the flood or the tower fire down there and watch it from close by. The disasters are the dock's own (disaster.js…).
import { inWorld, onRoad, onWater, onRiver } from './map.js';
import { BX } from './bitexco.js';

const $ = (id) => document.getElementById(id), X0 = -56, Z0 = -46, S = 2;   // the map: 2 pixels a unit, north up, as the town is first seen
const LINES = { doom: 'Ối! Thiên thạch đang rơi kìa!', quake: 'Đất rung rồi! Tránh xa nhà cao tầng!', twist: 'Lốc xoáy! Gió cuốn hết cả rồi!', flood: 'Nước hồ dâng lên rồi! Tìm chỗ cao thôi!', blaze: 'Cháy tháp Bitexco rồi! Gọi 114 mau!' };

export function buildRoam({ H, V, quest, doom, quake, twist, flood, blaze, say }) {
  const hero = quest.hero, map = $('minimap'), g = map.getContext('2d'), W = map.width, D = map.height, acts = [...document.querySelectorAll('#bomkit [data-dis]')];
  let aim = null, ground = null, tick = 0, was = false, note = '';   // aim: the spot picked on the map; null: the street in front of Bờm
  const toMap = (x, z) => [(x - X0) * S, (z - Z0) * S], over = () => [hero.pos.x, hero.pos.y + hero.P.h * hero.s + 0.3, hero.pos.z];
  const wet = () => $('storm').getAttribute('aria-pressed') === 'true' || flood.depth > 0;   // flood.js keeps the storm on its own button

  /** The town, drawn once: paper, roads, the lake and the river, the trees, the buildings (the tall ones darker). */
  function paint() {
    ground = document.createElement('canvas'); ground.width = W; ground.height = D; const c = ground.getContext('2d');
    for (let i = 0; i < W / S; i++) for (let j = 0; j < D / S; j++) { const x = X0 + i + 0.5, z = Z0 + j + 0.5; if (!inWorld(x, z)) continue; c.fillStyle = onWater(x, z) || onRiver(x, z) ? '#6fa4b4' : onRoad(x, z) ? '#9a958a' : '#efe4c8'; c.fillRect(i * S, j * S, S, S); }
    c.fillStyle = '#6f9a4e'; for (const t of V.trees) { const [x, y] = toMap(t.h.x, t.h.z); c.fillRect(x - 1, y - 1, 3, 3); }
    for (const q of Object.values(V.places)) { const [x, y] = toMap(q.mid[0], q.mid[2]), r = Math.max(1.5, Math.min(q.r, 5)) * S * 0.6; c.fillStyle = q.key === 'bitexco' ? '#3f8a96' : q.mid[1] > 9 ? '#5d6f78' : '#c0876a'; c.fillRect(x - r, y - r, r * 2, r * 2); }
  }
  /** Where the next disaster lands: the spot picked, or about thirteen steps ahead of Bờm the way the camera looks, kept on the page. */
  function spot() {
    if (aim) return aim; const fx = -Math.sin(H.cam.yaw), fz = -Math.cos(H.cam.yaw);
    for (let d = 13; d > 0; d -= 2) { const x = hero.pos.x + fx * d, z = hero.pos.z + fz * d; if (inWorld(x, z, 0.92)) return [x, z]; }
    return [hero.pos.x, hero.pos.z];
  }
  function bring(k) {
    if (k === 'mend') { doom.mend(); return; }
    const [x, z] = spot();
    if (k === 'doom') doom.drop(x, z, false); else if (k === 'quake') quake.shake(x, z); else if (k === 'twist') twist.drop(x, z, false);
    else if (k === 'flood') { if (wet()) { $('drain').onclick(); say('Nước rút rồi, may quá!', over); return; } $('storm').onclick(); }   // the water always comes out of the lake
    else if (k === 'blaze') { blaze.start(); if (!blaze.on) { say('Tháp đổ mất rồi, dựng lại phố đã!', over); return; } }
    hero.jump = 1; say(LINES[k], over);
  }
  function draw() {
    g.clearRect(0, 0, W, D); g.drawImage(ground, 0, 0); g.lineWidth = 2; const ring = (x, y, r, col, fill) => { g.beginPath(); g.arc(x, y, r, 0, 6.283); if (fill) { g.fillStyle = col; g.fill(); } else { g.strokeStyle = col; g.stroke(); } };
    for (const T of twist.twisters) if (T.state !== 'up') ring(...toMap(T.x, T.z), 5, '#3a3028');
    for (const s of quake.shocks) ring(...toMap(s.x, s.z), 4 + (s.t * 16) % 20, 'rgba(132, 82, 40, .85)');
    if (blaze.on) ring(...toMap(BX.x, BX.z), 5 + Math.sin(performance.now() / 120), '#ff6a1a', true);
    const [hx, hy] = toMap(hero.pos.x, hero.pos.z), a = Math.atan2(-Math.cos(H.cam.yaw), -Math.sin(H.cam.yaw));   // the camera's sight, as a pale wedge
    g.fillStyle = 'rgba(255, 244, 190, .55)'; g.beginPath(); g.moveTo(hx, hy); g.arc(hx, hy, 30, a - 0.45, a + 0.45); g.closePath(); g.fill();
    const [tx, ty] = toMap(...spot()); g.strokeStyle = '#b8301a'; g.setLineDash(aim ? [] : [3, 3]); g.beginPath(); g.moveTo(tx - 6, ty - 6); g.lineTo(tx + 6, ty + 6); g.moveTo(tx + 6, ty - 6); g.lineTo(tx - 6, ty + 6); g.stroke(); g.setLineDash([]);
    ring(hx, hy, 4.5, '#c43c2a', true); g.lineWidth = 1.5; ring(hx, hy, 4.5, '#fff');
  }
  const mark = () => { $('bomnear').setAttribute('aria-pressed', !aim); $('bomgo').disabled = !aim; };
  map.addEventListener('click', (e) => { const b = map.getBoundingClientRect(), x = X0 + (e.clientX - b.left) / b.width * W / S, z = Z0 + (e.clientY - b.top) / b.height * D / S; if (!inWorld(x, z, 0.95)) return; aim = [x, z]; mark(); tick = 0; });
  $('bomnear').onclick = () => { aim = null; mark(); tick = 0; };
  $('bomgo').onclick = () => { if (aim) quest.command({ ground: aim }); };
  for (const b of acts) b.onclick = () => bring(b.dataset.dis);

  function step(dt) {
    if (!quest.roaming) { if (was) { was = false; aim = null; mark(); if (wet()) $('drain').onclick(); } return; }   // leaving: the water goes back
    was = true; if ((tick -= dt) > 0) return; tick = 0.1; if (!ground) paint(); draw();
    const fire = acts.find((b) => b.dataset.dis === 'blaze'), water = acts.find((b) => b.dataset.dis === 'flood'), w = wet(); fire.disabled = blaze.on; water.textContent = w ? 'Rút nước' : 'Bão lũ';
    const n = `Chỗ gây thiên tai: ${aim ? 'đã chọn trên bản đồ' : 'ngay trước mặt Bờm'}${flood.depth > 0.1 ? ` · nước sâu ${(flood.depth * 0.6).toFixed(1).replace('.', ',')} m` : ''}${blaze.on ? ' · đang chữa cháy' : ''}`;
    if (n !== note) $('bomnote').textContent = note = n;
  }
  return { step, bring, spot, get aim() { return aim; } };
}
