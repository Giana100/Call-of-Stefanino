import { Ray, Vector3 } from 'three';
import { P, faccia, posa, centro } from './Piazza.js';
const colpo = new Ray(),
  distanza = new Vector3();
function davanti(g, p) {
  const v = distanza.subVectors(p, g.origine);
  if (v.lengthSq() > g.raggio * g.raggio || v.dot(g.verso) < -0.07) return false;
  const d = v.length();
  if (d < 0.15) return true;
  colpo.set(g.origine, v.normalize());
  return !g.b.combat.wall(colpo, d - 0.09);
}
// Le collisioni dei prodotti ordinari sono calcolate da CombatSystem
// sul proprietario originale, anche quando un compagno ribatte il lancio.
export function rinvia(piazza, v) {
  if (!piazza.guardie.size || v.stuck) return;
  for (const g of piazza.guardie) {
    if (g.id === v.parata || !davanti(g, v.pos)) continue;
    const d = g.verso;
    if (v.velocity.dot(d) > 1.7) continue;
    v.parata = g.id;
    v.velocity.copy(d).multiplyScalar(31);
    v.skip.clear();
    v.back = false;
    v.target = null;
    v.life = Math.max(v.life, v.age + 1.09);
    g.b.crea('scossa', v.pos, 0.27);
    return;
  }
}
export function terminaGuardia(b) {
  if (!b.scudo) return;
  b.m.guardie.delete(b.scudo);
  b.scudo = null;
  b.d.parata = 0;
}
function rimandaSpore(g, patch) {
  const { b, w, power } = g;
  const da = P(patch, 0.94),
    dir = g.verso;
  b.crea(
    'sputo',
    da,
    1.33,
    (q, dt) => {
      const p = P(q);
      q.vel.y -= dt * 5;
      const l = dt * q.vel.length();
      const ray = new Ray(p, q.vel.clone().normalize());
      const colpito = b.bersaglio(ray, l, 0.21) || b.combat.wall(ray, l);
      if (colpito || q.t >= q.vita) {
        const punto = colpito?.point?.clone().addScaledVector(ray.direction, -0.14) || p;
        b.combat.blast(punto, 2.19, power * 0.69, w, { stun: 1.17, confuse: 2.75, push: 6 });
        b.spruzzo(punto, dir, w, 18, 0x99ce4e);
        q.fine = true;
      } else posa(q, ray.at(l, p));
    },
    { vel: dir.clone().multiplyScalar(18), yaw: faccia(dir), parata: g.id },
  );
}
export function para(b, dt) {
  const g = b.scudo;
  if (!g) return;
  if ((b.d.parata -= dt) <= 0 || b.c.run.hp <= 0 || b.s.weapon !== g.w.id) {
    terminaGuardia(b);
    return;
  }
  for (const q of b.m.azioni) {
    if (
      !q.vel ||
      q.parata === g.id ||
      q.fine ||
      !['palla', 'tortello', 'sputo'].includes(q.k) ||
      !davanti(g, q)
    )
      continue;
    q.vel.copy(g.verso).multiplyScalar(34);
    q.parata = g.id;
    q.deviato = true;
    q.yaw = faccia(q.vel);
    q.vita = q.t + 2.3;
    b.crea('scossa', P(q), 0.3);
  }
  // Anche da soli si può rimandare il getto tossico al branco.
  const spore = b.z.ai.patches;
  for (let i = spore.length - 1; i >= 0; i--) {
    const p = spore[i];
    if (p.duration < 4.55 || !davanti(g, P(p, 0.94))) continue;
    spore.splice(i, 1);
    rimandaSpore(g, p);
  }
}
export function schiacciata(b, ray, s, w, power) {
  const r = b.d.dente ? w.range * 0.5 : w.range;
  for (const a of b.z.actors) {
    if (a.dead || a.sospeso) continue;
    const delta = centro(a).sub(ray.origin);
    if (
      delta.length() > r + 0.18 ||
      delta.normalize().dot(ray.direction) < 0.21 ||
      !b.visibile(ray.origin, a)
    )
      continue;
    if (a.armor > 0) {
      b.spruzzo(centro(a), new Vector3(0, 1, 0), w, 18, 0xbca475);
      a.espropriato = true;
      a.piastre = a.armor = 0;
    }
    a.stun = Math.max(a.stun, a.boss ? 1.47 : 0.96);
  }
  terminaGuardia(b);
  b.scudo = {
    id: ++b.m.serial,
    b,
    w,
    power,
    raggio: r,
    origine: ray.origin.clone(),
    verso: ray.direction.clone(),
  };
  b.m.guardie.add(b.scudo);
  b.d.parata = 0.42;
  const colpi = b.combat.melee(ray, w, power, r, 0.21, { push: 12, stun: 0.91 });
  para(b, 0);
  return colpi;
}
