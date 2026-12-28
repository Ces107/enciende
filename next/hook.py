"""next/town.js = site/town.js + the board (F22). Closed until OPENS; on this PC with ?board=1. python next/hook.py   Not to be copied to site/ before Thursday 7 January."""
import pathlib; H = pathlib.Path(__file__).resolve().parent; s = (H.parent / 'site/town.js').read_text(encoding='utf8')
def r(a, b):
    global s; assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)
r("ahead = null, line = false;", "ahead = null, line = false, playing = null, offered = false;")
r("  const amount = () =>", """  const OPENS = '2027-01-07', SHARE = .5, BOARD = !FAR && (LOCAL ? Q.has('board') : new Date().toISOString().slice(0, 10) >= OPENS && Math.random() < SHARE);   // the board: from what day, and for how many of those who light a house
  const amount = () =>""")
r("first.add(place); }\n", "first.add(place); } if (playing) { return; } if (BOARD && !offered && k) { offered = true; setTimeout(offer, CALM ? 600 : 2300); }\n")
r("function touch(i, how) {\n    const dark = !lit[i] && !anim.some(a => a.i === i); last = i;", "function touch(i, how) {\n    const dark = !lit[i] && !anim.some(a => a.i === i); if (how !== 'board') { last = i; }")
r("if (!line) { hint(''); }", "if (!line && !playing) { hint(''); }")
r("  let ac = null, quiet", """  // ---------- the small board: when the house is saved, the ones beside it are offered. board.js comes only now
  async function offer() {
    if ($('sheet')) { setTimeout(offer, 1500); return; } if (!P || last < 0 || playing || say.hidden) { return; } const home = last, me = turn, dark = () => P.near(home, 9).filter(i => i !== home && !lit[i] && !anim.some(a => a.i === i)), L = dark().slice(0, 3); if (L.length < 3) { return; }
    try { await Promise.all([window.Board || new Promise((yes, no) => D.head.append(el('script', { src: '../board.js', onload: yes, onerror: no }))), $('boardcss') || new Promise((yes, no) => D.head.append(el('link', { id: 'boardcss', rel: 'stylesheet', href: '../board.css', onload: yes, onerror: no })))]); } catch (e) { return; }
    if (me !== turn || $('sheet')) { return; } const had = fresh[place] || 0; D.body.classList.add('playing'); out.classList.add('small'); other.classList.add('small'); hint('Las de al lado siguen a oscuras'); say.className = 'done'; let gone = false;
    const over = async () => {   // the number, only when the server has them all
      for (let t = 0; t < 14 && (fresh[place] || 0) < had + 3; t++) { await wait(250); } if (gone) { return; } gone = true; playing.close(); playing = null; D.body.classList.remove('playing'); if (me !== turn) { return; } const n = fresh[place] || 0; hint(n >= had + 3 ? `Has encendido ${es(n)} casas de ${name}.` : ''); line = !!n; say.className = 'done'; shot = null; soon();
    };
    playing = window.Board.open({ el, low, before: send, CALM, dpr, next: () => { const a = dark(); return a.length ? a[0] : -1; }, light: i => touch(i, 'board'), xy: i => P.xy(i).map(v => v / dpr), tell: k => tell('board', k), end: over });
    const I = [home, ...L], a = Math.min(...I.map(i => P.x0[i])), b = Math.max(...I.map(i => P.x1[i])), c = Math.min(...I.map(i => P.y0[i])), d = Math.max(...I.map(i => P.y1[i] + P.H[i] * .52)), top = $('count').getBoundingClientRect().bottom * dpr, low_ = say.getBoundingClientRect().top * dpr, z = Math.max(1.2 * dpr, Math.min(4.2 * dpr, (cv.width - 70 * dpr) / (b - a), (low_ - top - 34 * dpr) / (d - c)));
    whole = null; fly({ z, x: (a + b) / 2, y: (c + d) / 2 + ((top + low_) / 2 - cv.height / 2) / z }, 1100);
  }
  let ac = null, quiet""")
r("window.page = {", "window.page = { get playing() { return playing; }, offer, ")
(H / 'town.js').write_text(s, encoding='utf8', newline='\n'); print('next/town.js', len(s))
