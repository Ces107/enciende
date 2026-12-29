"""The site as it will be, on this PC: /enciende/ = site, /pueblos/ = the published towns with the new pack. python tools/serve.py [port 8899]"""
import http.server, pathlib, sys, urllib.parse, threading
H = pathlib.Path(__file__).resolve().parent.parent; T = H.parent / 'plusUltra/state/bigidea/round-2/town'; P = H.parent / 'pueblos'
class S(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.bin': 'application/octet-stream', '.js': 'text/javascript; charset=utf-8'}
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Access-Control-Allow-Origin', '*'); self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_GET(self):
        if self.path.startswith('/pueblos/') and not P.exists(): self.send_response(302); self.send_header('Location', 'https://cesio.es' + self.path); self.end_headers(); return   # on GitHub: the published towns
        super().do_GET()
    def translate_path(self, p):
        p = urllib.parse.unquote(p.split('?')[0].split('#')[0]); r = p.lstrip('/')
        f = T / r[8:] if r.startswith('pueblos/pack/') else P / r[8:] if r.startswith('pueblos/') else H / 'site' / r[9:] if r.startswith('enciende/') else H / r
        return str(f / 'index.html' if f.is_dir() and (f / 'index.html').exists() else f)
def start(port=0): s = http.server.ThreadingHTTPServer(('127.0.0.1', port), S); threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_port
if __name__ == '__main__': http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8899), S).serve_forever()
