import * as T from 'three';
import { Figura, HD, liberaFigure } from './Officina.js';
import { Batch, Model, group } from '../sistemi/Scena.js';
import { dist } from './Posti.js';
import { COLORI, NOMI } from './Nomi.js';

const { PI, hypot, sin, cos, abs, min, max, exp } = Math;
const disco = new T.MeshBasicMaterial({
  transparent: true,
  color: 0x100f18,
  opacity: 0.37,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -1,
});
const luce = (opacity = 0.94) =>
  new T.MeshBasicMaterial({
    transparent: true,
    opacity,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
  });
function tana() {
  const m = new Model();
  const corpo = (p, raggi, ...args) =>
    m.oval(
      p,
      raggi.map((r) => r * 2),
      ...args,
    );
  corpo([0, 0.092, 0], [0.095, 0.093, 0.138], 0xae612e);
  corpo([0, 0.112, 0.095], [0.082, 0.075, 0.075], 0xd68b49);
  corpo([0, 0.084, 0.14], [0.067, 0.041, 0.041], 0xffd69c);
  corpo([0, 0.1, 0.177], [0.015, 0.013, 0.012], 0x552c22, null, 5);
  for (const i of [-1, 1]) {
    corpo([i * 0.057, 0.168, 0.092], [0.028, 0.032, 0.019], 0xffad99, null, 6);
    corpo([i * 0.043, 0.134, 0.155], [0.014, 0.016, 0.014], 0x170d0d, null, 5);
    for (const a of [-1, 1]) corpo([i * 0.055, 0.018, a * 0.082], [0.028, 0.017, 0.039], 0xffb091, null, 5);
  }
  return m;
}
function seduta() {
  const m = new Model().drum([0, 0.485, 0], 0.222, 0.061, 0x9b6741, null, 16);
  for (const i of [-1, 1])
    for (const a of [-1, 1])
      m.pipe([i * 0.165, 0.005, a * 0.165], [i * 0.113, 0.475, a * 0.113], 0.019, 0x47352a);
  m.drum([0, 0.164, 0], 0.185, 0.017, 0x794f35);
  return m;
}
const differenza = (x, y) => Math.atan2(sin(x - y), cos(x - y));
const moto = { fuga: 'corsa', auto: 'attesa', cammina: 'passo', mangia: 'sorso' };
export class Presenza {
  constructor(c) {
    this.c = c;
    this.raiz = group(c.root, 'Boscaioli');
    this.modelli = new Map();
    this.ombra = new Batch(this.raiz, new T.CircleGeometry(0.34, 14).rotateX(-PI / 2), 40, disco);
    this.cerchio = new Batch(
      this.raiz,
      new T.RingGeometry(0.391, 0.412, 48, 1, 0, PI * 1.75).rotateX(-PI / 2),
      18,
      luce(0.76),
      true,
    );
    this.scudo = new Batch(
      this.raiz,
      new T.SphereGeometry(1, 12, 7, 0, 2 * PI, 0, PI * 0.52),
      2,
      new T.MeshBasicMaterial({
        color: 0xcff7ba,
        wireframe: true,
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
      }),
    );
    this.sopra = new Batch(this.raiz, new T.OctahedronGeometry(1), 16, luce(0.8), true);
    this.sgabello = new Batch(this.raiz, seduta(), 12);
    this.tane = new Batch(this.raiz, tana(), 12, undefined, true);
    this.batch = [this.ombra, this.cerchio, this.scudo, this.sopra, this.sgabello, this.tane];
    this.ora = this.clock = this.conto = 0;
    this.reset();
  }
  reset() {
    for (const f of this.modelli.values()) f.chiudi();
    this.modelli.clear();
    for (const a of this.batch) a.flush();
    this.raiz.visible = false;
    liberaFigure();
  }
  usa(key, o, dt, d, t, boss = false, doppio = false) {
    let f = this.modelli.get(key);
    const velocita = this.c.engine.video?.animazioni ?? 1;
    const k = this.c.low || velocita < 0.6 ? 1 : 0;
    const lod = d > (k ? 13 : 25) && !boss ? 2 : d < (boss ? 26 : k ? 3.3 : 7.5) && HD() ? 0 : 1;
    if (!f || f.id !== o.id) {
      f?.chiudi();
      f = new Figura(o.id, { lod, infetto: boss, variante: o.variante, miraggio: doppio });
      this.raiz.add(f.root);
      this.modelli.set(key, f);
      f.root.position.set(o.x, o.y, o.z);
      f.root.rotation.y = o.yaw;
      f.prossima = 0;
      f.faseA = 0;
      f.ultima = this.ora;
    }
    f.ancora = this.conto;
    f.dettaglio(lod);
    const m = f.root,
      p = m.position,
      co = this.c.bosco;
    const via = o.stato === 'via',
      ceduto = o.stato === 'ko';
    let pausa = o.scade ? max(0, min(1, (o.scade - t) / 0.8)) : 1;
    // Una retromarcia del giocatore può precedere il passo laterale.
    // Sfuma soltanto il compagno sovrapposto alla camera, mai un nemico.
    if (!boss && !doppio && o.stato === 'attivo' && d < 2.65) {
      const s = this.c.player.s;
      const x = p.x - s.x,
        z = p.z - s.z;
      if (o.layer === s.layer && abs(p.y - s.feet) < 1.48) {
        const fronte = sin(s.yaw) * x - cos(s.yaw) * z;
        const lato = abs(x * cos(s.yaw) + z * sin(s.yaw));
        const centro = fronte > 0 ? min(1, max(0, (lato - 0.18) / 0.47, (fronte - 1.1) / 1.29)) : 1;
        pausa *= min(centro * 0.78 + 0.22, max(0, min(1, (hypot(x, z) - 0.38) / 0.59)));
      }
    }
    if (f.m.transparent !== (pausa < 1 || doppio)) {
      f.m.transparent = pausa < 1 || doppio;
      f.m.depthWrite = !f.m.transparent;
      f.m.needsUpdate = true;
    }
    if (!doppio) f.m.opacity = pausa;
    if (f.tinta !== o.variante) {
      f.variante(o.variante);
      f.tinta = o.variante;
    }
    const scale = o.scala || 1;
    m.scale.setScalar(scale);
    m.castShadow = !doppio && d < (k ? 7 : 17);
    const snapping = abs(o.y - p.y) > 2 || hypot(p.x - o.x, p.z - o.z) > 4;
    const a = snapping || boss ? 1 : 1 - exp(-dt * (this.c.coop ? 14 : 39));
    p.x += (o.x - p.x) * a;
    p.y += (o.y - p.y) * a;
    p.z += (o.z - p.z) * a;
    m.rotation.y += differenza(o.yaw, m.rotation.y) * (snapping ? 1 : 1 - exp(-dt * 15));
    let az = ceduto
      ? 'caduta'
      : o.tempo > 0 && o.azione
        ? o.azione
        : o.morso > t
          ? 'morso'
          : moto[o.moto] || o.moto || 'attesa';
    if (az !== f.last || this.ora >= f.prossima) {
      const duree = f.durata(az);
      let u;
      if (ceduto) u = o.caduto ?? 1 - o.tempo / duree;
      else if (o.tempo > 0 && o.azione) u = 1 - o.tempo / duree;
      else if (o.morso > t) u = 1 - (o.morso - t) / duree;
      else if (az === 'salto') u = o.fase || 0;
      else u = (this.ora / duree + (o.serial || 0) * 0.18) % 1;
      const s = this.c.player.s;
      const regards = az === 'attesa' || az === 'seduto' || az === 'sorso';
      const regard =
        regards && d < 7
          ? max(-0.46, min(0.46, differenza(Math.atan2(s.x - p.x, s.z - p.z), m.rotation.y)))
          : 0;
      f.posa(az, u, this.ora - f.ultima, regard, o.parla > t ? 0.5 + 0.5 * sin(this.ora * 38) : 0);
      f.ultima = this.ora;
      f.prossima =
        this.ora +
        (d < 7 || boss ? 0 : lod === 2 ? (k ? 0.16 : 0.086) : k ? 0.072 : 0.034) / Math.max(0.65, velocita);
    }
    if (!doppio) {
      const v = o.id === 'cassano' ? 0.76 : 1;
      const r = scale * v * (ceduto ? 1.44 : 1);
      if (!['salto', 'scala'].includes(az) && pausa > 0.24)
        this.ombra.at(p.x, p.y + 0.027, p.z, m.rotation.y, r, 1, r * 0.74);
      if (!boss && !via && !ceduto) {
        const colore = COLORI[NOMI[o.id].grado];
        if (az === 'seduto' && v === 1 && o.posto !== 'i10')
          this.sgabello.at(
            p.x - sin(m.rotation.y) * 0.067,
            p.y,
            p.z - cos(m.rotation.y) * 0.067,
            m.rotation.y,
            f.size / 1.81,
          );
        if (o.stato === 'libero' && d < 5 && o.posto !== 'i10')
          this.cerchio.at(p.x, p.y + 0.043, p.z, this.ora * 0.34, v, 1, v, 0, 0, colore);
        if (o.stato === 'attivo' && d < 46)
          this.sopra.at(
            p.x,
            p.y + f.size * scale + 0.23 + sin(t * 5) * 0.036,
            p.z,
            t,
            0.059,
            0.09,
            0.059,
            0,
            0,
            o.hp < o.max * 0.3 ? 0xff6654 : 0xbeffa3,
          );
        if (o.sotto > co.t) this.scudo.at(p.x, p.y, p.z, t * 0.067, 5, 3.1, 5);
        if (o.id === 'italo' && d < 19) this.roditori(p, o.sciame > t);
      }
    }
  }
  roditori(p, frenesia) {
    const n = frenesia ? 10 : 4;
    for (let i = 0; i < n; i++) {
      const t = this.ora * (frenesia ? 4 : 1.28) + (PI * i * 2) / n;
      const r = frenesia ? 1.45 + sin(i * 13 + this.ora * 2) * 0.85 : 0.58 + 0.12 * cos(t * 3 + i);
      this.tane.at(
        p.x + r * sin(t),
        p.y + 0.025 + abs(sin(t * 8)) * 0.058,
        p.z + r * cos(t),
        t + PI / 2,
        0.84,
        0.84,
        0.84,
        0.28 * sin(t * 6),
        0.14 * sin(t * 4),
        [0xffffff, 0xffdf9d, 0xa89688][i % 3],
      );
    }
  }

