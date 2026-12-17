import * as T from 'three';
// Unione dopo le rettifiche catastali, prima del primo upload. Le superfici
// interattive restano fuori dal modello statico. Gli indici di dettaglio
// sono distinti dall'indice variabile che verrà caricato ogni volta sulla GPU.
export function raggruppa(root, buckets) {
  const groups = new Map(),
    keep = [];
  for (const b of buckets) {
    const { o, g } = b;
    const category = /^(Finiture|Strade5|Annesso_)/.exec(o.name)?.[1];
    if (!category || !o.matrix.equals(identity) || !o.matrixWorld.equals(identity)) {
      keep.push(b);
      continue;
    }
    // Una pagina copre alcune strade. Attraversare il centro non forza
    // l'upload dei serramenti e dei tetti di tutte le frazioni periferiche.
    const center = g.boundingSphere.center;
    const page =
      category === 'Finiture'
        ? Math.floor((center.x + 340) / 330) * 1024 + Math.floor((center.z + 300) / 330)
        : 0;
    const key = [
      category,
      page,
      o.material.uuid,
      o.renderOrder,
      o.receiveShadow,
      o.castShadow,
      ...Object.keys(g.attributes)
        .sort()
        .map((k) => {
          const v = g.getAttribute(k);
          return [k, v.array.constructor.name, v.itemSize, v.normalized].join('-');
        }),
    ].join('/');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(b);
  }
  for (const rows of groups.values()) {
    const base = rows[0];
    keep.push(base);
    if (rows.length === 1) continue;
    const geo = new T.BufferGeometry();
    const vertices = rows.reduce((n, b) => n + b.g.getAttribute('position').count, 0);
    const num = rows.reduce((n, b) => n + b.g.index.count, 0);
    for (const key of Object.keys(base.g.attributes)) {
      const attr = base.g.getAttribute(key);
      const buf = new attr.array.constructor(vertices * attr.itemSize);
      let at = 0;
      for (const row of rows) {
        const a = row.g.getAttribute(key);
        buf.set(a.array, at);
        at += a.array.length;
      }
      geo.setAttribute(key, new T.BufferAttribute(buf, attr.itemSize, attr.normalized));
    }
    const Index = vertices < 65535 ? Uint16Array : Uint32Array;
    const into = new Index(num);
    const items = [];
    let start = 0,
      n = 0;
    for (const row of rows) {
      for (const k of row.items) {
        k.p = geo.getAttribute('position');
        for (let j = 0; j < k.levels.length; j++) {
          const from = k.levels[j],
            dest = new Index(from.length);
          for (let i = 0; i < from.length; i++) dest[i] = from[i] + start;
          k.levels[j] = dest;
        }
        k.ids = k.levels[0];
        items.push(k);
        into.set(k.ids, n);
        n += k.ids.length;
      }
      start += row.g.getAttribute('position').count;
      row.g.dispose();
      if (row !== base) row.o.removeFromParent();
    }
    geo.setIndex(new T.BufferAttribute(into, 1).setUsage(T.DynamicDrawUsage));
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    base.items = items;
    base.o.geometry = base.g = geo;
    base.o.userData.uniti = rows.length;
  }
  return keep;
}
const identity = new T.Matrix4();

