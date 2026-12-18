import { MathUtils } from 'three';

const { max, min, sin, cos, atan2, PI, exp } = Math;
const { smoothstep, damp } = MathUtils;
const $ = (id) => document.getElementById(id);
const unit = (x) => max(0, min(1, x));

// L'angolo viene ricalcolato dal punto del colpo, anche se il giocatore
// si sposta o attraversa la discontinuità fra -π e +π mentre è ferito.
export function provenienza(s, p) {
  const x = p.x - s.x,
    z = s.z - p.z;
  if (!Number.isFinite(x + z) || x * x + z * z < 0.0004) return;
  const dir = atan2(x, z) - s.yaw;
  return atan2(sin(dir), cos(dir));
}
export function ferita(hp) {
  const h = unit(hp);
  const stanchezza = 1 - smoothstep(h, 0.15, 0.5);
  const battito = 1 - smoothstep(h, 0.05, 0.3);
  const crisi = 1 - smoothstep(h, 0, 0.05);
  const colore = 0.54 * (1 - smoothstep(h, 0.042, 0.15)) + 0.17 * crisi;
  const bordo =
    0.125 * (1 - smoothstep(h, 0.45, 0.75)) + 0.168 * stanchezza + 0.28 * battito + 0.14 * crisi;
  return { bordo, colore, stanchezza, battito, crisi };
}
export function conferma(d) {
  const classe = d.killed ? 'kill' : d.critical ? 'critical' : d.armored ? 'metal' : 'regular';
  const forza = unit((d.amount || 0) / 100);
  const durata = d.killed ? 0.43 : d.critical || d.armored ? 0.286 : 0.174 + forza * 0.061;
  const priorita = (d.killed ? 16 : 0) + (d.boss ? 4 : 0) + (d.critical ? 2 : 0) + (d.armored ? 1 : 0);
  return { classe, durata, priorita, forza };
}
const icona =
  '<svg viewBox="-22 -22 44 44" aria-hidden="true">' +
  '<path class="bracci" d="M-6-6 -15-15 M6-6 15-15 M-6 6 -15 15 M6 6 15 15"/>' +
  '<path class="critico" d="M-5-14 0-18 5-14"/>' +
  '<path class="piastre" d="M-18-7 -18 6 -13 10M18-7 18 6 13 10"/>' +
  '<path class="capo" d="M-7 16 0 20 7 16"/></svg>';
const arco =
  '<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M45 31 Q100 -9 155 31 Q100 3 45 31 Z"/><path d="M95 22 L100 18 L105 22 L100 26 Z"/></svg>';
