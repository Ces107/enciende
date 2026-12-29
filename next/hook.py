"""next/town.js = site/town.js + the board (F22) + the door to the game (I22). Closed until OPENS; on this PC with ?board=1 and ?door=1. python next/hook.py   Not to be copied to site/ before Thursday 7 January."""
import pathlib; H = pathlib.Path(__file__).resolve().parent; s = (H.parent / 'site/town.js').read_text(encoding='utf8')
def r(a, b):
    global s; assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)
r("ahead = null, line = false;", "ahead = null, line = false, playing = null, offered = false;")
r("  const amount = () =>", """  const OPENS = '2027-01-07', SHARE = .5, BOARD = !FAR && (LOCAL ? Q.has('board') : new Date().toISOString().slice(0, 10) >= OPENS && Math.random() < SHARE);   // the board: from what day, and for how many of those who light a house
  const DOOR = !FAR && (LOCAL ? Q.has('door') : new Date().toISOString().slice(0, 10) >= OPENS); game.onclick = () => tell('game_door', 'touched');
  const amount = () =>""")
r("first.add(place); }\n", "first.add(place); } if (playing) { return; } if (BOARD && !offered && k) { offered = true; setTimeout(board, CALM ? 600 : 2300); } else if (!BOARD) { door(); }\n")
r("const dark = !lit[i] && !anim.some(a => a.i === i); last = i; note();", "const dark = !lit[i] && !anim.some(a => a.i === i); if (how !== 'board') { last = i; } note();")
r("if (!line) { hint(''); }", "if (!line && !playing) { hint(''); }")
r("  let ac = null, quiet", """  function frame(I) {   // these houses, whole, in the middle of what is free between the sign and the words
    const a = Math.min(...I.map(i => P.x0[i])), b = Math.max(...I.map(i => P.x1[i])), c = Math.min(...I.map(i => P.y0[i])), d = Math.max(...I.map(i => P.y1[i] + P.H[i] * .52)), [t, l] = clear(), low_ = cv.height - l, z = Math.max(1.2 * dpr, Math.min(4.2 * dpr, (cv.width - 70 * dpr) / (b - a), (low_ - t - 34 * dpr) / (d - c))); whole = null; return fly({ z, x: (a + b) / 2, y: (c + d) / 2 + ((t + low_) / 2 - cv.height / 2) / z }, 1100);
  }
  // the door to the game: when the house is saved, never before and never while there is a board
  async function door() {
    if (!DOOR || playing || !game.hidden || !nums || !nums.mun) { return; } const [n, of] = amount(); let text = 'Enciende las casas de al lado jugando', to = place + (last >= 0 ? '&casa=' + last : '');
    if (n >= of) { const l = await ask('/v1/lights').catch(() => null), a = l && T[4].find(([id]) => !l.lit[id]); if (!a) { return; } text = `${a[1]} sigue a oscuras: enciende sus casas jugando`; to = a[0]; }
    game.textContent = text; game.href = 'https://cesio.es/teselo/#pueblo=' + to; game.hidden = false; tell('game_door', 'seen'); shot = null; soon();
  }
  // ---------- the small board: when the house is saved, the ones beside it are offered. board.js comes only now
  async function board() {
    if ($('sheet')) { setTimeout(board, 1500); return; } if (!P || last < 0 || playing || say.hidden || innerHeight < 590) { door(); return; } const home = last, me = turn, dark = () => P.near(home, 9).filter(i => i !== home && !lit[i] && !dim.has(i) && !anim.some(a => a.i === i)), L = dark().slice(0, 3); if (L.length < 3) { door(); return; }
    try { await Promise.all([window.Board || new Promise((yes, no) => D.head.append(el('script', { src: '../board.js', onload: yes, onerror: no }))), $('boardcss') || new Promise((yes, no) => D.head.append(el('link', { id: 'boardcss', rel: 'stylesheet', href: '../board.css', onload: yes, onerror: no })))]); } catch (e) { door(); return; }
    if (me !== turn || $('sheet')) { return; } const had = fresh[place] || 0; D.body.classList.add('playing'); out.classList.add('small'); other.classList.add('small'); hint('Las de al lado siguen a oscuras'); say.className = 'done'; let gone = false;
    const over = async () => {   // the number, only when the server has them all
      for (let t = 0; t < 14 && (fresh[place] || 0) < had + 3; t++) { await wait(250); } if (gone) { return; } gone = true; playing.close(); playing = null; D.body.classList.remove('playing'); if (me !== turn) { return; } const n = fresh[place] || 0; hint(n >= had + 3 ? `Has encendido ${es(n)} casas de ${name}.` : ''); line = !!n; say.className = 'done'; await door(); frame([home, ...L]);
    };
    playing = window.Board.open({ el, low, before: send, CALM, dpr, next: () => { const a = dark(); return a.length ? a[0] : -1; }, light: i => { touch(i, 'board'); say.hidden = true; }, xy: i => P.xy(i).map(v => v / dpr), tell: k => tell('board', k), end: over });
    frame([home, ...L]);
  }
  let ac = null, quiet""")
r(" if (touched === 3 && TESELO) { game.hidden = false; }", "")
r(", TESELO = '';", ";")
r("href: TESELO || '#', textContent: tr('¿Quieres encender más de cinco en cinco? Juega a Teselo') });", "className: 'way', href: '#' });")
r("links.append(other, out, game, src);", "links.append(other, out, src); send.after(game);")
r("last = -1; given = null; dim = new Set(); guest = -1;", "last = -1; given = null; dim = new Set(); guest = -1; offered = false; game.hidden = true;")
r("window.page = {", "window.page = { get playing() { return playing; }, board, ")
(H / 'town.js').write_text(s, encoding='utf8', newline='\n'); (H / 'page.css').write_text((H.parent / 'site/page.css').read_text(encoding='utf8') + (H / 'door.css').read_text(encoding='utf8'), encoding='utf8', newline='\n'); print('next/town.js', len(s))
