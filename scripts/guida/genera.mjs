// Atlante facoltativo, separato dalla partita per non anticipare le scoperte.
// Tutto il testo di gioco e i ritratti provengono dagli archivi pubblicati.
import { COOP, CARDS } from '../../src/sistemi/PowerUpManager.js';
import { COMBINAZIONI } from '../../src/sistemi/SynergyManager.js';
import { BOSCAIOLI, GRADO, COLORI } from '../../src/boscaioli/Nomi.js';
import { CIMELI } from '../../src/alba/Cimeli.js';
import { DONI } from '../../src/alba/Doni.js';
import { TRAMONTO } from '../../src/alba/Tempo.js';
import { RARITIES } from '../../src/sistemi/bilanciamento.js';
import { icon } from '../../src/sistemi/Emblemi.js';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { INCARICHI, PREMI } from '../../src/alba/Occasioni.js';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const qui = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(qui, '../..');
const dove = resolve(process.argv[2] || 'dist/taccuino');
mkdirSync(dove, { recursive: true });
const file = (p) => readFileSync(join(qui, p), 'utf8');
const font = (f, n, w) =>
  `@font-face{font-family:'${n}';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(join(root, 'node_modules/@fontsource', f, 'files', f + '-latin-' + w + '-normal.woff2')).toString('base64')}) format('woff2')}`;
const tipografia =
  font('barlow-condensed', 'Titoli', 800) +
  font('barlow', 'Testi', 500) +
  font('barlow', 'Testi', 700) +
  font('ibm-plex-mono', 'Dati', 600);
const raw = gunzipSync(readFileSync(join(root, 'assets/boscaioli/compagnia.bin')));
const end = 8 + raw.readUInt32LE(4);
const { schede } = JSON.parse(raw.subarray(8, end));
const ritratto = (c) => {
  const trovato = schede.find((s) => s.id === c.id);
  assert.equal(trovato.nome, c.nome);
  const [offset, size] = trovato.png;
  const img = raw.subarray(end + offset, end + offset + size);
  assert.equal(img.toString('ascii', 8, 12), 'WEBP');
  return 'data:image/webp;base64,' + img.toString('base64');
};
const vincoli = {
  libero: 'Chiedi aiuto quando sei vicino.',
  aiuto: 'Offri 25 Stefanini.',
  quiz: 'Scegli la risposta giusta al suo indovinello.',
  cibo: 'Condividi due porzioni di munizioni.',
  salva: 'Elimina gli infetti nel raggio di 8 metri.',
  missione: 'Accetta la missione ed elimina tre infetti nei paraggi.',
  idromiele: 'Offri un idromiele o paga un giro da 45 Stefanini.',
};
const volti = BOSCAIOLI.map(
  ({
    id,
    nome,
    grado,
    ruolo,
    titolo,
    descrizione,
    passiva,
    speciale,
    tempo,
    requisito,
    frasi,
    durata,
  }) => ({
    id,
    nome,
    grado,
    ruolo,
    titolo,
    descrizione,
    passiva,
    speciale,
    tempo,
    condizione: vincoli[requisito],
    saluto: frasi[3],
    durata,
    foto: ritratto({ id, nome }),
  }),
);
const nuove = new Set(DONI.map((a) => a[0])),
  squadra = new Set(COOP.map((a) => a[0]));
const carte = Object.values(CARDS)
  .map((c) => ({
    id: c.id,
    nome: c.name,
    grado: c.rarity,
    segno: icon(c.icon),
    tipo: nuove.has(c.id)
      ? 'Novità'
      : squadra.has(c.id)
        ? 'Cooperativa'
        : !Number.isFinite(c.max)
          ? 'Maestrie'
          : 'Classiche',
    gradi: Array.from({ length: Number.isFinite(c.max) ? c.max : 10 }, (_, i) => c.detail(i + 1)),
  }))
  .sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
