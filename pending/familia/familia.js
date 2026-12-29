/* The houses of a family on one map (1.12.0, loop 2, F6). Everybody who has the link sees them and adds theirs.
   The address: /enciende/familia/#<22 letters and digits>. That secret never leaves the phone except inside the link that people send: from it this page makes
   the name of the map (what the server knows) and the key that closes each house (what it does not know). The server keeps closed boxes: gamekit-api/app/family.py.
   #nueva=<place>.<house>[.<words 0-5>]  a house that has just been lit in ../town.js and is to be added.
   In the phone: enciende:familias = [{ s: secret, at: last opened, known: [box ids], mine: [box ids], wait: [[id, box]], text }], enciende:familia = when one was last opened (../town.js reads it).
   ?api=http://localhost:8787 on this PC: another server. ?nosotros=1: this browser is not counted */
(function () {
  'use strict';
  const D = document, $ = i => D.getElementById(i), Q = new URLSearchParams(location.search), LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const HERE = 'https://cesio.es/enciende/familia/', wait = ms => new Promise(r => setTimeout(r, CALM ? 0 : ms)), es = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' });
  const el = (t, a, ...k) => { const e = Object.assign(D.createElement(t), a); e.append(...k.filter(x => x !== null && x !== undefined && x !== '')); return e; };
  const keep = { get(k, d) { try { return JSON.parse(localStorage.getItem('enciende:' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('enciende:' + k, JSON.stringify(v)); } catch (e) { /* closed store: only this visit */ } } };
  let API = 'https://gamekit-api.onrender.com'; if (LOCAL) { try { if (Q.get('api')) { sessionStorage.setItem('enciende:api', Q.get('api')); } API = sessionStorage.getItem('enciende:api') || API; } catch (e) { API = Q.get('api') || API; } }
  const WORDS = [['Sin decir nada', ''], ['La casa de mis abuelos', 'La casa de mis abuelos'], ['Mi casa', 'Mi casa'], ['Donde nací', 'La casa donde nací'], ['La casa de mis padres', 'La casa de mis padres'], ['Donde veraneaba', 'La casa donde veraneaba']], ORDER = [1, 2, 3, 4, 5, 0], LINE = 24, MOST = 60;
  const MONTH = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');

  // ---------- who comes: one word, never the address (the same piece in all the pages)
  const OURS = (() => { try { const q = Q.get('nosotros'); if (q !== null) { localStorage.setItem('adivina:nosotros', q === '0' ? '0' : '1'); } return location.hostname !== 'cesio.es' || localStorage.getItem('adivina:nosotros') === '1'; } catch (e) { return location.hostname !== 'cesio.es'; } })();
  const SRC = Q.get('de') === 'fam' ? 'fam' : 'link';
  function tell(ev, how) { if (OURS) { return; } try { navigator.sendBeacon(API + '/v1/city/web', new Blob([JSON.stringify({ ev, city: 'familia', block: -1, src: SRC, how })], { type: 'text/plain' })); } catch (e) { /* not counted */ } }

  // ---------- the secret, and what is made of it
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', isSecret = s => /^[A-Za-z0-9]{22}$/.test(s), enc = new TextEncoder(), dec = new TextDecoder();
  function letters(n) { let s = ''; while (s.length < n) { for (const b of crypto.getRandomValues(new Uint8Array(40))) { if (b < 248 && s.length < n) { s += ABC[b % 62]; } } } return s; }
  const sum = async text => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text)));
  async function lock(secret) {
    const name = [...(await sum('enciende familia nombre ' + secret)).slice(0, 16)].map(b => b.toString(16).padStart(2, '0')).join(''), key = await crypto.subtle.importKey('raw', await sum('enciende familia llave ' + secret), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return { name, key };
  }
  const SIZE = 132;   // every house is filled up to this many bytes: the length of a box says nothing of what is in it
  async function close(L, id, h) {
    const body = new Uint8Array(SIZE).fill(32), text = enc.encode(JSON.stringify([h.place, h.house, h.d, h.line])); body.set(text); const iv = crypto.getRandomValues(new Uint8Array(12));
    const box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(id) }, L.key, body)), all = new Uint8Array(12 + box.length); all.set(iv); all.set(box, 12); return btoa(String.fromCharCode(...all));
  }
  const oneLine = s => [...String(s).replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, LINE).join('');
  async function open(L, [id, box, day]) {   // -> a house, or null if it was not closed with this key or is not a house
    try {
      const all = Uint8Array.from(atob(box), c => c.charCodeAt(0)), [place, house, d, line] = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12), additionalData: enc.encode(id) }, L.key, all.slice(12))));
      return /^\d{5}(-\d{4,8})?$/.test(place) && Number.isInteger(house) && house >= 0 && WORDS[d] ? { id, place, house, d, line: oneLine(line || ''), day } : null;
    } catch (e) { return null; }
  }

  // ---------- the server
  async function ask(L, body) {
    const c = new AbortController(), k = setTimeout(() => c.abort(), 12000);
    try { const r = await fetch(API + '/v1/family/' + L.name, body ? { method: 'POST', body: JSON.stringify(body), signal: c.signal } : { signal: c.signal, cache: 'no-store' }); if (!r.ok) { throw Object.assign(new Error('server ' + r.status), { status: r.status }); } return await r.json(); } finally { clearTimeout(k); }
  }

  // ---------- the maps this phone knows
  let all = keep.get('familias', []).filter(f => f && isSecret(f.s)), fam = null, L = null, houses = [], before = [], lastDay = '';
  const save = () => { all.sort((a, b) => b.at - a.at); keep.set('familias', all.slice(0, 12)); };
  async function use(secret) {
    let f = all.find(x => x.s === secret); if (!f) { f = { s: secret, at: 0, known: [], mine: [], wait: [], text: '' }; all.push(f); }
    before = f.known.slice(); lastDay = f.at ? new Date(f.at).toDateString() : ''; f.at = Date.now(); fam = f; L = await lock(secret); save(); keep.set('familia', f.at);
    if (location.hash.slice(1) !== secret) { history.replaceState(null, '', location.pathname + location.search + '#' + secret); }
  }
  let pushing = false; async function push() {   // the houses that the server has not got yet
    if (pushing || !fam || !fam.wait.length) { return true; } pushing = true; let ok = true; const f = fam, lock_ = L;
    try { while (f.wait.length) { const [id, box] = f.wait[0]; await ask(lock_, { id, box }); f.wait.shift(); if (!f.known.includes(id)) { f.known.push(id); } save(); tell('play'); } }
    catch (e) { ok = false; if (e.status === 409 || e.status === 400) { const [id] = f.wait.shift(); f.mine = f.mine.filter(x => x !== id); houses = houses.filter(h => h.id !== id); save(); ok = 'full'; } }
    pushing = false; return ok;
  }
  setInterval(async () => { if (fam && fam.wait.length && !D.hidden && await push() === true) { arrived(); } }, 9000);

  // ---------- names and coordinates of the villages (/pueblos/data.js)
  let names = null; function getNames() {
    if (!names) { names = new Promise((ok, no) => { D.head.append(el('script', { src: (LOCAL ? '' : 'https://cesio.es') + '/pueblos/data.js', onload: ok, onerror: () => no(new Error('data.js')) })); }).then(() => TownData.list()).then(l => new Map(l.map(t => [t.id, t]))); names.catch(() => { names = null; }); }
    return names;
  }
  const up = s => s.charAt(0).toUpperCase() + s.slice(1);
  async function dress(L_) {   // name, address and coordinates for each house; one of a village that no longer exists is left out
    const M = await getNames(); let V = null; if (L_.some(h => h.place.includes('-'))) { V = new Map((await TownData.villages()).map(t => [t.id, t])); }
    return L_.filter(h => { const c = M.get(h.place.slice(0, 5)), t = h.place.includes('-') ? V.get(h.place) : c; if (!c || !t) { return false; } h.name = up(t.name); h.prov = t.prov; h.lon = t.lon; h.lat = t.lat; h.p = at.get(c.id); h.url = `../${c.slug}/#${h.place.includes('-') ? `lugar=${h.place.slice(6)}&` : ''}casa=${h.house}&d=${h.d}&fam=1`; h.say = h.line || WORDS[h.d][1] || 'Una casa'; return !!h.p; });
  }
  function km(a, b) { const r = Math.PI / 180, s = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(s)); }

  // ---------- the map: the shape that make_provinces.py leaves in ../spain.js
  const at = new Map(), dots = [], lines = [], world = [1e9, 1e9, -1e9, -1e9];
  {
    const s = atob(SPAIN.map); let i = 0, x = 0, y = 0; const n = () => { let v = 0, k = 0, c; do { c = s.charCodeAt(i++); v |= (c & 127) << k; k += 7; } while (c > 127); return v; }, z = () => { const v = n(); return v & 1 ? -(v + 1) / 2 : v / 2; };
    for (let a = n(); a > 0; a--) { const p = n(); let id = 0; for (let b = n(); b > 0; b--) { id += n(); x += z(); y += z(); at.set(String(p * 1000 + id).padStart(5, '0'), [x, y]); dots.push(x, y); } }
    for (let a = n(); a > 0; a--) { n(); n(); const d = []; for (let b = n(); b > 0; b--) { x += z(); y += z(); d.push(x, y); world[0] = Math.min(world[0], x); world[1] = Math.min(world[1], y); world[2] = Math.max(world[2], x); world[3] = Math.max(world[3], y); } lines.push(d); }
  }
  const cv = el('canvas', { id: 'plan', className: 'on' }), g = cv.getContext('2d'); let W = 0, H = 0, R = 1, C = null, base = null, baseKey = '', run = 0, trip = null, shown = [];   // shown: { h, t: when it came on }
  const LONG = 700, GLOW = 900;
  function frame(b) { const t = $('top').getBoundingClientRect().height - 30, l = innerHeight - $('low').getBoundingClientRect().top - 40, p = [Math.max(96, t), 34, Math.max(120, l), 34], k = Math.min((W - p[1] - p[3]) / (b[2] - b[0]), (H - p[0] - p[2]) / (b[3] - b[1])); return { k, x: p[3] + (W - p[1] - p[3] - (b[2] - b[0]) * k) / 2 - b[0] * k, y: p[0] + (H - p[0] - p[2] - (b[3] - b[1]) * k) / 2 - b[1] * k }; }
  function around() {   // the houses, with enough of Spain to know where one is
    const L_ = houses.filter(h => h.p); if (!L_.length) { return world; } const b = [1e9, 1e9, -1e9, -1e9]; for (const { p } of L_) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }
    const more = (a, c, m) => { const d = Math.max(0, m - (b[c] - b[a])) / 2; b[a] -= d; b[c] += d; }; more(0, 2, 2600); more(1, 3, 2600); const s = .1 * Math.max(b[2] - b[0], b[3] - b[1]); return [b[0] - s, b[1] - s, b[2] + s, b[3] + s];
  }
  function size() { W = innerWidth; H = innerHeight; R = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(W * R); cv.height = Math.round(H * R); baseKey = ''; C = frame(shown.length ? around() : world); trip = null; paint(); }
  let glow = null; function sprite() { if (!glow) { glow = el('canvas', { width: 128, height: 128 }); const c = glow.getContext('2d'), r = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [k, v] of [[0, '255,214,150,.95'], [.12, '255,198,125,.62'], [.32, '255,176,92,.2'], [.62, '255,160,80,.055'], [1, '255,150,70,0']]) { r.addColorStop(k, `rgba(${v})`); } c.fillStyle = r; c.fillRect(0, 0, 128, 128); } return glow; }
  function dark(c) {
    c.fillStyle = '#060708'; c.fillRect(0, 0, W, H); c.strokeStyle = '#262d34'; c.lineWidth = 1; c.lineJoin = 'round'; c.beginPath(); for (const d of lines) { c.moveTo(d[0] * C.k + C.x, d[1] * C.k + C.y); for (let i = 2; i < d.length; i += 2) { c.lineTo(d[i] * C.k + C.x, d[i + 1] * C.k + C.y); } } c.stroke();
    const r = Math.max(.45, Math.min(1.2, .3 + C.k * 5)); c.fillStyle = '#4c5661'; for (let i = 0; i < dots.length; i += 2) { const x = dots[i] * C.k + C.x, y = dots[i + 1] * C.k + C.y; if (x > 0 && y > 0 && x < W && y < H) { c.fillRect(x - r, y - r, 2 * r, 2 * r); } }
  }
  function spot(h) {   // houses of the same council stand side by side, not one on another
    const same = houses.filter(x => x.p === h.p), i = same.indexOf(h), n = same.length, x = h.p[0] * C.k + C.x, y = h.p[1] * C.k + C.y; if (n < 2) { return [x, y]; } const a = i / n * 2 * Math.PI, q = 7 + n; return [x + Math.cos(a) * q, y + Math.sin(a) * q];
  }
  function joined(i) {   // the light that is already on and is nearest to this one: a line goes from it, so the lines make a tree and not a knot
    const a = shown[i].h.p; let best = 1e18, w = 0; for (let j = 0; j < i; j++) { const b = shown[j].h.p, d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; if (d < best) { best = d; w = j; } } return shown[w].h;
  }
  const crosses = r => shown.some((s, i) => { if (!i) { return false; } const a = spot(joined(i)), b = spot(s.h); for (let k = 0; k <= 40; k++) { const x = a[0] + (b[0] - a[0]) * k / 40, y = a[1] + (b[1] - a[1]) * k / 40; if (x > r[0] && x < r[2] && y > r[1] && y < r[3]) { return true; } } return false; });
  const ease = u => u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2;
  function draw(now) {
    run = 0; let more = false; if (trip) { const u = Math.min(1, (now - trip.t) / trip.ms), e = ease(Math.max(0, u)), a = trip.a, b = trip.b, k = a.k * (b.k / a.k) ** e, m = Math.abs(b.k - a.k) < 1e-9 ? e : (k - a.k) / (b.k - a.k); C = { k, x: a.x + (b.x - a.x) * m, y: a.y + (b.y - a.y) * m }; more = u < 1; if (u >= 1) { const f = trip.done; trip = null; f(); } }
    const key = [C.k, C.x, C.y, W, H].join(); if (key !== baseKey && !more) { base = base || D.createElement('canvas'); base.width = cv.width; base.height = cv.height; const c = base.getContext('2d'); c.setTransform(R, 0, 0, R, 0, 0); dark(c); baseKey = key; }
    if (key === baseKey) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(base, 0, 0); g.setTransform(R, 0, 0, R, 0, 0); } else { g.setTransform(R, 0, 0, R, 0, 0); dark(g); }
    g.lineCap = 'round'; for (let i = 1; i < shown.length; i++) {   // the lines of light that join them
      const a = spot(joined(i)), b = spot(shown[i].h), u = CALM ? 1 : Math.max(0, Math.min(1, (now - shown[i].t + LONG) / LONG)); if (u < 1) { more = true; } const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u;
      for (const [w, o] of [[5, .1], [1.4, .62]]) { g.strokeStyle = `rgba(255,198,125,${o})`; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(x, y); g.stroke(); }
    }
    g.globalCompositeOperation = 'lighter'; for (const s of shown) { const u = CALM ? 1 : (now - s.t) / GLOW; if (u < 1) { more = true; } if (u <= 0) { continue; } const v = Math.min(1, u), [x, y] = spot(s.h), q = 30 * (1 + 1.1 * (1 - v) ** 2); g.globalAlpha = Math.min(1, v * 3); g.drawImage(sprite(), x - q, y - q, 2 * q, 2 * q); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#fff2d9'; for (const s of shown) { if (CALM || now > s.t) { const [x, y] = spot(s.h); g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); } } if (more) { paint(); }
  }
  const paint = () => { if (!run) { run = requestAnimationFrame(draw); } };
  const go = ms => new Promise(done => { const b = frame(around()); clearTags(); if (CALM || Math.abs(b.k / C.k - 1) < .02 && Math.hypot(b.x - C.x, b.y - C.y) < 6) { C = b; baseKey = ''; paint(); done(); return; } trip = { a: C, b, t: performance.now(), ms, done }; paint(); });

  // ---------- the words beside each light. A word that does not fit is not written: the light can still be touched, and the list has them all
  const tags = new Map(); function clearTags() { for (const e of tags.values()) { e.remove(); } tags.clear(); }
  function tag(h) { let e = tags.get(h.id); if (!e) { e = el('a', { className: 'casa', href: h.url }, el('b', { textContent: h.say }), el('small', { textContent: h.name })); D.body.append(e); tags.set(h.id, e); } return e; }
  function put(e, h, had, clear) {   // clear: not over a line either
    const [x, y] = spot(h), w = e.offsetWidth, q = e.offsetHeight, top = $('top').getBoundingClientRect().height - 46, bottom = $('low').getBoundingClientRect().top + 50;
    for (const [a, b, l] of [[x + 14, y - q / 2, 0], [x - 14 - w, y - q / 2, 1], [x - w / 2, y - q - 9, 0], [x - w / 2, y + 9, 0], [x + 10, y - q - 2, 0], [x + 10, y + 2, 0], [x - 10 - w, y - q - 2, 1], [x - 10 - w, y + 2, 1]]) {
      const r = [a, b + 4, a + w, b + q - 4]; if (a < 10 || a + w > W - 10 || r[1] < top || r[3] > bottom || clear && crosses(r)) { continue; } if (had && (had.some(o => o[0] < r[2] + 6 && o[2] > r[0] - 6 && o[1] < r[3] && o[3] > r[1]) || shown.some(s => { const [u, v] = spot(s.h); return s.h !== h && u > r[0] - 7 && u < r[2] + 7 && v > r[1] - 7 && v < r[3] + 7; }))) { continue; }
      e.classList.toggle('l', !!l); e.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`; if (had) { had.push(r); } return true;
    } return false;
  }
  function placeAll() { const had = []; for (const { h } of [...shown].reverse()) { const e = tag(h), ok = put(e, h, had, true) || put(e, h, had); e.classList.toggle('on', ok); if (!ok) { e.setAttribute('tabindex', '-1'); } } }

  // ---------- the page around it
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, say = el('p', { id: 'say' }), more = el('p', { hidden: true }), big = el('button', { id: 'send', className: 'plate', hidden: true }), links = el('div', { className: 'links' }), low_ = el('div', { id: 'low' }, say, more, big, links);
  $('sign').after(el('p', { id: 'count', className: 'wait' }), el('p', { id: 'sum', className: 'wait' })); D.body.prepend(cv); D.body.append(low_); $('count').setAttribute('aria-live', 'polite');
  const link = (t, f) => el('button', { textContent: t, onclick: f }), privacy = () => link('Datos y privacidad', credits); const plural = (n, a, b) => `${es(n)} ${n === 1 ? a : b}`;
  function hint(t, m) { say.textContent = t || ''; say.hidden = !t; more.textContent = m || ''; more.hidden = !m; }
  function plate(t, f) { big.textContent = t; big.onclick = f; big.hidden = !t; }
  function totals() {
    const c = $('count'), s = $('sum'), n = houses.length; if (!n) { c.classList.add('wait'); s.classList.add('wait'); return; } const towns = new Set(houses.map(h => h.place)).size, provs = new Set(houses.map(h => h.place.slice(0, 2))).size;
    c.replaceChildren(...(n === 1 ? [el('b', { textContent: '1' }), ' casa'] : [el('b', { textContent: es(n) }), ` casas, ${plural(towns, 'pueblo', 'pueblos')}, ${plural(provs, 'provincia', 'provincias')}`])); c.classList.remove('wait');
    let far = 0; for (let i = 0; i < n; i++) { for (let j = 0; j < i; j++) { far = Math.max(far, km(houses[i], houses[j])); } } s.textContent = far < 2 ? '' : n === 2 ? `Están a ${es(far)} km una de otra.` : `Entre las dos más lejanas hay ${es(far)} km.`; s.classList.toggle('wait', far < 2);
  }
  function low() {   // one thing to do: who has no house here yet adds it; who has one asks for the others
    const mine = fam.mine.length > 0, late = fam.wait.length ? 'Tu casa aún no ha llegado al mapa de los demás: no hay conexión. La enviaremos en cuanto vuelva.' : '';
    links.replaceChildren(...[houses.length ? link('Todas las casas', list) : null, mine && houses.length < MOST ? link('Añadir otra casa', search) : null, !mine && houses.length ? link('Enviar el enlace', send) : null, privacy()].filter(Boolean));
    if (houses.length >= MOST && !mine) { hint('Este mapa ya tiene 60 casas', 'Son todas las que caben.'); plate(''); return; }
    if (mine) { hint(houses.length === 1 ? 'Faltan las demás' : '', late || (houses.length === 1 ? 'Envía el enlace al grupo de la familia. Cada uno añade su casa.' : '')); plate('Pedir las que faltan', send); } else { hint('Falta la tuya'); plate('Añade la tuya', search); }
  }

  // ---------- opening a map: the lights that this phone had seen, and then the new ones, one by one
  let turn = 0, skip = null; const pause = ms => CALM ? Promise.resolve() : new Promise(r => { const k = setTimeout(r, ms); skip = () => { clearTimeout(k); r(); }; });
  async function show() {
    const me = ++turn; hint(''); plate(''); links.replaceChildren(); let boxes; try { await push(); boxes = (await ask(L)).boxes; } catch (e) { if (me === turn) { hint('No se ha podido abrir el mapa', fam.wait.length ? 'Tu casa está guardada en este móvil. La añadiremos cuando vuelva la conexión.' : e.status === 503 ? 'Vuelve a intentarlo más tarde.' : 'Comprueba la conexión.'); plate('Probar otra vez', show); links.replaceChildren(privacy()); } return; }
    let got = (await Promise.all([...boxes, ...fam.wait.map(w => [...w, ''])].map(b => open(L, b)))).filter(Boolean); try { got = await dress(got); } catch (e) { if (me === turn) { hint('No se ha podido cargar la lista de pueblos', 'Comprueba la conexión.'); plate('Probar otra vez', show); } return; } if (me !== turn) { return; }
    houses = got; fam.mine = fam.mine.filter(id => got.some(h => h.id === id)); if (!got.length) { shown = []; clearTags(); totals(); C = frame(world); paint(); hint(boxes.length ? 'Este enlace no está completo' : 'En este mapa no hay ninguna casa', boxes.length ? 'Pide que te lo envíen otra vez, entero.' : before.length ? 'Puede que alguien de la familia lo haya borrado.' : ''); plate(boxes.length ? '' : 'Añade la tuya', search); links.replaceChildren(privacy()); return; }
    const old = got.filter(h => before.includes(h.id)), fresh = got.filter(h => !before.includes(h.id)), now = performance.now(), first = !old.length; houses = [...old, ...fresh]; shown = old.map(h => ({ h, t: now - 9e3 })); if (!C) { size(); } paint(); if (old.length) { await go(1200); } if (me !== turn) { return; }
    if (fresh.length && !first && fresh.some(h => !fam.mine.includes(h.id))) { const n = fresh.length, y = new Date(); y.setDate(y.getDate() - 1); const w = new Date(lastDay); hint(`${plural(n, 'casa nueva', 'casas nuevas')}${lastDay === y.toDateString() ? ' desde ayer' : lastDay && w < y ? ` desde el ${w.getDate()} de ${MONTH[w.getMonth()]}` : ''}`); }
    if (first) { await pause(500); await go(1500); } const each = Math.max(260, Math.min(1500, 9000 / Math.max(1, fresh.length))); let fast = false;
    for (const h of fresh) {
      if (me !== turn) { return; } const s = { h, t: performance.now() + (shown.length && !fast ? LONG : 0) }; shown.push(s); paint(); if (fast) { s.t = 0; continue; } if (shown.length > 1) { await pause(LONG); } if (skipAll) { fast = true; s.t = 0; continue; } for (const e of tags.values()) { e.classList.remove('on'); } const e = tag(h); if (put(e, h)) { e.classList.add('on'); } await pause(each); fast = skipAll;
    }
    skip = null; if (me !== turn) { return; } totals(); low(); await wait(60); if (me !== turn) { return; } await go(500); placeAll(); fam.known = houses.map(h => h.id); before = fam.known.slice(); const by = [...new Set(houses.map(h => h.name))]; fam.text = `${plural(houses.length, 'casa', 'casas')}: ${by.slice(0, 3).join(', ')}${by.length > 3 ? ' y más' : ''}`; save(); if (houses.length > 1) { shelf(); }
  }
  // the book of all the villages, open at the page of the village whose house this phone added last: with two houses on the map or after sending, once a visit. Nothing is seen while /pueblos/book-page.js has no address of the book
  let shelved = false; async function shelf() {
    const h = houses.find(x => x.id === fam.mine.at(-1)); if (shelved || !h) { return; } shelved = true; try {
      await new Promise((ok, no) => D.head.append(el('script', { src: '/pueblos/book-page.js', onload: ok, onerror: no }))); const a = await window.BookPage.card((await getNames()).get(h.place.slice(0, 5)), { small: true, tell }); if (!a) { return; }
      while ($('sheet') || skip) { await new Promise(r => setTimeout(r, 400)); } const d = el('div', { id: 'libro' }, a); d.style.cssText = 'margin-top:12px;color:#fff2d9'; links.before(d); await go(400); placeAll();
    } catch (e) { /* the page is as it was */ }
  }
  const arrived = () => { if (!houses.length) { show(); } else if (!skip) { low(); } };   // the houses that were waiting are there now
  let skipAll = false; cv.addEventListener('click', e => {
    if (skip) { skipAll = true; skip(); return; } let best = 30, w = null; for (const { h } of shown) { const [x, y] = spot(h), d = Math.hypot(x - e.clientX, y - e.clientY); if (d < best) { best = d; w = h; } } if (w) { location.href = w.url; }
  });

  // ---------- sheets
  let back = null; function sheet(title, ...kids) { shut(); back = D.activeElement; const s = el('section', { id: 'sheet' }, el('header', {}, el('h2', { textContent: title }), el('button', { className: 'x', ariaLabel: 'Cerrar', innerHTML: svg('<path d="M5 5l14 14M19 5 5 19"/>'), onclick: () => history.back() })), ...kids); s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', title); D.body.append(s); if (!(history.state && history.state.sheet)) { history.pushState({ sheet: 1 }, ''); } return s; }
  function shut() { const s = $('sheet'); if (s) { s.remove(); if (back) { back.focus({ preventScroll: true }); } } } addEventListener('popstate', () => { shut(); if (!fam && !houses.length) { empty(); } }); addEventListener('keydown', e => { if (e.key === 'Escape' && $('sheet')) { history.back(); } });
  function credits() {
    sheet('Datos y privacidad', el('div', { className: 'text' }, ...['Las casas de este mapa se cifran en tu móvil. La clave va dentro del enlace y no llega a nuestro servidor: no podemos saber qué casas son ni leer lo que escribís.', 'Quien tenga el enlace ve las casas, puede añadir otras y puede borrar el mapa.',
      'Guardamos las casas cifradas, cuántas son, el día en que se añadió cada una y cuándo se creó y se abrió por última vez el mapa. Si nadie lo abre en un año, se borra.', 'Este navegador recuerda el enlace para que puedas volver.', 'Mapa: © Instituto Geográfico Nacional, CC BY 4.0. Casas: Catastro y los registros de Navarra y del País Vasco.'].map(t => el('p', { textContent: t }))));
  }
  function send() {
    const words = `Estoy juntando las casas de nuestra familia. Falta la tuya. ${HERE}?de=fam#${fam.s}`, out = () => { tell('share', 'fam'); shelf(); window.open('https://wa.me/?text=' + encodeURIComponent(words), '_blank', 'noopener'); };
    const copy = link('Copiar el enlace', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(words); b.textContent = 'Copiado'; tell('share', 'fam'); shelf(); } catch (x) { b.textContent = `${HERE}?de=fam#${fam.s}`; } });
    sheet('Pedir las que faltan', el('div', { className: 'text' }, el('p', { textContent: 'Envía este mensaje al grupo de la familia. Cada uno abre el enlace y añade su casa.' }), el('p', { textContent: '«Estoy juntando las casas de nuestra familia. Falta la tuya.»' }), el('p', { textContent: 'Quien tenga este enlace ve estas casas.' })), el('button', { className: 'plate', textContent: 'Enviar', onclick: async () => { if (navigator.share) { try { await navigator.share({ text: words }); tell('share', 'fam'); shelf(); } catch (e) { if (e.name !== 'AbortError') { out(); } } } else { out(); } } }), el('div', { className: 'links' }, copy));
  }
  function search() {
    const hits = el('ul', { className: 'hits' }), i = el('input', { type: 'text', placeholder: 'Escribe tu pueblo', autocomplete: 'off', spellcheck: false, enterKeyHint: 'go' }); let n = 0; i.setAttribute('aria-label', 'Escribe tu pueblo');
    i.oninput = async () => {
      const q = i.value.trim(), me = ++n; if (!q) { hits.replaceChildren(); return; } let M, F; try { M = await getNames(); F = await TownData.find(q); } catch (e) { if (me === n) { hits.replaceChildren(el('li', {}, el('p', { textContent: 'No se ha podido cargar la lista de pueblos. Comprueba la conexión y vuelve a escribir.' }))); } return; } if (me !== n) { return; }
      hits.replaceChildren(...(F.length ? F.map(t => el('li', {}, el('a', { href: `../${t.of ? M.get(t.of).slug + '/#lugar=' + t.id.slice(6) : t.slug + '/'}` }, el('b', { textContent: up(t.name) }), el('small', { textContent: t.of && t.ofName !== t.name ? `${t.ofName}, ${t.prov}` : t.prov })))) : [el('li', {}, el('p', { textContent: 'No encontramos ese nombre. Prueba con el del ayuntamiento.' }))]));
    };
    i.onkeydown = e => { const a = hits.querySelector('a'); if (e.key === 'Enter' && a) { location.href = a.href; } }; sheet('¿En qué pueblo está?', el('p', { textContent: 'Busca el pueblo, toca la casa y vuelves aquí con ella.' }), i, hits); i.focus(); getNames().catch(() => null);
  }
  function list() {
    const L_ = houses.map(h => { const row = el('li', {}, el('a', { href: h.url }, el('b', { textContent: h.say }), el('small', { textContent: h.line && WORDS[h.d][1] ? `${WORDS[h.d][1]}, ${h.name}` : h.name }))); if (fam.mine.includes(h.id)) { row.append(link('Quitar', async e => { const b = e.currentTarget; b.disabled = true; try { fam.wait = fam.wait.filter(w => w[0] !== h.id); await ask(L, { out: h.id }); fam.mine = fam.mine.filter(x => x !== h.id); save(); row.remove(); houses = houses.filter(x => x !== h); shown = shown.filter(s => s.h !== h); clearTags(); totals(); if (houses.length) { low(); placeAll(); } else { history.back(); show(); } paint(); } catch (x) { b.disabled = false; b.textContent = 'No se ha podido quitar'; } })); } return row; });
    const wipe = link('Borrar este mapa', () => { wipe.replaceWith(el('p', { className: 'fallo', textContent: 'Se borra para todos los que tienen el enlace. No se puede deshacer.' }), el('button', { className: 'plate', textContent: 'Borrar para todos', onclick: async e => { const b = e.currentTarget; b.disabled = true; try { await ask(L, { wipe: true }); all = all.filter(f => f !== fam); save(); keep.set('familia', 0); location.replace(location.pathname); } catch (x) { b.disabled = false; b.textContent = 'No se ha podido borrar'; } } })); }); wipe.className = 'linea2';
    sheet('Todas las casas', el('ul', { className: 'casas' }, ...L_), wipe);
  }

  // ---------- a house that comes from the page of its village
  function add(place, house, d0) {
    let d = WORDS[d0] ? d0 : keep.get('d', 1), into = all[0] ? all[0].s : ''; const which = el('div', { className: 'which' }), line = el('input', { type: 'text', className: 'linea', maxLength: LINE * 2, placeholder: 'Por ejemplo, tía Lola', autocomplete: 'off', id: 'linea' }), go_ = el('button', { className: 'plate', textContent: 'Añadir' }), bad = el('p', { className: 'fallo', hidden: true }), where = el('div', { className: 'mapas' });
    which.setAttribute('role', 'radiogroup'); which.setAttribute('aria-label', '¿Qué casa es?'); where.setAttribute('role', 'radiogroup'); where.setAttribute('aria-label', '¿En qué mapa?'); const mark = () => { for (const b of which.children) { b.setAttribute('aria-checked', +b.value === d); } for (const b of where.children) { b.setAttribute('aria-checked', b.value === into); } };
    for (const k of ORDER) { const b = el('button', { textContent: WORDS[k][0], value: k, onclick: () => { d = k; keep.set('d', d); mark(); } }); b.setAttribute('role', 'radio'); which.append(b); }
    if (all.length) { for (const [s, t] of [...all.slice(0, 5).map(f => [f.s, f.text || 'El mapa que abriste']), ['', 'Un mapa nuevo']]) { const b = el('button', { textContent: t, value: s, onclick: () => { into = s; mark(); } }); b.setAttribute('role', 'radio'); where.append(b); } }
    go_.onclick = async () => {
      go_.disabled = true; bad.hidden = true; try {
        await use(into || letters(22)); if (fam.known.length + fam.wait.length >= MOST) { throw Object.assign(new Error('full'), { status: 409 }); } const id = letters(12), h = { place, house, d, line: oneLine(line.value) }; fam.wait.push([id, await close(L, id, h)]); fam.mine.push(id); save(); const r = await push(); if (r === 'full') { throw Object.assign(new Error('full'), { status: 409 }); }
        before = before.filter(x => x !== id); shut(); if (history.state && history.state.sheet) { history.replaceState(null, ''); } skipAll = false; show();
      } catch (e) { go_.disabled = false; bad.hidden = false; bad.textContent = e.status === 409 ? 'Este mapa ya tiene 60 casas. Elige otro o empieza uno nuevo.' : 'Este navegador no puede cifrar las casas. Prueba con Chrome o Safari.'; }
    };
    const label = el('label', { htmlFor: 'linea', textContent: 'Una línea tuya, si quieres' }), s = sheet('¿Qué casa es?', which, label, line, el('p', { className: 'nota', textContent: 'Quien tenga este enlace ve estas casas y lo que escribas.' }), all.length ? el('label', { textContent: '¿En qué mapa?' }) : null, all.length ? where : null, bad, go_); s.classList.add('nueva'); mark();
  }
  function empty() { shown = []; houses = []; clearTags(); totals(); hint('Junta en un mapa las casas de tu familia', 'Añade la primera y envía el enlace. Cada uno añade la suya.'); plate('Añadir la primera', search); links.replaceChildren(el('a', { href: '../', textContent: 'El mapa de España' }), privacy()); }

  // ---------- start
  async function start() {
    const h = location.hash.slice(1), n = /^nueva=(\d{5}(?:-\d{4,8})?)\.(\d{1,6})(?:\.([0-5]))?$/.exec(h); size(); skipAll = false; if (!window.crypto || !crypto.subtle) { hint('Este navegador no puede abrir el mapa', 'Prueba con Chrome o Safari.'); return; }
    if (n) { history.replaceState(null, '', location.pathname + location.search); add(n[1], +n[2], n[3] === undefined ? -1 : +n[3]); return; }
    if (isSecret(h)) { await use(h); show(); } else if (h) { hint('Este enlace no está completo', 'Pide que te lo envíen otra vez, entero.'); links.replaceChildren(privacy()); } else if (all.length) { await use(all[0].s); show(); } else { empty(); }
  }
  addEventListener('resize', () => { if (innerWidth !== W || Math.abs(innerHeight - H) > 120) { size(); if (shown.length && !skip) { clearTags(); placeAll(); } } }); addEventListener('hashchange', () => { if (!fam || location.hash.slice(1) !== fam.s) { shut(); fam = null; start(); } });
  addEventListener('online', () => push().then(ok => { if (ok === true && fam) { arrived(); } })); tell('open'); start(); addEventListener('pageshow', e => { if (e.persisted && fam) { show(); } });
  window.page = { get houses() { return houses; }, get shown() { return shown; }, get fam() { return fam; }, get camera() { return C; }, close, open, lock, letters, SIZE };
})();
