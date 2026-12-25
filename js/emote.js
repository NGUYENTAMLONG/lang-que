// Quick feelings without typing: a ring of eight, shown over the head (and done with the body). Key E opens it, 1-8 picks;
// in a room the others see it too (online.js, `emote` in server/worker.js: as many as EMOTES there).
const $ = (id) => document.getElementById(id), make = (tag, o) => Object.assign(document.createElement(tag), o);
export const EMOTES = [['Cười', '😄', 'Ha ha ha!'], ['Vỗ tay', '👏', 'Hay quá!'], ['Cúi chào', '🙇', 'Chào cả nhà ạ!'], ['Vẫy tay', '👋', 'Ê, ở đây này!'], ['Ngạc nhiên', '😮', 'Ơ kìa!'], ['Buồn', '😢', 'Huhu...'], ['Thả tim', '❤️', 'Thương thế!'], ['Nhảy múa', '💃', 'Tùng tùng tùng!']];

/** Do emote i as actor a: words over the head, and the body to match. */
export function showEmote(a, i, { say, sound, hearts }) {
  const [, icon, words] = EMOTES[i] ?? []; if (!icon || !a || a.hidden) return;
  const above = () => (a.hidden ? null : [a.pos.x, a.pos.y + a.P.h * a.s + 0.3 - (a.deep || 0) * 1.1, a.pos.z]);
  if (a.words) a.words.t = 0; a.words = say(`${icon} ${words}`, above, 2.6);
  if (i === 1) { a.wave = 2.4; sound.play('rim', { k: 0.18 }); sound.play('rim', { k: 0.18, wait: 0.25 }); sound.play('rim', { k: 0.18, wait: 0.5 }); }
  else if (i === 2) { a.bow = 1.4; }
  else if (i === 3) a.wave = 2;
  else if (i === 4 || i === 0) a.jump = 1;
  else if (i === 6) hearts(a);
  else if (i === 7) for (const w of [0, 450, 900, 1350]) setTimeout(() => { a.jump = 1; a.wave = 0.5; }, w);
  sound.play('chime', { k: 0.06 });
}

/** The ring. pick(i) when one is chosen; open only while somebody is being played (can()). */
export function buildEmotes({ pick, can }) {
  const ring = document.body.appendChild(make('div', { id: 'emotes', hidden: true })); ring.setAttribute('role', 'menu'); ring.setAttribute('aria-label', 'Biểu cảm');
  EMOTES.forEach(([name, icon], i) => { const b = make('button', { title: `${name} (${i + 1})` }); b.setAttribute('role', 'menuitem'); b.style.setProperty('--u', `${i / EMOTES.length}turn`); b.append(make('i', { textContent: icon }), make('small', { textContent: name })); b.onclick = () => { open(false); pick(i); }; ring.append(b); });
  const btn = $('emote');
  function open(yes) { ring.hidden = !yes; btn.setAttribute('aria-expanded', yes); if (yes) ring.firstChild.focus({ preventScroll: true }); }
  btn.onclick = () => open(ring.hidden);
  ring.addEventListener('keydown', (e) => { if (e.key === 'Escape') { open(false); btn.focus(); } });
  addEventListener('pointerdown', (e) => { if (!ring.hidden && !e.target.closest('#emotes, #emote')) open(false); });
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, dialog')) return;
    if (!ring.hidden && /^Digit[1-8]$/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); open(false); pick(+e.code[5] - 1); }
    else if (e.code === 'KeyE' && can()) { e.preventDefault(); open(ring.hidden); }
  }, true);
  return { open };
}
