/* A village at night: touch a house, it lights, send it. The page of every municipality loads this file; window.T = [code, name, how much of it is drawn (1 = only the centre), villages it has, [[code, name], …] the nearest municipalities].
   After the #: lugar=010501 a village of the council · casa=126 the house somebody sends · d=0…5 its words. Nothing after the # reaches a server.
   ?api=http://localhost:8787 on this PC: another server · ?api=fake: no server, everything invented here · ?nosotros=1: this browser is not counted */
(function main() {
  'use strict';
  // the language: of the map they come from, or chosen by hand, or of the phone. The address is the same in all of them. Its words come first (words/gl.js …); if they do not, the page is in Spanish
  const TONGUE = /^(gl|ca|va)$/, PHONE = (n => /^gl/i.test(n) ? 'gl' : /^ca.*valencia/i.test(n) ? 'va' : /^ca/i.test(n) ? 'ca' : 'es')(navigator.language), LANG = main.l || (() => {
    let l = ''; try { const from = performance.getEntriesByType('navigation')[0], m = (!from || from.type === 'navigate') && document.referrer.startsWith(location.origin + '/enciende/') && document.referrer.match(/\/enciende\/(?:(gl|ca|va)\/)?(?:provincia\/|\?|#|$)/); if (m) { if (m[1]) { sessionStorage.setItem('enciende:l', m[1]); } else { sessionStorage.removeItem('enciende:l'); } } l = sessionStorage.getItem('enciende:l') || localStorage.getItem('enciende:l'); } catch (e) { /* closed store: the phone says */ }
    l = l || PHONE; return TONGUE.test(l) && !window.T.pack ? l : 'es'; })();
  if (!main.l && LANG !== 'es') { main.l = LANG; const j = document.createElement('script'), go = l => { if (!main.on) { main.on = 1; main.l = l; main(); } }; j.src = `../words/${LANG}.js`; j.onload = () => go(LANG); j.onerror = () => go('es'); setTimeout(go, 5000, 'es'); document.head.append(j); return; }
  const T10 = LANG !== 'es' && window.t, tr = (k, v) => T10 ? T10(k, v) : k.replace(/\{([^}]+)\}/g, (a, q) => v && q in v ? v[q] : a); tr.l = T10 ? LANG : '';   // the key is the Spanish sentence (words/table.txt)
  const D = document, $ = i => D.getElementById(i), Q = new URLSearchParams(location.search), T = window.T, LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), CALM = matchMedia('(prefers-reduced-motion:reduce)').matches, NIP = window.NightPlan;
  const HERE = 'https://cesio.es/enciende/', slug = location.pathname.replace(/\/(index\.html)?$/, '').split('/').pop(), TESELO = '';   // the door that is still closed: the game with this village chosen. Empty: no line
  const IPHONE = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);   // there a picture and a text together lose one of the two: only the text with its link
  const es = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }), wait = ms => new Promise(r => setTimeout(r, ms)), el = (t, a, ...k) => { const e = Object.assign(D.createElement(t), a); e.append(...k.filter(x => x !== null && x !== undefined && x !== '')); return e; };
  const keep = { get(k, d) { try { return JSON.parse(localStorage.getItem('enciende:' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('enciende:' + k, JSON.stringify(v)); } catch (e) { /* closed store: only this visit */ } } };
  let API = 'https://gamekit-api.onrender.com'; if (LOCAL) { try { if (Q.get('api')) { sessionStorage.setItem('enciende:api', Q.get('api')); } API = sessionStorage.getItem('enciende:api') || API; } catch (e) { API = Q.get('api') || API; } NIP.base = '/pueblos/pack/'; }
  const FAR = !!T.pack; if (FAR) { NIP.bases[T[0].slice(0, 2)] = T.pack; }   // a place of another country (lugar/index.html): its houses are others', and the IGN has no streets there

  // ---------- who comes: one word, never the address (the same piece in all the pages)
  const OURS = (() => { try { const q = Q.get('nosotros'); if (q !== null) { localStorage.setItem('adivina:nosotros', q === '0' ? '0' : '1'); } return location.hostname !== 'cesio.es' || localStorage.getItem('adivina:nosotros') === '1'; } catch (e) { return location.hostname !== 'cesio.es'; } })();
  const SRC = (() => {
    const de = Q.get('de'), r = D.referrer; if (['wa', 'fb', 'tt', 'ig', 'yt', 'g', 'press', 'link', 'reyes'].includes(de)) { return de; } let h = ''; try { h = new URL(r).hostname; } catch (e) { return 'direct'; } if (h === 'cesio.es') { return 'link'; }
    return /(^|\.)(whatsapp\.com|wa\.me)$/.test(h) || r.startsWith('android-app://com.whatsapp') ? 'wa' : /(^|\.)facebook\.com$|^fb\.(com|me)$|^com\.facebook\./.test(h) ? 'fb' : /(^|\.)tiktok\.com$/.test(h) ? 'tt' : /(^|\.)instagram\.com$/.test(h) ? 'ig' : /(^|\.)(youtube\.com|youtu\.be)$/.test(h) ? 'yt' : /(^|\.)google\.[a-z.]+$/.test(h) ? 'g' : 'link';
  })();
  const KINGS = SRC === 'reyes';   // from the page of the 5th of January: nothing here says that a village is dark
  const block = +(T[0].match(/\d+/) || [0])[0]; function tell(ev, how) { if (OURS) { return; } try { navigator.sendBeacon(API + '/v1/city/web', new Blob([JSON.stringify({ ev, city: 'enciende', block, src: SRC, how })], { type: 'text/plain' })); } catch (e) { /* not counted */ } }
  // somebody and not a program that looks whether a link works: the first finger, key or wheel, or three seconds with the page in sight
  function person(f) { let left = 3000, from = 0, k = 0, on = true; const go = () => { if (on && !navigator.webdriver) { on = false; clearTimeout(k); f(); } }, look_ = () => { clearTimeout(k); if (from) { left -= Date.now() - from; from = 0; } if (on && D.visibilityState === 'visible') { from = Date.now(); k = setTimeout(go, Math.max(0, left)); } }; for (const e of ['pointerdown', 'keydown', 'wheel', 'touchmove']) { addEventListener(e, go, { capture: true, passive: true, once: true }); } D.addEventListener('visibilitychange', look_); look_(); }
  function again() {   // el día de la última visita se queda en este aparato; se cuenta solo cuánto hace, una vez
    const day = Math.floor(Date.now() / 864e5), was = keep.get('dia', 0), n = day - was; if (n) { keep.set('dia', day); } const how = !was ? 'd0' : n < 1 ? '' : n < 2 ? 'd1' : n < 7 ? 'd2' : n < 30 ? 'd7' : 'd30'; if (how && keep.get('dia', 0) === day) { tell('again', how); }
  }

  // ---------- the server. Without an answer the page says no number, lets people light, and sends it later
  const fake = {}; async function ask(path, body) {
    if (API === 'fake') { await wait(120); const p = body ? body.place : (path.split('/')[3] || '').split('?')[0]; if (!p) { return { lit: Object.fromEntries(T[4].map((a, i) => [a[0], [22 - i, 300]])) }; } const f = fake[p] || (fake[p] = { n: +(Q.get('n') || 14), of: 458, mun: [+(Q.get('n') || 14), 1204], full: '', bits: '' }); if (body) { f.n += body.houses.length; f.mun[0] += body.houses.length; } return Object.assign({}, f); }
    const c = new AbortController(), k = setTimeout(() => c.abort(), 9000); try { const r = await fetch(API + path, body ? { method: 'POST', body: JSON.stringify(body), signal: c.signal } : { signal: c.signal }); if (!r.ok) { const e = new Error('server ' + r.status); e.no = r.status === 400; e.later = +(r.headers.get('Retry-After') || 0); throw e; } return await r.json(); } finally { clearTimeout(k); }
  }
  // a house that stays dark because somebody asked for it: the server says which, and nothing of it is kept or sent from here
  let dim = new Set(); const dimly = () => { hint(tr('Esta casa se queda a oscuras. Puedes encender otra.')); say.className = 'done'; }; function stays(p, L) {
    if (!L || !L.length) { return; } const m = keep.get('mias', {}); if (m[p]) { m[p] = m[p].filter(i => !L.includes(i)); keep.set('mias', m); } if (p !== place || !P) { return; }
    for (const i of L) { dim.add(i); lit[i] = 0; } mine = mine.filter(i => !dim.has(i)); anim = anim.filter(a => !dim.has(a.i)); shot = whole = null; const sent = given && dim.has(given.i), own = dim.has(last); if (sent) { given = null; tag.classList.remove('on'); }
    if (own) { last = mine.length ? mine[mine.length - 1] : -1; send.hidden = last < 0; if ($('pic')) { history.back(); } dimly(); } else if (sent && view) { still = false; fly(P.fit(cv.width, cv.height, pad()), CALM ? 0 : 900); start(); dimly(); } if (view) { paint(); }
  }
  let queue = keep.get('cola', {}), timer = 0, since = 0, lastPut = 0, due = 0, busy = false, fails = 0; const left = () => Object.values(queue).reduce((a, l) => a + l.length, 0);
  // without an answer (no network, a server that starts again): nothing is said, the houses stay lit and wait here. It asks again after 6 s, and every 6 s while somebody goes on lighting; if not, 12, 24, 48, 64. Each phone at its own moment, and never for the last time
  function put(p, i) { (queue[p] = queue[p] || []).push(i); keep.set('cola', queue); lastPut = Date.now(); count(); if (fails) { if (due - Date.now() > 8000) { clearTimeout(timer); due = Date.now() + 6000; timer = setTimeout(flush, 6000); } return; } since = since || Date.now(); clearTimeout(timer); timer = setTimeout(flush, touched ? Math.max(0, Math.min(1000, since + 3000 - Date.now())) : 60); }   // the first one at once: its answer says what has been done. Who lights without a pause sends every 3 seconds
  async function flush() {
    if (busy || !left()) { return; } busy = true; since = 0; const p = Object.keys(queue).find(k => queue[k].length), houses = queue[p].slice(0, 60); let again = 0;
    try { const r = await ask('/v1/lights', { place: p, houses, via: 'web' }); fails = 0; queue[p] = queue[p].slice(houses.length); if (r.mun) { const j = keep.get('just', {}), now = Date.now(); for (const k in j) { if (now - j[k][2] > 6e5) { delete j[k]; } } j[T[0]] = [...r.mun, now]; keep.set('just', j); } if (p === place) { told(r); } done(p, houses.length - (r.closed || []).length); stays(p, r.closed); }   // 'just': the map of the country is up to 30 s older, it reads this
    catch (e) { if (e.no) { queue[p] = queue[p].slice(houses.length); } else { again = Math.max(Math.min(Date.now() - lastPut < 30000 ? 6 : 64, 6 * 2 ** fails++), e.later || 0) * (1000 + Math.random() * 400); } }
    for (const k in queue) { if (!queue[k].length) { delete queue[k]; } } keep.set('cola', queue); busy = false; clearTimeout(timer); due = Date.now() + again; if (left()) { timer = setTimeout(flush, again || 50); }
  }
  addEventListener('online', flush); D.addEventListener('visibilitychange', () => {   // on leaving: a copy goes out, and all of it stays in the queue. sendBeacon says yes also when nobody is there; only the server's answer takes a house out, and the server counts it once
    if (D.visibilityState !== 'hidden') { flush(); return; } if (busy || API === 'fake') { return; } for (const p in queue) { const h = queue[p].slice(0, 60); if (h.length) { try { navigator.sendBeacon(API + '/v1/lights', new Blob([JSON.stringify({ place: p, houses: h, via: 'web' })], { type: 'text/plain' })); } catch (e) { /* the next visit */ } } }
  });

  // ---------- the words: on the button, beside the house, in the message, and what the picture asks
  const WORDS = [['Sin decir nada', '', '', '¿Cuál es tu pueblo?'], ['La casa de mis abuelos', 'La casa de mis abuelos', 'la casa de los abuelos', '¿Es esta?'], ['Mi casa', 'Mi casa', 'mi casa', '¿Dónde está la tuya?'], ['Donde nací', 'La casa donde nací', 'la casa donde nací', '¿Dónde está la tuya?'], ['La casa de mis padres', 'La casa de mis padres', 'la casa de mis padres', '¿Es esta?'], ['Donde veraneaba', 'La casa donde veraneaba', 'la casa donde veraneaba', '¿Dónde está la tuya?']], ORDER = [1, 2, 3, 4, 5, 0];
  D.documentElement.lang = LANG === 'va' ? 'ca-valencia' : LANG; if (T10) { D.title = tr('{x}: enciende tu casa', { x: T[1] }); }
  const month = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '), day = s => { const [, m, d] = s.split('-').map(Number); return T10 ? [d, m] : `${d} de ${month[m - 1]}`; };
  const source = () => FAR ? '© OpenStreetMap contributors, Microsoft, Google, Esri, Overture Maps · ODbL' : '© ' + register(T[0].slice(0, 2)) + ', IGN';
  const register = c => ({ '01': 'Diputación Foral de Álava', '20': 'Diputación Foral de Gipuzkoa', '31': 'Gobierno de Navarra', '48': 'Diputación Foral de Bizkaia' })[c] || tr('Catastro');

  // ---------- the page
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, cv = el('canvas', { id: 'plan', tabIndex: 0 }); cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', tr('Plano de noche. Con las flechas se mueve, con más y menos se acerca y se aleja, con Intro se enciende la casa del centro.'));
  const mute = el('button', { id: 'mute', hidden: true, innerHTML: svg('<path d="M4 9.600v4.800h3.300L12 18.400V5.600L7.300 9.600z"/><path class="on" d="M15.300 9a4.200 4.200 0 0 1 0 6M17.900 6.500a7.800 7.800 0 0 1 0 11"/><path class="off" d="m15.700 9.700 4.600 4.600M20.300 9.700l-4.600 4.600"/>') });
  $('sign').after(el('p', { id: 'count', className: 'wait' })); $('top').append(mute); $('count').setAttribute('aria-live', 'polite');
  const say = el('p', { id: 'say' }), more = el('p', { hidden: true }), send = el('button', { id: 'send', className: 'plate', textContent: tr('Enviar esta casa'), hidden: true }), links = el('div', { className: 'links' }), dark = el('button', { id: 'dark', className: 'way', hidden: true, textContent: tr('Llévame a una casa a oscuras'), onclick: () => lead() }), tag = el('div', { id: 'tag' }), ways = el('div', { id: 'ways', hidden: true }), doors = el('div', { id: 'doors', hidden: true }), photo = el('canvas', { id: 'photo' }), low = el('div', { id: 'low' }, say, more, ways, doors, dark, send, links);
  D.body.prepend(cv, photo, el('i', { id: 'cross' }), tag); D.body.append(low);
  const other = el('button', { textContent: tr('Mi casa no está en este plano'), hidden: !T[3], onclick: () => villages() }), src = el('button', { className: 'src', textContent: source(), onclick: () => credits() });
  const game = el('a', { id: 'teselo', hidden: true, href: TESELO || '#', textContent: tr('¿Quieres encender más de cinco en cinco? Juega a Teselo') });
  const UP = (LOCAL ? '../' : HERE) + (LANG === 'es' ? '' : LANG + '/'), FIRST = /[#&]primera\b/.test(location.hash), out = el('a', { href: UP, textContent: tr('Otro pueblo'), hidden: FAR || KINGS }); const every = el('button', { hidden: true, textContent: tr('Enviar el pueblo entero'), onclick: () => { entire(true); send.click(); } }); links.append(every, other, out, game, src);
  const to = LANG !== 'es' ? 'es' : FAR ? '' : PHONE === 'es' ? '' : PHONE; if (to) { src.before(el('button', { id: 'lang', lang: to === 'va' ? 'ca-valencia' : to, textContent: { es: 'Castellano', gl: 'Galego', ca: 'Català', va: 'Valencià' }[to], onclick: () => { try { sessionStorage.setItem('enciende:l', to); localStorage.setItem('enciende:l', to); } catch (e) { /* closed store: the phone goes on saying it */ } location.reload(); } })); }   // #primera: who has no village has come to light one that is dark
  doors.append(el('button', { className: 'way', textContent: tr('Sí, enciendo otra casa'), onclick: () => begin() }), el('a', { className: 'way', href: UP, textContent: tr('Mi pueblo es otro') }));

  let Find = null, place = T[0], name = T[1], P = null, lit = new Uint8Array(0), mine = [], last = -1, nums = null, view = null, dpr = 1, given = null, turn = 0, touched = 0, still = false, guest = -1, ahead = null, line = false, opening = false; const first = new Set(), began = {}, fresh = {};   // guest: what the link said of its house
  const hash = () => Object.fromEntries(location.hash.slice(1).split('&').map(s => s.split('=')).filter(a => a[1]));
  function told(r) { nums = Object.assign({}, r); if (r.mun && !(place in began)) { began[place] = amount()[0]; } if (r.mun && r.mun[0] === r.mun[1] && !keep.get('win', {})[T[0]]) { const w = keep.get('win', {}); w[T[0]] = 1; keep.set('win', w); if (touched) { tell('win'); } } count(); if (isFull() && !touched && last < 0) { entire(true); } helps(); }
  const amount = () => place !== T[0] ? [nums.n, nums.of] : nums.mun, casa = () => guest >= 0 || FIRST ? 'una casa' : 'tu casa';
  // ---------- a village with all its houses lit: the date, whether it is the only one of Spain, the button that sends all of it, and the way to the houses that are still dark
  let all = false, only1 = false, fed = '', lastHere = '', ring = null, blink = null, goal = -1, leading = false, seen_ = 0; const isFull = () => !!nums && !!nums.mun && amount()[0] >= amount()[1];
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(v => String(v).padStart(2, '0')).join('-'); }, since_ = () => !isFull() ? '' : nums.full && (place !== T[0] || nums.of === nums.mun[1]) ? nums.full : lastHere === place ? today() : '';   // the date of the server is the one of this plan: where the council has villages in other plans it is not said
  function entire(v) { all = v; send.textContent = tr(v ? 'Enviar el pueblo entero' : 'Enviar esta casa'); helps(); }
  const darkOnes = () => { const L = []; for (let i = 0; i < P.n; i++) { if (P.can[i] && !lit[i] && !dim.has(i) && !anim.some(a => a.i === i)) { L.push(i); } } return L; };
  function helps() { every.hidden = all || !isFull(); if (!nums || !P) { dark.hidden = true; return; } const n = nums.of - nums.n; dark.hidden = isFull() || n < 1 || !(touched >= 10 || nums.n * 2 >= nums.of) || KINGS; }
  async function alone() { if (FAR || place !== T[0]) { return false; } const r = await ask('/v1/lights').catch(() => null); return !!(r && r.lit) && Object.entries(r.lit).every(([id, [n, of]]) => id === T[0] || n < of); }   // the first of Spain: no other council is full
  function merge(a) { const b = NIP.bits(a.bits, P.n); for (let i = 0; i < P.n; i++) { if (b[i] && !(given && given.dark && given.i === i)) { lit[i] = 1; } } seen_ = Date.now(); return b; }
  async function fresher() {   // what others have lit since the page was opened; and a house lit here that the server does not have goes again
    const me = turn, r = await ask('/v1/lights/' + place).catch(() => null); if (!r || me !== turn || !P) { return; } const b = merge(r), waits = new Set(queue[place] || []); if (!busy) { for (const i of mine) { if (P.can[i] && !b[i] && !dim.has(i) && !waits.has(i)) { put(place, i); } } } told(r); shot = whole = null; soon();
  }
  async function feast() {   // the last house of the village: the view goes out to all of it
    if (fed === place) { return; } fed = lastHere = place; const me = turn; const [one] = await Promise.all([alone(), fresher()]); if (me !== turn) { return; } while ($('sheet') || D.body.classList.contains('playing') || low.classList.contains('asks') || F.size) { await wait(300); } if (me !== turn) { return; }
    only1 = one; leading = false; blink = null; given = null; tag.classList.remove('on'); entire(true); hint(tr(one ? '{x} es el primer pueblo de España con todas sus casas encendidas.' : '{x} está entero encendido.', { x: name })); only(); const i = last; if (await fly(P.fit(cv.width, cv.height, pad()), CALM ? 0 : 3400)) { wave(i); }
  }
  function wave(i) {   // a stronger light goes from that house to the last one, once
    if (CALM || cost > 70 || !P || !view) { return; } const x = i >= 0 ? P.cx[i] : view.x, y = i >= 0 ? P.cy[i] : view.y, d = Float32Array.from(P.cx, (a, k) => Math.hypot(a - x, P.cy[k] - y)), [a, b, c, e] = P.box, far = Math.max(Math.hypot(a - x, b - y), Math.hypot(c - x, b - y), Math.hypot(a - x, e - y), Math.hypot(c - x, e - y)), w = far * .16, me = flight, t0 = performance.now(), ms = 1900;
    const f = now => { const r = (now - t0) / ms * (far + w); if (me !== flight || r > far + w) { ring = null; soon(); return; } ring = []; for (let k = 0; k < P.n; k++) { if (lit[k] && d[k] < r && d[k] > r - w) { ring.push(k); } } paint(); requestAnimationFrame(f); }; requestAnimationFrame(f);
  }
  async function lead() {   // to the nearest dark house, near enough to touch it; it shines and goes dark twice
    leading = true; if (Date.now() - seen_ > 15000) { await Promise.race([fresher(), wait(900)]); } if (!P || !view || isFull()) { return; } const L = darkOnes(); if (!L.length) { leading = false; if (nums && nums.n >= nums.of) { hint(tr('Aquí ya están todas encendidas. Faltan casas de otras aldeas.'), el('button', { className: 'way', textContent: tr('Ver las aldeas'), onclick: () => villages() })); } return; }
    let best = L[0], top = 1e18; for (const i of L) { const e = (P.cx[i] - view.x) ** 2 + (P.cy[i] - view.y) ** 2; if (e < top) { top = e; best = i; } } goal = best; const n = nums.of - nums.n - (queue[place] || []).length; hint(tr(n <= 1 ? 'Queda {n} casa a oscuras.' : 'Quedan {n} casas a oscuras.', { n: es(Math.max(1, n)) })); line = true; say.className = 'done';
    const me = ++calls, to = aim(P.cx[best], P.cy[best]); to.z = Math.max(to.z, 2.4 * dpr); const [t, b] = clear(); to.x = P.cx[best]; to.y = P.cy[best] + P.H[best] * .26 + (t - b) / 2 / to.z; if (!await fly(to, 620)) { if (me === calls) { onward(); } return; } if (me !== calls || CALM) { return; }
    const t0 = performance.now(), f = now => { const u = (now - t0) / 1500; if (me !== calls || goal !== best || u > 1) { if (blink && blink[0] === best) { blink = null; if (P && P.v && !lit[best] && goal === best) { P.light(cv, best, 0); } } return; } blink = [best, Math.sin(u * Math.PI * 2) ** 2 * .8]; if (P && P.v && !moving) { P.light(cv, best, blink[1]); } requestAnimationFrame(f); }; requestAnimationFrame(f);
  }
  let calls = 0, next = 0; function onward() { clearTimeout(next); if (!leading) { return; } next = setTimeout(() => { if (!leading || !P || !view || F.size || $('sheet')) { return; } const [t, b] = clear(); if (!darkOnes().some(i => { const X = cv.width / 2 + (P.cx[i] - view.x) * view.z, Y = cv.height / 2 - (P.cy[i] + P.H[i] * .26 - view.y) * view.z; const m = 18 * dpr; return X > m && X < cv.width - m && Y > t + m && Y < cv.height - b - m; })) { lead(); } }, 450); }   // who has asked for the dark ones goes on to the next when none is left on the screen; moving the plan with the finger ends it
  function done(p, k) {   // what has been done, only with the answer of the server
    if (p === place && touched && isFull()) { feast(); return; } if (k < 1) { return; } fresh[p] = (fresh[p] || 0) + k; if (p !== place || !touched || !nums || !nums.mun || !(line || say.hidden)) { return; } const [n, of] = amount(), own = place !== T[0] ? fresh[p] : Object.values(fresh).reduce((a, b) => a + b, 0); if (began[place] === 0 && n === own) { first.add(place); }
    const d = ahead && ahead[1] - nums.mun[0]; hint(touched > 1 && d > 0 ? tr('{x} lleva {n} casas. Os gana por {k}.', { x: ahead[0], n: es(ahead[1]), k: es(d) }) : first.has(place) && touched === 1 && !KINGS ? tr('{x} ya no está a oscuras.', { x: name }) : n === 1 ? tr('Ya hay una casa con luz en {x}.', { x: name }) : tr('Ya son {n} casas con luz en {x}.', { n: es(n), x: name })); line = true; say.className = 'done'; if (P) { shot = null; soon(); }
  }
  function count() {   // «Cudillero» is on the sign: the line goes on from it
    const c = $('count'); if (!nums) { c.classList.add('wait'); return; } const [n0, of] = amount(), wait_ = (queue[place] || []).length, n = n0 >= of ? n0 : Math.min(of - (n0 + wait_ >= of ? 1 : 0), n0 + wait_); c.replaceChildren();   // with the ones that wait to be sent; whole, only when the server says it
    if (!n) { c.append(KINGS ? '' : tr('está a oscuras')); } else if (n >= of) { c.append(since_() ? tr('está entero encendido desde el {d}', { d: day(since_()) }) : tr('está entero encendido')); } else { const [a, b] = tr(n === 1 ? '{n} casa encendida de {m}' : '{n} casas encendidas de {m}', { n: '|', m: es(of) }).split('|'); c.append(a, el('b', { textContent: es(n) }), b); } c.classList.remove('wait');
  }
  function sign(n, under) { $('sign').firstElementChild.textContent = n; $('sign').style.setProperty('--n', (n.length < 13 ? 38 : n.length < 19 ? 32 : n.length < 30 ? 27 : 24) + 'px'); const s = $('sign').querySelector('small'); if (s) { s.remove(); } if (under) { $('sign').append(el('small', { textContent: under })); } }
  function only(q) { const on = !!q || !!(Find && Find.on); send.hidden = on || (last < 0 && !all); low.classList.toggle('asks', on); }   // while it asks for a house, or in the photo, there is no button to send another one
  function hint(s, b, q) { line = opening = false; only(q); say.className = ''; doors.hidden = true; out.hidden = FAR || KINGS; say.textContent = s || ''; say.hidden = !s; more.replaceChildren(...[].concat(b || [])); more.hidden = !b; }

  // ---------- drawing: once, and only what changes again. While the picture moves and the phone is slow, the last picture is moved instead
  const snap = D.createElement('canvas'), wide = D.createElement('canvas'); let whole = null, later = 0, cost = 8, asked = 0, moving = false, rest = 0, shot = null;
  const pad = () => { const a = $('sign').getBoundingClientRect(), b = low.getBoundingClientRect(), wide = innerWidth > 819; return { t: (a.bottom + (wide ? 20 : 46)) * dpr, b: (innerHeight - b.top - (wide ? 40 : 52)) * dpr, l: 14 * dpr, r: 14 * dpr }; };
  const clear = () => [$('count').getBoundingClientRect().bottom * dpr, (innerHeight - (say.hidden ? more.hidden ? send.hidden ? links : send : more : say).getBoundingClientRect().top + 8) * dpr];
  function size() { dpr = Math.min(3, devicePixelRatio || 1); const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  function paint(quick) {
    asked = 0; if (!P || !view) { return; } const g = cv.getContext('2d');
    const there = () => Object.assign({}, P.v, { z: view.z, x: view.x, y: view.y, ox: cv.width / 2 - view.x * view.z, oy: cv.height / 2 + view.y * view.z, w: cv.width, h: cv.height, dpr });
    if (quick && moving && cost > 15 && shot) { g.fillStyle = '#060708'; g.fillRect(0, 0, cv.width, cv.height); for (const [c, s] of [[wide, whole], [snap, shot]]) { if (s) { const k = view.z / s.z; g.drawImage(c, cv.width / 2 - (view.x - s.x) * view.z - cv.width / 2 * k, cv.height / 2 + (view.y - s.y) * view.z - cv.height / 2 * k, cv.width * k, cv.height * k); } } P.v = there(); label(); if (Find) { Find.paint(); } return; }
    if (given) { P.v = there(); label(); }
    const t = performance.now(); P.draw(cv, { lit, mine: ring || (all ? [] : given ? given.dark ? mine.filter(i => i !== given.i) : mine.concat(given.i) : mine), at: view, dpr, clear: clear(), avoid: box, labels: !still && !(given && moving), keep: moving, only: anim.map(a => [a.i, a.k]).concat(blink ? [blink] : []) }); cost = cost * .7 + (performance.now() - t) * .3;
    if (!moving && cost > 9) { if (snap.width !== cv.width || snap.height !== cv.height) { snap.width = cv.width; snap.height = cv.height; } snap.getContext('2d').drawImage(cv, 0, 0); shot = Object.assign({}, view); if (cost > 15 && !whole) { clearTimeout(later); later = setTimeout(around, 40); } } label(); if (Find) { Find.paint(); }
  }
  function around() { if (!P || !view || moving || whole) { return; } const f = P.fit(cv.width, cv.height, pad()), z = f.z * .62, was = [P.v, P.o, P.tags, P.old, P.mine, P.pow.slice()]; wide.width = cv.width >> 1; wide.height = cv.height >> 1; P.draw(wide, { lit, mine: all ? [] : mine, at: { x: f.x, y: f.y, z: z / 2 }, dpr: dpr / 2, labels: false }); [P.v, P.o, P.tags, P.old, P.mine] = was; P.pow.set(was[5]); whole = { x: f.x, y: f.y, z }; }
  const soon = () => { if (!asked) { asked = requestAnimationFrame(() => paint(true)); } }, move = () => { moving = true; clearTimeout(rest); rest = setTimeout(() => { moving = false; soon(); }, 110); soon(); };
  function bound() { const f = P.fit(cv.width, cv.height, pad()), [a, b, c, d] = P.box, m = 60; view.z = Math.max(f.z * .8, Math.min(10 * dpr, view.z)); view.x = Math.max(Math.min(a, f.x) - m, Math.min(Math.max(c, f.x) + m, view.x)); view.y = Math.max(Math.min(b, f.y) - m, Math.min(Math.max(d, f.y) + m, view.y)); }
  let flight = 0; function fly(to, ms, ease) {   // zoom and place go together, as when one comes near
    const me = ++flight, a = Object.assign({}, view), t0 = performance.now(); if (CALM || !ms) { view = Object.assign({}, to); moving = false; paint(); return Promise.resolve(true); }
    return new Promise(ok => { const f = now => { if (me !== flight) { ok(false); return; } const t = Math.min(1, (now - t0) / ms), k = ease ? ease(t) : t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, z = a.z * (to.z / a.z) ** k, q = Math.abs(to.z - a.z) < 1e-6 * a.z ? k : (1 / a.z - 1 / z) / (1 / a.z - 1 / to.z); view = { z, x: a.x + (to.x - a.x) * q, y: a.y + (to.y - a.y) * q }; moving = t < 1; paint(true); if (t < 1) { requestAnimationFrame(f); } else { paint(); ok(true); } }; requestAnimationFrame(f); });
  }

  // ---------- a light
  let anim = []; function light(i, slow) {
    const a = { i, k: 0 }, t0 = performance.now(), ms = slow || 250; if (CALM) { lit[i] = 1; paint(); return; } anim.push(a);
    const f = now => { if (dim.has(i)) { return; } const t = Math.min(1, (now - t0) / ms); a.k = 1 - (1 - t) ** 3; if (t >= 1) { lit[i] = 1; anim = anim.filter(x => x !== a); } if (P && P.v && !moving) { P.light(cv, i, a.k); if (t >= 1) { shot = null; soon(); } } if (t < 1) { requestAnimationFrame(f); } }; requestAnimationFrame(f);
    setTimeout(() => { if (anim.includes(a)) { lit[i] = 1; anim = anim.filter(x => x !== a); if (P && view) { shot = null; paint(); } } }, ms + 200);   // a browser that gives no frames (starting, saving battery) lights it all the same
  }
  let ac = null, quiet = keep.get('mudo', 0); const NOTES = [0, 4, 7, 9, 12, 16, 19]; let step = 0;
  function note() {   // one soft note for each house, going up; only after a finger has touched the page
    if (quiet) { return; } try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') { ac.resume(); } const t = ac.currentTime + .01, f = 392 * 2 ** (NOTES[step++ % NOTES.length] / 12), out = ac.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.13, t + .012); out.gain.exponentialRampToValueAtTime(.0004, t + 1.5); out.connect(ac.destination);
      for (const [m, v] of [[1, 1], [2.003, .32], [3.01, .09]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.value = v; o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.6); }
    } catch (e) { /* no sound */ }
  }
  mute.onclick = () => { quiet = quiet ? 0 : 1; keep.set('mudo', quiet); soundIcon(); if (!quiet) { note(); } }; function soundIcon() { mute.setAttribute('aria-pressed', !!quiet); mute.setAttribute('aria-label', tr(quiet ? 'Poner el sonido' : 'Quitar el sonido')); } soundIcon();

  function touch(i, how) {
    if (dim.has(i)) { dimly(); return; } const dark = !lit[i] && !anim.some(a => a.i === i); last = i; if (goal === i) { goal = -1; blink = null; } note(); if (!mine.includes(i)) { mine.push(i); const m = keep.get('mias', {}); m[place] = mine.slice(-4000); keep.set('mias', m); }
    if (dark) { put(place, i);
      light(i); if (navigator.vibrate && !quiet) { try { navigator.vibrate(8); } catch (e) { /* no matter */ } } } else { soon(); }
    if (given && given.i !== i) { given = null; tag.classList.remove('on'); } touched++; if (touched >= 3) { shelf(); } if (touched === 1) { offer(); } if (touched === 1) { tell('play', how || (Find && (Find.on ? 'photo' : Find.via)) || 'finger'); mute.hidden = false; after(); } if (touched === 3 && TESELO) { game.hidden = false; }
    if (!line) { hint(''); } if (FIRST) { out.textContent = tr('Otro pueblo a oscuras'); out.href = UP + '#primera'; } if (Find) { Find.done(); } entire(false); only(); whole = null; onward();
  }
  async function after() {   // the nearest village that is ahead: only true numbers, and only if it has lights. It is said from the second house on
    const r = await ask('/v1/lights?near=' + T[4].map(a => a[0]).join()).catch(() => null); if (r && nums && nums.mun) { const a = T[4].find(([id]) => r.lit[id] && r.lit[id][0] > Math.max(1, nums.mun[0])); ahead = a ? [a[1], r.lit[a[0]][0]] : null; }
  }

  // a book of ours that is on sale, small, under «Enviar esta casa», once somebody has lit a house: the atlas of the villages under a reservoir where the council has one (code and village), the one of the enigmas in the others. It gives its place to kin() (next/dates.py sale), and to the card of the village
  const UNDER = '01008 Mendizábal|01021 Orenín|08268 Sant Salvador de la Vedella|08303 Sant Romà de Sau|10030 Talavera la Vieja|10216 Granadilla|16142 Gascas de Alarcón|17194 Susqueda|18094 Canales|19060 El Vado|19245 Santa María de Poyos|19257 El Atance|19269 Alcorlo|22109 Jánovas|22113 Mediano|22117 Barasona|22204 Lanuza|24012 Miñera|24021 Vegamián|24025 Burón|24060 Huelde|24115 Bárcena del Río|24123 Oliegos|24130 Riaño|24164 Láncara de Luna|25222 Tiurana|26091 Pajares|26093 Mansilla de la Sierra|27049 Portomarín|29032 Peñarrubia|31028 Artozqui|32030 Aceredo|32083 Alberguería|33027 Salime|34004 Cenera de Zalima|39065 Medianedo|40115 Linares del Arroyo|42215 La Muedra|44071 Santolea|46050 Benagéber|46148 Loriguilla|46246 Tous|49264 Argusino|50105 Fayón|50165 Mequinenza|50268 Tiermas';
  async function offer() {
    if (FAR || typeof kin === 'function') { return; } await wait(CALM ? 0 : 1800); while ($('sheet') || D.body.classList.contains('playing') || low.classList.contains('asks') || !mine.length) { await wait(400); } if ($('libro')) { return; }
    const old = (UNDER.split('|').find(a => a.startsWith(T[0])) || '').slice(6), how = old ? 'agua' : 'enigmas', shop = /^America\//.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? 'com' : 'es';
    const a = el('a', { id: 'anuncio', target: '_blank', rel: 'noopener', href: `https://www.amazon.${shop}/dp/${old ? 'B0HXZ972R8' : 'B0HY1WH7JN'}`, onclick: () => tell('book', how) }, el('u', { textContent: old ? 'Atlas de los pueblos sumergidos' : 'Enigmas en el mapa de España' }), el('small', { textContent: tr('Libro') + ': ' + (old ? tr('con el mapa antiguo de {x}', { x: old }) : tr('40 mapas reales y 240 retos')) }));
    a.style.cssText = 'display:block;width:fit-content;min-height:44px;margin-top:9px;padding:4px 0 2px;color:var(--core);font-size:15px;line-height:1.3;text-decoration:none'; a.lastChild.style.cssText = 'display:block;color:#8b96a1;font-size:14px'; links.before(a); tell('shelf');
    if (P && view && !F.size) { fly({ x: view.x, y: view.y - (a.offsetHeight + 9) / 2 * dpr / view.z, z: view.z }, CALM ? 0 : 400); }
  }

  // the book of all the villages, open at the page of this one: after the third house or after sending, once a visit. Nothing is seen while /pueblos/book-page.js has no address of the book
  let shelved = false; async function shelf() {
    if (shelved || FAR || D.body.classList.contains('playing')) { return; } shelved = true; try {
      await new Promise((ok, no) => D.head.append(el('script', { src: '/pueblos/book-page.js', onload: ok, onerror: no }))); const t = { id: T[0], name: T[1], lat: P.lat, lon: P.lon }, o = { small: true, tell };
      const a = await window.BookPage.card(t, o); if (!a) { return; } const b = innerHeight > 760 ? await window.BookPage.drowned(t, o) : null; while ($('sheet') || D.body.classList.contains('playing') || low.classList.contains('asks')) { await wait(400); }
      if (b) { b.style.cssText = 'text-align:left;padding:11px 0;width:fit-content'; } const d = el('div', { id: 'libro' }, a, b); d.style.cssText = 'margin-top:12px;color:#fff2d9'; if ($('anuncio')) { $('anuncio').remove(); } links.before(d); if (P && view && !F.size) { fly({ x: view.x, y: view.y - (d.offsetHeight + 12) / 2 * dpr / view.z, z: view.z }, CALM ? 0 : 400); }   // the plan goes up as much, so that no light is covered
    } catch (e) { /* the page is as it was */ }
  }

  // ---------- fingers, mouse, keys
  const near = () => 1.55 * dpr, F = new Map(); let from = null, speed = [0, 0], pinch = null;
  cv.addEventListener('pointerdown', e => { if (!P || !view) { return; } flight++; if (cv.setPointerCapture) { cv.setPointerCapture(e.pointerId); } F.set(e.pointerId, [e.clientX, e.clientY]); if (F.size === 1) { from = { x: e.clientX, y: e.clientY, t: e.timeStamp, far: false }; speed = [0, 0]; } else { from = null; pinch = two(); } });
  const two = () => { const [a, b] = [...F.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; };
  function zoomAt(px, py, k) { const x = px * dpr, y = py * dpr, wx = view.x + (x - cv.width / 2) / view.z, wy = view.y - (y - cv.height / 2) / view.z; view.z *= k; const z = Math.max(P.fit(cv.width, cv.height, pad()).z * .8, Math.min(10 * dpr, view.z)); view.z = z; view.x = wx - (x - cv.width / 2) / z; view.y = wy + (y - cv.height / 2) / z; bound(); }
  cv.addEventListener('pointermove', e => {
    const p = F.get(e.pointerId); if (!p) { return; } const dx = e.clientX - p[0], dy = e.clientY - p[1];
    if (F.size === 1) { if (from && !from.far && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 9) { return; } if (from && !from.far) { from.far = true; leading = false; } p[0] = e.clientX; p[1] = e.clientY; const dt = Math.max(1, e.timeStamp - (p[2] || e.timeStamp - 16)); p[2] = e.timeStamp; speed = [speed[0] * .6 + dx / dt * .4, speed[1] * .6 + dy / dt * .4]; view.x -= dx * dpr / view.z; view.y += dy * dpr / view.z; bound(); move(); }
    else { p[0] = e.clientX; p[1] = e.clientY; const n = two(); view.x -= (n.x - pinch.x) * dpr / view.z; view.y += (n.y - pinch.y) * dpr / view.z; zoomAt(n.x, n.y, n.d / pinch.d); pinch = n; move(); }
  });
  const up = e => {
    if (!F.has(e.pointerId)) { return; } F.delete(e.pointerId); if (F.size) { pinch = null; from = null; return; } const f = from; from = null; if (!f || e.type === 'pointercancel') { return; }
    if (!f.far) { if (e.timeStamp - f.t < 900) { tap(e.clientX, e.clientY); } return; }
    let [vx, vy] = speed; if (Math.hypot(vx, vy) > .12 && !CALM) { const me = ++flight; let t = performance.now(); const go = now => { if (me !== flight) { return; } const dt = Math.min(40, now - t); t = now; view.x -= vx * dt * dpr / view.z; view.y += vy * dt * dpr / view.z; const k = Math.exp(-dt / 210); vx *= k; vy *= k; bound(); move(); if (Math.hypot(vx, vy) > .02) { requestAnimationFrame(go); } }; requestAnimationFrame(go); }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); if (P && view) { flight++; zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016))); move(); } }, { passive: false });
  D.addEventListener('gesturestart', e => e.preventDefault());
  // where to come near when somebody has touched far from any house, or where there are few: some houses have to be on the screen, or the next touch is lost. The finger's own place when it has houses; if not, step by step towards the nearest ones
  const side = i => { const { X, Y, at } = P, r = P.big[i]; let d = 1; for (let a = at[r]; a < at[r + 1]; a++) { for (let b = a + 1; b < at[r + 1]; b++) { d = Math.max(d, Math.hypot(X[a] - X[b], Y[a] - Y[b])); } } return P.area[i] / d; };   // metres of its short side
  function aim(x, y) {
    const [t, b] = clear(), w = cv.width - 24 * dpr, h = cv.height - t - b - 24 * dpr, view_ = (x, y, z) => ({ x, y: y + (t - b) / 2 / z, z }), j = P.nearest(x, y, 1e6); if (j < 0) { return view_(x, y, 3.1 * dpr); }
    const L = P.near(j, 10), mid = A => A.sort((a, b) => a - b)[A.length >> 1], mx = mid(L.map(i => P.cx[i])), my = mid(L.map(i => P.cy[i])), want = Math.min(6, L.length); let z = Math.max(1.8, Math.min(3.1, 34 / mid(L.map(side)))) * dpr, best = null, top = -1;
    const seen = (x, y) => { let k = 0; for (let i = 0; i < P.n; i++) { if (P.can[i] && Math.abs(P.cx[i] - x) * z < w / 2 && Math.abs(P.cy[i] + P.H[i] * .26 - y) * z < h / 2) { k++; } } return k; };
    const far = P.nearest(x, y, 20) < 0, ends = [[mx, my], [P.cx[j], P.cy[j]]]; for (;; z = Math.max(1.6 * dpr, z * .8)) {
      for (const k of far ? [.5, .7, .85, 1] : [0, .3, .5, .7, .85, 1]) { for (const [a, c] of ends) { const X = x + (a - x) * k, Y = y + (c - y) * k, n = seen(X, Y); if (n >= want) { return view_(X, Y, z); } if (n > top) { top = n; best = view_(X, Y, z); } } } if (z <= 1.6 * dpr) { return best; }
    }
  }
  function tap(x, y) {
    if (view.z < near()) {   // the houses are smaller than a finger: first it comes near, to where the finger is
      const wx = view.x + (x * dpr - cv.width / 2) / view.z, wy = view.y - (y * dpr - cv.height / 2) / view.z; if (!doors.hidden) { begin(); } hint(tr('Ahora toca una casa')); fly(aim(wx, wy), 620); return;
    }
    const f = Find && Find.on, i = f ? P.nearest((x * dpr - P.v.ox) / view.z, (P.v.oy - y * dpr) / view.z, 18 * dpr / view.z) : tapped(x * dpr, y * dpr); if (i >= 0) { touch(i); if (f) { Find.night(); only(); } }
  }
  function tapped(x, y) {   // a house that is behind another one: the one we have come to is touched when the finger falls on it; and who is lighting many and falls on a lit one, with a dark one beside, wants the dark one
    const i = P.pick(x, y), at = k => { const [a, b] = P.xy(k); return Math.hypot(a - x, b - y) / dpr; }; if (i >= 0 && !lit[i]) { return i; } if (goal >= 0 && !lit[goal] && at(goal) < 26) { return goal; } if (touched < 10 && !leading) { return i; } let b = -1, top = 16; for (const k of darkOnes()) { const e = at(k); if (e < top) { top = e; b = k; } } return b >= 0 ? b : i;
  }
  cv.addEventListener('keydown', e => { if (!P) { return; } const s = 60 * dpr / view.z, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key]; if (k) { view.x += k[0]; view.y += k[1]; bound(); move(); } else if (e.key === '+' || e.key === '-') { zoomAt(innerWidth / 2, innerHeight / 2, e.key === '+' ? 1.4 : .714); move(); } else if (e.key === 'Enter' || e.key === ' ') { tap(innerWidth / 2, innerHeight / 2); } else { return; } e.preventDefault(); });
  addEventListener('resize', () => { if (!P || !view) { return; } whole = null; const w = cv.width; size(); if (w !== cv.width && !touched && !given) { view = P.fit(cv.width, cv.height, pad()); } shot = null; soon(); });

  // ---------- the words beside the house
  let box = null; function label() {   // under its house, or over it when below there is no room; away when the house is away
    box = null; if (!given || !tag.classList.contains('on')) { return; } const i = given.i, [x, y] = P.xy(i), W = tag.offsetWidth, H = tag.offsetHeight, a = x / dpr, b = y / dpr, foot = Math.max(b + 10, P.foot(i) / dpr), roof = (P.v.oy - (P.y1[i] + P.H[i] * .52) * P.v.z) / dpr, [c, e] = clear(), hi = c / dpr + 6, lo = innerHeight - e / dpr;
    const l = Math.max(16, Math.min(innerWidth - 16 - W, a - Math.min(W / 2, 90))), under = foot + 42 + H < lo, up = !under && roof - 42 - H > hi, over = !under && !up, t = up ? roof - 42 - H : over ? lo - H - 4 : foot + 42, off = (P.v.ox + P.x1[i] * P.v.z) < 0 || (P.v.ox + P.x0[i] * P.v.z) / dpr > innerWidth || foot < hi || roof > lo; tag.classList.toggle('over', over); tag.classList.toggle('off', off); tag.classList.toggle('up', up); if (off) { return; }
    tag.style.transform = `translate(${l.toFixed(1)}px,${t.toFixed(1)}px)`; tag.style.setProperty('--at', Math.max(3, Math.min(W - 3, a - l)).toFixed(1) + 'px'); box = [l - 4, t - 4, l + W + 4, t + H + 4].map(v => v * dpr);
  }

  // ---------- opening a place
  async function open(id, n, o) {
    const me = ++turn; o = o || {}; if (Find) { Find.done(); Find.night(); } place = id; name = n; P = null; nums = null; last = -1; given = null; dim = new Set(); guest = -1; whole = null; only1 = leading = false; goal = -1; ring = blink = null; entire(false); tag.classList.remove('on'); send.hidden = true; more.hidden = true; count(); sign(n, id === T[0] ? '' : T[1]); cv.classList.remove('on'); hint(''); other.textContent = tr(id === T[0] ? 'Mi casa no está en este plano' : 'Otra aldea');
    const own = (keep.get('mias', {})[id] || []), some = [...new Set([o.house, ...own.slice(0, 5), ...own.slice(-5)])].filter(i => Number.isInteger(i) && i >= 0).slice(0, 10);   // only of the house of the link and of those lit here does it ask whether they have to stay dark
    const lights = ask('/v1/lights/' + id + (some.length ? '?ask=' + some : '')).catch(e => some.length && /^server 4/.test(e.message) ? ask('/v1/lights/' + id) : null).catch(() => null), font = D.fonts ? D.fonts.load('600 12px Overpass').catch(() => null) : null; let q; try { q = await NIP.load(id); } catch (e) { q = await wait(1500).then(() => NIP.load(id)).catch(() => null); }
    if (me !== turn) { return; } if (!q) { hint(tr('No se ha podido abrir el plano.'), el('button', { className: 'plate', textContent: tr('Probar otra vez'), onclick: () => open(id, n, o) })); return; }
    P = q; mine = (keep.get('mias', {})[id] || []).filter(i => i < P.n); lit = new Uint8Array(P.n); for (const i of mine) { lit[i] = 1; } const link_ = o.house >= 0 && o.house < P.n && P.can[o.house]; guest = link_ ? WORDS[o.d] ? o.d : 0 : -1;
    const r = await Promise.race([lights, wait(link_ ? 900 : 700)]); await Promise.race([font, wait(300)]); if (me !== turn) { return; } const put_ = a => { if (!a) { return; } merge(a); told(a); stays(id, a.closed); if (isFull()) { fed = place; alone().then(v => { if (me === turn) { only1 = v; } }); } };
    size(); if (link_) { given = { i: o.house, d: o.d, dark: true }; } if (r) { put_(r); } else { (async () => { let a = await lights; for (let s = 5; !a && me === turn; s = Math.min(60, s * 2)) { await wait(s * (1000 + Math.random() * 400)); if (me !== turn) { return; } a = await ask('/v1/lights/' + id).catch(() => null); } if (a && me === turn) { put_(a); shot = whole = null; if (opening) { start(); } soon(); } })(); }   // without an answer it asks again: what others have lit is not lost for the whole visit
    if (!FAR) P.streets().then(() => { if (me === turn) { shot = whole = null; if (!moving) { soon(); } } }).catch(() => null);
    if (link_ && given) { await arrive(me); } else { view = P.fit(cv.width, cv.height, pad()); shot = null; paint(); cv.classList.add('on'); start(); if (link_) { dimly(); } else if (!isFull()) { invite(me); } else { setTimeout(() => { if (me === turn && !touched && !moving && !F.size) { wave(-1); } }, 700); } } setTimeout(flush, 1500);
  }
  function begin() { hint(tr('Toca una casa')); if (Find) { Find.show(); } if (P && view) { shot = null; soon(); } }
  // who has just come does not know that the houses can be touched, nor which is his in a plan so small: after a second it comes near to some houses, by one with light if there is one, and a dark one lights and goes out until the first finger
  async function invite(me) {
    const was = flight; await wait(1000); const free = () => me === turn && !touched && !F.size && !moving && !leading && !$('sheet') && !(Find && Find.on) && P && view; if (!free() || was !== flight || isFull()) { return; } const f = view;
    if (view.z < near()) { let x = f.x, y = f.y - (clear()[0] - clear()[1]) / 2 / f.z, top = 1e18; const cx = x, cy = y; for (let i = 0; i < P.n; i++) { if (lit[i] && P.can[i]) { const e = (P.cx[i] - cx) ** 2 + (P.cy[i] - cy) ** 2; if (e < top) { top = e; x = P.cx[i]; y = P.cy[i]; } } } if (!await fly(aim(x, y), 1500)) { return; } }
    if (CALM) { return; } const go = flight; let i = -1, top = 1e18; const [t, b] = clear(), X = cv.width / 2, Y = (t + cv.height - b) / 2; for (const k of darkOnes()) { const [x, y] = P.xy(k), e = (x - X) ** 2 + (y - Y) ** 2; if (e < top && P.pick(x, y, 0) === k) { top = e; i = k; } } if (i < 0) { return; }
    const t0 = performance.now(), run = now => { if (!free() || go !== flight || lit[i]) { if (blink && blink[0] === i) { blink = null; if (P && P.v && !lit[i] && me === turn) { shot = null; soon(); } } return; } const u = ((now - t0) % 2600) / 2600, k = u < .5 ? Math.sin(u * 2 * Math.PI) ** .7 : 0; if (P.v && (k || blink)) { blink = k ? [i, k] : null; P.light(cv, i, k); } requestAnimationFrame(run); }; requestAnimationFrame(run);
  }
  function start() {   // the first words: what the touch does
    const words = tr(isFull() ? 'Toca tu casa' : 'Toca una casa y enciéndela'); if (Find) { Find.show(); }
    if (FIRST) { hint(tr(nums && nums.mun && !amount()[0] ? 'Enciende su primera casa' : 'Toca una casa y enciéndela')); } else if (T[2] && place === T[0]) { hint(words, [tr('De {x} solo hemos dibujado el centro. ¿Tu familia es de un pueblo?', { x: name }) + ' ', el('a', { href: UP, textContent: tr('Búscalo') })]); } else { hint(words); } opening = true;
  }
  // who opens a link: that house in the dark, its light comes on, its words, and then the whole village
  async function arrive(me) {
    const i = given.i, W = WORDS[given.d] || WORDS[0]; lit[i] = 0; still = true; const m = { t: 150 * dpr, b: 190 * dpr, l: 0, r: 0 }, c = P.close(i, cv.width, cv.height, m, dpr), tall = P.y1[i] - P.y0[i] + P.H[i] * .52, z = Math.min(c.z, (cv.height - 385 * dpr) / tall, (cv.width - 36 * dpr) / (P.x1[i] - P.x0[i])); view = z < c.z ? { z, x: (P.x0[i] + P.x1[i]) / 2, y: P.y0[i] + (cv.height / 2 - 230 * dpr) / z } : c;   // a long house comes whole, with room for its words under it
    shot = null; paint(); cv.classList.add('on');
    await wait(CALM ? 200 : 1000); if (me !== turn || !given || given.i !== i) { still = false; return; } given.dark = false; light(i, 520);   // it is not kept as one of mine
   
    tag.replaceChildren(...[W[1] && D.createTextNode(tr(W[1])), W[3] === '¿Es esta?' && el('small', { textContent: tr('¿No es esta? Toca la buena.') })].filter(Boolean)); await wait(420); if (me !== turn || !given) { still = false; return; } if (tag.firstChild) { tag.classList.add('on'); label(); }
    const go = flight; await wait(CALM ? 900 : 2300); if (me !== turn) { still = false; return; } if (!touched && say.hidden) { hint(tr('¿Conoces {x}?', { x: name })); doors.hidden = false; out.hidden = true; } if (go !== flight || touched) { still = false; soon(); return; } await fly(P.fit(cv.width, cv.height, pad()), CALM ? 0 : 2100, t => t < .5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2); still = false; soon();
  }

  // ---------- sheets
  let back = null; function sheet(title, ...kids) {
    const over = !!$('sheet'); shut(); if (!over) { back = D.activeElement; } const s = el('section', { id: 'sheet' }, el('header', {}, el('h2', { textContent: title }), el('button', { className: 'x', ariaLabel: tr('Cerrar'), innerHTML: svg('<path d="M5 5l14 14M19 5 5 19"/>'), onclick: () => history.back() })), ...kids); s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', title); D.body.append(s); if (!over) { history.pushState({ sheet: 1 }, ''); } s.querySelector('.x').focus({ preventScroll: true }); return s;
  }
  function shut() { const s = $('sheet'); if (s) { s.remove(); if (back) { back.focus({ preventScroll: true }); } } } addEventListener('popstate', shut); addEventListener('keydown', e => { if (e.key === 'Escape' && $('sheet')) { history.back(); } });
  const PRIVATE = ['No están todas las casas: faltan las que quedan sueltas en el campo y los barrios de las ciudades. Un bloque de pisos cuenta como una casa.', 'Cada edificio es uno real, dibujado con su forma y sus plantas: © Dirección General del Catastro, © Bizkaiko Foru Aldundia, © Gipuzkoako Foru Aldundia (CC BY-SA 4.0), © Arabako Foru Aldundia, Gobierno de Navarra. Los tejados y las ventanas son inventados.', 'Calles, números, relieve y foto aérea: CC BY 4.0 scne.es, Instituto Geográfico Nacional. Tu navegador se los pide a ese instituto.', 'Nombres de iglesias y ayuntamientos: © colaboradores de OpenStreetMap (ODbL).', 'Si buscas tu casa por la calle, esa calle se pregunta al Instituto Geográfico Nacional. A nosotros no nos llega la calle: solo contamos si la casa se encontró por la calle, en la foto o con el dedo.'], KEPT = ['Cuando enciendes una casa guardamos qué casa es, el día y si la encendiste desde esta página o desde nuestro juego, Teselo. No guardamos quién eres ni las palabras que mandas con ella.',
    'Contamos, en cada pueblo, cuántas veces se abre esta página, se enciende una casa y se envía, y si se ve o se toca el anuncio de un libro. También de dónde viene la visita (WhatsApp, TikTok, un periódico…). No sabemos quién es cada persona. Nuestro servidor usa tu dirección de internet un minuto para frenar a los robots y la borra. Las empresas que nos alojan (GitHub y Render) pueden guardarla en sus registros de seguridad.',
    'Tu móvil recuerda qué día viniste. Contamos si alguien viene por primera vez o vuelve, y si han pasado días, semanas o meses. No sabemos quién.', 'Cuáles has encendido tú y tus ajustes se guardan solo en este aparato.', 'La luz no se apaga sola. Si quieres que quitemos la de una casa, escribe a hello@cesio.dev.'], paragraphs = L => L.map(s => `<p>${tr(s).replace('hello@cesio.dev', '<a href="mailto:hello@cesio.dev">$&</a>')}</p>`).join('');
  const HOUSES_FAR = '<p>Los edificios: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, Microsoft, <a href="https://creativecommons.org/licenses/by/4.0/">Google Open Buildings</a>, <a href="https://creativecommons.org/licenses/by/4.0/">Esri Community Maps contributors</a>, TomTom · Overture Maps Foundation · <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a>. Muchos los ha encontrado un programa en fotos aéreas: puede faltar alguna casa. Los tejados y las ventanas son inventados. Los nombres de los pueblos: GeoNames (CC BY 4.0). Los nombres de iglesias, plazas y escuelas: Copyright 2024 Foursquare Labs, Inc. All rights reserved (Apache 2.0).</p>';
  function credits() {
    sheet(tr('Datos y privacidad'), el('div', { className: 'text', innerHTML: `${FAR ? HOUSES_FAR : paragraphs(PRIVATE)}${paragraphs(KEPT)}<p>${tr('Hecho por Cesio, en Valencia.')} <a href="mailto:hello@cesio.dev">hello@cesio.dev</a></p>${FAR ? '' : `<p><a href="/pueblos/${slug}/">${tr('{x}, casa a casa desde 1900', { x: el('i', { textContent: T[1] }).innerHTML })}</a></p>`}` }));
  }
  async function villages() {
    const box = el('ul', { className: 'list' }), s = sheet(tr('Las aldeas de {x}', { x: T[1] }), box), plain = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); let L; try { L = (await fetch(NIP.base + 'villages.json').then(r => r.json()))[T[0]] || []; } catch (e) { box.replaceWith(el('p', { textContent: tr('No se ha podido abrir la lista. Prueba otra vez.') })); return; }
    const A = [[T[0], T[1]], ...L.map(v => [T[0] + '-' + v[0], v[1]])].filter(a => a[0] !== place).sort((a, b) => a[1].localeCompare(b[1], 'es')); const show = q => box.replaceChildren(...A.filter(a => !q || plain(a[1]).includes(q)).map(([id, n]) => el('li', {}, el('button', { textContent: n, onclick: () => { history.back(); setTimeout(() => { history.replaceState(null, '', location.pathname + location.search + (id === T[0] ? '' : '#lugar=' + id.slice(6))); open(id, n); }, 60); } })))); show('');
    if (A.length > 14) { const i = el('input', { type: 'text', placeholder: tr('Escribe su nombre'), autocomplete: 'off', oninput: () => show(plain(i.value.trim())) }); i.setAttribute('aria-label', tr('Escribe su nombre')); box.before(i); }
  }

  // ---------- sending: what house it is, the picture, and out
  const link = d => HERE + slug + '/?de=wa#' + (FAR ? T[0] + '&' : place === T[0] ? '' : `lugar=${place.slice(T[0].length + 1)}&`) + (all ? 'entero=1' : `casa=${last}&d=${d}`), message = d => { if (all) { return tr(only1 ? '{x} es el primer pueblo de España con todas sus casas encendidas.' : '{x} está entero encendido.', { x: name }) + ' ' + tr('Míralo de noche:'); }   // it asks what who reads it can answer. On an iPhone only the preview of the link is seen, and the house of the sender is not in it: «Ábrelo»
    const [, , it, q] = WORDS[d]; return !d ? tr(first.has(place) && !KINGS ? '{x} estaba a oscuras y he encendido la primera luz.' : 'He encendido una luz en {x}.', { x: name }) + ' ' + tr(q) : tr('He encendido la luz de {casa} en {x}.', { casa: tr(it), x: name }) + ' ' + tr(q === '¿Es esta?' ? 'Ábrelo: ¿es esta?' : q); };
  const sentOnce = new Set(); send.onclick = () => {
    let d = FIRST ? 0 : keep.get('d', guest === 4 ? 4 : 1), file = null, job = 0; const pic = el('div', { id: 'pic' }), which = el('div', { className: 'which' }), go = el('button', { className: 'plate', textContent: tr('Enviar') }), rest_ = el('div', { className: 'links' }); which.setAttribute('role', 'radiogroup'); which.setAttribute('aria-label', tr('¿Qué casa es?'));
    const draw = () => {
      const me = ++job; file = null; for (const b of which.children) { b.setAttribute('aria-checked', +b.value === d); } const c = NIP.card(P, { lit, house: all ? -1 : last, all: all && [tr(only1 ? 'El primer pueblo de España con todas sus casas encendidas' : 'Todas sus casas, encendidas'), since_() && tr('Desde el {d} de {y}', { d: day(since_()), y: since_().slice(0, 4) })], words: tr(WORDS[d][1]), ask: tr(WORDS[d][3]), sign: name, under: place === T[0] ? '' : T[1], link: 'cesio.es/enciende/' + (slug.length < 26 && !FAR ? slug : ''), credit: source() }); c.setAttribute('role', 'img'); c.setAttribute('aria-label', all ? tr('{x} está entero encendido.', { x: name }) : tr('{x} de noche con una casa encendida', { x: name }));
      const r = pic.getBoundingClientRect(), k = Math.min((r.width || 320) / c.width, (r.height || 280) / c.height); c.style.width = c.width * k + 'px'; c.style.height = c.height * k + 'px'; pic.replaceChildren(c); c.toBlob(b => { if (b && me === job) { file = new File([b], slug + '.jpg', { type: 'image/jpeg' }); } }, 'image/jpeg', .9);
    };
    for (const k of ORDER) { const b = el('button', { textContent: tr(WORDS[k][0]), value: k, onclick: () => { d = k; keep.set('d', d); draw(); } }); b.setAttribute('role', 'radio'); which.append(b); }
    const words = () => `${message(d)} ${link(d)}`; go.onclick = async () => {
      const both = !IPHONE && file && navigator.canShare && navigator.canShare({ files: [file] }); if (navigator.share && (both || IPHONE || matchMedia('(pointer:coarse)').matches)) { try { await navigator.share(both ? { files: [file], text: words() } : { text: words() }); tell('share'); gone(); } catch (e) { if (e.name !== 'AbortError') { away(); } } } else { away(); }
    };
    const away = () => { tell('share'); gone(); window.open('https://wa.me/?text=' + encodeURIComponent(words()), '_blank', 'noopener'); };
    rest_.append(el('button', { textContent: tr('Copiar el enlace'), onclick: e => { const b = e.currentTarget; navigator.clipboard.writeText(words()).then(() => { b.textContent = tr('Copiado'); tell('share'); gone(); }, () => { b.textContent = link(d); }); } }), el('button', { textContent: tr('Guardar la imagen'), onclick: () => { if (file) { const u = URL.createObjectURL(file); el('a', { href: u, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(u), 9000); } } }), el('button', { textContent: tr('Imprimir para la pared'), onclick: async e => {   // the sheet of paper: pared.js comes only when somebody wants it
      const b = e.currentTarget; try { await (window.Pared || new Promise((yes, no) => { const j = el('script', { src: '../pared.js', onload: yes, onerror: no }); D.head.append(j); })); Pared.open({ P, mine: mine.includes(last) ? mine : mine.concat(last), last, sign: name, under: place === T[0] ? '' : T[1], line: tr(WORDS[d][1]), slug, sheet, tell, tr }); } catch (x) { b.textContent = tr('Ahora no se puede. Prueba otra vez'); }
    } }));
    const paper = [...rest_.children].pop(), key = place + ' ' + last, gone = () => { sentOnce.add(key); paper.hidden = FAR || all; shelf(); }; paper.hidden = FAR || all || !sentOnce.has(key); which.hidden = all;   // the paper only after sending: before, it takes the eye away
    sheet(tr(all ? 'Enviar el pueblo entero' : '¿Qué casa es?'), pic, which, go, rest_); draw();
  };

  Find = window.FindHouse ? FindHouse({ T, tr, el, svg, wait, NIP, CALM, cv, photo, ways, more, links, hint, only, sheet, fly, aim, touch, open, soon, get P() { return P; }, get view() { return view; }, get dpr() { return dpr; }, get place() { return place; }, get touched() { return touched; }, get lit() { return lit; }, casa,
    light: (i, k) => { anim = anim.filter(a => a.i !== i); if (k >= 0) { anim.push({ i, k }); } if (P.v && !moving) { P.light(cv, i, k >= 0 ? k : lit[i]); } else { soon(); } }, words: () => { given = null; tag.classList.remove('on'); } }) : null;
  const h = hash(), v = h.lugar && /^\d{4,8}$/.test(h.lugar) ? T[0] + '-' + h.lugar : '', sent = { house: h.casa ? +h.casa : -1, d: h.d ? +h.d : 0 }; person(() => { tell('open'); again(); });
  if (v) { sign(T[1]); fetch(NIP.base + 'villages.json').then(r => r.json()).then(j => (j[T[0]] || []).find(a => a[0] === h.lugar)).catch(() => null).then(a => open(a ? v : T[0], a ? a[1] : T[1], a ? sent : {})); } else { open(T[0], T[1], sent); }
  window.page = { feast, lead, get goal() { return goal; }, get all() { return all; }, get Find() { return Find; }, get place() { return place; }, open, touch, tap, get P() { return P; }, get view() { return view; }, get lit() { return lit; }, get cost() { return cost; }, get nums() { return nums; }, get given() { return given; }, link, message, LANG };
})();
