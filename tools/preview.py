"""python -X utf8 tools/preview.py [how many]: do the live villages of cesio.es/enciende give WhatsApp and Facebook a good picture?
Asks as they do (their own names), for villages at random: the address of the picture is absolute, 1200x630 is said and true, JPEG, under 300 kB, no redirection. It only reads."""
import concurrent.futures as f, io, json, random, re, sys, urllib.request
from pathlib import Path
from PIL import Image
S = Path(__file__).resolve().parents[1] / 'site'
N = int(sys.argv[1]) if len(sys.argv) > 1 else 40
L = [p.parent.name for p in S.glob('*/index.html') if 'og:image' in p.read_text(encoding='utf8') and p.parent.name not in ('gl', 'ca', 'va', 'lugar')]
random.seed()
T = random.sample(L, min(N, len(L)))
UA = ['WhatsApp/2.23.20.0', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)']


def ask(u, ua):
    r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': ua}), timeout=40)
    return r.geturl() == u, r.headers['Content-Type'], r.read()


def one(a):
    i, slug = a; ua = UA[i % 2]; bad = []
    try:
        same, _, b = ask(f'https://cesio.es/enciende/{slug}/', ua); t = b.decode('utf8'); og = dict(re.findall(r'<meta property="og:([a-z:]+)" content="([^"]*)"', t)); p = og.get('image', '')
        if not same: bad.append('page redirected')
        if p != f'https://cesio.es/noche/{slug}.jpg': bad.append('picture ' + p)
        if (og.get('image:width'), og.get('image:height')) != ('1200', '630'): bad.append('size not said')
        if t.find('og:image') > 300000: bad.append('too far down')
        if not og.get('title') or not og.get('description'): bad.append('no title or description')
        same, kind, b = ask(p, ua)
        if not same or kind != 'image/jpeg' or len(b) > 300000 or Image.open(io.BytesIO(b)).size != (1200, 630): bad.append(f'{kind} {len(b)}')
        return slug, bad, len(b), og.get('title')
    except Exception as e: return slug, [repr(e)], 0, ''


R = list(f.ThreadPoolExecutor(6).map(one, enumerate(T)))
for s, bad, n, t in R:
    if bad: print('FAIL', s, bad)
print(len(R), 'asked,', sum(not r[1] for r in R), 'good, heaviest', max(r[2] for r in R) // 1024, 'kB; for example:', R[0][3])
