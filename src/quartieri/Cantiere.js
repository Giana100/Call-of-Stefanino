import { lanterne } from './Lanterne.js';
import * as T from 'three';
import geo from '../geo.json' with { type: 'json' };
import { Pannello } from './Pannello.js';
import { filari } from './Filari.js';
import { Model } from '../sistemi/Scena.js';
import { velature } from './Velature.js';
import { stampo } from './Stampi.js';

const { abs, min, max, hypot, floor } = Math;
const edifici = new Map(geo.buildings.map((b) => [+b.id, b]));

const profili = new Set([
  'Serramenti',
  'Porte',
  'Insegne',
  'Portoni',
  'Vetro botteghe',
  'Persiane chiuse',
  'Persiane verdi',
  'Persiane in legno',
  'Ferro',
  'Dettagli',
  'Arredo',
  'Siepe',
  'Fiori',
  'Vasi',
  'Infissi',
  'Loggiato',
  'Fioriere',
  'Ringhiere',
  'Vetrine',
]);
export function asse(id, lato = 0) {
  const b = edifici.get(+id);
  const [x, z] = b.p[lato],
    [X, Z] = b.p[lato + 1];
  const l = hypot(X - x, Z - z);
  if (!l) throw Error('Lato privo di lunghezza ' + id);
  const m = (X - x) / l,
    n = (z - Z) / l;
  return { id, lato, x, z, l, m, n, h: b.h };
}

function dentro(a, x, y, z) {
  if (y < a.low || y > a.high || x < a.x0 || x > a.x1 || z < a.z0 || z > a.z1) return false;
  const u = (x - a.x) * a.m - (z - a.z) * a.n,
    v = (x - a.x) * a.n + (z - a.z) * a.m;
  return u >= a.da && u <= a.fino && v >= a.minV && v <= a.maxV;
}
function ripulisci(bins, rows, zone, info) {
  // Applichiamo la sostituzione a ogni livello visivo, dopo aver validato
  // gli indici originari. Il BVH e la geometria dei tetti rimangono validi.
  let tolti = 0,
    esemplari = 0;
  for (const b of bins.buckets) {
    if (b.soil || !profili.has(b.o.material?.name) || /^(Muri_|Strade|Auto|Ombre)/.test(b.o.name)) continue;
    const p = b.g.attributes.position;
    for (const k of b.items) {
      const { min, max } = k.box;
      const vicino = zone.filter(
        (a) =>
          min.x < a.x1 && max.x > a.x0 && min.z < a.z1 && max.z > a.z0 && min.y < a.high && max.y > a.low,
      );
      if (!vicino.length) continue;
      k.levels = k.levels.map((ids, num) => {
        let out = null,
          next = 0;
        for (let j = 0; j < ids.length; j += 3) {
          const i = ids[j],
            v = ids[j + 1],
            w = ids[j + 2];
          const x = (p.getX(i) + p.getX(v) + p.getX(w)) / 3,
            y = (p.getY(i) + p.getY(v) + p.getY(w)) / 3,
            z = (p.getZ(i) + p.getZ(v) + p.getZ(w)) / 3;
          let lascia = true;
          for (const a of vicino)
            if (dentro(a, x, y, z)) {
              lascia = false;
              break;
            }
          if (lascia) continue;
          out ??= [];
          for (let q = next; q < j; q++) out.push(ids[q]);
          next = j + 3;
          if (!num) tolti++;
        }
        if (!out) return ids;
        for (let i = next; i < ids.length; i++) out.push(ids[i]);
        b.dirty = true;
        return new ids.constructor(out);
      });
    }
  }
  const presente = (x, y, z) => zone.some((a) => dentro(a, x, y, z));
  for (const lotto of rows) {
    if (
      !/Battenti|Copriporta|Maniglie|Buca della|Lanterne|Fiori|Gerani|Alloro|Pulsanti|Citofoni|Doghe|Panni al sole|Agrumi|Unità esterne|Fiorier|Persian|Vasi/.test(
        lotto.o.name,
      )
    )
      continue;
    const a = lotto.a;
    let j = 0;
    for (let i = 0; i < a.length; i += 16) {
      if (presente(a[i + 12], a[i + 13], a[i + 14])) {
        esemplari++;
        continue;
      }
      if (i !== j) a.copyWithin(j, i, i + 16);
      j += 16;
    }
    lotto.a = a.subarray(0, j);
  }
  for (const k of ['infissi', 'balconi']) {
    const a = info[k];
    if (a) info[k] = a.filter((p) => !presente(p.x, p.y, p.z));
  }
  return { tolti, esemplari };
}

