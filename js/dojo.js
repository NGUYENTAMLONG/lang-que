// "Một ngày ở võ đường": Bờm's first day as a pupil. Sweep the yard, learn the form and the wooden man to the drum, then run to the
// rich man's court to save the rice from the rain, bring the buffalo home, and sit down to supper. quest.js walks the hero through it.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { C } from './art.js';
import { tools } from './cast.js';
import { FORMS, LESSON } from './estates.js';
import { buildRhythm } from './rhythm.js';
import { kept, keep } from './device.js';
import { pace } from './share.js';

const { draw2: D, drawnPiece, rng } = P2, $ = (id) => document.getElementById(id);
const LEAVES = [[80.6, -46.2], [86.4, -45.2], [89.6, -52.2], [81.8, -52.6], [76.6, -54.6]], SACKS = [[140.4, -22.6], [142.6, -23.2], [144.6, -22.4], [140.6, -18.6], [142.8, -17.8], [144.8, -18.8]], HOLD = 3, DRY = 52;
const PLACE = [83.4, -47.6], DUMMY = [90.6, -46.2];
/** The two lessons, in beats: 0 punch, 1 guard, 2 kick. The first is slow and even; the second goes to the wooden man in runs. */
export const LESSONS = {
  quyen: { name: 'Bài quyền nhập môn', gap: 0.8, notes: [0, 1, 0, 1, 0, 0, 2, null, 0, 1, 2, null, 0, 1, 0, 2, 0, 0, 1, 2, 0, 1, 2, 2].flatMap((l, i) => (l === null ? [] : [[i, l]])) },
  moc: { name: 'Mộc nhân thung', gap: 0.72, notes: [[0, 0], [1, 1], [2, 0], [2.5, 0], [3, 1], [4, 2], [5, 0], [5.5, 0], [6, 2], [7, 1], [8, 0], [8.5, 1], [9, 0], [10, 2], [11, 2], [12, 0], [12.5, 0], [13, 1], [14, 0], [14.5, 1], [15, 2], [16, 0], [17, 1], [18, 0], [18.5, 0], [19, 0], [20, 2]] },
};
const STARS = ['', 'một sao', 'hai sao', 'ba sao'];

