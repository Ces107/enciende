"""F8, one time: turns make_provinces.py and site/map.css of this folder into the versions with languages and the frame for newspapers.
    python -X utf8 tools/f8_pages.py"""
from pathlib import Path
H = Path(__file__).resolve().parents[1]
P = H / 'make_provinces.py'
s = P.read_text(encoding='utf8')


def r(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:90])
    s = s.replace(a, b)


r("CREDIT = WHO + '''<p>Municipios", "CREDIT = '''<p>Municipios")
r("""<p class="no"><button class="datos">Datos y privacidad</button></p><p class="no"><a href="/pueblos/">Todos los pueblos de España, casa a casa</a></p>'''""", "</p>'''.replace('</p></p>', '</p>')")
r("WHO = '<p>", """SPOKEN = {'gl': ['15', '27', '32', '36'], 'ca': ['08', '17', '25', '43', '07'], 'va': ['03', '12', '46']}   # the provinces that have their page in that language too: the same list is in map.js
CALLED = {'es': 'Castellano', 'gl': 'Galego', 'ca': 'Català', 'va': 'Valencià'}; CODE = {'es': 'es', 'gl': 'gl', 'ca': 'ca', 'va': 'ca-valencia'}; WORDS = {l: json.loads((H / f'words/{l}.json').read_text(encoding='utf8')) for l in SPOKEN}; MISSING = set()
OF = {'gl': {'15': 'da Coruña', '27': 'de Lugo', '32': 'de Ourense', '36': 'de Pontevedra'}, 'ca': {'08': 'de Barcelona', '17': 'de Girona', '25': 'de Lleida', '43': 'de Tarragona', '07': 'de les Illes Balears'}, 'va': {'03': 'd’Alacant', '12': 'de Castelló', '46': 'de València'}}
def w(l, k, **v):   # a sentence of words/table.txt in the language l; what has no words stays in Spanish and is said at the end
    t = k if l == 'es' else WORDS[l].get(k)
    if t is None: MISSING.add(k); t = k
    for a, b in v.items(): t = t.replace('{de x}' if a == 'of' else '{' + a + '}', str(b))
    return t
WHO = '<p>""")
i = s.index("# the text of D2, the same as in the sheet"); j = s.index("OPEN = (H / 'OPEN')")
s = s[:i] + '''DATA = ['Cuando enciendes una casa guardamos qué casa es, el día y si la encendiste desde la página o desde el juego. No guardamos quién eres ni las palabras que mandas con ella.', 'Contamos cuántas veces se abre esta página, se enciende una casa y se envía, y de dónde viene la visita (WhatsApp, TikTok, un periódico…). No sabemos quién es cada persona. Tu dirección de internet nos llega, como a cualquier página, y la usamos para frenar a los robots.', 'Cuáles has encendido tú y tus ajustes se guardan solo en este aparato. El nombre del pueblo que escribes se busca en la propia página y no se envía.']   # the text of D2; only the last sentence is of these pages
def who(l): return '<p>' + E(w(l, 'Hecho por Cesio, en Valencia.')) + ' <a href="mailto:hello@cesio.dev">hello@cesio.dev</a></p>'
def foot(l): return f\'\'\'<footer class="pie">{who(l)}<p>{E(w(l, CREDIT))}</p><p class="no"><button class="datos">{E(w(l, 'Datos y privacidad'))}</button></p><p class="no"><a href="/pueblos/">{E(w(l, 'Todos los pueblos de España, casa a casa'))}</a></p></footer>
<dialog id="datos" aria-labelledby="datos-t"><form method="dialog"><h2 id="datos-t">{E(w(l, 'Datos y privacidad'))}</h2><button>{E(w(l, 'Cerrar'))}</button></form>\'\'\' + ''.join(f'<p>{E(w(l, x))}</p>' for x in DATA) + who(l) + '</dialog>'


''' + s[j:]
i = s.index("WHO = '<p>"); j = s.index("DATA = [")
s = s[:i] + "CREDIT = 'Municipios y límites: © Instituto Geográfico Nacional (CC BY 4.0). Casas: © Dirección General del Catastro, © Bizkaiko Foru Aldundia, © Gipuzkoako Foru Aldundia (CC BY-SA 4.0), © Arabako Foru Aldundia, Gobierno de Navarra.'\n" + s[j:]

