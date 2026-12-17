import { tracce, indice, provenienza } from './Archivio.js';
import { repertorio } from './Repertorio.js';
import { gesti } from './Locomozione.js';
import { passaggi } from './Passaggi.js';
import { INFECTED } from '../sistemi/ZombieAIController.js';
import { orda, avversari, maschere } from './Morsi.js';
import { espressioni } from './Volto.js';

const fonti = tracce.map((q) => ({
  id: 'clip.' + q.id,
  classe: 'Sorgenti · ' + q.source,
  name: q.id.slice(q.id.indexOf('_') + 1).replaceAll('_', ' '),
  persona: 'Tutti',
  base: q.id,
  seconds: q.duration,
  loop: q.loop,
  clip: true,
}));
export const attori = [
  { id: 'operatore', name: 'Stefanino', dress: (p) => p },
  ...INFECTED.map(({ id, name }) => ({ id, name: 'Orda · ' + name, creature: true })),
  ...maschere.map(([id, name]) => ({ id, name, creature: true, boss: true })),
];
export const famiglie = [gesti, passaggi, repertorio, espressioni, orda, avversari];
export const azioni = famiglie.flat();
export const voci = [...azioni, ...fonti];
export const perId = new Map(voci.map((a) => [a.id, a]));
export function credits(g) {
  const source = indice[g.base]?.source;
  return [
    source ? provenienza[source] : g.credit || 'Luco · procedurale',
    g.base,
    g.clip ? 'retargeting' : g.base ? 'adattamento e IK' : '',
  ]
    .filter(Boolean)
    .join('   /   ');
}
export function inventario() {
  return azioni.map((g) => ({
    id: g.id,
    categoria: g.classe,
    personaggio: g.persona,
    nome: g.name,
    durata: g.seconds,
    ciclo: !!g.loop,
    base: g.base || '',
    origine: credits(g),
    metodo: g.tech || 'strati, correzione della posa e IK',
  }));
}
