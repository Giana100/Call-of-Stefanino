// Le chiavi dei cimeli sono separate dai gradi delle carte. Le copie si sommano fino al limite.
export const CIMELI = [
  ['tessera', 'Tessera del Valeri', 2, 1, 'valeri', 'Sconto del 15% nelle tre botteghe'],
  ['ramerino', 'Pan di ramerino', 0, 4, 'bread', '+1,2 PV/s'],
  ['gpu', 'Scheda video di cioccolato', 3, 3, 'chip', 'Abilità e scatto +20% di velocità'],
  [
    'idromiele',
    'Bottiglia di idromiele',
    1,
    5,
    'boccia',
    'Cura 55 PV e aggiunge 15 PV alle cure del miele',
  ],
  ['panda', 'Chiavi della Panda', 1, 3, 'keys', 'Velocità di movimento +9%'],
  [
    'santino',
    'Santino di Luco',
    4,
    3,
    'candela',
    '24% di sopravvivere a un colpo fatale con 1 PV e 3 s di grazia',
  ],
  ['scontrino', 'Scontrino infinito', 1, 5, 'fattura', 'Stefanini +15%'],
  ['coop', 'Sacchetto della Coop', 1, 4, 'borsa', 'Capacità delle riserve +35%'],
  ['caffe', 'Caffè corretto', 0, 6, 'colazione', 'Velocità +35% per altri 45 s'],
  ['pecorino', 'Pecorino stagionato', 2, 6, 'gorgonzola', 'Aggiunge 75 punti di armatura'],
  ['ricevuta', 'Ricevuta del commercialista', 2, 6, 'commerciale', 'Una rotazione gratuita delle carte'],
  ['ombrello', 'Ombrello rotto', 0, 3, 'ombrello', 'Danno da caduta −30%'],
  ['ciondolo', 'Mezzaluna di Badia', 4, 2, 'luna', 'Danni +18% nelle ore dopo il blackout'],
  [
    'barattolo',
    'Madre del formaggio',
    5,
    1,
    'gorgonzola',
    'Ottieni due gradi di Gorgonzola tossico. Aura sempre più ampia di 1 m',
  ],
].map(([id, name, rarity, max, icon, description]) => ({ id, name, rarity, max, icon, description }));
export const OGGETTI = Object.fromEntries(CIMELI.map((v) => [v.id, v]));
export const RICETTE = [
  [
    'spuntino',
    'ramerino',
    'idromiele',
    'Merenda del bosco',
    'bread',
    'Guarisci di 8 PV per cristallo raccolto.',
  ],
  [
    'convenienza',
    'tessera',
    'scontrino',
    'Raccolta punti',
    'fattura',
    'Ogni acquisto restituisce il 20% in EXP.',
  ],
  [
    'garagista',
    'panda',
    'dash',
    'Rally della Futa',
    'keys',
    'Il tuo scatto si ricarica il 35% più in fretta.',
  ],
  ['galleria', 'gpu', 'zeus', 'Corto circuito', 'chip', 'Tre ulteriori bersagli per ogni fulmine.'],
  ['forma', 'pecorino', 'gorgonzola', 'Caseificio mobile', 'gorgonzola', 'Danni dell’aura raddoppiati.'],
  ['brezza', 'ombrello', 'piccione', 'Scirocco', 'ombrello', 'Altri 2 s di planata.'],
  ['ufficio', 'ricevuta', 'commerciale', 'Fattura doppia', 'commerciale', 'Incassi +25%.'],
  ['dogana', 'coop', 'caffe', 'Sosta al bar', 'borsa', 'Mentre dura il caffè, cadenza +40%.'],
].map(([id, left, right, name, icon, description]) => ({ id, left, right, name, icon, description }));
export function ottieni(r, id) {
  const v = OGGETTI[id];
  if (!v || r.ended || !r.night) return false;
  const n = r.cimeli[id] || 0;
  if (n >= v.max) return false;
  r.cimeli[id] = n + 1;
  switch (id) {
    case 'idromiele':
      r.heal(55 + 15 * n);
      break;
    case 'pecorino':
      r.corazza += 75;
      break;
    case 'ricevuta':
      r.freeRolls++;
      break;
    case 'caffe':
      r.timers.caffe = (r.timers.caffe || 0) + 45;
      break;
    case 'barattolo':
      r.upgrade('gorgonzola');
      r.upgrade('gorgonzola');
      break;
  }
  r.evolvi();
  r.emit('cimelio', { id, rank: n + 1 });
  return true;
}
export const SEGNI_TESORI = {
  chip: 'M10 10H38V38H10ZM18 18H30V30H18ZM16 4V10M24 4V10M32 4V10M16 38V44M24 38V44M32 38V44M4 16H10M4 24H10M4 32H10M38 16H44M38 24H44M38 32H44',
  boccia: 'M19 4H29V13Q36 20 36 25V43H12V25Q12 20 19 13ZM12 24H36M12 37H36M24 28V33M20 30H28',
  keys: 'M28 6A12 12 0 1 1 23 28L18 33H13V38H9V43H3V35L17 21Q14 12 28 6ZM32 11a4 4 0 1 0 .1 0',
  fattura:
    'M11 5L15 8 20 5 25 8 30 5 35 8 39 5V43L34 40 28 43 23 40 17 43 11 40ZM17 15H31M17 22H31M17 29H21M26 29H31M17 34H31',
  borsa: 'M7 16H41L44 42H4ZM16 19V12a8 8 0 0 1 16 0V19M16 25L24 34 33 24',
  ombrello:
    'M4 24Q6 8 24 8 40 8 44 24L35 21 29 24 24 21 19 24 12 21ZM24 4V14L20 18 25 21V37Q25 45 17 41L16 36M31 7L27 13 32 16',
};
