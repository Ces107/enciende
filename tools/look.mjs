// node tools/look.mjs <out folder> <WxH[@dpr]> <name=path> ...    pictures of the first screen through tools/serve_map.py (port 8911, started here). path may end in ::full, ::type=<text>, ::tap=x,y
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)(process.env.CI ? 'playwright' : process.env.USERPROFILE + '/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');
const [out, sizes, ...L] = process.argv.slice(2), srv = spawn('python', [fileURLToPath(new URL('serve_map.py', import.meta.url)), '8911']); await new Promise(r => setTimeout(r, 1500));
const b = await chromium.launch({ headless: true, executablePath: process.env.CI ? undefined : process.env.USERPROFILE + '/AppData/Local/ms-playwright/chromium_headless_shell-1217/chrome-headless-shell-win64/chrome-headless-shell.exe' });
for (const s of sizes.split(',')) {
  const [wh, d] = s.split('@'), [w, h] = wh.split('x').map(Number), c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(d || 1), hasTouch: w < 900, isMobile: w < 900 });
  for (const x of L) {
    const [name, rest] = [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)], [path, ...ops] = rest.split('::'), p = await c.newPage(), er = []; p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text()));
    await p.goto('http://127.0.0.1:8911' + path); await p.waitForTimeout(2600);
    for (const o of ops) { const [k, v] = [o.split('=')[0], o.slice(o.indexOf('=') + 1)]; if (k === 'type') { await p.focus('.busca input'); await p.keyboard.type(v, { delay: 60 }); await p.waitForTimeout(1800); } if (k === 'tap') { const [a, e] = v.split(',').map(Number); if (w < 900) { await p.touchscreen.tap(a, e); } else { await p.mouse.move(a, e); } await p.waitForTimeout(250); } if (k === 'key') { await p.keyboard.press(v); await p.waitForTimeout(300); } if (k === 'wait') { await p.waitForTimeout(Number(v)); } if (k === 'js') { console.log(name, JSON.stringify(await p.evaluate(v))); await p.waitForTimeout(400); } if (k === 'print') { await p.emulateMedia({ media: 'print' }); await p.pdf({ path: `${out}/${name}.pdf`, format: 'A4' }).catch(e => er.push(e.message)); } }
    await p.screenshot({ path: `${out}/${name}-${w}.png`, fullPage: ops.includes('full') }); console.log(name, w, 'over', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth).catch(() => '?'), JSON.stringify(er)); if (ops.some(o => /^(tap|key)=/.test(o))) { await p.waitForTimeout(2500); console.log('   now at', p.url()); } await p.close();
  }
  await c.close();
}
await b.close(); srv.kill();
