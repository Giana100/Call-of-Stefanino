// Stessi gesti, durate e fasi che alimentano il laboratorio di animazione.
// Le azioni con un vincolo ambientale sono campionate anche senza il mondo.
import { repertorio, campioneArma } from '../moto/Repertorio.js';
const aggiunte = [
  ['zoom', 'Mira', 1.3],
  ['scavalca', 'Scavalca', 0.86],
  ['parete', 'A ridosso del muro', 1.12],
  ['aSecco', 'Rifornimento a vuoto', 2.1],
  ['raffica', 'Ultime porzioni', 1.7],
];
export function poseDisponibili(w) {
  return [
    ...repertorio.filter((x) => x.item === w.id),
    ...aggiunte
      .filter(([m]) => w.renewable || !['aSecco', 'raffica'].includes(m))
      .map(([mode, name, sec]) => ({
        item: w.id,
        name: w.name + ' · ' + name,
        mode,
        seconds: mode === 'aSecco' ? w.duration[1] || sec : sec,
      })),
  ];
}
export function statoGesto(w, g, t) {
  const s = campioneArma(g, t),
    p = Math.sin(t * Math.PI);
  if (aggiunte.some(([m]) => m === g.mode)) s.gesture = null;
  s.ammo = w.capacity;
  s.shots = 0;
  s.wall = 0;
  s.onGround = g.mode !== 'salto';
  switch (g.mode) {
    case 'zoom':
      s.ads = Math.min(1, 1.16 * p * p);
      break;
    case 'scavalca':
      s.vault = p * p;
      s.mantle = p ** 4;
      break;
    case 'parete':
      s.wall = p * p;
      break;
    case 'uso':
      s.shots = 1;
      s.ammo = Math.max(0, w.capacity - 1);
      break;
    case 'ricarica':
    case 'aSecco':
      s.empty = g.mode === 'aSecco';
      s.ammo = t > 0.82 ? w.capacity : s.empty ? 0 : Math.floor(w.capacity * 0.27);
      if (w.renewable) s.reload = t;
      else {
        s.reload = -1;
        s.maintenance = 1 - t;
      }
      break;
    case 'vuoto':
      s.ammo = 0;
      break;
    case 'raffica': {
      const n = Math.min(7, w.capacity),
        u = t * n;
      s.shots = Math.floor(u);
      s.motionAge = ((u - s.shots) * g.seconds) / n;
      s.kick = Math.exp(-s.motionAge * 14);
      s.ammo = n - s.shots;
      break;
    }
  }
  return s;
}
