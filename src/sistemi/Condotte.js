import * as T from 'three';
import { V, Model, group, lit, place, distance2 } from './Scena.js';
import { fixtures } from './Serramenti.js';
import { signboard } from './Botteghe.js';
import { placeNear } from './InteractionManager.js';
import { ROOM_EDGE, PIPE_EDGE } from './Rete.js';
const { PI, cos, sin, atan2, min, max, hypot } = Math;
function shadow(parent) {
  const m = new Model(),
    black = 0x080d11;
  m.oval([0, 1.619, 0], [0.274, 0.356, 0.29], black);
  m.oval([0, 1.188, 0], [0.543, 0.784, 0.355], black);
  for (const s of [-1, 1]) {
    m.pipe([0.176 * s, 1.38, 0], [0.414 * s, 0.64, 0.209], 0.105, black, 8, 0.046);
    m.pipe([0.123 * s, 0.96, 0], [0.162 * s, 0.084, s * 0.337], 0.115, black, 9, 0.069);
  }
  const mesh = m.mesh(
    parent,
    new T.MeshBasicMaterial({ color: black, transparent: true, depthWrite: false }),
  );
  mesh.visible = false;
  return mesh;
}
function wheel() {
  const red = 0xc0532b,
    m = new Model();
  const pt = (t) => [0.203 * cos(t), 0.203 * sin(t), 0.079];
  for (let j = 0; j < 18; j++) {
    const a = (j * PI) / 9;
    m.pipe(pt(a), pt(a + PI / 9), 0.019, red, 6);
    if (!(j % 3)) m.pipe([0, 0, 0], pt(a), 0.014, red);
  }
  m.drum([0, 0, 0], 0.038, 0.128, 0x765654, [PI / 2, 0, 0]);
  return m;
}
export class Condotte {
  constructor(c) {
    this.c = c;
    this.net = c.under;
    this.nodes = [];
    this.valves = [];
    this.seals = [];
    this.root = group(c.under.vis.root, 'Pressione · impianti e paratie');
    this.fig = shadow(this.root);
    const handle = wheel().geo();
    for (const r of c.under.rooms) {
      const node = group(this.root, r.name);
      node.position.set(r.x, r.y, r.z);
      this.nodes.push(node);
      const b = { node, x: r.x, y: r.y, z: r.z, n: 0, m: 1, layer: -1 };
      const { box } = fixtures(c, b);
      if (r.kind === 'cantina' || r.kind === 'segreto') {
        for (const i of [-1, 1])
          for (const j of [-1, 1]) box(2.77 * i, 2.85 * j, 0.902, 0.885, 1.215, 0, { material: 'Legno' });
      } else if (r.kind === 'pompe' || r.kind === 'centrale') {
        box(-2.79, -2.73, 1.25, 1.111, 2.268);
        const machine = box(2.79, -2.73, 1.25, 1.111, 2.268);
        const v = place(
          node,
          new T.Mesh(handle, new T.MeshLambertMaterial({ vertexColors: true })),
          2.79,
          1.091,
          -2.03,
        );
        const on = new Model().oval([0, 0, 0], [0.079, 0.079, 0.067], 0x8cf985).mesh(node, lit);
        on.position.set(3.206, 1.514, -2.072);
        const p = placeNear(b, 2.79, -1.94, 1.08);
        const valve = box(2.79, -1.952, 0.422, 0.156, 0.44, 0.898, {
          parent: machine,
          kind: 'valve',
          solid: false,
          aim: 0.18,
          reach: 2.054,
          priority: -0.1,
          room: r,
          label: () =>
            valve.open
              ? 'Valvola in pressione'
              : 'Gira la valvola · Impianto ' + min(3, this.count + 1) + ' / 3',
          use: (s) => {
            if (valve.open) return;
            c.interactions.animate(
              s,
              'lever',
              p,
              () => {
                valve.open = true;
                this.count++;
                c.foley.play('creak', p, 0.67, 0.56);
                c.foley.play('splash', p, 0.67, 0.73);
                c.game.zombies.director.signal(valve, 44, 'pressione');
                if (this.count === 3) {
                  const amount = c.run.reward('event');
                  c.run.discover('Acquedotto di Luco', true);
                  c.emit('radio', {
                    line: 'Acquedotto ripristinato. Adesso dai rubinetti esce brodo.  +' + amount + ' S',
                  });
                  c.loot.prize({ x: r.x + 1.62, z: r.z + 1.15, y: r.y, layer: -1 }, 3);
                } else {
                  c.run.reward('explore');
                  c.emit('subtitle', {
                    line:
                      this.count < 3
                        ? 'Ripristina tre pompe   /   ' + this.count + ' su 3'
                        : 'Pressione stabile   /   +12 ESP',
                  });
                }
              },
              0.95,
            );
          },
          reset() {
            valve.open = false;
            on.visible = false;
            v.rotation.z = 0;
          },
          update(dt) {
            if (valve.open) {
              on.visible = true;
              v.rotation.z = max(-4.7, v.rotation.z - 6.18 * dt);
            }
          },
        });
        valve.reset();
        this.valves.push(valve);
        place(
          node,
          signboard('P ' + String(r.id + 1).padStart(2, '0'), '#fff2c4', '#365056', 0.821, 0.334),
          2.792,
          2.039,
          -2.153,
        );
      } else box(2.76, 2.75, 1.394, 1.085, 0.645);
      for (const [n, m] of r.ends) {
        if (r.kind === 'segreto') {
          const x = r.x + n * (ROOM_EDGE + 0.23),
            z = r.z + m * (ROOM_EDGE + 0.23);
          const door = {
            x,
            z,
            y: c.under.floor(x, z),
            layer: -1,
            n,
            m,
            node: group(node, 'Stazione chiusa'),
          };
          door.node.position.set(x - r.x, door.y - r.y, z - r.z);
          door.node.rotation.y = atan2(n, m);
          this.seals.push(fixtures(c, door).hinge('secret', 0, 0, PIPE_EDGE * 2, 2.076));
          const top = new Model();
          for (let j = 0; j < 12; j++) {
            const a = (PI * j) / 12,
              h = (PI * (j + 1)) / 12;
            top.quad(
              [-PIPE_EDGE * cos(a), 2.038, 0],
              [-PIPE_EDGE * cos(h), 2.038, 0],
              [-PIPE_EDGE * cos(h), 2.038 + 1.189 * sin(h), 0],
              [-PIPE_EDGE * cos(a), 2.038 + 1.189 * sin(a), 0],
              0x46473d,
            );
          }
          top.mesh(door.node, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }));
        }
        if (!r.lid && r.kind !== 'segreto') continue;
        const sign = signboard(
          (r.lid ? '↑  ' : '') + r.name.toUpperCase(),
          r.lid ? '#d1ffcb' : '#ffe0a2',
          r.lid ? '#134341' : '#60372b',
          1.807,
          0.341,
        );
        place(node, sign, n * (ROOM_EDGE - 0.094), 2.771, m * (ROOM_EDGE - 0.094), atan2(n, m));
      }
    }
    this.reset();
  }
  reset() {
    this.count = 0;
    this.next = 11;
    this.span = 0;
    this.fig.visible = false;
  }
  tick(dt, s) {
    const c = this.c;
    if (s.layer !== -1) {
      this.fig.visible = false;
      return;
    }
    for (const r of this.net.rooms) this.nodes[r.id].visible = distance2(r, s) < 45 ** 2;
    if ((this.next -= dt) < 0) {
      const opts = this.net.rooms.filter(
        (a) => distance2(s, a) > 6 ** 2 && distance2(s, a) < 24 ** 2 && this.net.line(a, s),
      );
      const a = opts[Math.floor(c.rng() * opts.length)];
      this.next = a ? 21 + c.rng() * 33 : 2;
      if (a) {
        this.to = a;
        this.span = 2.32;
        this.angle = atan2(s.x - a.x, s.z - a.z);
        this.fig.rotation.y = this.angle;
        c.foley.play('echo', a, 0.75, 0.45, 14);
        c.foley.play('stepiron', a, 0.62, 0.56, 12, 0.64);
        if (!c.coop && this.net.visited.size > 2 && !c.run.known.has('Una presenza'))
          c.run.discover('Una presenza', true);
      }
    }
    const t = (this.span = max(0, this.span - dt));
    this.fig.visible = t > 0;
    if (t) {
      this.fig.position.set(
        this.to.x + cos(this.angle) * (t - 1) * 1.33,
        this.to.y + 0.068 * sin(t * 8),
        this.to.z - sin(this.angle) * (t - 1) * 1.33,
      );
      this.fig.material.opacity = min(1, t * 1.56, (2.32 - t) * 1.97) * 0.84;
    }
  }
}
