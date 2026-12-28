"""Which sentences of the front page and the provinces have no words yet in gl, ca, va.  python -X utf8 tools/f8_keys.py"""
import json, re
from pathlib import Path
H = Path(__file__).resolve().parents[1]
have = json.loads((H / 'words/gl.json').read_text(encoding='utf8'))
used = set(re.findall(r"say\((?:[^()']*\? )?'([^']+)'", (H / 'site/map.js').read_text(encoding='utf8')))
for m in re.findall(r"say\([^'\n]*\? '([^']+)' : '([^']+)'", (H / 'site/map.js').read_text(encoding='utf8')): used |= set(m)
used |= set(re.findall(r"""w\(l, '([^']+)'""", (H / 'make_provinces.py').read_text(encoding='utf8')))
print(len(used), 'used; without words:')
for k in sorted(used - set(have)): print('  ', k)
print('about privacy, credits, titles in the table:')
for k in have:
    if re.search(r'privacidad|Cerrar|Instituto|límites|Contamos|guardamos|dirección de internet|casa a casa|8\.132|de noche|Casas:|Hecho por', k): print('  ', k)
