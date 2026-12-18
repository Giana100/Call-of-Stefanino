import { Ray } from 'three';
import { colori } from './Protocollo.js';
import { valido } from './Segnale.js';
import { cattura, supportaOpus, Trasmettitore, Altoparlante } from './AudioRete.js';
import { node } from './Pagella.js';
const $ = (id) => document.getElementById(id);
const write = (el, s) => {
  if (el.textContent !== s) el.textContent = s;
};
const stop = (stream) => stream?.getTracks().forEach((t) => t.stop());
const { round, max, min } = Math;
export function volumeVicino(c, ray, me, other) {
  if (!me || !other) return 0;
  ray.origin.set(me.x, me.y + me.eye, me.z);
  ray.direction.set(other.x, other.y + other.eye, other.z).sub(ray.origin);
  const d = ray.direction.length();
  if (d >= 41) return 0;
  ray.direction.normalize();
  const wall = d > 0.65 && !!c.raycast(ray, d - 0.32);
  const floor = me.layer !== other.layer;
  return (
    (1 / (1 + (max(0, d - 2) / 8) ** 1.7)) * min(1, (41 - d) / 7) * (floor ? 0.2 : 1) * (wall ? 0.38 : 1)
  );
}
export class Voce {
  constructor(host) {
    this.host = host;
    this.ray = new Ray();
    this.channels = new Map();
    this.rows = new Map();
    this.serial = 0;
    this.next = 0;
    this.micSince = 0;
    this.speech = 0;
    this.generation = 0;
    this.rx = 0;
    this.tx = 0;
    this.failures = 0;
    this.listen = true;
    host.net.audio = (buf) => this.read(buf);
    document.body.insertAdjacentHTML(
      'beforeend',
      `
    <section id="voice" role="dialog" aria-modal="true" aria-label="Comunicazioni vocali" hidden>
     <div class="voiceCard">
      <header><div><small>COMUNICAZIONI  /  STANZA PRIVATA</small><strong>Canale vocale</strong></div>
        <button id="voiceClose">Chiudi</button></header>
      <div class="voiceControls">
       <button id="micEnable">Attiva microfono</button>
       <label>Trasmissione<select id="voiceMode"><option value="ptt">Tieni premuto K</option><option value="auto">Rilevamento voce</option></select></label>
       <label>Ascolto<select id="voiceRoute"><option value="team">Squadra</option><option value="near">Prossimità</option><option value="off">Disattivato</option></select></label>
      </div>
      <div class="voiceMeter"><i></i></div>
      <p id="voiceState" role="status"></p>
      <div id="voiceMix"></div>
      <footer>La voce passa dal server della stanza. Nessuna registrazione. In prossimità, pareti e dislivelli attenuano le voci.</footer>
     </div>
    </section>
    <div id="voiceLive" hidden><b></b></div>`,
    );
    $('voiceOptions').hidden = false;
    $('voiceOptions').onclick = $('voiceRoom').onclick = () => this.open();
    $('voiceClose').onclick = () => this.close();
    $('voice').onclick = (e) => {
      if (e.target === $('voice')) this.close();
    };
    $('micEnable').onclick = () => (this.stream || this.requesting ? this.stop() : this.enable());
    $('voiceRoute').onchange = (e) => {
      this.listen = e.target.value !== 'off';
      this.near = e.target.value === 'near';
      if (this.listen) this.unlock();
      this.subscribe();
      this.mix();
    };
    $('voiceMode').onchange = (e) => {
      this.auto = e.target.value === 'auto';
      this.release();
      this.describe();
    };
    window.addEventListener(
      'keyup',
      (e) => {
        if (e.code === (this.host.ui.binds?.talk || 'KeyK')) this.release();
      },
      true,
    );
    window.addEventListener('blur', () => this.release());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.release();
    });
    window.addEventListener('pagehide', () => this.clear());
    // Nessun accesso ai dispositivi per l'ascolto. Il browser sblocca la
    // riproduzione durante un gesto, anche dopo un rientro automatico.
    const resume = () => {
      if (host.room && this.listen && this.ctx?.state !== 'running') this.unlock();
    };
    window.addEventListener('pointerdown', resume, true);
    window.addEventListener('keydown', resume, true);
    this.encoder = new Trasmettitore((frame) => {
      if (!this.allowed() || !this.hot || this.host.net.socket?.bufferedAmount > 24576) return;
      if (host.net.send(frame)) {
        this.tx++;
        this.lastCodec = frame[1];
        this.speech = performance.now() + 240;
      }
    });
    this.describe();
  }
  get opened() {
    return !$('voice').hidden;
  }
  open() {
    $('voiceMode').options[0].textContent = 'Tieni premuto ' + this.tasto();
    this.unlock();
    this.release();
    $('voice').hidden = false;
    this.draw();
    this.describe();
    $('voiceClose').focus({ preventScroll: true });
  }
  close() {
    $('voice').hidden = true;
    this.release();
    if (this.host.hudTeam.opened) $('voiceOptions').focus({ preventScroll: true });
    else if (this.host.page === 'lineup') $('voiceRoom').focus({ preventScroll: true });
  }
  unlock() {
    try {
      if (!this.ctx) {
        const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
        const ctx = (this.ctx = new Context({ latencyHint: 'interactive' }));
        this.mixBus = ctx.createDynamicsCompressor();
        this.mixBus.threshold.value = -8;
        this.mixBus.ratio.value = 8;
        this.mixBus.connect(ctx.destination);
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      return this.ctx;
    } catch {
      return null;
    }
  }
  sync(r, seat) {
    if (seat) {
      this.subscribe();
      const id = this.host.net.me,
        code = r.code;
      supportaOpus().then((ok) => {
        if (this.host.room?.code === code && this.host.net.me === id && this.opus !== ok) {
          this.opus = ok;
          this.subscribe();
        }
      });
    }
    for (const [id, v] of this.channels) {
      const p = r.players.find((p) => p.id === id);
      if (!p?.online || !p.mic) {
        v.close();
        this.channels.delete(id);
      }
    }
    for (const [id, row] of this.rows)
      if (!r.players.some((p) => p.id === id)) {
        row.box.remove();
        this.rows.delete(id);
      }
    if (!['lobby', 'play', 'over'].includes(r.phase) && this.opened) this.close();
    this.draw();
    this.mix();
  }
  subscribe() {
    if (!this.host.room) return;
    this.host.send('listen', {
      value: this.listen,
      opus: !!this.opus,
      muted: [...this.rows.values()].filter((row) => row.muted).map((row) => row.id),
    });
  }
  draw() {
    const el = $('voiceMix'),
      h = this.host;
    for (const p of h.room?.players || []) {
      if (p.id === h.net.me) continue;
      let row = this.rows.get(p.id);
      if (!row) {
        const box = node(el, 'div'),
          name = node(box, 'strong'),
          tag = node(box, 'span'),
          vol = node(box, 'input'),
          button = node(box, 'button', 'Silenzia');
        row = { id: p.id, box, name, vol, tag, button, muted: false, value: 1 };
        this.rows.set(p.id, row);
        vol.type = 'range';
        vol.min = 0;
        vol.max = 150;
        vol.value = 100;
        vol.step = 5;
        vol.oninput = () => {
          row.value = +vol.value / 100;
          this.mix();
        };
        button.onclick = () => {
          row.muted = !row.muted;
          button.setAttribute('aria-pressed', String(row.muted));
          write(button, row.muted ? 'Riattiva' : 'Silenzia');
          this.subscribe();
          this.mix();
        };
      }
      row.box.style.setProperty('--member', colori[p.slot]);
      write(row.name, p.profile.name);
      row.vol.setAttribute('aria-label', 'Volume di ' + p.profile.name);
      write(row.tag, !p.online ? 'Assente' : p.mic ? 'Microfono acceso' : 'Microfono spento');
    }
  }
  describe(error = '') {
    this.error = error;
    write(
      $('micEnable'),
      this.stream ? 'Spegni microfono' : this.requesting ? 'Annulla richiesta' : 'Attiva microfono',
    );
    $('micEnable').classList.toggle('enabled', !!this.stream);
    write(
      $('voiceState'),
      error ||
        (this.stream
          ? this.auto
            ? 'Trasmissione automatica quando parli.'
            : 'Tieni premuto ' + this.tasto() + ' per parlare. Rilascia per interrompere.'
          : this.requesting
            ? 'In attesa del permesso del browser…'
            : 'Microfono spento. Attivalo per autorizzare il browser a usarlo.'),
    );
    $('voiceRoom').classList.toggle('hasMic', !!this.stream);
  }
  async enable() {
    if (!this.host.room || this.stream || this.requesting) return;
    const ctx = this.unlock(),
      device = navigator.mediaDevices;
    if (!ctx || !device?.getUserMedia)
      return this.describe('Microfono non disponibile. Usa HTTPS e verifica i permessi del browser.');
    const token = ++this.generation;
    this.requesting = true;
    this.describe();
    let stream;
    try {
      stream = await device.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, autoGainControl: true, noiseSuppression: true },
        video: false,
      });
      if (token !== this.generation) {
        stop(stream);
        return;
      }
      this.pending = stream;
      const off = await cattura(ctx, stream, (x) => {
        if (this.stream === stream) this.block(x);
      });
      if (token !== this.generation) {
        off();
        stop(stream);
        return;
      }
      this.release();
      this.pending = null;
      this.stream = stream;
      this.off = off;
      this.requesting = false;
      const track = stream.getAudioTracks()[0];
      if (!track || track.readyState === 'ended') {
        this.stop();
        this.describe('Il microfono è stato scollegato.');
        return;
      }
      track.onended = () => {
        if (this.stream === stream) this.stop();
      };
      this.host.send('mic', { value: true });
      this.describe();
    } catch (e) {
      stop(stream);
      if (token === this.generation) {
        this.stop();
        this.describe(
          e.name === 'NotAllowedError'
            ? 'Accesso negato. Puoi continuare con la chat di testo.'
            : 'Microfono non disponibile. Controlla il dispositivo e riprova.',
        );
      }
    }
  }
  stop() {
    this.generation++;
    stop(this.pending);
    this.pending = null;
    this.off?.();
    this.off = null;
    if (this.stream) {
      for (const t of this.stream.getTracks()) t.onended = null;
      stop(this.stream);
      this.host.send('mic', { value: false });
    }
    this.stream = null;
    this.requesting = false;
    this.speech = 0;
    this.peak = 0;
    this.release();
    this.encoder.close();
    this.describe();
    $('voiceLive').hidden = true;
  }
  clear() {
    this.stop();
    this.close();
    for (const ch of this.channels.values()) ch.close();
    this.channels.clear();
    this.rows.clear();
    $('voiceMix').replaceChildren();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.auto = false;
    $('voiceMode').value = 'ptt';
    this.opus = false;
  }
  tasto() {
    return this.host.nomeTasto('talk');
  }
  key(e) {
    if (!this.host.room) return false;
    if (this.opened && e.code === 'Escape') {
      this.close();
      e.preventDefault();
      return true;
    }
    if (
      e.code === (this.host.ui.binds?.talk || 'KeyK') &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      this.stream &&
      !this.auto &&
      !this.host.radio.writing
    ) {
      if (!e.repeat) this.held = true;
      e.preventDefault();
      return true;
    }
    return this.opened;
  }
  release() {
    this.held = false;
    this.hang = 0;
    this.hot = false;
  }
  allowed() {
    return (
      this.stream &&
      this.host.net.live &&
      !document.hidden &&
      (!this.auto ? this.held : document.hasFocus())
    );
  }
  block(x) {
    let v = 0;
    for (const s of x) v += s * s;
    this.peak = Math.sqrt(v / x.length);
    this.hot = false;
    if (!this.allowed()) return;
    const now = performance.now();
    if (this.auto) {
      if (this.peak > 0.014) this.hang = now + 320;
      if (now >= this.hang) return;
    }
    this.hot = true;
    const useOpus =
      this.opus &&
      this.host.room.players.every((p) => p.id === this.host.net.me || !p.online || !p.listen || p.opus);
    this.encoder.push(x, useOpus);
  }

  drop(id) {
    this.channels.get(id)?.close();
    this.channels.delete(id);
  }
  read(buf) {
    if (!this.listen || !this.ctx || this.ctx.state !== 'running' || !this.host.room) return;
    const data = new Uint8Array(buf);
    if (!valido(data) || (data[1] && !this.opus)) return;
    const id = new DataView(buf).getUint32(2, true),
      row = this.rows.get(id);
    if (!row || row.muted || !row.value) return;
    let ch = this.channels.get(id);
    const fallback = () => {
      this.drop(id);
      this.failures++;
      if (this.opus) {
        this.opus = false;
        this.subscribe();
      }
    };
    try {
      if (!ch) {
        ch = new Altoparlante(this.ctx, this.mixBus, fallback);
        this.channels.set(id, ch);
        this.mix();
      }
      ch.read(data);
      this.rx++;
    } catch {
      fallback();
    }
  }
  mix() {
    const h = this.host,
      r = h.replica;
    const me = r?.members.get(h.aid.follow)?.last || r?.me;
    for (const [id, ch] of this.channels) {
      const row = this.rows.get(id);
      if (!this.listen || !row || row.muted) {
        this.drop(id);
        continue;
      }
      const att = this.near && h.playing ? volumeVicino(h.c, this.ray, me, r?.members.get(id)?.last) : 1;
      ch.set(row.value * att);
    }
  }
  frame() {
    const now = performance.now();
    if (now < this.next || !this.host.room) return;
    this.next = now + 96;
    this.mix();
    const on = !!this.stream,
      live = $('voiceLive');
    live.hidden = !on || this.opened || this.host.changing;
    if (on) {
      const active = now < this.speech;
      live.classList.toggle('speaking', active);
      write(
        live.firstElementChild,
        active ? 'In trasmissione' : this.auto ? 'Voce automatica' : this.tasto() + '   /   Parla',
      );
    }
    if (this.opened)
      document.querySelector('.voiceMeter i').style.transform =
        'scaleX(' + min(1, (this.peak || 0) * 5) + ')';
    for (const p of this.host.room.players) {
      const ch = this.channels.get(p.id);
      p.speaking =
        p.id === this.host.net.me ? on && now < this.speech : !!ch && ch.gain > 0 && ch.until > now;
      const row = this.rows.get(p.id);
      if (row) row.box.classList.toggle('speaking', p.speaking);
    }
    this.host.c.audio.parlato?.(this.host.room.players.some((p) => p.speaking));
  }
}
