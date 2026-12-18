import { identita, incidi, avvisi } from './Identita.js';
import { emblema } from './Emblema.js';
import { CanvasTexture, DataTexture, SRGBColorSpace } from 'three';
import { MARCA, MOTTO, PESO, VARIANTI } from './Ricette.js';

const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const A = [
  '0001101',
  '0011001',
  '0010011',
  '0111101',
  '0100011',
  '0110001',
  '0101111',
  '0111011',
  '0110111',
  '0001011',
];
const tab = [
  'AAAAAA',
  'AABABB',
  'AABBAB',
  'AABBBA',
  'ABAABB',
  'ABBAAB',
  'ABBBAA',
  'ABABAB',
  'ABABBA',
  'ABBABA',
];
function ean13(num) {
  const flip = (a) => [...a].map((s) => (s === '0' ? '1' : '0')).join('');
  const mode = tab[num[0]];
  let r = '101';
  for (let i = 1; i <= 6; i++)
    r += mode[i - 1] === 'A' ? A[num[i]] : flip([...A[num[i]]].reverse().join(''));
  r += '01010';
  for (let i = 7; i < 13; i++) r += flip(A[num[i]]);
  return r + '101';
}
const titolo = 'barlow-condensed, Impact, sans-serif';
const mono = 'ibm-plex-mono,monospace';
export function disegna(w, variante = 0, n = 1024, soloStrumenti = false) {
  const c = typeof document === 'object' ? document.createElement('canvas') : new OffscreenCanvas(n * 2, n);
  c.width = n * (soloStrumenti ? 1 : 3);
  c.height = n;
  const g = c.getContext('2d', { alpha: false });
  g.scale(n / 1024, n / 1024);
  const [stile, bg, fg] = VARIANTI[variante],
    rosso = hex(bg),
    avorio = hex(fg);
  const { divisione, modello, prod, avviso } = identita(w);
  const carta = w.key === 'vinsanto' ? '#ead7ad' : '#fff0cd',
    bruno = '#34251e',
    oro = '#ceab62',
    verde = '#23583c';
  const box = (x, y, l, h, co) => {
    g.fillStyle = co;
    g.fillRect(x, y, l, h);
  };
  const testo = (t, x, y, size, co, limit = 962, align = 'center', font = titolo) => {
    g.textAlign = align;
    g.font = '700 ' + size + 'px ' + font;
    g.fillStyle = co;
    g.fillText(t, x, y, limit);
  };
  const dot = (x, y, r, co) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = co;
    g.fill();
  };
  if (soloStrumenti) {
    emblema(w, g, box, testo, dot, mono);
    return c;
  }
  const label = w.key === 'parmigiano' ? 'Forma di parmigiano' : w.name;
  const no = String(w.number).padStart(2, '0');
  box(0, 0, 2048, 1024, carta);
  for (const x of [0, 1024]) {
    box(x, 0, 1024, 230, rosso);
    box(x, 15, 1024, 5, oro);
    box(x, 196, 1024, 5, oro);
    testo('LUCO   •   1974', x + 512, 58, 31, avorio, 765, 'center', mono);
    testo(MARCA, x + 512, 166, 122, carta);
    for (const side of [-1, 1]) {
      g.save();
      g.translate(x + 512 + side * 372, 139);
      g.rotate(side * 0.24);
      box(-2, -96, 4, 134, oro);
      for (let j = 0; j < 6; j++)
        for (const i of [-1, 1]) {
          g.beginPath();
          g.ellipse(i * 11, 18 - j * 19, 7, 17, i * 0.65, 0, Math.PI * 2);
          g.fillStyle = avorio;
          g.fill();
        }
      g.restore();
    }
  }
  box(0, 211, 1024, 813, avorio);
  box(18, 230, 988, 772, rosso);
  box(26, 238, 972, 756, carta);
  box(36, 248, 952, 736, oro);
  box(39, 251, 946, 730, carta);
  for (const [i, a] of [verde, carta, '#b42624'].entries()) box(326 + i * 124, 258, 124, 15, a);
  testo(('DISPENSA ' + divisione).toUpperCase(), 512, 320, 40, bruno, 858);
  // Una piccola xilografia del Mugello, fra i testi variabili.
  dot(516, 427, 83, '#deb45d');
  for (let k = 0; k < 3; k++) {
    g.beginPath();
    g.moveTo(118, 505);
    for (let i = 118; i <= 906; i += 6)
      g.lineTo(i, 438 + 19 * k + 22 * Math.sin(i * 0.019 + k) + 6 * Math.cos(i * 0.028));
    g.lineTo(906, 505);
    g.closePath();
    g.fillStyle = ['#b0ab74', '#78815c', verde][k];
    g.fill();
  }
  box(415, 423, 175, 64, '#eece8f');
  box(520, 367, 40, 104, '#d4ae71');
  for (const [x, y, width] of [
    [396, 412, 213],
    [510, 354, 60],
  ]) {
    box(x, y, width, 14, '#8c482c');
    for (let j = 1; j <= 4; j++) box(x + (width * j) / 5 - 5, y + 26, 10, 19, bruno);
  }
  for (let i = 0; i < 10; i++) {
    const x = i < 5 ? 216 + i * 34 : 640 + (i - 5) * 34,
      h = 61 + 48 * Math.sin(2.03 * i);
    g.beginPath();
    g.ellipse(x, 472 - h / 2, 12, h / 2, 0, 0, 7);
    g.fillStyle = verde;
    g.fill();
  }
  box(109, 502, 805, 6, verde);
  testo(label.toLocaleUpperCase('it-IT'), 512, 650, label.length > 19 ? 117 : 145, rosso, 900);
  testo('N° ' + no + '   /   ' + modello, 512, 718, 45, bruno, 878, 'center', mono);
  box(46, 748, 930, 109, rosso);
  testo(
    (w.key === 'vinsanto'
      ? 'ANNATA 2011   •   '
      : w.key === 'mortadella'
        ? 'IGP   /   € 18,90 al kg   •   '
        : '') + stile.toUpperCase(),
    512,
    826,
    68,
    carta,
    860,
  );
  testo('Peso netto ' + PESO(w.grams) + '    •    ' + w.batch, 512, 914, 42, bruno, 874, 'center', mono);
  testo(w.key === 'mortadella' ? 'Indicazione Giocosamente Protetta' : MOTTO, 512, 962, 33, verde);
  g.translate(1024, 0);
  testo(label, 50, 282, 72, rosso, 916, 'left');
  testo('Ingredienti', 50, 340, 39, bruno, 880, 'left');
  testo(w.ingredients, 50, 392, 45, bruno, 914, 'left');
  box(48, 422, 918, 4, bruno);
  testo(avvisi[1], 50, 472, 35, bruno, 922, 'left');
  testo(avviso, 50, 514, 35, bruno, 922, 'left');
  testo(avvisi[(w.number * 3 + 7) % 10], 50, 556, 35, bruno, 922, 'left');
  const t = w.nutrition,
    righe = [
      ['Valori nutrizionali', '100 g'],
      ['Energia', t.kcal + ' kcal'],
      ['Grassi', t.fat + ' g'],
      ['Carboidrati', t.carbs + ' g'],
      ['Proteine', t.protein + ' g'],
    ];
  for (const [i, [key, value]] of righe.entries()) {
    box(50, 594 + 51 * i, 455, 51, i === 0 ? bruno : i % 2 ? '#efdaaa' : carta);
    testo(key, 64, 632 + 51 * i, 34, i === 0 ? carta : bruno, 270, 'left');
    testo(value, 490, 632 + 51 * i, 33, i === 0 ? carta : bruno, 160, 'right', mono);
  }
  box(535, 593, 431, 257, '#fffbef');
  for (const [i, b] of [...ean13(w.barcode)].entries()) if (b === '1') box(560 + 4 * i, 612, 4, 162, bruno);
  testo(w.barcode, 752, 826, 41, bruno, 393, 'center', mono);
  testo('LOTTO ' + w.batch + '   •   SERIE ' + w.serial, 50, 910, 38, bruno, 919, 'left', mono);
  testo('Prod. ' + prod + '   Scad. ' + w.date, 50, 969, 38, rosso, 755, 'left', mono);
  testo('♻  PAP 22', 878, 969, 38, verde, 170);
  g.translate(1024, 0);
  if (w.gruppo) {
    emblema(w, g, box, testo, dot, mono);
  } else incidi(w, g, box, testo, dot, mono);
  return c;
}

let minimal;
export function etichetta(w, variante, n) {
  if (typeof document === 'undefined' && typeof OffscreenCanvas === 'undefined') {
    if (!minimal) {
      minimal = new DataTexture(new Uint8Array([229, 191, 133, 255]), 1, 1);
      minimal.needsUpdate = true;
    }
    return minimal;
  }
  const tex = new CanvasTexture(disegna(w, variante, n));
  tex.colorSpace = SRGBColorSpace;
  tex.name = w.serial + ' · ' + VARIANTI[variante][0];
  tex.anisotropy = 4;
  return tex;
}
