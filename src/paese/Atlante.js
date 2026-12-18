import { pubblici } from '../notte/Piante.js';
import { stream } from '../sistemi/bilanciamento.js';

// Est, sud e orientamento rispetto a +Z, in metri e radianti nel sistema di Luco.
// Il quarto numero è il tratto libero per chi cammina. Le vetrine hanno coordinate
// locali, come l'arredo della bottega su cui poggiano.
export function bottega(name, u, v, quota = 0, angolo = 0) {
  const b = pubblici.find((b) => b.name === name);
  return [b.x + b.m * u + b.n * v, b.z - b.n * u + b.m * v, Math.atan2(b.n, b.m) + angolo, 0, b.y + quota];
}

// Il prezzo e il possesso appartengono al profilo. Il mondo condiviso conosce
// solo la posizione dei due sportelli. Entrambi poggiano sui tavoli di Locali.
function sportello(id, nome, banco, x, z, y, alto) {
  const [X, Z, yaw, , Y] = bottega(banco, x, z, y);
  return { id, nome, banco, x: X, y: Y, z: Z, yaw, alto };
}
export const banchi = [
  sportello('cofanetto', 'Cofanetto dei fiorini', 'carte', 2.135, -3.373, 0.815, 0.16),
  sportello('officina', 'Armeria DISPENSA', 'ciclo', 4.296, -4.323, 0.949, 0.314),
];

