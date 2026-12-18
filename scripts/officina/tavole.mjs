// Tutte le immagini provengono dai due renderer. Il montaggio cambia
// unicamente la dimensione ed esegue il lettering all'esterno delle viste.
import sharp from 'sharp';
import { join } from 'node:path';
import { copyFile, readFile, writeFile, mkdir } from 'node:fs/promises';
import { FOOD } from '../../src/sistemi/Dispensa.js';
import { identita } from '../../src/dispensa/Identita.js';
const [radice, uscita, ...numeri] = process.argv.slice(2);
const D = (...p) => join(radice, ...p),
  U = (...p) => join(uscita, ...p);
const archivio = process.env.FOTO || 'FPS';
const sfondo = '#eeece4',
  verde = '#113932',
  nero = '#142721',
  ruggine = '#b1411c',
  ambra = '#f9c24c';
const pad = (i) => String(i).padStart(2, '0');
const escape = (x) => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const testo = (x, y, a, size = 28, c = nero, weight = 700, anchor = 'start', mono = false) =>
  `<text x="${x}" y="${y}" font-family="${mono ? 'Courier New,monospace' : 'Helvetica Neue,Arial,sans-serif'}" font-size="${size}" font-weight="${weight}" fill="${c}" text-anchor="${anchor}">${escape(a)}</text>`;
