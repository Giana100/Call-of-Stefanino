import { BOSSES } from '../incubo.js';
import { stream } from '../sistemi/bilanciamento.js';
import { ingresso } from '../notte/Incontro.js';
const { max, min, cos, sin, atan, PI } = Math;
const get = (id) => document.getElementById(id);
const ease = (t) => 1 - (1 - t) ** 3;
// Prima inquadratura del boss al Valeri. La posa è locale. Durata, battuta,
// aspetto e inizio dipendono dallo stesso stato per tutti, anche al rientro.
export class Presagio {
  constructor(host) {
    this.h = host;
    get('hud').insertAdjacentHTML(
      'beforeend',
      `
      <aside id="apparition" hidden>
       <article><small></small><strong></strong><q></q></article>
       <footer><span></span><b></b></footer>
      </aside>`,
    );
    this.ui = get('apparition');
  }
  clear() {
    this.ui.hidden = true;
    this.actor = null;
    this.live = false;
    get('hud').classList.remove('bossShot');
  }
  start(r, b, v) {
    const z = r.z;
    // Pool distinto dagli infetti della partita. Non occupa un ID o un posto di rete.
    const preview = Object.assign(Object.create(z), {
      actors: [],
      pool: [{}],
      physicalId: 0,
      serial: 0,
      rng: stream(this.h.room.seed ^ v.wave),
      player: null,
    });
    const spot = { x: 69.65, z: -134.72, layer: 0 };
    spot.y = z.level.alt(spot.x, spot.z);
    const a = (this.actor = preview.add({ x: 73, z: -128 }, v.wave, b, spot));
    a.apparition = true;
    a.birth = 1;
    a.aim = 0.7;
    a.playerDistance = 3;
    this.ui.style.setProperty('--tint', b.color);
    this.ui.querySelector('small').textContent =
      'ONDATA  ' + String(v.wave).padStart(2, '0') + '     /     ' + b.ability;
    this.ui.querySelector('strong').textContent = (
      BOSSES.find((q) => q.id === b.id)?.name || b.name
    ).replace(' · ', '\n');
    this.ui.querySelector('q').textContent = b.line;
    this.ui.hidden = false;
    get('hud').classList.add('bossShot');
    this.daDire = true;
  }
  draw(dt, r) {
    const v = r.last;
    if (v?.phase !== 'warning' || !v.boss) {
      if (this.actor) this.clear();
      return false;
    }
    const b = v.boss,
      h = this.h;
    if (!this.actor || this.actor.id !== b.id) this.start(r, b, v);
    const a = this.actor;
    const t = max(0, min(1, 1 - (v.timer - (r.sky.now - v.time)) / b.duration));
    const p = ease(t),
      elapsed = t * b.duration;
    const cam = h.c.engine.cam;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const angle = reduced ? 0.57 : 0.29 + 0.44 * p;
    const dist = reduced ? 3.1 : 4.6 - p * 1.54 - t * 0.34;
    const field = max(1, 1.13 / cam.aspect);
    const height = a.scale * (reduced ? 2.42 : 3.18 - p * 0.7 - t * 0.55) * field;
    const lift = a.scale * (0.86 + 0.26 * p);
    const point = a.y + a.scale * (1.01 + 0.208 * p);
    const x = a.x + sin(angle) * dist,
      z = a.z + cos(angle) * dist;
    const lateral = Math.min(0.51, cam.aspect * 0.25) * height;
    h.c.manager.camera(x, z, lift, 0, 0, (360 / PI) * atan(height / (2 * dist)));
    cam.position.y = a.y + lift;
    cam.lookAt(a.x + lateral * cos(angle), point, a.z - lateral * sin(angle));
    cam.updateMatrixWorld();
    const vista = (this.osservatore ??= { layer: 0, speed: 0 });
    vista.x = x;
    vista.z = z;
    vista.feet = a.y;
    if (this.daDire) {
      h.c.audio.listener(cam);
      h.c.sound.emit('warning', a);
      this.daDire = false;
    }
    a.yaw = angle + 0.18 * cos(1 + elapsed);
    a.walk = elapsed * 1.32;
    ingresso(a, elapsed, dt);
    r.z.rig.draw([a], null, a.age);
    h.c.operatore.body.mesh.visible = false;
    for (const q of h.allies.list.values()) q.show(false);
    const meter = this.ui.querySelector('b');
    meter.style.transform = 'scaleX(' + (1 - t) + ')';
    this.ui.style.setProperty('--reveal', min(1, t * 6));
    this.ui.querySelector('span').textContent =
      '[' + h.nomeTasto('vote') + ']  Salta il filmato     ' + h.room.votes + ' / ' + h.room.majority;
    this.live = true;
    return true;
  }
}
