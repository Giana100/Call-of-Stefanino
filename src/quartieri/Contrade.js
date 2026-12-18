import { botteghe } from './Mestieri.js';
import { campagna } from './Campagna.js';
import { farnocchia } from './Farnocchia.js';
import { poste } from './Piave.js';
import { sanPietro } from './SanPietro.js';
import { Cantiere } from './Cantiere.js';
import { quattro } from './Quattro.js';

export function contrade(model, bins, rows, alt, roofs, info) {
  const sito = new Cantiere(alt, roofs);
  quattro(sito);
  botteghe(sito);
  campagna(sito);
  farnocchia(sito);
  poste(sito);
  sanPietro(sito);
  return sito.chiudi(model, bins, rows, info);
}
