node tools/first_look.mjs shots turrillas,guadalajara,cardena,albatera
cat > tools/wrong.mjs <<'F'
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, locale: 'es-ES' }); await c.addInitScript(() => { navigator.sendBeacon = () => true; });
let k = 0; for (const u of ['enciende/turrilas/', 'enciende/sagunto', 'enciende/asdfghjk/', 'embalses/embalse-de-ria%C3%B1o', 'embalses/entrepenyas', 'embalses', 'enciende/', 'embalses/riano/', 'embalses/?x']) { const p = await c.newPage(); const er = []; p.on('pageerror', e => er.push(e.message)); const r = await p.goto('https://cesio.es/' + u); await p.waitForTimeout(3500); await p.screenshot({ path: `shots/live-${++k}.png` }); console.log(u, r.status(), '->', p.url(), '|', (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 170), er.join()); if (u === 'embalses/?x') { await p.fill('input', 'sagunto'); await p.waitForTimeout(2500); console.log(await p.evaluate(() => (document.querySelector('.hits,#hits,ul') || {}).innerText)); await p.screenshot({ path: 'shots/live-find.png' }); } await p.close(); }
await b.close();
F
node tools/wrong.mjs
