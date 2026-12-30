"""Self-check of what a room plays together: the ring of feelings, Trốn ông Ba Bị with one of the friends as Ba Bị, and the races
down the river, swimming and rowing. Needs the server: (cd server && npm start) &   python3 check_contest.py [url]"""
import re, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8750/'
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'])
    run = lambda pg, s: pg.evaluate(f'__papercraft.step({s}, 20)')
    def visit(url, name, look):
        pg = b.new_context(viewport={'width': 960, 'height': 600}).new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.goto(url); pg.wait_for_function('window.__game', timeout=90000); run(pg, 0.1)
        if 'phong' not in url: pg.click('#games summary'); pg.click('#friends')
        pg.fill('[name=name]', name); pg.locator('#door fieldset label').nth(look).click(); pg.click('#door .go'); pg.wait_for_function('__game.online.on', timeout=15000); run(pg, 0.5); return pg
    def both(s=0.2):
        for pg in (an, binh): run(pg, s)
        an.wait_for_timeout(30)
    def soon(pg, js, why, s=20):
        for _ in range(int(s / 0.2)):
            if pg.evaluate(js): return
            both()
        raise AssertionError((why, pg.evaluate("[__game.quest.hero.pos.x, __game.quest.hero.pos.z, document.getElementById('contest').textContent]")))
    at = lambda pg: pg.evaluate('[__game.quest.hero.pos.x, __game.quest.hero.pos.z]')

    an = visit(URL + '?hour=15&tet=0', 'An', 0); code = re.search(r'[?&]phong=([a-z0-9]{16})\b', an.url)[1]
    binh = visit(f'{URL}?phong={code}', 'Bình', 3); soon(an, '__game.online.friends.size === 1', 'An does not see Bình')

    # the ring: E opens it, a number picks; over An's head on both screens, and in Bình's chat
    an.keyboard.press('e'); assert an.is_visible('#emotes button >> nth=0'), 'E did not open the ring'; an.keyboard.press('3'); assert an.is_hidden('#emotes button >> nth=0')
    assert '🙇' in an.text_content('#bubbles'); soon(binh, "document.getElementById('bubbles').textContent.includes('🙇') && document.getElementById('log').textContent.includes('cúi chào')", 'Bình did not see the bow')
    an.wait_for_timeout(900); an.click('#emote'); an.click('#emotes button >> nth=6');   # one in 0.8 s soon(binh, "document.getElementById('log').textContent.includes('thả tim')", 'no heart')

    # Trốn ông Ba Bị: picked by the server, night, every door shut; Ba Bị catches who he runs into; all caught, it is over
    an.click('#contests'); an.click('#games-room [data-kind=babi]'); soon(binh, "!document.getElementById('contest').hidden", 'Bình was not called to play')
    soon(an, "__game.online.contest.on", 'no game'); both(0.5)
    for pg in (an, binh): assert abs(pg.evaluate('__game.env.hour') - 21.5) < 0.01 and pg.evaluate("__game.cast.actors.find((a) => a.name === 'Ông Ba Bị').hidden") is False, 'not night, or no Ba Bị'
    binh.evaluate("__game.rooms.enter('A')"); assert not binh.evaluate('__game.rooms.on'), 'a door opened during the game'
    it_an = 'Ba Bị' in an.text_content('#contest p') and 'Bạn là' in an.text_content('#contest p'); it, runner = (an, binh) if it_an else (binh, an)
    (a, c), (e, f) = at(it), at(runner); assert ((a - e) ** 2 + (c - f) ** 2) ** 0.5 > 29, ('Ba Bị starts next to the others', at(it), at(runner))
    p0 = at(it); it.keyboard.down('ArrowUp'); run(it, 1); it.keyboard.up('ArrowUp'); assert at(it) == p0, 'Ba Bị moved before the count was done'
    soon(an, "/^Còn/.test(document.querySelector('#contest [role=timer]').textContent)", 'the count never ended', 60)
    x, z = at(it); runner.evaluate(f'__game.quest.command({{ ground: [{x}, {z}] }})'); it.evaluate(f'__game.quest.command({{ ground: [{x}, {z}] }})')
    soon(runner, "document.getElementById('log').textContent.includes('bắt được')", 'nobody was caught', 30)
    soon(an, "document.querySelector('#contest p').textContent.includes('bắt được tất cả')", 'the game did not end')
    both(9); assert an.is_hidden('#contest') and not an.evaluate('__game.env.shut') and an.evaluate("__game.cast.actors.find((a) => a.name === 'Ông Ba Bị').hidden"), 'the game left things behind'

    # a swimming race: to the start, held there until the drum, then down the river; both ranked
    an.click('#contests'); an.click('#games-room [data-kind=boi]'); soon(binh, "__game.online.contest.on", 'no race')
    both(0.3); s0 = at(binh); assert 14 < s0[0] < 17, ('not at the start', s0)
    binh.keyboard.down('ArrowRight'); run(binh, 1); binh.keyboard.up('ArrowRight'); assert at(binh) == s0, 'swam off before the drum'
    soon(an, "/^Còn/.test(document.querySelector('#contest [role=timer]').textContent)", 'the count never ended', 60)
    for pg in (an, binh): pg.evaluate("import('./js/village.js').then((v) => __game.quest.command({ ground: [60, v.riverZ(60)] }))")
    soon(an, "document.querySelectorAll('#contest li:not(.dim)').length === 2", 'not both home', 60)
    assert binh.evaluate('__game.quest.hero.afloat') or at(binh)[0] > 55, 'did not swim'
    soon(an, "document.querySelector('#contest p').textContent.includes('về nhất')", 'no winner'); assert an.evaluate("JSON.parse(localStorage.getItem('lang-que')).best.boi") >= 8000
    both(9)

    # rowing: in a boat, faster than swimming
    binh.click('#contests'); binh.click('#games-room [data-kind=thuyen]'); soon(an, "__game.online.contest.on", 'no boat race')
    soon(an, "/^Còn/.test(document.querySelector('#contest [role=timer]').textContent)", 'the count never ended', 60)
    x0 = at(an)[0]; an.evaluate("import('./js/village.js').then((v) => __game.quest.command({ ground: [140, v.riverZ(140)] }))"); run(an, 0.5); x1 = at(an)[0]; run(an, 2); x2 = at(an)[0]
    assert an.evaluate('__game.quest.hero.rowing') and not an.evaluate('__game.quest.hero.afloat'), 'not in a boat'
    assert (x2 - x1) / 2 > 5.4 * 0.6 * 1.5, ('no faster than swimming', x0, x1, x2)
    binh.evaluate("import('./js/village.js').then((v) => __game.quest.command({ ground: [140, v.riverZ(140)] }))")
    soon(binh, "document.querySelectorAll('#contest li:not(.dim)').length === 2", 'not both home by boat', 60)
    an.screenshot(path=sys.argv[2] if len(sys.argv) > 2 else '/tmp/contest.png')
    both(9); assert not an.evaluate('__game.quest.hero.oars'), 'still in a boat'

    # a classroom quiz for the whole room: called from inside the class, the same questions on both sheets, ranked
    an.evaluate("__game.rooms.enter('L2')"); both(1); an.click('#here'); assert an.is_visible('#folk .all'), 'no Thi cả phòng with a friend in the room'; an.click('#folk .all')
    soon(binh, "!document.getElementById('folk').hidden && __game.play.game?.room === 'tinh'", 'Bình got no quiz'); assert binh.is_hidden('#folk .go'), 'a room quiz may be started over alone'
    soon(an, "/^Còn/.test(document.querySelector('#contest [role=timer]').textContent)", 'the quiz never started', 30); both(0.3)
    q = "__game.play.house.L2.q.q"; assert an.evaluate(q) == binh.evaluate(q), 'not the same question'
    for pg in (binh, an):   # Bình first; at a human pace, none faster than the server believes
        for _ in range(10): pg.evaluate("(() => { const Q = __game.play.house.L2; Q.pick(Q.q.opts.indexOf(Q.q.a)); })()"); run(pg, 0.6); pg.wait_for_timeout(600)
    soon(an, "document.querySelectorAll('#contest li:not(.dim)').length === 2", 'not both handed in', 30)
    assert an.evaluate("[...document.querySelectorAll('#contest li b')].map((b) => b.textContent)") == ['Bình', 'Bạn'], 'wrong order'
    b.close()
assert not errors, errors
print('check_contest: ok')
