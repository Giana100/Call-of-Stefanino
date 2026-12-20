// Quantità espresse nel mondo di gioco. I valori a zero servono al confronto in mano.
const dec = (x) => Number(x.toFixed(2)).toString().replace('.', ',');
export const DONI = [
  ['canguro', 'Canguro di Luco', 5, 0, (n) => 'Altezza del salto +' + 14 * n + '%, anche in aria'],
  ['piccione', 'Piccione del Mugello', 4, 1, (n) => 'Tieni Salta per planare ' + dec(n * 1.15) + ' s'],
  [
    'furia',
    'Cinghiale inferocito',
    6,
    1,
    (n) => 'Velocità +' + n * 6 + '% e autonomia di corsa +' + n * 18 + '%',
  ],
  [
    'lava',
    'Pavimento di lava',
    6,
    2,
    (n) => 'Di corsa lasci fuoco per 3 s. ' + n * 16 + ' danni/s entro 1,55 m',
  ],
  [
    'campo',
    'Campo magnetico',
    6,
    0,
    (n) => 'Cristalli da altri ' + dec(n * 1.8) + ' m. Attrazione +' + n * 20 + '%',
  ],
  [
    'domino',
    'Effetto domino',
    6,
    2,
    (n) => n * 8 + '% per vittima di esplodere. ' + n * 24 + ' danni entro 3,8 m',
  ],
  [
    'tornado',
    'Tornado toscano',
    5,
    3,
    (n) => 'Ogni 7 s attiri gli infetti per 2 s. ' + n * 42 + ' danni/s entro 7 m',
  ],
  ['rimpallo', 'Rimpallo', 5, 1, (n) => 'Proiettili alimentari, +' + n + ' rimbalzi. Colpi diretti al 55%'],
  [
    'colesterolo',
    'Colesterolo',
    6,
    0,
    (n) => 'Salute +' + n * 18 + ' PV. Massa +' + n * 12 + '%, rinculo ridotto',
  ],
  [
    'digestione',
    'Digestione accelerata',
    6,
    1,
    (n) => 'Recuperi ' + dec(0.7 * n) + ' PV/s e inizi a rigenerare ' + dec(n * 0.55) + ' s prima',
  ],
  [
    'vampiro',
    'Vampiro del Mugello',
    5,
    2,
    (n) => 'Rubati ' + dec(1.6 * n) + '% dei danni. +' + 2 * n + ' PV per uccisione in serie',
  ],
  [
    'colazione',
    'Seconda colazione',
    3,
    4,
    (n) => 'Vite extra +' + n + '. Alla rinascita +' + 3 * n + ' s di furia',
  ],
  [
    'senso',
    'Senso del pericolo',
    4,
    0,
    (n) => 'Direzione delle minacce entro ' + n * 6 + ' m, anche alle spalle',
  ],
  [
    'zeus',
    'Zeus di Vicchio',
    5,
    3,
    (n) => 'Ogni 5 s fulmini su ' + n + ' bersagli entro 19 m. ' + n * 48 + ' danni ciascuno',
  ],
  [
    'gelo',
    'Congelatore industriale',
    6,
    1,
    (n) => 'Colpi con ' + 6 * n + '% di congelare per ' + dec(n ? 1 + n * 0.24 : 0) + ' s. Boss al 20%',
  ],
  [
    'quantica',
    'Schiacciata quantistica',
    5,
    3,
    (n) => n * 7 + '% di duplicare gli introiti, l’EXP e il contenuto dei tesori',
  ],
  ['genetica', 'Mutazione genetica', 3, 4, (n) => n + ' mutazioni, una carta extra casuale a ogni grado'],
  [
    'reddito',
    'Reddito di cittadinanza',
    8,
    0,
    (n) => 'Ricevi ' + n * 6 + ' Stefanini ogni 5 s di sopravvivenza',
  ],
  [
    'favore',
    'Raccomandato',
    4,
    1,
    (n) => 'Probabilità di incontro +' + n * 14 + ' punti. Voci da altri ' + n * 4 + ' m',
  ],
  [
    'valeri',
    'Amico del Valeri',
    5,
    0,
    (n) => 'Sconto del ' + n * 6 + '% in tutte le botteghe per questa partita',
  ],
  ['sagre', 'Organizzatore di sagre', 5, 1, (n) => 'Durata dei prossimi alleati +' + n * 20 + '%'],
  [
    'capobranco',
    'Capobranco',
    3,
    3,
    (n) => 'In singolo +' + n + ' alleati. In squadra, durata +' + n * 25 + '%',
  ],
  [
    'commerciale',
    'Commercialista creativo',
    6,
    0,
    (n) => 'Incassi +' + n * 14 + '%. Bonus sui tesori +' + n * 16 + ' Stefanini',
  ],
  [
    'sfogo',
    'Bestemmia liberatoria',
    5,
    2,
    (n) => 'Sotto il 25% di salute, ' + n * 96 + ' danni entro 8 m ogni 18 s',
  ],
  [
    'gorgonzola',
    'Gorgonzola tossico',
    7,
    1,
    (n) => 'Aura entro ' + dec(n ? 2.7 + 0.35 * n : 0) + ' m. ' + n * 22 + ' danni/s e lentezza',
  ],
  [
    'parete',
    'Lucertola da grondaia',
    4,
    2,
    (n) => 'Corri sui muri per ' + dec(n * 0.8) + ' s tenendo premuto Salta',
  ],
  [
    'molla',
    'Palla di stracci',
    3,
    2,
    (n) => 'Salta contro una parete per rimbalzare ' + n + ' volte in volo',
  ],
  ['luna', 'Luna del Mugello', 5, 1, (n) => 'Gravità ridotta del ' + n * 7 + '% durante il salto'],
  [
    'candela',
    'Cero votivo',
    4,
    5,
    (n) => 'Ogni 14 s, raddoppia i danni per ' + dec(n * 2) + ' s e cura ' + 35 * n + ' PV',
  ],
  ['forno', 'Forno a legna', 4, 3, (n) => 'Abilità periodiche +' + n * 15 + '% di velocità'],
  ['falco', 'Falco del Giogo', 4, 4, (n) => 'Dopo un salto in aria +' + n * 24 + '% danni per 3 s'],
  [
    'diluvio',
    'Diluvio universale',
    3,
    5,
    (n) => 'Ogni 12 s arresti i nemici entro 20 m per ' + dec(n * 1.2) + ' s. Boss al 20%',
  ],
].map(([id, n, max, rarity, info]) => [id, n, max, rarity, id, info]);

