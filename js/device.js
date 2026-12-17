// What the machine in hand can do. ?phone=1 or ?phone=0 overrides it (check_play.py tries both).
const q = new URLSearchParams(location.search).get('phone');
export const PHONE = q !== null ? q === '1' : matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900;
/** createHarness settings a phone can keep up with: a lighter lens, smaller shadows, coarser prints. */
export const lighter = (o) => (PHONE ? { ...o, light: { ...o.light, mapSize: 1024 }, lens: { ...o.lens, taps: 8 }, quality: { ...o.quality, blocker: 4, filter: 8, scale: 0.85, print: 0.8 } } : o);

/** What is kept between visits. A private window may refuse to keep anything: then it lasts until the page is closed. */
const KEY = 'lang-que'; let data = {}; try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* nothing kept */ }
export const kept = data;
export const keep = (o) => { Object.assign(data, o); try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } };
