import { Ray } from 'three';
import { luoghi, sorteggio, punto, CURA, banchi } from './Atlante.js';
const { sin, abs, min, max, PI } = Math;
const clamp = (t) => max(0, min(t, 1));
export const distanza2 = (s, o) => (s.x - o.x) ** 2 + (s.z - o.z) ** 2;

function accessibile(s, o, r) {
  return (
    s &&
    !s.layer &&
    !s.indoor &&
    !s.climbing &&
    !s.traverse &&
    abs(o.y - s.feet) < 1.92 &&
    distanza2(s, o) < r * r
  );
}

// Un percorso matematico e un orologio comune, nessun pacchetto per fotogramma.
// I primi due hanno un'origine fissa finché non si avvicina un passante.
export function cammino(o, tempo, alt, p) {
  let t = o.contatore ? max(0, tempo - o.istante) : 0;
  const { spec, x, z, n, m, lunghezza: L, yaw } = o;
  let d = 0;
  p.verso = yaw;
  p.salto = 0;
  p.ciclo = t;
  p.passo = 0;
  if (spec.id === 'gatto') {
    const u = clamp(t / 0.54);
    p.salto = 4 * u * (1 - u) * 0.91;
    d = 1.58 * u + (L - 1.58) * (1 - (1 - clamp((t - 0.54) / 2.37)) ** 1.47);
    p.passo = t > 0.53 && t < 2.91 ? 1 : 0;
    p.verso += t > 2.85 ? 1.82 * clamp((t - 2.85) * 2.45) : 0;
  } else if (spec.id === 'pinguino') {
    const v = max(0, t - 0.77);
    d = min(L, v * 0.752);
    p.passo = clamp(v * 2) * clamp((L - d) * 2);
    p.ciclo = d * 10.7;
    p.verso += 0.17 * sin(d * 0.47) * p.passo;
  } else if (spec.id === 'corsa') {
    const durata = L / 2.95;
    const u = (tempo + o.fase) % (2 * durata + 1.48);
    const ritorno = u > durata + 0.74;
    t = ritorno ? u - durata - 0.74 : u;
    d = L * clamp(t / durata);
    if (ritorno) d = L - d;
    p.verso += PI * ((ritorno ? 1 : 0) + clamp((t - durata) / 0.74));
    p.ciclo = d * 3.61;
    p.passo = clamp(t * 5) * clamp((durata - t) * 5);
  }
  p.x = x + n * d;
  p.z = z + m * d;
  p.y = alt(p.x, p.z) + (o.scarpa || 0);
  p.d = d;
  return p;
}

