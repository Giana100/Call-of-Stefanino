import { stream } from '../sistemi/bilanciamento.js';
import { CAMPO, dist, xyz, spazio, mescola, tetti, negozio, quota } from '../boscaioli/Posti.js';
import { segui } from '../boscaioli/Sentieri.js';
import { presenti } from '../boscaioli/Specialita.js';
import { colloca, crocevia } from './Nascondigli.js';

const { min, max, abs, sin, cos, floor, PI } = Math;
export const INCARICHI = [
  ['difesa', 'L’ultimo tavolino', 'Difendi il Valeri per 60 s', 139, 'carta'],
  [
    'corrente',
    'Salta il contatore',
    'Riattiva il quadro elettrico',
    104,
    'potenza',
    'corrente',
    'Ripristina la corrente',
  ],
  ['consegna', 'Il pacco fantasma', 'Ritrova la consegna', 116, 'arma', 'pacco', 'Recupera la consegna'],
  ['scorta', 'L’edizione della sera', 'Accompagna il superstite all’edicola', 231, 'amico'],
  [
    'cofanetto',
    'Sotto chiave',
    'Apri il cofanetto maledetto',
    105,
    'reliquia',
    'maledetto',
    'Apri · maledizione 18 s',
  ],
  ['sotto', 'Quelli di sotto', 'Resisti nei tunnel per 90 s', 201, 'carta'],
  ['alto', 'Guardia sui tetti', 'Raggiungi il punto sopraelevato', 112, 'potenza'],
  [
    'ingrediente',
    'Il re del bosco',
    'Recupera il porcino leggendario',
    123,
    'reliquia',
    'fungo',
    'Raccogli il porcino',
  ],
  ['proteggi', 'Nessuno resta indietro', 'Difendi i superstiti per 40 s', 143, 'amico'],
  ['campana', 'A festa', 'Tira la corda a San Pietro', 168, 'arma'],
  ['caccia', 'Caccia grossa', 'Sconfiggi un miniboss', 151, 'carta'],
  [
    'frigo',
    'Catena del freddo',
    'Salva il frigo prima che si rompa',
    69,
    'reliquia',
    'frigo',
    'Metti in salvo le provviste',
  ],
  ['libera', 'Dietro le sbarre', 'Libera il prigioniero dagli infetti', 132, 'amico'],
].map(([id, nome, testo, limite, premio, tipo, prompt]) => ({
  id,
  nome,
  testo,
  limite,
  premio,
  tipo,
  prompt,
}));
export const ATTIVITA = Object.fromEntries(INCARICHI.map((o) => [o.id, o]));
export const PREMI = {
  arma: 'Arma DISPENSA',
  reliquia: 'Cimelio leggendario',
  amico: 'Aiuto di un Boscaiolo',
  potenza: 'Danni ×2 per 28 s',
  carta: 'Mano speciale',
};
const libero = (o) => o.stato === 'libero';
const persone = ['libera', 'scorta', 'proteggi'];
const terra = (w, q) => ({ x: q.x, y: q.top ?? w.level.alt(q.x, q.z), z: q.z, layer: 0 });
function piuVicini(elenco, p, n, rnd) {
  const a = elenco.slice().sort((a, b) => dist(a, p) - dist(b, p));
  return a[floor(rnd() * min(a.length, n))];
}
export class Occasioni {
  constructor(t) {
    this.tes = t;
    this.w = t.w;
  }
  reset() {
    this.attuale = null;
    this.prossima = 0;
    this.serie = 0;
    this.lista = [];
    this.riparato = false;
    this.riservata = false;
    this.accese = 0;
  }
  avvia(seed) {
    this.rnd = stream(seed ^ 4938101);
    this.prossima = 15 + this.rnd() * 8;
  }
  get vivi() {
    return this.tes.membri.filter((a) => a.active);
  }
  invia(tipo, m, extra = {}) {
    this.tes.trasmetti({ tipo, id: m.id, ...xyz(m.p), ...extra });
  }
  prepara() {
    const T = this.tes;
    this.lista = mescola(
      INCARICHI.filter((d) => d.id !== 'corrente' && (!persone.includes(d.id) || T.e.limite)).map(
        (d) => d.id,
      ),
      this.rnd,
    );
  }
  prossimo(a) {
    const t = this.tes.t;
    if (!this.riparato && t >= 354 && t < 478) return 'corrente';
    if (!this.lista.length) this.prepara();
    // Distanze plausibili nelle prime battute, poi l'intero paese.
    const k = this.lista.findIndex((id) => {
      if (persone.includes(id) && !this.tes.e.limite) return false;
      if (t < 125 && ['scorta', 'sotto', 'caccia'].includes(id)) return false;
      if (id === 'difesa' && dist(a.s, CAMPO) > 225) return false;
      if (id === 'campana' && dist(a.s, this.w.props.bells[0]) > 331) return false;
      if (id === 'caccia' && (this.w.game.state.phase !== 'hunt' || this.w.game.atteso < t + 48))
        return false;
      if (id === 'scorta' && dist(a.s, negozio(this.w, 'edicola')) > 462) return false;
      return true;
    });
    if (k < 0) {
      this.prepara();
      return 'consegna';
    }
    return this.lista.splice(k, 1)[0];
  }
  obiettivo(s, spalla, tipo) {
    const T = this.tes,
      rnd = this.rnd,
      w = this.w;
    const a = tipo === 'corrente' ? 16 : tipo === 'frigo' ? 21 : 28;
    for (let i = 0; i < 16; i++) {
      const ang = s.yaw + (rnd() - 0.5) * (i < 5 ? 2.05 : 2 * PI);
      const d = a + rnd() * (a * 0.78 + min(T.t / 23, 33));
      const p = { x: s.x + d * sin(ang), z: s.z - d * cos(ang), layer: 0 };
      if (!tipo) {
        const q = spazio(w, p, [...T.lista, ...T.e.lista, ...spalla], 3.24, 0.48);
        if (q && !w.notte.dentro(q.x, q.z)) return q;
      } else {
        const q = colloca(w, p, tipo, [...T.lista, ...T.e.lista], rnd, s);
        if (q && !w.notte.dentro(q.x, q.z)) return q;
      }
    }
  }
  inizia(id, a = this.vivi[0]) {
    if (this.attuale || !a?.active) return false;
    const T = this.tes,
      w = this.w,
      s = a.s,
      t = T.t,
      e = T.e,
      v = ATTIVITA[id];
    if (!v) return false;
    const m = {
      id,
      serial: ++this.serie,
      partenza: t,
      fine: t + v.limite,
      tempo: 0,
      onda: t,
      prova: t,
      gruppo: [],
      prompt: v.prompt,
      stadio: 0,
      hp: 100,
    };
    if (v.tipo) {
      const p = this.obiettivo(s, [], v.tipo);
      if (!p) return false;
      const o = T.aggiungi({ ...p, evento: true });
      m.p = xyz(o);
      m.cassa = o.serial;
      if (id === 'corrente') this.riparato = true;
    } else if (persone.includes(id)) {
      if (!e.limite) return false;
      const primo = this.obiettivo(s, []);
      if (!primo) return false;
      const gruppo = [primo];
      if (id === 'proteggi') {
        const altro = spazio(
          w,
          { x: primo.x + 1.88, z: primo.z - 0.83, layer: 0 },
          [...T.lista, ...e.lista, primo],
          3.5,
        );
        if (!altro) return false;
        gruppo.push(altro);
      }
      const q = [];
      for (const p of gruppo) {
        const o = e.nuovo(
          e.estrai(p),
          { ...p, tipo: id === 'scorta' ? 'attesa' : 'paura', posto: 'Soccorso' },
          true,
        );
        if (!o) {
          for (const x of q) e.lista.splice(e.lista.indexOf(x), 1);
          return false;
        }
        o.evento = true;
        o.requisito = 'libero';
        o.esito = 1;
        m.gruppo.push(o.serial);
        q.push(o);
      }
      m.p = xyz(primo);
      if (id === 'scorta') {
        const p = negozio(w, 'edicola', 3.51);
        m.meta = spazio(w, p, [], 3.26) || terra(w, p);
        m.fine += max(0, (dist(primo, p) - 250) / 3);
      }
    } else if (id === 'difesa') m.p = terra(w, CAMPO);
    else if (id === 'sotto') {
      const z = piuVicini(w.under.portals, s, 1, this.rnd);
      m.p = terra(w, z);
    } else if (id === 'alto') {
      const scale = tetti(w, s);
      for (const l of mescola(scale.slice(0, 7), this.rnd)) {
        const h = l.hi,
          p = spazio(w, { ...h, x: h.x - 2 * l.n, z: h.z - 2 * l.m }, T.lista, 2.6, 0.21);
        if (!p) continue;
        m.p = xyz(p);
        m.base = xyz(l.lo);
        break;
      }
      if (!m.p) return false;
    } else if (id === 'campana') m.p = xyz(w.props.bells[0]);
    else if (id === 'caccia') {
      const b = w.game.state.boss;
      if (w.game.state.phase === 'warning' || b?.ruolo === 'finale') return false;
      if (!b) w.game.summon('specchio', s);
      m.p = xyz(w.game.state.boss || s);
      m.precedenti = w.game.defeated;
    }
    if (!m.p) return false;
    // L'incarico non si sovrappone all'intervento sul quadro elettrico.
    if (t < 308 && m.fine > 355 && id !== 'corrente' && 355 - t > 100) m.fine = 355;
    m.fine += min(110, max(0, dist(m.p, s) - 135) * 0.29);
    this.attuale = m;
    this.invia('inizio', m);
    return true;
  }

