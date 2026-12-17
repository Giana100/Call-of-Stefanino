import { Vector3 } from 'three';
const { min, max, cos, sin, PI } = Math;
const V = (...a) => new Vector3(...a),
  Y = V(0, 1, 0);
// Velocità iniziale, gravità arcade, rimbalzi, vita e alzo automatico.
export const traiettorie = {
  pane: [15, 12, 2, 1.38, 3.15],
  schiaccio: [33, 1, 4, 2.65],
  pizza: [23, 3.2, 0, 2],
  filone: [39, 0, 0, 2.15],
  pecorino: [17, 14, 6, 4.4],
  prosciutto: [24, 1, 0, 1.36],
  zuppa: [15, 10, 0, 1.85, 3.15],
  cavatappi: [46, 0, 0, 2.16],
  baguette: [31, 0.8, 0, 2.57],
  guidato: [27, 0.36, 0, 3.5],
  mortadellina: [33, 2, 0, 2.35],
  raviolo: [28, 5.4, 0, 3.14, 1.68],
  panettone: [41, 6.6, 0, 4.05, 3.8],
  polpette: [23, 11, 3, 2.09, 1.8],
  cacciucco: [23, 7.6, 0, 2.7, 2.46],
  mozzarella: [18, 14, 5, 2.34, 1.13],
  uovo: [16, 12, 0, 1.86, 3.23],
  farina: [15, 12, 0, 1.75, 2.46],
  burrata: [17, 11, 0, 1.88, 2.43],
  gazzosa: [21, 8, 0, 2.12, 1.65],
  anguria: [15, 12, 0, 2.17, 3.34],
};
export function lancia(c, ray, w, power, s) {
  const k = w.key,
    v = c.shots.find((a) => !a.live) || c.shots.reduce((a, b) => (a.age > b.age ? a : b));
  const [speed, gravity, bounces, life, lift = 0] = traiettorie[k];
  Object.assign(v, {
    power,
    live: true,
    key: k,
    tool: w,
    life,
    gravity,
    bounces,
    age: 0,
    back: false,
    trail: 0,
    layer: s.layer,
    stuck: false,
    target: null,
    netId: null,
    aimTimer: 0,
  });
  v.pos.copy(ray.origin);
  v.velocity.copy(ray.direction).multiplyScalar(speed);
  v.velocity.y += lift;
  if (k === 'pecorino') v.velocity.y = -4;
  if (k === 'cavatappi') {
    v.origin ??= V();
    v.right ??= V();
    v.up ??= V();
    v.axis ??= V();
    v.origin.copy(ray.origin);
    v.axis.copy(ray.direction);
    v.right.crossVectors(v.axis, Y).normalize();
    v.up.crossVectors(v.right, v.axis).normalize();
  }
  v.skip.clear();
  return v;
}
export function correggi(c, v, h) {
  if (v.key === 'cavatappi') {
    const t = v.age * 18.7,
      r = 0.42 * min(v.age * 4, 1);
    v.velocity
      .copy(v.origin)
      .addScaledVector(v.axis, 46 * v.age)
      .addScaledVector(v.up, sin(t) * r)
      .addScaledVector(v.right, cos(t) * r)
      .sub(v.pos)
      .multiplyScalar(1 / h);
  } else if (v.key === 'guidato') {
    // Scelta del bersaglio esclusivamente fra quelli in vista dal tortello.
    const p = c.tmp;
    v.dir.copy(v.velocity).normalize();
    if ((v.aimTimer -= h) <= 0 || v.target?.dead) {
      v.aimTimer = 0.118;
      let high = -Infinity,
        best = null;
      for (const a of c.ctx.game.zombies.actors) {
        if (a.dead) continue;
        p.set(a.x, a.y + (a.crawl ? 0.42 : 0.94), a.z).sub(v.pos);
        const d = p.length();
        if (d > 56 || d < 0.001) continue;
        p.normalize();
        const dot = v.dir.dot(p),
          value = dot - 0.004 * d + (a === v.target ? 0.25 : 0);
        if (dot < 0.41 || value < high) continue;
        c.ray.set(v.pos, p);
        if ((c.wall(c.ray, d)?.distance ?? d) < d - 0.42) continue;
        best = a;
        high = value;
      }
      v.target = best;
    }
    const a = v.target;
    if (a) {
      p.set(a.x, a.y + (a.crawl ? 0.42 : 0.97), a.z).sub(v.pos);
      v.velocity
        .lerp(p.normalize().multiplyScalar(27), 1 - Math.exp(-h * 16))
        .normalize()
        .multiplyScalar(27);
    }
  } else if (v.key === 'filone' || v.key === 'baguette')
    v.velocity.multiplyScalar(1 + (v.key === 'filone' ? 0.37 : 0.41) * h);
}
export function aggancia(v, target) {
  v.stuck = true;
  v.target = target;
  v.life = v.age + 1.02;
  v.serial = target?.serialNo;
  v.velocity.set(0, 0, 0);
  if (target) {
    target.snare = max(target.snare, 1.29);
    v.pos.set(target.x, target.y + 0.96, target.z);
  }
}
const impatti = {
  pane: [4.6, 11, 0.89],
  filone: [5.2, 11, 0.89],
  baguette: [6.87, 17, 1.47],
  guidato: [4.19, 8, 0.85],
  mortadellina: [3.36, 10, 0.57],
  raviolo: [8.35, 9, 1.08],
  panettone: [7.94, 12, 1.23],
  polpette: [2.33, 3, 0.39],
  cacciucco: [6.18, 9, 0.6],
  pizza: [2.6, 2, 0],
  zuppa: [3.5, 2, 0],
  uovo: [3.21, 2, 0.36],
  farina: [3.69, 2, 0.29],
  burrata: [4.91, 7, 0.93],
  gazzosa: [6.15, 12, 3.27],
  anguria: [6.41, 9, 0.73],
  mozzarella: [1.47, 3, 0.55],
};
const condimenti = {
  pizza: ['fire', 2.39, 3.6, 0.23],
  zuppa: ['soup', 3.77, 8, 0.23],
  cacciucco: ['broth', 5.61, 4.67, 0.12],
  uovo: ['egg', 4.97, 5.1, 0.29],
  farina: ['smoke', 6.28, 7.65, 0],
  burrata: ['jam', 2.92, 2.54, 0.08],
};
export function termina(c, v) {
  v.live = false;
  const { pos, key: k, tool: w, power } = v;
  c.signal({ ...pos, layer: v.layer }, w.category === 6 || k === 'pane' ? 31 : 15, k);
  if (k === 'prosciutto') return;
  const imp = impatti[k];
  if (imp)
    c.blast(pos, imp[0], power, w, {
      push: imp[1],
      stun: imp[2],
      confuse: k === 'farina' || k === 'uovo' ? 2.67 : 0,
    });
  const extra = condimenti[k];
  if (extra) c.zone(pos, extra[1], extra[2], extra[0], power * extra[3], w);
  if (k === 'panettone' || k === 'anguria') {
    const n = k === 'panettone' ? 7 : 12;
    for (let i = 0; i < n; i++) {
      const angle = (i * 2 * PI) / n,
        r = 2.4 + (i % 3) * 1.23;
      const p = V(cos(angle), 0.13, sin(angle)).normalize();
      c.ray.set(pos, p);
      const dist = min(r, (c.wall(c.ray, r)?.distance ?? r) - 0.04);
      const q = c.ray.at(max(0.01, dist), V());
      c.emit('trace', { tool: w, key: k, start: pos, end: q });
      c.ritarda(
        k === 'panettone' ? 0.16 + i * 0.09 : 0.046 + i * 0.007,
        q,
        k === 'panettone' ? 2.66 : 1.7,
        power * (k === 'panettone' ? 0.28 : 0.16),
        w,
      );
    }
  }
  c.emit('crumbs', {
    pos,
    key: k,
    color: w.color,
    n: k === 'pane' ? 58 : k === 'cacciucco' ? 43 : 23,
    normal: Y,
  });
}
