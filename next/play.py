"""The board, played with a finger: python next/play.py out_prefix [slug house w h]   (through heavy.py: it opens a browser without a window)"""
import sys, pathlib; H = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(H)); import importlib.util; m = importlib.util.spec_from_file_location('nserve', H / 'serve.py'); N = importlib.util.module_from_spec(m); m.loader.exec_module(N)
from playwright.sync_api import sync_playwright
out = sys.argv[1]; slug, house, w, h = (sys.argv[2:6] + ['cudillero', '143', '360', '680'])[:4] if len(sys.argv) > 5 else ('cudillero', '143', '360', '680'); port = N.start(0)
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport=dict(width=int(w), height=int(h)), device_scale_factor=2 if int(w) < 900 else 1, has_touch=int(w) < 900, locale='es-ES'); g = c.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e)[:300])); n = 0
    def pic(name): g.screenshot(path=f'{out}-{name}.png')
    g.goto(f'http://127.0.0.1:{port}/enciende/{slug}/?api=fake&board=1&door=1'); g.wait_for_function("window.page && page.P && document.getElementById('plan').classList.contains('on')"); g.wait_for_timeout(900); g.evaluate(f'page.touch({house})'); g.wait_for_timeout(1200); pic('0saved')
    g.wait_for_selector('#board canvas', timeout=9000); g.wait_for_timeout(1700); pic('1board'); g.wait_for_timeout(900); pic('2finger'); B = g.query_selector('#board canvas').bounding_box(); cell = min(42, (B['width'] - 12) // 8); left = (B['width'] - cell * 8 - 12) / 2 if int(w) < 820 else 0; top = cell * 4 + 12
    print('board', B, 'cell', cell)
    P = [([(1, 3), (1, 4), (2, 4)]), ([(2, 2), (2, 3), (3, 2), (3, 3)]), ([(3, 4), (3, 5)])]
    for k, q in enumerate(P):
        r0, c0 = min(a[0] for a in q), min(a[1] for a in q); H_, W_ = max(a[0] for a in q) - r0 + 1, max(a[1] for a in q) - c0 + 1; tray = cell * 1.9 + 14
        x, y = B['x'] + left + (cell * 8 + 12) / 2, B['y'] + top + 10 + (tray - 14) / 2; tx, ty = B['x'] + left + 6 + (c0 + W_ / 2) * cell, B['y'] + 6 + (r0 + H_ / 2) * cell
        g.mouse.move(x, y); g.mouse.down(); g.mouse.move((x + tx) / 2, (y + ty) / 2, steps=6); g.wait_for_timeout(60); pic(f'3drag{k}') if k == 0 else None; g.mouse.move(tx + 9, ty + 7, steps=6); g.mouse.up(); g.wait_for_timeout(330); pic(f'4fly{k}'); g.wait_for_timeout(1500); pic(f'5lit{k}'); print(k, 'lit', g.evaluate('page.lit.reduce((a, b) => a + b, 0)'), 'left', g.evaluate('page.playing && page.playing.left'))
    g.wait_for_timeout(1800); pic('6end'); print(g.inner_text('#low').replace('\n', ' / '), '| last', g.evaluate('page.link(1)'), g.get_attribute('#teselo', 'href'), err); b.close()
