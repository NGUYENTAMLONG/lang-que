"""Self-check: opens the game in headless Chrome, runs a day of weather through it, and looks for villagers in the water,
out of the picture, or left standing in the rain.   python3 -m http.server 8741 &   python3 check.py [url]"""
import math, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8741/'
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'])
    pg = b.new_page(viewport={'width': 960, 'height': 540})
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL + '?hour=9&tet=0')
    pg.wait_for_function('window.__game', timeout=90000)
    run = lambda s: pg.evaluate(f'window.__papercraft.step({s}, 30)')
    out = lambda: pg.evaluate('''() => { const G = __game; return G.actors.filter(a => a.inside && !a.hidden).map(a => a.name); }''')
    lost = lambda: pg.evaluate('''() => { const G = __game; return G.actors.filter(a => !a.boat && !a.river && !a.swim && !a.hidden && (G.V.onWater(a.pos.x, a.pos.z) || Math.abs(a.pos.x - 26) > 127 || a.pos.z > 44 || a.pos.z < -66)).map(a => [a.name, a.pos.x, a.pos.z]); }''')
    run(60); assert not lost(), lost(); assert len(out()) >= 12, out()
    assert pg.evaluate('__game.V.shoots.some(s => s.t > 0)'), 'nobody dug a shoot'
    # look around: a drag flies over the village, so do the arrow keys, the right button turns it, the wheel comes closer, a villager can be followed
    want = lambda k: pg.evaluate(f'__game.cam.want.{k}')
    x0 = want('x'); pg.mouse.move(250, 300); pg.mouse.down(); pg.mouse.move(850, 310, steps=8); pg.mouse.up(); assert want('x') < x0 - 20 and want('yaw') == 0, (want('x'), want('yaw'))
    x0 = want('x'); pg.keyboard.down('ArrowRight'); run(2); pg.keyboard.up('ArrowRight'); assert want('x') > x0 + 30, want('x')
    x0 = want('x'); run(1); assert want('x') == x0, 'flew on by itself'; pg.keyboard.down('ArrowRight'); run(12); pg.keyboard.up('ArrowRight'); assert 120 < want('x') < 173, want('x')
    pg.mouse.move(250, 300); pg.mouse.down(button='right'); pg.mouse.move(850, 310, steps=8); pg.mouse.up(button='right'); assert want('yaw') < -180, want('yaw')
    pg.click('#left'); assert want('yaw') % 90 == 0, want('yaw'); pg.mouse.move(480, 300); pg.mouse.wheel(0, -400); assert want('dist') < 60
    pg.click('#follow'); assert pg.evaluate('!!__game.cam.following'); pg.click('#wide'); assert want('dist') > 100 and (run(3) or pg.evaluate('__game.H.camera.position.y') > 100) and not pg.evaluate('!!__game.cam.following')
    pg.click('#home'); assert want('dist') == 70 and want('yaw') % 360 == 0
    side = set()
    for _ in range(14): run(6); side.add(pg.evaluate("__game.actors.find(a => a.name === 'Bà đi chợ').pos.z > 10"))
    assert side == {True, False}, 'nobody crossed the bridge'
    # a real drag on the cloud brings the rain, and it sends the people in
    c = pg.locator('#rain .toy').bounding_box(); x, y = c['x'] + c['width'] / 2, c['y'] + 30
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x, y + 160, steps=6); pg.mouse.up()
    assert pg.evaluate('__game.env.rainT') > 0.9
    run(45); assert not out(), ('still out in the rain', out()); assert not lost(), lost()
    grove = lambda: pg.evaluate("__game.actors.filter(a => a.dig).map(a => [a.pos.x, a.pos.z, a.hidden])")
    assert len(grove()) == 3 and all(hid and abs(x + 63) < 4 for x, z, hid in grove()), ('the shoot pickers are out in the rain', grove())
    # the herd and the children of the dike wait in the lodging house and its stall, nobody in the great pagoda; they go out again when it clears
    herd = lambda: pg.evaluate("__game.actors.filter(a => [__game.V.doors.tro, __game.V.doors.chuongtrau].includes(a.home)).map(a => [a.pos.z, a.pos.y, a.hidden, !!a.guest])")
    assert len(herd()) == 12 and not pg.evaluate("__game.actors.some(a => a.home === __game.V.doors.chualon)"); pg.evaluate("__game.rooms.enter('tro')"); run(4); assert all(g and not hid and z > 500 for z, y, hid, g in herd()), herd()
    pg.click('#leave'); run(1); assert all(hid and z < 0 and not g for z, y, hid, g in herd()), herd()
    # the fighting monks eat and rest in their quarters, the rich man's people in their own houses, and the rice is taken in
    folk = lambda k: pg.evaluate("k => __game.actors.filter(a => a.home === __game.V.doors[k]).map(a => [a.pos.x, a.pos.z, a.hidden, a.pose || ''])", k)
    for k, n in (('nhavo', 14), ('nguoinha', 7), ('phuong', 3)):
        assert len(folk(k)) >= n and all(hid for x, z, hid, pose in folk(k)), (k, folk(k))
        pg.evaluate(f"__game.rooms.enter('{k}')"); run(2); g = folk(k); assert not any(hid for x, z, hid, pose in g) and sum(p in ('an', 'ngu', 'tra') for *_, p in g) >= n - 1, (k, g)
        assert len(set((round(x), round(z)) for x, z, *_ in g)) == len(g), (k, g); pg.click('#leave'); run(1)
    assert not pg.evaluate('__game.V.grain.visible'), 'the rice was left in the rain'
    # the school runs into its classrooms, each to its own place in the room; the fishing boats are tied up at the bank, empty
    school = lambda: pg.evaluate("__game.actors.filter(a => a.bed && !a.dig).map(a => [a.pos.x, a.pos.z, a.hidden, !!a.guest])")
    assert len(school()) == 10 and all(hid and x < -24 for x, z, hid, g in school()), school()
    pg.evaluate("__game.rooms.enter('L0')"); run(2); g = [(x, z) for x, z, hid, gg in school() if gg]
    assert len(g) >= 3 and len(set((round(x), round(z)) for x, z in g)) == len(g), g
    pg.click('#leave'); run(1)
    assert pg.evaluate("__game.actors.filter(a => a.boat?.fish).every(a => !a.fisher.node.visible)"), 'fishermen out in the rain'
    pg.evaluate('__game.env.rainT = 0'); run(14); assert pg.evaluate('__game.V.rainbow.p') > 0.9, 'no rainbow'
    run(40); assert len(out()) >= 10, ('did not come out again', out())
    assert sum(not hid and y > 3 for z, y, hid, g in herd()) == 10, ('not back up on the dike', herd())
    assert pg.evaluate('__game.V.grain.visible') and not any(hid or p for x, z, hid, p in folk('nhavo')), ('not back at practice', folk('nhavo'))
    # keyboard: the sun; night sends everyone home
    pg.focus('#sun'); [pg.keyboard.press('ArrowRight') for _ in range(26)]
    assert pg.evaluate('__game.env.night') == 0 or pg.evaluate('__game.env.hour') > 21; run(45)
    assert set(out()) <= {'Chàng trai', 'Cô gái'}, ('out at night', out())   # the sweethearts watch the stars till half past ten
    h0 = pg.evaluate('__game.env.hour'); pg.evaluate('__game.env.hour = 23'); run(30); assert not out(), ('out late at night', out()); pg.evaluate(f'__game.env.hour = {h0}')
    assert all(hid and abs(x + 38) < 2 and z > -16 for x, z, hid, g in school()), ('the school did not go home', school())
    pg.evaluate('__game.env.hour = 8'); run(30)
    # touch one of everything
    kinds = pg.evaluate('''() => { const G = __game, seen = new Set(); for (const a of G.actors) { if (a.hidden || seen.has(a.kind)) continue; seen.add(a.kind); G.touch({ actor: a }); }
      G.touch({ tree: G.V.trees[0], at: [0, 5, -10] }); G.touch({ house: 'dinh', at: [0, 5, -10] }); G.touch({ house: 'A', at: [0, 5, -10] }); G.touch({ water: [0, 4] }); G.touch({ ground: [0, 0] }); return [...seen]; }''')
    run(5); assert len(kinds) >= 9, kinds
    # into every house and out again
    for k in pg.evaluate("Object.keys(__game.V.houses).filter(k => __game.rooms.has(k))"):
        pg.evaluate(f"__game.touch({{ house: '{k}', at: [0, 5, -10] }})"); pg.click('#enter'); run(1); assert pg.evaluate('__game.rooms.on') == k
        bad = pg.evaluate("(() => { const G = __game, r = [...G.rooms.things]; return r.length < 2 ? 'bare' : !G.rooms.free(0, 600 + 2) && !G.rooms.free(0, 600 + 4) && !G.rooms.free(0, 600 + 6) ? 'blocked' : ''; })()"); assert not bad, (k, bad)
        pg.click('#leave') if k != 'A' else pg.keyboard.press('Escape'); run(0.5); assert not pg.evaluate('__game.rooms.on')
    assert len(pg.evaluate("Object.keys(__game.V.houses).filter(k => __game.rooms.has(k))")) == 23
    pg.click('#fold'); run(12); assert pg.evaluate('Math.max(...__game.actors.map(a => a.h.p))') < 0.2, 'did not fold'
    pg.click('#fold'); run(16); run(300); assert not lost(), lost()
    # the story, from the first word to the festival: each view, the arrow keys, then Bờm is sent to wherever the mark is
    Q = lambda s: pg.evaluate(f'__game.quest.{s}')
    pos = lambda: pg.evaluate('[__game.quest.hero.pos.x, __game.quest.hero.pos.z]')
    (pg.click('#games summary'), pg.click('#play')); pg.click('#next'); pg.click('#next'); run(3); assert Q('at') == 0
    for key, view in (('1', 'high'), ('2', None), ('3', 'eyes')):
        pg.keyboard.press(key); run(2); assert [v for v in ('high', 'eyes') if pg.evaluate(f'__game.cam.{v}')] == [v for v in (view,) if v]
    pg.keyboard.press('2'); run(2); a = pos(); pg.keyboard.down('ArrowUp'); run(1); pg.keyboard.up('ArrowUp'); assert pos()[1] < a[1] - 3, (a, pos())
    # Bờm goes home: in by the door, about the room, out by the same door; the dike is walked up, not through
    pg.evaluate("__game.rooms.offer('C')"); pg.click('#enter'); run(0.5); assert pos()[1] > 500
    pg.keyboard.down('ArrowUp'); run(3); pg.keyboard.up('ArrowUp'); assert pg.evaluate('__game.rooms.free(...' + str(pos()) + ')'), pos()
    pg.click('#leave'); run(0.5); assert abs(pos()[0] + 21.8) < 2 and pos()[1] < 10, pos()
    pg.evaluate('__game.quest.command({ ground: [80, -11] })'); run(40); assert pg.evaluate('__game.quest.hero.pos.y') > 3.5, pos()
    # over the river without the bridge: Bờm swims, and comes out dry; twice as fast at the quickest pace; ông Ba Bị has to walk round
    pg.evaluate('__game.quest.moved(-30, -1)'); run(0.5);   # on the bank, without passing Cụ đồ on the way (he would stop Bờm to talk)
    pg.evaluate('__game.quest.command({ ground: [-30, 13] })'); swam = 0
    for _ in range(40): run(0.2); swam += bool(pg.evaluate('__game.quest.hero.afloat && __game.quest.hero.deep > 0.8'))
    assert swam > 4 and pos()[1] > 11 and not pg.evaluate('__game.quest.hero.afloat || __game.quest.hero.deep'), (swam, pos())
    def dash(): pg.evaluate('__game.quest.moved(-5, 0.4); __game.quest.command({ ground: [-20, 0.4] })'); run(1); return -5 - pos()[0]
    pg.evaluate('__game.quest.moved(-5, 0.4)'); a = pos(); pg.keyboard.down('Space'); run(0.2); assert pg.evaluate('__game.quest.hero.jump') > 0.3 and pos() == a, 'no jump'; run(1); pg.keyboard.up('Space')
    def run_left(space):
        pg.evaluate('__game.quest.moved(-5, 0.4); __game.cam.want.yaw = 90'); run(1); [pg.keyboard.down(k) for k in space + ['ArrowUp']]; run(1); [pg.keyboard.up(k) for k in space + ['ArrowUp']]; return math.dist(pos(), [-5, 0.4])
    walked, hopped = run_left([]), run_left(['Space']); assert 1.4 < hopped / walked < 1.7, (walked, hopped); run(1)   # landed
    slow = dash(); pg.click('#pace'); pg.click('#pace'); fast = dash(); assert 4.5 < slow < 6 and 1.8 < fast / slow < 2.2, (slow, fast); pg.click('#pace'); pg.click('#pace'); assert pg.text_content('#pace') == 'Tốc độ: Thường'
    assert pg.evaluate("""[true, false].map((swim) => { let a = [-40, -3], n = 0; for (const b of __game.quest.route(-40, 14, { x: -40, z: -3 }, swim)) { for (let u = 0; u < 1; u += 0.01) n += __game.V.onWater(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, -0.5); a = b; } return n > 0; })""") == [True, False]
    far_bank, wet = False, []
    for _ in range(400):
        if Q('at') >= 6: break
        if Q('talking'): pg.click('#next')
        elif pg.is_visible('#act'): [pg.keyboard.press('Space') for _ in range(3)]
        else: pg.evaluate('(([x, y, z]) => __game.quest.command({ ground: [x, z] }))(__game.quest.target)'); run(1)
        x, z = pos(); far_bank |= z > 10; wet += pg.evaluate('!__game.quest.hero.afloat && __game.V.onWater(__game.quest.hero.pos.x, __game.quest.hero.pos.z, -0.8)') and [(x, z)] or []
    assert Q('at') == 6 and far_bank and not wet, (Q('at'), pos(), wet)
    pg.wait_for_timeout(2500); run(8); pg.wait_for_timeout(2500); run(8)
    crowd = pg.evaluate("__game.actors.filter(a => a.kind === 'person' && !a.hidden && Math.hypot(a.pos.x + 4, a.pos.z + 13.4) < 9).length"); assert crowd >= 10, crowd
    pg.wait_for_selector('#talk:visible', timeout=20000); pg.click('#next'); pg.click('#next'); assert not Q('on')
    pg.wait_for_timeout(4500); run(60); assert not lost(), lost()
    # left half way: everything goes back to how it was
    (pg.click('#games summary'), pg.click('#play')); pg.click('#next'); pg.click('#next'); pg.click('#quit'); run(5)
    assert not Q('on') and not pg.evaluate('__game.H.hinges.some(h => h.manual && !__game.actors.some(a => a.h === h) && h !== __game.V.rainbow && !__game.V.shoots.some(s => s.h === h))')
    # the night game: seen by ông Ba Bị, run down, game over; then into the pagoda, and out alive at dawn
    (pg.click('#games summary'), pg.click('#hunt')); [pg.click('#next') for _ in range(3)]
    pg.evaluate("(() => { const G = __game, a = G.actors.find(a => a.name === 'Ông Ba Bị'), h = G.quest.hero; [a.pos.x, a.pos.z, h.pos.x, h.pos.z] = [-14, 0.3, -8, 0.4]; a.head = [1, 0]; })()")
    run(4); pg.wait_for_timeout(1600); run(0.5); pg.click('#next'); assert pg.text_content('#who') == 'GAME OVER', pg.text_content('#who')
    pg.click('#again'); [pg.click('#next') for _ in range(3)]; pg.click('#seek')   # he only strolls: the way to the pagoda is walked the same every time
    pg.evaluate("(() => { const G = __game, a = G.actors.find(a => a.name === 'Ông Ba Bị'); a.pos.x = -40; a.pos.z = 20; G.quest.command({ house: 'chua', at: [45, 3, -2] }); })()")
    for _ in range(40):
        run(1); pg.wait_for_timeout(300)
        if Q('talking'): break
    assert pg.text_content('#who') == 'Chú Cuội' and pg.evaluate('__game.env.hour') < 7, (pg.text_content('#who'), pg.evaluate('__game.env.hour'))
    [pg.click('#next') for _ in range(2)]; pg.click('#next'); run(2); assert not Q('on') and pg.evaluate("__game.actors.filter(a => a.story).every(a => a.hidden)")
    b.close()
assert not errors, errors
print('OK')
