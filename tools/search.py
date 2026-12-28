"""The search of names with the new names.js and data.js on top of the pages that are online: python tools/search.py out_prefix [live]   live: nothing is put on top"""
import sys, pathlib; H = pathlib.Path(__file__).resolve().parent.parent
from playwright.sync_api import sync_playwright
out = sys.argv[1]; live = 'live' in sys.argv; bad = 0; Q = [('cudillero', 'Cudillero'), ('ovinana', 'Oviñana'), ('novele', 'Novetl'), ('la corunia', 'Coru'), ('xativa', 'tiva'), ('cambil', 'Cambil'), ('villanueva', 'Villanueva'), ('kudiyero', 'Cudillero')]
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in ((360, 640), (1440, 900)):
        for u in ('https://cesio.es/enciende/?nosotros=1', 'https://cesio.es/pueblos/', 'https://cesio.es/pueblos/cudillero/'):
            c = b.new_context(viewport=dict(width=w, height=h), has_touch=w < 900, locale='es-ES'); g = c.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e)[:200])); g.on('response', lambda r: err.append(f'{r.status} {r.url}') if r.status > 399 and 'cesio.es' in r.url else None)
            if not live:
                for f in ('data.js', 'names.js'): c.route('**/pueblos/' + f + '*', (lambda f: lambda r: r.fulfill(path=str(H / 'site/pueblos' / f), content_type='text/javascript'))(f))
            g.goto(u); g.wait_for_timeout(2500); n = 0; res = []
            I = [i for i in g.query_selector_all('input') if i.is_visible() and (i.get_attribute('type') or 'text') in ('text', 'search')]
            if not I: res.append('no box to write in'); bad += u.endswith('cudillero/') is False
            for q, want in Q if I else []:
                I[0].focus(); I[0].fill(''); I[0].type(q, delay=25); g.wait_for_timeout(1200); t = g.evaluate("[...document.querySelectorAll(document.getElementById('hits') ? '#hits > *' : 'li,[role=option]')].filter(e => e.offsetParent).slice(0, 8).map(e => e.innerText.replace(/\\n/g, ' ')).join(' · ')"); good = want.lower() in t.lower(); n += good; res.append(f'{q}: {"ok" if good else "NO " + t[:120]}')
                if q == 'ovinana': g.screenshot(path=f'{out}-{w}-{u.split("/")[3]}{len(u)}.png')
            bad += len(err) + (len(Q) - n if I else 0); print(w, u, res, err[:4]); c.close()
    b.close()
print('faults:', bad)
