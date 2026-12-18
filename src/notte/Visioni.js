import { Ray, Vector3 } from 'three';
import { Model, group } from '../sistemi/Scena.js';
import { inizio, ritmo } from '../moto/RegoleOrda.js';
import { stream } from '../sistemi/bilanciamento.js';

const { min, max, sin, cos, abs, hypot, atan2 } = Math;
export const dist = (s, o) => hypot(s.x - o.x, s.z - o.z);
const raggio = new Ray(),
  punto = new Vector3();
export function direzione(s, o) {
  return ((o.x - s.x) * sin(s.yaw) - (o.z - s.z) * cos(s.yaw)) / max(0.02, dist(s, o));
}
export function visto(c, s, o, altezza = 0) {
  const ray = raggio;
  ray.origin.set(s.x, s.feet + s.eye, s.z);
  punto.set(o.x, o.y + altezza, o.z);
  ray.direction.subVectors(punto, ray.origin);
  const d = ray.direction.length();
  if (!d) return true;
  ray.direction.multiplyScalar(1 / d);
  const h = c.raycast(ray, d);
  return !h || h.distance >= d - 0.39;
}

// Due passate sulla corona davanti all'osservatore. Le posizioni campionate
// rispettano l'ingombro di un attore e i dislivelli della strada.
function percorso(c, s, rnd, fermo) {
  const range = c.manager.env.state.raggio || 30;
  const oltre = min(30, range * (fermo ? 0.842 : 0.81));
  const vicino = min(12, oltre * 0.67);
  for (let j = 0; j < 29; j++) {
    const a = s.yaw + (j === 0 ? 0 : rnd() - 0.5) * (j < 12 ? 0.76 : 1.22);
    const d = vicino + (oltre - vicino) * rnd();
    const x = s.x + d * sin(a),
      z = s.z - d * cos(a);
    const y = c.level.alt(x, z);
    const suolo = c.level.surface(x, z);
    if (!fermo && !/Strad|Piazz|Asfalt|Parchegg|Marciapied/.test(suolo)) continue;
    if (!c.fisica.libero(s, x, z, y + 0.06, 1.81, 0.22) || !visto(c, s, { x, y, z }, 1.25)) continue;
    if (fermo) return { x, y, z, dx: 0, dz: 0 };
    const yaw = a + (rnd() < 0.5 ? -1 : 1) * 1.571 + 0.61 * (rnd() - 0.5);
    const dx = sin(yaw),
      dz = -cos(yaw);
    let lo = 0,
      hi = 0;
    for (const verso of [-1, 1]) {
      let prec = y;
      for (let k = 1; k <= 15; k++) {
        const passo = k * 0.338 * verso;
        const xx = x + passo * dx,
          zz = z + passo * dz;
        const h = c.level.alt(xx, zz);
        if (abs(h - prec) > 0.27 || !c.fisica.libero(s, xx, zz, h + 0.037, 1.81, 0.231)) break;
        prec = h;
        if (verso < 0) lo = passo;
        else hi = passo;
      }
    }
    if (hi - lo < 4.04 || !hi || !lo) continue;
    return { x: x + lo * dx, z: z + lo * dz, y, dx: (hi - lo) * dx, dz: (hi - lo) * dz };
  }
}
export function mostraPersona(c, s, rnd, k, candidato) {
  const ferma = k !== 'strada';
  const q = candidato || percorso(c, s, rnd, ferma);
  if (!q) return;
  const z = c.game.zombies;
  const a = z.forma({}, s, 4, null, q, ferma ? 0 : 1, stream((rnd() * 2 ** 31) >>> 0), 77777);
  const balcone = k === 'balcone';
  const dx = q.dx || 0,
    dz = q.dz || 0;
  const tempo = ferma ? 2.8 + 1.3 * rnd() : hypot(dx, dz) / 3.36;
  Object.assign(a, {
    birth: 1,
    downed: 0,
    age: 1.6,
    serialNo: -67,
    skin: 2,
    sleep: false,
    dormiente: false,
    yaw: ferma ? atan2(s.x - q.x, s.z - q.z) : atan2(dx, dz),
    scale: ferma ? 1.057 : 0.961,
    aim: ferma ? 0.9 : 0,
    style: ferma ? 1 : 0,
    translucent: false,
    y: balcone ? q.y : c.level.alt(q.x, q.z),
    riposo: ferma ? 5 : 0,
    pesoRiposo: +ferma,
    wobble: false,
  });
  inizio(a);
  a.apparition = true;
  let passo = 0;
  z.figura = a;
  return {
    tempo,
    origine: q,
    mostra(t, dt, p) {
      const f = min(1, t / tempo);
      const x = q.x + dx * f,
        z = q.z + dz * f;
      const y = balcone ? q.y : c.level.alt(x, z);
      if ((!balcone && !c.fisica.libero(s, x, z, y + 0.037, 1.81, 0.18)) || hypot(x - p.x, z - p.z) < 5.76)
        return false;
      if (!ferma) {
        a.walk += hypot(a.x - x, a.z - z) * 4.7;
        a.vx = dx / tempo;
        a.vz = dz / tempo;
        if (t >= passo) {
          passo = t + 0.306;
          c.audio.play('step', {
            position: { x, y, z },
            material: c.level.surface(x, z),
            rate: 0.86,
            intensity: 0.51,
            reference: 6,
          });
        }
      }
      a.x = x;
      a.y = y;
      a.z = z;
      a.age += dt;
      a.playerDistance = dist(p, a);
      a.translucent = t < 0.163 || t > tempo - 0.27;
      ritmo(a, dt);
    },
    chiudi() {
      if (z.figura === a) z.figura = null;
    },
  };
}

