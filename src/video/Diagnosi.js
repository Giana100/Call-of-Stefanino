import { NOMI } from './Profili.js';
import { TempoGPU, Misure, carico, stimaMemoria } from './Telemetria.js';
import { Viste, VISTE } from './Viste.js';

const milioni = 1048576;
const cifra = new Intl.NumberFormat('it-IT');
const n = (x) => cifra.format(x);
const ms = (x) => (x == null ? 'n.d.' : x.toFixed(1) + ' ms');
const mib = (bytes) => (bytes / milioni).toFixed(1) + ' MiB';
const voci = [
  ['budget', 'Frame  /  1% low'],
  ['cpu', 'CPU  /  GPU'],
  ['jank', 'Oltre 33  /  50 ms'],
  ['render', 'Draw call  /  triangoli'],
  ['mesh', 'Mesh in vista  /  escluse'],
  ['celle', 'Celle escluse  /  occultate'],
  ['lod', 'LOD attivi  ·  da 0 a 5'],
  ['gpu', 'Texture  /  memoria 3D ≈'],
  ['heap', 'Memoria JS'],
  ['horde', 'Infetti  /  IA ridotta'],
  ['cache', 'Cache  /  letti'],
  ['files', 'Precaricati  /  tardivi'],
  ['rete', 'Ping  /  tick server'],
];

