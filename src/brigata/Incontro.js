import {
  V,
  P,
  centro,
  attivo,
  ricordo,
  quant,
  riporta,
  ferma,
  vivo,
  faccia,
  avanti,
  posa,
  preso,
  libera,
} from './Piazza.js';
import { VOTI } from './Registro.js';
import { FlowField } from '../infettiNav.js';
const { min, max, cos, sin, hypot, abs, atan2, PI } = Math;
const su = V(0, 1, 0);
// Croce di Poggio di Luco nel rilievo stradale locale, convertita da est/nord a X/Z.
const poggio = { x: -127.579, z: -605.445 },
  grezzano = { x: 485.9, z: -724.4 };
function verso(b, a, x, z, d) {
  const dx = x - a.x,
    dz = z - a.z,
    dist = hypot(dx, dz);
  if (dist < 0.05) return true;
  const k = min(d / dist, 1);
  const nx = a.x + k * dx,
    nz = a.z + k * dz;
  a.yaw = atan2(dx, dz);
  const libero = (x, z) =>
    !b.c.level.blocked(x, z) && !b.c.interactions?.blocked?.(x, z, a.layer || 0, a.y);
  if (libero(nx, nz)) {
    a.x = nx;
    a.z = nz;
  } else if (abs(dx) > 0.1 && libero(nx, a.z)) a.x = nx;
  else if (abs(dz) > 0.1 && libero(a.x, nz)) a.z = nz;
  else return false;
  if (!a.layer) a.y = b.c.level.alt(a.x, a.z);
  return true;
}
export function alleato(b, a, w) {
  const info = [a.skin, a.type, a.scale, +a.boss, a.name, a.style, a.id];
  b.punto(a, 'Ormai è dei nostri.', 0x93ffb4);
  b.congeda(a);
  b.d.amici = (b.d.amici || 0) + 1;
  // Non occuperà uno dei posti dell'orda. Rimane con la squadra anche nelle ondate successive.
  b.crea(
    'amico',
    P(a),
    Infinity,
    (q, dt) => {
      const s = b.s;
      if ((q.cerca -= dt) <= 0) {
        q.cerca = 0.25;
        const from = P(q, 1.1);
        let d = 27;
        q.nemico = null;
        for (const o of b.z.actors) {
          if (o.dead || o.sospeso || o.downUntil) continue;
          const l = hypot(q.x - o.x, q.z - o.z);
          if (l >= d || !b.visibile(from, o)) continue;
          q.nemico = o;
          q.no = o.serialNo;
          d = l;
        }
      }
      const t = q.nemico;
      q.fuoco -= dt;
      if (attivo(t, q.no)) {
        const p = P(q, 1.23),
          to = centro(t);
        q.yaw = atan2(t.x - q.x, t.z - q.z);
        if (q.fuoco <= 0 && b.visibile(p, t)) {
          b.traccia(p, to, w);
          b.colpisci(t, w, info[3] ? 130 : 52, to.clone().sub(p).normalize(), { push: 2.61, stun: 0.14 });
          q.fuoco = 0.72;
        }
      }
      const r = hypot(s.x - q.x, s.z - q.z);
      if (r > 3.4) {
        const th = q.id * 2.4;
        if (r > 39 || s.layer !== q.layer) {
          q.x = s.x;
          q.z = s.z;
          q.y = s.feet;
          q.layer = s.layer;
        } else verso(b, q, s.x + cos(th) * 1.96, s.z + sin(th) * 1.96, dt * min(6.7, 1 + r * 0.42));
      }
    },
    { info, cerca: 0, fuoco: 0.2, layer: a.layer, yaw: a.yaw },
  );
}
export function nonci(b, ray, s, w, power, muzzle) {
  const t = b.bersaglio(ray, w.range, 0.042);
  b.traccia(muzzle, t?.point || ray.at(b.combat.wall(ray, w.range)?.distance ?? w.range, V()), w);
  const a = t?.actor;
  if (!a || a.regia) return;
  const dopo = a.boss && b.rng() < 0.42;
  b.punto(a, 'Ti unisci?', 0x98ffc0, 0.52);
  const q = b.crea(
    'invito',
    P(a),
    1.15,
    (q) => {
      if (!vivo(q)) {
        q.fine = true;
        return;
      }
      if (q.t > 0.42 && !q.risposto) {
        q.risposto = true;
        b.punto(a, dopo ? 'Forse dopo cena' : 'Io non ci', 0xf9e2b4, 1.5);
      }
      if (q.t >= q.vita) {
        if (dopo) b.m.ritorni.push({ ondata: b.c.game.state.wave + 1, dati: ricordo(a) });
        b.congeda(a);
      }
    },
    { info: +dopo },
  );
  if (!ferma(q, a)) q.fine = true;
}
function forza(a) {
  return a.boss ? 20 + a.stage : a.type === 2 ? 5 : a.crawl ? 1 : 2 + (a.type % 3);
}
export function aggancio(b, ray, s, w, power, muzzle) {
  const primo = vivo(b.nodo || {}) ? b.nodo.attore : null;
  const t = b.bersaglio(ray, w.range, 0.062, primo),
    a = t?.actor;
  b.traccia(muzzle, t?.point || ray.at(b.combat.wall(ray, w.range)?.distance ?? w.range, V()), w);
  if (!a || a.regia) return;
  if (!primo) {
    const q = b.crea('gancio', centro(a), Infinity, (q) => {
      if (!vivo(q)) {
        q.fine = true;
        b.d.gancio = 0;
        return;
      }
      posa(q, centro(a));
    });
    preso(q, a);
    b.nodo = q;
    b.d.gancio = a.serialNo;
    b.punto(a, '1 / 2 · Preso!');
    return;
  }
  b.nodo.fine = true;
  b.nodo = null;
  b.d.gancio = 0;
  if (primo.regia) return;
  const delta = forza(primo) - forza(a);
  const P1 = ricordo(primo),
    P2 = ricordo(a);
  const q = b.crea(
    'fune',
    P(primo),
    delta ? max(1.75, 8 - abs(delta) * 0.72) : Infinity,
    (q, dt) => {
      if (!delta) return;
      if (!vivo(q) || !attivo(a, P2.serial)) {
        q.fine = true;
        return;
      }
      const debole = delta > 0 ? a : primo,
        forte = delta > 0 ? primo : a;
      verso(b, debole, forte.x, forte.z, dt * (0.52 + 0.32 * q.t));
      primo.yaw = atan2(a.x - primo.x, a.z - primo.z);
      a.yaw = primo.yaw + PI;
      posa(q, primo);
      q.info[0] = quant(a.x);
      q.info[1] = quant(a.y);
      q.info[2] = quant(a.z);
      if (hypot(primo.x - a.x, primo.z - a.z) < 1.38 || q.t >= q.vita) {
        q.fine = true;
        b.cancella(debole, w);
        forte.stun = 2.75;
        b.punto(forte, 'Ho vinto io!');
      }
    },
    { info: [quant(a.x), quant(a.y), quant(a.z), delta, P1.skin, P2.skin, P2.serial] },
  );
  if (!delta) {
    b.congeda(primo);
    b.congeda(a);
    b.punto(primo, 'Pari forza · A oltranza');
  } else {
    ferma(q, primo);
    a.regia = q;
    a.vx = a.vz = a.swing = a.cast = 0;
    q.chiudi = () => {
      if (a.regia === q) a.regia = null;
    };
  }
}
export function sondaggio(b, ray, s, w, p, muzzle) {
  if (b.m.proposte) {
    b.dica('Seggi aperti · Vota con 1–5');
    return;
  }
  const t = b.bersaglio(ray, w.range, 0.03);
  if (!t?.actor || t.actor.regia) return;
  const a = t.actor;
  b.traccia(muzzle, t.point, w);
  const q = b.crea(
    'voto',
    P(a, 2.15 * a.scale),
    5,
    (q) => {
      if (!vivo(q)) {
        q.fine = true;
        return;
      }
      posa(q, P(a, 2.15 * a.scale));
      if (!s.member) {
        // Paesani del paese in solitaria. Ognuno deposita una sola scheda.
        for (let i = 1; i <= 3; i++)
          if (q.t >= i * 1.18 && !q.voti.has(-i)) q.voti.set(-i, Math.floor(b.rng() * 5));
      }
      q.info = conteggio(q);
      if (q.t < 5) return;
      const valori = q.info.slice(0, 5);
      const primo = max(...valori),
        i = valori.indexOf(primo);
      if (valori.lastIndexOf(primo) !== i) {
        q.t = 0;
        q.voti.clear();
        q.id = ++b.m.serial;
        q.giro++;
        q.info = conteggio(q);
        b.punto(a, 'Pareggio · Si rivota');
        return;
      }
      q.fine = true;
      libera(q);
      b.punto(a, VOTI[i], 0xffe6a9);
      switch (i) {
        case 0:
          b.combat.blast(centro(a), 5.3, 262, w, { push: 13, stun: 1.1 });
          b.cancella(a, w);
          break;
        case 1:
          b.congeda(a);
          b.crea('capra', P(a), 38, (v, dt) => {
            const t = sin(0.7 * v.t) * 2.95 + v.id;
            verso(b, v, v.x + sin(t), v.z + cos(t), dt * 1.12);
          });
          break;
        case 2:
          b.congeda(a);
          b.crea(
            'corriera',
            P(a),
            8.4,
            (v, dt) => {
              verso(b, v, grezzano.x, grezzano.z, dt * 6.86);
            },
            { info: [a.skin] },
          );
          break;
        case 3:
          alleato(b, a, w);
          break;
        case 4:
          b.m.ritorni.push({ ondata: b.c.game.state.wave + 1, dati: ricordo(a), domani: true });
          b.congeda(a);
          break;
      }
    },
    { voti: new Map(), giro: 1, info: [0, 0, 0, 0, 0, 1] },
  );
  if (ferma(q, a)) b.m.proposte = q;
  else q.fine = true;
}
function conteggio(q) {
  const n = [0, 0, 0, 0, 0, q.giro];
  for (const i of q.voti.values()) n[i]++;
  return n;
}

