import { MeshStandardMaterial } from 'three';
import { urtaInfisso } from './Contatto.js';
import { Model, V, group, place, lit } from './Scena.js';
import { local, placeNear } from './InteractionManager.js';
const { PI, min, max, cos, sin, sign, abs, atan2 } = Math;
const charcoal = 0x252929,
  steel = 0x5a6869,
  oak = 0x98623b,
  bronze = 0xd2a450,
  dark = 0x583c2c;
const down = [PI / 2, 0, 0];
const vetrina = new MeshStandardMaterial({
  name: 'Vetro chiaro',
  color: 0x8fb3bf,
  metalness: 0.16,
  roughness: 0.145,
  transparent: true,
  opacity: 0.211,
  depthWrite: false,
});
export function fixtures(c, base) {
  function point(x, z, y = 0) {
    const p = placeNear(base, x, z, y);
    return { x: p.x, y: p.y, z: p.z, n: base.n, m: base.m, layer: base.layer || 0 };
  }
  function box(x, z, w, d, h, y = 0, extra = {}) {
    return c.interactions.add({ ...point(x, z, y), w, d, h, solid: true, ...extra });
  }
  function hinge(kind, x, z, w, h, y = 0) {
    const shutter = kind === 'shutter',
      window = kind === 'window',
      gate = kind === 'gate',
      secret = kind === 'secret';
    const name = {
      door: 'porta',
      gate: 'cancello',
      shutter: 'saracinesca',
      window: 'finestra',
      secret: 'paratia',
    }[kind];
    const node = group(base.node, name);
    const anchor = point(x, z, y);
    const panel = new Model();
    let pane;
    if (gate) {
      for (let i = 0; i < 10; i++) {
        const u = (i * w) / 9;
        panel.box([u, h * 0.5, 0], [0.031, h, 0.032], charcoal);
        panel.drum([u, h + 0.041, 0], 0.031, 0.088, bronze, null, 6, 0.003);
      }
      for (const v of [0.15, 0.24, h - 0.22]) panel.box([w / 2, v, 0], [w, 0.049, 0.061], steel);
      panel.box([w - 0.114, h * 0.59, 0], [0.181, 0.175, 0.057], charcoal);
    } else if (window) {
      const glass = new Model();
      for (const v of [0.04, h * 0.5, h - 0.04]) panel.box([w / 2, v, 0], [w, 0.08, 0.071], dark);
      for (const u of [0.041, w * 0.5, w - 0.041]) panel.box([u, h / 2, 0], [0.082, h, 0.077], oak);
      glass.box([w * 0.5, h * 0.5, 0], [w - 0.116, h - 0.116, 0.018], 0x527d8d);
      if (!base.contrada)
        for (const s of [-1, 1])
          for (let j = 0; j < 2; j++)
            glass.box(
              [w * 0.25 + j * w * 0.42, h * 0.66, 0.012 * s],
              [0.062, h * 0.45, 0.004],
              0x94b0bc,
              [0, 0, -0.49],
            );
      pane = glass.mesh(node, base.contrada ? vetrina : undefined);
    } else if (shutter || secret) {
      const n = 19;
      for (let j = 0; j < n; j++) {
        const v = ((j + 0.5) * h) / n;
        panel.box(
          [w / 2, v, 0],
          [w, h / n, 0.058],
          j < 2 ? charcoal : j === 7 ? 0xaa5225 : j % 2 ? 0x657271 : 0x758381,
        );
        panel.box([w / 2, v - 0.037, 0.027], [w, 0.021, 0.023], steel);
      }
      if (secret) {
        for (let j = 0; j < 8; j++)
          panel.box([((j + 0.5) * w) / 8, h / 2, 0.042], [0.041, h, 0.046], 0x46493e);
        for (const d of [-1, 1])
          panel.box([w * 0.5 + d * 0.64, h * 0.5, 0.092], [1.08, 0.082, 0.059], 0xb88b50, [0, 0, d * 0.31]);
      }
    } else {
      for (let j = 0; j < 8; j++)
        panel.box([((j + 0.5) * w) / 8, h / 2, 0], [w / 8 - 0.002, h, 0.064], j % 3 ? oak : 0x8f5835);
      for (const d of [-1, 1]) {
        for (const v of [0.13, h - 0.13, 0.94]) panel.box([w / 2, v, 0.042 * d], [w, 0.126, 0.041], dark);
        panel.box([w / 2, h * 0.69, 0.038 * d], [w * 0.69, 0.29, 0.021], 0xf3d9b0);
        panel.box([w / 2, h * 0.69, 0.05 * d], [w * 0.53, 0.091, 0.012], 0x9c332b);
        for (const v of [0.14, 1.59]) {
          panel.box([0.107, v, 0.063 * d], [0.215, 0.05, 0.02], charcoal);
          panel.drum([0, v, 0], 0.044, 0.123, steel);
        }
      }
    }
    if (!window)
      for (const side of [-1, 1]) {
        const j = shutter || secret ? w * 0.5 : w - 0.117,
          k = shutter ? 0.59 : 0.982;
        panel.drum([j, k, 0.055 * side], 0.044, 0.092, bronze, down);
        panel.box([j - 0.048, k, 0.107 * side], [0.166, 0.031, 0.037], bronze);
      }
    panel.mesh(node, undefined, true);
    const door = box(x, z, w, 0.092, h, y, {
      anchor,
      recinto: gate,
      // Solo il piccolo scarto della visione. La logica dell'infisso si
      // aggiorna indipendentemente, anche se un compagno lo muove.
      visione:
        kind !== 'door'
          ? null
          : (u) => {
              const a = door.t * door.t * (3 - 2 * door.t);
              node.rotation.y = door.turn * 1.63 * Math.max(a, u);
            },
      applyNetwork(open, turn, broken, t) {
        if (broken && !door.broken) breakGlass();
        if (door.open !== open) c.foley.play('hinge', anchor, 0.54, open ? 0.88 : 1.19);
        door.open = open;
        door.turn = turn;
        door.broken = broken;
        node.visible = !broken;
        door.t = t;
        animate(t * t * (3 - 2 * t));
      },
      window,
      kind,
      aim: min(0.97, h * 0.53),
      material: window ? 'Vetro' : gate || shutter ? 'Metallo' : 'Legno',
      reach: secret ? 2.72 : 2.19,
      label: () =>
        door.broken
          ? ''
          : (door.open ? 'Chiudi ' : 'Apri ') +
            name +
            (window && door.open ? '  ·  ' + c.gui.pretty(c.gui.binds.jump) + ' per passare' : ''),
      use(s) {
        if (door.broken || (door.t > 0 && door.t < 1) || door.passaggio > c.run.time) return;
        const [u, v] = local(anchor, s.x, s.z);
        if (door.open && abs(u) < w / 2 + 0.24 && abs(v) < 0.34) {
          c.emit('subtitle', { line: 'Lascia libero il passaggio.' });
          return;
        }
        const p = placeNear(
          anchor,
          shutter ? 0 : w * 0.5 - 0.15,
          sign(v) * 0.085,
          window ? 0.6 : shutter ? 0.62 : 0.99,
        );
        c.interactions.animate(s, window ? 'window' : 'lever', p, () => toggle(s), shutter ? 0.95 : 0.63);
      },
      apriAlleato(a) {
        if (window || secret || door.open || door.broken || door.blocco || door.t > 0 || door.disabled)
          return;
        toggle(a);
      },
      force(a) {
        if (door.open || door.broken) return;
        urtaInfisso(a, door, () => {
          c.foley.play('stepiron', anchor, 0.81, 0.54);
          if (++door.hitCount >= (a.boss ? 1 : window ? 2 : 3)) {
            if (window) breakGlass();
            else toggle(a);
          }
        });
      },
      strike(power) {
        if (door.broken || door.open || power <= 1) return;
        if (window) breakGlass();
        else if (power > 85 || ((door.damage += power) > 178 && kind === 'door')) toggle(c.player.s);
      },
      reset() {
        door.broken = door.open = door.ghost = false;
        door.hitCount = door.damage = door.t = door.passaggio = 0;
        door.turn = 1;
        if (pane) pane.visible = true;
        node.visible = true;
        animate(0);
      },
      update(dt) {
        const end = +door.open;
        if (door.t === end) return;
        door.t = max(0, min(1, door.t + (door.open ? dt : -dt) * (shutter || secret ? 1.09 : 2.65)));
        if (door.t === end) c.foley.play('stepiron', anchor, 0.46, 0.79);
        animate(door.t ** 2 * (3 - 2 * door.t));
      },
    });
    function animate(t) {
      door.ghost = t > 0.82 || door.broken;
      if (shutter || secret) {
        node.position.set(x - w / 2, y + t * h * 0.94, z);
        node.scale.y = 1 - 0.94 * t;
        door.y = anchor.y + t * h * 0.94;
        door.h = h * node.scale.y;
      } else {
        const angle = door.turn * t * (gate ? 1.54 : window ? 1.7 : 1.63);
        node.position.set(x - w / 2, y, z);
        node.rotation.y = angle;
        if (window) return;
        // L'anta resta solida nella posizione animata, incluso a battente aperto.
        const u = (cos(angle) - 1) * w * 0.5,
          v = -sin(angle) * w * 0.5;
        door.x = anchor.x + u * base.m + v * base.n;
        door.z = anchor.z - u * base.n + v * base.m;
        door.n = base.n * cos(angle) + base.m * sin(angle);
        door.m = base.m * cos(angle) - base.n * sin(angle);
        door.ghost = false;
      }
    }
    function toggle(s) {
      door.open = !door.open;
      door.hitCount = door.damage = 0;
      if (door.open) {
        door.turn = window || gate ? 1 : sign(local(anchor, s.x, s.z)[1]) || 1;
        if (!window && !shutter && !gate && !secret) door.turn = 1;
      }
      c.foley.play(shutter || secret ? 'creak' : 'hinge', anchor, 0.69, door.open ? 0.88 : 1.19);
      c.game.zombies.director.signal(anchor, shutter || secret ? 17 : 8, kind);
    }
    function breakGlass() {
      door.broken = door.ghost = door.open = true;
      door.t = 1;
      node.visible = false;
      c.foley.play('glass', anchor, 0.84);
      c.game.zombies.director.signal(anchor, 19, 'vetro');
      for (let j = 0; j < 32; j++)
        c.fx.piece(
          placeNear(anchor, (Math.random() - 0.5) * w, 0, Math.random() * h),
          0xa7ced7,
          2.3,
          0.046,
          0.47,
        );
    }
    door.reset();
    return door;
  }
  return { point, box, hinge };
}
export function location(c, parent, name, [x, z, n, m], offset = 0, layer = 0) {
  const l = Math.hypot(n, m),
    node = group(parent, name);
  n /= l;
  m /= l;
  const y = c.level.alt(x, z) + offset;
  node.position.set(x, y, z);
  node.rotation.y = atan2(n, m);
  return { name, x, y, z, n, m, node, layer };
}
