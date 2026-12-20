import { RICETTE } from '../alba/Cimeli.js';
export const EVOLUTIONS = [
  [
    'meteor',
    'jump',
    'shock',
    'Meteorite del Mugello',
    'shock',
    'L’onda di atterraggio raddoppia i danni e raggiunge 7 m.',
  ],
  ['train', 'speed', 'dash', 'Frecciarossa', 'bolt', 'Due scatti consecutivi per ricarica.'],
  ['vampire', 'leech', 'regen', 'Vampiro di Luco', 'drop', 'Raddoppia rigenerazione e salute rubata.'],
  [
    'refuse',
    'life',
    'second',
    'Non muoio neanche oggi',
    'life',
    'Una vita bonus. Ogni resurrezione respinge l’orda.',
  ],
  ['brain', 'magnet', 'scholar', 'Cervellone', 'book', 'Raggio di raccolta × 1,6 ed esperienza × 1,25.'],
  ['boar', 'hp', 'iron', 'Cinghiale Corazzato', 'shield', 'Danno ricevuto ridotto di un ulteriore 25%.'],
  ['tax', 'luck', 'money', 'Evasore totale', 'coin', 'Gli Stefanini ricevuti raddoppiano.'],
  ['bird', 'double', 'feather', 'Ali di colomba', 'wings', 'Tieni premuto salto per planare per 1,8 s.'],
  [
    'fury',
    'rage',
    'adrenaline',
    'Bestemmia Suprema',
    'flame',
    'Ogni eliminazione aumenta i danni del 50% per 3 s.',
  ],
  [
    'phantom',
    'ghost',
    'dash',
    'Il Fantasma di Luco',
    'ghost',
    'Dopo ogni scatto sei invisibile per 2,5 s.',
  ],
  [
    'temporale',
    'zeus',
    'gelo',
    'Grandine di Vicchio',
    'zeus',
    'I fulmini congelano per 2 s e infliggono il 50% di danni in più.',
  ],
  [
    'crosta',
    'lava',
    'gorgonzola',
    'Fonduta del Mugello',
    'gorgonzola',
    'Il fuoco dura 5 s e l’aura raggiunge 2 m più lontano.',
  ],
  [
    'rapace',
    'canguro',
    'piccione',
    'Aviazione rurale',
    'piccione',
    'Un salto in aria aggiuntivo e 2 s di planata.',
  ],
  [
    'zanna',
    'furia',
    'colesterolo',
    'Carro del fieno',
    'furia',
    'Danni subiti −15% durante lo sprint, velocità +12%.',
  ],
  [
    'dazio',
    'valeri',
    'commerciale',
    'Conto aperto',
    'commerciale',
    'La prima rotazione di ogni mano è gratis.',
  ],
  ['festa', 'sagre', 'capobranco', 'Tavolata', 'sagre', 'Ogni alleato reclutato cura il gruppo di 45 PV.'],
  [
    'risonanza',
    'campo',
    'tornado',
    'Tromba di paese',
    'tornado',
    'Il vortice attira i cristalli da 38 m. Danni del vortice raddoppiati.',
  ],
  [
    'bersaglio',
    'rimpallo',
    'domino',
    'Biliardo da Jimmy',
    'rimpallo',
    'Danni dei rimbalzi al 90% e raggio del domino +2 m.',
  ],
  [
    'brindisi',
    'vampiro',
    'digestione',
    'Negroni di mezzanotte',
    'vampiro',
    'Recuperi 4 PV/s in più durante una serie di almeno tre.',
  ],
  [
    'campanile',
    'parete',
    'molla',
    'Campanile umano',
    'parete',
    'Lo scatto si ricarica quando rimbalzi contro un muro.',
  ],
].map(([id, left, right, name, icon, description]) => ({ id, left, right, name, icon, description }));
export const COMBINAZIONI = [...EVOLUTIONS, ...RICETTE];
export class SynergyManager {
  constructor() {
    this.active = Object.create(null);
  }
  discover(levels, cimeli) {
    const posseduto = (k) => levels[k] || cimeli?.[k];
    const opened = [];
    for (const pair of COMBINAZIONI) {
      const { id, left, right } = pair;
      if (!this.active[id] && posseduto(left) && posseduto(right)) {
        this.active[id] = true;
        opened.push(pair);
      }
    }
    return opened;
  }
}
