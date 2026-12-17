import { schiacciata as undici } from './Parata.js';
import { Ray } from 'three';
import { V, P, centro, faccia, quant, avanti, luci } from './Piazza.js';
import {
  meganavi,
  mimetico,
  richiamo,
  divano,
  trampolino,
  nofly,
  cinghiale,
  cannone,
  quattordici,
  tornio,
} from './Movimento.js';
import { scatta, strappa, intimazione, conferma } from './Memoria.js';
import { aggancio, nonci, pinguino, sondaggio } from './Incontro.js';
import { GUARNIZIONI } from './Registro.js';
const { min, max, cos, sin, hypot, floor, PI } = Math;
const su = V(0, 1, 0);

function teseo(b, ray, s, w, power, muzzle) {
  if (b.d.barca === 9) return cannone(b, ray, w, power);
  const p = b.d.pezzi || [];
  return b.combat.direct(
    ray,
    w.range,
    w,
    power * (1 + 0.11 * (p[0] || 0)),
    { push: 3 + (p[1] || 0), stun: 0.07 * (p[4] || 0) },
    muzzle,
    p[2] ? 2 : 1,
  );
}
function comune(b, ray, s, w, power, muzzle) {
  let id = -1,
    dist = Infinity;
  for (let i = 0; i < luci.length; i++) {
    if (b.m.buio.has(i)) continue;
    const r = luci[i].distanceToSquared(ray.origin);
    if (r < dist) {
      id = i;
      dist = r;
    }
  }
  if (id < 0) return;
  b.m.buio.add(id);
  b.corrente();
  b.traccia(luci[id], muzzle, w);
  b.crea('scossa', luci[id], 0.54);
  if (b.m.buio.size === luci.length) b.dica('Buio totale · R per segnalare il guasto');
  return b.combat.direct(ray, w.range, w, power, { push: 4.18, stun: 1.15 }, muzzle, 3);
}
function yogurt(b, ray, s, w, power, muzzle) {
  const modo = b.d.yogurt || 0;
  const t = b.combat.direct(
    ray,
    w.range,
    w,
    power,
    { slow: modo === 1 ? 3.78 : 1.74, push: 0.68, padding: 0.165 },
    muzzle,
  );
  if (!t) return;
  const p = t.point.clone().addScaledVector(ray.direction, -0.054);
  const a = t.actor;
  if (a && !a.dead) {
    const v = b.m.azioni.find((q) => q.k === 'crema' && q.serial === a.serialNo);
    if (v) {
      v.t = 0;
      v.vita = modo === 1 ? 3.78 : 1.74;
      v.info = modo;
    } else
      b.crea(
        'crema',
        centro(a),
        modo === 1 ? 3.78 : 1.74,
        (q) => {
          if (a.dead || q.serial !== a.serialNo) q.fine = true;
          else Object.assign(q, { x: a.x, y: a.y + 0.88, z: a.z, yaw: a.yaw });
        },
        { serial: a.serialNo, info: modo },
      );
  }
  if (modo === 0) {
    for (let i = 0; i < 4; i++) {
      const ang = (s.shots || 0) + i * PI * 0.5;
      const d = V(0.32 * cos(ang), 0.35 * sin(ang), 0.22)
        .addScaledVector(ray.direction, -0.47)
        .normalize();
      b.combat.direct(new Ray(p, d), 2.71, w, power * 0.26, { push: 0.32 }, p);
    }
  } else if (modo === 1 && a) {
    a.honey = max(a.honey || 0, a.boss ? 0.44 : 1.06);
    a.rush = a.leap = 0;
  } else if (modo === 2 && s.shots % 3 === 0) b.combat.ritarda(0.143, p, 2.92, power * 1.47, w);
  return t;
}
function babbo(b, p, w, power) {
  const base = p.clone();
  base.y += 2.86;
  let centro,
    dist = 18;
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      r = new Ray(base, V(cos(a), 0, sin(a)));
    const m = b.combat.wall(r, dist);
    if (m && m.distance > 2.5 && Math.abs(m.normal.y) < 0.24) {
      dist = m.distance;
      centro = m.point.clone().addScaledVector(m.normal, 0.35);
    }
  }
  centro ??= base.clone().add(V(-3, 1.1, -2));
  const dir = p.clone().sub(centro).normalize();
  b.crea(
    'finestra',
    centro,
    2.71,
    (q) => {
      if (q.t < 0.56 || q.detto) return;
      b.battuta(P(q, 1.01), 'Matte, a tavola!', 0xffea9a);
      b.traccia(P(q), p, w);
      b.combat.blast(p, 3.76, power * 4, w, { push: 13, stun: 1.85 });
      q.detto = true;
    },
    { yaw: faccia(dir) },
  );
}
function dado(b, ray, s, w, power, muzzle) {
  const n = (b.d.dado = 1 + floor(20 * b.rng()));
  b.d.tiro = (b.d.tiro || 0) + 1;
  b.crea('d20', ray.at(1.64, V()).add(V(0, 0.21, 0)), 0.86, null, { info: n });
  if (n === 1) {
    const dietro = ray.clone();
    dietro.direction.negate();
    b.dica('1 · Dalla parte sbagliata');
    return b.combat.direct(dietro, w.range, w, power, { push: 3 }, muzzle);
  }
  if (n <= 5) {
    b.battuta(ray.at(1.75, V()), 'BANG', 0xffda60, 0.91);
    return;
  }
  if (n === 15) {
    const p =
      b.bersaglio(ray, w.range, 0.07)?.point ||
      ray.at(min(11, b.combat.wall(ray, 11)?.distance ?? 11), V());
    babbo(b, p, w, power);
    return;
  }
  if (n === 20) {
    const a = b.bersaglio(ray, w.range, 0.15)?.actor;
    if (a) {
      b.punto(a, 'Taglia la scena!');
      b.traccia(muzzle, centro(a), w);
      b.crea('strappo', centro(a), 0.65);
      return b.cancella(a, w);
    }
  }
  return b.combat.direct(
    ray,
    w.range,
    w,
    power * (n >= 16 ? 6 : 1),
    { push: n >= 16 ? 12 : 3, stun: n >= 16 ? 1.72 : 0, critico: n >= 16 },
    muzzle,
  );
}
function proloco(b, ray, s, w, power, muzzle) {
  return b.combat.direct(ray, w.range, w, power, { push: 1.43 }, muzzle);
}
export const azioni = {
  meganavi,
  mimetico,
  divano,
  teseo,
  nofly,
  comune,
  cinghiale,
  foto: scatta,
  yogurt,
  dado,
  usucapione: intimazione,
  quattordici,
  tornio,
  nonci,
  undici,
  fune: aggancio,
  pinguino,
  sondaggio,
  proloco,
  retro: conferma,
};
export const secondario = {
  mimetico: richiamo,
  nofly: trampolino,
  foto: strappa,
  yogurt(b) {
    b.d.yogurt = ((b.d.yogurt || 0) + 1) % 3;
    b.dica(GUARNIZIONI[b.d.yogurt]);
    return 0.17;
  },
  undici(b) {
    if (b.d.dente) return;
    b.d.dente = 1;
    b.c.run.heal(55);
    b.dica('Un dente in meno · Portata dimezzata');
    return 1.19;
  },
  proloco(b) {
    if (b.d.santino) return;
    b.d.santino = 1;
    b.dica('Divina Pastora · Precisione +900%');
    return 0.94;
  },
};
export function ricaricato(b, s, w) {
  const d = b.d;
  if (w.key === 'teseo' && d.barca !== 9) {
    const m = (d.pezzi ??= [0, 0, 0, 0, 0]);
    const i = floor(5 * b.rng());
    m[i] = 1 + ((m[i] + floor(2 * b.rng())) % 3);
    d.modulo = i;
    d.barca = (d.barca || 0) + 1;
    b.dica(
      d.barca === 9
        ? 'È una barca! · 9 sì, 0 no.'
        : ['Polena', 'Timone', 'Stiva', 'Cannocchiale', 'Fasciame'][i] + ' · ' + d.barca + '/9',
    );
  }
  if (w.key === 'meganavi') b.dica('python3 notifiche.py · Connesso');
  if (w.key === 'yogurt') {
    const boccone = min(5, s.mag[w.id]);
    s.ammo = s.mag[w.id] -= boccone;
    b.c.run.heal(3);
    b.dica('Nicco si è servito · −' + boccone + ' dosi');
  }
}
