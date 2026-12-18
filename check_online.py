"""Self-check of the rooms: friends come in by the link, see each other walk, greet and go, share one sky, and find the way back
after a broken line; and the server turns away whatever is not the game.
(cd server && npm install && npm start) &   python3 check_online.py [url]"""
import json, math, re, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8750/'
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'])
    def visit(url, name, look):
        pg = b.new_context(viewport={'width': 960, 'height': 600}).new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.goto(url); pg.wait_for_function('window.__game', timeout=90000); pg.evaluate('__papercraft.step(0.1, 20)')
        if 'phong' not in url: pg.click('#games summary'); pg.click('#friends')
        pg.fill('[name=name]', name); pg.locator('#door fieldset label').nth(look).click(); pg.click('#door .go'); pg.wait_for_function('__game.online.on', timeout=15000); run(pg, 0.5); return pg
    run = lambda pg, s: pg.evaluate(f'__papercraft.step({s}, 20)')
    def soon(pg, js, why, s=6):
        for _ in range(int(s / 0.1)):
            if pg.evaluate(js): return
            pg.wait_for_timeout(50); run(pg, 0.1)
        raise AssertionError((why, pg.evaluate("[...__game.online.friends.values()].map((f) => [f.name, f.a.pos, f.x, f.z, f.tx, f.tz, f.place, f.here])"), pg.evaluate('__game.quest.hero.pos')))
    at = lambda pg: pg.evaluate('(({ x, z }) => [x, z])(__game.quest.hero.pos)')
    seen = lambda pg, n: pg.evaluate("(n) => { const f = [...__game.online.friends.values()].find((q) => q.name === n); return f && [f.a.pos.x, f.a.pos.z, !f.a.hidden]; }", n)
    def same(a, b, name, why, s=30):   # b sees a where a is, when both have stopped
        for _ in range(int(s / 0.5)):
            run(a, 0.5); run(b, 0.5); a.wait_for_timeout(30); p0, q = at(a), seen(b, name)
            if q and q[2] and abs(p0[0] - q[0]) < 0.6 and abs(p0[1] - q[1]) < 0.6 and a.evaluate("__game.quest.hero.mode") == 'idle': return
        raise AssertionError((why, at(a), seen(b, name)))

    an = visit(URL + '?hour=15&tet=0', 'An', 0); link = an.url; code = re.search(r'[?&]phong=([a-z0-9]{16})\b', link)[1]; link = f'{URL}?phong={code}'
    binh = visit(link, ' Bình <b>x</b>', 3); name = binh.evaluate('__game.quest.hero.name'); assert name == 'Bình <b>x</b>', name
    soon(an, '__game.online.friends.size === 1', 'An does not see Bình come in'); soon(binh, '__game.online.friends.size === 1', 'Bình does not see An')
    assert an.locator('#names b:not([hidden])').count() >= 1 and an.locator('#names b b').count() == 0 and '2 người' in an.text_content('#goal'), an.text_content('#goal')
    assert 14.9 < binh.evaluate('__game.env.hour') < 17, ('not the hour of the room', binh.evaluate('__game.env.hour'))

    # pointed over the bridge, and led by the keys: the same way on the other side
    an.evaluate('__game.quest.command({ ground: [9, 13] })'); run(an, 1); run(binh, 1); same(an, binh, 'An', 'over the bridge')
    binh.keyboard.down('ArrowUp'); run(binh, 1.5); binh.keyboard.down('ArrowLeft'); run(binh, 1); binh.keyboard.up('ArrowLeft'); run(binh, 1); binh.keyboard.up('ArrowUp'); run(binh, 0.5); same(binh, an, name, 'by the keys')
    # in a house they are seen only by who is in the same one
    an.evaluate("__game.rooms.enter('A')"); run(an, 0.5); soon(binh, "[...__game.online.friends.values()][0].a.hidden", 'An is still seen out of doors'); binh.evaluate("__game.rooms.enter('B')"); run(binh, 0.5); assert not seen(binh, 'An')[2], 'seen through the walls'
    binh.evaluate("__game.rooms.leave(); __game.rooms.enter('A')"); same(an, binh, 'An', 'in one house'); an.evaluate('__game.rooms.leave()'); binh.evaluate('__game.rooms.leave()'); same(an, binh, 'An', 'out again')

    # a wave and a greeting; one sky for all, one clock (?hour= had stopped it)
    an.click('#lines button >> nth=0'); soon(binh, "document.getElementById('bubbles').textContent.includes('Chào cả nhà!')", 'the greeting was not heard')
    binh.focus('#rain'); [binh.keyboard.press('ArrowDown') for _ in range(7)]; run(binh, 0.5); soon(an, 'Math.abs(__game.env.rainT - 0.7) < 0.01', 'the rain did not come'); an.click('#auto'); run(an, 0.5); soon(binh, '__game.env.auto', 'the clock did not start'); an.wait_for_timeout(1500); run(an, 0.1); run(binh, 0.1); assert abs(an.evaluate('__game.env.hour') - binh.evaluate('__game.env.hour')) < 0.1

    # the chat: typed, over the head, in everybody's log from the moment they came in; and what is typed does not steer
    p0 = at(an); an.keyboard.press('Enter'); an.keyboard.type('Chào Bình <b>wasd</b> nhé 👋'); an.keyboard.down('ArrowUp'); run(an, 0.5); an.keyboard.up('ArrowUp'); assert at(an) == p0, 'typing steers'; an.keyboard.press('Enter')
    soon(binh, "document.getElementById('log').textContent.includes('Chào Bình <b>wasd</b> nhé 👋') && document.getElementById('bubbles').textContent.includes('wasd')", 'the words did not come'); soon(an, "document.getElementById('log').textContent.includes('An (bạn) Chào Bình')", 'not in their own log')
    assert an.evaluate("document.activeElement.name !== 'say'") and binh.locator('#log b b').count() == 0 and binh.locator('#log .event').count() == 1, binh.text_content('#log')
    binh.click('#shrink'); assert binh.is_hidden('#log') and binh.is_visible('#chat header'); an.click('#lines button >> nth=1'); soon(binh, "document.querySelector('#chat header b').textContent.includes('1 tin mới')", 'nothing on the bar'); binh.click('#shrink'); assert binh.is_visible('#log') and binh.text_content('#chat header b') == 'Trò chuyện'
    an.focus('#views button >> nth=0'); an.keyboard.press('Space'); assert an.evaluate('__game.cam.high'), 'Space on a button should press it'; an.click('#views [data-view=back]'); an.keyboard.down('Space'); run(an, 0.1); an.keyboard.up('Space'); soon(binh, "[...__game.online.friends.values()][0].a.jump > 0", 'the jump was not seen')
    binh.click('#shut'); an.wait_for_timeout(900); an.click('#lines button >> nth=1');   # one quick line in 0.8 s soon(binh, "document.querySelector('#chatter b').textContent === '1'", 'nobody told Bình'); binh.click('#chatter'); assert binh.is_hidden('#chatter b') and binh.is_visible('#log'); binh.keyboard.press('Escape')
    for i in range(7): an.keyboard.press('Enter'); an.keyboard.type(f'dồn {i}'); an.keyboard.press('Enter')
    an.keyboard.press('Control+a'); an.keyboard.press('Delete'); an.keyboard.press('Escape'); many = "[...document.querySelectorAll('#log p')].filter((l) => l.textContent.includes('dồn')).length"; soon(binh, many + ' >= 3', 'some of it was lost'); an.wait_for_timeout(700); n = binh.evaluate(many); assert 3 <= n <= 5 and an.evaluate('__game.online.line.readyState') == 1, ('shouting', n)

    # over the river without the bridge; at another pace; following, through a door and out again, until one goes one's own way
    an.evaluate('__game.quest.command({ ground: [-30, -1] })'); same(an, binh, 'An', 'to the bank', 60); an.evaluate('__game.quest.command({ ground: [-30, 13] })'); swam = 0
    for _ in range(40): run(an, 0.2); run(binh, 0.2); an.wait_for_timeout(20); swam += binh.evaluate("[...__game.online.friends.values()][0].a.afloat && __game.V.onWater([...__game.online.friends.values()][0].a.pos.x, [...__game.online.friends.values()][0].a.pos.z)")
    same(an, binh, 'An', 'across the river'); assert swam > 4 and at(an)[1] > 11, (swam, at(an))
    an.click('#pace'); an.click('#pace'); assert 'Rất nhanh' in an.text_content('#pace'); binh.select_option('#tail select', label='An'); an.evaluate('__game.quest.command({ ground: [-5, 1] })'); run(an, 0.3); soon(binh, '[...__game.online.friends.values()][0].v === 2 && __game.quest.pace === 2', 'the pace did not come over'); assert binh.evaluate('__game.quest.led.name') == 'An'
    near = lambda why, d=3.2: [None for _ in range(60) if (run(an, 0.5), run(binh, 0.5), an.wait_for_timeout(30)) and math.dist(at(an), at(binh)) > d] and math.dist(at(an), at(binh)) > d and (_ for _ in ()).throw(AssertionError((why, at(an), at(binh))))
    near('did not follow'); an.evaluate("__game.rooms.enter('A')"); near('did not follow indoors'); assert binh.evaluate('__game.rooms.on') == 'A'; an.evaluate('__game.rooms.leave()'); near('did not follow out'); assert not binh.evaluate('__game.rooms.on')
    binh.keyboard.down('ArrowUp'); run(binh, 0.3); binh.keyboard.up('ArrowUp'); run(binh, 0.2); assert not binh.evaluate('__game.quest.led') and binh.evaluate("document.querySelector('#tail select').value") == ''; an.click('#pace'); an.click('#pace'); run(an, 0.5)

    # a third who comes late finds them where they are; a line that breaks is taken up again, with nobody left standing twice
    chi = visit(link, '', 6); soon(chi, '__game.online.friends.size === 2', 'Chi does not see both'); same(an, chi, 'An', 'the late guest'); assert chi.evaluate('__game.quest.hero.name') == 'Khách'
    binh.evaluate('__game.online.line.close()'); soon(binh, '__game.online.line?.readyState === 1 && __game.online.friends.size === 2', 'the line was not taken up again', 10); soon(an, '__game.online.friends.size === 2', 'a ghost, or somebody missing'); same(binh, an, name, 'after the break')
    chi.close(); soon(an, '__game.online.friends.size === 1', 'the guest who left still stands there')
    binh.click('#quit'); run(binh, 1); assert 'phong' not in binh.url and not binh.evaluate('__game.online.on || __game.quest.on || document.getElementById("greet").checkVisibility()') and binh.locator('#names b:not([hidden])').count() == 0; soon(an, '__game.online.friends.size === 0', 'Bình did not leave')
    binh.click('#games summary'); binh.click('#play'); run(binh, 0.5); assert binh.evaluate('__game.quest.hero.name') == 'Bờm' and binh.text_content('#sort') == 'Nhiệm vụ'   # and the stories are still there

    # the door of the server: nonsense, shouting, and a twenty-first guest are turned away, and the room goes on
    raw = lambda msgs, n=1: an.evaluate('''async ([code, msgs, n]) => { const open = () => new Promise((ok) => { const w = new WebSocket(location.origin.replace('http', 'ws') + '/phong/' + code); w.got = []; w.onmessage = (e) => w.got.push(e.data); w.onclose = (e) => { w.code = e.code; }; w.onopen = () => ok(w); w.onerror = () => ok(w); });
      const all = []; for (let i = 0; i < n; i++) { const w = await open(); for (const m of msgs) w.send(typeof m === 'string' ? m : JSON.stringify({ ...m, ...(m.key ? { key: String.fromCharCode(97 + i % 26).repeat(16) } : {}) })); all.push(w); } await new Promise((ok) => setTimeout(ok, 1200)); const out = all.map((w) => [w.code ?? 0, w.got[0] ?? '']); for (const w of all) w.close(); await new Promise((ok) => setTimeout(ok, 300)); return out; }''', [code, msgs, n])
    join = {'t': 'join', 'key': 'x', 'name': 'x', 'look': 1, 'x': 0, 'z': 0, 'tx': 0, 'tz': 0, 'place': '', 'sky': {'hour': 1, 'rain': 0, 'wind': 0, 'auto': True}}; go = {'t': 'go', 'x': 0, 'z': 0, 'tx': 5, 'tz': 0, 'place': ''}
    honest = raw([{**join, 'name': '\u202e' + 'ệ  ' * 40}, go])[0]; assert honest[0] == 0 and json.loads(honest[1])['name'] == ('ệ ' * 8).strip() and 'key' not in json.loads(honest[1])['all'][0], honest
    said = raw([join, {'t': 'chat', 's': ' \u202ea\nb' + '\u0301' * 9 + 'c' * 200}, {'t': 'chat', 's': 7}] + [{'t': 'chat', 's': 'x'}] * 9)[0]; assert said[0] == 0; soon(an, "document.getElementById('log').textContent.includes('a b')", 'chat by hand'); one = an.evaluate("[...document.querySelectorAll('#log p')].map((l) => l.lastChild.textContent).find((t) => t.startsWith('a b'))"); assert len(one) == 120 and one.count('\u0301') == 2, (len(one), one); assert an.evaluate("[...document.querySelectorAll('#log p')].filter((l) => l.lastChild.textContent === 'x').length") == 5
    for bad in (['{'], ['null'], ['"x"'], [go], [{**join, 'look': 99}], [{**join, 'x': 1e9}], [{**join, 'place': '<b>'}], [join, {**go, 'tx': None}], [join, {**go, 'x': 'a'}], [join, {'t': 'hi', 'i': 99}], [join, {'t': 'sky', 'sky': {'hour': 99}}], [join, {'t': 'what'}], ['x' * 5000], [join] + [go] * 40):
        assert raw(bad)[0][0] == 1008, ('let in', bad[:2], raw(bad))
    full = raw([join], 21); assert [c for c, _ in full].count(4002) == 2 and [c for c, _ in full].count(0) == 19, full
    assert raw([join])[0][1] and an.evaluate('__game.online.line.readyState') == 1 and abs(an.evaluate('__game.env.rainT') - 0.7) < 0.01, 'the room did not survive it'
    assert [c for c, _ in raw([], 80)].count(1006) > 0, 'eighty knocks in a row and nobody minded'   # so wait a minute before running this again
    b.close()
assert not errors, errors
print('ok')
