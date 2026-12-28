"""Walks the page as a person and keeps pictures: python tools/walk.py out_prefix [--w 360 --h 640] [--slug cudillero] [--api fake] [--only name,name]
names: open near lit two send guest0 guest1 guest2 guest3 aldea city none"""
import sys, pathlib, json, time; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import serve
from playwright.sync_api import sync_playwright; from PIL import Image
o = dict(w=360, h=640, dpr=2, slug='cudillero', api='fake', only='', house='', d='1', port=0, q='calle suarez inclan 10', q2='calle suarez 10'); a = sys.argv[2:]
for i in range(0, len(a), 2): o[a[i][2:]] = type(o[a[i][2:]])(a[i + 1])
port = serve.start(o['port']); only = set(filter(None, o['only'].split(','))); want = lambda n: not only or n in only; out = sys.argv[1]; made = []
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport=dict(width=o['w'], height=o['h']), device_scale_factor=o['dpr'], has_touch=True, locale='es-ES'); g = c.new_page(); err = []
    g.on('console', lambda m: err.append(m.text[:300]) if m.type in ('error', 'warning') else None); g.on('pageerror', lambda e: err.append('PAGE ' + str(e)[:400])); U = f'http://127.0.0.1:{port}/enciende/{o["slug"]}/?api={o["api"]}'
    def pic(n):
        if want(n): f = f'{out}-{n}-{o["w"]}.png'; g.screenshot(path=f); made.append(f)
    def ready(): g.wait_for_function("page.P && document.getElementById('plan').classList.contains('on')", timeout=30000)
    t = time.time(); g.goto(U); ready(); print('first picture %.0f ms' % (1000 * (time.time() - t))); g.wait_for_timeout(1500); pic('open')
    if only & {'photo', 'photonear'}:
        g.click('text=Ver la foto aérea'); g.wait_for_timeout(3500); pic('photo'); x, y = o['w'] / 2, o['h'] * .45; g.touchscreen.tap(x, y); g.wait_for_timeout(3500); pic('photonear'); g.touchscreen.tap(x, y); g.wait_for_timeout(900); pic('photolit'); print('photo: lit', g.evaluate('[...page.lit].reduce((a, b) => a + b, 0)'), 'night again', g.evaluate('!page.Find.on')); g.goto('about:blank'); g.goto(U); ready(); g.wait_for_timeout(800)
    if only & {'street', 'ask', 'found', 'list'}:
        g.click('text=Buscar por la calle'); g.wait_for_timeout(500); pic('street'); g.fill('#sheet input', o['q2'].replace('.', ' ')); g.press('#sheet input', 'Enter'); g.wait_for_timeout(2500); pic('list')
        if not g.query_selector('#sheet'): g.wait_for_timeout(1500); g.evaluate("[...document.querySelectorAll('.way')].find(b => b.textContent === 'No es esta').click()"); g.click('text=Buscar por la calle')
        g.fill('#sheet input', o['q'].replace('.', ' ')); g.wait_for_timeout(200); g.press('#sheet input', 'Enter'); g.wait_for_timeout(4200); pic('ask'); print('asked', g.inner_text('#low')[:160].replace(chr(10), ' | ')); g.click('.yes'); g.wait_for_timeout(1500); pic('found'); print('kept', g.evaluate("localStorage.getItem('enciende:mias')"))
        g.evaluate('localStorage.clear()'); g.goto('about:blank'); g.goto(U); ready(); g.wait_for_timeout(800)
    if 'lost' in only:   # the server does not answer: the light stays in the queue, also when the page is hidden, and no number moves
        g.evaluate('localStorage.clear()'); L = f'http://127.0.0.1:{port}/enciende/{o["slug"]}/?api=http://127.0.0.1:9'; g.goto('about:blank'); g.goto(L); ready(); g.evaluate('page.touch(126)'); g.wait_for_timeout(300); g.evaluate("Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange'))"); g.wait_for_timeout(2500); print('no server: queue', g.evaluate("localStorage.getItem('enciende:cola')"), 'count said:', repr(g.inner_text('#count')))
        g.evaluate("sessionStorage.clear(); localStorage.clear()"); g.goto('about:blank'); g.goto(U + '#casa=126&d=1'); ready(); g.wait_for_timeout(5500); g.evaluate('page.touch(130)'); g.wait_for_timeout(500); print('guest: kept as mine (must be only 130)', g.evaluate("localStorage.getItem('enciende:mias')")); g.evaluate('localStorage.clear()'); g.goto('about:blank'); g.goto(U); ready()
    if only & {'near', 'lit', 'two', 'send'} or not only:
        h = int(o['house'] or g.evaluate("(() => { const P = page.P; let b = -1, d = 1e9; for (let i = 0; i < P.n; i++) { if (!P.can[i] || P.area[i] < 60) continue; const e = Math.hypot(P.cx[i] - (P.box[0] + P.box[2]) / 2, P.cy[i] - (P.box[1] + P.box[3]) / 2); if (e < d) { d = e; b = i; } } return b; })()"))
        xy = lambda i: g.evaluate('i => page.P.xy(i).map(v => v / devicePixelRatio)', i); x, y = xy(h); g.touchscreen.tap(x, y); g.wait_for_timeout(1200); pic('near')
        x, y = xy(h); g.touchscreen.tap(x, y); g.wait_for_timeout(700); pic('lit'); N = g.evaluate('i => page.P.near(i, 6)', h)
        for i in N[1:4:2]: x, y = xy(i); g.touchscreen.tap(x, y); g.wait_for_timeout(350)
        g.wait_for_timeout(1800); pic('two'); print('lit', g.evaluate('[...page.lit].reduce((a, b) => a + b, 0)'), 'nums', g.evaluate('JSON.stringify(page.nums)'), 'link', g.evaluate('page.link(1)'))
        g.click('#send'); g.wait_for_timeout(900); pic('send')
        if want('card'): d = g.evaluate("document.querySelector('#pic canvas').toDataURL('image/png')"); import base64; f = f'{out}-card.png'; open(f, 'wb').write(base64.b64decode(d.split(',')[1])); made.append(f)
        g.go_back(); g.wait_for_timeout(200); print('sheet closed', g.evaluate("!document.getElementById('sheet')")); o['house'] = o['house'] or str(h)
    if only & {'guest0', 'guest1', 'guest2', 'guest3'} or not only:
        q = c.new_page() if False else g; g.evaluate("localStorage.clear()"); h = o['house'] or '100'; g.goto('about:blank'); g.goto(U + f'#casa={h}&d={o["d"]}'); ready(); g.wait_for_timeout(350); pic('guest0'); g.wait_for_timeout(1700); pic('guest1'); g.wait_for_timeout(2300); pic('guest2'); g.wait_for_timeout(2600); pic('guest3')
    if 'aldea' in only: g.click('text=Está en otra aldea'); g.wait_for_timeout(1500); pic('aldea')
    print('cost of a drawing ms', g.evaluate('page.cost.toFixed(1)'), 'errors', err[:6]); b.close()
if made:
    I = [Image.open(f).convert('RGB') for f in made if 'card' not in f]
    if I:
        W = Image.new('RGB', (sum(i.width for i in I) + 12 * (len(I) - 1), max(i.height for i in I)), '#777'); x = 0
        for i in I: W.paste(i, (x, 0)); x += i.width + 12
        k = min(1, 2000 / W.width); W.resize((round(W.width * k), round(W.height * k))).save(f'{out}-all-{o["w"]}.jpg', quality=88)
