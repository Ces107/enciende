// node tools/lights_stub.mjs <port>: answers like the server of lights (GET and POST /v1/lights), in memory, for the walks on GitHub's machines. The real server stays out of this public repository
import { createServer } from 'http';
const lit = new Map();
createServer((q, r) => {
  const say = (c, o) => { r.writeHead(c, { 'Access-Control-Allow-Origin': q.headers.origin || '*', 'Access-Control-Allow-Headers': '*', 'Content-Type': 'application/json' }); r.end(JSON.stringify(o)); };
  if (q.method === 'OPTIONS') { say(200, {}); return; }
  if (!q.url.startsWith('/v1/lights')) { say(204, {}); return; }
  const one = q.url.match(/^\/v1\/lights\/([\d-]+)/); if (q.method === 'GET' && one) { const n = (lit.get(one[1]) || new Set()).size, m = (lit.get(one[1].slice(0, 5)) || new Set()).size; say(200, { n, of: 900, mun: [m, 900], full: '', bits: '' }); return; }
  if (q.method === 'GET') { say(200, { at: Date.now(), places: 8132, lit: Object.fromEntries([...lit].map(([k, v]) => [k, [v.size, 900]])) }); return; }
  let b = ''; q.on('data', x => { b += x; }).on('end', () => { const o = JSON.parse(b), s = lit.get(o.place) || new Set(); o.houses.forEach(h => s.add(h)); lit.set(o.place, s); say(200, { ok: true, mun: [s.size, 900] }); });
}).listen(Number(process.argv[2] || 8797));
