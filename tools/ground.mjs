// node tools/ground.mjs <out folder>: the page with the map of streets of the IGN and without it (vt-mapabase.idee.es blocked): the first picture, from near, the picture that is sent and who opens a link; and how many squares are asked for
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)(process.env.CI ? 'playwright' : process.env.USERPROFILE + '/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');
const out = process.argv[2], wait = ms => new Promise(r => setTimeout(r, ms)), srv = spawn('python', [fileURLToPath(new URL('serve_map.py', import.meta.url)), '8911']); await wait(1800); const b = await chromium.launch();
for (const slug of (process.argv[3] || 'cudillero,a-bana,el-campello,leon').split(',')) { for (const no of [0, 1]) {
  const c = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-ES', reducedMotion: 'reduce' }), p = await c.newPage(); let n = 0; await c.route(/vt-mapabase/, r => { n++; if (no) { r.abort(); } else { r.continue(); } });
  await p.goto(`http://localhost:8911/enciende/${slug}/?api=fake&n=40`); await p.waitForFunction('window.page && page.P && page.view', null, { timeout: 40000 }); await wait(4500); const first = n; await p.screenshot({ path: `${out}/${slug}-${no}-1first.png` });
  await p.touchscreen.tap(180, 270); await wait(3500); await p.screenshot({ path: `${out}/${slug}-${no}-2near.png` });
  await p.evaluate(() => { const P = page.P, v = page.view; page.touch([...Array(P.n).keys()].filter(i => P.can[i]).sort((a, b) => Math.hypot(P.cx[a] - v.x, P.cy[a] - v.y) - Math.hypot(P.cx[b] - v.x, P.cy[b] - v.y))[0]); }); await wait(900); await p.tap('#send'); await wait(900); await p.screenshot({ path: `${out}/${slug}-${no}-3sent.png` });
  console.log(slug, no ? 'blocked' : 'with it', 'squares at the opening', first, '· after coming near', n); await c.close();
} }
await b.close(); srv.kill(); process.exit(0);
