"""Spain at night (D3): site/spain.js (the points and the borders of the map), one page for each province in site/provincia/<slug>/, and the list of provinces inside site/index.html.
    python make_provinces.py            everything (20 s, light)
Reads, and changes nothing there: pack/index.json of the towns (names, places), adivina-pueblos (borders of the IGN, names of the provinces).
World of the map: units of 100 m, x to the east and y to the south; the Canary Islands are moved below Huelva and Cádiz, as in every map of Spain."""
import base64, collections, html, json, math, re, sys, unicodedata
from pathlib import Path
H = Path(__file__).resolve().parent; I = H.parent; SITE = H / 'site'; TOWN = I / 'plusUltra/state/bigidea/round-2/town'
sys.path.insert(0, str(I / 'adivina-pueblos')); sys.path.insert(1, str(TOWN))
import data as adi
URL = 'https://cesio.es/enciende/'; E = html.escape
ART = re.compile(r"^(El|La|Los|Las|Els|Les|Lo|Es|Sa|Ses|A|O|As|Os|L['’])(?:\s+|(?<=['’]))(?=\S)", re.I)


def slug(s): return re.sub(r'[^a-z0-9]+', '-', ''.join(c for c in unicodedata.normalize('NFD', s) if not 0x300 <= ord(c) <= 0x36f).lower()).strip('-')
def es(n): return f'{n:,}'.replace(',', '.')
def near(p): return slug(p if p.startswith('Araba') else p.split('/')[0])   # as in /pueblos/provincia/ and data.js
def key(n):   # the order of the official list: without the article, ñ after n
    n = ART.sub('', n).lower().replace('ñ', 'n~'); return re.sub(r'[^a-z~ ]+', ' ', ''.join(c for c in unicodedata.normalize('NFD', n) if not 0x300 <= ord(c) <= 0x36f)).split()


def world(p, lon, lat):
    if p in ('35', '38'): return (lon + 18.2) * math.cos(math.radians(28.3)) * 1113.2 - 420, (29.45 - lat) * 1105.7 + 9250
    return (lon + 9.35) * math.cos(math.radians(40)) * 1113.2, (43.85 - lat) * 1105.7


def towns():
    j = json.loads((TOWN / 'pack/index.json').read_text(encoding='utf8')); T = {}
    for a in j['t']: T[a[0]] = dict(id=a[0], name=a[1][:1].upper() + a[1][1:], lon=a[4], lat=a[5], prov=j['prov'][a[0][:2]])
    old = j['slug']; c = collections.Counter(slug(t['name']) for t in T.values() if t['id'] not in old)   # the rule of make_pages.py and data.js (D2)
    for t in T.values(): s = slug(t['name']); t['slug'] = old.get(t['id']) or (s + '-' + near(t['prov']) if c[s] > 1 else s); t['x'], t['y'] = world(t['id'][:2], t['lon'], t['lat'])
    assert len(T) == 8132, len(T); return dict(sorted(T.items()))


def thin(P, e):   # Douglas-Peucker
    if len(P) < 3: return P
    keep = {0, len(P) - 1}; q = [(0, len(P) - 1)]
    while q:
        a, b = q.pop(); (x1, y1), (x2, y2) = P[a], P[b]; dx, dy = x2 - x1, y2 - y1; d2 = dx * dx + dy * dy; m = e * e; k = -1
        for i in range(a + 1, b):
            x, y = P[i]; t = max(0, min(1, ((x - x1) * dx + (y - y1) * dy) / d2)) if d2 else 0; d = (x1 + t * dx - x) ** 2 + (y1 + t * dy - y) ** 2
            if d > m: m = d; k = i
        if k > 0: keep.add(k); q += [(a, k), (k, b)]
    return [P[i] for i in sorted(keep)]


