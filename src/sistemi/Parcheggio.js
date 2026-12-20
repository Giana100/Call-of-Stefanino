import { abbandono, anta, accendi, sinistro } from '../notte/Fuga.js';
import { Model, group, steel, lit, distance2, soloFisica } from './Scena.js';
import { local, placeNear } from './InteractionManager.js';
import { vehicle } from './Mezzi.js';
import { location, fixtures } from './Serramenti.js';
import { VEHICLES, TRAFFIC } from './bilanciamento.js';
import points from './luoghi.json' with { type: 'json' };
const { PI, sin, cos, max, min, hypot, atan2 } = Math;
const blue = 0x8be7fa,
  red = 0xff4325;
export function leaning(node, a, level, half) {
  const left = level.alt(a.x + a.m * 0.621, a.z - a.n * 0.621);
  const right = level.alt(a.x - a.m * 0.621, a.z + a.n * 0.621);
  const up = level.alt(a.x + a.n * half, a.z + a.m * half);
  const down = level.alt(a.x - a.n * half, a.z - a.m * half);
  const height = (up + down) * 0.5;
  node.rotation.set(atan2(down - up, 2 * half), atan2(a.n, a.m), atan2(left - right, 1.242), 'YXZ');
  node.position.set(a.x, height + 0.009, a.z);
  return height;
}
export class Parcheggio {
  constructor(c) {
    this.c = c;
    this.cars = [];
    this.root = group(c.root, 'Parcheggi');
    for (const [i, item] of points.auto.entries()) {
      const b = location(c, this.root, 'Bagagliaio', item);
      const type = ['panda2', 'panda', 'berlina'][i % 3];
      const modello = (b.modello = i === 0 ? 'i10' : type);
      const { m, lid, hinge } = vehicle(modello, (i * 5 + 3) % 9);
      const [l, w] = VEHICLES[type],
        L = l * 0.5;
      b.y = leaning(b.node, b, c.level, L * 0.64);
      b.dim = L;
      b.index = i;
      b.normale = m.mesh(b.node, steel, true);
      const perdita = (b.relitti = abbandono(i, l, w));
      if (!soloFisica() && (perdita.urto || perdita.lato)) {
        b.rottame = vehicle(modello, (i * 5 + 3) % 9, perdita).m.mesh(b.node, steel, true);
        b.rottame.visible = false;
      }
      const lampadine = new Model();
      for (const side of [-1, 1]) {
        lampadine.box([side * (w / 2 - 0.043), 0.726, L - 0.021], [0.064, 0.111, 0.036], 0xff9f19);
        lampadine.box([side * (w / 2 - 0.085), 0.805, -L + 0.018], [0.131, 0.073, 0.015], 0xff8014);
      }
      b.segnale = lampadine.mesh(b.node, lit);
      b.segnale.visible = false;
      const lift = lid.mesh(b.node, steel);
      lift.position.set(...hinge);
      const turn = new Model();
      for (const s of [-1, 1]) {
        turn.box([s * (w * 0.5 - 0.12), 0.827, -L + 0.038], [0.15, 0.091, 0.11], red);
        turn.box([s * (w * 0.5 - 0.18), 0.728, L - 0.045], [0.286, 0.103, 0.094], 0xffebaa);
      }
      const blink = turn.mesh(b.node, lit);
      const cargo = new Model()
        .box([0, 0.958, -L + 0.093], [0.716, 0.289, 0.415], 0xc28b5a)
        .box([0, 0.958, -L + 0.093], [0.071, 0.303, 0.437], 0xf7dca3)
        .box([-0.184, 0.961, -L - 0.127], [0.158, 0.092, 0.013], 0xe4d9b0)
        .mesh(b.node);
      const { box } = fixtures(c, b);
      const trigger = box(0, 0, w, l, 1.463, 0, {
        kind: 'car',
        material: 'Metallo',
        strike: () => b.alarm(7),
        use: (s) =>
          c.interactions.animate(s, 'lever', placeNear(b, 0, 0.88, 0.76), () => {
            if (b.timer) b.timer = 0;
            else b.alarm(7);
            c.foley.play('switch', b, 0.71);
          }),
        label: (s) => {
          const [u, v] = local(b, s.x, s.z);
          if (v < -0.64 * L && Math.abs(u) < w * 0.75) return '';
          return b.timer ? 'Spegni l’antifurto' : 'Attiva l’antifurto';
        },
        reach: 2.38,
      });
      const trunk = box(0, -L - 0.015, w * 0.71, 0.082, 0.526, 0.51, {
        kind: 'trunk',
        parent: trigger,
        aim: 0.43,
        reach: 2.28,
        priority: -0.23,
        solid: false,
        label: (s) => {
          if (local(b, s.x, s.z)[1] > -L + 0.49) return '';
          return !b.open ? 'Apri il bagagliaio' : b.loaded ? 'Estrai le provviste' : 'Chiudi il bagagliaio';
        },
        use(s) {
          if (b.timer) b.timer = 0;
          const stock = b.open && b.loaded;
          c.interactions.animate(
            s,
            stock ? 'pickup' : 'lever',
            placeNear(b, 0, -L - 0.075, stock ? 0.898 : 0.784),
            () => {
              if (stock) {
                b.loaded = false;
                const p = placeNear(b, 0, -L - 0.876);
                const cache = c.loot.prize(p, 1);
                cache.open = true;
                c.provviste?.regala(s, p, 'bagagliaio', 1.24);
                c.foley.play('switch', p, 0.81, 0.914);
                c.run.discover('Portabagagli · ' + (i + 1));
              } else {
                b.open = !b.open;
                c.foley.play('hinge', b, 0.75, b.open ? 1.125 : 0.85);
                if (b.open && !b.checked) {
                  b.checked = true;
                  if (c.rng() < 0.24) b.alarm(6);
                  if (!b.loaded) c.emit('subtitle', { line: 'È rimasto solo il triangolo.' });
                }
              }
            },
            0.675,
          );
        },
        reset() {
          b.age = 0;
          b.timer = 0;
          b.beep = 0;
          b.checked = b.open = blink.visible = cargo.visible = false;
          lift.rotation.x = 0;
          b.loaded = false;
        },
        update(dt, s) {
          const d = distance2(s, b);
          b.node.visible = d < (c.low ? 81 : 144) ** 2 && !s.indoor && s.layer >= 0;
          if (b.timer > 0) {
            b.timer = max(0, b.timer - dt);
            if ((b.beep -= dt) <= 0) {
              b.beep = 2.52;
              c.foley.play('alarm', b, 0.66, 0.997, 18);
              c.game.zombies.director.signal(b, 67, 'allarme', 3.33);
            }
          }
          if (!b.node.visible) {
            if (b.fascio) b.fascio.visible = false;
            return;
          }
          accendi(c, b, d, dt);
          b.age = max(0, min(1, b.age + dt * (b.open ? 2.199 : -2.43)));
          lift.rotation.x = b.age ** 2 * (3 - 2 * b.age) * 1.358;
          blink.visible = b.timer > 0 && (c.opt?.riduci || c.opt?.lampi === 0 || b.timer % 0.491 < 0.241);
          cargo.visible = b.loaded && b.age > 0.18;
          b.node.position.y = b.y + 0.012 + (b.timer > 0 ? 0.008 * sin(b.timer * 60) : 0);
        },
      });
      b.alarm = (time = 7) => {
        if (b.timer > 0) return;
        b.timer = time;
        b.beep = 0;
      };
      trunk.reset();
      b.trunk = trunk;
      b.trigger = trigger;
      b.anta = anta(c, b, perdita);
      this.cars.push(b);
    }
  }
  start() {
    for (const b of this.cars) {
      b.loaded = !b.index || this.c.rng() < TRAFFIC.parkingLoot;
      sinistro(this.c, b);
    }
  }
  nearest(s) {
    let d = Infinity,
      p = null;
    for (const b of this.cars)
      if (distance2(s, b) < d) {
        d = distance2(s, b);
        p = b;
      }
    return p;
  }
}
