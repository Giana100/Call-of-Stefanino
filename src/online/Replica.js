import { riceviTesori } from '../alba/Bottino.js';
import { leggiRitmo } from '../sistemi/RegiaOrda.js';
import { durataAttacco, BATTUTA } from '../sistemi/Contatto.js';
import { gesto } from '../moto/Repertorio.js';
import { Traiettorie } from './Traiettorie.js';
import { Meteo } from './Meteo.js';
import { Ricezione } from './Ricezione.js';
import { Vector3 } from 'three';
import { inizio, ritmo, colpo } from '../moto/RegoleOrda.js';
import { fromInfo } from './Pacchetti.js';
import { angolo, mask, encodeKeys } from './Protocollo.js';
const { min, max, abs, hypot } = Math;
const coordinate = ['x', 'y', 'z', 'pitch', 'vx', 'vz', 'crouch', 'prone', 'sprint', 'ads', 'slide', 'eye'];
const nemici = [
  'x',
  'y',
  'z',
  'swing',
  'aim',
  'birth',
  'pulse',
  'chant',
  'flinch',
  'age',
  'cast',
  'pesoRiposo',
  'animazioneVarco',
];
// I campioni vecchi sono trattenuti solo fino a quando attraversano il tempo di disegno.
import { applica as applicaBosco } from '../boscaioli/Stato.js';
export class Traccia {
  constructor() {
    this.points = [];
    this.view = {};
  }
  push(value) {
    const q = this.points;
    if (q.length > 14) q.shift();
    if (q.length && (q.at(-1).move !== value.move || q.at(-1).layer !== value.layer)) q.length = 0;
    q.push(value);
    this.last = value;
  }
  sample(time, z = false) {
    const q = this.points;
    while (q.length >= 2 && q[1].at <= time) q.shift();
    const a = q[0],
      b = q[1];
    if (!b || time <= a.at) return a;
    const t = (time - a.at) / max(1, b.at - a.at);
    const v = Object.assign(this.view, t > 0.5 ? b : a);
    for (const key of z ? nemici : coordinate) v[key] = a[key] + (b[key] - a[key]) * t;
    if (z) {
      // Il primo campione di un attacco scende da uno verso zero.
      if (v.salto && a.salto && b.salto && b.salto.t >= a.salto.t) {
        v.salto = { ...v.salto, t: v.animazioneVarco };
        for (const k of ['altezza', 'appoggio']) v.salto[k] = a.salto[k] + (b.salto[k] - a.salto[k]) * t;
      }
      if (!a.swing && b.swing) {
        v.swing = Math.min(1, b.swing + (b.at - time) / (1000 * durataAttacco(this.a || {}, b.assalto)));
        v.assalto = b.assalto;
        v.attackStyle = b.attackStyle;
        if (v.swing === 1) v.swing = 0;
      }
      if (a.swing && !b.swing && (a.swing > 0.42 || !v.assalto)) {
        v.swing = t > 0.5 ? 0 : a.swing;
      }
    }
    v.yaw = a.yaw + angolo(b.yaw - a.yaw) * t;
    if (z && abs(b.walk - a.walk) < 10) v.walk = a.walk + (b.walk - a.walk) * t;
    if (!z) {
      v.phase = a.phase + (b.phase - a.phase) * t;
      if (a.ladder >= 0 && a.ladder === b.ladder && a.ladderPhase === b.ladderPhase) {
        v.ladderH = a.ladderH + (b.ladderH - a.ladderH) * t;
        v.ladderU = a.ladderU + (b.ladderU - a.ladderU) * t;
      }
      if (a.hold && b.hold) v.tVault = a.tVault + (b.tVault - a.tVault) * t;
      if (a.action && a.action === b.action) v.doing = a.doing + (b.doing - a.doing) * t;
    }
    return v;
  }
}
export class Replica {
  constructor(host) {
    this.host = host;
    this.round = host.room.round;
    this.net = host.net;
    const c = (this.c = host.c);
    c.coop = this;
    this.z = c.game.zombies;
    this.members = new Map();
    this.horde = new Map();
    this.you = {};
    this.history = [];
    this.reset();
    this.scene = new Ricezione(this);
    this.sky = new Meteo(this);
    this.flights = new Traiettorie(this);
    this.corrections = 0;
    this.maxError = 0;
    this.nextMove = this.keepWeapon = 0;
  }
  reset() {
    this.seq = this.presses = this.clock = this.lastAck = 0;
    this.history.length = 0;
    this.fx = this.fz = 0;
    this.n = -1;
    this.nextMove = 0;
    this.equipAck = 0;
    this.ripristina = 0;
    this.keepWeapon = 0;
  }
  get me() {
    return this.members.get(this.net.me)?.last;
  }
  press(k) {
    if (!this.you.hint && !this.me?.help && !this.me?.carry) this.scene.predict(k);
    if (['cycle', 'one', 'two'].includes(k)) this.keepWeapon = this.net.now() + 750;
    if (['selectGrenade', 'grenade', 'melee', 'reload', 'fire', 'torch'].includes(k)) {
      this.equipAck = this.seq + 1;
      this.ripristina = this.net.now() + 220;
    }
    this.presses |= mask[k] || 0;
  }
  input(dt, keys) {
    const s = this.c.player.s;
    this.clock += dt;
    if (this.clock < 1 / 30 && !this.presses) return;
    this.clock = max(0, this.clock - 1 / 30);
    const seq = this.seq + 1;
    const sent = this.net.send({
      t: 'input',
      round: this.round,
      seq,
      move: this.nextMove,
      mask: encodeKeys(keys),
      stick:
        keys.asseX != null || keys.asseY != null
          ? [Math.round((keys.asseX || 0) * 127), Math.round((keys.asseY || 0) * 127)]
          : undefined,
      aria: Math.round((this.c.opt?.airControl ?? 0.36) * 100),
      press: this.presses,
      yaw: angolo(s.yaw),
      pitch: s.pitch,
    });
    if (!sent) return;
    this.seq = seq;
    this.presses = 0;
    this.history.push({ seq, x: s.x, z: s.z, y: s.feet });
    if (this.history.length > 90) this.history.shift();
  }
  adjust(dt) {
    if (!this.fx && !this.fz) return;
    const p = this.c.player.s;
    const mix = 1 - Math.exp(-dt * 15);
    const dx = this.fx * mix,
      dz = this.fz * mix;
    p.x += dx;
    p.z += dz;
    this.fx -= dx;
    this.fz -= dz;
    for (const item of this.history) {
      item.x += dx;
      item.z += dz;
    }
  }
  reconcile(v, m) {
    const { player, loadout, run: r } = this.c,
      s = player.s,
      u = this.you;
    if (!v) return;
    if (v.life !== 'up') {
      s.posture = 2;
      s.rapida = null;
      s.torcia = false;
    }
    // Conserva la predizione fino alla conferma dell'input o alla fine
    // del gesto. Aggiorna anche le quantità invariate in caso di rifiuto.
    const conferma = m.ack >= this.equipAck;
    if (conferma) s.torcia = !!v.torcia;
    const sicuro =
      conferma && !s.rapida && !s.swap && s.reload < 0 && v.reload < 0 && this.net.now() > this.ripristina;
    r.hp = v.health;
    r.shield = v.shield;
    r.economy.balance = v.money;
    if (u.lv) Object.assign(r.lv, u.lv);
    r.cimeli = u.cimeli || {};
    r.aiuto = u.aiuto || {};
    r.powers.bonus = (r.aiuto.fortuna || 0) * 0.15;
    r.idromiele = u.idromiele;
    r.offertaUsata = u.offertaUsata;
    r.synergies.discover(r.lv, r.cimeli);
    r.teamSpeed = u.speedBonus;
    r.teamDamage = u.damageBonus;
    r.economy.earned = u.earned;
    r.rerolls = u.rerolls;
    r.freeRolls = u.freeRolls;
    const old = r.hand?.id;
    r.pending.length = u.pending || 0;
    if (old !== u.hand?.id) {
      r.hand = u.hand ? { ...u.hand, cards: u.hand.cards.map((id) => r.powers.preview(id)) } : null;
      if (this.host.ui.view === 'cards') {
        if (r.hand) this.c.gui.cards();
        else this.c.gui.leave();
      }
    }
    for (const k of ['level', 'xp', 'combo', 'dashes', 'lives']) if (k in u) r[k] = u[k];
    r.time = m.time;
    if (m.you.timers) r.timers = { ...u.timers };
    if (m.you.weapons && u.weapons) {
      for (const id of loadout.items) if (!u.weapons.includes(id)) s.mag[id] = 0;
      loadout.items = u.weapons.slice();
    }
    if (
      m.you.scorte ||
      (sicuro && u.scorte && u.weapons?.some((id) => loadout.reserve[id] !== u.scorte[id]))
    )
      loadout.reserve = { ...u.scorte };
    if (
      m.you.bombe ||
      (sicuro &&
        u.bombe &&
        (loadout.granate.some((id, i) => id !== u.bombe[i]) || loadout.selezione !== u.bombe[4]))
    ) {
      loadout.granate = u.bombe.slice(0, 2);
      loadout.qualita = u.bombe.slice(2, 4);
      loadout.selezione = u.bombe[4];
    }
    loadout.consumed = u.consumed;
    if (m.you.tiers) loadout.levels = new Map(u.tiers);
    if (v.move !== this.nextMove) {
      player.moveTo(v.x, v.z, v.yaw, v.pitch);
      s.feet = s.groundY = v.y;
      player.riallinea(v);
      s.layer = v.layer;
      s.posture = v.posture;
      this.history.length = 0;
      this.fx = this.fz = 0;
      this.nextMove = v.move;
    }
    if (m.you.portate) this.c.diary?.ricevi?.(this.host.room.seed, u.portate);
    if (m.you.gruppo) s.gruppo = m.you.gruppo;
    if (m.you.corazza != null) r.corazza = m.you.corazza;
    if (m.you.mag || (sicuro && u.mag)) Object.assign(s.mag, u.mag);
    if (
      v.weapon === s.weapon &&
      (m.you.ammo !== undefined || (sicuro && u.ammo !== undefined)) &&
      s.reload < 0
    )
      s.ammo = u.ammo;
    if (s.weapon !== v.weapon && !s.swap && this.net.now() > this.keepWeapon) {
      player.equip(v.weapon, true);
    }
    const index = this.history.findIndex((item) => item.seq === m.ack);
    if (index < 0 || m.ack <= this.lastAck) return;
    this.lastAck = m.ack;
    const item = this.history[index];
    this.history.splice(0, index + 1);
    const dx = v.x - item.x,
      dz = v.z - item.z,
      error = hypot(dx, dz);
    this.maxError = max(error, this.maxError);
    if (
      error > 2.3 ||
      (!v.climb && !s.climbing && !s.traverse && Math.abs(v.y - item.y) > 1.75) ||
      (!s.climbing && v.layer !== s.layer && !s.traverse)
    ) {
      player.moveTo(v.x, v.z, s.yaw, s.pitch);
      s.feet = s.groundY = v.y;
      player.riallinea(v);
      s.layer = v.layer;
      this.history.length = 0;
      this.fx = this.fz = 0;
      this.corrections++;
    } else if (error > 0.022) {
      this.fx = dx;
      this.fz = dz;
      if (error > 0.15) this.corrections++;
    } else this.fx = this.fz = 0;
  }
  remove(id) {
    const a = this.horde.get(id)?.a;
    if (!a) return;
    const i = this.z.actors.indexOf(a);
    if (i >= 0) this.z.pool.push(...this.z.actors.splice(i, 1));
    this.horde.delete(id);
  }
  packet(m) {
    if (m.round !== this.round || m.n < this.n) return;
    const { at } = m;
    this.n = m.n;
    this.last = m;
    const { c, z } = this;
    this.sky.packet(m);
    this.flights.packet(m);
    c.events.inverted = m.spell?.kind === 'flip';
    const s = c.game.state;
    s.ritmo = leggiRitmo(m.ritmo, s.ritmo);
    for (const k of [
      'seconds',
      'danger',
      'chapter',
      'finale',
      'scelta',
      'secondaAlba',
      'estratto',
      'phase',
      'timer',
      'boss',
      'active',
    ])
      s[k] = m[k];
    if (m.full) {
      const keep = new Set(m.spawn.map((v) => v[0]));
      for (const id of this.horde.keys()) if (!keep.has(id)) this.remove(id);
      this.you = {};
    }
    for (const id of m.gone) this.remove(id);
    for (const k of this.members.keys()) if (!m.players.some((b) => b.id === k)) this.members.delete(k);
    for (const b of m.players) {
      let q = this.members.get(b.id);
      if (!q) this.members.set(b.id, (q = new Traccia()));
      q.push({ ...q.last, ...b, at });
    }
    Object.assign(this.you, m.you);
    this.reconcile(this.me, m);
    if (this.me) this.host.aid.reconcile(this.me);
    if (m.piazza) c.game.piazza?.applica(m.piazza);
    c.notte.avanza(m.seconds);
    this.scene.packet(m);
    if (c.bosco) applicaBosco(c.bosco, m, this.net.me);
    this.guida = m.guida;
    if (c.tesori) riceviTesori(c.tesori, m);
    let missing = false;
    for (const data of m.spawn) {
      if (this.horde.has(data[0])) continue;
      if (data.length === 1) {
        missing = true;
        continue;
      }
      const info = fromInfo(data),
        v = m.zombies.find((v) => v.serialNo === info.serialNo);
      if (!v) continue;
      const a = z.add(c.player.s, info.danger, info.boss ? info : null, v, info.type);
      if (!a) {
        this.net.stats.errors++;
        continue;
      }
      Object.assign(a, info);
      inizio(a);
      const q = new Traccia();
      q.a = a;
      this.horde.set(info.serialNo, q);
    }
    for (const v of m.zombies) {
      const q = this.horde.get(v.serialNo);
      if (q) {
        v.at = at;
        q.push(v);
      } else missing = true;
    }
    if (missing && (!this.repairAt || m.at >= this.repairAt)) {
      this.net.stats.errors++;
      this.repairAt = m.at + 1400;
      this.net.send({ t: 'state' });
    }
  }

