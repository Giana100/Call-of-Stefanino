import { inizio, ritmo } from '../moto/RegoleOrda.js';
import { stream } from '../sistemi/bilanciamento.js';
import { PORTATILI, FPS_MOBILE } from './Portatile.js';
import { matrice, portatile, NOMI, PROFILI } from './Profili.js';
import { riepilogo } from './Regolatore.js';
// Rotta breve ripetuta per ogni profilo. Non avvia una partita e non salva punteggi.
export function consiglia(misure, traguardo, hz = 60) {
  const possibile = Math.min(traguardo || hz, hz);
  const f = misure.filter((x) => x.fps > 0 && Number.isFinite(x.p95));
  const sostenuti = f.filter((x) => {
    const target = Math.min(hz, FPS_MOBILE[PORTATILI.indexOf(x.id)] ?? possibile);
    return x.fps >= target * 0.922 && x.p95 <= 1430 / target;
  });
  return sostenuti.at(-1) ?? f.slice().sort((a, b) => b.fps - a.fps || a.p95 - b.p95)[0];
}
export class BancoProva {
  constructor() {
    this.acceso = false;
    this.risultato = null;
  }
  avvia({ engine, manager, opt, vm, player, orologio }, done) {
    if (this.acceso) return;
    Object.assign(this, { engine, manager, opt, vm, player, orologio, done });
    this.acceso = true;
    this.profili = portatile(opt) ? PORTATILI : PROFILI;
    this.risultati = [];
    this.sagome = [];
    const centro = { x: 68.35, z: -137.95, yaw: 2.56, pitch: 0 };
    const rng = stream(1974);
    const z = manager.game.zombies;
    // Comparse create sul terreno percorribile senza prendere attori dall'orda
    // o modificare il generatore casuale e i contatori della partita.
    for (let k = 0; k < 700 && this.sagome.length < 50; k++) {
      const a = centro.yaw + (rng() - 0.5) * 1.99,
        d = 4 + Math.sqrt(rng()) * 34;
      const p = { x: centro.x + Math.sin(a) * d, z: centro.z - Math.cos(a) * d };
      if (engine.geoBlocked(p.x, p.z) || this.sagome.some((g) => Math.hypot(g.x - p.x, g.z - p.z) < 1.45))
        continue;
      const j = this.sagome.length;
      const actor = z.forma({}, centro, 12, null, p, null, rng, 810000 + j);
      actor.birth = 1;
      actor.serialNo = 710000 + j;
      actor.age = 6;
      inizio(actor);
      this.sagome.push(actor);
    }
    this.centro = centro;
    this.ratio = engine.ratio;
    this.vista = {
      position: engine.cam.position.clone(),
      rotation: engine.cam.rotation.clone(),
      fov: engine.cam.fov,
    };
    this.el = document.createElement('section');
    this.el.id = 'calibra13';
    this.el.innerHTML =
      '<div><small>PROVA GRAFICA   /   LUCO DI MUGELLO</small><strong></strong><div><div></div></div></div><button>Interrompi · Esc</button>';
    this.el.querySelector('button').onclick = () => this.fine(false);
    document.body.append(this.el);
    document.body.classList.add('calibrando13');
    this.campioni = this.el.querySelector('strong');
    this.progress = this.el.querySelector('div div div');
    this.sequenza = 0;
    this.cambia();
  }
  cambia() {
    this.precedente = null;
    this.lista = [];
    this.inizio = 0;
    for (const a of this.sagome) {
      a.walk = a.seed;
      a.age = 6;
      inizio(a);
    }
    this.tratto = 0;
    this.passo = 0;
    this.id = this.profili[this.sequenza];
    const p = matrice(this.id);
    this.q = p.quality;
    this.manager.game.zombies.rig.lodScale = this.q === 0 ? 0.71 : 1;
    this.engine.tune({ ...this.opt, ...p });
    this.vm.regola(this.engine.video.fpsTextures);
    this.vm.update(0, this.player.s);
  }
  disegna(dt) {
    const m = this.manager,
      s = this.tratto,
      t = Math.min(1.3, this.passo);
    const rig = m.game.zombies.rig;
    if (s === 0) {
      m.camera(68.35, -137.95, 1.71, 133 + 19 * t, -3, 68);
      for (const a of this.sagome) {
        a.age += dt;
        a.walk += dt * 3;
        ritmo(a, dt);
      }
      this.centro.yaw = -this.engine.cam.rotation.y;
      rig.draw(this.sagome, this.centro, 6 + t);
    } else {
      m.camera(-181.81 + 1.3 * t, 125.86, 15, 133 - 5 * t, -14.67, 62);
      rig.hide();
    }
    m.env.update(dt, {
      mode: 'day',
      night: s ? 0.126 : 0.023,
      quality: this.q,
      weather: s ? 'temporale' : 'sereno',
      time: 33 + t,
    });
    this.engine.draw(dt, { lookX: 0, lookY: 0 }, s ? null : this.vm);
  }
  avanza(t) {
    if (document.hidden) {
      this.precedente = null;
      return;
    }
    const dt = this.precedente == null ? 0 : Math.max(0, (t - this.precedente) * 0.001);
    this.precedente = t;
    if (this.passo >= 0.37 && dt > 0) this.lista.push(dt * 1000);
    this.passo += dt;
    if (this.passo > 1.17 && this.lista.length >= this.inizio + 4) {
      if (this.tratto === 1) {
        this.risultati.push({ id: this.id, ...riepilogo(this.lista) });
        if (++this.sequenza === this.profili.length) {
          this.fine(true);
          return;
        }
        this.cambia();
      } else {
        this.tratto++;
        this.passo = 0;
        this.precedente = null;
        this.inizio = this.lista.length;
        this.engine.touchShadow();
      }
    }
    const t0 = this.tratto + Math.min(1, this.passo / 1.17);
    this.progress.style.width = (100 * (this.sequenza + t0 / 2)) / this.profili.length + '%';
    this.campioni.textContent =
      this.sequenza +
      1 +
      ' / 5    ·    ' +
      NOMI[this.id] +
      (this.tratto ? '    /    Tetti' : '    /    Valeri   ·   ' + this.sagome.length + ' infetti');
    this.disegna(Math.min(dt, 0.07));
  }
  fine(ok) {
    if (!this.acceso) return;
    this.acceso = false;
    this.el.remove();
    document.body.classList.remove('calibrando13');
    this.manager.game.zombies.rig.hide();
    this.manager.game.zombies.rig.lodScale = this.opt.quality === 0 ? 0.71 : 1;
    this.sagome = [];
    this.engine.tune(this.opt);
    this.vm.regola(this.engine.video.fpsTextures);
    this.vm.update(0, this.player.s);
    this.engine.resize(this.ratio);
    const c = this.engine.cam,
      v = this.vista;
    c.position.copy(v.position);
    c.rotation.copy(v.rotation);
    c.fov = v.fov;
    c.updateProjectionMatrix();
    this.manager.env.update(0, {
      mode: 'menu',
      quality: this.opt.quality,
      time: this.manager.clock,
      night: this.manager.mix,
    });
    this.engine.film?.invalidate();
    this.engine.touchShadow();
    if (ok) {
      const hz = Math.max(30, Math.round(Math.max(...this.risultati.map((v) => v.fps), this.orologio.hz)));
      this.risultato = {
        voci: this.risultati,
        consiglio: consiglia(this.risultati, this.opt.goal, hz),
        hz,
        goal: this.opt.goal,
      };
    }
    this.done?.(ok ? this.risultato : null);
  }
}
