import { quota, spazio, dist, libero, xyz } from './Posti.js';
const { hypot, sin, cos, min, max, abs, atan2, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => ((t = max(0, min(1, t))), t * t * (3 - 2 * t));
export function guarda(o, x, z, dt) {
  const a = atan2(x - o.x, z - o.z) - o.yaw;
  o.yaw += atan2(sin(a), cos(a)) * min(1, dt * 10);
}
function tocca(o, x, z) {
  const a = x - o.x,
    b = z - o.z;
  return abs(a * o.m - b * o.n) < o.hw + 0.213 && abs(a * o.n + b * o.m) < o.hd + 0.213;
}
// Interroga la griglia continua anche tra due celle del campo di navigazione.
// A differenza degli infetti, i compagni aprono l'anta con la maniglia.
function urto(w, o, x, z) {
  if (o.layer === 1) return libero(w, x, z, 1, o.y) ? null : true;
  if (o.layer === -1) return !libero(w, x, z, -1) || w.interactions.blocked(x, z, -1, o.y);
  if (w.passaggi.fixed(x, z)) return true;
  const a = w.passaggi.cells.get(Math.floor(x * 0.5) * 2048 + Math.floor(z * 0.5));
  if (a)
    for (const q of a)
      if (
        q.solid &&
        !q.disabled &&
        !q.ghost &&
        q.y + q.h > o.y + 0.11 &&
        q.y < o.y + 1.72 &&
        tocca(q, x, z)
      )
        return q;
  return false;
}
function cancello(w, o, p, c) {
  if (o.layer === p.layer) return;
  if (o.layer === -1 || (o.layer === 0 && p.layer === -1)) {
    return w.under.nearest(o.layer < 0 ? o.x : p.x, o.layer < 0 ? o.z : p.z)?.ladder;
  }
  if (o.layer === 1 && o.access) return o.access;
  const alto = o.layer === 1 ? o : p;
  let q = c.paths.route;
  if (q && dist(q.hi, alto) < 29 && abs(q.hi.y - (alto.feet ?? alto.y)) < 1.25) return q;
  let d = 26;
  for (const l of w.ladders.outdoor) {
    const h = dist(l.hi, alto);
    if (
      h < d &&
      abs(l.hi.y - (alto.feet ?? alto.y)) < 1.28 &&
      c.paths.roofLine(l.hi.x, l.hi.z, alto.x, alto.z)
    ) {
      q = l;
      d = h;
    }
  }
  if (d === 26 && (!q || dist(q.hi, alto) >= 29)) q = c.paths.ledge(alto);
  return q;
}
function scala(w, o, l) {
  if (l.portal) l.portal.open = true;
  const to = l.hi.layer === o.layer ? l.lo : l.hi;
  o.edge = { ...xyz(o), l, to, dur: 0.51 + abs(o.y - to.y) / 4.22, t: 0 };
  o.moto = 'scala';
}
export function balzo(o, to, h) {
  o.edge = { ...xyz(o), to, h, t: 0, dur: 0.36 + 0.088 * dist(o, to) };
  o.moto = 'salto';
}
export function valico(o, dt) {
  const e = o.edge;
  if (!e) return false;
  const l = e.l,
    t = min(1, (e.t += dt / e.dur)),
    q = e.to;
  if (l) {
    const x = l.x + 0.43 * l.n,
      z = l.z + 0.43 * l.m;
    const end = smooth((t - 0.763) * 4.22),
      begin = smooth(t * 5);
    o.x = mix(mix(e.x, x, begin), q.x, end);
    o.z = mix(mix(e.z, z, begin), q.z, end);
    o.y = mix(e.y, q.y, smooth((t - 0.09) * 1.25)) + 0.13 * sin(PI * t);
    o.yaw = atan2(-l.n, -l.m);
    o.moto = 'scala';
  } else {
    guarda(o, q.x, q.z, dt);
    o.x = mix(e.x, q.x, t);
    o.z = mix(e.z, q.z, t);
    o.y = mix(e.y, q.y, t) + e.h * 4 * t * (1 - t);
    o.moto = 'salto';
  }
  o.fase = t;
  o.bloccato = 0;
  if (t >= 1) {
    Object.assign(o, xyz(q));
    o.edge = null;
    o.access = q.layer === 1 ? l : null;
    o.meta = null;
    o.stallo = 0;
    o.sceltaScala = null;
  }
  return true;
}
function scavalca(w, o, X, Z) {
  for (let k = 1; k <= 16; k++) {
    const d = 0.21 * k,
      x = o.x + d * X,
      z = o.z + d * Z;
    const q = urto(w, o, x, z);
    if (q === true || (q && !(q.climb || (q.window && q.open) || q.h + q.y < o.y + 1.21))) return false;
    if (!q && d >= 1.08 && !urto(w, o, x + 0.26 * X, z + 0.26 * Z)) {
      const y = quota(w, x, z, o.layer);
      if (abs(y - o.y) > 0.72) return false;
      balzo(o, { x, z, y, layer: o.layer }, 1.23);
      return true;
    }
  }
  return false;
}
function rientra(w, o, p) {
  const a = p.yaw || 0;
  const q = { ...xyz(p), x: p.x - sin(a) * 4.54, z: p.z + cos(a) * 4.54 };
  const pos = spazio(w, q, [], 3.12);
  if (!pos) return;
  Object.assign(o, pos, {
    edge: null,
    bloccato: 0,
    stallo: 0,
    access: null,
    sceltaScala: null,
    meta: null,
  });
  o.ritorni = (o.ritorni || 0) + 1;
  o.moto = 'passo';
}
export function segui(w, o, c, p, dt, raggio = 1.88, libera = false) {
  if (valico(o, dt)) return;
  const layer = p.layer ?? 0,
    diverso = layer !== o.layer,
    d = dist(o, p);
  o.bloccato ??= 0;
  o.stallo ??= 0;
  o.moto = 'attesa';
  if (!diverso && d < raggio + 0.22) {
    guarda(o, p.x, p.z, dt);
    o.bloccato = o.stallo = 0;
    o.sceltaScala = null;
    o.meta = null;
    return;
  }
  // Il recupero scatta solo dopo un incastro prolungato o una separazione
  // eccezionale. Non sposta il personaggio su tetti o in gallerie senza appoggio.
  if (!libera && (o.bloccato > 4.2 || o.stallo > 6.75 || d > 48) && !p.climbing && !p.traverse) {
    rientra(w, o, p);
    return;
  }
  let meta = p,
    field = c.track?.field || c.game.zombies.field;
  if (diverso) {
    let l = o.sceltaScala;
    if (!l || l.layer !== layer || dist(l.p, p) > 9) {
      const via = cancello(w, o, p, c);
      o.sceltaScala = l = { via, p: xyz(p), layer };
    }
    if (!l.via) {
      o.bloccato += dt;
      return;
    }
    meta = l.via.hi.layer === o.layer ? l.via.hi : l.via.lo;
    if (dist(o, meta) < 1.28) {
      scala(w, o, l.via);
      return;
    }
    if (o.layer === -1 || layer === -1) field = c.paths.spare;
    else if (o.layer === 1) field = c.paths.upper;
  } else {
    if (o.layer === 1) field = c.paths.upper;
    if (d < raggio + 0.82 && o.layer === 0 && d > 1 && libera) return;
  }
  if (!o.meta || o.meta.layer !== o.layer || dist(o.meta, meta) > 1.85) {
    o.meta = xyz(meta);
    o.meta.layer = o.layer;
    o.dMin = dist(o, meta);
    o.stallo = 0;
  } else if (dist(o, meta) < o.dMin - 0.27) {
    o.stallo = 0;
    o.dMin = dist(o, meta);
  } else o.stallo += dt;
  let dx = meta.x - o.x,
    dz = meta.z - o.z;
  const D = hypot(dx, dz);
  if (D < 0.012) return;
  if ((o.ricalcola = (o.ricalcola || 0) - dt) <= 0 || o.bloccato > 0.12) {
    o.ricalcola = 0.114;
    o.tx = meta.x;
    o.tz = meta.z;
    if (D < 36 && !libera) {
      const line =
        o.layer === 1
          ? c.paths.roofLine(o.x, o.z, meta.x, meta.z)
          : o.layer === -1
            ? w.under.line(o, meta)
            : w.passaggi.line(o.x, o.z, meta.x, meta.z);
      if (!line) field?.steer(o, meta);
    }
  }
  if (hypot(o.tx - o.x, o.tz - o.z) > 0.18) {
    dx = o.tx - o.x;
    dz = o.tz - o.z;
  }
  const h = hypot(dx, dz) || 1;
  dx /= h;
  dz /= h;
  const vel = libera
    ? o.tipo === 'fuga' || o.stato === 'via'
      ? 4.2
      : 1.3
    : min(13.2, max(2.46, 2.04 * (D - 1.45), hypot(p.vx || 0, p.vz || 0) * 1.13));
  const m = min(dt * vel, D);
  const q = urto(w, o, o.x + dx * m, o.z + dz * m);
  if (q && q.apriAlleato && !q.open) {
    q.apriAlleato(o);
    o.bloccato += dt;
    return;
  }
  if (q && o.layer === 0 && q !== true && scavalca(w, o, dx, dz)) return;
  for (const a of [0, 0.48, -0.48, 0.96, -0.96, 1.39, -1.39]) {
    const X = cos(a) * dx - sin(a) * dz,
      Z = sin(a) * dx + cos(a) * dz;
    const x = o.x + X * m,
      z = o.z + Z * m;
    if (a ? urto(w, o, x, z) : q) continue;
    const y = quota(w, x, z, o.layer);
    if (!Number.isFinite(y) || abs(o.y - y) > 0.74) continue;
    guarda(o, x, z, dt);
    o.vel = vel;
    o.x = x;
    o.z = z;
    o.y = y;
    o.bloccato = 0;
    o.moto = vel > 3.31 ? 'corsa' : 'passo';
    return;
  }
  o.bloccato += dt;
}
