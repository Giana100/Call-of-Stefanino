import { Ray, Vector3 } from 'three';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
const { abs, atan2, exp, cos, sin, hypot, max, min } = Math;
const angolo = (v) => atan2(sin(v), cos(v));
export function richiedeGesto(w, bag) {
  return !w || w.oneUse || w.throwable || w.rarity >= 5 || bag?.levels?.get(w.id) >= 5;
}
// La mira propone solo direzioni e pulsanti. Il server rivalida postura,
// cadenza, munizioni, collisioni e bersagli con le regole del fuoco manuale.
export class Mira {
  constructor() {
    this.ray = new Ray();
    this.point = new Vector3();
    this.reset();
  }
  reset() {
    this.pausa = 0;
    this.prossimo = 0;
    this.ultimo = 0;
    this.aggancio = null;
    this.attesa = 0;
    this.scala = 0;
    this.auto = false;
  }
  manuale(delta = 0.33) {
    this.pausa = delta;
    this.aggancio = null;
  }
  prova(c, a, w, auto, opt) {
    const s = c.player.s;
    if (!a || a.dead || a.sospeso || a.downUntil || a.echo || a.translucent || a.hp <= 0 || a.birth < 0.28)
      return;
    const x = a.x - s.x,
      z = a.z - s.z,
      d = hypot(x, z);
    if (d > min(56, w.range || 33) || d < 0.14) return;
    const h = a.y + (a.crawl ? 0.32 : 1.09) * a.scale;
    const y = h - s.feet - s.eye;
    const dist = hypot(d, y);
    if (dist > (w.range || 62) || Math.abs(s.layer - a.layer) > 1) return;
    const dx = angolo(atan2(x, -z) - s.yaw),
      dy = atan2(y, d) - s.pitch;
    const fov = (c.engine.cam.fov || 65) * 0.008726646;
    const cone = auto ? min(1.38, fov * max(1, c.engine.cam.aspect)) : 0.074 + 0.11 * opt.aiutoMira;
    if (abs(dx) > cone || abs(dy) > min(fov, cone)) return;
    return {
      a,
      x,
      y,
      z,
      dx,
      dy,
      dist,
      val: hypot(dx, dy) + dist * (auto ? 0.012 : 0.001) - (a === this.aggancio ? 0.06 : 0),
    };
  }
  cerca(c, w, auto, opt) {
    const s = c.player.s,
      q = [];
    for (const a of c.game.zombies.actors) {
      const v = this.prova(c, a, w, auto, opt);
      if (v) q.push(v);
    }
    q.sort((a, b) => a.val - b.val);
    this.ray.origin.set(s.x, s.feet + s.eye, s.z);
    for (const v of q.slice(0, 10)) {
      const ray = this.ray;
      ray.direction.set(v.x, v.y, v.z).normalize();
      if (c.raycast?.(ray, v.dist - 0.16)) continue;
      // Un compagno che entra nella linea di tiro ha sempre la precedenza.
      if (
        c.coop?.host.room.settings?.friendly &&
        c.coop.last?.players.some((p) => {
          if (p.id === s.member || p.life !== 'up') return false;
          this.point.set(p.x, p.y + 1.19, p.z);
          return (
            ray.origin.distanceToSquared(this.point) < v.dist * v.dist &&
            ray.distanceSqToPoint(this.point) < 0.49
          );
        })
      )
        continue;
      this.aggancio = v.a;
      return v;
    }
    this.aggancio = null;
  }
  tick(dt, c, keys, opt) {
    const { player, loadout: bag, run: r, coop: net } = c,
      s = player.s;
    this.prossimo -= dt;
    this.attesa -= dt;
    this.pausa -= dt;
    this.scala -= dt;
    const modo = Number(opt.combattimento);
    this.auto = false;
    if (
      !r ||
      r.hp <= 0 ||
      !bag ||
      s.climbing ||
      s.rapida ||
      s.action ||
      s.vault ||
      s.showtime > 0.01 ||
      (net && (net.me?.life !== 'up' || net.me.help || net.me.carry || net.host.radio?.writing))
    )
      return keys;
    const w = EQUIPMENT[s.weapon],
      gesto = richiedeGesto(w, bag);
    const premi = (k) => {
      player.press(k);
      net?.press(k);
    };
    if (!gesto && !s.ammo && s.reload < 0 && !s.swap && this.attesa <= 0 && !keys.reload) {
      const resta = bag.reserve[w.id] || r.timers.energy;
      if ((opt.ricaricaAuto || modo === 2) && resta) {
        premi('reload');
        this.attesa = 0.4;
      } else if (opt.cambioAuto && !resta) {
        const i = bag.items.findIndex(
          (id) => id !== w.id && !richiedeGesto(EQUIPMENT[id], bag) && (s.mag[id] || bag.reserve[id]),
        );
        if (i >= 0) {
          premi(i ? 'two' : 'one');
          this.attesa = 0.66;
          return keys;
        }
      }
    }
    if (
      opt.scavalcaAuto &&
      keys.forward &&
      s.onGround &&
      !s.posture &&
      !keys.jump &&
      this.scala <= 0 &&
      c.traversal
    ) {
      this.scala = 0.12;
      const e = c.traversal.vault(s, sin(s.yaw), -cos(s.yaw));
      if (e && e.fascia !== 'presa' && !e.entry) {
        premi('jump');
        this.scala = 0.75;
      }
    }
    const auto = modo === 2;
    if (
      !modo ||
      !r.night ||
      s.swap ||
      s.reload >= 0 ||
      !s.ammo ||
      s.inspect > 0.1 ||
      s.wall > 0.75 ||
      keys.interact ||
      (auto && (gesto || keys.aim || keys.fire || this.pausa > 0)) ||
      (!auto && (!opt.aiutoMira || (!keys.aim && !keys.fire)))
    )
      return keys;
    const v = this.cerca(c, w, auto, opt);
    if (!v) return keys;
    const att = auto ? 1 - exp(-dt * 15) : opt.aiutoMira * (1 - exp(-dt * 5.4));
    const step = dt * (auto ? 3.85 : 1.1);
    s.yaw += max(-step, min(step, v.dx * att));
    s.pitch = max(-1.47, min(1.43, s.pitch + max(-step, min(step, v.dy * att))));
    if (!auto || hypot(v.dx, v.dy) > min(0.29, 0.017 + 0.42 / v.dist)) return keys;
    this.auto = true;
    const key = { ...keys, sprint: false, fire: !w.carica || s.drawPower < 0.89 };
    if (!w.carica && this.prossimo <= 0 && ['tornio', 'foto', 'sondaggio', 'dado'].includes(w.key)) {
      premi('fire');
      this.prossimo = max(0.1, w.cycle / r.cadence);
    }
    return key;
  }
}
