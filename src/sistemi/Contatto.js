// Il punto dell'assalto vive nello spazio locale dell'infetto, in metri
// prima della scala. È anche il bersaglio del risolutore delle braccia.
const { min, max, hypot, sin, cos, atan2, abs } = Math;
const limita = (x, l, h) => max(l, min(h, x));
export const GESTO = Object.freeze({ colpo: 1, presa: 2, morso: 3, scala: 4, porta: 5 });
export const BATTUTA = Object.freeze({
  prepara: 0.143,
  carica: 0.309,
  contatto: 0.531,
  uscita: 0.663,
  recupero: 0.824,
});
export const durataAttacco = (a, q) =>
  q?.tipo === GESTO.scala
    ? 0.787
    : q?.tipo === GESTO.presa
      ? 0.746
      : q?.tipo === GESTO.morso
        ? 0.641
        : a.boss
          ? 0.879
          : 0.618;
export function faseAttacco(u) {
  return u < BATTUTA.prepara
    ? 'preparazione'
    : u < BATTUTA.carica
      ? 'anticipo'
      : u < BATTUTA.contatto
        ? 'movimento'
        : u <= BATTUTA.contatto + 0.026
          ? 'contatto'
          : u < BATTUTA.recupero
            ? 'recupero'
            : 'ritorno';
}
const basso = (a) => a.crawl || a.type === 3 || a.type === 5;
export function distanzaAssalto(a) {
  const h = a.bite ? 0.624 : basso(a) ? 0.812 : a.armLoss ? 0.794 : a.boss ? 0.981 : 0.908;
  return h * a.scale + 0.29;
}
const quota = (a, tipo) =>
  tipo === GESTO.scala ? 1.13 : basso(a) ? 0.467 : tipo === GESTO.morso ? 1.384 : 1.277;
