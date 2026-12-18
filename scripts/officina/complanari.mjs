import { createViewmodel } from '../../src/viewmodel.js';
import { FOOD } from '../../src/sistemi/Dispensa.js';
import { riscontro, componenti } from '../../src/dispensa/Riscontro.js';
import { creaScultura } from '../../src/dispensa/Modello.js';
import { Group } from 'three';
import { writeFileSync } from 'node:fs';
const [out, ...numeri] = process.argv.slice(2);
const lista = [];
for (const w of FOOD.filter((w) => !numeri.length || numeri.includes(String(w.number))).sort(
  (a, b) => a.number - b.number,
)) {
  for (const profilo of (process.env.LIVELLI || 'fps studio').split(' ')) {
    const k = creaScultura(new Group(), w, profilo);
    const esito = riscontro(k);
    const righe = esito.filter((r) => r.piani);
    if (righe.length) console.log(w.number, w.key, profilo, righe.length, righe[0].piani);
    lista.push({ numero: w.number, key: w.key, profilo, contatti: esito.length, complanari: righe });
  }
}
writeFileSync(out, JSON.stringify(lista));