def join(L):   # pieces of the same border, end to end
    ends = collections.defaultdict(list); left = {i: list(P) for i, P in enumerate(L)}
    for i, P in left.items(): ends[P[0]].append(i); ends[P[-1]].append(i)
    for q in list(ends):
        two = [i for i in ends[q] if i in left]
        if len(two) != 2 or two[0] == two[1]: continue
        a, b = two; A, C = left[a], left.pop(b)
        if A[-1] != q: A.reverse()
        if C[0] != q: C.reverse()
        if A[-1] != q or C[0] != q: left[b] = C; continue
        A += C[1:]; ends[A[-1]] = [a if i == b else i for i in ends[A[-1]]]
    return list(left.values())


def borders(metres, e, small):   # -> [(province, other province or 0, points)]
    out = []
    for f in sorted((I / 'adivina-pueblos/tmp/topo').glob(f'*_{metres}.json')):
        if f.name[:2] == '20': continue
        A, G = adi.load(f.name[:2], metres); own = collections.defaultdict(list)
        for i, polys in G.items():
            for poly in polys:
                for r in poly:
                    for a in r: own[a if a >= 0 else ~a].append(i[:2])
        pair = collections.defaultdict(list)
        for k, ps in own.items():
            ps = tuple(sorted(ps))
            if len(ps) == 1 or ps[0] != ps[1]: pair[ps].append(A[k])
        for ps, L in pair.items():
            tiny = ps[0] in ('51', '52')
            for P in join(L):
                P = [world(ps[0], *q) for q in P]; xs = [p[0] for p in P]; ys = [p[1] for p in P]
                if P[0] == P[-1] and max(max(xs) - min(xs), max(ys) - min(ys)) < small and not tiny: continue
                Q = [(round(x), round(y)) for x, y in thin(P, e / 4 if tiny else e)]; Q = [q for i, q in enumerate(Q) if not i or q != Q[i - 1]]
                if len(Q) > 1: out.append((int(ps[0]), int(ps[1]) if len(ps) > 1 else 0, Q))
    return out


class Pack:
    def __init__(s): s.b = bytearray(); s.x = s.y = 0
    def n(s, v):
        while v > 127: s.b.append(v & 127 | 128); v >>= 7
        s.b.append(v)
    def p(s, x, y):
        for a, b in ((x, s.x), (y, s.y)): d = a - b; s.n(d * 2 if d >= 0 else -d * 2 - 1)
        s.x, s.y = x, y
def packed(L, B):   # the shape read by map.js: provinces with their points, then the lines
    k = Pack(); by = collections.defaultdict(list)
    for t in L: by[int(t['id'][:2])].append(t)
    k.n(len(by))
    for p, l in sorted(by.items()):
        k.n(p); k.n(len(l)); last = 0
        for t in l: n = int(t['id'][2:]); k.n(n - last); last = n; k.p(round(t['x']), round(t['y']))
    k.n(len(B))
    for a, b, P in B:
        k.n(a); k.n(b); k.n(len(P)); [k.p(*q) for q in P]
    return base64.b64encode(bytes(k.b)).decode()


WHO = '<p>Hecho por Cesio, en Valencia. <a href="mailto:hello@cesio.dev">hello@cesio.dev</a></p>'
CREDIT = WHO + '''<p>Municipios y límites: © Instituto Geográfico Nacional (CC BY 4.0). Casas: © Dirección General del Catastro, © Bizkaiko Foru Aldundia, © Gipuzkoako Foru Aldundia (CC BY-SA 4.0), © Arabako Foru Aldundia, Gobierno de Navarra.</p>
<p class="no"><button class="datos">Datos y privacidad</button></p><p class="no"><a href="/pueblos/">Todos los pueblos de España, casa a casa</a></p>'''
# the text of D2, the same as in the sheet of each village; only the last sentence is of these pages
PRIVACY = '''<dialog id="datos" aria-labelledby="datos-t"><form method="dialog"><h2 id="datos-t">Datos y privacidad</h2><button>Cerrar</button></form>
<p>Cuando enciendes una casa guardamos qué casa es, el día y si la encendiste desde la página o desde el juego. No guardamos quién eres ni las palabras que mandas con ella.</p>
<p>La luz ya no se apaga. Como no sabemos quién encendió cada casa, no podemos buscar las tuyas para borrarlas.</p>
<p>Contamos cuántas veces se abre esta página, se enciende una casa y se envía, y de dónde viene la visita (WhatsApp, TikTok, un periódico…). No sabemos quién es cada persona. Nuestro servidor usa tu dirección de internet un minuto para frenar a los robots y la borra. Las empresas que nos alojan (GitHub y Render) pueden guardarla en sus registros de seguridad.</p>
<p>Tu móvil recuerda qué día viniste. Contamos si alguien viene por primera vez o vuelve, y si han pasado días, semanas o meses. No sabemos quién.</p><p>Cuáles has encendido tú y tus ajustes se guardan solo en este aparato. El nombre del pueblo que escribes se busca en la propia página y no se envía.</p>''' + WHO + '</dialog>'


