import json, sys, re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
DB = {}
STATE = {'down': False, 'log': []}
def walk(path, create=False):
    node = DB
    parts = [p for p in path.split('/') if p]
    for p in parts[:-1]:
        if not isinstance(node.get(p), dict):
            if not create: return None, None
            node[p] = {}
        node = node[p]
    return node, (parts[-1] if parts else None)
def getp(path):
    node = DB
    for p in [p for p in path.split('/') if p]:
        if not isinstance(node, dict) or p not in node: return None
        node = node[p]
    return node
def setp(path, val):
    parts = [p for p in path.split('/') if p]
    if not parts:
        DB.clear()
        if isinstance(val, dict): DB.update(val)
        return
    node, last = walk(path, True)
    if val is None: node.pop(last, None)
    else: node[last] = val
def ok_rule(path):
    parts = [p for p in path.split('/') if p]
    return len(parts) >= 2 and parts[0] == 'familles' and len(parts[1]) >= 20
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET,PUT,PATCH,DELETE,OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
    def _send(self, code, obj):
        b = json.dumps(obj).encode()
        self.send_response(code); self._cors(); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_OPTIONS(self):
        self.send_response(204); self._cors(); self.end_headers()
    def _path(self):
        return self.path.split('?')[0].rstrip('/').removesuffix('.json')
    def _body(self):
        n = int(self.headers.get('Content-Length') or 0)
        return json.loads(self.rfile.read(n) or b'null') if n else None
    def do_GET(self):
        p = self._path()
        if p == '/__ctl/down': STATE['down'] = True; return self._send(200, 1)
        if p == '/__ctl/up': STATE['down'] = False; return self._send(200, 1)
        if p == '/__ctl/reset': DB.clear(); return self._send(200, 1)
        if p == '/__ctl/dump': return self._send(200, DB)
        if STATE['down']: return self._send(503, {'error': 'down'})
        if not ok_rule(p): return self._send(401, {'error': 'Permission denied'})
        self._send(200, getp(p))
    def do_PUT(self):
        p = self._path()
        if STATE['down']: return self._send(503, {'error': 'down'})
        if not ok_rule(p): return self._send(401, {'error': 'Permission denied'})
        v = self._body(); setp(p, v); self._send(200, v)
    def do_PATCH(self):
        p = self._path()
        if STATE['down']: return self._send(503, {'error': 'down'})
        if not ok_rule(p): return self._send(401, {'error': 'Permission denied'})
        v = self._body() or {}
        for k, x in v.items(): setp(p + '/' + k, x)
        STATE['log'].append(list(v.keys()))
        self._send(200, v)
ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8766), H).serve_forever()
