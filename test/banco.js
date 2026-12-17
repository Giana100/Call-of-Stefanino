import * as T from 'three';
import { Incubo } from '../src/incubo.js';
import { FOOD, EQUIPMENT, PRODUCTS_BY_ID, Loadout } from '../src/sistemi/Dispensa.js';
import { CombatSystem } from '../src/sistemi/CombatSystem.js';
import { RoguelikeProgression } from '../src/sistemi/RoguelikeProgression.js';
import { stream } from '../src/sistemi/bilanciamento.js';
import { makePlayer } from '../src/player.js';
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const opt = { fov: 76, shake: 1, bob: 1 };
export function setup(wall) {
  const events = [],
    emit = (k, v) => events.push([k, v]);
  const engine = { scene: new T.Scene(), cam: new T.PerspectiveCamera() };
  const level = {
    ...engine,
    blocked: () => false,
    vault: () => null,
    surface: () => 0,
    alt: () => 0,
    hit(ray, m) {
      const dz = ray.direction.z,
        dy = ray.direction.y;
      const floor = dy < 0 ? -ray.origin.y / dy : Infinity;
      const w = wall && dz < 0 ? (-wall - ray.origin.z) / dz : Infinity;
      const t = Math.min(floor, w);
      if (t < 0 || t > m) return null;
      return { point: ray.at(t, V()), normal: t === w ? V(0, 0, 1) : V(0, 1, 0), distance: t };
    },
  };
  const game = new Incubo(engine, level, emit, {}, stream(44));
  game.start(9);
  game.waiting = 0;
  const run = new RoguelikeProgression({ emit }),
    loadout = new Loadout();
  const context = { emit, engine, level, game, run, loadout };
  const player = makePlayer(level, { play() {} }, EQUIPMENT, context);
  player.moveTo(0, 0, 0);
  const { s } = player;
  const combat = (context.combat = new CombatSystem(context));
  context.player = player;
  const add = (x = 0, z = -3, boss = null, kind = 0) => {
    const a = game.zombies.add(s, 9, boss, { x, z }, kind);
    a.birth = 1;
    a.age = 2;
    game.zombies.rig.sample(a, 0);
    return a;
  };
  const fire = (key, dir = V(0, 0, -1)) => {
    const item = PRODUCTS_BY_ID[key];
    loadout.pickup(item, player, run);
    player.equip(item.id, true);
    s.releasedPower = 1;
    return combat.fire(new T.Ray(V(0, 1.17, 0), dir.normalize()), s);
  };
  const tick = (t = 1) => {
    for (let j = 0; j < t * 60; j++) combat.tick(1 / 60, s);
  };
  return { combat, add, fire, game, player, s, loadout, tick, events, run, context };
}
