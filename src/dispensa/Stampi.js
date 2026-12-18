import { pizza, schiaccio, cantucci, filone } from './Forneria.js';
import { uvetta, vinsanto } from './Vendemmia.js';
import { serie } from './Serie.js';
import { mortadella } from './Salumeria.js';
import { arricchisci } from './Sagra.js';
import { decora } from './Montaggio.js';
import { storiche } from './Storiche.js';
import { Impasto } from './Impasto.js';
import { leggere, automatiche } from './Merenda.js';
import { assalto, dispensaGrande } from './Primi.js';
import { rosate, precisione } from './Tagliere.js';
import { pesanti } from './Pentole.js';
import { speciali } from './Speciali.js';
import { lanciabili } from './Volo.js';
import { utensili } from './Utensili.js';
import { leggende } from './Reliquie.js';
import { bestiario } from './Bestiario.js';
import { messaggi } from './Messaggi.js';
import { azzardo } from './Azzardo.js';
import { cantiere } from './Cantiere.js';
import { tavolata } from './Tavolata.js';
import { arredi } from './Arredi.js';
import { servizi } from './Servizi.js';
import { archivio } from './Archivio.js';
import { podere } from './Podere.js';
const stampi = {
  ...podere,
  ...archivio,
  ...servizi,
  ...arredi,
  ...tavolata,
  ...cantiere,
  ...azzardo,
  ...messaggi,
  ...bestiario,
  ...storiche,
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
const nuovi = { mortadella, uvetta, vinsanto, pizza, schiaccio, cantucci, filone };
export function prepara(w, lod = 0, inserisci = true,grezzo=false) {
  const g = new Impasto(w, lod);
  g.grezzo=grezzo;
  if (nuovi[w.key]) {
    nuovi[w.key](g);
    return g.finisci();
  }
  const fn = stampi[w.key];
  if (!fn) throw Error('Stampo assente per ' + w.key);
  fn(g);
  arricchisci(g);
  if (inserisci) decora(g);
  serie[w.key]?.(g);
  return g.finisci();
}
