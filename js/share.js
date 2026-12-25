// What both pictures share round the frame: the little buttons, the notes that pop up, and the photograph in a lacquer frame.
import { PHONE, kept, keep } from './device.js';

const $ = (id) => document.getElementById(id);
export const SITE = location.host + location.pathname.replace(/[^/]*$/, '').replace(/\/$/, '');
/** A <dialog> whose keys do not also steer the picture behind it. */
export function dialog(id, html) {
  const d = document.createElement('dialog'); d.id = id; d.className = 'sheet'; d.innerHTML = html; document.body.append(d);
  d.addEventListener('keydown', (e) => e.stopPropagation()); d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); return d;
}
/** A note at the top of the picture for a few seconds. */
let noteT = 0; export function toast(text, img = null) {
  const el = $('toast') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'toast', role: 'status' }));
  el.replaceChildren(); if (img) el.append(Object.assign(new Image(), { src: img, alt: '' })); el.append(Object.assign(document.createElement('span'), { textContent: text })); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => el.classList.remove('on'), 3400);
}
/** Hand over a picture: shown large, to save or to send on. */
export function show(canvas, name, words) {
  const d = $('picture') || dialog('picture', '<img alt=""><div><a class="btn" id="keep">Lưu ảnh</a><button id="send">Chia sẻ</button><button data-close>Đóng</button></div>');
  canvas.toBlob((blob) => {
    const img = d.querySelector('img'), file = new File([blob], name + '.jpg', { type: 'image/jpeg' }); URL.revokeObjectURL(img.src); img.src = $('keep').href = URL.createObjectURL(blob); img.alt = words; $('keep').download = file.name;
    $('send').hidden = !navigator.canShare?.({ files: [file] }); $('send').onclick = () => navigator.share({ files: [file], text: words }).catch(() => {});   // closed without sending: nothing to do
    if (!d.open) d.showModal();
  }, 'image/jpeg', 0.92);
}
/** A lacquered frame with a gold line round a w x h picture; returns its canvas and pen, the picture's corner at (b, b). */
export function framed(w, h, foot = 0) {
  const b = Math.round(Math.max(w, h) * 0.028), c = Object.assign(document.createElement('canvas'), { width: w + 2 * b, height: h + 2 * b + foot }), g = c.getContext('2d'), red = g.createLinearGradient(0, 0, c.width, c.height);
  for (const [k, q] of [[0, '#a5371f'], [0.3, '#7a2215'], [0.55, '#93301f'], [1, '#651a10']]) red.addColorStop(k, q); g.fillStyle = red; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#e0aa3c'; g.lineWidth = b * 0.12; g.strokeRect(b * 0.5, b * 0.5, c.width - b, c.height - b); g.lineWidth = b * 0.2; g.strokeRect(b * 0.9, b * 0.9, w + b * 0.2, h + b * 0.2); return { c, g, b };
}

/** The photograph button. `snap(fn)` runs fn right after the next frame is drawn, while the canvas still holds it. */
export function buildPhoto({ H, sound }) {
  const queue = [], canvas = H.renderer.domElement;
  const step = () => { if (queue.length) { const all = queue.splice(0); queueMicrotask(() => { for (const f of all) f(canvas); }); } };
  const snap = (f) => queue.push(f);
  $('photo').onclick = () => { $('hint').classList.add('off'); snap((src) => {
    const w = Math.min(1920, src.width), h = Math.round(src.height * w / src.width), unit = Math.max(w, h) / 100, foot = Math.round(unit * 5.6), { c, g, b } = framed(w, h, foot), y = h + b * 1.3 + foot * 0.5;
    g.drawImage(src, b, b, w, h); g.fillStyle = '#f6e3ad'; g.textBaseline = 'middle'; const tet = document.body.dataset.tet, name = document.querySelector('#plate strong').textContent + (tet ? ` · ${tet}` : ''), line = `${$('clock').textContent} · ${$('status').textContent}`;
    const fit = (text, size, weight, room) => { do g.font = `${weight} ${size}px Georgia, 'Noto Serif', serif`; while (g.measureText(text).width > room && (size *= 0.94) > 8); };
    g.textAlign = 'left'; fit(name, unit * 2.3, 700, w * 0.45); g.fillText(name, b * 1.2, y - unit * 1.1); fit(line, unit * 1.45, 400, w * 0.5); g.fillText(line, b * 1.2, y + unit * 1.35); g.textAlign = 'right'; fit(SITE, unit * 1.45, 400, w * 0.45); g.fillText(SITE, c.width - b * 1.2, y + unit * 1.35);
    show(c, 'lang-que', `${name}: ${line}`); sound?.play('rim', { k: 0.5 }); document.body.classList.add('flash'); setTimeout(() => document.body.classList.remove('flash'), 350);
  }); };
  return { step, snap };
}
const PACES = [[0.7, 'Thong thả'], [1, 'Thường'], [1.5, 'Nhanh'], [2, 'Rất nhanh']], gear = () => { const i = PACES.findIndex(([v]) => v === kept.pace); return i < 0 ? 1 : i; };
let fixed = null;
/** How fast whoever is being played goes, as a multiple of the usual; a race sets it for everybody alike (fixPace, contest.js). */
export const pace = () => fixed ?? PACES[gear()][0];
export const fixPace = (v) => { fixed = v; };
/** The button that changes it. */
export function buildPace() {
  const b = $('pace'), paint = () => { b.textContent = `Tốc độ: ${PACES[gear()][1]}`; }; paint(); b.onclick = () => { keep({ pace: PACES[(gear() + 1) % PACES.length][0] }); paint(); };
}
/** The sound button, and words for fingers instead of a mouse. */
export function buildBar({ sound, place }) {
  const b = $('sound'), paint = () => { const [name, words] = sound.label; b.dataset.mode = sound.mode; b.title = b.ariaLabel = `Âm thanh: ${name.toLowerCase()}`; return words; }; paint(); b.onclick = () => { sound.toggle(); toast(paint()); };
  if (PHONE) $('hint').innerHTML = `<em>Kéo một ngón</em> để bay khắp ${place}, <em>chụm hai ngón</em> để lại gần, <em>xoắn hai ngón</em> để xoay. Chạm vào mọi thứ xem sao nhé!`;
}
