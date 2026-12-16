import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three';
import { fermate } from '../src/fermate.js';
import paline from '../src/fermate.json' with { type: 'json' };
import { androne } from '../src/androni.js';
import percorsi from '../assets/dati/percorsi8.json' with { type: 'json' };
import { aggiungiMuri } from '../src/muri.js';
import { aggiungiEdifici } from '../src/edifici.js';
import { collisions, territorio } from '../src/territorio.js';
import { cells } from '../src/cells.js';
import { createLevel } from '../src/level.js';
import { makePlayer } from '../src/player.js';
import geo from '../src/geo.json' with { type: 'json' };
import muri from '../src/muri.json' with { type: 'json' };
import edifici from '../src/edifici.json' with { type: 'json' };
import packets from '../src/settori.json' with { type: 'json' };

const finite = (values, label) => assert.ok(values.every(Number.isFinite), label);
const close = (a, b, eps = 0.0001) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`);
const sector = (x, z) => Math.floor((x + 1000) / 50) + 40 * Math.floor((z + 850) / 50);

test('Atlante · anelli chiusi, identificativi distinti, classi e quote valide', () => {
  for (const list of [geo.buildings, geo.walls, geo.props]) {
    assert.ok(list.length);
    assert.equal(new Set(list.map((o) => o.id)).size, list.length);
    for (const f of list) {
      assert.ok(f.id);
      assert.match(f.grade, /^[ABCD]$/);
      if (list === geo.props) {
        finite([f.x, f.z], f.id);
        assert.ok(f.type);
        continue;
      }
      assert.ok(Number.isFinite(f.h) && f.h > 0, f.id);
      for (const p of f.p) {
        assert.equal(p.length, 2);
        finite(p, f.id);
      }
      if (list === geo.buildings) {
        assert.deepEqual(f.p[0], f.p.at(-1), f.id);
        assert.ok(Math.abs(T.ShapeUtils.area(f.p.map((p) => new T.Vector2(...p)))) > 0.01, f.id);
      } else
        assert.ok(
          f.p.some(([x, z]) => x !== f.p[0][0] || z !== f.p[0][1]),
          f.id,
        );
    }
  }
});

test('Atlante · corrispondenza metrica tra registro e geometrie aggiunte', () => {
  const walls = new Map(geo.walls.map((f) => [f.id, f])),
    objects = new Map(geo.props.map((f) => [f.id, f]));
  const ids = new Set(geo.buildings.map((f) => String(f.id)));
  for (const b of edifici) assert.ok(ids.has(String(b.id)), String(b.id));
  for (const [id, , , height, , , coords] of muri.assi) {
    const f = walls.get(id);
    assert.ok(f, id);
    close(f.h, height);
    assert.equal(coords.length, f.p.length);
    coords.forEach(([x, z], i) => assert.ok(Math.hypot(x - f.p[i][0], z - f.p[i][1]) < 0.011, id));
  }
  for (const [id, x, z, kind] of muri.punti) {
    const f = objects.get(id);
    assert.ok(f, id);
    assert.equal(f.type, kind);
    close(f.x, x, 0.01);
    close(f.z, z, 0.01);
  }
});

test('Settori · griglia 50 m completa e pacchetti di 5 × 4 celle senza duplicati', () => {
  assert.equal(geo.sectors.length, (2000 / 50) * (1800 / 50));
  assert.equal(new Set(geo.sectors.map((s) => s.id)).size, geo.sectors.length);
  geo.sectors.forEach(({ x, z, status }, k) => {
    assert.equal(x, (k % 40) * 50 - 975);
    assert.equal(z, Math.floor(k / 40) * 50 - 825);
    assert.ok(status);
  });
  const seen = new Set();
  for (const [packet, rows] of Object.entries(packets)) {
    for (const key of Object.keys(rows)) {
      const k = Number(key);
      assert.ok(Number.isInteger(k) && geo.sectors[k] && !seen.has(k), key);
      seen.add(k);
      assert.equal(packet, Math.floor((k % 40) / 5) + '-' + Math.floor(k / 160));
    }
  }
  assert.ok(seen.size > 0);
});

test('Settori · vegetazione e raccordi nel settore di appartenenza', () => {
  for (const rows of Object.values(packets))
    for (const [key, [bushes, tris, trees]] of Object.entries(rows)) {
      for (const list of [bushes, trees])
        for (const row of list) {
          assert.equal(row.length, list === bushes ? 4 : 3);
          finite(row, key);
          const [x, z, h, ndvi] = row;
          assert.equal(sector(x, z), Number(key));
          assert.ok(h > 0);
          if (list === bushes) assert.ok(ndvi >= -1 && ndvi <= 1);
        }
      finite(tris, key);
      assert.equal(tris.length % 7, 0);
      for (let i = 0; i < tris.length; i += 7) {
        const [m, x, z, u, v, s, t] = tris.slice(i, i + 7);
        assert.ok([0, 1, 2].includes(m));
        assert.equal(sector((x + u + s) / 3, (z + v + t) / 3), Number(key));
        assert.notEqual((u - x) * (t - z) - (s - x) * (v - z), 0, key);
      }
    }
});

// Apriamo solo posizioni e indici interessati dalla revisione, senza decodificare
// le texture. Le quote utilizzano le superfici effettive del pacchetto di gioco.
function fixture() {
  const raw = gunzipSync(readFileSync(new URL('../assets/luco.bin', import.meta.url)));
  const n = raw.readUInt32LE(24),
    gltf = JSON.parse(raw.toString('utf8', 32, 32 + n));
  const nav = raw.subarray(12 + raw.readUInt32LE(0), 12 + raw.readUInt32LE(0) + raw.readUInt32LE(4));
  const mask = (x, z) => {
    const k = Math.floor((z + 850) * 2) * 4000 + Math.floor((x + 1000) * 2);
    return !!(nav[k >> 3] & (1 << (k & 7)));
  };
  function attribute(id) {
    const a = gltf.accessors[id],
      b = gltf.bufferViews[a.bufferView];
    const start = 40 + n + (b.byteOffset || 0),
      stride = b.byteLength / a.count;
    const bytes = new Uint8Array(b.byteLength);
    for (let c = 0; c < stride; c++) {
      let last = 0;
      for (let j = 0; j < a.count; j++) {
        const v = raw[start + c * a.count + j];
        last = a.type === 'SCALAR' ? (v + last) & 255 : v;
        bytes[stride * j + c] = last;
      }
    }
    const Type = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[
      a.componentType
    ];
    return new T.BufferAttribute(new Type(bytes.buffer), a.type === 'SCALAR' ? 1 : 3);
  }
  const ground = new T.Group(),
    model = new T.Group(),
    scene = new T.Scene(),
    details = [];
  const ranges = edifici.flatMap((b) => b.r || []),
    wanted = new Set(ranges.map((r) => r[0]));
  for (const node of gltf.nodes) {
    const soil = node.name.startsWith('Suolo');
    const tree = ['tronco', 'fronde'].includes(node.extras?.ruolo);
    if (!soil && !tree && !wanted.has(node.name)) continue;
    const p = gltf.meshes[node.mesh].primitives[0],
      g = new T.BufferGeometry();
    g.setAttribute('position', attribute(p.attributes.POSITION));
    g.setIndex(attribute(p.indices));
    const mat = new T.MeshBasicMaterial();
    const o = tree ? new T.InstancedMesh(g, mat, 1) : new T.Mesh(g, mat);
    if (tree) o.userData = node.extras;
    o.name = node.name;
    o.material.name = gltf.materials[p.material].name;
    (soil || tree ? ground : model).add(o);
  }
  const bins = cells(ground),
    ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0));
  function alt(x, z) {
    ray.origin.set(x, 150, z);
    const y = bins.hit(ray, 350)?.point.y;
    assert.ok(Number.isFinite(y), `Suolo assente in ${x},${z}`);
    return y;
  }
  const extensions = aggiungiEdifici(T, scene, alt, model, details);
  const walls = aggiungiMuri(T, model, alt);
  const boxes = [...walls, ...extensions],
    blocked = collisions(boxes);
  return { ground, model, scene, alt, mask, details, extensions, walls, blocked, boxes, ranges };
}

let data;
const map = () => (data ??= fixture());
function checkMesh(o) {
  for (const a of Object.values(o.geometry.attributes)) finite(a.array, o.name);
  const g = o.geometry;
  if (g.index)
    assert.ok(
      g.index.array.every((i) => i < g.attributes.position.count),
      o.name,
    );
  if (o.isInstancedMesh) finite(o.instanceMatrix.array, o.name);
}

test('Edifici · intervalli GLB applicati, geometrie e istanze finite sulla quota reale', () => {
  const { model, ranges, details } = map();
  assert.ok(ranges.length && details.length);
  for (const [name, first, end, total] of ranges) {
    const g = model.getObjectByName(name)?.geometry;
    assert.ok(g && g.attributes.position.version > 0, name);
    assert.equal(g.index.count, 3 * total);
    assert.ok(first >= 0 && first < end && end <= total, name);
  }
  for (const o of [...model.children, ...details]) checkMesh(o);
});

test('Collisioni · ingombri orientati allineati a ogni segmento e annesso', () => {
  const { model, boxes, extensions, walls, blocked } = map();
  for (const b of boxes) {
    finite([b.x, b.z, b.w, b.d, b.a], b.id);
    assert.ok(b.w > 0 && b.d > 0 && blocked(b.x, b.z), b.id);
  }
  for (const [id, , , , d, , coords] of muri.assi) {
    const rows = walls.filter((o) => o.id === id);
    assert.equal(rows.length, coords.length - 1, id);
    rows.forEach((b, i) => {
      close(b.d, d);
      for (const sign of [-1, 1]) {
        const [x, z] = coords[i + (sign === 1 ? 1 : 0)];
        close(b.x + sign * b.w * 0.5 * Math.cos(b.a), x);
        close(b.z - sign * b.w * 0.5 * Math.sin(b.a), z);
        assert.ok(blocked(x, z), id);
      }
    });
  }
  const annexes = edifici.filter((b) => b.box);
  assert.ok(annexes.length);
  assert.equal(extensions.length, annexes.length);
  annexes.forEach(({ id, box: [x, z, w, d, a, eave, slope] }, i) => {
    assert.deepEqual(extensions[i], { x, z, w, d, a });
    const mesh = model.getObjectByName('Annesso_' + id);
    mesh.geometry.computeBoundingBox();
    assert.ok(mesh.geometry.boundingBox.max.y >= eave + (d * slope) / 2);
    assert.ok(mesh.geometry.boundingBox.min.y < eave);
  });
});

test('Valeri, interno, piazzale e Jimmy rimangono accessibili con maschera e ingombri reali', (t) => {
  const { alt, mask, blocked } = map();
  const ctx = { fillRect() {}, fillText() {} };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => delete globalThis.document);
  const level = createLevel({
    alt,
    blocked: (x, z) => mask(x, z) || blocked(x, z),
    model: new T.Group(),
    scene: new T.Scene(),
    cam: new T.PerspectiveCamera(),
    touchShadow() {},
  });
  const player = makePlayer(level, {}),
    s = player.s;
  close(s.x, 68.35661);
  close(s.z, -137.95406);
  for (const [x, z] of [[s.x, s.z], [-156.1, 122.3], level.rangePoint]) {
    assert.equal(level.blocked(x, z), false, `${x},${z}`);
  }
  const spawn = [s.x, s.z];
  level.changeRoom(player);
  assert.equal(level.blocked(s.x, s.z), false);
  assert.equal(level.context(s), 'Esci dal Valeri');
  level.changeRoom(player);
  assert.equal(level.blocked(s.x, s.z), false);
  assert.equal(level.context(s), 'Entra al Valeri');
  // Seguiamo anche l'intero tratto pedonale dal punto di partenza alla porta.
  const steps = Math.ceil(Math.hypot(s.x - spawn[0], s.z - spawn[1]) / 0.1);
  for (let i = 1; i < steps; i++) {
    const x = T.MathUtils.lerp(spawn[0], s.x, i / steps);
    const z = T.MathUtils.lerp(spawn[1], s.z, i / steps);
    assert.equal(level.blocked(x, z), false, `Accesso al Valeri interrotto in ${x},${z}`);
  }
});

test('Streaming · caricamento in vista aerea, scarico delle celle lontane e ritorno senza duplicati', async (t) => {
  const { ground, alt } = map(),
    scene = new T.Scene();
  globalThis.document = {
    getElementById: () => ({ textContent: JSON.stringify(packets), dataset: { local: '1' } }),
  };
  t.after(() => delete globalThis.document);
  const sectors = territorio(ground, scene, alt, () => {});
  await sectors.prime();
  const ortho = new T.OrthographicCamera(-1300, 1300, 1000, -1000, 1, 5000);
  sectors.update(ortho, 1);
  const all = scene.children.map((o) => o.name).sort();
  const planned = Object.values(packets).flatMap((rows) =>
    Object.keys(rows).map((key) => 'Settore ' + key),
  );
  assert.deepEqual(all, planned.sort());
  assert.equal(new Set(all).size, all.length);
  scene.traverse((o) => {
    if (o.isMesh) checkMesh(o);
  });
  const cam = new T.PerspectiveCamera();
  cam.position.set(68.35661, 6, -137.95406);
  sectors.update(cam, 0);
  assert.ok(scene.children.length > 0 && scene.children.length < all.length);
  sectors.update(ortho, 1);
  assert.deepEqual(scene.children.map((o) => o.name).sort(), all);
});

test('Vista aerea · le pareti tornano visibili dopo uno spostamento e restano misurabili', () => {
  const { model, walls } = map();
  const fences = new T.Group();
  for (const o of model.children) {
    if (o.name.startsWith('Muri_')) {
      const copy = o.clone();
      copy.geometry = o.geometry.clone();
      fences.add(copy);
    }
  }
  const culler = cells(fences);
  const box = walls.find((b) => b.id === muri.assi.find((row) => row[1] === '0501')[0]);
  const ortho = new T.OrthographicCamera(-12, 12, 12, -12, 0.1, 500);
  ortho.up.set(0, 0, -1);
  function at(x, z) {
    ortho.position.set(x, 150, z);
    ortho.lookAt(x, 0, z);
    ortho.updateMatrixWorld(true);
    culler.cull(ortho, 1);
    return fences.children.some((o) => o.visible && o.geometry.drawRange.count);
  }
  const ray = new T.Ray(new T.Vector3(box.x, 150, box.z), new T.Vector3(0, -1, 0));
  assert.ok(at(box.x, box.z));
  const first = culler.hit(ray, 350);
  assert.ok(first);
  assert.equal(at(2100, 2100), false);
  close(culler.hit(ray, 350).distance, first.distance);
  assert.ok(at(box.x, box.z));
  close(culler.hit(ray, 350).distance, first.distance);
});

test('Ingressi a Luco · ringhiere, varchi del Banco e delle Poste, radici sui punti DBT', async () => {
  const { botteghe } = await import('../src/botteghe.js');
  const { alt, mask } = map(),
    group = new T.Group(),
    obstacles = [],
    fences = [];
  const details = botteghe(T, group, alt, obstacles, fences);
  group.traverse((o) => {
    if (o.isMesh) checkMesh(o);
  });
  const blocked = collisions(obstacles);
  for (const f of fences) {
    const record = geo.walls.find((w) => w.id === f.id);
    assert.equal(record.p.length, f.p.length);
    f.p.forEach(([x, z], i) => {
      assert.ok(Math.hypot(record.p[i][0] - x, record.p[i][1] - z) < 0.012);
      assert.ok(blocked(x, z));
    });
  }
  for (const row of details)
    assert.ok(geo.props.some((p) => p.id === row.id && p.x === row.x && p.z === row.z));
  for (const cells of Object.values(packets))
    for (const [, , trees] of Object.values(cells)) for (const [x, z] of trees) assert.ok(blocked(x, z));
  for (const [ox, oz, u, v, s, d] of [
    [-100.75464, 82.77547, 0.56965436, -0.82188436, 3.9, 6.34],
    [-288.66488, 407.58575, -0.75555663, -0.65508334, 4.97, 5.26],
  ]) {
    for (let off = -0.8; off <= 0.8; off += 0.1) {
      const x = ox + u * s - v * (d + off),
        z = oz + v * s + u * (d + off);
      assert.equal(blocked(x, z) || mask(x, z), false, 'accesso interrotto a ' + x + ',' + z);
    }
  }
});

test('Luco 08 · il bilancio della revisione copre tutte le celle senza promuovere le verifiche parziali', () => {
  const counts = [0, 0, 0, 0, 0, 0];
  for (const s of geo.sectors) {
    assert.equal(s.audit.length, 6);
    s.audit.forEach((v, i) => {
      assert.ok(Number.isInteger(v) && (i === 2 || v >= 0));
      counts[i] += v;
    });
  }
  assert.equal(geo.sectors.filter((s) => s.status === 'verificato').length, 13);
  assert.equal(geo.sectors.find((s) => s.id === 'N24').status, 'parziale');
  assert.equal(geo.buildings.length, 988);
  assert.equal(counts[0], 630);
  assert.equal(counts[4], 325);
  assert.equal(counts[5], 19);
});
test('Luco 08 · gli otto tracciati corretti hanno suolo continuo e sono percorribili', () => {
  const { alt, mask, blocked } = map();
  assert.equal(percorsi.features.length, 8);
  for (const f of percorsi.features) {
    let y0;
    const path = f.geometry.coordinates;
    for (let j = 1; j < path.length; j++) {
      const [ax, ay] = path[j - 1],
        [bx, by] = path[j];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.086);
      for (let i = 0; i <= n; i++) {
        const x = ax + ((bx - ax) * i) / n,
          z = -(ay + ((by - ay) * i) / n),
          y = alt(x, z);
        assert.equal(blocked(x, z) || (androne(x, z) ?? mask(x, z)), false, f.id + ' ' + x + ',' + z);
        if (y0 !== undefined) assert.ok(Math.abs(y0 - y) < 0.06, f.id + ' ' + x + ',' + z);
        y0 = y;
      }
    }
  }
});
test('Luco 08 · le due volte ammettono il passaggio centrale e hanno spallette solide', () => {
  for (const [ax, az, dx, dz, d, w] of [
    [-259.326, -8.443, 0.76938, -0.6388, 6, 0.64],
    [137.843, -114.597, -0.44756, 0.89425, 3.5, 1.3],
  ]) {
    const x = ax + d * dx,
      z = az + d * dz;
    assert.equal(androne(x, z), false);
    for (const side of [-w, w]) assert.equal(androne(x + dz * side, z - dx * side), true);
  }
  assert.equal(androne(-430, 205), undefined);
});
test('Luco 08 · i quattro ponti conservano quota e passaggio sulla mappa distribuita', () => {
  const { alt, mask, blocked } = map();
  for (const [x, z, h] of [
    [-941.591, -431.806, 295.67],
    [1.774, 327.347, 286.001],
    [239.543, 44.143, 293.565],
    [-529.43, -117.496, 292.63],
  ]) {
    close(alt(x, z) + 304, h, 0.04);
    assert.equal(mask(x, z) || blocked(x, z), false);
  }
});

test('Luco 08 · dieci paline su una mesh, a quota suolo e senza collisioni preesistenti', () => {
  const { alt, mask, blocked } = map();
  const model = new T.Group(),
    boxes = [],
    words = [];
  const canvas = {
    save() {},
    restore() {},
    translate() {},
    fillRect() {},
    fillText(s) {
      words.push(s);
    },
    strokeRect() {},
  };
  const old = globalThis.document;
  try {
    globalThis.document = {
      createElement(tag) {
        assert.equal(tag, 'canvas');
        return { getContext: () => canvas };
      },
    };
    fermate(T, model, alt, boxes);
  } finally {
    if (old === undefined) delete globalThis.document;
    else globalThis.document = old;
  }
  assert.equal(new Set(paline.map((p) => p.id)).size, 10);
  assert.equal(new Set(paline.map((p) => p.nome)).size, 5);
  assert.equal(model.children.length, 1);
  assert.equal(boxes.length, 10);
  const mesh = model.children[0];
  checkMesh(mesh);
  assert.ok(mesh.geometry.index && mesh.material.map.isCanvasTexture);
  const pos = mesh.geometry.attributes.position;
  const hit = collisions(boxes);
  for (const { id, nome, x, z, nx, nz } of paline) {
    assert.ok(words.includes(nome.split(' ')[0].toUpperCase()));
    close(Math.hypot(nx, nz), 1);
    const item = geo.props.find((v) => v.id === id);
    assert.equal(item.type, 'Fermata · ' + nome);
    assert.deepEqual([item.x, item.z], [x, z]);
    assert.ok(!mask(x, z) && !blocked(x, z), id);
    assert.ok(hit(x, z), id);
    const y = alt(x, z);
    const heights = [];
    for (let i = 0; i < pos.count; i++)
      if (Math.hypot(pos.getX(i) - x, pos.getZ(i) - z) < 0.35) heights.push(pos.getY(i) - y);
    close(Math.min(...heights), -0.05);
    close(Math.max(...heights), 2.5715);
  }
  mesh.geometry.dispose();
  mesh.material.map.dispose();
  mesh.material.dispose();
});

test('Luco 08 · due ingressi, pilastro e fondo della loggia di San Pietro', () => {
  const { alt, mask, blocked } = map();
  const xy = (t, w) => [
    135.65 - 0.37491383 * t - 0.92705966 * w,
    -101.77 + 0.92705966 * t - 0.37491383 * w,
  ];
  const check = (t, w, solid) => {
    const [x, z] = xy(t, w);
    assert.equal(androne(x, z), solid, [t, w].join('/'));
    if (!solid) assert.equal(blocked(x, z), false);
    return alt(x, z);
  };
  for (const t of [1.467, 4.401]) {
    let prev = check(t, 0.37, false);
    for (let k = 0; k <= 24; k++) {
      const w = 0.32 - k * 0.055;
      const h = check(t, w, false);
      assert.ok(Math.abs(prev - h) < 0.04);
      assert.equal(mask(...xy(t, w)), false);
      prev = h;
    }
    check(t, -2.23, true);
  }
  check(2.934, -0.05, true);
  for (let i = 0; i <= 20; i++) check(1.467 + i * 0.1467, -0.93, false);
  for (const x of [0.25, 5.57]) check(x, -0.65, true);
  assert.equal(geo.walls.find((b) => b.id === 'R030').tipo, 'staccionata');
  assert.equal(muri.assi.find((b) => b[0] === 'R030')[2], 'staccionata');
});

test('Luco 08 · il prato sportivo di San Pietro ha due reti e un passaggio libero fra i lati corti', () => {
  const { alt, mask, blocked } = map();
  const campo = geo.props.find((p) => p.id === 'S5-00');
  assert.equal(campo.grade, 'C');
  for (const id of ['S5-N', 'S5-S']) {
    const rete = geo.walls.find((w) => w.id === id);
    assert.equal(rete.tipo, 'rete su pali');
    const [[x, z], [u, v]] = rete.p;
    assert.ok(blocked((x + u) / 2, (z + v) / 2), id);
  }
  for (const offset of [-2, 0, 2]) {
    let previous;
    for (let i = -180; i <= 180; i++) {
      const x = campo.x + 0.208 * i + 0.54 * offset;
      const z = campo.z - 0.134 * i + 0.84 * offset;
      const h = alt(x, z);
      assert.ok(Number.isFinite(h));
      if (i > -180) assert.ok(Math.abs(h - previous) < 0.15, 'dislivello sul prato');
      assert.equal(mask(x, z) || blocked(x, z), false, 'ostacolo sul prato in ' + x + ',' + z);
      previous = h;
    }
  }
});

test('Via Traversi · l’origine conserva l’altezza della scheda UV e il fronte non occupa il marciapiede', () => {
  const casa = geo.buildings.find((b) => b.id === '104174');
  assert.deepEqual(casa.riferimento, [303.89, 307.92]);
  close(casa.h, casa.riferimento[1] - casa.riferimento[0]);
  const { mask } = map();
  const angle = (-129.61 * Math.PI) / 180;
  const local = (x, y) => {
    const a = x + 0.165;
    const b = y - 12.93;
    return mask(a * Math.cos(angle) - b * Math.sin(angle), -a * Math.sin(angle) - b * Math.cos(angle));
  };
  assert.equal(mask(0, 0), true);
  for (let x = -5; x < 10; x += 0.25) {
    assert.equal(local(x, -5.6), true, 'fronte in ' + x);
    assert.equal(local(x, -7.8), false, 'marciapiede in ' + x);
  }
});

test('Pendii · terreno e gronda restano separati lungo i quattro perimetri critici', () => {
  const { alt } = map();
  for (const [id, eave] of [['1638038', 308.52], ['104035', 299.48], ['103551', 306.83], ['103367', 328.74]]) {
    const { p } = geo.buildings.find((b) => b.id === id);
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1], [u, v] = p[i];
      const n = Math.ceil(Math.hypot(x - u, z - v) * 4);
      for (let j = 0; j <= n; j++) {
        const h = 304 + alt(x + ((u - x) * j) / n, z + ((v - z) * j) / n);
        assert.ok(eave - h > 0.48, id + ' · quota terreno ' + h);
      }
    }
  }
});

test('Suolo · superficie continua su tutti i settori, comprese le giunzioni tra materiali', () => {
  const { ground, alt } = map();
  const corners = new Map(),
    edges = new Map();
  let faces = 0,
    surface = 0;
  function point(x, z) {
    const key = x + ',' + z;
    if (!corners.has(key)) corners.set(key, corners.size);
    return corners.get(key);
  }
  for (const o of ground.children) {
    if (!o.name.startsWith('Suolo')) continue;
    const g = o.geometry,
      p = g.attributes.position,
      ix = g.index.array;
    const id = Array.from({ length: p.count }, (_, i) => point(p.getX(i), p.getZ(i)));
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i],
        b = ix[i + 1],
        c = ix[i + 2];
      const twice =
        (p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)) -
        (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a));
      assert.ok(twice > 0, o.name);
      surface += twice / 2;
      faces++;
      for (let j = 0; j < 3; j++) {
        const u = ix[i + j],
          v = ix[i + ((j + 1) % 3)];
        const x = p.getX(u),
          z = p.getZ(u);
        const border =
          (x === p.getX(v) && Math.abs(x) === 1000) || (z === p.getZ(v) && (z === -850 || z === 950));
        const from = id[u],
          to = id[v],
          n = Math.min(from, to) * 1e6 + Math.max(from, to);
        const prev = edges.get(n);
        if (prev === undefined) edges.set(n, border ? 0 : from < to ? 1 : -1);
        else {
          assert.ok(
            !border && prev === (from < to ? -1 : 1),
            'Bordo multiplo o invertito in ' + x + ',' + z,
          );
          edges.set(n, 0);
        }
      }
    }
  }
  assert.ok(corners.size < 1e6);
  close(surface, 3600000, 0.000001);
  assert.ok(
    [...edges.values()].every((n) => n === 0),
    'Lato interno non condiviso',
  );
  assert.equal(corners.size - edges.size + faces, 1);
  // Regressione per il punto tra parcheggio e marciapiede di via Piave.
  const h = alt(-295.08, 557.132);
  for (const dx of [-0.005, 0.005]) close(h, alt(-295.08 + dx, 557.132), 0.01);
});