// Percorso pedonale, con lo stesso campo di navigazione dell'orda.
// Cambia la destinazione intermedia solo a fine tratto.
function cammina(b, q, dt) {
  const r = hypot(poggio.x - q.x, poggio.z - q.z);
  if (r < 1) {
    q.fine = true;
    return;
  }
  if (!q.dove || q.bloccato > 0.66 || hypot(q.dove.x - q.x, q.dove.z - q.z) < 1.6) {
    q.strada ??= new FlowField(b.c.level);
    const az = atan2(poggio.x - q.x, poggio.z - q.z) + (q.bloccato > 0.66 ? (q.id % 2 ? 1 : -1) * 0.91 : 0);
    for (const a of [0, 0.42, -0.42, 0.87, -0.87, 1.34, -1.34, 1.94, -1.94, 2.59, -2.59]) {
      const x = q.x + sin(az + a) * min(r, 22),
        z = q.z + cos(az + a) * min(r, 22);
      if (!b.c.level.blocked(x, z)) {
        q.dove = { x, z };
        break;
      }
    }
    q.dove ??= poggio;
    q.strada.update(0.4, q.dove);
    q.bloccato = 0;
  }
  if ((q.calcola -= dt) <= 0) {
    q.calcola = 0.19;
    if (q.strada.clearLine(q.x, q.z, q.dove.x, q.dove.z) || !q.strada.steer(q, q.dove)) {
      q.tx = q.dove.x;
      q.tz = q.dove.z;
    }
  }
  const x = q.x,
    z = q.z;
  verso(b, q, q.tx, q.tz, dt * 0.89);
  if (hypot(q.x - x, q.z - z) < dt * 0.04) q.bloccato += dt;
  else q.bloccato = 0;
}
export function pinguino(b, ray, s, w, power, muzzle) {
  const d = min(13.5, max(0.77, (b.combat.wall(ray, 13.5)?.distance ?? 13.5) - 0.54));
  const fin = ray.at(d, V());
  fin.y = b.c.floor?.(fin) ?? b.c.level.alt(fin.x, fin.z);
  const part = ray.origin.clone(),
    flight = 0.33 + d * 0.036;
  b.m.limita('pinguino', 4, b);
  const q = b.crea(
    'pinguino',
    part,
    1320,
    (q, dt) => {
      if (q.t < flight) {
        const u = q.t / flight;
        posa(q, part.clone().lerp(fin, u));
        q.y += sin(PI * u) * 1.45;
        return;
      }
      if (!q.atterrato) {
        q.atterrato = true;
        posa(q, fin);
      }
      if (q.t < flight + 1.73) q.yaw = q.base + 1.14 * sin(4.23 * (q.t - flight));
      else cammina(b, q, dt);
      if ((q.prossimo -= dt) > 0) return;
      const passo = 0.078 - q.prossimo;
      q.prossimo = 0.078;
      const visto = new Set();
      for (const a of b.z.actors) {
        if (a.dead || a.regia || a.downUntil) continue;
        const dx = q.x - a.x,
          dz = q.z - a.z,
          r = hypot(dx, dz);
        if (
          r > 18 ||
          abs(q.y - a.y) > 3 ||
          (r > 0.9 && sin(a.yaw) * dx + cos(a.yaw) * dz < r * 0.36) ||
          !b.visibile(P(q, 0.36), a)
        )
          continue;
        visto.add(a.serialNo);
        const t = (q.occhi.get(a.serialNo) || 0) + passo;
        q.occhi.set(a.serialNo, t);
        if (t <= 2) continue;
        b.punto(a, 'Ma perché?', 0xe0f9ff);
        b.crea('abbandono', centro(a), 1.7, null, { yaw: a.yaw });
        const posto = q.seguaci++;
        b.congeda(a);
        b.crea(
          'corteo',
          P(a),
          1320,
          (v, dt) => {
            if (q.fine) {
              v.fine = true;
              return;
            }
            const n = 1.14 + Math.floor(posto / 3) * 0.91;
            const j = posto % 3 === 0 ? 0 : posto % 3 === 1 ? 1 : -1;
            const x = q.x - n * sin(q.yaw) + j * cos(q.yaw),
              z = q.z - n * cos(q.yaw) - j * sin(q.yaw);
            verso(b, v, x, z, dt * min(4, 0.86 + hypot(v.x - x, v.z - z) * 0.62));
          },
          { info: [a.skin, a.type, a.scale, +a.boss, a.name, a.style, a.id] },
        );
      }
      for (const id of q.occhi.keys()) if (!visto.has(id)) q.occhi.delete(id);
    },
    {
      occhi: new Map(),
      atterrato: false,
      seguaci: 0,
      calcola: 0,
      prossimo: 0.068,
      bloccato: 0,
      base: faccia(ray.direction),
      yaw: faccia(ray.direction),
      info: quant(flight),
    },
  );
  return q;
}
