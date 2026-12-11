"""Self-check: opens the game in headless Chrome, runs a day of weather through it, and looks for villagers in the water,
out of the picture, or left standing in the rain.   python3 -m http.server 8741 &   python3 check.py [url]"""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8741/'
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'])
    pg = b.new_page(viewport={'width': 960, 'height': 540})
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL + '?hour=9')
    pg.wait_for_function('window.__game', timeout=90000)
    run = lambda s: pg.evaluate(f'window.__papercraft.step({s}, 30)')
    out = lambda: pg.evaluate('''() => { const G = __game; return G.actors.filter(a => a.inside && !a.hidden).map(a => a.name); }''')
    lost = lambda: pg.evaluate('''() => { const G = __game; return G.actors.filter(a => !a.boat && !a.river && !a.swim && !a.hidden && (G.V.onWater(a.pos.x, a.pos.z) || Math.abs(a.pos.x) > 53 || a.pos.z > 41 || a.pos.z < -42)).map(a => [a.name, a.pos.x, a.pos.z]); }''')
    run(60); assert not lost(), lost(); assert len(out()) >= 12, out()
    # look around: a drag turns the village (and is not taken for a touch), the wheel comes closer, a villager can be followed
    want = lambda k: pg.evaluate(f'__game.cam.want.{k}')
    pg.mouse.move(250, 300); pg.mouse.down(); pg.mouse.move(850, 310, steps=8); pg.mouse.up(); assert want('yaw') < -180, want('yaw')
    pg.click('#left'); assert want('yaw') % 90 == 0, want('yaw'); pg.mouse.move(480, 300); pg.mouse.wheel(0, -400); assert want('dist') < 60
    pg.click('#follow'); assert pg.evaluate('!!__game.cam.following'); pg.click('#wide'); assert want('dist') > 100 and not pg.evaluate('!!__game.cam.following')
    pg.click('#home'); assert want('dist') == 70 and want('yaw') % 360 == 0
    side = set()
    for _ in range(14): run(6); side.add(pg.evaluate("__game.actors.find(a => a.name === 'Bà đi chợ').pos.z > 10"))
    assert side == {True, False}, 'nobody crossed the bridge'
    # a real drag on the cloud brings the rain, and it sends the people in
    c = pg.locator('#rain .toy').bounding_box(); x, y = c['x'] + c['width'] / 2, c['y'] + 30
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x, y + 160, steps=6); pg.mouse.up()
    assert pg.evaluate('__game.env.rainT') > 0.9
    run(45); assert not out(), ('still out in the rain', out()); assert not lost(), lost()
    pg.evaluate('__game.env.rainT = 0'); run(14); assert pg.evaluate('__game.V.rainbow.p') > 0.9, 'no rainbow'
    run(40); assert len(out()) >= 10, ('did not come out again', out())
    # keyboard: the sun; night sends everyone home
    pg.focus('#sun'); [pg.keyboard.press('ArrowRight') for _ in range(26)]
    assert pg.evaluate('__game.env.night') == 0 or pg.evaluate('__game.env.hour') > 21; run(45)
    assert not out(), ('out at night', out())
    pg.evaluate('__game.env.hour = 8'); run(30)
    # touch one of everything
    kinds = pg.evaluate('''() => { const G = __game, seen = new Set(); for (const a of G.actors) { if (a.hidden || seen.has(a.kind)) continue; seen.add(a.kind); G.touch({ actor: a }); }
      G.touch({ tree: G.V.trees[0], at: [0, 5, -10] }); G.touch({ house: 'dinh', at: [0, 5, -10] }); G.touch({ house: 'A', at: [0, 5, -10] }); G.touch({ water: [0, 4] }); G.touch({ ground: [0, 0] }); return [...seen]; }''')
    run(5); assert len(kinds) >= 9, kinds
    pg.click('#fold'); run(12); assert pg.evaluate('Math.max(...__game.actors.map(a => a.h.p))') < 0.2, 'did not fold'
    pg.click('#fold'); run(16); run(300); assert not lost(), lost()
    # the story, from the first word to the festival: each view, the arrow keys, then Bờm is sent to wherever the mark is
    Q = lambda s: pg.evaluate(f'__game.quest.{s}')
    pos = lambda: pg.evaluate('[__game.quest.hero.pos.x, __game.quest.hero.pos.z]')
    pg.click('#play'); pg.click('#next'); pg.click('#next'); run(3); assert Q('at') == 0
    for key, view in (('1', 'high'), ('2', None), ('3', 'eyes')):
        pg.keyboard.press(key); run(2); assert [v for v in ('high', 'eyes') if pg.evaluate(f'__game.cam.{v}')] == [v for v in (view,) if v]
    pg.keyboard.press('2'); run(2); a = pos(); pg.keyboard.down('ArrowUp'); run(1); pg.keyboard.up('ArrowUp'); assert pos()[1] < a[1] - 3, (a, pos())
    far_bank, wet = False, []
    for _ in range(400):
        if Q('at') >= 6: break
        if Q('talking'): pg.click('#next')
        elif pg.is_visible('#act'): [pg.keyboard.press('Space') for _ in range(3)]
        else: pg.evaluate('(([x, y, z]) => __game.quest.command({ ground: [x, z] }))(__game.quest.target)'); run(1)
        x, z = pos(); far_bank |= z > 10; wet += pg.evaluate('__game.V.onWater(__game.quest.hero.pos.x, __game.quest.hero.pos.z)') and [(x, z)] or []
    assert Q('at') == 6 and far_bank and not wet, (Q('at'), pos(), wet)
    pg.wait_for_timeout(2500); run(8); pg.wait_for_timeout(2500); run(8)
    crowd = pg.evaluate("__game.actors.filter(a => a.kind === 'person' && !a.hidden && Math.hypot(a.pos.x + 4, a.pos.z + 13.4) < 9).length"); assert crowd >= 10, crowd
    pg.wait_for_selector('#talk:visible', timeout=20000); pg.click('#next'); pg.click('#next'); assert not Q('on')
    pg.wait_for_timeout(4500); run(60); assert not lost(), lost()
    # left half way: everything goes back to how it was
    pg.click('#play'); pg.click('#next'); pg.click('#next'); pg.click('#quit'); run(5)
    assert not Q('on') and not pg.evaluate('__game.H.hinges.some(h => h.manual && !__game.actors.some(a => a.h === h) && h !== __game.V.rainbow)')
    b.close()
assert not errors, errors
print('OK')
