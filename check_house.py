"""Self-check of the games inside the houses: the three classrooms' quizzes, the wooden fish in the pagoda, the coins at the shrine,
the Đông Hồ print kept in the notebook; and "Chơi ở đây" on a quest too.   python3 -m http.server 8741 &   python3 check_house.py [url]"""
import json, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8741/'
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'])
    pg = b.new_page(viewport={'width': 1280, 'height': 720}); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL + '?hour=9&tet=0'); pg.wait_for_function('window.__game', timeout=120000)
    run = lambda s: pg.evaluate(f'__papercraft.step({s}, 30)'); G = lambda k: f'__game.play.house.{k}'
    kept = lambda: json.loads(pg.evaluate("localStorage.getItem('lang-que')") or '{}')
    def inside(k): pg.evaluate(f"__game.rooms.enter('{k}')"); run(1); assert pg.locator('#here').is_visible(), ('no Chơi ở đây in', k); pg.click('#here')
    def out(): pg.click('#folk .shut') if pg.locator('#folk').is_visible() else None; pg.evaluate('__game.rooms.leave()'); run(1); assert pg.locator('#here').is_hidden(), 'Chơi ở đây out of doors'

    # every question has four different answers, the right one among them
    bad = pg.evaluate("async () => { const { ASK } = await import('./js/house.js'), out = []; for (const k of ['van', 'chu', 'tinh']) for (let i = 0; i < 300; i++) { const q = ASK[k](Math.random); if (new Set(q.opts.map(String)).size !== 4 || !q.opts.includes(q.a)) out.push([k, q]); } return out; }")
    assert not bad, bad[:3]

    # a classroom: ten right (one wrong on the way), by the keys; the best time kept, the notebook stamped
    out(); inside('L2'); assert pg.text_content('#folk header b') == 'Thi tính nhẩm' and pg.locator('#folk .all').is_hidden(), 'not the sums, or a room button with no room'
    pg.click('#folk .go'); run(0.5)
    wrong = pg.evaluate(f"{G('L2')}.q.opts.findIndex((o) => o !== {G('L2')}.q.a)"); pg.keyboard.press(f'Digit{wrong + 1}'); assert pg.evaluate(f"{G('L2')}.n") == 0
    for _ in range(10): pg.keyboard.press(f"Digit{pg.evaluate(G('L2') + '.q.opts.indexOf(' + G('L2') + '.q.a)') + 1}"); run(0.2)
    assert 'giây' in pg.evaluate(f"{G('L2')}.end") and kept()['folk']['hoc-tinh'] > 0 and pg.evaluate("__game.book.has('h-hoc')"), (pg.evaluate(f"{G('L2')}.end"), kept().get('folk'))
    for k in ('L0', 'L1'):   # the other two, by touch
        out(); inside(k); pg.click('#folk .go'); run(0.3)
        for _ in range(10): i = pg.evaluate(f"{G(k)}.q.opts.indexOf({G(k)}.q.a)"); box = pg.locator('#folk canvas').bounding_box(); pg.mouse.click(box['x'] + box['width'] * (0.75 if i % 2 else 0.25), box['y'] + box['height'] * (0.85 if i > 1 else 0.55)); run(0.1)
        assert pg.evaluate(f"{G(k)}.n") == 10, (k, pg.evaluate(f"{G(k)}.n"))

    # the pagoda: the wooden fish to the beat, struck on time; stars, the notebook
    out(); inside('chua'); assert pg.evaluate('__game.quest.rhythm.on'), 'no beat in the pagoda'
    pg.evaluate("(() => { const R = __game.quest.rhythm; for (let i = 0; i < 2000 && R.run; i++) { for (const q of R.run.notes) if (q.mark === undefined && Math.abs(q.t - R.run.t) < 0.05) R.strike(q.lane); __papercraft.step(0.02, 50); } })()")
    run(0.5); assert not pg.evaluate('__game.quest.rhythm.on') and kept()['folk']['mo'] >= 90 and pg.evaluate("__game.book.has('h-mo')"), kept().get('folk')

    # the shrine: two coins, a verdict and a saying
    out(); inside('mieu'); pg.click('#folk .go'); run(2); res = pg.evaluate(f"{G('mieu')}.res"); assert res and res[0].startswith('Quẻ') and pg.evaluate("__game.book.has('h-que')"), res

    # the picture-maker's: each block pressed when it lies true; the print itself goes in the notebook
    out(); inside('F'); pg.click('#folk .go'); pg.focus('#folk canvas')
    for _ in range(4):
        pg.evaluate(f"(() => {{ const T = {G('F')}; for (let i = 0; i < 400 && Math.abs(T.x) > 2; i++) __papercraft.step(0.01, 100); }})()"); pg.keyboard.press('Space')
    end = pg.evaluate(f"{G('F')}.end"); assert end.startswith('In xong! Khớp') and int(end.split('Khớp ')[1].split('%')[0]) >= 90, end
    run(0.5); assert kept()['book']['h-tranh'].startswith('data:image/jpeg'), 'the print was not kept'
    if len(sys.argv) > 2: pg.screenshot(path=sys.argv[2])

    # on a quest too: indoors the button is there, and the sheet shows
    out(); pg.click('#games summary'); pg.click('#play'); pg.wait_for_timeout(300)
    while pg.evaluate('__game.quest.talking'): pg.click('#next')
    inside('mieu'); assert pg.locator('#folk').is_visible(), 'no sheet on a quest'; out(); pg.click('#quit'); run(1)
    b.close()
assert not errors, errors
print('check_house: ok')
