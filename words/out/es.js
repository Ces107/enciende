window.LANG="es";
// The small words of Galician, Catalan and Valencian: «da Coruña», «na Coruña», «d’Alcoi», «al Vendrell», «des de l’1 de gener». For the pages (window.Prep) and for node.
//   Prep.fill('gl', 'As aldeas {de x}', { x: 'A Baña' })      -> 'As aldeas da Baña'
//   Prep.fill('ca', '{casa} {en x}', { casa: '…', x: "L'Escala" })     {x} {de x} {en x} · {d} {del d} {el d} with d = [day, month 1-12] · {de m} «de 14», «d’11» · the rest as it comes
//   'es' works too: {de x} «de León», «de El Barco», as in the Spanish pages today
(function (root) {
  'use strict';
  const MONTHS = { es: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre', gl: 'xaneiro febreiro marzo abril maio xuño xullo agosto setembro outubro novembro decembro', ca: 'gener febrer març abril maig juny juliol agost setembre octubre novembre desembre' }; MONTHS.va = MONTHS.ca;
  const vowel = s => /^h?[aeiouàèéíòóú]/i.test(s) && !/^h?[iu][aeiouàèéíòóú]/i.test(s), cat = l => l === 'ca' || l === 'va';
  const name = (l, x) => cat(l) && x.includes('/') ? x === 'Chilches/Xilxes' ? 'Xilxes' : x.split('/')[0] : x;   // the Valencian half of a double name
  function join(l, x, de) {
    x = name(l, x); let m;
    if (l === 'gl') { if (/^Illas /.test(x)) { return (de ? 'das ' : 'nas ') + x; } m = x.match(/^(As|Os|A|O) (.+)$/); return m ? (de ? 'd' : 'n') + m[1].toLowerCase() + ' ' + m[2] : (de ? 'de ' : 'en ') + x; }
    if (!cat(l)) { return (de ? 'de ' : 'en ') + x; }
    if (x === 'Es Bòrdes') { return (de ? 'd’' : 'a ') + x; }   // Aranese: here «Es» is not the article of the Balearic Islands
    if (/^Illes /.test(x)) { return (de ? 'de les ' : 'a les ') + x; } if (/^(Las |Los )/.test(x)) { return (de ? 'de ' : 'a ') + x; }
    m = x.match(/^((?:Els|El|Les|La|Es|Ses|Sa|Sos)(?= )|[SL]['’]) ?(.+)$/i); if (m) { const a = m[1].toLowerCase().replace("'", '’'), r = m[2].charAt(0).toUpperCase() + m[2].slice(1); if (a === 'el' || a === 'els') { return (de ? 'd' + a : a === 'el' ? 'al' : 'als') + ' ' + r; } if (a === 'es') { return (de ? 'des ' : 'a es ') + r; } return (de ? 'de ' : 'a ') + a + (a.endsWith('’') ? '' : ' ') + r; }
    return de ? vowel(x) ? 'd’' + x : 'de ' + x : 'a ' + x;
  }
  const mid = (l, x) => { x = name(l, x); return cat(l) && x !== 'Es Bòrdes' ? x.replace(/^(?:(?:Els|El|Les|La|Es|Ses|Sa|Sos)(?= )|[SL](?=['’]))/, a => a.toLowerCase()).replace(/^([ls])'/, '$1’') : x; };   // «Coneixes l’Escala?»: the article, small, in the middle of a sentence
  const date = (l, [d, m]) => { const M = (MONTHS[l] || MONTHS.es).split(' ')[m - 1]; return d + (cat(l) && vowel(M) ? ' d’' : ' de ') + M; };
  const since = (l, d) => (cat(l) && (d[0] === 1 || d[0] === 11) ? 'de l’' : 'del ') + date(l, d);
  const fill = (l, s, v) => s.replace(/\{([^}]+)\}/g, (all, k) => k === 'de x' ? join(l, v.x, true) : k === 'en x' ? join(l, v.x, false) : k === 'de m' ? (/^(1|11|11\..*)$/.test(v.m) ? 'd’' : 'de ') + v.m : k === 'x' ? name(l, v.x) : k === 'el x' ? mid(l, v.x) : k === 'd' && Array.isArray(v.d) ? date(l, v.d) : k === 'del d' ? since(l, v.d) : k === 'el d' ? (cat(l) && (v.d[0] === 1 || v.d[0] === 11) ? 'L’' : 'El ') + date(l, v.d) : k in v ? String(v[k]) : all);
  const P = { fill, date, name, de: (l, x) => join(l, x, true), en: (l, x) => join(l, x, false) }; root.Prep = P;
  // t('Las aldeas de {x}', { x: 'A Baña' }): the sentence in the language of the page. Without translation, the Spanish one. t.l = 'es' | 'gl' | 'ca' | 'va'
  root.t = (k, v) => fill(root.t.l, (root.WORDS || {})[k] || k, v || {}); root.t.l = root.LANG || 'es'; if (typeof module !== 'undefined') { module.exports = P; }
})(typeof window === 'undefined' ? globalThis : window);