export class Diagnosi {
  constructor(engine, manager, vm, avvio, opt) {
    Object.assign(this, { engine, manager, vm, avvio, opt });
    this.viste = new Viste(engine, manager.session);
    this.gpu = new TempoGPU(engine.renderer.getContext());
    this.dati = new Misure();
    const el = (this.el = document.createElement('aside'));
    el.id = 'stato13';
    el.setAttribute('aria-label', 'Diagnostica video e rete');
    el.hidden = true;
    el.innerHTML = `<div class="testata13"><b>F10</b>  Centrale di Luco <span data-id="mode"></span></div>
      <div class="fps13"><strong data-id="fps"></strong>FPS <span data-id="video"></span></div>
      <canvas width="536" height="68" aria-label="Durata degli ultimi fotogrammi"></canvas>
      <dl>${voci.map(([id, k]) => '<div><dt>' + k + '</dt><dd data-id="' + id + '"></dd></div>').join('')}</dl>
      <div class="nota13"><strong data-id="titolo"></strong><span data-id="legenda"></span><small>Pag ↑ ↓   Cambia vista   /   F10   Chiudi</small></div>`;
    this.campi = {};
    for (const o of el.querySelectorAll('[data-id]')) this.campi[o.dataset.id] = o;
    this.grafico = el.querySelector('canvas').getContext('2d');
    document.body.append(el);
  }
  set(id, v) {
    const node = this.campi[id];
    if (node.textContent !== v) node.textContent = v;
  }
  apri() {
    this.dati.reset();
    this.resetVista();
    this.aperto = true;
    this.el.hidden = false;
    document.body.classList.add('diagnosi13');
    this.frame = -1;
    this.paused = false;
    this.mode = null;
  }
  chiudi() {
    if (!this.aperto) return;
    this.gpu.stop();
    this.resetVista();
    this.aperto = false;
    this.el.hidden = true;
    document.body.classList.remove('diagnosi13');
    this.dati.reset();
  }
  resetVista() {
    if (this.viste.id) this.viste.cambia(0);
  }
  cambia(delta) {
    this.viste.cambia(this.viste.id + delta);
    this.dati.reset();
    this.gpu.stop();
  }
  inizia(mode) {
    if (!this.aperto) return;
    if (mode !== this.mode) {
      if (mode !== 'play' && mode !== 'pause') this.resetVista();
      this.mode = mode;
      this.dati.reset();
      this.gpu.stop();
    }
    this.frame = this.engine.video.frame;
    this.start = performance.now();
    this.gpu.inizia();
  }
  grafica() {
    const c = this.grafico;
    if (!c) return;
    const a = this.dati.frames,
      goal = 1000 / (this.opt.goal || 60),
      h = Math.max(50, goal * 2);
    c.clearRect(0, 0, 536, 68);
    c.fillStyle = '#62746b';
    c.fillRect(0, Math.floor(68 * (1 - goal / h)), 536, 1);
    for (let i = 0; i < 134 && i < a.length; i++) {
      const t = a[a.length - 1 - i];
      c.fillStyle = t > 50 ? '#ff7164' : t > goal * 1.1 ? '#f9bc53' : '#77dcc1';
      c.fillRect(532 - i * 4, 68, 3, -Math.max(2, Math.round((68 * t) / h)));
    }
  }
  fine(t, delta, online) {
    if (!this.aperto) return;
    this.gpu.fine();
    const { engine: e, manager, vm, opt, dati: d, viste: v } = this;
    if (this.frame === e.video.frame || document.hidden) {
      if (!this.paused) {
        this.paused = true;
        this.set('mode', 'In pausa');
        this.set('fps', '—');
        d.reset();
      }
      return;
    }
    this.paused = false;
    if (!d.misura(t, delta, performance.now() - this.start)) return;
    const { renderer: r, bins, scene } = e;
    const { info, domElement: canvas } = r;
    const c = carico(scene, r);
    const net = online?.playing ? online : null,
      last = net?.replica.last;
    d.rete(last);
    if (t - d.memoria >= 4200) {
      d.memoria = t;
      d.bytes = stimaMemoria(e, vm);
    }
    const a = this.avvio.stats,
      z = manager.game.zombies;
    const dormant = last?.reduced ?? (net ? null : z.ai.tiers[2] + z.ai.tiers[3] + z.ai.tiers[4]);
    const count = last?.active ?? (this.mode === 'menu' ? 0 : z.count);
    const preset = NOMI[opt.preset];
    const goal = opt.goal ? opt.goal + ' fps' : 'libero';
    const sh = e.ombre.stats;
    const levels = bins.stats.levels;
    this.set('mode', v.id ? 'Ispezione' : this.mode === 'menu' ? 'Menu' : net ? 'Cooperativa' : 'Locale');
    this.set('fps', d.sintesi.fps.toFixed(1));
    this.set(
      'video',
      preset +
        '  ·  ' +
        goal +
        '\n' +
        canvas.width +
        ' × ' +
        canvas.height +
        '  ·  ' +
        Math.round(e.ratio * 100) +
        '%',
    );
    this.set('budget', ms(d.sintesi.ms) + '  /  ' + d.sintesi.low.toFixed(1) + ' fps');
    this.set('cpu', ms(d.cpu) + '  /  ' + ms(this.gpu.ms));
    this.set('jank', n(d.jump) + '  /  ' + n(d.bad));
    this.set('render', n(info.render.calls) + '  /  ' + n(info.render.triangles));
    this.set('mesh', n(c.visibili) + '  /  ' + n(c.esclusi));
    this.set('celle', n(bins.stats.excluded) + '  /  ' + n(bins.stats.hidden));
    this.set(
      'lod',
      levels.filter(Boolean).length + '  ·  ' + levels.map((v, i) => (v ? i : '–')).join(' '),
    );
    this.set('gpu', n(info.memory.textures) + '  /  ' + mib(d.bytes));
    this.set('heap', performance.memory ? mib(performance.memory.usedJSHeapSize) : 'n.d.');
    this.set('horde', n(count) + '  /  ' + (count && dormant == null ? 'n.d.' : n(count ? dormant : 0)));
    this.set('cache', a.offline ? 'HTML autonomo' : mib(a.stored) + '  /  ' + mib(a.cache));
    this.set('files', a.verified + ' di ' + a.files + '  /  ' + a.late);
    this.set(
      'rete',
      net
        ? net.net.stats.ping + ' ms  /  ' + (d.rate == null ? '…' : d.rate.toFixed(1) + ' Hz')
        : '—  /  —',
    );
    this.set('titolo', '0' + v.id + '   /   ' + VISTE[v.id][0]);
    this.set(
      'legenda',
      v.id === 5
        ? 'Azzurro ' + sh.split.toFixed(1) + ' m  ·  ambra ' + sh.far + ' m'
        : this.mode === 'menu'
          ? 'Le viste tecniche si attivano in partita'
          : VISTE[v.id][1],
    );
    this.grafica();
  }
}
