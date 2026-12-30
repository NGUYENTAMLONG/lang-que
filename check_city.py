"""Self-check of the city (check.py is the village's): minutes of traffic without a jam, a crash or a jumped red light, people who
keep off the road and out of the lake, a day of weather, a touch of everything, both travel buttons, and the whole story.
python3 -m http.server 8741 &   python3 check_city.py [url]"""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8741/'
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'])
    pg = b.new_page(viewport={'width': 960, 'height': 540})
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: errors.append(m.text) if 'papercraft' in m.text and 'the build took' not in m.text else None)      # the kit warns of a badly cut card
    pg.goto(URL + 'city.html?hour=9'); pg.wait_for_function('window.__game', timeout=90000)
    run = lambda s: pg.evaluate(f'window.__papercraft.step({s}, 30)')
    out = lambda: pg.evaluate('__game.actors.filter(a => a.home && !a.hidden).map(a => a.name)')
    pg.evaluate('''async () => { const { onRoad, zebraAt, onWater, inWorld, deckY } = await import('./js/city/map.js');
      window.lost = () => __game.actors.filter(a => a.kind === 'person' && !a.swan && !a.hidden && a.h.p > 0.5 && ((onWater(a.pos.x, a.pos.z) && !deckY(a.pos.x, a.pos.z)) || !inWorld(a.pos.x, a.pos.z, 1.05) || (onRoad(a.pos.x, a.pos.z, -0.3) && !zebraAt(a.pos.x, a.pos.z, 0.8)))).map(a => [a.name, a.pos.x, a.pos.z]); }''')
    lost = lambda: pg.evaluate('lost()')

    # traffic: five minutes, looked at five times a second
    T = pg.evaluate('''() => { const G = __game, F = G.traffic.fleet, red = [], crash = {}, astray = {}, run = new Map(F.map(v => [v, 0])), was = new Map(), slow = [];
      const corners = (v) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [v.pos.x + v.dx * v.len / 2 * a * 0.9 - v.dz * v.w / 2 * b * 0.8, v.pos.z + v.dz * v.len / 2 * a * 0.9 + v.dx * v.w / 2 * b * 0.8]);
      const apart = (A, B, v) => [[v.dx, v.dz], [-v.dz, v.dx]].some(([x, z]) => { const a = A.map(c => c[0] * x + c[1] * z), b = B.map(c => c[0] * x + c[1] * z); return Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a); });
      for (let i = 0; i < 1500; i++) { __papercraft.step(0.2, 30);
        for (const v of F) { const o = was.get(v); if (o && o.way === v.way && v.s >= o.s) { run.set(v, run.get(v) + v.s - o.s); for (const q of v.way.stops) { const f = v.len / 2; if (o.s + f < q.s && v.s + f >= q.s + 0.05 && G.traffic.state(q.axis) === 'r' && o.st === 'r') red.push([v.name, i]); } v.st0 = 0; } was.set(v, { way: v.way, s: v.s, st: 'r' }); for (const q of v.way.stops) if (G.traffic.state(q.axis) !== 'r') was.get(v).st = 'n'; }
        const live = F.filter(v => !v.gone && v.k > 0.9).map(v => [v, corners(v)]); for (let a = 0; a < live.length; a++) for (let c = a + 1; c < live.length; c++) { const [v, A] = live[a], [w, B] = live[c]; if (!apart(A, B, v) && !apart(A, B, w)) { const k = v.name + ' / ' + w.name; crash[k] = (crash[k] || 0) + 1; } }
        for (const l of lost()) astray[l[0]] = (astray[l[0]] || 0) + 1;
        if (i % 300 === 299) { for (const v of F) if (run.get(v) < 15) slow.push([v.name, i / 5 | 0, run.get(v) | 0]); for (const v of F) run.set(v, 0); } }
      return { red, crash, astray, slow }; }''')
    print(T)
    assert not T['red'] and not T['slow'] and not T['astray'], T
    assert sum(T['crash'].values()) < 60, T['crash']     # a brush in passing at most: 60 looks of 1500
    assert len(out()) >= 20, out()
    assert pg.evaluate('__game.drawn.cards') > 900 and pg.evaluate('__game.drawn.scale') == 1      # the town is drawn in one go

    # look around, as in the village
    want = lambda k: pg.evaluate(f'__game.cam.want.{k}')
    x0 = want('x'); pg.mouse.move(250, 300); pg.mouse.down(); pg.mouse.move(850, 310, steps=8); pg.mouse.up(); assert want('x') < x0 - 10 and want('yaw') == 0, (want('x'), want('yaw'))   # a drag flies over the town
    pg.mouse.move(250, 300); pg.mouse.down(button='right'); pg.mouse.move(850, 310, steps=8); pg.mouse.up(button='right'); assert want('yaw') < -180, want('yaw')   # the right button turns it
    pg.click('#left'); assert want('yaw') % 90 == 0; pg.mouse.move(480, 300); pg.mouse.wheel(0, -400); assert want('dist') < 100
    pg.click('#follow'); assert pg.evaluate('!!__game.cam.following'); pg.click('#wide'); assert want('dist') > 115 and not pg.evaluate('!!__game.cam.following')
    pg.click('#home'); assert want('dist') == 112 and want('yaw') % 360 == 0
    # rain, the rainbow after it, and night
    c = pg.locator('#rain .toy').bounding_box(); x, y = c['x'] + c['width'] / 2, c['y'] + 30
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x, y + 160, steps=6); pg.mouse.up(); assert pg.evaluate('__game.env.rainT') > 0.9
    day = len(out()); run(50); wet = len(out()); assert wet < day, ('nobody minds the rain', day, wet)
    pg.evaluate('__game.env.rainT = 0'); run(14); assert pg.evaluate('__game.V.rainbow.p') > 0.9, 'no rainbow'
    run(40); pg.evaluate('__game.env.hour = 23.5'); run(50); assert 3 <= len(out()) < 10, ('out in the small hours', out())
    pg.evaluate('__game.env.hour = 8'); run(40); assert len(out()) >= 20, out()
    # touch one of everything, fold, unfold
    pg.evaluate('''() => { const G = __game; for (const a of G.actors) if (!a.hidden) G.touch({ actor: a }); for (const v of G.traffic.fleet) G.touch({ car: v });
      for (const q of Object.values(G.V.places)) G.touch({ place: q, at: q.mid }); G.touch({ signal: G.V.signals[0], at: [0, 5, 0] }); G.touch({ tree: G.V.trees[0], at: [0, 5, 0] }); G.touch({ water: [0, -3] }); G.touch({ bridge: [12, -8] }); G.touch({ ground: [0, 5] }); }''')
    run(6); pg.click('#fold'); run(12); assert pg.evaluate('Math.max(...__game.H.hinges.map(h => h.p))') < 0.2, 'did not fold'
    pg.click('#fold'); run(16); assert pg.evaluate('__game.V.towers.every(t => t.h.manual || t.h.p > 0.9)'), 'did not stand up'; run(20); assert not lost(), lost()
    # a meteor on the square: things fall, people are thrown or run, cars brake; then the picture mends and the town goes on
    pg.click('#doom'); run(0.3); i = pg.evaluate("__game.doom.spots.findIndex(s => s.key === 'square')"); pg.locator('#rocks .pin').nth(i).click(); run(4)
    hurt = pg.evaluate("[__game.H.hinges.filter(h => h.broken).length, __game.actors.filter(a => a.blow || a.panic > 0).length, __game.env.alarm > 0]"); assert hurt[0] >= 5 and hurt[1] >= 5 and hurt[2], hurt
    pg.click('#mend'); run(8); assert pg.evaluate("!__game.H.hinges.some(h => h.broken) && !__game.traffic.fleet.some(v => v.wreck) && !__game.doom.damage && __game.V.towers.every(t => t.h.manual || t.h.p > 0.9)"), 'did not mend'
    pg.click('#doom'); run(30); assert not lost(), lost()

    # the story: each view, the arrow keys, then Bờm is sent to wherever the mark is
    Q = lambda s: pg.evaluate(f'__game.quest.{s}')
    pg.click('#play'); pg.click('#next'); pg.click('#next'); run(3); assert Q('at') == 0
    for key, view in (('1', 'high'), ('2', None), ('3', 'eyes')):
        pg.keyboard.press(key); run(2); assert [v for v in ('high', 'eyes') if pg.evaluate(f'__game.cam.{v}')] == [v for v in (view,) if v]
    pg.keyboard.press('2'); run(2); at = lambda: pg.evaluate('[__game.quest.hero.pos.x, __game.quest.hero.pos.z]'); a = at(); pg.keyboard.down('ArrowUp'); run(0.5); pg.keyboard.up('ArrowUp'); assert at() != a
    wrong = []
    for _ in range(500):
        if Q('at') >= 6: break
        if Q('talking'): pg.click('#next')
        elif pg.is_visible('#act'): [pg.keyboard.press('Space') for _ in range(3)]
        else: pg.evaluate('(([x, y, z]) => __game.quest.command({ ground: [x, z] }))(__game.quest.target)'); run(1)
        wrong += [w for w in lost() if w[0] == 'Bờm']
    assert Q('at') == 6 and not wrong, (Q('at'), at(), Q('target'), wrong)
    pg.wait_for_timeout(2500); run(8); pg.wait_for_timeout(6000); run(8)
    crowd = pg.evaluate("__game.actors.filter(a => a.kind === 'person' && !a.hidden && a.pos.z > 1.8 && a.pos.z < 6.4 && Math.abs(a.pos.x) < 15).length"); assert crowd >= 20, crowd
    pg.wait_for_selector('#talk:visible', timeout=20000); pg.click('#next'); pg.click('#next'); assert not Q('on')
    pg.wait_for_timeout(7000); run(60); assert not lost(), lost()
    pg.click('#play'); pg.click('#next'); pg.click('#next'); pg.click('#quit'); run(5); assert not Q('on')      # left half way
    # and home again, and back
    pg.click('#travel'); pg.wait_for_url('**/index.html', timeout=15000); pg.wait_for_function('window.__game', timeout=90000); assert pg.evaluate('!__game.traffic')
    pg.click('#travel'); pg.wait_for_url('**/city.html', timeout=15000); pg.wait_for_function('window.__game', timeout=90000); assert pg.evaluate('!!__game.traffic')
    b.close()
assert not errors, errors
print('OK')
