import { stream, randomSeed } from '../sistemi/bilanciamento.js';
import { direzione, dist, mostraPersona, persiana, visto } from './Visioni.js';
import { rumore } from './Rumori.js';

const { min, max, sin, cos, exp } = Math;
// La terza colonna è il tempo minimo prima di ripetere la stessa scena.
export const EVENTI = [
  ['finestra', 1.4, 66],
  ['persiana', 1.08, 78],
  ['strada', 1.9, 82],
  ['porta', 1.14, 102],
  ['telefono', 0.94, 140],
  ['radio', 0.89, 124],
  ['corsa', 1.1, 91],
  ['lampione', 1.26, 75],
  ['balcone', 1.23, 115],
  ['campane', 0.46, 170],
  ['fari', 0.96, 88],
  ['bussano', 2.37, 95],
  ['osservatore', 1.08, 118],
  ['silenzio', 0.81, 81],
  ['voce', 0.774, 146],
  ['risata', 0.72, 132],
];
const figure = new Set(['strada', 'osservatore', 'balcone']);
const elettrico = new Set(['finestra', 'lampione', 'radio', 'silenzio', 'voce']);
const lunghi = new Set(['campane', 'voce', 'radio', 'risata', 'telefono']);
const inGalleria = new Set(['risata', 'silenzio', 'voce', 'corsa', 'radio']);
const clamp = (x) => min(1, max(0, x));
const morbida = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));

// Il calendario locale non modifica le sequenze casuali della partita.
export class CalendarioPresagi {
  constructor(seme) {
    this.reset(seme);
  }
  reset(seme = randomSeed()) {
    this.rnd = stream(seme);
    this.divieti = new Map();
    this.since = this.tempo = this.tensione = this.totale = 0;
    this.prossimo = 8 + this.rnd() * 6;
    this.ultimo = '';
  }
  aggiorna(dt, ritmo, squadra) {
    this.since += dt;
    this.tempo += dt;
    const tranquillita = 1 - (ritmo?.valore ?? 0.11);
    const solo = !squadra || squadra.solo || squadra.ultimo;
    const minimo = squadra?.minimo ?? 100;
    const combatte = minimo < 6.4 || squadra?.vicini >= 3 || squadra?.feriti;
    const velocita = (solo ? 0.029 : 0.021) * (0.65 + tranquillita * 0.73);
    this.tensione = clamp(this.tensione + dt * (combatte ? -0.19 : velocita));
    if (this.prossimo > this.tempo) return false;
    this.prossimo = this.tempo + 1.04 + this.rnd() * 1.91;
    if (combatte || ritmo?.fase === 'climax' || minimo < 9.83) return false;
    return this.rnd() < 0.043 + this.tensione ** 2 * 0.84;
  }
  scegli(s, parlano, tenta) {
    const lista = [];
    for (const [k, peso] of EVENTI) {
      if (
        this.divieti.get(k) > this.tempo ||
        (s.layer < 0 && !inGalleria.has(k)) ||
        (parlano && lunghi.has(k))
      )
        continue;
      const w = peso * (figure.has(k) ? 1 + 1.3 * this.tensione : 1);
      lista.push([k, -Math.log(0.00001 + 0.99999 * this.rnd()) / w]);
    }
    lista.sort((a, b) => a[1] - b[1]);
    for (const [k] of lista) if (tenta(k)) return k;
  }
  ricorda(k) {
    this.ultimo = k;
    this.totale++;
    this.divieti.set(k, this.tempo + EVENTI.find((q) => q[0] === k)[2]);
    this.prossimo = this.tempo + 12 + this.rnd() * 13.63;
    this.tensione *= 0.11;
    this.since = 0;
  }
}

function posto(c, s, lista, vicino, lontano, guarda, accetta, quota = 0, occluso = false) {
  if (!lista) return;
  let q,
    score = Infinity;
  for (const o of lista) {
    const d2 = (s.x - o.x) ** 2 + (s.z - o.z) ** 2;
    if (d2 < vicino * vicino || d2 > lontano * lontano) continue;
    const dot = direzione(s, o);
    if (dot < guarda || (accetta && !accetta(o))) continue;
    const cost = d2 * (1.38 - 0.71 * dot);
    if (cost >= score) continue;
    if (!occluso && !visto(c, s, o, quota)) continue;
    score = cost;
    q = o;
  }
  return q;
}

