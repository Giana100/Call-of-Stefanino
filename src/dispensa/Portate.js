import { Ray, Vector3 } from 'three';
const V = (...a) => new Vector3(...a),
  Y = V(0, 1, 0);
const { cos, sin, max, min, hypot, sqrt } = Math;

// Numero, raggio angolare al bordo e impulso di ogni elemento del ventaglio.
const ventagli = {
  cantucci: [8, 0.108, 1.92],
  sfilatini: [9, 0.095, 2.4],
  crostino: [13, 0.242, 1.74],
  briciole: [16, 0.198, 1.21],
  reggiano: [6, 0.089, 2.52],
  olio: [7, 0.163, 1.61],
};
// Lunghezza, coseno dell'apertura, impulso e stordimento.
const archi = {
  pala: [3, 0.13, 13, 0.78],
  parmigiano: [2.13, 0.35, 9, 1.28],
  rafferma: [3.4, 0.81, 8, 0.29],
  osso: [2.82, 0.43, 14, 1.46],
  mattarello: [2.42, 0.32, 3, 0.31],
  padella: [2.37, 0.46, 10, 2.68],
  cinque: [3.06, 0.31, 13, 1.11],
  porro: [2.97, 0.63, 2, 0.12],
  cucchiaio: [3.26, 0.24, -9, 0.51],
};
const through = {
  finocchiona: 3,
  grissini: 4,
  magnum: 2,
  prato: 2,
  pinoli: 2,
  fagiolino: 2,
  fusillo: 2,
  caffe: 3,
  integrale: 2,
};
const pushes = {
  salsiccia: 8.2,
  integrale: 6.7,
  magnum: 12.9,
  finocchiona: 6.3,
  grissini: 4,
  pinoli: 1,
  uvetta: 1.16,
  caffe: 1.6,
  lasagna: 3.7,
  vinsanto: 6.1,
};
export function azioneCorpo(c, ray, w, power, s) {
  const k = w.key;
  c.combo = c.chain > 0 && c.lastKey === k ? (c.combo % 3) + 1 : 1;
  c.lastKey = k;
  c.chain = 0.73;
  s.attackChain = c.combo;
  if (k === 'salame')
    return c.melee(ray, w, power * (0.65 + 0.35 * c.combo), 2.6, 0.53, {
      stun: c.combo === 3 ? 1.23 : 0.15,
      push: c.combo === 3 ? 6 : 2,
    });
  const [reach, spread, push, stun] = archi[k];
  const double = k === 'mattarello' && c.combo === 2;
  const hits = c.melee(ray, w, power * (double ? 1.75 : 1), reach, spread, {
    stun: double ? 0.86 : stun,
    push,
    slow: k === 'porro' ? 1.6 : 0,
  });
  if (k === 'cinque') {
    const pos = ray.at(min(1.96, c.wall(ray, 1.96)?.distance ?? 1.96) - 0.07, V());
    pos.y -= 0.52;
    c.blast(pos, 3.1, power * 0.32, w, { push: 6, stun: 0.55 });
  }
  if (k === 'padella' && hits) c.signal(ray.origin, 44, 'pentola');
  return hits;
}

