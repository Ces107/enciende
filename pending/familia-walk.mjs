import { createRequire } from 'module'; import { spawn } from 'child_process'; import fs from 'fs';
const HOME = process.env.USERPROFILE.replaceAll('\\', '/');
const { chromium } = createRequire(import.meta.url)(HOME + '/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');
const API = 'http://127.0.0.1:8796', S = 'http://127.0.0.1:8795/enciende/familia/', q = '?api=' + encodeURIComponent(API), wait = ms => new Promise(r => setTimeout(r, ms)), [w, h] = (process.argv[2] || '360x640').split('x').map(Number);
const site = spawn('python', ['serve.py', '8795']), log = fs.createWriteStream('api.txt'); let api;
const up = async () => { api = spawn('python', ['tools/lights_dev.py', '8796'], { cwd: HOME + '/IdeaProjects/wt-v110/products/gamekit-api' }); api.stdout.pipe(log, { end: false }); api.stderr.pipe(log, { end: false }); for (let i = 0; i < 150; i++) { try { await fetch(API + '/v1/lights'); return; } catch { await wait(400); } } throw new Error('no server'); };
const b = await chromium.launch({ headless: true, executablePath: HOME + '/AppData/Local/ms-playwright/chromium_headless_shell-1217/chrome-headless-shell-win64/chrome-headless-shell.exe' });
const phone = async n => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 900, isMobile: w < 900 }), p = await c.newPage(); p.on('pageerror', e => console.log(n, 'PAGE ERROR', e.message)); p.on('response', r => r.status() > 399 && console.log(n, r.status(), r.url().slice(0, 120))); p.on('console', m => m.type() === 'error' && console.log(n, 'console', m.text().slice(0, 160))); return p; };
const say = async (p, n) => console.log(n, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('#count,#sum,#say,#say+p,#send,.links>*,.casa.on')].filter(e => e.offsetParent && e.innerText && !e.classList.contains('wait')).map(e => e.innerText.replace(/\s+/g, ' ')))), 'over', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
const add = async (p, place, house, d, line, shot) => { await p.goto('about:blank'); await p.goto(S + q + `#nueva=${place}.${house}`); await p.waitForSelector('#sheet.nueva'); await p.click(`.which button[value="${d}"]`); if (line) { await p.fill('#linea', line); } if (shot) { await p.screenshot({ path: shot }); } await p.click('#sheet>.plate'); };
try {
  await up(); const A = await phone('A'), B = await phone('B');
  await A.goto(S + q); await wait(1500); await A.screenshot({ path: `1-empty-${w}.png` }); await say(A, 'empty');
  await A.click('#send'); await A.fill('#sheet input', 'cudillero'); await A.waitForSelector('.hits a'); await wait(700); await A.screenshot({ path: `2-search-${w}.png` });
  await add(A, '33021', 141, 1, 'Tía Lola', `3-new-${w}.png`); await wait(6500); await A.screenshot({ path: `4-one-${w}.png` }); await say(A, 'one'); const url = A.url().split('#')[1]; console.log('secret', url.length, /^[A-Za-z0-9]{22}$/.test(url));
  await A.click('#send'); await wait(500); await A.screenshot({ path: `5-ask-${w}.png` });
  await B.goto(S + q + '&de=fam#' + url); await wait(6500); await B.screenshot({ path: `6-guest-${w}.png` }); await say(B, 'guest');
  for (const [p, i, d, l] of [['28092', 300, 2, ''], ['24089', 900, 3, 'Papá'], ['36049-010501', 4, 5, ''], ['35016', 60, 4, ''], ['33021', 20, 0, '<b>x</b>']]) { await add(B, p, i, d, l); await wait(1500); }
  await wait(9000); await B.screenshot({ path: `7-six-${w}.png` }); await say(B, 'six');
  await A.goto('about:blank'); await A.goto(S + q + '#' + url); await wait(3500); await A.screenshot({ path: `8-back-moving-${w}.png` }); await say(A, 'back, moving'); await wait(12000); await A.screenshot({ path: `9-back-${w}.png` }); await say(A, 'back');
  const seen = await (await fetch(API + '/v1/family/' + await A.evaluate(async s => (await page.lock(s)).name, url))).json(); console.log('server has', seen.boxes.length, 'boxes, lengths', [...new Set(seen.boxes.map(x => x[1].length))], JSON.stringify(seen).includes('Lola'));
  await B.click('.links button:has-text("Todas las casas")'); await wait(400); await B.screenshot({ path: `10-list-${w}.png` }); console.log('own rows', await B.locator('.casas button').count());
  await B.locator('.casas button').first().click(); await wait(1500); console.log('after taking one', await B.evaluate(() => page.houses.length)); await B.goBack(); await wait(800); await say(B, 'after taking one');
  api.kill(); await wait(800); await add(B, '08019', 77, 2, ''); await wait(4000); await say(B, 'no server'); await up(); await wait(500); for (let i = 0; i < 2; i++) { await wait(9500); await say(B, 'server back (empty database)'); }
  await A.goto('about:blank'); await A.goto(S + q + '#' + url.slice(0, 21)); await wait(800); await say(A, 'cut link');
} finally { await b.close(); api && api.kill(); site.kill(); }
