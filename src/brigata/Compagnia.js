import { para, terminaGuardia } from './Parata.js';
import { Ray } from 'three';
import { EQUIPMENT, PRODUCTS_BY_ID as prodotti } from '../sistemi/Dispensa.js';
import { piazza, V, P, centro, attivo, faccia, quant, luci, riporta, ricordo, visibile } from './Piazza.js';
import { azioni, secondario, ricaricato } from './Attacchi.js';
import { aggiornaMira, sfoglia } from './Memoria.js';

const { min, max, abs, hypot, cos, sin } = Math;
export class Compagnia {
  constructor(combat) {
    this.combat = combat;
    this.c = combat.ctx;
    this.m = piazza(this.c);
    this.reset();
  }
  get z() {
    return this.c.game.zombies;
  }
  reset() {
    terminaGuardia(this);
    this.m.pulisci(this);
    this.prima = null;
    this.s = null;
    this.album = [];
    this.nodo = this.pratica = this.fantasma = this.giro = null;
    this.d = {};
    this.gesto = 0;
    this.pronto = 0;
    this.altra = false;
  }
  get rng() {
    return this.c.rng || this.c.run?.rng || Math.random;
  }
  get chi() {
    return this.s?.member || 0;
  }
  prepara(s) {
    this.s = s;
    if (s.gruppo !== this.d) s.gruppo = this.d;
  }
  attiva(w) {
    this.w = w;
    if (w.gruppo) {
      const d = this.d;
      if (w.key === 'comune') this.corrente();
      if (w.key === 'proloco' && (this.c.loadout.levels?.get(w.id) || 0) >= 5) d.santino = 1;
    }
  }
  corrente() {
    const s = this.s;
    const n = luci.length - this.m.buio.size;
    s.mag[prodotti.comune.id] = n;
    if (s.weapon === prodotti.comune.id) s.ammo = n;
    return n;
  }
  dica(line) {
    this.combat.emit('subtitle', { line });
  }
  crea(k, p, vita, passo, extra) {
    return this.m.crea(this, k, p, vita, passo, extra);
  }
  battuta(p, line, color = 0xffebbf, vita = 1.78) {
    this.m.limita('fumetto', 5, this);
    return this.crea('fumetto', p, vita, null, { info: [line, color] });
  }
  punto(a, testo, ...args) {
    return this.battuta(P(a, 2.19 * a.scale), testo, ...args);
  }
  mira() {
    const cam = this.c.engine.cam;
    return new Ray(cam.position.clone(), cam.getWorldDirection(V()));
  }
  bersaglio(ray, r, pad = 0.012, skip) {
    if (!this.c.run.night) return;
    return this.z.limbs.cast(ray, this.combat.wall(ray, r)?.distance ?? r, skip, pad);
  }
  visibile(p, a) {
    return visibile(this, p, a);
  }
  colpisci(a, w, d, dir, extra = {}, zone = 1) {
    if (!a || a.dead || a.downUntil) return;
    return this.z.limbs.apply(a, d, zone, { food: true, weapon: w.key, dir, area: true, ...extra });
  }
  cancella(a, w) {
    if (!a || a.dead || a.downUntil) return;
    return this.colpisci(a, w, a.maxHp * 8 + 500, V(0, 0.1, -1), { ultimate: true, escluso: true });
  }
  // Gli esili a tempo non chiudono lo scontro finale.
  congeda(a) {
    if (!a || a.dead) return false;
    const g = this.c.game;
    a.dead = true;
    a.lifeAfter = 0;
    a.death = 0;
    if (a.boss) {
      if (a.ruolo === 'finale' && !this.m.ritorni.some((r) => r.dati.serial === a.serialNo)) {
        this.m.ritorni.push({ al: g.state.seconds + 12, dati: ricordo(a) });
      }
      g.fineBoss();
    }
    g.state.active = max(0, g.state.active - 1);
    return true;
  }
  spruzzo(p, dir, w, n = 14, color = w.color) {
    this.combat.emit('crumbs', { pos: p, key: w.key, normal: dir, color, n });
  }
  traccia(a, b, w) {
    this.combat.emit('trace', { start: a, end: b, key: w.key, tool: w });
  }
  piatto(ray, s, w, power, muzzle) {
    this.prepara(s);
    this.attiva(w);
    return azioni[w.key](this, ray, s, w, power, muzzle);
  }
  alternativa(ray, s, w) {
    this.prepara(s);
    const fn = secondario[w.key];
    if (!fn || this.pronto > 0) return;
    this.pronto = fn(this, ray, s, w) ?? 0.32;
    this.d.gesto = [w.id, ++this.gesto];
  }
  tick(dt, s) {
    this.prepara(s);
    const w = EQUIPMENT[s.weapon],
      d = this.d;
    if (!w) return;
    if (this.prima !== w) this.attiva(w);
    this.prima = w;
    this.pronto = max(0, this.pronto - dt);
    if (d.accecato > 0) d.accecato = max(0, d.accecato - dt);
    if (this.scudo) para(this, dt);
    const possibile =
      !s.climbing &&
      !s.action &&
      s.reload < 0 &&
      s.swap < 0.1 &&
      this.c.run.hp > 0 &&
      this.c.attivo?.() !== false;
    const azi = s.ordine;
    s.ordine = 0;
    if (s.rifornito != null) {
      const r = EQUIPMENT[s.rifornito];
      s.rifornito = null;
      if (r) ricaricato(this, s, r);
    }
    if (w.key === 'comune') {
      if (this.corrente() === 0 && s.segnala && !d.ticket) {
        d.ticket = 1;
        d.gesto = [w.id, ++this.gesto];
        this.dica('Segnalazione protocollata · 45 giorni lavorativi');
      }
      s.segnala = 0;
    }
    if (w.gruppo && possibile) {
      const azione = s.impulso || (s.alt && !this.altra);
      if (w.key === 'foto' && (azi || (s.albumAperto && azione))) sfoglia(this, !!(s.alt || s.impulso));
      else if (azi || azione) this.alternativa(this.mira(), s, w);
    }
    this.altra = !!s.alt;
    s.impulso = false;
    aggiornaMira(this, dt, s, w, possibile);
    if (this.m.azioni.length) this.m.aggiorna(this, dt);
    const mute = this.m.ritorni;
    for (let j = mute.length - 1; j >= 0; j--) {
      const r = mute[j],
        g = this.c.game;
      if (g.state.seconds < r.al || g.state.phase === 'idle') continue;
      const a = riporta(this, r.dati);
      if (a) {
        this.punto(a, r.domani ? 'È già domani?' : r.foto ? 'Di nuovo insieme!' : 'Eccomi, ho cenato.');
        mute.splice(j, 1);
      }
    }
  }
}
