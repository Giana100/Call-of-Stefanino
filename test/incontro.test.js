import test from 'node:test';
import assert from 'node:assert/strict';
import { Object3D, Scene } from 'three';
import { FlowField } from '../src/infettiNav.js';
import { caratteri, andatura, richiamo } from '../src/notte/Carattere.js';
import { congedo, Incontro } from '../src/notte/Incontro.js';
import { BOSSES } from '../src/incubo.js';
import { fromInfo, info } from '../src/online/Pacchetti.js';

test('Ingresso · dal campo di cammino, in vista, senza materializzazione dietro una porta chiusa', () => {
  let muro = false;
  const field = new FlowField({ blocked: (x, z) => muro && z < -2 && z > -3 });
  const p = { x: 0, z: 0, yaw: 0 };
  field.update(0.016, p);
  const q = field.radura(p, []);
  assert(q.z < -8 && Math.abs(q.x) < 0.59);
  assert.notDeepEqual(field.radura(p, [q]), q);
  assert.equal(field.radura({ ...p, layer: -1 }, []), null);
  muro = true;
  assert.equal(field.radura(p, []), null);
});

test('Corteo · cinque attese, cadenze e gesti finali, nessuna accelerazione durante il morso', () => {
  const segni = new Set(),
    sagome = new Set(),
    rumori = new Set();
  for (const { id } of BOSSES) {
    const a = {
      id,
      x: 0,
      z: 0,
      y: 0,
      yaw: 0,
      scale: 1.24,
      maxHp: 100,
      hp: 5,
      playerDistance: 9,
      sees: true,
      special: 3,
    };
    segni.add([andatura(a, 4), richiamo(a)].join());
    rumori.add(caratteri[id].passi.join());
    assert.equal(andatura({ ...a, hp: 100 }, 4), 1);
    assert.equal(andatura({ ...a, assalto: {} }, 4), 1);
    assert.equal(richiamo({ ...a, special: 0.86 }), 1);
    const v = new Object3D();
    for (let j = 0; j < 42; j++) {
      for (let t = 0; t <= 121; t++) {
        const luce = congedo(a, j, t / 60, v);
        v.updateMatrix();
        assert(Number.isFinite(luce) && v.matrix.elements.every(Number.isFinite));
        assert(v.position.y >= 0);
        if (t === 38 && j === 16) sagome.add(v.matrix.elements.join());
      }
    }
  }
  assert.deepEqual([segni.size, sagome.size, rumori.size], [5, 5, 5]);
});
test('Finale · esclusi i sosia di rete, effetto unico al riuso degli attori e pulizia dopo il salto', () => {
  const scena = new Scene();
  const suoni = [];
  const a = {
    serialNo: 11,
    boss: true,
    id: 'merenda',
    dead: true,
    x: 5,
    y: 1,
    z: 0,
    yaw: 0.2,
    scale: 1.3,
    echo: true,
  };
  const c = {
    engine: { scene: scena },
    game: { zombies: { actors: [a] } },
    root: scena,
    audio: { presa: (k) => suoni.push(k) },
  };
  const fine = new Incontro(c);
  const replica = fromInfo(info({ ...a, iteration: 7 }));
  assert.equal(replica.echo, true);
  assert.equal(replica.iteration, 7);
  const step = () => fine.tick(0.02, {}, { phase: 'hunt' });
  step();
  assert.equal(fine.finale, null);
  a.echo = false;
  step();
  step();
  step();
  assert.deepEqual(suoni, ['crock', 'plate']);
  assert.equal(fine.resti.count, 42);
  for (let i = 0; i < 109; i++) step();
  assert.equal(fine.resti.visible, false);
  a.serialNo++;
  step();
  assert.equal(suoni.length, 4);
  c.engine.scene.userData.rintocchi = new Set([44, 51]);
  fine.reset();
  assert(!fine.resti.visible && !fine.finale && !c.engine.scene.userData.rintocchi);
});
