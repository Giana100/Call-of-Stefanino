import * as T from 'three';
import geo from './geo.json' with { type: 'json' };
import cores from './nuclei.json' with { type: 'json' };

// Local coordinates are in metres. The same half-metre map remains authoritative
// for existing buildings and fences. New slim boundaries use oriented boxes.
export function collisions(rows) {
  const byCell = new Map();
  const trunks = geo.props
    .filter((p) => p.type === 'Albero DBT')
    .map(({ x, z }) => ({ x, z, a: 0, w: 0.29, d: 0.29 }));
  for (const r of [...rows, ...trunks]) {
    const { x, z, a, w, d } = r,
      rad = Math.hypot(w, d) / 2 + 0.3;
    const ob = { x, z, c: Math.cos(a), s: Math.sin(a), w: w / 2 + 0.16, d: d / 2 + 0.16 };
    for (let i = Math.floor((x - rad) / 10); i <= Math.floor((x + rad) / 10); i++)
      for (let j = Math.floor((z - rad) / 10); j <= Math.floor((z + rad) / 10); j++) {
        const k = i * 512 + j;
        if (!byCell.has(k)) byCell.set(k, []);
        byCell.get(k).push(ob);
      }
  }
  return (x, z) => {
    const r = byCell.get(Math.floor(x / 10) * 512 + Math.floor(z / 10));
    if (!r) return false;
    for (const b of r) {
      const u = x - b.x,
        v = z - b.z;
      if (Math.abs(b.c * u - b.s * v) < b.w && Math.abs(b.s * u + b.c * v) < b.d) return true;
    }
    return false;
  };
}

