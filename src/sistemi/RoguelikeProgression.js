import { PowerUpManager } from './PowerUpManager.js';
import { SynergyManager } from './SynergyManager.js';
import { EconomyManager } from './EconomyManager.js';
import { RUN, REWARDS } from './bilanciamento.js';

const { min, max, round } = Math;
export class RoguelikeProgression {
  constructor({ random = Math.random, emit = () => {}, diary = null, night = true } = {}) {
    this.emit = emit;
    this.rng = random;
    this.night = night;
    this.diary = diary;
    this.powers = new PowerUpManager(random);
    this.synergies = new SynergyManager();
    this.economy = new EconomyManager();
    this.lv = this.powers.ranks;
    this.syn = this.synergies.active;
    this.timers = Object.create(null);
    this.hp = 100;
    this.level = 1;
    this.xp = 0;
    this.pending = [];
    this.hand = null;
    this.kills = 0;
    this.lives = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.dashes = 0;
    this.rerolls = 0;
    this.freeRolls = 0;
    this.shield = 0;
    this.corazza = 0;
    this.shieldUp = false;
    this.lastDamage = 10;
    this.ended = false;
    this.time = 0;
    this.saveIn = 1;
    this.logged = 0;
    this.known = new Set();
    this.challenge = 0;
    if (night) this.diary?.inc('games');
  }
  get maxHp() {
    return 100 + 20 * this.lv.hp + 10 * this.lv.vital;
  }
  get threshold() {
    return RUN.firstThreshold + (this.level - 1) * RUN.growth;
  }
  get multiplier() {
    return (
      (1 + 0.1 * this.lv.scholar + 0.05 * this.lv.study) *
      (this.syn.brain ? 1.25 : 1) *
      (this.timers.learning ? 2 : 1)
    );
  }
  get magnet() {
    return (RUN.baseMagnet + 1.5 * this.lv.magnet + this.lv.range) * (this.syn.brain ? 1.6 : 1);
  }
  get food() {
    return 1 + 0.08 * this.lv.hunger;
  }
  get cadence() {
    return (1 + (this.timers.adrenaline ? 0.04 * this.lv.adrenaline : 0)) * (this.timers.frenzy ? 1.55 : 1);
  }
  get speed() {
    return (
      (this.teamSpeed || 1) *
      (this.timers.bread ? 0.66 : 1) *
      (this.timers.frost ? 0.71 : 1) *
      (1 + 0.08 * this.lv.speed) *
      (1 + (this.timers.adrenaline ? 0.04 * this.lv.adrenaline : 0))
    );
  }
  get worldScale() {
    return this.timers.warp ? 0.48 : 1;
  }
  get damage() {
    const rage = this.hp <= this.maxHp * 0.35;
    return (
      (this.teamDamage || 1) *
      (1 + 0.05 * this.lv.might + (rage ? 0.15 * this.lv.rage : 0)) *
      (this.syn.fury && this.timers.adrenaline ? 1.5 : 1) *
      (this.timers.power ? 2 : 1) *
      (this.timers.kit ? 1.35 : 1)
    );
  }
  get rollCost() {
    return this.freeRolls ? 0 : RUN.rerollCost + RUN.rerollStep * this.rerolls;
  }
  get dashMax() {
    return this.lv.dash ? (this.syn.train ? 2 : 1) : 0;
  }
  timer(k, seconds) {
    this.timers[k] = max(this.timers[k] || 0, seconds);
  }
  heal(amount) {
    if (this.hp > 0) this.hp = min(this.maxHp, this.hp + max(0, amount));
  }
  upgrade(skill) {
    const before = this.maxHp;
    if (!this.powers.grant(skill)) return false;
    this.heal(this.maxHp - before);
    if (skill === 'life') this.lives++;
    if (skill === 'dash' && this.lv.dash === 1) this.dashes = 1;
    for (const e of this.synergies.discover(this.lv)) {
      if (e.id === 'refuse') this.lives++;
      if (e.id === 'train') this.dashes++;
      this.diary?.add('evolutions', e.id);
      this.emit('synergy', e);
    }
    this.diary?.high('level', this.level);
    this.diary?.save();
    return true;
  }
  gain(value) {
    if (this.sharedGain) return this.sharedGain(value);
    if (!(value > 0 && Number.isFinite(value)) || this.ended || !this.night) return 0;
    const amount = round(value * this.multiplier);
    this.xp += amount;
    while (this.xp >= this.threshold) {
      this.xp -= this.threshold;
      this.level++;
      this.pending.push({ special: false, level: this.level });
    }
    return amount;
  }
  deal() {
    if (!this.hand && this.pending.length && !this.ended) {
      this.rerolls = 0;
      this.hand = { ...this.pending[0], cards: this.powers.deal(this.pending[0].special) };
    }
    return this.hand;
  }
  choose(index) {
    const card = this.hand?.cards[index];
    if (!card || this.ended || !this.upgrade(card.id)) return false;
    this.hand = null;
    this.pending.shift();
    this.rerolls = 0;
    this.emit('upgrade', card);
    return true;
  }
  reroll() {
    if (!this.hand || !this.economy.pay(this.rollCost)) return false;
    if (this.freeRolls) this.freeRolls--;
    else this.rerolls++;
    this.hand.cards = this.powers.deal(this.hand.special, this.hand.cards);
    return true;
  }
  reward(kind, drop = null, xpEnabled = true) {
    if (this.ended || !REWARDS[kind]) return;
    const repeat = this.lv.doublePay && this.rng() < 0.06 * this.lv.doublePay ? 2 : 1;
    const money = this.economy.earn(
      kind,
      repeat * (1 + 0.12 * this.lv.money + 0.1 * this.lv.fortune) * (this.syn.tax ? 2 : 1),
    );
    this.diary?.inc('earned', money);
    const xp = REWARDS[kind][1] * repeat;
    if (this.night && xpEnabled) {
      if (drop) this.emit('orb', { ...drop, xp, kind });
      else this.gain(xp);
    }
    if (kind === 'boss' && this.night)
      this.pending.splice(this.hand ? 1 : 0, 0, { special: true, level: this.level });
    return money;
  }
  discover(id, secret = false) {
    if (this.known.has(id)) return false;
    this.known.add(id);
    this.diary?.add(secret ? 'secrets' : 'places', id);
    const money = this.reward(secret ? 'secret' : 'explore');
    this.emit('discovery', { id, secret, money });
    return true;
  }
  killed(a) {
    if (this.ended) return 0;
    this.kills++;
    this.combo = this.timers.combo ? this.combo + 1 : 1;
    this.bestCombo = max(this.bestCombo, this.combo);
    this.timer('combo', RUN.comboWindow);
    this.timer('adrenaline', 3);
    if (this.lv.warp && this.kills % 8 === 0) this.timer('warp', this.lv.warp * 1.1);
    this.heal(this.lv.sustain);
    this.diary?.inc('kills');
    if (a.boss) this.diary?.inc('bosses');
    else this.diary?.add('bestiary', a.kind || a.name);
    this.diary?.high('combo', this.bestCombo);
    const money = this.reward(a.boss ? 'boss' : a.tier || 'common', a);
    if (this.combo === 6 && !this.challenge) {
      this.challenge = 1;
      this.reward('challenge');
      this.emit('challenge', { name: 'Sei in fila', xp: REWARDS.challenge[1] });
    }
    return money;
  }
  leech(damage) {
    if (this.lv.leech && damage > 0) this.heal(damage * 0.02 * this.lv.leech * (this.syn.vampire ? 2 : 1));
  }
  dash() {
    if (this.dashes <= 0 || this.timers.burst) return false;
    this.dashes--;
    this.timer('burst', RUN.dashDuration + 0.06);
    if (!this.timers.dash) this.timer('dash', 5.1 - 0.65 * this.lv.dash);
    if (this.syn.phantom) this.timer('ghost', 2.5);
    return true;
  }
  impact(speed) {
    if (speed > 4.35 && this.lv.shock)
      this.emit('impulse', {
        amount: 18 * this.lv.shock * (this.syn.meteor ? 2 : 1),
        radius: this.syn.meteor ? 7 : 4,
        meteor: this.syn.meteor,
      });
    if (speed > RUN.hardLanding && this.night)
      return this.hurt((speed - RUN.hardLanding) * 6 * (1 - 0.2 * this.lv.feather), 'Caduta', true);
    return 0;
  }
  hurt(amount, name = '', fall = false, origine = null) {
    const t = this.timers,
      lv = this.lv;
    if (!this.night || !this.hp || t.grace || (!fall && t.cool) || !(amount > 0)) return 0;
    if (!fall && lv.dodge && this.rng() < 0.03 * lv.dodge) {
      this.emit('dodge', {});
      this.timer('cool', RUN.damageCooldown);
      return 0;
    }
    let value = round(
      amount *
        (1 - 0.04 * lv.armor) *
        (this.syn.boar ? 0.75 : 1) *
        (t.armor ? 0.55 : 1) *
        (t.blessing ? 0.72 : 1),
    );
    if (value < 1) return 0;
    if (this.corazza > 0 && !fall) {
      const presa = min(this.corazza, value);
      this.corazza -= presa;
      value -= presa;
      this.emit('shield', {
        absorbed: presa,
        left: this.corazza,
        serial: origine?.serial,
        gesto: origine?.gesto,
        difesa: 'corazza',
        x: origine?.x,
        y: origine?.y,
        z: origine?.z,
      });
    }
    if (value > 0 && this.shieldUp && this.shield > 0 && !fall) {
      const absorbed = min(value, this.shield);
      value -= absorbed;
      this.shield -= absorbed;
      this.emit('shield', {
        absorbed,
        left: this.shield,
        serial: origine?.serial,
        gesto: origine?.gesto,
        difesa: 'forma',
        x: origine?.x,
        y: origine?.y,
        z: origine?.z,
      });
    }
    this.timer('cool', RUN.damageCooldown + 0.2 * lv.iron);
    if (value <= 0) return 0;
    const prev = this.hp;
    this.hp = max(0, this.hp - value);
    this.lastDamage = 0;
    if (lv.ghost) this.timer('ghost', lv.ghost * 0.9);
    if (lv.revenge) this.emit('impulse', { amount: 17 * lv.revenge, radius: 5 });
    if (this.hp <= 0.15 * this.maxHp && lv.immortal && !t.immortal) {
      this.hp = max(1, this.hp);
      this.timer('immortal', 30);
      this.timer('grace', 1.5 * lv.immortal);
    }
    if (this.hp <= 0 && this.lives > 0) {
      this.lives--;
      this.hp = this.maxHp;
      this.timer('grace', RUN.reviveTime);
      if (this.syn.refuse) this.emit('impulse', { amount: 180, radius: 9 });
      this.emit('revive', { left: this.lives });
    } else if (this.hp > 0 && this.hp <= 0.25 * this.maxHp && lv.second && !t.second) {
      this.heal(lv.second * 8);
      this.timer('second', 20);
    }
    if (this.hp <= 0) this.killer = name;
    return min(value, prev);
  }
  tick(dt) {
    if (this.ended) return;
    this.time += dt;
    this.lastDamage += dt;
    for (const k in this.timers) if (this.timers[k]) this.timers[k] = max(0, this.timers[k] - dt);
    if (this.dashes < this.dashMax && !this.timers.dash) {
      this.dashes++;
      if (this.dashes < this.dashMax) this.timer('dash', 5.1 - 0.65 * this.lv.dash);
    }
    if (!this.timers.combo) this.combo = 0;
    this.heal(
      dt *
        ((this.lastDamage > 5.27 ? 3.4 : 0) +
          (this.timers.regen ? 5 : 0) +
          this.lv.regen * 0.6 * (this.syn.vampire ? 2 : 1)),
    );
    if (this.diary && (this.saveIn -= dt) <= 0) {
      this.saveIn = 1;
      this.flush();
    }
  }
  flush() {
    if (!this.diary) return;
    const minutes = Math.floor(this.time / 60);
    if (minutes > this.logged) {
      this.diary.inc('minutes', minutes - this.logged);
      this.logged = minutes;
    }
    this.diary.high('level', this.level);
    if (this.night) this.diary.high('survival', Math.floor(this.time));
    this.diary.save();
  }
  end() {
    if (this.ended) return;
    this.ended = true;
    this.pending.length = 0;
    this.hand = null;
    this.flush();
    this.timers = Object.create(null);
    this.dashes = this.lives = 0;
    for (const id in this.lv) this.lv[id] = 0;
    for (const id in this.syn) delete this.syn[id];
  }
}