export class Incontri {
  constructor(c) {
    this.c = c;
    this.ray = new Ray();
    this.elenco = luoghi.map((spec, idx) => {
      let volume;
      if (spec.volume) {
        const [w, d, h] = spec.volume;
        volume = c.interactions.add({
          x: 0,
          z: 0,
          h,
          w,
          d,
          kind: 'arredo',
          disabled: true,
          solid: true,
          sospesoNav: false,
        });
      }
      return { idx, spec, volume, layer: 0 };
    });
    this.attivi = [];
    this.usi = [];
  }
  reset() {
    this.ora = 0;
    this.attivi.length = 0;
    this.usi.length = 0;
    for (const o of this.elenco) {
      if (o.volume) o.volume.disabled = true;
      Object.assign(o, { presente: false, contatore: 0, istante: -1, autore: 0, cura: 0, ritirato: false });
    }
  }
  avvia(seed) {
    this.reset();
    const estrazioni = sorteggio(seed);
    for (const o of this.elenco) {
      const r = estrazioni[o.idx];
      if (!r.presente) continue;
      Object.assign(o, r, punto(o.spec, r.indice, this.c.level.alt));
      // Il marciapiede visivo è più alto del piano di navigazione. Si misura
      // anche su server, una volta sola prima di attivare i volumi.
      o.scarpa = 0;
      if (o.spec.posti[o.indice][4] === undefined && this.c.level.hit) {
        const r = this.ray;
        r.origin.set(o.x, o.y + 0.37, o.z);
        r.direction.set(0, -1, 0);
        const h = this.c.level.hit(r, 0.49);
        if (h && abs(h.point.y - o.y) < 0.192) {
          o.scarpa = h.point.y - o.y;
          o.y = h.point.y;
        }
      }
      const { spec, volume, x, z, y, n, m } = o;
      if (volume) Object.assign(volume, { x, z, y, n, m, disabled: false });
      this.attivi.push(o);
      if (spec.uso || spec.ricordo || spec.id === 'idromiele') this.usi.push(o);
    }
  }
  vede(s, o, alto) {
    const r = this.ray;
    r.origin.set(s.x, s.feet + s.eye, s.z);
    r.direction.set(o.x, o.y + alto, o.z).sub(r.origin);
    const d = r.direction.length();
    if (d < 0.34) return true;
    r.direction.normalize();
    return !this.c.notte?.raggio(r, d - 0.24);
  }
  osserva(s) {
    for (const o of this.attivi) {
      if (o.contatore || !['gatto', 'pinguino'].includes(o.spec.id)) continue;
      const gatto = o.spec.id === 'gatto';
      if (!accessibile(s, o, gatto ? 4.08 : 10.25) || !this.vede(s, o, o.spec.alto)) continue;
      if (this.c.interactions?.between(s, o)) continue;
      this.segna(o, s.member || 0);
    }
  }
  segna(o, id, cura = 0) {
    o.istante = this.ora;
    o.contatore++;
    o.autore = id;
    o.cura = cura;
    o.ritirato = !!(o.spec.ricordo || cura);
  }
  pronto(o) {
    return o.presente && !o.ritirato && (!o.contatore || this.ora - o.istante >= o.spec.attesa);
  }
  cerca(c, s, choose) {
    if (s.layer || !c.run || c.run.hp <= 0 || (c.coop && c.coop.me?.life !== 'up')) return;
    for (const b of banchi) {
      if (!accessibile(s, b, 2.31)) continue;
      choose(
        {
          kind: 'banco',
          banco: b.id,
          x: b.x,
          y: b.y,
          z: b.z,
          use: () => {
            if (!c.coop && !c.run.ended) c.gui.banco(b.id);
          },
        },
        b,
        b.nome,
        2.31,
        -0.49,
        b.alto,
      );
    }
    for (const o of this.usi) {
      if (!this.pronto(o) || !accessibile(s, o, 2.14)) continue;
      const a = o.spec,
        miele = a.id === 'idromiele';
      const titolo = miele
        ? 'Idromiele al contrario · ' +
          (c.run.hp >= c.run.maxHp ? 'Salute al massimo' : 'Bevi  +' + CURA + '%')
        : a.ricordo
          ? 'Conserva · ' + a.ricordo
          : a.uso;
      choose(
        {
          kind: 'ricordo',
          incontro: o,
          parent: o.volume,
          x: o.x,
          y: o.y,
          z: o.z,
          use: (p) => this.usa(c, p, o),
        },
        o,
        titolo,
        2.14,
        -0.32,
        a.alto ?? 0.12,
      );
    }
  }
  usa(c, s, o) {
    if (c.coop || !this.usi.includes(o) || !this.pronto(o) || !accessibile(s, o, 2.14)) return false;
    const r = c.run;
    if (!r || r.ended || r.hp <= 0) return false;
    const prima = r.hp;
    if (o.spec.id === 'idromiele') {
      if (prima >= r.maxHp) return false;
      r.heal(Math.round((r.maxHp * CURA) / 100));
      if (r.hp <= prima) return false;
    }
    this.segna(o, s.member || 0, r.hp - prima);
    return true;
  }
  stato(o) {
    return [o.contatore, Math.round(o.istante * 1000), o.autore, o.cura];
  }
  ricevi(tempo, righe) {
    this.ora = tempo;
    for (const [idx, n, ms, id, cura] of righe || []) {
      const o = this.elenco[idx];
      if (!o?.presente || n <= o.contatore) continue;
      Object.assign(o, {
        contatore: n,
        istante: ms / 1000,
        autore: id,
        cura,
        ritirato: !!(o.spec.ricordo || cura),
      });
    }
  }
}
