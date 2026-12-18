import { percorribile } from './InteractionManager.js';
import { varco } from '../brigata/Varchi.js';
import geo from '../geo.json' with { type: 'json' };
const { floor, abs, min, max, hypot, ceil } = Math;
// Un solo indice di celle libere per l'intero processo. Celle ai margini,
// volumi orientati e passaggi continui conservano il test geometrico esatto.
export function indiceStrada(nav, extra, level) {
  if (level.contorni) {
    const g = level.contorni;
    return (x, z) => (level.inside ? level.blocked(x, z) : g.occupato(x, z));
  }
  const bits = new Uint8Array(1800 * 2000);
  const flag = (x, z, r) => {
    for (let j = max(0, floor(z + 850 - r)); j <= min(1799, floor(z + 850 + r)); j++)
      for (let i = max(0, floor(x + 1000 - r)); i <= min(1999, floor(x + 1000 + r)); i++)
        bits[j * 2000 + i] = 2;
  };
  for (const o of extra) flag(o.x, o.z, hypot(o.w, o.d) * 0.5 + 0.5);
  for (const o of geo.props) if (o.type === 'Albero DBT') flag(o.x, o.z, 0.71);
  for (const b of level.outdoor) flag(b.x, b.z, b.r + 0.4);
  // Loggia, androni e strettoia di Via Farnocchia.
  flag(136, -106, 14);
  flag(-255, -13, 9);
  flag(-259, 30, 8);
  const free = (x, z) => {
    let k = (z * 2 - 1) * 4000 + x * 2 - 1;
    for (let j = 0; j < 4; j++, k += 4000) {
      for (let i = k; i < k + 4; i++) if (nav[i >> 3] & (1 << (i % 8))) return false;
    }
    return true;
  };
  return (x, z) => {
    if (level.inside || x < -995 || x > 995 || z < -845 || z > 945) return level.blocked(x, z);
    const i = floor(x + 1000),
      j = floor(z + 850),
      k = j * 2000 + i;
    let b = bits[k];
    if (!b) b = bits[k] = free(i, j) ? 1 : 2;
    return b !== 1 && level.blocked(x, z);
  };
}
// Griglia degli oggetti che possono muoversi. La griglia seleziona solo i
// candidati, anche spostando un barile. Nessun arrotondamento della posizione.
const bucket = (i, j) => i * 2048 + j;
export class Passaggi {
  constructor(world) {
    this.world = world;
    this.cells = new Map();
    this.used = [];
    const ignora = (o, x, z) =>
      (o.cede && varco(world.game?.piazza, x, z)) || world.notte?.taglio?.(o, x, z);
    const base = world.engine.street;
    this.fixed = (x, z) =>
      this.aperture ? world.engine.contorni.occupato(x, z, undefined, ignora) : base(x, z);
    this.refresh();
    this.clear = (x, z, u, v) => this.line(x, z, u, v);
  }
  refresh(objects = this.world.interactions.solids) {
    const n = this.world.game?.piazza?.sfondati?.size || 0;
    this.aperture = !!(
      this.world.engine.contorni &&
      (n || this.world.notte?.attiva || this.world.notte?.permanenti?.length)
    );
    this.revisione = n + 65536 * (this.world.notte?.revisione || 0);
    for (const list of this.used) list.length = 0;
    this.used.length = 0;
    for (const o of objects) {
      if (o.layer !== 0 || !o.solid || o.disabled || o.ghost) continue;
      const r = o.radius + (o.pad ?? 0.22) * 1.42;
      const x0 = floor((o.x - r) / 2),
        x1 = floor((o.x + r) / 2),
        z0 = floor((o.z - r) / 2),
        z1 = floor((o.z + r) / 2);
      for (let j = z0; j <= z1; j++)
        for (let i = x0; i <= x1; i++) {
          const k = bucket(i, j);
          let row = this.cells.get(k);
          if (!row) this.cells.set(k, (row = []));
          if (!row.length) this.used.push(row);
          row.push(o);
        }
    }
  }
  blocked(x, z, actor = null) {
    if (this.fixed(x, z)) return true;
    const local = this.cells.get(bucket(floor(x * 0.5), floor(z * 0.5)));
    if (local)
      for (let i = 0; i < local.length; i++) {
        const o = local[i],
          u = x - o.x,
          v = z - o.z,
          pad = o.pad ?? (actor ? 0.22 : 0.21);
        if (o.ghost || o.disabled || !o.solid) continue;
        if (actor ? o.y + o.h < actor.y + 0.1 || o.y > actor.y + 1.72 : percorribile(o)) continue;
        if (abs(u * o.m - v * o.n) < o.hw + pad && abs(u * o.n + v * o.m) < o.hd + pad) {
          if (actor && o.force) o.force(actor);
          if (!o.ghost) return true;
        }
      }
    return false;
  }
  line(x, z, X, Z) {
    const n = ceil(hypot(X - x, Z - z) * 7);
    if (n <= 1) return true;
    const dx = ((X - x) * 0.51) / n,
      dz = ((Z - z) * 0.51) / n,
      diag = X !== x && Z !== z;
    for (let s = 1; s < n; s++) {
      const u = x + ((X - x) * s) / n,
        v = z + ((Z - z) * s) / n;
      if (this.blocked(u, v) || (diag && (this.blocked(u + dx, v - dz) || this.blocked(u - dx, v + dz))))
        return false;
    }
    return true;
  }
}
