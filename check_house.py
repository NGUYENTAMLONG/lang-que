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

    # cờ gánh's rules: eight each; gánh takes the two either side; vây takes what cannot move; the keeper takes what he can; a game ends
    rules = pg.evaluate('''async () => { const D = await import('./js/duel.js'), b0 = D.setup(), out = {};
      out.setup = [D.count(b0, 1), D.count(b0, 2), D.moves(b0, 1).length > 0];
      let b = Array(25).fill(0); b[11] = b[13] = 2; b[17] = 1; b[4] = 2; out.ganh = D.play(b, [17, 12])[1].sort((x, y) => x - y);
      b = Array(25).fill(0); b[0] = 2; b[1] = b[5] = b[7] = 1; b[24] = 2; out.vay = D.play(b, [7, 6])[1];
      b = Array(25).fill(0); b[11] = b[13] = b[20] = 1; b[7] = b[0] = 2; out.keeper = D.think(b, 2);
      b = D.setup(); let s = 1, n = 0; for (; n < 200 && D.count(b, 1) && D.count(b, 2); n++, s = 3 - s) { const m = D.think(b, s); if (!m) break; b = D.play(b, m)[0]; } out.end = [n, D.count(b, 1) + D.count(b, 2)];
      out.blows = [[0, 2], [1, 0], [2, 1], [0, 1], [0, 0]].map(([x, y]) => D.beats(x, y)); return out; }''')
    assert rules['setup'] == [8, 8, True] and rules['ganh'] == [11, 13] and rules['vay'] == [0] and rules['keeper'] == [7, 12] and rules['end'][1] == 16 and rules['blows'] == [True, True, True, False, False], rules

    # cờ gánh with the keeper: a move by touch, his answer; then a board where one move takes his last two
    out(); inside('dinh'); assert pg.text_content('#folk header b') == 'Cờ gánh'; pg.click('#folk .go'); run(0.2)
    co = G('dinh'); frm, to = pg.evaluate(f"(() => {{ const C = {co}; for (let p = 0; p < 25; p++) if (C.b[p] === 1) for (const q of [p - 5, p - 4, p - 6]) if (q >= 0 && !C.b[q] && Math.abs(q % 5 - p % 5) <= 1) {{ C.choose(p); if (C.sel === p) {{ C.sel = -1; return [p, q]; }} }} }})()")
    box = pg.locator('#folk canvas').bounding_box(); geo = pg.evaluate(f"{co}.geo")
    for p in (frm, to): pg.mouse.click(box['x'] + geo['px'] + (p % 5) * geo['s'] / 4, box['y'] + geo['py'] + (p // 5) * geo['s'] / 4); run(0.05)
    assert pg.evaluate(f"{co}.plies") == 1, ('the touch did not move', frm, to); run(1.5); assert pg.evaluate(f"[{co}.plies, {co}.turn]") == [2, 1], 'the keeper did not answer'
    pg.evaluate(f"(() => {{ const C = {co}, b = Array(25).fill(0); b[11] = b[13] = 2; b[17] = 1; C.b = b; C.cur = 17; }})()"); pg.focus('#folk canvas'); pg.keyboard.press('Space'); pg.keyboard.press('ArrowUp'); pg.keyboard.press('Space'); run(0.3)
    assert 'thắng' in pg.evaluate(f"{co}.end") and kept()['folk']['co'] == 1 and pg.evaluate("__game.book.has('h-co')"), pg.evaluate(f"{co}.end")

    # đấu võ with the master: a blow by key, one by touch, one left to the clock; then to the end
    out(); inside('voduong'); pg.click('#folk .go'); vo = G('voduong'); pg.focus('#folk canvas'); pg.keyboard.press('ArrowLeft'); assert pg.evaluate(f"{vo}.mine") == 0; run(1.7)
    box = pg.locator('#folk canvas').bounding_box(); pg.mouse.click(box['x'] + box['width'] * 0.9, box['y'] + box['height'] / 2); assert pg.evaluate(f"{vo}.mine") == 2; run(1.7)
    run(4.2); assert pg.evaluate(f"{vo}.mine") is not None, 'the clock threw no blow'
    for _ in range(40):
        if pg.evaluate(f"{vo}.end"): break
        run(1.7); pg.keyboard.press('Digit' + str(1 + _ % 3))
    assert pg.evaluate(f"{vo}.end") and min(pg.evaluate(f"{vo}.hp")) <= 0, pg.evaluate(f"[{vo}.hp, {vo}.end]")

    # the homes' questions: the change is right and among four different answers; every tale has five steps of four answers
    bad = pg.evaluate('''async () => { const H = await import('./js/homes.js'), out = [];
      for (let i = 0; i < 300; i++) { const q = H.sale([['cam', 'quả', 3], ['bưởi', 'quả', 8], ['bánh chưng', 'chiếc', 9]]), [, n, price, paid] = q.q.match(/mua (\\d+) .*?, (\\d+) nghìn .*?đưa (\\d+) nghìn/).map(Number);
        if (q.a !== `${paid - n * price} nghìn` || paid < n * price || new Set(q.opts).size !== 4 || !q.opts.includes(q.a) || q.opts.some((o) => parseInt(o) < 0)) out.push(q); }
      for (const [name, steps] of H.TALES) if (steps.length !== 5 || steps.some(([, a, o]) => new Set([a, ...o]).size !== 4)) out.push(name);
      for (let i = 0; i < 50; i++) { const f = H.four('a', ['a', 'b', 'c', 'd', 'e']); if (new Set(f).size !== 4 || !f.includes('a')) out.push(f); } return out; }''')
    assert not bad, bad[:3]
    right = lambda k: pg.evaluate(f"(() => {{ const Q = {G(k)}; Q.pick(Q.q.opts.indexOf(Q.q.a)); }})()")
    for k, rounds, more in (('C', 5, 'xôi'), ('A', 5, 'Đúng'), ('S0', 8, 'giây'), ('S1', 8, 'giây'), ('S2', 8, 'giây'), ('bepphu', 8, 'giây'), ('phuong', 5, 'Mâm cỗ')):
        out(); inside(k); pg.click('#folk .go'); run(0.2)
        if k == 'phuong': right(k); assert pg.evaluate(f"{G(k)}.i") == 0, 'answered while the tray is still shown'; run(5.5)
        if k == 'S0': wrong = pg.evaluate(f"{G('S0')}.q.opts.findIndex((o) => o !== {G('S0')}.q.a)"); t0 = pg.evaluate(f"{G('S0')}.t"); pg.evaluate(f"{G('S0')}.pick({wrong})"); assert pg.evaluate(f"[{G('S0')}.i, {G('S0')}.t >= {t0} + 3]") == [0, True], 'a wrong change cost nothing'
        if k == 'C':   # Bờm by touch
            box = pg.locator('#folk canvas').bounding_box()
            for _ in range(rounds): i = pg.evaluate(f"{G(k)}.q.opts.indexOf({G(k)}.q.a)"); pg.mouse.click(box['x'] + box['width'] * (0.75 if i % 2 else 0.25), box['y'] + box['height'] * (0.88 if i > 1 else 0.62)); run(0.1)
        else:
            for _ in range(rounds): right(k); run(0.1)
        end = pg.evaluate(f"{G(k)}.end"); assert more in end and pg.evaluate(f"{G(k)}.right") == rounds - (k == 'S0' and 0), (k, end)

    # the weaver's: three rounds right by the keys, then a wrong colour
    out(); inside('E'); pg.click('#folk .go'); pg.focus('#folk canvas'); D = G('E')
    for n in range(1, 4):
        for _ in range(60):
            if pg.evaluate(f"{D}.phase") == 'you': break
            run(0.2)
        for c in pg.evaluate(f"{D}.seq"): pg.keyboard.press(f'Digit{c + 1}')
        assert pg.evaluate(f"{D}.rows.length") == n, ('a row not woven', n)
    for _ in range(60):
        if pg.evaluate(f"{D}.phase") == 'you': break
        run(0.2)
    pg.keyboard.press(f"Digit{(pg.evaluate(f'{D}.seq[0]') + 1) % 4 + 1}"); assert 'Dệt được 3' in pg.evaluate(f"{D}.end"), pg.evaluate(f"{D}.end")

    # the fisherman's: a tap on a whole bit costs 2 seconds; every torn one mended by touch
    out(); inside('D'); pg.click('#folk .go'); run(0.2); L = G('D'); box = pg.locator('#folk canvas').bounding_box()
    spot = lambda i: pg.evaluate(f"(() => {{ const T = {L}, [a, b] = [[0, 1]][0] && (() => {{ let k = 0; const out = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {{ if (c < 7) out.push([r * 8 + c, r * 8 + c + 1]); if (r < 3) out.push([r * 8 + c, (r + 1) * 8 + c]); }} return out[{i}]; }})(), [ax, ay] = T.knot(a), [bx, by] = T.knot(b); return [(ax + bx) / 2, (ay + by) / 2]; }})()")
    whole = pg.evaluate(f"[...Array(52).keys()].find((i) => !{L}.torn.has(i))"); x, y = spot(whole); t0 = pg.evaluate(f"{L}.t"); pg.mouse.click(box['x'] + x, box['y'] + y); assert pg.evaluate(f"{L}.t") >= t0 + 2, 'a whole bit was mended'
    for i in pg.evaluate(f"[...{L}.torn]"): x, y = spot(i); pg.mouse.click(box['x'] + x, box['y'] + y); run(0.05)
    assert 'Vá xong' in pg.evaluate(f"{L}.end"), pg.evaluate(f"[{L}.end, [...{L}.torn]]")

    # the farmer's: the pestle to the beat
    out(); inside('B'); assert pg.evaluate('__game.quest.rhythm.on'), 'no beat at the farmer\'s'
    pg.evaluate("(() => { const R = __game.quest.rhythm; for (let i = 0; i < 2000 && R.run; i++) { for (const q of R.run.notes) if (q.mark === undefined && Math.abs(q.t - R.run.t) < 0.05) R.strike(q.lane); __papercraft.step(0.02, 50); } })()")
    run(0.5); assert not pg.evaluate('__game.quest.rhythm.on') and kept()['folk']['gia'] >= 90, kept().get('folk')

    # on a quest too: indoors the button is there, and the sheet shows
    out(); pg.click('#games summary'); pg.click('#play'); pg.wait_for_timeout(300)
    while pg.evaluate('__game.quest.talking'): pg.click('#next')
    inside('mieu'); assert pg.locator('#folk').is_visible(), 'no sheet on a quest'; out(); pg.click('#quit'); run(1)
    b.close()
assert not errors, errors
print('check_house: ok')
