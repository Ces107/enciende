"""F8, one time: turns site/map.js of this folder into the version with languages and the frame for newspapers.
    python -X utf8 tools/f8_map.py
Every change must find its place exactly once, or it stops."""
from pathlib import Path
P = Path(__file__).resolve().parents[1] / 'site/map.js'
s = P.read_text(encoding='utf8')


def r(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:90])
    s = s.replace(a, b)


# words, languages, frame
r("  const NIGHT = {", """  // the sentences: window.t comes with words/<language>.js, on the pages in Galician, Catalan and Valencian; in Spanish the key is the sentence. { x, 'de x' } of a province come from X()
  const L10 = window.LANG || 'es', W10 = L10 !== 'es' && window.t, say = (k, v) => W10 ? W10(k, v) : k.replace(/\\{([^}]+)\\}/g, (a, q) => v && q in v ? v[q] : a), X = P => ({ x: W10 ? W10(P.name) : P.name, 'de x': P.of });
  const SPOKEN = { gl: [15, 27, 32, 36], ca: [7, 8, 17, 25, 43], va: [3, 12, 46] }, HOME = L10 === 'es' ? ROOT : ROOT + L10 + '/';   // provinces with their page in that language too
  // inside the page of a newspaper (?marco=1): every link opens outside, and says that it comes from there
  const FRAME = Q.get('marco') === '1', out = h => FRAME ? h.replace(/(#.*)?$/, (a, k) => (h.includes('?') ? '&' : '?') + 'de=press' + (k || '')) : h, leave = h => { if (FRAME) { window.open(h, '_blank', 'noopener'); } else { location.href = h; } }, outside = a => { if (FRAME) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
  const NIGHT = {""")
r("if (href) { e.href = href; }", "if (href) { e.href = href; outside(e); }")
r("const hrefOf = t => t.href || ROOT + t.slug + '/', provHref = P => P.t.length > 1 ? ROOT + 'provincia/' + P.slug + '/' : ROOT + P.slug + '/';",
  "const hrefOf = t => out(t.href || ROOT + t.slug + '/'), provHref = P => out(P.t.length > 1 ? ((SPOKEN[L10] || []).includes(P.p) ? HOME : ROOT) + 'provincia/' + P.slug + '/' : ROOT + P.slug + '/');")
