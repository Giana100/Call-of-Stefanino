// La data, lo stabilimento e i valori appartengono al mondo del gioco.
const divisioni = [
  [
    'Forneria',
    'rigatoni pastina tortello olio guidato quattordici lasagna filone panettone pane schiaccio pizza undici mattarello pala grissini balestra forno',
  ],
  ['Precision', 'cannolo doppi cantucci occhio magnum pepe cucchiaio padella'],
  [
    'Heavy Industries',
    'fune cacciucco nduja zuppa prosciutto salame cinque mortadella cinta brodo cinghiale',
  ],
  ['Dairy Systems', 'yogurt reggiano gelato gorgonzola mozzarella burrata pecorino parmigiano'],
  ['Agritech', 'ceci spicchi uvetta mulino fagioli popcorn miele uovo farina anguria fionda'],
  ['Beverage Division', 'spuma cavatappi vinsanto balsamico caffe prosecco lambrusco gazzosa chianti'],
];
const perChiave = new Map(divisioni.flatMap(([d, lista]) => lista.split(' ').map((k) => [k, d])));
export const avvisi = [
  'Può contenere tracce di nocciole e cattive decisioni.',
  'Prodotto nello stabilimento di Luco di Mugello.',
  'Aprire preferibilmente lontano da Stefanino.',
  'Conservare in luogo fresco e asciutto.',
  'Non utilizzare come alimento durante il combattimento.',
  'Controllo qualità effettuato da Jimmy.',
  'La direzione declina ogni responsabilità.',
  'Approvato dal Valeri.',
  '100% ingredienti di dubbia provenienza.',
  'Senza olio di palma.',
];
export function identita(w) {
  const divisione = perChiave.get(w.key) || 'Experimental';
  const codici = {
    mortadella: 'MORTADELLA-12',
    uvetta: 'UV-48',
    vinsanto: 'RISERVA-2011',
    filone: 'FILO-38',
    pizza: 'TIZZONE-56',
    schiaccio: 'EVO-55',
    cantucci: 'BI-SCOTTO-25',
  };
  const modello =
    codici[w.key] || w.key.toUpperCase().slice(0, 9) + '-' + String(w.number).padStart(2, '0');
  const prod = w.date.slice(0, 6) + (Number(w.date.slice(-4)) - 1);
  const lotto = w.batch;
  const avviso = avvisi[(w.number * 3) % 10];
  return { divisione, modello, prod, lotto, avviso };
}
export const targaSalumi = [
  'DISPENSA™',
  'Divisione Salumi Strategici',
  'Modello MORTADELLA-12',
  'Peso netto 12.000 g',
  'Conservare tra 0 °C e 4 °C',
  'Uso esclusivamente alimentare',
];

export function incidi(w, g, box, testo, dot, mono) {
  const { divisione, modello, avviso } = identita(w);
  const oro = '#edcf92',
    nero = '#1e2526',
    avorio = '#fff4da';
  const morta = w.key === 'mortadella',
    vino = w.key === 'vinsanto';
  const righe = morta
    ? targaSalumi
    : [
        'DISPENSA™',
        'Divisione ' + divisione,
        'Modello ' + modello,
        'Peso netto ' + w.grams.toLocaleString('it-IT') + ' g',
        vino ? 'Vendemmia del 2011  •  Caratello 08' : 'Lotto ' + w.batch + '   •   ' + w.serial,
        'Uso esclusivamente alimentare',
      ];
  box(0, 0, 1024, 1024, nero);
  box(14, 14, 996, 512, oro);
  box(19, 19, 986, 502, nero);
  for (let i = 0; i < righe.length; i++) {
    const y = [122, 192, 298, 365, 429, 492][i];
    const s = [102, 52, 57, 50, 47, 44][i];
    for (const d of [3, 0])
      testo(
        righe[i],
        512,
        y + d,
        s,
        d ? '#0a0b09' : i < 2 ? oro : avorio,
        842,
        'center',
        i >= 2 ? mono : undefined,
      );
  }
  box(60, 217, 904, 4, oro);
  dot(238, 782, 234, '#801d21');
  dot(238, 782, 217, oro);
  dot(238, 782, 204, '#7b1926');
  for (let j = 0; j < 48; j++) {
    const a = (j * Math.PI) / 24;
    dot(238 + 189 * Math.cos(a), 782 + 189 * Math.sin(a), 4, oro);
  }
  testo(morta ? 'SALUMI' : vino ? 'RISERVA' : 'GARANZIA', 238, 711, 47, oro, 245);
  testo(morta ? 'IGP' : vino ? '2011' : 'LUCO', 238, 843, 137, avorio, 335);
  testo(morta ? 'DEL MUGELLO' : 'DAL 1974', 238, 899, 39, oro, 249);
  box(480, 544, 544, 226, '#ffc83c');
  testo('▲  ATTENZIONE', 752, 625, 65, nero, 486);
  testo(avviso, 752, 684, 41, nero, 490);
  testo('OFFICINE  /  LUCO  •  ' + w.number, 752, 733, 29, nero, 480, 'center', mono);
  box(480, 772, 544, 252, '#ece1c1');
  testo(morta ? '€ 18,90 / kg' : vino ? '11   •   ANNI' : 'N° ' + w.serial, 753, 883, 93, nero, 456);
  testo(morta ? 'SCAD.  ' + w.date : 'LOTTO   ' + w.batch, 753, 963, 46, nero, 464, 'center', mono);
}
