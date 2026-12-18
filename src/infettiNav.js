// A shared flood field on the same half-metre lattice as the map. One search
// serves the entire group. Movement still tests the continuous level colliders.
const size = 141,
  radius = (size - 1) / 2,
  cells = size * size;
const deltas = [1, size, -1, -size];
export class FlowField {
  constructor(level) {
    this.level = level;
    this.cost = new Int16Array(cells);
    this.route = new Int32Array(cells);
    this.queue = new Int32Array(cells);
    this.mask = new Int8Array(cells);
    this.dynamic = new Uint8Array(cells);
    this.clear();
  }
  clear() {
    this.ox = this.oz = -20000;
    this.length = this.time = 0;
    this.cost.fill(-1);
    this.mask.fill(0);
    this.dynamic.fill(0);
    this.revision = -1;
  }
  x(i) {
    return (this.ox + (i % size) + 0.5) * 0.5;
  }
  z(i) {
    return (this.oz + Math.floor(i / size) + 0.5) * 0.5;
  }
  index(x, z) {
    const i = Math.floor(2 * x) - this.ox,
      j = Math.floor(2 * z) - this.oz;
    return i < 0 || i >= size || j < 0 || j >= size ? -1 : i + size * j;
  }
  blocked(i) {
    if (this.dynamic[i]) return true;
    if (this.mask[i] === 0) {
      const x = this.x(i),
        z = this.z(i);
      // The half-cell centres are aligned with the raster. For slim boundaries
      // test the exact oriented boxes via the conservative player clearance.
      this.mask[i] = (this.level.fixed ? this.level.fixed(x, z) : this.level.blocked(x, z)) ? 2 : 1;
    }
    return this.mask[i] === 2;
  }
  update(dt, p) {
    const ox = Math.floor(2 * p.x) - radius,
      oz = Math.floor(2 * p.z) - radius;
    const dx = ox - this.ox,
      dz = oz - this.oz;
    this.time -= dt;
    const revision = this.level.revision?.() ?? 0;
    const muri = this.level.struttura?.() ?? 0;
    if (muri !== this.struttura) {
      this.struttura = muri;
      this.time = 0;
      this.length = 0;
      this.mask.fill(0);
    }
    if (
      this.length &&
      ((!dx && !dz && revision === this.revision) || (this.time > 0 && Math.abs(dx) + Math.abs(dz) < 5))
    )
      return;
    this.revision = revision;
    this.time = 0.17;
    // Traslazione con sovrapposizione in-place. Nessuna nuova vista
    // TypedArray per riga. Azzera le colonne e le righe appena scoperte.
    const m = this.mask;
    if (Math.abs(dx) >= size || Math.abs(dz) >= size) m.fill(0);
    else if (dx || dz) {
      const offset = dx + dz * size;
      if (offset > 0) m.copyWithin(0, offset);
      else if (offset < 0) m.copyWithin(-offset, 0, cells + offset);
      if (dz < 0) m.fill(0, 0, -dz * size);
      if (dz > 0) m.fill(0, cells - dz * size);
      if (dx) {
        const start = dx > 0 ? size - dx : 0,
          width = Math.abs(dx);
        for (let k = start; k < cells; k += size) m.fill(0, k, k + width);
      }
    }
    this.ox = ox;
    this.oz = oz;
    // La maschera persistente contiene soltanto la geografia. Un veicolo
    // che si sposta non deve lasciare una barriera alle sue spalle.
    this.dynamic.fill(0);
    this.level.overlay?.(this.dynamic, ox, oz, size);
    const { cost, route, queue } = this;
    cost.fill(-1);
    let root = radius + radius * size;
    if (this.blocked(root)) {
      let nearest = 5;
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) {
          const k = radius + i + (radius + j) * size,
            d = (this.x(k) - p.x) ** 2 + (this.z(k) - p.z) ** 2;
          if (d < nearest && !this.blocked(k)) {
            nearest = d;
            root = k;
          }
        }
    }
    queue[0] = root;
    cost[root] = 0;
    route[root] = root;
    let n = 1;
    for (let i = 0; i < n; i++) {
      const k = queue[i],
        u = k % size;
      if (u === 0 || u === size - 1 || k < size || k >= cells - size) continue;
      for (let a = 0; a < 4; a++) {
        const v = k + deltas[a];
        if (cost[v] >= 0 || this.blocked(v)) continue;
        if (this.level.canStep && !this.level.canStep(this.x(k), this.z(k), this.x(v), this.z(v))) continue;
        cost[v] = cost[k] + 1;
        route[v] = k;
        queue[n++] = v;
      }
    }
    this.length = n;
  }
  clearLine(x, z, X, Z) {
    if (this.level.clearLine) return this.level.clearLine(x, z, X, Z);
    const n = Math.ceil(Math.hypot(X - x, Z - z) * 7);
    for (let s = 1; s < n; s++) {
      const u = x + ((X - x) * s) / n,
        v = z + ((Z - z) * s) / n;
      // Both sides of a diagonal shortcut must be open at each cell crossing.
      if (this.level.blocked(u, v)) return false;
      if (X !== x && Z !== z) {
        const dx = ((X - x) * 0.51) / n,
          dz = ((Z - z) * 0.51) / n;
        if (this.level.blocked(u + dx, v - dz) || this.level.blocked(u - dx, v + dz)) return false;
      }
    }
    return true;
  }
  steer(a, p) {
    let k = this.index(a.x, a.z);
    if (k < 0) return false;
    if (this.cost[k] < 0) {
      let near = Infinity,
        idx = -1;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const id = k + i + j * size;
          if (
            this.cost[id] >= 0 &&
            this.cost[id] < near &&
            this.clearLine(a.x, a.z, this.x(id), this.z(id))
          ) {
            near = this.cost[id];
            idx = id;
          }
        }
      if (idx < 0) return false;
      k = idx;
    }
    if (this.cost[k] <= 16 && this.clearLine(a.x, a.z, p.x, p.z)) {
      a.tx = p.x;
      a.tz = p.z;
      return true;
    }
    let step = k;
    // Traverse up to six parent edges. Reject corner cutting through walls.
    for (let i = 0; i < 6; i++) {
      const next = this.route[step];
      if (step === next || !this.clearLine(a.x, a.z, this.x(next), this.z(next))) break;
      step = next;
    }
    a.tx = this.x(step);
    a.tz = this.z(step);
    return true;
  }
  // La piazzola deve appartenere allo stesso campo di cammino del giocatore.
  // Una strada interrotta o una porta chiusa annullano anche la linea di vista.
  radura(p, actors) {
    if (!Number.isFinite(p.yaw) || p.layer) return null;
    let best = Infinity,
      posto = null;
    const dx = Math.sin(p.yaw),
      dz = -Math.cos(p.yaw);
    for (let i = 0; i < this.length; i++) {
      const k = this.queue[i];
      if (this.cost[k] > 38) continue;
      const x = this.x(k),
        z = this.z(k);
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < 6.3 || d > 14) continue;
      const angolo = ((x - p.x) * dx + (z - p.z) * dz) / d;
      const score = (1 - angolo) * 70 + Math.abs(d - 8.95) + this.cost[k] * 0.015;
      if (
        angolo < 0.69 ||
        score >= best ||
        actors.some((a) => !a.dead && (x - a.x) ** 2 + (z - a.z) ** 2 < 2.25)
      )
        continue;
      if (
        !this.clearLine(p.x, p.z, x, z) ||
        this.level.blocked(x, z) ||
        this.level.blocked(x - 0.33, z) ||
        this.level.blocked(x + 0.33, z) ||
        this.level.blocked(x, z - 0.33) ||
        this.level.blocked(x, z + 0.33)
      )
        continue;
      best = score;
      posto = { x, z, layer: 0 };
    }
    return posto;
  }
  pick(p, actors, minDist, maxDist, rng) {
    if (!this.length) return null;
    let best = -Infinity,
      index = -1;
    for (let i = 0; i < 54; i++) {
      const k = this.queue[Math.floor(this.length * rng())],
        x = this.x(k),
        z = this.z(k);
      const d = Math.hypot(x - p.x, z - p.z);
      if (this.cost[k] > maxDist * 3 || d < Math.min(3, minDist)) continue;
      if (actors.some((a) => !a.dead && (x - a.x) ** 2 + (z - a.z) ** 2 < 1.25)) continue;
      const score =
        (d >= minDist && d <= maxDist ? 12 : -Math.abs(d - (minDist + maxDist) / 2)) +
        rng() * 3 -
        Math.abs(this.cost[k] / 2 - d) * 0.22;
      if (score > best) {
        best = score;
        index = k;
      }
    }
    if (index < 0) return null;
    return { x: this.x(index), z: this.z(index) };
  }
}
