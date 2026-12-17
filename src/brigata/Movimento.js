import { Ray } from 'three';
import { V, P, centro, attivo, quant, ferma, libera, vivo, faccia, avanti, posa } from './Piazza.js';
import { sfonda } from './Varchi.js';
const { min, max, cos, sin, abs, hypot, PI } = Math;
const su = V(0, 1, 0);
const suolo = (b, p) => b.c.floor?.(p) ?? b.c.level.alt(p.x, p.z);
function urta(b, q, old, r, w, forza, spinta, dir, verticale = 1.83) {
  // Distanza dal segmento spazzato durante questo passo (anche a 20 Hz).
  const dx = q.x - old.x,
    dz = q.z - old.z,
    d = dx * dx + dz * dz;
  for (const a of b.z.actors) {
    if (a.dead || a.sospeso || q.visti.has(a.serialNo)) continue;
    const t = d > 0.00001 ? min(1, max(0, ((a.x - old.x) * dx + (a.z - old.z) * dz) / d)) : 0;
    if (
      abs(a.y + 0.77 - old.y - (q.y - old.y) * t) > verticale ||
      hypot(a.x - old.x - t * dx, a.z - old.z - t * dz) > r + 0.28 * a.size
    )
      continue;
    q.visti.add(a.serialNo);
    if (q.k === 'nave') b.cancella(a, w);
    else b.colpisci(a, w, forza, dir, { push: spinta, stun: 0.98 });
  }
}
export function meganavi(b, ray, s, w, power, muzzle) {
  const hit = b.combat.direct(ray, w.range, w, power, { push: 1.8 }, muzzle);
  const d = b.d;
  d.navi = ((d.navi || 0) + 1) % 150;
  if (d.navi !== 0) return hit;
  const dir = avanti(ray.direction);
  // Attraversa il paese dall'estremità opposta alla mira a quella di uscita.
  const start = ray.origin.clone().addScaledVector(dir, -460);
  start.y = suolo(b, start);
  b.crea(
    'nave',
    start,
    20,
    (q, dt) => {
      const u = 78 * dt;
      q.x += dir.x * u;
      q.z += dir.z * u;
      q.y = suolo(b, q);
      const prua = P(q).addScaledVector(dir, 30);
      const poppa = P(q).addScaledVector(dir, -30);
      urta(b, { ...prua, visti: q.visti, k: q.k }, poppa, 8, w, power, 19, dir, 19);
    },
    { visti: new Set(), yaw: faccia(dir) },
  );
  b.dica('150 notifiche · Attracco a Luco');
  return hit;
}
export function mimetico(b, ray, s, w, power, muzzle) {
  const t = b.bersaglio(ray, w.range, 0.13);
  const p = t ? centro(t.actor) : ray.at(b.combat.wall(ray, w.range)?.distance ?? w.range, V());
  const durata = max(0.13, p.distanceTo(ray.origin) / 34);
  const part = ray.origin.clone(),
    a = t?.actor,
    id = a?.serialNo;
  b.crea(
    'camaleonte',
    part,
    5 + durata,
    (q, dt) => {
      if (q.richiamo) {
        const d = b.c.engine.cam.position.clone().sub(P(q));
        if (d.length() < max(0.37, dt * 22)) {
          b.d.accecato = min(3, (b.d.accecato || 0) + 1.38);
          q.fine = true;
        } else posa(q, P(q).addScaledVector(d.normalize(), dt * 22));
        q.yaw = faccia(d);
        return;
      }
      if (q.t < durata) {
        const u = q.t / durata;
        posa(q, part.clone().lerp(p, u));
        q.y += 0.45 * sin(PI * u);
        return;
      }
      if (!attivo(a, id)) {
        q.fine = true;
        return;
      }
      if (!q.serial) {
        b.colpisci(a, w, power, ray.direction, { push: 0.68, confuse: 5 });
        if (a.dead || !ferma(q, a)) {
          q.fine = true;
          return;
        }
        q.cambia = 0;
      }
      if ((q.cambia -= dt) <= 0) {
        q.dir = b.rng() * PI * 2;
        q.cambia = 0.25 + b.rng() * 0.62;
      }
      const x = a.x + sin(q.dir) * 4.5 * dt,
        z = a.z + cos(q.dir) * 4.5 * dt;
      if (!b.c.level.blocked(x, z) && !b.c.interactions?.blocked?.(x, z, a.layer, a.y)) {
        a.x = x;
        a.z = z;
        if (!a.layer) a.y = b.c.level.alt(x, z);
        a.walk += dt * 12;
      } else q.cambia = 0;
      a.sees = false;
      a.memory = 0;
      a.yaw = q.dir;
      q.x = a.x + 0.18 * sin(a.yaw);
      q.y = a.y + (a.crawl ? 0.37 : 1.61 * a.scale);
      q.z = a.z + 0.18 * cos(a.yaw);
      q.yaw = a.yaw;
    },
    {
      yaw: faccia(ray.direction),
      chiudi: (q) => {
        if (vivo(q)) {
          a.confused = max(2.68, a.confused || 0);
          a.memory = 0;
          a.sees = false;
        }
      },
    },
  );
}
export function richiamo(b) {
  let n = 0;
  for (const q of b.m.azioni)
    if (q.b === b && q.k === 'camaleonte' && !q.richiamo && !q.fine) {
      libera(q);
      q.serial = 0;
      q.richiamo = true;
      q.info = 1;
      q.vita = q.t + 5;
      n++;
    }
  if (n) b.dica('A casa! · ' + n + ' camaleonti di ritorno');
}
export function divano(b, ray, s, w, power) {
  const girato = s.alt,
    dir = avanti(ray.direction),
    yaw = faccia(dir);
  const vita = 0.93,
    lunghezza = 19.2;
  const lato = V(dir.z, 0, -dir.x),
    start = ray.origin.clone(),
    quota = suolo(b, start);
  const getto = max(-0.8, min(0.8, ray.direction.y));
  b.crea(
    'divano',
    start,
    vita,
    (q, dt) => {
      const r = min(1, q.t / vita),
        old = P(q);
      const nuovo = start.clone().addScaledVector(dir, r * lunghezza);
      const base = suolo(b, nuovo);
      nuovo.y = max(base + 0.44, start.y + sin(PI * r) * (1.44 + getto * 3.8) + r * (base - quota - 1.28));
      // Volume orientato. La misura ridotta di taglio attraversa i vani stretti.
      const aperto = max(0, min(1, (r - 0.46) * 8));
      const semi = girato ? 0.295 : 0.9 + 0.38 * aperto;
      const delta = nuovo.clone().sub(old),
        ds = delta.length();
      const f = delta.normalize();
      let avanzamento = ds;
      for (const l of [-semi, 0, semi]) {
        const origine = old.clone().addScaledVector(lato, l);
        const hit = b.combat.wall(new Ray(origine, f), ds + 0.27);
        if (hit && abs(hit.normal.y) < 0.72) avanzamento = min(avanzamento, max(0, hit.distance - 0.28));
      }
      posa(q, old.clone().addScaledVector(f, avanzamento));
      q.info = [+girato, quant(aperto)];
      urta(b, q, old, semi, w, power, 18, dir);
      if (avanzamento + 1e-5 >= ds && r < 1) return;
      q.fine = true;
      const p = P(q);
      p.y = suolo(b, p);
      if (hypot(p.x - start.x, p.z - start.z) < 0.78) return;
      b.m.limita('riparo', 6, b);
      b.crea('riparo', p, 62, null, { yaw, info: [s.layer || 0] });
      b.spruzzo(p, su, w, 15);
    },
    { visti: new Set(), info: [+girato, 0], yaw },
  );
}
export function trampolino(b, ray, s, w) {
  const a = b.bersaglio(ray, w.range, 0.15)?.actor;
  if (!a || a.regia) return 0.21;
  const y = a.y;
  const q = b.crea(
    'molla',
    P(a),
    2.62,
    (q, dt) => {
      if (!vivo(q)) {
        if (a.serialNo !== q.serial) {
          q.fine = true;
          return;
        }
        a.volante = false;
        a.y = max(y, a.y - 9 * dt);
        if (a.y <= y) q.fine = true;
        return;
      }
      const k = min(1, max(0, (q.t - 0.11) / 2.21));
      a.y = y + 14.6 * k * (1 - k);
      a.volante = k > 0 && k < 1;
      a.above = 0;
      a.yaw = q.yaw + sin(PI * k) * 0.93;
    },
    {
      yaw: a.yaw,
      chiudi: (q) => {
        if (a.serialNo === q.serial) {
          a.volante = false;
          a.y = y;
        }
      },
    },
  );
  if (!ferma(q, a)) q.fine = true;
  return 1.16;
}
export function nofly(b, ray, s, w, power, muzzle) {
  const t = b.bersaglio(ray, w.range, 0.09),
    a = t?.actor;
  const goal = t?.point || ray.at(b.combat.wall(ray, w.range)?.distance ?? w.range, V());
  b.traccia(muzzle, goal, w);
  if (!a) return;
  if (!(a.volante || a.above > 0.015 || a.leap > 0 || a.float > 0 || (a.edge && a.y > suolo(b, a) + 0.1))) {
    b.punto(a, 'Tocca terra · In regola', 0xe2b436, 0.92);
    return;
  }
  b.spruzzo(goal, su, w, 29);
  return b.colpisci(a, w, power, ray.direction, { push: 13, stun: 1.58 });
}
export function cannone(b, ray, w, power) {
  const start = ray.origin.clone(),
    dir = ray.direction.clone();
  b.crea(
    'palla',
    start,
    3.19,
    (q, dt) => {
      dir.copy(q.vel).normalize();
      const r = new Ray(P(q), dir),
        len = dt * q.vel.length();
      const wall = b.combat.wall(r, len);
      const a = b.bersaglio(r, len, 0.14);
      if (a || wall || q.t >= q.vita) {
        const p = (a || wall)?.point || P(q);
        b.combat.blast(p.clone().addScaledVector(dir, -0.08), 5.94, power * 5.45, w, {
          push: 17,
          stun: 1.2,
        });
        q.fine = true;
      } else posa(q, r.at(len, V()));
    },
    { yaw: faccia(dir), vel: dir.clone().multiplyScalar(49) },
  );
}

