"""The first light on WebKit, many times: is it the page or the machine? python tools/iphone.py x [times]   frames: how many the browser has drawn since the plan was ready"""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import serve
from playwright.sync_api import sync_playwright
port = serve.start(0); G = "i => { const c = document.getElementById('plan'), [x, y] = page.P.xy(i), d = c.getContext('2d').getImageData(x, y, 1, 1).data; return [d[0], d[2]]; }"
with sync_playwright() as p:
    b = p.webkit.launch(); k = {a: v for a, v in p.devices['iPhone 13'].items() if a != 'default_browser_type'}
    for n in range(int(sys.argv[2]) if len(sys.argv) > 2 else 8):
        g = b.new_context(**k).new_page(); g.add_init_script("window.fr = 0; (function f() { fr++; requestAnimationFrame(f); })();"); g.goto(f'http://127.0.0.1:{port}/enciende/cudillero/?api=fake'); g.wait_for_function("window.page && page.P && document.getElementById('plan').classList.contains('on')"); g.wait_for_timeout(900)
        a = g.evaluate('fr'); g.evaluate('page.touch(143)'); g.wait_for_timeout(900); print(n, 'frames before and after the touch', a, g.evaluate('fr') - a, 'light', g.evaluate(G, 143), 'lit', g.evaluate('page.lit[143]'), 'opacity', g.evaluate("getComputedStyle(document.getElementById('plan')).opacity")); g.context.close()
    b.close()
