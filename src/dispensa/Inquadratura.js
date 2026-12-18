// Scostamenti in mm della sola camera delle mani. X e Y a riposo,
// Y in mira, arco verticale e laterale, X in mira per gli utensili.
// Quote misurate proiettando i triangoli lungo la transizione della visuale.
// La camera del mondo, la direzione di tiro e la cinematica dei polsi restano indipendenti.
import { margini } from './Margini.js';
import { MathUtils } from 'three';
export const quote = {
  comune: [1, 4, 8, 4],
  magnum: [25, 9, 0, 12],
  pane: [6, 9, 2, 3],
  schiaccio: [5, 5, 1, 3],
  pizza: [8, 9, 2, 2],
  doppi: [4, 1, 0, 1],
  tortello: [14, 8, 2, 2],
  fune: [3, 4, 1, 1],
  retro: [0, 5, 3, 5],
  mozzarella: [4, 4, 1, 1],
  uovo: [2, 2, 1, 1],
  burrata: [6, 4, 2, 3],
  viola: [4, 3, 1, 1],
  rigatoni: [0, 55, 70, 25],
  dado: [0, 0, 5, 10],
  pastina: [0, 0, 20, 10],
  nonci: [21, 33, 40, 15],
  cannolo: [0, 0, 0, 20],
  proloco: [0, 15, 19, 8],
  spicchi: [40, 45, 65, 40, 60],
  vinsanto: [0, 0, 0, 15],
  mulino: [62, 45, 80, 60, 40],
  usucapione: [0, 0, 0, 5],
  lasagna: [11, 51, 35],
  teseo: [10, 30, 20, 15],
  filone: [0, 55, 70, 5],
  mortadella: [38, 65, 65, 25],
  gorgonzola: [19, 86, 40, 10],
  pala: [139, 0, 0, 0, 40, 180],
  uvetta: [35, 18, 119, 34, 20],
  ceci: [0, 0, 10, 25],
  cantucci: [10, 15, 10, 10],
  pecorino: [10, 20, 0],
  grissini: [21, 31, 0, 5],
  prosciutto: [0, 25, 0, 15],
  zuppa: [41, 65, 105, 35, 20],
  salame: [9, 0, 20, 30, 60, 40],
  fagioli: [20, 45, 90, 30],
  caffe: [0, 65, 95, 30, 10],
  lambrusco: [70, 65, 15, 30, 10],
  parmigiano: [160, 85, 45, 50, 10],
  lampredotto: [0, 15, 20, 10],
  spuma: [0, 0, 35, 30],
  mimetico: [9, 0, 10, 5],
  meganavi: [8, 6, 0, 15],
  popcorn: [10, 45, 85, 20],
  cavatappi: [19, 35, 0, 20],
  pepe: [7, 53, 0, 5],
  pinguino: [18, 16, 55, 25],
  foto: [0, 45, 55, 35],
  yogurt: [0, 15, 70, 20],
  reggiano: [44, 56, 92, 27, 12],
  olio: [0, 35, 10],
  occhio: [0, 0, 0, 5],
  balsamico: [20, 30, 0, 15],
  divano: [0, 0, 5, 5],
  guidato: [12, 128, 83, 17],
  nofly: [0, 15, 50, 15],
  quattordici: [0, 15, 20, 20],
  panettone: [60, 45, 165, 35, 30],
  cinghiale: [0, 30, 35, 25],
  cacciucco: [0, 65, 80, 20],
  nduja: [0, 15, 35, 10],
  gelato: [60, 45, 95, 35, 20],
  prosecco: [43, 25, 20, 5],
  miele: [0, 40, 30, 10],
  farina: [0, 0, 0, 35, 10],
  gazzosa: [0, 0, 15, 30],
  anguria: [0, 30, 35, 15],
  undici: [0, 63, 0],
  tornio: [10, 65, 0],
  mattarello: [70, 0, 0, 35, 50],
  padella: [160, 45, 10, 35, 60, 10],
  cinque: [40, 35, 5, 30, 20],
  sondaggio: [0, 30, 30, 10],
  cucchiaio: [60, 30, 30, 35, 70, 10],
  mucca: [0, 39, 30, 30],
  forno: [30, 45, 85, 35, 20],
  sagra: [0, 67, 35, 5],
  cinta: [0, 15, 15],
  fionda: [10, 65, 0],
  chianti: [0, 15, 110, 45, 30],
  balestra: [0, 27, 0, 25],
  brodo: [30, 45, 68, 45],
};
const smooth = (t) => MathUtils.smoothstep(t, 0, 0.55);
export function inquadra(camera, key, aim, libero, s = {}, fase = 1) {
  const a = quote[key];
  if (!a || s.action || s.climbing || s.grips || (libero <= 0 && aim > 0)) {
    camera.position.set(0, 0, 0);
    return;
  }
  const [x, y, mira, arco = 0, lato = 0, mano = 0] = a;
  const hip = 1 - aim;
  const curva = 4 * hip * aim;
  const ingombro = Math.max(x, y, mira, mano);
  const extra = Math.max(0, ingombro - 55) * 0.52;
  camera.position.set(
    -(x * hip + mano * aim + lato * curva) * libero,
    (y * hip + mira * aim + arco * curva) * libero,
    extra * libero,
  );
  if (s.reload > 0 && (key === 'foto' || key === 'yogurt')) {
    const u = MathUtils.smoothstep(Math.sin(Math.PI * s.reload), 0, 0.74);
    camera.position.z += u * (key === 'foto' ? 218 : 151);
    camera.position.y += u * (key === 'foto' ? 14 : 59);
  }
  if (key === 'pala' && s.vault) camera.position.z += 4 * MathUtils.smoothstep(s.vault, 0, 0.076);
  if (key === 'sondaggio' && s.inspect) camera.position.z += 39 * Math.sin(Math.PI * s.inspect);
  const azione = s.gesture?.kind;
  const d = s.gesture?.duration || 1;
  if (azione === 'annulla' || azione === 'urto')
    camera.position.z +=
      (azione === 'urto' ? 63 : 112) * smooth(Math.sin(Math.PI * Math.min(1, s.gesture.t / d)));
  if (key === 'grissini' || key === 'mucca' || key === 'sagra' || key === 'guidato')
    camera.position.y += Math.min(1, Math.max(0, s.kick || 0)) * hip * libero * (key === 'sagra' ? 38 : 26);
  // Sei estremi del ciclo si avvicinavano al bordo in 16:10.
  if (key === 'yogurt' || key === 'occhio')
    camera.position.z += (key === 'occhio' ? 62 : 43) * smooth(s.swap || 0);
  if (azione === 'vesti' && (key === 'yogurt' || key === 'gelato'))
    camera.position.z += 33 * smooth(Math.sin(Math.PI * Math.min(1, s.gesture.t / d)));
  if (azione === 'annulla' && key === 'proloco')
    camera.position.z += 23 * smooth(Math.sin(Math.PI * Math.min(1, s.gesture.t / d)));
  if (key === 'teseo' && s.empty && s.reload > 0)
    camera.position.z += 21 * smooth(Math.sin(Math.PI * s.reload));
  const b = margini[key];
  if (!b) return;
  const p = camera.position;
  const { smoothstep, clamp } = MathUtils;
  const scatto = clamp(s.sprint || 0, 0, 1);
  const corsa = clamp(s.speed || 0, 0, 1);
  const salto = smoothstep(Math.abs(s.air || 0), 0, 0.55);
  const passo = (1 - scatto) * corsa;
  const k = libero * hip;
  for (const j of ['x', 'y']) {
    const i = j === 'x' ? 0 : 1;
    p[j] += k * ((b.passo?.[i] || 0) * passo + (b.scatto?.[i] || 0) * scatto + (b.salto?.[i] || 0) * salto);
  }
  if (b.battuta) p.x -= b.battuta * smoothstep(Math.max(s.wall || 0, s.vault || 0), 0, 0.085);
  p.z += (b.fondo || 0) + (b.muro || 0) * smoothstep(s.wall || 0, 0, 0.65);
  if (b.esame && s.rare) p.z += b.esame * smoothstep(Math.sin(Math.PI * (s.inspect || 0)), 0, 0.68);
  // Accompagna il caricamento ed esce prima del rilascio. I lanci si
  // spostano nel piano del fotogramma senza ridurre la taglia della mano.
  if (b.uso && fase > 0 && fase < 0.87) {
    const u = b.uso * smoothstep(fase, 0, 0.142) * (1 - smoothstep(fase, 0.29, 0.87));
    const alto = key === 'pala' || key === 'salame' || key === 'mattarello' || key === 'cucchiaio';
    p.z += u * (key === 'mulino' ? 1.42 : 0.37);
    if (alto) p.y += u * 0.31;
    else if (key !== 'mulino') p.x += u * 0.56;
  }
}
