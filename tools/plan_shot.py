"""Pictures of the plan alone: python tools/plan_shot.py out.png place[:share lit][@house|@x,y,z] ... [--w 360 --h 640 --dpr 2]"""
import sys, pathlib, json; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import serve
from playwright.sync_api import sync_playwright; from PIL import Image
a = [v for v in sys.argv[1:] if not v.startswith('--')]; opt = dict(w=360, h=640, dpr=2)
for i, v in enumerate(sys.argv):
    if v.startswith('--'): opt[v[2:]] = int(sys.argv[i + 1]); a.remove(sys.argv[i + 1])
port = serve.start(); I = []
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport=dict(width=opt['w'], height=opt['h']), device_scale_factor=opt['dpr']); g.on('console', lambda m: print('console', m.text[:300])); g.on('pageerror', lambda e: print('ERROR', e))
    g.goto(f'http://127.0.0.1:{port}/tools/plan.html')
    for s in a[1:]:
        q, _, at = s.partition('@'); q, _, sh = q.partition(':')
        r = g.evaluate('''async ([id, share, at, W, H, D]) => { await document.fonts.load('600 12px Overpass'); const t0 = performance.now(), P = await NightPlan.load(id), t1 = performance.now(); await P.streets().catch(e => console.log('streets ' + e)); const t2 = performance.now();
          const c = document.getElementById('c'); c.width = W * D; c.height = H * D; c.style.width = W + 'px'; const lit = new Uint8Array(P.n); let s = 7; for (let i = 0; i < P.n; i++) { s = (s * 48271) % 2147483647; lit[i] = s / 2147483647 < share ? 1 : 0; }
          const o = { lit, mine: [], dpr: D, labels: true, pad: { t: 90 * D, b: 90 * D, l: 12 * D, r: 12 * D } }; if (at.includes(',')) { const [x, y, z] = at.split(',').map(Number); o.at = { x, y, z: z * D }; } else if (at) { o.at = +at; lit[+at] = 1; o.mine = [+at]; }
          const t3 = performance.now(); P.draw(c, o); c.getContext('2d').getImageData(0, 0, 1, 1); const t4 = performance.now(); P.draw(c, o); c.getContext('2d').getImageData(0, 0, 1, 1); return { id, n: P.n, can: P.total, R: P.R, load: t1 - t0 | 0, streets: t2 - t1 | 0, draw: t4 - t3 | 0, again: performance.now() - t4 | 0, z: +(P.v.z / D).toFixed(2), map: P.map && [P.map.streets.length, P.map.doors.length] }; }''', [q, float(sh or 0), at, opt['w'], opt['h'], opt['dpr']])
        print(json.dumps(r)); f = pathlib.Path(a[0]).with_suffix('.tmp.png'); g.screenshot(path=str(f)); I.append(Image.open(f).convert('RGB').copy()); f.unlink()
    b.close()
W = Image.new('RGB', (sum(i.width for i in I) + 12 * (len(I) - 1), I[0].height), '#555'); x = 0
for i in I: W.paste(i, (x, 0)); x += i.width + 12
W.save(a[0])
