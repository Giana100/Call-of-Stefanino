import { orologio } from '../alba/Tempo.js';
import { cortili } from './Cortili.js';
import { Cedimenti } from './Cedimenti.js';
import { passerelle } from './Passerelle.js';
import { ambienti, tagliato } from './Piante.js';
import { prepara } from './Interni.js';
import { group } from '../sistemi/Scena.js';

const cella = (x, z) => Math.floor(x / 12) * 2048 + Math.floor(z / 12);
const { sin } = Math;

export class LucoNotte {
  constructor(c) {
    this.c = c;
    this.root = group(c.root, 'Luco · notturno');
    this.botteghe = group(c.engine.scene ?? c.root, 'Le contrade · locali di gioco');
    this.locali = ambienti.map((a) => prepara(c, a.contrada ? this.botteghe : this.root, a));
    this.permanenti = this.locali.filter((a) => a.contrada);
    this.casse = this.locali.filter((b) => b.cassa).map((b) => b.cassa);
    this.mappa = new Map();
    this.tetti = passerelle(c);
    this.crolli = new Cedimenti(c, this.root);
    this.cortili = cortili(c, this.root);
    this.revisione = 0;
    for (const b of this.locali) {
      const x = b.x + b.mid * b.m - b.depth * 0.5 * b.n,
        z = b.z - b.mid * b.n - b.depth * 0.5 * b.m;
      b.cx = x;
      b.cz = z;
      const r = Math.hypot((b.right - b.left) * 0.5, b.depth * 0.5) + 1;
      for (let i = Math.floor((x - r) / 12); i <= Math.floor((x + r) / 12); i++)
        for (let j = Math.floor((z - r) / 12); j <= Math.floor((z + r) / 12); j++) {
          const key = i * 2048 + j;
          if (!this.mappa.has(key)) this.mappa.set(key, []);
          this.mappa.get(key).push(b);
        }
    }
    this.avvia(false);
  }
  avvia(on) {
    this.attiva = this.root.visible = !!on;
    this.c.engine.ingressi?.attiva(this.attiva);
    this.tetti.attiva(on);
    this.c.engine.touchShadow?.();
    this.crolli.reset();
    this.secondi = 0;
    for (const o of this.cortili) o.disabled = !on;
    this.revisione++;
    for (const b of this.locali) {
      for (const o of b.oggetti) o.disabled = !on && !b.contrada;
      b.luci.visible = true;
      b.node.visible = !!on || !!b.contrada;
      b.apertura = 0;
      if (b.blocchi.length) this.serranda(b, 0);
    }
    if (on) this.avanza(0);
    this.c.passaggi?.refresh();
  }
  // La facciata e i vetri originali sono sostituiti dalla sezione esplicita
  // in Interni, inclusi i tratti pieni, i davanzali e gli architravi.
  taglio(o, x, z) {
    if (!o.p && !o.edificio) return false;
    const list = this.mappa.get(cella(x, z));
    if (!list) return false;
    for (const b of list) {
      if (!this.attiva && !b.contrada) continue;
      if (o.id !== b.id && o.kind !== 'infisso') continue;
      const u = (x - b.x) * b.m - (z - b.z) * b.n,
        v = (x - b.x) * b.n + (z - b.z) * b.m;
      if (u >= b.left && u <= b.right && v <= 0.61 && v >= -b.depth - 0.61) return true;
    }
    return false;
  }
  dentro(x, z) {
    const list = this.mappa.get(cella(x, z));
    if (list)
      for (const b of list) {
        if (!this.attiva && !b.contrada) continue;
        const u = (x - b.x) * b.m - (z - b.z) * b.n,
          v = (x - b.x) * b.n + (z - b.z) * b.m;
        if (u >= b.left && u <= b.right && v <= 0.037 && v >= -b.depth - 0.037) return b;
      }
  }
  interno(s) {
    if (s.layer) return;
    const b = this.dentro(s.x, s.z);
    if (b) return b.name === 'valeri' ? 'valeri' : 'casa';
  }
  raggio(r, d) {
    const level = this.c.level;
    let h = level.hit(r, d);
    if (!h) return h;
    let salto = 0,
      ray;
    for (let j = 0; h && j < 24; j++) {
      const p = h.point;
      if (!tagliato(p.x, p.y, p.z, this.attiva)) break;
      salto += h.distance + 0.016;
      if (salto >= d) return null;
      ray ??= r.clone();
      r.at(salto, ray.origin);
      h = level.hit(ray, d - salto);
    }
    if (salto && h) h.distance += salto;
    return h;
  }
  serranda(b, t) {
    b.apertura = t;
    for (const { volume: o, node, h } of b.blocchi) {
      const y = (h - 0.109) * t;
      o.h = h - y;
      node.position.y = y;
      node.scale.y = o.h / h;
      o.y = b.y + y;
      o.ghost = t >= 0.914;
      o.label = t > 0 ? '' : 'Serranda · apre a ' + orologio(b.apreA);
    }
  }
  avanza(t) {
    const n = Math.floor(t + 1e-6);
    if (!this.attiva || this.secondi >= n) return;
    this.crolli.avanza(this.secondi, n);
    this.secondi = n;
    for (const b of this.locali) {
      if (b.apreA > n || !b.blocchi.length || b.apertura > 0) continue;
      // Cambio deterministico anche per chi si collega in una partita in corso.
      this.serranda(b, 1);
      this.revisione++;
      if (!this.c.sim && this.c.run && this.c.player) {
        const s = this.c.player.s;
        if (Math.hypot(s.x - b.cx, s.z - b.cz) < 44) {
          this.c.foley.play('creak', b.blocchi[0].volume, 0.84, 0.67);
          this.c.emit('subtitle', { line: 'Ha ceduto la serranda del fondo.' });
        }
      }
    }
  }
  mostra(s, t) {
    if (this.attiva) this.crolli.mostra(s);
    const lim = this.c.low ? 48 : 92;
    for (const b of this.attiva ? this.locali : this.permanenti) {
      b.node.visible = s.layer >= 0 && (b.cx - s.x) ** 2 + (b.cz - s.z) ** 2 < lim * lim;
      if (!b.node.visible) continue;
      b.luci.visible =
        this.secondi < 180 ||
        (b.name !== 'fondo' && this.secondi < 540) ||
        (Math.cos(b.x * 1.51 + t * 0.112) > 0.028 && sin(t * 11.37 + b.z) < 0.95);
      if (b.lampada) b.lampada.value = Number(b.luci.visible);
    }
  }
}
