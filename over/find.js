/* Finding a house among roofs that all look alike: by its street and number, or in the photograph from the air.
   Street: the address search of the Instituto Geográfico Nacional, asked only when the button is pressed; it answers with the reference of the land register, and our files have the same one. Photo: PNOA, the same institute. Both CC BY 4.0 scne.es */
(function () {
  'use strict';
  const GEO = 'https://www.cartociudad.es/geocoder/api/geocoder/candidates', TILE = (z, x, y) => `https://www.ign.es/wmts/pnoa-ma?layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/jpeg&TileMatrix=${z}&TileCol=${x}&TileRow=${y}`;
  const plain = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const KIND = /^(calle|cl|c|avenida|avda|av|avd|plaza|pza|plza|pl|paseo|pso|p|travesia|trv|trva|camino|cno|carretera|ctra|cuesta|ronda|rua|r|praza|carrer|placa|passeig|avinguda|kalea|kale|enparantza|etorbidea|barrio|bo|urbanizacion|urb|lugar|aldea|de|del|la|el|los|las|les|els|da|do|das|dos|d|l|s|n|num|numero)$/, core = s => plain(s).split(' ').filter(w => w && !KIND.test(w));
  window.FindHouse = function (A) {
    const { T, el, wait, NIP, CALM, ways, photo } = A, Find = { on: false }; if (!/^\d{5}$/.test(T[0])) { return Object.assign(Find, { show() { }, done() { }, night() { }, paint() { } }); }   // other countries: neither of the two exists there
    const street = el('button', { className: 'way', textContent: 'Buscar por la calle', onclick: () => ask() }), air = el('button', { className: 'way' }), again = el('button', { textContent: 'Buscar otra casa', hidden: true, onclick: () => ask() }); ways.append(street, air); A.links.prepend(again);
    Find.show = () => { ways.hidden = false; again.hidden = true; }; Find.done = () => { stop(); ways.hidden = !Find.on; again.hidden = !A.touched; };

    // ---------- by the street
    async function search(q) {
      const name = T[1].split('/')[0], get = async p => { const c = new AbortController(), k = setTimeout(() => c.abort(), 8000); try { const r = await fetch(GEO + '?' + new URLSearchParams(p), { signal: c.signal }); if (!r.ok) { throw new Error('search ' + r.status); } return await r.json(); } finally { clearTimeout(k); } };
      const R = await Promise.allSettled([get({ q, limit: 8, municipio_filter: name }), get({ q: q + ', ' + name, limit: 10 })]); if (R.every(r => r.status === 'rejected')) { throw new Error('no answer'); }
      const num = (q.match(/\d+/) || [0])[0], W = core(q.replace(/\d.*/, '')), seen = new Set(), out = []; for (const x of R.flatMap(r => r.value || [])) {
        if (x.type !== 'portal' || !x.lat) { continue; } const head = x.address.replace(/\s*[,(].*/, ''), key = head + x.refCatastral, [mx, my] = A.P.metres(x.lng, x.lat);
        if (seen.has(key) || (x.muniCode !== T[0] && !(Math.hypot(mx, my) < A.P.R + 60 && A.P.nearest(mx, my, 15) >= 0))) { continue; } seen.add(key); const a = core(head);
        out.push({ x, same: +num > 0 && +x.portalNumber === +num, all: W.length > 0 && W.every(w => a.some(v => v.startsWith(w))), text: NIP.calm(head.replace(/^\S+ \/ /, '')).replace(/^./, c => c.toUpperCase()) + (x.poblacion && !plain(T[1]).includes(plain(x.poblacion)) ? ', ' + x.poblacion : '') });
      }
      return out.sort((a, b) => (b.all - a.all) || (b.same - a.same)).slice(0, 7);
    }
    async function place(x) {   // the house of an address: in the plan that is open, in the main one, or in the village that is nearest to it
      const inside = P => { const [mx, my] = P.metres(x.lng, x.lat), i = x.refCatastral ? P.byRef(x.refCatastral) : -1; return i >= 0 && P.can[i] ? i : Math.hypot(mx, my) < P.R + 60 ? P.nearest(mx, my, 15) : -1; };
      let i = inside(A.P); if (i >= 0) { return { i }; } if (A.place !== T[0]) { const P = await NIP.load(T[0]).catch(() => null); if (P && (i = inside(P)) >= 0) { return { i, id: T[0], name: T[1] }; } }
      if (!T[3]) { return null; } const [mx, my] = A.P.metres(x.lng, x.lat), all = await fetch(NIP.base + 'villages.json').then(r => r.json()).catch(() => ({})), L = (all[T[0]] || []).map(v => { const [vx, vy] = A.P.metres(v[4], v[5]); return [Math.hypot(mx - vx, my - vy), T[0] + '-' + v[0], v[1]]; }).sort((a, b) => a[0] - b[0]);
      for (const [d, id, name] of L.slice(0, 3)) { if (d > 3000) { break; } const P = await NIP.load(id).catch(() => null); if (P && (i = inside(P)) >= 0) { return { i, id, name }; } } return null;
    }
    function ask() {
      const input = el('input', { type: 'text', placeholder: 'Calle Real, 5', autocomplete: 'street-address', enterKeyHint: 'search' }), go = el('button', { className: 'plate', textContent: 'Buscar' }), said = el('p', { className: 'no', hidden: true }), list = el('ul', { className: 'list' });
      const picture = el('button', { type: 'button', className: 'plate', textContent: 'Ver la foto aérea', hidden: true, onclick: () => { history.back(); setTimeout(day, 80); } }), form = el('form', {}, input, said, list, picture, go); input.setAttribute('aria-label', 'La calle y el número'); said.setAttribute('aria-live', 'polite');
      const tell = (t, p) => { said.textContent = t; said.hidden = !t; picture.hidden = !p; go.hidden = !!p; };
      const take = async r => { list.replaceChildren(); go.disabled = true; const h = await place(r.x); go.disabled = false; if (!h) { tell('Esa casa no está en el plano. Búscala en la foto.', true); return; } history.back(); await wait(80); if (h.id) { await A.open(h.id, h.name); } found(h.i, r.text); };
      input.oninput = () => { if (go.hidden) { tell(''); list.replaceChildren(); } };
      form.onsubmit = async e => {
        e.preventDefault(); const q = input.value.trim(); if (q.length < 3 || go.disabled) { return; } if (!/\d/.test(q)) { tell('Escribe también el número.'); return; } input.blur(); go.disabled = true; tell(''); list.replaceChildren();
        let R; try { R = await search(q); } catch (x) { go.disabled = false; tell('Ahora no se puede buscar. Búscala en la foto.', true); return; } go.disabled = false;
        const sure = R.filter(r => r.all && r.same); if (sure.length === 1) { take(sure[0]); return; } if (!R.length) { tell('No la encuentro. Búscala en la foto.', true); return; }
        tell(sure.length ? '¿Cuál es?' : 'Esa no aparece. ¿Es alguna de estas?', !sure.length); list.replaceChildren(...(sure.length ? sure : R).map(r => el('li', {}, el('button', { type: 'button', textContent: r.text, onclick: () => take(r) }))));
      }; A.sheet('¿En qué calle está?', form); input.focus();
    }

    // ---------- is it this one?
    let asked = -1, beat = 0; function stop() { if (asked >= 0) { cancelAnimationFrame(beat); const i = asked; asked = -1; A.light(i, -1); } }
    async function found(i, text) {
      stop(); night(); A.words(); const P = A.P, z = Math.min(5.2 * A.dpr, Math.max(3.4 * A.dpr, innerWidth * A.dpr / 5 / Math.sqrt(P.area[i]))); A.hint(''); ways.hidden = true; await A.fly({ x: P.cx[i], y: P.cy[i] + P.H[i] * .26 - 30 * A.dpr / z, z }, 1100); if (A.P !== P) { return; }
      if (A.lit[i]) { A.touch(i, 'street'); return; } asked = i; const t0 = performance.now(), f = now => { if (asked !== i) { return; } A.light(i, CALM ? .5 : .32 - .32 * Math.cos((now - t0) / 260)); if (!CALM) { beat = requestAnimationFrame(f); } }; f(t0);
      const no = el('button', { className: 'way', textContent: 'No es esta', onclick: () => { stop(); A.hint('Toca tu casa'); ways.hidden = false; A.soon(); } }); A.hint('¿Es esta?', [text, el('button', { className: 'plate yes', textContent: 'Sí, enciéndela', onclick: () => { stop(); A.touch(i, 'street'); } }), no]); A.soon();
    }

    // ---------- the photograph from the air: the same place, by day. A tap changes it; a finger that stays sees it only while it stays
    const tiles = new Map(); let held = 0, down = 0; const mark = () => { air.textContent = Find.on ? 'Volver a la noche' : 'Ver la foto aérea'; };
    function day() { stop(); Find.on = true; ways.hidden = false; document.body.classList.add('day'); mark(); Find.paint(); photo.classList.add('on'); A.hint('Toca tu casa'); }
    function night() { if (!Find.on) { return; } Find.on = false; document.body.classList.remove('day'); photo.classList.remove('on'); mark(); if (A.touched) { ways.hidden = true; } } Find.night = night;
    air.onpointerdown = () => { down = performance.now(); held = 0; if (!Find.on) { day(); held = 1; } }; air.onpointerup = air.onpointercancel = () => { if (held && performance.now() - down > 550) { night(); } };
    air.onclick = e => { if (e.detail === 0) { if (Find.on) { night(); } else { day(); } } else if (!held) { night(); } held = 0; }; air.oncontextmenu = e => e.preventDefault();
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
    mark(); return Object.assign(Find, { ask, found, day, search, place });
  };
})();
