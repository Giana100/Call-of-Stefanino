import { stream } from '../sistemi/bilanciamento.js';
import { dist, xyz } from '../boscaioli/Posti.js';
import { CIMELI } from './Cimeli.js';
import { FORME, PULLMAN, nascondigli, crocevia } from './Nascondigli.js';
import { Occasioni } from './Occasioni.js';
import { percorso } from './Tempo.js';
const { cos, sin, min, max, abs, round, floor } = Math;
const prendi = (r, grado, rnd) => {
  let n = grado;
  const fortuna = r.powers.luck;
  const q = rnd() / fortuna;
  if (q < 0.004) n = 5;
  else if (q < 0.038) n = max(n, 4);
  else if (q < 0.119) n = max(n, 3);
  else if (q < 0.277) n = max(n, 2);
  else if (q < 0.53) n = max(n, 1);
  const disponibili = CIMELI.filter((o) => !(r.cimeli[o.id] >= o.max));
  const p = disponibili.filter((o) => o.rarity === n);
  const j = p.length ? p : disponibili.filter((o) => o.rarity <= n);
  return j[floor(rnd() * j.length)];
};
function cancella(w, slot) {
  const k = w.interactions;
  for (const a of [k.all, k.solids]) {
    const i = a.indexOf(slot);
    if (i !== -1) a.splice(i, 1);
  }
  slot.disabled = true;
  k.delay = 0;
}
export class Tesori {
  constructor(w) {
    this.w = w;
    this.sim = w.sim;
    this.lista = [];
    this.occasioni = new Occasioni(this);
    this.reset();
  }
  reset() {
    this.attivo = false;
    if (this.bus) {
      cancella(this.w, this.bus);
      this.bus = null;
    }
    for (const o of this.lista) if (o.box) cancella(this.w, o.box);
    this.lista = [];
    this.serial = 0;
    this.t = 0;
    this.prossimoGiro = 976;
    this.uscita = null;
    this.occasioni.reset();
  }
  avvia(seed, acceso = true, remoto = false) {
    this.reset();
    if (!acceso) return;
    this.attivo = true;
    this.seed = seed;
    this.rnd = stream(seed ^ 270713);
    this.occasioni.avvia(seed);
    const { x, z, yaw } = PULLMAN;
    this.bus = this.w.interactions.add({
      x,
      z,
      y: this.w.level.alt(x, z),
      w: 2.1,
      d: 6.85,
      h: 2.88,
      solid: true,
      kind: 'corriera',
      material: 'Metallo',
      n: sin(yaw),
      m: cos(yaw),
      layer: 0,
    });
    if (remoto) return;
    const { lista, uscita } = nascondigli(this.w, seed);
    this.uscita = uscita;
    for (const p of lista) this.aggiungi(p);
    this.w.passaggi?.refresh();
  }
  get membri() {
    return this.w.bosco.membri;
  }
  get stato() {
    return this.w.game.state;
  }
  get missione() {
    return this.occasioni.attuale;
  }
  get e() {
    return this.w.bosco;
  }
  aggiungi(p, serial = ++this.serial) {
    const w = this.w,
      u = FORME[p.tipo];
    const o = { ...p, serial, aperto: 0, segnale: 0, assente: false };
    // L'ingombro rimane una volta aperto. Zaini, pacchi ed ingredienti
    // spariscono con la raccolta e non chiudono i passaggi stretti.
    if (u.h > 0.52 && !['zaino', 'fungo'].includes(u.id)) {
      o.box = w.interactions.add({
        ...xyz(o),
        kind: 'custodia',
        n: sin(p.yaw),
        m: cos(p.yaw),
        w: u.w,
        d: u.d,
        h: u.h,
        solid: true,
        material: u.h > 1 ? 'Metallo' : 'Legno',
      });
      w.interactions.delay = 0;
    }
    this.lista.push(o);
    return o;
  }
  togli(o) {
    if (o.box) cancella(this.w, o.box);
    const j = this.lista.indexOf(o);
    if (j !== -1) this.lista.splice(j, 1);
  }
  vicino(p, r) {
    return this.lista.some((o) => !o.assente && p.layer === o.layer && dist(o, p) < r);
  }
  attore(c) {
    return this.membri.find((a) => a.c === c && a.active);
  }
  cerca(c, s, choose) {
    if (!this.attivo) return;
    const miss = this.missione;
    for (const o of this.lista) {
      if (o.aperto || o.assente || !crocevia(o, s) || abs(o.x - s.x) > 2.57 || abs(o.z - s.z) > 2.57)
        continue;
      const u = FORME[o.tipo];
      const testo = miss?.cassa === o.serial ? miss.prompt : u.azione + ' · ' + u.nome;
      choose(
        { kind: 'tesoro', ...xyz(o), tesoro: o, parent: o.box, use: () => this.apri(c, o) },
        o,
        testo,
        2.53,
        -0.35,
        u.h * 0.64,
      );
    }
    this.occasioni.cerca(c, s, choose);
    const b = this.uscita;
    if (b && this.stato.finale && this.stato.scelta === 1 && crocevia(b, s)) {
      choose(
        { kind: 'estrai', ...b, use: () => this.estrai(c) },
        b,
        this.sim ? 'Parti con la squadra' : 'Sali sulla corriera',
        3,
        -0.82,
        1.25,
      );
    }
  }
  trasmetti(d) {
    if (this.sim) this.sim.room.event('fiera', d);
    else this.w.fiera?.segnale(d);
  }
  scegli(c, scelta) {
    if (!this.attivo || c.coop || !this.attore(c)) return false;
    if (!percorso(this.stato, scelta)) return false;
    this.trasmetti({ tipo: 'strada', scelta });
    return true;
  }
  estrai(c) {
    const s = c.player.s,
      st = this.stato;
    if (
      c.coop ||
      !this.uscita ||
      !st.finale ||
      st.scelta !== 1 ||
      st.estratto ||
      !this.attore(c) ||
      !crocevia(this.uscita, s) ||
      dist(s, this.uscita) > 3.12
    )
      return false;
    st.estratto = true;
    return true;
  }
  segnala(o, c, apri = false) {
    const t = this.lista
      .filter(
        (q) =>
          !q.aperto &&
          !q.evento &&
          q.layer === o.layer &&
          q.tipo !== 'bibite' &&
          q.tipo !== 'maledetto' &&
          q.tipo !== 'altare',
      )
      .sort((a, b) => dist(a, o) - dist(b, o))[0];
    if (!t || dist(t, o) > 117) return;
    if (apri && dist(t, o) < 18) {
      const w = this.w;
      if (
        o.layer === -1
          ? w.under.line(o, t)
          : o.layer === 1
            ? c.paths.roofLine(o.x, o.z, t.x, t.z)
            : w.passaggi.line(
                o.x,
                o.z,
                t.x + (o.x - t.x) * min(1, 0.98 / dist(o, t)),
                t.z + (o.z - t.z) * min(1, 0.98 / dist(o, t)),
              )
      ) {
        if (this.apri(c, t, true)) return true;
      }
    }
    t.segnale = this.t + 15;
    this.e.avvisa(o, 'pista', -1, { meta: xyz(t), nome: FORME[t.tipo].nome });
    return true;
  }
  apri(c, o, corriere = false) {
    const a = this.attore(c);
    if (!this.attivo || c.coop || !a || !o || o.aperto || o.assente || !this.lista.includes(o))
      return false;
    if (!corriere && (!crocevia(o, a.s) || dist(o, a.s) > 2.64)) return false;
    const r = c.run;
    if (!r.night || r.ended) return false;
    const specifico = this.missione?.cassa === o.serial;
    if (o.tipo === 'bibite' && !r.economy.pay(18)) {
      c.emit('announce', { line: 'Servono 18 Stefanini per il distributore' });
      return false;
    }
    const u = FORME[o.tipo];
    o.aperto = max(0.001, this.t);
    o.segnale = 0;
    if (o.tipo === 'corrente') {
      this.w.events.ripristina();
      this.occasioni.concludi(a);
      return true;
    }
    const rnd = stream(this.seed ^ Math.imul(o.serial, 716723) ^ Math.imul(o.giro || 0, 973));
    const volte = r.valutaDoppia ? 2 : 1;
    let id,
      tot = 0;
    for (let k = 0; k < volte; k++) {
      const v = prendi(r, u.grado, rnd);
      if (v && r.oggetto(v.id)) id = v.id;
      else tot += r.credito(64);
      tot += r.credito(7 + u.grado * 10);
      r.stat.premi++;
    }
    r.stat.tesori++;
    r.gain(volte * (7 + u.grado * 4 + min(32, floor(this.t / 41))));
    if (o.tipo === 'maledetto') r.timer('malocchio', 18);
    if (['maledetto', 'altare'].includes(o.tipo)) {
      this.e.insegui(o, a, 3);
      this.w.game.zombies.director.signal(o, 49, 'richiamo', 8);
    }
    if (o.tipo === 'forziere' || o.tipo === 'caveau') this.arma(o, a, min(4, 2 + floor(rnd() * 3)));
    this.trasmetti({
      tipo: 'tesoro',
      ...xyz(o),
      a: a.id,
      serial: o.serial,
      cimelio: id,
      tot,
      volte,
      t: o.tipo,
    });
    if (specifico) this.occasioni.concludi(a);
    return true;
  }
  arma(o, a, grado) {
    const p = { ...xyz(o), x: o.x + sin(o.yaw || 0) * 1.1, z: o.z + cos(o.yaw || 0) * 1.1 };
    if (this.sim) this.w.actor = a;
    this.w.loot.prize(p, grado);
  }
  tick(dt) {
    if (!this.attivo) return;
    this.t = this.stato.seconds;
    if (this.t > this.prossimoGiro) {
      this.prossimoGiro = this.t + 194;
      for (const o of this.lista) {
        if (
          o.aperto &&
          o.aperto + 186 < this.t &&
          !o.evento &&
          !this.membri.some((a) => dist(o, a.s) < 28)
        ) {
          o.aperto = 0;
          o.giro = (o.giro || 0) + 1;
        }
      }
    }
    this.occasioni.tick(dt);
  }
}
