/* Finding a house among roofs that all look alike: by its street and number, or in the photograph from the air.
   Street: the address search of the Instituto Geográfico Nacional, asked only when the button is pressed; it answers with the reference of the land register, and our files have the same one. Photo: PNOA, the same institute. Both CC BY 4.0 scne.es */
(function () {
  'use strict';
  const GEO = 'https://www.cartociudad.es/geocoder/api/geocoder/candidates', TILE = (z, x, y) => `https://www.ign.es/wmts/pnoa-ma?layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/jpeg&TileMatrix=${z}&TileCol=${x}&TileRow=${y}`;
  const plain = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const KIND = /^(calle|cl|c|avenida|avda|av|avd|plaza|pza|plza|pl|paseo|pso|p|travesia|trv|trva|camino|cno|carretera|ctra|cuesta|ronda|rua|r|praza|carrer|placa|passeig|avinguda|kalea|kale|enparantza|etorbidea|barrio|bo|urbanizacion|urb|lugar|aldea|de|del|la|el|los|las|les|els|da|do|das|dos|d|l|s|n|num|numero)$/, core = s => { const w = plain(s).split(' ').filter(Boolean), c = w.filter(v => !KIND.test(v)); return c.length ? c : w.slice(-1); };   // 'Calle Carretera' is called that
  const SAME = { calle: 'calle cl c carrer kalea kale rua r', avenida: 'avenida avda av avd avinguda etorbidea', plaza: 'plaza pza plza pl praza placa enparantza', paseo: 'paseo pso p passeig', camino: 'camino cno', carretera: 'carretera ctra', travesia: 'travesia trv trva' }, kind = s => { const w = plain(s).split(' ').slice(0, 3); return Object.keys(SAME).filter(k => SAME[k].split(' ').some(v => w[0] === v || (v.length > 2 && w.includes(v)))); }, akin = (q, s) => { const a = kind(q), b = kind(s); return a.some(k => b.includes(k)); };   // «carretera» is not the «calle» of the same name, when there are both
  // the institute writes one street in several ways: «Calle del Santo» and «Calle Del Santo», «Travesia Moreno» and «Travesía Moreno», «Rua Cruz (DA)» and «Rúa da Cruz», «Avenida España» and «Avenida de España». alike(): what they have in common; best(): the one to show
  const alike = s => plain(s).replace(/^(carrer|kalea|kale|rua|cl) /, 'calle ').replace(/^(avda|avinguda) /, 'avenida ').replace(/\bdos (?=de )/, 'dos_ ').split(' ').filter((w, i) => !i || !/^(de|del|la|el|los|las|les|els|dels|da|do|das|dos|d|l)$/.test(w)).join(' ');
  const best = L => { const v = s => 2 * (s.match(/[À-ÿ]/g) || []).length - 9 * /\(/.test(s) - 3 * (s.match(/ (De|Del|La|El|Los|Las|Els|Les|Dels|Da|Do|Das|Dos|A|I|Y)(?= )| [DL]'|'[a-zà-ÿ]/g) || []).length + / (de|del|da|do|das|dos|dels) | d'/.test(s); return L.slice().sort((a, b) => v(b) - v(a))[0]; };
  const split = q => { q = q.trim(); let m = q.match(/^(.*[^\d\s].*?)[\s,]*(?:n[º°.]*\s*)?(\d+)\s*[a-z]?$/i); if (!m && !/\d\s+de\s/i.test(q)) { m = q.match(/^(\D*[^\d\s,])[\s,]+(\d+)/); } return m && core(m[1]).length ? [m[1], +m[2]] : [q, 0]; };   // 'c/ Real, 5' -> the street and the number · 'calle 8 de marzo' has none
  const GENDER = [[/^(calle|avenida|plaza|carretera|traves[ií]a|ronda|cuesta|urbanizaci[oó]n|vereda|senda|r[uú]a|praza)\b/i, 'la '], [/^(paseo|camino|barrio|callej[oó]n|pasaje|parque|pol[ií]gono)\b/i, 'el ']], the = n => { const g = GENDER.find(a => a[0].test(n)); return g ? g[1] + n[0].toLowerCase() + n.slice(1) : n; }, bare = t => t.replace(/,.*$/, '').replace(/\s+(\d+\s?[a-z]?|s\/n)$/i, '');
  const apart = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); } p = c; } return p[b.length]; };
  window.FindHouse = function (A) {
    const { T, el, wait, NIP, CALM, ways, photo } = A, tr = A.tr || ((k, v) => k.replace(/\{([^}]+)\}/g, (a, q) => v && q in v ? v[q] : a)), Find = { on: false }; if (!/^\d{5}$/.test(T[0])) { return Object.assign(Find, { show() { }, done() { }, night() { }, paint() { } }); }   // other countries: neither of the two exists there
    const street = el('button', { className: 'way', textContent: tr('Buscar mi calle'), onclick: () => ask() }), air = el('button', { className: 'way' }), again = el('button', { textContent: tr('Buscar otra casa'), hidden: true, onclick: () => ask() }); ways.append(street, air); A.links.prepend(again);
    const casa = () => A.casa ? A.casa() : 'tu casa';   // for ten minutes a phone may have this file with the town.js of before
    Find.show = () => { ways.hidden = false; again.hidden = true; }; Find.done = () => { stop(); ways.hidden = !Find.on; again.hidden = !A.touched; };

    // ---------- by the street
    // the plan itself has the doors with their numbers and the names of the streets: for what the institute does not find (tools/measure2.mjs: 9 of 10 right against the land register, so the institute goes first)
    function near(q) {
      const P = A.P, M = P.map, [st, num] = split(q), W = core(st); if (!M || !num || !W.length) { return []; } const far = (p, x, y) => { let d = 1e9; for (let k = 0; k + 3 < p.length; k += 2) { const ux = p[k + 2] - p[k], uy = p[k + 3] - p[k + 1], t = Math.max(0, Math.min(1, ((x - p[k]) * ux + (y - p[k + 1]) * uy) / (ux * ux + uy * uy || 1))); d = Math.min(d, Math.hypot(p[k] + ux * t - x, p[k + 1] + uy * t - y)); } return d; };
      const mine = new Map(M.streets.filter(s => s.name).map(s => { const a = core(s.name); return [s, W.every(w => a.some(v => v === w || (w.length > 3 && v.startsWith(w))))]; })), out = new Map(), hit = [...mine].filter(m => m[1]); if (!hit.length) { return []; } if (hit.some(m => akin(q, m[0].name))) { for (const [s] of hit) { if (!akin(q, s.name)) { mine.set(s, false); } } }
      for (const d of M.doors) { if (parseInt(d.n, 10) !== num) { continue; } let a = 1e9, b = 1e9, name = ''; for (const [s, ok] of mine) { const e = far(s.pts, d.x, d.y); if (ok) { if (e < a) { a = e; name = s.name; } } else { b = Math.min(b, e); } } if (a > 25 || a > b * .8) { continue; } const i = P.nearest(d.x, d.y, 12); if (i >= 0 && !out.has(i)) { out.set(i, { i, text: name + ' ' + d.n }); } }
      return [...out.values()];
    }
    async function search(q) {
      const name = T[1].split('/')[0], get = async p => { const c = new AbortController(), k = setTimeout(() => c.abort(), 8000); try { const r = await fetch(GEO + '?' + new URLSearchParams(p), { signal: c.signal }); if (!r.ok) { throw new Error('search ' + r.status); } return await r.json(); } finally { clearTimeout(k); } };
      const R = await Promise.allSettled([get({ q, limit: 8, municipio_filter: name }), get({ q: q + ', ' + name, limit: 10 })]); if (R.every(r => r.status === 'rejected')) { throw new Error('no answer'); }
      const [st, num] = split(q), W = core(st), seen = new Set(), out = []; for (const x of R.flatMap(r => r.value || [])) {
        if (x.type !== 'portal' || !x.lat) { continue; } const head = x.address.replace(/\s*[,(].*/, ''), key = alike(head) + x.refCatastral, [mx, my] = A.P.metres(x.lng, x.lat);
        if (seen.has(key) || (x.muniCode !== T[0] && !(Math.hypot(mx, my) < A.P.R + 60 && A.P.nearest(mx, my, 15) >= 0))) { continue; } seen.add(key); const a = core(head);
        out.push({ x, same: num > 0 && +x.portalNumber === +num, all: W.length > 0 && W.every(w => a.some(v => v.startsWith(w))), text: NIP.calm(head.replace(/^\S+ \/ /, '')).replace(/^./, c => c.toUpperCase()) + (x.poblacion && !plain(T[1]).includes(plain(x.poblacion)) ? ', ' + x.poblacion : '') });
      }
      return out.sort((a, b) => (b.all - a.all) || (b.same - a.same)).slice(0, 7);
    }
    function streets(q) {   // the streets of the plan that is open with that name: [name, a point of it near its middle]
      const M = A.P.map, W = core(split(q)[0]), by = new Map(); if (!M || !W.length) { return []; } for (const s of M.streets) { if (s.name) { by.set(s.name, (by.get(s.name) || []).concat([s.pts])); } }
      const G = [], K = new Map(); for (const [n, p] of by) { const k = alike(n), g = K.get(k) || [], o = g.find(o => plain(o[0][0]) === plain(n) || close(o[1], p)); if (o) { o[0].push(n); o[1].push(...p); } else { const o = [[n], p.slice()]; g.push(o); G.push(o); K.set(k, g); } }   // one street in two ways; when they are far from each other they are two
      let L = G.map(o => [best(o[0]), o[1]]).filter(([n]) => { const a = core(n); return W.every(w => a.some(v => v === w || (w.length > 3 && v.startsWith(w)))); }); if (L.some(l => akin(q, l[0]))) { L = L.filter(l => akin(q, l[0])); } const same = L.filter(l => core(l[0]).length === W.length); if (same.length) { L = same; } return L.map(l => ({ text: l[0], at: middle(l[1]) }));
    }
    const close = (A, B) => { for (const p of A) { for (let i = 0; i < p.length; i += 2) { for (const q of B) { for (let j = 0; j < q.length; j += 2) { if (Math.hypot(p[i] - q[j], p[i + 1] - q[j + 1]) < 300) { return true; } } } } } return false; };
    const middle = L => { let a = 0, b = 0, k = 0; for (const p of L) { for (let i = 0; i < p.length; i += 2) { a += p[i]; b += p[i + 1]; k++; } } let best = null; for (const p of L) { for (let i = 0; i < p.length; i += 2) { const d = Math.hypot(p[i] - a / k, p[i + 1] - b / k); if (!best || d < best[0]) { best = [d, p[i], p[i + 1]]; } } } return best.slice(1); };
    async function look(q) {   // one house · a street, to touch the house in it · a street with nearly that name · a list to choose from · nothing
      q = q.replace(/["'«»“”]/g, ' '); const [st, num] = split(q); if (!num) { const S = streets(q); if (S.length === 1) { return { street: S[0] }; } if (S.length) { return { list: S.slice(0, 7) }; } }
      let R = [], dead = false; try { R = await search(num ? q : st + ' 1'); } catch (e) { dead = true; } const own = near(q), one = { h: own[0], text: own[0] && own[0].text }; let sure = num ? R.filter(r => r.all && r.same) : []; const like = sure.filter(r => akin(q, r.text));
      if (like.length) { sure = like; } else if (own.length === 1 && akin(q, own[0].text)) { return one; }
      if (sure.length === 1) { const h = await place(sure[0].x); if (h) { return { h, text: sure[0].text }; } } if (sure.length > 1) { return { list: sure }; } if (own.length === 1) { return one; } if (own.length) { return { list: own.slice(0, 7) }; }
      const S = num ? streets(q) : []; if (S.length) { return S.length === 1 ? { street: S[0], num } : { list: S.slice(0, 7).map(s => ({ ...s, num })) }; }   // the street is there, the number is not
      for (const r of R.filter(r => r.all).slice(0, 2)) { const h = await place(r.x); if (h) { return { street: { text: bare(r.text), h }, num }; } } if (sure.length) { return { off: true }; }
      const W = core(st), far = n => { const a = core(n); return W.reduce((t, w) => t + Math.min(9, ...a.map(v => apart(w, v))), 0); }, long = W.join('').length, L = [...new Set(((A.P.map || {}).streets || []).map(s => s.name).filter(Boolean))].map(n => ({ text: n, d: far(n) })).concat(R.map(r => ({ text: bare(r.text), r, d: far(bare(r.text)) }))).filter(o => o.d <= (long < 6 ? 1 : 2)).sort((a, b) => a.d - b.d);
      return L.length ? { nearly: L[0], st: NIP.calm(st).trim(), num } : { dead };
    }
    async function place(x) {   // the house of an address: in the plan that is open, in the main one, or in the village that is nearest to it
      const inside = P => { const [mx, my] = P.metres(x.lng, x.lat), i = x.refCatastral ? P.byRef(x.refCatastral) : -1; return i >= 0 && P.can[i] ? i : Math.hypot(mx, my) < P.R + 60 ? P.nearest(mx, my, 15) : -1; };
      let i = inside(A.P); if (i >= 0) { return { i }; } if (A.place !== T[0]) { const P = await NIP.load(T[0]).catch(() => null); if (P && (i = inside(P)) >= 0) { return { i, id: T[0], name: T[1] }; } }
      if (!T[3]) { return null; } const [mx, my] = A.P.metres(x.lng, x.lat), all = await fetch(NIP.base + 'villages.json').then(r => r.json()).catch(() => ({})), L = (all[T[0]] || []).map(v => { const [vx, vy] = A.P.metres(v[4], v[5]); return [Math.hypot(mx - vx, my - vy), T[0] + '-' + v[0], v[1]]; }).sort((a, b) => a[0] - b[0]);
      for (const [d, id, name] of L.slice(0, T[5] ? 6 : 3)) { if (d > 3000) { break; } const P = await NIP.load(id).catch(() => null); if (P && (i = inside(P)) >= 0) { return { i, id, name }; } } return null;
    }
    function ask() {
      const input = el('input', { type: 'text', placeholder: tr('Calle Real, 5'), autocomplete: 'street-address', enterKeyHint: 'search' }), go = el('button', { className: 'plate', textContent: tr('Buscar') }), said = el('p', { className: 'no', hidden: true }), list = el('ul', { className: 'list' });
      const picture = el('button', { type: 'button', className: 'plate', textContent: tr('Ver la foto aérea'), hidden: true, onclick: () => { history.back(); setTimeout(day, 80); } }), form = el('form', {}, input, said, list, picture, go); input.setAttribute('aria-label', tr('La calle, y el número si lo sabes')); said.setAttribute('aria-live', 'polite');
      const tell = (t, p) => { picture.className = 'plate'; said.textContent = t; said.hidden = !t; picture.hidden = !p; go.hidden = !!p; };
      const leave = async h => { history.back(); await wait(80); if (h && h.id) { await A.open(h.id, h.name); } }, OFF = tr('Esa casa no sale en nuestro plano. Puedes encender otra del pueblo.');
      const take = async r => { list.replaceChildren(); tell(''); go.disabled = true; const h = r.x ? await place(r.x) : r.at ? null : r; go.disabled = false; if (r.at) { await leave(); road(r, r.num); } else if (h) { await leave(h); found(h.i, r.text); } else { tell(OFF); } };
      const show = async o => {
        if (o.h) { await leave(o.h); found(o.h.i, o.text); return; } if (o.street) { await leave(o.street.h); road(o.street, o.num); return; }
        const plate = (text, f) => el('li', {}, el('button', { type: 'button', className: 'plate yes', textContent: text, onclick: f })), row = (text, f) => el('li', {}, el('button', { type: 'button', textContent: text, onclick: f })); if (o.list) { tell(tr('¿Cuál es?')); list.replaceChildren(...o.list.map(r => row(r.text, () => take(r)))); return; }
        if (o.nearly) { tell(tr('No encuentro {calle}. ¿Es {otra}?', tr.l ? { calle: o.st, otra: o.nearly.text } : { calle: /^\S+\s/.test(o.st) && the(o.st) !== o.st ? the(o.st) : '«' + o.st + '»', otra: the(o.nearly.text) }), true); picture.className = 'way'; list.replaceChildren(plate(tr('Sí, es esa'), () => run(o.nearly.text + (o.num ? ' ' + o.num : '')))); return; }
        tell(o.dead ? tr('Ahora no se puede buscar por la calle. Toca la casa en el plano.') : o.off ? OFF : tr('No la encuentro. Búscala en la foto.'), !o.dead && !o.off);
      }, run = async q => { input.blur(); go.disabled = true; tell(''); list.replaceChildren(); const o = await look(q); go.disabled = false; show(o); };
      input.oninput = () => { if (go.hidden) { tell(''); list.replaceChildren(); } };
      form.onsubmit = async e => {
        e.preventDefault(); const q = input.value.trim(); if (q.length < 3 || go.disabled) { return; } if (!/[a-zñçà-ú]{2}/i.test(q)) { tell(tr('Escribe la calle.')); return; } run(q);
      }; A.sheet(tr('¿En qué calle está?'), form); input.focus();
    }

    // ---------- is it this one?
    let asked = -1, beat = 0; function stop() { if (asked >= 0) { cancelAnimationFrame(beat); const i = asked; asked = -1; A.light(i, -1); } }
    async function road(s, num) {   // the street, near enough to touch the houses
      stop(); night(); A.words(); Find.via = 'street'; const P = A.P, at = s.at || (streets(s.text)[0] || {}).at || [P.cx[s.h.i], P.cy[s.h.i]]; A.hint('', null, true); ways.hidden = true; await A.fly(A.aim ? A.aim(at[0], at[1]) : { x: at[0], y: at[1], z: 3.1 * A.dpr }, 1100); if (A.P !== P) { return; }
      const t = the(s.text); A.hint(tr(t.startsWith('el ') ? 'Este es {calle}' : 'Esta es {calle}', { calle: tr.l ? s.text : t }), (num ? tr('El número {n} no está en el plano.', { n: num }) + ' ' : '') + tr('Toca ' + casa()) + '.', true); ways.hidden = false; A.soon();
    }
    async function found(i, text) {
      stop(); night(); A.words(); const P = A.P, z = Math.min(5.2 * A.dpr, Math.max(3.4 * A.dpr, innerWidth * A.dpr / 5 / Math.sqrt(P.area[i]))); A.hint('', null, true); ways.hidden = true; await A.fly({ x: P.cx[i], y: P.cy[i] + P.H[i] * .26 - 30 * A.dpr / z, z }, 1100); if (A.P !== P) { return; }
      if (A.lit[i]) { A.touch(i, 'street'); return; } asked = i; const t0 = performance.now(), f = now => { if (asked !== i) { return; } A.light(i, CALM ? .5 : .32 - .32 * Math.cos((now - t0) / 260)); if (!CALM) { beat = requestAnimationFrame(f); } }; f(t0);
      const no = el('button', { className: 'way', textContent: tr('No es esta'), onclick: () => { stop(); A.hint(tr('Toca ' + casa())); ways.hidden = false; A.soon(); } }); A.hint(tr('¿Es esta?'), [text, el('button', { className: 'plate yes', textContent: tr('Sí, enciéndela'), onclick: () => { stop(); A.touch(i, 'street'); } }), no], true); A.soon();
    }

    // ---------- the photograph from the air: the same place, by day. A tap changes it; a finger that stays sees it only while it stays
    const tiles = new Map(); let held = 0, down = 0; const mark = () => { air.textContent = tr(Find.on ? 'Volver al plano' : 'Ver la foto aérea'); };
    function day() { stop(); Find.on = true; ways.hidden = false; document.body.classList.add('day'); mark(); Find.paint(); photo.classList.add('on'); A.hint(tr('Toca ' + casa())); }
    function night() { if (!Find.on) { return; } Find.on = false; document.body.classList.remove('day'); photo.classList.remove('on'); mark(); if (A.touched) { ways.hidden = true; } if (A.only) { A.only(); } } Find.night = night;
    const back = () => { night(); if (A.touched) { Find.done(); A.hint(''); } };   // with a house lit already, nothing is asked any more
    air.onpointerdown = () => { down = performance.now(); held = 0; if (!Find.on) { day(); held = 1; } }; air.onpointerup = air.onpointercancel = () => { if (held && performance.now() - down > 550) { back(); } };
    air.onclick = e => { if (e.detail === 0) { if (Find.on) { back(); } else { day(); } } else if (!held) { back(); } held = 0; }; air.oncontextmenu = e => e.preventDefault();
    Find.paint = () => {
      if (!Find.on || !A.P || !A.P.v) { return; } const P = A.P, v = P.v, w = A.cv.width, h = A.cv.height, g = photo.getContext('2d'); if (photo.width !== w || photo.height !== h) { photo.width = w; photo.height = h; }
      const cos = Math.cos(P.lat * Math.PI / 180), kx = cos * 111320, ky = 110574, Z = Math.max(13, Math.min(19, Math.round(Math.log2(156543 * cos * v.z / Math.min(A.dpr, 1.7))))), n = 2 ** Z, X = m => (P.lon + m / kx + 180) / 360 * n, Y = m => (1 - Math.asinh(Math.tan((P.lat + m / ky) * Math.PI / 180)) / Math.PI) / 2 * n, lat = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
      const a = Math.floor(X(-v.ox / v.z)), b = Math.floor(X((w - v.ox) / v.z)), c = Math.floor(Y(v.oy / v.z)), d = Math.floor(Y((v.oy - h) / v.z)); g.fillStyle = '#1b2127'; g.fillRect(0, 0, w, h);
      const put = (i, x, y, z) => { const m = 2 ** (Z - z), px = q => v.ox + (q * m / n * 360 - 180 - P.lon) * kx * v.z, py = q => v.oy - (lat(q * m) - P.lat) * ky * v.z, x0 = px(x), y0 = py(y); g.drawImage(i, x0, y0, px(x + 1) - x0 + .7, py(y + 1) - y0 + .7); };
      for (const t of tiles.values()) { if (t.ok && t.z < Z && t.z >= Z - 4) { put(t.i, t.x, t.y, t.z); } }   // what is there already, larger and blurred, until the sharp one comes
      const want = []; for (let x = a; x <= b; x++) { for (let y = c; y <= d; y++) { const k = Z + '/' + x + '/' + y, t = tiles.get(k); if (t) { if (t.ok) { put(t.i, x, y, Z); } } else { want.push([k, x, y]); } } }
      if (want.length < 90) { for (const [k, x, y] of want) { const i = new Image(), t = { i, x, y, z: Z, ok: false }; i.onload = () => { t.ok = true; if (Find.on) { A.soon(); } }; i.onerror = () => tiles.delete(k); i.src = TILE(Z, x, y); tiles.set(k, t); } } while (tiles.size > 260) { tiles.delete(tiles.keys().next().value); }
      if (v.z / A.dpr > .9) { g.beginPath(); for (let i = 0; i < P.n; i++) { if (P.can[i] && v.ox + P.x1[i] * v.z > 0 && v.ox + P.x0[i] * v.z < w && v.oy - P.y1[i] * v.z < h && v.oy - P.y0[i] * v.z > 0) { P.path(g, i, 0); } } g.lineWidth = 2.6 * A.dpr; g.strokeStyle = 'rgba(6,7,8,.35)'; g.stroke(); g.lineWidth = 1.1 * A.dpr; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke(); }
    };
    mark(); return Object.assign(Find, { ask, found, day, search, place, near, look, streets, road });
  };
})();