  presenti(m) {
    return this.tes.e.lista.filter((o) => m.gruppo.includes(o.serial));
  }
  cerca(c, s, choose) {
    const m = this.attuale;
    if (!m || !m.gruppo.length || m.stadio > 0) return;
    const o = this.presenti(m)[0];
    if (!o || !crocevia(o, s) || dist(s, o) > 3.2) return;
    const label =
      m.id === 'libera'
        ? 'Libera il prigioniero'
        : m.id === 'proteggi'
          ? 'Proteggi il gruppo'
          : 'Inizia la scorta';
    choose({ kind: 'incarico', ...xyz(o), use: () => this.intervieni(c) }, o, label, 3.13, -0.78, 1.12);
  }
  intervieni(c) {
    const m = this.attuale,
      a = this.tes.attore(c);
    if (c.coop || !m || !a || !m.gruppo.length || m.stadio > 0) return false;
    const o = this.presenti(m)[0];
    if (!o || dist(o, a.s) > 3.3 || !crocevia(o, a.s)) return false;
    this.tes.e.scopri(o, a);
    if (m.id === 'libera') {
      const vicini = presenti(c, o, 7.5);
      if (!m.allarme) this.sveglia(m, o, a, 3);
      if (vicini.length || presenti(c, o, 8.3).length) {
        c.emit('announce', { line: 'Libera un raggio di 8 m intorno al prigioniero' });
        return false;
      }
      return this.concludi(a);
    }
    m.stadio = 1;
    m.guida = a.id;
    if (m.id === 'scorta') {
      m.p = m.meta;
      o.tipo = 'attesa';
      o.moto = 'passo';
      m.fine = max(m.fine, this.tes.t + dist(o, m.p) / 3.1 + 40);
    }
    for (const q of this.presenti(m)) this.tes.e.scopri(q, a);
    this.invia('preso', m);
    return true;
  }
  sveglia(m, q, a, n) {
    m.allarme = true;
    m.onda = this.tes.t + 11;
    this.tes.e.insegui(q, a, n);
    this.w.game.zombies.director.signal(q, 46, 'richiamo', 6);
  }
  concluso(c, esito) {
    const m = this.attuale;
    if (!m) return false;
    const T = this.tes,
      gruppo = this.presenti(m);
    this.attuale = null;
    if (m.cassa) {
      const o = T.lista.find((o) => o.serial === m.cassa);
      if (o) {
        o.scadenza = T.t + 3.25;
        o.rotto = !esito;
        o.aperto = max(0.001, T.t);
        if (o.rotto && m.id === 'frigo') this.w.game.zombies.director.signal(o, 39, 'richiamo', 5);
      }
    }
    for (const o of gruppo) {
      o.evento = false;
      if (!libero(o)) continue;
      if (esito) {
        o.moto = o.tipo = 'attesa';
        o.esito = 1;
        o.hp = o.max;
      } else T.e.esci(o, false);
    }
    this.prossima = T.t + 14 + this.rnd() * 12;
    if (!esito || !c) {
      this.invia('perso', m);
      return false;
    }
    const v = ATTIVITA[m.id],
      a = c;
    const xp = 31 + min(152, floor(T.t / 8)),
      monete = 32 + floor(this.rnd() * 21);
    // L'esperienza è comune e deve entrare una sola volta nel contatore.
    a.c.run.gain(xp);
    for (const q of this.vivi) {
      const r = q.c.run;
      r.stat.eventi++;
      r.stat.premi++;
      r.diary?.inc('events');
      r.credito(monete);
      if (v.premio === 'carta') r.pending.push({ special: true, level: r.level });
      if (v.premio === 'potenza') r.timer('power', 28);
      if (v.premio === 'reliquia') {
        if (!r.oggetto('ciondolo') && !r.oggetto('santino')) r.freeRolls++;
      }
    }
    if (v.premio === 'arma') T.arma({ ...xyz(a.s), yaw: PI - a.s.yaw }, a, 4);
    if (v.premio === 'amico') {
      const q = gruppo.find(libero);
      if (!q || !T.e.recluta(q, a)) a.c.run.timer('power', 20);
    }
    this.invia('riuscito', m, { xp, monete });
    return true;
  }
  concludi(a) {
    return this.concluso(a, true);
  }
  fallisci() {
    return this.concluso(null, false);
  }
  suona(s) {
    const m = this.attuale;
    if (m?.id !== 'campana') return;
    const a = this.vivi.find((a) => a.s === s);
    if (a && dist(a.s, m.p) < 4 && a.s.layer === 0) this.concludi(a);
  }
  tick(dt) {
    const T = this.tes,
      t = T.t,
      w = this.w,
      m = this.attuale;
    for (let i = T.lista.length - 1; i >= 0; i--) {
      const o = T.lista[i];
      if (o.scadenza && o.scadenza <= t) T.togli(o);
    }
    if (!m) {
      if (
        t < this.prossima ||
        T.stato.phase === 'warning' ||
        (t >= 869 && t <= 905) ||
        (T.stato.finale && !T.stato.scelta) ||
        T.stato.scelta === 1
      )
        return;
      const vivi = this.vivi;
      if (!vivi.length) return;
      const a = vivi[floor(this.rnd() * vivi.length)];
      if (!this.inizia(this.prossimo(a), a)) this.prossima = t + 3;
      return;
    }
    if (t >= m.fine) {
      this.fallisci();
      return;
    }
    if (T.stato.scelta === 1) {
      this.fallisci();
      return;
    }
    const vivi = this.vivi;
    const qui = (p, r = 4) =>
      vivi.find((a) => a.s.layer === p.layer && dist(a.s, p) <= r && abs(a.s.feet - p.y) < 2.5);
    let a;
    switch (m.id) {
      case 'difesa':
        a = qui(m.p, 16);
        m.stadio = a ? 1 : 0;
        if (a) {
          m.tempo += dt;
          if (t >= m.onda) this.sveglia(m, m.p, a, 2);
          if (m.tempo >= 60 - 1e-6) this.concludi(a);
        }
        break;
      case 'sotto':
        a = vivi.find((b) => b.s.layer === -1);
        m.stadio = a ? 1 : 0;
        if (a) {
          m.tempo += dt;
          if (t >= m.onda) this.sveglia(m, xyz(a.s), a, 2);
          if (m.tempo >= 90 - 1e-6) this.concludi(a);
        } else m.tempo = 0;
        break;
      case 'alto':
        a = qui(m.p, 3.25);
        if (a && !a.s.climbing) this.concludi(a);
        break;
      case 'caccia': {
        const capo = w.game.zombies.actors.find(
          (b) => b.boss && !b.echo && b.ruolo !== 'finale' && !b.dead,
        );
        if (capo) m.p = xyz(capo);
        if (w.game.defeated > m.precedenti && vivi.length) this.concludi(vivi[0]);
        break;
      }
      case 'frigo': {
        const danni = w.game.zombies.actors.some((q) => !q.dead && q.layer === 0 && dist(q, m.p) < 1.92);
        m.hp = max(0, m.hp - dt * (1.44 + (danni ? 3.18 : 0)));
        if (!m.hp) this.fallisci();
        break;
      }
      case 'proteggi':
      case 'libera':
      case 'scorta': {
        const gruppo = this.presenti(m);
        if (!gruppo.length || gruppo.some((o) => !libero(o))) return this.fallisci();
        const o = gruppo[0];
        if (!m.stadio) {
          a = qui(m.p, 19);
          if (a && m.id === 'libera' && !m.allarme) this.sveglia(m, o, a, 3);
          break;
        }
        a = vivi.find((q) => q.id === m.guida) || vivi[0];
        if (!a) return;
        for (const q of gruppo) if ((q.cool -= dt) <= 0) T.e.minaccia(q, a.c);
        if (gruppo.some((q) => q.hp <= 0)) return this.fallisci();
        m.hp = floor(min(...gruppo.map((o) => (100 * o.hp) / o.max)));
        if (m.id === 'proteggi') {
          const v = qui(m.p, 19);
          if (v) {
            m.tempo += dt;
            if (t >= m.onda) this.sveglia(m, m.p, v, 3);
            if (m.tempo >= 40 - 1e-6) this.concludi(v);
          }
        } else {
          m.guida = a.id;
          segui(w, o, a.c, a.s, dt, 1.41);
          if (o.layer === 0 && dist(o, m.p) < 5.3 && qui(m.p, 5.6)) this.concludi(a);
        }
        break;
      }
    }
  }
}
