import { scavalco, traiettoria } from '../fisica/Scavalco.js';
import { ruotaVerso } from './Contatto.js';
const { hypot, min, max, abs, atan2, sin, cos } = Math;
const alti = new Set(['ragno', 'salto', 'cento']);
const fronte = (a, x, z) => sin(a.yaw) * x + cos(a.yaw) * z;
// Collegamenti locali fra le celle ai due lati delle aperture. Non si
// concede il passaggio al normale sterzo finché c'è un davanzale.
export function finestra(paths, a, p, d) {
  const c = paths.c;
  if (a.scale > 1.175 || d > 10.6 || a.layer || p.layer || a.crawl || a.dragging) return false;
  for (const o of c.interactions.local) {
    if (!o.window || o.disabled || o.layer || abs(a.x - o.x) > 6.7 || abs(a.z - o.z) > 6.7) continue;
    const x = a.x - o.x,
      z = a.z - o.z,
      u = x * o.m - z * o.n,
      v = x * o.n + z * o.m;
    const dx = p.x - o.x,
      dz = p.z - o.z,
      V = dx * o.n + dz * o.m,
      U = dx * o.m - dz * o.n;
    if (abs(v) < 0.18 || v * V >= 0 || abs(V) > 6.45 || abs(u) > o.hw + 2.2 || abs(U) > o.hw + 2.2)
      continue;
    if (abs(u + ((U - u) * v) / (v - V)) > o.hw + 0.5) continue;
    const segno = v < 0 ? -1 : 1;
    const xx = o.x + o.n * segno * 0.916,
      zz = o.z + o.m * segno * 0.916;
    const laterale = abs(u);
    if (abs(v) > 1.156 || laterale > min(0.342, o.hw - 0.32)) {
      if (!paths.passaggi?.line(a.x, a.z, xx, zz) || paths.street.blocked(xx, zz)) continue;
      a.tx = xx;
      a.tz = zz;
      return true;
    }
    const n = -o.n * segno,
      m = -o.m * segno;
    a.tx = a.x;
    a.tz = a.z;
    a.guarda = atan2(n, m);
    if (fronte(a, n, m) < 0.78) return true;
    if (!o.ghost) {
      if (!o.open && !o.broken) o.force?.(a);
      return true;
    }
    if (o.passaggio > c.run.time) return true;
    if (salta(paths, a, n, m, true)) {
      o.passaggio = c.run.time + a.edge.duration + 0.12;
      return true;
    }
    // Vicino al vetro basta arretrare di un mezzo passo prima del salto.
    if (abs(v) < 0.7 && paths.passaggi?.line(a.x, a.z, xx, zz)) {
      a.tx = xx;
      a.tz = zz;
      return true;
    }
  }
  return false;
}
function ammissibile(paths, a, e, y, vetro) {
  return (
    e &&
    e.window === vetro &&
    (!e.pose || e.layer) &&
    e.cima - y <= (alti.has(a.kind) ? 2.14 : a.boss ? 1.62 : 1.45) &&
    (e.layer || !paths.street.blocked(e.x, e.z))
  );
}
// La griglia di cammino aggira i muretti. Se l'inseguitore vede la preda,
// cerca una presa sul segmento prima che la griglia lo mandi alla deviazione.
// La previsione non dà il via al salto. Alla battuta si riprova l'intero arco
// dal punto effettivamente raggiunto, compresa la verifica degli altri corpi.
function avvicina(paths, a, u, v, d) {
  const griglia = paths.passaggi;
  if (!griglia || !a.sees || d > 9.5 || d < 2.35 || a.stuck > 1.05) return false;
  let q = a.rincorsa;
  if (q && (q.fine < a.age || q.u * u + q.v * v < 0.89 || (q.x - a.x) * u + (q.z - a.z) * v < -0.26))
    q = a.rincorsa = null;
  if (!q) {
    if (a.prossimoVarco > a.age) return false;
    a.prossimoVarco = a.age + 0.32;
    const fine = min(4.88, d - 0.54);
    for (let k = 1.31; k < fine; k += 0.18) {
      if (!griglia.blocked(a.x + k * u, a.z + k * v)) continue;
      const x = a.x + (k - 0.92) * u,
        z = a.z + (k - 0.92) * v;
      if (griglia.blocked(x, z) || !griglia.line(a.x, a.z, x, z)) return false;
      const feet = paths.floor(x, z, a);
      const e = scavalco(
        paths.c.fisica,
        { x, z, feet, layer: 0, onGround: true, posture: 0, sprint: 0 },
        u,
        v,
      );
      if (!ammissibile(paths, a, e, feet, false)) return false;
      a.rincorsa = q = { x, z, u, v, fine: a.age + min(2.32, 0.72 + k / 2.1) };
      break;
    }
    if (!q) return false;
  }
  a.tx = q.x + 0.19 * q.u;
  a.tz = q.z + 0.19 * q.v;
  a.guarda = atan2(u, v);
  return true;
}
function salta(paths, a, dx, dz, vetro) {
  const c = paths.c;
  const s = { x: a.x, z: a.z, feet: a.y, layer: a.layer, posture: 0, onGround: true, sprint: 0 };
  const e = scavalco(c.fisica, s, dx, dz);
  if (!ammissibile(paths, a, e, a.y, vetro)) return false;
  if (
    paths.z.actors.some(
      (b) => b !== a && !b.dead && b.edge && hypot(b.edge.to.x - e.x, b.edge.to.z - e.z) < 0.642,
    )
  )
    return false;
  const meta = { x: e.x, y: e.y, z: e.z, layer: e.layer };
  paths.begin(a, a, meta, null, 'vault', e.duration * (a.kind === 'ragno' ? 1.081 : 1.307) + 0.127);
  if (!a.edge) return false;
  a.rincorsa = null;
  a.edge.arco = e;
  a.edge.temp = {};
  a.edge.vetro = e.window;
  a.indizio && (a.memory = max(a.memory, a.edge.duration + 0.94));
  return true;
}
export function scavalca(paths, a, p) {
  if (
    !paths.c.fisica ||
    a.edge ||
    a.leap ||
    a.stun ||
    a.wake ||
    a.swing ||
    a.ritorno ||
    a.sospeso ||
    a.honey ||
    a.frozen ||
    a.baked ||
    a.tripped ||
    a.sleep ||
    a.dormiente ||
    a.age < 0.37 ||
    a.crawl ||
    a.layer ||
    p.layer
  )
    return false;
  const dx = p.x - a.x,
    dz = p.z - a.z,
    d = hypot(dx, dz);
  if (d < 0.412) return false;
  if (finestra(paths, a, p, d)) return true;
  if (d < 1.3 || a.kind === 'gonfio' || a.kind === 'fame' || a.leap || a.tentativo > a.age) return false;
  const u = dx / d,
    v = dz / d;
  if (fronte(a, u, v) < 0.52) return false;
  if (paths.passaggi && paths.passaggi.line(a.x, a.z, a.x + u * 1.45, a.z + v * 1.45))
    return avvicina(paths, a, u, v, d);
  if (
    a.rincorsa &&
    (a.rincorsa.x - a.x) * u + (a.rincorsa.z - a.z) * v > 0.17 &&
    avvicina(paths, a, u, v, d)
  )
    return true;
  a.rincorsa = null;
  a.tentativo = a.age + 0.269;
  return salta(paths, a, u, v, false);
}
export function superamento(a, e, t, dt) {
  const q = e.arco;
  ruotaVerso(a, atan2(q.x - q.x0, q.z - q.z0), dt);
  const f = traiettoria(q, t, e.temp);
  a.x = f.x;
  a.z = f.z;
  a.y = f.feet;
  a.above = max(0, a.y - min(e.y, q.y));
  const ang = atan2(q.x - q.x0, q.z - q.z0);
  e.appoggio = q.contact - ((a.x - e.x) * sin(ang) + (a.z - e.z) * cos(ang));
  e.altezza = q.handY - a.y;
}