/** q: what the story lends: hero(), trail(), next, speak, over, named, ride(view), finish. */
export function buildDojo({ H, V, env, cast, cam, sound, rooms, book, say, q }) {
  const { actors, fold } = cast, rhythm = buildRhythm({ sound }), bom = q.hero(), fan = bom.P.j.tool; tools.broom(bom.P); const broom = bom.P.j.tool; bom.P.j.tool = fan; broom.visible = false;
  const lua = q.named('Chị Lúa cào thóc'), herd = actors.filter((a) => a.name === 'Đàn trâu').slice(0, 3), shed = V.doors.chuongtrau, barn = V.doors.khothoc, sleep = V.doors.nhavo;
  let piles = null, sacks = null, load = [], busy = 0, wet = 0, left = 0, came = 0, stars = {}, ask = null;

  // the belt that is won here, and two paddy baskets on the shoulder: worn by Bờm, hidden until they are earned
  bom.P.part('dai', (g, ink) => { g.fillStyle = ink(C.gold); D.rect(g, -0.36, 1.08, 0.72, 0.17, 0.04); D.poly(g, [[0.1, 1.12], [0.24, 1.12], [0.34, 0.56], [0.18, 0.56]]); }, { w: 1, h: 1.4, pin: [0, 0.9], z: 0.03 }); bom.P.j.dai.visible = !!kept.belt;
  for (let i = 0; i < HOLD; i++) { bom.P.part('bao' + i, (g, ink) => { g.fillStyle = ink('#b98a45'); D.poly(g, [[-0.3, 0], [0.3, 0], [0.42, 0.42], [-0.42, 0.42]]); g.fillStyle = ink('#f0cf6a'); D.ell(g, 0, 0.44, 0.4, 0.15); }, { w: 1, h: 0.7, pin: [0, 0], z: 0.1, key: 'thocganh' }); const b = bom.P.j['bao' + i]; b.position.set(0, 2.45 + i * 0.44, 0.02); b.visible = false; load.push(b); }

  // dry leaves swept together, and baskets of rice on the court: printed the first time the day is played
  const make = (art, spots) => { const [pts, paint] = art, materials = H.printed(pts, paint, {}); return spots.map(([x, z]) => { const h = H.popup(pts, paint, { materials, x, z }); h.manual = true; return { h, x, z, gone: true, t: 0 }; }); };
  const lay = (list, yes) => list?.forEach((p) => { p.gone = !yes; p.t = 0; p.h.manual = true; H.fold(p.h, yes, 0); p.h.group.visible = true; });
  function props() {
    if (piles) return; const r = rng(8);
    piles = make(drawnPiece((g, ink) => { g.fillStyle = ink('#9a6a35'); D.poly(g, [[-1.15, 0], [1.15, 0], [0.7, 0.42], [0.1, 0.72], [-0.5, 0.5]]); ['#a5532c', '#b5702f', '#8d7a3c', '#c9923f', '#d9b25a'].forEach((c, q) => { g.fillStyle = ink(c, q > 2 ? 'print' : undefined); for (let i = 0; i < 18; i++) { const x = (r() - 0.5) * 2.4; P2.fillLeaf(g, x, r() * 0.78 * (1 - Math.abs(x) / 1.5), 0.42, r() * 6.28, 0.16); } }); }, { w: 2.8, h: 1.1, name: 'dry leaves' }), LEAVES);
    sacks = make(drawnPiece((g, ink) => { g.fillStyle = ink('#f0cf6a'); D.ell(g, 0, 0.86, 0.62, 0.34); g.fillStyle = ink('#b98a45'); D.poly(g, [[-0.5, 0], [0.5, 0], [0.74, 0.84], [-0.74, 0.84]]); g.strokeStyle = ink('#7d5a28', 'print'); g.lineWidth = 0.05; for (const y of [0.22, 0.46, 0.7]) { g.beginPath(); g.moveTo(-0.52 - y * 0.24, y); g.lineTo(0.52 + y * 0.24, y); g.stroke(); } g.fillStyle = ink('#fbe69a', 'print'); for (let i = 0; i < 26; i++) D.ell(g, (r() - 0.5) * 1.0, 0.9 + r() * 0.22, 0.05, 0.025); }, { w: 1.8, h: 1.5, name: 'rice basket' }), SACKS);
  }
  const dist = (x, z) => Math.hypot(x - bom.pos.x, z - bom.pos.z), nearest = (list) => list.filter((p) => !p.gone).sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z))[0], carried = () => load.filter((b) => b.visible).length;
  const gone = (p) => { p.gone = true; H.fold(p.h, false, 0); };

  // ---- a lesson: the class follows the drum, Bờm follows the player ------------------------------------------------------------------
  function lesson(key, spot, slow = 1) {
    const L = LESSONS[key]; [bom.pos.x, bom.pos.z] = spot; bom.act = 'tap'; bom.look = 1; bom.head = [1, 0]; LESSON.on = key === 'quyen'; LESSON.all = LESSON.me = FORMS.guard; let side = 0, mine = 0;
    cam.ride(null); Object.assign(cam.want, { x: spot[0] + 0.6, z: spot[1] + (key === 'quyen' ? 3.4 : 3), y: 2, dist: key === 'quyen' ? 30 : 24, pitch: 48, yaw: Math.round(cam.want.yaw / 360) * 360 });
    rhythm.start({ ...L, gap: L.gap * slow,
      led: (l) => { LESSON.all = FORMS.hit[l][side++ % FORMS.hit[l].length]; if (key === 'moc') return; if (side % 4 === 1) say('Hây!', () => q.over(actors.find((a) => a.name === ['Chú Tâm', 'Chú Minh', 'Chú Nhân'][side % 3]))); },
      struck: (l, mark) => { LESSON.me = FORMS.hit[l][mine++ % FORMS.hit[l].length]; if (mark) bom.hit = 0.16; if (key === 'moc' && mark) { const s = V.dummy.spring; s.v += 2.4; s.atRest = false; s.locked = true; sound.play('wood', { k: 0.4, f: 420 }); } },
      done: ({ stars: n }) => { lessonOver(); q.ride(); const coach = key === 'quyen' ? 'Võ sư' : 'Chú Kiên';
        if (!n) { q.speak([[coach, 'Chưa kịp nhịp rồi. Nghe tiếng trống trước, tay đánh theo sau. Ta tập chậm lại một chút nhé!']], () => lesson(key, spot, Math.min(1.5, slow * 1.18))); return; }
        stars[key] = n; const best = { ...kept.stars, [key]: Math.max(n, kept.stars?.[key] || 0) }; keep({ stars: best }); if (best.quyen === 3 && best.moc === 3) book.stamp('q-star', q.over(bom), 2.4); sound.play('chime', { k: 0.3 });
        q.speak([[coach, key === 'quyen' ? `${n === 3 ? 'Giỏi! Nhịp nào ra nhịp nấy, như học từ kiếp trước!' : n === 2 ? 'Khá lắm! Tấn vững, tay chắc.' : 'Được rồi, về tập thêm nhé.'} Bài quyền: ${STARS[n]}.` : `${n === 3 ? 'Ái chà, mộc nhân phải xin hàng!' : n === 2 ? 'Tay cứng đấy, sư đệ!' : 'Đau tay chưa? Tập lâu sẽ quen.'} Mộc nhân: ${STARS[n]}.`]], q.next); } });
  }
  const lessonOver = () => { LESSON.on = false; bom.act = undefined; bom.look = 0; };

  // ---- the buffalo: each comes along once Bờm has been beside it ------------------------------------------------------------------------------
  function lead(a) {
    if (a.hidden) fold(a, true); [a.pos.x, a.pos.z] = [a.home0[0], a.home0[1]]; a.mode = 'idle'; a.mine = -1;
    a.drive = (dt) => {
      const tr = q.trail(), p = a.mine < 0 ? null : tr[Math.max(0, tr.length - 1 - (a.mine + 1) * 15)]; if (!p) { a.mode = 'idle'; return; }
      const dx = p[0] - a.pos.x, dz = p[1] - a.pos.z, d = Math.hypot(dx, dz), m = Math.min(d, 5.6 * pace() * dt); a.mode = d > 0.25 ? 'walk' : 'idle'; if (d < 1e-3) return; a.pos.x += dx / d * m; a.pos.z += dz / d * m; a.ph += m * 1.6; if (d > 0.25) a.head = [dx, dz];
    };
  }
  const stall = (a) => { a.drive = null; fold(a, false); a.mode = 'in'; a.t = 4; [a.pos.x, a.pos.z] = a.home; };

  const steps = [
    { goal: () => 'Vào gặp Võ sư ở sân võ đường', who: q.named('Võ sư'), hour: 7, rain: 0, talk: [['Bờm', 'Con chào thầy! Con xin vào học võ ạ!'], ['Võ sư', 'Muốn học võ thì học quét sân trước. Sân sạch thì tâm mới tĩnh. Chổi đây, còn năm đống lá kia kìa.']] },
    { goal: () => `Quét năm đống lá (${LEAVES.length - left}/5): đứng vào đống lá một lát`, hour: 8.2, enter: () => { lay(piles, true); left = LEAVES.length; fan.visible = false; broom.visible = true; }, where: () => { const p = nearest(piles); return p && [p.x, 1.4, p.z]; },
      tick: (dt) => { const p = nearest(piles); if (!p) return; const on = dist(p.x, p.z) < 1.7; bom.act = on ? 'sweep' : undefined; if (!on) return; const t = p.t; p.t += dt; if (Math.floor(t / 0.35) !== Math.floor(p.t / 0.35)) sound.play('sweep', { k: 0.3 }); if (p.t > 1) { gone(p); left--; q.leaves(p.x, 0.6, p.z); sound.play('thunk', { k: 0.3 }); if (!left) { bom.act = undefined; q.next(); } } },
      done: () => { broom.visible = false; } },
    { goal: () => 'Sân sạch rồi, về báo với Võ sư', who: q.named('Võ sư'), hour: 9, talk: [['Võ sư', 'Sạch lắm. Giờ vào hàng với các sư huynh. Nghe trống mà đánh: ĐẤM, THỦ, ĐÁ, mỗi nhịp một đòn.'], ['Võ sư', 'Chấm rơi tới vòng tròn thì bấm nút bên dưới nó, hoặc phím ← ↓ →. Đứng vào chỗ đánh dấu đi con!']] },
    { goal: () => 'Đứng vào hàng để tập quyền', hour: 9.3, where: () => [PLACE[0], 2.4, PLACE[1]], tick: () => { if (!rhythm.on && dist(...PLACE) < 1.6) lesson('quyen', PLACE); } },
    { goal: () => 'Sang chỗ mộc nhân, gặp Chú Kiên', who: q.named('Chú Kiên'), hour: 10.2, talk: [['Chú Kiên', 'Đây là mộc nhân, cái cọc gỗ có tay. Đánh sai là nó "đánh" lại đấy!'], ['Chú Kiên', 'Bài này nhanh hơn, có chỗ hai đòn liền. Ra đứng trước cọc gỗ kia nhé.']] },
    { goal: () => 'Đứng trước mộc nhân để tập', hour: 10.5, where: () => [DUMMY[0], 2.6, DUMMY[1]], tick: () => { if (!rhythm.on && dist(...DUMMY) < 1.6) lesson('moc', DUMMY); }, done: () => { V.stacks = 1; } },
    { goal: () => 'Trời sắp mưa! Chạy sang sân phú ông giúp Chị Lúa', who: lua, hour: 14.4, rain: 0.08, talk: [['Chị Lúa cào thóc', 'Bờm ơi! Mây đen kéo đến rồi mà thóc còn đầy sân!'], ['Chị Lúa cào thóc', `Mỗi lượt đội được ${HOLD} thúng thôi. Mang vào kho thóc ở góc sân kia, nhanh lên kẻo ướt hết!`]] },
    { goal: () => `${carried() === HOLD || (carried() && !nearest(sacks)) ? 'Mang thóc vào kho!' : 'Lấy thóc trên sân!'} Đã cất ${came}/6 · mưa tới sau ${Math.max(0, Math.ceil(wet))} giây`, enter: () => { lay(sacks, true); lua.keep = true; came = 0; wet = DRY; q.ride('top'); bom.act = undefined; fan.visible = false; },
      where: () => { const p = carried() < HOLD && nearest(sacks); return p ? [p.x, 1.8, p.z] : [barn[0], 3, barn[1]]; },
      tick: (dt) => {
        wet -= dt; env.rainT = Math.min(0.95, 0.08 + 0.9 * (1 - Math.max(0, wet) / DRY) ** 2.2); const n = carried(), p = nearest(sacks);
        if (p && n < HOLD && dist(p.x, p.z) < 1.5) { gone(p); load[n].visible = true; sound.play('thud', { k: 0.3 }); }
        if (n && dist(...barn) < 2.4) { for (const b of load) b.visible = false; came += n; bom.jump = 1; sound.play('chime', { k: 0.2 }); say(`${came}/6 thúng!`, () => q.over(bom)); }
        V.stacks = sacks.filter((s) => !s.gone).length / 6; if (came === 6) { stars.thoc = wet > 14 ? 3 : 2; q.next(); } else if (wet <= 0) { stars.thoc = 1; for (const s of sacks) if (!s.gone) gone(s); for (const b of load) b.visible = false; q.next(); } },
      done: () => { lua.keep = false; V.stacks = 0; } },
    { goal: () => 'Báo với Phú ông', who: q.named('Phú ông'), hour: 16, rain: 0.6, get talk() { return [['Phú ông', stars.thoc === 3 ? 'Giỏi! Thóc khô nguyên, không mất hạt nào. Đây, ta thưởng cháu nắm xôi!' : stars.thoc === 2 ? 'May quá, vừa kịp! Cảm ơn cháu nhé.' : `Ướt mất mấy thúng rồi, nhưng cứu được ${came} thúng là quý lắm!`], ['Phú ông', 'Mà này, ngoài đê còn ba con trâu đang dầm mưa. Cháu lùa về chuồng giúp Bác giữ chuồng với!']]; } },
    { goal: () => { const n = herd.filter((a) => a.mine >= 0).length; return n < 3 ? `Ra đê, tới bên từng con trâu (${n}/3)` : 'Dắt đàn trâu về chuồng cạnh nhà trọ'; }, hour: 17, rain: 0.45, enter: () => { left = 0; for (const a of herd) lead(a); q.ride('top'); fan.visible = true; },
      where: () => { const a = herd.filter((b) => b.mine < 0).sort((b, c) => dist(b.pos.x, b.pos.z) - dist(c.pos.x, c.pos.z))[0]; return a ? q.over(a) : [shed[0], 3.4, shed[1]]; },
      tick: () => { for (const a of herd) if (a.mine < 0 && dist(a.pos.x, a.pos.z) < 2.6) { a.mine = left++; a.wave = 1; sound.play('buffalo', { k: 0.45 }); say('Nghé ọ!', () => q.over(a)); } if (left === 3 && dist(...shed) < 2.6) q.next(); }, done: () => { q.ride(); herd.forEach((a, i) => setTimeout(() => a.drive && stall(a), 300 + i * 500)); sound.play('buffalo', { k: 0.4, wait: 0.5 }); } },
    { goal: () => 'Tối rồi! Về trai phòng ăn cơm với các sư huynh', hour: 18.6, rain: 0.35, where: () => [sleep[0], 3.2, sleep[1]], enter: () => { ask = null; }, tick: (dt) => { if (ask === null) { if (dist(...sleep) < 2.4) { rooms.enter('nhavo'); if (rooms.on) ask = 1.8; } } else if ((ask -= dt) <= 0) end(); } },
  ];
  function end() {
    const sum = (stars.quyen || 1) + (stars.moc || 1) + (stars.thoc || 1); bom.P.j.dai.visible = true; keep({ belt: 1 }); bom.jump = 1; sound.play('chime', { k: 0.35 }); book.stamp('q-dojo'); ask = 1e9;
    q.speak([['Võ sư', 'Cả ngày hôm nay con quét sân, tập võ, cứu thóc, dắt trâu. Cái nào cũng là học võ cả.'], ['Võ sư', `Đây, đai vàng của võ sinh nhập môn. Thầy chấm con ${sum}/9 sao. ${sum >= 8 ? 'Mai thầy dạy con bài côn!' : 'Mai lại đến tập nhé!'}`], ['Hết', 'Bờm ăn ba bát cơm, rồi ngủ một mạch đến sáng. Từ nay trên áo Bờm có chiếc đai vàng.']], q.finish, true);
  }
  return { steps, rhythm, get busy() { return rhythm.on; }, step: (dt) => { rhythm.step(dt); for (const p of [...(piles || []), ...(sacks || [])]) if (p.gone && p.h.p < 0.05) p.h.group.visible = false; bom.hit = Math.max(0, (bom.hit || 0) - dt); },
    begin: () => { props(); stars = {}; },
    /** Everything put back as it was, wherever the day was broken off. */
    reset: () => { rhythm.stop(); lessonOver(); lay(piles, false); lay(sacks, false); for (const b of load) b.visible = false; broom.visible = false; fan.visible = true; V.stacks = null; for (const a of herd) if (a.drive) stall(a); } };
}
