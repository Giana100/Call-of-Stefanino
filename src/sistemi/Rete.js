// Rete di fantasia. I nodi sono sale a pianta quadrata, ciascun arco ha la
// stessa sezione percorribile e una pendenza continua tra le due sale.
export const ROOMS = [
  [68, -130, 'Valeri', 'pompe', 1],
  [12.25, -130, 'Vasca vecchia', 'cantina'],
  [12.25, -68.25, 'San Pietro', 'centrale', 1],
  [68, -68.25, 'Le ruote', 'allagata'],
  [-48.5, -68.25, 'Dispensa', 'cantina'],
  [-48.5, 16.25, 'Il ponte', 'centrale', 1],
  [-109.25, -68.25, 'Archivio', 'segreto'],
  [-109.25, -50.75, 'Farnocchia', 'pompe', 1],
  [-109.25, 16.25, 'Lavatoi', 'allagata'],
  [-79.25, 16.25, 'Deposito', 'abbandono'],
  [-79.25, 65.25, 'Il campo', 'pompe', 1],
  [-117.75, 65.25, 'Botti vecchie', 'cantina'],
  [-117.75, 122.25, 'Edicola', 'centrale', 1],
  [-152.75, 122.25, 'Jimmy', 'pompe', 1],
  [-152.75, 65.25, 'Vecchio forno', 'abbandono'],
  [-48.5, 65.25, 'Troppopieno', 'allagata'],
  [12.25, 16.25, 'Collettore', 'abbandono'],
  [12.25, 65.25, 'Cassa di riserva', 'segreto'],
  [-152.75, 16.25, 'I ferri', 'centrale'],
];
const routes = [
  [0, 1, 2, 3, 0],
  [2, 4, 6, 7, 8, 9, 5, 4],
  [2, 16, 5, 15, 17],
  [8, 18, 14, 13, 12, 11, 14],
  [11, 10, 9],
  [10, 15],
];
export const ROOM_EDGE = 3.6,
  PIPE_EDGE = 1.85;
const { abs, min, max, hypot } = Math;
export class Rete {
  constructor(level) {
    const r = (this.rooms = ROOMS.map(([x, z, name, kind, lid], id) => {
      const top = level.alt(x, z);
      return {
        id,
        x,
        z,
        top,
        y: top - 6.84,
        name,
        kind,
        lid: !!lid,
        ends: [],
        arcs: [],
        room: true,
        open: false,
        angle: 0,
      };
    }));
    this.portals = r.filter((q) => q.lid);
    this.segments = [];
    for (const line of routes)
      for (let i = 1; i < line.length; i++) {
        const a = r[line[i - 1]],
          b = r[line[i]],
          dx = b.x - a.x,
          dz = b.z - a.z;
        const l = hypot(dx, dz),
          n = dx / l,
          m = dz / l;
        const seg = {
          a,
          b,
          l,
          n,
          m,
          x: (a.x + b.x) / 2,
          z: (a.z + b.z) / 2,
          ax: a.x + n * ROOM_EDGE,
          az: a.z + m * ROOM_EDGE,
          len: l - 2 * ROOM_EDGE,
          wet: a.kind === 'allagata' || b.kind === 'allagata',
        };
        a.ends.push([n, m]);
        b.ends.push([-n, -m]);
        a.arcs.push(seg);
        b.arcs.push(seg);
        this.segments.push(seg);
      }
    // Cuore e volta restano sempre sotto la quota locale, anche nei cambi di pendenza.
    for (let i = 0; i < 4; i++)
      for (const s of this.segments) {
        for (let j = 0; j < s.len; j += 1.5) {
          const y = level.alt(s.ax + s.n * j, s.az + s.m * j) - 4.95;
          const diff = this.height(s, j) - y;
          if (diff > 0) {
            s.a.y -= diff;
            s.b.y -= diff;
          }
        }
        const diff = abs(s.a.y - s.b.y) - s.len * 0.092;
        if (diff > 0) (s.a.y > s.b.y ? s.a : s.b).y -= diff;
      }
  }
  height(seg, d) {
    return seg.a.y + (seg.b.y - seg.a.y) * max(0, min(1, d / seg.len));
  }
  sector(x, z, pad = 0) {
    for (const r of this.rooms) {
      const dx = x - r.x,
        dz = z - r.z;
      if (abs(dx) > ROOM_EDGE || abs(dz) > ROOM_EDGE) continue;
      if (!pad || max(abs(dx), abs(dz)) <= ROOM_EDGE - pad) return r;
      for (const [n, m] of r.ends)
        if (n * dx + m * dz >= ROOM_EDGE - pad && abs(dx * m - dz * n) <= PIPE_EDGE - pad) return r;
      return null;
    }
    for (const s of this.segments) {
      const x0 = x - s.ax,
        z0 = z - s.az,
        u = x0 * s.n + z0 * s.m;
      if (u >= -0.0001 && u <= s.len + 0.0001 && abs(x0 * s.m - z0 * s.n) <= PIPE_EDGE - pad) return s;
    }
    return null;
  }
  floor(x, z) {
    const s = this.sector(x, z);
    return !s ? -Infinity : s.room ? s.y : this.height(s, (x - s.ax) * s.n + (z - s.az) * s.m);
  }
  nearest(x, z) {
    let result = null,
      minD = Infinity;
    for (const p of this.portals) {
      const d = (x - p.x) ** 2 + (z - p.z) ** 2;
      if (d < minD) {
        minD = d;
        result = p;
      }
    }
    return result;
  }
  waypoints(from, to) {
    if (from === to) return [from];
    const route = new Map([[from, null]]),
      q = [from];
    for (let i = 0; i < q.length; i++) {
      const p = q[i];
      if (p === to) break;
      for (const s of p.arcs) {
        const b = s.a === p ? s.b : s.a;
        if (!route.has(b)) {
          route.set(b, p);
          q.push(b);
        }
      }
    }
    const out = [];
    for (let v = to; v; v = route.get(v)) out.unshift(v);
    return out;
  }
}