// Il tratto aereo è lo stesso per la prova di spazio e per l'integrazione.
// La caduta parte oltre la gronda e conserva l'accelerazione verticale.
function discesa(e, t, q) {
  const u = t * t;
  q.x = e.x + (e.to.x - e.x) * t;
  q.z = e.z + (e.to.z - e.z) * t;
  q.y = e.y + (e.to.y - e.y) * u + 0.36 * 4 * t * (1 - t);
}
export function stacco(paths, a, p) {
  if (
    a.layer !== 1 ||
    p.layer !== 0 ||
    a.crawl ||
    a.boss ||
    a.swing ||
    a.stun ||
    a.edge ||
    a.leap ||
    a.atterrato ||
    !paths.c.fisica
  )
    return false;
  if (a.discesaDopo > a.age) return false;
  a.discesaDopo = a.age + 0.52;
  const dx = p.x - a.x,
    dz = p.z - a.z,
    d = hypot(dx, dz);
  if (d < 1.18) return false;
  const lunga = a.kind === 'ragno' || a.kind === 'salto';
  const s = { x: a.x, z: a.z, layer: 0, feet: a.y };
  for (const l of lunga ? [2.53, 3.76, 1.78] : [1.96, 2.72]) {
    const x = a.x + (dx / d) * l,
      z = a.z + (dz / d) * l,
      y = paths.c.traversal.ground(x, z);
    const caduta = a.y - y,
      tempo = Math.sqrt((caduta + 1.44) / 8.41);
    if (caduta < 1.54 || caduta > (lunga ? 8.86 : 4.91) || paths.street.blocked(x, z)) continue;
    const arco = { x: a.x, z: a.z, y: a.y, to: { x, y, z, layer: 0 } };
    let libera = true;
    const q = {},
      blocs = paths.c.fisica.vicini(s, 5);
    for (let i = 1; i <= 28; i++) {
      const t = i / 28;
      discesa(arco, t, q);
      if (
        paths.roofs.roof(q.x, q.z) > q.y + 0.087 ||
        !paths.c.fisica.libero(s, q.x, q.z, q.y, 1.67, 0.235, blocs)
      ) {
        libera = false;
        break;
      }
    }
    if (!libera) continue;
    paths.begin(a, a, arco.to, null, 'vault', tempo);
    if (!a.edge) return false;
    a.edge.caduta = true;
    return true;
  }
  return false;
}
export function atterra(a, e, t, dt) {
  ruotaVerso(a, atan2(e.to.x - e.x, e.to.z - e.z), dt);
  discesa(e, t, a);
  a.above = 0;
  if (t === 1) {
    a.atterrato = 0.69;
    a.film && (a.film.bump = -2);
  }
}