# the shell: language, the other languages of the same page, the frame
r("def shell(title, desc, path, pic, body, tail):\n    u = URL + path; up = '../' * path.count('/')", '''def there(l, path): return URL + ('' if l == 'es' else l + '/') + path
def shell(l, title, desc, path, pic, body, tail, also=()):   # also: the languages in which this same page exists
    u = there(l, path); up = '../' * (path.count('/') + (l != 'es')); alt = ''.join(f'<link rel="alternate" hreflang="{CODE[x]}" href="{there(x, path)}">' for x in (['es', *also] if also else []))
    # a page inside an article (?marco=1) knows it before the first picture. The front page opens in the language of the phone, or in the one chosen by hand; never a link that somebody has sent (?de=, #)
    head = "if(/[?&]marco=1/.test(location.search))document.documentElement.classList.add('marco');"
    if l == 'es' and not path: head += "else if(!location.search&&!location.hash)try{var a=localStorage.getItem('enciende:l'),n=navigator.language;a=a||(/^gl/i.test(n)?'gl':/^ca.*valencia/i.test(n)?'va':/^ca/i.test(n)?'ca':'');if(/^(gl|ca|va)$/.test(a))location.replace(a+'/')}catch(e){}"''')
r('<html lang="es" class="n">', '<html lang="{CODE[l]}" class="n">')
r('<meta charset="utf-8"><meta name="viewport"', '<meta charset="utf-8"><script>{head}</script><meta name="viewport"')
r('<link rel="canonical" href="{u}">', '<link rel="canonical" href="{u}">{alt}')
r('content="es_ES"', 'content="{"gl_ES" if l == "gl" else "es_ES" if l == "es" else "ca_ES"}"')
i = s.index("BOX = '''"); j = s.index("def main():")
s = s[:i] + """def box(l): p = E(w(l, 'Escribe tu pueblo')); return f'''<div class="busca"><input class="sign" type="text" placeholder="{p}" aria-label="{p}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="false" aria-controls="hits"><ul id="hits" hidden></ul></div><p class="que">{E(w(l, 'Un pueblo se enciende cuando alguien toca allí su casa. Escribe el tuyo.'))}</p>'''
def langs(here, others, path):   # the same page in its other languages, each with its own name
    up = '../' * (path.count('/') + (here != 'es')); return '<nav class="lang">' + ''.join(f'<a href="{up}{"" if x == "es" else x + "/"}{path or ("./" if x == "es" and not up else "")}" lang="{CODE[x]}" data-l="{x}">{CALLED[x]}</a>' for x in others) + '</nav>'
def sign(l, path): return f'<p class="firma"><a href="{there(l, path)}?de=press" target="_blank" rel="noopener">cesio.es/enciende</a> · {E(w(l, "Mapa: Instituto Geográfico Nacional"))}</p>'   # only seen inside an article


""" + s[j:]
# the front page
i = s.index("    li = ''.join("); j = s.index("    fine = borders(70, 1, 5)")
s = s[:i] + """    called = lambda l, p: name[p]['name'] if l == 'es' else w(l, name[p]['name'])
    for l in ['es', *SPOKEN]:
        up = '' if l == 'es' else '../'; my = SPOKEN.get(l, []); order = sorted(name, key=lambda p: key(called(l, p)))
        li = ''.join(f'<li><a href="{f"provincia/{name[p]["slug"]}/" if p in my else href(p, up)}" data-p="{int(p)}">{E(called(l, p))}<small></small></a></li>' for p in order)
        front = f'''<body><main class="noche" data-mapa>{langs(l, list(SPOKEN) if l == 'es' else ['es'], '')}<h1 class="wait"><span class="solo">{E(w(l, 'Enciende tu pueblo'))}</span></h1>{box(l)}<button class="uno sin" hidden>{E(w(l, '¿No tienes pueblo?'))} <span>{E(w(l, 'Enciende uno que esté a oscuras'))}</span></button><div class="mapa"><canvas role="img" aria-label="{E(w(l, 'Mapa de España de noche, con un punto por cada municipio'))}"></canvas></div>{sign(l, '')}</main>
<div class="mas"><p class="meta" hidden>{E(w(l, 'El 5 de enero es la noche de Reyes. Ojalá no quede ningún pueblo a oscuras.'))}</p>
<h2>{E(w(l, '¿Cuántos pueblos quedan a oscuras en tu provincia?'))}</h2><ul class="lugares provs">{li}</ul>{foot(l)}</div>
<noscript><style>.noche h1.wait{{opacity:1}}</style></noscript></body>'''
        o = SITE / ('' if l == 'es' else l); o.mkdir(exist_ok=True); more = '' if l == 'es' else f'<script src="@@words/{l}.js"></script>'
        (o / 'index.html').write_text(shell(l, w(l, 'Enciende tu pueblo: los 8.132 de España, de noche'), w(l, 'Todos los pueblos de España están a oscuras. Escribe el tuyo, toca tu casa y enciende su luz.'), '', 'espana', front, more + '<script src="@@spain.js"></script><script src="@@map.js"></script>', list(SPOKEN)), encoding='utf8', newline='\\n')
    (SITE / 'words').mkdir(exist_ok=True); [(SITE / f'words/{l}.js').write_text((H / f'words/out/{l}.js').read_text(encoding='utf8'), encoding='utf8', newline='\\n') for l in SPOKEN]
""" + s[j:]
# the provinces
i = s.index("        me = int(p); b = [x for x in fine"); j = s.index("    if OPEN: (SITE / 'sitemap.xml')")
s = s[:i] + """        me = int(p); b = [x for x in fine if me in x[:2]]; q = packed(sorted(l, key=lambda t: t['id']), b); mine = sorted(l, key=lambda t: key(t['name'])); also = [x for x in SPOKEN if p in SPOKEN[x]]; path = f'provincia/{d["slug"]}/'
        for g in ['es', *also]:
            of = d['of'] if g == 'es' else OF[g][p]; o = SITE / ('' if g == 'es' else g) / path; o.mkdir(parents=True, exist_ok=True); up = '../../' + ('' if g == 'es' else '../'); W = lambda k, **v: E(w(g, k, of=of, **v))
            rows = ''.join(f'<li><a href="{up}{t["slug"]}/" data-i="{t["id"]}">{E(t["name"])}</a></li>' for t in mine)
            body = f'''<body class="prov"><main class="noche" data-mapa data-prov="{me}"><a class="up" href="../../">{W('Toda España')}</a>{langs(g, [x for x in ['es', *also] if x != g], path) if also else ''}<h1 class="wait"><span class="solo">{W('Pueblos {de x}')}</span></h1>{box(g)}<div class="mapa"><canvas role="img" aria-label="{W('Mapa {de x} de noche, con un punto por cada municipio')}"></canvas></div>{sign(g, path)}</main>
<div class="mas"><div class="acts"><button class="uno" hidden>{W('Llévame a un pueblo {de x} a oscuras')}</button><button class="foto">{W('Descargar el mapa')}</button><button class="copia">{W('Copiar la lista')}</button><button class="pega">{W('Ponerlo en tu web')}</button></div><p class="meta">{W('Podéis publicar este mapa citando cesio.es/enciende y el Instituto Geográfico Nacional.')}</p>
<section class="on" hidden><h2>{W('Ya tienen casas encendidas')}</h2><ul class="lugares"></ul></section><section class="off"><h2>{W('Los {n} municipios {de x}', n=es(len(l)))}</h2><ul class="lugares">{rows}</ul></section>
{foot(g)}</div><noscript><style>.noche h1.wait{{opacity:1}}</style></noscript></body>'''
            tail = ('' if g == 'es' else f'<script src="@@words/{g}.js"></script>') + f'<script>window.SPAIN={{prov:{{{me}:{json.dumps([d["name"], d["slug"], d["of"]], ensure_ascii=False)}}},map:"{q}"}}</script><script src="@@map.js"></script>'
            (o / 'index.html').write_text(shell(g, f'Pueblos {of} que siguen a oscuras' if g == 'es' else w(g, 'Pueblos {de x}', of=of) + ' ' + w(g, 'a oscuras'), w(g, 'Los {n} municipios {de x}, de noche: cuáles tienen ya una luz y cuáles no.', n=es(len(l)), of=of), path, d['slug'], body, tail, also), encoding='utf8', newline='\\n'); n += 1
""" + s[j:]
r("for u in [''] + [f'provincia/{d[\"slug\"]}/' for d in sorted(name.values(), key=lambda d: d['slug']) if not d['one']])", "for u in [''] + [f'provincia/{d[\"slug\"]}/' for d in sorted(name.values(), key=lambda d: d['slug']) if not d['one']] + [f'{g}/' for g in SPOKEN] + [f'{g}/provincia/{name[p][\"slug\"]}/' for g in SPOKEN for p in SPOKEN[g]])")
r("    (H / 'provinces.json').write_text(", "    if MISSING: print('WITHOUT WORDS, in Spanish for now:', *sorted(MISSING), sep='\\n   ')\n    (H / 'provinces.json').write_text(")
P.write_text(s, encoding='utf8', newline='\n')