  tick(dt, s) {
    const c = this.c,
      co = c.bosco,
      t = co.t;
    this.ora += dt;
    this.conto++;
    this.raiz.visible = true;
    const r = c.low ? 44 : 71;
    for (const o of co.lista) {
      const d = dist(o, s);
      if (d > r || (o.layer < 0 !== s.layer < 0 && d > 12)) continue;
      if (o.posto === 'i10' && (o.stato === 'libero' || (o.tempoSquadra < 0.89 && o.stato === 'attivo'))) {
        const a = c.parking.cars[0];
        const u = o.stato === 'libero' ? 0 : min(1, o.tempoSquadra / 0.69);
        const v = u * u * (3 - 2 * u);
        const x = a.x - a.m * 0.44 + a.n * 0.056,
          z = a.z + a.n * 0.44 + a.m * 0.056;
        const yaw = Math.atan2(a.n, a.m) - 0.65;
        this.usa(
          o.serial,
          {
            ...o,
            x: x + (o.x - x) * v,
            z: z + (o.z - z) * v,
            y: a.y + 0.04 + (o.y - a.y - 0.04) * v,
            yaw: yaw + v * differenza(o.yaw, yaw),
            moto: 'seduto',
            tempo: u < 0.85 ? 0 : o.tempo,
            scala: 0.949 + v * 0.051,
          },
          dt,
          d,
          t,
        );
      } else this.usa(o.serial, o, dt, d, t);
      if (o.cane) this.usa('cane' + o.serial, { ...o.cane, scala: 0.86, scade: o.scade }, dt, d, t);
      if (o.copie > t)
        for (const i of [-1, 1]) {
          const a = t * 1.07 + i * PI * 0.5;
          const x = o.x + 1.65 * sin(a),
            z = o.z + 1.65 * cos(a);
          if (!o.layer && !c.passaggi.line(o.x, o.z, x, z)) continue;
          this.usa(o.serial + 'alt' + i, { ...o, x, z }, dt, d, t, false, true);
        }
    }
    for (const a of c.game.zombies.actors) {
      if (!a.boss || !a.volto || (!a.dead && (a.baked || a.sospeso))) continue;
      const d = dist(a, s);
      if (d > 127) continue;
      const key = 'finale' + a.id;
      const o = {
        id: a.volto,
        x: a.x,
        z: a.z,
        y: a.y,
        yaw: a.yaw,
        stato: a.dead ? 'ko' : 'furia',
        moto: 'infetto',
        caduto: a.death / 1.06,
        scade: a.dead ? t + Math.max(0.001, (a.lifeAfter || 3.4) - a.death) : 0,
      };
      if (a.swing > 0 && !a.dead) {
        o.azione = 'morso';
        o.tempo = min(0.77, a.swing);
      }
      const f = this.modelli.get(key);
      o.scala = (a.scale * 1.805) / (f?.size || 1.805);
      this.usa(key, o, dt, d, t, true);
    }
    for (const [k, f] of this.modelli) {
      if (f.ancora === this.conto) continue;
      f.chiudi();
      this.modelli.delete(k);
    }
    for (const a of this.batch) a.flush();
    if (this.clock < this.ora) {
      this.clock = this.ora + 8;
      liberaFigure();
    }
  }
}