OPEN = (H / 'OPEN').exists()   # open.sh makes that file when the page opens: Google may then list the front page and the 50 provinces; the villages never from here
def css(up): return (SITE / 'map.css').read_text(encoding='utf8').strip().replace('url(overpass', f'url({up}overpass')   # inside the page: one trip less before the first picture; cesio.es loads the file
def shell(title, desc, path, pic, body, tail):
    u = URL + path; up = '../' * path.count('/')
    return f'''<!DOCTYPE html>
<html lang="es" class="n"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)}</title><meta name="description" content="{E(desc)}"><meta name="theme-color" content="#060708"><meta name="color-scheme" content="dark">{'<meta name="robots" content="noindex,follow">' if not OPEN else '<meta name="robots" content="max-image-preview:large">'}<link rel="canonical" href="{u}">
<meta property="og:type" content="website"><meta property="og:url" content="{u}"><meta property="og:locale" content="es_ES"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:image" content="{URL}compartir/{pic}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{up}icon.svg" type="image/svg+xml"><link rel="preload" href="{up}overpass.woff2" as="font" type="font/woff2" crossorigin><style>{css(up)}</style></head>
{body}
{tail.replace('@@', up)}
</html>
'''


BOX = '''<div class="busca"><input class="sign" type="text" placeholder="Escribe tu pueblo" aria-label="Escribe tu pueblo" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="false" aria-controls="hits"><ul id="hits" hidden></ul></div><p class="que">Un pueblo se enciende cuando alguien toca allí su casa. Escribe el tuyo.</p>'''
NONE = '<button class="uno sin" hidden>¿No tienes pueblo? <span>Enciende uno que esté a oscuras</span></button>'   # only on the front page


