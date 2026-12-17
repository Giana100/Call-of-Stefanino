import test from 'node:test';
import assert from 'node:assert/strict';
import { InteractionManager } from '../src/sistemi/InteractionManager.js';
import { PercorsiOrda } from '../src/sistemi/PercorsiOrda.js';
import { FlowField } from '../src/infettiNav.js';

const goal = { x: 0.25, z: 0.25, feet: 0, layer: 0 };
function build(roof = () => 0) {
  const level = { alt: () => 0, blocked: () => false };
  const zombies = { field: new FlowField(level) };
  const c = { level, engine: { roofs: { roof } }, game: { zombies } };
  const m = (c.interactions = new InteractionManager(c));
  const paths = new PercorsiOrda(c);
  return { paths, m, field: zombies.field };
}
test('Navigazione · un veicolo che riparte non lascia un muro invisibile a giocatore fermo', () => {
  const { field, m } = build();
  const car = m.add({ x: 2.25, z: 0.25, n: 0, m: 1, w: 1.63, h: 1.54, d: 4.1, solid: true });
  m.local = [car];
  m.refreshPaths();
  field.update(0.193, goal);
  const k = field.index(car.x, car.z),
    route = field.index(4.25, 0.25);
  assert.equal(field.cost[k], -1);
  assert.ok(field.cost[route] > 8);
  car.z += 6.5;
  m.refreshPaths();
  field.update(0.21, goal);
  assert.equal(field.cost[k], 4);
  assert.equal(field.cost[route], 8);
  assert.equal(field.cost[field.index(car.x, car.z)], -1);
  car.disabled = true;
  m.refreshPaths();
  field.update(0.21, goal);
  assert.ok(field.cost[field.index(car.x, car.z)] > 0);
});
test('Navigazione · la porta forzabile interrompe la vista ma si può raggiungere', () => {
  const { field, m } = build();
  const door = m.add({
    x: 1.37,
    z: 0.25,
    n: 1,
    m: 0,
    w: 2.8,
    h: 2.24,
    d: 0.09,
    solid: true,
    force(a) {
      a.pushes = true;
    },
  });
  m.local = [door];
  m.refreshPaths();
  field.update(0.12, goal);
  const a = { x: 3.25, z: 0.25, layer: 0 };
  assert.equal(field.cost[field.index(a.x, a.z)], 6);
  assert.ok(m.between(a, goal));
  assert.ok(m.blocked(1.41, 0.24, 0, 0, a));
  assert.equal(a.pushes, true);
  door.ghost = true;
  assert.ok(!m.between(a, goal));
});
test('Falde · il campo aggira un dislivello di tre metri e segue una falda inclinata', () => {
  const g = { x: 0.25, z: 0.25 },
    a = { x: 6.25, z: 0.25 };
  const { paths } = build((x, z) => (x > 2 && x < 4 && Math.abs(z) < 2 ? 5 : 8 + z * 0.205));
  const f = paths.upper;
  f.update(0.07, g);
  assert.equal(f.clearLine(a.x, a.z, g.x, g.z), false);
  assert.ok(f.cost[f.index(a.x, a.z)] > 12);
  assert.ok(f.clearLine(0.25, 0.25, 0.25, 10.25));
  let detour = 0;
  for (let j = 0; j < 220; j++) {
    assert.ok(f.steer(a, g));
    const dx = a.tx - a.x,
      dz = a.tz - a.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.04) break;
    a.x += (0.07 * dx) / d;
    a.z += (0.07 * dz) / d;
    detour = Math.max(detour, Math.abs(a.z));
  }
  assert.ok(detour >= 2);
  assert.ok(Math.hypot(a.x - g.x, a.z - g.z) < 0.2);
});