r("el('small', { textContent: 'Se ha encendido ' })", "el('small', { textContent: say('Se ha encendido') + ' ' })")
# the number
a = s.index("    if (one) { h1.replaceChildren(...(n ?")
b = s.index("  const darkIn = ")
s = s[:a] + """    const [u, w] = say(one ? n === 1 ? 'Queda {n} pueblo {de x} a oscuras' : 'Quedan {n} pueblos {de x} a oscuras' : n === 1 ? 'Queda {n} pueblo a oscuras' : 'Quedan {n} pueblos a oscuras', { n: '|', ...(one ? X(P) : {}) }).split('|');
    h1.replaceChildren(...(n ? [u, b, w] : [el('span', { className: 'solo', textContent: one ? say('Todos los pueblos {de x} ya tienen una casa encendida', X(P)) : say('Los {n} pueblos de España ya tienen una casa encendida', { n: num(spain()) }) })]));
  }
""" + s[b:]
r("P.t.length === 1 ? n ? 'a oscuras' : 'con luz' : n ? `${num(n)} a oscuras` : 'todos con luz'", "P.t.length === 1 ? n ? say('a oscuras') : say('con luz') : n ? say('{n} a oscuras', { n: num(n) }) : say('todos con luz')")
r("s.textContent = t.n === 1 ? '1 casa' : `${num(t.n)} casas`", "s.textContent = t.n === 1 ? say('1 casa') : say('{n} casas', { n: num(t.n) })")
r("dark.length === 1 ? 'Sigue a oscuras' : 'Siguen a oscuras'", "say(dark.length === 1 ? 'Sigue a oscuras' : 'Siguen a oscuras')")
r("textContent: '  Entrar' }", "textContent: '  ' + say('Entrar') }")
r("if (one) { if (fine) { location.href = hrefOf(w); } return; } fly(w.box, () => { location.href = provHref(w); });", "if (one) { if (fine) { leave(hrefOf(w)); } return; } if (FRAME) { leave(provHref(w)); return; } fly(w.box, () => { leave(provHref(w)); });")
r("const about = P => [P.name,", "const about = P => [X(P).x,")
# the search
r("const NO = 'No encontramos ese nombre. Prueba con el del ayuntamiento.', ERR = 'No se ha podido cargar la lista de pueblos. Comprueba la conexión y vuelve a escribir.';", "const NO = say('No encontramos ese nombre. Prueba con el del ayuntamiento.'), ERR = say('No se ha podido cargar la lista de pueblos. Comprueba la conexión y vuelve a escribir.');")
r("const link = (t, M) => t.of ? `${ROOT}${M.get(t.of).slug}/#lugar=${t.id.slice(6)}` : `${ROOT}${t.slug}/`,", "const link = (t, M) => out(t.of ? `${ROOT}${M.get(t.of).slug}/#lugar=${t.id.slice(6)}` : `${ROOT}${t.slug}/`),")
r("byId.get(t.of).n ? 'municipio con luz' : 'a oscuras' }", "byId.get(t.of).n ? say('municipio con luz') : say('a oscuras') }")
r("m.n ? m.n === 1 ? '1 casa encendida' : `${num(m.n)} casas encendidas` : 'a oscuras' })", "m.n ? m.n === 1 ? say('1 casa encendida') : say('{n} casas encendidas', { n: num(m.n) }) : say('a oscuras') })")
r("a.setAttribute('role', 'option'); return a;", "a.setAttribute('role', 'option'); return outside(a);")
r("{ location.href = rows[0].href; }", "{ leave(rows[0].href); }")
r("{ location.href = a.href; } else if (input", "{ leave(a.href); } else if (input")
# the list, the picture, the paper
r("return `${d.getDate()} de ${M[d.getMonth()]} de ${d.getFullYear()}, ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };", "const h = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; return W10 ? W10('{d} de {y}, {h}', { d: [d.getDate(), d.getMonth() + 1], y: d.getFullYear(), h }) : `${d.getDate()} de ${M[d.getMonth()]} de ${d.getFullYear()}, ${h}`; };")
r("(ROOT + (one ? `provincia/${provs.get(one).slug}/` : ''))", "(HOME + (one ? `provincia/${provs.get(one).slug}/` : ''))")
r("${known ? 'La lista actualizada está en' : 'Página'}", "${say(known ? 'La lista actualizada está en' : 'Página')}")
r("'Lista copiada'", "say('Lista copiada')", 2)
r("'No se ha podido copiar'", "say('No se ha podido copiar')")
r("done(b, 'Mapa descargado')", "done(b, say('Mapa descargado'))")
r("x.fillText('Cada punto es un municipio. Los que brillan ya tienen alguna casa encendida.', 60, 120)", "x.fillText(say('Cada punto es un municipio. Los que brillan ya tienen alguna casa encendida.'), 60, 120)")
r("'  ·  Mapa: Instituto Geográfico Nacional'", "'  ·  ' + say('Mapa: Instituto Geográfico Nacional')")
r("known ? 'Punto negro: a oscuras. Círculo: con luz. ' : ''", "known ? say('Punto negro: a oscuras. Círculo: con luz.') + ' ' : ''")
r("p.textContent = 'Un pueblo se enciende cuando alguien toca allí su casa. Ahora no podemos saber cuáles tienen luz.'", "p.textContent = say('Un pueblo se enciende cuando alguien toca allí su casa. Ahora no podemos saber cuáles tienen luz.')")
# the line that a journalist pastes: this very page with ?marco=1
r("  function picture() {", """  for (const b of $$('.pega')) { b.onclick = async () => { const text = `<iframe src="https://${site()}?marco=1" title="${say('Pueblos {de x}', X(provs.get(one)))}" width="100%" height="640" style="border:0" loading="lazy"></iframe>`; try { await navigator.clipboard.writeText(text); done(b, say('Copiado. Pégalo en el artículo')); } catch (e) { done(b, say('No se ha podido copiar')); } }; }
  function picture() {""")
r("if (OURS || !location", "if (OURS || FRAME || !location")   # a map inside an article is not somebody who has come to us: who comes from it is counted as «press»
# the language chosen by hand stays
r("  size(); new ResizeObserver", """  for (const a of $$('.lang a')) { a.addEventListener('click', () => { try { localStorage.setItem('enciende:l', a.dataset.l); } catch (e) { /* closed store */ } }); }
  size(); new ResizeObserver""")
P.write_text(s, encoding='utf8', newline='\n')
print('map.js', len(s))