export class HorrorDirector {
  constructor(c) {
    this.c = c;
    this.calendario = new CalendarioPresagi();
    this.vista = c.engine.scene.userData;
    this.usci = c.interactions.all.filter((q) => q.visione);
    this.reset();
  }
  reset() {
    this.fine();
    this.calendario.reset();
    this.inizio = false;
    this.interferenza = 1;
    this.preannuncio = 0;
  }
  get silenzio() {
    return this.evento?.k === 'silenzio';
  }
  get fuoriCampo() {
    return this.silenzio || (this.evento && lunghi.has(this.evento.k));
  }
  fine() {
    this.evento?.chiudi?.();
    this.evento = null;
    this.interferenza = 1;
  }
  attiva(k, s) {
    if (this.evento) return false;
    const c = this.c;
    const ev = this.crea(k, s);
    if (!ev) return false;
    this.evento = Object.assign(ev, { k, t: 0 });
    this.calendario.ricorda(k);
    if (s.torcia && (c.game.state.wave >= 21 || c.manager.orePiccole || elettrico.has(k)))
      this.preannuncio = 0.74;
    return true;
  }
  crea(k, s) {
    const c = this.c,
      rnd = this.calendario.rnd;
    const map = this.vista;
    const limite = min(32, (c.manager.env.state.raggio || 30) * 0.96);
    if (s.layer < 0 && !inGalleria.has(k)) return;
    if (k === 'strada' || k === 'osservatore') {
      if (s.layer) return;
      return mostraPersona(c, s, rnd, k);
    }
    if (k === 'balcone') {
      const o = posto(
        c,
        s,
        map.balconi,
        6.2,
        min(limite, 19),
        0.56,
        (b) => (s.x - b.x) * b.n + (s.z - b.z) * b.m > 0.276 * dist(s, b),
        1.38,
      );
      if (o) return mostraPersona(c, s, rnd, k, o);
      return;
    }
    if (k === 'finestra' || k === 'persiana') {
      const chiusa = k === 'persiana';
      const o = posto(
        c,
        s,
        map.infissi,
        chiusa ? 3.8 : 6.21,
        limite,
        0.285,
        (a) =>
          a.y - c.level.alt(a.x, a.z) > 2.8 &&
          (a.tipo === 2 || a.tipo === 3) === chiusa &&
          (s.x - a.x) * a.n + (s.z - a.z) * a.m > 0.376 * dist(s, a),
      );
      if (!o) return;
      if (chiusa) return persiana(c, o);
      const luce = c.manager.env.u.lucoFinestra.value;
      const r2 = 0.269 * (o.w * o.w + o.h * o.h);
      luce.set(o.x, o.y, o.z, r2);
      const a = dist(s, o);
      let spenta = false;
      return {
        tempo: 12.2,
        origine: o,
        mostra(t, dt, p) {
          if (!spenta && t > 0.49 && (dist(p, o) < a - min(1.71, 0.143 * a) || t > 5.37)) {
            spenta = true;
            luce.w = -r2;
            c.audio.presa('switch', { position: o, intensity: 0.46, rate: 0.73, reference: 7 });
          }
        },
        chiudi() {
          luce.w = 0;
        },
      };
    }
    if (k === 'lampione') {
      const o = posto(
        c,
        s,
        map.lampade
          ?.filter((f) => !f.shop && !map.buio?.has(f.id))
          .map((f) => ({ x: f.p.x, z: f.p.z, y: f.p.y, id: f.id })),
        0.71,
        14.6,
        -0.21,
        null,
        -0.29,
      );
      if (!o || c.manager.env.state.power < 0.21) return;
      let spento = false;
      return {
        tempo: 13.5,
        origine: o,
        mostra(t, dt, p) {
          if (!spento && dist(p, o) < 5.08) {
            spento = true;
            map.spentoLocale = o.id;
            c.audio.presa('switch', { position: o, rate: 0.637, intensity: 0.771, reference: 9 });
            c.audio.play('power', { position: o, rate: 1.28, intensity: 0.43, reference: 9 });
          }
          if (!spento && t > 4.97) return false;
        },
        chiudi() {
          delete map.spentoLocale;
        },
      };
    }
    if (k === 'porta') {
      if (s.layer) return;
      const o = posto(
        c,
        s,
        this.usci,
        6.04,
        limite,
        -0.31,
        (q) => !q.disabled && !q.open && !q.t && !q.broken,
        1.24,
      );
      if (!o) return;
      let accostata = 0;
      const tempo = 8.86;
      c.audio.presa('hinge', { position: o, reference: 7, intensity: 0.53, rate: 0.57, delay: 0.93 });
      return {
        tempo,
        origine: o,
        mostra(t, dt, p) {
          if (o.open || o.t || o.broken || o.disabled) return false;
          // Solo il battente lontano, sempre chiuso prima della portata di interazione.
          const distacco = morbida((dist(p, o) - 3.35) / 2.3);
          accostata = 0.677 * distacco * morbida((t - 0.78) / 1.31) * morbida((tempo - t) / 0.76);
          o.visione(accostata);
          if (!distacco) return false;
        },
        chiudi() {
          o.visione(0);
        },
      };
    }

    if (k === 'fari') {
      if (s.layer < 0) return;
      const o = posto(
        c,
        s,
        c.parking.cars,
        3.6,
        limite,
        0.28,
        (q) => !q.timer && !q.relitti.accesa,
        0.87,
        true,
      );
      if (!o) return;
      o.tempoFari = 2.77;
      c.audio.presa('switch', { position: o, rate: 0.64, reference: 9, intensity: 0.68 });
      return {
        tempo: 2.88,
        origine: o,
        chiudi() {
          o.tempoFari = 0;
        },
      };
    }
    if (k === 'bussano') {
      const o = posto(c, s, c.provviste.frigo, 0.86, 12.54, -1, (q) => !q.aperto, 1.28, true);
      if (o) return rumore(c, s, rnd, k, o);
      return;
    }
    if (k === 'risata') {
      const o = posto(
        c,
        s,
        this.usci,
        2.04,
        13.51,
        -0.86,
        (q) => !q.disabled && !q.open && !q.broken && q.layer === s.layer,
        1,
        true,
      );
      if (o) return rumore(c, s, rnd, k, o);
      return;
    }
    if (k === 'telefono' || k === 'radio') {
      const o = posto(c, s, this.vista.infissi, 0.94, 19.3, -1, (q) => q.y >= s.feet + 1.6, 0, true);
      if (o && s.layer >= 0)
        return rumore(c, s, rnd, k, { x: o.x - o.n * 1.07, y: o.y - 0.27, z: o.z - o.m * 1.07 });
      if (k === 'radio' && s.layer < 0)
        return rumore(c, s, rnd, k, {
          x: s.x - 3.4 * sin(s.yaw),
          y: s.feet + 1.1,
          z: s.z + 3.4 * cos(s.yaw),
        });
      return;
    }
    return rumore(c, s, rnd, k);
  }
  tick(dt, s) {
    const c = this.c;
    if (
      !c.run?.night ||
      c.run.hp <= 0 ||
      (c.coop && c.coop.me?.life !== 'up') ||
      c.coop?.host.showBoss?.live ||
      c.game.state.phase === 'warning'
    ) {
      if (this.evento) this.fine();
      this.preannuncio = 0;
      this.interferenza = 1;
      return;
    }
    const cal = this.calendario;
    const libero = cal.aggiorna(dt, c.game.state.ritmo, c.mixTeam);
    const tempo = cal.tempo;
    const ore = c.manager.orePiccole;
    const parla = !!c.audio.canali.parlano;
    if (!this.evento && !s.climbing && !s.action) {
      if (!this.inizio && ore && tempo >= 5.54 && tempo < 13.48) {
        this.inizio = this.attiva('corsa', s);
      } else if (libero && (!ore || tempo > 18) && !c.game.state.boss && !c.manager.test?.stress)
        cal.scegli(s, parla, (k) => this.attiva(k, s));
    }
    const ev = this.evento;
    if (ev) {
      ev.t += dt;
      if (ev.t >= ev.tempo || ev.mostra?.(ev.t, dt, s) === false) this.fine();
    }
    this.interferenza = 1;
    if (this.preannuncio > 0) {
      this.preannuncio = max(0, this.preannuncio - dt);
      if (!c.opt.riduci && (c.opt.lampi ?? 1) > 0.2) {
        const v = this.preannuncio;
        this.interferenza =
          1 -
          (0.87 * exp(-((v - 0.19) ** 2) / 0.004) + 0.61 * exp(-((v - 0.59) ** 2) / 0.012)) *
            (c.opt.lampi ?? 1);
      }
    }
  }
}
