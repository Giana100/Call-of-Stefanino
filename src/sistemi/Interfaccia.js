import { dettaglio } from '../tocco/Rapide.js';
import { orologio } from '../alba/Tempo.js';
import { Sportello } from '../paese/Sportello.js';
import { provino } from '../dispensa/Provino.js';
import { EQUIPMENT, FOOD } from './Dispensa.js';
import { SHOPS, PRODUCTS } from './ShopManager.js';
import { CARDS } from './PowerUpManager.js';
import { EVOLUTIONS } from './SynergyManager.js';
import { LABELS } from './LimbDamageSystem.js';
import { MILESTONES } from './Diario.js';
import { OGGETTI } from '../alba/Cimeli.js';
import { RARITIES } from './bilanciamento.js';
import { icon, crest, portrait } from './Emblemi.js';
import { FAMIGLIE, famiglia, capienza } from '../dispensa/Scorte.js';
import { V } from './Scena.js';
const $ = (k) => document.getElementById(k);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (a) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[a],
  );
const txt = (n, s) => {
  if (n.textContent !== s) n.textContent = s;
};
const format = (n) => n.toLocaleString('it-IT');
const balance = (r) =>
  '<span class="funds">' + icon('coin') + format(r.economy.balance) + ' <small>Stefanini</small></span>';
const button = (a, title, key = '') =>
  '<button data-do="' + a + '">' + (key ? '<kbd>' + key + '</kbd>' : '') + title + '</button>';
