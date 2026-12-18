import { compagno } from '../suono/Presenze.js';
import { oggetto } from '../suono/Dispensa.js';
import { squadra } from '../moto/Meccanismi.js';
import { Contatti } from './Contatti.js';
import { Gesto, RegiaGesto, inCorso, fila, avvicina } from './Gesti.js';
import { ritratto, ombra, sagoma, luceSquadra, Miraggio } from './Ritratto.js';
import { Group, Ray, Vector3, MathUtils } from 'three';
import { Model } from '../sistemi/Scena.js';
import { Corpo } from '../moto/Corpo.js';
import { Locomozione } from '../moto/Locomozione.js';
import { creaScultura } from '../officina.js';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
import { GRIPS } from '../sistemi/AnimationController.js';
import { colori } from './Protocollo.js';
const { PI, cos, sin, hypot, abs, max, min } = Math;
const target = new Vector3(),
  pole = new Vector3(),
  point = new Vector3();
function clearKit(a) {
  const materiali = new Set();
  for (const kit of a.profili?.values() || [])
    kit.root.traverse((n) => {
      if (n.isMesh) {
        n.geometry.dispose();
        materiali.add(n.material);
      }
    });
  for (const m of materiali) m.dispose();
  a.profili?.clear();
  a.pivot.clear();
  a.model = null;
}
function pagnotta(parent) {
  const m = new Model();
  m.oval([0, 0.96, 0], [1.05, 1.61, 0.92], 0x974321, null, 18);
  m.oval([0, 1, 0.052], [1.025, 1.59, 0.92], 0xc9843c, null, 22);
  for (let i = -2; i <= 2; i++) {
    const h = i * 0.236,
      r = Math.sqrt(1 - (h * h) / 0.64);
    m.oval([0, 1 + h, r * 0.426 + 0.054], [0.61 * r, 0.092, 0.096], 0xfad59a, [0, 0, 0.385], 12);
  }
  m.oval([0, 1.42, 0.412], [0.48, 0.144, 0.13], 0x2d3338, null, 14);
  for (const s of [-1, 1]) m.oval([s * 0.11, 1.42, 0.466], [0.15, 0.088, 0.063], 0x83aabc, null, 10);
  return m.mesh(parent, undefined, true);
}
class Sopravvissuto {
  constructor(host, p) {
    this.host = host;
    this.id = p.id;
    this.profile = JSON.stringify(p.profile);
    this.body = new Corpo(p.profile, 0.075 + p.slot * 0.117).preparaLod();
    this.root = this.body.mesh;
    this.fill = luceSquadra(this.root.material);
    this.portrait = ritratto(host.c.engine, this.root);
    this.shadow = ombra();
    this.outline = sagoma(this.root, colori[p.slot]);
    this.cast = new Ray();
    this.nextSight = 0;
    this.mirage = new Miraggio(this.root);
    host.c.engine.scene.add(this.shadow, this.mirage);
    this.pivot = new Group();
    this.root.add(this.pivot);
    this.host.c.engine.scene.add(this.root);
    this.motion = new Locomozione();
    this.contacts = new Contatti();
    this.gesto = new Gesto(this.root);
    this.arrival = host.net.now();
    this.shot = null;
    this.kick = 0;
    this.tag = document.createElement('div');
    this.tag.className = 'ally';
    this.tag.style.setProperty('--ally', colori[p.slot]);
    document.body.append(this.tag);
    this.state = {
      sprint: 0,
      ads: 0,
      stamina: 1,
      pitch: 0,
      posture: 0,
      slide: 0,
      slideTime: 0,
      phase: 0,
      prone: 0,
      crouch: 0,
      layer: 0,
    };
  }
  dispose() {
    clearKit(this);
    this.shadow.removeFromParent();
    this.shadow.material.dispose();
    this.outline.material.dispose();
    this.body.dispose();
    if (this.bread) {
      this.bread.removeFromParent();
      this.bread.geometry.dispose();
    }
    this.gesto.dispose();
    this.mirage.dispose();
    this.tag.remove();
  }
  show(value) {
    this.root.visible = value;
    this.shadow.visible = false;
    this.outline.visible = false;
    if (this.bread) this.bread.visible = false;
    this.mirage.visible = false;
    this.tag.hidden = !value;
  }
  arms(p, s, dt, lod = 0) {
    const t = s.doing || 0,
      lancio = s.action === 'grenade',
      mischia = s.action === 'melee';
    const id = lancio && t < 0.773 ? s.rapido : s.weapon;
    const tool = EQUIPMENT[id];
    if (!tool) return;
    if (this.w !== id) {
      clearKit(this);
      this.w = id;
      this.profili ??= new Map();
    }
    // Stessa isteresi del corpo, comprese ottiche e risoluzione. Conserva
    // un solo set di livelli per compagno e l'ultimo articolo in mano.
    const livello = Math.min(2, lod);
    const prima = this.model;
    this.model = this.profili.get(livello);
    if (!this.model) {
      this.model = creaScultura(this.pivot, tool, ['squadra', 'medio', 'lontano'][livello]);
      this.profili.set(livello, this.model);
      this.model.root.scale.setScalar(0.001);
      this.model.root.rotation.y = PI;
      this.model.root.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });
    }
    if (prima && prima !== this.model) {
      prima.root.visible = false;
      this.model.dalColpo = prima.dalColpo;
      this.model.segni = prima.segni;
      this.model.identita = prima.identita;
      this.model.movimento.copy(prima.movimento);
    }
    this.model.root.visible = true;
    const fired = this.shot !== null && s.fire > this.shot;
    this.shot = s.fire;
    squadra(this.model, tool, dt, s, fired);
    if (fired && mischia) this.host.c.audio.presa?.('cloth', { position: s, intensity: 0.59, rate: 1.43 });
    if (fired && !mischia) {
      this.kick = 1;
      oggetto(this.host.c.audio, tool, 'usa', { x: s.x, y: s.y + 1.4, z: s.z }, s.fire);
      if (tool.key !== 'cinghiale')
        this.host.c.foley.play(tool.index, point.set(s.x, s.y + 1.4, s.z), 0.61);
    }
    this.kick = MathUtils.damp(this.kick, 0, 19, dt);
    const reload = sin(PI * max(0, s.reload)),
      hold = GRIPS[tool.key];
    const base = p.v[1],
      object = this.pivot;
    object.position.copy(p.v[0]).add(base);
    object.position.x -= 0.131 - 0.1 * reload;
    object.position.y += -0.074 + 0.082 * s.ads + 0.045 * reload - 0.072 * s.sprint;
    object.position.z += 0.38 - this.kick * 0.062 - 0.056 * reload;
    object.rotation.set(
      -s.pitch * 0.79 + 0.16 - 0.15 * s.ads + 0.35 * s.sprint - 0.59 * reload - 0.18 * this.kick,
      0.23 + reload * 0.36,
      0.36 * reload,
      'YXZ',
    );
    const spinta = mischia ? Math.max(0, 1 - Math.abs(t - 0.365) / (t < 0.365 ? 0.365 : 0.61)) : 0;
    const tiro = lancio ? Math.max(0, 1 - Math.abs(t - 0.436) / (t < 0.436 ? 0.201 : 0.538)) : 0;
    const carica = lancio ? Math.max(0, 1 - Math.abs(t - 0.239) / 0.201) : 0;
    const swap = s.cambio || 0;
    object.position.y += 0.21 * carica + 0.186 * tiro - 0.281 * swap + 0.112 * spinta;
    object.position.x += -0.1 * carica + 0.113 * tiro + 0.141 * spinta - 0.077 * swap;
    object.position.z += 0.177 * tiro - 0.235 * carica + 0.196 * spinta - 0.085 * swap;
    object.rotation.x += 0.62 * swap - 0.55 * carica + 0.302 * tiro;
    object.rotation.y += -0.451 * tiro + 0.86 * spinta + 0.36 * carica;
    object.rotation.z += -0.697 * spinta - 0.453 * carica - 0.343 * swap;
    // Nella mano fino al fotogramma di distacco. Da questo punto il
    // proiettile appartiene alla traiettoria condivisa.
    object.visible = !lancio || t < 0.436 || t > 0.806;
    // La fiammata nasce dalla volata del modello interpolato. Il tracciante
    // e il punto d'impatto restano quelli calcolati sul server.
    if (fired && !lancio && !mischia && !tool.melee && !tool.compact) {
      point.set(0, tool.key === 'caffe' ? -31 : -78, this.model.end);
      this.model.root.localToWorld(point);
      const fx = this.host.c.fx;
      fx.piece(point, tool.color, 0.2, 0.084, 0.071, 'glow', 0);
      fx.piece(point, 0xffedc2, 0.05, 0.052, 0.046, 'glow', 0);
    }
    for (let k = 0; k < 2; k++) {
      const a = hold[k];
      target
        .set(-a[0], a[1], -a[2])
        .multiplyScalar(0.001)
        .applyQuaternion(object.quaternion)
        .add(object.position)
        .sub(p.v[0]);
      target.z -= 0.052;
      if (k) {
        target.x += 0.02 + reload * 0.092;
        target.y -= reload * 0.165;
      }
      if (k && lancio && t < 0.806) target.set(0.21, 0.155 - 0.11 * tiro, 0.29 - 0.096 * carica);
      p.arto(k, false, target, pole.set(k ? 0.73 : -0.7, -0.27, 0.125));
    }
  }
  illusion(time, v, p, boss) {
    const angle = p.slot * 2.4 + time * 0.00075,
      r = 2.14 + 0.33 * cos(angle * 3);
    const x = boss.x + sin(angle) * r,
      z = boss.z + cos(angle) * r;
    const { c, net } = this.host;
    if (c.level.blocked(x, z)) return;
    const copia = this.mirage;
    const corpo = p.id === net.me ? c.operatore.body : this.body;
    copia.segui(corpo.mesh, this.body.livelli[2]);
    copia.position.set(x, boss.layer ? boss.y : c.level.alt(x, z), z);
    copia.rotation.y = PI - v.yaw;
    copia.visible = true;
  }
  tick(dt, time, v, p, lobby) {
    const s = this.state,
      c = this.host.c;
    if (lobby) {
      const { x, z, dx } = fila(this.host.room.players, p);
      const slide = 1 - MathUtils.smoothstep(time - this.arrival, 0, 890);
      const shift = slide * (dx > 0 ? 0.52 : -0.52);
      const tx = x + 0.8253 * shift - 0.56464 * slide * 1.3;
      const tz = z - 0.56464 * shift - 0.8253 * slide * 1.3;
      const blend = this.lastLobby ? 1 - Math.exp(-dt * 7) : 1;
      s.x = this.lastLobby ? s.x + (tx - s.x) * blend : tx;
      s.z = this.lastLobby ? s.z + (tz - s.z) * blend : tz;
      s.y = c.level.alt(s.x, s.z);
      s.vx = slide * 0.88;
      s.vz = slide * 1.34;
      s.phase += slide * dt * 10;
      s.yaw = PI - 0.6 + dx * 0.104 + 0.011 * sin(time * 0.00085 + p.slot * 1.71);
      s.pitch = 0.012 + 0.056 * sin(time * 0.001 + this.id * 1.76);
      Object.assign(s, {
        crouch: 0,
        prone: 0,
        climb: false,
        air: false,
        slide: 0,
        ads: 0,
        layer: 0,
        sprint: 0,
        life: 'up',
        help: 0,
        carry: 0,
        carriedBy: 0,
        action: '',
        posture: 0,
        weapon: null,
      });
    } else Object.assign(s, v);
    this.fill.value = lobby ? 0.91 : this.host.allies.regia.on ? 0.74 : 0.18;
    this.lastLobby = lobby;
    const e =
      lobby || (s.life === 'up' && !s.bread && !s.climb && !s.air && !s.help && !s.carry)
        ? inCorso(p, time)
        : null;
    if (e) avvicina(this.host, s, p, lobby, time, e);
    s.feet = s.y;
    if (!lobby) compagno(this, c, s, dt);
    s.climbing = s.climb;
    s.onGround = !s.air;
    if (!lobby && s.bread) {
      this.root.visible = false;
      const b = (this.bread ??= pagnotta(c.engine.scene));
      b.visible = true;
      b.position.set(s.x, s.feet + abs(sin(s.phase)) * 0.07, s.z);
      b.rotation.set(0.19 * s.pitch, PI - s.yaw, 0.17 * sin(s.phase), 'YXZ');
    }
    this.contacts.read(s, c.ladders, lobby);
    this.body.place(s.x, s.feet, s.z, this.contacts.yaw);
    if (lobby || (!s.air && !s.climb && !s.carriedBy)) {
      const g = this.shadow;
      g.visible = true;
      g.position.set(s.x, s.y + 0.039, s.z);
      g.rotation.set(-PI / 2, 0, s.yaw, 'YXZ');
      if (!s.layer) {
        const dx = c.level.alt(s.x + 0.27, s.z) - c.level.alt(s.x - 0.27, s.z);
        const dz = c.level.alt(s.x, s.z + 0.27) - c.level.alt(s.x, s.z - 0.27);
        g.rotation.set(-PI / 2 - Math.atan(dz / 0.54), Math.atan(-dx / 0.54), s.yaw, 'XYZ');
      }
    }
    const k = this.motion.tick(dt, s, { alt: s.layer ? () => s.y : c.level.alt });
    if (lobby) this.gesto.idle(k, time, s, p.slot);
    const rapida = s.action === 'grenade' || s.action === 'melee';
    const armed =
      !e &&
      !lobby &&
      s.life === 'up' &&
      !s.climb &&
      !s.help &&
      !s.carry &&
      (!s.action || rapida) &&
      !this.contacts.hold;
    if (!lobby && (s.help || s.carry || (s.action && !rapida && !s.climb))) {
      const t = s.help ? s.progress : s.doing;
      for (let i = 0; i < 2; i++) {
        const sign = i ? 1 : -1;
        const pulse = sin(t * PI * 8 + i * 0.31);
        target.set(
          sign * (s.carry ? 0.28 : 0.124),
          s.carry ? 0.36 : -0.2 + 0.046 * pulse,
          s.carry ? 0.11 : 0.47 + 0.02 * pulse,
        );
        k.arto(i, false, target, pole.set(sign * 0.55, -0.27, 0.162));
      }
    }
    if (!lobby) this.contacts.apply(k, s, this.motion.origin, dt);
    if (!lobby && s.carriedBy) {
      const mate = this.host.replica.members.get(s.carriedBy)?.last;
      if (mate)
        this.body.place(
          s.x + 0.09 * cos(mate.yaw),
          s.feet + 1.04,
          s.z + 0.09 * sin(mate.yaw),
          PI * 1.5 - mate.yaw,
        );
    }
    this.pivot.visible = armed;
    this.gesto.hide();
    const distanza = point.set(s.x, s.feet + 1.45, s.z).distanceTo(c.engine.cam.position);
    const lod = this.body.dettaglio(
      lobby ? 0 : distanza,
      c.engine.cam,
      c.engine.renderer.domElement.height,
    );
    if (armed) this.arms(k, s, dt, lod);
    else this.shot = lobby ? null : s.fire;
    this.outline.geometry = this.body.mesh.geometry;
    if (e) this.gesto.render(this.body, dt, time, this.id, k, e);
    else
      this.body.pose(k, dt, time / 1000, {
        simple: lod,
        emotion: s.downed ? 'dolore' : s.sprint > 0.5 ? 'sforzo' : s.ads > 0.6 ? 'attesa' : 'riposo',
        reach: armed ? 0.91 : 0,
        fingers: armed ? [0.9, 0.76] : null,
      });
    const cam = c.engine.cam;
    point.set(s.x, s.y + (lobby ? 2.06 : s.eye + 0.43), s.z);
    const dist = cam.position.distanceTo(point);
    if (!lobby && dist < 120 && this.host.hudTeam?.silhouette) {
      if (time >= this.nextSight) {
        this.nextSight = time + 140;
        this.cast.origin.copy(cam.position);
        this.cast.direction.set(s.x, s.feet + s.eye * 0.67, s.z).sub(cam.position);
        const span = this.cast.direction.length();
        this.cast.direction.normalize();
        this.behind = span > 1 && !!c.raycast(this.cast, span - 0.2);
      }
      this.outline.visible = !!this.behind;
    }
    point.project(cam);
    const tag = this.tag;
    if (!lobby && (this.id === this.host.net.me || this.host.allies.regia.on)) {
      tag.hidden = true;
      return;
    }
    tag.classList.toggle('formation', lobby);
    if (lobby && this.host.page !== 'lineup') {
      tag.hidden = true;
      return;
    }
    tag.hidden = point.z > 1 || point.z < -1 || abs(point.x) > 1 || abs(point.y) > 1;
    if (tag.hidden) return;
    const top = (p.id === this.host.room.leader ? '★ ' : '') + p.profile.name;
    if (lobby) {
      const dense = this.host.room.players.length > 4;
      tag.classList.toggle('dense', dense);
      tag.classList.toggle('isReady', p.ready);
      tag.classList.toggle('absent', !p.online);
      const line = p.online
        ? p.speaking
          ? '◖ In voce'
          : (p.ready ? 'Pronto' : 'Online') + ' · ' + (p.ping ?? '–') + ' ms'
        : 'Offline';
      const sub = p.profileLevel ? 'Lv ' + p.profileLevel : '';
      const key = top + line + sub;
      if (this.key !== key) {
        this.key = key;
        tag.replaceChildren();
        const name = document.createElement('strong'),
          meta = document.createElement('small'),
          badge = document.createElement('b');
        badge.textContent = sub;
        name.textContent = top;
        meta.textContent = line;
        tag.append(badge, name, meta);
      }
    } else {
      if (this.key !== 'live') {
        this.key = 'live';
        tag.replaceChildren();
        this.nameEl = document.createElement('strong');
        this.hereEl = document.createElement('small');
        this.hpEl = document.createElement('i');
        tag.append(this.nameEl, this.hereEl, this.hpEl);
      }
      const delta = s.feet - (this.host.replica.me?.y || 0);
      const line =
        (s.life === 'down'
          ? '✚ ' + Math.ceil(s.bleed) + ' s  ·  '
          : s.help
            ? 'Soccorso  ·  '
            : s.carry
              ? 'Trasporto  ·  '
              : '') +
        Math.round(dist) +
        ' m' +
        (abs(delta) > 2.3 ? (delta > 0 ? '  ▲' : '  ▼') : '');
      const name = (p.speaking ? '◖ ' : '') + top;
      if (this.nameEl.textContent !== name) this.nameEl.textContent = name;
      if (this.hereEl.textContent !== line) this.hereEl.textContent = line;
      this.hpEl.hidden = s.health === s.max && s.life === 'up';
      this.hpEl.style.setProperty(
        '--hp',
        Math.round(100 * (s.life === 'down' ? s.bleed / (s.limit || 30) : s.health / s.max)) + '%',
      );
      tag.classList.toggle('fainted', s.life === 'down');
      tag.hidden = dist > 154 || this.host.hudTeam?.opened || this.host.ui.mode !== 'play';
    }
    if (!lobby && !tag.hidden) {
      this.anchorX = (point.x + 1) * innerWidth * 0.5;
      this.anchorY = (1 - point.y) * innerHeight * 0.5;
      return;
    }
    tag.style.left = (point.x + 1) * 50 + '%';
    tag.style.top = (1 - point.y) * 50 + '%';
  }
}
export class Compagni {
  constructor(host) {
    this.host = host;
    this.list = new Map();
    this.regia = new RegiaGesto(host);
  }
  clear() {
    for (const a of this.list.values()) a.dispose();
    this.list.clear();
    this.regia.clear();
    this.regia.forget();
  }
  sync(room) {
    for (const [id, a] of this.list)
      if (!room.players.some((p) => p.id === id && JSON.stringify(p.profile) === a.profile)) {
        a.dispose();
        this.list.delete(id);
      }
    for (const p of room.players)
      if (!this.list.has(p.id)) this.list.set(p.id, new Sopravvissuto(this.host, p));
  }
  labels() {
    const area = this.host.hudTeam.reserved,
      sorted = [];
    for (const b of this.list.values()) {
      if (b.tag.hidden) continue;
      const width = min(132, 12 + b.nameEl.textContent.length * 8);
      let x = max(width / 2 + 6, min(innerWidth - width / 2 - 6, b.anchorX)),
        y = max(39, b.anchorY);
      if (area && x - width * 0.5 < area.right + 4 && y - 40 < area.bottom) y = area.bottom + 43;
      if (Math.abs(x - innerWidth / 2) < 98 && y - 41 < innerHeight * 0.06) y = innerHeight * 0.06 + 46;
      let ok = false;
      for (let i = 0; i <= 4; i++) {
        if (!sorted.some((t) => abs(t.x - x) < (t.width + width) / 2 + 6 && abs(t.y - y) < 39)) {
          ok = true;
          break;
        }
        y += 39;
      }
      if (
        !ok ||
        y > innerHeight - 20 ||
        y - b.anchorY > innerHeight * 0.28 ||
        (abs(x - innerWidth / 2) < 64 && abs(y - 17 - innerHeight / 2) < 30)
      ) {
        b.tag.hidden = true;
        continue;
      }
      sorted.push({ x, y, width });
      b.tag.style.left = x + 'px';
      b.tag.style.top = y + 'px';
    }
  }
  draw(dt, time, lobby = false) {
    const { room, net, replica } = this.host;
    for (const p of room.players) {
      const a = this.list.get(p.id);
      const v = replica?.members.get(p.id)?.sample(time);
      const visible =
        lobby ||
        !!(
          v &&
          (v.id !== net.me || this.regia.on) &&
          v.id !== this.host.aid.follow &&
          v.id !== replica.me?.carriedBy &&
          v.carriedBy !== net.me &&
          v.ready &&
          v.life !== 'dead' &&
          p.online
        );
      a.show(visible);
      if (visible) a.tick(dt, p.emote && !lobby ? net.now() : time, v, p, lobby);
      const spell = replica?.last?.spell;
      if (!lobby && v && spell?.kind === 'mirage' && spell.ids.includes(p.id)) {
        const boss = replica.horde.get(spell.serial)?.a;
        if (boss) a.illusion(time, v, p, boss);
      }
    }
    if (!lobby) this.labels();
  }
}
