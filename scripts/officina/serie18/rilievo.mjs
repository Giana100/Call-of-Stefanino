// Individua la funzione sorgente a cui corrispondono le isole segnalate da ripiegamenti.py.
import { readFileSync, writeFileSync } from 'node:fs';
import { LISTINO } from '../../../src/dispensa/Ricette.js';
import { prepara } from '../../../src/dispensa/Stampi.js';
import { Impasto } from '../../../src/dispensa/Impasto.js';
const [base, nome, uscita] = process.argv.slice(2);
let q,
  elenco = [],
  metodo = [];
for (const m of ['corda', 'giro', 'scatola', 'oliva', 'arco', 'cilindro', 'anello', 'locale']) {
  const f = Impasto.prototype[m];
  Impasto.prototype[m] = function (...args) {
    const b = this.parts[this.part];
    const n = b.p.length / 3;
    metodo.push(m);
    const r = f.apply(this, args);
    if (n < b.p.length / 3)
      for (const e of q || [])
        if (e.gruppo === this.part && e.primo >= n && e.primo < b.p.length / 3 && !e.traccia) {
          e.traccia = [...metodo];
          e.sorgente = Error()
            .stack.split('\n')
            .filter((x) => x.includes('src/dispensa/'))
            .map((x) => x.split('src/dispensa/')[1].split(')')[0]);
          e.inizio = n;
          e.fine = b.p.length / 3;
          e.args = args;
        }
    metodo.pop();
    return r;
  };
}
for (const l of [0, 3, 1, 4, 5, 2, 6]) {
  const a = JSON.parse(readFileSync(base + '/' + nome + l + '.json'));
  for (const s of a)
    if (s.segnali.length) {
      q = s.segnali;
      prepara(
        LISTINO.find((w) => w.number === s.numero),
        l,
      );
      elenco.push(...q.map((e) => ({ ...e, numero: s.numero, profilo: l })));
    }
}
writeFileSync(uscita, JSON.stringify(elenco));
