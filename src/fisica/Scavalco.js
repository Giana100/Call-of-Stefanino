import { quota, profilo, RAGGIO as R, passaggio } from './Contorni.js';
import { boxHit } from '../sistemi/InteractionManager.js';
import { MOVIMENTO as M, passo } from './Capsula.js';

const { max, min, hypot, abs, ceil } = Math;
const clamp = (x, a, b) => min(b, max(a, x));
const smooth = (q) => {
  const t = clamp(q, 0, 1);
  return t * t * (3 - 2 * t);
};
export function fascia(h, boost = 0, conf = M) {
  if (h <= conf.gradino + 0.0001) return 'passo';
  if (h <= conf.scavalco) return 'rapido';
  if (h <= conf.appoggio) return 'appoggio';
  if (h <= conf.salita) return 'salita';
  if (h <= conf.presa + boost) return 'presa';
  return null;
}
// Intervallo esatto di ingresso e uscita della retta nell'ingombro orientato.
// Il successivo shapecast include il raggio del torace anche in diagonale.
export function spessore(o, s, dx, dz) {
  const x = s.x - o.x,
    z = s.z - o.z;
  let a = -Infinity,
    b = Infinity;
  for (let k = 0; k < 2; k++) {
    const f = k ? x * o.n + z * o.m : x * o.m - z * o.n,
      v = k ? dx * o.n + dz * o.m : dx * o.m - dz * o.n,
      r = k ? o.hd : o.hw;
    if (abs(v) < 1e-7) {
      if (abs(f) > r) return;
      continue;
    }
    const low = (-r - f) / v,
      high = (r - f) / v;
    a = max(a, min(low, high));
    b = min(b, max(low, high));
    if (a > b) return;
  }
  return { a, b };
}
const durata = { rapido: 0.376, appoggio: 0.523, salita: 0.774, presa: 1.04 };
export function traiettoria(e, t, out) {
  const high = e.fascia === 'salita' || e.fascia === 'presa',
    ledge = e.fascia === 'presa';
  const u = e.up,
    v = e.down;
  // Prima si caricano gli avambracci. La vita supera lo spigolo prima
  // del bacino e il piede ritrova quota solo dopo il bordo di uscita.
  const f =
    e.start * smooth(t / u) +
    (e.exit - e.start) * smooth((t - u) / (v - u)) +
    (1 - e.exit) * smooth((t - v) / (1 - v));
  const grab = ledge ? 0.18 : high ? 0.087 : 0.002;
  const step = smooth((t - grab) / (u - grab));
  const sway = Math.sin(t * Math.PI);
  const y = e.h0 + (e.cima - e.h0) * step + (e.y - e.cima) * smooth((t - v) / (1 - v));
  out.x = e.x0 + (e.x - e.x0) * f;
  out.z = e.z0 + (e.z - e.z0) * f;
  out.feet = y + (ledge ? 0.055 : high ? 0.054 : 0.081) * sway;
  out.eye =
    1.68 -
    (e.window ? 0.72 : high ? 0.41 : e.fascia === 'rapido' ? 0.19 : 0.33) * sway -
    0.066 * Math.sin(t * 2 * Math.PI);
  return out;
}
function suolo(c, s, x, z, high) {
  if (s.layer < 0) return c.under.floor(x, z);
  if (s.indoor) return c.level.alt(x, z);
  // Un atterraggio dentro una bottega deve finire sul pavimento, anche
  // quando il dislivello dalla strada eccede quello di un singolo gradino.
  const h = max(c.level.alt(x, z), c.notte?.dentro?.(x, z)?.y ?? -Infinity);
  const roof = c.engine.roofs?.roof(x, z);
  return Number.isFinite(roof) && roof <= high + 0.14 && roof > h + 0.26 ? roof : h;
}
const forma = (s) => ({ x: s.x, z: s.z, layer: s.layer, indoor: s.indoor, feet: s.feet, posture: 0 });
export function scavalco(fisica, s, dx, dz, boost = 0) {
  const l = hypot(dx, dz);
  if (l < 0.5 || s.climbing || s.action || s.onGround === false) return;
  dx /= l;
  dz /= l;
  const c = fisica.c,
    base = !s.layer && !s.indoor ? max(s.feet, c.notte?.dentro(s.x, s.z)?.y ?? -Infinity) : s.feet,
    conf = fisica.cfg;
  const near = fisica.vicini(s, 5),
    hits = [];
  const ray = fisica.ray;
  ray.direction.set(dx, 0, dz);
  let window = null;
  for (const o of near) {
    const aperta = o.window && (o.broken || (o.open && o.ghost));
    if (o.disabled || (!aperta && (!o.solid || o.ghost))) continue;
    const line = spessore(o, s, dx, dz);
    if (!line || line.a > 1.29 || line.b <= 0.045 || line.a < -0.071) continue;
    const x = s.x + dx * line.a,
      z = s.z + dz * line.a;
    if (fisica.escluso(o, x, z) || (!s.indoor && s.layer === 0 && passaggio(x, z) === false)) continue;
    const y = quota(o, x, z);
    if (aperta) {
      if (abs((x - o.x) * o.m - (z - o.z) * o.n) > o.hw - R - 0.04 || abs(dx * o.n + dz * o.m) < 0.5)
        return;
      // Negli spessi muri dei negozi il davanzale si prolunga dietro il vetro.
      const bordo = o.davanzale && spessore(o.davanzale, s, dx, dz);
      if (bordo) {
        line.a = min(line.a, bordo.a);
        line.b = max(line.b, bordo.b);
      }
      window = { ...line, y: o.y, o };
      continue;
    }
    if (y <= base + conf.gradino || y - o.h > base + 1.765) continue;
    ray.origin.set(s.x, clamp(base + 0.48, o.y + 0.012, o.y + o.h - 0.012), s.z);
    const hit = boxHit(o, ray, 1.33);
    hits.push({ ...line, o, y, a: hit?.distance ?? line.a });
  }
  hits.sort((a, b) => a.a - b.a || b.y - a.y);
  let q = hits[0];
  if (window && (!q || q.a >= window.a - 0.28)) {
    if (q && q.o.window && !q.o.ghost) return;
    q = { ...window, attraversa: true };
  }
  if (!q && !s.indoor && s.layer === 0) {
    // Scalino del terreno o labbro di un tetto privo di parete verticale.
    let prev = base;
    for (let j = 1; j <= 15; j++) {
      const d = 0.084 * j,
        x = s.x + d * dx,
        z = s.z + d * dz;
      const y = suolo(c, s, x, z, base + conf.presa + boost);
      if (y - prev > conf.gradino + 0.002) {
        q = { a: d, b: 3.1, y, o: { kind: 'terreno', material: 'Pietra' } };
        break;
      }
      prev = y;
    }
  }
  if (!q) return;
  let limite = 0.64;
  const inizio = q.a;
  // Sul fianco la portiera e la linea dei finestrini sono quasi
  // sovrapposte. Davanti e dietro misuriamo la parte libera del cofano.
  if (q.o.kind === 'cofano') {
    const abitacolo = near.find((v) => v.parent === q.o);
    const parete = abitacolo && spessore(abitacolo, s, dx, dz);
    if (parete && parete.b > q.a) {
      if (parete.a - q.a < 0.56) {
        q = { ...parete, o: abitacolo, y: quota(abitacolo, s.x + dx * parete.a, s.z + dz * parete.a) };
      } else limite = min(limite, parete.a - q.a - R - 0.047);
    }
  }
  const { o, a } = q;
  if (
    (o.force && !q.attraversa && !o.recinto && o.kind !== 'gate') ||
    ['palo', 'tronco', 'paletto', 'bersaglio'].includes(o.kind)
  )
    return;
  const bordo = q.y;
  let top = bordo,
    fine = q.b;
  const range = 1.45 + (s.sprint || 0) * 0.16;
  if (a > range) return;
  // Più pannelli, un solo profilo. Non agganciare un secondo muro nel vuoto.
  for (const hit of hits) {
    if (
      hit.o === o ||
      hit.o === o.parent ||
      hit.a > fine + 0.045 ||
      hit.y <= base + conf.gradino ||
      q.attraversa
    )
      continue;
    if (hit.o.force || (hit.o.edificio && !o.edificio)) continue;
    // Lo schienale fa parte della panca anche quando supera la seduta di 30 cm.
    const panca = o.kind === 'panca' && hit.o.kind === 'panca';
    if (hit.y > top + (panca ? 0.41 : 0.28)) continue;
    fine = max(fine, hit.b);
    top = max(top, hit.y);
  }
  const h = top - base,
    // Dal coronamento di un muro a filo davanzale si entra abbassandosi.
    classe = q.attraversa && h >= -0.254 && h <= conf.gradino ? 'rapido' : fascia(h, boost, conf);
  if (!classe || classe === 'passo') return;
  const high = classe === 'salita' || classe === 'presa',
    large = fine - a;
  const ampio = passo(o) || o.kind === 'terreno' || o.edificio || large > 1.33;
  const appoggia =
    ampio && !q.attraversa && (large > 0.97 || o.edificio || o.kind === 'terreno' || o.kind === 'balcony');
  const d = appoggia ? a + min(limite, max(0.285, large * 0.45)) : fine + (q.attraversa ? 0.811 : 0.5);
  if (d > 3.11 || d <= 0.39 || (!appoggia && large > 1.31)) return;
  const x = s.x + dx * d,
    z = s.z + dz * d;
  let y = suolo(c, s, x, z, top);
  const clone = forma(s);
  if (appoggia && !o.edificio && o.kind !== 'terreno') y = quota(o, x, z);
  else if (appoggia && abs(y - top) > 0.28) return;
  if (!Number.isFinite(y) || y < base - 1.95 || y > base + conf.presa + boost + 0.015) return;
  // Una finestra può dare su un muretto. Si accetta la sommità solo se è
  // vicina alla quota del davanzale e offre un piano per entrambi i piedi.
  const atterraggio = (u, v, terra) =>
    fisica.sotto(clone, u, v, q.attraversa ? top : base, conf.gradino, terra);
  if (!appoggia) y = atterraggio(x, z, y);
  if (s.layer >= 0 && !s.indoor) {
    const roof = c.engine.roofs?.roof(x, z);
    if (Number.isFinite(roof) && abs(roof - y) < 0.107) clone.layer = 1;
    else clone.layer = 0;
  }
  if (!fisica.libero(clone, x, z, y, 1.82, R + 0.011, near)) return;
  if (!appoggia && s.layer === 0 && c.under?.portals?.some((a) => a.open && hypot(x - a.x, z - a.z) < 0.56))
    return;
  if (!appoggia)
    for (const k of [-1, 1]) {
      const u = x + k * dz * 0.19,
        v = z - k * dx * 0.19;
      let land = suolo(c, s, u, v, top);
      if (q.attraversa) land = atterraggio(u, v, land);
      if (!Number.isFinite(land) || land > y + 0.32 || land < y - 0.5) return;
    }
  // Le due mani richiedono una porzione utile di superficie, non il vertice
  // di una scatola. Una mano sola basta per gli ostacoli bassi.
  if (o.hw && high && !q.attraversa) {
    for (const k of [-1, 1]) {
      const u = s.x + dx * (a + 0.075) + k * dz * 0.136,
        v = s.z + dz * (a + 0.075) - k * dx * 0.136;
      if (!profilo(o, u, v, 0.093)) return;
    }
  }
  const e = {
    x0: s.x,
    z0: s.z,
    h0: base,
    x,
    y,
    z,
    layer: clone.layer,
    contact: a + 0.035,
    handY: bordo,
    profondita: large,
    material: o.material,
    kind: o.kind,
    window: !!q.attraversa,
    fence: o.kind === 'recinto',
    balcony: o.kind === 'balcony',
    fascia: classe,
    cima: max(top, y, base) + 0.052,
    up: classe === 'presa' ? 0.59 : high ? 0.51 : 0.375,
    down: appoggia ? 0.88 : high ? 0.792 : 0.686,
    start: clamp((min(inizio, a) - R - 0.039) / d, 0, 0.55),
    exit: appoggia ? 0.83 : clamp((fine + R + 0.032) / d, 0.48, 0.965),
    duration:
      (durata[classe] + 0.079 * max(0, d - 1.1) + (q.attraversa ? 0.154 : 0)) *
      (s.sprint > 0.55 ? 0.923 : 1),
    pose: appoggia,
  };
  // Verifica la curva eseguita dal corpo. Un architrave, un secondo
  // veicolo o un soffitto basso possono invalidare la presa.
  const out = {};
  for (let j = 1, N = max(18, ceil(d / 0.078)); j <= N; j++) {
    const t = j / N;
    traiettoria(e, t, out);
    const height = out.eye + 0.092;
    if (!fisica.libero(clone, out.x, out.z, out.feet, height, R - 0.016, near)) return;
    if (s.indoor && out.feet + height > base + 3.15) return;
    if (s.layer < 0 && out.feet + height > suolo(c, s, out.x, out.z, top) + 2.95) return;
    if (!s.indoor && s.layer === 0) {
      const ceiling = c.props?.ceiling?.(out);
      if (ceiling && out.feet + height > ceiling && ceiling > base + 0.12) return;
      const terrain = c.level.alt(out.x, out.z);
      if (terrain > out.feet + 0.175) return;
    }
  }
  return e;
}
