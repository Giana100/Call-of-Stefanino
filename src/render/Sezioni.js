import { Box3, Vector3, BufferAttribute, DynamicDrawUsage } from 'three';
import { tagli } from '../notte/Piante.js';

// Sottrazione di un parallelepipedo da un triangolo. Si accantonano
// progressivamente le parti esterne, lasciando il poligono interno nel
// vano. Un vertice d'intersezione è condiviso tra i due lati del taglio.
function seziona(tri, q, esterno) {
  const resti = [];
  let poly = tri;
  for (let lato = 0; lato < 6; lato++) {
    const j = lato >> 1,
      s = lato % 2 === 0 ? 1 : -1,
      quota = j === 0 ? q.hw : j === 1 ? q.hd : s > 0 ? q.top : -q.bottom;
    const dentro = [],
      fuori = [];
    let a = poly[poly.length - 1],
      h = a.loc[j] * s - quota;
    for (const b of poly) {
      const k = b.loc[j] * s - quota;
      if ((h > 0 && k < 0) || (h < 0 && k > 0)) {
        const t = h / (h - k),
          loc = a.loc.map((x, i) => x + t * (b.loc[i] - x));
        loc[j] = quota * s;
        const p = { loc, a, b, t };
        fuori.push(p);
        dentro.push(p);
      }
      if (k <= 0) dentro.push(b);
      if (k >= 0) fuori.push(b);
      h = k;
      a = b;
    }
    if (dentro.length < 3) return false;
    if (fuori.length >= 3) resti.push(fuori);
    poly = dentro;
  }
  for (const p of resti) esterno(p);
  return true;
}

function ritagli(g) {
  const p = g.attributes.position;
  const nuove = [];
  const indice = (o) => {
    if (o.i !== undefined) return o.i;
    const a = indice(o.a),
      b = indice(o.b);
    const i = p.count + nuove.length;
    nuove.push({ a, b, t: o.t });
    return (o.i = i);
  };
  // Nuovi vertici alla fine del buffer. Gli indici diurni e quelli del
  // BVH rimangono validi, comprese le celle condivise con l'orizzonte.
  const componente = (i, j) => {
    if (i < p.count) return p.getComponent(i, j);
    const { a, b, t } = nuove[i - p.count];
    return componente(a, j) * (1 - t) + componente(b, j) * t;
  };
  function taglia(ids, { q, box }) {
    const vertice = (i) => {
      const x = componente(i, 0) - q.x,
        z = componente(i, 2) - q.z;
      return { i, loc: [x * q.m - z * q.n, x * q.n + z * q.m, componente(i, 1)] };
    };
    const { min, max } = box;
    let out = null,
      da = 0;
    const salva = (v) => {
      if (!out) out = [];
      for (let i = 2; i < v.length; i++) out.push(indice(v[0]), indice(v[i - 1]), indice(v[i]));
    };
    for (let j = 0; j < ids.length; j += 3) {
      const a = ids[j],
        b = ids[j + 1],
        c = ids[j + 2];
      let ok = true;
      for (let k = 0; k < 3; k++) {
        const x = componente(a, k),
          y = componente(b, k),
          z = componente(c, k);
        if (Math.min(x, y, z) > max.getComponent(k) || Math.max(x, y, z) < min.getComponent(k)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      let init = false;
      const avvia = () => {
        if (init) return;
        out ??= [];
        for (let i = da; i < j; i++) out.push(ids[i]);
        init = true;
      };
      if (
        seziona([vertice(a), vertice(b), vertice(c)], q, (poly) => {
          avvia();
          salva(poly);
        })
      ) {
        avvia();
        da = j + 3;
      }
    }
    if (!out) return ids;
    for (let i = da; i < ids.length; i++) out.push(ids[i]);
    return out;
  }
  function aggiungi() {
    if (!nuove.length) return;
    for (const [key, attr] of Object.entries(g.attributes)) {
      const n = attr.itemSize,
        to = new BufferAttribute(
          new attr.array.constructor((p.count + nuove.length) * n),
          n,
          attr.normalized,
        );
      if (!attr.isInterleavedBufferAttribute) to.array.set(attr.array);
      else
        for (let i = 0; i < p.count; i++)
          for (let j = 0; j < n; j++) to.setComponent(i, j, attr.getComponent(i, j));
      for (let i = 0; i < nuove.length; i++) {
        const { a, b, t } = nuove[i];
        for (let j = 0; j < n; j++)
          to.setComponent(p.count + i, j, (1 - t) * to.getComponent(a, j) + t * to.getComponent(b, j));
      }
      g.setAttribute(key, to);
    }
  }
  return { taglia, aggiungi, nuove };
}

export function sezioni(bins, porte = tagli) {
  const cambi = [],
    stats = { celle: 0, vertici: 0 };
  const fori = porte.map((q) => {
    const a = Math.abs(q.m) * q.hw + Math.abs(q.n) * q.hd,
      b = Math.abs(q.n) * q.hw + Math.abs(q.m) * q.hd;
    return {
      q,
      box: new Box3(new Vector3(q.x - a, q.bottom, q.z - b), new Vector3(q.x + a, q.top, q.z + b)),
    };
  });
  for (const b of bins.buckets) {
    if (b.soil || /^(Muri_|Strade|Auto|Ombre)/.test(b.o.name)) continue;
    const g = b.g,
      geo = ritagli(g);
    let spazio = 0;
    const cells = [];
    for (const k of b.items) {
      const vicini = fori.filter((a) => a.box.intersectsBox(k.box));
      if (!vicini.length) continue;
      const nuovo = k.levels.map((ids) => vicini.reduce((v, q) => geo.taglia(v, q), ids));
      if (nuovo.every((s, i) => s === k.levels[i])) continue;
      spazio += Math.max(0, ...nuovo.map((x) => x.length - k.ids.length));
      cells.push({ k, giorno: k.levels, nuovo });
    }
    if (!cells.length) continue;
    geo.aggiungi();
    const p = g.attributes.position;
    const Index = p.count >= 65535 ? Uint32Array : Uint16Array;
    for (const k of b.items) k.p = p;
    for (const { nuovo } of cells)
      for (let j = 0; j < nuovo.length; j++) if (Array.isArray(nuovo[j])) nuovo[j] = new Index(nuovo[j]);
    if (spazio || !(g.index.array instanceof Index)) {
      const buf = new Index(g.index.count + spazio);
      buf.set(g.index.array);
      g.setIndex(new BufferAttribute(buf, 1).setUsage(DynamicDrawUsage));
    }
    stats.celle += cells.length;
    stats.vertici += geo.nuove.length;
    cambi.push({ b, cells });
  }
  return {
    stats,
    attiva(on) {
      for (const { b, cells } of cambi) {
        for (const { k, giorno, nuovo } of cells) k.levels = on ? nuovo : giorno;
        b.dirty = true;
      }
    },
  };
}
