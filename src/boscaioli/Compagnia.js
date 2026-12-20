import { stream } from '../sistemi/bilanciamento.js';
import { BOSCAIOLI, NOMI, indizio, breve } from './Nomi.js';
import { posti, dist, spazio, capo, xyz, mescola, libero } from './Posti.js';
import { guarda, segui, valico } from './Sentieri.js';
import { attiva, ordinario, presenti, benefici, valido } from './Specialita.js';
const { hypot, cos, sin, min, max, round, floor, abs, atan2 } = Math;
const stesso = (a, b, d) =>
  a.layer === b.layer && abs((a.feet ?? a.y) - (b.feet ?? b.y)) < 2.21 && dist(a, b) <= d;
const statoLibero = (o) => o.stato === 'libero';
export const vicinoAlleato = (c, o) => stesso(c.player.s, o, 3.3);
export const servizio = (o) => ['attivo', 'via', 'ko'].includes(o.stato);
const baseHP = (id) => 100 + NOMI[id].grado * 28;
const costo = 25;
const forte = (a, o) => a.active && stesso(a.s, o, 27 + 4 * a.c.run.lv.favore);
const armaCibo = (c) => c.loadout.items.find((id) => c.player.s.mag[id] > 2 || c.loadout.reserve[id] > 1);
const mezzolitro = (r) => (r.idromiele || 0) + (r.cimeli.idromiele || 0);
export function richiesta(o, c) {
  const r = c.run;
  if (o.esito > 0 || o.requisito === 'libero') return 'Chiedi aiuto';
  if (o.requisito === 'aiuto') return 'Offri ' + costo + ' Stefanini';
  if (o.requisito === 'cibo') return 'Offri 2 porzioni di munizioni';
  if (o.requisito === 'salva') return 'Libera da infetti · 8 m';
  if (o.requisito === 'missione')
    return o.incarico ? 'Elimina ' + o.incarico + ' infetti qui vicino' : 'Accetta · elimina 3 infetti';
  if (o.requisito === 'idromiele')
    return mezzolitro(r) ? 'Offri un idromiele' : 'Offri un giro · 45 Stefanini';
  if (o.requisito === 'quiz') return indizio[o.id][0];
  return 'Chiedi aiuto';
}
export class Compagnia {
  constructor(w) {
    this.w = w;
    this.sim = w.sim;
    this.reset();
  }
  reset() {
    this.lista = [];
    this.punti = [];
    this.membri = [];
    this.coda = [];
    this.t = this.serial = this.ord = this.chiama = this.controllo = 0;
    this.sveglia = 32;
    this.scene = null;
    this.energia = 0;
    this.fine = new Map();
    this.reclute = 0;
    this.attiva = false;
  }
  avvia(seed, on = true) {
    this.reset();
    if (!on) return;
    this.attiva = true;
    this.seed = seed;
    this.rnd = stream(seed ^ 31601936);
    this.punti = posti(this.w, seed);
    this.riservato = capo(seed);
    this.borsa = mescola(
      BOSCAIOLI.filter((b) => b.id !== this.riservato && b.id !== 'matteo').map((b) => b.id),
      this.rnd,
    );
    this.w.game.zombies.bosco = this;
    this.aggiornaMembri();
  }
  aggiornaMembri() {
    const w = this.w;
    this.membri = this.sim
      ? this.sim.people.filter((a) => a.p.peer && a.p.loaded)
      : [{ c: w, id: 0, s: w.player.s, active: w.run.hp > 0, life: w.run.hp > 0 ? 'up' : 'dead' }];
  }
  get limite() {
    return this.sim
      ? this.sim.room.settings.allies
      : (this.w.coop?.host.room?.settings?.allies ?? 2 + (this.w.run?.lv.capobranco || 0));
  }
  get attivi() {
    return this.lista.filter((o) => o.stato === 'attivo');
  }
  membro(s) {
    return this.membri.find((a) => a.s === s);
  }
  pilota(o) {
    return this.membri.find((a) => a.id === o.owner && a.active) || this.membri.find((a) => a.active);
  }
  exp(c, n) {
    return c.run.gain(n);
  }
  dopo(o, t, esegui) {
    this.coda.push({ o, quando: this.t + t, esegui });
  }
  avvisa(o, tipo, voce = -1, extra = {}) {
    if (voce >= 0) {
      o.frasi |= 1 << voce;
      o.parla = this.t + 2.38;
    }
    const d = { ...xyz(o), id: o.id, serial: o.serial, tipo, voce, owner: o.owner, ...extra };
    if (this.sim) this.sim.room.event('bosco', d);
    else this.w.comparsa?.segnale(d);
  }
  info(c, line) {
    if (!c) return;
    c.emit('announce', { line });
  }
  nuovo(id, p, libero = false) {
    if (!id || !NOMI[id] || this.lista.some((q) => q.id === id) || id === this.riservato) return;
    const v = NOMI[id],
      tipo = p.tipo || 'attesa';
    const o = {
      ...xyz(p),
      yaw: p.yaw || 0,
      id,
      serial: ++this.serial,
      posto: p.posto || 'Paese',
      tipo,
      casa: xyz(p),
      max: baseHP(id),
      hp: baseHP(id),
      resto: 0,
      totale: 0,
      owner: -1,
      carica: 0,
      stato: 'libero',
      requisito: libero ? 'libero' : v.requisito,
      esito: 0,
      incarico: 0,
      frasi: 0,
      parla: 0,
      visti: new Set(),
      uso: 0,
      fuoco: 0.6,
      turno: 0,
      moto: tipo,
      azione: '',
      tempo: 0,
      fase: 0,
      richiamo: 0,
      tempoSquadra: 0,
      rianimati: 0,
      uccisi: 0,
      cool: 1,
      rilancio: this.t + 2.5,
      creato: this.t,
      segni: 0,
      ultimo: 0,
      variante: 0,
      ordine: this.serial,
      dx: 0,
      dz: 0,
      verso: 1,
    };
    if (p.tipo === 'paura' && !libero) o.requisito = 'salva';
    if (id === 'stefano') {
      // Il cane di Stefano è un accompagnatore, non consuma uno slot della squadra.
      o.cane = { ...xyz(o), id: 'cassano', access: p.access, yaw: o.yaw, moto: 'attesa', tipo: 'segugio' };
    }
    this.lista.push(o);
    return o;
  }
  estrai(p, richiesto) {
    const disponibile = (id) =>
      id && id !== this.riservato && !this.lista.some((q) => q.id === id) && !(this.fine.get(id) > this.t);
    if (disponibile(richiesto)) return richiesto;
    if (this.rnd() < 0.012 && disponibile('matteo')) return 'matteo';
    const facile = p.posto === 'Valeri' && this.t < 10;
    const libero = this.borsa.filter(
      (id) =>
        disponibile(id) &&
        (!facile || NOMI[id].requisito === 'libero') &&
        !this.punti.some((q) => q.id === id && !q.usato && q.scelta < q.caso),
    );
    const id =
      libero.find((id) => this.rnd() < 1 - NOMI[id].grado * 0.126) ||
      libero[0] ||
      this.borsa.find(disponibile);
    if (id) this.borsa.push(...this.borsa.splice(this.borsa.indexOf(id), 1));
    return id;
  }
  genera() {
    const attivi = this.membri.filter((a) => a.active);
    if (!attivi.length || !this.limite) return;
    for (const p of this.punti) {
      if (p.usato || p.dal > this.t) continue;
      const a = attivi.find((q) => q.s.layer === p.layer && dist(q.s, p) < (p.layer ? 34 : 48));
      if (!a) continue;
      const bonus = max(...attivi.map((q) => q.c.run.lv.favore || 0));
      if (p.scelta > p.caso + 0.14 * bonus) continue;
      if (this.lista.some((q) => stesso(q, p, 5)) || this.lista.filter(statoLibero).length >= 10) continue;
      const id = this.estrai(p, p.id);
      if (!id) continue;
      p.usato = true;
      const o = this.nuovo(id, p);
      if (o?.tipo === 'fuga' && this.w.game.zombies.count < 14) this.insegui(o, a, 2);
    }
    // Nuovi arrivi anche in modalità infinita. Sono sempre fuori dalla visuale immediata.
    if (this.t >= this.sveglia) {
      const a = attivi[floor(this.rnd() * attivi.length)],
        s = a.s;
      this.sveglia = this.t + max(29, 57 - this.t / 40) + this.rnd() * 16;
      for (const o of this.lista)
        if (
          statoLibero(o) &&
          this.t - o.creato > 44 &&
          !o.incarico &&
          !o.evento &&
          !attivi.some((a) => dist(a.s, o) < 61)
        )
          o.elimina = true;
      if (this.lista.filter((o) => statoLibero(o) && stesso(o, s, 35) && !o.elimina).length >= 3) return;
      if (this.rnd() > 0.69 + 0.14 * a.c.run.lv.favore) return;
      for (let i = 0; i < 6; i++) {
        const ang = s.yaw + (this.rnd() - 0.5) * 2.9,
          d = 19 + this.rnd() * 14;
        const pos = spazio(
          this.w,
          { ...xyz(s), x: s.x + sin(ang) * d, z: s.z - cos(ang) * d },
          this.lista,
          1.8,
        );
        if (!pos || this.w.notte.dentro(pos.x, pos.z) || this.w.tesori?.vicino?.(pos, 3)) continue;
        const p = { ...pos, tipo: this.rnd() < 0.37 ? 'fuga' : 'passo', posto: 'Sentiero' };
        if (this.nuovo(this.estrai(p), p)) break;
      }
    }
  }
  insegui(o, a, n) {
    const z = this.w.game.zombies;
    for (let i = 0; i < n; i++) {
      const pos = spazio(this.w, { ...xyz(o), x: o.x + 6.4 + i * 1.65, z: o.z + 2.17 }, [], 2.4);
      if (pos && z.count < z.config?.maxActive) z.add(a.s, this.w.game.state.danger, null, pos);
    }
  }

