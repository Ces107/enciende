"""python tools/serve_map.py [port 8911]: /enciende/ = site/, /pueblos/ = the towns with the new data, /adivina-pueblos/, /pueblos-sumergidos/ and the rest = the front page of cesio.es (its branch «enciende» if it is on this PC). With LIGHT=1 in the environment the towns, their lists and the drowned villages are served with their line to /enciende/ on; the files themselves stay off."""
import http.server, os, sys, urllib.request
from pathlib import Path
I = Path(__file__).resolve().parents[2]; TOWN = I / 'plusUltra/state/bigidea/round-2/town'; FRONT = I / 'ces107-pages-enciende'
ROOTS = [('/enciende/', I / 'enciende/site'), ('/pueblos/pack/', TOWN / 'pack'), ('/pueblos/data.js', TOWN / 'data.js'), ('/pueblos/page.js', TOWN / 'page.js'), ('/pueblos/style.css', TOWN / 'style.css'), ('/pueblos/', I / 'pueblos'), ('/adivina-pueblos/', I / 'adivina-pueblos/site'), ('/pueblos-sumergidos/', I / 'drowned/site/pueblos-sumergidos'), ('/', FRONT if FRONT.exists() else I / 'ces107-pages')]
class S(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.woff2': 'font/woff2'}
    def translate_path(s, p):
        p = p.split('?')[0].split('#')[0]
        for a, d in ROOTS:
            if p.startswith(a):
                if d.is_file(): return str(d)
                s.directory = str(d); return super().translate_path('/' + p[len(a):])
    def do_GET(s):
        u = s.path.split('?')[0]; f = Path(s.translate_path(s.path)); f = f / 'index.html' if f.is_dir() and u.endswith('/') else f
        if os.environ.get('CI') and not u.startswith('/enciende/'):   # on GitHub's machines the rest is asked of cesio.es
            try: r = urllib.request.urlopen(urllib.request.Request('https://cesio.es' + s.path, headers={'User-Agent': 'Mozilla/5.0 look'})); b, c, k = r.read(), 200, r.headers['Content-Type']
            except Exception as e: b, c, k = str(e).encode(), 404, 'text/plain'
            s.send_response(c); s.send_header('Content-Type', k); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b); return
        if not os.environ.get('LIGHT') or not f.is_file() or not u.startswith('/pueblos'): return super().do_GET()
        t = f.read_bytes()
        if u == '/pueblos/page.js': t = t.replace(b'const LIGHT = false', b'const LIGHT = true')
        elif u.startswith('/pueblos/') and f.suffix == '.html' and u.split('/')[2] in ('provincia', 'todos'):
            sys.path.insert(0, str(TOWN)); import provinces as P; P.LIGHT = True; t = t.replace(b'</main>', P.door(u[len('/pueblos/'):]).encode() + b'</main>')
        elif u.startswith('/pueblos-sumergidos/') and f.suffix == '.html': t = t.replace(b'<a id="book"', '<p style="margin:22px 0 6px"><a href="https://cesio.es/enciende/">Enciende tu casa en el mapa de tu pueblo</a></p>'.encode() + b'<a id="book"')
        else: return super().do_GET()
        s.send_response(200); s.send_header('Content-Type', s.guess_type(str(f))); s.send_header('Content-Length', str(len(t))); s.end_headers(); s.wfile.write(t)
    def log_message(s, *a): pass
if __name__ == '__main__': http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8911), S).serve_forever()
