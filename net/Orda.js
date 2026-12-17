import { FlowField } from '../src/infettiNav.js';
import { PercorsiOrda } from '../src/sistemi/PercorsiOrda.js';
import { Branco } from '../src/moto/Branco.js';
import { segmenti, articolazioni } from '../src/moto/Segmenti.js';
const { floor, min, max, hypot } = Math;
export const quantità = [1, 1.65, 2.25, 2.8, 3.3, 3.75, 4.15, 4.5];
export const salute = [1, 1.75, 2.4, 3.1, 3.75, 4.35, 4.9, 5.5];
export function coefficienti(n, opt) {
  const i = opt.dynamic ? min(7, max(0, n - 1)) : 0;
  return {
    n: i + 1,
    volume: quantità[i] * [0.73, 1, 1.24, 1.51][opt.difficulty],
    boss: salute[i] * [0.79, 1, 1.18, 1.39][opt.difficulty],
    damage: [0.68, 1, 1.17, 1.36][opt.difficulty],
  };
}
// Stesso scheletro dei client, senza triangoli di rendering. Le undici capsule
// vengono ricostruite soltanto per i bersagli vicini al raggio dell'arma.
export class Scheletro {
  physics = { reset() {} };
  frames = segmenti();
  profile() {}
  hide() {}
  draw() {}
  stepPhysics() {}
  detach() {}
  fall() {}
  sample(a, t) {
    const driver = (a.motion ??= new Branco());
    const pose = driver.sample(a, t, 1, (x, z, y) => this.alt?.(a, x, z) ?? y);
    articolazioni(this.frames, pose || driver.p, a, t);
  }
}
export class Orda {
  constructor(partita) {
    const game = partita.game,
      z = game.zombies;
    this.game = game;
    this.sim = partita;
    this.z = z;
    z.team = this;
    this.targets = [];
    const capacity = game.director.capacity.bind(game.director);
    game.director.capacity = (w) =>
      min(game.config.maxActive, Math.round(capacity(w) * (1 + (this.factor?.n - 1) * 0.18)));
  }
  link(c) {
    const z = this.z;
    const field = new FlowField(c.level);
    z.field = field;
    const paths = new PercorsiOrda(c);
    const p = this.sim.world.passaggi;
    paths.street.clearLine = p.clear;
    paths.street.fixed = p.fixed;
    paths.street.blocked = (x, z) => p.blocked(x, z);
    // I bersagli possono essere molto separati. Un singolo indice degli
    // arredi copre tutte le strade, anche oltre il raggio del giocatore.
    const vertical = paths.blocked.bind(paths);
    paths.blocked = (a, x, z) => (a.layer === 0 ? p.blocked(x, z, a) : vertical(a, x, z));
    c.track = { field, paths };
    c.paths = paths;
    z.paths = paths;
  }
  scale(state) {
    const s = this.sim.room;
    const factor = (this.factor = coefficienti(
      s.online.filter((p) => p.loaded && !p.actor?.waiting).length,
      s.settings,
    ));
    state.remaining = state.total = Math.max(1, Math.round(state.total * factor.volume));
    this.game.cadence = 1 / (1 + 0.221 * (factor.n - 1) + 0.083 * (s.settings.difficulty - 1));
  }
  spawn(a) {
    if (a.boss) a.hp = a.maxHp = Math.round(a.maxHp * this.factor.boss);
    a.owner = null;
    a.attacks = new Map();
    a.nextChoice = 0;
    const p = this.primaryTarget;
    a.aimId = p?.member;
    a.echo = false;
    a.downUntil = a.fadeAt = 0;
  }
  comeback(a) {
    return this.sim.spells.comeback(a);
  }
  activate(p) {
    const z = this.z,
      actor = this.sim.actors.get(p.member);
    const { field, paths, target } = actor.c.track;
    z.paths = paths;
    z.field = field;
    z.navTarget = target;
    z.player = p;
    z.effects = actor.c.run;
    return p;
  }
  prepare(dt, p) {
    this.primaryTarget = p;
    for (const s of this.targets) {
      this.activate(s);
      const a = this.sim.actors.get(s.member);
      a.weight = 0;
      const branch = a.c.track;
      branch.target = branch.paths.anchor(s);
      branch.field.update(dt, branch.target);
    }
  }
  primary(p) {
    this.activate(p);
  }
  focus(a) {
    const player = this.sim.actors.get(a.aimId);
    return this.activate(player?.active ? player.s : this.primaryTarget);
  }
  target(a) {
    const current = this.sim.actors.get(a.aimId);
    if (!current?.active || (!a.swing && !a.edge && a.age >= a.nextChoice)) {
      let winner = this.primaryTarget,
        best = Infinity;
      for (const p of this.targets) {
        const m = this.sim.actors.get(p.member);
        const d = hypot(p.x - a.x, p.z - a.z);
        const special = m.helping || m.carry;
        const score =
          d +
          min(d * 0.64, m.weight * 0.416) +
          (m.c.run.timers.ghost && d > 1.2 ? 18 : 0) +
          (p.layer === a.layer ? 0 : 5.6) +
          (p === current?.s ? -1.16 : 0) -
          (special ? min(7, d * 0.46) : 0) -
          (m.loud > 0 ? 2.29 : 0) +
          (a.serialNo % this.targets.length === m.slot ? 0.229 : 0);
        if (score < best) {
          best = score;
          winner = p;
        }
      }
      if (a.aimId !== winner.member) {
        a.sees = false;
        a.step = 0;
        a.memory = 4;
        a.seekX = winner.x;
        a.seekZ = winner.z;
      }
      a.aimId = winner.member;
      a.nextChoice = a.age + 0.218 + (a.seed % 1) * 0.199;
    }
    const chosen = this.focus(a);
    this.sim.actors.get(chosen.member).weight++;
    return chosen;
  }
  advance(dt) {
    this.sim.world.passaggi.refresh();
    this.targets.length = 0;
    for (const a of this.sim.actors.values()) if (a.active) this.targets.push(a.s);
    if (!this.targets.length) return;
    const p = this.targets[this.z.serial % this.targets.length];
    this.primaryTarget = p;
    this.activate(p);
    const n = this.factor.n;
    const elite = n >= 3 && this.game.state.wave >= 3 && (this.z.serial + 2) % max(6, 14 - n) === 0;
    this.z.forceType = elite ? [7, 9, 12][this.z.serial % 3] : null;
    this.game.update(
      this.sim.state.phase === 'rest'
        ? dt
        : dt * (this.sim.people.some((a) => a.active && a.c.run.timers.warp) ? 0.48 : 1),
      p,
    );
  }
}
