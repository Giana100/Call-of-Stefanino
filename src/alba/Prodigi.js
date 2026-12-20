import { Vector3, Ray } from 'three';

const { hypot, max, min, round } = Math;
const valido = (a, layer) => !a.dead && !a.sospeso && !a.downUntil && a.layer === layer;
export const raggioForma = (r) =>
  2.7 + 0.35 * r.lv.gorgonzola + (r.syn.crosta ? 2 : 0) + (r.cimeli.barattolo || 0);
const punto = (a) => ({ x: a.x, y: a.y ?? a.feet, z: a.z, layer: a.layer || 0 });

// Effetti di gioco identici nel processo Node e in solitaria. Le scariche di ritorno
// vengono differite per non richiamare il sistema danni dal proprio callback.
export class Prodigi {
  constructor(combat) {
    this.c = combat.ctx;
    this.combat = combat;
    this.ray = new Ray();
    this.p = new Vector3();
    this.q = new Vector3();
    this.dir = new Vector3();
    this.reset();
  }
  reset() {
    this.coda = [];
    this.scie = [];
    this.t = 0;
    this.tocco = this.fuoco = this.prossima = this.vortice = 0;
  }
  ucciso(a) {
    const r = this.c.run;
    if (r.lv.domino && this.coda.length < 32 && r.rng() < 0.08 * r.lv.domino)
      this.coda.push({ ...punto(a), at: this.t + 0.12 });
  }
  gela(a, sec) {
    a.frozen = max(a.frozen || 0, sec * (a.boss ? 0.2 : 1));
  }
  colpito(d) {
    const r = this.c.run;
    if (r.lv.gelo && d.weapon && !d.actor.dead && r.rng() < r.lv.gelo * 0.06)
      this.gela(d.actor, 1 + r.lv.gelo * 0.24);
  }
  effetto(tipo, s, extra = {}) {
    this.c.emit('prodigio', { tipo, ...punto(s), ...extra });
  }
  linea(x, y, z, a, maxDist) {
    const v = this.ray.direction.set(a.x - x, a.y + (a.crawl ? 0.31 : 0.87) * a.scale - y, a.z - z),
      d = v.length();
    if (d > maxDist) return false;
    this.ray.origin.set(x, y, z);
    v.divideScalar(d || 1);
    return d < 0.7 || !this.combat.wall(this.ray, d - 0.36);
  }
  danno(a, n, push = 0, slow = 0) {
    this.c.game.zombies.limbs.apply(a, n, 1, {
      area: true,
      dir: this.dir.copy(this.ray.direction),
      push,
      slow,
    });
  }
  zona(o, raggio, fn) {
    const y = o.feet ?? o.y;
    for (const a of this.c.game.zombies.actors) {
      if (
        !valido(a, o.layer || 0) ||
        Math.abs(a.x - o.x) > raggio ||
        Math.abs(a.z - o.z) > raggio ||
        Math.abs(a.y - y) > raggio
      )
        continue;
      if (this.linea(o.x, y + 0.7, o.z, a, raggio)) fn(a);
    }
  }
  // I proiettili istantanei cercano un nuovo bersaglio in linea di vista.
  // I lanci con balistica invece conservano la fisica dei rimbalzi.
  rimbalza(hit, tool, power, used) {
    const r = this.c.run;
    let origin = hit.point;
    for (let j = 0; j < r.lv.rimpallo; j++) {
      let dist = 7.5,
        bersaglio;
      for (const a of this.c.game.zombies.actors) {
        if (!valido(a, hit.actor.layer) || used.has(a)) continue;
        const d = hypot(a.x - origin.x, a.y + 0.82 - origin.y, a.z - origin.z);
        if (d >= dist || !this.linea(origin.x, origin.y, origin.z, a, dist + 0.22)) continue;
        dist = d;
        bersaglio = a;
      }
      if (!bersaglio) return;
      const a = bersaglio,
        end = new Vector3(a.x, a.y + 0.82 * a.scale, a.z);
      this.c.game.zombies.limbs.apply(a, power * (r.syn.bersaglio ? 0.9 : 0.55), 1, {
        food: true,
        weapon: tool.key,
        dir: this.dir.subVectors(end, origin).normalize(),
      });
      this.combat.emit('trace', { start: origin, end, tool, key: tool.key });
      used.add(a);
      origin = end;
    }
  }
  tick(dt, s) {
    const c = this.c,
      r = c.run;
    if (!r?.night || r.ended || r.hp <= 0 || c.coop || !r.lv || c.attivo?.() === false) return;
    const l = r.lv,
      t = r.timers,
      boost = r.frequenza;
    this.t += dt;
    r.correndo = s.sprint > 0.5;
    for (let n = 0; n < 4 && this.coda.length && this.coda[0].at <= this.t; n++) {
      const o = this.coda.shift();
      this.combat.blast(
        this.p.set(o.x, o.y + 0.54, o.z),
        r.syn.bersaglio ? 5.8 : 3.8,
        24 * l.domino,
        null,
        { push: 4, stun: 0.29 },
      );
    }
    if (l.lava) {
      while (this.scie[0]?.until <= this.t) this.scie.shift();
      if (
        r.correndo &&
        hypot(s.vx, s.vz) > 3.6 &&
        !s.climbing &&
        this.t >= this.prossima &&
        Math.abs(s.feet - (c.floor?.({ x: s.x, y: s.feet, z: s.z }) ?? s.feet)) < 0.4
      ) {
        this.prossima = this.t + 0.104;
        const life = r.syn.crosta ? 5 : 3;
        this.scie.push({ ...punto(s), until: this.t + life });
        this.effetto('lava', s, { life });
      }
      if (this.scie.length && this.t >= this.fuoco) {
        this.fuoco = this.t + 0.5;
        for (const a of c.game.zombies.actors) {
          if (a.dead || a.sospeso) continue;
          for (const o of this.scie) {
            if (
              a.layer !== o.layer ||
              Math.abs(a.x - o.x) > 1.55 ||
              Math.abs(a.z - o.z) > 1.55 ||
              Math.abs(o.y - a.y) > 1.2
            )
              continue;
            if (this.linea(o.x, o.y + 0.3, o.z, a, 1.7)) {
              this.danno(a, l.lava * 8);
              break;
            }
          }
        }
      }
    }
    if (l.gorgonzola && this.t >= this.tocco) {
      this.tocco = this.t + 0.5;
      this.zona(s, raggioForma(r), (a) => this.danno(a, l.gorgonzola * (r.syn.forma ? 22 : 11), 0.3, 0.75));
    }
    if (l.tornado && !t.tornado) {
      r.timer('tornado', 7 / boost);
      r.timer('vortice', 2);
      this.vortice = this.t;
      this.effetto('tornado', s);
    }
    if (t.vortice && this.t >= this.vortice) {
      this.vortice += 0.25;
      this.zona(s, 7, (a) => this.danno(a, l.tornado * (r.syn.risonanza ? 21 : 10.5), -4, 0.45));
    }
    if (l.candela && !t.candela) {
      r.timer('candela', 14 / boost);
      r.timer('cero', 2 * l.candela);
      r.heal(35 * l.candela);
      this.effetto('candela', s);
    }
    if (l.diluvio && !t.diluvio) {
      r.timer('diluvio', 12 / boost);
      this.zona(s, 20, (a) => this.gela(a, 1.2 * l.diluvio));
      this.effetto('diluvio', s);
    }
    if (l.zeus && !t.zeus) {
      const queue = [];
      this.zona(s, 19, (a) => queue.push(a));
      queue.sort((a, b) => (a.x - s.x) ** 2 + (a.z - s.z) ** 2 - (b.x - s.x) ** 2 - (b.z - s.z) ** 2);
      r.timer('zeus', queue.length ? 5 / boost : 0.35);
      for (const a of queue.slice(0, l.zeus + (r.syn.galleria ? 3 : 0))) {
        if (a.dead) continue;
        this.ray.direction.set(0, -1, 0);
        this.effetto('zeus', a);
        this.danno(a, 48 * l.zeus * (r.syn.temporale ? 1.5 : 1));
        if (r.syn.temporale) this.gela(a, 2);
      }
    }
  }
}
