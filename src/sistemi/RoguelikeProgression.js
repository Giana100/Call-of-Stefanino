import { ottieni } from '../alba/Cimeli.js';
import { PowerUpManager, POWER_UPS, CARDS } from './PowerUpManager.js';
import { SynergyManager, COMBINAZIONI } from './SynergyManager.js';
import { EconomyManager } from './EconomyManager.js';
import { RUN, REWARDS, expOrda } from './bilanciamento.js';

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
    this.cimeli = Object.create(null);
    this.aiuto = {};
    this.powers.pair = (id) => this.siCombina(id);
    this.stat = {
      metri: 0,
      velocita: 0,
      altezza: 0,
      danno: 0,
      boss: 0,
      oggetti: 0,
      tesori: 0,
      eventi: 0,
      premi: 0,
      incontri: 0,
      reclute: 0,
    };
    this.celle = new Set();
    this.secondi = 0;
    this.vitalizio = 0;
    this.registro = [];
    this.storia = [];
    this.volti = new Set();
    this.armi = new Set();
    this.acquisti = [];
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
  siCombina(id) {
    return COMBINAZIONI.find(
      (e) =>
        !this.syn[e.id] &&
        ((e.left === id && (this.lv[e.right] || this.cimeli[e.right])) ||
          (e.right === id && (this.lv[e.left] || this.cimeli[e.left]))),
    );
  }
  get sconto() {
    return (this.cimeli.tessera ? 0.15 : 0) + 0.06 * this.lv.valeri;
  }
  get capienza() {
    return 1 + 0.35 * (this.cimeli.coop || 0);
  }
  get frequenza() {
    return 1 + 0.2 * (this.cimeli.gpu || 0) + this.lv.forno * 0.15 + (this.aiuto.ritmo || 0);
  }
  get recupero() {
    return (5.1 - 0.65 * this.lv.dash) / (this.frequenza + (this.syn.garagista ? 0.35 : 0));
  }
  get incasso() {
    return (
      (1 +
        0.12 * this.lv.money +
        0.1 * this.lv.fortune +
        0.14 * this.lv.commerciale +
        0.15 * (this.cimeli.scontrino || 0) +
        (this.syn.ufficio ? 0.25 : 0) +
        (this.aiuto.soldi || 0)) *
      (this.syn.tax ? 2 : 1)
    );
  }
  get massa() {
    return 1 + 0.12 * this.lv.colesterolo;
  }
  get durataPlanata() {
    return (
      (this.syn.bird ? 1.8 : 0) +
      this.lv.piccione * 1.15 +
      (this.syn.rapace ? 2 : 0) +
      (this.syn.brezza ? 2 : 0)
    );
  }
  get valutaDoppia() {
    return this.lv.quantica > 0 && this.rng() < 0.07 * this.lv.quantica;
  }
  oggetto(id) {
    const ok = ottieni(this, id);
    if (ok) {
      this.stat.oggetti++;
      this.registro.push({ id, at: this.time });
    }
    return ok;
  }
  credito(n) {
    const s = this.economy.earn('stipendio', n * this.incasso);
    this.diary?.inc('earned', s);
    return s;
  }
  // Quota di sopravvivenza e bonus per zone nuove. In squadra ogni zona vale una sola volta.
  esplora(dt, p, shared = this, quota = dt) {
    if (!this.night || this.ended || this.hp <= 0) return;
    if ((this.vitalizio += dt) >= 5 - 1e-6) {
      this.vitalizio -= 5;
      if (this.lv.reddito) this.credito(this.lv.reddito * 6);
    }
    if ((shared.secondi += quota) >= 5 - 1e-6) {
      shared.secondi -= 5;
      this.gain(5 + min(52, Math.floor(this.time / 27)));
    }
    if (this.time < 1 || !Number.isFinite(p.x + p.z)) return;
    const tile = Math.floor(p.x / 22) * 4096 + Math.floor(p.z / 22) + (p.layer < 0 ? 1e7 : 0);
    if (!shared.celle.has(tile)) {
      shared.celle.add(tile);
      if (shared.celle.size > 1) this.gain(6 + min(25, Math.floor(this.time / 40)));
    }
  }
  registra(s, dt, alt) {
    if (!this.night || this.ended || this.hp <= 0) return;
    const t = this.stat;
    if (this.ultimo) {
      const d = Math.hypot(s.x - this.ultimo.x, s.z - this.ultimo.z);
      if (dt > 0 && d < Math.min(3.4, dt * 48 + 0.08)) t.metri += d;
    }
    t.velocita = max(t.velocita, Math.hypot(s.vx || 0, s.vz || 0));
    t.altezza = max(t.altezza, (s.feet || 0) - (alt || 0));
    (this.ultimo ??= {}).x = s.x;
    this.ultimo.z = s.z;
  }
  get maxHp() {
    return 100 + this.lv.colesterolo * 18 + 20 * this.lv.hp + 10 * this.lv.vital;
  }
  get threshold() {
    return RUN.firstThreshold + (this.level - 1) * RUN.growth;
  }
  get multiplier() {
    return (
      (1 + (this.aiuto.xp || 0)) *
      (1 + 0.1 * this.lv.scholar + 0.05 * this.lv.study) *
      (this.syn.brain ? 1.25 : 1) *
      (this.timers.learning ? 2 : 1)
    );
  }
  get magnet() {
    if (this.timers.fiuto) return 24;
    return this.syn.risonanza && this.timers.vortice
      ? 38
      : (RUN.baseMagnet +
          this.lv.campo * 1.8 +
          (this.aiuto.magnet || 0) +
          1.5 * this.lv.magnet +
          this.lv.range) *
          (this.syn.brain ? 1.6 : 1);
  }
  get food() {
    return 1 + 0.08 * this.lv.hunger;
  }
  get cadence() {
    return (
      (this.syn.dogana && this.timers.caffe ? 1.4 : 1) *
      (1 + (this.aiuto.rapido || 0) + (this.timers.motore ? 0.35 : 0)) *
      (1 + (this.timers.adrenaline ? 0.04 * this.lv.adrenaline : 0)) *
      (this.timers.frenzy ? 1.55 : 1)
    );
  }
  get speed() {
    return (
      (this.teamSpeed || 1) *
      (1 + (this.aiuto.corsa || 0)) *
      (this.timers.caffe ? 1.35 : 1) *
      (this.syn.zanna ? 1.12 : 1) *
      (this.timers.bread ? 0.66 : 1) *
      (this.timers.frost ? 0.71 : 1) *
      (1 + 0.09 * (this.cimeli.panda || 0) + 0.06 * this.lv.furia + 0.08 * this.lv.speed) *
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
      (1 + (this.aiuto.danni || 0)) *
      (1 + 0.02 * this.lv.adrenaline * min(4, Math.floor(this.combo / 3))) *
      (this.timers.cero ? 2 : 1) *
      (this.timers.falco ? 1 + 0.24 * this.lv.falco : 1) *
      (this.time >= 480 ? 1 + 0.18 * (this.cimeli.ciondolo || 0) : 1) *
      (1 + 0.05 * this.lv.might + (rage ? 0.15 * this.lv.rage : 0)) *
      (this.syn.fury && this.timers.adrenaline ? 1.5 : 1) *
      (this.timers.power ? 2 : 1) *
      (this.timers.kit ? 1.35 : 1)
    );
  }
  get rollCost() {
    return this.freeRolls || (this.syn.dazio && !this.offertaUsata)
      ? 0
      : RUN.rerollCost + RUN.rerollStep * this.rerolls;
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
    if (skill === 'life' || skill === 'colazione') this.lives++;
    this.storia.push({ id: skill, at: this.time });
    if (skill === 'genetica') {
      const scelte = POWER_UPS.filter(([id, , limite]) => id !== 'genetica' && this.lv[id] < limite);
      const premio = scelte[Math.floor(this.rng() * scelte.length)]?.[0] || 'might';
      this.upgrade(premio);
      this.emit('mutazione', { id: premio, name: CARDS[premio].name });
    }
    if (skill === 'dash' && this.lv.dash === 1) this.dashes = 1;
    this.evolvi();
    this.diary?.high('level', this.level);
    this.diary?.save();
    return true;
  }
  evolvi() {
    for (const e of this.synergies.discover(this.lv, this.cimeli)) {
      if (e.id === 'refuse') this.lives++;
      if (e.id === 'train') this.dashes++;
      this.diary?.add('evolutions', e.id);
      this.emit('synergy', e);
    }
  }
  gain(value, combat = false) {
    if (this.sharedGain) return this.sharedGain(value, combat);
    if (!(value > 0 && Number.isFinite(value)) || this.ended || !this.night) return 0;
    const base = value * this.multiplier;
    const amount = combat ? expOrda(this, base, this.time, this.xp) : round(base);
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
      this.offertaUsata = false;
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
    if (this.syn.dazio && !this.offertaUsata) this.offertaUsata = true;
    else if (this.freeRolls) this.freeRolls--;
    else this.rerolls++;
    this.hand.cards = this.powers.deal(this.hand.special, this.hand.cards);
    return true;
  }
  reward(kind, drop = null, xpEnabled = true) {
    if (this.ended || !REWARDS[kind]) return;
    const repeat =
      (this.lv.doublePay && this.rng() < 0.06 * this.lv.doublePay ? 2 : 1) * (this.valutaDoppia ? 2 : 1);
    this.stat.premi += repeat;
    const money = this.economy.earn(kind, repeat * this.incasso);
    this.diary?.inc('earned', money);
    const xp = REWARDS[kind][1] * repeat;
    if (this.night && xpEnabled) {
      if (drop) {
        const immediata = round(xp * 0.4);
        this.gain(immediata, kind !== 'boss');
        this.emit('orb', { ...drop, xp: xp - immediata, kind });
      } else if (kind === 'challenge') {
        const ottenuta = this.gain(xp, true);
        this.emit('challenge', { name: 'Sei in fila', xp: ottenuta });
      } else this.gain(xp);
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
    this.heal(this.lv.sustain + (this.combo >= 2 ? this.lv.vampiro * 2 : 0));
    if (a.boss) this.stat.boss++;
    this.diary?.inc('kills');
    if (a.boss) this.diary?.inc('bosses');
    else this.diary?.add('bestiary', a.kind || a.name);
    this.diary?.high('combo', this.bestCombo);
    const money = this.reward(a.boss ? 'boss' : a.tier || 'common', a);
    if (this.combo === 6 && !this.challenge) {
      this.challenge = 1;
      this.reward('challenge');
    }
    return money;
  }
  leech(damage) {
    if (damage > 0) {
      this.stat.danno += damage;
      this.heal(damage * (0.02 * this.lv.leech * (this.syn.vampire ? 2 : 1) + 0.016 * this.lv.vampiro));
    }
  }
  dash() {
    if (this.dashes <= 0 || this.timers.burst) return false;
    this.dashes--;
    this.timer('burst', RUN.dashDuration + 0.06);
    if (!this.timers.dash) this.timer('dash', this.recupero);
    if (this.syn.phantom) this.timer('ghost', 2.5);
    return true;
  }
  impact(speed, caduta = speed) {
    if (speed > 4.35 && this.lv.shock)
      this.emit('impulse', {
        amount: 18 * this.lv.shock * (this.syn.meteor ? 2 : 1),
        radius: this.syn.meteor ? 7 : 4,
        meteor: this.syn.meteor,
      });
    if (caduta > RUN.hardLanding && this.night)
      return this.hurt(
        (caduta - RUN.hardLanding) *
          6 *
          (1 - 0.2 * this.lv.feather) *
          (1 - 0.3 * (this.cimeli.ombrello || 0)),
        'Caduta',
        true,
      );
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
        (t.malocchio ? 1.35 : 1) *
        (1 - 0.04 * lv.armor) *
        (this.syn.zanna && this.correndo ? 0.85 : 1) *
        (1 - (this.aiuto.difesa || 0)) *
        (this.aiuto.riparo ? 0.5 : 1) *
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
    if (lv.sfogo && this.hp <= 0.25 * this.maxHp && !t.sfogo) {
      this.timer('sfogo', 18);
      this.emit('impulse', { amount: 96 * lv.sfogo, radius: 8 });
    }
    if (this.hp <= 0 && this.cimeli.santino && this.rng() < 0.24 * this.cimeli.santino) {
      this.hp = 1;
      this.timer('grace', 3);
      this.emit('revive', { left: this.lives });
    }
    if (this.hp <= 0 && this.lives > 0) {
      this.lives--;
      this.hp = this.maxHp;
      this.timer('grace', RUN.reviveTime);
      if (lv.colazione) this.timer('frenzy', 3 * lv.colazione);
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
      if (this.dashes < this.dashMax) this.timer('dash', this.recupero);
    }
    if (!this.timers.combo) this.combo = 0;
    this.heal(
      dt *
        ((this.lastDamage > 5.27 - 0.55 * this.lv.digestione ? 3.4 : 0) +
          0.7 * this.lv.digestione +
          1.2 * (this.cimeli.ramerino || 0) +
          (this.syn.brindisi && this.combo >= 3 ? 4 : 0) +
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