// Conservative occlusion for detail cells. A vertical screen inscribed in
// a solid building must hide the entire bounding sphere of the cell.
export function visibility(alt) {
  const shapes = cores.map(([x, z, r, top]) => ({ x, z, r, top, low: alt(x, z) + 0.6 }));
  return function blockers(eye) {
    const walls = [];
    for (const b of shapes) {
      const x = b.x - eye.x,
        z = b.z - eye.z,
        d = Math.hypot(x, z);
      if (d > b.r + 1 && d < 52 && eye.y < b.top && eye.y > b.low)
        walls.push({ u: x / d, v: z / d, d, r: b.r, h: b.top - eye.y, k: eye.y - b.low });
    }
    return ({ center: p, radius: r }) => {
      const x = p.x - eye.x,
        z = p.z - eye.z,
        y = p.y - eye.y;
      for (const a of walls) {
        const w = x * a.u + z * a.v - r;
        if (
          w > a.d + 2 &&
          (Math.abs(z * a.u - x * a.v) + r) * a.d < w * a.r &&
          (y + r) * a.d < w * a.h &&
          (r - y) * a.d < w * a.k
        )
          return true;
      }
      return false;
    };
  };
}
export function territorio(model, container, alt, dirty) {
  const tag = document.getElementById('packets');
  const data = tag?.textContent.trim();
  const catalog = data ? JSON.parse(data) : {};
  const inline = tag?.dataset.local === '1';
  const names = ['Strade', 'Parcheggi', 'Marciapiedi'];
  const mat = [],
    trees = [],
    canopy = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    if (o.name.startsWith('Suolo')) {
      let index = names.indexOf(o.material.name);
      if (index >= 0) mat[index] = o.material;
    }
    if (o.isInstancedMesh && o.userData.ruolo === 'tronco') trees.push(o);
    if (o.isInstancedMesh && o.userData.ruolo === 'fronde') canopy.push(o);
  });
  const leaves = new T.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
  leaves.name = 'Macchia';
  const geo = [new T.IcosahedronGeometry(1, 0), new T.IcosahedronGeometry(1, 1)];
  const loaded = new Map(),
    active = new Map(),
    pending = new Map();
  const stamps = Object.keys(catalog),
    shade = visibility(alt);
  const work = new T.Object3D(),
    tint = new T.Color();
  let prev = null,
    globalData,
    distance = 0,
    clock = 0;
  async function request(id) {
    if (loaded.has(id) || pending.has(id)) return;
    const task = (async () => {
      try {
        let payload;
        if (inline) payload = catalog[id];
        else {
          try {
            const response = await fetch('assets/settori/' + catalog[id] + '.json', {
              signal: AbortSignal.timeout(12000),
            });
            if (!response.ok) throw Error('segmento');
            payload = await response.json();
          } catch {
            if (!globalData) globalData = fetch('src/settori.json').then((r) => r.json());
            payload = (await globalData)[id];
          }
        }
        if (payload) loaded.set(id, payload);
      } catch {
        globalData = null;
      } finally {
        prev = null;
        dirty();
      }
    })();
    pending.set(id, task);
    await task;
    pending.delete(id);
    prev = null;
  }
  function build(key, row, near) {
    const group = new T.Group();
    group.name = 'Settore ' + key;
    const [bushes, surfaces, wood] = row;
    for (let n = 0; n < 3; n++) {
      const verts = [],
        uv = [];
      for (let i = 0; i < surfaces.length; i += 7)
        if (surfaces[i] === n) {
          const s = n === 2 ? 3.5 : 5;
          for (let m = i + 1; m < i + 7; m += 2) {
            const x = surfaces[m],
              z = surfaces[m + 1];
            verts.push(x, alt(x, z) + 0.006, z);
            uv.push(x / s, z / s);
          }
        }
      if (!verts.length || !mat[n]) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      const o = new T.Mesh(g, mat[n]);
      o.name = 'Raccordo ' + names[n];
      o.receiveShadow = true;
      o.userData.localGeo = true;
      group.add(o);
    }
    if (bushes.length) {
      const multi = near ? 5 : 1;
      const o = new T.InstancedMesh(geo[+near], leaves, bushes.length * multi);
      o.receiveShadow = true;
      o.castShadow = near;
      let i = 0;
      for (const [x, z, h, ndvi] of bushes) {
        const ground = alt(x, z);
        for (let j = 0; j < multi; j++) {
          const a = x + z + j * 2.4,
            offset = j ? h * 0.26 : 0;
          work.position.set(
            x + Math.cos(a) * offset,
            ground + h * (j ? 0.33 : 0.43),
            z + Math.sin(a) * offset,
          );
          work.scale.set(h * (j ? 0.31 : 0.51), h * (j ? 0.41 : 0.582), h * (j ? 0.36 : 0.48));
          work.rotation.set(0.09 * Math.cos(a), a, 0.12 * Math.sin(a));
          work.updateMatrix();
          o.setMatrixAt(i, work.matrix);
          o.setColorAt(
            i++,
            tint.setHSL(
              0.205 + 0.065 * ndvi + 0.011 * Math.cos(z),
              0.26 + 0.2 * ndvi,
              0.19 + 0.041 * Math.cos(x + 2 * j),
            ),
          );
        }
      }
      group.add(o);
    }
    if (wood.length)
      for (const list of [trees, canopy]) {
        if (!list.length) continue;
        const t = list[Math.abs(Number(key) * 7) % list.length];
        const o = new T.InstancedMesh(t.geometry, t.material, wood.length);
        o.castShadow = true;
        o.receiveShadow = t.receiveShadow;
        wood.forEach(([x, z, h], i) => {
          work.position.set(x, alt(x, z) - 0.05, z);
          work.scale.set(h * 0.94, h, h * 0.96);
          work.rotation.set(0, x * 7, 0);
          work.updateMatrix();
          o.setMatrixAt(i, work.matrix);
        });
        group.add(o);
      }
    if (group.children.length) container.add(group);
    return { group, near };
  }
  function retire(k, row) {
    container.remove(row.group);
    for (const o of row.group.children) {
      if (o.userData.localGeo) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
    }
    active.delete(k);
  }
  function update(camera, q, rangeFactor = 1) {
    clock++;
    const { x, z } = camera.position,
      ortho = camera.isOrthographicCamera;
    const radius = ortho ? Math.hypot(camera.right, camera.top) + 42 : [120, 190, 265][q] * rangeFactor;
    if (prev && prev.distanceToSquared(camera.position) < 9 && radius === distance && clock % 180 !== 0)
      return;
    distance = radius;
    prev = camera.position.clone();
    const hide = ortho ? null : shade(camera.position);
    const keep = new Set();
    for (const id of stamps) {
      const [i, j] = id.split('-').map(Number);
      if (Math.hypot(i * 250 - 875 - x, j * 200 - 750 - z) > radius + 196) continue;
      const obj = loaded.get(id);
      if (!obj) {
        request(id);
        continue;
      }
      for (const [k, row] of Object.entries(obj)) {
        const px = (Number(k) % 40) * 50 - 975,
          pz = Math.floor(Number(k) / 40) * 50 - 825;
        const d = Math.hypot(x - px, z - pz);
        if (d > radius + 36) continue;
        const near = d < 85 && q > 0;
        keep.add(k);
        let a = active.get(k);
        if (!a || a.near !== near) {
          if (a) retire(k, a);
          a = build(k, row, near);
          active.set(k, a);
          dirty();
        }
        a.group.visible =
          !hide || d < 95 || !hide({ center: { x: px, z: pz, y: alt(px, pz) + 6 }, radius: 43 });
      }
    }
    for (const [key, v] of active) if (!keep.has(key)) retire(key, v);
  }
  return { update, prime: () => Promise.all(stamps.map(request)) };
}
