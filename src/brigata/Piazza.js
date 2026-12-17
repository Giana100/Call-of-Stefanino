import { Vector3, Ray } from 'three';
import lampioni from '../lampioni6.json' with { type: 'json' };
export const V = (...args) => new Vector3(...args);
export const P = (a, h = 0) => V(a.x, a.y + h, a.z);
export const centro = (a) => P(a, a.crawl ? 0.38 : (a.scale || 1) * 0.96);
export const quant = (x) => Math.round(x * 100) / 100;
export const faccia = (d) => Math.atan2(d.x, d.z);
export const avanti = (d) => {
  const u = V(d.x, 0, d.z);
  return u.lengthSq() > 0.0001 ? u.normalize() : u.set(0, 0, -1);
};
export const attivo = (a, id) => a && !a.dead && a.serialNo === id && !a.downUntil;
export const luci = lampioni.map(([x, z, y]) => V(x, y, -z));
export const preso = (q, a) => a && ((q.attore = a), (q.serial = a.serialNo), a);
export const vivo = (q) => attivo(q.attore, q.serial);
export function posa(q, u) {
  q.x = u.x;
  q.y = u.y;
  q.z = u.z;
}
export function libera(q) {
  if (q.attore && q.attore.serialNo === q.serial && q.attore.regia === q) q.attore.regia = null;
}
export function ferma(q, a) {
  if (!a || a.dead || a.downUntil || a.regia) return false;
  a.regia = q;
  preso(q, a);
  a.leap = a.swing = a.cast = a.rush = a.vx = a.vz = a.impulseX = a.impulseZ = a.chant = 0;
  return true;
}
export function ricordo(a) {
  return {
    x: a.x,
    y: a.y,
    z: a.z,
    yaw: a.yaw,
    layer: a.layer,
    kind: a.kind,
    type: a.type,
    style: a.style,
    skin: a.skin,
    name: a.name,
    id: a.id,
    color: a.color,
    ability: a.ability,
    line: a.line,
    scale: a.scale,
    boss: a.boss,
    mutation: a.mutation,
    maxHp: a.maxHp,
    hp: a.hp,
    iteration: a.iteration,
    wave: a.wave,
    serial: a.serialNo,
  };
}
// La piazza è condivisa da tutti i partecipanti. I client ricevono geometrie e
// avanzamento. Solo la simulazione possiede i bersagli e le funzioni d'impatto.
export class Piazza {
  constructor() {
    this.guardie = new Set();
    this.azioni = [];
    this.ripari = [];
    this.buio = new Set();
    this.sfondati = new Set();
    this.serial = 0;
    this.proposte = null;
    this.ritorni = [];
  }
  crea(b, k, p, vita, passo = null, extra = {}) {
    const q = { id: ++this.serial, b, k, x: p.x, y: p.y, z: p.z, yaw: 0, t: 0, vita, passo, ...extra };
    this.azioni.push(q);
    if (k === 'riparo') this.copertura(q);
    return q;
  }
  copertura(q) {
    Object.assign(q, {
      n: Math.sin(q.yaw),
      m: Math.cos(q.yaw),
      hw: 1.28,
      hd: 0.44,
      h: 1.19,
      radius: 1.36,
      solid: true,
      layer: q.info[0],
      material: 'Tessuto',
    });
    this.ripari.push(q);
  }
  chiudi(q) {
    if (q.pulito) return;
    q.pulito = true;
    q.fine = true;
    if (q.k === 'riparo') this.ripari = this.ripari.filter((r) => r !== q);
    libera(q);
    q.chiudi?.(q);
    if (this.proposte === q) this.proposte = null;
  }
  aggiorna(b, dt) {
    const a = this.azioni;
    for (let i = a.length - 1; i >= 0; i--) {
      const q = a[i];
      if (q.b !== b) continue;
      q.t += dt;
      if (!q.fine) q.passo?.(q, dt);
      if (q.t >= q.vita || q.fine) {
        this.chiudi(q);
        a.splice(i, 1);
      }
    }
  }
  pulisci(b) {
    for (let i = this.azioni.length - 1; i >= 0; i--) {
      const q = this.azioni[i];
      if (!b || q.b === b) {
        q.annulla = true;
        this.chiudi(q);
        this.azioni.splice(i, 1);
      }
    }
    if (!b) {
      this.guardie.clear();
      this.ripari.length = 0;
      this.buio.clear();
      this.sfondati.clear();
      this.proposte = null;
      this.serial = 0;
      this.ritorni.length = 0;
    }
  }
  limita(k, n, b) {
    const simili = this.azioni.filter((q) => !q.fine && q.k === k && (!b || q.b === b));
    while (simili.length >= n) this.chiudi(simili.shift());
  }
  vota(id, quale, scelta) {
    const q = this.proposte;
    if (!q || q.id !== quale || q.fine || q.t >= 5 || !Number.isInteger(scelta) || scelta < 0 || scelta > 4)
      return false;
    q.voti.set(id, scelta);
    return true;
  }
  quadro() {
    return {
      l: [...this.buio],
      f: [...this.sfondati],
      a: this.azioni
        .filter((q) => !q.fine)
        .map((q) => [
          q.id,
          q.k,
          quant(q.x),
          quant(q.y),
          quant(q.z),
          quant(q.yaw),
          quant(q.t),
          Number.isFinite(q.vita) ? q.vita : 0,
          q.serial || 0,
          q.b.s?.member || 0,
          q.extra?.(q) ?? q.info ?? null,
        ]),
    };
  }
  applica(dati) {
    this.buio.clear();
    this.sfondati.clear();
    for (const l of dati.l) this.buio.add(l);
    for (const f of dati.f) this.sfondati.add(f);
    const vecchi = new Map(this.azioni.map((q) => [q.id, q]));
    this.proposte = null;
    this.ripari.length = 0;
    this.azioni = dati.a.map(([id, k, x, y, z, yaw, t, vita, serial, membro, info]) => {
      const q = Object.assign(vecchi.get(id) || {}, { id, k, x, y, z, yaw, t, vita, serial, membro, info });
      if (k === 'voto') this.proposte = q;
      if (k === 'riparo') this.copertura(q);
      return q;
    });
  }
}
export function piazza(c) {
  const m = (c.game.piazza ??= new Piazza());
  if (c.game.zombies) c.game.zombies.piazza = m;
  return m;
}
export function riporta(b, r) {
  const z = b.z,
    g = b.c.game;
  const boss = r.boss ? { ...r, mutation: r.mutation ? { id: r.mutation } : null } : null;
  const a = z.add(b.s, r.wave || g.state.wave, boss, r, r.type);
  if (!a) return false;
  a.birth = 1;
  a.yaw = r.yaw;
  a.cool = 1;
  a.scale = r.scale;
  a.skin = r.skin;
  a.style = r.style;
  a.hp = a.maxHp = r.maxHp;
  const s = g.state;
  s.active = z.count;
  if (a.boss) {
    // Un rientro si aggiunge all'ondata. Se il boss in calendario non è
    // ancora entrato, conserverà il suo avviso e il suo turno successivo.
    if (!g.hasBoss) {
      g.hasBoss = true;
      g.warned = true;
    }
    g.done = false;
    if (s.phase !== 'warning') {
      s.boss ??= a;
      s.phase = g.warned ? 'boss' : 'wave';
    }
    g.emit('boss', { ...r, serial: a.serialNo, hp: a.hp });
  } else {
    s.remaining++;
    s.total++;
    if (s.phase === 'rest') s.phase = 'wave';
  }
  return a;
}
export function visibile(b, p, a) {
  const d = centro(a).sub(p),
    l = d.length();
  if (l < 0.5) return true;
  const muro = b.combat.wall(new Ray(p, d.normalize()), l);
  return !muro || muro.distance > l - 0.27;
}
