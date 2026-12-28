"""serve_map.py of the workshop, with /enciende/familia/ taken from pending/ while it is not finished"""
import sys, http.server
sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent.parent / 'tools'))
import serve_map as M
M.ROOTS.insert(0, ('/enciende/familia/', M.I / 'enciende/pending/familia'))
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), M.S).serve_forever()
