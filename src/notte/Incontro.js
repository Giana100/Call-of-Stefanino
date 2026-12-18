import { BoxGeometry, Color, DynamicDrawUsage, InstancedMesh, MeshBasicMaterial, Object3D } from 'three';
import { inizio, ritmo } from '../moto/RegoleOrda.js';
import { stream } from '../sistemi/bilanciamento.js';
import { caratteri, passoBoss } from './Carattere.js';

const { min, max, hypot, cos, sin, PI } = Math;
const ease = (t) => {
  const u = max(0, min(1, t));
  return u * u * (3 - 2 * u);
};

// La stessa partitura accompagna la figura in strada e la ripresa cooperativa.
// L'orologio è quello del preavviso, senza timeout pendenti dopo pausa o salto.
export function ingresso(a, t, dt) {
  a.age = max(0, t - 0.37) * 0.89;
  a.recita = ease((t - 0.28) * 4) * (1 - ease((t - 3.24) * 2));
  a.velo = 1 - ease((t - 1.72) / 1.61);
  a.pulse = 0;
  a.special = 2.2 - max(0, a.age - 2.04);
  a.cast = a.chant = 0;
  a.apparition = false;
  ritmo(a, dt);
}

const temp = new Object3D(),
  tinta = new Color();
// Un solo draw call per il congedo. Tutti i pezzi hanno un tempo di vita
// locale e sono esclusi da contatti, ombre, selezione e replica.
function frammenti(c) {
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial(), 42);
  mesh.name = 'Resti del corteo';
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.count = 0;
  mesh.visible = false;
  c.root.add(mesh);
  return mesh;
}
export function congedo(o, i, t, v) {
  const u = (i * 0.61803398875) % 1;
  const f = (i * 0.31721) % 1;
  const a = i * 2.4 + o.yaw;
  const k = max(0, t - 0.119 * f);
  const g = k * (1.22 + u * 0.77);
  const ampio = ease(k * 7) * (1 - ease((k - 1.04 - f * 0.32) / 0.55));
  let r, h;
  switch (o.id) {
    case 'specchio': {
      // Schegge verticali che si richiudono in una seconda figura.
      r = 0.32 + 0.96 * sin(PI * ease(k / 1.39));
      h = 0.28 + 1.6 * u + 0.46 * sin(g * 4);
      v.scale.set(0.039 + f * 0.06, 0.105 + u * 0.22, 0.018);
      v.rotation.set(g * 4.81, a + k * 1.87, 0.24 + sin(g));
      break;
    }
    case 'campanaro': {
      // Due circonferenze di bronzo, come le onde del battaglio.
      r = 0.14 + (0.88 + 0.32 * (i % 2)) * k;
      h = 1.28 + 0.36 * (i % 2) - 0.7 * k + 0.061 * sin(5 * a + 9 * k);
      v.scale.set(r * 0.227, 0.043, 0.041);
      v.rotation.set(0, a + PI / 2, 0.14 * sin(2 * a + 6 * k));
      break;
    }
    case 'merenda': {
      // I pezzi del piatto e le briciole seguono due parabole.
      r = 0.14 + min(k, 1.24) * (0.61 + 0.71 * u);
      h = 1.13 + g * 1.87 - 6.77 * k * k;
      if (h < 0) {
        const b = max(0, k - 0.684 - 0.12 * u);
        h = max(0, b * (1.78 - 4.9 * b));
      }
      v.scale.set(0.047 + u * 0.132, 0.038, 0.059 + 0.028 * f);
      v.rotation.set(7 * f * min(k, 1.12), a, 1.34 * g * (1 - ease(k)));
      break;
    }
    case 'edicola': {
      // Pagine prese dalla corrente ascendente, poi libere.
      r = 0.21 + 0.99 * k;
      h = 0.76 + 0.58 * u + 0.99 * sin(2.8 * k + u) + 0.56 * k;
      v.scale.set(0.164, 0.217 + f * 0.071, 0.006);
      v.rotation.set(g * 4, a + 1.71 * sin(g * 2), g * 1.91);
      break;
    }
    default: {
      r = (0.37 + 0.33 * u) * (1 - ease(k / 1.71));
      h = 0.12 + f * 0.88 + k * (0.47 + 1.23 * u);
      v.scale.set(0.029 + f * 0.017, 0.088 + u * 0.67, 0.018);
      v.rotation.set(0.092 * sin(a + g), a, 0.13 * cos(a + g));
      break;
    }
  }
  const ang = a + (o.id === 'edicola' ? 1.85 * k : o.id === 'nebbia' ? 3.3 * k : 0);
  v.position.set(o.x + r * cos(ang), o.y + max(0.114, h) * o.scale, o.z + r * sin(ang));
  v.scale.multiplyScalar(ampio);
  return ampio * (0.23 + 0.57 * u);
}

