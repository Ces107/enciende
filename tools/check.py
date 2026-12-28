"""What the walk does not try. python tools/check.py out_prefix [live]   live: the page of cesio.es with the real server (?nosotros=1); it lights ONE house of Cudillero, number 122, a test to be emptied"""
import sys, pathlib, json; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import serve
from playwright.sync_api import sync_playwright; from PIL import Image, ImageEnhance
out = sys.argv[1]; live = 'live' in sys.argv; port = 0 if live else serve.start(0); R = 'https://cesio.es/enciende/' if live else f'http://127.0.0.1:{port}/enciende/'; Q = '?nosotros=1' if live else '?api=fake'; bad = 0
SHARE = "window.sent = []; navigator.canShare = () => true; navigator.share = async d => { window.sent.push({ files: (d.files || []).length, text: d.text }); };"
def ok(n, v, more=''):
    global bad; bad += not v; print('ok  ' if v else 'FAIL', n, str(more)[:230])
with sync_playwright() as p:
    def page(b, **k):
        c = b.new_context(**{**dict(viewport=dict(width=360, height=640), device_scale_factor=2, has_touch=True, locale='es-ES'), **k}); c.add_init_script(SHARE); g = c.new_page(); g.err = []; g.on('pageerror', lambda e: g.err.append(str(e)[:200])); g.on('response', lambda r: g.err.append(f'{r.status} {r.url[:120]}') if r.status >= 400 else None); return g
    def go(g, slug, h=''): g.goto('about:blank'); g.goto(R + slug + '/' + Q + h); ready(g); g.wait_for_timeout(900)
    def ready(g): g.wait_for_function("window.page && page.P && document.getElementById('plan').classList.contains('on')", timeout=40000)
    def street(g, q): g.click('text=Buscar por la calle'); g.fill('#sheet input', q); g.press('#sheet input', 'Enter'); g.wait_for_timeout(6500)
    b = p.chromium.launch()
    if live:
        g = page(b); go(g, 'cudillero'); g.wait_for_timeout(1500); n0 = g.evaluate('page.nums && page.nums.mun'); ok('the real server answers', bool(n0), n0); was = g.evaluate('page.lit[122]'); g.evaluate('page.touch(122)'); g.wait_for_timeout(4000); n1 = g.evaluate('page.nums.mun'); ok('one house: the number is the one of the server', n1[0] == n0[0] + (0 if was else 1), [n0, n1]); ok('queue empty after the answer', g.evaluate("localStorage.getItem('enciende:cola')") == '{}')
        ok('what the map reads', '33021' in (g.evaluate("localStorage.getItem('enciende:just')") or '')); g.screenshot(path=out + '-live1.png'); g2 = page(b); go(g2, 'cudillero', '#casa=122&d=1'); g2.wait_for_timeout(2500); ok('another phone sees it lit', g2.evaluate('page.lit[122]') == 1); g2.screenshot(path=out + '-live2.png'); ok('no errors', not g.err + g2.err, g.err + g2.err)
    else:
        w = p.webkit.launch(); g = page(w, **{k: v for k, v in p.devices['iPhone 13'].items() if k != 'default_browser_type'}); go(g, 'cudillero'); g.evaluate('page.touch(126)'); g.wait_for_timeout(900); g.screenshot(path=out + '-iphone1.png'); g.click('#send'); g.wait_for_timeout(1500); g.screenshot(path=out + '-iphone2.png'); g.click('#sheet .plate'); g.wait_for_timeout(500); s = g.evaluate('sent'); ok('iPhone: text with its link, no picture', len(s) == 1 and s[0]['files'] == 0 and '#casa=126&d=1' in s[0]['text'], s); ok('iPhone: the sentence', s and s[0]['text'].startswith('He encendido la luz de la casa de mis abuelos en Cudillero. ¿Enciendes la tuya?')); ok('iPhone: no errors', not g.err, g.err); w.close()
        g = page(b); go(g, 'cudillero'); g.evaluate('page.touch(126)'); g.wait_for_timeout(500); g.click('#send'); g.wait_for_timeout(1500); g.click('#sheet .plate'); g.wait_for_timeout(400); s = g.evaluate('sent'); ok('Android: picture and text', s and s[0]['files'] == 1, s); ok('the six sentences', True, [g.evaluate('d => page.message(d)', d) for d in range(6)]); g.go_back(); g.wait_for_timeout(300)
        g.click('text=Está en otra aldea'); g.wait_for_timeout(1500); g.screenshot(path=out + '-aldeas.png'); n = g.evaluate("document.querySelectorAll('.list button').length"); g.fill('#sheet input', 'ovina'); g.wait_for_timeout(200); g.click('.list button'); g.wait_for_timeout(3000); g.screenshot(path=out + '-aldea.png'); ok('villages of Cudillero', n > 5 and g.evaluate('page.place') .startswith('33021-') and 'Cudillero' in g.inner_text('#sign'), [n, g.inner_text('#sign'), g.url[-30:]])
        g.evaluate('page.touch([...page.P.can].findIndex(v => v))'); l = g.evaluate('page.link(1)'); go(g, 'cudillero', '#' + l.split('#')[1]); g.wait_for_timeout(1500); ok('a link to a house of a village', g.evaluate('page.place').startswith('33021-') and g.evaluate('!!page.given'), l)
        go(g, 'cudillero'); a = g.locator('text=Ver la foto aérea').bounding_box(); g.mouse.move(a['x'] + 20, a['y'] + 20); g.mouse.down(); g.wait_for_timeout(1200); on = g.evaluate('page.Find.on'); g.mouse.up(); g.wait_for_timeout(300); ok('photo while the finger holds', on and not g.evaluate('page.Find.on')); g.click('text=Ver la foto aérea'); g.wait_for_timeout(300); t = g.evaluate('page.Find.on'); g.click('text=Volver a la noche'); g.wait_for_timeout(200); ok('photo with a tap, and back', t and not g.evaluate('page.Find.on'))
        for slug, q in [('durango', 'andra maria 5'), ('vitoria-gasteiz', 'eduardo dato 5'), ('pamplona-iruna', 'estafeta 20'), ('novetle', 'virgen del rosario 5'), ('a-caniza', 'progreso 10')]:
            try: go(g, slug); street(g, q); x = g.inner_text('#low').replace('\n', ' | '); ok('street ' + slug, '¿Es esta?' in x, x[:90] if not g.query_selector('#sheet') else g.inner_text('#sheet').replace('\n', ' | '))
            except Exception as e: ok('street ' + slug, False, e)
        ok('no errors', not g.err, g.err[:4]); go(g, 'cudillero'); g.screenshot(path=out + '-full.png'); ImageEnhance.Brightness(Image.open(out + '-full.png').convert('RGB')).enhance(.5).save(out + '-half.png')
        q = page(b, viewport=dict(width=1100, height=700), device_scale_factor=1, has_touch=False); q.on('console', lambda m: print('   ', m.text[:200]) if m.type == 'error' else None)
    b.close()
print('faults:', bad); 
