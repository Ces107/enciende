node tools/live.mjs shots
cat > tools/live2.mjs <<'J'
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch();
for (const [w, h, s] of [[360, 640, 'dark'], [360, 640, 'light'], [1280, 800, 'dark']]) for (const [n, u] of [['home', ''], ['gl', 'enciende/gl/'], ['va', 'enciende/va/provincia/alicante/'], ['marco', 'enciende/provincia/leon/?marco=1']]) {
  if (s === 'light' && n !== 'home') continue;
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5, colorScheme: s, isMobile: w < 900, hasTouch: w < 900, locale: 'es-ES' }), p = await c.newPage(), er = []; p.on('pageerror', e => er.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('enciende:nosotros', '1'); } catch (e) {} });
  await p.goto('https://cesio.es/' + u + (u.includes('?') ? '&' : '?') + 'nosotros=1'); await p.waitForTimeout(6000); await p.screenshot({ path: `shots/on-${n}-${w}-${s}.png` });
  if (n === 'home') { await p.evaluate(() => scrollTo(0, innerHeight * 1.1)); await p.waitForTimeout(1500); await p.screenshot({ path: `shots/on-${n}2-${w}-${s}.png` }); }
  console.log(n, w, s, JSON.stringify(await p.evaluate(() => [(document.querySelector('h1') || {}).innerText, !!window.Spain && !!Spain.known, document.documentElement.scrollWidth - innerWidth])), er.join('|')); await c.close();
}
await b.close();
J
node tools/live2.mjs