export function rosata(c, ray, w, power, s, muzzle) {
  const right = V().crossVectors(ray.direction, Y).normalize(),
    up = V().crossVectors(right, ray.direction).normalize();
  const [count, width, push] = ventagli[w.key];
  const spread = new Ray(ray.origin, V());
  let best;
  for (let j = 0; j < count; j++) {
    const angle = j * 2.3996 + (s.shots || 0),
      d = sqrt(j / (count - 1)) * width * (1 - 0.28 * (s.ads || 0));
    spread.direction
      .copy(ray.direction)
      .addScaledVector(right, cos(angle) * d)
      .addScaledVector(up, sin(angle) * d)
      .normalize();
    const hit = c.direct(spread, w.range, w, power, { push }, muzzle);
    if (hit && !best) best = hit;
  }
  if (best?.point) {
    const p = best.point.clone().addScaledVector(ray.direction, -0.094);
    if (w.key === 'reggiano') c.blast(p, 3.5, power * 2.1, w, { push: 4, stun: 0.33 });
    if (w.key === 'olio') c.zone(p, 3.24, 6.9, 'oil', 0, w);
  }
  return best;
}
function vicini(c, from, skip, radius, source) {
  let target,
    best = radius;
  const v = V();
  for (const a of c.ctx.game.zombies.actors) {
    if (a.dead || a.sospeso || a === source || skip.has(a)) continue;
    v.set(a.x, a.y + (a.crawl ? 0.4 : 1), a.z).sub(from);
    const d = v.length();
    if (d > best || d < 0.01) continue;
    c.ray.set(from, v.normalize());
    if ((c.wall(c.ray, d)?.distance ?? d) < d - 0.31) continue;
    target = a;
    best = d;
  }
  return target;
}
function catena(c, start, w, power, electric) {
  const skip = new Set([start.actor]),
    maxHops = electric ? 5 : 1;
  const from = start.point.clone(),
    v = V();
  for (let j = 0; j < maxHops; j++) {
    const a = vicini(c, from, skip, electric ? 6.7 : 3.65, start.actor);
    if (!a) return;
    skip.add(a);
    const end = V(a.x, a.y + (a.crawl ? 0.43 : 1.04), a.z);
    power *= electric ? 0.84 : 0.74;
    c.ctx.game.zombies.limbs.apply(a, power, 1, {
      food: true,
      weapon: w.key,
      stun: electric ? 1.42 : 0.12,
      push: 1.68,
      dir: v.subVectors(end, from).normalize(),
    });
    c.emit('trace', { start: from.clone(), end, tool: w, key: w.key });
    from.copy(end);
  }
}
// I mezzi gusci partono entrambi dal contatto. Cerca un bersaglio
// distinto e visibile per parte, senza propagarsi lungo una catena.
function sguscia(c, w, p, primo, power) {
  const saltati = new Set();
  for (let j = 0; j < 2; j++) {
    const a = vicini(c, p, saltati, 2.81, primo);
    if (!a) break;
    saltati.add(a);
    const end = V(a.x, a.y + (a.crawl ? 0.43 : 1.02), a.z);
    c.ctx.game.zombies.limbs.apply(a, power * 0.32, 1, {
      food: true,
      weapon: w.key,
      push: 1.26,
      dir: end.clone().sub(p).normalize(),
    });
    c.emit('trace', { start: p, end, tool: w, key: w.key });
  }
}
// Il piatto scatta solo durante una raffica continua, anche a munizioni infinite.
function portata(s, n) {
  return s.serie > 0 && s.serie % n === 0;
}
function grappolo(c, a, p, w, power) {
  const g = c.grappolo;
  if (!g || a !== g.a || g.serial !== a.serialNo || g.fine < c.elapsed) {
    c.grappolo = { a, serial: a.serialNo, n: 1, fine: c.elapsed + 0.57 };
    return;
  }
  g.fine = c.elapsed + 0.57;
  if (++g.n < 5) return;
  c.grappolo = null;
  c.blast(p, 2.72, 1.08 * power, w, { push: -4.1, stun: 0.44, slow: 1.27 });
}
export function porzione(c, ray, w, power, s, muzzle) {
  const k = w.key;
  if (k === 'viola') {
    const hits = c.melee(ray, w, power, w.range, 0.87, { ink: 6, slow: 6, push: 0.6 });
    c.emit('trace', {
      tool: w,
      key: k,
      start: muzzle,
      end: ray.at(Math.min(w.range, c.wall(ray, w.range)?.distance ?? w.range), V()),
    });
    return hits;
  }
  if (k === 'balestra') return c.direct(ray, w.range, w, power, { push: 4, slow: 1.48 }, muzzle, 4);
  if (k === 'prosecco' || k === 'nduja' || k === 'pepe') {
    const pepper = k === 'pepe',
      heat = k === 'nduja',
      reach = pepper ? 5.85 : w.range;
    if (!pepper) {
      const p = c.melee(
        ray,
        w,
        power,
        reach,
        heat ? 0.95 : 0.9,
        heat ? { push: 0.48 } : { push: 16, stun: 1.46 },
      );
      c.emit('trace', {
        tool: w,
        key: k,
        start: muzzle,
        end: ray.at(min(reach, c.wall(ray, reach)?.distance ?? reach), V()),
      });
      if (heat && (s.shots || 0) % 3 === 0) {
        const loc = ray.at(min(4.8, c.wall(ray, 4.8)?.distance ?? 4.8) - 0.11, V());
        c.zone(loc, 1.57, 2.3, 'fire', power * 0.61, w);
      }
      return p;
    }
    if (portata(s, 4))
      c.zone(
        ray.at(min(reach, c.wall(ray, reach)?.distance ?? reach) - 0.14, V()),
        2.4,
        2.2,
        'pepper',
        power * 0.64,
        w,
      );
  }
  if (k === 'doppi') {
    const v = V().crossVectors(ray.direction, Y).normalize();
    let hit;
    for (const side of [-1, 1]) {
      const dir = ray.direction
        .clone()
        .addScaledVector(v, side * 0.013)
        .normalize();
      const touch = c.direct(
        new Ray(ray.origin, dir),
        w.range,
        w,
        power,
        { push: 2.47 },
        muzzle.clone().addScaledVector(v, side * 0.181),
      );
      if (touch?.point)
        c.emit('crumbs', { key: k, pos: touch.point, normal: touch.normal || Y, n: 8, color: 0xfff4ce });
      hit ??= touch;
    }
    return hit;
  }
  const carica = s.releasedPower || 0;
  if (w.carica) power *= 1 + 3.3 * carica;
  if (k === 'lasagna') power *= 1 + min(4, Math.floor((s.serie || 0) / 6)) * 0.33;
  const trafila = k === 'rigatoni' && portata(s, 4);
  const hit = c.direct(
    ray,
    w.range,
    w,
    power,
    {
      push: trafila ? 4.12 : w.carica ? 3 + 6 * carica : (pushes[k] ?? 0.74),
      stun: k === 'lambrusco' ? 1.69 : w.carica ? 0.58 : k === 'magnum' ? 1.25 : 0,
      slow: k === 'gelato' ? 2.45 : 0,
    },
    muzzle,
    trafila ? 3 : through[k] || 1,
  );
  if (k === 'uvetta' && !hit?.actor) c.grappolo = null;
  if (!hit?.point) return hit;
  const p = hit.point.clone().addScaledVector(ray.direction, -0.064);
  const a = hit.actor;
  switch (k) {
    case 'pistacchio':
      if (c.ctx.run.night) sguscia(c, w, p, a, power);
      break;
    case 'pastina':
      if (portata(s, 9)) c.blast(p, 2.32, 0.64 * power, w, { slow: 1.12, stun: 0.17, push: 0.36 });
      break;
    case 'uvetta':
      if (a) grappolo(c, a, p, w, power);
      break;
    case 'fagioli':
      if (portata(s, 8)) {
        // Il vapore del barattolo va verso l'alto. Il punto di appoggio
        // resta dalla parte del tiratore, anche sui muri sottili.
        c.ritarda(0.074, p, 1.25, power * 0.55, w);
        c.ritarda(0.311, p, 1.99, power * 0.42, w);
        c.ritarda(0.598, p, 2.84, power * 0.32, w);
      }
      break;
    case 'caffe':
      if (a) s.stamina = min(1, (s.stamina ?? 1) + 0.043);
      break;
    case 'vinsanto':
      if (a && hit.critical && s.ads > 0.84) {
        c.ctx.run.heal(5);
        c.emit('crumbs', { key: k, pos: p, normal: hit.normal || Y, n: 13, color: 0xffd36a });
      }
      break;
    case 'spicchi':
      if (s.ammo === 0 || portata(s, 6)) c.blast(p, 2.8, power * 0.64, w, { push: 3 });
      break;
    case 'cannolo':
      c.blast(p, 2.27, power * 0.42, w, { push: 5, slow: 1.36 });
      break;
    case 'spuma':
      c.ritarda(0.22, p, 2.14, power * 0.66, w);
      break;
    case 'popcorn':
      if (portata(s, 4)) {
        c.ritarda(0.1, p, 2.28, power * 0.7, w);
        if (a) catena(c, hit, w, power, false);
      }
      break;
    case 'occhio':
      if (hit.critical) c.zone(p, 1.99, 3.3, 'jam', power * 0.17, w);
      break;
    case 'balsamico':
      c.zone(p, 2.36, 4.9, 'vinegar', power * 0.11, w, a);
      break;
    case 'gelato':
      if (a && !a.dead) {
        const freddo = (a.gelo || 0) + 1;
        if (freddo >= (a.boss ? 4 : 2)) {
          a.gelo = 0;
          a.frozen = a.boss ? 0.88 : 3.11;
          a.stun = max(a.stun, a.frozen);
          a.swing = 0;
        } else {
          a.gelo = freddo;
          a.gelTimer = 2.6;
        }
      }
      break;
    case 'gorgonzola':
      c.zone(p, 4.15, 5.25, 'cheese', power * 0.42, w);
      break;
    case 'miele':
      if (a && !a.dead) {
        a.honey = a.boss ? 0.93 : 2.69;
        a.leap = a.rush = 0;
      }
      c.zone(p, 1.63, 1.53, 'honey', 0, w);
      break;
    case 'lambrusco':
      if (a) catena(c, hit, w, power, true);
      break;
  }
  return hit;
}
