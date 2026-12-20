import { BOSCAIOLI } from './Nomi.js';
import { dist } from './Posti.js';
const numero = new Map(BOSCAIOLI.map((b, i) => [b.id, i]));
const movimenti = [
  'attesa',
  'passo',
  'corsa',
  'sorso',
  'seduto',
  'guardia',
  'paura',
  'aiuto',
  'salto',
  'scala',
  'saluto',
  'congedo',
  'colpo',
  'dono',
  'caduta',
  'ritratto',
  'morso',
  'fiuto',
  'fuga',
  'auto',
  'risata',
];
const stati = ['libero', 'attivo', 'via', 'ko'];
const req = ['libero', 'cibo', 'idromiele', 'aiuto', 'salva', 'missione', 'quiz'];
const { round, max } = Math;
const pos = (o) => [
  round(o.x * 100),
  round(o.z * 100),
  round(o.y * 100),
  o.layer,
  round(o.yaw * 100),
  movimenti.indexOf(o.moto),
];
const sposta = ([x, z, y, layer, yaw, m]) => ({
  x: x / 100,
  y: y / 100,
  z: z / 100,
  layer,
  yaw: yaw / 100,
  moto: movimenti[m] || 'attesa',
});
// Ripeti la base solo all'ingresso o dopo una perdita. Chi non ha ancora
// esplorato una zona non ha bisogno dei dati degli incontri lontani.
export function pacco(co, a, vista, last, full, n) {
  if (!full && n % 4 !== 0) return;
  const attuali = [],
    cambi = [];
  for (const o of co.lista) {
    if (o.stato === 'libero' && dist(o, vista) > 58) continue;
    const chiave = 'amico' + o.serial;
    const pub = o.visti.has(a.id);
    attuali.push(o.serial);
    const fra = (k) => max(0, round(((o[k] || 0) - co.t) * 10));
    const r = [
      o.serial,
      numero.get(o.id),
      ...pos(o),
      stati.indexOf(o.stato),
      o.owner,
      o.hp,
      round(o.resto * 10),
      o.totale,
      round(o.carica * 10),
      req.indexOf(o.requisito),
      o.esito,
      o.incarico,
      movimenti.indexOf(o.azione),
      round(o.tempo * 100),
      round(o.fase * 100),
      o.uso,
      o.frasi,
      pub ? 1 : 0,
      o.variante,
      o.uccisi,
      o.rianimati,
      round(o.tempoSquadra * 10),
      fra('sotto'),
      fra('sciame'),
      fra('copie'),
      fra('parla'),
      fra('scade'),
      o.rianima ? 1 : 0,
      o.bloccato > 0.68 ? 1 : 0,
      o.cane ? [...pos(o.cane), +(o.cane.morso > co.t)] : 0,
      o.tipo === 'seduto' ? 1 : 0,
      o.posto,
    ];
    const s = JSON.stringify(r);
    if (full || last.get(chiave) !== s) {
      cambi.push(r);
      last.set(chiave, s);
    }
  }
  const rimossi = (last.get('amici') || []).filter((q) => !attuali.includes(q));
  for (const k of rimossi) last.delete('amico' + k);
  last.set('amici', attuali);
  return cambi.length || rimossi.length || full ? [cambi, rimossi] : undefined;
}
export function applica(co, m, id) {
  co.t = m.time;
  if (m.full) co.lista = [];
  if (!m.bosco) return;
  const [news, lost] = m.bosco;
  if (lost.length) co.lista = co.lista.filter((o) => !lost.includes(o.serial));
  for (const info of news) {
    const [
      serial,
      i,
      x,
      z,
      y,
      l,
      yaw,
      mov,
      k,
      owner,
      hp,
      resto,
      totale,
      carica,
      cond,
      esito,
      incarico,
      atto,
      tempo,
      fase,
      uso,
      frasi,
      visto,
      variante,
      uccisi,
      rianimati,
      squadra,
      sotto,
      sciame,
      copie,
      parla,
      scade,
      rianima,
      bloccato,
      cane,
      sgabello,
      posto,
    ] = info;
    let o = co.lista.find((o) => o.serial === serial);
    if (!o) {
      o = { serial, visti: new Set() };
      co.lista.push(o);
    }
    const v = BOSCAIOLI[i];
    const fine = (t) => (t > 0 ? m.time + t / 10 : 0);
    if (visto) o.visti.add(id);
    Object.assign(o, sposta([x, z, y, l, yaw, mov]), {
      id: v.id,
      max: 100 + v.grado * 28,
      stato: stati[k],
      owner,
      hp,
      resto: resto / 10,
      totale,
      carica: carica / 10,
      requisito: req[cond],
      esito,
      incarico,
      azione: movimenti[atto] || '',
      tempo: tempo / 100,
      fase: fase / 100,
      uso,
      frasi,
      variante,
      uccisi,
      rianimati,
      tempoSquadra: squadra / 10,
      sotto: fine(sotto),
      sciame: fine(sciame),
      copie: fine(copie),
      parla: fine(parla),
      scade: fine(scade),
      rianima,
      bloccato,
      cane: cane ? { ...sposta(cane), morso: fine(cane[6] * 4), id: 'cassano' } : null,
      tipo: sgabello ? 'seduto' : movimenti[mov],
      posto,
    });
  }
}