// Gli indici sono anche gli ID di rete nella versione 27.
export const luoghi = [
  {
    id: 'pinguino',
    caso: 0.275,
    voce: 'But why?',
    vicino: 9,
    alto: 0.63,
    posti: [
      [226.33, -316.66, 2.529, 22],
      [237.78, -37.42, -1.072, 25],
      [-389.02, -71.64, 1.852, 26],
    ],
  },
  {
    id: 'gatto',
    caso: 1,
    alto: 0.32,
    posti: [
      [-141.45, 102.3, -2.124, 8],
      [4.82, -41.99, 2.522, 8],
      [50.92, -104.88, -0.622, 9],
    ],
  },
  {
    id: 'custode',
    caso: 0.137,
    posti: [
      [147.05, -268.36, 1.098],
      [214.05, -205.34, -2.152],
      [-324.82, -408.42, -1.609],
    ],
  },
  {
    id: 'corsa',
    caso: 0.74,
    posti: [
      [25.75, 224.68, -2.541, 20],
      [-160.61, 319.56, -2.156, 26],
    ],
  },
  {
    id: 'prete',
    caso: 0.79,
    posti: [
      [161.87, -98.89, 2.697],
      [126.44, -127.62, 5.866],
    ],
  },
  { id: 'tornitore', caso: 0.89, posti: [bottega('cotto', 6.186, -3.334, 0, -1.75)] },
  {
    id: 'panca',
    caso: 0.68,
    volume: [1.58, 0.94, 1.08],
    posti: [
      [-243.33, 253.29, 0.876],
      [16.64, 197.25, 5.648],
    ],
  },
  {
    id: 'cinghiali',
    caso: 0.84,
    posti: [
      [40.31, 308.4, 3.979],
      [-337.38, 165.18, 2.554],
    ],
  },
  {
    id: 'caprioli',
    caso: 0.81,
    posti: [
      [318.88, -383.07, 3.987],
      [-411.91, -98.65, 5.479],
    ],
  },
  {
    id: 'moto',
    caso: 0.74,
    volume: [2.04, 0.65, 1.07],
    posti: [
      [-91.7, 84.29, 1.039],
      [142.49, -187.01, 0.99],
    ],
  },
  {
    id: 'skate',
    volume: [0.64, 0.54, 0.72],
    caso: 0.86,
    voce: 'Saluta Andonio!',
    vicino: 3.85,
    alto: 0.65,
    posti: [
      [-279.76, 15.53, 3.09],
      [-124.33, 130.22, 0.885],
    ],
  },
  {
    id: 'dogana',
    caso: 0.61,
    voce: 'Un fiorino!',
    vicino: 5.6,
    volume: [1.39, 1.04, 2.46],
    posti: [
      [-331.42, 321.82, 2.432],
      [-425.8, -61.01, 1.852],
    ],
  },
  {
    id: 'cartello',
    caso: 0.82,
    voce: 'Poteva rimanere offeso.',
    vicino: 4.2,
    volume: [0.14, 0.13, 1.76],
    posti: [
      [-90.57, -48.55, 5.704],
      [238.75, 29.88, 3.949],
    ],
  },
  {
    id: 'piano',
    caso: 0.55,
    uso: 'Suona · La locura',
    attesa: 5,
    alto: 0.94,
    volume: [1.5, 0.73, 1.34],
    posti: [
      [-161.73, 90.61, 2.589],
      [19.05, 282.25, 0.837],
    ],
  },
  {
    id: 'citofono',
    caso: 0.75,
    uso: 'Suona il campanello',
    voce: 'Sapevatelo!',
    attesa: 14,
    alto: 1.31,
    volume: [0.4, 0.33, 1.65],
    posti: [
      [29.56, -75.44, 4.092],
      [-241.37, 94.94, 4.066],
    ],
  },
  {
    id: 'gamba',
    volume: [0.27, 0.27, 0.96],
    caso: 0.86,
    voce: 'Il mio falegname.',
    vicino: 2.59,
    posti: [bottega('ciclo', 5.959, -3.69, 0, -0.61), bottega('ciclo', 5.85, -2.64, 0, -1.18)],
  },
  {
    id: 'sedia',
    caso: 0.67,
    volume: [0.59, 0.56, 1.14],
    posti: [bottega('carte', 0.82, -3.61, 0, 0.51), bottega('carte', 0.81, -2.72, 0, 1.09)],
  },
  {
    id: 'cartolina',
    caso: 0.82,
    posti: [bottega('carte', 1.177, -4.427, 1.522, 0.02), bottega('tela', 5.9, -4.426, 1.49, -0.047)],
  },
  {
    id: 'brochure',
    caso: 0.86,
    posti: [bottega('tela', 4.481, -3.182, 0.838, -0.32), bottega('carte', 2.57, -0.856, 0.734, 3.04)],
  },
  {
    id: 'citazione',
    caso: 0.5,
    posti: [bottega('ciclo', 5.55, -4.877, 1.484), bottega('carte', 4.537, -4.427, 1.475)],
  },
  {
    id: 'coltello',
    caso: 1,
    ricordo: 'Chris Reeve · cimelio',
    posti: [
      [-130.25, 152.27, 4.026],
      [122.94, -143.27, 4.017],
    ],
  },
  {
    id: 'scheda',
    caso: 1,
    ricordo: 'Scheda di cioccolato',
    posti: [
      [-104.89, -45.42, 2.563],
      [-56.87, 47.57, 4.181],
    ],
  },
  {
    id: 'custodia',
    caso: 1,
    ricordo: 'American Wasteland',
    posti: [
      [-249.14, 34.58, 1.019],
      [73.5, 222.7, 0.821],
    ],
  },
  {
    id: 'pane',
    caso: 1,
    ricordo: 'Pan di ramerino',
    posti: [
      [-283.63, 150.99, 4.066],
      [-209.93, 66.8, 2.73],
    ],
  },
  {
    id: 'idromiele',
    caso: 1,
    alto: 0.26,
    posti: [
      [-51.55, 38.53, 4.181],
      [36.12, -100.44, 0.91],
    ],
  },
  // Rotta aerea. Inizia oltre la nebbia, a nord delle prime case o sopra il fondovalle.
  {
    id: 'nave',
    caso: 0.032,
    posti: [
      [-716, -245, 0, 1432, 56],
      [-716, -174, -0.125, 1432, 63],
    ],
  },
];

export const ricordi = luoghi.filter((a) => a.ricordo);
export const CURA = 25;

export function punto(spec, indice, alt) {
  const [x, z, yaw, lunghezza = 0, y = alt(x, z)] = spec.posti[indice];
  return { x, z, y, yaw, lunghezza, n: Math.sin(yaw), m: Math.cos(yaw) };
}

// Due sorteggi per voce su un flusso privato. Non viene mai toccato il generatore
// delle casse o delle ondate, né si effettuano nuovi tiri quando cambia settore.
export function sorteggio(seed) {
  return luoghi.map((spec, idx) => {
    const rng = stream(seed ^ Math.imul(idx + 1, 0x1aca57ef));
    const estratto = rng();
    return {
      indice: Math.floor(rng() * spec.posti.length),
      presente: estratto < spec.caso,
      fase: rng() * 6.283,
      partenza: 16 + Math.floor(38 * rng()),
    };
  });
}