const oggetti = CIMELI.map(({ id, name, rarity, max, description, icon: i }) => ({
  id,
  nome: name,
  grado: rarity,
  max,
  descrizione: description,
  segno: icon(i),
}));
const conosci = Object.fromEntries([...carte, ...oggetti].map((c) => [c.id, c]));
const coppie = COMBINAZIONI.map(({ name, left, right, description, icon: i }) => ({
  nome: name,
  a: conosci[left].nome,
  b: conosci[right].nome,
  descrizione: description,
  segno: icon(i),
}));
const eventi = INCARICHI.map((o) => ({ ...o, ricompensa: PREMI[o.premio] }));
const fasi = TRAMONTO.map((o, i) => ({
  ...o,
  ora: i === 8 ? '15+' : String(Math.floor(o.at / 60)).padStart(2, '0') + ':00',
}));
const dati = {
  volti,
  carte,
  oggetti,
  coppie,
  eventi,
  fasi,
  gradi: GRADO,
  colori: COLORI,
  rarita: RARITIES.map((r) => r.name),
};
assert(
  volti.every((o) => o.condizione && o.saluto) &&
    carte.every((c) => c.gradi.every((s) => s && !/NaN|undefined/.test(s))),
);
assert.equal(nuove.size, 32);
assert.equal(schede.length, volti.length);

// Elenchi stampabili, con la stessa fonte usata dalle schede del gioco.
function esporta(nome, colonne, righe) {
  const cella = (v) => '"' + String(v).replaceAll('"', '""') + '"';
  const testo = [colonne, ...righe].map((r) => r.map(cella).join(',')).join('\r\n');
  writeFileSync(join(dove, nome), '\ufeff' + testo + '\r\n');
}
esporta(
  'Boscaioli.csv',
  [
    'Nome',
    'Ruolo',
    'Rarità',
    'Durata in secondi',
    'Ingaggio',
    'Passiva',
    'Speciale',
    'Effetto',
    'Ricarica in secondi',
    'Saluto',
  ],
  volti.map((v) => [
    v.nome,
    v.ruolo,
    GRADO[v.grado],
    v.durata,
    v.condizione,
    v.passiva,
    v.titolo,
    v.speciale,
    v.tempo,
    v.saluto,
  ]),
);
esporta(
  'Potenziamenti.csv',
  ['Carta', 'Tipo', 'Rarità', 'Livelli', 'Primo livello', 'Livello massimo o decimo per le maestrie'],
  carte.map((c) => [
    c.nome,
    c.tipo,
    dati.rarita[c.grado],
    c.tipo === 'Maestrie' ? 'Illimitati' : c.gradi.length,
    c.gradi[0],
    c.gradi.at(-1),
  ]),
);
const copertina = join(dove, 'Schermate', 'Valeri.jpg');
const fondo = existsSync(copertina)
  ? 'data:image/jpeg;base64,' + readFileSync(copertina).toString('base64')
  : '';
const risorse = [
  ['Filmati/La_notte_in_un_minuto.mp4', 'La notte in un minuto', '00:58'],
  ['Filmati/Fino_all_alba.mp4', 'La partita completa', '16:27'],
  ['Filmati/Camilla_al_Valeri.mp4', 'Incontro con Camilla', '01:43'],
  ['Filmati/Quattro_salti.mp4', 'Quattro salti, poi cinque', '02:28'],
  ['Collaudo/Verifiche.html', 'Prove e prestazioni', 'Dati'],
  ['Boscaioli.csv', 'Elenco degli alleati', 'CSV'],
  ['Potenziamenti.csv', 'Catalogo delle carte', 'CSV'],
  ['Boscaioli/I_Boscaioli.blend', 'I Boscaioli in Blender', '3D'],
  ['Call_of_Stefanino.html', 'Partita in solitaria', 'HTML'],
].filter(([p]) => existsSync(join(dove, p)));
const html = file('pagina.html')
  .replace('/*testi*/', () => tipografia)
  .replace('/*grafica*/', () => file('stile.css'))
  .replace('/*azione*/', () => file('pagina.js'))
  .replace('/*dati*/', () => JSON.stringify({ ...dati, risorse, fondo }).replaceAll('<', '\\u003c'));
writeFileSync(join(dove, 'Guida.html'), html);
console.log(
  'Taccuino di Luco ·',
  volti.length,
  'ritratti ·',
  carte.length,
  'carte ·',
  coppie.length,
  'sinergie ·',
  Math.round(Buffer.byteLength(html) / 1024),
  'KiB',
);