  event(k, d) {
    if (k === 'fiera') return this.c.fiera?.segnale(d);
    if (k === 'bosco') return this.c.comparsa?.segnale(d);
    if (k === 'prodigio') return this.c.prodigiFx.mostra(d);
    this.host.aid.event(k, d);
    this.scene.event(k, d);
    this.sky.event(k, d);
    this.flights.event(k, d);
    if (k === 'pick' && d.id === this.net.me) this.c.foley.chord(0.67, [1, 1.33, 1.6]);
    if (k === 'level') this.c.foley.chord(0.45, [1, 1.33, 1.6, 2]);
    const { c, net } = this;
    if (k === 'portent' || k === 'spell') {
      const titles = {
        flip: 'A testa in giù',
        loaf: 'Pagnotta gigante',
        shuffle: 'Scambio di posto',
        dusk: 'Eclissi sul Mugello',
        mirage: 'Falsi compagni',
        copies: 'Una faccia, tre problemi',
        reprise: 'Il secondo risveglio',
      };
      if (k === 'portent') {
        c.manager.announce(
          'ATTENZIONE  /  ' + d.name,
          titles[d.kind],
          d.kind === 'reprise'
            ? 'Non è ancora finita.'
            : d.ids.includes(net.me)
              ? 'Sei nel mirino'
              : 'Proteggi la squadra',
          d.in + 0.34,
        );
        c.foley.play('siren', null, 0.9, 0.84);
      } else {
        c.foley.play('boom', null, 0.7, 1.14);
        const b = this.horde.get(d.serial)?.a;
        if (b) c.fx.ring(new Vector3(b.x, b.y + 0.12, b.z), 6, 0xd396ed, 1.22);
      }
    }
    if (k === 'omen') {
      c.manager.display('ATTENZIONE   /   ' + d.ability, 1.14);
      c.foley.chord(0.55, [1, 0.84, 0.71]);
      c.fx.ring(new Vector3(d.x, d.y + 0.1, d.z), 3.2, 0xf88b49, 0.81);
      return;
    }
    if (['chapter', 'warning', 'boss', 'ability', 'groan', 'howl', 'wake', 'cloud'].includes(k)) {
      c.manager.event(k, d);
      return;
    }
    if (d.gesto && ((k === 'damage' && d.to === net.me) || (k === 'shield' && d.id === net.me))) {
      const q = this.horde.get(d.serial);
      if (q) q.contatto = { ora: net.now(), gesto: d.gesto, primo: true };
    }
    if (k === 'damage' && d.to === net.me) {
      c.operatore.impulse(d.amount);
      gesto(c.player.s, 'urto', 0.41);
      c.risposta.subisci(d);
      c.sound.emit(k, d);
      c.foley.emit(k, d);
    }
    if (k === 'impact') {
      const a = this.horde.get(d.serial)?.a;
      d.point = new Vector3().fromArray(d.pos);
      if (a) {
        if (d.dir) a.body.direction.fromArray(d.dir);
        colpo(a, d.amount, d.part, {}, d.detached);
        if (d.detached) c.game.zombies.rig.detach(a, d.part, a.body.direction);
      }
      if (d.id === net.me) {
        c.risposta.confermaColpo(d);
        c.gui.event(k, d);
      }
    }
    if (k === 'kill') {
      if (d.boss) c.manager.bosses++;
      else if (d.id === net.me) c.manager.kills++;
    }
  }
  visual(dt, p) {
    const { c, z, host } = this;
    const ora = this.net.now();
    const time = ora - min(215, 96 + this.net.stats.jitter * 1.7);
    c.manager.t = this.last?.time || 0;
    this.scene.frame(dt, p);
    this.sky.frame(dt, p);
    this.flights.frame(time);
    c.under.tick(dt, p);
    c.pumps.tick(dt, p);
    c.props.tick(dt, p);
    c.loot.tick(dt, p);
    c.provviste.tick(dt, p, true);
    c.interactions.tick(dt, p);
    z.time = c.manager.t;
    z.player = p;
    z.rig.stepPhysics(dt, c.level, c.paths);
    for (const q of this.horde.values()) {
      const a = q.a,
        v = q.sample(time, true);
      if (!v) continue;
      const died = v.dead && !a.dead;
      Object.assign(a, v);
      const stato = this.flights.stati.get(a.serialNo) || 0;
      a.baked = stato & 1;
      a.frozen = (stato >> 1) & 1;
      a.honey = (stato >> 2) & 1;
      a.float = (stato >> 3) & 1;
      a.sospeso = (stato >> 4) & 1;
      if (this.last.boss?.serial === a.serialNo) {
        a.scale = this.last.boss.scale;
        a.special = this.last.boss.richiamo ?? a.special;
      }
      a.hp = v.hpUnit * a.maxHp;
      for (let i = 0; i < 6; i++) a.body.removed[i] = (v.removed >> i) & 1;
      a.armLoss = a.body.removed[2] + a.body.removed[3];
      a.bite = a.armLoss === 2;
      // Porta il solo assalto vicino all'orologio del danno. Il corpo
      // continua a interpolare la posizione sulla linea temporale comune.
      if (!a.dead && q.last.aimId === this.net.me) {
        if (q.last.assalto && q.last.swing > 0) {
          a.assalto = q.last.assalto;
          a.attackStyle = q.last.attackStyle;
          a.swing = Math.max(
            0,
            q.last.swing -
              Math.min(0.097, Math.max(0, ora - q.last.at) / 1000) / durataAttacco(a, a.assalto),
          );
        } else if (a.swing && a.swing < 0.35) a.swing = 0;
        if (a.swing === 0) a.assalto = null;
      }
      if (q.contatto) {
        const { ora: inizio, gesto, primo } = q.contatto;
        const u =
          BATTUTA.contatto + (primo ? 0 : Math.max(0, ora - inizio) / 1000 / durataAttacco(a, gesto));
        if (a.dead || u >= 1 || a.stun || a.frozen || a.baked) q.contatto = null;
        else {
          q.contatto.primo = false;
          a.assalto = gesto;
          a.swing = 1 - u;
        }
      }
      if (died) z.rig.fall(a, a.body.direction);
      if (a.dead) a.death += dt;
      a.playerDistance = hypot(p.x - a.x, p.z - a.z);
      ritmo(a, dt);
    }
    z.disegna(p);
    host.allies.draw(dt, time);
    return dt;
  }
}
