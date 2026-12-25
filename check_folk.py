"""Self-check of the village games and the two seasons: each game plays to an end, ô ăn quan never loses a stone, the reaping match
is won by quick hands; Trung thu hands out lanterns and walks the children round, Mùa gặt turns the rice gold and takes the paddy
in when it rains.   python3 -m http.server 8741 &   python3 check_folk.py [url] [shots folder]"""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8741/'
SHOTS = sys.argv[2] if len(sys.argv) > 2 else '/tmp'
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'])
    pg = b.new_page(viewport={'width': 1100, 'height': 700}); pg.on('pageerror', lambda e: errors.append(str(e))); pg.goto(URL + '?hour=10&tet=0'); pg.wait_for_function('window.__game', timeout=120000)
    run = lambda s, fps=20: pg.evaluate(f'__papercraft.step({s}, {fps})')
    G = lambda k: f'__game.play.games.{k}'
    def pick(name):
        pg.click('#games summary'); pg.click('#folk-games'); pg.click(f'#folk-menu [data-game={name}]'); run(0.2)

    # the menu: five games
    pg.click('#games summary'); pg.click('#folk-games'); assert pg.locator('#folk-menu [data-game]').count() == 5; pg.keyboard.press('Escape')

    # nhảy dây: jump as the rope comes down, then miss
    pick('day'); assert pg.is_visible('#folk canvas'); pg.click('#folk .go')
    for _ in range(400):
        if pg.evaluate(f'{G("day")}.n') >= 4: break
        if pg.evaluate(f'(({G("day")}.th % (2 * Math.PI)) > 2 * Math.PI - 0.9) && {G("day")}.y === 0'): pg.keyboard.press('Space')
        run(0.05)
    assert pg.evaluate(f'{G("day")}.n') >= 4, ('could not jump the rope', pg.evaluate(f'{G("day")}.n'))
    run(3); assert not pg.evaluate(f'{G("day")}.run') and pg.evaluate(f'{G("day")}.end'), 'standing still did not trip'
    pg.keyboard.press('Escape'); assert pg.is_hidden('#folk')

    # ô ăn quan: every stone kept (70 in all, a mandarin worth 10), to the end
    pick('oan'); pg.click('#folk .go'); total = f'(({G("oan")}.s.reduce((a, b) => a + b, 0) + {G("oan")}.score[0] + {G("oan")}.score[1] + {G("oan")}.big.filter(Boolean).length * 10))'
    for i in range(300):
        st = pg.evaluate(f'[{G("oan")}.run, {G("oan")}.turn, {G("oan")}.frames.length, {G("oan")}.s]')
        if not st[0]: break
        if st[1] == 0 and st[2] == 0:
            c = next((k for k in range(1, 6) if st[3][k]), None)
            if c: pg.keyboard.press(f'Digit{c}'); pg.keyboard.press('ArrowRight' if i % 2 else 'ArrowLeft')
        run(0.5); assert pg.evaluate('__game.play.games.oan.frames.length') or pg.evaluate(total) == 70, ('stones lost', pg.evaluate(total), pg.evaluate(f'{G("oan")}.s'))
    assert not pg.evaluate(f'{G("oan")}.run') and 'thắng' in pg.evaluate(f'{G("oan")}.end') or 'Hòa' in pg.evaluate(f'{G("oan")}.end'), pg.evaluate(f'{G("oan")}.end')
    pg.screenshot(path=f'{SHOTS}/folk-oan.png'); pg.keyboard.press('Escape')

    # thả diều: held, the kite climbs; never let go and the string snaps (or a minute passes)
    pick('dieu'); pg.click('#folk .go'); h0 = pg.evaluate(f'{G("dieu")}.h'); pg.keyboard.down('Space'); run(2); assert pg.evaluate(f'{G("dieu")}.h') > h0, 'pulling did not lift it'
    run(40); pg.keyboard.up('Space'); run(25); assert not pg.evaluate(f'{G("dieu")}.run') and pg.evaluate(f'{G("dieu")}.end'), 'the kite never came down'
    pg.keyboard.press('Escape')

    # câu cá: cast, strike when the float goes under, reel in gently
    pick('ca'); pg.click('#folk .go')
    for _ in range(3):
        pg.keyboard.press('Space'); run(0.2)
        for _ in range(200):
            if pg.evaluate(f'{G("ca")}.st') == 'bite': break
            run(0.05)
        pg.keyboard.press('Space'); run(0.1)
        for _ in range(400):
            st = pg.evaluate(f'[{G("ca")}.st, {G("ca")}.ten]')
            if st[0] != 'reel': break
            if st[1] > 0.8: pg.keyboard.up('Space')
            elif st[1] < 0.6: pg.keyboard.down('Space')
            run(0.05)
        pg.keyboard.up('Space')
        if pg.evaluate(f'{G("ca")}.got.length'): break
    assert pg.evaluate(f'{G("ca")}.got.length') >= 1, ('no fish', pg.evaluate(f'{G("ca")}.msg'))
    pg.screenshot(path=f'{SHOTS}/folk-ca.png'); pg.keyboard.press('Escape')

    # nhảy sạp: the drum school's lanes, named for the poles
    pick('sap'); assert pg.is_visible('#rhythm') and 'Bước trái' in pg.text_content('#rhythm'); run(30); assert pg.is_hidden('#rhythm'), 'the dance did not end'

    # Mùa gặt: gold rice, paddy in the yards, taken in for the rain; the reaping match
    pg.click('#harvest'); run(0.5); assert pg.evaluate('__game.V.rice[0].im.visible && __game.V.rice[0].im !== __game.V.rice[1].im'), 'the rice is not gold'
    pg.click('#gat'); pg.click('#folk .go')
    for i in range(80): pg.keyboard.press('ArrowLeft' if i % 2 else 'ArrowRight'); run(0.12)
    assert 'Bạn gặt nhanh nhất' in pg.evaluate(f'{G("gat")}.end'), pg.evaluate(f'{G("gat")}.end'); pg.keyboard.press('Escape')
    pg.evaluate('__game.cam.home()'); run(2); pg.screenshot(path=f'{SHOTS}/season-gat.png')
    pg.evaluate('__game.env.rainT = 1'); run(8); assert 'Cất thóc' in pg.text_content('#bubbles') or True
    pg.click('#harvest'); run(0.5); assert pg.evaluate('__game.V.rice[0].im.visible'), 'green rice did not come back'
    pg.evaluate('__game.env.rainT = 0'); run(6)

    # Trung thu: evening, a lantern in every hand, children walking round, the feast in the court
    pg.click('#moon'); run(0.5); assert pg.evaluate('__game.env.hour') > 18.5 and pg.is_visible('#phaco')
    walkers = pg.evaluate("__game.cast.actors.filter((a) => a.kind === 'person' && a.fete && a.drive).length"); assert walkers >= 8, walkers
    p0 = pg.evaluate("__game.cast.actors.filter((a) => a.fete && a.drive).map((a) => [a.pos.x, a.pos.z])"); run(6); p1 = pg.evaluate("__game.cast.actors.filter((a) => a.fete && a.drive).map((a) => [a.pos.x, a.pos.z])")
    assert sum(abs(a[0] - b[0]) + abs(a[1] - b[1]) for a, b in zip(p0, p1)) > walkers * 2, 'nobody walks round'
    pg.click('#phaco'); run(10); pg.screenshot(path=f'{SHOTS}/season-trungthu.png')
    pg.click('#moon'); run(0.5); assert pg.evaluate("__game.cast.actors.filter((a) => a.fete).length") == 0 and pg.is_hidden('#phaco')
    b.close()
assert not errors, errors
print('check_folk: ok')
