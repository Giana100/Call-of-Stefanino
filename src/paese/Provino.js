import { sorteggio } from './Atlante.js';
import { cammino } from './Incontri.js';

// Raggiungibile unicamente dalla build --lab su loopback. Si riproduce il
// sorteggio normale di un seed noto. Nessun comando del provino passa in rete.
export function provino(c) {
  const f = c.incontri;
  const lista = () => f.elenco.map((o) => [o.spec.id, o.spec.posti.length, o.presente, o.indice]);
  const prendi = (id) => f.elenco.find((o) => o.spec.id === id);
  function prepara(id, indice = 0) {
    if (c.coop || !c.run) throw Error('Il provino richiede una partita locale');
    const o = prendi(id);
    if (!o?.spec.posti[indice]) throw Error('Punto inesistente');
    let seme = 0;
    for (; seme < 30000; seme++) {
      const r = sorteggio(seme)[o.idx];
      if (r.presente && r.indice === indice) break;
    }
    if (seme === 30000) throw Error('Posizione non trovata');
    f.avvia(seme);
    f.ora = c.run.time;
    c.paese.avvia();
    c.interactions.delay = 0;
    c.passaggi?.refresh();
    if (id === 'corsa') o.fase = -c.run.time;
    return seme;
  }
  function guarda(x, z, tx, y, tz) {
    const h = c.traversal.ground(x, z) + 1.68;
    c.player.moveTo(x, z, Math.atan2(tx - x, z - tz), Math.atan2(y - h, Math.hypot(tx - x, tz - z)));
    const s = c.player.s;
    s.feet = s.groundY = h - 1.68;
    c.interactions.delay = 0;
  }
  function visita(id, indice = 0, dist, angolo = 0, h, anticipo = 0) {
    const seed = prepara(id, indice),
      o = prendi(id);
    if (id === 'nave') {
      o.partenza = f.ora - 40.5 + anticipo;
      guarda(68.35, -137.95, 0, o.y + 6, -245);
      return seed;
    }
    const defaultDist = {
      custode: 44,
      caprioli: 4.3,
      cinghiali: 4.3,
      pinguino: 3.06,
      gatto: 3.21,
      moto: 3.63,
      corsa: 4.17,
      panca: 3.46,
      dogana: 4.91,
    };
    const defaultH = {
      gatto: 0.34,
      pinguino: 0.46,
      custode: 1.37,
      panca: 0.78,
      moto: 0.67,
      prete: 0.96,
      corsa: 1.11,
      cartolina: 0,
      citazione: 0,
      brochure: 0.14,
    };
    const d = dist ?? defaultDist[id] ?? (o.spec.ricordo || id === 'idromiele' ? 1.33 : 2.35);
    const l = o.yaw + angolo;
    guarda(
      o.x + Math.sin(l) * d,
      o.z + Math.cos(l) * d,
      o.x,
      o.y + (h ?? defaultH[id] ?? o.spec.alto ?? (o.spec.ricordo ? 0.086 : 1.06)),
      o.z,
    );
    return seed;
  }
  const posizione = (id) => {
    const o = prendi(id);
    return cammino(o, c.run.time, c.level.alt, {});
  };
  return { lista, prendi, visita, posizione, prepara, guarda };
}
