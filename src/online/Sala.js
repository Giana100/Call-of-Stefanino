import { colori, difficolta, eventi, status, POSTI } from './Protocollo.js';
import { node } from './Pagella.js';
const $ = (id) => document.getElementById(id);
const { min, max, sin, cos, PI, ceil, atan, hypot } = Math;
const put = (id, value) => {
  if ($(id).textContent !== value) $(id).textContent = value;
};
const icon = (path) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
const copy = icon('M8 8H20V21H8ZM15 5V3H4V16H5');
const chain = icon('M9 15L15 9M11 5L13 3A5.6 5.6 0 0 1 21 11L17 15M13 19L11 21A5.6 5.6 0 0 1 3 13L7 9');
const people = icon(
  'M8 4A3 3 0 1 0 8.01 4M16 5A2.4 2.4 0 1 0 16.01 5M2 20V17Q2 13 8 13T14 17V20ZM17 14Q22 14 22 18V20H17',
);
const sliders = icon('M3 5H21M3 12H21M3 19H21M7 3V7M16 10V14M9 17V21');
const share = icon(
  'M5 10A2 2 0 1 0 5.01 10M18 3A2 2 0 1 0 18.01 3M18 17A2 2 0 1 0 18.01 17M7 11L16 6M7 13L16 18',
);
const signal = icon('M3 20V17M9 20V13M15 20V8M21 20V4');
const exit = icon('M10 4H3V20H10M8 12H21M16 7L21 12L16 17');
export const atrio = `
  <div class="callHeader">
    <div class="roomIdentity"><small>Stanza privata</small><strong id="codeRoom"></strong></div>
    <div class="callInvite">
      <button id="copyCode" aria-label="Copia codice" title="Copia codice">${copy}<span>Copia codice</span></button><button id="copyLink" title="Copia link" aria-label="Copia link">${chain}<span>Copia link</span></button><button id="shareRoom" title="Condividi" aria-label="Condividi">${share}<span>Condividi</span></button>
    </div>
    <div class="callState"><strong id="presence"></strong><small id="capacity"></small></div>
    <div class="callQuality">${signal}<small id="pingLobby"></small></div>
  </div>
  <div class="callBase">
    <div class="callOverview">
       <div><span>COOPERATIVA</span><i>/</i><b id="roomDiff"></b></div>
       <div id="occupied"></div><span id="readyCount"></span>
    </div>
    <nav>
      <button data-leave title="Esci dalla stanza" aria-label="Esci dalla stanza">${exit}<span>Esci</span></button>
      <button id="styleRoom">${people}Operatore</button>
      <button id="rulesRoom">${sliders}Regole</button>
      <button id="gesturesRoom" hidden><kbd>J</kbd> Gesti</button>
      <button id="talkRoom" hidden>Chat</button>
      <button id="voiceRoom" aria-label="Canale vocale">Voce</button>
      <button id="readyRoom" class="yes">Pronto</button>
      <button id="startRoom" class="yes">Avvia partita</button>
    </nav>
  </div>`;