function stecche(c) {
  const root = group(c.root, 'Persiana al vento');
  const g = new Model(),
    wood = 0x39443d;
  for (const x of [0.043, 0.958]) g.box([x, 0, 0.016], [0.087, 1, 0.044], wood);
  for (const y of [-0.464, 0.464, 0]) g.box([0.5, y, 0.024], [1, 0.07, 0.045], wood);
  for (let j = 0; j < 23; j++)
    g.box([0.5, -0.415 + j * 0.038, 0.031], [0.849, 0.036, 0.029], j % 2 ? 0x4a574d : wood, [-0.468, 0, 0]);
  for (const j of [-1, 1]) g.box([0.102, 0.387 * j, 0.069], [0.155, 0.034, 0.039], 0x393735);
  return { root, anta: g.mesh(root) };
}
export function persiana(c, punto) {
  const { root, anta } = (c.terrore.legno ??= stecche(c));
  const legno = punto.tipo === 3;
  root.position.set(
    punto.x - punto.m * punto.w * 0.47 + punto.n * 0.04,
    punto.y,
    punto.z + punto.n * punto.w * 0.47 + punto.m * 0.04,
  );
  root.rotation.y = atan2(punto.n, punto.m);
  root.visible = true;
  anta.scale.set(punto.w * 0.475, punto.h * 0.96, 1);
  let chiusa = false;
  c.audio.presa('creak', { position: punto, rate: 1.08, intensity: 0.587, reference: 9 });
  return {
    tempo: 2.36,
    origine: punto,
    mostra(t) {
      const a =
        t < 0.941
          ? 0.91 * (1 - cos(t * 3.33)) * 0.5
          : t < 1.121
            ? 0.91 * (1 - ((t - 0.941) / 0.18) ** 2)
            : 0.137 * abs(sin((t - 1.121) * 21)) * Math.exp(-7 * (t - 1.121));
      anta.rotation.y = -(a + 0.015);
      if (t >= 1.121 && !chiusa) {
        chiusa = true;
        c.audio.presa('slam', {
          position: punto,
          rate: legno ? 0.943 : 1.14,
          reference: 12,
          intensity: 0.89,
          priority: 5,
        });
        c.audio.presa('hinge', {
          position: punto,
          delay: 0.072,
          rate: 0.86,
          reference: 8,
          intensity: 0.41,
        });
      }
    },
    chiudi() {
      root.visible = false;
    },
  };
}
