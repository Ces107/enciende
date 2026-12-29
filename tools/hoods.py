"""python -X utf8 tools/hoods.py <site folder> [words/table.txt]: the neighbourhoods of the big cities in town.js and find.js. Every piece must be found once, or nothing is written"""
import pathlib, sys
S = pathlib.Path(sys.argv[1]); out = {}
def ed(p, *r):
    s = p.read_text(encoding='utf8')
    for a, b in r:
        if s.count(a) != 1: sys.exit(f'{p}: {s.count(a)} times: {a[:90]}')
        s = s.replace(a, b)
    out[p] = s
ed(S / 'town.js',
("town = () => tr(isFull() ? 'Enviar el pueblo entero' : 'Enviar el pueblo')", "hood = () => place !== T[0] && place.slice(6) >= '910000', town = () => tr(hood() ? isFull() ? 'Enviar el barrio entero' : 'Enviar el barrio' : isFull() ? 'Enviar el pueblo entero' : 'Enviar el pueblo')"),
("else if (T[2] && place === T[0]) { hint(words,", "else if (T[5] && place === T[0]) { hint(words, [tr('Este es el centro de {x}.', { x: name }) + ' ', el('a', { href: '#', textContent: tr('Elige tu barrio'), style: 'white-space:nowrap', onclick: e => { e.preventDefault(); villages(); } })]); } else if (T[2] && place === T[0]) { hint(words,"),
("sheet(tr('Las aldeas de {x}', { x: T[1] }), box)", "sheet(tr(!T[5] ? 'Las aldeas de {x}' : T[5] === T[3] ? 'Los barrios de {x}' : 'Barrios y pueblos de {x}', { x: T[1] }), box)"),
("y los barrios de las ciudades. Un bloque", "y muchos barrios de las ciudades. Un bloque"),
)
ed(S / 'find.js', ("L.slice(0, 3)) { if (d > 3000)", "L.slice(0, T[5] ? 6 : 3)) { if (d > 3000)"))
NEW = """Enviar el barrio
Enviar o barrio
Enviar el barri
Enviar el barri

Enviar el barrio entero
Enviar o barrio enteiro
Enviar el barri sencer
Enviar el barri sencer

Este es el centro de {x}.
Este é o centro {de x}.
Aquest és el centre {de x}.
Este és el centre {de x}.

Elige tu barrio
Escolle o teu barrio
Tria el teu barri
Tria el teu barri

Los barrios de {x}
Os barrios {de x}
Els barris {de x}
Els barris {de x}

Barrios y pueblos de {x}
Barrios e lugares {de x}
Barris i pobles {de x}
Barris i pobles {de x}

"""
if len(sys.argv) > 2:
    t = pathlib.Path(sys.argv[2]); s = t.read_text(encoding='utf8'); k = '\nLas aldeas de {x}\n'; assert s.count(k) == 1; i = s.index(k) + 1; s = s[:i] + NEW + s[i:]
    for a, b in (('y los barrios de las ciudades. Un', 'y muchos barrios de las ciudades. Un'), ('e os barrios das cidades. Un', 'e moitos barrios das cidades. Un')): assert s.count(a) == 1, a; s = s.replace(a, b)
    a = 'i els barris de les ciutats. Un'; assert s.count(a) == 2; s = s.replace(a, 'i molts barris de les ciutats. Un'); out[t] = s
for p, s in out.items(): p.write_text(s, encoding='utf8', newline='\n')
print('done', *[p.name for p in out])
