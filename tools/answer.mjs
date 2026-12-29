// Answers the comments of the videos: one house lit in the village that somebody has written, and the sentence to paste.
//   node tools/answer.mjs "Cudillero"  "Villanueva, Badajoz"      looks only: which village it is, how many houses are lit
//   node tools/answer.mjs --light "Cudillero" ...                 lights one house in each and writes the answer
// A name that several villages share is not guessed: it writes them with their province, to be asked with «name, province».
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), N = need('../site/names.js');
globalThis.window = globalThis;
need('../site/night-plan.js');
const API = 'https://hq.cesio.es/v1/lights', PACK = 'https://cesio.es/pueblos/pack/', light = process.argv.includes('--light'), asked = process.argv.slice(2).filter(a => a !== '--light');
const json = async (u, o) => { const r = await fetch(u, o); if (!r.ok) { throw new Error(u + ' ' + r.status); } return r.json(); };
const B = N.book(f => json(PACK + f)), flat = N.flat;

function which(rows, name, prov) {   // the very same name; with a province, only the one that is there
  const same = rows.filter(p => [p.name, p.main, ...(p.alt || [])].some(n => n && n.split('/').some(x => flat(x) === flat(name))) || (p.keys || []).includes(flat(name)));
  const l = prov ? same.filter(p => flat(p.prov).includes(flat(prov))) : same, towns = l.filter(p => !p.of);
  return towns.length === 1 ? towns : l;
}

async function one(text) {
  const [name, prov] = text.split(',').map(s => s.trim()), rows = await B.find(name, { cc: 'es' }), l = which(rows, name, prov);
  if (!l.length && rows.length) { return `${text}: not written like that; ask again with the right one of these: ${rows.filter(p => !prov || flat(p.prov).includes(flat(prov))).slice(0, 5).map(p => p.name + ', ' + p.prov).join(' · ')}`; }   // a wrong letter is not guessed: we choose
  if (l.length !== 1) { return `${text}: ${l.length ? 'several, say which: ' + l.map(p => p.name + ', ' + p.prov).join(' · ') : 'not found, look at how it is written'}`; }
  if (!prov && l[0].of && flat(l[0].ofName) !== flat(name)) {   // one small place with that name: it may be a quarter of a city that we do not have (Triana is in La Palma for us, in Seville for whoever writes it)
    return `${text}: only a small place has that name: ${l[0].name}, in ${l[0].ofName} (${l[0].prov}). If it is that one, ask again with \"${text}, ${l[0].prov.split('/')[0]}\"; if not, ask the person for the town`;
  }
  if (!l[0].of && !(l[0].keys || []).includes(flat(name))) {   // a part of a council, not its name
    return `${text}: only a part of ${l[0].name} (${l[0].prov}) has that name; it may be another place. If it is that one, ask again with "${l[0].name.split('/')[0]}, ${l[0].prov.split('/')[0]}"; if not, ask the person for the town`;
  }
  const t = l[0], town = [t.name, t.main, ...(t.alt || [])].flatMap(n => (n || '').split('/')).find(n => n && flat(n) === flat(name)) || t.name.split('/')[0], was = await json(`${API}/${t.id}`), head = `${t.name} (${t.prov}) ${was.n} of ${was.of} lit`;
  if (!light) { return head; }
  const P = await window.NightPlan.load(t.id), lit = window.NightPlan.bits(was.bits, P.n), free = P.near([...P.can].indexOf(1), 400).filter(i => P.can[i] && !lit[i]);
  if (!free.length) { return head + ': every house near the middle is lit, choose one by hand'; }
  const h = free[Math.floor(Math.random() * Math.min(free.length, 60))];
  const now = await json(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ place: t.id, houses: [h], via: 'web' }) });
  const link = `cesio.es/enciende/${t.slug}`, es = n => n.toLocaleString('es-ES', { useGrouping: n > 9999 ? true : 'always' }), of = es(now.of), left = es(now.of - now.n);   // never twice the same sentence: TikTok hides answers that look alike (29 December 2026)
  const say = was.n === 0 ? [
    now.of < 150 && `${town} tiene ${of} casas en el plano y ya hay una con luz. Entre unos cuantos vecinos lo encendéis entero: ${link}`,
    `${town} ya tiene una luz. Quedan ${left} casas en su plano: ¿cuál es la tuya? ${link}`,
    `He encendido la primera de ${town}. Las otras ${left} son para vosotros, en ${link}`,
    `Una casa con luz en ${town}, de ${of}. La tuya la enciendes tú en ${link}`,
    `${town} ya no está a oscuras. Entra en ${link} y enciende la casa de tu familia.`,
  ].filter(Boolean) : [
    `Otra luz en ${town}: ya son ${es(now.n)} casas de ${of}. La tuya, en ${link}`,
    `${town} no estaba a oscuras: con esta ya tiene ${es(now.n)} casas encendidas. ¿Está la tuya? ${link}`,
  ];
  return `${head} -> ${now.n}\n   ${now.of < 150 && was.n === 0 ? say[0] : say[Math.floor(Math.random() * say.length)]}`;
}

for (const a of asked) { try { console.log(await one(a)); } catch (e) { console.log(a + ': ' + e.message); } }