// La corsa ignora il rumore e prosegue nelle aperture appena create.
export function cinghiale(b, ray, s, w, power) {
  const dir = avanti(ray.direction),
    start = ray.origin.clone();
  start.y = suolo(b, start);
  b.m.limita('cinghiale', 6, b);
  return b.crea(
    'cinghiale',
    start,
    150,
    (q, dt) => {
      if (q.mangia) return;
      let goloso = Infinity,
        meta;
      for (const f of b.m.azioni) {
        if (!['cena', 'ragù', 'tortello', 'pasta'].includes(f.k) || f.fine) continue;
        const d = hypot(f.x - q.x, f.z - q.z);
        if (d < min(goloso, 11) && abs(f.y - q.y) < 3.8) {
          goloso = d;
          meta = f;
        }
      }
      if (meta && !q.fame) {
        q.fame = P(meta);
        q.info = 1;
        q.vita = min(q.vita, q.t + 4);
      }
      if (q.fame) {
        const v = q.fame.clone().sub(P(q));
        v.y = 0;
        if (v.length() < 0.97) {
          q.mangia = true;
          q.info = 2;
          return;
        }
        dir.copy(v.normalize());
        q.yaw = faccia(dir);
      }
      const old = P(q),
        ds = dt * (q.fame ? 7 : 16);
      const obs = b.combat.wall(new Ray(P(q, 0.59), dir), ds + 0.59);
      if (obs && obs.normal.y < 0.6 && !sfonda(b, obs, dir, w)) {
        q.fine = true;
        return;
      }
      const p = old.clone().addScaledVector(dir, ds);
      p.y = suolo(b, p);
      if (abs(p.y - old.y) > 0.86 || abs(p.x) > 995 || abs(p.z) > 845) {
        q.fine = true;
        return;
      }
      posa(q, p);
      if (!q.fame) urta(b, q, old, 0.68, w, power, 21, dir);
    },
    { visti: new Set(), yaw: faccia(dir) },
  );
}
function tavolata(b, p, dir, w) {
  const spot = p.clone();
  spot.y = suolo(b, spot);
  const q = b.crea(
    'cena',
    spot,
    8.5,
    (q) => {
      for (const a of b.z.actors) {
        if (a.dead || a.regia || a.downUntil || q.posti.has(a.serialNo)) continue;
        if (abs(a.y - q.y) > 3 || hypot(a.x - q.x, a.z - q.z) > 13.2 || !b.visibile(P(q, 0.92), a))
          continue;
        a.regia = q;
        a.vx = a.vz = a.swing = a.rush = a.cast = 0;
        a.yaw = Math.atan2(q.x - a.x, q.z - a.z);
        q.posti.add(a.serialNo);
      }
    },
    {
      yaw: faccia(dir),
      posti: new Set(),
      chiudi: (q) => {
        for (const a of b.z.actors) if (a.regia === q) a.regia = null;
      },
    },
  );
  b.dica('A tavola! · Quattordici porzioni servite');
  q.passo(q);
}
export function quattordici(b, ray, s, w, power) {
  const d = b.d;
  d.tortelli = ((d.tortelli || 0) + 1) % 14;
  const festa = d.tortelli === 0,
    dir = avanti(ray.direction);
  const v = ray.direction.clone().multiplyScalar(23);
  v.y += 2.7;
  return b.crea(
    'tortello',
    ray.origin,
    2.24,
    (q, dt) => {
      v.y -= dt * 12;
      const r = new Ray(P(q), v.clone().normalize()),
        len = v.length() * dt;
      const muro = b.combat.wall(r, len + 0.14);
      const h = b.bersaglio(r, min(muro?.distance ?? Infinity, len), 0.23);
      if (h || muro) {
        const hit = h || muro;
        posa(q, hit.point.clone().addScaledVector(hit.normal, 0.15));
        if (h || muro.normal.y > 0.66 || q.rimbalzi-- <= 0) q.t = q.vita;
        else {
          v.reflect(muro.normal).multiplyScalar(0.84);
          b.combat.emit('bounce', { pos: P(q), key: w.key });
          b.combat.blast(P(q), 1.66, power * 0.42, w, { push: 5 });
        }
      } else posa(q, r.at(len, V()));
      const p = P(q),
        y = suolo(b, p);
      if ((q.scorta -= dt) <= 0) {
        q.scorta = 0.115;
        b.combat.zone(p, 0.89, 3.5, 'sugo', 0, w);
      }
      if (q.y > y + 0.19 && q.t < q.vita) return;
      b.combat.blast(p, 3.96, power, w, { push: 6, stun: 0.38 });
      b.crea('ragù', V(p.x, y + 0.02, p.z), 3);
      b.combat.zone(p, 2.4, 4.36, 'sugo', power * 0.088, w);
      if (festa) tavolata(b, p, dir, w);
      q.fine = true;
    },
    { vel: v, rimbalzi: 4, scorta: 0, yaw: faccia(dir), info: +festa },
  );
}
export function tornio(b, ray, s, w, power) {
  if (b.giro && !b.giro.fine) return;
  let a,
    d = w.range;
  for (const o of b.z.actors) {
    if (o.dead || o.regia || o.downUntil) continue;
    const r = centro(o).distanceTo(ray.origin);
    if (r < d && b.visibile(ray.origin, o)) {
      a = o;
      d = r;
    }
  }
  if (!a) {
    b.dica('Avvicinati per azionare il tornio.');
    return;
  }
  const q = b.crea(
    'giro',
    P(a),
    Infinity,
    (q, dt) => {
      if (!vivo(q)) {
        q.fine = true;
        return;
      }
      const u = min(1, q.t / 2.57);
      const old = P(a);
      if (!q.partito) {
        const r = b.mira();
        const dir = avanti(r.direction);
        const l = max(0.31, min(2.06, (b.combat.wall(r, 2.7)?.distance ?? 3) - 0.42));
        const p = r.origin.clone().addScaledVector(dir, l);
        a.x = p.x;
        a.z = p.z;
        a.y = p.y - 0.89;
        a.yaw += (5.13 + 24.3 * u) * dt;
        a.walk += dt * 10;
        if ((q.ritmo -= dt) <= 0) {
          q.ritmo = 0.53 - 0.38 * u;
          b.combat.blast(centro(a), 2.12 + u, power * (0.42 + u * 0.66), w, {
            push: 6 + 8 * u,
            stun: 0.32,
            skip: a,
          });
        }
        if (!s.primario || s.weapon !== w.id || s.climbing || b.c.attivo?.() === false) {
          q.partito = true;
          q.info = 1;
          q.vel = r.direction.clone().multiplyScalar(13 + 24 * u);
          q.vel.y += 2.68;
          q.vita = q.t + 2.7;
          q.forza = power * (0.69 + u * 2.15);
          b.d.giri = 0;
        } else b.d.giri = Math.round(50 + 232 * u);
      } else {
        const p = centro(a);
        q.vel.y -= dt * 12.3;
        const dir = q.vel.clone().normalize();
        const r = new Ray(p, dir),
          l = q.vel.length() * dt;
        const h = b.combat.wall(r, l + 0.22);
        const to = r.at(min(l, max(0, (h?.distance ?? Infinity) - 0.24)), V());
        posa(a, to);
        a.y -= a.scale * 0.96;
        a.yaw += dt * 16;
        urta(b, { ...a, visti: q.visti }, old, 0.89, w, q.forza, 12, dir);
        if (h || q.t >= q.vita || a.y <= suolo(b, a)) {
          a.y = suolo(b, a);
          b.combat.blast(centro(a), 2.77, q.forza, w, { push: 9, stun: 1.72 });
          q.fine = true;
        }
      }
      posa(q, a);
      q.yaw = a.yaw;
    },
    {
      visti: new Set([a.serialNo]),
      ritmo: 0.11,
      info: 0,
      chiudi: (q) => {
        b.d.giri = 0;
        if (vivo(q)) a.y = suolo(b, a);
      },
    },
  );
  if (ferma(q, a)) b.giro = q;
  else q.fine = true;
}