const riga = (x, y, w, h = 2, c = verde) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const immagine = (width, height, svg) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${svg}</svg>`);

const fotogrammi = JSON.parse(await readFile(D(archivio, 'analisi.json')));
const copia = async (src, dest) => {
  await copyFile(src, dest);
  return dest;
};
function testa(w, width) {
  const { divisione, modello } = identita(w);
  return (
    riga(0, 0, width, 15) +
    riga(42, 49, 15, 97, verde) +
    riga(57, 49, 8, 97, ruggine) +
    testo(85, 102, 'DISPENSA™', 59, verde, 900) +
    testo(86, 146, divisione.toUpperCase(), 25, verde, 700, 'start', true) +
    riga(526, 49, 2, 97, '#8f9890') +
    testo(
      569,
      80,
      'CATALOGO TECNICO   /   SERIE 18   •   LUCO DI MUGELLO',
      24,
      ruggine,
      700,
      'start',
      true,
    ) +
    testo(566, 147, w.name, Math.min(59, Math.floor((width - 1375) / (0.54 * w.name.length))), nero, 700) +
    testo(width - 268, 83, modello, 27, nero, 700, 'end', true) +
    testo(width - 268, 133, w.serial, 28, verde, 500, 'end', true) +
    riga(width - 218, 45, 176, 107, verde) +
    testo(width - 130, 127, pad(w.number), 79, ambra, 700, 'middle', true)
  );
}
const descr = [
  'Frontale',
  'Posteriore',
  'Fianco sinistro',
  'Fianco destro',
  'Superiore',
  'Inferiore',
  'Tre quarti anteriore',
  'Tre quarti posteriore',
  'Prima persona',
  'Terza persona',
  'Rifornimento',
  'Ispezione',
];
for (const f of ['Tavole', 'Album', 'Confronti', 'Piccole']) await mkdir(U(f), { recursive: true });
async function piazza(input, left, top, width, height) {
  return {
    left,
    top,
    input: await sharp(input)
      .resize(width, height, { fit: 'contain', background: '#1a2226' })
      .removeAlpha()
      .raw()
      .toBuffer(),
    raw: { width, height, channels: 3 },
  };
}
async function stampa(width, height, svg, pezzi, output) {
  const jpg = await sharp({ create: { width, height, channels: 3, background: sfondo } })
    .composite([...pezzi, { input: immagine(width, height, svg), left: 0, top: 0 }])
    .jpeg({ quality: 93, chromaSubsampling: '4:4:4', mozjpeg: false })
    .toBuffer();
  await writeFile(output, jpg);
  return jpg;
}
for (const w of [...FOOD].sort((a, b) => a.number - b.number)) {
  const n = w.number,
    s = pad(n);
  if (numeri.length && !numeri.includes(String(n))) continue;
  const rel = U('Album', s);
  await mkdir(rel, { recursive: true });
  const C = join.bind(null, rel);
  const an = fotogrammi.filter((x) => x.numero === n);
  const sede = an.find((o) => o.i === 2).a;
  const fase = Math.round(100 * (w.renewable ? sede.reload : 1 - sede.maintenance));
  const ispezione = Math.round(100 * (1 - an.find((o) => o.i === 1).a.inspect));
  // Per gli oggetti bassi o impugnati a una sola mano l'angolo alto
  // svela la presa e il contenuto che il polso nasconde dal fianco.
  const varia = [0, 7, 8]
    .map((i) => D('Terza', n + '-' + i + '.webp'))
    .concat([0, 1].map((i) => D('Alto', n + '-' + i + '.webp')));
  const scelta =
    n === 5
      ? 2
      : [55, 56, 58, 59, 61, 69, 73].includes(n)
        ? 3
        : [57, 60, 62, 64, 70, 81, 85].includes(n)
          ? 4
          : 0;
  const terza = [varia[scelta], ...varia.filter((v, j) => j !== scelta)];
  const a = Array.from({ length: 8 }, (_, i) => D('CatalogoFinale', n + '-' + i + '.jpg'));
  a.push(
    D(archivio, w.id + '-0.webp'),
    terza[0],
    D(archivio, w.id + '-2.webp'),
    D(archivio, w.id + '-1.webp'),
    ...terza.slice(1),
  );
  const nomi = await Promise.all(a.map((p, i) => copia(p, C(pad(i) + (i < 8 ? '.jpg' : '.webp')))));
  const vecchi = await Promise.all([
    copia(D('comparap', n + '-7.jpg'), C('prima.jpg')),
    copia(D('Prima', w.id + '-0.webp'), C('prima.webp')),
  ]);
  const pezzi = [];
  const width = 3220,
    height = 1914,
    m = 42,
    dx = 790,
    dy = 600,
    tw = 766;
  let svg = testa(w, width);
  for (let i = 0; i < 12; i++) {
    const y = 192 + Math.floor(i / 4) * dy,
      x = m + (i % 4) * dx,
      th = i >= 8 ? 431 : 527;
    pezzi.push(await piazza(nomi[i], x, y, tw, th));
    const base = y + th + 41;
    const titolo = i === 10 && !w.renewable ? 'Manutenzione' : descr[i];
    svg += testo(x, base, pad(i + 1), 28, ruggine, 700, 'start', true) + testo(x + 62, base, titolo, 30);
    const nota =
      i < 6
        ? 'ORTO'
        : i < 8
          ? 'PROSP'
          : i === 8
            ? 'RIPOSO'
            : i === 9
              ? 'SQUADRA'
              : (i === 10 ? fase : ispezione) + '%';
    svg += testo(x + tw, base, nota, 23, verde, 700, 'end', true);
  }
  svg += riga(m, 1885, width - 2 * m, 2);
  const foglio = await stampa(width, height, svg, pezzi, U('Tavole', s + '.jpg'));
  await sharp(foglio)
    .resize(974)
    .jpeg({ quality: 90 })
    .toFile(U('Piccole', s + '.jpg'));
  const W = 2408,
    H = 1814;
  let et = testa(w, W),
    p = [];
  for (let i = 0; i < 2; i++) {
    const x = m + i * 1174;
    et +=
      riga(x, 190, 1150, 66, i ? verde : '#494c46') +
      testo(
        x + 24,
        235,
        i ? 'DOPO    /    SERIE 18' : 'PRIMA    /    SERIE 17',
        31,
        '#fff6e0',
        700,
        'start',
        true,
      );
    p.push(await piazza(i ? nomi[7] : vecchi[0], x, 256, 1150, 815));
    p.push(await piazza(i ? nomi[8] : vecchi[1], x, 1090, 1150, 647));
  }
  et +=
    testo(
      m,
      1782,
      'Vista di studio e riposo in gioco    /    inquadratura nativa di ciascuna versione',
      25,
      verde,
      500,
    ) + testo(W - m, 1782, w.serial, 25, verde, 700, 'end', true);
  await stampa(W, H, et, p, U('Confronti', s + '.jpg'));
  console.log(s, w.key, fase, ispezione);
}
