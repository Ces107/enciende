/* A small board under the plan: three pieces, three lines, three houses of the neighbours that light (F22). It comes only when the house is saved, and it is never a condition.
   Board.open({ el, low, before, CALM, dpr, next, light, xy, tell, note, end })
     next() -> the nearest house that is still dark, or -1 · light(house) lights it for good · xy(house) -> [x, y] in points of the page · tell(what) 'seen' 'piece' 'whole' · end() when the third line has gone
   One board, made by hand: each piece has one place, a drop near it falls in it, and it cannot be lost. Written for this page: nothing of the game's code is in it, only the look of its tiles. */
(function () {
  'use strict';
  const COLS = 8, ROWS = 4, INK = ['#1fa99a', '#5590f0', '#eb9600', '#ef7444', '#9873ee', '#ec5a92', '#5aae3c'], START = ['........', 'ooo..ooo', 'oo...ooo', 'oo....oo'];
  const PIECES = [{ ink: 2, q: [[1, 3], [1, 4], [2, 4]] }, { ink: 5, q: [[2, 2], [2, 3], [3, 2], [3, 3]] }, { ink: 1, q: [[3, 4], [3, 5]] }], MAGNET = 2.4;
  const mix = (hex, k) => { const n = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), t = k < 0 ? 0 : 255, a = Math.abs(k); return `rgb(${n.map(v => Math.round(v + (t - v) * a)).join(',')})`; };
  const out = t => 1 - (1 - t) ** 3, soft = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, clamp = t => Math.max(0, Math.min(1, t));

  function tileOf(ink, px) {   // glossy, with a lip under it: the tile of the game
    const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), i = px * .035, w = px - 2 * i, r = px * .23, lip = px * .11, box = (x, y, a, b, q) => { g.beginPath(); g.roundRect(x, y, a, b, q); };
    g.fillStyle = mix(ink, -.42); box(i, i, w, w, r); g.fill(); const f = g.createRadialGradient(px / 2, px * .3, 0, px / 2, px * .3, px * .78); f.addColorStop(0, mix(ink, .4)); f.addColorStop(.62, ink); f.addColorStop(1, mix(ink, -.2)); g.fillStyle = f; box(i, i, w, w - lip, r); g.fill();
    const s = g.createLinearGradient(0, i, 0, i + w * .42); s.addColorStop(0, 'rgba(255,255,255,.55)'); s.addColorStop(1, 'rgba(255,255,255,.03)'); g.fillStyle = s; box(i + px * .11, i + px * .07, w - px * .22, px * .27, px * .13); g.fill(); return c;
  }

  function open(A) {
    const cv = A.el('canvas', { tabIndex: 0 }), sky = A.el('canvas', { id: 'sparks' }), root = A.el('div', { id: 'board' }, cv), g = cv.getContext('2d'), s = sky.getContext('2d'), d = A.dpr;
    cv.setAttribute('role', 'button'); cv.setAttribute('aria-label', 'Arrastra la pieza a su sitio. Con Intro se coloca sola.'); A.low.insertBefore(root, A.before); document.body.append(sky);
    const W = root.clientWidth, cell = Math.floor(Math.min(42, (W - 12) / COLS)), pad = 6, BW = cell * COLS + 2 * pad, BH = cell * ROWS + 2 * pad, left = Math.max(0, Math.min((W - BW) / 2, innerWidth > 819 ? 0 : 1e9)), TRAY = cell * 1.9 + 14, H = BH + TRAY; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.style.width = W + 'px'; cv.style.height = H + 'px'; sky.width = Math.round(innerWidth * d); sky.height = Math.round(innerHeight * d);
    const px = Math.round(cell * d), art = INK.map(c => tileOf(c, px)), b = START.flatMap((l, r) => [...l].map((v, c) => v === 'o' ? (r * 3 + c * 5) % 7 : -1)), t0 = performance.now(), pops = [], fly = [];
    let k = 0, drag = null, move = null, born = t0 + 250, idle = t0 + 900, over = false, dead = false, asked = 0; const spot = () => { const q = PIECES[k].q, r = Math.min(...q.map(a => a[0])), c = Math.min(...q.map(a => a[1])); return { r, c, h: Math.max(...q.map(a => a[0])) - r + 1, w: Math.max(...q.map(a => a[1])) - c + 1, q: q.map(a => [a[0] - r, a[1] - c]) }; };
    const X = c => left + pad + c * cell, Y = r => pad + r * cell, rest = () => { const p = spot(); return [left + BW / 2 - p.w * cell / 2, BH + 10 + (TRAY - 14 - p.h * cell) / 2]; }, goal = () => { const p = spot(); return [X(p.c), Y(p.r)]; };
    const piece = (x, y, z, a) => { const p = spot(); g.globalAlpha = a; for (const [r, c] of p.q) { g.drawImage(art[PIECES[k].ink], x + c * cell * z, y + r * cell * z, cell * z, cell * z); } g.globalAlpha = 1; };
    const near = () => { const [x, y] = goal(); return drag && Math.hypot(drag.x - x, drag.y - y) < MAGNET * cell; };

    function paint(now) {
      asked = 0; if (dead) { return; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); const a = A.CALM ? 1 : out(clamp((now - t0) / 380)); g.globalAlpha = a; g.fillStyle = '#17282f'; g.beginPath(); g.roundRect(left, 0, BW, BH, 12); g.fill();
      for (let r = 0; r < ROWS; r++) { for (let c = 0; c < COLS; c++) { g.globalAlpha = a; g.fillStyle = '#0c171c'; g.beginPath(); g.roundRect(X(c) + 1.2, Y(r) + 1.2, cell - 2.4, cell - 2.4, cell * .2); g.fill(); const v = b[r * COLS + c]; if (v >= 0) { const u = A.CALM ? 1 : out(clamp((now - t0 - 60 - (c + r) * 22) / 260)); g.globalAlpha = u; const z = cell * (.6 + .4 * u); g.drawImage(art[v], X(c) + (cell - z) / 2, Y(r) + (cell - z) / 2, z, z); } } } g.globalAlpha = 1;
      for (const p of pops) { const u = clamp((now - p.t) / 300); if (u <= 0) { g.drawImage(art[p.v], X(p.c), Y(p.r), cell, cell); continue; } const z = cell * (1 + .16 * Math.sin(u * Math.PI)) * (1 - u ** 3); g.globalAlpha = 1 - u ** 4; g.drawImage(art[p.v], X(p.c) + (cell - z) / 2, Y(p.r) + (cell - z) / 2, z, z); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 * Math.sin(u * Math.PI); g.fillStyle = '#ffd38e'; g.beginPath(); g.roundRect(X(p.c), Y(p.r), cell, cell, cell * .2); g.fill(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      while (pops.length && now - pops[0].t > 420) { pops.shift(); }
      if (k < PIECES.length && now > born) {
        const p = spot(), hot = near(), beat = A.CALM ? .75 : .55 + .25 * Math.sin((now - t0) / 330); g.lineWidth = hot ? 2.4 : 1.8; g.strokeStyle = hot ? '#fff2d9' : `rgba(255,242,217,${beat.toFixed(2)})`; for (const [r, c] of p.q) { g.beginPath(); g.roundRect(X(p.c + c) + 2, Y(p.r + r) + 2, cell - 4, cell - 4, cell * .2); if (hot) { g.fillStyle = 'rgba(255,242,217,.2)'; g.fill(); } g.stroke(); }
        const [rx, ry] = rest(), [gx, gy] = goal(), pop = A.CALM ? 1 : out(clamp((now - born) / 260));
        if (move) { const u = clamp((now - move.t) / move.ms), e = soft(u); piece(move.x + (move.tx - move.x) * e, move.y + (move.ty - move.y) * e, 1, 1); if (u >= 1) { const m = move; move = null; if (m.put) { put(now); } } }
        else if (drag) { piece(drag.x, drag.y, 1, 1); }
        else {
          piece(rx + p.w * cell * (1 - pop) / 2, ry + p.h * cell * (1 - pop) / 2, pop, pop); if (now > idle && !A.CALM) {   // the finger that shows the way: it takes the piece, brings it and lets go
            const u = (now - idle) % 2600 / 2600, e = soft(clamp((u - .16) / .46)), al = u < .1 ? u / .1 : u > .72 ? clamp((.84 - u) / .12) : 1; if (al > 0) { const x = rx + (gx - rx) * e, y = ry + (gy - ry) * e; if (e > 0) { piece(x, y, 1, .55 * al); } finger(x + p.w * cell / 2, y + p.h * cell / 2, al, u > .12 && u < .68); }
          } else if (A.CALM) { g.setLineDash([3, 6]); g.strokeStyle = '#fff2d9'; g.lineWidth = 2; g.beginPath(); g.moveTo(rx + p.w * cell / 2, ry); g.lineTo(gx + p.w * cell / 2, gy + p.h * cell); g.stroke(); g.setLineDash([]); }
        }
      }
      sparks(now); if (!over || pops.length || fly.length) { soon(); }
    }
    function finger(x, y, al, down) {   // a finger seen from above: its tip is where it touches
      g.save(); g.globalAlpha = al; g.translate(x, y + 4); g.rotate(-.32); if (down) { g.strokeStyle = 'rgba(255,242,217,.75)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.stroke(); } const z = down ? .94 : 1.04; g.scale(z, z); g.fillStyle = '#f3f4ef'; g.strokeStyle = '#101214'; g.lineWidth = 2; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-6, 3); g.quadraticCurveTo(-6, -6, 0, -6); g.quadraticCurveTo(6, -6, 6, 3); g.lineTo(6, 17); g.quadraticCurveTo(17, 17, 18, 25); g.lineTo(16, 40); g.lineTo(-8, 40); g.quadraticCurveTo(-13, 32, -17, 25); g.quadraticCurveTo(-15, 18, -6, 24); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
    const soon = () => { if (!asked && !dead) { asked = requestAnimationFrame(paint); } };

    function put(now) {   // the piece is in its place: its row is whole, it goes, and its light flies to the next dark house
      const p = PIECES[k]; let row = -1; for (const [r, c] of p.q) { b[r * COLS + c] = p.ink; } for (let r = 0; r < ROWS; r++) { if (b.slice(r * COLS, r * COLS + COLS).every(v => v >= 0)) { row = r; } } A.tell('piece'); k++;
      const mid = p.q.filter(a => a[0] === row).reduce((a, q, i, L) => a + q[1] / L.length, 0); for (let c = 0; c < COLS; c++) { pops.push({ r: row, c, v: b[row * COLS + c], t: now + 90 + Math.abs(c - mid) * 34 }); b[row * COLS + c] = -1; } pops.sort((x, y) => x.t - y.t);
      const i = A.next(), last = k === PIECES.length, B = cv.getBoundingClientRect(), from = [B.left + X(mid) + cell / 2, B.top + Y(row) + cell / 2]; born = now + 620; idle = now + 2400; if (last) { over = true; root.classList.add('gone'); A.tell('whole'); }
      const arrive = () => { if (i >= 0) { A.light(i); } if (last) { setTimeout(() => { A.end(); }, A.CALM ? 200 : 900); } }; if (i < 0 || A.CALM) { arrive(); soon(); return; }
      fly.push({ i, from, t: now + 200, ms: 720, arrive }); soon(); setTimeout(() => { const f = fly.find(x => x.i === i && !x.done); if (f) { f.done = true; arrive(); } }, 1500);   // a browser that gives no frames lights it all the same
    }
    function sparks(now) {
      if (!fly.length) { return; } s.setTransform(d, 0, 0, d, 0, 0); s.clearRect(0, 0, innerWidth, innerHeight); s.globalCompositeOperation = 'lighter';
      for (const f of [...fly]) { const [tx, ty] = A.xy(f.i), u = (now - f.t) / f.ms; for (let j = 9; j >= 0; j--) { const v = clamp(u - j * .028); if (v <= 0 || (v >= 1 && j)) { continue; } const e = soft(v), x = f.from[0] + (tx - f.from[0]) * e + Math.sin(v * Math.PI) * (tx < innerWidth / 2 ? 34 : -34), y = f.from[1] + (ty - f.from[1]) * e, r = (j ? 13 - j : 20) * (1 - .35 * v), G = s.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, `rgba(255,242,217,${(j ? .34 - j * .03 : .95).toFixed(2)})`); G.addColorStop(.35, `rgba(255,198,125,${(j ? .2 - j * .018 : .6).toFixed(2)})`); G.addColorStop(1, 'rgba(255,170,80,0)'); s.fillStyle = G; s.beginPath(); s.arc(x, y, r, 0, 7); s.fill(); }
        if (u >= 1) { if (!f.done) { f.done = true; f.arrive(); } if (u > 1.25) { fly.splice(fly.indexOf(f), 1); s.clearRect(0, 0, innerWidth, innerHeight); } } }
      s.globalCompositeOperation = 'source-over';
    }

    const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, go = (x, y, put_) => { const [tx, ty] = put_ ? goal() : rest(); move = { x, y, tx, ty, t: performance.now(), ms: put_ ? Math.max(90, Math.min(420, Math.hypot(tx - x, ty - y) * 1.6)) : 220, put: put_ }; idle = performance.now() + 2600; soon(); }, ready = () => k < PIECES.length && !move && performance.now() > born;
    cv.addEventListener('pointerdown', e => { if (!ready() || drag) { return; } const [x, y] = at(e), [rx, ry] = rest(), p = spot(), onIt = x > rx - 26 && x < rx + p.w * cell + 26 && y > ry - 22 && y < ry + p.h * cell + 26; e.preventDefault(); if (!onIt && y < BH) { const [gx, gy] = goal(); if (x > gx - 8 && x < gx + p.w * cell + 8 && y > gy - 8 && y < gy + p.h * cell + 8) { go(rx, ry, true); } return; } if (!onIt) { return; }
      try { cv.setPointerCapture(e.pointerId); } catch (x_) { /* no matter */ } drag = { id: e.pointerId, dx: x - rx, dy: y - ry, lift: e.pointerType === 'mouse' ? 0 : 46, x: rx, y: ry, sx: x, sy: y, far: false }; soon(); });
    cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) { return; } const [x, y] = at(e); if (Math.hypot(x - drag.sx, y - drag.sy) > 7) { drag.far = true; } if (drag.far) { drag.x = x - drag.dx; drag.y = y - drag.dy - drag.lift; } soon(); });
    const up = e => { if (!drag || e.pointerId !== drag.id) { return; } const f = drag, hit = near(); drag = null; go(f.x, f.y, e.type !== 'pointercancel' && (hit || !f.far)); };   // a touch without moving it: it goes by itself
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && ready()) { e.preventDefault(); const [x, y] = rest(); go(x, y, true); } });
    A.tell('seen'); soon(); return { close() { dead = true; root.remove(); sky.remove(); }, get left() { return PIECES.length - k; } };
  }
  window.Board = { open };
})();
