import { Ray } from 'three';
import { Bancali, frigo } from '../dispensa/Bancali.js';
import { FAMIGLIE, famiglia, capienza } from '../dispensa/Scorte.js';
import { oggetto } from '../suono/Dispensa.js';
import { EQUIPMENT } from './Dispensa.js';
import { placeNear } from './InteractionManager.js';
import { stream } from './bilanciamento.js';
import { V, distance2 } from './Scena.js';

const { abs, min, max, floor, round, atan2 } = Math;
const etichette = {
  cassetta: 'Cassetta condivisa',
  pacco: 'Confezione',
  frigo: 'Frigo del latte',
  scaffale: 'Scaffale',
  boss: 'Scorta del capobanda',
};
const key = (x, z) => (x << 12) + z;
const DIM = 24;
const SACCHE = 48;
const arr = (list, k) => list.get(k) ?? (list.set(k, []), list.get(k));
export function bilancia(ondata, vivi, autonomia) {
  const bisogno = min(1, max(0, 1 - autonomia));
  const t = min(1, ondata / 20);
  return {
    probabilita: min(0.38, 0.037 + 0.036 * t + 0.212 * bisogno ** 2 + 0.007 * min(7, vivi - 1)),
    pacco: 0.42 + 0.18 * t + 0.33 * bisogno,
    razione: 1 + 0.25 * t + 0.59 * bisogno,
    porzioni: max(1, vivi) + floor(1.5 * bisogno + 0.38 * t),
  };
}
export class Provviste {
  constructor(c) {
    this.c = c;
    this.ray = new Ray();
    this.fissi = [];
    this.frigo = [];
    if (!c.engine.simulation) this.vista = new Bancali(c);

    // I frigoriferi sono solidi, le cassette a terra arrivano alla caviglia.
    // Gli scaffali condividono la superficie del tavolo già presente in rimessa.
    for (const [i, b] of c.stores.stores.slice(0, 2).entries()) {
      const p = placeNear(b, i ? 1.635 : -1.635, 0.106);
      const o = c.interactions.add({
        kind: 'frigo',
        tipo: 'frigo',
        ...p,
        n: b.n,
        m: b.m,
        solid: true,
        material: 'Metallo',
        h: 1.67,
        w: 0.819,
        d: 0.692,
        aim: 1.08,
        reach: 2.08,
        priority: -0.45,
        layer: 0,
        f: -1,
        label: (s) => this.nome(o, s),
        use: (s) => this.apri(o, s),
      });
      this.frigo.push(o);
      this.fissi.push(o);
      if (this.vista) o.mostra = frigo(this.vista.root, o);
    }
    for (const b of c.props.sheds) {
      const p = placeNear(b, 1.742, -0.678, 0.899);
      const o = c.interactions.add({
        kind: 'scaffale',
        tipo: 'scaffale',
        ...p,
        layer: 0,
        f: -1,
        angle: atan2(b.n, b.m) + 1.57,
        priority: -0.35,
        aim: 0.135,
        reach: 1.89,
        label: (s) => this.nome(o, s),
        use: (s) => this.apri(o, s),
      });
      this.fissi.push(o);
    }
  }
  start() {
    this.rng = stream(this.c.seed ^ 0x5ad36b);
    this.tempo = 0;
    this.id = null;
    this.ondata = 0;
    this.sacche = [];
    this.toccati = new Set();
    this.indice = new Map();
    this.prossimo = 0;
    this.slot = 0;
    this.visibili = [];
    this.passaggio = 0;
    this.gruppo = [];
    this.pool = [];
    this.all = [...this.fissi, ...this.c.loot.riserve];
    for (const r of this.c.under.rooms) {
      const x = r.x + 1.713,
        z = r.z - 1.352;
      if (!Number.isFinite(this.c.under.floor(x, z))) continue;
      this.all.push({
        x,
        z,
        layer: -1,
        y: r.y + (r.kind === 'allagata' ? 0.178 : 0),
        f: -1,
        tipo: 'cassetta',
        angle: this.rng() * 6.28,
      });
    }
    for (const [code, o] of this.all.entries()) {
      o.y ??= this.c.level.alt(o.x, o.z);
      Object.assign(o, { code, quanti: -1, prese: [], aperto: 0, mostraFino: 0, lock: 0, onda: 0 });
      if (!o.use) {
        o.kind = 'scorta';
        o.aim = 0.18;
        o.priority = 0.06;
        o.reach = 1.984;
        o.use = (s) => this.apri(o, s);
        o.label = (s) => this.nome(o, s);
      }
      arr(this.indice, key(floor(o.x / DIM), floor(o.z / DIM))).push(o);
    }
  }
  gruppoAttivo() {
    this.gruppo.length = 0;
    const c = this.c;
    if (c.sim) {
      for (const a of c.sim.people) if (a.active) this.gruppo.push(a.c);
    } else if (c.player && c.run?.hp > 0) this.gruppo.push(c);
    return this.gruppo;
  }
  misura() {
    const persone = this.gruppoAttivo();
    let n = 0;
    for (const c of persone) n += c.loadout.autonomia(c.player.s);
    return bilancia(this.c.game.state?.wave || 1, max(1, persone.length), n / max(1, persone.length));
  }
  get(s) {
    return this.c.sim ? this.c.sim.actors.get(s.member)?.c : this.c;
  }
  membro(s) {
    return s.member ?? this.id ?? 0;
  }
  famiglia(o, l) {
    if (o.f >= 0) return l.serve(o.f).length ? o.f : -1;
    let f = -1,
      frac = 1;
    for (const i of l.items) {
      const w = EQUIPMENT[i],
        q = l.reserve[i] / capienza(w);
      if (famiglia(w) >= 0 && q < frac) {
        f = famiglia(w);
        frac = q;
      }
    }
    return f;
  }
  nome(o, s) {
    if (!o.quanti || o.prese.includes(this.membro(s))) return '';
    const c = this.get(s);
    if (!c) return '';
    const f = this.famiglia(o, c.loadout);
    const n = etichette[o.tipo] || 'Razione';
    if (f < 0)
      return o.f >= 0 ? FAMIGLIE[o.f].nome + ' · Nessuna scorta necessaria' : n + ' · Scorte al completo';
    const altre = o.quanti > 0 && o.tipo !== 'pacco' ? ' · ' + o.quanti + ' porz.' : '';
    return n + '   /   ' + FAMIGLIE[f].nome + altre;
  }
  apri(o, s) {
    const c = this.get(s);
    if (!c || !o.quanti || s.rapida || o.prese.includes(this.membro(s))) return;
    if (this.famiglia(o, c.loadout) < 0) return;
    const fr = o.tipo === 'frigo';
    const p = fr ? placeNear(o, 0.225, 0.411, 0.975) : V(o.x, o.y + 0.165, o.z);
    c.interactions.animate(
      s,
      'pickup',
      p,
      () => {
        if (s.layer === o.layer && distance2(s, o) < 2.49 ** 2) this.ritira(o, c);
      },
      fr ? 0.704 : 0.384,
    );
  }
  accredita(c, f, porzioni, pos, fonte) {
    const l = c.loadout;
    const prima = l.items.map((id) => l.reserve[id]);
    const usato = l.rifornisci(f, porzioni);
    if (!usato) return 0;
    let n = 0,
      id;
    for (const [j, k] of l.items.entries()) {
      const d = l.reserve[k] - prima[j];
      if (d > 0) {
        n += d;
        id = k;
      }
    }
    const dati = { id: c.player.s.member, f, n, item: id, x: pos.x, y: pos.y, z: pos.z, fonte };
    if (this.c.sim) this.c.sim.room.event('supply', dati);
    else this.senti(dati, true);
    return usato;
  }
  senti(d, mio) {
    const c = this.c;
    if (!mio && distance2(c.player.s, d) > 26 ** 2) return;
    oggetto(c.audio, EQUIPMENT[d.item], 'chiudi', mio ? null : d);
    c.foley.play(d.fonte === 'frigo' ? 'hinge' : 'paper', d, 0.37, d.fonte === 'frigo' ? 0.84 : 1.114, 3);
    if (mio) c.display?.('+' + d.n + '   ' + FAMIGLIE[d.f].nome, 1.59);
  }
  regala(s, pos, fonte, n = 1) {
    const c = this.get(s);
    if (!c) return 0;
    const f = this.famiglia({ f: -1 }, c.loadout);
    return f < 0 ? 0 : this.accredita(c, f, n, pos, fonte);
  }
  ritira(o, c) {
    const s = c.player.s,
      utente = this.membro(s),
      f = this.famiglia(o, c.loadout);
    if (!o.quanti || f < 0 || o.prese.includes(utente) || c.run.hp <= 0 || c.attivo?.() === false)
      return false;
    const pacco = o.tipo === 'pacco';
    const b = this.misura();
    const quote = this.gruppo.length > 1 ? this.gruppo.length : b.porzioni;
    const quanti = o.quanti >= 0 ? o.quanti : pacco ? 1 : o.tipo === 'boss' ? 2 * b.porzioni : quote;
    const n = this.accredita(c, f, pacco ? quanti : b.razione * (o.tipo === 'boss' ? 1.72 : 1), o, o.tipo);
    if (n <= 0) return false;
    // Una cassa riserva una quota per ogni compagno. Gli avanzi delle
    // confezioni rimangono invece fisicamente sul posto per chi segue.
    o.quanti = pacco ? max(0, round((quanti - n) * 1e5) / 1e5) : quanti - 1;
    if (pacco && o.quanti * 100 < 0.999) o.quanti = 0;
    if (!pacco && b.porzioni > 1 && o.tipo !== 'boss' && this.gruppo.length > 1) o.prese.push(utente);
    o.onda = this.c.game.state?.wave || 1;
    o.mostraFino = this.tempo + 1.69;
    this.toccati.add(o.code);
    return true;
  }
  // I pacchi caduti dagli infetti hanno un tetto indipendente dal numero
  // di ondate. Il codice su rete identifica la posizione nel pool circolare.
  premio(d) {
    const b = this.misura();
    if (!d.boss && this.rng() >= b.probabilita) return;
    const layer = d.layer ?? 0;
    const c = this.c;
    if (!Number.isFinite(d.x + d.y + d.z)) return;
    const quota = (x, z) =>
      layer < 0 ? c.under.floor(x, z) : layer > 0 ? c.engine.roofs.roof(x, z) : c.level.alt(x, z);
    let x = d.x,
      z = d.z,
      h = quota(x, z);
    const libero = (a, b) => {
      const y = quota(a, b);
      return (
        Number.isFinite(y) &&
        Math.abs(y - d.y) < 1.86 &&
        (layer !== 0 || !c.level.blocked(a, b)) &&
        !c.interactions.blocked(a, b, layer, y)
      );
    };
    // Evitare che un premio doppio finisca dentro alla cassa dell'arma.
    if (d.boss || !libero(x, z)) {
      for (let j = 0; j < 12; j++) {
        const a = d.x + Math.cos(2.4 * j) * (0.96 + 0.067 * j),
          b = d.z + Math.sin(2.4 * j) * (0.96 + 0.067 * j);
        if (libero(a, b)) {
          x = a;
          z = b;
          h = quota(a, b);
          break;
        }
      }
    }
    if (!Number.isFinite(h)) return;
    let f = -1,
      priorita = Infinity;
    for (const a of this.gruppo) {
      const r = a.loadout.autonomia(a.player.s);
      const k = this.famiglia({ f: -1 }, a.loadout);
      if (k >= 0 && r < priorita) {
        priorita = r;
        f = k;
      }
    }
    let i = this.sacche.findIndex((o) => !o.quanti);
    if (i < 0) i = this.sacche.length < SACCHE ? this.sacche.length : this.slot++ % SACCHE;
    const p = {
      code: this.all.length + i,
      tipo: d.boss ? 'boss' : 'pacco',
      kind: 'scorta',
      layer,
      quanti: d.boss ? -1 : b.pacco,
      prese: [],
      f: d.boss ? -1 : f,
      x,
      y: h,
      z,
      fino: this.tempo + (d.boss ? 125 : 86),
      angle: this.rng() * 6.28,
      aim: 0.21,
      reach: 1.92,
    };
    p.use = (s) => this.apri(p, s);
    p.label = (s) => this.nome(p, s);
    this.sacche[i] = p;
    this.toccati.add(p.code);
    this.prossimo = 0;
  }
  vicini(s, r, out) {
    out.length = 0;
    const a = floor((s.x - r) / DIM),
      b = floor((s.z - r) / DIM),
      d = r * r;
    for (let x = a; x <= floor((s.x + r) / DIM); x++)
      for (let z = b; z <= floor((s.z + r) / DIM); z++) {
        const list = this.indice.get(key(x, z));
        if (list)
          for (const o of list) if (o.quanti && o.layer === s.layer && distance2(s, o) < d) out.push(o);
      }
    for (const o of this.sacche) if (o?.quanti && o.layer === s.layer && distance2(s, o) < d) out.push(o);
    return out;
  }
  automatico(c) {
    const s = c.player.s;
    if (s.indoor || s.climbing || s.action || s.traverse || c.attivo?.() === false) return;
    for (const o of this.vicini(s, 1.323, this.pool)) {
      if (o.tipo !== 'pacco' || abs(o.y - s.feet) > 0.914 || this.famiglia(o, c.loadout) < 0) continue;
      const ray = this.ray;
      ray.origin.set(s.x, s.feet + 0.73, s.z);
      ray.direction.set(o.x, o.y + 0.16, o.z).sub(ray.origin);
      const dist = ray.direction.length() - 0.11;
      ray.direction.normalize();
      if (
        c.interactions.between(s, o) ||
        (!s.layer && (c.notte?.attiva ? c.notte.raggio(ray, dist) : c.level.hit(ray, dist)))
      )
        continue;
      this.ritira(o, c);
    }
  }
  azzera(wave) {
    this.ondata = wave;
    for (const o of this.fissi)
      if (o.onda && wave >= o.onda + 2) {
        o.onda = 0;
        o.quanti = -1;
        o.prese = [];
        this.toccati.add(o.code);
      }
  }
  tick(dt, s, replica = false) {
    this.tempo += dt;
    if (!replica && (this.passaggio -= dt) <= 0) {
      this.passaggio = 0.083;
      const wave = this.c.game.state?.wave || 1;
      if (wave !== this.ondata) this.azzera(wave);
      for (const o of this.sacche)
        if (o.quanti && this.tempo >= o.fino) {
          o.quanti = 0;
          this.toccati.add(o.code);
        }
      for (const c of this.gruppoAttivo()) this.automatico(c);
    }
    if (!this.vista) return;
    for (const o of this.frigo) {
      o.aperto = min(1, max(0, o.aperto + dt * (this.tempo < o.mostraFino ? 3.53 : -1.71)));
      o.mostra(
        o.aperto * o.aperto * (3 - 2 * o.aperto),
        o.quanti !== 0,
        s.layer >= 0 && distance2(s, o) < 76 ** 2,
      );
    }
    if (
      (this.prossimo -= dt) <= 0 ||
      this.strato !== s.layer ||
      !this.ultima ||
      distance2(s, this.ultima) > 36
    ) {
      this.ultima = { x: s.x, z: s.z };
      this.strato = s.layer;
      this.prossimo = 0.32;
      this.vicini(s, this.c.low ? 34 : 54, this.visibili);
    }
    this.vista.mostra(s, this.visibili, this.tempo);
  }
  stato(i) {
    const o = this.all[i];
    if (o) return [o.quanti, o.prese];
    const p = this.sacche[i - this.all.length];
    return p?.quanti ? [p.quanti, p.prese, p.tipo, p.f, p.x, p.y, p.z, p.layer, p.angle] : [0];
  }
  applica(i, [quanti, prese, tipo, f, x, y, z, layer, angle], full) {
    let o = this.all[i];
    if (!o) {
      const j = i - this.all.length;
      if (!quanti) {
        if (this.sacche[j]) this.sacche[j].quanti = 0;
        return;
      }
      o = {
        code: i,
        tipo,
        kind: 'scorta',
        f,
        x,
        y,
        z,
        layer,
        angle,
        aim: 0.21,
        reach: 1.92,
        use: () => {},
        label: (s) => this.nome(o, s),
      };
      this.sacche[j] = o;
    }
    if (!full && o.quanti !== quanti) o.mostraFino = this.tempo + 1.69;
    o.quanti = quanti;
    o.prese = prese;
    this.prossimo = 0;
  }
}
