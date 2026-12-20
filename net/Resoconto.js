import { bilancio } from '../src/alba/Bilancio.js';
const { floor, round } = Math;
const premi = [
  ['MVP del Mugello', 'Punteggio complessivo', (q) => q.score],
  ['Croce Rossa di Luco', 'Rianimazioni', (q) => q.revives],
  ['Peso morto', 'Cadute', (q) => q.downs],
  ['Commercialista', 'Stefanini guadagnati', (q) => q.earned],
  ['Gastone', 'Oggetti leggendari', (q) => q.legend],
  ['Forrest Gump', 'Metri percorsi', (q) => q.meters],
  ['Il cliente del Valeri', 'Acquisti', (q) => q.shops],
  ['Disoccupato', 'Secondi in emote', (q) => q.emotes],
  ['Miracolato', 'Secondi sotto il 25% di salute', (q) => q.critical],
  [
    'Problema della squadra',
    'Cadute per contributo',
    (q) => q.downs / (1 + q.kills + q.revives * 3 + q.assists),
  ],
];
export function dati(a, fine = false) {
  const r = a.c.run,
    s = a.stats;
  return {
    id: a.id,
    name: a.p.profile.name,
    slot: a.slot,
    ...s,
    rendiconto: fine === true ? bilancio(a.c, a.sim.elapsed, s.kills, s.bosses) : undefined,
    meters: floor(s.meters),
    emotes: floor(s.emotes),
    critical: floor(s.critical),
    level: r.level,
    combo: r.bestCombo,
    earned: r.economy.earned,
    balance: r.economy.balance,
    build: Object.entries(r.lv).filter(([, n]) => n > 0),
    score:
      s.kills * 10 +
      s.assists * 5 +
      s.revives * 75 +
      s.bosses * 130 +
      floor(r.economy.earned / 12) -
      s.downs * 10,
  };
}
export function classifica(sim) {
  const rows = [...sim.retired, ...sim.people.map((a) => dati(a, true))].sort(
    (a, b) => b.score - a.score || b.revives - a.revives || a.id - b.id,
  );
  const awards = [];
  for (const [name, metric, calc] of premi) {
    const top = rows.reduce((a, b) => (calc(b) > calc(a) ? b : a));
    if (name !== 'MVP del Mugello' && calc(top) <= 0) continue;
    awards.push({
      id: top.id,
      ids: rows.filter((q) => calc(q) === calc(top)).map((q) => q.id),
      name,
      metric,
      value: round(calc(top) * 100) / 100,
    });
  }
  return { rows, awards };
}
