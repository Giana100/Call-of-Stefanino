import { Tesori } from '../src/alba/Tesori.js';
import { Compagnia } from '../src/boscaioli/Compagnia.js';
import { Incontri } from '../src/paese/Incontri.js';
import { LucoNotte } from '../src/notte/LucoNotte.js';
import { Provviste } from '../src/sistemi/Provviste.js';
import { Passaggi } from '../src/sistemi/Passaggi.js';
import { Aggiornamenti } from './Aggiornamenti.js';
import { Group, Vector3 } from 'three';
import { ambiente } from './Spazio.js';
import { LadderSystem } from '../src/sistemi/LadderSystem.js';
import { InteractionManager } from '../src/sistemi/InteractionManager.js';
import { UndergroundSystem } from '../src/sistemi/UndergroundSystem.js';
import { Luoghi } from '../src/sistemi/Luoghi.js';
import { Parcheggio } from '../src/sistemi/Parcheggio.js';
import { Condotte } from '../src/sistemi/Condotte.js';
import { Botteghe } from '../src/sistemi/Botteghe.js';
import { TrafficManager } from '../src/sistemi/TrafficManager.js';
import { LootDistributionManager, vistaOggetto } from '../src/sistemi/LootDistributionManager.js';
import { fisica } from '../src/sistemi/Scena.js';
import { stream } from '../src/sistemi/bilanciamento.js';
import { send } from './Stanze.js';
const { abs, sin, cos, max, min, hypot } = Math;
const mute = { play() {}, chord() {}, piece() {}, ring() {} };
const fallback = { time: 0, night: true };
class Fogna extends UndergroundSystem {
  hit(ray, limit) {
    for (let d = 0.02; d < limit; d += 0.094) {
      const x = ray.origin.x + ray.direction.x * d,
        z = ray.origin.z + ray.direction.z * d;
      const h = this.floor(x, z),
        y = ray.origin.y + ray.direction.y * d;
      if (y >= h && y <= h + 3.22) continue;
      const normal = Number.isFinite(h)
        ? new Vector3(0, y < h ? 1 : -1, 0)
        : ray.direction.clone().negate();
      return { distance: d, point: new Vector3(x, y, z), normal, material: 'Pietre' };
    }
    return null;
  }
}
import { filtraVarchi } from '../src/brigata/Varchi.js';
export class Mondo {
  constructor(sim) {
    Object.assign(this, ambiente());
    this.sim = sim;
    this.root = new Group();
    this.seed = sim.seed;
    this.rng = stream(this.seed ^ 417);
    this.audio = this.foley = this.fx = mute;
    this.gui = {
      binds: { interact: 'F', jump: 'Spazio' },
      notice() {},
      pretty: (v) => v,
      buyAt: (shop) => this.openShop(shop),
      // Solo dopo use() e i controlli di distanza, vista e stato del giocatore.
      // L'apertura non è un preventivo spendibile e non modifica mai lo zaino.
      banco: (id) => {
        const a = this.actor;
        if (!a?.active) return;
        a.shop = null;
        a.quote = 0;
        send(a.p.peer, 'banco', { id });
      },
    };
    this.under = new Fogna(this);
    this.events = { gravity: 1 };
    this.game = sim.game;
    this.ladders = new LadderSystem(this, this.under);
    this.interactions = new InteractionManager(this);
    this.interactions.animate = (s, ...args) =>
      this.sim.actors.get(s.member)?.c.interactions.animate(s, ...args);
    this.loot = Object.create(LootDistributionManager.prototype);
    Object.assign(this.loot, { c: this, tray: { reset() {} } });
    fisica(() => {
      this.props = new Luoghi(this);
      this.parking = new Parcheggio(this);
      this.pumps = new Condotte(this);
      this.traffic = new TrafficManager(this);
      this.stores = new Botteghe(this);
      this.provviste = new Provviste(this);
      this.notte = new LucoNotte(this);
    });
    this.incontri = new Incontri(this);
    this.serialDrop = 0;
    this.interactions.local = this.interactions.solids;
    this.notte.avvia(true);
    // L'indice catastale è condiviso fra stanze, lo stato delle aperture è locale.
    const escludi = (o, x, z) => this.notte.taglio(o, x, z);
    this.level = {
      ...this.level,
      blocked: (x, z) => this.engine.contorni.occupato(x, z, undefined, escludi),
    };
    this.incontri.avvia(sim.seed);
    this.loot.start();
    this.provviste.start();
    this.parking.start();
    this.traffic.start();
    for (const [i, o] of this.interactions.all.entries()) o.netIndex = i;
    this.changes = new Aggiornamenti(this);
    this.passaggi = new Passaggi(this);
    this.bosco = new Compagnia(this);
    this.tesori = new Tesori(this);
  }
  get player() {
    return this.actor?.player;
  }
  get run() {
    return this.actor?.c.run || fallback;
  }
  emit(k, d) {
    if (this.sim.climate?.running && ['radio', 'subtitle', 'announce'].includes(k)) {
      this.sim.room.event('ambient', { type: k, line: d.line, pos: d.pos });
      return;
    }
    if (this.actor) this.sim.effect(this.actor, k, d);
  }
  openShop(shop) {
    const a = this.actor;
    if (!a?.active) return;
    a.shop = shop;
    a.quote = ++this.sim.market.serial;
    send(a.p.peer, 'shop', { shop, quote: a.quote });
  }
  bind(a) {
    const c = a.c;
    c.under = Object.assign(Object.create(this.under), { c, visited: new Set() });
    c.gui = this.gui;
    Object.assign(c.interactions, {
      c,
      animate: InteractionManager.prototype.animate,
      local: [],
      sites: [],
      movers: [],
      ray: c.interactions.ray.clone(),
      target: new Vector3(),
      pos: new Vector3(),
    });
    c.loot = Object.assign(Object.create(this.loot), { c, near: null });
    c.rng = this.rng;
    c.provviste = this.provviste;
    c.incontri = this.incontri;
    c.bosco = this.bosco;
    c.tesori = this.tesori;
    c.loot.nuovoUid = () => ++this.serialDrop;
    c.loot.prize = (...args) => this.loot.prize(...args);
    c.loot.take = (o, s) => this.take(a, o);
    c.traversal.under = c.under;
  }
  hit(c, r, d) {
    const underground = r.origin.y < this.level.alt(r.origin.x, r.origin.z) - 1.5;
    let wall = underground ? this.under.hit(r, d) : this.notte.raggio(r, d);
    if (!underground && this.game.piazza?.sfondati.size)
      wall = filtraVarchi(this.game.piazza, r, d, wall, (u, d) => this.notte.raggio(u, d));
    return this.interactions.raycast(r, wall?.distance ?? d) || wall;
  }
  advance(dt) {
    const actor = (this.actor = this.sim.people.find((a) => a.active) || this.sim.people[0]);
    if (!actor) return;
    const s = actor.s;
    for (const p of this.under.portals) {
      if (this.sim.people.some((a) => a.s.action?.portal === p && !a.s.action.releasing)) continue;
      p.angle = Math.max(0, Math.min(1, p.angle + (p.open ? 2.17 : -2.47) * dt));
    }
    this.notte.avanza(this.game.state?.seconds || 0);
    this.incontri.ora = this.sim.elapsed;
    this.loot.time += dt;
    this.provviste.tick(dt, s);
    for (const a of this.loot.dropped) {
      if (!a.uid) a.uid = ++this.serialDrop;
      a.age += dt;
    }
    this.traffic.tick(dt, s);
    for (const o of this.props.list) o.node.visible = true;
    for (const o of this.interactions.movers) o.update(dt, s);
    for (const a of this.sim.people) {
      if (!a.p.peer || !a.p.loaded || a.life === 'dead') continue;
      const c = a.c;
      this.actor = a;
      if (a.active) this.incontri.osserva(a.s);
      c.under.tick(dt, a.s);
      c.interactions.tick(dt, a.s);
    }
    this.actor = actor;
  }
  nearby(a) {
    const { c, s } = a;
    let cost = 2.27 ** 2,
      nearest = null;
    for (const list of [this.loot.all, this.loot.dropped])
      for (const item of list) {
        if (item.taken || item.layer !== s.layer || item.age < 0.29) continue;
        const d = (s.x - item.x) ** 2 + (s.z - item.z) ** 2;
        if (d > 2.25 ** 2) continue;
        item.y ??= c.traversal.ground(item.x, item.z);
        if (abs(item.y - s.feet) > 1.14) continue;
        const rank = vistaOggetto(s, item, d);
        if (rank >= cost) continue;
        cost = rank;
        nearest = item;
      }
    c.loot.near = nearest;
    c.engine.cam.updateMatrixWorld();
    c.interactions.delay = 0;
    c.interactions.tick(0, s);
    return c.interactions.near;
  }
  take(a, item) {
    if (item.taken || item.lock > this.sim.n) return false;
    const { s, c } = a,
      open = item.open;
    item.lock = this.sim.n + 22;
    LootDistributionManager.prototype.take.call(c.loot, item, s);
    const wait = c.interactions.wait;
    if (!wait) return false;
    const fn = wait.fn;
    wait.fn = () => {
      if (
        !a.active ||
        item.taken ||
        item.open !== open ||
        item.layer !== s.layer ||
        hypot(s.x - item.x, s.z - item.z) > 2.75
      )
        return;
      fn();
    };
    return true;
  }
  drop(a) {
    if (!a.active || a.s.action || a.offered) return false;
    this.actor = a;
    return a.c.loot.drop(a.s);
  }
  packet(p, full) {
    return this.changes.packet(p, full);
  }
  use(a) {
    const { s, c } = a;
    if (!a.active || s.action) return;
    this.actor = a;
    const item = this.nearby(a);
    if (!item) return;
    const source = item.portal || item.loot || item;
    if (source.lock > this.sim.n) return;
    if (item.portal && this.sim.people.some((q) => q !== a && q.s.action?.portal === item.portal)) return;
    if (
      item.open &&
      item.anchor &&
      this.sim.people.some(
        (q) =>
          q !== a &&
          q.life !== 'dead' &&
          s.layer === q.s.layer &&
          hypot(q.s.x - item.anchor.x, q.s.z - item.anchor.z) < item.hw + 0.27,
      )
    )
      return;
    c.interactions.activate(s);
    if (s.action && !item.loot) {
      source.lock = this.sim.n + Math.ceil(s.action.duration * 30);
      const w = c.interactions.wait;
      if (w?.act === s.action) {
        const fn = w.fn;
        w.fn = () => {
          if (!a.active || hypot(s.x - source.x, s.z - source.z) > 3.64) return;
          fn();
        };
      }
    }
  }
}
