// Compensa il margine inferiore al centro di un gesto dimostrativo.
// Il calcio può uscire dal quadro a riposo. Durante l'ispezione si
// presenta invece tutto l'oggetto. millimetri nel riferimento del rig.
import { readFileSync, writeFileSync } from 'node:fs';
const [file, out] = process.argv.slice(2);
const { audit, FOV } = JSON.parse(readFileSync(file));
const t = Math.tan((Math.PI * FOV) / 360);
const smooth = (x, a, b) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const valori = {};
for (const w of audit) {
  const dati = [];
  for (const [i, modi] of [
    ['ricarica', 'aSecco'],
    ['esamina', 'raro'],
  ].entries()) {
    if (dati.length === 0 && i) dati.push(0, 0);
    let bajo = 0,
      extra = -1e4;
    for (const c of w.casi) {
      if (!modi.includes(c.movimento)) continue;
      for (const f of c.f) {
        if (f.length <= 2) continue;
        const x = f[1],
          r = smooth(x, 0.015, i ? 0.222 : 0.201) * (1 - smooth(x, 0.776, 0.995));
        if (x >= 0.214 && x <= 0.773) bajo = Math.max(bajo, f[14] / r);
        if (r > 0.004) extra = Math.max(extra, (f[9] + 0.022 * r * f[2] * t) / r);
      }
    }
    if (bajo < 1) continue;
    // Conservare una dimensione simile al passaggio dalla presa al servizio.
    const dietro = Math.ceil(Math.max((bajo + extra + 6) / (1.85 * t), (bajo - 117) / (0.924 * t), 0));
    const su = Math.max(0, Math.ceil(bajo - dietro * t * 0.924 + 3));
    dati.push(su, dietro);
  }
  if (dati.some((v) => v > 0)) valori[w.key] = dati;
}
writeFileSync(out, JSON.stringify(valori, null, 0));
console.log(Object.keys(valori).length);
