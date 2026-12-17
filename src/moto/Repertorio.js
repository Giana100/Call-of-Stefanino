import { FOOD } from '../sistemi/Dispensa.js';
// Distribuzione di massa, escursione della presa, risposta elastica, fulcro laterale, arco di ispezione.
export const maniere = {
  pane: [0.56, 79, 0.61, -0.28, 0.76, 'Premi la crosta', 'Brusco cedimento'],
  schiaccio: [0.26, 116, 0.94, -0.71, 1.39, 'Rullata sulle dita', 'Presa al volo'],
  pizza: [0.41, 95, 0.75, 0.71, 0.92, 'Filo di mozzarella', 'Un morso di troppo'],
  filone: [1.34, 146, 0.46, -0.36, 0.51, 'Conta le incisioni', 'Nuvola di farina'],
  mortadella: [2.61, 185, 0.23, 0.51, 0.69, 'Il rito della Mortadella', 'Inchino al salume'],
  gorgonzola: [0.36, 61, 0.91, 0.28, 1.27, 'Agita e ascolta', 'Ultima goccia'],
  pala: [1.81, 213, 0.25, -0.87, 0.62, 'Cambio impugnatura', 'Pala da concerto'],
  uvetta: [1.24, 125, 0.61, 0.3, 0.67, 'Controllo del serbatoio', 'Chicco ribelle'],
  ceci: [0.47, 146, 0.92, -0.63, 1.18, 'Prova di tostatura', 'Cece saltato'],
  cantucci: [1.05, 136, 0.48, 0.44, 0.88, 'Prova del biscotto', 'Assaggio'],
  pecorino: [0.96, 105, 0.4, -0.55, 0.68, 'Due colpetti', 'Prova olfattiva'],
  grissini: [1.48, 184, 0.74, 0.76, 0.47, 'Verifica la doratura', 'Il pane che canta'],
  prosciutto: [1.58, 178, 0.55, 0.38, 0.79, 'Prova di rotazione', 'Finta partenza'],
  zuppa: [1.54, 142, 0.63, -0.25, 0.686, 'Controllo del bollore', 'Troppo calda'],
  salame: [0.92, 124, 0.78, -0.81, 0.891, 'Verifica dello spago', 'Bacchetta da direttore'],
  fagioli: [1.26, 112, 0.6, 0.721, 0.786, 'Soppesa il barattolo', 'Fagiolo in fuga'],
  caffe: [1.19, 117, 0.38, -0.717, 0.836, 'Controllo pressione', 'Schizzo di vapore'],
  lambrusco: [1.06, 104, 0.61, 0.536, 0.93, 'Osserva il vino', 'Salta il tappo'],
  parmigiano: [2.13, 138, 0.24, -0.41, 0.561, 'Prova della crosta', 'Rimbalzo'],
  lampredotto: [0.79, 107, 0.43, 0.72, 0.939, 'Controllo della salsa', 'Salsa piccante'],
};
for (const w of FOOD) {
  const peso = Math.min(2.66, 0.16 + Math.sqrt(w.grams / 1810));
  const arco = Math.min(1.31, 1.27 - 0.26 * peso + (w.melee ? 0.18 : 0));
  const escursione = Math.round(60 + peso * 61 + w.force * 160);
  maniere[w.key] ??= [
    peso,
    escursione,
    Math.max(0.2, 1.11 - peso * 0.38),
    0.88 * Math.sin(w.number * 1.84),
    arco,
    'Esamina la confezione',
    'Controllo qualità',
  ];
}
const gesti = [
  ['vesti', 'Equipaggia', 0.69],
  ['estrae', 'Estrai', 0.46],
  ['assetto', 'Riposiziona', 0.59],
  ['idle', 'Attesa', 3.8, 1],
  ['fiato', 'Respiro', 2.45, 1],
  ['passo', 'Cammina', 0.92, 1],
  ['corsa', 'Corri', 0.64, 1],
  ['sprint', 'Scatta', 0.51, 1],
  ['uso', 'Usa', 0.91],
  ['urto', 'Contraccolpo', 0.41],
  ['ricarica', 'Rifornisci', 1.85],
  ['vuoto', 'Esaurimento', 0.67],
  ['esamina', 'Ispeziona', 2.35],
  ['raccogli', 'Raccogli', 0.63],
  ['lascia', 'Abbandona', 0.63],
  ['cambio', 'Cambia', 0.48],
  ['annulla', 'Interrompi', 0.34],
  ['salto', 'Salta', 0.68],
  ['terra', 'Atterra', 0.53],
  ['raro', 'Ispezione rara', 3.27],
];
export const repertorio = FOOD.flatMap((tool) =>
  gesti.map(([mode, title, sec, loop], n) => {
    const k = tool.key,
      d = maniere[k],
      rare = mode === 'raro';
    const name = rare
      ? d[6]
      : mode === 'esamina'
        ? d[5]
        : mode === 'ricarica' && !tool.renewable
          ? 'Manutenzione'
          : title;
    const seconds =
      mode === 'ricarica' ? tool.duration[0] || sec : mode === 'uso' && k === 'prosciutto' ? 1.58 : sec;
    return {
      id: 'mano.' + k + '.' + mode,
      name: tool.name + ' · ' + name,
      mode,
      n,
      seconds,
      classe: 'Arsenale',
      persona: 'Stefanino',
      item: tool.id,
      loop: !!loop,
      tech: 'Rig FPS, prese articolate e inerzia · ' + name,
    };
  }),
);
export function gesto(s, kind, duration, weapon = s.weapon) {
  s.gesture = { kind, duration, t: 0, weapon };
}
export const ricetta = (s) => (s.gesture?.weapon === s.weapon ? s.gesture : null);
export function campioneArma(g, t) {
  const s = {
    weapon: g.item,
    time: g.seconds * t,
    phase: 2 * Math.PI * t,
    inspect: 0,
    speed: 0,
    ads: 0,
    motionAge: 9,
    motionWeapon: g.item,
    stance: 0,
    reload: -1,
    stamina: 1,
    vx: 0,
    vz: 0,
    ammo: 1,
    shots: 1,
  };
  const wave = Math.sin(t * Math.PI),
    id = g.mode;
  switch (id) {
    case 'idle':
      break;
    case 'fiato':
      s.stamina = 0.061;
      break;
    case 'passo':
    case 'corsa':
    case 'sprint':
      s.sprint = id === 'sprint' ? 1 : 0;
      s.speed = id === 'passo' ? 0.48 : 1;
      s.forward = s.speed;
      s.vz = -s.speed * (s.sprint ? 6.95 : 3.91);
      break;
    case 'uso':
      s.motionAge = s.time;
      s.kick = Math.exp(-s.time * 14);
      s.flash = s.kick;
      break;
    case 'ricarica':
      s.reload = t;
      break;
    case 'vuoto':
      s.ammo = 0;
      gesto(s, id, g.seconds);
      s.gesture.t = s.time;
      break;
    case 'esamina':
    case 'raro':
      s.inspect = 1 - t;
      s.rare = id === 'raro';
      break;
    case 'cambio':
      s.swap = wave;
      break;
    case 'salto':
      s.air = Math.sin(t * Math.PI * 2);
      s.onGround = false;
      s.flying = wave;
      break;
    case 'terra':
      s.land = Math.exp(-t * 5);
      s.landForce = Math.exp(-t * 3.6);
      break;
    default:
      gesto(s, id, g.seconds);
      s.gesture.t = s.time;
  }
  return s;
}
