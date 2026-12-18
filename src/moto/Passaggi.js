import { MathUtils, Quaternion } from 'three';
import { Posa, indice, smooth, saturate, windowed, wrap, angle, ossa } from './Archivio.js';
import { V } from './Appoggi.js';
const { PI, sin, cos, abs, hypot, min, max, floor } = Math,
  { lerp, clamp } = MathUtils;
const y = V(0, 1),
  x = V(1),
  z = V(0, 0, 1),
  delta = V(),
  pole = V(),
  foot = V(),
  target = V(),
  Q = new Quaternion();
export const passaggi = [],
  gruppi = {};
function crea(key, label, moves, variants, duration, loop = false) {
  gruppi[key] = variants.split('|').map((v, n) => {
    const base = 'lu_' + moves.split(' ')[n % moves.split(' ').length];
    const g = {
      id: 'varco.' + key + '.' + n,
      classe: 'Attraversamento',
      persona: 'Stefanino',
      mode: key,
      n,
      name: label + ' · ' + v,
      base,
      seconds: duration || indice[base].duration,
      loop,
    };
    passaggi.push(g);
    return g;
  });
}
crea(
  'basso',
  'Muretto',
  'basso appoggio_doppio recinzione',
  'appoggio destro|due mani|fianco sinistro|fronte raccolto',
  0.61,
);
crea('stacco', 'Stacco basso', 'basso tirata', 'volo laterale|piede avanti|in spinta', 0.57);
crea(
  'rete',
  'Recinzione',
  'recinzione appoggio_doppio',
  'torsione destra|appoggio alto|torsione sinistra|in sella',
  0.72,
);
crea(
  'davanzale',
  'Finestra',
  'davanzale basso appoggio_doppio',
  'spalla destra|a piedi uniti|perno|spalla sinistra',
  0.68,
);
crea(
  'balcone',
  'Balcone',
  'balcone tirata uscita',
  'trazione|gamba alta|scavalco esterno|di slancio',
  0.86,
);
crea(
  'cornice',
  'Piano rialzato',
  'cornice tirata spinta',
  'salita bassa|ginocchio|appoggio largo|rincorsa',
  0.64,
);
crea('volo', 'Salto fra superfici', 'tirata recinzione tetto', 'raccolto|laterale|in allungo', 0.58);
crea('discesa', 'Discesa', 'discesa basso tirata', 'ginocchia|singolo appoggio|arretra', 0.61);
crea('tetto', 'Tetto', 'tetto discesa ripresa', 'falda sinistra|falda destra|colmo|assorbimento', 0.51);
crea('scivola', 'Scivolamento', 'scivolata sbilanciato ripresa', 'freno|equilibrio|rialzata', 0.71);
crea('accosta', 'Scala · attacco', 'presa appoggio_doppio', 'dal basso|dall’alto', 0.56);
crea('salita', 'Scala · salita', 'scaletta tirata', 'regolare|trazione rapida', 0.72, true);
crea('scendi', 'Scala · discesa', 'scaletta scivolo_pioli', 'piolo per piolo|scivolata', 0.87, true);
crea('sosta', 'Scala · pausa', 'presa scaletta', 'riposo|guarda a destra|guarda a sinistra', 2.14, true);
crea('bordo', 'Scala · bordo', 'uscita balcone discesa', 'in quota|dal pozzo|a terra', 0.69);
crea('lascia', 'Scala · distacco', 'sgancio discesa', 'salto|rilascio', 0.41);
crea(
  'tombino',
  'Chiusino',
  'abbassa presa leva copertura pesa trascina chiave',
  'accucciata|prima presa|sforzo|sollevamento|spinta|guarda in basso|chiusura',
  1.49,
);
export function configPasso(s, end, x, z) {
  if (!end) return end;
  const rise = (end.handY ?? end.y ?? s.feet + 0.79) - s.feet,
    d = hypot(end.x - s.x, end.z - s.z);
  const near = end.contact ?? max(0.24, d - 0.96);
  const type = end.window
    ? 'davanzale'
    : end.fascia === 'presa'
      ? 'balcone'
      : end.fascia === 'salita'
        ? 'cornice'
        : end.fence
          ? 'rete'
          : end.balcony
            ? 'balcone'
            : end.fascia === 'rapido'
              ? 'stacco'
              : end.y > s.feet + 0.38
                ? 'cornice'
                : rise < 0.55
                  ? 'stacco'
                  : 'basso';
  const g = gruppi[type],
    index =
      s.sprint > 0.6
        ? g.length - 1
        : s.strafe > 0.21
          ? 0
          : s.strafe < -0.21
            ? 2
            : Math.abs(floor(s.phase / PI + 0.5) + floor(rise * 7)) % g.length;
  const entry = g[index % g.length];
  const spot = clamp(near, 0.13, d - 0.01);
  const mid = clamp(spot / d, 0.12, 0.81);
  const at = 0.5 + sin(Math.asin(mid * 2 - 1) / 3);
  return {
    ...end,
    entry,
    duration: end.duration ?? entry.seconds,
    arc: clamp(end.window ? 0.949 : end.y > s.feet + 0.37 ? 0.43 + 0.24 * rise : rise + 0.111, 0.46, 1.28),
    focus: V(s.x + x * spot, s.feet + rise, s.z + z * spot),
    axis: Math.atan2(x, z),
    at: end.up ? end.up * (end.fascia === 'presa' ? 0.31 : 0.53) : clamp(at - 0.086, 0.175, 0.58),
    height: rise,
  };
}
export function pinza() {
  return { hands: [V(), V()], feet: [V(), V()], air: [0, 0, 0, 0], indices: [0, 0, 0, 0], on: 0 };
}
export function puntiScala(buf, a, mode, h, u, up, move, fast, yaw) {
  const approach = mode === 'enter',
    exit = mode === 'exit',
    lo = up ? 0 : 1;
  const turn = angle(PI + a.angle - yaw);
  const entry = approach
    ? gruppi.accosta[lo]
    : exit
      ? gruppi.bordo[!up ? 2 : a.portal ? 1 : 0]
      : move > 0
        ? gruppi.salita[+fast]
        : move < 0
          ? gruppi.scendi[+fast]
          : gruppi.sosta[abs(turn) < 0.33 ? 0 : turn < 0 ? 2 : 1];
  const slide = entry === gruppi.scendi[1],
    r = (h + 1.49) / a.gap - 0.5;
  buf.on = approach ? smooth((u - 0.31) / 0.49) : exit ? 1 - smooth((u - 0.064) / 0.65) : 1;
  buf.entry = entry;
  buf.mode = mode;
  buf.fast = fast;
  buf.up = up;
  buf.turn = turn;
  buf.ladder = a;
  buf.phase = approach || exit ? u : wrap(r * 0.5);
  for (let j = 0; j < 4; j++) {
    const k = j % 2,
      sgn = k ? -1 : 1,
      hand = j < 2;
    const cu = hand ? r : (h + 0.219) / a.gap - 0.5,
      stagger = hand ? 1 - k : k;
    const step = floor((cu - stagger) / 2) * 2 + stagger;
    const f = smooth((cu - step - 0.496) / 1.008);
    const index = clamp(step + 0.5 + 2 * f, 0.5, a.count - 0.5);
    const air = (buf.air[j] = sin(PI * f));
    buf.indices[j] = index - 0.5;
    const w = sgn * (hand ? (slide ? 0.304 : 0.22) : slide ? 0.226 : 0.124);
    const pull = hand ? (slide ? 0.023 : 0.012 + 0.107 * air) : 0.114 + 0.081 * air;
    const base =
      a.base +
      (slide ? clamp(cu + 0.5 + (hand ? 0.124 : -0.253) * sgn, 0.5, a.count - 0.5) : index) * a.gap;
    (hand ? buf.hands : buf.feet)[k].set(
      a.x + a.m * w + a.n * pull,
      base + (hand ? 0 : 0.098),
      a.z - a.n * w + a.m * pull,
    );
  }
  return buf;
}
export function cornice(buf, e) {
  const t = e.t,
    g = e.entry,
    i = g.n,
    h = g.mode === 'balcone' || g.mode === 'cornice',
    q = g.mode === 'davanzale';
  buf.entry = g;
  buf.phase = t;
  buf.ladder = null;
  buf.mode = 'vault';
  buf.turn = 0;
  buf.on = windowed(
    t,
    0.03,
    max(0.126, e.at - 0.03),
    min(0.72, e.up ? e.up + 0.025 : e.at + (h ? 0.15 : 0.09)),
    min(0.97, e.up ? e.up + 0.24 : e.at + (h ? 0.37 : 0.296)),
  );
  const side = cos(e.axis),
    front = sin(e.axis);
  for (let k = 0; k < 2; k++) {
    const hand = buf.hands[k],
      s = k ? 1 : -1;
    const spread = (q ? 0.251 : h ? 0.218 : 0.182) + 0.023 * (i === 2);
    const reach = (k === 0 ? -1 : 1) * spread;
    hand.copy(e.focus);
    hand.x += reach * side;
    hand.z -= reach * front;
    hand.y += 0.03;
    const single = !q && !h && (i === 0 || i === 2);
    buf.air[k] = single && k !== (i === 2 ? 1 : 0) ? 1 : 0.21;
    if (single && buf.air[k] === 1) {
      hand.y += 0.455 * sin(PI * t);
      hand.x += s * 0.21 * side - front * 0.22;
      hand.z -= s * 0.21 * front + side * 0.22;
    }
  }
  return buf;
}
export function project(out, pt, cam, lo = 0, hi = Infinity) {
  const zoom = Math.tan((27 * PI) / 180) / Math.tan((cam.fov * PI) / 360);
  out.copy(pt).applyMatrix4(cam.matrixWorldInverse).multiplyScalar(1000);
  out.x *= zoom;
  out.y *= zoom;
  if (out.z > -35) out.z = -35;
  return out.clampLength(lo, hi);
}
export function calata(out, r, cam) {
  cam.updateMatrixWorld();
  out.weight = r.on;
  out.openL = r.air[1];
  out.openR = r.air[0];
  project(out.left, r.hands[1], cam, 114, r.ladder ? 835 : 569);
  project(out.right, r.hands[0], cam, 114, r.ladder ? 835 : 569);
  return out;
}
// Variazioni anatomiche e di anticipo. Usato sia dalla scena che dal banco F8.
export function samplePasso(p, g, t, amp = 1) {
  const n = g.n,
    s = n % 2 ? 1 : -1,
    m = g.mode,
    mark = g.loop ? 1 : sin(PI * t);
  const q = p.leggi(g.base, m === 'scendi' && n === 0 ? 1 - t : t, g.loop);
  const high = m === 'balcone' || m === 'cornice',
    rest = m === 'sosta';
  if (rest && n) p.ruota(Q.setFromAxisAngle(y, s * 0.91), ossa.capo, 1);
  const offset = n > 1 ? 0.16 : n * 0.07;
  if (g.base === 'lu_sgancio' || m === 'lascia')
    p.ruota(Q.setFromAxisAngle(x, 0.39 * mark * s), ossa.busto);
  if (
    g.base === 'lu_recinzione' ||
    m === 'rete' ||
    m === 'basso' ||
    m === 'davanzale' ||
    m === 'stacco' ||
    m === 'volo'
  ) {
    p.ruota(Q.setFromAxisAngle(y, (0.26 + 0.14 * n) * s * mark), ossa.gambe);
    p.ruota(Q.setFromAxisAngle(z, ((m === 'davanzale' ? 0.37 : 0.137) + offset) * s * mark), ossa.busto);
    q.root.x += s * (0.043 + offset * 0.28) * mark;
    q.v[12 + (n % 2)].x += s * (0.125 + offset) * mark;
    if (m === 'davanzale') q.root.y -= 0.188 * mark;
  } else if (high || m === 'accosta' || m === 'bordo' || m === 'salita') {
    const h = mark * (0.24 + offset);
    p.ruota(Q.setFromAxisAngle(x, h), ossa.busto);
    q.v[12 + (n % 2)].y += h * 0.37;
    q.v[14 + (n % 2)].z += h * 0.46;
  } else if (m === 'tetto' || m === 'discesa' || m === 'scivola') {
    p.ruota(Q.setFromAxisAngle(z, (0.139 + offset) * s * mark), ossa.busto);
    q.root.y -= mark * 0.074 * (1 + n * 0.3);
  } else if (m === 'sosta' || m === 'scendi') {
    q.root.x += 0.065 * s * amp;
    p.ruota(Q.setFromAxisAngle(y, s * (rest ? 0.31 : 0.12)), ossa.busto);
  }
  return p.ricomponi();
}
export function warpa(p, r, yaw, origin, spare) {
  const on = r.on;
  if (!on) return;
  const a = p.v,
    t = r.phase;
  const pose = samplePasso(spare, r.entry, t);
  if (r.ladder) {
    const q = r.ladder,
      phase = t * 2 * PI;
    p.interpola(pose, on, ossa.tutto);
    const side = 0.026 * sin(phase);
    a[0].set(
      lerp(a[0].x, side, on),
      lerp(a[0].y, 0.754 + 0.034 * cos(phase * 2), on),
      lerp(a[0].z, 0.016 + 0.021 * sin(phase), on),
    );
    for (let k = 0; k < 2; k++) {
      foot.copy(r.feet[k]).sub(origin).applyAxisAngle(y, -yaw).sub(a[0]);
      target.copy(a[14 + k]).lerp(foot, on);
      p.arto(k, true, target, pole.set(k ? 0.413 : -0.413, -0.3, 1));
      a[16 + k]
        .copy(a[14 + k])
        .add(delta.set(0, -0.061, 0.17).applyAxisAngle(y, angle(q.angle + PI - yaw)));
    }
    if (r.entry.mode !== 'sosta') p.ruota(Q.setFromAxisAngle(y, clamp(-r.turn, -1.22, 1.22)), ossa.capo, 1);
  } else {
    const alpha = windowed(t, 0, 0.18, 0.76, 1);
    p.interpola(pose, alpha);
    // La traiettoria verticale del controller è già stata applicata. Piega sulle anche
    // all'aggancio e raccoglie i piedi per seguire il profilo dell'ostacolo.
    const h = clamp(r.hands[0].y - origin.y + 0.07, 0.312, 0.72);
    a[0].y = lerp(a[0].y, h, on);
    for (let i = 0; i < 2; i++) {
      a[14 + i].y = max(0.066 - a[0].y, a[14 + i].y);
      a[12 + i].z += 0.11 * on;
    }
    p.ricomponi();
  }
  return p;
}
