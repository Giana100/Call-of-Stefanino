import { comuni, ShopManager } from '../src/sistemi/ShopManager.js';
import { RadarSystem } from '../src/sistemi/RadarSystem.js';
import { EQUIPMENT } from '../src/sistemi/Dispensa.js';
import { send } from './Stanze.js';
const { hypot, min, max, ceil, round } = Math;
export class Scambi {
  constructor(sim) {
    this.sim = sim;
    this.serial = 0;
    this.radar = new RadarSystem(sim.world, null);
    this.until = Object.create(null);
    this.festival = 0;
    this.uav = null;
  }
  get rescue() {
    return this.sim.people.some((q) => q.life === 'down' && q.p.peer);
  }
  get discount() {
    return min(
      0.27,
      this.sim.people.reduce((n, a) => n + (a.p.peer ? a.c.run.lv.accountant || 0 : 0), 0) * 0.045,
    );
  }
  bind(a) {
    const { sim } = this,
      r = a.c.run;
    a.c.shops = new ShopManager(r, this.radar, sim.game, sim.world.events);
    a.c.shops.online = this;
    a.shop = null;
    a.quote = 0;
    const earn = r.economy.earn.bind(r.economy);
    r.economy.earn = (kind, factor = 1) => {
      if (kind === 'explore') {
        const coin = round(18 * factor);
        r.economy.balance += coin;
        r.economy.earned += coin;
        return coin;
      }
      const amount = earn(kind, factor * (this.until.credits > sim.elapsed ? 2 : 1));
      if (!amount || !r.lv.share) return amount;
      const mates = sim.people.filter((q) => q !== a && q.p.peer);
      if (!mates.length) return amount;
      const portion = Math.floor((amount * min(0.3, r.lv.share * 0.075)) / mates.length);
      for (const q of mates) {
        q.c.run.economy.balance += portion;
        q.c.run.economy.earned += portion;
      }
      const rest = amount - portion * mates.length;
      r.economy.balance -= amount - rest;
      r.economy.earned -= amount - rest;
      return rest;
    };
  }
  special() {
    const { sim } = this;
    this.remaining = 6 + 2 * sim.people.filter((a) => a.active).length;
    for (const q of sim.people)
      if (q.active) {
        const s = q.s;
        for (const id of q.c.loadout.items) if (!EQUIPMENT[id].oneUse) s.mag[id] = EQUIPMENT[id].capacity;
        s.ammo = s.mag[s.weapon];
      }
    sim.room.event('festival', { remaining: this.remaining });
  }
  kill() {
    if (!this.festival || !this.remaining || --this.remaining) return;
    const { sim } = this;
    const people = sim.people.filter((q) => q.active);
    for (const q of people) q.c.run.reward('event', null, q === people[0]);
    sim.room.event('festivalWin');
  }
  advance(dt) {
    const { sim, radar } = this;
    if (this.festival > 0) {
      this.festival = max(0, this.festival - dt);
      if (!this.festival && this.remaining) {
        this.remaining = 0;
        sim.room.event('festivalEnd');
      }
    }
    if (radar.left > 0) {
      radar.time += dt;
      radar.left = max(0, radar.left - dt);
      if (!radar.left) radar.land();
    }
    for (const a of sim.people) {
      for (const key of Object.keys(this.until))
        a.c.run.timers[key] = max(0, this.until[key] - sim.elapsed);
      if (a.offered && sim.elapsed > a.offered.expires) a.offered = null;
    }
  }
  packet() {
    const r = this.radar;
    return {
      radar:
        r.left > 0
          ? [
              Number.isFinite(r.left) ? round(r.left * 10) / 10 : -1,
              r.wave,
              round(r.time * 10) / 10,
              this.uav.x,
              this.uav.z,
            ]
          : null,
      discount: this.discount,
      rescue: this.rescue,
      festival: this.festival > 0,
      challenge: this.remaining ? [this.remaining, ceil(this.festival)] : null,
      forecast: !!this.sim.game.nextBoss,
    };
  }
  buy(a, m) {
    const { sim } = this;
    if (!a.shop || a.shop !== m.shop || !a.quote || a.quote !== m.quote) return 'unavailable';
    const store = sim.world.stores.stores.find((o) => o.id === a.shop);
    const s = a.s;
    if (
      !store ||
      s.layer ||
      hypot(store.x - s.x, store.y - s.feet, store.z - s.z) > store.reach + 0.26 ||
      s.climbing
    )
      return 'range';
    const x = a.c.shops.list(a.shop).find((i) => i.id === m.id);
    if (!x || x.unavailable || (x.duration && this.until[x.id] > sim.elapsed)) return 'unavailable';
    const result = a.c.shops.buy(a.shop, x.id);
    if (!result.ok) return 'income';
    a.quote = ++this.serial;
    a.stats.shops++;
    if (comuni.has(x.id)) {
      if (x.duration) {
        this.until[x.id] = sim.elapsed + x.duration;
        for (const q of sim.people) q.c.run.timers[x.id] = x.duration;
      }
      if (x.id.startsWith('uav')) this.uav = { x: s.x, z: s.z };
      if (x.id === 'rescue')
        for (const q of sim.people) if (q.life === 'down' && q.p.peer) sim.aid.revive(q, a);
      if (x.id === 'festival') {
        this.festival = 60;
        this.special();
      }
    }
    this.sim.room.event('bought', {
      id: a.id,
      item: x.id,
      name: x.name,
      duration: x.duration || null,
      shared: x.shared,
    });
    send(a.p.peer, 'invoice', { ...result, quote: a.quote, shop: a.shop });
    return null;
  }
  give(a, m) {
    const b = this.sim.actors.get(m.to);
    if (!b?.active || a === b) return 'unavailable';
    if (m.do === 'give') {
      if (
        !Number.isSafeInteger(m.amount) ||
        m.amount <= 0 ||
        m.amount > 100000 ||
        !a.c.run.economy.pay(m.amount)
      )
        return 'income';
      b.c.run.economy.balance += m.amount;
      this.sim.room.event('gift', { from: a.id, to: b.id, amount: m.amount });
      return null;
    }
    if (a.s.action || b.s.action || a.s.climbing || b.s.climbing || !this.sim.close(a.p, b.p, 4))
      return 'range';
    if (m.do === 'offer') {
      if (
        a.offered ||
        !a.c.loadout.items.includes(m.item) ||
        a.c.loadout.items.length < 2 ||
        b.c.loadout.items.includes(m.item)
      )
        return 'unavailable';
      a.offered = { to: b.id, item: m.item, serial: ++this.serial, expires: this.sim.elapsed + 12 };
      send(b.p.peer, 'offer', { from: a.id, item: m.item, serial: a.offered.serial });
      return null;
    }
    const ref = b.offered;
    if (!ref || ref.to !== a.id || ref.serial !== m.serial || ref.expires < this.sim.elapsed)
      return 'unavailable';
    b.offered = null;
    if (m.do === 'reject') return null;
    const id = ref.item,
      l = b.c.loadout,
      t = a.c.loadout;
    if (
      !l.items.includes(id) ||
      l.items.length < 2 ||
      t.items.includes(id) ||
      b.s.reload >= 0 ||
      b.s.swap > 0.01 ||
      a.s.swap > 0.01
    )
      return 'unavailable';
    const tool = EQUIPMENT[id];
    l.items.splice(l.items.indexOf(id), 1);
    t.items.push(id);
    t.levels.set(id, l.levels.get(id) || tool.rarity);
    l.levels.delete(id);
    a.s.mag[id] = b.s.mag[id];
    b.s.mag[id] = 0;
    if (b.s.weapon === id) b.player.equip(l.items[0], true);
    if (tool.oneUse) t.consumed = false;
    a.player.equip(id, true);
    this.sim.room.event('gift', { from: b.id, to: a.id, item: id });
    return null;
  }
  action(a, m) {
    if (!a.active) return 'locked';
    if (m.do === 'buy') return this.buy(a, m);
    if (['offer', 'acceptItem', 'reject', 'give'].includes(m.do)) return this.give(a, m);
    return 'invalid';
  }
}
