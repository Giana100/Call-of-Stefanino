import { EQUIPMENT } from './sistemi/Dispensa.js';
import { evacuato } from './sistemi/Calendario.js';
import { MODIFIERS, WORLD_EVENTS, FLIGHTS, stream } from './sistemi/bilanciamento.js';
import { Sessione } from './sistemi/Sessione.js';
import { Incubo, BOSSES } from './incubo.js';
import { DynamicAudioManager } from './suono.js';
import { EnvironmentDecayManager } from './atmosfera.js';
import { LootManager } from './arsenale.js';
const $ = (id) => document.getElementById(id);
const sat = (x) => Math.max(0, Math.min(x, 1)),
  rad = Math.PI / 180;
const set = (node, t) => {
  if (node.textContent !== t) node.textContent = t;
};
export function durata(seconds) {
  return Math.floor(seconds / 60) + '′ ' + String(Math.floor(seconds % 60)).padStart(2, '0') + '″';
}
export class GameModeManager {
  constructor(engine, level, audio, progress, profile, opt, display) {
    Object.assign(this, { engine, level, progress, profile, opt, display });
    this.env = new EnvironmentDecayManager(engine);
    this.sound = new DynamicAudioManager(audio);
    this.game = new Incubo(engine, level, (type, info) => this.event(type, info));
    this.loot = new LootManager(engine, level, progress);
    for (const { name, id } of BOSSES) $('force').add(new Option(name, id));
    for (const { name, id } of MODIFIERS) $('modifier').add(new Option(name, id));
    for (const { name, id } of [...WORLD_EVENTS, ...FLIGHTS.filter((a) => a.id !== 'heli')])
      if (evacuato(id)) $('incident').add(new Option(name, id));
    this.session = new Sessione(this, audio);
    this.clock = 0;
    this.mix = 0;
    this.clear();
  }
  survey(enabled, fx) {
    if (enabled) {
      const groups = [
        this.session.root,
        this.game.zombies.rig.root,
        this.loot.group,
        this.env.layer,
        fx.root,
      ];
      this.hidden = groups.map((n) => [n, n.visible]);
      this.env.update(0, { mode: 'day', quality: this.opt.quality, time: this.clock });
      for (const n of groups) n.visible = false;
    } else {
      this.env.update(0, {
        mode: this.night ? 'night' : 'day',
        wave: this.test?.stage || this.game.state.wave,
        night: this.night ? this.test?.hour : this.opt.evening ? 0.35 : 0,
        weather: this.test?.weather,
        quality: this.opt.quality,
        time: this.clock,
      });
      for (const [n, v] of this.hidden) n.visible = v;
    }
    this.engine.touchShadow();
  }
  clear() {
    this.session.clear();
    this.game.clear();
    this.sound.reset();
    this.env.reset();
    this.t = 0;
    this.hp = 100;
    this.kills = this.bosses = 0;
    this.cool = 0;
    this.toast = null;
    this.items = [];
    this.test = null;
    this.orePiccole = false;
    this.killer = '';
    this.night = false;
    this.loot.group.visible = false;
    this.loot.near = null;
    $('wounds').style.opacity = 0;
    for (const id of ['cue', 'survival', 'cut', 'boss']) $(id).hidden = true;
  }
  start(night, test) {
    this.game.clear();
    this.t = 0;
    this.night = night;
    this.test = test;
    this.session.start(night, test);
    $('survival').hidden = !night;
    $('cut').hidden = true;
    for (const id of ['home', 'toRange']) $(id).hidden = night;
    $('distMode').textContent = night ? 'Mostra sulla carta' : 'Viaggio rapido';
    $('mapHint').textContent = night
      ? 'Di notte ci si sposta a piedi. Trascina la mappa e usa la rotella per cambiare scala.'
      : 'Scegli una meta per raggiungerla. Trascina la mappa per esplorare i dintorni.';
    if (night) {
      if (test?.online) this.game.zombies.rig.profile(test.leader || this.profile);
      else this.game.start(test?.wave || 1, test?.boss, this.profile);
      if (this.orePiccole) this.game.spawn = Math.max(this.game.spawn, 15.7);
      if (test?.boss) this.game.summon(test.boss, this.session.player.s);
      if (EQUIPMENT[test?.kit]?.food) {
        const c = this.session;
        c.loadout.pickup(EQUIPMENT[test.kit], c.player, c.run);
        if (c.loadout.items.includes(test.kit)) c.player.equip(test.kit, true);
      }
      if (test?.stress) {
        const c = this.session;
        c.run.timer('grace', 60);
        this.game.stress(c.player.s, stream(test.seed));
        this.announce(
          'VERIFICA   /   60 s DI PROTEZIONE',
          'ONDATA 25',
          this.game.zombies.count + ' infetti già presenti',
        );
      }
    }
  }
  camera(x, z, y, yaw, pitch, fov) {
    const { cam, alt } = this.engine;
    cam.position.set(x, alt(x, z) + y, z);
    cam.rotation.set(pitch * rad, -yaw * rad, 0, 'YXZ');
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  scene(dt, mode, player, extra = {}) {
    const s = this.game.state;
    this.clock += dt;
    if (mode === 'day' || mode === 'night') extra = this.session.events.climate(extra);
    this.env.update(dt, {
      mode: mode === 'intro' ? 'night' : mode,
      wave: this.test?.stage || s.wave,
      time: this.clock,
      quality: +this.opt.quality,
      lampi: this.opt.lampi * (this.opt.riduci ? 0.24 : 1),
      ...extra,
    });
    const p = this.env.state;
    this.sound.update(dt, {
      mode,
      wave: s.wave,
      night: mode === 'menu' ? this.mix : p.night,
      weather: p.weather,
      lightning: this.env.weather.serial,
      phase: s.phase,
      active: s.active,
      ritmo: s.ritmo,
      team: this.session.mixTeam,
      player,
      cam: this.engine.cam,
      blackout: extra.blackout || 0,
      silence: this.session.combat.catastrophe > 0,
      director: mode === 'night',
      horrorMute: this.session.terrore.fuoriCampo,
      atmosferaMuta: this.session.terrore.silenzio,
    });
  }
  background(dt, hover, avatar) {
    this.mix += ((hover ? 1 : 0) - this.mix) * (1 - Math.exp(-dt * 2.9));
    const v = this.mix,
      c = Math.sin(this.clock * 0.19);
    $('menu').style.setProperty('--mix', v);
    avatar.night?.(v);
    this.camera(
      75 + c - 1.35 * v,
      -126 - 0.6 * c - 0.75 * v,
      2.01 + 0.13 * c - 0.48 * v,
      325 - 2.25 * c - 2 * v,
      3.2 - 2 * v,
      52 - 4 * v,
    );
    const w = Math.sin(this.clock * 0.5) * 1.4;
    this.game.preview(
      dt,
      this.profile,
      v > 0.29
        ? [
            { x: 68 + w, z: -135 - 0.68 * w, yaw: 0.24, scale: 1.12 },
            { x: 73 - w * 0.6, z: -137 + 0.4 * w, yaw: 1 },
            { x: 65 - w, z: -131 + 0.5 * w, yaw: 1.5 },
          ]
        : [],
    );
    this.scene(dt, 'menu', null, { night: v });
    this.engine.draw(dt, { lookX: 0, lookY: 0 });
  }
  intro(dt) {
    const t = (this.t += dt);
    let night = 0.19 + sat(t / 3.87) * 0.267 + sat((t - 4) / 8) * 0.032;
    if (t < 4)
      this.camera(120 - t, 174 - t * 2, 36 - t * 0.37, 303.5 + t * 0.24, -4 - t * 0.55, 44 - t * 1.1);
    else if (t < 7) {
      const f = t - 4;
      this.camera(-136.1 + f * 0.48, 152.33 - f * 0.64, 1.7, 33 + f * 0.91, 3, 56 - f * 1.5);
    } else if (t < 9.5) {
      const f = t - 7;
      this.camera(-129 + 0.5 * f, 144 - 0.61 * f, 1.22, 53 + f, 1.3, 42 - f);
    } else {
      const f = t - 9.5;
      this.camera(75, -126 - 0.25 * f, 1.59, 324 + f, 2.2, 49 - f);
      this.game.preview(dt, this.profile, [
        { x: 66.5 + f * 1.48, z: -132.6 - f * 1.02, yaw: 2.17, scale: 1.05 },
      ]);
      night += f * 0.02;
    }
    const blackout = sat((t - 13.7) * 9);
    this.scene(dt, 'intro', null, { night, wave: 1, flicker: t > 12 ? 1 : 0, blackout });
    if (t < 4 && this.engine.scene.fog) this.engine.scene.fog.density *= 0.51;
    this.engine.draw(dt, { lookX: 0, lookY: 0 });
    $('fade').style.opacity = Math.max(1 - sat(t * 1.6), blackout);
    return t >= 14.6;
  }
  announce(label, title, detail, life = 3, danger = false) {
    const node = $('cue');
    node.hidden = false;
    node.classList.toggle('danger', danger);
    node.querySelector('small').textContent = label;
    node.querySelector('strong').textContent = title;
    node.querySelector('span').textContent = detail;
    this.toast = { life, danger, total: life };
  }
  event(type, data) {
    if (!this.session.coop) this.session.emit(type, data);
    if (type !== 'damage' || data.taken) this.sound.emit(type, data);
    switch (type) {
      case 'wave':
        if (this.orePiccole && data.wave === 1) {
          this.announce(
            'LUCO DI MUGELLO   /   03:00',
            'IL VALERI',
            'Quattro cantucci e una pagnotta.',
            3.2,
          );
          break;
        }
        this.announce(
          this.test && !this.test.online ? 'VERIFICA  /  F9' : 'LUCO DI MUGELLO',
          'ONDATA ' + data.wave,
          data.wave === 1 ? 'Qualcosa non torna a Luco.' : data.total + ' presenze nel paese',
        );
        break;
      case 'warning':
        this.announce(
          'SEGNALE INTERROTTO',
          data.name,
          '«' + data.line + '»',
          this.game.config.warningSeconds,
          true,
        );
        break;
      case 'boss':
        this.display(data.ability, 2);
        break;
      case 'ability':
        this.display(data.name + '   /   ' + data.ability, 1.5);
        break;
      case 'kill':
        if (data.boss) {
          this.bosses++;
          this.display(data.name + '   /   sconfitto', 2.3);
        } else this.kills++;
        break;
      case 'rest':
        this.announce(
          'TREGUA   /   ' + data.duration + ' s',
          'ONDATA SUPERATA',
          'Salute ripristinata   ·   +' + data.money + ' Stefanini',
          2.2,
        );
    }
  }
  step(dt, p) {
    this.t += dt;
    const c = this.session,
      r = c.run;
    const world = c.coop ? c.coop.visual(dt, p) : c.before(dt, p);
    if (!this.night && !p.layer && !p.climbing) this.loot.update(dt, p);
    else {
      this.loot.group.visible = false;
      this.loot.near = null;
    }
    if (!this.night) {
      this.scene(dt, 'day', p, { night: this.opt.evening ? 0.35 : 0 });
      c.after(dt, p);
      return;
    }
    this.cool -= dt;
    if (!c.coop && r.hp > 0) this.game.update(this.game.state.phase === 'rest' ? dt : world, p);
    this.hp = r.hp;
    this.killer = r.killer || '';
    const s = this.game.state,
      warning = s.phase === 'warning';
    c.terrore.tick(dt, p);
    this.scene(dt, 'night', p, {
      night: this.test?.hour,
      onda: s.wave,
      riparo: c.notte.interno(p),
      sotto: p.layer < 0,
      mira: p.ads * Math.min(1, Math.max(0, (61 - this.engine.cam.fov) / 32)),
      orePiccole: !!(this.orePiccole && !this.test && !c.coop),
      weather: this.test?.weather,
      presagio: c.incontro.tick(dt, p, s),
      flicker: warning && !this.opt.riduci ? (this.opt.lampi ?? 1) : 0,
    });
    c.after(dt, p);
    $('bodyhp').firstElementChild.style.transform = 'scaleX(' + this.hp / r.maxHp + ')';
    $('bodyhp').firstElementChild.style.background = this.hp > r.maxHp * 0.35 ? '#c3d597' : '#ed6043';
    set($('count'), 'ONDATA ' + String(s.wave).padStart(2, '0'));
    set(
      $('infected'),
      s.phase === 'rest'
        ? 'TREGUA    ' + Math.ceil(s.timer) + ' s'
        : s.remaining + ' INFETTI   /   ' + Math.ceil(this.hp) + ' PV',
    );
    if (this.toast) {
      const a = this.toast;
      a.life -= dt;
      const elapsed = a.total - a.life;
      $('cue').style.opacity = sat(Math.min(a.life * 3, elapsed * 4));
      $('cue').querySelector('strong').style.opacity = a.danger ? sat((elapsed - 1.35) * 1.84) : 1;
      if (a.life <= 0) {
        this.toast = null;
        $('cue').hidden = true;
      }
    }
    const b = s.boss;
    $('boss').hidden = !b || warning;
    if (b && !warning) {
      set($('boss').firstElementChild, b.name);
      $('boss').style.setProperty('--boss', b.color);
      $('boss').lastElementChild.style.transform = 'scaleX(' + Math.max(0, b.hp / b.maxHp) + ')';
    }
  }
  finish() {
    const wave = this.game.state.wave,
      points = Math.floor(
        (wave - 1) * 500 + this.t * 2 + this.kills * 100 + this.bosses * 1000 + this.items.length * 300,
      );
    const r = this.session.run;
    r.end();
    const record = this.test ? this.progress.data.record : this.progress.record(points);
    const root = $('results');
    root.replaceChildren();
    for (const [k, v] of [
      ['Ultima ondata', wave],
      ['Tempo', durata(this.t)],
      ['Eliminati', this.kills],
      ['Boss sconfitti', this.bosses],
      ['Eliminato da', this.killer],
      ['Livello / serie', r.level + ' / ' + r.bestCombo],
      ['Punteggio', points],
      ['Record', record],
    ]) {
      const row = document.createElement('div'),
        small = document.createElement('small'),
        b = document.createElement('b');
      small.textContent = k;
      b.textContent = v;
      row.append(small, b);
      root.append(row);
    }
    set(
      $('lootList'),
      this.test
        ? 'Prova F9 · Record invariato'
        : r.economy.earned + ' Stefanini guadagnati   ·   ' + this.items.length + ' ritrovamenti',
    );
    this.sound.reset();
  }
}
