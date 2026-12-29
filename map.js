// Spain at night: one point for each of the 8,132 municipalities. A point shines when somebody has lit a house there (GET /v1/lights), more with more houses.
// Used by /enciende/, by /enciende/provincia/<x>/ and by the front page of cesio.es: any element with data-mapa that has inside an h1, a .busca and a canvas. The shape of the map is in window.SPAIN (make_provinces.py).
// If the server does not answer, no number is written anywhere.
(function () {
  'use strict';
  const D = document, me = D.currentScript.src, ROOT = me.replace(/[^/]*$/, ''), HERE = /^(localhost|127\.|\[)/.test(location.hostname), Q = new URLSearchParams(location.search), CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const box = D.querySelector('[data-mapa]'), one = Number(box.dataset.prov) || 0, cv = box.querySelector('canvas'), g = cv.getContext('2d'), h1 = box.querySelector('h1'), input = box.querySelector('.busca input'), hits = box.querySelector('.busca ul'), map = cv.parentNode;
  const $ = s => D.querySelector(s), $$ = s => [...D.querySelectorAll(s)], el = (t, o, ...k) => { const e = Object.assign(D.createElement(t), o); e.append(...k.filter(x => x != null)); return e; }, num = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // the sentences: window.t comes with words/<language>.js, on the pages in Galician, Catalan and Valencian; in Spanish the key is the sentence. { x, 'de x' } of a province come from X()
  const L10 = window.LANG || 'es', W10 = L10 !== 'es' && window.t, say = (k, v) => W10 ? W10(k, v) : k.replace(/\{([^}]+)\}/g, (a, q) => v && q in v ? v[q] : a), X = P => ({ x: W10 ? W10(P.name) : P.name, 'de x': P.of });
  const SPOKEN = { gl: [15, 27, 32, 36], ca: [7, 8, 17, 25, 43], va: [3, 12, 46] }, HOME = L10 === 'es' ? ROOT : ROOT + L10 + '/';   // provinces with their page in that language too
  // inside the page of a newspaper (?marco=1): every link opens outside, and says that it comes from there
  const FRAME = Q.get('marco') === '1', out = h => FRAME ? h.replace(/(#.*)?$/, (a, k) => (h.includes('?') ? '&' : '?') + 'de=press' + (k || '')) : h, leave = h => { if (FRAME) { window.open(h, '_blank', 'noopener'); } else { location.href = h; } }, outside = a => { if (FRAME) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
  const NIGHT = { ground: '#060708', dark: '#677380', line: '#262d34', lamp: '#ffc67d', core: '#fff2d9', say: '#b4bcc5' }, PAPER = { ground: '#fff', dark: '#000', line: '#999', lamp: '#000', core: '#000', say: '#000', paper: true };
  const FONT = 'Overpass,"Arial Narrow",Arial,sans-serif';

  // ---------- the shape
  const T = [], byId = new Map(), lines = [], provs = new Map();
  {
    const s = atob(SPAIN.map); let i = 0, x = 0, y = 0; const n = () => { let v = 0, k = 0, c; do { c = s.charCodeAt(i++); v |= (c & 127) << k; k += 7; } while (c > 127); return v; }, z = () => { const v = n(); return v & 1 ? -(v + 1) / 2 : v / 2; };
    for (let a = n(); a > 0; a--) { const p = n(), P = { p, name: SPAIN.prov[p][0], slug: SPAIN.prov[p][1], of: SPAIN.prov[p][2], t: [], lines: [], box: [1e9, 1e9, -1e9, -1e9] }; provs.set(p, P); let id = 0; for (let b = n(); b > 0; b--) { id += n(); x += z(); y += z(); const t = { id: String(p * 1000 + id).padStart(5, '0'), p, x, y, n: 0, at: 0 }; T.push(t); P.t.push(t); byId.set(t.id, t); } }
    for (let a = n(); a > 0; a--) { const p = n(), q = n(), L = { p, q, d: [] }; for (let b = n(); b > 0; b--) { x += z(); y += z(); L.d.push(x, y); } lines.push(L); for (const k of [p, q]) { const P = provs.get(k); if (P) { P.lines.push(L); for (let j = 0; j < L.d.length; j += 2) { P.box = [Math.min(P.box[0], L.d[j]), Math.min(P.box[1], L.d[j + 1]), Math.max(P.box[2], L.d[j]), Math.max(P.box[3], L.d[j + 1])]; } } } }
  }
  const ISLES = ['Canarias', -330, 9270], ALONE = [51, 52].map(p => provs.get(p)).filter(Boolean);
  const inside = (P, x, y) => { if (x < P.box[0] || y < P.box[1] || x > P.box[2] || y > P.box[3]) { return false; } let c = false; for (const L of P.lines) { const d = L.d; for (let i = 2; i < d.length; i += 2) { const y1 = d[i - 1], y2 = d[i + 1]; if ((y1 > y) !== (y2 > y) && x < (d[i] - d[i - 2]) * (y - y1) / (y2 - y1) + d[i - 2]) { c = !c; } } } return c; };
  const world = [1e9, 1e9, -1e9, -1e9]; for (const P of provs.values()) { world[0] = Math.min(world[0], P.box[0]); world[1] = Math.min(world[1], P.box[1]); world[2] = Math.max(world[2], P.box[2]); world[3] = Math.max(world[3], P.box[3]); }

  // ---------- the drawing. C = { k: pixels a unit, x, y: where the world's 0 falls }, in CSS pixels
  let W = 0, H = 0, R = 1, home = null, C = null, base = null, baseKey = '', hot = null, spot = null, run = 0, flight = null, paper = false;
  const wide = () => innerWidth >= 900 && innerWidth >= innerHeight;
  function fit(b, w, h, p) { const k = Math.min((w - p[1] - p[3]) / (b[2] - b[0]), (h - p[0] - p[2]) / (b[3] - b[1])); return { k, x: p[3] + (w - p[1] - p[3] - (b[2] - b[0]) * k) / 2 - b[0] * k, y: p[0] + (h - p[0] - p[2] - (b[3] - b[1]) * k) / 2 - b[1] * k }; }
  function size() {
    if (!map.clientWidth) { return; } W = map.clientWidth; H = map.clientHeight; R = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(W * R); cv.height = Math.round(H * R);
    const left = wide() ? Math.min(innerWidth * .33, 470) + Math.max(40, innerWidth * .04) : 0, pad = one ? wide() ? [40, 48, 40, left + 60] : [22, 22, 22, 22] : wide() ? [30, 40, 30, left - 30] : [16, 10, 14, 10];
    home = fit(world, W, H, pad); if (wide() && !one) { home.x += (W - pad[1]) - (world[2] * home.k + home.x); } C = home; baseKey = ''; flight = null; paint();
  }
  const dot = k => clamp(.42 + k * 7, .6, one ? 2.4 : 1.25);   // radius of a dark village
  let spr = null; function sprite() { if (spr) { return spr; } spr = el('canvas', { width: 128, height: 128 }); const c = spr.getContext('2d'), r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,214,150,.95)'); r.addColorStop(.12, 'rgba(255,198,125,.62)'); r.addColorStop(.32, 'rgba(255,176,92,.2)'); r.addColorStop(.62, 'rgba(255,160,80,.055)'); r.addColorStop(1, 'rgba(255,150,70,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); return spr; }
  function still(c, C, w, h, S) {   // borders and dark villages: they change only when the map moves
    c.fillStyle = S.ground; c.fillRect(0, 0, w, h); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = S.line; c.lineWidth = one ? 1.4 : 1; c.beginPath();
    for (const L of lines) { const d = L.d; c.moveTo(d[0] * C.k + C.x, d[1] * C.k + C.y); for (let i = 2; i < d.length; i += 2) { c.lineTo(d[i] * C.k + C.x, d[i + 1] * C.k + C.y); } } c.stroke();
    const r = dot(C.k); c.fillStyle = S.dark; c.beginPath(); for (const t of T) { if (S.paper && t.n) { continue; } const x = t.x * C.k + C.x, y = t.y * C.k + C.y; if (x < -4 || y < -4 || x > w + 4 || y > h + 4) { continue; } if (r < .9) { c.rect(x - r, y - r, r * 2, r * 2); } else { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } } c.fill();
    if (!one) { c.fillStyle = S.say; c.font = `400 15px ${FONT}`; c.textBaseline = 'middle'; c.fillText(ISLES[0], ISLES[1] * C.k + C.x, ISLES[2] * C.k + C.y); for (const P of ALONE) { const t = P.t[0]; c.fillText(P.name, t.x * C.k + C.x + 9, t.y * C.k + C.y + 2); } }
  }
  function lights(c, C, w, h, S, now) {   // -> is anything still changing?
    const r = dot(C.k); let more = false; if (S.paper) { c.strokeStyle = '#000'; c.lineWidth = 1; for (const t of T) { if (t.n) { c.beginPath(); c.arc(t.x * C.k + C.x, t.y * C.k + C.y, r + 1, 0, 7); c.stroke(); } } return false; }
    const s = sprite(), on = []; c.globalCompositeOperation = 'lighter';
    for (const t of T) {
      if (!t.n) { continue; } const age = now - t.at; if (age < 0) { more = true; continue; } const x = t.x * C.k + C.x, y = t.y * C.k + C.y; if (x < -60 || y < -60 || x > w + 60 || y > h + 60) { continue; }
      const u = CALM ? 1 : clamp(age / 900, 0, 1), m = Math.log2(1 + t.n), q = r * (t.all ? one ? 2.6 : 3.2 : Math.min(1 + .11 * m, 1.9)), G = r * (one ? 4.6 : 4) * (t.all ? 5 : Math.min(1 + .3 * m, 3.6)) * (1 + (t.fresh ? 3 * (1 - u) * (1 - u) : 0)); if (u < 1) { more = true; }
      c.globalAlpha = Math.min(1, u * 4) * (t.fresh && u < 1 ? 1 : .85); c.drawImage(s, x - G, y - G, G * 2, G * 2); on.push(x, y, q * Math.min(1, .3 + u));
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = S.core; c.beginPath(); for (let i = 0; i < on.length; i += 3) { const q = on[i + 2]; c.moveTo(on[i] + q, on[i + 1]); c.arc(on[i], on[i + 1], q, 0, 7); } c.fill(); nameLit(c, C, w, h, S); return more;
  }
  function nameLit(c, C, w, h, S) {   // the names of the villages with a light, the ones with more houses first, where they fit
    const L = T.filter(t => t.n && t.name && t !== spot && (one || t.all)).sort((a, b) => b.n - a.n).slice(0, w > 800 ? 60 : 24), had = []; c.font = `400 15px ${FONT}`; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const t of L) { const x = t.x * C.k + C.x, y = t.y * C.k + C.y, W1 = c.measureText(t.name).width, R1 = 9; for (const [a, b] of [[x + R1, y], [x - R1 - W1, y], [x - W1 / 2, y - 16], [x - W1 / 2, y + 17]]) { const q = [a - 3, b - 10, a + W1 + 3, b + 10]; if (a < 12 || a + W1 > w - 12 || q[1] < 0 || q[3] > h || had.some(o => o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1]) || L.some(o => { const u = o.x * C.k + C.x, v = o.y * C.k + C.y; return o !== t && u > q[0] - 3 && u < q[2] + 3 && v > q[1] && v < q[3]; })) { continue; } had.push(q); c.strokeStyle = S.ground; c.lineWidth = 4; c.strokeText(t.name, a, b); c.fillStyle = S.core; c.fillText(t.name, a, b); break; } }
  }
  let drawn = 0; function frame(now) {
    run = 0; drawn = drawn || performance.now(); let more = false; if (flight) { const u = clamp((now - flight.t) / flight.ms, 0, 1), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, a = flight.a, b = flight.b, k = a.k * Math.pow(b.k / a.k, e), m = b.k === a.k ? e : (k - a.k) / (b.k - a.k); C = { k, x: a.x + (b.x - a.x) * m, y: a.y + (b.y - a.y) * m }; more = u < 1; if (u >= 1) { const d = flight.done; flight = null; if (d) { d(); } } }
    const S = paper ? PAPER : NIGHT, key = [C.k, C.x, C.y, W, H, R, paper].join(); if (key !== baseKey && !more) { base = base || D.createElement('canvas'); base.width = cv.width; base.height = cv.height; const c = base.getContext('2d'); c.setTransform(R, 0, 0, R, 0, 0); still(c, C, W, H, S); baseKey = key; }
    g.setTransform(1, 0, 0, 1, 0, 0); if (key === baseKey) { g.drawImage(base, 0, 0); g.setTransform(R, 0, 0, R, 0, 0); } else { g.setTransform(R, 0, 0, R, 0, 0); still(g, C, W, H, S); }
    if (hot) { g.strokeStyle = NIGHT.say; g.lineWidth = 1.6; g.beginPath(); for (const L of hot.lines) { const d = L.d; g.moveTo(d[0] * C.k + C.x, d[1] * C.k + C.y); for (let i = 2; i < d.length; i += 2) { g.lineTo(d[i] * C.k + C.x, d[i + 1] * C.k + C.y); } } g.stroke(); }
    if (lights(g, C, W, H, S, now)) { more = true; }
    for (const t of new Set([spot, ...[...plates].map(p => p.ring && p.t)])) { if (t) { const r = dot(C.k) + 6; g.strokeStyle = NIGHT.core; g.lineWidth = 2; g.beginPath(); g.arc(t.x * C.k + C.x, t.y * C.k + C.y, r, 0, 7); g.stroke(); } }
    for (const p of plates) { p.place(); } if (more) { paint(); }
  }
  function paint() { if (!run) { run = requestAnimationFrame(frame); } }

  // ---------- the white plates with a name, over the map
  const plates = new Set();
  function plate(t, text, cls, href, below) {
    const e = el(href ? 'a' : 'span', { className: 'plate ' + cls }, ...[].concat(text)); if (href) { e.href = href; outside(e); } else { e.setAttribute('aria-hidden', 'true'); } map.append(e); const w = e.offsetWidth, h = e.offsetHeight;
    const p = { e, t, place() { const x = t.x * C.k + C.x, y = t.y * C.k + C.y, up = below ? 14 : -h - 13; e.style.transform = `translate(${clamp(x - w / 2, 4, W - w - 4).toFixed(1)}px,${(y + up < 2 && !below ? y + 14 : y + up).toFixed(1)}px)`; }, off() { plates.delete(p); e.remove(); } }; plates.add(p); p.place(); return p;
  }

  // ---------- names and addresses, from the list of /pueblos/ (t.slug: 27 towns have a new name and keep their old address)
  let names = null; function getNames() {
    if (!names) {
      names = new Promise((ok, no) => { if (window.TownData) { ok(); return; } const s = el('script', { src: (HERE ? '' : 'https://cesio.es') + '/pueblos/data.js', onload: ok, onerror: () => no(new Error('data.js')) }); D.head.append(s); }).then(() => TownData.list()).then(l => {
        for (const t of l) { const m = byId.get(t.id); if (m) { m.name = t.name.charAt(0).toUpperCase() + t.name.slice(1); m.slug = t.slug; } } return new Map(l.map(t => [t.id, t]));
      }); names.catch(() => { names = null; });
    } return names;
  }
  if (one) { for (const a of $$('.off [data-i]')) { const t = byId.get(a.dataset.i); if (t) { t.name = a.textContent; t.href = a.href; t.li = a.parentNode; } } }
  const hrefOf = t => out(t.href || ROOT + t.slug + '/'), provHref = P => out(P.t.length > 1 ? ((SPOKEN[L10] || []).includes(P.p) ? HOME : ROOT) + 'provincia/' + P.slug + '/' : ROOT + P.slug + '/');

  // ---------- the lights
  let api = 'https://gamekit-api.onrender.com', known = false, first = true, live = 0; if (HERE) { try { if (Q.get('api')) { sessionStorage.setItem('enciende:api', Q.get('api')); } api = sessionStorage.getItem('enciende:api') || api; } catch (e) { /* private window */ } }
  let fakeN = Number(Q.get('n') || 40); function fake() { const lit = {}; let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, L = [...T].sort((a, b) => a.id < b.id ? -1 : 1).map(t => [rnd(), t]).sort((a, b) => a[0] - b[0]); for (const [, t] of L.slice(0, Math.ceil(fakeN * T.length / 8132))) { lit[t.id] = [Math.ceil(Math.pow(rnd(), 5) * 400), 900]; } fakeN += 3; return { at: '', places: 8132, lit }; }
  async function ask() {
    clearTimeout(live); live = setTimeout(ask, 30000); if (D.hidden && known) { return; }
    try { let j; if (api === 'fake') { j = fake(); } else { const stop = new AbortController(), z = setTimeout(() => stop.abort(), 12000), r = await fetch(api + '/v1/lights', { signal: stop.signal }); clearTimeout(z); if (!r.ok) { throw new Error(r.status); } j = await r.json(); } if (!j || typeof j.lit !== 'object' || !j.lit) { throw new Error('other answer'); } take(j); } catch (e) { if (!known) { head(); } }
  }
  // the village where this person has just lit a house: town.js leaves { "33021": [lit, of, Date.now()] } with the numbers of the server's answer, because the list of the whole country is up to 30 s older
  function just() { try { const o = JSON.parse(localStorage.getItem('enciende:just') || '{}'), r = {}; for (const id in o) { if (Date.now() - o[id][2] < 600000) { r[id] = o[id]; } } return r; } catch (e) { return {}; } }
  const called = new Set(); function sayName(t) { const show = () => { if (!t.name || D.hidden || plates.size > 1) { return; } const p = plate(t, [el('small', { textContent: say('Se ha encendido') + ' ' }), t.name], 'go new', hrefOf(t)); p.ring = true; paint(); setTimeout(() => { p.off(); paint(); }, 5000); }; if (t.name) { show(); } else { getNames().then(show, () => null); } }
  function take(j) {
    const now = performance.now(), born = [], own = just(); for (const id in own) { if (byId.has(id) && !((j.lit[id] || [0])[0] >= own[id][0])) { j.lit[id] = own[id]; } }
    for (const id in j.lit) { const t = byId.get(id), n = Number(j.lit[id][0]) || 0; if (!t || n < 1) { continue; } if (!t.n) { born.push(t); } else { t.n = n; } t.want = n; t.of = Number(j.lit[id][1]) || 0; t.all = n >= Number(j.lit[id][1]) && n > 1; }
    if (first) { for (const t of born) { t.n = t.want; t.at = CALM ? now : now + Math.random() * 1100; if (own[t.id] && !called.has(t.id)) { called.add(t.id); t.fresh = true; t.at = now + 1500; setTimeout(sayName, 1700, t); } } first = false; } else { born.forEach((t, i) => { if (i > 60) { t.n = t.want; t.at = now; } else { setTimeout(light, i * Math.min(2600, 27000 / born.length), t); } }); }   // the new ones of these 30 seconds, one after another
    known = true; { const p = box.querySelector('.que'); if (p && p.dataset.was) { p.textContent = p.dataset.was; delete p.dataset.was; } } count(); paint(); if (jump) { jump = false; toDark(); }
  }
  let jump = !one && location.hash === '#primera';   // «Otro pueblo a oscuras», from a village: straight to another one still dark, and the button «back» does not stop here
  async function toDark() { const L = T.filter(t => !t.n), t = L[Math.floor(Math.random() * L.length)]; if (!t) { return; } try { if (!t.name) { await getNames(); } location.replace(hrefOf(t) + '#primera'); } catch (e) { /* no list of names: the front page stays, with its link */ } }
  function light(t) { if (t.n) { return; } t.n = t.want; t.at = performance.now(); t.fresh = true; count(); paint(); sayName(t); }

  // ---------- the words
  const left = L => L.filter(t => !t.n).length, spain = () => T.length;
  function head() {
    h1.classList.remove('wait'); if (!known) { return; } const L = T, n = left(L), P = one && provs.get(one), b = el('b', { textContent: num(n) });
    const [u, w] = say(one ? n === 1 ? 'Queda {n} pueblo {de x} a oscuras' : 'Quedan {n} pueblos {de x} a oscuras' : n === 1 ? 'Queda {n} pueblo a oscuras' : 'Quedan {n} pueblos a oscuras', { n: '|', ...(one ? X(P) : {}) }).split('|');
    h1.replaceChildren(...(n ? [u, b, w] : [el('span', { className: 'solo', textContent: one ? say('Todos los pueblos {de x} ya tienen una casa encendida', X(P)) : say('Los {n} pueblos de España ya tienen una casa encendida', { n: num(spain()) }) })]));
  }
  // «Ya hay un pueblo entero encendido: Albatera», only when the server says so
  let fulls = null, told = ''; function full() {
    const L = T.filter(t => t.all && t.n && (!one || t.p === one) && !race), key = L.map(t => t.id).join(); if (key === told) { return; } told = key; if (!L.length) { if (fulls) { fulls.remove(); fulls = null; } return; }
    const show = () => { if (key !== told) { return; } const N = L.filter(t => t.name).sort((a, b) => a.name.localeCompare(b.name, 'es')); if (!N.length) { return; } if (!fulls) { fulls = el('p', { className: 'que llenos' }); fulls.style.cssText = 'font-size:17px;line-height:1.3;margin:8px 0 0;max-width:470px;color:#fff2d9;text-wrap:pretty' + (wide() ? ';margin-top:56px;pointer-events:auto' : ''); box.querySelector('.que').after(fulls); } const [a, b] = say(L.length === 1 ? 'Ya hay un pueblo entero encendido: {x}' : 'Ya hay {n} pueblos enteros encendidos: {x}', { n: num(L.length), x: '|' }).split('|'), some = N.slice(0, 5); fulls.replaceChildren(a, ...some.flatMap((t, i) => [i ? ', ' : '', outside(el('a', { href: hrefOf(t), textContent: t.name, style: 'color:#ffc67d;display:inline-block;padding:10px 0;margin:-10px 0;text-underline-offset:4px;text-decoration-thickness:1px' }))]), N.length > 5 ? '…' : '', b || ''); paint(); }; if (one && L.every(t => t.name)) { show(); } else { getNames().then(show, () => null); }
  }
  // the race: the towns with most light, how many houses and how many are missing. Only numbers of houses, never who
  // their place is kept from the first moment, with empty rows: what stands below must not move under a finger
  let race = null, rows_ = new Map(); const many = innerHeight < (wide() ? 860 : 720) ? 3 : 5; function room() {
    const q = box.querySelector('.que'); if (one || FRAME || !q || !location.pathname.includes('/enciende/')) { return; } race = el('ol', { className: 'carrera' }); q.after(race); D.head.append(el('style', { textContent: '.carrera{position:relative;z-index:2;list-style:none;margin:10px 0 0;padding:0;max-width:470px}.carrera a{display:grid;grid-template-columns:1fr auto;align-items:baseline;gap:0 12px;min-height:44px;padding:9px 0 0;color:#fff2d9;text-decoration:none;line-height:1.15}.carrera b{font-weight:700;font-size:20px;letter-spacing:-.01em}.carrera span{font-size:17px;color:#ffc67d;font-weight:700;font-feature-settings:"tnum"}.carrera small{font-size:15px;font-weight:400;color:#b4bcc5;margin-left:5px}.carrera i{grid-column:1/3;height:3px;background:#262d34;margin-top:5px}.carrera i::before{content:"";display:block;height:3px;width:max(5px,var(--w));background:#ffc67d;box-shadow:0 0 12px 1px rgba(255,190,110,.6);transition:width 1.2s}.typing .carrera{display:none}@media(min-width:900px) and (min-aspect-ratio:1/1){.noche{--b:calc(clamp(56px,12vh,130px) + clamp(110px,11.4vw,190px))}.carrera{position:absolute;left:max(40px,4vw);width:min(28vw,420px);margin:0;top:calc(var(--b) + 252px)}.noche .carrera~.sin{top:calc(var(--b) + 266px + var(--r)*44px)}}@media print{.carrera{display:none}}.carrera .vacia{visibility:hidden}' })); q.textContent = say('Toca las casas de tu pueblo y se encienden. Estos van por delante:'); box.style.setProperty('--r', many); for (const b of $$('.uno')) { b.hidden = false; b.style.visibility = 'hidden'; }
    race.append(...Array.from({ length: many }, () => { const l = el('li', { className: 'vacia' }, el('a', {}, el('b', { textContent: '\u00a0' }), el('span', { textContent: '\u00a0' }), el('i'))); l.setAttribute('aria-hidden', 'true'); return l; }));
  }
  function ahead() {
    if (!race) { return; } const L = T.filter(t => t.n > 1 && t.of).sort((a, b) => b.n - a.n || a.of - b.of).slice(0, many); if (L.length < 3) { race.style.visibility = 'hidden'; return; }
    getNames().then(() => {
      race.style.visibility = '';
      box.style.setProperty('--r', L.length); const was = new Map([...race.children].map(e => [e, e.getBoundingClientRect().top])); race.replaceChildren(...L.map(t => { let r = rows_.get(t.id); if (!r) { const b = el('b', { textContent: t.name }), n = el('span'), bar = el('i'), a = outside(el('a', { href: hrefOf(t) }, b, n, bar)); r = { li: el('li', {}, a), n, bar }; rows_.set(t.id, r); } r.n.replaceChildren(num(t.n), ' ', el('small', { textContent: t.all ? say('entero encendido') : say(t.of - t.n === 1 ? 'falta {n}' : 'faltan {n}', { n: num(t.of - t.n) }) })); r.bar.style.setProperty('--w', (100 * t.n / t.of).toFixed(2) + '%'); return r.li; }));
      if (!CALM) { for (const [e, y] of was) { const d = y - e.getBoundingClientRect().top; if (d && e.isConnected && e.animate) { e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.3,0,.2,1)' }); } } } full();
    }, () => null);
  }
  const darkIn = (P, n) => P.t.length === 1 ? n ? say('a oscuras') : say('con luz') : n ? say('{n} a oscuras', { n: num(n) }) : say('todos con luz');
  function count() {
    if (!known) { return; } head(); full(); ahead(); for (const b of $$('.uno')) { b.hidden = !left(T); b.style.visibility = ''; }
    if (one) { sortList(); } else { for (const a of $$('.provs a')) { const P = provs.get(Number(a.dataset.p)), n = left(P.t); a.lastChild.textContent = darkIn(P, n); } }
  }
  function sortList() {   // the page of a province: what has a light goes to its own list
    const on = $('.on'), off = $('.off'), L = $$('.lugares li'), order = T.filter(t => t.li).sort((a, b) => a.li.o - b.li.o); if (order[0] && order[0].li.o === undefined) { L.forEach((x, i) => { x.o = i; }); order.sort((a, b) => a.li.o - b.li.o); }
    const lit = order.filter(t => t.n).sort((a, b) => b.n - a.n), dark = order.filter(t => !t.n); for (const t of lit) { let s = t.li.querySelector('small'); if (!s) { t.li.firstChild.append(' ', s = el('small')); } s.style.color = t.all ? '#ffc67d' : ''; s.textContent = t.all ? say('entero encendido') : t.n === 1 ? say('1 casa') : say('{n} casas', { n: num(t.n) }); }
    on.querySelector('ul').replaceChildren(...lit.map(t => t.li)); off.querySelector('ul').replaceChildren(...dark.map(t => t.li)); on.hidden = !lit.length; off.hidden = !dark.length; off.querySelector('h2').textContent = say(dark.length === 1 ? 'Sigue a oscuras' : 'Siguen a oscuras');
  }

  // ---------- touching the map
  let tag = null; const clear = () => { if (tag) { tag.off(); tag = null; } hot = spot = null; };
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - C.x) / C.k, (e.clientY - r.top - C.y) / C.k]; };
  function provAt(x, y) {   // inside its borders; a small one in the sea, by its name too; otherwise the nearest within 24 pixels
    for (const P of provs.values()) { if (inside(P, x, y)) { return P; } }
    const q = 1 / C.k, near = P => Math.abs(y - P.t[0].y), names = [...ALONE].filter(P => x > P.t[0].x - 20 * q && x < P.t[0].x + 68 * q && near(P) < 22 * q).sort((a, b) => near(a) - near(b)); if (names.length) { return names[0]; }   // Ceuta and Melilla: 16 points apart on a phone
    let best = 24 / C.k, w = null; for (const t of T) { const d = Math.hypot(t.x - x, t.y - y); if (d < best) { best = d; w = provs.get(t.p); } } return w;
  }
  function townAt(x, y, px) { let best = px / C.k, w = null; for (const t of T) { const d = Math.hypot(t.x - x, t.y - y); if (d < best) { best = d; w = t; } } return w; }
  const about = P => [X(P).x, ...(known ? [el('small', { textContent: '  ' + darkIn(P, left(P.t)) })] : [])];
  function look(e, fine) {
    const [x, y] = at(e); if (one) { const t = townAt(x, y, 26); if (t === spot) { return t; } clear(); if (t) { spot = t; tag = plate(t, fine ? t.name : [t.name, el('small', { textContent: '  ' + say('Entrar') })], fine ? 'say' : 'go', fine ? '' : hrefOf(t)); } paint(); return t; }
    const P = provAt(x, y); if (P === hot) { return P; } clear(); if (P) { hot = P; tag = plate({ x: (P.box[0] + P.box[2]) / 2, y: P.box[1] }, about(P), 'prov'); } paint(); return P;
  }
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !flight) { const w = look(e, true); cv.style.cursor = w ? 'pointer' : 'default'; } }); cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !flight) { clear(); paint(); } });
  let kind = 'mouse'; cv.addEventListener('pointerdown', e => { kind = e.pointerType; });
  cv.addEventListener('click', e => { if (flight) { return; } const fine = kind === 'mouse', w = look(e, fine); if (!w) { return; } if (one) { if (fine) { leave(hrefOf(w)); } return; } if (FRAME) { leave(provHref(w)); return; } fly(w.box, () => { leave(provHref(w)); }); });
  function fly(b, done) { if (CALM) { done(); return; } const m = Math.max(b[2] - b[0], b[3] - b[1], 260) * .08; flight = { a: C, b: fit([b[0] - m, b[1] - m, b[2] + m, b[3] + m], W, H, wide() ? [40, 48, 40, W * .36] : [20, 16, 20, 16]), t: performance.now(), ms: 520, done }; baseKey = ''; paint(); }
  addEventListener('pageshow', e => { if (e.persisted) { clear(); flight = null; C = home; baseKey = ''; paint(); ask(); } });
  for (const b of $$('.uno')) {
    b.onclick = async () => {
      const L = T.filter(t => !t.n), t = L[Math.floor(Math.random() * L.length)]; if (!t) { return; } if (!t.name) { try { await getNames(); } catch (e) { return; } } const go = () => { location.href = hrefOf(t) + '#primera'; }; if (CALM) { go(); return; }
      box.scrollIntoView({ behavior: 'smooth', block: 'start' }); clear(); await new Promise(r => setTimeout(r, scrollY > 40 ? 450 : 60)); spot = t; const p = plate(t, t.name, 'say'); paint(); const r = one ? 160 : 420; setTimeout(() => fly([t.x - r, t.y - r, t.x + r, t.y + r], () => setTimeout(() => { p.off(); go(); }, 420)), 260);
    };
  }

  // ---------- write your village
  const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  let rows = [], cur = -1, turn = 0, near = false; const LIKE = say('No encontramos ese nombre. ¿Es uno de estos?'), NO = say('No encontramos ese nombre. Prueba con el del ayuntamiento.'), ERR = say('No se ha podido cargar la lista de pueblos. Comprueba la conexión y vuelve a escribir.');
  const link = (t, M) => out(t.of ? `${ROOT}${M.get(t.of).slug}/#lugar=${t.id.slice(6)}` : `${ROOT}${t.slug}/`), open = y => { hits.hidden = !y; input.setAttribute('aria-expanded', String(!!y)); };
  const both = (a, b) => a === b ? a : `${a}, ${b}`;
  async function find() {
    const q = input.value.trim(), n = ++turn; if (!q) { rows = []; open(false); return; } let M, L; try { M = await getNames(); L = await TownData.find(q); } catch (e) { if (n === turn) { rows = []; hits.replaceChildren(el('li', {}, el('p', { textContent: ERR }))); open(true); } return; } if (n !== turn) { return; }
    if (one) { const p = String(one).padStart(2, '0'); L = [...L.filter(t => t.id.startsWith(p)), ...L.filter(t => !t.id.startsWith(p))]; } L = L.slice(0, wide() ? 7 : 6); cur = -1;
    const up = s => s.charAt(0).toUpperCase() + s.slice(1), k = flat(q.split(/[,(]/)[0]), by = t => !t.of && !flat(t.name).includes(k) && (t.alt || []).find(a => flat(a).includes(k));   // found by its main town or by another name: that name is the one shown
    rows = L.map((t, i) => { const m = byId.get(t.id), other = by(t), a = el('a', { href: link(t, M), id: 'h' + i }, el('span', {}, el('b', { textContent: up(other || t.name) }), el('small', { textContent: t.of ? (window.TownNames && TownNames.holding && TownNames.holding(t, q) ? say('incluye {x}', { x: TownNames.holding(t, q) }) + '. ' : '') + (t.district && !t.district.includes(t.name) ? t.district + ', ' : '') + both(t.ofName, t.prov) : other ? both(up(t.name), t.prov) : t.prov })), known && t.of && byId.has(t.of) ? el('i', { textContent: byId.get(t.of).n ? say('su municipio tiene luz') : say('a oscuras') }) : known && m ? el('i', { className: m.n ? 'on' : '', textContent: m.n ? m.all ? say('entero encendido') : m.n === 1 ? say('1 casa encendida') : say('{n} casas encendidas', { n: num(m.n) }) : say('a oscuras') }) : null); a.setAttribute('role', 'option'); return outside(a); });
    const T1 = k.split(' '), has = t => [t.name, t.ofName, ...(t.alt || []), ...(t.keys || []), ...(t.part || []), ...(t.zone || []), ...(t.holds || [])].some(a => { const f = a ? flat(a) : ''; return f.includes(k) || T1.every(x => f.includes(x)) || (k2 !== k && f === k2); }), k2 = window.TownNames && TownNames.bareOf ? TownNames.bareOf(k) : k; near = L.length > 0 && !L.some(has);   // only names that look like it: it is said, and Enter opens none by itself
    hits.replaceChildren(...(rows.length ? [...(near ? [el('li', {}, el('p', { textContent: LIKE }))] : []), ...rows.map(a => el('li', {}, a))] : [el('li', {}, el('p', { textContent: NO }))])); open(true); if (goWhen && rows[0] && (L[0].keys || []).some(x => x === k || x === k.replace(/^(el|la|los|las|a|o|as|os|l) /, ''))) { leave(rows[0].href); }   // Enter before the answers came: only the very same name opens by itself
  }
  let goWhen = false; const mark = i => { cur = rows.length ? (i + rows.length) % rows.length : -1; rows.forEach((a, k) => a.setAttribute('aria-selected', String(k === cur))); input.setAttribute('aria-activedescendant', cur < 0 ? '' : 'h' + cur); };
  input.oninput = () => { goWhen = false; find(); }; input.onfocus = () => { D.body.classList.toggle('typing', !wide()); if (!wide()) { scrollTo(0, 0); size(); } getNames().then(() => TownData.villages()).catch(() => null); if (input.value) { find(); } };
  input.onblur = () => setTimeout(() => { if (D.activeElement && hits.contains(D.activeElement)) { return; } open(false); if (D.body.classList.contains('typing')) { D.body.classList.remove('typing'); size(); } }, 180);
  input.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mark(cur < 0 && e.key === 'ArrowUp' ? -1 : cur + (e.key === 'ArrowDown' ? 1 : -1)); } else if (e.key === 'Escape') { input.value = ''; open(false); } else if (e.key === 'Enter') { const a = rows[Math.max(0, cur)]; if (a && !hits.hidden) { if (cur >= 0 || !near) { leave(a.href); } } else if (input.value.trim()) { goWhen = true; find(); } } };
  hits.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { e.preventDefault(); } });

  // ---------- for a newspaper: the list as text, the map as a picture, and the page on paper
  const when = () => { const d = new Date(), M = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '); const h = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; return W10 ? W10('{d} de {y}, {h}', { d: [d.getDate(), d.getMonth() + 1], y: d.getFullYear(), h }) : `${d.getDate()} de ${M[d.getMonth()]} de ${d.getFullYear()}, ${h}`; };
  const site = () => (HOME + (one ? `provincia/${provs.get(one).slug}/` : '')).replace(/^https?:\/\//, '').replace(/^(localhost|127[.\d]+)(:\d+)?/, 'cesio.es'), title = () => h1.textContent && [...h1.childNodes].map(x => x.textContent).join(' ').replace(/\s+/g, ' ');
  const done = (b, t) => { const was = b.dataset.t || (b.dataset.t = b.textContent); b.textContent = t; setTimeout(() => { b.textContent = was; }, 2600); };
  for (const b of $$('.copia')) { b.onclick = async () => { const L = $$('.off li a').map(a => a.firstChild.textContent), text = `${title()} (${when()})\n\n${L.join('\n')}\n\n${say(known ? 'La lista actualizada está en' : 'Página')}: https://${site()}`; try { await navigator.clipboard.writeText(text); done(b, say('Lista copiada')); } catch (e) { const a = el('textarea', { value: text }); D.body.append(a); a.select(); const ok = D.execCommand('copy'); a.remove(); done(b, ok ? say('Lista copiada') : say('No se ha podido copiar')); } }; }
  for (const b of $$('.pega')) { b.onclick = async () => { const text = `<iframe src="https://${site()}?marco=1" title="${say('Pueblos {de x}', X(provs.get(one)))}" width="100%" height="640" style="border:0" loading="lazy"></iframe>`; try { await navigator.clipboard.writeText(text); done(b, say('Copiado. Pégalo en el artículo')); } catch (e) { done(b, say('No se ha podido copiar')); } }; }
  function picture() {   // 2,400 pixels wide, its words inside
    const b = provs.get(one).box, tall = (b[3] - b[1]) / (b[2] - b[0]), w = 1200, h = Math.round(clamp(w * tall, 700, 1500)) + 210, c = el('canvas', { width: w * 2, height: h * 2 }), x = c.getContext('2d'); x.scale(2, 2); const F = fit(b, w, h, [140, 60, 90, 60]), r = R; still(x, F, w, h, NIGHT); lights(x, F, w, h, NIGHT, 1e12);
    x.textBaseline = 'alphabetic'; x.fillStyle = NIGHT.core; let s = 46; do { x.font = `700 ${s}px ${FONT}`; s -= 2; } while (x.measureText(title()).width > w - 120 && s > 20); x.fillText(title(), 60, 84); x.fillStyle = NIGHT.say; x.font = `400 22px ${FONT}`; x.fillText(when(), 60, h - 36); if (known) { x.fillText(say('Cada punto es un municipio. Los que brillan ya tienen alguna casa encendida.'), 60, 120); } x.textAlign = 'right'; x.fillText(site() + '  ·  ' + say('Mapa: Instituto Geográfico Nacional'), w - 60, h - 36); return c;
  }
  for (const b of $$('.foto')) { b.onclick = () => picture().toBlob(f => { const a = el('a', { href: URL.createObjectURL(f), download: `pueblos-a-oscuras-${provs.get(one).slug}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); done(b, say('Mapa descargado')); }, 'image/png'); }
  const note = el('p', { className: 'papel' }); map.after(note);
  addEventListener('beforeprint', () => { paper = true; baseKey = ''; C = fit(world, W, H, [14, 14, 14, 14]); note.textContent = `${known ? say('Punto negro: a oscuras. Círculo: con luz.') + ' ' : ''}${when()}. https://${site()}`; frame(performance.now() + 1e7); }); addEventListener('afterprint', () => { paper = false; C = home; baseKey = ''; paint(); });

  // who comes: one word, never the address (contract of L1-D1.md). Our own browsers open ?nosotros=1 once and stop counting on all of cesio.es
  const KEY = 'adivina:nosotros'; try { const q = Q.get('nosotros'); if (q !== null) { localStorage.setItem(KEY, q === '0' ? '0' : '1'); } } catch (e) { /* closed store */ }
  const OURS = (() => { try { return location.hostname !== 'cesio.es' || localStorage.getItem(KEY) === '1'; } catch (e) { return false; } })();
  const SRC = (() => {
    const de = Q.get('de'), r = D.referrer; if (['wa', 'fb', 'tt', 'ig', 'yt', 'g', 'press', 'link', 'reyes'].includes(de)) { return de; } let h = ''; try { h = new URL(r).hostname; } catch (e) { return 'direct'; } if (h === 'cesio.es') { return 'link'; }
    return /(^|\.)(whatsapp\.com|wa\.me)$/.test(h) || r.startsWith('android-app://com.whatsapp') ? 'wa' : /(^|\.)facebook\.com$|^fb\.(com|me)$|^com\.facebook\./.test(h) ? 'fb' : /(^|\.)tiktok\.com$/.test(h) ? 'tt' : /(^|\.)instagram\.com$/.test(h) ? 'ig' : /(^|\.)(youtube\.com|youtu\.be)$/.test(h) ? 'yt' : /(^|\.)google\.[a-z.]+$/.test(h) ? 'g' : 'link';
  })();
  function tell(ev, how) { if (OURS || FRAME || !location.pathname.startsWith('/enciende/')) { return; } try { navigator.sendBeacon('https://gamekit-api.onrender.com/v1/city/web', new Blob([JSON.stringify({ ev, city: 'enciende', block: one, src: SRC, how })], { type: 'text/plain' })); } catch (e) { /* not counted */ } }
  for (const p of $$('.meta')) { p.hidden = Date.now() > Date.UTC(2027, 0, 4, 23); }
  for (const a of $$('.lang a')) { a.addEventListener('click', () => { try { localStorage.setItem('enciende:l', a.dataset.l); } catch (e) { /* closed store */ } }); }
  size(); new ResizeObserver(() => { if (map.clientWidth !== W || map.clientHeight !== H) { size(); } }).observe(map); if (D.fonts && D.fonts.ready) { D.fonts.ready.then(() => { baseKey = ''; paint(); }); }
  { const d = $('#datos'), b = $('.datos'); if (d && b) { b.onclick = () => { if (d.showModal) { d.showModal(); } else { d.setAttribute('open', ''); } }; d.addEventListener('click', e => { if (e.target === d) { d.close(); } }); } }
  // somebody and not a program that looks whether a link works: the first finger, key or wheel, or three seconds with the page in sight
  function person(f) { let left = 3000, from = 0, k = 0, on = true; const go = () => { if (on && !navigator.webdriver) { on = false; clearTimeout(k); f(); } }, look_ = () => { clearTimeout(k); if (from) { left -= Date.now() - from; from = 0; } if (on && D.visibilityState === 'visible') { from = Date.now(); k = setTimeout(go, Math.max(0, left)); } }; for (const e of ['pointerdown', 'keydown', 'wheel', 'touchmove']) { addEventListener(e, go, { capture: true, passive: true, once: true }); } D.addEventListener('visibilitychange', look_); look_(); }
  function again() {   // el día de la última visita se queda en este aparato, el mismo para la portada, las provincias y los pueblos; se cuenta solo cuánto hace, una vez
    try { const day = Math.floor(Date.now() / 864e5), was = +localStorage.getItem('enciende:dia') || 0, n = day - was; if (n) { localStorage.setItem('enciende:dia', day); } const how = !was ? 'd0' : n < 1 ? '' : n < 2 ? 'd1' : n < 7 ? 'd2' : n < 30 ? 'd7' : 'd30'; if (how && +localStorage.getItem('enciende:dia') === day) { tell('again', how); } } catch (e) { /* cerrado */ }
  }
  room(); ask(); setTimeout(() => { if (!known) { head(); } }, 2500); setTimeout(() => { const p = box.querySelector('.que'); if (!known && p) { p.dataset.was = p.textContent; p.textContent = say('Un pueblo se enciende cuando alguien toca su casa en el plano. Ahora no podemos saber cuáles tienen luz.'); } }, 9000); D.addEventListener('visibilitychange', () => { if (!D.hidden) { ask(); } }); person(() => { tell('open'); if (!FRAME) { again(); } }); addEventListener('load', () => setTimeout(() => getNames().catch(() => null), 1200));
  window.Spain = { towns: T, provs, get known() { return known; }, get cam() { return C; }, get drawn() { return drawn; }, light: id => { const t = byId.get(id); t.want = 1; light(t); }, picture };
})();
