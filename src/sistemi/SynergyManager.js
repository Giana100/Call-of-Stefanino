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
  [
    'bird',
    'double',
    'feather',
    'Piccione del Mugello',
    'wings',
    'Tieni premuto salto per planare per 1,8 s.',
  ],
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
].map(([id, left, right, name, icon, description]) => ({ id, left, right, name, icon, description }));
export class SynergyManager {
  constructor() {
    this.active = Object.create(null);
  }
  discover(levels) {
    const opened = [];
    for (const pair of EVOLUTIONS) {
      const { id, left, right } = pair;
      if (!this.active[id] && levels[left] && levels[right]) {
        this.active[id] = true;
        opened.push(pair);
      }
    }
    return opened;
  }
}
