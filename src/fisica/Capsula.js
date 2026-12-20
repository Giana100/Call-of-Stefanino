import { Ray, Vector3 } from 'three';
import { RAGGIO, BORDI, fuori, profilo, quota, passaggio } from './Contorni.js';
import { varco } from '../brigata/Varchi.js';
const { min, max, hypot, abs, sign, ceil } = Math;
export const MOVIMENTO = Object.freeze({
  cammino: 3.5,
  corsa: 5.5,
  sprint: 7.2,
  accovacciato: 2,
  terra: 1.04,
  salto: 0.9,
  gravita: 16.8,
  coyote: 0.09,
  buffer: 0.12,
  gradino: 0.3,
  accelerazione: 16.8,
  frenata: 24,
  aria: 0.36,
  raggio: RAGGIO,
  pendenza: 1.04,
  scavalco: 0.8,
  appoggio: 1.3,
  salita: 1.9,
  presa: 2.3,
});
const vuoto = Object.freeze([]);
const R = RAGGIO;
const clamp = (x, a, b) => min(b, max(a, x));
export const statura = (s) => (s.posture === 2 ? 0.61 : s.posture === 1 ? 1.24 : 1.82);
const vivo = (o) => o.solid && !o.disabled && !o.ghost;
export const passo = (o) =>
  o.step ||
  o.climb ||
  [
    'car',
    'cofano',
    'crate',
    'cestino',
    'tavolo',
    'bancone',
    'panca',
    'cassonetto',
    'barrel',
    'balcony',
    'pedana',
    'scala',
  ].includes(o.kind);
