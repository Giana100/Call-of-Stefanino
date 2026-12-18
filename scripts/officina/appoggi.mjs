// Raccoglie le correzioni misurate da riscontro.py con RIAPPOGGIA=1.
// L'input deve essere uno stampo senza gli appoggi (STAMPO_GREZZO=1).
import { readFileSync, writeFileSync } from 'node:fs';
const ret = {};
for (const livello of [1, 2, 4, 5, 6]) {
  const dati = JSON.parse(readFileSync(process.argv[2] + livello + 'BVH.json', 'utf8'));
  for (const w of dati) if (w.appoggi.length) ret[w.id * 8 + livello] = w.appoggi;
}
writeFileSync('assets/appoggi.json', JSON.stringify(ret));
console.log(Object.keys(ret).length, 'profili', Object.values(ret).flat().length, 'appoggi');
