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
      window.lost = () => __game.actors.filter(a => a.kind === 'person' && !a.swan && !a.hidden && !a.up && a.h.p > 0.5 && ((onWater(a.pos.x, a.pos.z) && !deckY(a.pos.x, a.pos.z)) || !inWorld(a.pos.x, a.pos.z, 1.05) || (onRoad(a.pos.x, a.pos.z, -0.3) && !zebraAt(a.pos.x, a.pos.z, 0.8)))).map(a => [a.name, a.pos.x, a.pos.z]); }''')
    lost = lambda: pg.evaluate('lost()')

    # traffic: five minutes, looked at five times a second
    T = pg.evaluate('''() => { const G = __game, F = G.traffic.fleet, red = [], crash = {}, astray = {}, run = new Map(F.map(v => [v, 0])), was = new Map(), slow = [];
      const corners = (v) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [v.pos.x + v.dx * v.len / 2 * a * 0.9 - v.dz * v.w / 2 * b * 0.8, v.pos.z + v.dz * v.len / 2 * a * 0.9 + v.dx * v.w / 2 * b * 0.8]);
      const apart = (A, B, v) => [[v.dx, v.dz], [-v.dz, v.dx]].some(([x, z]) => { const a = A.map(c => c[0] * x + c[1] * z), b = B.map(c => c[0] * x + c[1] * z); return Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a); });
      for (let i = 0; i < 1500; i++) { __papercraft.step(0.2, 30);
        for (const v of F) { const o = was.get(v); if (o && o.way === v.way && v.s >= o.s) { run.set(v, run.get(v) + v.s - o.s); for (const q of v.way.stops) { const f = v.len / 2; if (o.s + f < q.s && v.s + f >= q.s + 0.05 && G.traffic.state(q.axis) === 'r' && o.st === 'r') red.push([v.name, i]); } v.st0 = 0; } was.set(v, { way: v.way, s: v.s, st: 'r' }); for (const q of v.way.stops) if (G.traffic.state(q.axis) !== 'r') was.get(v).st = 'n'; }
        const live = F.filter(v => !v.gone && v.k > 0.9).map(v => [v, corners(v)]); for (let a = 0; a < live.length; a++) for (let c = a + 1; c < live.length; c++) { const [v, A] = live[a], [w, B] = live[c]; if (!apart(A, B, v) && !apart(A, B, w)) { const k = v.name + ' / ' + w.name; crash[k] = (crash[k] || 0) + 1; } }
        for (const l of lost()) astray[l[0]] = (astray[l[0]] || 0) + 1;
        if (i % 300 === 299) { for (const v of F) if (run.get(v) < 15 && !v.reserve && !v.night) slow.push([v.name, i / 5 | 0, run.get(v) | 0]); for (const v of F) run.set(v, 0); } }
      return { red, crash, astray, slow }; }''')
    print(T)
    assert not T['red'] and not T['slow'] and not T['astray'], T
    assert sum(T['crash'].values()) < 60, T['crash']     # a brush in passing at most: 60 looks of 1500
    assert len(out()) >= 20, out()
    assert pg.evaluate('__game.drawn.cards') > 900 and pg.evaluate('__game.drawn.scale') == 1      # the town is drawn in one go

    # look around: a drag turns and tilts the town, the right button flies over it
    want = lambda k: pg.evaluate(f'__game.cam.want.{k}')
    x0 = want('x'); pg.mouse.move(250, 300); pg.mouse.down(); pg.mouse.move(850, 380, steps=8); pg.mouse.up(); assert want('yaw') < -180 and want('pitch') > 31 and want('x') == x0, (want('yaw'), want('pitch'), want('x'))
    pg.mouse.move(250, 300); pg.mouse.down(button='right'); pg.mouse.move(850, 310, steps=8); pg.mouse.up(button='right'); assert abs(want('x') - x0) > 10, want('x')
    pg.click('#left'); assert want('yaw') % 90 == 0; pg.mouse.move(480, 300); pg.mouse.wheel(0, -400); assert want('dist') < 100
    pg.click('#follow'); assert pg.evaluate('!!__game.cam.following'); pg.click('#wide'); assert want('dist') > 115 and not pg.evaluate('!!__game.cam.following')
    pg.click('#home'); assert want('dist') == 112 and want('yaw') % 360 == 0
    # rain, the rainbow after it, and night
    c = pg.locator('#rain .toy').bounding_box(); x, y = c['x'] + c['width'] / 2, c['y'] + 30
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x, y + 160, steps=6); pg.mouse.up(); assert pg.evaluate('__game.env.rainT') > 0.9
    day = len(out()); run(50); wet = len(out()); assert wet < day, ('nobody minds the rain', day, wet)
    pg.evaluate('__game.env.rainT = 0'); run(14); assert pg.evaluate('__game.V.rainbow.p') > 0.9, 'no rainbow'
    # evening: the opera fills, the kids go home, the garbage truck comes out
    pg.evaluate('__game.env.hour = 19.6'); run(40); eve = pg.evaluate("[__game.actors.filter(a => a.name === 'Khán giả nhà hát' && !a.hidden).length, __game.V.ballers.filter(a => !a.hidden).length, !__game.traffic.crew.trash.gone]")
    assert eve[0] >= 3 and eve[1] == 0 and eve[2], ('the evening keeps no hours', eve)
    pg.evaluate('__game.env.hour = 23.5'); run(50); assert 3 <= len(out()) < 10, ('out in the small hours', out())
    pg.evaluate('__game.env.hour = 8'); run(40); assert len(out()) >= 20, out()
    # the morning park and the old quarter: their people keep their hours, the flock takes off and comes back, the shuttlecock flies to and fro
    keep = lambda: pg.evaluate('__game.actors.filter(a => a.hours && !a.hidden).length')
    m = keep(); pg.evaluate('__game.env.hour = 13'); run(30); n = keep(); assert m >= 28 and 18 <= n <= 25, ('the park keeps no hours', m, n)
    xs = [(pg.evaluate('__game.V.park.shuttle.position.x'), run(0.3))[0] for _ in range(3)]; assert pg.evaluate('__game.V.park.shuttle.visible') and max(xs) - min(xs) > 0.3, ('no shuttlecock', xs)
    pg.evaluate('__game.park.shoo()'); run(2); assert pg.evaluate('__game.V.park.birds.every(b => b.userData.up > 0.5)'), 'the pigeons stayed put'
    run(16); assert pg.evaluate('__game.V.park.birds.every(b => b.userData.up === 0)'), 'the pigeons never came down'
    # the river and the pitch: the sand barge plies, the ball is passed about
    z0 = pg.evaluate("__game.actors.find(a => a.name === 'Thuyền chở cát').pos.z"); b0 = pg.evaluate('__game.V.ball.position.toArray()'); run(3)
    assert abs(pg.evaluate("__game.actors.find(a => a.name === 'Thuyền chở cát').pos.z") - z0) > 0.5, 'the barge is moored'
    assert pg.evaluate('__game.V.ball.visible') and pg.evaluate(f'__game.V.ball.position.distanceTo(new __game.V.ball.position.constructor(...{b0}))') > 0.3, 'nobody plays ball'
    pg.evaluate('__game.env.hour = 8'); run(30); assert not lost(), lost()
    # touch one of everything, fold, unfold
    pg.evaluate('''() => { const G = __game; for (const a of G.actors) if (!a.hidden) G.touch({ actor: a }); for (const v of G.traffic.fleet) G.touch({ car: v });
      for (const q of Object.values(G.V.places)) G.touch({ place: q, at: q.mid }); G.touch({ signal: G.V.signals[0], at: [0, 5, 0] }); G.touch({ tree: G.V.trees[0], at: [0, 5, 0] }); G.touch({ water: [0, -3] }); G.touch({ bridge: [12, -8] }); G.touch({ ground: [0, 5] }); }''')
    run(6); pg.click('#fold'); run(12); assert pg.evaluate('Math.max(...__game.H.hinges.map(h => h.p))') < 0.2, 'did not fold'
    pg.click('#fold'); run(16); assert pg.evaluate('__game.V.towers.every(t => t.h.manual || t.h.p > 0.9)'), 'did not stand up'; run(20); assert not lost(), lost()
    # a meteor on the square: things fall, people are thrown or run, cars brake; then the picture mends and the town goes on
    pg.click('#doom'); run(0.3); i = pg.evaluate("__game.doom.spots.findIndex(s => s.key === 'square')"); pg.locator('#rocks .pin').nth(i).click(); run(4)
    hurt = pg.evaluate("[__game.H.hinges.filter(h => h.broken).length, __game.actors.filter(a => a.blow || a.panic > 0).length, __game.env.alarm > 0]"); assert hurt[0] >= 5 and hurt[1] >= 5 and hurt[2], hurt
    # the fire engine comes to the fire and puts it out, the ambulance comes for the hurt
    fire = lambda: pg.evaluate('__game.doom.kit.emitters.reduce((s, e) => s + (e.fire || 0), 0)')
    f0 = fire(); run(22); c = pg.evaluate('[!!__game.traffic.crew.fire.duty, !!__game.traffic.crew.aid.duty]'); f1 = fire();   # fires never die down by themselves
    assert c[0] and c[1] and f1 < f0, ('no rescue', c, f0, f1)
    pg.click('#mend'); run(8); assert pg.evaluate("!__game.H.hinges.some(h => h.broken) && !__game.traffic.fleet.some(v => v.wreck) && !__game.doom.damage && __game.V.towers.every(t => t.h.manual || t.h.p > 0.9)"), 'did not mend'
    assert pg.evaluate('!__game.traffic.crew.fire.duty && !__game.traffic.crew.aid.duty'), 'the crews stayed on duty'
    pg.click('#doom'); run(30); assert not lost(), lost()
    # a storm: the water spills out and rises, people go in, three wait on roofs and the boat brings them all; lightning; it drains and mends
    pg.click('#flood'); pg.click('#storm'); run(30)
    f = pg.evaluate("[__game.flood.depth, __game.actors.filter(a => a.indoors).length, __game.actors.filter(a => a.roof).length]"); assert f[0] > 1.5 and f[1] >= 10 and f[2] >= 1, f
    pg.evaluate("document.querySelectorAll('#rocks .pin.help').forEach(b => b.click())"); run(40); assert pg.evaluate('__game.flood.saved') == f[2], pg.evaluate('__game.flood.saved')
    pg.click('#zap'); run(1); pg.click('#drain'); run(40); assert pg.evaluate('__game.flood.depth') == 0
    run(32); assert pg.evaluate("!__game.H.hinges.some(h => h.broken) && !__game.traffic.fleet.some(v => v.wreck) && !__game.doom.damage"), 'the flood did not mend'
    pg.click('#flood'); run(30); assert not lost(), lost()
    # a tornado: it lifts people, tears things down, goes, and the town mends
    pg.click('#twist'); pg.evaluate('__game.twist.drop(2.8, 22)'); run(25)
    w = pg.evaluate('[__game.twist.lifted, __game.H.hinges.filter(h => h.broken).length]'); assert w[0] >= 1 and w[1] >= 3, w
    pg.click('#calm'); run(12); assert pg.evaluate('!__game.twist.twisters.length && !__game.twist.people.length && !__game.actors.some(a => a.twist)'), 'the tornado did not go'
    run(32); assert pg.evaluate("!__game.H.hinges.some(h => h.broken) && !__game.traffic.fleet.some(v => v.wreck) && !__game.doom.damage"), 'the tornado did not mend'
    pg.click('#twist'); run(30); assert not lost(), lost()

    # an earthquake: the frame shakes, the street cracks, things fall, people duck or run; then it stills and mends
    pg.click('#quake'); pg.evaluate('__game.quake.shake(2.8, 22, 1)'); run(4)
    k = pg.evaluate("[__game.env.quake, __game.quake.cracks.length, __game.actors.filter(a => a.duck > 0 || a.panic > 0).length, __game.H.renderer.domElement.style.transform]"); assert k[0] > 0.2 and k[1] >= 5 and k[2] >= 5 and 'translate' in k[3], k
    run(8); assert pg.evaluate('__game.H.hinges.filter(h => h.broken).length') >= 2, 'the quake felled nothing'
    pg.click('#still'); run(5); pg.click('#quakefix'); run(8); assert pg.evaluate("!__game.H.hinges.some(h => h.broken) && !__game.quake.cracks.length && !__game.doom.damage"), 'the quake did not mend'
    pg.click('#quake'); run(30); assert not lost(), lost()

    # the underpass: a car down in it, the lid opens when touched; the footbridge: someone up on it
    def soon(js, secs=60):   # true within secs of play, looked at every second
        for _ in range(secs):
            if pg.evaluate(js): return True
            run(1)
        return pg.evaluate(js)
    assert soon("__game.traffic.fleet.some(v => v.pos.y < -2)"), 'no car went down the underpass'
    pg.evaluate("__game.touch({ place: __game.V.places.ham, at: __game.V.places.ham.mid })"); run(2); assert pg.evaluate('__game.V.pit.lid.rotation.x') < -1, 'the lid did not open'
    assert soon("__game.actors.some(a => a.up && a.pos.y > 3)"), pg.evaluate("__game.actors.filter(a => /^(Anh sinh viên|Chị đi làm|Bà cụ đi chợ)$/.test(a.name)).map(a => [a.name, a.pos.x, a.pos.z, a.mode])")
    # the Bitexco tower: the helicopter lands on its pad; a meteor fells it and the helicopter leaves; it stands again when mended
    assert soon("__game.V.bitexco.state === 'rest' && __game.V.bitexco.heli.position.y > 20", 90), pg.evaluate('__game.V.bitexco.state')
    pg.evaluate('__game.cam.home()'); run(3); pg.click('#doom'); run(0.3); i = pg.evaluate("__game.doom.spots.findIndex(s => s.key === 'bitexco')"); pg.locator('#rocks .pin').nth(i).click(); run(4)
    assert pg.evaluate("__game.V.places.bitexco.h.broken && ['up', 'out'].includes(__game.V.bitexco.state)"), pg.evaluate('__game.V.bitexco.state')
    pg.click('#mend'); run(8); assert pg.evaluate("!__game.V.places.bitexco.h.broken && __game.V.places.bitexco.h.p > 0.9"), 'Bitexco did not stand up again'
    pg.click('#doom'); run(2)
    # the tower fire: high flames, people flee, both fire helicopters spray, the fire goes out
    pg.click('#blaze'); run(1); assert pg.evaluate("__game.blaze.on && __game.blaze.fires.length && __game.actors.some(a => a.panic > 0)"), 'the tower did not catch fire'
    assert soon("__game.blaze.crew.every(c => c.state === 'spray')", 20), pg.evaluate('__game.blaze.crew.map(c => c.state)')
    assert soon("!__game.blaze.on", 60), pg.evaluate('__game.blaze.fires.map(f => f.e.fire)')
    run(20); assert not lost(), lost()
    # Bờm roams free and brings disasters down from the little panel, in front of Bờm; the camera stays with Bờm
    pg.click('#roam'); run(0.5); pg.click('#next'); pg.click('#next'); run(1)
    assert pg.evaluate("__game.quest.roaming && getComputedStyle(document.getElementById('bomkit')).display !== 'none'"), 'no disaster panel'
    pg.click('#bomkit [data-dis=quake]'); pg.click('#bomkit [data-dis=twist]'); run(4)
    assert pg.evaluate("__game.quake.shocks.length && __game.twist.twisters.length && !__game.quest.hero.blow && Math.hypot(__game.cam.want.x - __game.quest.hero.pos.x, __game.cam.want.z - __game.quest.hero.pos.z) < 3"), pg.evaluate('[__game.cam.want.x, __game.cam.want.z, __game.quest.hero.pos.x, __game.quest.hero.pos.z]')
    pg.click('#quit'); pg.evaluate('__game.twist.calm(); __game.quake.still()'); run(12); pg.evaluate('__game.doom.mend()'); run(25); assert not pg.evaluate('__game.quest.on')   # no lost() here: a tornado may set someone down on the opera forecourt, which onRoad() counts as road
    # the dock folds to a rail of icons and back
    slim = lambda: pg.evaluate("[document.getElementById('quest').classList.contains('slim'), document.getElementById('doom').offsetWidth]")
    s0 = slim(); pg.click('#dockbtn'); s1 = slim(); pg.click('#dockbtn'); assert s1[0] != s0[0] and slim() == s0 and min(s0[1], s1[1]) < 60 < 120 < max(s0[1], s1[1]), (s0, s1)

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
    pg.wait_for_timeout(7000); run(60); l = lost(); assert not l, l
    pg.click('#play'); pg.click('#next'); pg.click('#next'); pg.click('#quit'); run(5); assert not Q('on')      # left half way
    # and home again, and back
    pg.click('#travel'); pg.wait_for_url(lambda u: u.split('?')[0].endswith(('/index.html', '/')), timeout=15000); pg.wait_for_function('window.__game', timeout=90000); assert pg.evaluate('!__game.traffic')
    pg.click('#travel'); pg.wait_for_url(lambda u: u.split('?')[0].endswith(('/city.html', '/city')), timeout=15000); pg.wait_for_function('window.__game', timeout=90000); assert pg.evaluate('!!__game.traffic')
    b.close()
assert not errors, errors
print('OK')
