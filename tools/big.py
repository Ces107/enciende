"""How long a very large town takes to draw, 360x640 at 2x with the processor four times slower: python tools/big.py <address or path of a .bin> ... ; also Madrid"""
import sys, pathlib, urllib.request; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import serve
from playwright.sync_api import sync_playwright
port = serve.start(0)
JS = """async ([id, url]) => { const P = await NightPlan.load(id, url), c = document.createElement('canvas'); c.width = 720; c.height = 1280; document.body.append(c); const g = c.getContext('2d'), lit = Uint8Array.from(P.can, (v, i) => v && i % 8 === 0 ? 1 : 0), T = [], one = at => { const t = performance.now(); P.draw(c, { lit, mine: [], dpr: 2, labels: true, at }); g.getImageData(0, 0, 1, 1); return Math.round(performance.now() - t); };
 T.push(one(), one(), one()); const px = g.getImageData(0, 0, 720, 1280).data; let roofs = 0; for (let k = 0; k < px.length; k += 4) { roofs += px[k] > 40 && px[k + 2] > 50 && px[k] < 110; } T.push('roofs', roofs); const f = P.fit(720, 1280, {}); T.push('near', one({ x: f.x, y: f.y, z: 3 }), one({ x: f.x, y: f.y, z: 6 })); return [P.name, P.n, ...T].join(' '); }"""
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.goto(f'http://127.0.0.1:{port}/enciende/index.html'); g.set_content('<body></body>'); s = g.context.new_cdp_session(g)
    for which, slow in (('online', 4), ('new', 4), ('online', 4), ('new', 4), ('online', 1), ('new', 1)):   # both on the same machine, in turns: two machines of GitHub differ five times
        g.set_content('<body></body>'); g.add_script_tag(**({'url': 'https://cesio.es/enciende/night-plan.js'} if which == 'online' else {'path': str(serve.H / 'site/night-plan.js')}))
        s.send('Emulation.setCPUThrottlingRate', {'rate': slow})
        for u in sys.argv[1:] + ['https://cesio.es/pueblos/pack/28/28079.bin', 'https://cesio.es/pueblos/pack/33/33021.bin']: print(which, f'x{slow}', g.evaluate(JS, [u.split('/')[-1][:-4], u]))
    b.close()