const pianta = (o, s) => (o.layer < 0 ? s.layer < 0 : s.layer >= 0);
export function normale(o, x, z, r, a) {
  const dx = x - o.x,
    dz = z - o.z;
  const u = dx * o.m - dz * o.n,
    v = dx * o.n + dz * o.m;
  if (abs(u) >= o.hw + r || abs(v) >= o.hd + r) return 0;
  let i = u - clamp(u, -o.hw, o.hw),
    j = v - clamp(v, -o.hd, o.hd);
  const l2 = i * i + j * j;
  if (l2 >= r * r) return 0;
  let prof;
  if (l2 > 1e-12) {
    const d = Math.sqrt(l2);
    i /= d;
    j /= d;
    prof = r - d;
  } else {
    const p = o.hw - abs(u),
      q = o.hd - abs(v);
    if (p < q) {
      i = sign(u) || 1;
      j = 0;
      prof = r + p;
    } else {
      i = 0;
      j = sign(v) || 1;
      prof = r + q;
    }
  }
  a.x = i * o.m + j * o.n;
  a.z = j * o.m - i * o.n;
  return prof;
}
export class Capsula {
  constructor(c) {
    this.c = c;
    this.map = c.engine.contorni;
    this.ray = new Ray(new Vector3(), new Vector3());
    this.cfg = MOVIMENTO;
    this.norm = { x: 0, z: 0 };
    this.temp = [];
    this.collisione = null;
  }
  presaTombino(s) {
    if (s.layer !== 0 || s.indoor || s.action || s.climbing || s.vertical > 0.1 || !this.c.under?.portals)
      return;
    for (const a of this.c.under.portals) {
      if (!a.open || !a.ladder || s.feet > a.top + 0.14 || (a.x - s.x) ** 2 + (a.z - s.z) ** 2 > 0.398 ** 2)
        continue;
      if (this.c.ladders.attach(s, a.ladder)) return true;
    }
  }
  get locali() {
    const i = this.c.interactions;
    return i?.local ?? i?.solids ?? vuoto;
  }
  get ripari() {
    return this.c.game?.piazza?.ripari || vuoto;
  }
  escluso(o, x, z) {
    if (o.cede && varco(this.c.game?.piazza, x, z)) return true;
    return !!this.c.notte?.taglio?.(o, x, z);
  }
  ostruzione(ray, d) {
    return this.c.interactions?.raycast?.(ray, d);
  }
  vicini(s, r = 4) {
    const found = s.indoor ? new Set(this.c.level.interne) : this.map.vicini(s.x, s.z, r);
    if (!s.indoor) {
      for (const lista of [this.locali, this.ripari])
        for (const o of lista) {
          if (!pianta(o, s) || o.disabled || (!vivo(o) && !o.window && !o.step)) continue;
          if ((s.x - o.x) ** 2 + (s.z - o.z) ** 2 > (r + o.radius) ** 2) continue;
          found.add(o);
        }
    }
    return [...found];
  }
  libero(s, x, z, feet = s.feet, height = statura(s), radius = R, list = null, ignore = null) {
    if (fuori(x, z, radius)) return false;
    if (s.layer < 0 && !this.c.under?.sector(x, z)) return false;
    const varco = s.layer === 0 && !s.indoor ? passaggio(x, z) : undefined;
    if (varco === true) return false;
    const check = (seq, stat) => {
      for (const o of seq) {
        if (o === ignore || !vivo(o) || !pianta(o, s) || !profilo(o, x, z, radius)) continue;
        if ((varco === false && (stat || o.edificio)) || this.escluso(o, x, z)) continue;
        const h = quota(o, x, z);
        if (h <= feet + 0.035 || h - o.h >= feet + height - 0.008) continue;
        return false;
      }
      return true;
    };
    if (list) {
      if (!check(list, false)) return false;
    } else if (s.indoor) return check(this.c.level.interne, true);
    else if (!check(this.map.zona(x, z), true) || !check(this.locali, false) || !check(this.ripari, false))
      return false;
    if (s.layer === 0 && !s.indoor && varco === undefined) {
      const b = this.map.edificio(x, z);
      if (b && feet < this.c.level.alt(x, z) + b.h - 0.18 && !this.c.notte?.taglio?.(b, x, z)) return false;
    }
    return true;
  }
  // Un volume inizia all'effettiva quota del piano e finisce sotto il soffitto.
  // Fuori dalla fascia di un appoggio il personaggio torna in caduta libera.
  sotto(s, x, z, y, step, base) {
    let h = base,
      supporto = null;
    const check = (seq) => {
      for (const o of seq) {
        if (
          o.disabled ||
          o.ghost ||
          !pianta(o, s) ||
          (!vivo(o) && !o.step) ||
          !profilo(o, x, z, 0.025) ||
          this.escluso(o, x, z)
        )
          continue;
        const top = quota(o, x, z);
        if (
          top > h &&
          top <= y + step + 0.002 &&
          (passo(o) || (!o.edificio && o.h <= 2.45 && o.kind !== 'palo' && !o.force))
        ) {
          h = top;
          supporto = o;
        }
      }
    };
    if (s.indoor) check(this.c.level.interne);
    else {
      if (s.layer >= 0) check(this.map.zona(x, z));
      check(this.locali);
      check(this.ripari);
    }
    s.appoggio = supporto ? { kind: supporto.kind, material: supporto.material } : null;
    return h;
  }
  tetto(s, x, z, y, head) {
    let best = Infinity;
    const seq = s.indoor ? this.c.level.interne : this.locali;
    for (const o of seq)
      if (
        vivo(o) &&
        pianta(o, s) &&
        o.y >= y + 0.46 &&
        o.y <= head + 0.12 &&
        profilo(o, x, z, R - 0.013) &&
        !this.escluso(o, x, z)
      )
        best = min(best, o.y);
    if (s.indoor) best = min(best, this.c.level.alt(x, z) + 3.16);
    return best;
  }
  // Avanzamento conservativo a sottopassi di al massimo mezzo raggio,
  // proiezione sulla tangente e ricontrollo della seconda parete agli spigoli.
  parete(s) {
    if (s.layer < 0 || s.indoor || s.climbing || s.traverse) return null;
    const n = this.norm;
    let p = null,
      distanza = 0;
    for (const o of this.map.zona(s.x, s.z)) {
      if (!vivo(o) || !pianta(o, s) || o.window || o.h < 1.5 || this.escluso(o, s.x, s.z)) continue;
      const y = quota(o, s.x, s.z);
      if (y - s.feet < 0.9 || y - o.h > s.feet + 0.58) continue;
      const d = normale(o, s.x, s.z, R + 0.16, n);
      if (d > distanza) {
        distanza = d;
        p = { x: n.x, z: n.z };
      }
    }
    return p;
  }
  sposta(s, mx, mz, grounded) {
    const n = max(1, ceil(hypot(mx, mz) / (R * 0.49)));
    let urto = null;
    const c = this.c,
      map = this.map,
      h = statura(s),
      step = grounded ? this.cfg.gradino : 0.037;
    for (let j = 0; j < n; j++) {
      const sx = s.x,
        sz = s.z;
      let x = sx + mx / n,
        z = sz + mz / n;
      if (fuori(x, z, R)) {
        x = clamp(x, BORDI.ovest + R, BORDI.est - R);
        z = clamp(z, BORDI.nord + R, BORDI.sud - R);
      }
      if (s.layer === 0 && !s.indoor) {
        const alt = c.level.alt(x, z);
        if (alt > s.feet + step + 0.009 && alt > c.level.alt(sx, sz) + 0.013) {
          const dx = c.level.alt(x + 0.065, z) - c.level.alt(x - 0.065, z);
          const dz = c.level.alt(x, z + 0.065) - c.level.alt(x, z - 0.065);
          const f = max(0.0001, dx * dx + dz * dz);
          const up = max(0, ((x - sx) * dx + (z - sz) * dz) / f);
          x -= dx * up;
          z -= dz * up;
          if (c.level.alt(x, z) > s.feet + step + 0.009) {
            x = sx;
            z = sz;
          }
        }
      }
      const norm = this.norm;
      for (let k = 0; k < 4; k++) {
        const varco = s.layer === 0 && !s.indoor ? passaggio(x, z) : undefined;
        let contact = false;
        const check = (seq, stat) => {
          for (let i = 0; i < seq.length; i++) {
            const o = seq[i];
            if (!vivo(o) || !pianta(o, s) || abs(o.x - x) > o.radius + R || abs(o.z - z) > o.radius + R)
              continue;
            if ((stat && varco === false) || this.escluso(o, x, z)) continue;
            const top = quota(o, x, z),
              piede = top - o.h;
            if (piede >= s.feet + h - 0.01 || top <= s.feet + 0.036) continue;
            if (s.layer === 1 && o.edificio && top < s.feet + 0.53) continue;
            if (
              s.layer === 1 &&
              o.edificio &&
              map.edificio(x, z) &&
              c.engine.roofs.roof(x, z) <= s.feet + 0.28 &&
              c.engine.roofs.roof(x, z) > c.level.alt(x, z) + 0.72
            )
              continue;
            if (
              top <= s.feet + step + 0.001 &&
              !o.edificio &&
              !o.window &&
              !o.force &&
              this.tetto(s, x, z, s.feet, top + h) >= top + h - 0.008
            )
              continue;
            const depth = normale(o, x, z, R, norm);
            if (depth < 0.000001) continue;
            const dot = (x - sx) * norm.x + (z - sz) * norm.z;
            // Un corpo già incastrato, per esempio dopo l'apertura di una porta,
            // può uscire liberamente. Non lo si catapulta sul lato opposto.
            if (depth > 0.001 && dot >= 0) continue;
            contact = true;
            urto = o;
            const push = min(depth + 0.00003, -dot + 0.001);
            x += norm.x * push;
            z += norm.z * push;
            const v = min(0, s.vx * norm.x + s.vz * norm.z);
            s.vx -= v * norm.x;
            s.vz -= v * norm.z;
          }
        };
        if (s.indoor) check(c.level.interne, true);
        else {
          if (s.layer >= 0) check(map.zona(x, z), true);
          check(this.locali, false);
          check(this.ripari, false);
        }
        if (!contact) break;
      }
      const bordo = (u, v) => {
        if (s.layer < 0) return c.under.blocked(u, v);
        if (s.layer > 0 || s.indoor) return false;
        const a = passaggio(u, v);
        if (a !== undefined) return a;
        const b = map.edificio(u, v);
        return (
          b &&
          s.feet < c.level.alt(u, v) + b.h - 0.18 &&
          !c.notte?.taglio?.(b, u, v) &&
          !map.edificio(sx, sz)
        );
      };
      if (bordo(x, z)) {
        if (!bordo(x, sz)) z = sz;
        else if (!bordo(sx, z)) x = sx;
        else {
          x = sx;
          z = sz;
        }
      }
      s.x = x;
      s.z = z;
    }
    this.collisione = urto;
    return urto;
  }
}
