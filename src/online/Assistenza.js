import { mask } from './Protocollo.js';
const $ = (id) => document.getElementById(id);
const { max, min, ceil } = Math;
const label = (k) => k.replace(/^Key/, '').replace(/^Digit/, '');
const text = (n, s) => {
  if (n.textContent !== s) n.textContent = s;
};
const crawl = ['forward', 'back', 'left', 'right', 'asseX', 'asseY'];
export class Assistenza {
  constructor(host) {
    this.host = host;
    $('hud').insertAdjacentHTML(
      'beforeend',
      '<aside id="aid" hidden><i>+</i><div><strong></strong><span></span><div><b></b></div></div></aside>',
    );
    this.el = $('aid');
    this.title = this.el.querySelector('strong');
    this.copy = this.el.querySelector('span');
    this.bar = this.el.querySelector('b');
    this.clear();
  }
  clear() {
    this.el.hidden = true;
    this.follow = 0;
    this.gone = false;
    this.state = '';
    this.beat = 0;
    delete $('hud').dataset.aid;
    delete $('hud').dataset.life;
    const o = this.host.c.operatore;
    if (o?.body) o.body.mesh.visible = true;
  }
  watch(step = 0) {
    const { replica, net } = this.host;
    const live = Array.from(replica.members.values(), (q) => q.last).filter(
      (v) => v.ready && v.id !== net.me && v.life === 'up',
    );
    const i = live.findIndex((q) => q.id === this.follow);
    const who = live[(max(0, i) + step + live.length) % live.length]?.id || 0;
    if (who !== this.follow) {
      this.follow = who;
      if (who) this.host.act('observe', { to: who });
    }
  }
  key(e) {
    if (this.state === 'dead' && ['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      if (!e.repeat) this.watch(e.code === 'ArrowLeft' ? -1 : 1);
      e.preventDefault();
      return true;
    }
    return false;
  }
  allow(k) {
    const { replica: r } = this.host,
      v = r.me;
    return (
      !v ||
      !mask[k] ||
      k === 'interact' ||
      (k === 'discard' && v.life === 'up') ||
      crawl.includes(k) ||
      (v.life === 'up' && !v.carry && !v.help)
    );
  }
  filter(keys) {
    const v = this.host.replica.me;
    if (!v || (v.life === 'up' && !v.carry && !v.help)) return keys;
    if (v.life === 'dead' || v.carriedBy) return {};
    const safe = { interact: keys.interact };
    for (const k of crawl) safe[k] = keys[k];
    return safe;
  }
  event(k, d) {
    const { net, c } = this.host;
    if (
      k === 'help' ||
      k === 'revived' ||
      k === 'respawn' ||
      k === 'extraLife' ||
      k === 'carry' ||
      k === 'down'
    ) {
      if (d.id !== net.me && d.to !== net.me) return;
      if (k === 'down') c.foley.chord(0.46, [1, 0.83, 0.61]);
      else c.foley.chord(k === 'help' ? 0.58 : 0.84, k === 'revived' ? [1, 1.33, 1.6, 2] : [1, 1.32]);
    }
  }
  reconcile(v) {
    const { c, ui, replica } = this.host;
    if (this.state !== v.life) {
      if (v.life !== 'up') {
        c.player.cancel();
        if (['shop', 'journal', 'cards', 'banco'].includes(ui.view)) c.gui.leave();
      } else if (this.state) c.player.s.posture = v.posture;
      this.state = v.life;
      $('hud').dataset.life = v.life;
      if (this.state !== 'dead') this.follow = 0;
      else this.watch();
    }
    if (v.carriedBy || v.life === 'dead') {
      replica.fx = replica.fz = 0;
      replica.history.length = 0;
      const s = c.player.s;
      s.x = v.x;
      s.feet = v.y;
      s.z = v.z;
      s.layer = v.layer;
      if (v.life === 'dead') this.watch();
    }
    if (v.help || this.wasHelping || v.carry) c.player.s.posture = v.posture;
    if (!v.help && this.wasHelping) c.player.s.action = null;
    this.wasHelping = !!v.help;
  }
  view(dt, s) {
    const { c, net, replica: r } = this.host,
      v = r.me;
    const dead = v?.life === 'dead',
      aboard = v?.carriedBy;
    c.operatore.body.mesh.visible = !dead && !aboard;
    if (!dead && !aboard) return;
    const q = r.members.get(dead ? this.follow : aboard)?.sample(net.now() - 101);
    if (!q) return;
    const cam = c.engine.cam;
    cam.position.set(q.x, q.y + (dead ? q.eye : 1.49), q.z);
    if (dead) cam.rotation.set(q.pitch, -q.yaw, 0, 'YXZ');
    cam.updateMatrixWorld();
  }
  hud(dt) {
    const { replica: r, ui, c } = this.host,
      v = r.me;
    if (!v) return;
    const down = v.life === 'down',
      dead = v.life === 'dead',
      active = dead || down || v.help || v.carry || r.you.hint;
    const mode = dead
      ? 'spectator'
      : down
        ? 'down'
        : v.help
          ? 'help'
          : v.carry
            ? 'carry'
            : r.you.hint
              ? 'hint'
              : '';
    this.el.hidden = !active || !!ui.view;
    if ($('hud').dataset.aid !== mode) $('hud').dataset.aid = mode;
    if (this.el.hidden) return;
    const name = (id) => this.host.name(id),
      f = '[' + label(ui.binds.interact) + ']',
      g = '[' + label(ui.binds.discard) + ']';
    let line = '',
      title = '',
      ratio = 0;
    if (dead) {
      title = this.follow ? 'In osservazione  /  ' + name(this.follow) : 'In attesa della squadra';
      line = '←  →   Cambia visuale   ·   Rientro tra ' + Math.max(0, ceil(v.ritorno - r.last.time)) + ' s';
    } else if (down) {
      title = 'A terra    /    ' + ceil(v.bleed) + ' s';
      const helper = r.members.get(v.helper)?.last;
      line = helper
        ? name(v.helper) + ' ti sta rianimando'
        : v.carriedBy
          ? 'In spalla a ' + name(v.carriedBy)
          : f + ' Chiama aiuto   ·   Puoi strisciare';
      ratio = helper?.progress || v.bleed / (v.limit || 30);
    } else if (v.carry) {
      title = 'In spalla  /  ' + name(v.carry);
      line = g + ' Posa il compagno e tieni premuto ' + f + ' per rianimare';
      ratio = (r.members.get(v.carry)?.last?.bleed || 0) / 30;
    } else {
      title = v.help ? 'Soccorso  /  ' + name(v.help) : name(r.you.hint) + ' a terra';
      line = v.help
        ? 'Continua a tenere premuto ' + f + '    ·    ' + Math.round(v.progress * 100) + ' %'
        : f + ' Tieni per rianimare     ' + g + ' Trasporta';
      ratio = v.progress;
    }
    if ((v.help || down) && (this.beat -= dt) <= 0) {
      this.beat = v.help ? 0.71 : max(0.48, min(1.18, v.bleed * 0.087));
      c.foley.play('switch', null, 0.39, v.help ? 1.16 : 0.54);
    }
    if (c.controlli?.touch) {
      if (dead) line = 'Rientro tra ' + Math.max(0, ceil(v.ritorno - r.last.time)) + ' s';
      else if (down && !v.helper && !v.carriedBy) line = 'Chiama aiuto o striscia al riparo';
      else if (v.carry) line = 'Posa il compagno per rianimarlo';
      else if (v.help) line = 'Continua a premere　·　' + Math.round(v.progress * 100) + ' %';
      else if (r.you.hint && !down) line = 'Tieni premuto per rianimare';
    }
    text(this.title, title);
    text(this.copy, line);
    this.bar.parentElement.hidden = !ratio;
    this.bar.style.transform = 'scaleX(' + min(1, ratio) + ')';
  }
}
