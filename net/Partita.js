import { BOSCAIOLI } from '../src/boscaioli/Nomi.js';
import { PRODUCTS_BY_ID } from '../src/sistemi/Dispensa.js';
import { Lanci } from './Lanci.js';
import { classifica, dati } from './Resoconto.js';
import { Ray, Vector3 } from 'three';
import { Soccorso } from './Soccorso.js';
import { Esperienza } from './Esperienza.js';
import { Scambi } from './Scambi.js';
import { Malefici } from './Malefici.js';
import { Incubo } from '../src/incubo.js';
import { stream } from '../src/sistemi/bilanciamento.js';
import { HZ } from '../src/online/Protocollo.js';
import { Mondo } from './Mondo.js';
import { Partecipante } from './Partecipante.js';
import { Orda, Scheletro } from './Orda.js';
import { fotografia, sequenza } from './Scatti.js';
import { send } from './Stanze.js';
import { spazio } from './Spazio.js';
const { max, min, round, hypot, abs } = Math;
import { Clima } from './Clima.js';
export class Partita {
  constructor(room) {
    this.room = room;
    this.actors = new Map();
    this.people = [];
    this.retired = [];
    this.retiredDevices = new Set();
    this.seed = room.seed;
    this.rng = stream(this.seed);
    this.elapsed = 0;
    this.n = 0;
    const engine = { rig: new Scheletro() };
    this.game = new Incubo(
      engine,
      spazio().level,
      (k, d) => this.on(k, d),
      { maxActive: 218 },
      stream(this.seed ^ 327),
    );
    this.z = this.game.zombies;
    this.orda = new Orda(this);
    this.world = new Mondo(this);
    this.spells = new Malefici(this);
    this.climate = new Clima(this);
    this.shots = new Lanci(this);
    this.market = new Scambi(this);
    this.experience = new Esperienza(this);
    this.aid = new Soccorso(this);
    for (const p of room.online) this.enter(p, false);
  }
  get state() {
    return this.game.state;
  }
  get count() {
    return this.z.count;
  }
  start() {
    this.game.start(0, null, this.room.players.get(this.room.leader)?.profile, this.seed);
    this.world.bosco.avvia(this.seed);
    this.world.tesori.avvia(this.seed);
  }
  summary() {
    const s = this.state;
    return {
      chapter: s.chapter,
      scelta: s.scelta,
      estratto: s.estratto,
      elapsed: Math.floor(this.elapsed),
      boss: s.boss?.name || '',
      level: this.experience.level,
      board: this.result || { rows: this.people.map(dati) },
    };
  }
  enter(p, resume) {
    if (!resume) {
      const a = new Partecipante(this, p);
      this.actors.set(p.id, a);
      this.market.bind(a);
      this.experience.bind(a);
      this.people.push(a);
      if (this.room.phase === 'play') a.waiting = true;
    }
    p.actor.resetInput();
    p.state = null;
  }
  loaded(p) {
    const a = p.actor;
    if (a.waiting) {
      a.waiting = false;
      a.place(
        this.people.find((v) => v !== a && v.active),
        true,
      );
    }
  }
  exit(p, temp) {
    const a = this.actors.get(p.id);
    if (!a) return;
    this.aid.reset(a);
    a.resetInput();
    if (!temp) {
      if (!a.waiting && !this.result) {
        if (this.retired.length >= 64) this.retired.shift();
        this.retired.push(dati(a, true));
        this.retiredDevices.add(a.p.device);
      }
      a.c.combat.banda.reset();
      this.actors.delete(p.id);
      this.people = this.people.filter((q) => q !== a);
    }
  }
  dispose() {
    this.game.clear();
    this.actors.clear();
    this.people.length = 0;
  }
  close(p, q, radius) {
    const a = p.actor?.s,
      b = q.actor?.s;
    return a && b && a.layer === b.layer && hypot(a.x - b.x, a.feet - b.feet, a.z - b.z) < radius;
  }
  input(p, m) {
    p.actor?.input(m);
  }
  use(a) {
    if (!this.aid.use(a)) this.world.use(a);
  }
  drop(a) {
    if (!this.aid.carry(a)) this.world.drop(a);
  }
  guida() {
    const v = this.people.filter((a) => a.p.peer && a.active);
    return (v.find((a) => a.id === this.room.leader) || v[0])?.id;
  }
  action(p, m) {
    if (!p.actor) return 'locked';
    if (m.do === 'tinte') {
      if (!m.varianti || typeof m.varianti !== 'object') return 'invalid';
      p.actor.looks = Object.fromEntries(
        BOSCAIOLI.map((b) => [b.id, m.varianti[b.id]]).filter(([, v]) => v === 1 || v === 2),
      );
      return null;
    }
    if (m.do === 'observe' && p.actor.life === 'dead' && this.actors.get(m.to)?.active) {
      p.actor.observe = m.to;
      return null;
    }
    if (!p.actor?.active || p.actor.helping || p.actor.carry) return 'locked';
    if (m.do === 'risposta') {
      const a = p.actor;
      if (a.s.action || a.s.rapida || ![0, 1].includes(m.scelta)) return 'invalid';
      const o = this.world.nearby(a)?.compagno;
      if (o?.serial !== m.serial || !o || o.requisito !== 'quiz' || o.esito) return 'range';
      this.world.bosco.usa(a.c, a.s, o, m.scelta);
      return null;
    }
    if (m.do === 'percorso') {
      if (p.id !== this.guida()) return 'locked';
      return this.world.tesori.scegli(p.actor.c, m.scelta) ? null : 'invalid';
    }
    if (m.do === 'voto') return this.game.piazza?.vota(p.id, m.urna, m.scelta) ? null : 'invalid';
    if (m.do === 'equip' && p.actor.active && p.actor.c.loadout.items.includes(m.id)) {
      p.actor.player.equip(m.id);
      return;
    }
    if (['choose', 'reroll'].includes(m.do)) return this.experience.action(p.actor, m);
    return this.market.action(p.actor, m);
  }
  mark(p, kind) {
    const a = p.actor;
    if (!a || !p.loaded || a.life === 'dead') return;
    const s = a.s,
      spot = new Vector3(s.x, s.feet + 0.42, s.z);
    if (a.life === 'down' && [0, 1, 7].includes(kind)) kind = 7;
    if (kind === 4 && this.state.boss?.serialNo) {
      const b = this.state.boss;
      spot.set(b.x, b.y + 1.65, b.z);
    } else if ([0, 2, 3, 4, 5, 6].includes(kind)) {
      const cam = a.c.engine.cam,
        ray = new Ray(cam.position.clone(), cam.getWorldDirection(new Vector3()));
      const hit = a.c.raycast(ray, 86);
      if (hit?.point) spot.copy(hit.point);
      else {
        ray.at(18, spot);
        spot.y = s.layer ? s.feet + 0.36 : a.c.level.alt(spot.x, spot.z) + 0.3;
      }
    }
    if (!Number.isFinite(spot.x + spot.y + spot.z)) return;
    this.room.event('mark', { id: p.id, kind, x: spot.x, y: spot.y, z: spot.z });
  }
  fire(a, ray) {
    this.shots.flight(a.c.combat.fire(ray, a.s));
  }
  damage(a, amount, name, origine) {
    if (!a?.active) return;
    const damage = a.c.run.hurt(amount, name, false, origine);
    if (!damage) return;
    this.room.event('damage', {
      to: a.id,
      amount: damage,
      name,
      serial: origine?.serial,
      gesto: origine?.gesto,
      x: origine?.x,
      y: origine?.y,
      z: origine?.z,
    });
    if (a.c.run.hp <= 0) this.aid.down(a);
  }
  effect(a, k, d) {
    if (k === 'prodigio') {
      this.room.event('prodigio', { ...d, id: a.id });
      return;
    }
    if (k === 'fireFood') {
      (a.portate[d.tool.id] ??= [0, 0])[0]++;
      return;
    }
    this.shots.effect(a, k, d);
    if (k === 'revive') {
      this.room.event('extraLife', { id: a.id, left: d.left });
      return;
    }
    if (k === 'pickup') {
      a.c.run.stat.oggetti++;
      a.c.run.armi.add(d.id);
      if (d.rank >= 4) a.stats.legend++;
      this.room.event('pickup', { id: a.id, item: d.id, rank: d.rank, code: d.code });
      return;
    }
    if (k === 'subtitle' || k === 'radio' || k === 'discovery' || k === 'announce') {
      send(a.p.peer, 'note', { k, d: { id: d.id, line: d.line, money: d.money, secret: d.secret } });
      return;
    }
    if (k === 'cimelio' || k === 'mutazione') {
      if (a.p.peer) send(a.p.peer, 'note', { k, d });
      return;
    }
    if (k === 'orb') {
      this.experience.drop(a, d);
      return;
    }
    if (k === 'impulse') {
      a.c.combat.blast(a.c.engine.cam.position, d.radius, d.amount, null, { push: 8, stun: 0.72 });
      return;
    }
    if (
      [
        'siren',
        'mito',
        'zoccolo',
        'mortadella',
        'dash',
        'blast',
        'bounce',
        'shield',
        'dodge',
        'synergy',
        'slide',
        'fall',
      ].includes(k)
    )
      this.room.event(k, {
        id: a.id,
        pos: d.pos && [d.pos.x, d.pos.y, d.pos.z],
        key: d.key,
        name: d.name,
        description: d.description,
        x: d.x,
        y: d.y,
        z: d.z,
        amount: d.amount,
        absorbed: d.absorbed,
        left: d.left,
        difesa: d.difesa,
        serial: d.serial,
        gesto: d.gesto,
        icon: d.icon,
        r: d.r,
        color: d.color,
      });
  }
  on(k, d) {
    const actor = this.source;
    if (k === 'boss') this.spells.reset();
    if (['chapter', 'warning', 'boss'].includes(k)) {
      this.room.votes.clear();
      this.room.changed = true;
    }
    if (k === 'damage') {
      this.damage(this.actors.get(d.to), d.amount * (this.orda.factor?.damage || 1), d.name, d);
      return;
    }
    if (k === 'kill') {
      this.world.bosco.missioni(d);
      this.world.provviste.premio(d);
      const mob = this.z.actors.find((a) => a.serialNo === d.serial);
      const killer = actor || this.actors.get(mob?.owner);
      if (killer) {
        killer.c.combat.prodigi.ucciso(d);
        killer.stats.kills++;
        this.market.kill();
        killer.c.run.killed(d);
        if (killer.stats.kills % 12 === 0) this.experience.collective(killer);
        for (const [id] of mob?.attacks || []) {
          const q = this.actors.get(id);
          if (q && q !== killer) {
            q.stats.assists++;
            q.c.run.economy.earn(d.tier || 'common', 0.4);
          }
        }
      }
      if (d.boss) {
        if (this.world.player) this.world.loot.prize(d, 3);
        for (const a of this.people) {
          a.stats.bosses++;
          if (a !== killer) a.c.run.reward('boss', null, !killer && a === this.people[0]);
        }
      }
      this.room.event('kill', {
        id: killer?.id,
        // Un monouso può essere già uscito dall’inventario quando colpisce.
        item: PRODUCTS_BY_ID[d.weapon]?.id,
        serial: d.serial,
        name: d.name,
        boss: d.boss,
        kind: d.kind,
      });
      return;
    }
    if (k === 'impact') {
      const a = d.actor;
      if (actor) {
        if (d.killed && PRODUCTS_BY_ID[d.weapon])
          (actor.portate[PRODUCTS_BY_ID[d.weapon].id] ??= [0, 0])[1]++;
        a.owner = actor.id;
        a.attacks.set(actor.id, this.n);
        actor.c.run.leech(d.amount);
        actor.c.combat.prodigi.colpito(d);
      }
      this.room.event(k, {
        id: actor?.id,
        serial: a.serialNo,
        amount: round(d.amount),
        part: d.part,
        boss: !!d.boss,
        materia: d.materia,
        armored: d.armored,
        lastra: d.lastra,
        dir: a.body.direction.toArray(),
        critical: d.critical,
        detached: d.detached,
        killed: d.killed,
        pos: d.point.toArray(),
      });
      return;
    }
    if (k === 'chapter') {
      for (const a of this.people) this.experience.collective(a);
    }
    if (['chapter', 'warning', 'boss', 'ability', 'omen', 'groan', 'wake', 'howl', 'cloud'].includes(k))
      this.room.event(k, d);
  }
  snapshot(p, full = false) {
    if (p.peer && p.actor) fotografia(this, p, full);
  }
  tick(dt) {
    this.elapsed += dt;
    this.n++;
    this.market.advance(dt);
    this.experience.advance(dt);
    this.spells.tick();
    this.world.events.inverted = this.spells.active?.kind === 'flip';
    this.world.advance(dt);
    this.climate.advanceWorld(dt);
    for (const a of this.people) {
      this.world.actor = this.source = a;
      a.update(dt);
      // I lanci già partiti continuano anche dopo una caduta o una perdita di rete.
      if (a.active) a.c.combat.prodigi.tick(dt, a.s);
      a.c.combat.tick(dt, a.s);
      this.source = null;
    }
    this.world.actor = this.people.find((a) => a.active) || this.people[0];
    this.world.bosco.tick(dt);
    this.world.tesori.tick(dt);
    this.orda.advance(dt);
    this.carico?.();
    this.aid.tick(dt);
    if (this.state.estratto || !this.people.some((a) => a.life === 'up' && !a.waiting)) {
      this.result = classifica(this);
      this.room.phase = 'over';
      this.room.votes.clear();
      this.room.changed = true;
    }
    if (!(this.n % 2) || this.room.phase === 'over') {
      // Una sola lettura dello scheletro, dei contatti e dell'inventario
      // per personaggio. Ogni destinatario conserva la propria base per i delta.
      const batch = sequenza(this);
      for (const a of this.people) if (a.p.peer) fotografia(this, a.p, false, batch);
      this.shots.flush();
    }
  }
}