// Icone vettoriali per le carte, le ricompense e il riepilogo di fine partita.
export const SEGNI = {
  canguro:
    'M4 36Q20 35 20 22L28 9 24 4 30 7 31 3 34 10 43 15 36 18 31 15 30 23 37 26 38 31M30 23Q34 35 25 36V42H37M24 28L15 38 19 43H10',
  piccione:
    'M3 36L15 29 6 7Q23 10 28 26Q29 8 40 17L45 21 39 22Q36 42 15 36L7 42ZM34 18H35M11 18L22 25M14 25L21 29',
  furia:
    'M5 29L8 17 15 10 17 15 24 8 25 13 33 12 39 25 44 28V34H32L22 38 9 35ZM26 22H28M36 32Q25 35 24 25M12 36V42M27 38V42M7 24L3 18',
  lava: 'M2 38H46M5 43H28M35 43H40M14 32L24 21 28 24 42 12 35 5 26 15 18 11 11 23ZM8 33Q2 29 5 22M18 32L23 28M36 31L43 21 44 30',
  campo: 'M5 8V25a19 18 0 0 0 38 0V8H32V25a8 7 0 0 1-16 0V8ZM5 17H16M32 17H43M24 4L19 13 24 21 29 13Z',
  domino:
    'M3 9h10v31H3ZM17 40l2-28 9 1-2 27ZM29 32l8-14 8 4-9 14ZM3 25H13M19 26H27M8 15V16M8 35V36M34 40H45',
  tornado:
    'M9 16C-3 10 13 4 30 6S48 17 28 17 6 12 19 11 41 12 40 20 8 28 6 20M36 25Q27 35 12 27M28 34L20 43 17 35',
  rimpallo: 'M4 7L15 37 26 10 36 29M30 26L36 30 39 21M5 41H44M18 5H34M42 14a3 3 0 1 0 .01 0',
  colesterolo: 'M16 17Q26 13 39 21L44 39H4L9 20ZM20 21H28L33 31H15ZM17 10A7 7 0 1 1 31 10M24 24V27',
  digestione:
    'M19 4V17Q20 23 28 15C44 6 49 37 30 40 22 41 18 32 13 38L11 44M5 42Q6 30 14 28C21 26 12 21 12 15V4M30 21L25 28H31L27 35',
  vampiro: 'M4 14Q14 7 24 13 38 7 44 14L38 30 32 17H16L10 30ZM17 17V23H31V17M24 29Q15 42 24 43T24 29Z',
  colazione: 'M5 17H33V29Q33 37 19 37T5 29ZM33 19Q48 15 42 26L34 29M4 42H39M12 4V11M7 8H17M22 8H32M27 4V12',
  senso:
    'M3 25Q23 1 45 25 24 49 3 25ZM24 16a9 9 0 1 1-.1 0M24 21V25M24 29V29.3M11 10L8 6M37 10L40 6M24 9V3',
  zeus: 'M3 13L18 20 14 25 4 22M45 13L30 20 35 25 44 22M28 4L15 26H23L19 44 35 20H26ZM7 30L14 32M39 31L32 33',
  gelo: 'M24 4V44M7 14L41 34M41 14L7 34M17 6L24 13 31 6M17 42L24 35 31 42M7 22L16 19 14 10M34 38L32 29 41 26M7 26L16 29 14 38M34 10L32 19 41 22',
  quantica:
    'M4 16L9 8 33 4 42 12 38 25 12 29 4 24ZM10 34L32 31 44 23 42 36 14 43 7 40M14 17L18 14M23 22L27 17M31 13L34 11',
  genetica: 'M7 4C5 26 45 21 41 44M41 4C45 26 5 21 7 44M9 10H39M15 17H33M15 31H33M9 38H39',
  reddito: 'M4 23L24 5 44 23M10 19V42H38V19M29 24H21Q17 27 21 30H27Q32 33 27 36H19M24 21V39',
  favore: 'M6 6H33V26L22 32 14 27H6ZM11 12H27M11 18H21M25 32V44L33 38 41 44V32M33 17a9 9 0 1 0 .1 0',
  valeri: 'M4 18L10 6H38L44 18Q38 28 31 18 25 28 18 18 10 28 4 18M8 24V42H40V24M16 27L24 37 32 27',
  sagre:
    'M4 5Q24 23 44 5M6 8L5 20 16 14M19 14L24 25 29 14M32 14L43 20 42 8M12 43V32M7 33Q12 24 17 33M23 29H41L38 42H26ZM31 29V41',
  capobranco: 'M4 14L13 22 24 6 35 22 44 14 39 35H9ZM10 41H38M24 19L20 26 24 31 28 26Z',
  commerciale:
    'M5 40L17 29 24 34 42 16M32 16H42V26M3 27L9 22M17 4a10 10 0 1 0 .1 0M21 10H15L14 14H20L19 18H13M17 8V20',
  sfogo:
    'M22 3L29 14 43 9 37 21 46 28 34 31 36 44 23 36 13 44 12 32 3 28 11 20 5 9 18 14ZM22 17L23 26H25L26 17ZM24 30V31',
  gorgonzola:
    'M4 24L30 12Q42 15 44 22V38H4V24H44M12 30a2 2 0 1 0 .01 0M26 33a3 3 0 1 0 .01 0M37 28V30M9 16Q16 12 11 5M19 13Q25 9 20 3M28 18H32',
  parete:
    'M35 3V45M44 9H36M44 22H35M44 35H36M23 4a4 4 0 1 0 .1 0M23 15L14 27 7 27 4 39M14 27L28 32 27 43M7 21L13 15 22 17 29 23 31 16',
  molla: 'M11 8H37M12 39H36M4 23L28 11Q42 7 38 15L12 30Q6 32 9 24L33 19Q45 17 39 26L16 37M6 44H42',
  luna: 'M36 35C17 34 11 16 21 5A20 20 0 1 0 36 35ZM34 5L37 13 45 16 37 19 34 28 31 19 23 16 31 13Z',
  candela:
    'M13 24H35V44H13ZM24 24V18C8 17 24 2 24 2S39 16 24 18M18 24V32M29 24V29M6 17L3 15M41 17L45 15M24 29V40M19 34H29',
  forno:
    'M4 39V24Q4 8 24 8T44 24V39ZM12 39V26Q12 16 24 16T36 26V39M23 36Q12 32 24 22 35 32 23 36ZM24 8V16M8 16L15 21M40 16L33 21M4 28H12M44 28H36',
  falco:
    'M3 8L19 16 27 24 38 15 45 17 39 23 30 35 16 43 20 33 7 28 17 26 5 18ZM10 15L22 23M24 28L16 31M34 23H35',
  diluvio:
    'M9 24C-2 19 7 8 13 12 16 0 35 2 35 12 46 10 47 23 38 24ZM14 29L8 39M24 29L16 43M34 29L28 39M42 29L34 43',
};
