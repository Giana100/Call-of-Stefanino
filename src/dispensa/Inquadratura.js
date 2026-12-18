// Scostamenti in mm della sola camera delle mani. X e Y a riposo,
// Y in mira, arco verticale e laterale, X in mira per gli utensili.
// Quote misurate proiettando i triangoli lungo la transizione della visuale.
// La camera del mondo, la direzione di tiro e la cinematica dei polsi restano indipendenti.
const quote = {
  rigatoni: [0, 55, 70, 25],
  pistacchio: [0, 20, 25, 10],
  dado: [0, 0, 5, 10],
  pastina: [0, 0, 20, 10],
  nonci: [0, 30, 40, 15],
  cannolo: [0, 0, 0, 20],
  proloco: [0, 15, 10, 5],
  spicchi: [40, 45, 65, 40, 60],
  vinsanto: [0, 0, 0, 15],
  mulino: [50, 45, 80, 60, 40],
  usucapione: [0, 0, 0, 5],
  lasagna: [0, 50, 35],
  teseo: [10, 30, 20, 15],
  filone: [0, 55, 70, 5],
  mortadella: [30, 65, 65, 25],
  gorgonzola: [10, 70, 40, 10],
  pala: [90, 0, 0, 0, 40, 180],
  uvetta: [0, 15, 0],
  ceci: [0, 0, 10, 25],
  cantucci: [10, 15, 10, 10],
  pecorino: [10, 20, 0],
  grissini: [0, 10, 0, 5],
  prosciutto: [0, 25, 0, 15],
  zuppa: [30, 65, 105, 35, 20],
  salame: [0, 0, 20, 30, 60, 40],
  fagioli: [20, 45, 90, 30],
  caffe: [0, 65, 95, 30, 10],
  lambrusco: [70, 65, 15, 30, 10],
  parmigiano: [160, 85, 45, 50, 10],
  lampredotto: [0, 15, 20, 10],
  spuma: [0, 0, 35, 30],
  mimetico: [0, 0, 10, 5],
  meganavi: [0, 0, 0, 15],
  popcorn: [10, 45, 85, 20],
  cavatappi: [10, 35, 0, 20],
  pepe: [0, 30, 0, 5],
  pinguino: [0, 15, 55, 25],
  foto: [0, 45, 55, 35],
  yogurt: [0, 15, 70, 20],
  reggiano: [30, 45, 70, 15],
  olio: [0, 35, 10],
  occhio: [0, 0, 0, 5],
  balsamico: [20, 30, 0, 15],
  divano: [0, 0, 5, 5],
  guidato: [0, 75, 75],
  nofly: [0, 15, 50, 15],
  quattordici: [0, 15, 20, 20],
  panettone: [60, 45, 165, 35, 30],
  cinghiale: [0, 30, 35, 25],
  cacciucco: [0, 65, 80, 20],
  nduja: [0, 15, 35, 10],
  gelato: [60, 45, 95, 35, 20],
  prosecco: [0, 25, 20, 5],
  miele: [0, 40, 30, 10],
  farina: [0, 0, 0, 35, 10],
  gazzosa: [0, 0, 15, 30],
  anguria: [0, 30, 35, 15],
  undici: [0, 40, 0],
  tornio: [10, 65, 0],
  mattarello: [70, 0, 0, 35, 50],
  padella: [160, 45, 10, 35, 60, 10],
  cinque: [40, 35, 5, 30, 20],
  sondaggio: [0, 30, 30, 10],
  cucchiaio: [60, 30, 30, 35, 70, 10],
  mucca: [0, 20, 30, 30],
  forno: [30, 45, 85, 35, 20],
  sagra: [0, 50, 35, 5],
  cinta: [0, 15, 15],
  fionda: [10, 65, 0],
  chianti: [0, 15, 110, 45, 30],
  balestra: [0, 5, 0, 25],
  brodo: [30, 45, 35, 45],
};
export function inquadra(camera, key, aim, libero) {
  const a = quote[key];
  if (!a || libero <= 0) {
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
}
