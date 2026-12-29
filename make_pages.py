"""One very small page for every municipality, site/<slug>/index.html: the name for WhatsApp, and the code for town.js. Under 2,000 bytes each; the drawing and the houses come from cesio.es/pueblos.
    python make_pages.py            all (a minute)       python make_pages.py cudillero leon     only these"""
import html, json, math, pathlib, re, sys
H = pathlib.Path(__file__).resolve().parent; T = H.parent / 'plusUltra/state/bigidea/round-2/town'; OUT = H / 'site'; sys.path.insert(0, str(T))
from make_pages import towns
KY = 110574.
def page(t, row, cut, vill, near, hoods=0):
    n = t['name']; e = html.escape; size = 38 if len(n) < 13 else 32 if len(n) < 19 else 27 if len(n) < 30 else 24; k = t['id']; u = f'https://cesio.es/enciende/{t["slug"]}/'; de = 'del ' + n[3:] if n.startswith('El ') else 'de ' + n
    d = json.dumps([k, n, int(cut), vill, near] + [hoods] * bool(hoods), ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    return f'''<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>{e(n)}: enciende tu casa</title><meta name="robots" content="noindex"><meta name="theme-color" content="#060708"><meta property="og:title" content="{e(n)}: enciende tu casa"><meta property="og:description" content="El plano {e(de)}, de noche. Toca tu casa y se enciende su luz."><meta property="og:image" content="https://cesio.es/noche/{t["slug"]}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:url" content="{u}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="../icon.svg"><link rel="preload" href="/pueblos/pack/{k[:2]}/{k}.bin" as="fetch" crossorigin><link rel="preload" href="../overpass.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="../page.css"></head><body><header id="top"><div id="sign" style="--n:{size}px"><h1>{e(n)}</h1></div></header><noscript>Esta página necesita JavaScript.</noscript><script>T={d}</script><script src="../night-plan.js"></script><script src="../find.js"></script><script src="../town.js"></script></body></html>'''
if __name__ == '__main__':
    A = towns(); I = {r[0]: r for r in json.loads((T / 'pack/index.json').read_text(encoding='utf8'))['t']}; V = json.loads((T / 'pack/villages.json').read_text(encoding='utf8')); only = set(sys.argv[1:]); big = []
    P = {k: (r[4] * math.cos(math.radians(r[5])) * 111320, r[5] * KY) for k, r in I.items()}; G = {}
    for k, (x, y) in P.items(): G.setdefault((int(x // 12000), int(y // 12000)), []).append(k)
    for k, t in A.items():
        if only and t['slug'] not in only: continue
        x, y = P[k]; w = json.loads((T / 'src-data/index' / (k + '.json')).read_text(encoding='utf8'))['places'][0]; N = []; q = 1
        while len(N) < 9 and q < 9: N = [j for a in range(-q, q + 1) for b in range(-q, q + 1) for j in G.get((int(x // 12000) + a, int(y // 12000) + b), []) if j != k]; q += 1
        N.sort(key=lambda j: math.hypot(P[j][0] - x, P[j][1] - y)); near = [[j, A[j]['name']] for j in N[:8]]
        cut = w['n'] < .75 * w['piece'] and w['piece'] > 1500   # only the centre is drawn
        hoods = sum(v[0] >= '910000' for v in V.get(k, []))   # neighbourhoods of a big city
        s = page(t, I[k], cut, len(V.get(k, [])), near, hoods); b = s.encode()
        while len(b) > 2000 and near: near = near[:-1]; b = page(t, I[k], cut, len(V.get(k, [])), near, hoods).encode()
        if len(b) > 2000: big.append((t['slug'], len(b)))
        d = OUT / t['slug']; d.mkdir(exist_ok=True); (d / 'index.html').write_bytes(b)
    print(len(only) or len(A), 'pages; over 2,000 bytes:', len(big), big[:5])
