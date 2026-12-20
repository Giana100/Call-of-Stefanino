import { Vector3 } from 'three';
import { Presenza } from './Presenza.js';
import { NOMI, COLORI, GRADO, indizio, breve, SINTESI } from './Nomi.js';
import { richiesta } from './Compagnia.js';
import { ritratto } from './Officina.js';
import { dist } from './Posti.js';

const { max, min, round, ceil } = Math;
const scrivi = (el, v) => {
  if (el.textContent !== v) el.textContent = v;
};
function riga(o) {
  const el = document.createElement('div');
  el.className = 'compagnoHud';
  el.style.setProperty('--rango', COLORI[NOMI[o.id].grado]);
  el.innerHTML = `<img alt="" src="${ritratto(o.id)}"><div><b>${breve(o.id)}</b><output></output><i><span></span></i><small></small><em></em></div>`;
  return el;
}

export class Comparsa {
  constructor(c) {
    this.c = c;
    this.mem = c.registro;
    this.presenza = new Presenza(c);
    this.gruppo = document.createElement('div');
    this.gruppo.id = 'compagniHud';
    this.carta = document.createElement('div');
    this.carta.id = 'incontroHud';
    document.getElementById('hud').append(this.gruppo, this.carta);
    this.righe = new Map();
    this.voce = new Map();
    window.addEventListener('pagehide', () => this.mem.salva());
    this.reset();
  }
  reset() {
    this.presenza.reset();
    this.mem.salva();
    this.c.album.conta();
    this.righe.clear();
    this.voce.clear();
    this.gruppo.replaceChildren();
    this.gruppo.hidden = this.carta.hidden = true;
    this.ultima = '';
    this.prossima = this.scrittura = this.ora = 0;
  }
  get id() {
    return this.c.coop?.net.me ?? 0;
  }
  segnale(d) {
    const c = this.c,
      s = c.player.s,
      b = NOMI[d.id];
    if (!s || !b || (d.a != null && d.a !== this.id)) return;
    const metri = dist(d, s);
    const vicino = metri < 31 && (s.layer === d.layer || metri < 7);
    if (d.voce >= 0 && (vicino || d.owner === this.id)) {
      const sig = d.id + '-' + d.voce;
      if (!(this.voce.get(sig) > this.ora)) {
        this.voce.set(sig, this.ora + 5);
        const sottotitolo = d.tipo === 'voce' ? 'Una voce' : breve(d.id);
        if (c.opt.didascalie !== false)
          c.gui?.event('subtitle', { line: sottotitolo + '    /    ' + b.frasi[d.voce] });
        const buffer = c.opt.voice && c.audio.bosco.prendi(d.id + d.voce);
        if (buffer)
          c.audio.play('campo', {
            buffer,
            position: vicino ? { x: d.x, y: d.y + 1.42, z: d.z } : undefined,
            reference: 8,
            priority: 8,
            rate: 1,
          });
      }
    }
    if (d.tipo === 'ferito' || d.tipo === 'soccorso' || d.tipo === 'riuscito') {
      const m = {
        ferito: 'Fuori combattimento',
        soccorso: 'Rianimazione riuscita',
        riuscito: 'Zona libera · chiedi aiuto',
      };
      if (vicino || d.owner === this.id) c.gui?.notice(b.nome, m[d.tipo], 'life');
    }
    if (d.tipo === 'pista' && (vicino || d.owner === this.id))
      c.gui?.notice(b.nome, 'Traccia · ' + d.nome, 'book');
    if (!vicino || !d.punti?.length) return;
    const grande = d.tipo !== 'colpo',
      color = d.tipo === 'tuono' ? 0xb4eaff : COLORI[b.grado];
    const p = new Vector3(d.x, d.y + (d.id === 'cassano' ? 0.52 : 1.22), d.z);
    for (const q of d.punti) {
      const target = new Vector3(q.x, q.y + 0.93, q.z);
      if (d.tipo === 'tuono') p.set(q.x + 0.51, q.y + 7, q.z - 0.17);
      c.prodigiFx.tratto(p, target, color, grande ? 0.053 : 0.017, grande ? 0.27 : 0.12);
    }
  }
  scheda(o) {
    const c = this.c,
      el = this.carta;
    if (!o) {
      el.hidden = true;
      this.ultima = '';
      return;
    }
    const gui = c.gui,
      key = c.controlli?.pad ? 'X' : gui?.pretty(gui.binds.interact) || 'F';
    const b = NOMI[o.id],
      r = c.run;
    const l = richiesta(o, c),
      test = o.requisito === 'quiz' && !o.esito ? indizio[o.id] : null;
    const dur = round(b.durata * (1 + 0.2 * r.lv.sagre + (c.coop ? 0.25 * r.lv.capobranco : 0)));
    const si = c.player.s.ads > 0.4,
      tocco = !!c.controlli?.touch;
    const label = [o.serial, o.id, l, dur, si, key, tocco].join();
    if (label === this.ultima) return;
    this.ultima = label;
    el.classList.toggle('libero', !!o.esito || o.requisito === 'libero');
    el.style.setProperty('--rango', COLORI[b.grado]);
    el.innerHTML = `<div class="boscoTesta"><img alt="" src="${ritratto(o.id)}"><div><small>${GRADO[b.grado]}　 /　 ${dur} s</small><b>${b.nome}</b></div></div>
    <p>«${b.frasi[0]}»</p><h4>${b.titolo}　·　${b.tempo} s</h4><div class="boscoDono">${b.speciale}</div><div class="boscoSintesi" hidden>${SINTESI[o.id]}</div>
    <strong>${b.passiva}</strong>
    <div class="boscoRispondi">${
      test
        ? `<span>${l}</span><div class="${!si ? 'sceltaAttiva' : ''}"><kbd>${key}</kbd> ${test[1]}</div>
      <div class="${si ? 'sceltaAttiva' : ''}"><kbd>Mira + ${key}</kbd> ${test[2]}</div>`
        : `<kbd>${key}</kbd> ${l}`
    }</div>`;
    el.hidden = false;
  }
  hud(o, s) {
    let el = this.righe.get(o.serial);
    if (!el) {
      el = riga(o);
      this.gruppo.append(el);
      this.righe.set(o.serial, el);
    }
    const secondi = ceil(o.resto);
    const pericolo = o.hp < o.max * 0.36,
      info = o.rianima
        ? 'Soccorso'
        : o.bloccato > 0.68
          ? 'In ritardo'
          : pericolo
            ? 'Ferito'
            : o.carica > 0.01
              ? '◆ ' + ceil(o.carica) + ' s'
              : '◆ Pronto';
    el.classList.toggle('urgenza', pericolo || secondi <= 10);
    const r = el.lastElementChild.children;
    scrivi(r[1], secondi + ' s');
    r[2].firstElementChild.style.width = round((o.hp / o.max) * 100) + '%';
    scrivi(r[3], info);
    scrivi(r[4], round(dist(s, o)) + ' m');
  }
  tick(dt, s) {
    const c = this.c,
      co = c.bosco;
    if (!co.attiva) return;
    this.ora += dt;
    this.presenza.tick(dt, s);
    if (this.ora < this.prossima) return;
    this.prossima = this.ora + 0.077;
    const near = c.interactions.near?.compagno;
    this.scheda(near?.stato === 'libero' ? near : null);
    let numero = 0;
    for (const o of co.lista) {
      if (o.visti.has(this.id)) {
        const card = this.mem.aggiungi(c.seed, o, this.id);
        if (card) {
          c.album.conta();
          c.gui?.notice(card, NOMI[o.id].nome + '　·　' + this.mem.totale + '/21', 'book', true);
        }
      }
      if (o.stato !== 'attivo') continue;
      this.hud(o, s);
      numero++;
    }
    if (numero !== this.righe.size)
      for (const [id, node] of this.righe) {
        if (!co.lista.some((o) => o.serial === id && o.stato === 'attivo')) {
          node.remove();
          this.righe.delete(id);
        }
      }
    this.gruppo.hidden = numero === 0;
    this.gruppo.classList.toggle('molti', numero > 3);
    if (this.ora > this.scrittura) {
      this.scrittura = this.ora + 3.1;
      this.mem.salva();
    }
  }
}