export class Risposta {
  constructor(c) {
    this.c = c;
    this.gui = null;
    this.reset();
  }
  reset() {
    this.ora = this.ultimo = this.serie = this.vitalita = this.eta = 0;
    this.urto = this.lato = this.grigio = this.trauma = this.metallo = this.intensita = 0;
    this.stopAt = -1;
    this.protezione = false;
    this.attivo = null;
    this.budget = 0;
    this.c.engine.scene.userData.perdita = 0;
    if (!this.gui) return;
    this.gui.segno.style.opacity = '0';
    this.gui.insegna.textContent = '';
    this.gui.anello.hidden = true;
    this.gui.bordo.style.opacity = '0';
    for (const a of this.gui.archi) {
      a.t = 0;
      a.dom.hidden = true;
    }
  }
  avvia() {
    const segno = $('marker'),
      insegna = $('event'),
      anello = $('towards'),
      bordo = $('wounds');
    if (!segno || !anello || !insegna || !bordo) return;
    if (!this.gui) {
      segno.innerHTML = icona;
      anello.replaceChildren();
      const archi = Array.from({ length: 4 }, () => {
        const dom = document.createElement('div');
        dom.innerHTML = arco;
        anello.append(dom);
        return { dom, t: 0 };
      });
      this.gui = { segno, insegna, anello, bordo, archi };
    }
    this.reset();
  }
  origine(d, scudo = false) {
    if (!this.gui) return;
    const s = this.c.player.s,
      dir = provenienza(s, d);
    if (dir === undefined) return;
    this.lato = sin(dir);
    if (!this.c.opt.direction) return;
    let scelto;
    for (const a of this.gui.archi) {
      if (a.t > 0 && cos(a.ang - dir) > 0.913) {
        scelto = a;
        break;
      }
      if (!scelto || a.t < scelto.t) scelto = a;
    }
    Object.assign(scelto, { x: d.x, z: d.z, y: d.y, t: scudo ? 0.786 : 1.03, ang: dir });
    scelto.dom.dataset.fonte = scudo ? 'shield' : 'hit';
    scelto.dom.hidden = false;
    this.gui.anello.hidden = false;
  }
  subisci(d, k = 'damage') {
    const forza = unit((d.taken ?? d.absorbed ?? d.amount ?? 12) / 32);
    const corazza = k === 'shield';
    if (k !== 'fall') this.origine(d, corazza);
    else this.lato = 0;
    this.trauma = max(this.trauma, corazza ? 0.11 : 0.18 + 0.42 * forza);
    this.urto = max(this.urto, corazza ? 0.27 : 0.38 + 0.62 * forza);
    if (corazza) {
      this.metallo = d.left ? 0.46 : 1;
      this.c.audio.presa?.(d.left ? 'plate' : 'break', {
        intensity: d.left ? 0.51 : 0.75,
        rate: d.left ? 0.88 : 0.71,
        priority: 7,
      });
      if (!d.left) this.c.audio.presa?.('tin', { intensity: 0.68, rate: 0.66, delay: 0.068, priority: 7 });
    } else {
      this.grigio = max(this.grigio, 0.117 + 0.178 * forza);
    }
  }
  confermaColpo(d) {
    if (!this.gui) return;
    const cur = conferma(d),
      a = this.attivo;
    if (d.killed) {
      if (this.ora - this.ultimo > 1.78) this.serie = 0;
      this.ultimo = this.ora;
      this.serie++;
    }
    const blocca =
      a && this.ora - a.ora < (a.classe === 'kill' ? 0.255 : 0.093) && a.priorita > cur.priorita;
    if (!blocca || d.killed) {
      const { segno, insegna } = this.gui;
      this.attivo = { ...cur, ora: this.ora };
      segno.dataset.hit = cur.classe;
      segno.classList.toggle('testa', !!d.critical);
      segno.classList.toggle('ferro', !!d.armored);
      segno.classList.toggle('capofila', !!d.boss);
      const testo = d.killed
        ? d.boss
          ? 'Capobanda eliminato'
          : this.serie > 1
            ? 'Eliminati × ' + this.serie
            : 'Eliminato'
        : d.armored
          ? 'Corazza'
          : d.critical
            ? 'Critico'
            : d.detached
              ? 'Distacco'
              : '';
      insegna.textContent = testo;
      insegna.dataset.hit = cur.classe;
    }
    if (this.budget > 0) {
      this.budget--;
      this.schegge(d);
    }
    if (!blocca || d.killed) this.c.foley.emit('impact', d.killed ? { ...d, serie: this.serie } : d);
    const forte = d.detached || d.critical || (d.killed && d.boss);
    if (forte && this.ora > this.stopAt && !this.c.opt.riduci) {
      this.c.stop = d.killed && d.boss ? 0.059 : d.detached ? 0.031 : 0.021;
      this.stopAt = this.ora + 0.129;
    }
    this.intensita = max(this.intensita, (forte ? 0.48 : 0.14) + 0.32 * cur.forza);
  }
  bersaglio(nome) {
    if (!this.gui) return;
    const { segno, insegna } = this.gui;
    this.attivo = { ...conferma({}), ora: this.ora, durata: 0.36 };
    segno.className = '';
    segno.dataset.hit = insegna.dataset.hit = 'regular';
    insegna.textContent = nome;
  }
  schegge(d) {
    const pos = d.point;
    if (!pos || !this.c.fx) return;
    if (d.lastra) {
      const s = this.c.fx.piece(pos, 0x839497, 1.44, 0.093, 0.649, 'crumb', 11);
      s.v.y = 1.84;
    }
    const ferro = d.armored,
      ghiaccio = d.materia === 'gelo';
    const colore = ferro
      ? 0xffcf83
      : ghiaccio
        ? 0xaddfe9
        : d.materia === 'crosta'
          ? 0xbb8741
          : d.materia === 'spora'
            ? 0x9db95c
            : d.critical
              ? 0xbb4633
              : 0x802f27;
    const n = this.c.low ? 2 : ferro || d.critical ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const luce = ferro && i % 2 && this.c.opt.lampi > 0.15;
      const q = this.c.fx.piece(
        pos,
        colore,
        ferro ? 2.2 : 0.91,
        0.012 + 0.014 * (i % 3),
        0.155 + 0.061 * (i % 4),
        luce ? 'glow' : 'crumb',
        8,
      );
      if (d.dir) {
        q.v.x += d.dir[0] * 0.81;
        q.v.z += d.dir[2] * 0.81;
      } else if (d.actor?.body?.direction) q.v.addScaledVector(d.actor.body.direction, 0.81);
    }
  }
  tick(dt, s) {
    this.ora += dt;
    this.budget = this.c.low ? 3 : 7;
    const u = this.gui,
      c = this.c,
      r = c.run,
      opt = c.opt;
    if (!u || !r) return;
    const a = this.attivo,
      ora = this.ora;
    if (a) {
      const t = unit((ora - a.ora) / a.durata);
      const scala = a.classe === 'kill' ? 1.055 : a.classe === 'critical' ? 1 : 0.786;
      const scatto = opt.riduci ? 0 : (0.37 + a.forza * 0.18) * exp(-14 * t) - 0.061 * sin(PI * t);
      u.segno.style.opacity = String(1 - smoothstep(t, 0.386, 1));
      u.segno.style.transform = 'translate(-50%,-50%) scale(' + (scala + scatto) + ')';
      u.insegna.style.opacity = String(1 - smoothstep(t, 0.558, 1));
      if (t === 1) {
        this.attivo = null;
        u.insegna.textContent = '';
      }
    }
    if (!u.anello.hidden) {
      let any = false;
      for (const arco of u.archi) {
        if (arco.t <= 0) continue;
        arco.t = opt.direction ? max(0, arco.t - dt) : 0;
        const n = arco.dom;
        n.hidden = arco.t <= 0;
        if (n.hidden) continue;
        any = true;
        arco.ang = provenienza(s, arco) ?? arco.ang;
        n.style.transform = 'rotate(' + arco.ang + 'rad)';
        n.style.opacity = String(min(1, arco.t * 2.8));
      }
      u.anello.hidden = !any;
    }
    const hp = r.night ? unit(r.hp / r.maxHp) : 1;
    const stress = ferita(hp);
    const medaglia = !!r.timers?.armor;
    if (this.protezione && !medaglia) {
      this.metallo = 0.79;
      c.audio.presa?.('plate', { rate: 0.62, intensity: 0.6, priority: 6 });
    }
    this.protezione = medaglia;
    this.eta += dt * (0.86 + stress.battito * 0.963);
    const pulse = opt.riduci ? 0 : Math.pow(max(0, cos(this.eta * PI * 2)), 5);
    const battito = (0.062 * stress.battito + 0.21 * stress.crisi) * pulse;
    const feritaLuce = (opt.lampi ?? 1) * (opt.riduci ? 0.346 : 1);
    const base = stress.bordo * (opt.riduci ? 0.51 : 1);
    this.vitalita = damp(this.vitalita, base, base > this.vitalita ? 6.61 : 3.08, dt);
    const ampiezza = this.vitalita + feritaLuce * (this.trauma + battito);
    u.bordo.style.opacity = String(unit(max(ampiezza, this.metallo * feritaLuce * 0.68)));
    u.bordo.classList.toggle('protetto', this.metallo > max(0.16, 2 * this.trauma));
    c.engine.scene.userData.perdita = damp(
      c.engine.scene.userData.perdita || 0,
      (stress.colore + this.grigio) * (opt.riduci ? 0.4 : 1),
      5.82,
      dt,
    );
    const cam = c.engine.cam;
    const peso = (opt.shake ?? 1) * (opt.riduci ? 0.232 : 1);
    // Solo l'inquadratura. Non spostare la direzione di tiro né il puntatore.
    if (peso && (this.urto > 0.002 || this.intensita > 0.002 || stress.stanchezza > 0)) {
      const b = this.urto;
      cam.rotation.z +=
        peso * (this.lato * 0.036 * b + 0.009 * b * sin(31 * ora) + 0.0045 * this.intensita);
      cam.rotation.x +=
        peso *
        (-0.017 * b +
          0.023 * b * sin(35 * ora) +
          0.0031 * stress.stanchezza * sin(5 * ora) +
          0.009 * this.intensita);
    }
    this.urto *= exp(-8.2 * dt);
    this.grigio *= exp(-4.69 * dt);
    this.metallo *= exp(-4.93 * dt);
    this.trauma *= exp(-4.2 * dt);
    this.intensita *= exp(-17 * dt);
  }
}
