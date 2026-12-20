import test from 'node:test';
import assert from 'node:assert/strict';
import { Ray, Vector3, Mesh, BufferGeometry } from 'three';
import { squadra } from './supporto12.js';
import { placeNear } from '../src/sistemi/InteractionManager.js';
import { passaggio, interno } from '../src/fisica/Contorni.js';
import geo from '../src/geo.json' with { type: 'json' };
import { filari } from '../src/quartieri/Filari.js';
import { asse } from '../src/quartieri/Cantiere.js';
import { falda } from '../src/quartieri/Capanna.js';
import { Pannello } from '../src/quartieri/Pannello.js';
import { pubblici } from '../src/notte/Piante.js';
import { spazio } from '../net/Spazio.js';
import stampi from '../assets/contrade.json' with { type: 'json' };

test('Contrade · cinque laboratori dentro gli ingombri, nessuna invasione di androni o portici', () => {
  assert.deepEqual(pubblici.map((a) => a.contrada.zona).sort(), [1, 2, 3, 4, 5]);
  for (const b of pubblici) {
    const d = geo.buildings.find((g) => g.id === b.id);
    for (let u = b.left + 0.01; u < b.right; u += 0.07)
      for (let v = -b.depth + 0.01; v < -0.02; v += 0.07) {
        const { x, z } = placeNear(b, u, v);
        assert(interno(d.p, x, z), b.name);
        assert.equal(passaggio(x, z), undefined, b.name);
      }
  }
});

test('Contrade · soglie nei due sensi, raggi e vetrine tra giorno, notte e rientro', () => {
  const { g, step } = squadra(1);
  step(3);
  const w = g.world,
    c = g.people[0].c,
    n = w.notte;
  c.interactions.local = c.interactions.solids;
  const s = { layer: 0, posture: 0, onGround: true };
  for (const on of [false, true, false]) {
    n.avvia(on);
    w.passaggi.refresh();
    if (on) n.avanza(648);
    assert.equal(n.permanenti.length, 5);
    for (const b of n.permanenti) {
      const o = b.porte.find((d) => d.kind === 'libera');
      const a = placeNear(b, o.u, 2.5),
        z = placeNear(b, o.u, -2.52);
      assert(w.passaggi.line(a.x, a.z, z.x, z.z), b.name);
      for (const dir of [-1, 1]) {
        let h;
        for (let i = 0; i <= 126; i++) {
          const v = (i - 63) * dir * 0.04;
          const { x, z } = placeNear(b, o.u, v);
          const y = c.traversal.ground(x, z);
          assert(Math.abs((h ?? y) - y) < 0.22, b.name + ' dislivello');
          assert(c.fisica.libero(s, x, z, y, 1.82), b.name + ' giocatore');
          assert(!w.passaggi.blocked(x, z), b.name + ' passaggio');
          assert(!w.passaggi.blocked(x, z, { x, z, y: h ?? y }), b.name + ' infetto');
          if (v < -0.21) assert.equal(n.dentro(x, z)?.name, b.name);
          if (v > 0.21) assert(!n.dentro(x, z));
          h = y;
        }
      }
      for (const t of b.porte) {
        const ray = new Ray(new Vector3(t.x + t.n, b.y + 1.462, t.z + t.m), new Vector3(-t.n, 0, -t.m));
        assert(w.level.hit(ray, 2.5), b.name + ' base');
        const i = w.hit(c, ray, 2.5);
        if (t.kind === 'window') assert.equal(i?.interaction?.kind, 'window', b.name);
        else assert(!i, b.name);
      }
      // Un pezzo di arredo fisso deve davvero fermare personaggio e orda.
      const mobile = b.oggetti.find((t) => t.kind === 'arredo' && t.solid);
      assert(mobile);
      assert(w.passaggi.blocked(mobile.x, mobile.z));
      assert(!c.fisica.libero(s, mobile.x, mobile.z, b.y, 1.82));
    }
  }
});

test('Contrade · dieci inseguimenti nella simulazione di rete, da e verso la strada', () => {
  for (let idx = 0; idx < pubblici.length; idx++)
    for (let sgn of [1, -1]) {
      const { g, step } = squadra(1);
      step(4);
      const b = g.world.notte.permanenti[idx],
        a = g.people[0],
        s = a.s;
      const o = b.porte.find((o) => o.kind === 'libera');
      const p = placeNear(b, o.u, sgn === 1 ? -2.45 : 2.7);
      const q = placeNear(b, o.u, sgn === 1 ? 2.7 : -2.39);
      const v = (x) => (x.x - o.x) * o.n + (x.z - o.z) * o.m;
      a.c.player.moveTo(p.x, p.z, 0);
      s.feet = a.c.traversal.ground(s.x, s.z);
      s.groundY = s.feet;
      g.game.spawn = 100;
      g.game.waiting = 0;
      const z = g.z.add(s, 4, null, { x: q.x, z: q.z, y: a.c.traversal.ground(q.x, q.z), layer: 0 }, 0);
      Object.assign(z, {
        birth: 1,
        age: 4,
        cool: 0,
        sleep: false,
        dormiente: false,
        riposo: 0,
        pesoRiposo: 0,
        wake: 0,
        chant: 0,
        sees: true,
        stun: 0,
        aimId: s.member,
      });
      let t = 0,
        max = 0.0;
      for (; t < 240; t++) {
        const y = z.y;
        step();
        max = Math.max(max, Math.abs(y - z.y));

        if (sgn * v(z) < -0.827) break;
      }

      assert(t < 182, b.name + ' inseguimento ' + sgn);
      assert(max < 0.22, b.name + ' gradino');
      assert(sgn * v(s) < -2.2, b.name + ' bersaglio');
    }
});