// Inserimento prima della partizione, con matrici identiche per tronco
// e chioma. Mantiene il vento e i tre livelli di dettaglio del bosco.
function coltiva(rows, alt) {
  const matrice = new T.Matrix4();
  let nuove = 0;
  for (const row of rows) {
    if (!['fronde', 'tronco'].includes(row.ruolo) || !row.o.userData.lotto.endsWith('0')) continue;
    const specie = +row.o.userData.lotto.slice(-2, -1);
    const alberi = filari.filter((a) => a.specie === specie);
    if (!alberi.length) continue;
    const { a, o } = row;
    const dati = new Float32Array(a.length + alberi.length * 16);
    dati.set(a);
    let j = a.length;
    for (const { x, z, w, h, angolo } of alberi) {
      matrice
        .makeRotationY(angolo)
        .scale(new T.Vector3(w, h, w))
        .setPosition(x, alt(x, z) - 0.031, z);
      matrice.toArray(dati, j);
      j += 16;
    }
    row.a = dati;
    o.instanceMatrix = new T.InstancedBufferAttribute(dati.slice(), 16).setUsage(T.DynamicDrawUsage);
    o.count = o.instanceMatrix.count;
    if (row.ruolo === 'fronde') nuove += alberi.length;
  }
  return nuove;
}
// Pagine per materiale e distanza. I gruppi minuti sono esclusi dalla mappa
// d'ombra e hanno normali e colori a 8 bit. Nessun asset HTTP aggiuntivo.
export class Cantiere {
  constructor(alt, roofs) {
    this.velatura = velature();
    this.alt = alt;
    this.roofs = roofs;
    this.pagine = new Map();
    this.materiali = new Map();
    this.ritagli = [];
    this.pavimenti = [];
    this.lumi = [];
    this.pezzi = {};
    this.cartelli = [];
    this.edifici = new Set();
    this.indice = [];
  }
  posa(f, h, opera) {
    this.origine = f;
    this.livello = h;
    const { x, z, m, n } = f;
    const p = (u, v) => [x + m * u + n * v, z - n * u + m * v];
    const locale = (u, v) => this.alt(...p(u, v)) - h;
    const tetto = (u, v) => this.roofs.tile(...p(u, v)) - h;
    const sorgente = new Map();
    this.strato = (nome = 'Arredo', lod = 0) => {
      const k = nome + '-' + lod;
      if (!sorgente.has(k)) sorgente.set(k, { nome, lod, g: new Model() });
      return sorgente.get(k).g;
    };
    const sostituisci = (alto, basso = -1, da = -0.03, fino = f.l, maxV = 1.55, minV = -0.079) => {
      const pts = [p(da, minV), p(da, maxV), p(fino, minV), p(fino, maxV)],
        xx = pts.map((q) => q[0]),
        zz = pts.map((q) => q[1]);
      this.ritagli.push({
        ...f,
        low: basso + h,
        high: alto + h,
        da,
        fino,
        minV,
        maxV,
        x0: min(...xx) - 0.01,
        x1: max(...xx) + 0.01,
        z0: min(...zz) - 0.01,
        z1: max(...zz) + 0.01,
      });
    };
    const centro = p(f.l * 0.5, 0);
    const tab = (o, u, y, v, angolo = 0, range = 67) => {
      const [X, Z] = p(u, v);
      o.position.set(X, h + y, Z);
      o.rotation.y = Math.atan2(n, m) + angolo;
      this.cartelli.push({ o, range });
    };
    const forma = (g, nome, xyz, col, scala = [1, 1, 1], rot = null, lod = 0) => {
      this.pezzi[nome] = (this.pezzi[nome] || 0) + 1;
      g.add(stampo(nome, lod), xyz, scala, col, rot);
    };
    const segni = [];
    const ombra = (...d) => segni.push(d);
    const lastra = (u0, u1, v0, v1) => this.pavimenti.push({ ...f, u0, u1, v0, v1 });
    const suolo = (u, v) => this.alt(...p(u, v), true);
    opera({
      ...f,
      suolo,
      luce: (u, y, v) => {
        const [x, z] = p(u, v);
        this.lumi.push({ x, y: h + y, z, d: 0 });
      },
      lastra,
      ombra,
      y: h,
      p,
      locale,
      tetto,
      sostituisci,
      strato: this.strato,
      tab,
      forma,
    });
    if (f.id != null) {
      this.edifici.add(f.id);
      this.indice.push([f.id, f.lato]);
    }
    const uv = this.velatura?.dipingi(f, segni);
    const a = floor((centro[0] + 14) / 38),
      b = floor((centro[1] + 5) / 38),
      zona = a + ':' + b;
    for (const { nome, lod, g } of sorgente.values()) {
      if (!g.v.length) continue;
      const k = zona + '/' + nome + '/' + lod;
      if (!this.pagine.has(k))
        this.pagine.set(k, { nome, lod, g: new Pannello(a * 38 + 5, b * 38 + 14, nome === 'Calce') });
      this.pagine.get(k).g.aggiungi(f, h, g, uv);
    }
  }
  fronte(id, lato, fn, base) {
    const f = asse(id, lato);
    const u = f.l * 0.5;
    const y = base ?? this.alt(f.x + f.m * u + f.n * 0.38, f.z - f.n * u + f.m * 0.38);
    this.posa(f, y, fn);
  }
  linea([x, z], [X, Z], fn) {
    const l = hypot(X - x, Z - z);
    this.posa({ x, z, l, m: (X - x) / l, n: (z - Z) / l }, this.alt(x, z), fn);
  }
  materiale(nome) {
    if (!this.materiali.has(nome)) {
      const m = new T.MeshStandardMaterial({
        name: nome,
        vertexColors: true,
        roughness: nome === 'Ferro' ? 0.47 : 0.798,
        metalness: nome === 'Ferro' ? 0.28 : 0.027,
      });
      if (nome === 'Calce' && this.velatura) m.map = this.velatura.tex;
      if (nome === 'Siepe' || nome === 'Erbe') m.side = T.DoubleSide;
      this.materiali.set(nome, m);
    }
    return this.materiali.get(nome);
  }
  chiudi(root, bins, rows, info) {
    const { tolti, esemplari } = ripulisci(bins, rows, this.ritagli, info);
    const group = new T.Group(),
      pagine = [];
    root.add(group);
    group.name = 'Le cinque contrade';
    let tri = 0,
      bytes = 0;
    for (const [k, { g, nome, lod }] of this.pagine) {
      const o = new T.Mesh(new T.BufferGeometry(), this.materiale(nome));
      o.name = 'Contrade · ' + k;
      o.receiveShadow = true;
      o.castShadow = lod === 0;
      const dati = g.monta(o);
      group.add(o);
      pagine.push({ o, range: [162, 45, 22][lod], s: dati.s });
      tri += dati.tri;
      bytes += dati.bytes;
    }
    this.pagine.clear();
    for (const q of this.cartelli) {
      group.add(q.o);
      q.o.geometry.computeBoundingSphere();
      pagine.push({ ...q, s: new T.Sphere(q.o.position, q.o.geometry.boundingSphere.radius) });
    }
    const stats = {
      filari: coltiva(rows, this.alt),
      edifici: this.edifici.size,
      prospetti: this.indice.length,
      tipi: this.pezzi,
      pagine: pagine.length,
      tri,
      bytes,
      tolti,
      esemplari,
    };
    const chiarore = lanterne(this.lumi);
    function aggiorna(eye) {
      chiarore.aggiorna(eye.origin);
      let ombra = false;
      for (const { o, s, range } of pagine) {
        const d = s.center.distanceTo(eye.origin);
        const mostra =
          eye.metri(d, s.radius) < range * (o.visible ? 1.09 : 1) &&
          eye.vista(s.center, s.radius, d, o.castShadow ? 22 : 0);
        if (o.visible !== mostra) {
          o.visible = mostra;
          if (o.castShadow) ombra = true;
        }
      }
      return ombra;
    }
    const lastre = this.pavimenti;
    const superficie =
      (alt) =>
      (x, z, mat = false) => {
        const a = alt(x, z, mat);
        if (mat && (a === 'Campo' || a === 'Campagna')) {
          for (const f of lastre) {
            const u = (x - f.x) * f.m - (z - f.z) * f.n;
            if (u < f.u0 - 0.04 || u > f.u1 + 0.04) continue;
            const v = (x - f.x) * f.n + (z - f.z) * f.m;
            if (v >= f.v0 - 0.04 && v <= f.v1 + 0.04) return 'Marciapiedi';
          }
        }
        return a;
      };
    return { stats, aggiorna, superficie, chiarore };
  }
}
