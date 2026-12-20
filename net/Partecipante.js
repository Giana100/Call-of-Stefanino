import { pinza } from '../src/moto/Passaggi.js';
import { Fuoco } from './Fuoco.js';
import { Group, PerspectiveCamera, Vector3 } from 'three';
import { makePlayer } from '../src/player.js';
import { PlayerTraversalSystem } from '../src/sistemi/PlayerTraversalSystem.js';
import { RoguelikeProgression } from '../src/sistemi/RoguelikeProgression.js';
import { CombatSystem } from '../src/sistemi/CombatSystem.js';
import { EQUIPMENT, Loadout } from '../src/sistemi/Dispensa.js';
import { stream } from '../src/sistemi/bilanciamento.js';
import { mask, TASTI, angolo, decodeKeys } from '../src/online/Protocollo.js';
const DRY = Object.freeze({ play() {}, chord() {} });
const OPTIONS = Object.freeze({ bob: 0.74, shake: 0.75, fov: 69 });
const { hypot, sin, cos, min, max } = Math;
const integer = (n, cap) => Number.isInteger(n) && n >= 0 && n < cap;
const V = (...u) => new Vector3(...u);
export class Partecipante {
  constructor(sim, p) {
    this.sim = sim;
    this.p = p;
    p.actor = this;
    this.id = p.id;
    this.slot = p.slot;
    this.life = 'up';
    this.queue = [];
    this.keys = {};
    this.received = this.ack = 0;
    this.held = 0;
    this.loud = 0;
    this.noInput = 0;
    this.moveID = 0;
    this.portate = Object.create(null);
    this.stats = {
      kills: 0,
      assists: 0,
      bosses: 0,
      revives: 0,
      downs: 0,
      legend: 0,
      meters: 0,
      shops: 0,
      emotes: 0,
      critical: 0,
    };
    const emit = (type, data) => sim.effect(this, type, data);
    const cam = new PerspectiveCamera(69, 16 / 9, 0.15, 5200);
    const { world } = sim;
    const c = (this.c = {
      engine: { ...world.engine, cam },
      level: { ...world.level, cam },
      game: sim.game,
      root: new Group(),
      audio: DRY,
      foley: DRY,
      emit,
      under: world.under,
      notte: world.notte,
      props: world.props,
      events: world.events,
      run: new RoguelikeProgression({ emit, random: stream(sim.room.seed ^ (27819 * p.id)) }),
      loadout: new Loadout(null, true),
      ladders: Object.create(world.ladders),
      interactions: Object.create(world.interactions),
    });
    c.ladders.c = c;
    // Le scale appartengono alla mappa, i contatti di mani e piedi all'operatore.
    c.ladders.plants = pinza();
    c.ladders.hands = { left: V(), right: V(), openL: 0, openR: 0 };
    c.interactions.c = c;
    c.traversal = new PlayerTraversalSystem(c);
    c.raycast = (r, d) => world.hit(c, r, d);
    c.floor = (pos) => c.traversal.surface(pos);
    if (sim.room.settings.friendly) c.friendly = new Fuoco(this);
    c.attivo = () => this.active && !this.helping && !this.carry;
    c.combat = new CombatSystem(c);
    this.player = c.player = makePlayer(c.level, c.audio, EQUIPMENT, c);
    this.s = c.player.s;
    this.s.member = p.id;
    sim.world.bind(this);
    sim.orda.link(c);
    c.loadout.inizia(c);
    this.place(null, false);
  }
  get active() {
    return !!this.p.peer && this.p.loaded && this.life === 'up';
  }
  place(mate, shield = true) {
    const offset = this.slot;
    const x = mate?.s.x ?? 68.39 + (offset % 4) * 1.315 - (offset >= 4 ? 0.836 : 0),
      z = mate?.s.z ?? -137.86 + floor2(offset) * 1.83;
    const s = this.s,
      c = this.c;
    s.layer = mate?.s.layer ?? 0;
    let px = x,
      pz = z,
      layer = s.layer;
    const near = (x, z) =>
      [...this.sim.actors.values()].some(
        (a) => a !== this && a.life !== 'dead' && a.s.layer === layer && hypot(a.s.x - x, a.s.z - z) < 1.08,
      );
    let found = false;
    for (let i = 0; i < 115; i++) {
      const d = 0.31 * Math.sqrt(i),
        t = i * 2.39996;
      const X = x + cos(t) * d,
        Z = z + sin(t) * d;
      if (near(X, Z)) continue;
      if (
        layer < 0
          ? c.under.blocked(X, Z)
          : layer > 0
            ? !Number.isFinite(c.engine.roofs.roof(X, Z))
            : c.level.blocked(X, Z)
      )
        continue;
      if (c.interactions.blocked(X, Z, layer, mate?.s.feet ?? c.level.alt(X, Z))) continue;
      px = X;
      pz = Z;
      found = true;
      break;
    }
    if (!found && mate) return this.place(null, shield);
    this.player.moveTo(px, pz, mate?.s.yaw ?? -0.58 - 0.231 * (offset % 4), -0.063);
    s.layer = layer;
    if (layer) s.groundY = s.feet = layer < 0 ? c.under.floor(px, pz) : c.engine.roofs.roof(px, pz) + 0.035;
    this.moveID++;
    if (shield) {
      c.run.timer('grace', 3);
      this.guarded = true;
    }
  }
  resetInput(keepSequence = false) {
    this.queue.length = 0;
    this.held = 0;
    decodeKeys(0, this.keys);
    this.keys.asseX = this.keys.asseY = undefined;
    this.player.cancel();
    if (!keepSequence) this.received = this.ack = 0;
    this.noInput = 0;
  }
  input(m) {
    if (
      !Number.isSafeInteger(m.seq) ||
      m.seq <= this.received ||
      m.seq - this.received > 1024 ||
      !integer(m.mask, 1 << TASTI.length) ||
      !integer(m.press, 1 << TASTI.length) ||
      !Number.isFinite(m.yaw) ||
      Math.abs(m.yaw) > 32 ||
      !Number.isFinite(m.pitch) ||
      Math.abs(m.pitch) > 1.58
    )
      return;
    if (m.move !== undefined && m.move !== this.moveID) return;
    this.received = m.seq;
    if (this.queue.length === 5) {
      const first = this.queue.shift();
      this.queue[0].press |= first.press;
    }
    const aria = Number.isInteger(m.aria) ? min(100, max(0, m.aria)) * 0.01 : 0.36;
    const stick =
      Array.isArray(m.stick) &&
      m.stick.length === 2 &&
      m.stick.every((k) => Number.isInteger(k) && Math.abs(k) <= 127)
        ? m.stick
        : null;
    this.queue.push({
      seq: m.seq,
      mask: m.mask,
      press: m.press,
      yaw: angolo(m.yaw),
      pitch: m.pitch,
      aria,
      stick,
    });
  }
  update(dt) {
    const { c, s, player, sim, p } = this;
    const keys = this.keys,
      t = this.queue.shift(),
      alive = this.active;
    if (t) {
      this.ack = t.seq;
      this.options ??= { ...OPTIONS };
      this.options.airControl = t.aria;
      this.noInput = 0;
      if (!s.climbing || c.ladders.mode === 'hold') {
        if (s.climbing) {
          const face = -c.ladders.active.angle;
          s.yaw = face + min(1.24, max(-1.24, angolo(t.yaw - face)));
        } else s.yaw = t.yaw;
        s.pitch = min(1.48, max(-1.48, t.pitch));
      }
      const press = t.press | (t.mask & ~this.held);
      this.held = t.mask;
      decodeKeys(t.mask, keys);
      keys.asseX = t.stick ? t.stick[0] / 127 : undefined;
      keys.asseY = t.stick ? t.stick[1] / 127 : undefined;
      if (this.life === 'down' && press & mask.interact) sim.aid.signal(this);
      if (alive)
        for (let i = 0; i < TASTI.length; i++)
          if (press & (1 << i)) {
            const key = TASTI[i];
            if ((this.carry || this.helping) && key !== 'discard' && key !== 'interact') continue;
            if (key === 'interact') sim.use(this);
            else if (key === 'discard') sim.drop(this);
            else if (key === 'one' || key === 'two') {
              const id = c.loadout.items[key === 'one' ? 0 : 1];
              if (id !== undefined) player.equip(id);
            } else if (key === 'cycle') {
              const ids = c.loadout.items;
              player.equip(ids[(ids.indexOf(s.weapon) + 1) % ids.length]);
            } else player.press(key);
          }
    } else if ((this.noInput += dt) > 0.34) {
      decodeKeys(0, keys);
      keys.asseX = keys.asseY = undefined;
      this.held = 0;
    }
    this.loud = max(0, this.loud - dt);
    if (!p.peer || !p.loaded || this.life === 'dead') return;
    if (this.carriedBy) return;
    if (this.carry || this.helping) {
      for (const k of TASTI)
        if (!['forward', 'back', 'left', 'right', 'interact'].includes(k)) keys[k] = false;
      s.posture = this.carry ? 0 : 1;
    }
    if (!alive) {
      s.posture = 2;
      for (const k of TASTI) if (!['forward', 'back', 'left', 'right'].includes(k)) keys[k] = false;
    }
    if (p.emote) {
      if (
        !alive ||
        this.carry ||
        this.helping ||
        s.climbing ||
        keys.fire ||
        keys.ads ||
        keys.jump ||
        keys.sprint ||
        keys.left ||
        keys.right ||
        keys.forward ||
        keys.back ||
        keys.interact
      ) {
        sim.room.stopEmote(p);
        sim.room.changed = true;
      } else if (sim.room.hub.now() >= p.emote.at) this.stats.emotes += dt;
    }
    const x = s.x,
      z = s.z;
    c.run.tick(dt);
    if (alive && c.run.hp / c.run.maxHp <= 0.25) this.stats.critical += dt;
    const shot = player.update(dt, keys, this.options ?? OPTIONS);
    if (alive) c.run.registra(s, dt, c.level.alt(s.x, s.z));
    this.stats.meters += min(0.7, hypot(s.x - x, s.z - z));
    c.engine.cam.updateMatrixWorld();
    if (shot && alive && !this.carry && !this.helping) {
      if (this.guarded) {
        c.run.timers.grace = 0;
        this.guarded = false;
      }
      this.loud = 1.72;
      this.shot = (this.shot || 0) + 1;
      sim.fire(this, shot);
    }
  }
}
const floor2 = (i) => (i < 4 ? 0 : 1);
