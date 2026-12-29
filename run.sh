cat > tools/seen.mjs <<'EE'
import { createRequire } from 'module'; const R=createRequire(import.meta.url), {chromium}=R(process.env.PLAYWRIGHT||'playwright'), wait=ms=>new Promise(r=>setTimeout(r,ms)); const b=await chromium.launch(); const er=[];
const open=async(u,W,H)=>{const c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,locale:'es-ES',hasTouch:W<900,isMobile:W<900}),p=await c.newPage();p.on('pageerror',e=>er.push(e.message));await p.addInitScript(()=>{navigator.sendBeacon=()=>true});await p.goto(u);await wait(5000);return p;};
let p=await open('https://cesio.es/enciende/',1440,900); await p.screenshot({path:'shots/live-homepc.png'});
p=await open('https://cesio.es/embalses/',390,780); await p.screenshot({path:'shots/live-e0.png'}); const i=p.locator('input').first(); await i.tap(); for(const q of ['riaño','cudillero','buendia']){ await i.fill(q); await wait(1200); console.log(q,await p.evaluate(()=>{const a=document.querySelector('input').getBoundingClientRect(),l=[...document.querySelectorAll('ul a, ul button, [role=option], .hits a')].filter(x=>x.getBoundingClientRect().height);return 'box at '+Math.round(a.top)+' | '+l.slice(0,4).map(x=>x.innerText.replace(/\s+/g,' ')+' @'+Math.round(x.getBoundingClientRect().top)).join(' / ')})); await p.screenshot({path:'shots/live-e-'+q[0]+'.png'}); }
console.log('errors',er.join(' | ')||'none'); await b.close(); process.exit(0);
EE
node tools/seen.mjs
