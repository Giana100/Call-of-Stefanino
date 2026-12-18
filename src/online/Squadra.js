import { colori, mmss } from './Protocollo.js';
import { tabella, node, numero } from './Pagella.js';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
const $ = (id) => document.getElementById(id);
const { round, ceil, max, min } = Math;
const put = (n, t) => {
  if (n.textContent !== t) n.textContent = t;
};
const line = (where, tag = 'div', cls) => node(where, tag, undefined, cls);
const color = (n, slot) => n.style.setProperty('--member', colori[slot] || '#ffffff');
const label = (id) => EQUIPMENT[id]?.name || 'oggetto';
const meter = (el, value) => (el.style.transform = 'scaleX(' + min(1, max(0, value)) + ')');
export class Squadra {
  constructor(host) {
    this.host = host;
    $('hud').insertAdjacentHTML(
      'beforeend',
      '<section id="teammates" hidden></section><section id="feedOnline" hidden></section><div id="voteNow" hidden></div>',
    );
    document.body.insertAdjacentHTML(
      'beforeend',
      `
    <section id="board" hidden><div>
       <div class="boardTitle"><div><small id="matchHeading"></small><h2>Squadra</h2></div>
          <button id="inGameRules">Regole</button><button id="voiceOptions" hidden>Audio</button>
          <button id="closeBoard">Riprendi <kbd>TAB</kbd></button>
       </div>
       <div class="resultsScroll" id="scoreRows"></div>
       <div class="trades"><div>
         <div id="buildDetails"></div>
         <label for="outline"><input type="checkbox" id="outline">Sagome dietro gli ostacoli</label>
       </div><div>
         <label for="recipient">Condividi con</label><select id="recipient"></select>
         <label for="amount">Stefanini</label><div><input type="number" id="amount" min="1" max="100000" step="1" value="50"><button id="giveMoney">Invia</button></div>
         <label for="supply">Oggetto entro 4 m</label><div><select id="supply"></select><button id="offerTool">Offri</button></div>
       </div></div>
       <div class="boardFooter"><span id="boardInfo"></span><button id="saveSelfie" hidden>Salva selfie</button><button id="earlyWave" hidden>Vota prossima ondata</button><button id="leaveMatch">Esci dalla stanza</button></div>
    </div></section>`,
    );
    this.silhouette = true;
    try {
      this.silhouette = localStorage.getItem('luco.sagome') !== 'off';
    } catch {}
    $('outline').checked = this.silhouette;
    $('outline').onchange = (e) => {
      this.silhouette = e.target.checked;
      try {
        localStorage.setItem('luco.sagome', this.silhouette ? 'on' : 'off');
      } catch {}
    };
    $('giveMoney').onclick = () => {
      const amount = $('amount').valueAsNumber;
      if (!Number.isSafeInteger(amount) || amount < 1 || amount > host.replica.me.money)
        return host.alert('Verifica l’importo e il tuo saldo');
      host.act('give', { to: +$('recipient').value, amount });
    };
    $('offerTool').onclick = () =>
      host.act('offer', { to: +$('recipient').value, item: +$('supply').value });
    $('inGameRules').onclick = () => host.lobby.open();
    $('earlyWave').onclick = () => host.send('vote');
    $('closeBoard').onclick = () => this.close();
    $('saveSelfie').onclick = () => host.allies.regia.save();
    $('leaveMatch').onclick = () => host.ui.toMenu();
    this.slots = new Map();
    this.clear();
  }
  clear() {
    $('teammates').replaceChildren();
    $('feedOnline').replaceChildren();
    $('teammates').hidden = $('feedOnline').hidden = $('voteNow').hidden = $('board').hidden = true;
    this.slots.clear();
    this.reserved = null;
    this.nextBounds = 0;
    $('hud').style.removeProperty('--team-bottom');
    this.next = 0;
    this.lastBuild = this.choices = this.roster = '';
    this.selected = 0;
    this.drops = [];
    $('hud').classList.remove('coopView');
  }
  get opened() {
    return !$('board').hidden;
  }
  open() {
    this.host.ui.pause('team');
    $('board').hidden = false;
    $('closeBoard').querySelector('kbd').textContent = this.host.nomeTasto('team');
    this.selected = this.host.net.me;
    this.refresh();
    $('closeBoard').focus({ preventScroll: true });
  }
  close(esc = false) {
    $('board').hidden = true;
    this.host.ui.play(esc);
  }
  key(e) {
    const { host } = this;
    if (!host.playing) return false;
    if (this.opened) {
      if (e.code === 'Escape' || (e.code === host.ui.binds.team && !e.shiftKey)) {
        if (!e.repeat) this.close(e.code === 'Escape');
        e.preventDefault();
      }
      return true;
    }
    if (host.ui.mode !== 'play') return false;
    if (e.code === host.ui.binds.team) {
      if (!e.repeat) this.open();
      e.preventDefault();
      return true;
    }
    if (
      e.code === (host.ui.binds?.vote || 'KeyU') &&
      ['rest', 'warning'].includes(host.replica.last?.phase)
    ) {
      if (!e.repeat) host.send('vote');
      return true;
    }
    return false;
  }
  refresh() {
    const h = this.host,
      r = h.room,
      g = h.replica,
      v = g?.me;
    if (!v || !r?.board) return;
    put(
      $('matchHeading'),
      'STANZA ' + r.code + '    /    ONDATA ' + g.last.wave + '     /     ' + mmss(g.last.time),
    );
    put(
      $('boardInfo'),
      numero(v.money) +
        ' S   ·   ' +
        r.players.length +
        '/' +
        r.settings.max +
        ' in squadra   ·   ' +
        h.net.stats.ping +
        ' ms',
    );
    $('earlyWave').hidden = !['rest', 'warning'].includes(g.last.phase);
    put($('earlyWave'), g.last.phase === 'warning' ? 'Vota salto filmato' : 'Vota prossima ondata');
    const data = r.board.rows;
    const sig = JSON.stringify([data, r.leader, r.players.map((p) => p.ping)]);
    if (sig !== this.lastBuild) {
      this.lastBuild = sig;
      const table = $('scoreRows');
      const top = table.scrollTop,
        left = table.scrollLeft;
      table.replaceChildren();
      tabella(table, data, h, true);
      table.scrollTop = top;
      table.scrollLeft = left;
      table.querySelectorAll('tbody tr').forEach((el, i) => {
        el.onclick = () => {
          this.selected = data[i].id;
          this.detail();
        };
      });
    }
    this.detail();
    const mates = r.players.filter(
      (p) => p.id !== h.net.me && p.online && g.members.get(p.id)?.last?.life === 'up',
    );
    const roster = mates.map((p) => p.id).join(',') + '#';
    if (roster !== this.roster) {
      const choice = $('recipient'),
        from = choice.value;
      this.roster = roster;
      choice.replaceChildren();
      for (const p of mates) node(choice, 'option', p.profile.name).value = p.id;
      if (mates.some((q) => q.id === +from)) choice.value = from;
      if (!mates.length) node(choice, 'option', 'Nessun compagno disponibile');
    }
    const list = g.you.weapons || [],
      inventory = list.join(',') + '#';
    if (this.choices !== inventory) {
      this.choices = inventory;
      $('supply').replaceChildren();
      for (const id of list) node($('supply'), 'option', label(id)).value = id;
      $('supply').value = v.weapon;
    }
    $('giveMoney').disabled = !mates.length || v.life !== 'up' || !v.money;
    $('offerTool').disabled = !mates.length || list.length < 2 || v.life !== 'up';
  }
  detail() {
    const r = this.host.room,
      d = r.board.rows.find((s) => s.id === this.selected);
    if (!d) return;
    const list = Array.from($('scoreRows').querySelectorAll('tbody tr'));
    const active = list[r.board.rows.indexOf(d)];
    for (const tr of list) tr.classList.toggle('highlight', tr === active);
    const line = active?.querySelector('small')?.textContent || '';
    put($('buildDetails'), d.name + '   /   LV ' + d.level + '   ·   ' + d.meters + ' m\n' + line);
  }
  sync(room) {
    const h = this.host;
    for (const [id, b] of this.slots)
      if (!room.players.some((q) => q.id === id)) {
        b.box.remove();
        this.slots.delete(id);
      }
    for (const p of room.players) {
      const a = h.allies.list.get(p.id);
      if (!a) continue;
      let b = this.slots.get(p.id);
      if (!b || b.portrait !== a.portrait) {
        b?.box.remove();
        const box = line($('teammates'), 'div', 'memberBox');
        color(box, p.slot);
        box.append(a.portrait);
        const mark = line(box, 'div'),
          tag = line(mark, 'div');
        b = {
          box,
          portrait: a.portrait,
          title: line(tag, 'strong'),
          value: line(tag, 'span'),
          hp: line(line(mark), 'i'),
          armor: line(line(mark), 'b'),
        };
        this.slots.set(p.id, b);
      }
      b.box.style.order = p.slot;
      put(b.title, (room.leader === p.id ? '★ ' : '') + p.profile.name);
      b.box.classList.toggle('absent', !p.online);
    }
    if (this.nMembers !== room.players.length) {
      this.nMembers = room.players.length;
      this.nextBounds = 0;
    }
    if (this.opened) this.refresh();
  }
  event(k, d) {
    const h = this.host,
      me = h.net.me,
      by = d.id || d.from;
    let msg = '',
      item = '';
    if (k === 'kill') {
      if (d.boss || !d.id) msg = d.boss ? 'ha sconfitto ' + d.name : '';
      else {
        item = label(d.item ?? h.replica.members.get(by)?.last?.weapon);
        const tail = this.drops.at(-1);
        if (tail?.kill && tail.by === by && tail.item === item && performance.now() - tail.at < 2600) {
          tail.at = performance.now();
          put(tail.text, '  ×' + ++tail.n + ' infetti  /  ' + item);
          return;
        }
        msg = '×1  /  ' + item;
      }
    } else if (k === 'revived') msg = 'ha rialzato ' + h.name(d.to);
    else if (k === 'respawn') msg = 'è rientrato' + (d.lost ? ' · −' + d.lost + ' S' : '');
    else if (k === 'extraLife') msg = 'ha usato Extra Life';
    else if (k === 'down') msg = 'è a terra';
    else if (k === 'died') msg = 'è in osservazione';
    else if (k === 'carry') msg = 'trasporta ' + h.name(d.to);
    else if (k === 'pickup') msg = 'ha trovato ' + label(d.item);
    else if (k === 'bought' && d.shared) msg = 'ha attivato ' + d.name;
    else if (k === 'gift') {
      msg = 'ha dato ' + (d.amount ? d.amount + ' S' : label(d.item)) + ' a ' + h.name(d.to);
      if (d.to === me || d.from === me) h.alert(h.name(by) + ' ' + msg);
    } else if (k === 'lost') msg = 'ha perso la connessione';
    else if (k === 'left') msg = 'ha lasciato la stanza';
    else if (k === 'joined') msg = 'è entrato in partita';
    else if (k === 'back') msg = 'si è ricollegato';
    if (!msg) return;
    const p = h.room.players.find((p) => p.id === by);
    const box = line($('feedOnline'));
    color(box, p?.slot);
    node(box, 'b', p?.profile.name || d.name || 'Squadra');
    const text = node(box, 'span', '  ' + msg);
    this.drops.push({
      by,
      text,
      box,
      item,
      kill: k === 'kill' && !d.boss,
      n: 1,
      at: performance.now(),
    });
    while (this.drops.length > 4) this.drops.shift().box.remove();
  }
  hud() {
    const now = performance.now();
    if (now < this.next) return;
    this.next = now + 96;
    const h = this.host,
      r = h.room,
      g = h.replica;
    if (!g.me) return;
    $('hud').classList.add('coopView');
    $('teammates').hidden = $('feedOnline').hidden = false;
    if (!this.nextBounds || now >= this.nextBounds) {
      this.nextBounds = now + 520;
      this.reserved = $('teammates').getBoundingClientRect();
      $('hud').style.setProperty('--team-bottom', Math.ceil(this.reserved.bottom) + 5 + 'px');
    }
    for (const p of r.players) {
      const b = this.slots.get(p.id),
        v = g.members.get(p.id)?.last;
      if (!b || !v) continue;
      b.box.classList.toggle('lost', v.life === 'dead');
      b.box.classList.toggle('down', v.life === 'down');
      b.box.classList.toggle('speaking', !!p.speaking);
      const fields = !p.online
        ? 'OFF'
        : v.life === 'down'
          ? '✚ ' + ceil(v.bleed)
          : v.life === 'dead'
            ? '†'
            : (v.armor ? '◈ ' : '') + ceil(v.health);
      put(b.value, fields);
      meter(b.hp, v.health / v.max);
      meter(b.armor, v.shield / 180 || (v.armor ? 1 : 0));
    }
    const rest = g.last.phase === 'rest';
    $('voteNow').hidden = !rest;
    if (rest)
      put(
        $('voteNow'),
        '[' + h.nomeTasto('vote') + ']  Anticipa ondata     ' + r.votes + ' / ' + r.majority,
      );
    while (this.drops.length && now - this.drops[0].at > 4100) this.drops.shift().box.remove();
    if (this.opened && (!this.nextBoard || now > this.nextBoard)) {
      this.refresh();
      this.nextBoard = now + 480;
    }
  }
}
