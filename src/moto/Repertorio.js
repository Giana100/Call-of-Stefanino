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
  pistacchio: [0.52, 83, 0.85, -0.37, 1.08, 'Controlla il guscio', 'Il pistacchio chiuso'],
  spicchi: [0.44, 104, 0.78, 0.8, 0.85, 'Gira gli spicchi', 'Spremuta negli occhi'],
  cannolo: [0.81, 102, 0.65, -0.54, 0.88, 'Raddrizza la ciliegia', 'La ricotta trabocca'],
  doppi: [1.18, 87, 0.61, 0.22, 1.05, 'Pareggia i cannoli', 'Brindisi siciliano'],
  pastina: [1.03, 107, 0.72, -0.61, 1.05, 'Conta le stelline', 'Costellazione di Luco'],
  spuma: [0.89, 112, 0.71, 0.36, 0.9, 'Cerca le bollicine', 'Il tappo che non tiene'],
  popcorn: [0.96, 91, 0.85, 0.45, 1.13, 'Apri il dosatore', 'Chicco scoppiato'],
  rigatoni: [1.07, 134, 0.54, 0.54, 0.73, 'Misura la rigatura', 'Prova al dente'],
  tortello: [1.28, 147, 0.58, -0.54, 0.66, 'Chiudi il bordo', 'Controllo del ripieno'],
  cavatappi: [0.78, 113, 0.76, -0.42, 0.88, 'Estrai la vite', 'Cavatappi a elica'],
  mulino: [2.11, 165, 0.34, -0.24, 0.51, 'Saggia la macina', 'Fuga di farina'],
  pepe: [1.78, 173, 0.31, 0.65, 0.558, 'Regola il macinino', 'Starnuto'],
  lasagna: [1.95, 162, 0.39, 0.52, 0.512, 'Alza la sfoglia', 'Collaudo a fisarmonica'],
  reggiano: [1.5, 122, 0.48, -0.432, 0.77, 'Prova la grattugia', 'L’ultima crosta'],
  olio: [1.31, 112, 0.7, -0.71, 0.84, 'Pizzica la mollica', 'Goccia sui guanti'],
  vinsanto: [1.37, 149, 0.54, 0.31, 0.631, 'Guarda il deposito', 'Salute al cantiniere'],
  occhio: [0.93, 146, 0.71, 0.57, 0.86, 'Allinea la marmellata', 'Mezzo biscotto'],
  magnum: [1.45, 145, 0.36, -0.58, 0.63, 'Conta le mandorle', 'Cantuccio di riserva'],
  balsamico: [1.12, 131, 0.66, 0.52, 0.78, 'Verifica la viscosità', 'La goccia più cara'],
  guidato: [1.56, 142, 0.43, -0.63, 0.547, 'Orienta la parabola', 'Ricerca del ragù'],
  panettone: [2.08, 165, 0.32, 0.628, 0.67, 'Scarta il panettone', 'Lievitazione imprevista'],
  cacciucco: [2.14, 162, 0.307, -0.4, 0.591, 'Mescola il brodo', 'Pesce fuor d’acqua'],
  nduja: [1.19, 128, 0.61, 0.429, 0.743, 'Tasta il peperoncino', 'Pizzico in gola'],
  gelato: [0.95, 104, 0.79, -0.55, 0.95, 'Raddrizza la cialda', 'Pallina in bilico'],
  prosecco: [1.22, 127, 0.53, -0.735, 0.726, 'Allenta la gabbietta', 'Sciabolata di paese'],
  miele: [1.29, 124, 0.83, 0.67, 0.714, 'Gira lo spargimiele', 'Guanto appiccicoso'],
  mozzarella: [0.77, 94, 0.94, -0.44, 1.05, 'Palleggia la mozzarella', 'Doppio rimbalzo'],
  uovo: [0.316, 69, 0.97, 0.519, 1.19, 'Controluce', 'Odore sospetto'],
  farina: [0.839, 102, 0.71, -0.29, 1.18, 'Sgrana i grumi', 'Nebbia in cucina'],
  burrata: [0.61, 84, 0.91, 0.324, 0.96, 'Sistema la chiusura', 'Sfilaccia lo spago'],
  gazzosa: [0.766, 111, 0.78, -0.63, 0.936, 'Leggi il fondo', 'Tre scosse di troppo'],
  anguria: [1.86, 149, 0.314, 0.52, 0.52, 'Bussa sulla buccia', 'Apre la fontanella'],
  mattarello: [1.24, 189, 0.572, 0.74, 0.787, 'Stendi la pasta', 'Giro di polso della nonna'],
  padella: [1.621, 182, 0.45, -0.746, 0.626, 'Stacca l’uovo', 'Salto in padella'],
  cinque: [2.01, 156, 0.29, 0.42, 0.6, 'Prova di tenuta', 'Cinque chili e un etto'],
  cucchiaio: [0.798, 156, 0.704, -0.371, 1.08, 'Raccogli gli ultimi grani', 'Assaggio di nascosto'],
  mucca: [2.62, 132, 0.23, -0.651, 0.56, 'Controlla il batacchio', 'Chiamata all’alpeggio'],
  forno: [2.49, 152, 0.285, -0.51, 0.528, 'Controlla la cottura', 'Sbuffo dal camino'],
  sagra: [2.65, 171, 0.252, 0.51, 0.478, 'Alza la tenda', 'Servizio di mezzanotte'],
  cinta: [2.23, 166, 0.323, 0.43, 0.527, 'Accarezza il grugno', 'Coda a molla'],
  viola: [0.446, 79, 0.83, 0.73, 1.12, 'Prova la pompetta', 'Baffi di mosto'],
  fionda: [0.37, 114, 0.97, -0.41, 1.44, 'Saggia l’elastico', 'Ritorno sul pollice'],
  chianti: [1.38, 106, 0.57, 0.642, 0.732, 'Dondola il fiasco', 'Annata agitata'],
  balestra: [1.35, 181, 0.53, -0.51, 0.687, 'Raddrizza lo stecco', 'Tensione della corda'],
  brodo: [1.28, 105, 0.64, 0.278, 0.814, 'Solleva il coperchio', 'Soffia sul brodo'],
  meganavi: [2.58, 161, 0.24, -0.53, 0.517, 'Leggi le notifiche', 'Controlla il manifesto di carico'],
  mimetico: [1.23, 113, 0.671, 0.481, 0.778, 'Accarezza il camaleonte', 'Giro del terrario'],
  divano: [2.14, 141, 0.412, -0.538, 0.611, 'Prova i cuscini', 'Misura la porta'],
  teseo: [1.62, 151, 0.498, 0.579, 0.619, 'Controlla gli incastri', 'Smonta il cantiere'],
  nofly: [2.28, 159, 0.348, -0.58, 0.578, 'Punta il radar', 'Giro di ricognizione'],
  comune: [1.49, 134, 0.49, 0.43, 0.773, 'Verifica la ricevuta', 'Richiesta di sollecito'],
  cinghiale: [1.97, 176, 0.392, 0.52, 0.572, 'Gratta dietro l’orecchio', 'Fiuta il tortello'],
  foto: [0.693, 79, 0.793, -0.414, 1.073, 'Sviluppa la foto', 'Controluce del 2011'],
  yogurt: [1.78, 144, 0.482, 0.74, 0.62, 'Osserva i condimenti', 'Assaggio di Nicco'],
  dado: [0.72, 92, 0.779, -0.618, 1.183, 'Verifica le facce', 'Bacio portafortuna'],
  usucapione: [1.57, 153, 0.419, 0.481, 0.579, 'Sfoglia la visura', 'Scopri la planimetria'],
  quattordici: [2.18, 149, 0.518, -0.38, 0.537, 'Chiudi la sfoglia', 'Conta i coperti'],
  tornio: [2.41, 157, 0.33, 0.612, 0.541, 'Regola il mandrino', 'Fuori centro'],
  nonci: [0.61, 89, 0.79, -0.49, 1.067, 'Apri l’invito', 'Chiudi il gruppo'],
  undici: [1.41, 178, 0.373, 0.72, 0.731, 'Misura la crosta', 'Saggio di durezza'],
  fune: [1.69, 144, 0.572, 0.397, 0.67, 'Riavvolgi il cavo', 'Nodo del barcaiolo'],
  pinguino: [1.18, 118, 0.586, -0.545, 0.734, 'Segui lo sguardo', 'In cerca di Poggio'],
  sondaggio: [0.625, 86, 0.751, 0.672, 0.943, 'Apri la scheda', 'Urna del ballottaggio'],
  proloco: [2.621, 181, 0.24, -0.36, 0.527, 'Controlla la gamba', 'Controlla il santino'],
  retro: [1.85, 152, 0.39, 0.51, 0.556, 'Rimetti l’ora', 'Torna a 1.164 giorni fa'],
};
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
      mode === 'ricarica'
        ? tool.renewable
          ? tool.duration[0] || sec
          : 1.85
        : mode === 'uso' && k === 'prosciutto'
          ? 1.58
          : sec;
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
