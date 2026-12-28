"""site/compartir/<x>.jpg, 1200x630: what WhatsApp shows of the front page (espana) and of each province: its dark points and the sign with its name. No light is painted: which ones are lit changes every minute.
    python make_pictures.py [slug ...]      light: Pillow, one minute for all"""
import collections, sys
from PIL import Image, ImageDraw, ImageFont
import make_provinces as M
S = 2; W, H = 1200 * S, 630 * S; O = M.SITE / 'compartir'; O.mkdir(exist_ok=True)
def font(px, w=700): f = ImageFont.truetype(str(M.H / 'src/Overpass.ttf'), round(px * S)); f.set_variation_by_axes([w]); return f


def sign(d, text, x, y, wide, big):   # the plate at the entrance of a village
    lines = [text]
    if d.textlength(text, font(big)) / S > wide - 70 and ' ' in text:
        w = text.split(' '); k = min(range(1, len(w)), key=lambda i: max(len(' '.join(w[:i])), len(' '.join(w[i:])))); lines = [' '.join(w[:k]), ' '.join(w[k:])]
    while max(d.textlength(l, font(big)) for l in lines) / S > wide - 70: big -= 2
    f = font(big); lw = max(d.textlength(l, f) for l in lines) / S; a, b = lw + 70, big * 1.08 * len(lines) + 44; y -= b / 2
    d.rounded_rectangle([x * S, y * S, (x + a) * S, (y + b) * S], 14 * S, '#f3f4ef'); d.rounded_rectangle([(x + 6) * S, (y + 6) * S, (x + a - 6) * S, (y + b - 6) * S], 9 * S, None, '#101214', 5 * S)
    for i, l in enumerate(lines): d.text(((x + 35) * S, (y + 24 + big * 1.08 * i + big * .56) * S), l, '#101214', f, anchor='lm')


def picture(name, text, pts, lines, share):
    im = Image.new('RGB', (W, H), '#060708'); d = ImageDraw.Draw(im); xs = [p[0] for l in lines for p in l[2]]; ys = [p[1] for l in lines for p in l[2]]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    left = share * W; k = min((W - left - 40 * S) / (x1 - x0), (H - 60 * S) / (y1 - y0)); ox = W - 40 * S - x1 * k - ((W - left - 40 * S) - (x1 - x0) * k) / 2; oy = (H - (y1 - y0) * k) / 2 - y0 * k
    for _, _, P in lines: d.line([(x * k + ox, y * k + oy) for x, y in P], '#2b333b', round(1.5 * S), 'curve')
    r = min(4.2, .8 + k * 5 / S) * S
    for x, y in pts: x, y = x * k + ox, y * k + oy; d.ellipse([x - r, y - r, x + r, y + r], '#7a8794')
    sign(d, text, 52, 315, 1200 * share - 40 if share > .4 else 560, 78); im.resize((1200, 630), Image.LANCZOS).save(O / f'{name}.jpg', quality=86, optimize=True)


if __name__ == '__main__':
    T = M.towns(); by = collections.defaultdict(list); [by[i[:2]].append((t['x'], t['y'])) for i, t in T.items()]; only = sys.argv[1:]
    if not only or 'espana' in only: picture('espana', 'Enciende tu pueblo', [p for l in by.values() for p in l], M.borders(260, 4, 12), .42)
    B = M.borders(70, 2, 8); import json; N = json.loads((M.H / 'provinces.json').read_text(encoding='utf8'))
    for p, l in by.items():
        n = N[p]
        if not n['one'] and (not only or n['slug'] in only): picture(n['slug'], n['name'], l, [b for b in B if int(p) in b[:2]], .46)
    print(len(list(O.glob('*.jpg'))), 'pictures')
