import { node } from './Pagella.js';
import { colori } from './Protocollo.js';
const round = Math.round,
  now = () => performance.now();
const K = (v) => (v / 1024).toFixed(1);
const show = (el, s) => {
  if (el.textContent !== String(s)) el.textContent = String(s);
};
const items = [
  'Server · Hz',
  'Browser · FPS',
  'Andata/ritorno',
  'Jitter',
  '↓ KiB/s',
  '↑ KiB/s',
  'Scatti/s',
  'Ultimo scatto',
  'Operatori',
  'Stanze in gioco',
  'Orda · attivi',
  'Entità',
  'Correzioni',
  'Scarto massimo',
  'Errori sync',
  'Coda input',
  'RAM server',
  'Heap client',
  'CPU processo',
  'Ritardi / ms persi',
  'Calcolo P95',
  'Pausa GC max',
  'UAV',
  'Meteo',
  'Voce ↓ / ↑',
  'Errore voce',
];
const actions = [
  ['+1 in partita', 'late'],
  ['Riempi a 8', 'bots', { count: 8 }],
  ['Trasferisci comando', 'leader'],
  ['7 minuti', 'time', { seconds: 420 }],
  ['Boss · 10 min', 'boss', { seconds: 593 }],
  ['Vota filmato', 'vote'],
  ['Meteo', 'weather'],
  ['Rifornimento', 'weather', { kind: 'night' }],
  ['A terra', 'down'],
  ['A terra tutti', 'all'],
  ['Protezione', 'safe'],
  ['Carte', 'xp'],
  ['Crediti', 'money'],
  ...[100, 150, 200].map((count) => [count + ' + boss', 'load', { count, seconds: 593 }]),
];
// Il costruttore è escluso dal bundle distribuito. Anche il server richiede
// la modalità di sviluppo, il loopback e i privilegi del caposquadra.
export class Controllo {
  constructor(h) {
    this.host = h;
    this.frames = 0;
    this.tick = now();
    this.samples = 0;
    const box = (this.box = node(document.body, 'section'));
    box.id = 'networkLab';
    box.hidden = true;
    box.innerHTML = `<div><div class="netTitle"><b>F9   /   Server di sviluppo</b><button id="closeLab">Chiudi</button></div>
      <div class="netReadout"></div><div class="netPeers"></div>
      <div class="netActions"><label>RTT simulato <select aria-label="RTT simulato" id="lagSelect"><option value="0">Nessuno</option><option value="100">100 ms</option><option value="200">200 ms</option><option value="400">400 ms</option></select></label><button id="lagDrop">Disconnetti 5 s</button><button id="lagLong">Disconnetti 30 s</button><button id="lagResume">Riconnetti</button></div><div class="netActions netCommands"></div><p>Controlli di stanza riservati al caposquadra. Il carico include boss, UAV, temporale e protezione. Per uscire dal carico seleziona un minuto di gioco.</p></div>`;
    this.values = items.map((title) => {
      const cell = node(box.querySelector('.netReadout'), 'div');
      node(cell, 'small', title);
      return node(cell, 'b', '–');
    });
    this.peers = box.querySelector('.netPeers');
    this.buttons = actions.map(([text, op, data]) => {
      const item = node(box.querySelector('.netCommands'), 'button', text);
      item.dataset.test = op;
      if (data?.count) item.dataset.n = data.count;
      item.onclick = () => {
        if (op === 'vote') h.send('vote');
        else if (op === 'late') h.send('dev', { op: 'bots', count: h.room.players.length + 1 });
        else h.send('dev', { op, ...data });
      };
      return item;
    });
    box.querySelector('#closeLab').onclick = () => this.hide(true);
    box.querySelector('#lagSelect').onchange = (e) => (h.net.delay = Number(e.target.value));
    box.querySelector('#lagDrop').onclick = () => this.interrupt(5000);
    box.querySelector('#lagLong').onclick = () => this.interrupt(30000);
    box.querySelector('#lagResume').onclick = () => {
      if (h.net.live) return;
      h.net.blockedUntil = 0;
      clearTimeout(h.net.retry);
      h.net.resume();
    };
  }
  get opened() {
    return !this.box.hidden;
  }
  interrupt(ms) {
    const net = this.host.net;
    if (!net.live) return;
    net.blockedUntil = now() + ms;
    net.socket.close(4001, 'lab');
  }
  hide(resume) {
    this.box.hidden = true;
    if (resume && this.host.ui.view === 'team' && this.host.playing) this.host.ui.play();
  }
  key(e) {
    const h = this.host;
    if (!h.room || !h.net.dev) return false;
    if (this.opened) {
      if (['Escape', 'F9'].includes(e.code)) {
        if (!e.repeat) this.hide(true);
        e.preventDefault();
      }
      return true;
    }
    if (
      e.code !== 'F9' ||
      h.radio.busy ||
      h.voice.opened ||
      h.lobby.expanded ||
      !((h.playing && h.ui.mode === 'play') || h.page === 'lineup')
    )
      return false;
    e.preventDefault();
    if (!e.repeat) {
      if (h.playing) h.ui.pause('team');
      this.box.hidden = false;
      this.draw();
    }
    return true;
  }
  draw() {
    const h = this.host,
      r = h.replica,
      m = h.metrics || {},
      s = h.net.stats,
      v = h.voice,
      z = r?.last;
    const mb = performance.memory?.usedJSHeapSize;
    const row = [
      m.hz,
      this.fps,
      s.ping + ' ms',
      round(s.jitter) + ' ms',
      K(s.rx),
      K(s.tx),
      this.rate,
      K(s.size) + ' KiB',
      h.room.players.filter((a) => a.online).length + ' / ' + h.room.settings.max,
      (m.running ?? 0) + ' / ' + (m.rooms ?? 0),
      (r?.horde.size ?? 0) + ' · ' + (z?.active ?? 0),
      m.entities ?? m.zombies,
      r?.corrections,
      round((r?.maxError || 0) * 100) + ' cm',
      s.errors + ' / ' + (m.errors || 0),
      r?.history.length,
      (m.memoryMB || 0) + ' MiB',
      mb ? round(mb / 1048576) + ' MiB' : 'n.d.',
      (m.cpu || 0) + ' %',
      (m.slips || 0) + ' / ' + (m.droppedMs || 0),
      (m.msP95 || 0) + ' ms',
      (m.gcMax || 0) + ' ms',
      z?.market?.radar ? 'attivo' : 'spento',
      r?.sky.state?.weather,
      v.rx + ' / ' + v.tx,
      v.failures,
    ];
    this.values.forEach((el, i) => show(el, row[i] ?? '–'));
    this.peers.replaceChildren();
    for (const p of h.room.players)
      node(
        this.peers,
        'span',
        p.profile.name + '  ' + (p.online ? (p.ping ?? '–') + ' ms' : 'assente'),
      ).style.color = colori[p.slot];
    const playing = h.playing;
    for (const item of this.buttons) {
      const op = item.dataset.test;
      item.disabled =
        !h.net.live ||
        (!h.leader && op !== 'vote') ||
        (!playing && !['bots', 'leader'].includes(op)) ||
        (['late', 'bots'].includes(op) && h.room.players.length >= h.room.settings.max);
    }
    this.box.querySelector('#lagResume').disabled = h.net.live;
  }
  frame() {
    const h = this.host,
      t = now();
    this.frames++;
    if (!h.room || !h.net.dev || !['play', 'lobby'].includes(h.room.phase)) {
      if (this.opened) this.hide(false);
      return;
    }
    if (t - this.tick >= 800) {
      const dt = (t - this.tick) / 1000;
      this.fps = (this.frames / dt).toFixed(1);
      this.rate = (this.samples / dt).toFixed(1);
      this.frames = this.samples = 0;
      this.tick = t;
      if (this.opened) this.draw();
    }
  }
}
