// The prints of the last visit, kept in the browser (IndexedDB). The same code with the same settings prints the same
// ~1000 cards in the same order, so a repeat visit takes them from storage instead of painting them again (~6 s on a
// laptop). Any change to a script, the page, the address (?hour, ?phone...) or the device starts a fresh set.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { PHONE } from './device.js';

const DB = 'lang-que-prints', MAX = 160e6;   // bytes: a set bigger than this is not kept
const hash = (s, h = 0x811c9dc5, k = 5381) => { for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h = Math.imul(h ^ c, 0x01000193); k = (Math.imul(k, 33) + c) | 0; } return (h >>> 0).toString(36) + (k >>> 0).toString(36); };
const ask = (req) => new Promise((ok, no) => { req.onsuccess = () => ok(req.result); req.onerror = () => no(req.error); });
const open = () => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('set'); return ask(r); };

/** Everything that decides what is printed: the page, every same-origin script it loaded, the address and the device. */
async function version() {
  const q = new URLSearchParams(location.search); q.delete('phong'); q.sort();
  const urls = [location.href.split(/[?#]/)[0], ...performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin) && /\.js(\?|$)/.test(u))];
  const texts = await Promise.all([...new Set(urls)].sort().map((u) => fetch(u, { cache: 'force-cache' }).then((r) => r.text())));
  return hash(texts.join('\u0000') + '|' + q + '|' + PHONE + '|' + devicePixelRatio);
}

/** Call before the build. Returns { done() } (call once the build is over: stop taking, keep the new set if it changed). */
export async function openPrints() {
  const Q = new URLSearchParams(location.search);
  if (!('indexedDB' in window) || Q.has('fresh') || Q.has('test')) return { done() {}, hits: 0, misses: 0 };
  let db, ver, old = null;
  try { [db, ver] = await Promise.all([open(), version()]); old = await ask(db.transaction('set').objectStore('set').get(location.pathname)); } catch { return { done() {}, hits: 0, misses: 0 }; }
  const waiting = new Map();   // key -> the kept prints of that key, decoded, in print order
  if (old && old.ver === ver) {
    const got = await Promise.all(old.list.map((e) => Promise.all([createImageBitmap(e.blob), e.glow && createImageBitmap(e.glow)]).then(([img, light]) => ({ ...e, img, light: light || null }), () => null)));
    for (const e of got) if (e) { const q = waiting.get(e.k) || []; q.push(e); waiting.set(e.k, q); }
  }
  const used = [], S = { hits: 0, misses: 0 }; window.__prints = S;   // hits / misses, for the tests
  const canvas = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0); img.close(); return c; };
  P2.printStore({
    take(k, W, H) {
      const e = waiting.get(k)?.shift();
      if (!e || e.img.width !== W || e.img.height !== H) return null;
      S.hits++; used.push(e);
      return { canvas: canvas(e.img), glow: e.light ? canvas(e.light) : null, mean: e.mean };
    },
    put(k, out) { S.misses++; used.push({ k, out, mean: out.mean }); },
  });
  S.done = () => {
    P2.printStore(null);
    for (const q of waiting.values()) for (const e of q) { e.img.close(); e.light?.close(); }
    waiting.clear();
    if (!S.misses) return;   // nothing new: the kept set is still right
    const blob = (c) => new Promise((ok) => c.toBlob(ok, 'image/webp', 0.92));
    const save = async () => {   // every encode at once: the browser spreads them over its own threads
      const list = await Promise.all(used.map(async (e) => ({ k: e.k, mean: e.mean, blob: e.blob || await blob(e.out.canvas), glow: e.out ? (e.out.glow ? await blob(e.out.glow) : null) : e.glow })));
      const bytes = list.reduce((n, e) => n + (e.blob?.size || 0) + (e.glow?.size || 0), 0);
      if (list.some((e) => !e.blob) || bytes > MAX) return;
      const t = db.transaction('set', 'readwrite'); t.objectStore('set').put({ ver, list }, location.pathname); await new Promise((ok) => { t.oncomplete = t.onerror = ok; });
      S.saved = bytes;
    };
    setTimeout(() => save().catch(() => {}), 1500);   // after the first frames, off the build's back
  };
  return S;
}
