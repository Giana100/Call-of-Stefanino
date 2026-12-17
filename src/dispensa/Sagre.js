import { Vector3 } from 'three';
const { cos, sin, min, max, hypot, abs, PI } = Math;
const V = (...v) => new Vector3(...v);
// Durata, profondità iniziale e raggio della manifestazione in metri.
export const EVENTI = {
  mucca: [6.4, 8, 19],
  forno: [7.4, 5, 34],
  sagra: [8.7, 10, 40],
  lampredotto: [6.3, 7, 19],
  cinta: [6.8, 0, 12],
};
export function passaggio(m, t) {
  return -4.25 + max(0, t - 0.62) * 9.86;
}
export function invoca(c, w, s, ray, power) {
  const k = w.key;
  c.ctx.loadout.consume(w.id);
  if (k === 'mortadella') {
    if (c.catastrophe <= 0) {
      c.catastrophe = 8.4;
      c.emit('siren', { pos: ray.origin });
    }
    return;
  }
  const [life, d, r] = EVENTI[k],
    dir = ray.direction.clone();
  dir.y = 0;
  if (dir.lengthSq() < 0.0001) dir.set(0, 0, -1);
  dir.normalize();
  c.ray.set(ray.origin, dir);
  const pos = c.ray.at(max(0, min(d, (c.wall(c.ray, d)?.distance ?? d + 1) - 0.36)), V());
  pos.y = c.ctx.floor?.(pos) ?? c.ctx.level.alt(pos.x, pos.z);
  const m = {
    w,
    key: k,
    pos,
    dir,
    r,
    power,
    life,
    left: life,
    next: 0.47,
    pass: 0,
    seen: new Set(),
    layer: s.layer,
    seed: (s.shots || 0) + w.number,
  };
  c.feste.push(m);
  c.emit('mito', { key: k, pos, tool: w, r, color: w.color });
  if (k === 'lampredotto') {
    c.ctx.run.heal(23 * c.ctx.run.food);
    c.zone(ray.origin, 5, 6, 'holy', 16 * c.ctx.run.food, w);
  }
}
function sagra(c, m) {
  const mob = c.ctx.game.zombies.actors,
    tot = mob.length;
  const { w, pos, power, r } = m;
  const p = V();
  for (let j = 0; j < 3; j++) {
    let got = false;
    for (let z = 0; z < tot; z++) {
      const a = mob[(m.seed + 7 * m.pass + j + z) % tot];
      if (a.dead || abs(a.y - pos.y) > 4 || hypot(a.x - pos.x, a.z - pos.z) > r) continue;
      p.set(a.x + (j - 1) * 0.96, a.y + 0.4, a.z - 0.65 * j);
      got = true;
      break;
    }
    if (!got) {
      const th = m.pass * 2.4 + j * 1.63;
      p.copy(pos);
      p.x += cos(th) * 13;
      p.z += sin(th) * 13;
      p.y = (c.ctx.floor?.(p) ?? c.ctx.level.alt(p.x, p.z)) + 0.3;
    }
    c.ritarda(0.89 + 0.08 * j, p, 3.41, power * 0.7, w);
  }
}
function onda(c, m, t) {
  const { w, key: k, pos, dir, r, power } = m;
  const p = V(),
    out = V();
  if (k === 'mucca') {
    const step = V()
      .copy(pos)
      .addScaledVector(dir, cos(m.pass * PI) * 2.12);
    c.blast(step, r, power * 0.57, w, { stun: 1.87, push: 14 });
    c.emit('zoccolo', { pos: step, key: k });
    return 1.31;
  }
  if (k === 'sagra') {
    sagra(c, m);
    return 0.61;
  }
  if (k === 'lampredotto' && m.left < 1.17) {
    c.blast(pos, r, power, w, { stun: 2.68, push: 12 });
    return 10;
  }
  if (k === 'forno' && m.pass > 0) return 10;
  for (const a of c.ctx.game.zombies.actors) {
    if (a.dead || abs(a.y - pos.y) > 4.3 || m.seen.has(a.serialNo)) continue;
    p.set(a.x, a.y + 0.84, a.z);
    const x = a.x - pos.x,
      z = a.z - pos.z;
    const d = hypot(x, z);
    if (k === 'cinta') {
      // I cinque animali percorrono corsie parallele. Il test continuo
      // copre anche il tratto tra due aggiornamenti del server.
      const along = x * dir.x + z * dir.z,
        across = x * dir.z - z * dir.x;
      const lane = max(-2, min(2, Math.round(across / 2.17)));
      const offset = along + abs(lane) * 1.61;
      if (
        abs(across - lane * 2.17) > 1.33 ||
        offset < passaggio(m, t - 0.21) - 1 ||
        offset > passaggio(m, t) + 1.36
      )
        continue;
      c.ctx.game.zombies.limbs.apply(a, power, 1, {
        food: true,
        weapon: k,
        dir,
        push: 18,
        stun: 2.14,
        area: true,
      });
      c.emit('crumbs', { key: k, pos: p.clone(), color: w.color, normal: dir, n: 18 });
      m.seen.add(a.serialNo);
      continue;
    }
    if (d > r) continue;
    out.set(x, 0, z).normalize();
    if (k === 'forno') {
      a.baked = a.boss ? 1.82 : 6.4;
      a.stun = max(a.stun, a.baked);
      a.swing = a.cast = a.rush = a.leap = 0;
      c.ctx.game.zombies.limbs.apply(a, min(a.hp * 0.32, power * 0.32), 1, {
        food: true,
        weapon: k,
        dir: out,
        push: 0.52,
        area: true,
      });
      m.seen.add(a.serialNo);
    }
    if (k === 'lampredotto') {
      // I muri fermano il richiamo. L'urto finale usa lo stesso criterio.
      if (d > 1) {
        c.ray.set(p, out.clone().negate());
        if ((c.wall(c.ray, d)?.distance ?? d) < d - 0.37) continue;
      }
      const n = min(9, d * 3.61) / (a.boss ? 2.9 : 1);
      a.impulseX -= out.x * n;
      a.impulseZ -= out.z * n;
      a.float = 0.24;
      a.stun = max(a.stun, 0.23);
      if (m.pass % 6 === 0)
        c.ctx.game.zombies.limbs.apply(a, power * 0.081, 1, {
          food: true,
          weapon: k,
          dir: out,
          push: -1,
          area: true,
        });
    }
  }
  return k === 'forno' ? 10 : k === 'cinta' ? 0.093 : 0.124;
}
export function aggiornaSagre(c, dt) {
  for (let i = c.feste.length - 1; i >= 0; i--) {
    const m = c.feste[i];
    m.left -= dt;
    if (m.left <= 0) {
      c.feste.splice(i, 1);
      continue;
    }
    if ((m.next -= dt) > 0) continue;
    if (c.ctx.run.night) m.next += onda(c, m, m.life - m.left);
    else m.next += m.key === 'sagra' ? (sagra(c, m), 0.61) : 1;
    m.pass++;
  }
}