export class Incontro {
  constructor(c) {
    this.c = c;
    this.mappa = c.engine.scene.userData;
    this.resti = frammenti(c);
    this.reset();
  }
  reset() {
    this.c.game.zombies.presagio = null;
    this.storia = this.finale = null;
    delete this.mappa.rintocchi;
    delete this.mappa.ribalta;
    this.visti = new WeakMap();
    this.resti.visible = false;
    this.foschia = 0;
  }
  avvia(b, p, s, t) {
    const c = this.c,
      z = c.game.zombies;
    const a = c.coop
      ? c.coop.host.showBoss.actor
      : z.forma({}, p, s.wave, b, c.game.pending || b, 0, stream(12073 ^ s.wave), 20000);
    if (!a) return;
    if (!c.coop) {
      a.serialNo = -88;
      a.birth = 1;
      a.dormiente = a.sleep = false;
      a.riposo = a.pesoRiposo = 0;
      inizio(a);
    }
    const lampade = (this.mappa.lampade || [])
      .filter((l) => !l.shop && !this.mappa.buio?.has(l.id))
      .map((l) => ({ l, d: hypot(l.p.x - a.x, l.p.z - a.z) }))
      .filter((o) => o.d < 49)
      .sort((u, v) => u.d - v.d)
      .slice(0, 5);
    this.storia = { a, lampade, oscurate: 0, scorso: max(-1, t - 0.117), passi: 0 };
  }
  preludio(p, s, dt) {
    const b = s.boss,
      c = this.c,
      r = c.coop,
      z = c.game.zombies;
    const durata = b.duration || c.game.config.warningSeconds;
    const t = max(0, min(durata, durata - s.timer + (r ? r.sky.now - r.last.time : 0)));
    if (!this.storia || this.storia.a.id !== b.id) this.avvia(b, p, s, t);
    if (!this.storia) return;
    const e = this.storia,
      { a, lampade } = e,
      car = caratteri[a.id];
    if (!r) {
      const d = hypot(p.x - a.x, p.z - a.z);
      a.yaw = Math.atan2(p.x - a.x, p.z - a.z);
      a.playerDistance = d;
      ingresso(a, t, dt);
      z.presagio = t > 0.61 && d > 3.12 && d < 22 && a.layer === (p.layer || 0) ? a : null;
    }
    for (let i = 0; i < car.passi.length; i++) {
      if (e.scorso >= car.passi[i] || t < car.passi[i]) continue;
      const side = i % 2 ? 0.21 : -0.21;
      const position = { x: a.x + side * cos(a.yaw), z: a.z - side * sin(a.yaw), y: a.y + 0.06 };
      const material = a.layer < 0 ? 'water' : a.layer > 0 ? 'tile' : c.level.surface(a.x, a.z);
      c.audio.play('step', {
        position,
        material,
        reference: 10,
        priority: 6,
        rate: car.tono * (i % 2 ? 0.94 : 1.02),
        intensity: 0.86,
      });
      passoBoss(c.audio, a, position, i);
      e.passi++;
    }
    while (e.oscurate < lampade.length && t >= 0.22 + e.oscurate * 0.39) {
      const l = lampade[e.oscurate++].l;
      this.mappa.rintocchi = new Set(this.mappa.rintocchi).add(l.id);
      if (t - e.scorso < 0.32)
        c.audio.presa('switch', { position: l.p, rate: 0.7, intensity: 0.38, reference: 12 });
    }
    this.mappa.ribalta = r || z.presagio ? a : null;
    e.scorso = max(e.scorso, t);
    this.foschia = ease(t / 1.97);
  }
  fine(a) {
    const id = a.id;
    this.finale = { x: a.x, y: a.y, z: a.z, scale: a.scale, yaw: a.yaw, id, t: 0 };
    const car = caratteri[id],
      position = { x: a.x, y: a.y + 0.82, z: a.z };
    this.c.audio.presa(car.addio, {
      position,
      rate: car.tono,
      reference: 10,
      delay: 0.17,
      intensity: 0.95,
      priority: 6,
    });
    this.c.audio.presa(car.veste, {
      position,
      rate: 0.71 * car.tono,
      reference: 11,
      delay: 0.67,
      intensity: 0.56,
      priority: 5,
    });
  }
  tick(dt, p, s) {
    const z = this.c.game.zombies;
    if (s.phase === 'warning' && caratteri[s.boss?.id]) this.preludio(p, s, dt);
    else {
      if (this.storia) {
        this.storia = z.presagio = null;
        delete this.mappa.rintocchi;
        delete this.mappa.ribalta;
      }
      this.foschia = max(0, this.foschia - dt * 0.71);
    }
    for (const a of z.actors) {
      if (!a.boss || a.echo || !a.dead || this.visti.get(a) === a.serialNo || !caratteri[a.id]) continue;
      this.visti.set(a, a.serialNo);
      this.fine(a);
    }
    const o = this.finale;
    if (o) {
      const mesh = this.resti;
      o.t += dt;
      mesh.visible = o.t < 2.04;
      if (!mesh.visible) this.finale = null;
      else {
        mesh.count = this.c.low ? 18 : 42;
        for (let i = 0; i < mesh.count; i++) {
          const luce = congedo(o, i, o.t, temp);
          temp.updateMatrix();
          mesh.setMatrixAt(i, temp.matrix);
          mesh.setColorAt(i, tinta.setHex(caratteri[o.id].colore).multiplyScalar(luce));
        }
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      }
    }
    return this.foschia;
  }
}
