import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LISTINO, VARIANTI } from '../../src/dispensa/Ricette.js';
import { prepara } from '../../src/dispensa/Stampi.js';
import { M } from '../../src/dispensa/Impasto.js';
import { GRIPS } from '../../src/sistemi/AnimationController.js';
import rilievi from './rilievi.json' with { type: 'json' };
const [bvh, frame, out, fase = 'Prima'] = process.argv.slice(2);
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const banco = read(bvh),
  foto = read(frame);
const nomi = Object.keys(M);
mkdirSync(out, { recursive: true });
const righe = [];
function misura(w, lod) {
  const { parts, grip, end } = prepara(w, lod);
  const parti = parts
    .map((p, i) => {
      if (!p) return;
      const stili = new Set();
      for (let j = 3; j < p.col.length; j += 4) stili.add(nomi[p.col[j]]);
      return {
        n: i,
        triangoli: p.idx.length / 3,
        stili: [...stili],
        pivot: p.pivot.map((x) => +x.toFixed(3)),
      };
    })
    .filter(Boolean);
  return { lod, grip, end, triangoli: parti.reduce((s, a) => s + a.triangoli, 0), parti };
}
for (const w of LISTINO) {
  const a = banco.find((b) => b.chiave === w.key);
  if (!a || a.id !== w.id) throw Error(w.name);
  const { parti } = a,
    f = foto.filter((r) => r.id === w.id);
  const [v, esame, piano] = rilievi[w.number - 2];
  const [geometria, estetica, materiali, riconoscibilita, integrazione] = [...v].map(Number);
  const profili = [0, 1, 2].map((l) => misura(w, l));
  const arr = (k) => parti.reduce((n, p) => n + p[k], 0);
  const materialiFisici = [...new Set(parti.flatMap((p) => p.materiali))];
  const statistiche = {
    geometrie: parti.length,
    shader: 1,
    superfici: materialiFisici.length,
    triangoli: arr('triangoli'),
    vertici: arr('vertici'),
    degeneri: arr('degeneri'),
    normaliNulle: arr('normaliNulle'),
    normaliDaRivedere: arr('versoOpposto'),
    facceRipetute: arr('facceRipetute'),
    verticiIdentici: arr('verticiIdentici'),
    bordiAperti: arr('bordiAperti'),
    bordiMultipli: arr('bordiMultipli'),
    componenti: a.componenti.length,
    duplicati: a.duplicati,
    intersezioniBVH: a.incastri.length,
    traParti: a.traGruppi.length,
    distacchi: a.distacchi.length,
    oltre3mm: a.distacchi.filter((d) => d.mm > 3).length,
  };
  const schermate = f.map((r, i) => ({
    stato: ['riposo', 'ispezione', 'rifornimento', 'mira'][i],
    distCamera: +r.minD.toFixed(2),
    verticiDietroNear: r.clipped,
    raggioCentrale: +r.closest.toFixed(4),
    nascosta: i === 3 && !!w.zoom,
    verticiCentrali: r.h,
    assetto: r.cam,
  }));
  const r = {
    numero: w.number,
    id: w.id,
    chiave: w.key,
    nome: w.name,
    famiglia: w.family,
    classe: w.throwable
      ? 'Lanciabile'
      : w.melee
        ? 'Mischia'
        : w.oneUse
          ? 'Mitologica'
          : w.zoom
            ? 'Precisione'
            : w.compact
              ? 'Corta'
              : 'Lunga',
    rarita: w.rarity,
    disponibilita: w.place ?? 'Tavole di partita',
    usi: [
      'Armeria',
      'Anteprima menu',
      'FPS',
      'Remoto',
      'A terra',
      'Icona zaino',
      ...(w.throwable ? ['In volo'] : []),
    ],
    varianti: VARIANTI.map((v) => v[0]),
    origine: a.origine,
    dimensioni: a.dimensioni,
    polsi: GRIPS[w.key].slice(0, 2),
    materialiFisici,
    statistiche,
    schermate,
    profili,
    diagnosi: a.distacchi,
    valutazionePrima: { geometria, estetica, materiali, riconoscibilita, integrazione },
    esame,
    piano,
  };
  righe.push(r);
}
if (righe.length !== 84 || righe.some((r) => r.chiave === 'pistacchio')) throw Error('Inventario');
writeFileSync(join(out, fase + '.json'), JSON.stringify(righe, null, 1));
const cols = righe.map((a) => ({
  n: a.numero,
  id: a.id,
  chiave: a.chiave,
  Articolo: a.nome,
  Famiglia: a.famiglia,
  Tipologia: a.classe,
  Varianti: a.varianti.join(' / '),
  ...a.statistiche,
  XYZ_mm: a.dimensioni.join(' × '),
  origine: a.origine.join(' '),
  pivot_mm: a.profili[0].parti.map((p) => p.n + ' [' + p.pivot.join(', ') + ']').join(' '),
  superficiAttive: a.materialiFisici.join(', '),
  presaDX: a.polsi[0],
  presaSX: a.polsi[1],
  triCompagno: a.profili[1].triangoli,
  triTerra: a.profili[2].triangoli,
  clipping: a.schermate.map((x) => x.verticiDietroNear).join('/'),
  centroFPS: a.schermate[0]?.verticiCentrali,
  ...Object.fromEntries(Object.entries(a.valutazionePrima).map(([k, v]) => ['Prima ' + k, v])),
  esame: a.esame,
  intervento: a.piano,
}));
const csv = [Object.keys(cols[0]), ...cols.map((a) => Object.values(a))]
  .map((row) => row.map((v) => '"' + ('' + v).replaceAll('"', '""') + '"').join(';'))
  .join('\r\n');
writeFileSync(join(out, fase + '.csv'), '\ufeff' + csv + '\r\n');
console.log(
  righe.length,
  'articoli',
  righe.reduce((s, w) => s + w.statistiche.triangoli, 0),
  'triangoli',
  foto.length,
  'immagini',
);