def main():
    T = towns(); by = collections.defaultdict(list); [by[t['id'][:2]].append(t) for t in T.values()]; name = {}
    for p, l in by.items(): v = adi.PROV.get(p); name[p] = dict(slug=near(l[0]['prov']), name=v[1] if v else l[0]['prov'], of=v[2] if v else 'de ' + l[0]['prov'], n=len(l), one=len(l) == 1)
    # the names as the page of the towns has them: A Coruña, Gipuzkoa, Bizkaia, Álava
    for p, a in {'20': ('Gipuzkoa', 'de Gipuzkoa'), '48': ('Bizkaia', 'de Bizkaia')}.items(): name[p].update(name=a[0], of=a[1])
    B = borders(260, 4, 12); s = packed(T.values(), B); P = {int(p): [d['name'], d['slug'], d['of']] for p, d in sorted(name.items())}
    (SITE / 'spain.js').write_text(f'// made by make_provinces.py: 8,132 municipalities and the borders of 52 provinces (© Instituto Geográfico Nacional, CC BY 4.0)\nwindow.SPAIN={{prov:{json.dumps(P, ensure_ascii=False, separators=(",", ":"))},map:"{s}"}};\n', encoding='utf8', newline='\n')
    print('spain.js', (SITE / 'spain.js').stat().st_size, 'lines', len(B), 'points', sum(len(b[2]) for b in B))
    order = sorted(name, key=lambda p: key(name[p]['name'])); href = lambda p, up='': up + (name[p]['slug'] + '/' if name[p]['one'] else f'provincia/{name[p]["slug"]}/')
    li = ''.join(f'<li><a href="{href(p)}" data-p="{int(p)}">{E(name[p]["name"])}<small></small></a></li>' for p in order)
    front = f'''<body><main class="noche" data-mapa><h1 class="wait"><span class="solo">Enciende tu pueblo</span></h1>{BOX}{NONE}<div class="mapa"><canvas role="img" aria-label="Mapa de España de noche, con un punto por cada municipio"></canvas></div></main>
<div class="mas"><p class="meta" hidden>El 5 de enero es la noche de Reyes. Ojalá no quede ningún pueblo a oscuras.</p>
<h2>¿Cuántos pueblos quedan a oscuras en tu provincia?</h2><ul class="lugares provs">{li}</ul><footer class="pie">{CREDIT}</footer>{PRIVACY}</div>
<noscript><style>.noche h1.wait{{opacity:1}}</style></noscript></body>'''
    (SITE / 'index.html').write_text(shell('Enciende tu pueblo: los 8.132 de España, de noche', 'Todos los pueblos de España están a oscuras. Escribe el tuyo, toca tu casa y enciende su luz.', '', 'espana', front, '<script src="@@spain.js"></script><script src="@@map.js"></script>'), encoding='utf8', newline='\n')
    fine = borders(70, 1, 5); n = 0
    for p, l in by.items():
        d = name[p]
        if d['one']: continue
        me = int(p); b = [x for x in fine if me in x[:2]]; l = sorted(l, key=lambda t: key(t['name'])); q = packed(sorted(l, key=lambda t: t['id']), b); o = SITE / 'provincia' / d['slug']; o.mkdir(parents=True, exist_ok=True)
        rows = ''.join(f'<li><a href="../../{t["slug"]}/" data-i="{t["id"]}">{E(t["name"])}</a></li>' for t in l)
        body = f'''<body class="prov"><main class="noche" data-mapa data-prov="{me}"><a class="up" href="../../">Toda España</a><h1 class="wait"><span class="solo">Pueblos {E(d["of"])}</span></h1>{BOX}<div class="mapa"><canvas role="img" aria-label="Mapa {E(d["of"])} de noche, con un punto por cada municipio"></canvas></div></main>
<div class="mas"><div class="acts"><button class="uno" hidden>Llévame a un pueblo {E(d["of"])} a oscuras</button><button class="foto">Descargar el mapa</button><button class="copia">Copiar la lista</button></div><p class="meta">Podéis publicar este mapa citando cesio.es/enciende y el Instituto Geográfico Nacional.</p>
<section class="on" hidden><h2>Ya tienen casas encendidas</h2><ul class="lugares"></ul></section><section class="off"><h2>Los {es(len(l))} municipios {E(d["of"])}</h2><ul class="lugares">{rows}</ul></section>
<footer class="pie">{CREDIT}</footer>{PRIVACY}</div><noscript><style>.noche h1.wait{{opacity:1}}</style></noscript></body>'''
        tail = f'<script>window.SPAIN={{prov:{{{me}:{json.dumps([d["name"], d["slug"], d["of"]], ensure_ascii=False)}}},map:"{q}"}}</script><script src="@@map.js"></script>'
        (o / 'index.html').write_text(shell(f'Pueblos {d["of"]} que siguen a oscuras', f'Los {es(len(l))} municipios {d["of"]}, de noche: cuáles tienen ya una luz y cuáles no.', f'provincia/{d["slug"]}/', d['slug'], body, tail), encoding='utf8', newline='\n'); n += 1
    if OPEN: (SITE / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{URL}{u}</loc></url>\n' for u in [''] + [f'provincia/{d["slug"]}/' for d in sorted(name.values(), key=lambda d: d['slug']) if not d['one']]) + '</urlset>\n', encoding='utf8', newline='\n')
    (H / 'provinces.json').write_text(json.dumps(name, ensure_ascii=False, indent=1), encoding='utf8'); print(n, 'pages; the heaviest', max(f.stat().st_size for f in (SITE / 'provincia').glob('*/index.html')))


if __name__ == '__main__': main()
