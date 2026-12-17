"""Self-check of the sounds, the notebook, the photograph, a day at the martial school, Tết, and the layout on a phone.
python3 -m http.server 8741 &   python3 check_play.py [url]"""
import json, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8741/'
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'])
    pg = b.new_page(viewport={'width': 1280, 'height': 720}); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL + '?hour=9&tet=0'); pg.wait_for_function('window.__game', timeout=90000)
    run = lambda s: pg.evaluate(f'__papercraft.step({s}, 30)'); Q = lambda k: pg.evaluate(f'__game.quest.{k}')

    # every voice and every bed of sound can be heard, and none is loud enough to crackle
    peaks = pg.evaluate('''async () => { const { voices } = await import('./js/sound.js'), args = { pluck: [330], flute: [660] }, out = {};
      const peak = async (f) => { const c = new OfflineAudioContext(1, 48000 * 4, 48000); f(voices(c), c); return Math.max(...[...(await c.startRendering()).getChannelData(0)].reduce((m, v, i) => (m[i >> 12] = Math.max(m[i >> 12] || 0, Math.abs(v)), m), [])); };
      for (const n of Object.keys(voices(new OfflineAudioContext(1, 10, 48000)))) if (n !== 'beds') out[n] = await peak((V, c) => V[n](0, c.destination, 0.4, ...(args[n] || [])));
      for (const n of ['rain', 'wind', 'river', 'crickets', 'cicadas', 'town']) out['bed ' + n] = await peak((V, c) => { V.beds(c.destination)[n].value = 0.1; }); return out; }''')
    assert len(peaks) > 25 and all(0.004 < v < 1 for v in peaks.values()), {k: v for k, v in peaks.items() if not 0.004 < v < 1}
    assert pg.evaluate("[...'012'].map(() => { document.getElementById('sound').click(); return __game.sound.mode; }).sort().join()") == '0,1,2'

    # Tết is found by the calendar, and a lesson is marked fairly
    near = lambda d: pg.evaluate("async (d) => { const t = (await import('./js/tet.js')).nextTet(new Date(d + 'T12:00')); return t && [t.year, t.left]; }", d)
    assert [near(d) for d in ('2026-12-17', '2027-02-06', '2027-02-16', '2027-02-17', '2033-01-01')] == [[2027, 51], [2027, 0], [2027, -10], [2028, 343], None]
    stars = lambda list, stray=0: pg.evaluate("async ([l, s]) => (await import('./js/rhythm.js')).marks(l.map((mark) => ({ mark })), s).stars", [list, stray])
    assert [stars([2] * 10), stars([1] * 10), stars([0] * 10), stars([2] * 10, 40)] == [3, 1, 0, 0], 'stars'

    # somebody touched goes into the notebook with a picture, once, and is still there after a reload
    n = Q('on') or pg.evaluate('__game.book.count()'); pg.evaluate("for (let i = 0; i < 2; i++) { __game.book.stamp('rainbow'); __papercraft.step(0.2, 30); }"); pg.wait_for_timeout(300)
    assert pg.evaluate("[__game.book.has('rainbow'), __game.book.count()]") == [True, n + 1]; pg.evaluate("__game.book.stamp('no such thing')"); run(0.2); assert pg.evaluate('__game.book.count()') == n + 1
    pg.click('#book'); assert pg.locator('#leaves .stamps button').count() == pg.evaluate('__game.book.total') and pg.locator('#leaves .got').count() == n + 1; pg.keyboard.press('Escape')
    pg.click('#photo'); run(0.1); pg.wait_for_selector('#picture[open]', timeout=20000); pg.wait_for_function("document.querySelector('#picture img').naturalWidth > 1000"); pg.keyboard.press('Escape')
    pg.reload(); pg.wait_for_function('window.__game', timeout=90000); assert pg.evaluate("__game.book.has('rainbow')"), 'the notebook was forgotten'

    # a whole day at the school, played by a steady hand: three stars twice, dry rice, three buffalo home, a belt
    pg.click('#games summary'); pg.click('#dojo'); seen = set()
    for _ in range(4000):
        if not Q('on'): break
        if Q('talking'): pg.click('#next'); continue
        seen.add(Q('at'))
        if Q('dojo.busy'): pg.evaluate("{ const r = __game.quest.dojo.rhythm, n = r.run.notes.find((q) => q.mark === undefined && q.t - r.run.t < 0.03); if (n) r.strike(n.lane); }"); run(0.034); continue
        t = Q('target'); t and pg.evaluate('t => __game.quest.command({ ground: [t[0], t[2]] })', t); run(1.2)
    kept = json.loads(pg.evaluate("localStorage.getItem('lang-que')")); assert not Q('on') and len(seen) == 11 and kept['stars'] == {'quyen': 3, 'moc': 3} and kept['belt'], (seen, kept.get('stars'))
    assert pg.evaluate("__game.book.has('q-dojo') && __game.book.has('q-star')")
    # broken off half way, everything goes back
    if pg.locator('#leave').is_visible(): pg.click('#leave')
    run(2); pg.click('#games summary'); pg.click('#dojo')
    while Q('talking'): pg.click('#next')
    run(4); pg.click('#quit'); run(3); assert not Q('on') and not Q('dojo.busy') and pg.locator('#rhythm').is_hidden()

    # the night game's two switches, and what stands in the way blinks to a ghost but still stops you; nothing folds, and a tower never blinks
    pg.click('#games summary'); pg.click('#hunt')
    while Q('talking'): pg.click('#next')
    put = lambda who, x, z, hx=1, hz=0: pg.evaluate("([n, x, z, a, b]) => { const p = __game.actors.find((q) => q.name === n); p.pos.x = x; p.pos.z = z; p.head = [a, b]; }", [who, x, z, hx, hz])
    run(0.5); assert pg.locator('#radar').is_visible(); put('Ông Ba Bị', -14, 0.3); put('Chú Cuội', -5, 0.4); run(0.2); assert pg.text_content('#radar b').startswith('Ba Bị: 1'), pg.text_content('#radar b')
    assert Q('night.seen') > 0, 'he did not see Cuội'; pg.click('#seek'); run(0.2); assert not Q('night.seen') > 0 and pg.get_attribute('#seek', 'aria-pressed') == 'false'
    pg.click('#scan'); assert pg.locator('#radar').is_hidden(); pg.click('#scan'); assert pg.locator('#radar').is_visible(); put('Ông Ba Bị', 30, -4)
    worn = "(() => { const V = __game.V, h = __game.quest.hero, m = []; for (const q of __game.H.hinges) if (Math.hypot(q.x - h.pos.x, q.z - h.pos.z) < 3) q.group.traverse((o) => o.isMesh && m.push([].concat(o.material)[0].transparent)); return m.some(Boolean); })()"
    for key in '23':
        bush = pg.evaluate("__game.V.obstacles.find(([x, z, r], i) => r === 0.7 && x > 20 && __game.H.hinges.some((h) => h.x === x && h.z === z && !h.fixed) && __game.quest.free(x, z + 2) && __game.quest.free(x, z + 1.2))"); pg.keyboard.press(key); put('Chú Cuội', bush[0], bush[1] + 2); pg.evaluate('__game.cam.want.yaw = 0'); run(2)
        pg.keyboard.down('ArrowUp'); run(1.5); pg.keyboard.up('ArrowUp'); z = pg.evaluate('__game.quest.hero.pos.z'); assert z > bush[1] + 0.7, ('walked through a bush', key, z, bush); assert pg.evaluate(worn), ('the bush did not blink', key)
    put('Chú Cuội', 44.6, -10.6); run(1); assert pg.evaluate("__game.H.hinges.filter((h) => h.big).length") == 4
    solid = "__game.H.hinges.filter((h) => h.big || h.fixed).every((h) => { let ok = true; h.group.traverse((o) => { if (o.userData.whole) ok = false; }); return ok; })"; assert pg.evaluate(solid), 'a tower or a house blinked'
    assert pg.evaluate("__game.H.hinges.filter((h) => h.manual && !h.big && !__game.actors.some((a) => a.h === h) && !__game.V.shoots.some((s) => s.h === h) && h !== __game.V.rainbow).every((h) => !h.group.visible)"), 'something folded'
    pg.click('#seek'); pg.click('#quit'); run(1); assert pg.locator('#radar').is_hidden() and pg.evaluate("(() => { let n = 0; for (const h of __game.H.hinges) h.group.traverse((o) => { if (o.userData.whole && o.userData.whole !== o.material) n++; }); return n; })()") == 0, 'ghosts left behind'

    # Tết put out: the season's people are there, the scholar writes a character, midnight brings fireworks; then all of it goes away again
    pg.click('#tet'); pg.wait_for_function('__game.tet.on', timeout=30000); pg.evaluate('__game.env.hour = 9; __game.env.rainT = 0'); run(20)
    assert pg.evaluate('__game.tet.people.length > 5 && __game.tet.people.every((a) => !a.hidden)'), 'nobody came for Tết'
    pg.evaluate('__game.tet.ask()'); pg.click('#chars .stamps button'); pg.wait_for_selector('#picture[open]', timeout=20000); pg.keyboard.press('Escape'); assert pg.evaluate("__game.book.has('t-chu')")
    pg.evaluate('__game.env.hour = 23.95; __game.env.auto = true'); run(6); assert pg.evaluate('__game.tet.fireworks'), pg.evaluate('__game.env.hour')
    pg.click('#tet'); run(6); assert pg.evaluate('!__game.tet.on && __game.tet.people.every((a) => a.hidden)'), 'Tết would not leave'

    # a phone, both ways up: no button lies over another or off the screen, and fingers can hit them
    for w, h in ((390, 844), (844, 390)):
        c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True); ph = c.new_page(); ph.on('pageerror', lambda e: errors.append(str(e)))
        ph.goto(URL + '?hour=9&tet=0'); ph.wait_for_function('window.__game', timeout=90000); ph.evaluate('__papercraft.step(3, 20)')
        bad = ph.evaluate('''() => { const all = [...document.querySelectorAll('button, summary, a')].filter((e) => e.checkVisibility() && !e.closest('#rhythm')).map((e) => [e.id || e.textContent, e.getBoundingClientRect()]), out = [];
          for (const [n, r] of all) { if (r.x < 0 || r.y < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push(n + ' off screen'); if (r.height < 36 || r.width < 36) out.push(n + ' too small'); for (const [m, q] of all) if (n !== m && r.x < q.right - 1 && q.x < r.right - 1 && r.y < q.bottom - 1 && q.y < r.bottom - 1) out.push(n + ' over ' + m); } return out; }''')
        assert not bad, (w, h, bad); c.close()
    b.close()
assert not errors, errors
print('ok')
