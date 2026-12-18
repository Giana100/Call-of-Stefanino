import { faseSalute } from '../moto/Morsi.js';

// Ritmo dei talloni, risonanza del costume e ultima nota. Le posizioni
// vengono dai piedi sulla superficie attuale, anche dopo l'ingresso.
export const caratteri = {
  specchio: {
    passi: [0.47, 0.71, 1.39, 1.63, 2.62, 2.86],
    tono: 0.86,
    veste: 'glass',
    addio: 'break',
    colore: 0xaad8f4,
  },
  campanaro: { passi: [0.64, 1.62, 2.6], tono: 0.54, veste: 'bell', addio: 'bell', colore: 0xd79542 },
  merenda: {
    passi: [0.43, 1.16, 1.54, 2.28, 2.66],
    tono: 0.49,
    veste: 'plate',
    addio: 'crock',
    colore: 0xeb9643,
  },
  edicola: {
    passi: [0.46, 0.84, 1.21, 2.14, 2.52, 2.89],
    tono: 1.02,
    veste: 'paper',
    addio: 'rip',
    colore: 0xf0e4c9,
  },
  nebbia: { passi: [0.79, 1.23, 2.83], tono: 0.61, veste: 'stalk', addio: 'gasp', colore: 0x91c9c4 },
};

export function passoBoss(audio, a, position, i) {
  const b = caratteri[a.id];
  if (!b) return;
  const pari = i % 2 === 0;
  audio.presa?.(b.veste, {
    position,
    intensity: pari ? 0.46 : 0.32,
    rate: b.tono * (pari ? 1.1 : 0.93),
    reference: 8.4,
    delay: pari ? 0.039 : 0.109,
    priority: 4,
  });
}

// Ne risponde solo la simulazione proprietaria del corpo. I cambi di
// cadenza accelerano l'attesa, mai il preavviso di un colpo o un contatto.
export function andatura(a, d) {
  const f = faseSalute(a) * 0.25;
  if (!f || a.assalto || a.cast || a.stun || a.echo) return 1;
  switch (a.id) {
    case 'specchio':
      return 1 + f * (a.ghost > 0 ? 0.44 : a.sees && d < 4 ? -0.19 : 0.13);
    case 'campanaro':
      return 1 + f * (a.activeSkill > 0 ? 0.47 : -0.08);
    case 'merenda':
      return 1 + f * (d > 3.1 && d < 9 && a.sees ? 0.52 : -0.14);
    case 'edicola':
      return 1 + f * (a.special < 2.6 ? -0.37 : 0.26);
    case 'nebbia':
      return 1 + f * (a.ghost > 0 ? 0.57 : -0.14);
    default:
      return 1;
  }
}

export function richiamo(a) {
  const f = faseSalute(a) * 0.25;
  if (!f || a.special < 2.2 || a.echo) return 1;
  switch (a.id) {
    case 'specchio':
      return 1 + f * (a.sees ? 0.12 : 0.86);
    case 'campanaro':
      return 1 + f * 0.51;
    case 'merenda':
      return 1 + f * (a.playerDistance > 7 ? 0.72 : 0);
    case 'edicola':
      return 1 + f * (a.activeSkill > 0 ? 0.21 : 0.93);
    case 'nebbia':
      return 1 + f * (a.ghost > 0 ? 0 : 0.75);
    default:
      return 1;
  }
}
