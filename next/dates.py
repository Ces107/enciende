"""What goes in later. Each step can be done once; if a place is not found it stops and writes nothing.
    python -X utf8 next/dates.py server     before /reyes/ is online; the server has answered `near` since 29 December: `reyes` as a source, and the nearby villages asked for by name (D1, L5-D1.md)
    python -X utf8 next/dates.py sale       when «La casa de los abuelos» can be bought (3 January or the day after): one line to /abuelos/ after the first house
    python -X utf8 next/dates.py fifth      the front page on 5 January from 12:00 to 02:00: one line that leads to /reyes/. The clock is in the page: it can go online the day before"""
import pathlib, subprocess, sys
H = pathlib.Path(__file__).resolve().parent.parent; SRC = "['wa', 'tt', 'ig', 'yt', 'g', 'press', 'link'].includes(de)"; NEW = SRC.replace("'link']", "'link', 'reyes']")
STEP = {'server': {'site/town.js': [(SRC, NEW), ("await ask('/v1/lights').catch(", "await ask('/v1/lights?near=' + T[4].map(a => a[0]).join()).catch(")], 'next/town.js': [(SRC, NEW), ("await ask('/v1/lights').catch(", "await ask('/v1/lights?near=' + T[4].map(a => a[0]).join()).catch(")], 'site/map.js': [(SRC, NEW)]},
 'fifth': {'site/map.js': [("  ask(); setTimeout(() => { if (!known) { head(); } }, 2500); setTimeout(() => { const p = box.querySelector('.que'); if (!known && p) {", """  { const p = box.querySelector('.que'), t = Date.now(); if (!one && p && t >= Date.parse('2027-01-05T12:00:00+01:00') && t < Date.parse('2027-01-06T02:00:00+01:00')) { p.replaceChildren(el('a', { href: '/reyes/', textContent: /\\/gl\\//.test(location.pathname) ? 'Esta noite veñen os Reis Magos. A que hora pasan polo teu concello?' : /\\/ca\\//.test(location.pathname) ? 'Aquesta nit venen els Reis d’Orient. A quina hora passen pel teu poble?' : /\\/va\\//.test(location.pathname) ? 'Esta nit venen els Reis d’Orient. A quina hora passen pel teu poble?' : 'Esta noche vienen los Reyes Magos. ¿A qué hora pasan por tu pueblo?' })); p.firstChild.style.cssText = 'color:var(--core);pointer-events:auto;display:inline-block;padding:10px 0'; } }
  ask(); setTimeout(() => { if (!known) { head(); } }, 2500); setTimeout(() => { const p = box.querySelector('.que'); if (!known && p && !p.firstElementChild) {""")]}}
# after the first house, one line under «Enviar esta casa»; the card of the village in the book goes below it by itself (it is put later in the same place)
SALE = [(" touched++; if (touched >= 3) { shelf(); }", " touched++; if (touched === 1) { kin(); } if (touched >= 3) { shelf(); }"),
 ("  // the book of all the villages, open at the page of this one", """  // the questions about the house of the grandparents: once a visit, only for who has lit a house
  async function kin() {
    if (FAR) { return; } await wait(CALM ? 0 : 1800); while ($('sheet') || D.body.classList.contains('playing')) { await wait(400); }
    const a = el('a', { id: 'abuelos', href: '/abuelos/?de=enciende', textContent: tr('¿Qué sabes de esa casa? 100 preguntas sobre la casa de los abuelos') }); a.style.cssText = 'display:block;width:fit-content;max-width:min(100%,360px);margin-top:8px;padding:11px 0;font-size:17px;line-height:1.3;text-align:left;color:#fff2d9;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px';
    a.onclick = () => tell('book', 'abuelos'); const card = $('libro'); (card || links).before(a); tell('shelf', 'abuelos'); if (P && view && !F.size) { fly({ x: view.x, y: view.y - (a.offsetHeight + 8) / 2 * dpr / view.z, z: view.z }, CALM ? 0 : 400); }
  }
  // the book of all the villages, open at the page of this one""")]
STEP['sale'] = {'site/town.js': SALE, 'next/town.js': SALE}
out = {}
for f, L in STEP[sys.argv[1]].items():
    s = (H / f).read_text(encoding='utf8')
    for a, b in L:
        if not 0 < s.count(a) < (3 if f.startswith('next') else 2): sys.exit(f'STOPPED, nothing written: {f}, {s.count(a)} places like {a[:70]}')
        s = s.replace(a, b)
    out[f] = s
if 'try' in sys.argv: sys.exit('every place is there')
for f, s in out.items(): (H / f).write_text(s, encoding='utf8', newline='\n'); subprocess.run(['node', '--check', str(H / f)], check=True); print(f, 'ok')
if sys.argv[1] == 'sale':   # the sentence in the other three languages
    for l in ('gl', 'ca', 'va'): (H / f'site/words/{l}.js').write_bytes((H / f'words/out/{l}.js').read_bytes()); print(l, 'ok')
