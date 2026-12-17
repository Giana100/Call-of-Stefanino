import { fine } from './Pagella.js';
import { Assistenza } from './Assistenza.js';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
import { Collegamento } from './Collegamento.js';
import { Replica } from './Replica.js';
import { Compagni } from './Compagni.js';
import { errori, normalizza, mmss, difficolta, status, preset } from './Protocollo.js';
const $ = (id) => document.getElementById(id);
function put(id, t) {
  if ($(id).textContent !== t) $(id).textContent = t;
}
const screens = ['entrance', 'lineup', 'brief', 'fallen', 'book'];
export class Cooperativa {
  constructor(ui) {
    this.ui = ui;
    this.c = ui.manager.session;
    this.net = new Collegamento((m) => this.receive(m));
    this.allies = new Compagni(this);
    this.uiBindings();
    this.aid = new Assistenza(this);
    const code = /^\/join\/([a-z0-9]{6})\/?$/i.exec(location.pathname)?.[1]?.toUpperCase();
    if (this.net.auto() && (!code || this.net.prev.code === code)) {
      this.open();
      this.net.resume();
    } else if (code) {
      this.open();
      $('roomInput').value = code;
      this.peek();
    }
  }
  get playing() {
    return this.room?.phase === 'play' && !!this.replica;
  }
  get leader() {
    return this.net.me === this.room?.leader;
  }
  get self() {
    return this.room?.players.find((p) => p.id === this.net.me);
  }
  send(t, opts = {}) {
    this.net.send({ t, ...opts });
  }
  act(what, opts) {
    return this.net.act(what, opts, this.room?.round);
  }
  details() {
    return { profile: this.ui.profile, level: this.c.diary.data.level };
  }
  uiBindings() {
    document.body.insertAdjacentHTML(
      'beforeend',
      `
     <div id="squad" hidden>
       <section id="entrance" class="recruit" hidden>
         <small>LUCO DI MUGELLO   /   1 – 8 OPERATORI</small>
         <h2>Cooperativa</h2><p>Invita gli amici con un codice. Resistete insieme alle ondate.</p>
         <button id="createRoom" class="yes">Crea stanza</button>
         <form id="findRoom"><label for="roomInput">Unisciti a una stanza</label><div>
           <input id="roomInput" maxlength="8" placeholder="CODICE" autocomplete="off" spellcheck="false"><button>Cerca</button></div></form>
         <div id="preview" hidden><small id="peekCode"></small><p id="peekText"></p><fieldset id="lateRoom" hidden><legend>Equipaggiamento di rinforzo</legend><div id="lateBuilds"></div><small>3 s di protezione, fino al primo attacco</small></fieldset><button id="joinRoom" class="yes">Unisciti alla partita</button><button id="otherCode">Cambia codice</button></div>
         <button id="rejoinRoom">Rientra in partita</button>
         <button data-leave>Menu principale</button>
       </section>
       <section id="lineup" hidden>
         <div class="strip">
           <strong id="codeRoom"></strong>
           <button id="copyCode">Copia codice</button><button id="copyLink">Copia link</button><button id="shareRoom">Condividi</button>
           <span id="presence"></span>
         </div>
         <div class="strip below"><button data-leave>Esci</button>
          <button id="readyRoom" class="yes">Pronto</button>
          <button id="startRoom" class="yes">Avvia partita</button>
         </div>
       </section>
       <section id="brief" hidden><small id="survivors"></small><h2 id="countdown"></h2><button id="skipRoom">Vota per saltare</button></section>
       <section id="fallen" hidden><div class="fallSheet">
          <small id="endTime"></small><h2>Luco è caduta</h2><p id="endLine"></p>
          <div class="resultsScroll" id="endStats"></div><section id="endTitles"></section>
          </div><footer><button id="againRoom" class="yes">Rivincita</button><button id="backRoom">Torna alla lobby</button><button id="changeRoom">Cambia personaggio</button><button data-leave>Esci dalla stanza</button></footer></section>
       <section id="book" class="recruit" hidden><small>ARCHIVIO PERSONALE</small><h2>Statistiche</h2><p id="recordsText"></p><button data-leave>Menu principale</button></section>
     </div>
     <output id="connect" hidden></output><output id="linkStatus" hidden></output>
   `,
    );
    $('hud').insertAdjacentHTML('beforeend', '<div id="teamUpgrade" hidden></div>');
    $('hud').insertAdjacentHTML('beforeend', '<div id="sagra" hidden></div>');
    $('multi').disabled = false;
    $('multi').onclick = () => this.open();
    $('records').onclick = () => {
      const d = this.c.diary.data;
      this.open('book');
      put(
        'recordsText',
        'Partite    ' +
          d.games +
          '\nOndata migliore    ' +
          d.wave +
          '\nLivello massimo    ' +
          d.level +
          '\nEliminazioni    ' +
          d.kills +
          '\nBoss    ' +
          d.bosses +
          '\nSerie    ' +
          d.combo +
          '\nStefanini    ' +
          d.earned +
          '\nRecord    ' +
          this.ui.manager.progress.data.record,
      );
    };
    $('createRoom').onclick = () => this.net.connect({ t: 'create', ...this.details() });
    $('rejoinRoom').onclick = () => this.net.resume();
    $('findRoom').onsubmit = (e) => {
      e.preventDefault();
      this.peek();
    };
    $('otherCode').onclick = () => {
      $('preview').hidden = true;
      $('roomInput').focus();
      $('roomInput').select();
    };
    $('roomInput').oninput = () => {
      $('preview').hidden = true;
    };
    this.preset = 0;
    const description = [
      'Balestra di grissini · Super Jump, Dash e mobilità',
      'Forma di parmigiano · Soccorso e protezione',
      'Fionda · Raccolta e spirito di squadra',
    ];
    for (const [id, name] of preset.entries()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(id === 0));
      const b = document.createElement('b'),
        s = document.createElement('span');
      b.textContent = name;
      s.textContent = description[id];
      button.append(b, s);
      $('lateBuilds').append(button);
      button.onclick = () => {
        this.preset = id;
        for (const q of $('lateBuilds').children) q.setAttribute('aria-pressed', String(q === button));
      };
    }
    $('joinRoom').onclick = () => {
      if (this.joinSaved) this.net.resume();
      else this.net.connect({ t: 'join', code: this.preview.code, preset: this.preset, ...this.details() });
    };
    $('readyRoom').onclick = () => this.send('ready', { value: !this.self.ready });
    $('startRoom').onclick = () => this.send('start');
    $('skipRoom').onclick = () => this.send('vote');
    $('againRoom').onclick = () => this.send('again');
    $('changeRoom').onclick = () => this.customize();
    $('backRoom').onclick = () => this.send('lobby');
    for (const n of document.querySelectorAll('[data-leave]')) n.onclick = () => this.ui.toMenu();
    $('copyCode').onclick = () => this.copy(this.room.code);
    $('copyLink').onclick = () => this.copy(this.link());
    $('shareRoom').onclick = async () => {
      const url = this.link();
      if (!navigator.share) return this.copy(url);
      try {
        await navigator.share({
          title: 'Call of Stefanino',
          text: 'Ci troviamo al Valeri. Stanza ' + this.room.code,
          url,
        });
      } catch (e) {
        if (e.name !== 'AbortError') this.copy(url);
      }
    };
  }
  customize() {
    this.changing = true;
    this.screen('');
    this.allies.clear();
    if (this.room.phase === 'lobby' && this.self.ready) this.send('ready', { value: false });
    this.ui.wardrobe(true);
  }
  done() {
    if (!this.changing) return;
    this.changing = false;
    this.send('profile', this.details());
    this.ui.wardrobe(false);
    this.update(this.room);
  }
  open(page = 'entrance') {
    this.ui.squad();
    this.joinSaved = false;
    this.screen(page);
    $('preview').hidden = true;
    $('rejoinRoom').disabled = !this.net.prev;
  }
  peek() {
    const code = normalizza($('roomInput').value);
    $('roomInput').value = code;
    this.net.connect({ t: 'peek', code });
  }
  link() {
    return location.origin + '/join/' + this.room.code;
  }
  async copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      this.alert('Copiato negli appunti');
    } catch {
      window.prompt('Copia e invia alla squadra', value);
    }
  }
  alert(t) {
    put('connect', t);
    $('connect').hidden = false;
    clearTimeout(this.hide);
    this.hide = setTimeout(() => ($('connect').hidden = true), 3650);
  }
  screen(page) {
    this.page = page;
    $('squad').hidden = !page;
    for (const id of screens) $(id).hidden = id !== page;
  }
  clear() {
    this.aid.clear();
    this.replica = null;
    this.c.coop = null;
    this.ui.squad();
  }
  leave() {
    if (this.changing) {
      this.changing = false;
      this.ui.wardrobe(false);
    }
    this.aid.clear();
    this.net.leave();
    this.room = null;
    this.allies.clear();
    this.replica = this.c.coop = null;
    this.screen('');
    $('sagra').hidden = $('teamUpgrade').hidden = true;
    this.lastEvent = 0;
    $('linkStatus').hidden = $('connect').hidden = true;
    if (location.pathname.startsWith('/join/')) history.replaceState(null, '', '/');
  }
  receive(m) {
    switch (m.t) {
      case 'network':
        $('linkStatus').hidden = m.status === 'online';
        put(
          'linkStatus',
          m.status === 'retry'
            ? 'Connessione interrotta · Rientro automatico ' + m.attempt
            : 'Connessione…',
        );
        break;
      case 'error':
      case 'terminal':
        $('linkStatus').hidden = true;
        if (m.error === 'seat' || m.error === 'expired' || m.error === 'missing') {
          if (this.joinSaved) {
            this.joinSaved = false;
            this.net.forget();
            $('rejoinRoom').disabled = true;
            put('joinRoom', 'Unisciti alla partita');
          }
        }
        if (m.t === 'terminal') {
          this.ui.toMenu();
          this.open();
        }
        this.alert(errori[m.error] || errori.connection);
        break;
      case 'note':
        if (this.playing) this.c.gui.event(m.k, m.d);
        break;
      case 'offer':
        this.offer = m;
        this.offerUntil = this.net.now() + 12000;
        this.alert(
          'Offerta di ' +
            this.name(m.from) +
            ' · ' +
            EQUIPMENT[m.item]?.name +
            '   [Y] Accetta   [N] Rifiuta',
        );
        break;
      case 'invoice':
        this.quote = m.quote;
        this.c.foley.chord(0.59, [1, 1.33, 1.64]);
        this.invoice = m.result + '  ·  −' + m.cost + ' S';
        this.redrawShop = true;
        break;
      case 'shop':
        this.quote = m.quote;
        this.invoice = '';
        if (this.playing) this.c.gui.buyAt(m.shop);
        break;
      case 'receipt':
        if (m.error) this.alert(errori[m.error] || errori.invalid);
        break;
      case 'preview': {
        $('linkStatus').hidden = true;
        this.preview = m;
        put('peekCode', 'Stanza   ' + m.code);
        this.joinSaved = this.net.prev?.code === m.code;
        const closed =
          m.phase === 'over'
            ? 'finished'
            : m.phase === 'countdown'
              ? 'countdown'
              : m.settings.locked
                ? 'closed'
                : m.phase !== 'lobby' && !m.settings.late
                  ? 'started'
                  : m.players.length >= m.settings.max
                    ? 'full'
                    : '';
        $('joinRoom').disabled = !!closed && !this.joinSaved;
        put(
          'joinRoom',
          this.joinSaved
            ? 'Rientra in partita'
            : m.phase === 'lobby'
              ? 'Entra nella stanza'
              : 'Unisciti alla partita',
        );
        $('lateRoom').hidden =
          this.joinSaved || !!closed || m.phase !== 'play' || (m.level <= 1 && m.wave <= 1);
        const list = m.players.map((p) => p.name + (p.online ? '' : ' (disconnesso)')).join(' · '),
          free = m.settings.max - m.players.length;
        put(
          'peekText',
          status[m.phase] +
            '   /   ' +
            difficolta[m.settings.difficulty] +
            '\n' +
            list +
            '\n' +
            m.players.length +
            ' in squadra  ·  ' +
            free +
            ' posti liberi' +
            (m.wave
              ? '\nOndata ' + m.wave + '  ·  ' + mmss(m.elapsed) + '  ·  ' + (m.boss || 'Nessun boss')
              : '') +
            (m.level ? '    ·    LV ' + m.level : '') +
            (closed && !this.joinSaved ? '\n' + errori[closed] : ''),
        );
        $('preview').hidden = false;
        $('entrance').scrollTop = 0;
        break;
      }
      case 'seat':
        this.replica?.reset();
        this.joinSaved = false;
        this.update(m.room, true);
        break;
      case 'room':
        this.update(m);
        break;
      case 'event':
        if (m.id <= (this.lastEvent || 0)) return;
        this.lastEvent = m.id;
        if (m.kind === 'bought' && m.d.shared)
          this.alert(
            this.name(m.d.id) +
              ' ha acquistato ' +
              m.d.name +
              (m.d.duration ? ' · ' + m.d.duration + ' s' : ''),
          );
        if (m.kind === 'festival')
          this.alert(
            'Sagra improvvisata · Rifornimento per tutti. Eliminate ' + m.d.remaining + ' zombie in 60 s',
          );
        if (m.kind === 'festivalWin' || m.kind === 'festivalEnd')
          this.alert(
            m.kind === 'festivalWin'
              ? 'Sagra riuscita · Ricompensa di squadra'
              : 'Sagra finita · Tempo scaduto',
          );
        this.replica?.event(m.kind, m.d);
        break;
      case 'snap':
        this.replica?.packet(m);
        break;
      case 'metrics':
        this.metrics = m;
        break;
    }
  }

  update(r, seat = false) {
    const before = this.room;
    this.room = r;
    if (this.changing) {
      if (['lobby', 'over'].includes(r.phase)) return;
      this.changing = false;
      this.ui.wardrobe(false);
    }
    this.allies.sync(r);
    const p = this.self;
    if (!p) return;
    if (r.phase === 'lobby') {
      if (this.replica) this.clear();
      this.screen('lineup');
      put('codeRoom', r.code);
      put(
        'presence',
        r.players.length +
          ' / ' +
          r.settings.max +
          '   ·   ' +
          (r.settings.max - r.players.length) +
          ' liberi   ·   ' +
          status[r.phase] +
          '   ·   ' +
          this.net.stats.ping +
          ' ms',
      );
      put('readyRoom', p.ready ? '✓ Pronto · Annulla' : 'Pronto');
      $('startRoom').hidden = !this.leader;
      $('startRoom').disabled = r.players.some((q) => !q.online || !q.ready);
      return;
    }
    if (!this.replica || this.replica.round !== r.round) {
      this.replica = this.c.coop = null;
      this.aid.clear();
      this.ui.prepare(r);
      this.replica = new Replica(this);
      this.screen('brief');
      this.send('loaded', { round: r.round });
    } else if (seat && !p.loaded) this.send('loaded', { round: r.round });
    if (r.phase === 'play') {
      if (before?.phase !== 'play' || this.page) {
        this.screen('');
        this.ui.play();
      }
    } else if (r.phase === 'over') {
      if (this.page !== 'fallen') {
        this.ui.end();
        this.screen('fallen');
      }
      if (r.board?.awards) fine(this, r);
    } else this.screen('brief');
  }
  frame(dt) {
    const { room: r, net, c, ui } = this;
    const now = net.now();
    const m = c.manager;
    const intro = r?.phase === 'intro';
    const progress = intro ? MathUtilsClamp(1 - (r.until - now) / 5700) : 0;
    m.camera(75, -126 - 2.2 * progress, 1.46 + progress * 0.47, 326, 0, 42 - progress * 5);
    m.scene(dt, 'menu', null, { night: 0.295 + 0.39 * progress });
    if (r) this.allies.draw(dt, now, true);
    if (this.page === 'brief') {
      put(
        'countdown',
        intro
          ? 'Luco di Mugello'
          : r.until
            ? Math.max(0, Math.ceil((r.until - now) / 1000))
            : 'Preparazione…',
      );
      put(
        'survivors',
        intro ? 'ORE 19.43   /   ' + r.players.length + ' SOPRAVVISSUTI' : 'APPUNTAMENTO AL VALERI',
      );
      $('skipRoom').hidden = !intro;
    }
    c.engine.draw(dt, { lookX: 0, lookY: 0 });
  }
  hud(dt, s) {
    this.aid.hud(dt);
    const r = this.c.run;
    const challenge = this.replica.last?.market?.challenge;
    $('sagra').hidden = !challenge;
    if (challenge)
      put('sagra', 'SAGRA   /   Altri ' + challenge[0] + ' infetti     ·    ' + challenge[1] + ' s');
    const n = $('teamUpgrade');
    n.hidden = !r.hand || this.ui.view !== '' || this.replica.me?.life !== 'up';
    if (!n.hidden)
      put(
        'teamUpgrade',
        'LV ' +
          r.level +
          '  /  ' +
          (r.pending.length > 1 ? r.pending.length + ' potenziamenti disponibili' : 'Nuovo potenziamento') +
          '    [T] Scegli',
      );
  }
  name(id) {
    return this.room?.players.find((p) => p.id === id)?.profile.name || 'Compagno';
  }
  panelAction(a) {
    if (a.startsWith('card') || a === 'reroll') {
      if (this.c.run.hand)
        this.act(a === 'reroll' ? 'reroll' : 'choose', { hand: this.c.run.hand.id, index: +a.slice(4) });
      return true;
    }
    if (a.startsWith('buy-')) {
      this.act('buy', { quote: this.quote, shop: this.c.gui.shop.id, id: a.slice(4) });
      return true;
    }
    if (a.startsWith('hold-')) {
      this.act('equip', { id: +a.slice(5) });
      this.c.gui.leave();
      return true;
    }
    return false;
  }
  key(e) {
    if (this.changing && e.code === 'Escape') {
      this.done();
      return true;
    }
    if (this.playing && this.ui.mode === 'play' && this.aid.key(e)) return true;
    if (this.playing && this.ui.view === 'cards' && (e.code === 'KeyT' || e.code === 'Escape')) {
      if (!e.repeat) this.c.gui.leave(e.code === 'Escape');
      e.preventDefault();
      return true;
    }
    if (this.playing && this.ui.mode === 'play' && e.code === 'KeyT') {
      if (!e.repeat && this.c.run.hand && this.replica.me?.life === 'up') this.ui.pause('cards');
      e.preventDefault();
      return true;
    }
    if (
      this.playing &&
      !e.repeat &&
      this.offer &&
      this.offerUntil > this.net.now() &&
      ['KeyY', 'KeyN'].includes(e.code)
    ) {
      this.act(e.code === 'KeyY' ? 'acceptItem' : 'reject', {
        to: this.offer.from,
        serial: this.offer.serial,
      });
      this.offer = null;
      return true;
    }
    if (this.page) {
      if (e.code === 'Escape' && !e.repeat && !this.room) this.ui.toMenu();
      return true;
    }
    if (this.playing && ['F6', 'F7', 'F8', 'F9'].includes(e.code)) {
      e.preventDefault();
      return true;
    }
    return false;
  }
}
const MathUtilsClamp = (t) => Math.min(1, Math.max(0, t));
