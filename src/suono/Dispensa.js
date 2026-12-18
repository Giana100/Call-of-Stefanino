// Materiali a contatto, risonanza, intonazione. Ciascun articolo ha uno
// strato inciso sopra il proprio timbro sintetico in Foley.
const coppie = {
  pistacchio: 'woodtap chin',
  ceci: 'tin crock',
  spicchi: 'swipe slap',
  cannolo: 'snap squash',
  doppi: 'tick tick',
  comune: 'paper bell',
  pastina: 'tin chip',
  spuma: 'water glass',
  dado: 'crock iron',
  mimetico: 'cloth paper',
  meganavi: 'switch chin',
  popcorn: 'woodtap gravel',
  rigatoni: 'snap tin',
  proloco: 'bell coins',
  nonci: 'paper latch',
  tortello: 'slap slap',
  fune: 'belt slap',
  cavatappi: 'latch glass',
  teseo: 'beam water',
  uvetta: 'latch coins',
  mulino: 'crock woodtap',
  pepe: 'iron gravel',
  fagioli: 'tin woodtap',
  lasagna: 'plate rip',
  cantucci: 'beam snap',
  pinguino: 'break water',
  foto: 'switch paper',
  yogurt: 'rip squash',
  reggiano: 'iron chip',
  olio: 'glass mud',
  vinsanto: 'chop glass',
  usucapione: 'paper beam',
  occhio: 'glass snap',
  grissini: 'snap chip',
  magnum: 'knuckle break',
  balsamico: 'latch squash',
  retro: 'switch keys',
  filone: 'cloth paper',
  divano: 'sack creak',
  guidato: 'tin latch',
  nofly: 'plate air',
  quattordici: 'glass tin',
  panettone: 'sack paper',
  cinghiale: 'damp cloth',
  cacciucco: 'plate water',
  nduja: 'rip mud',
  gelato: 'break damp',
  zuppa: 'plate squash',
  caffe: 'chin tin',
  gorgonzola: 'slap rip',
  prosecco: 'glass water',
  miele: 'hide squash',
  lambrusco: 'break rip',
  pane: 'sack snap',
  schiaccio: 'swipe snap',
  pizza: 'slap water',
  mozzarella: 'squash slap',
  uovo: 'chip squash',
  farina: 'paper cloth',
  burrata: 'damp squash',
  gazzosa: 'break glass',
  pecorino: 'sack woodtap',
  prosciutto: 'knife rip',
  anguria: 'melon squash',
  salame: 'swipe hit',
  undici: 'keys latch',
  tornio: 'clang tin',
  mattarello: 'swipe beam',
  padella: 'swipe clang',
  pala: 'swipe iron',
  cinque: 'slap knuckle',
  sondaggio: 'paper switch',
  cucchiaio: 'tick knuckle',
  parmigiano: 'crock plate',
  mortadella: 'sack clang',
  mucca: 'bell damp',
  forno: 'hinge slam',
  sagra: 'bell plate',
  lampredotto: 'rip mud',
  cinta: 'hit chop',
  viola: 'latch bell',
  fionda: 'belt chip',
  chianti: 'glass break',
  balestra: 'creak woodtap',
  brodo: 'water plate',
};
export function timbro(tool) {
  const [corpo, coda] = coppie[tool.key].split(' ');
  return { corpo, coda, tono: 0.74 + ((tool.id * 37) % 89) * 0.0061 };
}
export function oggetto(audio, tool, gesto, position, serie = 0) {
  if (!audio?.presa || !tool?.food) return;
  const { corpo, coda, tono } = timbro(tool),
    t = tool.key;
  const at = (take, v, rate = 1, delay = 0, pan = 0) =>
    audio.presa(take, {
      position,
      intensity: v * (position ? 0.65 : 1),
      rate: rate * tono,
      delay,
      pan,
      reference: 6,
      priority: position ? 3 : 4,
    });
  if (gesto === 'estrai') {
    at(tool.compact ? 'cloth' : 'belt', 0.27, 0.9, 0, -0.22);
    at(corpo, 0.32, 1.28, 0.119);
  } else if (gesto === 'vuoto') {
    at(coda, 0.37, 1.39);
    at('switch', 0.33, 0.83, 0.08);
  } else if (gesto === 'ricarica') {
    at('hide', 0.33, 0.76, 0, -0.2);
    at(corpo, 0.41, 0.86, 0.135, -0.3);
  } else if (gesto === 'chiudi') {
    at(coda, 0.36, 1.26);
    at('latch', 0.32, 1.11, 0.061);
  } else if (gesto === 'ispeziona') {
    at(corpo, 0.32, 0.95, 0.057, -0.36);
    at(coda, 0.28, 1.1, 0.33, 0.34);
    at('cloth', 0.21, 1, 0.47);
  } else if (gesto === 'lascia') {
    at('sack', 0.49, 0.8);
    at(corpo, 0.47, 0.75, 0.074);
    at(coda, 0.31, 0.77, 0.162);
  } else if (gesto === 'usa') {
    const k = t === 'pepe' || t === 'mulino' ? 0.63 + Math.min(1.1, serie * 0.064) : 1;
    at(corpo, t === 'cinghiale' ? 0.06 : tool.cycle < 0.12 ? 0.26 : 0.48, k);
    if (t === 'cinghiale') return;
    if (tool.cycle >= 0.12 || serie % 2 === 0) at(coda, 0.38, k * 1.16, 0.046, 0.18);
    switch (t) {
      case 'uvetta':
        if (serie % 3 === 1) {
          at('tick', 0.29, 1.62, 0.11, -0.42);
          at('woodtap', 0.23, 1.74, 0.23, 0.6);
        }
        break;
      case 'cantucci':
        at('hit', 0.61, 0.57);
        at('chip', 0.43, 1.18, 0.13);
        break;
      case 'vinsanto':
        at('bell', 0.26, 1.73, 0.063);
        at('glass', 0.24, 1.45, 0.212);
        break;
      case 'filone':
        at('swipe', 0.6, 0.74);
        at('gravel', 0.31, 0.63, 0.192);
        break;
      case 'schiaccio':
        at('swipe', 0.55, 1.36, 0.065);
        at('chip', 0.37, 1.46, 0.17);
        break;
      case 'pizza':
        at('water', 0.46, 1.88, 0.119);
        at('rip', 0.42, 1.3, 0.21);
        break;
      case 'pane':
        at('beam', 0.53, 0.52);
        at('gravel', 0.6, 0.73, 0.14);
        break;
      case 'mortadella':
        at('beam', 0.82, 0.47);
        at('hit', 0.73, 0.42, 0.17);
        break;
      case 'pecorino':
        for (let i = 1; i <= 4; i++)
          at('melon', 0.38 - i * 0.05, 0.62 + i * 0.1, i * 0.102, 0.19 * i - 0.26);
        break;
    }
  }
}
