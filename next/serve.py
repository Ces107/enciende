"""The site with what is in next/ on top: python next/serve.py [port 8901]"""
import http.server, pathlib, sys; H = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(H.parent / 'tools')); import serve, threading
class S(serve.S):
    def translate_path(self, p): n = p.split('?')[0]; f = H / n[10:]; return str(f) if n.startswith('/enciende/') and n[10:] and f.is_file() else super().translate_path(p)
def start(port=0): s = http.server.ThreadingHTTPServer(('127.0.0.1', port), S); threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_port
if __name__ == '__main__': http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8901), S).serve_forever()
