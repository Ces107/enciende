/* «Para la pared»: one A4 sheet for the printer at home, made in the phone. White paper, black houses, the houses this person has lit in yellow (a dark sheet would empty the ink).
   Nothing of it is sent anywhere: the line that is written stays in the phone.
     Pared.open({ P, mine, last, sign, under, line, slug, sheet, tell })
        P: the plan of night-plan.js · mine: numbers of the houses lit here · last: the last one touched · whole: all its houses are lit, the whole village is drawn, and what is no house (sheds, halls) in grey, or it would look dark · sign, under: as in the picture that is sent · line: the words to begin with, '' = none
        sheet(title, ...elements): opens the page's own sheet · tell(ev, how): counts, here tell('print', 'free')
     Pared.paint(g, s, o, y0, h)   the sheet on a 2D context, s pixels a millimetre; y0, h: only that strip, in millimetres
     Pared.make(o) -> Promise: the PDF, a Blob                                                                                                    */
(function (root) {
  'use strict';
  const W = 210, H = 297, M = 12, TOP = 46, LOW = 247, INK = '#000', YELLOW = '#ffb400', FONT = 'Overpass, "Helvetica Neue", Arial, sans-serif', DPI = 300, STRIPS = 8;
  const REGISTER = { '01': 'Diputación Foral de Álava (CC BY 4.0)', '20': 'Gipuzkoako Foru Aldundia (CC BY-SA 4.0)', '31': 'Gobierno de Navarra (CC BY 4.0)', '48': 'Diputación Foral de Bizkaia (CC BY)' };   // the same words as the print of 50 x 70 (night.py)
  const plain = (k, v) => k.replace(/\{([^}]+)\}/g, (a, q) => v && q in v ? v[q] : a);   // Spanish; o.tr says the same sentences in the language of the page
  const credit = (id, tr = plain) => [tr('Edificios: {r}, reunidos por IagoFrenandez (CC BY 4.0) y dibujados de nuevo. Nombres: IGN (CC BY 4.0).', { r: REGISTER[id.slice(0, 2)] || '© Dirección General del Catastro' }), tr(id.slice(0, 2) === '20' ? 'Esta hoja se ofrece con la licencia CC BY-SA 4.0: creativecommons.org/licenses/by-sa/4.0/deed.es' : 'Esta hoja no es cartografía catastral ni oficial.')];

  // where the village goes on the paper: whole if its houses can be told apart, else the part with this person's houses; millimetres a metre
  function place(P, mine, last, whole) {
    const w = W - 2 * M, h = LOW - TOP, a = P.fit(w, h, {}), L = mine.filter(i => i < P.n); if (whole) { return { z: a.z, ox: W / 2 - a.x * a.z, oy: (TOP + LOW) / 2 + a.y * a.z }; } let z = Math.min(1, a.z), x = a.x, y = a.y;
    if (z < .25 && L.length) {
      const b = [1e9, 1e9, -1e9, -1e9]; for (const i of L) { b[0] = Math.min(b[0], P.x0[i]); b[1] = Math.min(b[1], P.y0[i]); b[2] = Math.max(b[2], P.x1[i]); b[3] = Math.max(b[3], P.y1[i]); }
      z = Math.max(z, Math.min(.25, w / (b[2] - b[0] + 60), h / (b[3] - b[1] + 60))); const mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2, k = .7;   // towards the middle of the village as far as all of them still fit
      const go = (from, to, half, reach) => { const d = (to - from) * k, room = Math.max(0, half - reach); return from + Math.max(-room, Math.min(room, d)); };
      x = go(mx, a.x, w / 2 / z, (b[2] - b[0]) / 2 + 25); y = go(my, a.y, h / 2 / z, (b[3] - b[1]) / 2 + 25);
    } else if (z < .25) { z = .25; }
    return { z, ox: W / 2 - x * z, oy: (TOP + LOW) / 2 + y * z };
  }

  const two = (g, text, max) => { const wide = s => g.measureText(s).width; if (wide(text) <= max) { return [text]; } const w = text.split(' '); let best = null; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(wide(a), wide(b)); if (!best || m < best[0]) { best = [m, a, b]; } } return best ? best.slice(1) : [text]; };
  const letters = (g, weight, size, text, max, lines) => { g.font = `${weight} ${size}px ${FONT}`; const L = lines > 1 ? two(g, text, max) : [text], m = Math.max(...L.map(s => g.measureText(s).width)); if (m > max) { size *= max / m; g.font = `${weight} ${size}px ${FONT}`; } return { L, size, w: Math.min(m, max) }; };

  function paint(g, s, o, y0, h) {
    y0 = y0 || 0; h = h || H; const { P } = o, v = o.at || (o.at = place(P, o.mine, o.last, o.whole)), own = new Set(o.mine); g.save(); g.setTransform(s, 0, 0, s, 0, -y0 * s); g.fillStyle = '#fff'; g.fillRect(0, y0, W, h);
    // the houses: none is cut by the edge
    const path = i => { for (let r = P.first[i]; r < P.first[i + 1]; r++) { for (let q = P.at[r]; q < P.at[r + 1]; q++) { const x = v.ox + P.X[q] * v.z, y = v.oy - P.Y[q] * v.z; if (q === P.at[r]) { g.moveTo(x, y); } else { g.lineTo(x, y); } } g.closePath(); } };
    const seen = i => { const a = v.ox + P.x0[i] * v.z, b = v.ox + P.x1[i] * v.z, c = v.oy - P.y1[i] * v.z, d = v.oy - P.y0[i] * v.z; return a >= M && b <= W - M && c >= TOP && d <= LOW && d > y0 - 2 && c < y0 + h + 2; };
    const seen0 = i => { const a = v.ox + P.x0[i] * v.z, b = v.ox + P.x1[i] * v.z, c = v.oy - P.y1[i] * v.z, d = v.oy - P.y0[i] * v.z; return a >= M && b <= W - M && c >= TOP && d <= LOW; };   // on the sheet, whatever strip is being painted
    g.fillStyle = g.strokeStyle = o.whole ? '#c9cdd1' : INK; g.lineJoin = 'round'; g.lineWidth = .1; for (let i = 0; i < P.n; i++) { if (!own.has(i) && seen(i)) { g.beginPath(); path(i); g.fill('evenodd'); g.stroke(); } }   // the thin line closes the seam between two houses that touch
    for (const [k, c] of o.whole ? [[.24, INK]] : [[1.5, '#fff'], [.5, INK]]) { g.lineWidth = k; g.strokeStyle = c; for (const i of own) { if (i < P.n && seen(i)) { g.beginPath(); path(i); g.stroke(); } } }   // black around the yellow: a printer without colour shows them too
    g.fillStyle = YELLOW; for (const i of own) { if (i < P.n && seen(i)) { g.beginPath(); path(i); g.fill('evenodd'); } }
    // the house of the words: a ring around it and the thin line down to them, as in the picture that is sent; white at both sides, to be seen over the black houses
    const l0 = o.line && P.can[o.last] && seen0(o.last) ? o.last : -1, rx = l0 < 0 ? W / 2 : v.ox + (P.x0[l0] + P.x1[l0]) / 2 * v.z, ry = l0 < 0 ? 0 : v.oy - (P.y0[l0] + P.y1[l0]) / 2 * v.z, rr = l0 < 0 ? 0 : Math.max(4.2, Math.hypot(P.x1[l0] - P.x0[l0], P.y1[l0] - P.y0[l0]) * v.z / 2 + 1.6), words = o.line ? letters(g, 700, 10, o.line, W - 2 * M, 2) : null, wy = words && words.L.length > 1 ? 260 : 266;
    if (l0 >= 0) { for (const [k, c] of [[2, '#fff'], [.55, INK]]) { g.lineWidth = k; g.strokeStyle = c; g.beginPath(); g.arc(rx, ry, rr, 0, 7); g.moveTo(rx, ry + rr); g.lineTo(rx, wy - words.size * .95); g.stroke(); } }
    // the sign with the name
    g.textBaseline = 'alphabetic'; g.textAlign = 'center'; const t = letters(g, 700, 13, o.sign, W - 2 * M - 14, 2), k = t.size, lh = k * .98; let w = t.w, small = 0; if (o.under) { small = k * .46; g.font = `500 ${small}px ${FONT}`; w = Math.max(w, g.measureText(o.under).width); }
    const bw = w + k, bh = t.L.length * lh + k * .62 + small * 1.2, bx = (W - bw) / 2, by = Math.max(8, (TOP - 4 - bh) / 2 + 3); g.lineWidth = .7; g.strokeStyle = INK; g.beginPath(); g.roundRect(bx, by, bw, bh, 2.2); g.stroke();
    g.fillStyle = INK; g.font = `700 ${k}px ${FONT}`; t.L.forEach((l, i) => g.fillText(l, W / 2, by + k * .31 + lh * i + k * .8)); if (small) { g.font = `500 ${small}px ${FONT}`; g.fillText(o.under, W / 2, by + k * .31 + lh * t.L.length + small * .85); }
    // the line, and the small print
    if (words) { letters(g, 700, 10, o.line, W - 2 * M, 2); const x = Math.max(M + words.w / 2, Math.min(W - M - words.w / 2, l0 < 0 ? W / 2 : W / 2 + (rx - W / 2) * .7)); words.L.forEach((l, i) => g.fillText(l, x, wy + i * words.size * 1.12)); }
    g.textAlign = 'left'; g.font = `600 3.8px ${FONT}`; g.fillText('cesio.es/enciende', M, 287); g.textAlign = 'right'; g.fillStyle = '#444'; credit(P.id, o.tr).forEach((l, i) => { letters(g, 400, 2.3, l, W - 2 * M - 40, 1); g.fillText(l, W - M, 284 + i * 3); }); g.restore();
  }

  // a PDF of one A4 page made of strips of picture, each two rows over the next one so that no line shows between them
  function pdf(strips, w, h, title) {
    const out = [], at = [], E = new TextEncoder(), X = 595.276, Y = 841.89, n = strips.length; let size = 0; const put = d => { const b = typeof d === 'string' ? E.encode(d) : d; out.push(b); size += b.length; };
    const obj = (i, dict, data) => { at[i] = size; put(`${i} 0 obj\n${dict}\n`); if (data) { put('stream\n'); put(data); put('\nendstream\n'); } put('endobj\n'); }, f = v => v.toFixed(3);
    const draw = strips.map((s, i) => `q ${f(X)} 0 0 ${f(s.h / h * Y)} 0 ${f(Y - (s.y + s.h) / h * Y)} cm /S${i} Do Q`).join('\n'); put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>'); obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${X} ${Y}] /Contents 4 0 R /Resources << /XObject << ${strips.map((s, i) => `/S${i} ${6 + i} 0 R`).join(' ')} >> >> >>`); obj(4, `<< /Length ${draw.length} >>`, draw);
    obj(5, `<< /Title <FEFF${Array.from({ length: title.length }, (_, i) => title.charCodeAt(i).toString(16).padStart(4, '0')).join('')}> >>`);
    strips.forEach((s, i) => obj(6 + i, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${s.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${s.data.length} >>`, s.data));
    const x = size; put(`xref\n0 ${6 + n}\n0000000000 65535 f \n`); for (let i = 1; i < 6 + n; i++) { put(String(at[i]).padStart(10, '0') + ' 00000 n \n'); } put(`trailer\n<< /Size ${6 + n} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF\n`); return new Blob(out, { type: 'application/pdf' });
  }
  async function make(o, alive) {   // alive(): false = nobody wants this one any more
    const s = DPI / 25.4, w = Math.round(W * s), h = Math.round(H * s), c = document.createElement('canvas'), L = [], step = Math.ceil(h / STRIPS); c.width = w; const g0 = c.getContext('2d', { willReadFrequently: true });
    for (let y = 0; y < h; y += step) {
      if (alive && !alive()) { throw new Error('old'); } const k = Math.min(step + 2, h - y); if (c.height !== k) { c.height = k; } paint(g0, s, o, y / s, k / s); const b = await new Promise((ok, no) => c.toBlob(q => q ? ok(q) : no(new Error('no picture')), 'image/jpeg', .9)); L.push({ y, h: k, data: new Uint8Array(await b.arrayBuffer()) });
    } c.width = c.height = 1; return pdf(L, w, h, o.sign);
  }

  function open(a) {
    const el = (t, p, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, tr = a.tr || plain, o = { tr, P: a.P, mine: a.mine.slice(), last: a.last, sign: a.sign, under: a.under || '', line: a.line || '', whole: !!a.whole };
    const c = el('canvas', {}), pic = el('div', { id: 'pic' }, c), field = el('input', { type: 'text', value: o.line, maxLength: a.whole ? 120 : 80, placeholder: tr('Escribe tu frase'), autocomplete: 'off' }), go = el('button', { className: 'plate', textContent: tr('Guardar o imprimir') }), under = el('p', { textContent: tr('Una hoja A4 blanca, para imprimir en casa.') }); field.setAttribute('aria-label', tr('Escribe tu frase')); c.setAttribute('role', 'img'); c.setAttribute('aria-label', tr('La hoja de {x}, como sale impresa', { x: o.sign })); under.style.cssText = 'font-size:15px;margin-top:10px;flex:none';
    const s = a.sheet(tr('Para la pared'), pic, field, go, under); let file = null, job = 0, timer = 0;
    const show = () => { const r = pic.getBoundingClientRect(), k = Math.min((r.width || 320) / W, (r.height || 300) / H), d = Math.min(3, devicePixelRatio || 1); c.width = Math.round(W * k * d); c.height = Math.round(H * k * d); c.style.width = W * k + 'px'; c.style.height = H * k + 'px'; paint(c.getContext('2d'), c.width / W, o); };
    const ready = () => { file = null; const me = ++job; clearTimeout(timer); timer = setTimeout(() => prepare(me).catch(() => null), 350); };
    const prepare = async me => { const b = await make(Object.assign({}, o), () => me === job && s.isConnected), f = new File([b], (a.slug || 'pueblo') + '-a4.pdf', { type: 'application/pdf' }); if (me === job) { file = f; } return f; };   // made before the finger comes: a phone only lets a file be shared straight after the touch
    field.oninput = () => { o.line = field.value.trim(); show(); ready(); }; field.onkeydown = e => { if (e.key === 'Enter') { field.blur(); } };
    const save = f => { const u = URL.createObjectURL(f); el('a', { href: u, download: f.name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); a.tell('print', 'free'); };
    go.onclick = async () => {
      if (go.disabled) { return; } go.disabled = true; try {
        let f = file; if (!f) { clearTimeout(timer); go.textContent = tr('Preparando la hoja'); f = await prepare(++job); } if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); a.tell('print', 'free'); } catch (e) { if (e.name !== 'AbortError') { save(f); } } } else { save(f); } go.textContent = tr('Guardar o imprimir');
      } catch (e) { go.textContent = tr('No ha salido. Probar otra vez'); } go.disabled = false;
    };
    (document.fonts ? Promise.all(['700 20px Overpass', '500 20px Overpass', '400 20px Overpass', '600 20px Overpass'].map(q => document.fonts.load(q))) : Promise.resolve()).catch(() => null).then(() => { if (s.isConnected) { show(); ready(); } }); addEventListener('resize', function f() { if (s.isConnected) { show(); } else { removeEventListener('resize', f); } });
  }
  root.Pared = { open, paint, make, pdf, place };
})(window);