// Una sola superficie per gli isolati oltre il secondo anello. Usa le falde
// e i muri già rettificati, con colore medio e vertici colorati, senza UV.
// L'involucro resta identico anche quando si cambia la risoluzione.
const tonalita = {
  Cotto: 0xb36f53,
  Sasso: 0xae9981,
  Muratura: 0xaf947a,
  Intonaco: 0xfffcf5,
  'Pietra a vista': 0xb6a48d,
  Calce: 0xe7daca,
  Laterizio: 0xa65f48,
  Annessi: 0xece3d6,
  Serramenti: 0x514839,
  'Persiane verdi': 0x434e41,
  'Persiane in legno': 0x735841,
};
export function sagoma(root, list) {
  const shells = list.filter(
    ({ o, soil }) =>
      !soil && tonalita[o.material.name] && /^(Borgo|Prospetti|Centro|Annesso|Casa_Traversi)/.test(o.name),
  );
  if (!shells.length) return null;
  const vertices = shells.reduce((sum, b) => sum + b.g.attributes.position.count, 0);
  const full = shells.reduce((sum, b) => sum + b.g.index.count, 0);
  const geometry = new T.BufferGeometry(),
    xyz = new Float32Array(3 * vertices),
    rgb = new Uint8Array(3 * vertices);
  const color = new T.Color(),
    c = new T.Color(),
    groups = new Map();
  let base = 0;
  for (const bucket of shells) {
    const { o, g } = bucket;
    const { position: p, color: col } = g.attributes;
    color.set(tonalita[o.material.name]).multiply(o.material.color);
    for (let i = 0; i < p.count; i++) {
      const j = (base + i) * 3;
      xyz[j] = p.getX(i);
      xyz[j + 1] = p.getY(i);
      xyz[j + 2] = p.getZ(i);
      c.copy(color);
      if (col) {
        c.r *= col.getX(i);
        c.g *= col.getY(i);
        c.b *= col.getZ(i);
      }
      rgb[j] = Math.min(255, Math.round(c.r * 255));
      rgb[j + 1] = Math.min(255, Math.round(c.g * 255));
      rgb[j + 2] = Math.min(255, Math.round(c.b * 255));
    }
    for (const k of bucket.items) {
      const p = k.sphere.center;
      const key = Math.floor(p.x / 48) * 1024 + Math.floor(p.z / 48);
      let block = groups.get(key);
      if (!block) {
        block = { box: new T.Box3(), ids: [], far: false, on: false };
        groups.set(key, block);
      }
      block.box.union(k.box);
      for (const i of k.ids) block.ids.push(i + base);
      k.block = block;
    }
    base += p.count;
  }
  const blocks = [...groups.values()];
  for (const block of blocks) {
    block.sphere = block.box.getBoundingSphere(new T.Sphere());
    block.ids = Uint32Array.from(block.ids);
  }
  geometry.setAttribute('position', new T.BufferAttribute(xyz, 3));
  geometry.setAttribute('color', new T.BufferAttribute(rgb, 3, true));
  geometry.setIndex(new T.BufferAttribute(new Uint32Array(full), 1).setUsage(T.DynamicDrawUsage));
  geometry.computeBoundingSphere();
  const mat = new T.MeshStandardMaterial({
    name: 'Luco · isolati',
    vertexColors: true,
    roughness: 0.91,
    flatShading: true,
    side: T.DoubleSide,
  });
  const obj = new T.Mesh(geometry, mat);
  obj.name = 'Isolati di Luco';
  obj.visible = false;
  root.add(obj);
  function aggiorna(eye, hide, stats) {
    let dirty = false;
    for (const b of blocks) {
      const { center, radius } = b.sphere;
      const d = center.distanceTo(eye.origin);
      b.far = eye.metri(d, radius) > (b.far ? 207 : 237);
      const on =
        b.far &&
        eye.vista(center, radius, d) &&
        eye.profondita(center) < eye.horizon + radius &&
        !hide?.(b.sphere);
      if (on !== b.on) {
        dirty = true;
        b.on = on;
      }
      if (on) {
        stats.isolati++;
        stats.hlod += b.ids.length / 3;
      }
    }
    if (dirty) {
      const idx = geometry.index;
      let used = 0;
      for (const block of blocks)
        if (block.on) {
          idx.array.set(block.ids, used);
          used += block.ids.length;
        }
      obj.visible = !!used;
      geometry.setDrawRange(0, used);
      idx.clearUpdateRanges();
      if (used) {
        idx.addUpdateRange(0, used);
        idx.needsUpdate = true;
      }
    }
  }
  return { blocks, obj, aggiorna };
}
