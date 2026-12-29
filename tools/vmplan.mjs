// night-plan.js and find.js in node, without a browser: for measuring
import fs from 'fs'; import vm from 'vm'; import { fileURLToPath } from 'url'; const S = fileURLToPath(new URL('../site/', import.meta.url));
export function box(hook) {
  const el = () => { const e = { append() { }, prepend() { }, setAttribute() { }, replaceChildren() { }, style: {}, classList: { add() { }, remove() { } } }; return e; }, c = { console, TextDecoder, TextEncoder, Uint8Array, Float32Array, Int32Array, Response, Blob, DecompressionStream, URLSearchParams, AbortController, setTimeout, clearTimeout, performance, history: { back() { } }, document: { body: el(), createElement: el } };
  c.fetch = hook; c.window = c; c.globalThis = c; vm.createContext(c); let s = fs.readFileSync(S + 'night-plan.js', 'utf8'); s = s.replace("} else if (name === 'portal_pto') {", "} else if (name === 'portal_pto') { if (NP.door) { NP.door(L[0], tag); }"); vm.runInContext(s, c); vm.runInContext(fs.readFileSync(S + 'find.js', 'utf8'), c); c.el = el; return c;
}
