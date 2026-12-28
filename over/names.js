/* Which place is it? One search for the pages of cesio.es and for Teselo (enciende/site/names.js is the only one to edit; the copies are made from it).
 *   const B = TownNames.book(json)          json(file) -> Promise of what is in it: 'index.json' and 'villages.json' of Spain, 'mx.json' of another country
 *   B.list(cc) B.villages()                 the councils of Spain (or the towns of a country), and the villages of the councils
 *   TownNames.said(place, text)             -> [what to write, what goes under it]: the name that was typed when the place has it («Panes», «Peñamellera Baja, Asturias»)
 *   B.find(text, { cc, first })             -> at most 8, the best first. cc: the country looked in ('es'); first(rows): the councils at once, while the list of the villages comes
 * A place: { id, name, main: the main town of a council when it has another name, alt: other names it answers to, slug, n: houses, pop, lon, lat, prov: province or region,
 *            cc, of and ofName: the council of a village, near: true = nothing has that name, this one is written nearly the same }
 * The other names (Lérida, La Coruña, Llodio) are in the lists themselves: tools/names_2026.py of the towns puts them there. No libraries, nothing of the page is touched. */
(function (root) {
  'use strict';
  const flat = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const slug = (s) => flat(s).replace(/ /g, '-');
  const ART = /^(?:el|la|los|las|els|les|l|o|a|os|as|es|sa|ses|n|en) /;
  // names in Spanish that the official list no longer has, for those that stand inside a longer name too
  const CAST = { coruna: 'a coruna', 'la coruna': 'a coruna', lerida: 'lleida', gerona: 'girona', orense: 'ourense', poyo: 'poio', villagarcia: 'vilagarcia', 'villagarcia de arosa': 'vilagarcia de arousa', rianjo: 'rianxo', arosa: 'arousa',
    mahon: 'mao', ibiza: 'eivissa', ciudadela: 'ciutadella', fuenterrabia: 'hondarribia', mondragon: 'arrasate', vergara: 'bergara', oyarzun: 'oiartzun', guetaria: 'getaria', guecho: 'getxo', baracaldo: 'barakaldo', santurce: 'santurtzi',
    guernica: 'gernika', lequeitio: 'lekeitio', 'san baudilio': 'sant boi' };
  const SHORT = { sta: 'santa', sto: 'santo', sn: 'san', vva: 'villanueva', vvo: 'villanuevo', pto: 'puerto', cd: 'ciudad', gral: 'general', ntra: 'nuestra', sra: 'senora', fco: 'francisco', ma: 'maria', gpe: 'guadalupe' };
  const LAND = { es: ['espana', 'spain'], mx: ['mexico', 'mejico'], ar: ['argentina'], co: ['colombia'], pe: ['peru'], ve: ['venezuela'], cl: ['chile'], ec: ['ecuador'], gt: ['guatemala'], cu: ['cuba'], bo: ['bolivia'], do: ['republica dominicana', 'dominicana'],
    hn: ['honduras'], py: ['paraguay'], sv: ['el salvador', 'salvador'], ni: ['nicaragua'], cr: ['costa rica'], pa: ['panama'], uy: ['uruguay'], pr: ['puerto rico'], br: ['brasil', 'brazil'], pt: ['portugal'], us: ['estados unidos', 'united states', 'usa'] };

  // ---------------- the lists ----------------
  // 'Elx/Elche' answers to both, 'La Selva del Camp' to 'selva del camp' too
  function keysOf(names) {
    const out = new Set();
    for (const x of names.filter(Boolean)) {
      for (const p of [...x.split(/[/|]/), x.split('|')[0]]) { const k = flat(p); out.add(k); out.add(k.replace(ART, '')); }
    }
    out.delete('');
    return [...out];
  }
  // an address never changes: `old` has those whose name did; the province is added when two are called the same
  function addresses(l, old) {
    const n = new Map(), near = (p) => slug(/^Araba/.test(p) ? p : p.split('/')[0]);
    for (const t of l.filter((x) => !old[x.id])) { const k = slug(t.name); n.set(k, (n.get(k) || 0) + 1); }
    for (const t of l) { const k = slug(t.name); t.slug = old[t.id] || (n.get(k) > 1 ? k + '-' + near(t.prov) : k); }
    return l;
  }
  // the other names of a council. The ones that begin as its own do (Elche, Elx) are as good as its own; the rest are mostly parts of it (Santiago, in Lorca): `part`
  function others(name, main, l) {
    const own = new Set(keysOf([name, main]).map((k) => sound(k).slice(0, 2))), alt = l.filter(Boolean), as = alt.filter((x) => keysOf([x]).some((k) => own.has(sound(k).slice(0, 2))));
    const keys = keysOf([name, main, ...as]);
    return { alt, keys, part: keysOf(alt).filter((k) => !keys.includes(k)) };
  }
  const spain = (j) => addresses(j.t.map((a) => ({ id: a[0], cc: 'es', name: a[1], n: a[2], pop: a[3], lon: a[4], lat: a[5], prov: j.prov[a[0].slice(0, 2)] || '', main: a[7] ? a[6] : '',
    ...others(a[1], a[7] ? a[6] : '', [a[6], ...(a[8] || '').split('|')]) })), j.slug || {});
  function hamlets(j, l) {
    const by = new Map(l.map((t) => [t.id, t])), out = [];
    for (const ine of Object.keys(j)) {
      const o = by.get(ine), of = o ? j[ine] : [];
      for (const a of of) out.push({ id: ine + '-' + a[0], cc: 'es', name: a[1], n: a[2], pop: a[3], lon: a[4], lat: a[5], prov: o.prov, of: ine, ofName: o.name, slug: o.slug, main: '', alt: [], keys: keysOf([a[1]]), part: [] });
    }
    return out;
  }
  // the towns of another country: [id, name, region, lat, lon, houses that can be lit, houses, radius, people, other names]. Without a house there is nothing to light
  const abroad = (j, cc) => j.t.filter((a) => a[5] > 0).map((a) => ({ id: a[0], cc, name: a[1], n: a[5], pop: a[8] || 0, lon: a[4], lat: a[3], prov: a[2] || '', main: '', slug: '', ...others(a[1], '', (a[9] || '').split('|')) }));

  // ---------------- the same letters ----------------
  function how(x, k) {
    if (x === k) return 0;
    if (x.startsWith(k)) return x[k.length] === ' ' ? 1 : 2;
    if (!x.includes(k)) return 9;
    if ((' ' + x).includes(' ' + k)) return 3;
    return k.length > 3 ? 5 : 9;
  }
  // [rank, how good it is, place]: a large place goes before the many small ones called the same
  function row(t, r) { return [r, r < 4 ? r - Math.min(2.3, Math.log10(1 + (t.pop || 0)) * 0.46) : r, t]; }
  function same(l, k) {
    const out = [];
    for (const t of l) {
      let r = 9;
      for (const x of t.keys) r = Math.min(r, how(x, k));
      let p = 9;
      for (const x of t.part) p = Math.min(p, how(x, k));
      if (p < r) out.push([p + 0.3, p + 0.3, t]); else if (r < 9) out.push(row(t, r + (t.of ? 0.5 : 0)));
    }
    return out;
  }

  // ---------------- the same sound, or a letter or two wrong ----------------
  const sound = (k) => k.replace(/ /g, '').replace(/^sant(?=[bcdfgjlmnpqrv])/, 'san').replace(/tx|ch/g, '%').replace(/tz/g, 's').replace(/h/g, '').replace(/ll/g, 'y').replace(/[vw]/g, 'b').replace(/qu(?=[ei])|k|c(?![ei])/g, 'k')
    .replace(/[zc]/g, 's').replace(/gu(?=[ei])/g, 'g').replace(/g(?=[ei])/g, 'j').replace(/n(?=[pb])/g, 'm').replace(/y$/, 'i').replace(/(.)\1/g, '$1');
  let two = new Uint8Array(128), one = new Uint8Array(128), now = new Uint8Array(128);
  // how many letters are different; two that changed places count one. Over `max` it is 99
  function far(a0, b0, max) {
    const a = a0.slice(0, 120), b = b0.slice(0, 120), m = b.length;
    if (Math.abs(a.length - m) > max) return 99;
    for (let j = 0; j <= m; j++) one[j] = j;
    for (let i = 1; i <= a.length; i++) {
      let low = i;
      now[0] = i;
      for (let j = 1; j <= m; j++) {
        let v = Math.min(one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), one[j] + 1, now[j - 1] + 1);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, two[j - 2] + 1);
        now[j] = v; low = Math.min(low, v);
      }
      if (low > max) return 99;
      [two, one, now] = [one, now, two];
    }
    return one[m] > max ? 99 : one[m];
  }
  // which letters a name has: most of them are put aside by this alone
  function letters(w) { let m = 0; for (let i = 0; i < w.length; i++) m |= 1 << w.charCodeAt(i) % 31; return m; }
  function bits(m) { let n = 0; for (let x = m; x; x &= x - 1) n++; return n; }
  const heard = (t) => { if (!t.snd) t.snd = [...t.keys, ...t.part].map((x) => { const w = x.replace(/ /g, ''); return [sound(x), w, letters(w)]; }); return t.snd; };
  function wrong(c, x, max) {
    const d = far(c, x, max), begin = c.length > 5 && x.length > c.length ? far(c, x.slice(0, c.length), max) : 99;
    return Math.min(1 + d, 1.6 + begin);
  }
  // they wrote more than the list has: Zahara de la Sierra, for Zahara
  const longer = (k, x, t) => x.length > 3 && !t.of && k.replace(/ /g, '').startsWith(x) && k.startsWith(x.slice(0, 4)) && t.keys.some((y) => k.startsWith(y + ' '));
  function alike(l, k0) {
    const k = k0.replace(ART, ''), s = sound(k), c = k.replace(/ /g, ''), has = letters(c), out = [];
    const max = [5, 9].filter((n) => c.length >= n).length;
    for (const t of l) {
      let r = 9;
      for (const [y, x, m] of heard(t)) {
        if (longer(k, x, t)) r = Math.min(r, 2.5);
        if (y === s) r = 0; else if (s.length > 3 && y.startsWith(s)) r = Math.min(r, 1);
        if (max && r > 1 && x.length >= c.length - max && bits(has & ~m) <= max) r = Math.min(r, wrong(c, x, max));
      }
      if (r < 9) out.push([r, r + (t.of ? 0.5 : 0), t]);
    }
    return out;
  }
  // nothing is like it: the three most alike, never an empty answer
  function nearest(l, k0) {
    const c = k0.replace(ART, '').replace(/ /g, ''), has = letters(c), out = [];
    let worst = 0.75;
    for (const t of l) {
      let r = 9;
      for (const [, x, m] of heard(t)) {
        const n = Math.max(c.length, x.length), max = Math.floor(worst * n);
        if (bits(has & ~m) <= max) r = Math.min(r, far(c, x, max) / n);
      }
      if (r <= worst) { out.push([9, r, t]); if (out.length > 60) { out.sort(best); out.length = 3; worst = out[2][1]; } }
    }
    return out.sort(best).slice(0, 3);
  }

  // ---------------- what was written ----------------
  const best = (a, b) => a[1] - b[1] || (b[2].pop || 0) - (a[2].pop || 0);
  // -> [name, where]: 'Rozas, Las' 'Coruña (A)' are one name; 'Villanueva, Badajoz' and 'Villanueva (Badajoz)' are a name and a place
  function read(q0) {
    const q = String(q0).slice(0, 90).replace(/^\s*(.+?)\s*[,(]\s*(?:el|la|los|las|els|les|lo|l|o|a|os|as|es|sa|ses)['’]?\s*\)?\s*$/i, '$1').replace(/(^|\s)(?:st|s)\.\s*(?=\S)/gi, '$1San ');
    const m = q.match(/^([^,(]+)[,(]([^,)]+)\)?\s*$/), a = flat(m ? m[1] : q), b = m ? flat(m[2]) : '';
    const long = (k) => { const w = k.split(' '); return w.map((x, i) => (i < w.length - 1 && Object.hasOwn(SHORT, x) ? SHORT[x] : x)).join(' '); };
    return a ? [long(a), b] : [b, ''];
  }
  const inside = (t, where) => (' ' + flat(t.prov + ' ' + (t.ofName || ''))).includes(' ' + where);
  const landOf = (w) => Object.keys(LAND).find((cc) => LAND[cc].includes(w)) || '';
  const good = (rows) => rows.some((r) => r[0] < 4.6);
  // the names that have these letters. 'mostoles madrid': the last words may be the place, when the whole says nothing
  function exact(l, k, where) {
    if (where) return same(l.filter((t) => inside(t, where)), CAST[k] || k);
    let rows = same(l, CAST[k] || k);
    const w = k.split(' ');
    for (let i = w.length - 1; i > 0 && !good(rows); i--) {
      const head = w.slice(0, i).join(' '), tail = w.slice(i).join(' ');
      if (tail.length > 2 && !ART.test(tail + ' ')) { const some = same(l, CAST[head] || head).filter((r) => r[0] < 4.6 && inside(r[2], tail)); if (some.length) rows = some; }
    }
    return rows;
  }
  // l: councils or towns, small: villages (may be empty) -> the places, the best first
  function search(l, small, text) {
    const [k, w] = read(text), where = landOf(w) ? '' : w;
    if (!k) return [];
    const all = k.length > 2 ? [...l, ...small] : l;
    let rows = exact(all, k, where);
    if (!good(rows) && /\S\/\S/.test(text)) return search(l, small, text.split('/')[0]);
    if (!good(rows) && where) rows = exact(all, k, '');              // the place they say is not where the list has it
    if (!good(rows) && k.length > 3) {
      const here = where ? all.filter((t) => inside(t, where)) : [], some = [here, l, small].reduce((r, x) => (r.length ? r : alike(x, k)), []);
      rows = [...some, ...rows.map((r) => [r[0] + 5, r[1] + 5, r[2]])];
      if (!rows.length) return nearest(l, k).map((r) => ({ ...r[2], near: true }));
    }
    // only villages have that name: a council that sounds the same is offered too (yanes, Llanes)
    if (k.length > 3 && !where && !rows.some((r) => !r[2].of && r[0] < 1)) { const s = sound(k); rows.push(...l.filter((t) => heard(t).some((x) => x[0] === s) && !rows.some((r) => r[2] === t)).map((t) => [0.6, 0, t])); }
    return rows.sort(best).slice(0, 8).map((r) => r[2]);
  }

  function said(t, text) {
    const k = read(text)[0], has = (x) => (' ' + flat(x)).includes(' ' + k), under = (...l) => l.filter((x, i) => x && l.indexOf(x) === i).join(', '), clean = (x) => x.charAt(0).toUpperCase() + x.slice(1).replace(/\|/g, '/');
    if (t.of) return [clean(t.name), under(t.ofName, t.prov)];
    const other = t.near || has(t.name) ? '' : [t.main, ...t.alt].find((x) => x && has(x));
    return other ? [clean(other), under(clean(t.name), t.prov)] : [clean(t.name), t.prov];
  }

  function book(json) {
    const kept = new Map();
    // asked for once; after a failure, again
    function once(name, make) {
      if (!kept.has(name)) { const p = make(); kept.set(name, p); p.catch(() => { kept.delete(name); }); }
      return kept.get(name);
    }
    const list = (cc) => (!cc || cc === 'es' ? once('es', () => json('index.json').then(spain)) : once(cc, () => json(cc + '.json').then((j) => abroad(j, cc))));
    const villages = () => once('villages', () => Promise.all([json('villages.json'), list()]).then(([j, l]) => hamlets(j, l)));
    async function find(text, o) {
      const cc = (o && o.cc) || 'es', l = await list(cc), more = cc === 'es' && read(text)[0].length > 2;
      if (more && o && o.first && !kept.has('ready')) { const r = search(l, [], text); if (r.length && !r[0].near) o.first(r); }
      const small = more ? await villages().catch(() => []) : [];
      if (small.length) kept.set('ready', true);
      return search(l, small, text);
    }
    return { list, villages, find };
  }

  const API = { book, said, search, spain, hamlets, abroad, keysOf, flat, slug, landOf, read };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.TownNames = API;
})(typeof window !== 'undefined' ? window : globalThis);