C = H / 'site/map.css'
s = C.read_text(encoding='utf8')
r(".busca{position:relative;z-index:3", """.lang{position:absolute;right:16px;top:4px;z-index:3;display:flex;gap:16px}.lang a{color:var(--say);font-size:16px;min-height:44px;display:inline-flex;align-items:center;text-underline-offset:4px;text-decoration-thickness:1px}.firma{display:none}
.busca{position:relative;z-index:3""")
r(".typing .noche .up,", ".typing .noche .up,.typing .noche .lang,.typing .noche .firma,")
r("@media print{", """.marco .mas,.marco .up,.marco .sin,.marco .lang{display:none!important}.marco .firma{display:block;font-size:14px;margin:0;padding:6px 0 10px}.marco .firma a{color:inherit;display:inline-block;padding:9px 0;text-underline-offset:3px}
@media(max-width:899px),(max-aspect-ratio:1/1){.marco .noche{height:100svh;display:flex;flex-direction:column}.marco .noche h1{--n:clamp(64px,24vw,96px)}.marco .noche .mapa{flex:1;height:auto;min-height:0}}
@media(min-width:560px) and (max-width:899px){.marco .noche{display:grid;grid-template:auto auto auto 1fr auto/minmax(236px,40%) 1fr;column-gap:12px}.marco .noche .mapa{grid-area:1/2/6/3;margin:0 -16px 0 0}.marco .noche h1{--n:92px}.marco .busca input{font-size:22px;padding-left:14px}}
@media(min-width:900px) and (min-aspect-ratio:1/1){.marco .noche{min-height:0}.marco .firma{position:absolute;left:max(40px,4vw);bottom:12px;z-index:2}.lang{right:auto;left:max(40px,4vw);top:20px}.prov .lang{left:calc(max(40px,4vw) + 150px)}.lang a{font-size:19px}}
@media print{.lang,.firma{display:none!important}""")
C.write_text(s, encoding='utf8', newline='\n')
print('done')
