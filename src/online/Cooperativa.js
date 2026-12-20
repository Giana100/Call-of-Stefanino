import { Controllo } from './Controllo.js';
import { Voce } from './Voce.js';
import { Canale } from './Canale.js';
import { Squadra } from './Squadra.js';
import { Sala, atrio } from './Sala.js';
import { fine } from './Pagella.js';
import { Assistenza } from './Assistenza.js';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
import { Collegamento } from './Collegamento.js';
import { Replica } from './Replica.js';
import { Compagni } from './Compagni.js';
import { errori, daInvito, normalizza, mmss, difficolta, status, preset } from './Protocollo.js';
const $ = (id) => document.getElementById(id);
function put(id, t) {
  if ($(id).textContent !== t) $(id).textContent = t;
}
const screens = ['entrance', 'lineup', 'brief', 'fallen', 'book'];
export class Cooperativa {
  constructor(ui) {
    this.ui = ui;
    this.c = ui.manager.session;
    const regions = document.querySelector('meta[name="luco-regioni"]')?.content;
    this.net = new Collegamento(
      (m) => this.receive(m),
      regions ? JSON.parse(decodeURIComponent(regions)) : [],
    );
    this.allies = new Compagni(this);
    this.uiBindings();
    this.lobby = new Sala(this);
    this.aid = new Assistenza(this);
    this.hudTeam = new Squadra(this);
    this.radio = new Canale(this);
    this.voice = new Voce(this);
    if (
      typeof __LUCO_LAB__ !== 'undefined' &&
      __LUCO_LAB__ &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
    )
      this.lab = new Controllo(this);
    const code = /^\/join\/([a-z0-9]{6})\/?$/i.exec(location.pathname)?.[1]?.toUpperCase();
    if (navigator.onLine !== false && this.net.auto() && (!code || this.net.prev.code === code)) {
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
         <h2>Cooperativa</h2><p>Invita gli amici con un codice. Resistete insieme fino all’alba.</p>
         <label id="pickServer" hidden>Nuova stanza <select id="newServer"></select></label>
         <button id="createRoom" class="yes">Crea stanza</button>
         <form id="findRoom"><label for="roomInput">Unisciti a una stanza</label><div>
           <input id="roomInput" maxlength="8" placeholder="CODICE" title="Incolla il codice o il link di invito" autocapitalize="characters" autocomplete="off" spellcheck="false"><button>Cerca</button></div></form>
         <div id="preview" hidden><small id="peekCode"></small><p id="peekText"><span id="peekState"></span><span id="peekError" role="status"></span><span id="peekClock"></span><span id="peekPlayers" aria-label="Giocatori nella stanza"></span></p><fieldset id="lateRoom" hidden><legend>Equipaggiamento di rinforzo</legend><div id="lateBuilds"></div><small>3 s di protezione, fino al primo attacco</small></fieldset><button id="joinRoom" class="yes">Unisciti alla partita</button><button id="otherCode">Cambia codice</button></div>
         <button id="rejoinRoom">Rientra in partita</button>
         <button data-leave>Menu principale</button>
       </section>
       <section id="lineup" hidden>
         ${atrio}
       </section>
       <section id="brief" hidden><small id="survivors"></small><h2 id="countdown"></h2><p id="cinemaLine"></p><button id="skipRoom">Vota per saltare</button></section>
       <section id="fallen" hidden><div class="fallSheet">
          <small id="endTime"></small><h2>Luco è caduta</h2><p id="endLine"></p>
          <div class="resultsScroll" id="endStats"></div><section id="endTitles"></section><div id="miaAlba"></div>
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
          '\nTempo migliore    ' +
          mmss(d.survival || 0) +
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
    if (this.net.nodes.length > 1) {
      const select = $('newServer');
      for (const node of this.net.nodes) select.add(new Option(node.name, node.id));
      select.onchange = () => {
        this.net.home = select.value;
      };
      $('pickServer').hidden = false;
    }
    $('createRoom').onclick = () => this.net.connect({ t: 'create', ...this.details() });
    $('rejoinRoom').onclick = () => this.net.resume();
    $('findRoom').onsubmit = (e) => {
      e.preventDefault();
      this.peek();
    };
    $('otherCode').onclick = () => {
      this.cancelPreview();
      $('roomInput').focus();
      $('roomInput').select();
    };
    $('roomInput').oninput = () => this.cancelPreview();
    $('roomInput').onpaste = (e) => {
      const code = daInvito(e.clipboardData?.getData('text'));
      if (!code) return;
      e.preventDefault();
      this.cancelPreview();
      $('roomInput').value = code;
    };
    this.preset = 0;
    const description = [
      'Grissino di Precisione · Super Jump, Dash e mobilità',
      'Forma di parmigiano · Soccorso e protezione',
      'Cecchino · Raccolta e spirito di squadra',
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
  cancelPreview() {
    if (this.inquiry) this.send('unwatch');
    this.preview = this.inquiry = null;
    $('preview').hidden = true;
  }
  peek() {
    const code = normalizza($('roomInput').value);
    $('roomInput').value = code;
    this.inquiry = code;
    this.net.connect({ t: 'peek', code, watch: true });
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
    this.waitingGesture = t === 'In attesa del compagno' || t === 'Invito alla foto inviato alla squadra';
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
    this.hudTeam.clear();
    this.allies.regia.clear();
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
    this.lab?.hide(false);
    this.net.delay = 0;
    this.net.blockedUntil = 0;
    this.voice.clear();
    this.radio.clear();
    this.hudTeam.clear();
    this.lobby.close();
    this.net.leave();
    this.inquiry = this.preview = null;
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
        if (m.status === 'retry') this.voice.stop();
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
        if (this.inquiry && ['expired', 'missing', 'kicked'].includes(m.error)) this.cancelPreview();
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
        this.radio.invite(m, EQUIPMENT[m.item]?.name);
        break;
      case 'invite':
        this.radio.invite(m);
        break;
      case 'declined':
        this.alert(this.name(m.id) + ' ha rifiutato l’invito');
        break;
      case 'invoice':
        this.quote = m.quote;
        this.c.foley.chord(0.59, [1, 1.33, 1.64]);
        this.invoice = m.result + '  ·  −' + m.cost + ' S';
        this.redrawShop = true;
        break;
      case 'banco':
        this.quote = 0;
        if (this.playing && this.ui.view !== 'cards' && this.c.coop?.me?.life === 'up')
          this.c.gui.banco(m.id);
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
        if (this.inquiry !== m.code || this.net.me || this.page !== 'entrance') break;
        $('linkStatus').hidden = true;
        const first = this.preview?.code !== m.code;
        this.preview = m;
        const site = this.net.nodes.find((n) => n.id === m.code[0]);
        put('peekCode', 'Stanza   ' + m.code + (site ? '   ·   ' + site.name : ''));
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
          this.joinSaved || !!closed || m.phase !== 'play' || (m.level <= 1 && m.elapsed < 30);
        const list = m.players.map((p) => p.name + (p.online ? '' : ' (disconnesso)')).join(' · '),
          free = m.settings.max - m.players.length;
        put(
          'peekState',
          status[m.phase] +
            ' / ' +
            difficolta[m.settings.difficulty] +
            '   ·   ' +
            m.players.length +
            ' su ' +
            m.settings.max,
        );
        put('peekError', closed && !this.joinSaved ? errori[closed] : '');
        put(
          'peekClock',
          m.phase === 'play'
            ? mmss(m.elapsed) + (m.level ? ' · LV ' + m.level : '') + ' · ' + (m.boss || 'Nessun boss')
            : free + (free === 1 ? ' posto libero' : ' posti liberi'),
        );
        put('peekPlayers', list);
        if (first) $('peekPlayers').scrollLeft = 0;
        $('preview').hidden = false;
        if (first) $('entrance').scrollTop = 0;
        break;
      }
      case 'seat':
        this.inquiry = this.preview = null;
        this.radio.seat(m);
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
        if (m.kind === 'chat') this.radio.line(m.d);
        if (m.kind === 'mark' && this.playing) this.radio.mark(m.d);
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
        if (this.playing) this.hudTeam.event(m.kind, m.d);
        this.replica?.event(m.kind, m.d);
        break;
      case 'snap':
        if (this.lab) this.lab.samples++;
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
    this.voice.sync(r, seat);
    if (this.self?.emote?.group && this.waitingGesture) {
      this.waitingGesture = false;
      $('connect').hidden = true;
    }
    if (this.changing) {
      if (['lobby', 'over'].includes(r.phase)) return;
      this.changing = false;
      this.ui.wardrobe(false);
    }
    this.allies.sync(r);
    const p = this.self;
    if (!p) return;
    this.lobby.update(r);
    if (r.phase === 'lobby') {
      if (this.replica) this.clear();
      this.screen('lineup');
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
      this.hudTeam.sync(r);
      if (before?.phase !== 'play' || this.page) {
        this.screen('');
        this.ui.play();
        const varianti = this.c.registro?.attivi;
        if (varianti && Object.keys(varianti).length) this.act('tinte', { varianti });
      }
    } else if (r.phase === 'over') {
      if (this.page !== 'fallen') {
        this.hudTeam.clear();

        this.aid.clear();
        this.allies.regia.clear();
        this.ui.end();
        this.screen('fallen');
      }
      if (r.board?.awards) fine(this, r);
    } else this.screen('brief');
  }
  frame(dt) {
    this.lab?.frame();
    this.voice.frame();
    this.radio.frame();
    this.lobby.camera(dt, this.net.now());
  }
  hud(dt, s) {
    this.lab?.frame();
    this.voice.frame();
    this.radio.frame();
    this.aid.hud(dt);
    this.hudTeam.hud();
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
          '    [' +
          this.nomeTasto('cards') +
          '] Scegli',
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
  nomeTasto(k) {
    return this.ui.pretty(this.ui.binds[k]);
  }
  mouse(e, down) {
    const code = 'Mouse' + e.button;
    if (!down && this.ui.binds.talk === code) this.voice.release();
    if (this.radio.mouse(e, down)) return true;
    if (!this.playing || this.ui.view === 'settings' || e.target.id !== 'game') return false;
    if (this.ui.mode !== 'play' && this.ui.view !== 'cards' && !this.hudTeam.opened) return false;
    const t = { code, preventDefault: () => e.preventDefault(), target: e.target, shiftKey: e.shiftKey };
    if (!down) return this.radio.up(t);
    if (
      !['talk', 'accept', 'decline', 'team', 'vote', 'emote', 'chat', 'cards'].some(
        (k) => this.ui.binds[k] === code,
      )
    )
      return false;
    return this.key(t);
  }
  key(e) {
    if (this.lab?.key(e)) return true;
    if (this.voice.key(e)) return true;
    if (this.lobby.expanded) {
      if (e.code === 'Escape') {
        this.lobby.close();
        e.preventDefault();
      }
      return true;
    }
    if (this.radio.key(e) || this.hudTeam.key(e)) return true;
    if (this.changing && e.code === 'Escape') {
      this.done();
      return true;
    }
    if (this.playing && this.ui.mode === 'play' && this.aid.key(e)) return true;
    if (
      this.playing &&
      this.ui.view === 'cards' &&
      (e.code === this.ui.binds.cards || e.code === 'Escape')
    ) {
      if (!e.repeat) this.c.gui.leave(e.code === 'Escape');
      e.preventDefault();
      return true;
    }
    if (this.playing && this.ui.mode === 'play' && e.code === this.ui.binds.cards) {
      if (!e.repeat && this.c.run.hand && this.replica.me?.life === 'up') this.ui.pause('cards');
      e.preventDefault();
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