const settings = [
  ['difficulty', 'Difficoltà', difficolta],
  ['max', 'Posti totali', Array.from({ length: POSTI }, (_, i) => i + 1)],
  ['dynamic', 'Difficoltà dinamica'],
  ['friendly', 'Fuoco amico'],
  ['frequency', 'Eventi casuali', eventi],
  ['penalty', 'Penalità al rientro', [0, 10, 20, 30, 50, 75, 100]],
  ['respawn', 'Rientro dopo la morte · secondi', [15, 30, 45, 60, 90, 120]],
  ['allies', 'Boscaioli in squadra', [0, 1, 2, 3, 4, 5, 6, 7, 8]],
  ['late', 'Ingresso in partita'],
  ['locked', 'Blocca nuovi ingressi'],
];
export class Sala {
  constructor(host) {
    this.host = host;
    $('gesturesRoom').querySelector('kbd').textContent = host.nomeTasto('emote');
    this.slots = [];
    this.options = new Map();
    for (let i = 0; i < POSTI; i++) {
      const b = node($('occupied'), 'b', '0' + (i + 1));
      b.style.setProperty('--member', colori[i]);
      this.slots.push(b);
    }
    document.body.insertAdjacentHTML(
      'beforeend',
      `<aside id="roomSettings" hidden>
    <div><header><div><small>STANZA PRIVATA</small><h3>Regole e squadra</h3></div><button data-close aria-label="Chiudi regole">×</button></header>
    <div class="ruleBody"><div id="roomOptions"></div><p id="roomOwner"></p><div id="roomList"></div></div>
    <button data-close id="roomDone">Chiudi</button></div>
   </aside>`,
    );
    for (const [key, name, list] of settings) {
      const label = node($('roomOptions'), 'label');
      node(label, 'span', name);
      const input = node(label, list ? 'select' : 'input');
      input.id = 'rule-' + key;
      if (list) {
        list.forEach((item, i) => {
          const o = node(input, 'option', item + (key === 'penalty' ? '%' : ''));
          o.value = typeof item === 'number' ? item : i;
        });
      } else input.type = 'checkbox';
      input.onchange = () =>
        host.send('settings', { value: { [key]: list ? +input.value : input.checked } });
      this.options.set(key, input);
    }
    $('styleRoom').onclick = () => host.customize();
    $('rulesRoom').onclick = () => this.open();
    for (const button of document.querySelectorAll('#roomSettings [data-close]'))
      button.onclick = () => this.close();
    $('roomSettings').onclick = (e) => {
      if (e.target === $('roomSettings')) this.close();
    };
  }
  get expanded() {
    return !$('roomSettings').hidden;
  }
  open() {
    $('roomSettings').hidden = false;
    this.controls(this.host.room);
    $('roomDone').focus({ preventScroll: true });
  }
  close() {
    $('roomSettings').hidden = true;
    if (this.host.page === 'lineup') $('rulesRoom').focus({ preventScroll: true });
  }
  controls(r) {
    const { host } = this;
    if (!this.expanded) return;
    const owner = host.leader;
    for (const [key, input] of this.options) {
      input.disabled = !owner || (r.phase !== 'lobby' && !['locked', 'late', 'max'].includes(key));
      if (input.type === 'checkbox') input.checked = r.settings[key];
      else input.value = r.settings[key];
      if (key === 'max')
        for (const option of input.options) option.disabled = +option.value < r.players.length;
    }
    put(
      'roomOwner',
      owner ? 'Modifiche subito attive per tutti.' : 'Caposquadra   /   ' + host.name(r.leader),
    );
    const signature = r.players
      .map((p) => [p.id, p.profile.name, p.online, p.ready, p.mic])
      .concat(r.leader)
      .join('|');
    if (this.signature === signature) return;
    this.signature = signature;
    $('roomList').replaceChildren();
    for (const p of r.players) {
      const row = node($('roomList'), 'div');
      row.style.setProperty('--member', colori[p.slot]);
      node(row, 'strong', (r.leader === p.id ? '★ ' : '') + p.profile.name);
      node(
        row,
        'span',
        !p.online ? 'Posto riservato' : p.ready && r.phase === 'lobby' ? 'Pronto' : 'Online',
      );
      if (owner && p.id !== host.net.me) {
        const kick = node(row, 'button', 'Espelli');
        kick.onclick = () => {
          if (this.ask === p.id && performance.now() < this.until) {
            host.send('kick', { id: p.id });
            return;
          }
          this.ask = p.id;
          this.until = performance.now() + 3500;
          kick.textContent = 'Conferma';
          setTimeout(() => {
            kick.textContent = 'Espelli';
          }, 3600);
        };
      }
    }
  }
  update(r) {
    const host = this.host;
    if (r.phase !== 'lobby') {
      if (r.phase !== 'play' && this.expanded) this.close();
      else this.controls(r);
      return;
    }
    const list = r.players,
      online = list.filter((p) => p.online),
      n = online.filter((p) => p.ready).length,
      free = r.settings.max - list.length;
    put('codeRoom', r.code);
    put(
      'presence',
      online.length +
        ' / ' +
        r.settings.max +
        '   ·   ' +
        (r.settings.locked ? 'Chiusa' : n === list.length ? 'Tutti pronti' : status.lobby),
    );
    put('capacity', free === 1 ? '1 posto libero' : free + ' posti liberi');
    put('pingLobby', host.net.stats.ping + ' ms');
    put('roomDiff', difficolta[r.settings.difficulty]);
    put('readyCount', n + ' / ' + list.length + ' pronti');
    put('readyRoom', host.self.ready ? '✓ Pronto' : 'Pronto');
    $('readyRoom').setAttribute('aria-pressed', String(host.self.ready));
    $('readyRoom').title = host.self.ready ? 'Annulla il pronto' : 'Conferma il pronto';
    $('startRoom').hidden = !host.leader;
    $('startRoom').disabled = n !== list.length;
    for (let i = 0; i < this.slots.length; i++) {
      const p = list.find((p) => p.slot === i),
        b = this.slots[i];
      b.dataset.state = p
        ? !p.online
          ? 'lost'
          : p.ready
            ? 'ready'
            : 'here'
        : i >= r.settings.max
          ? 'closed'
          : 'empty';
      b.title = p ? p.profile.name : i >= r.settings.max ? 'Chiuso' : 'Libero';
      b.textContent = p?.ready ? '✓' : i >= r.settings.max && !p ? '×' : '0' + (i + 1);
    }
    this.controls(r);
  }
  camera(dt, now) {
    const { c, room: r, page } = this.host,
      m = c.manager,
      aspect = Math.max(0.5, c.engine.cam.aspect);
    const intro = r?.phase === 'intro',
      brief = page === 'brief',
      count = r?.players.length || 0;
    const p = intro ? min(1, max(0, 1 - (r.until - now) / 5700)) : 0;
    const l = page === 'lineup' || brief || page === 'fallen';
    if (l) {
      const n = count <= 1 ? 3.63 : count <= 3 ? 3.95 : count === 4 ? 4.25 : 4.94;
      const height = max(n, (count < 4 ? 4.8 : count === 4 ? 6.5 : 9.18) / aspect);
      const far = 6.82 + 0.21 * sin(now * 0.00039);
      const dist = far + 2.18 * (1 - p) * (intro ? 1 : 0);
      const h = 1.33 + 0.21 * sin(now * 0.000483) + 0.78 * (intro ? 1 - p : 0);
      const angle = 0.6 + 0.014 * sin(now * 0.00034);
      const yaw = (angle * 180) / PI;
      m.camera(
        69.65 + sin(angle) * dist,
        -134.72 + cos(angle) * dist,
        h,
        360 - yaw,
        (atan((1.045 - h) / dist) * 180) / PI,
        (360 / PI) * atan(height / (2 * far)),
      );
    } else m.camera(75, -126, 1.45, 326, 0, 42);
    m.scene(dt, 'menu', null, { night: page === 'fallen' ? 0.77 : 0.263 + 0.168 * p });
    if (r) this.host.allies.draw(dt, now, true);
    if (brief) {
      $('brief').dataset.stage = intro ? 'intro' : 'count';
      const t = ceil((r.until - now) / 1000);
      put('countdown', intro ? 'Luco di Mugello' : r.until ? String(max(0, t)) : 'Preparazione…');
      put(
        'survivors',
        intro
          ? 'ORE 19.43    /    ' + (count === 1 ? 'UN SOPRAVVISSUTO' : count + ' SOPRAVVISSUTI')
          : 'APPUNTAMENTO AL VALERI',
      );
      put(
        'cinemaLine',
        intro
          ? 'Nessuno particolarmente qualificato.'
          : r.players.filter((q) => q.loaded).length + ' / ' + count + ' pronti',
      );
      $('skipRoom').hidden = !intro;
      put('skipRoom', 'Salta    ·    ' + r.votes + ' / ' + r.majority);
      if (intro) {
        const bell = Math.floor(p * 3);
        if (bell !== this.bell) {
          this.bell = bell;
          c.audio.play('bell', { rate: 0.74 + bell * 0.04 });
        }
      } else this.bell = null;
    }
    c.engine.draw(dt, { lookX: 0, lookY: 0 });
  }
}
