"""What goes in on a fixed day. Each step can be done once; if a place is not found it stops and writes nothing.
    python -X utf8 next/dates.py thursday   after the server's deploy: `reyes` as a source, and the nearby villages asked for by name (D1, L5-D1.md)
    python -X utf8 next/dates.py fifth      the front page on 5 January from 12:00 to 02:00: one line that leads to /reyes/. The clock is in the page: it can go online the day before"""
import pathlib, subprocess, sys
H = pathlib.Path(__file__).resolve().parent.parent; SRC = "['wa', 'tt', 'ig', 'yt', 'g', 'press', 'link'].includes(de)"; NEW = SRC.replace("'link']", "'link', 'reyes']")
STEP = {'thursday': {'site/town.js': [(SRC, NEW), ("await ask('/v1/lights').catch(", "await ask('/v1/lights?near=' + T[4].map(a => a[0]).join()).catch(")], 'next/town.js': [(SRC, NEW), ("await ask('/v1/lights').catch(", "await ask('/v1/lights?near=' + T[4].map(a => a[0]).join()).catch(")], 'site/map.js': [(SRC, NEW)]},
 'fifth': {'site/map.js': [("  ask(); setTimeout(() => { if (!known) { head(); } }, 2500); setTimeout(() => { const p = box.querySelector('.que'); if (!known && p) {", """  { const p = box.querySelector('.que'), t = Date.now(); if (!one && p && t >= Date.parse('2027-01-05T12:00:00+01:00') && t < Date.parse('2027-01-06T02:00:00+01:00')) { p.replaceChildren(el('a', { href: '/reyes/', textContent: 'Esta noche vienen los Reyes Magos. ¿A qué hora pasan por tu pueblo?' })); p.firstChild.style.cssText = 'color:var(--core);pointer-events:auto;display:inline-block;padding:10px 0'; } }
  ask(); setTimeout(() => { if (!known) { head(); } }, 2500); setTimeout(() => { const p = box.querySelector('.que'); if (!known && p && !p.firstElementChild) {""")]}}
out = {}
for f, L in STEP[sys.argv[1]].items():
    s = (H / f).read_text(encoding='utf8')
    for a, b in L:
        if not 0 < s.count(a) < (3 if f.startswith('next') else 2): sys.exit(f'STOPPED, nothing written: {f}, {s.count(a)} places like {a[:70]}')
        s = s.replace(a, b)
    out[f] = s
if 'try' in sys.argv: sys.exit('every place is there')
for f, s in out.items(): (H / f).write_text(s, encoding='utf8', newline='\n'); subprocess.run(['node', '--check', str(H / f)], check=True); print(f, 'ok')