  cerca(c, s, choose) {
    if (!this.attiva || !this.limite) return;
    for (const o of this.lista) {
      if (
        o.evento ||
        this.w.tesori?.missione?.gruppo.includes(o.serial) ||
        !statoLibero(o) ||
        !stesso(o, s, 3.28)
      )
        continue;
      const quiz = o.requisito === 'quiz' && !o.esito ? indizio[o.id] : null;
      const frase = quiz ? 'Rispondi · ' + quiz[s.ads > 0.4 ? 2 : 1] : richiesta(o, c);
      choose(
        { kind: 'bosco', compagno: o, x: o.x, y: o.y, z: o.z, use: () => this.usa(c, s, o) },
        o,
        frase,
        3.27,
        -0.52,
        o.id === 'cassano' ? 0.58 : 1.19,
      );
    }
  }
  scopri(o, a) {
    if (o.visti.has(a.id)) return;
    o.visti.add(a.id);
    a.c.run.stat.incontri++;
    this.avvisa(o, 'incontro', o.parla > this.t ? -1 : 0, { a: a.id });
    o.richiamo = this.t + 18;
  }
  usa(c, s, o, risposta) {
    const a = this.membro(s),
      r = c.run;
    if (
      !a?.active ||
      c.coop ||
      a.c !== c ||
      !this.lista.includes(o) ||
      o.evento ||
      !statoLibero(o) ||
      !stesso(o, s, 3.36) ||
      r.ended ||
      o.ultimo > this.t
    )
      return false;
    this.scopri(o, a);
    o.ultimo = this.t + 0.24;
    const no = (msg) => {
      this.info(c, msg);
      return false;
    };
    if (this.attivi.length >= this.limite)
      return no('Squadra al completo · ' + this.limite + '/' + this.limite);
    if (!o.esito)
      switch (o.requisito) {
        case 'salva':
          if (presenti(c, o, 8).length) return no('Allontana gli infetti nel raggio di 8 m');
          break;
        case 'missione':
          if (!o.incarico) {
            o.incarico = 3;
            this.insegui(o, a, 3);
          }
          return no('Libera la zona · altri ' + o.incarico + ' entro 32 m');
        case 'cibo': {
          const id = armaCibo(c);
          if (id == null) return no('Servono due porzioni di munizioni');
          if (c.loadout.reserve[id] >= 2) c.loadout.reserve[id] -= 2;
          else s.mag[id] -= 2;
          break;
        }
        case 'idromiele':
          if (r.idromiele) r.idromiele--;
          else if (r.cimeli.idromiele) {
            r.cimeli.idromiele--;
            if (!r.cimeli.idromiele) delete r.cimeli.idromiele;
            r.evolvi();
          } else if (!r.economy.pay(45)) return no('Porta l’idromiele o 45 Stefanini');
          break;
        case 'aiuto':
          if (!r.economy.pay(costo)) return no('Servono ' + costo + ' Stefanini');
          break;
        case 'quiz':
          if ((risposta ?? (s.ads > 0.4 ? 1 : 0)) !== indizio[o.id][3]) {
            o.ultimo = this.t + 1.04;
            o.azione = 'risata';
            o.tempo = 1.28;
            return no('«Ma che dici? Riprova!»');
          }
          break;
      }
    return this.recluta(o, a);
  }
  recluta(o, a) {
    if (!statoLibero(o) || !a?.active || this.attivi.length >= this.limite) return false;
    this.scopri(o, a);
    const r = a.c.run;
    o.owner = a.id;
    o.stato = 'attivo';
    o.tempo = 1.56;
    o.azione = 'saluto';
    o.carica = 2.11;
    o.fuoco = 1.74;
    o.turno = ++this.reclute;
    o.totale = o.resto = round(
      NOMI[o.id].durata * (1 + 0.2 * r.lv.sagre + (this.sim ? 0.25 * r.lv.capobranco : 0)),
    );
    o.variante = this.sim ? a.looks?.[o.id] || 0 : this.w.registro?.variante(o.id) || 0;
    this.avvisa(o, 'ingresso', 0);
    r.stat.reclute++;
    r.volti.add(o.id);
    if (r.syn.festa) for (const q of this.membri) if (q.active) q.c.run.heal(45);
    benefici(this);
    return true;
  }
  missioni(d) {
    for (const o of this.lista) {
      if (!statoLibero(o) || !o.incarico || o.layer !== (d.layer || 0) || dist(o, d) > 32) continue;
      if (--o.incarico === 0) {
        o.esito = 1;
        this.avvisa(o, 'riuscito');
      }
    }
  }
  esci(o, ferito = false) {
    o.stato = ferito ? 'ko' : 'via';
    o.resto = 0;
    o.scade = this.t + (ferito ? 3.4 : 7.45);
    o.tempo = ferito ? 1.11 : 1.95;
    o.azione = ferito ? 'caduta' : 'congedo';
    o.ira = 0;
    o.copie = o.sotto = o.sciame = 0;
    this.fine.set(o.id, this.t + 84);
    this.avvisa(o, ferito ? 'ferito' : 'addio', ferito ? -1 : 3);
    this.saluta(o);
    benefici(this);
  }
  saluta(o) {
    let d = 20;
    for (let i = 0; i < 12; i++) {
      const a = o.yaw + Math.PI + i * 0.524;
      const x = o.x + sin(a) * d,
        z = o.z + cos(a) * d;
      const q = spazio(this.w, { ...xyz(o), x, z }, [], 0.46);
      if (q && (o.layer || this.w.passaggi.line(o.x, o.z, q.x, q.z))) {
        o.uscita = q;
        return;
      }
      d = max(4.5, d - 1.41);
    }
  }
  indica(o, c, apri) {
    const q = this.w.tesori?.segnala(o, c, apri);
    if (q) return;
    const oggetto = this.w.loot.all
      .filter((a) => !a.taken && a.layer === o.layer)
      .sort((a, b) => dist(a, o) - dist(b, o))[0];
    if (oggetto) this.avvisa(o, 'pista', -1, { meta: xyz(oggetto), nome: oggetto.name || 'Provviste' });
  }
  libero(o, dt) {
    let v = null,
      d = Infinity;
    for (const a of this.membri) {
      if (!forte(a, o)) continue;
      const h = dist(o, a.s);
      if (h < d) {
        d = h;
        v = a;
      }
      if (h < 4.63 && !o.visti.has(a.id) && vicinoVisibile(a.c, o)) this.scopri(o, a);
    }
    if (!v) return;
    if (this.t >= o.richiamo && this.chiama <= this.t && d >= 4.4) {
      this.avvisa(o, 'voce', 0);
      o.richiamo = this.t + 21 + 6 * this.rnd();
      this.chiama = this.t + 5.5;
    }
    if (d < 4.7) {
      guarda(o, v.s.x, v.s.z, dt);
      if (['passo', 'fuga'].includes(o.tipo)) o.moto = 'attesa';
    } else if (o.tipo === 'passo' || o.tipo === 'fuga') {
      if (o.tipo === 'fuga' && o.pausa > this.t) {
        o.moto = 'guardia';
        return;
      }
      if (!o.passeggio || dist(o.passeggio, o) < 0.59 || o.bloccato > 0.75 || o.stallo > 2.6) {
        if (o.tipo === 'fuga' && o.passeggio) {
          o.pausa = this.t + 3.6;
          o.moto = 'guardia';
        }
        const a = this.rnd() * 6.28;
        o.passeggio = spazio(
          this.w,
          { ...o.casa, x: o.casa.x + sin(a) * 5, z: o.casa.z + cos(a) * 5 },
          [],
          1.16,
        );
        o.stallo = o.bloccato = 0;
      }
      if (o.passeggio) segui(this.w, o, v.c, o.passeggio, dt, 0.32, true);
    }
    if (o.tempo > 0) o.tempo -= dt;
  }
  cura(o, a, dt) {
    const m = this.membri.find(
      (b) => b.life === 'down' && !b.carriedBy && !b.helper && b.s.layer === o.layer && dist(b.s, o) < 13,
    );
    if (!m) {
      o.rianima = 0;
      o.medicato = 0;
      return false;
    }
    if (!stesso(m.s, o, 1.74) || (!o.layer && !this.w.passaggi.line(o.x, o.z, m.s.x, m.s.z))) {
      o.rianima = 0;
      segui(this.w, o, a.c, m.s, dt, 0.86);
      return true;
    }
    o.moto = 'aiuto';
    guarda(o, m.s.x, m.s.z, dt);
    if (o.medicato !== m.id) o.rianima = 0;
    o.medicato = m.id;
    o.rianima = (o.rianima || 0) + dt * (a.c.run.aiuto.soccorso ? 2 : 1);
    if (o.rianima >= 4.3 && this.sim.aid.revive(m, a)) {
      o.rianima = 0;
      o.rianimati++;
      this.avvisa(o, 'soccorso');
    }
    return true;
  }
  minaccia(o, c) {
    let n = 0,
      prima;
    for (const a of c.game.zombies.actors) {
      if (
        !valido(a, o) ||
        dist(a, o) > 1.56 ||
        a.stun ||
        a.honey ||
        a.frozen ||
        (a.birth > 0 && a.birth < 0.4)
      )
        continue;
      if (!c.combat.prodigi.linea(o.x, o.y + 0.85, o.z, a, 2.5)) continue;
      prima ??= a;
      n++;
      if (n >= 4) break;
    }
    if (n) {
      o.hp = max(0, o.hp - ((o.ira > this.t ? 1 : 3) + 2 * n + (prima.boss ? 13 : 0)));
      o.cool = 1.07;
      o.ferita = this.t;
      if (o.hp <= 0) this.esci(o, true);
    } else {
      if (this.t - (o.ferita || 0) > 7) o.hp = min(o.max, o.hp + 2);
      o.cool = 0.61;
    }
  }

