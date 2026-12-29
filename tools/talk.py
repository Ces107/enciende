"""What the page says, in the cases of the walk of 28 December: python tools/talk.py out_prefix"""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import serve
from playwright.sync_api import sync_playwright
out = sys.argv[1]; port = serve.start(0); R = f'http://127.0.0.1:{port}/enciende/'; bad = 0; k_ = 0
def ok(n, v, more=''):
    global bad; bad += not v; print('ok  ' if v else 'FAIL', n, '|', str(more).replace('\n', ' / ')[:260])
with sync_playwright() as p:
    b = p.chromium.launch()
    def page(slug, h='', n=14, w=360, hh=640, api='fake'):
        c = b.new_context(viewport=dict(width=w, height=hh), device_scale_factor=2 if w < 900 else 1, has_touch=w < 900, locale='es-ES'); c.add_init_script("window.sent = []; navigator.canShare = () => true; navigator.share = async d => { sent.push(d.text); };"); g = c.new_page(); g.err = []; g.on('pageerror', lambda e: g.err.append(str(e)[:300]))
        g.goto(f'{R}{slug}/?api={api}&n={n}{h}'); g.wait_for_function("window.page && page.P && document.getElementById('plan').classList.contains('on')", timeout=40000); return g
    def low(g): return g.evaluate("[...document.querySelectorAll('#low > *')].filter(e => e.offsetParent && e.innerText.trim()).map(e => e.innerText.trim()).join(' | ')")
    def pic(g, n): g.screenshot(path=f'{out}-{n}.png')
    def fine(g, n): ok(n + ': no errors, nothing wider than the screen', not g.err and g.evaluate('document.documentElement.scrollWidth <= innerWidth'), g.err[:2]); g.context.close()
    # who opens a link
    for d, n in ((1, 'abuelos'), (2, 'mia'), (0, 'nada')):
        g = page('cudillero', f'#casa=143&d={d}'); g.wait_for_timeout(2600); pic(g, n + '1'); t = g.inner_text('#tag'); ok(n + ': beside the house', ('¿No es esta? Toca la buena.' in t) == (d == 1), t); g.wait_for_timeout(5200); pic(g, n + '2'); ok(n + ': two doors', '¿Conoces Cudillero?' in low(g) and 'Mi pueblo es otro' in low(g) and 'Buscar por la calle' not in low(g), low(g))
        if d == 1:
            B = [x.bounding_box() for x in g.query_selector_all('#doors > *')]; ok('both doors equal', abs(B[0]['width'] - B[1]['width']) < 1 and abs(B[0]['height'] - B[1]['height']) < 1 and B[0]['height'] >= 44, B)
            g.mouse.move(180, 300); g.mouse.down(); g.mouse.move(180, 60, steps=8); g.mouse.move(180, 20, steps=4); g.mouse.up(); g.wait_for_timeout(900); pic(g, 'away'); ok('the words are gone or free', g.evaluate("(() => { const t = document.getElementById('tag'), a = t.getBoundingClientRect(), s = document.getElementById('count').getBoundingClientRect(); return t.classList.contains('off') || a.top > s.bottom; })()"))
            g.click('text=Sí, enciendo otra casa'); g.wait_for_timeout(300); ok('the first door', 'Toca una casa' in low(g) and 'Buscar por la calle' in low(g), low(g)); pic(g, 'yes'); g.evaluate('page.touch(150)'); g.wait_for_timeout(900); ok('lit: what has been done', 'Ya son 15 casas con luz en Cudillero.' in low(g), low(g)); pic(g, 'done')
            g.evaluate('page.touch(160)'); g.wait_for_timeout(1800); ok('the second one', 'Os gana por' in low(g) or 'Ya son 16' in low(g), low(g)); pic(g, 'second')
        fine(g, n)
    # large and long houses: the words are always there, whole, under the sign and over what is below
    for slug, i, w, hh in (('cudillero', 122, 360, 640), ('cudillero', 121, 390, 664), ('madrid', 4363, 360, 640), ('madrid', 100, 360, 600), ('salamanca', 900, 412, 915), ('cambil', 300, 360, 640), ('cudillero', 122, 1440, 900)):
        g = page(slug, f'#casa={i}&d=1', w=w, hh=hh); g.wait_for_timeout(3000); x = g.evaluate("(() => { const t = document.getElementById('tag'), a = t.getBoundingClientRect(), s = document.getElementById('count').getBoundingClientRect(), l = document.querySelector('#low .links').getBoundingClientRect(); return [getComputedStyle(t).opacity, t.className, a.top > s.bottom, a.bottom < l.top + 2, a.left >= 0 && a.right <= innerWidth]; })()"); ok(f'{slug} {i} {w}: its words', x[0] == '1' and x[2] and x[3] and x[4], x); pic(g, f'long-{slug}{i}-{w}'); fine(g, f'{slug} {i}')
    # the first light of a village, and the messages
    g = page('cudillero', '#primera', n=0); g.wait_for_timeout(1200); ok('primera, dark', 'Enciende su primera casa' in low(g), low(g)); pic(g, 'primera1'); g.evaluate('page.touch(143)'); g.wait_for_timeout(900); ok('first', 'Cudillero ya no está a oscuras.' in low(g) and 'Otro pueblo a oscuras' in low(g), low(g)); pic(g, 'primera2')
    g.click('#send'); g.wait_for_timeout(1300); pic(g, 'primera3'); ok('nothing said, already chosen', g.evaluate("document.querySelector('.which [aria-checked=true]').textContent") == 'Sin decir nada'); g.click('#sheet .plate'); g.wait_for_timeout(300); ok('the message', g.evaluate('sent[0]').startswith('Cudillero estaba a oscuras y he encendido la primera luz. ¿Cuál es tu pueblo? https'), g.evaluate('sent[0]')); fine(g, 'primera')
    g = page('cudillero', '#primera', n=3); g.wait_for_timeout(1200); ok('primera, with lights', 'Toca una casa y enciéndela' in low(g), low(g)); g.evaluate('page.touch(143)'); g.wait_for_timeout(900); print('     ' + '\n     '.join(g.evaluate('[1, 4, 2, 3, 5, 0].map(d => page.message(d))'))); fine(g, 'primera 3')
    g = page('cambil'); g.wait_for_timeout(900); ok('own village', 'Toca tu casa' in low(g), low(g)); g.evaluate('page.touch(page.P.near(20, 1)[0])'); g.wait_for_timeout(800); g.click('#send'); g.wait_for_timeout(1500); pic(g, 'sheet'); fine(g, 'cambil')
    # no server: silence
    g = page('cudillero', '', api='http://127.0.0.1:9'); g.wait_for_timeout(1200); g.evaluate('page.touch(143)'); g.wait_for_timeout(1500); ok('no server, nothing is said', low(g).startswith('Enviar a mi familia'), low(g)); fine(g, 'no server')
    # streets
    for slug, q in (('cambil', 'calle real'), ('cambil', 'nueva 12'), ('cambil', 'calle real 999'), ('cudillero', 'camino atalaya'), ('cudillero', 'suarez inclan 7'), ('fanlo', 'xyzabc 3')):
        g = page(slug); g.wait_for_timeout(2500); g.click('text=Buscar por la calle'); g.fill('#sheet input', q); g.press('#sheet input', 'Enter'); g.wait_for_timeout(6500); s = g.query_selector('#sheet'); ok(f'{slug}, {q}', True, 'SHEET ' + s.inner_text() if s else low(g)); pic(g, slug + '-' + q.replace(' ', '-'))
        if s and g.query_selector('text=Sí, es esa'): g.click('text=Sí, es esa'); g.wait_for_timeout(5000); s = g.query_selector('#sheet'); ok('   yes', True, 'SHEET ' + s.inner_text() if s else low(g)); pic(g, slug + '-yes')
        fine(g, q)
    # the plan while it moves away on a slow phone: no black edges
    g = page('madrid', '#casa=4363&d=1'); g.context.new_cdp_session(g).send('Emulation.setCPUThrottlingRate', {'rate': 4})
    import base64; u = g.evaluate("""() => new Promise(ok => { const s = document.createElement('canvas'), n = 24; s.width = 120 * n; s.height = 214; const x = s.getContext('2d'), z0 = page.view.z; let k = 0, z = z0; const f = () => { const v = page.view.z; if (v !== z) { z = v; if (k < n) { x.drawImage(document.getElementById('plan'), 120 * k++, 0, 118, 214); } } if (k < n && performance.now() < 30000) { requestAnimationFrame(f); } else { ok(s.toDataURL('image/png')); } }; f(); setTimeout(() => ok(s.toDataURL('image/png')), 9000); })"""); pathlib.Path(out + '-fly.png').write_bytes(base64.b64decode(u.split(',')[1]))
    fine(g, 'madrid'); g = page('cudillero', '#casa=143&d=1', w=1440, hh=900); g.wait_for_timeout(7500); pic(g, 'wide'); fine(g, 'wide'); b.close()
print('faults:', bad)