const close = () => button('leave', 'Riprendi', 'Esc');
const id2 = (n) => String(n).padStart(2, '0');
const category = (t) => t.family;
export class Interfaccia {
  constructor(c, actions) {
    this.ctx = c;
    Object.assign(this, actions);
    const hud = $('hud');
    hud.insertAdjacentHTML(
      'beforeend',
      '<div id="ledger"><span></span><b></b><div><i></i></div></div><div id="purse"></div><div id="roll"></div><div id="perks"></div><div id="tide"></div><div id="subtitles"></div><div id="notices"></div><div id="towards" hidden><i></i></div><div id="motion"></div><canvas id="scopeMap" width="366" height="414" hidden></canvas>',
    );
    this.floats = Array.from({ length: 28 }, () => {
      const div = document.createElement('div');
      div.className = 'floating';
      div.hidden = true;
      hud.append(div);
      return { div, v: V(), live: false };
    });
    this.pane = $('survivalPanel');
    this.sportello = new Sportello(this);
    this.pane.addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]');
      if (b && !b.disabled) this.action(b.dataset.do);
    });
    this.reset();
  }
  reset() {
    this.shop = null;
    this.page = '';
    this.pageTab = 'kit';
    this.wait = 0;
    this.next = 0;
    this.cursor = 0;
    this.queue = [];
    this.lastMessage = '';
    for (const a of this.floats) {
      a.live = false;
      a.div.hidden = true;
    }
    for (const id of ['notices', 'roll', 'perks', 'tide', 'subtitles', 'purse']) $(id).replaceChildren();
    $('towards').hidden = $('scopeMap').hidden = true;
    $('motion').className = '';
    this.cues = 0;
    this.duration = 0;
  }
  open(name) {
    const c = this.ctx;
    this.page = name;
    this.pane.dataset.page = name;
    this.pane.style.removeProperty('--accent');
    this.pane.scrollTop = 0;
    if (name === 'cards') {
      this.cards();
      c.foley.chord(0.62, [1, 1.25, 1.5, 2, 2.5]);
    }
    if (name === 'banco') this.sportello.apri(this.punto);
    if (name === 'shop') {
      this.commerce();
      c.foley.chord(this.shop.tone / 802, [1, 1.26, 1.5]);
    }
    if (name === 'journal') {
      this.pageTab = 'kit';
      this.journal();
      c.foley.play('switch');
    }
  }
  banco(punto) {
    if (!['officina', 'cofanetto'].includes(punto)) return;
    this.punto = punto;
    this.pause('banco');
  }
  buyAt(shop) {
    this.shop = SHOPS.find((s) => s.id === shop);
    if (this.shop) this.pause('shop');
  }
  leave(esc = false) {
    this.page = '';
    this.pane.hidden = true;
    this.play(esc);
  }
  key(code) {
    if (this.page === 'banco') return this.sportello.tasto(code);
    if (this.page === 'cards') {
      if (/^(Digit|Numpad)[1-5]$/.test(code)) this.action('card' + (+code.at(-1) - 1));
      if (code === 'KeyR') this.action('reroll');
    } else if (code === 'Escape' || (code === this.binds.journal && this.page === 'journal'))
      this.leave(code === 'Escape');
  }
  action(a) {
    if (this.pane.hidden) return;
    if (this.page === 'banco' && a !== 'leave') return this.sportello.azione(a);
    if (this.page === 'cards' && this.ctx.controlli?.touch) {
      if (a.startsWith('card')) return dettaglio(this.ctx, this.pane, this.ctx.run.hand, +a.slice(4));
      if (a.startsWith('scegli')) a = 'card' + a.slice(6);
    }
    if (this.ctx.coop?.host.panelAction(a)) return;
    const c = this.ctx,
      r = c.run;
    if (this.page === 'cards') {
      if (a === 'leave' && c.coop) return this.leave();
      if (a === 'reroll') {
        if (r.reroll()) {
          c.foley.chord(0.78, [1, 0.91, 1.25]);
          this.cards();
        }
      } else if (a.startsWith('card') && r.choose(+a.slice(4))) {
        if (r.deal()) this.cards();
        else this.leave();
      }
      return;
    }
    if (a === 'leave') return this.leave();
    if (a.startsWith('buy-')) {
      const out = c.shops.buy(this.shop.id, a.slice(4));
      if (!out.ok) c.foley.play('switch');
      this.commerce(out.ok ? out.result + '   −' + out.cost + ' S' : out.reason);
      return;
    }
    if (a.startsWith('tab-')) {
      this.pageTab = a.slice(4);
      this.journal();
      return;
    }
    if (a.startsWith('hold-')) {
      const id = +a.slice(5);
      if (c.inventory().includes(id)) {
        c.player.equip(id);
        this.leave();
      }
    }
  }
  cards() {
    const c = this.ctx,
      r = c.run,
      hand = r.hand;
    const info = hand.special ? 'Ricompensa del boss' : 'Avanzamento';
    const list = hand.cards
      .map((a, i) => {
        const quality = RARITIES[a.rarity],
          evo = r.siCombina(a.id);
        const grade = Number.isFinite(a.max) ? ' / ' + a.max : '';
        const cardNum = id2(Object.keys(CARDS).indexOf(a.id) + 1);
        return (
          '<button class="offer" style="--accent:' +
          quality.color +
          ';--delay:' +
          i * 52 +
          'ms" data-do="card' +
          i +
          '">' +
          '<div class="cardLine"><kbd>' +
          (i + 1) +
          '</kbd><small>' +
          quality.name +
          '</small></div>' +
          crest(a.icon, cardNum) +
          '<h3>' +
          a.name +
          '</h3><div class="levelLine">LV ' +
          a.rank +
          ' <i>→</i> <strong>' +
          a.next +
          '</strong>' +
          grade +
          '</div>' +
          '<p>' +
          a.description +
          '</p><div class="grade">' +
          (evo ? '✦ ' + evo.name : a.rank ? 'Migliora' : 'Nuovo') +
          '</div></button>'
        );
      })
      .join('');
    this.pane.innerHTML =
      '<div class="drawing"><div class="rollHead"><div class="overline">' +
      info +
      ' &nbsp; / &nbsp; ' +
      orologio(c.game.state.seconds) +
      '</div>' +
      '<h2>' +
      (hand.special ? 'Carta speciale' : 'Livello ' + id2(hand.level)) +
      '</h2><p>' +
      (c.coop
        ? c.controlli?.touch
          ? 'La squadra continua a giocare'
          : 'La squadra continua a giocare · T per rimandare'
        : 'Scegli una carta per riprendere la partita') +
      (r.pending.length > 1 ? ' · Altre scelte ' + (r.pending.length - 1) : '') +
      '</p></div>' +
      '<div class="deck">' +
      list +
      '</div><div class="confermaT" hidden><div><b></b><span></span></div><button type="button">Conferma</button></div><div class="wallet">' +
      balance(r) +
      (c.coop ? button('leave', 'Più tardi', 'T') : '') +
      '<button data-do="reroll" ' +
      (r.rollCost > r.economy.balance ? 'disabled' : '') +
      '><kbd>R</kbd> Cambia le carte &nbsp; ' +
      (r.rollCost ? r.rollCost + ' S' : 'Gratis') +
      '</button></div></div>';
  }
  commerce(message = '') {
    const c = this.ctx,
      r = c.run,
      shop = this.shop;
    this.pane.style.setProperty('--accent', shop.color);
    const old = this.pane.querySelector('.goods')?.scrollTop || 0;
    this.pane.innerHTML =
      '<div class="counter ' +
      shop.id +
      '"><div class="seller"><div class="overline">Luco di Mugello</div><h2>' +
      shop.name +
      '</h2><p>' +
      shop.title +
      '</p>' +
      portrait(shop.id) +
      '<b>' +
      (r.night ? 'Messaggio di ' + shop.clerk : shop.clerk) +
      '</b><q>' +
      shop.quote +
      '</q></div>' +
      '<div class="register"><div class="wallet">' +
      balance(r) +
      close() +
      '</div>' +
      '<div class="goods">' +
      c.shops
        .list(shop.id)
        .map((item) => {
          const short = r.economy.balance < item.cost;
          return (
            '<button data-do="buy-' +
            item.id +
            '" ' +
            (item.unavailable || short ? 'disabled' : '') +
            '><span><b>' +
            (item.shared ? 'SQUADRA · ' : '') +
            item.name +
            '</b><p>' +
            item.description +
            '</p></span><strong>' +
            (item.unavailable || format(item.cost) + ' S') +
            '</strong></button>'
          );
        })
        .join('') +
      '</div><div class="receipt" role="status">' +
      (message ||
        (c.events?.has('sale')
          ? 'Prezzi dimezzati in tutte le botteghe'
          : 'Gli acquisti valgono per questa partita.')) +
      '</div></div></div>';
    this.pane.querySelector('.goods').scrollTop = old;
  }
  journal() {
    const c = this.ctx,
      r = c.run,
      d = c.diary.data,
      tab = this.pageTab,
      p = c.player.s,
      b = this.binds;
    const key = (k) => '<kbd>' + esc(this.pretty(b[k])) + '</kbd>';
    const figura = (w) =>
      w ? '<canvas class="provino" aria-hidden="true" data-provino="' + w.id + '"></canvas>' : '';
    const tabs = { kit: 'Dotazione', cards: 'Poteri', album: 'Profilo', help: 'Guida' };
    let body = '';
    if (tab === 'kit') {
      body =
        '<div class="inv invKit">' +
        c
          .inventory()
          .map((id) => {
            const w = EQUIPMENT[id],
              tier = RARITIES[c.loadout.levels.get(id) ?? w.rarity] || RARITIES[0];
            return (
              '<button class="invItem" style="--accent:' +
              tier.color +
              '" data-do="hold-' +
              id +
              '" ' +
              (p.climbing ? 'disabled' : '') +
              '>' +
              figura(w) +
              '<small>' +
              category(w) +
              (famiglia(w) >= 0 ? ' · ' + FAMIGLIE[famiglia(w)].nome : '') +
              '</small><b>' +
              w.name +
              '</b>' +
              '<p>' +
              w.description +
              (famiglia(w) >= 0
                ? '<br><strong>' +
                  p.mag[id] +
                  ' nel caricatore · ' +
                  c.loadout.reserve[id] +
                  ' / ' +
                  capienza(w) +
                  ' di riserva</strong>'
                : '') +
              '</p><span>' +
              (p.weapon === id ? 'In uso' : tier.name + '   ·   ×' + c.loadout.modifier(id).toFixed(2)) +
              '</span></button>'
            );
          })
          .join('') +
        c.loadout.granate
          .map((id, i) => {
            const w = EQUIPMENT[id];
            return (
              '<article class="invItem ordigno" style="--accent:' +
              (w ? RARITIES[c.loadout.qualita[i]].color : '#998e7c') +
              '">' +
              figura(w) +
              '<small>Lanciabile ' +
              (i + 1) +
              (w && i === c.loadout.selezione ? ' · Pronto' : '') +
              '</small><b>' +
              (w ? w.name : 'Posto libero') +
              '</b><p>' +
              (w ? w.description : 'Cerca una cassa con la fascia rossa.') +
              '</p></article>'
            );
          })
          .join('') +
        '</div>';
      body +=
        '<p class="note">' +
        (p.climbing
          ? 'Scendi dalla scala per cambiare equipaggiamento.'
          : key('cycle') +
            ' o rotella per cambiare &nbsp; ' +
            key('discard') +
            ' Posa &nbsp; ' +
            key('grenade') +
            ' Lancia &nbsp; ' +
            key('selectGrenade') +
            ' Alterna &nbsp; ' +
            key('inspect') +
            ' Ispeziona &nbsp; ' +
            key('interact') +
            ' Interagisci') +
        '</p>';
    } else if (tab === 'cards') {
      body =
        '<div class="inv">' +
        Object.values(CARDS)
          .filter((a) => r.lv[a.id])
          .map(
            (a) =>
              '<article>' +
              icon(a.icon) +
              '<b>' +
              a.name +
              ' · ' +
              r.lv[a.id] +
              '</b><p>' +
              a.detail(r.lv[a.id]) +
              '</p></article>',
          )
          .join('') +
        '</div>';
      if (!Object.values(r.lv).some(Boolean))
        body =
          '<p class="note">Di notte raccogli i cristalli lasciati dagli infetti per ottenere carte.</p>';
      body +=
        '<h3>Evoluzioni</h3><div class="inv">' +
        EVOLUTIONS.map(
          (e) =>
            '<article class="' +
            (r.syn[e.id] ? 'alive' : '') +
            '">' +
            icon(e.icon) +
            '<b>' +
            (r.syn[e.id] || d.evolutions.includes(e.id) ? e.name : 'Combinazione segreta') +
            '</b><p>' +
            (r.syn[e.id]
              ? e.description
              : d.evolutions.includes(e.id)
                ? CARDS[e.left].name + ' + ' + CARDS[e.right].name
                : r.lv[e.left] || r.lv[e.right]
                  ? CARDS[r.lv[e.left] ? e.left : e.right].name + ' + ?'
                  : '? + ?') +
            '</p></article>',
        ).join('') +
        '</div>';
    } else if (tab === 'album') {
      body =
        '<div class="inv">' +
        [
          ['Partite', d.games],
          ['Sopravvivenza', orologio(d.survival || 0)],
          ['Livello massimo', d.level],
          ['Eliminati', d.kills],
          ['Record di serie', d.combo],
          ['Stefanini', d.earned],
          ['Eventi superati', d.events],
          ['Segreti', d.secrets.length],
          ['Luoghi', d.places.length],
          ['Infetti', d.bestiary.length + ' / 14'],
        ]
          .map(([n, v]) => '<article><small>' + n + '</small><b>' + v + '</b></article>')
          .join('') +
        '</div><h3>Traguardi</h3><div class="tags">' +
        MILESTONES.map(
          ([id, n]) =>
            '<span class="' + (d.achievements.includes(id) ? 'alive' : '') + '">' + n + '</span>',
        ).join('') +
        '</div><h3>Dispensa · ' +
        d.equipment.length +
        ' / ' +
        FOOD.length +
        '</h3><div class="tags">' +
        FOOD.map(
          (o) => '<span class="' + (d.equipment.includes(o.key) ? 'alive' : '') + '">' + o.name + '</span>',
        ).join('') +
        '</div>';
    } else {
      body =
        '<div class="inv guide"><article><b>Primo turno</b><p>Raccogli le sfere di esperienza. A ogni livello scegli una carta. Affronta i miniboss al 4° e al 10° minuto. Dopo il boss del 15° minuto raggiungi la fermata dell’autobus o continua.</p></article>' +
        '<article><b>Rifornimenti</b><p>' +
        key('interact') +
        ' Apri cassette, frigo e bagagliai. Passa sui pacchi compatibili per raccoglierli. Il Valeri vende cure e scorte, Jimmy potenziamenti, l’Edicola il radar.</p></article>' +
        '<article><b>In cintura</b><p>' +
        key('one') +
        key('two') +
        ' Due armi. ' +
        key('cycle') +
        ' o rotella per alternarle. ' +
        key('discard') +
        ' Posa l’arma e la sua riserva. ' +
        key('inspect') +
        ' Ispeziona.</p></article>' +
        '<article><b>Al buio</b><p>' +
        key('torch') +
        ' Torcia. ' +
        key('melee') +
        ' Colpisci o respingi. ' +
        key('grenade') +
        ' Lancia. ' +
        key('selectGrenade') +
        ' Alterna tra due lanciabili.</p></article>' +
        '<article><b>Cooperativa</b><p>' +
        key('team') +
        ' Squadra. ' +
        key('chat') +
        ' Chat. ' +
        key('talk') +
        ' Parla. ' +
        key('mark') +
        ' Segnala. ' +
        key('emote') +
        ' Gesti. ' +
        key('vote') +
        ' Vota. ' +
        key('cards') +
        ' Scegli le carte.</p></article>' +
        '<article><b>Verticalità</b><p>' +
        key('interact') +
        ' Scala o tombino. ' +
        key('forward') +
        key('back') +
        ' Sali o scendi. ' +
        key('sprint') +
        ' Discesa rapida. ' +
        key('jump') +
        ' Lascia la scala.</p></article>' +
        '<article><b>In movimento</b><p>' +
        key('jump') +
        ' Salta o supera un ostacolo. ' +
        key('sprint') +
        ' Corri, poi ' +
        key('crouch') +
        ' per scivolare. ' +
        key('dash') +
        ' Scatto con la carta Dash.</p></article>' +
        '<article><b>Prima linea</b><p>' +
        key('fire') +
        ' Attacca. Tieni premuto per caricare i ceci. ' +
        key('aim') +
        ' Mira o para col parmigiano. ' +
        key('reload') +
        ' Ricarica.</p></article>' +
        '<article><b>Diario</b><p>' +
        key('map') +
        ' Mappa. ' +
        key('journal') +
        ' Zaino. Dopo la morte conservi scoperte, traguardi e record. La prossima notte riparti con uvetta e salame.</p></article></div>';
    }
    this.pane.innerHTML =
      '<div class="logbook"><div class="wallet"><h2>Zaino e diario</h2>' +
      balance(r) +
      close() +
      '</div>' +
      '<nav>' +
      Object.entries(tabs)
        .map(
          ([id, title]) =>
            '<button data-do="tab-' + id + '" aria-pressed="' + (tab === id) + '">' + title + '</button>',
        )
        .join('') +
      '</nav>' +
      '<div class="pages">' +
      body +
      '</div></div>';
    if (tab === 'kit')
      for (const canvas of this.pane.querySelectorAll('canvas[data-provino]')) {
        const id = Number(canvas.dataset.provino);
        provino(canvas, EQUIPMENT[id], c.diary.scheda(id)?.variante ?? 0);
      }
  }
  notice(title, desc, stamp = 'book', important = false) {
    const n = { title, desc, stamp, important };
    if (important) {
      this.queue.unshift(n);
      this.cues = 0;
      return;
    }
    if (this.queue.length < 4) this.queue.push(n);
  }
  event(k, d) {
    const c = this.ctx;
    switch (k) {
      case 'impact': {
        if (c.opt.numbers) {
          const serial = d.serial ?? d.actor?.serialNo;
          let a =
            serial != null &&
            this.floats.find((x) => x.live && x.serial === serial && x.part === d.part && x.age < 0.103);
          if (!a) {
            a = this.floats[this.cursor++ % this.floats.length];
            a.serial = serial;
            a.part = d.part;
            a.totale = 0;
            a.lato = this.cursor % 2 ? 1 : -1;
            a.riga = (this.cursor % 6) >> 1;
          }
          a.totale += d.amount;
          a.v.copy(d.point);
          a.age = 0;
          a.live = true;
          const num = a.div;
          num.textContent = a.totale + (c.opt.numbers > 1 ? ' · ' + LABELS[d.part] : '');
          num.className = 'floating' + (d.critical ? ' crit' : d.detached ? ' detach' : '');
        }
        break;
      }
      case 'xp':
        this.next = 0;
        break;
      case 'discovery':
        this.notice(
          d.secret ? 'Segreto trovato' : 'Nuovo luogo',
          d.id + (d.money ? '  +' + d.money + ' S' : ''),
          d.secret ? 'clover' : 'radar',
        );
        break;
      case 'achievement':
        this.notice('Traguardo', d.name, 'shield');
        break;
      case 'mutazione':
        this.notice('Mutazione genetica', d.name, 'genetica', true);
        break;
      case 'cimelio': {
        const v = OGGETTI[d.id];
        this.notice(v.name, v.description, v.icon, true);
        break;
      }
      case 'revive':
        this.notice('Di nuovo in piedi', 'Vite di riserva  ' + d.left, 'life', true);
        break;
      case 'shield':
        if (d.left === 0)
          this.notice(
            d.difesa === 'corazza' ? 'Corazza distrutta' : 'Parmigiano esaurito',
            d.difesa === 'corazza' ? 'Cerca riparo' : 'Resta il colpo di scudo',
            'shield',
          );
        break;
      case 'dodge':
        this.notice('Schivata', 'Colpo evitato', 'wind');
        break;
      case 'challenge':
        this.notice('Sfida completata', d.name + (d.xp > 0 ? ' · +' + d.xp + ' EXP' : ''), 'bolt');
        break;
      case 'pickup':
        this.notice(RARITIES[d.rank]?.name || 'Dispensa', EQUIPMENT[d.id].name, 'bread', true);
        break;
      case 'synergy':
        this.notice(d.name, d.description, d.icon, true);
        break;
      case 'siren':
        this.notice('Allerta alimentare', 'Guarda sopra i tetti', 'shock', true);
        break;
      case 'announce':
      case 'radio':
      case 'subtitle':
        if (!this.duration || k !== 'announce') {
          txt($('subtitles'), (k === 'radio' ? 'RADIO   /   ' : '') + d.line);
          this.duration = Math.max(3, d.line.length * 0.055);
        }
        break;
      case 'dash':
      case 'slide':
        $('motion').animate?.([{ opacity: 0.67 }, { opacity: 0 }], { duration: k === 'dash' ? 293 : 504 });
        break;
    }
  }
  frame(dt, s) {
    const c = this.ctx,
      r = c.run,
      cam = c.engine.cam;
    if (this.duration > 0 && (this.duration -= dt) <= 0) txt($('subtitles'), '');
    if (c.game?.state.phase !== 'warning' && (this.cues -= dt) <= 0) {
      const holder = $('notices');
      if (this.queue.length) {
        const e = this.queue.shift();
        holder.innerHTML =
          '<div class="gainNote ' +
          (e.important ? 'rare' : '') +
          '">' +
          icon(e.stamp) +
          '<span><b>' +
          esc(e.title) +
          '</b>' +
          esc(e.desc) +
          '</span></div>';
        this.cues = e.important ? 3.35 : 2.46;
      } else if (holder.firstChild) holder.replaceChildren();
    }
    for (const a of this.floats)
      if (a.live) {
        a.age += dt;
        const n = a.div;
        if (a.age > 0.69) {
          n.hidden = true;
          a.live = false;
          continue;
        }
        const v = (this.point ??= V());
        v.copy(a.v);
        v.y += a.age * 0.43;
        v.project(cam);
        n.hidden = v.z >= 1 || v.z <= -1;
        if (n.hidden) continue;
        // Riserva il centro a mirino, conferma e archi. Le rosate sullo
        // stesso arto si sommano, gli altri colpi salgono sui due lati.
        const dx = v.x * innerWidth * 0.5;
        const bordo = Math.min(164, Math.max(108, Math.min(innerWidth, innerHeight) * 0.132 + 13));
        const lato = Math.abs(dx) > bordo ? Math.sign(dx) : a.lato;
        const x = Math.round(innerWidth * 0.5 + lato * Math.max(bordo, Math.abs(dx) + 12));
        const y = Math.round((0.5 - v.y * 0.5) * innerHeight - 24 - 22 * a.riga - a.age * 41);
        n.style.transformOrigin = (lato === 1 ? 'left' : 'right') + ' center';
        n.style.transform =
          'translate(' +
          x +
          'px,' +
          y +
          'px) translateX(' +
          (lato === 1 ? 0 : -100) +
          '%) scale(' +
          (1 + 0.235 * Math.exp(-10 * a.age)).toFixed(2) +
          ')';
        n.style.opacity = Math.min(1, (0.69 - a.age) * 5.7);
      }
    if ((this.next -= dt) > 0) return;
    this.next = 0.083;
    const ledger = $('ledger'),
      roll = $('roll');
    ledger.hidden = !r.night;
    $('purse').hidden = !r.night && !r.economy.balance;
    $('purse').classList.toggle('sun', !r.night);
    txt($('purse'), format(r.economy.balance) + ' S' + (r.lives ? '   ✚ ' + r.lives : ''));
    if (r.night) {
      txt(ledger.firstElementChild, 'LV ' + id2(r.level));
      txt(ledger.children[1], r.xp + ' / ' + r.threshold + ' EXP');
      ledger.lastElementChild.firstElementChild.style.transform = 'scaleX(' + r.xp / r.threshold + ')';
      txt(roll, r.combo > 1 ? '×' + r.combo + '  IN SERIE' : '');
      roll.style.opacity = Math.min(1, r.timers.combo || 0);
    }
    const active = PRODUCTS.filter((a) => r.timers[a.id] > 0).map(
      (a) => a.name + ' ' + Math.ceil(r.timers[a.id]) + 's',
    );
    for (const [k, t] of [
      ['warp', 'Time Warp'],
      ['grace', 'Invulnerabile'],
      ['ghost', 'Ghost'],
      ['frost', 'Brina'],
      ['malocchio', 'Malocchio · danni subiti +35%'],
      ['caffe', 'Caffè +35%'],
    ])
      if (r.timers[k] > 0) active.push(t + ' ' + Math.ceil(r.timers[k]) + 's');
    if (r.lv.dash) active.push('Dash ' + (r.dashes || Math.ceil(r.timers.dash || 0) + 's'));
    txt($('perks'), active.slice(-5).join('\n'));
    txt($('tide'), c.events?.label || '');
  }
}