  assisti(o, a, dt) {
    const c = a.c;
    o.tempoSquadra += dt;
    o.resto = max(0, o.resto - dt);
    if (o.resto <= 1e-6) {
      this.esci(o);
      return;
    }
    if (!o.avvertito && o.resto <= 10) {
      o.avvertito = true;
      this.avvisa(o, 'avverti', 2);
    }
    o.tempo = max(0, o.tempo - dt);
    o.carica = max(0, o.carica - dt);
    if (o.owner !== a.id) o.owner = a.id;
    if (valico(o, dt)) return;
    if ((o.cool -= dt) <= 0) this.minaccia(o, c);
    if (o.stato !== 'attivo') return;
    if (this.sim && this.cura(o, a, dt)) return;
    const s = a.s,
      r = NOMI[o.id].carattere;
    if (o.tempoSquadra < 1.57) {
      o.moto = 'saluto';
      guarda(o, s.x, s.z, dt);
      return;
    }
    const rx = (o.turno % 2 ? 1 : -1) * (1.56 + 0.55 * floor(((o.turno - 1) % 8) / 2));
    const dx = cos(s.yaw) * rx,
      dz = sin(s.yaw) * rx;
    const avanti = r === 'punta' || r === 'esca' || r === 'fiuto' ? 1.21 : -1.33;
    const p = {
      x: s.x + dx + avanti * sin(s.yaw),
      z: s.z + dz - avanti * cos(s.yaw),
      yaw: s.yaw,
      feet: s.feet,
      layer: s.layer,
      vx: s.vx,
      vz: s.vz,
      climbing: s.climbing,
      traverse: s.traverse,
    };
    let target = !s.layer && liberoVicino(this.w, s, p) ? p : s;
    if ((o.ricerca = (o.ricerca || 0) - dt) <= 0) {
      o.ricerca = 0.24;
      o.preda = null;
      if (['punta', 'esca', 'fiuto'].includes(r) && stesso(s, o, 7))
        o.preda = presenti(c, o, r === 'punta' ? 6 : 3)[0];
    }
    if (o.preda && !o.preda.dead && stesso(s, o.preda, 6.75)) target = o.preda;
    const lato = sgombra(this.w, this.membri, o, s);
    segui(this.w, o, c, lato || target, dt, lato ? 0.19 : target === p ? 0.51 : target === s ? 1.45 : 1.1);
    if (o.edge) return;
    if (o.carica <= 0 && o.tempo <= 0 && o.resto > 2.61) {
      const sempre = ['cassano', 'tiziano', 'matteo', 'npc3', 'niccolo', 'simone', 'atleta'].includes(o.id);
      if (
        sempre ||
        presenti(c, o, 19).length ||
        (r === 'cura' && this.membri.some((m) => m.active && m.c.run.hp < m.c.run.maxHp))
      )
        attiva(this, o, c);
      else o.carica = 0.51;
    }
    ordinario(this, o, c, dt);
    if (o.id === 'stefano' && o.cane && (o.cane.prossimo || 0) < this.t) {
      o.cane.prossimo = this.t + 1.03;
      const a = presenti(c, o.cane, 3)[0];
      if (a) {
        c.combat.prodigi.danno(a, 57, 4, 0.7);
        if (a.dead) o.uccisi++;
        o.cane.morso = this.t + 0.68;
      }
    }
  }
  // Un richiamo cambia la direzione dei soli infetti che possono raggiungerlo.
  devia(a) {
    const b = this.esca;
    if (!b || a.boss || a.edge || b.layer !== a.layer || dist(a, b) > 15 || b.stato !== 'attivo')
      return false;
    if (this.t >= b.ira || (!a.layer && !this.w.passaggi.line(a.x, a.z, b.x, b.z))) return false;
    a.tx = b.x;
    a.tz = b.z;
    return true;
  }
  tick(dt) {
    if (!this.attiva) return;
    this.t += dt;
    this.aggiornaMembri();
    if ((this.controllo -= dt) <= 0) {
      this.controllo = 0.53;
      this.genera();
    }
    const sim = this.sim,
      primo = sim?.world.actor,
      fonte = sim?.source;
    this.esca = null;
    for (const o of this.lista) {
      const a = this.pilota(o);
      if (!a) continue;
      if (sim) {
        sim.world.actor = sim.source = a;
      }
      if (o.stato === 'libero') {
        if (!(o.evento && this.w.tesori?.missione?.id === 'scorta' && this.w.tesori.missione.stadio))
          this.libero(o, dt);
      } else if (o.stato === 'attivo') this.assisti(o, a, dt);
      else {
        if (o.scade <= this.t) o.elimina = true;
        o.tempo = max(0, o.tempo - dt);
        if (o.tempo === 0 && o.uscita && o.stato === 'via') segui(this.w, o, a.c, o.uscita, dt, 0.26, true);
      }
      if (o.cane) {
        if (o.stato !== 'libero' || dist(a.s, o) < 28) {
          const p = { ...xyz(o), x: o.x - 0.87 * cos(o.yaw), z: o.z + 0.87 * sin(o.yaw), yaw: o.yaw };
          segui(this.w, o.cane, a.c, liberoVicino(this.w, o, p) ? p : o, dt, 0.54);
        }
      }
      if (o.ira > this.t) this.esca = o;
    }
    for (let i = this.coda.length - 1; i >= 0; i--) {
      const q = this.coda[i];
      if (q.quando > this.t) continue;
      this.coda.splice(i, 1);
      const a = this.pilota(q.o);
      if (!a || q.o.stato !== 'attivo') continue;
      if (sim) sim.world.actor = sim.source = a;
      q.esegui();
    }
    if (sim) {
      sim.world.actor = primo;
      sim.source = fonte;
    }
    if (this.lista.some((o) => o.elimina)) this.lista = this.lista.filter((o) => !o.elimina);
    benefici(this);
  }
}
// Un alleato che si trova tra il tiratore e il bersaglio si sposta sul
// fianco più vicino. Il lato rimane stabile durante il passo, anche se il
// giocatore gira di colpo. Non si forza mai il passaggio attraverso un muro.
function sgombra(w, membri, o, s) {
  if (o.layer !== s.layer || s.climbing || s.traverse) return;
  for (const a of membri) {
    const q = a.s;
    if (!a.active || o.layer !== q.layer || abs(o.y - q.feet) > 1.8) continue;
    const x = o.x - q.x,
      z = o.z - q.z;
    if (x * x + z * z > 15) continue;
    const f = sin(q.yaw),
      g = cos(q.yaw),
      avanti = x * f - z * g,
      lato = x * g + z * f;
    if (avanti < -0.55 || abs(lato) > 0.85 + max(0, avanti) * 0.077) continue;
    const verso = abs(lato) > 0.13 ? Math.sign(lato) : o.turno % 2 ? 1 : -1;
    for (const k of [verso, -verso, 0]) {
      const distanza = k ? max(0.18, avanti - 0.28) : -1.63;
      const dx = k * (1.5 + max(0, avanti) * 0.1);
      const p = {
        x: q.x + dx * g + f * distanza,
        z: q.z + dx * f - g * distanza,
        layer: q.layer,
        feet: q.feet,
        yaw: q.yaw,
        vx: q.vx,
        vz: q.vz,
      };
      if (!libero(w, p.x, p.z, q.layer, q.feet)) continue;
      if (q.layer === 0 && !w.passaggi.line(o.x, o.z, p.x, p.z)) continue;
      if (q.layer === -1 && !w.under.line(o, p)) continue;
      if (q.layer === 1 && !a.c.paths.roofLine(o.x, o.z, p.x, p.z)) continue;
      return p;
    }
  }
}
function liberoVicino(w, s, p) {
  return !p.layer && w.passaggi.line(s.x, s.z, p.x, p.z) && !w.passaggi.blocked(p.x, p.z);
}
function vicinoVisibile(c, o) {
  const s = c.player.s;
  if (s.layer < 0) return c.under.line(s, o);
  if (s.layer > 0) return c.paths.roofLine(s.x, s.z, o.x, o.z);
  return (
    c.paths.passaggi?.line(s.x, s.z, o.x, o.z) !== false &&
    !c.interactions.between({ x: s.x, z: s.z, y: s.feet, layer: s.layer }, o)
  );
}
