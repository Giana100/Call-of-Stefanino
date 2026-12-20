import { Vector3 } from 'three';
import { Ruota } from './Ruota.js';
import { EMOTE, PING, colori } from './Protocollo.js';
import { node } from './Pagella.js';
const $ = (id) => document.getElementById(id);
const { min, max, abs, round } = Math;
const clip = (v, b) => max(-b, min(b, v));
const pos = new Vector3();
export class Canale {
  constructor(host) {
    this.host = host;
    this.points = new Map();
    this.wheel = new Ruota(host);
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Tab') this.keyboardFocus = true;
      },
      true,
    );
    window.addEventListener(
      'pointerdown',
      () => {
        this.keyboardFocus = false;
      },
      true,
    );
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div id="radioChat" hidden>
        <small>Stanza privata</small><div id="privateLines"></div>
        <form id="lineForm"><input id="say" maxlength="190" placeholder="Scrivi alla squadra…" autocomplete="off" aria-label="Messaggio alla squadra"><button>Invia</button><button hidden id="chiudiChat" type="button" aria-label="Chiudi chat">×</button></form>
      </div>
      <div id="proposal" hidden><b></b><span></span><button id="nod">Y · Accetta</button><button id="shake">N · Rifiuta</button></div>`,
    );
    $('talkRoom').hidden = false;
    $('talkRoom').onclick = () => this.open();
    $('shake').onclick = () => this.answer(false);
    $('nod').onclick = () => this.answer(true);
    $('chiudiChat').onclick = () => this.releaseChat();
    $('lineForm').onsubmit = (e) => {
      e.preventDefault();
      this.submit();
    };
    window.addEventListener('blur', () => {
      this.cancel();
      host.voice?.release();
    });
    window.addEventListener(
      'wheel',
      (e) => {
        if (!this.wheel.openNow) return;
        e.preventDefault();
        e.stopPropagation();
        if ((this.scrollAt || 0) > performance.now()) return;
        this.scrollAt = performance.now() + 148;
        this.wheel.scroll(e.deltaY < 0 ? -1 : 1);
      },
      { capture: true, passive: false },
    );
  }
  get busy() {
    return this.writing || this.wheel.openNow;
  }
  get available() {
    const h = this.host;
    return (
      !h.voice?.opened &&
      !h.lobby.expanded &&
      !h.changing &&
      (h.page === 'lineup' || (h.playing && h.ui.mode === 'play'))
    );
  }
  clear() {
    this.cancel();
    this.expires = 0;
    $('radioChat').hidden = true;
    $('privateLines').replaceChildren();
    $('proposal').hidden = true;
    this.invitation = null;
    for (const p of this.points.values()) p.box.remove();
    this.points.clear();
  }
  cancel() {
    this.releaseChat();
    this.wheel.close();
    this.holding = false;
    clearTimeout(this.timer);
  }
  open() {
    this.writing = true;
    this.host.ui.resetInput();
    this.host.voice?.release();
    const el = $('radioChat');
    el.classList.add('writing');
    el.hidden = false;
    $('chiudiChat').hidden = !this.host.c.controlli?.compatto;
    $('say').focus({ preventScroll: true });
    $('privateLines').scrollTop = 100000;
  }
  releaseChat() {
    if (!this.writing) return;
    $('say').blur();
    $('say').value = '';
    this.writing = false;
    $('radioChat').classList.remove('writing');
    this.expires = performance.now() + 2500;
  }
  submit() {
    const s = $('say').value.trim();
    if (s) this.host.send('chat', { line: s });
    this.releaseChat();
  }
  line(d, old = false) {
    const wrap = $('privateLines'),
      item = node(wrap, 'div');
    node(item, 'b', d.name + ' ').style.color = colori[d.slot];
    node(item, 'span', d.line);
    if (wrap.children.length > 26) wrap.firstElementChild.remove();
    if (!old) {
      this.expires = performance.now() + 6500;
      $('radioChat').hidden = false;
      if (!this.writing) wrap.scrollTop = 100000;
    }
  }
  seat(m) {
    $('privateLines').replaceChildren();
    for (const row of m.history || []) this.line(row.d, true);
  }
  invite(m, tool) {
    $('nod').textContent = this.host.nomeTasto('accept') + ' · Accetta';
    $('shake').textContent = this.host.nomeTasto('decline') + ' · Rifiuta';
    this.invitation = { m, tool, until: performance.now() + (tool ? 12000 : 8200) };
    const n = $('proposal');
    n.hidden = false;
    n.querySelector('b').textContent = this.host.name(m.from ?? m.id);
    n.querySelector('span').textContent = tool ? 'offre ' + tool : 'ti invita  /  ' + EMOTE[m.index];
    this.host.c.foley.chord(0.83, [1, 1.27]);
  }
  answer(yes) {
    const q = this.invitation;
    if (!q) return;
    const m = q.m;
    if (q.tool) this.host.act(yes ? 'acceptItem' : 'reject', { to: m.from, serial: m.serial });
    else this.host.send(yes ? 'accept' : 'decline', { id: m.id, serial: m.serial });
    $('proposal').hidden = true;
    this.invitation = null;
  }
  mark(d) {
    const h = this.host,
      p = h.room?.players.find((q) => q.id === d.id);
    if (!p) return;
    this.points.get(d.id)?.box.remove();
    const box = node(document.body, 'div', undefined, 'pinWorld');
    box.style.setProperty('--member', colori[p.slot]);
    box.hidden = true;
    node(box, 'i', String(p.slot + 1));
    node(box, 'b', PING[d.kind]);
    const label = node(box, 'span');
    const location = new Vector3(d.x, d.y, d.z);
    this.points.set(d.id, {
      location,
      box,
      label,
      p,
      kind: d.kind,
      until: h.net.now() + (d.kind === 7 ? 9000 : 6100),
    });
    h.c.foley.chord([1, 3, 7].includes(d.kind) ? 0.63 : 0.91, [1, 1.33], 0.48);
  }
  frame() {
    const h = this.host,
      now = performance.now();
    if (!this.available && this.busy) this.cancel();
    const chat = $('radioChat');
    if (!this.writing && (now >= this.expires || !this.available)) chat.hidden = true;
    chat.classList.toggle('inside', h.playing);
    if (this.invitation && now >= this.invitation.until) {
      this.invitation = null;
      $('proposal').hidden = true;
    }
    for (const [id, o] of this.points) {
      const v = h.replica?.members.get(id)?.last;
      if (!h.playing || !v || h.net.now() >= o.until || (o.kind === 7 && v.life === 'dead')) {
        o.box.remove();
        this.points.delete(id);
        continue;
      }
      const cam = h.c.engine.cam;
      if (o.kind === 7 || o.kind === 8) o.location.set(v.x, v.y + v.eye + 0.28, v.z);
      pos.copy(o.location);
      pos.y += 0.35;
      const d = round(cam.position.distanceTo(pos));
      pos.project(cam);
      if (pos.z > 1) {
        pos.x = pos.x > 0 ? -1 : 1;
        pos.y = 0;
      }
      o.box.hidden = !this.available;
      o.box.style.left = 50 + clip(pos.x, 0.79) * 50 + '%';
      o.box.style.top = 50 - clip(pos.y, 0.72) * 50 + '%';
      const text = o.p.profile.name + ' · ' + d + ' m';
      if (o.label.textContent !== text) o.label.textContent = text;
    }
  }
  key(e) {
    if (this.writing) {
      if ((e.code === 'Enter' || e.code === 'Escape') && !e.isComposing) {
        e.preventDefault();
        if (e.code === 'Enter') this.submit();
        else this.releaseChat();
      }
      return true;
    }
    if (!this.available || e.metaKey || e.ctrlKey || e.altKey) return false;
    if (this.invitation && [this.host.ui.binds.accept, this.host.ui.binds.decline].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) this.answer(e.code === this.host.ui.binds.accept);
      return true;
    }
    if (this.host.playing && e.code === this.host.ui.binds.mark) {
      if (!e.repeat) this.segnala(true);
      e.preventDefault();
      return true;
    }
    if (this.wheel.key(e)) return true;
    if (
      e.code === this.host.ui.binds.chat &&
      !e.repeat &&
      !(this.host.page && e.target.tagName === 'BUTTON' && this.keyboardFocus)
    ) {
      e.preventDefault();
      this.open();
      return true;
    }
    return false;
  }
  up(e) {
    if (this.holding && e.code === this.host.ui.binds.mark) return this.segnala(false);
    if (
      e.code === this.host.ui.binds.emote &&
      this.wheel.mode === 'emote' &&
      this.wheel.index >= 0 &&
      performance.now() - this.wheel.since > 208
    ) {
      this.wheel.confirm();
      return true;
    }
    return false;
  }
  mouse(e, down) {
    if (this.writing) return e.target.id === 'game';
    if (this.wheel.openNow) {
      if (down && e.button === 0 && document.pointerLockElement) this.wheel.confirm();
      if (down && e.button === 2) this.wheel.close();
      if (!down && 'Mouse' + e.button === this.host.ui.binds.mark && this.wheel.mode === 'mark') {
        this.holding = false;
        this.wheel.confirm();
      }
      return true;
    }
    if (
      'Mouse' + e.button !== this.host.ui.binds.mark ||
      !this.host.playing ||
      this.host.ui.view === 'settings'
    )
      return false;
    if (!this.holding && (!this.available || e.target.id !== 'game')) return false;
    return this.segnala(down);
  }
  segnala(down) {
    if (!down && this.holding && this.wheel.mode === 'mark') {
      this.holding = false;
      this.wheel.confirm();
      return true;
    }
    if (down && this.available) {
      this.holding = true;
      this.timer = setTimeout(() => {
        if (this.holding && this.available) this.wheel.open('mark');
      }, 215);
    } else if (!down && this.holding) {
      this.holding = false;
      clearTimeout(this.timer);
      if (this.available) this.host.send('mark', { kind: 0 });
    }
    return true;
  }
}