test('Campagna · appoggio sulle due falde anche sul server, tronchi solidi e chiome fuori strada', () => {
  const { engine } = spazio(),
    f = asse(104131, 2);
  for (const u of [0.3, 1, 3, 6.266, 9, 11.5]) {
    const x = f.x + f.m * u - 4.5 * f.n,
      z = f.z - f.n * u - 4.5 * f.m;
    assert(Math.abs(engine.roofs.tile(x, z) - (falda(u) - 8.63)) < 0.003);
  }
  for (const { x, z, id } of filari) {
    assert(
      engine.contorni.zona(x, z).some((t) => t.id === id && t.kind === 'tronco'),
      id,
    );
    assert(engine.street(x, z), id);
    assert(['Campagna', 'Campo'].includes(engine.alt(x, z, true)), id);
  }
});

test('Contrade · stampi chiusi e orientati in entrambi i livelli', () => {
  assert.equal(Object.keys(stampi).length, 20);
  for (const [name, ll] of Object.entries(stampi)) {
    assert.equal(ll.length, 2);
    for (const [pos, ix] of ll) {
      const edges = new Map();
      let volume = 0;
      for (let i = 0; i < ix.length; i += 3) {
        const p = [ix[i], ix[i + 1], ix[i + 2]];
        const [a, b, c] = p.map((j, k) => {
          assert(Number.isInteger(j) && j >= 0 && j < pos.length / 3, name);
          const t = p[(k + 1) % 3];
          const edge = j + ':' + t;
          assert(!edges.has(edge), name);
          edges.set(edge, [t, j].join(':'));
          return new Vector3().fromArray(pos, j * 3);
        });
        volume += a.dot(b.cross(c));
      }
      for (const k of edges.values()) assert(edges.has(k), name);
      assert(volume > 0, name);
    }
  }
});

test('Contrade · i pannelli riusano i vertici preservando spigoli, colori, UV e coordinate', () => {
  const p = new Pannello(-427, -86, true);
  const f = { x: -430.25, z: -88, m: 0.6, n: 0.8 };
  const v = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0];
  const n = v.map((_, i) => Number(i % 3 === 2)),
    c = v.map(() => 0.5);
  p.aggiungi(f, 11.587, { v, n, c, fondo16: v.length }, (v, i) => [v[i], v[i + 1]]);
  const mesh = new Mesh(new BufferGeometry());
  const r = p.monta(mesh),
    g = mesh.geometry;
  assert.equal(r.tri, 2);
  assert.equal(g.attributes.position.count, 4);
  for (let j = 0; j < 6; j++) {
    const a = g.index.getX(j),
      u = v[j * 3],
      h = v[j * 3 + 1];
    const b = new Vector3().fromBufferAttribute(g.attributes.position, a).applyMatrix4(mesh.matrix);
    assert(b.distanceTo(new Vector3(f.x + f.m * u, h + 11.587, f.z - f.n * u)) < 0.0014);
    assert(b.distanceTo(r.s.center) <= r.s.radius + 0.0001);
    assert.equal(g.attributes.uv.getX(a), u);
    assert.equal(g.attributes.uv.getY(a), h);
  }
  assert.throws(() => p.aggiungi({ ...f, x: 100 }, 0, { v, n, c }), /fuori cella/);
});
test('Contrade · dopo lo scavalco di rientro i piedi poggiano sulle piastrelle, anche dal muretto', () => {
  const { g, step } = squadra(1);
  step(3);
  const c = g.people[0].c;
  c.interactions.local = c.interactions.solids;
  for (const b of g.world.notte.permanenti) {
    const o = b.infissi.find((t) => t.window);
    const { n, m } = o;
    const p = placeNear(o, 0, -0.83);
    const s = { x: p.x, z: p.z, feet: b.y, layer: 0, posture: 0, phase: 0, onGround: true };
    assert(!c.traversal.vault(s, n, m), b.name);
    o.broken = o.open = o.ghost = true;
    const e = c.traversal.vault(s, n, m);
    assert(e?.window, b.name);
    if (b.name === 'tela') assert(e.y - b.y > 0.8);
    const back = c.traversal.vault({ ...s, x: e.x, z: e.z, feet: e.y }, -n, -m);
    assert(back?.window, b.name);
    assert(Math.abs(back.y - b.y) < 0.002, b.name);
  }
});
test('Contrade · la mappa punta alla porta e il percorso dal viaggio rapido è libero', async () => {
  const { mete } = await import('../src/quartieri/Mete.js');
  const { g, step } = squadra(1);
  step(3);
  const c = g.people[0].c;
  c.interactions.local = c.interactions.solids;
  g.world.notte.avvia(false);
  assert.deepEqual(
    Object.values(mete).map((o) => o.zona),
    [1, 2, 3, 4, 5],
  );
  for (const b of g.world.notte.permanenti) {
    const p = b.porte.find((t) => t.kind === 'libera'),
      dest = mete[b.name];
    assert.equal(dest.x, p.x);
    assert.equal(dest.z, p.z);
    const [x, z, yaw] = dest.arrivo;
    assert(Math.abs(Math.sin(yaw) + p.n) < 1e-6);
    assert(Math.abs(Math.cos(yaw) - p.m) < 1e-6);
    assert(g.world.passaggi.line(x, z, p.x, p.z));
    let h;
    for (let j = 0; j <= 108; j++) {
      const t = j / 108,
        u = x + (p.x - x) * t,
        v = z + (p.z - z) * t;
      const y = c.traversal.ground(u, v);
      assert(c.fisica.libero({ layer: 0, posture: 0, onGround: true }, u, v, y, 1.82), b.name);
      assert(Math.abs((h ?? y) - y) < 0.23, b.name);
      h = y;
    }
  }
});
