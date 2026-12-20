import { DONI } from '../alba/Doni.js';
import { RUN, RARITIES, weighted } from './bilanciamento.js';
// La descrizione è una funzione del rango, usata sia in fase di scelta sia nel diario.
const pct = (n) => String(+n.toFixed(2)).replace('.', ',') + '%';
const sec = (n) => String(+n.toFixed(2)).replace('.', ',') + ' s';
export const POWER_UPS = [
  ['jump', 'Super Jump', 10, 0, 'jump', (n) => 'Altezza del salto +' + pct(20 * n)],
  ['double', 'Double Jump', 3, 2, 'wings', (n) => 'Salti aggiuntivi in aria ' + n],
  ['speed', 'Speed Demon', 10, 0, 'bolt', (n) => 'Velocità di movimento +' + pct(8 * n)],
  ['life', 'Extra Life', 3, 4, 'life', (n) => 'Resurrezioni ottenute ' + n],
  ['leech', 'Life Steal', 10, 2, 'drop', (n) => 'Recuperi il ' + pct(2 * n) + ' dei danni inflitti'],
  ['hp', 'Juggernaut', 15, 0, 'heart', (n) => 'Salute massima +' + 20 * n + ' PV'],
  [
    'regen',
    'Regeneration',
    10,
    1,
    'pulse',
    (n) => 'Recuperi ' + (n * 0.6).toFixed(1).replace('.', ',') + ' PV ogni secondo',
  ],
  ['stamina', 'Maratoneta', 10, 0, 'boot', (n) => 'Autonomia di corsa +' + pct(20 * n)],
  [
    'magnet',
    'Magnet',
    10,
    1,
    'magnet',
    (n) => 'Raggio di raccolta EXP +' + (1.5 * n).toLocaleString('it-IT') + ' m',
  ],
  [
    'luck',
    'Lucky Bastard',
    10,
    2,
    'clover',
    (n) => 'Peso di bottini e carte rare o migliori +' + pct(15 * n),
  ],
  ['scholar', 'Scholar', 10, 1, 'book', (n) => 'Esperienza +' + pct(10 * n)],
  ['armor', 'Armatura', 10, 0, 'shield', (n) => 'Danni subiti −' + pct(4 * n)],
  ['dodge', 'Dodge', 10, 2, 'wind', (n) => 'Schivata automatica ' + pct(3 * n)],
  ['rage', 'Berserker', 5, 2, 'flame', (n) => 'Sotto il 35% di salute, danni +' + pct(15 * n)],
  ['second', 'Second Wind', 5, 2, 'pulse', (n) => 'Sotto il 25% recuperi ' + 8 * n + ' PV ogni 20 s'],
  ['feather', 'Feather Fall', 5, 1, 'wings', (n) => 'Danni da caduta −' + pct(20 * n)],
  ['momentum', 'Momentum', 5, 1, 'wind', (n) => 'Dopo 3 s di corsa, velocità +' + pct(6 * n)],
  ['ghost', 'Ghost', 5, 2, 'ghost', (n) => 'Dopo ogni colpo subito, sfuggi alla vista per ' + sec(0.9 * n)],
  [
    'shock',
    'Shockwave',
    10,
    2,
    'shock',
    (n) => 'Atterraggio da un salto, impulso di ' + 18 * n + ' danni entro 4 m',
  ],
  ['climb', 'Scalatore', 5, 0, 'ladder', (n) => 'Velocità sulle scale +' + pct(18 * n)],
  ['hop', 'Bunny Hop', 5, 1, 'jump', (n) => 'Se risalti entro 0,36 s, altezza +' + pct(9 * n)],
  ['warp', 'Time Warp', 5, 3, 'clock', (n) => 'A ogni 8ª eliminazione, mondo al 48% per ' + sec(1.1 * n)],
  ['revenge', 'Revenge', 5, 2, 'shock', (n) => 'Quando subisci danni, impulso di ' + 17 * n + ' entro 5 m'],
  ['money', 'Riccone', 10, 0, 'coin', (n) => 'Stefanini +' + pct(12 * n)],
  [
    'iron',
    'Iron Skin',
    5,
    1,
    'shield',
    (n) => 'Dopo un impatto, protezione completa per altri ' + sec(0.2 * n),
  ],
  [
    'dash',
    'Dash',
    5,
    2,
    'bolt',
    (n) => (n ? 'Scatto multidirezionale ogni ' + sec(5.1 - 0.65 * n) : 'Scatto bloccato'),
  ],
  [
    'adrenaline',
    'Adrenalina',
    10,
    1,
    'adrenaline',
    (n) =>
      'Per 3 s, velocità e cadenza +' +
      pct(4 * n) +
      '. Danni +' +
      pct(n * 2) +
      ' ogni 3 vittime in serie, fino a ' +
      pct(n * 8),
  ],
  [
    'immortal',
    'Immortalità precaria',
    3,
    4,
    'life',
    (n) => 'Sotto il 15% di salute, invulnerabile per ' + sec(1.5 * n) + ' ogni 30 s',
  ],
  [
    'doublePay',
    'Fortuna del Mugello',
    5,
    3,
    'clover',
    (n) => 'Doppio compenso in Stefanini ed EXP nel ' + pct(n * 6) + ' dei casi',
  ],
  ...DONI,
  ['hunger', 'Fame chimica', 10, 1, 'bread', (n) => 'Danni alimentari e cure da cibo +' + pct(8 * n)],
];
// A catalogo esaurito restano sempre cinque scelte, senza far ricomparire una carta massimizzata.
const mastery = [
  ['vital', 'Cuore di pietra', 'heart', (n) => 'Salute massima +' + 10 * n + ' PV'],
  ['might', 'Mani pesanti', 'flame', (n) => 'Danni inflitti +' + pct(n * 5)],
  ['fortune', 'Cassa comune', 'coin', (n) => 'Stefanini +' + pct(n * 10)],
  ['range', 'Raggio di Luco', 'magnet', (n) => 'Raccolta EXP +' + n + ' m'],
  ['sustain', 'Fonte del Mugello', 'drop', (n) => 'Recuperi ' + n + ' PV per ogni eliminazione'],
  ['study', 'Storia locale', 'book', (n) => 'Esperienza +' + pct(5 * n)],
].map(([id, name, icon, detail]) => [id, name, Infinity, 4, icon, detail]);
export const COOP = [
  ['medic', 'Medico del Mugello', 4, 1, 'aid', (n) => 'Rialzi i compagni in ' + sec(3 - 0.34 * n)],
  [
    'kin',
    'Fratelli di Schiacciata',
    4,
    0,
    'kin',
    (n) => 'Entro 7 m da un compagno recuperate ' + n + ' PV/s',
  ],
  ['guardian', 'Angelo Custode', 3, 2, 'guardian', (n) => 'Chi rialzi ha ' + sec(2 + n) + ' di protezione'],
  [
    'share',
    'Comunismo',
    4,
    1,
    'share',
    (n) => 'Dividi il ' + pct(n * 7.5) + ' degli incassi fra i compagni',
  ],
  [
    'accountant',
    'Commercialista',
    4,
    2,
    'accountant',
    (n) => 'Prezzi per tutti −' + pct(n * 4.5) + ' (massimo squadra 27%)',
  ],
  [
    'redCross',
    'Croce Rossa di Luco',
    4,
    1,
    'redCross',
    (n) => 'Tempo a terra per tutti +' + sec(n * 3) + ' (massimo 48 s)',
  ],
  [
    'rushAid',
    'Non ti lascio qui',
    4,
    0,
    'rushAid',
    (n) => 'Corri più veloce del ' + pct(11 * n) + ' verso un compagno a terra',
  ],
  [
    'rally',
    'Siamo tutti Stefanino',
    4,
    2,
    'rally',
    (n) => 'Riunitevi entro 12 m per +' + pct(6 * n) + ' danni per 8 s, ogni 24 s',
  ],
  [
    'last',
    'Ultimo rimasto',
    4,
    3,
    'last',
    (n) => 'Ultimo in piedi, danni +' + pct(13 * n) + ' e velocità +' + pct(6 * n),
  ],
  [
    'collective',
    'Benedizione del Valeri',
    4,
    2,
    'collective',
    (n) => 'A ogni cambio di fase e ogni 12 tue eliminazioni curi la squadra di ' + n * 8 + ' PV',
  ],
  [
    'insurance',
    'Assicurazione sulla vita',
    4,
    2,
    'insurance',
    (n) => 'Probabilità di rientrare senza perdere Stefanini ' + pct(20 * n),
  ],
  [
    'spirit',
    'Spirito di squadra',
    5,
    2,
    'spirit',
    (n) => 'EXP condivisa +' + pct(5 * n) + ' (massimo squadra 40%)',
  ],
];
const cards = [...POWER_UPS, ...COOP, ...mastery].map(([id, name, max, rarity, icon, detail]) => ({
  id,
  name,
  max,
  rarity,
  icon,
  detail,
}));
export const CARDS = Object.fromEntries(cards.map((c) => [c.id, c]));
export class PowerUpManager {
  constructor(random = Math.random) {
    this.rng = random;
    this.ranks = Object.create(null);
    for (const c of cards) if (!COOP.some((x) => x[0] === c.id)) this.ranks[c.id] = 0;
  }
  team() {
    for (const [id] of COOP) this.ranks[id] ??= 0;
  }
  grant(id) {
    const c = CARDS[id];
    if (!c || !(this.ranks[id] < c.max)) return false;
    this.ranks[id]++;
    return true;
  }
  get luck() {
    return 1 + 0.15 * this.ranks.luck + (this.bonus || 0);
  }
  preview(id) {
    const c = CARDS[id],
      rank = this.ranks[id],
      next = Math.min(c.max, rank + 1);
    return { ...c, rank, next, description: c.detail(next), previous: c.detail(rank) };
  }
  deal(special = false, old = []) {
    const pool = cards.filter((c) => this.ranks[c.id] < c.max && Number.isFinite(c.max));
    if (pool.length < RUN.maxChoices || special) pool.push(...cards.slice(-mastery.length));
    const pick = [],
      seen = new Set(old.map((c) => c.id));
    for (let i = 0; i < RUN.maxChoices; i++) {
      let candidates = pool;
      // La carta boss è una scelta bonus fra cinque. Minimo una leggendaria.
      if (special && i === 0) candidates = pool.filter((c) => c.rarity >= 4);
      const fresh = candidates.filter((c) => !seen.has(c.id));
      if (fresh.length) candidates = fresh;
      // Si estrae prima la rarità. Aggiungere una ricetta non cambia il rapporto fra i sei colori.
      const disponibili = new Set(candidates.map((c) => c.rarity));
      const tier = weighted(
        RARITIES,
        (q) =>
          disponibili.has(q.id)
            ? q.weight * (q.id >= 2 ? this.luck : 1) * (special && q.id >= 3 ? 4 : 1)
            : 0,
        this.rng,
      ).id;
      const card = weighted(
        candidates.filter((c) => c.rarity === tier),
        (c) => {
          const livello = this.ranks[c.id];
          const affinita = this.pair?.(c.id) ? 2.1 : 1;
          return (livello ? 1.64 : 1) * affinita;
        },
        this.rng,
      );
      pick.push(this.preview(card.id));
      pool.splice(pool.indexOf(card), 1);
    }
    return pick;
  }
}
