import { Impasto } from './Impasto.js';
import { leggere, automatiche } from './Merenda.js';
import { assalto, dispensaGrande } from './Primi.js';
import { rosate, precisione } from './Tagliere.js';
import { pesanti } from './Pentole.js';
import { speciali } from './Speciali.js';
import { lanciabili } from './Volo.js';
import { utensili } from './Utensili.js';
import { leggende } from './Reliquie.js';
const stampi = {
  ...leggende,
  ...utensili,
  ...lanciabili,
  ...speciali,
  ...pesanti,
  ...rosate,
  ...precisione,
  ...assalto,
  ...dispensaGrande,
  ...leggere,
  ...automatiche,
};
export function prepara(w, lod = 0) {
  const g = new Impasto(w, lod);
  const fn = stampi[w.key];
  if (!fn) throw Error('Stampo assente per ' + w.key);
  fn(g);
  return g.finisci();
}
