"""table.txt + names.txt -> gl.json, ca.json, va.json (key = the Spanish sentence), out/<language>.js for the pages, and what is missing:
    python -X utf8 words/make.py
MISSING IN THE CODE: a Spanish sentence of the table that the pages do not say any more (it was changed: write the new one in table.txt).
WITHOUT WORDS: a Spanish sentence in the pages that is not in the table. Reads the pages, changes nothing in them."""
import html, json, pathlib, re, subprocess, sys
H = pathlib.Path(__file__).resolve().parent; R = H.parent; L = ['gl', 'ca', 'va']; bad = 0
T = {}; page = ''
for b in re.split(r'\n\s*\n', (H / 'table.txt').read_text(encoding='utf8')):
    l = [x for x in b.strip().split('\n') if x and not x.startswith('#')]
    if not l: continue
    assert len(l) == 4, l
    assert l[0] not in T, l[0]; T[l[0]] = l[1:]
    want = {re.sub(r'^(de|en|del|el) ', '', p) for p in re.findall(r'\{([^}]+)\}', l[0])}
    for x in l[1:]: assert {re.sub(r'^(de|en|del|el) ', '', p) for p in re.findall(r'\{([^}]+)\}', x)} == want, l
N = {}
for l in (H / 'names.txt').read_text(encoding='utf8').splitlines():
    if l and l[0] != '#': a = l.split('|'); N[a[0]] = [a[1], a[2], a[3] or a[2]]
assert set(N) == {v['name'] for v in json.loads((R / 'provinces.json').read_text(encoding='utf8')).values()}
assert not set(N) & set(T)
F = ['site/town.js', 'site/map.js', 'site/find.js', 'site/pared.js', 'make_pages.py', 'make_provinces.py', 'make_pictures.py']; S = {f: (R / f).read_text(encoding='utf8') for f in F}; every = '\n'.join(S.values())
flat = lambda s: re.sub(r'\s+', ' ', html.unescape(s))
COMPOSED = {'He encendido la luz de {casa} en {x}.', 'Esta es {calle}', 'Este es {calle}', 'No encuentro {calle}. ¿Es {otra}?', 'Ahora toca tu casa', 'Ahora toca una casa', 'Quedan {n} pueblos a oscuras', 'Queda {n} pueblo a oscuras', 'Quedan {n} pueblos {de x} a oscuras', 'Queda {n} pueblo {de x} a oscuras', '{x} lleva {n} casa. Os gana por {k}.', '{x} lleva {n} casas. Os gana por {k}.'}   # put together by the code: only looked at by its pieces
code = flat(re.sub(r'\$?\{+(?:[^{}]|\{[^{}]*\})*\}+', '\u0001', every)); code = code + ' ' + flat(every)
for k in T:
    parts = [p for p in re.split(r'\{[^}]+\}', k)]; gone = [p for p in parts if re.search(r'\w{2,}', p) and p.strip(' .,') not in code]
    if k in COMPOSED: gone = [w for w in re.findall(r'\w{3,}', re.sub(r'\{[^}]+\}', '', k)) if w not in code]
    if gone: bad += 1; print('MISSING IN THE CODE:', k, '| not found:', gone)
# sentences of the code that nobody translated: texts between quotes or tags that look like Spanish
MONTHS = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(); have = ' '.join(T); seen = {'Diputación Foral de Álava (CC BY 4.0)', 'Gobierno de Navarra (CC BY 4.0)', 'Diputación Foral de Bizkaia (CC BY)', 'other answer', 'go new', 'off li a', 'Diputación Foral de Álava', 'Diputación Foral de Gipuzkoa', 'Diputación Foral de Bizkaia'}; word = re.compile(r'[a-záéíóúñ]{2,} [a-záéíóúñ]{1,}|^[A-ZÁÉ¿][a-záéíóúñ]{3,}')
for f in F:
    s = S[f]
    if f.endswith('.js'): s = re.sub(r'(?m)(^|\s)//.*$', '', re.sub(r'(?s)/\*.*?\*/', '', s))
    else: s = re.sub(r'(?m)(^\s*|  )# .*$', '', re.sub(r'(?s)""".*?"""', '', s))
    if f.endswith('.js'):   # any other text between quotes with two Spanish words, or one that ends the way ours do
        for q in re.findall(r"'([^'\n]{4,})'", s) + [w for t in re.findall(r'`([^`]{4,})`', s) for w in re.split(r'\$\{(?:[^{}]|\{[^{}]*\})*\}', t)]:
            q = flat(re.sub(r'<[^>]+>', ' ', q)).strip(' .,:·')
            if re.search(r'(^|\s)[a-záéíóúñA-ZÁÉ¿]{2,} [a-záéíóúñ]{2,}', q) and not re.search(r'[=;{}#$\[/]|\bpx\b|sans|Arial|use strict|button|pointer|source|server|^M?[\d. -]', q) and q not in have and q not in seen and not all(m in MONTHS for m in q.split()): seen.add(q); print('WITHOUT WORDS?', f, '|', q)
    for q in re.findall(r"textContent: '([^']+)'|(?:hint|sheet|tell|aria-label', |placeholder: |done\(b, )\(?'([^']+)'|>([^<>{}$`]{4,})<|(?:placeholder|aria-label|content)=\"([^\"{]{4,})\"", s):
        q = flat(next(x for x in q if x)).strip()
        if q and word.search(q) and not re.search(r'[=;]|\w\(|width|if path|CC BY|IGN|index|Arial', q) and q.strip(' .,') not in have and q not in seen: seen.add(q); print('WITHOUT WORDS?', f, '|', q)
for i, l in enumerate(L):
    (H / (l + '.json')).write_text(json.dumps({**{k: v[i] for k, v in T.items()}, **{k: v[i] for k, v in N.items()}}, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
(H / 'out').mkdir(exist_ok=True); prep = (H / 'prep.js').read_text(encoding='utf8')   # one file for each language, to load before town.js or map.js: the words, the prepositions and t()
for l in ['es'] + L: (H / 'out' / (l + '.js')).write_text('window.LANG=' + json.dumps(l) + ';' + ('' if l == 'es' else 'window.WORDS=' + json.dumps({k: v for k, v in json.loads((H / (l + '.json')).read_text(encoding='utf8')).items() if k != v}, ensure_ascii=False, separators=(',', ':')) + ';') + '\n' + prep, encoding='utf8', newline='\n')
print(len(T), 'sentences and', len(N), 'provinces in', ', '.join(L), '| missing in the code:', bad); sys.exit(1 if bad else 0)
