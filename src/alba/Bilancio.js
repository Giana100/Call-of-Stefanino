const { round, floor } = Math;
function conta(v) {
  const m = new Map();
  for (const o of v) m.set(o.id, (m.get(o.id) || 0) + 1);
  return Array.from(m);
}
// Copia i dati della singola partita prima che end() azzeri i gradi.
// Il riepilogo online si legge dal server anche dopo una riconnessione.
export function bilancio(c, tempo, uccisi, boss) {
  const r = c.run,
    x = r.stat,
    d = c.loadout;
  const attuali = [...d.items, ...d.granate].filter((k) => k != null);
  const raccolte = Array.from(new Set([...attuali, ...(r.armi || [])]));
  return {
    tempo: floor(tempo),
    livello: r.level,
    zombie: uccisi,
    boss,
    serie: r.bestCombo,
    soldi: r.economy.earned,
    ...Object.fromEntries(
      Object.entries(x)
        .filter(([k]) => k !== 'boss')
        .map(([k, v]) => [k, round(v * 10) / 10]),
    ),
    finale: Object.entries(r.lv).filter(([, v]) => v > 0),
    oggettiUsati: conta(r.registro),
    acquisti: conta(r.acquisti || []),
    poteri: conta(r.storia),
    sinergie: Object.keys(r.syn).filter((k) => r.syn[k]),
    strumenti: raccolte.map((id) => [id, d.levels.get(id) || 0, attuali.includes(id) ? 1 : 0]),
    alleati: [...r.volti],
  };
}
export const classifiche = [
  'tempo',
  'livello',
  'zombie',
  'boss',
  'serie',
  'danno',
  'metri',
  'velocita',
  'altezza',
  'oggetti',
  'incontri',
  'reclute',
  'tesori',
  'eventi',
  'premi',
  'soldi',
];
export function personali(dati, online, salva = true, storage) {
  const chiave = 'luco.record.alba.' + (online ? 'gruppo' : 'solo');
  let prima = {};
  try {
    storage ??= globalThis.localStorage;
    prima = JSON.parse(storage.getItem(chiave) || '{}') || {};
  } catch {}
  const record = {},
    nuovi = new Set();
  for (const k of classifiche) {
    const n = Number.isFinite(prima[k]) ? prima[k] : 0;
    const v = dati[k] || 0;
    if (n < v && salva) nuovi.add(k);
    record[k] = salva ? Math.max(n, v) : n;
  }
  if (salva && nuovi.size)
    try {
      storage.setItem(chiave, JSON.stringify(record));
    } catch {}
  return { record, nuovi };
}
