import { BufferAttribute } from 'three';

const { min, max, round, imul, abs } = Math;
// La stessa griglia per tutte le pagine, incluse quelle confinanti. Lo scarto
// di arrotondamento per asse resta sotto 0,8 mm anche a bordo del paese.
const scala = 640;
const s8 = (v) => round(max(-1, min(1, v)) * 127);
const u8 = (v) => round(max(0, min(1, v)) * 255);
const u16 = (v) => round(max(0, min(1, v)) * 65535);

// Compattiamo una facciata per volta. Un indice locale permette di condividere
// i vertici dei triangoli contigui senza lisciare spigoli, tinte o tagli UV.
export class Pannello {
  constructor(x, z, calce) {
    this.x = x;
    this.z = z;
    this.calce = calce;
    this.pezzi = [];
    this.totale = 0;
    this.indici = 0;
  }
  aggiungi(f, h, g, uv) {
    const { v, n: nn, c } = g,
      { m, n } = f;
    const dx = f.x - this.x,
      dz = f.z - this.z;
    const p = new Int16Array(v.length),
      norm = new Int8Array(v.length),
      col = new Uint8Array(v.length);
    const coord = this.calce ? new Uint16Array((v.length / 3) * 2) : null;
    const index = new (v.length / 3 > 65535 ? Uint32Array : Uint16Array)(v.length / 3);
    const slot = new Int32Array(1 << min(13, Math.ceil(Math.log2(index.length))));
    const mask = slot.length - 1,
      precedente = new index.constructor(index.length);
    let nv = 0;
    vertice: for (let i = 0; i < v.length; i += 3) {
      const x = round((dx + m * v[i] + n * v[i + 2]) * scala),
        y = round((h + v[i + 1]) * scala),
        z = round((dz - n * v[i] + m * v[i + 2]) * scala);
      if (!(max(abs(x), abs(y), abs(z)) <= 32767))
        throw Error('Elemento fuori cella ' + [f.id, f.lato, x, y, z].join('/'));
      const X = s8(m * nn[i] + n * nn[i + 2]),
        Y = s8(nn[i + 1]),
        Z = s8(-n * nn[i] + m * nn[i + 2]);
      const R = u8(c[i]),
        G = u8(c[i + 1]),
        B = u8(c[i + 2]);
      let U = 0,
        V = 0;
      if (coord) {
        const a = uv && i < g.fondo16 ? uv(v, i) : [0.995, 0.006];
        U = u16(a[0]);
        V = u16(a[1]);
      }
      const hash =
        imul(x, 73856093) ^ imul(y, 19349663) ^ imul(z, 83492791) ^ imul(X, 353) ^ imul(Z, 61) ^ Y;
      const key = (hash ^ (hash >>> 16)) & mask;
      for (let k = slot[key] - 1; k >= 0; k = precedente[k] - 1) {
        const j = 3 * k;
        if (
          p[j] === x &&
          p[j + 1] === y &&
          p[j + 2] === z &&
          norm[j] === X &&
          norm[j + 1] === Y &&
          norm[j + 2] === Z &&
          col[j] === R &&
          col[j + 1] === G &&
          col[j + 2] === B &&
          (!coord || (coord[2 * k] === U && coord[2 * k + 1] === V))
        ) {
          index[i / 3] = k;
          continue vertice;
        }
      }
      precedente[nv] = slot[key];
      const a = 3 * nv;
      p[a] = x;
      p[a + 1] = y;
      p[a + 2] = z;
      norm[a] = X;
      norm[a + 1] = Y;
      norm[a + 2] = Z;
      col[a] = R;
      col[a + 1] = G;
      col[a + 2] = B;
      if (coord) {
        coord[nv * 2] = U;
        coord[nv * 2 + 1] = V;
      }
      index[i / 3] = nv++;
      slot[key] = nv;
    }
    this.pezzi.push({ p, norm, col, coord, index, nv });
    this.totale += nv;
    this.indici += index.length;
  }
  monta(o) {
    const n = this.totale;
    const p = new Int16Array(n * 3),
      norm = new Int8Array(n * 3),
      col = new Uint8Array(n * 3),
      uv = this.calce ? new Uint16Array(n * 2) : null;
    const ix = new (n > 65535 ? Uint32Array : Uint16Array)(this.indici);
    let a = 0,
      b = 0;
    for (const t of this.pezzi) {
      p.set(t.p.subarray(0, t.nv * 3), a * 3);
      norm.set(t.norm.subarray(0, t.nv * 3), a * 3);
      col.set(t.col.subarray(0, t.nv * 3), a * 3);
      if (uv) uv.set(t.coord.subarray(0, t.nv * 2), a * 2);
      for (let i = 0; i < t.index.length; i++) ix[b++] = a + t.index[i];
      a += t.nv;
    }
    this.pezzi.length = 0;
    const geo = o.geometry;
    geo.setAttribute('position', new BufferAttribute(p, 3));
    geo.setAttribute('normal', new BufferAttribute(norm, 3, true));
    geo.setAttribute('color', new BufferAttribute(col, 3, true));
    if (uv) geo.setAttribute('uv', new BufferAttribute(uv, 2, true));
    geo.setIndex(new BufferAttribute(ix, 1));
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    o.position.set(this.x, 0, this.z);
    o.scale.setScalar(1 / scala);
    o.updateMatrix();
    o.matrixAutoUpdate = false;
    return {
      s: geo.boundingSphere.clone().applyMatrix4(o.matrix),
      tri: ix.length / 3,
      bytes: p.byteLength + norm.byteLength + col.byteLength + ix.byteLength + (uv?.byteLength || 0),
    };
  }
}