function mira(a, q, p) {
  const dx = p.x - a.x,
    dz = p.z - a.z;
  const f = sin(a.yaw),
    g = cos(a.yaw);
  const h = p.posture === 2 ? 0.575 : p.posture === 1 ? 1.21 : 1.796;
  const base = (p.feet ?? a.y) - a.y;
  q.h = limita(
    limita(quota(a, q.tipo) * a.scale, base + 0.176, base + h - 0.135) / a.scale,
    basso(a) ? 0.295 : 0.397,
    basso(a) ? 0.716 : q.tipo === GESTO.scala ? 1.748 : 1.56,
  );
  q.x = limita((dx * g - dz * f) / a.scale, -0.218, 0.218);
  q.z = limita(
    (dx * f + dz * g - (q.tipo === GESTO.scala && base > 1.19 ? 0.149 : 0.236)) / a.scale,
    q.tipo === GESTO.scala ? -0.412 : 0.202,
    (distanzaAssalto(a) - 0.237) / a.scale,
  );
}
function crea(a, tipo, p) {
  const mano = a.armLoss ? +a.body.removed[2] : a.attackStyle % 2;
  const q = { tipo, mano, esito: 0, member: p?.member };
  a.assalto = q;
  a.swing = 1;
  if (p) mira(a, q, p);
  return q;
}
export function interrompi(a) {
  a.assalto = null;
  a.swing = 0;
}
function incapace(a) {
  return (
    a.sleep ||
    a.dormiente ||
    a.atterrato > 0 ||
    a.attesa > 0 ||
    a.wake ||
    a.stun ||
    a.confused ||
    a.dead ||
    a.honey ||
    a.frozen ||
    a.baked ||
    a.downUntil ||
    a.leap ||
    a.regia ||
    a.sospeso ||
    a.tripped ||
    a.cast ||
    a.chant ||
    a.emerge > 0 ||
    a.apparizione > 0
  );
}
export function urtaInfisso(a, o, rompi) {
  if (a.swing || incapace(a) || a.edge || (a.bash > 0 && a.bash > a.age)) return;
  const x = a.x - o.x,
    z = a.z - o.z;
  const lungo = limita(x * o.m - z * o.n, -o.hw, o.hw);
  const dx = o.x + lungo * o.m - a.x,
    dz = o.z - lungo * o.n - a.z;
  const d = hypot(dx, dz);
  if (!d || d > 1.51) return;
  // Lo sforzo si scarica contro il battente, senza poter colpire
  // contemporaneamente il giocatore che si trova dall'altra parte.
  const q = crea(a, GESTO.porta);
  q.ang = atan2(dx, dz);
  q.porta = o;
  q.rompi = rompi;
  q.h = limita(o.y + o.h * 0.59 - a.y, 0.62, 1.49) / a.scale;
  q.z = limita(d / a.scale, 0.211, 0.844);
  q.x = 0;
  a.bash = a.age + 1.11;
}
function libero(z, a, p, scala) {
  if (scala) {
    if (!p.climbing || !a.edge?.ladder) return false;
    const b = a.edge.ladder,
      d = z.paths?.c?.ladders?.active || p.climbing.ladder || p.climbing;
    if (Number.isFinite(d.x + d.z) && hypot(d.x - b.x, d.z - b.z) > 0.66) return false;
    return !z.paths?.c?.interactions?.between?.(a, p);
  }
  return a.layer === (p.layer || 0) && (z.paths?.line(a, p) ?? z.field.clearLine(a.x, a.z, p.x, p.z));
}
function colpisce(z, a, q, p, range, scala) {
  if (p.member !== q.member || !libero(z, a, p, scala)) return false;
  const f = sin(a.yaw),
    g = cos(a.yaw);
  const dx = p.x - a.x,
    dz = p.z - a.z;
  const base = p.feet ?? a.y,
    h = p.posture === 2 ? 0.6 : p.posture === 1 ? 1.25 : 1.799;
  const y = a.y + a.scale * q.h,
    x = dx * g - dz * f - q.x * a.scale,
    v = dx * f + dz * g;
  if (hypot(dx, dz) > range || (!scala && v <= 0)) return false;
  // La mano percorre il tratto fino alla massima estensione. Il bersaglio è una capsula verticale.
  const r = q.tipo === GESTO.morso ? 0.327 : q.tipo === GESTO.presa ? 0.402 : 0.369;
  const c = scala ? abs(v - q.z * a.scale) : max(0, v - q.z * a.scale);
  const scartoY = max(0, base + 0.123 - y, y - base - h + 0.122);
  if (x * x + c * c + scartoY * scartoY > r * r) return false;
  return true;
}
export function attacca(z, a, p, dt, scala = false) {
  if (!a.swing) a.assalto = null;
  if (incapace(a)) {
    interrompi(a);
    return;
  }
  const range = distanzaAssalto(a),
    dx = p.x - a.x,
    dz = p.z - a.z,
    d = hypot(dx, dz);
  if (!a.assalto) {
    if (
      a.cool > 0 ||
      a.age < (a.boss ? 2.04 : 0.72) ||
      d > range + 0.096 ||
      (a.edge && !scala) ||
      (a.bite && scala)
    )
      return;
    const y = abs((p.feet ?? a.y) - a.y);
    // Da sotto si può sfiorare la scarpa sui pioli superiori. L'esito
    // viene sempre risolto contro la capsula al fotogramma di contatto.
    const presa = scala && !basso(a) && p.feet > a.y;
    if (y > (presa ? 1.934 * a.scale : scala ? 0.836 : basso(a) ? 0.575 : 0.982)) return;
    const fronte = dx * sin(a.yaw) + dz * cos(a.yaw);
    if (!scala && (fronte < d * 0.66 || (a.sees === false && d > 1.138))) return;
    if (!libero(z, a, p, scala)) return;
    a.attackStyle = (a.attackStyle + 1 + Math.floor(z.rng() * 4)) % 5;
    const tipo = scala
      ? GESTO.scala
      : a.bite
        ? GESTO.morso
        : a.attackStyle === 3 && !a.armLoss && !basso(a) && !a.boss
          ? GESTO.presa
          : GESTO.colpo;
    crea(a, tipo, p);
    a.cool = (a.boss ? 1.71 : 1.83) + 0.211 * z.rng() - min(0.29, a.danger * 0.012);
  }
  const q = a.assalto,
    porta = q.tipo === GESTO.porta;
  if (scala !== (q.tipo === GESTO.scala) || (a.body.removed[2 + q.mano] && !a.bite)) {
    interrompi(a);
    return;
  }
  const old = 1 - a.swing;
  if (old < BATTUTA.carica && !porta && q.member === p.member) mira(a, q, p);
  let u = old + dt / durataAttacco(a, q);
  if (!q.esito && u >= BATTUTA.contatto) {
    // Almeno un fotogramma completo sulla battuta, anche sotto carico.
    u = BATTUTA.contatto;
    q.esito = 2;
    if (porta) {
      if (
        !q.porta.open &&
        !q.porta.broken &&
        !q.porta.ghost &&
        cos(a.yaw - q.ang) > 0.541 &&
        hypot(a.x - q.porta.x, a.z - q.porta.z) < q.porta.radius + 1.23
      ) {
        q.esito = 1;
        q.rompi();
      }
    } else if (colpisce(z, a, q, p, range, scala)) {
      q.esito = 1;
      if (z.team || z.cooldown <= 0) {
        z.cooldown = 0.48;
        const amount = scala
          ? a.boss
            ? 24
            : 11
          : Math.round(
              ((a.boss ? 18 : 8) + (a.type === 2 ? 3 : 0) + min(a.danger * 0.53, 19)) *
                (a.disarmato ? 0.27 : a.bite ? 0.58 : a.armLoss ? 0.78 : 1),
            );
        a.swing = 1 - u;
        z.emit('damage', {
          id: a.id,
          name: a.name,
          serial: a.serialNo,
          kind: a.kind,
          boss: a.boss,
          x: a.x,
          y: a.y,
          z: a.z,
          layer: a.layer,
          to: p.member,
          amount,
          gesto: q,
        });
      }
    }
  }
  a.swing = max(0, 1 - u);
  if (!a.swing) a.assalto = null;
}
export function ruotaVerso(a, angolo, dt, rapidita = 5.1) {
  const v = angolo - a.yaw;
  const d = atan2(sin(v), cos(v)),
    limite = rapidita * dt;
  a.yaw += limita(d * (1 - Math.exp(-dt * 9.5)), -limite, limite);
}
export function orienta(a, p, direzione, dt) {
  const q = a.assalto,
    t = 1 - a.swing;
  if (q && t >= BATTUTA.carica && t < BATTUTA.recupero) return;
  if (q && t < BATTUTA.carica) direzione = q.ang ?? atan2(p.x - a.x, p.z - a.z);
  if (Number.isFinite(direzione)) ruotaVerso(a, direzione, dt, a.boss ? 3.46 : a.crawl ? 3.23 : 5.14);
}
