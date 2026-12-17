import * as T from 'three';
import { firmaIndici } from '../avvio/livelli.js';
import { raggruppa, sagoma } from './aggregati.js';
import { Ottica, stadio } from './ottica.js';

function cella(p, m) {
  return { box: new T.Box3(), p, m, ids: null, level: -1, draw: -1, hidden: false, levels: [] };
}
function partizione(p, m, indices, row) {
  if (p.count !== row.n || indices.length !== 3 * row.labels.length || firmaIndici(indices) !== row.firma)
    throw Error('La geometria di ' + m + ' è cambiata. Rigenera i livelli di Luco.');
  const items = Array.from({ length: row.groups }, () => cella(p, m));
  const counts = new Uint32Array(row.groups);
  for (const label of row.labels) counts[label] += 3;
  for (let i = 0; i < items.length; i++) {
    const k = items[i];
    k.ids = new indices.constructor(counts[i]);
    k.levels.push(k.ids);
  }
  counts.fill(0);
  for (let i = 0; i < row.labels.length; i++) {
    const label = row.labels[i],
      ids = items[label].ids;
    let n = counts[label];
    ids[n++] = indices[i * 3];
    ids[n++] = indices[i * 3 + 1];
    ids[n++] = indices[i * 3 + 2];
    counts[label] = n;
  }
  for (const { indices, counts } of row.lods) {
    let begin = 0;
    for (let i = 0; i < counts.length; i++) {
      items[i].levels.push(indices.subarray(begin, begin + counts[i]));
      begin += counts[i];
    }
  }
  return items;
}
function dividi(p, m, indices, cell) {
  const groups = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2];
    const key =
      Math.floor((p.getX(a) + p.getX(b) + p.getX(c)) / (3 * cell)) * 1024 +
      Math.floor((p.getZ(a) + p.getZ(b) + p.getZ(c)) / (3 * cell));
    let item = groups.get(key);
    if (!item) {
      item = cella(p, m);
      groups.set(key, item);
      item.ids = [];
    }
    item.ids.push(a, b, c);
  }
  const items = Array.from(groups.values());
  for (const item of items) {
    item.ids = new indices.constructor(item.ids);
    item.levels.push(item.ids);
  }
  return items;
}

// L'albero visuale e il BVH delle collisioni condividono solo i dati immutabili.
// La lista attiva sul renderer può cambiare anche durante una raffica.
export function griglia(root, visibility, livelli = new Map()) {
  const raw = [],
    collidable = [],
    eye = new Ottica();
  let applied = 0;
  const work = new T.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.name.startsWith('Orizzonte') || o.name.startsWith('Verde'))
      return;
    const g = o.geometry,
      idx = g.index,
      p = g.attributes.position,
      m = o.material.name;
    if (!idx || !idx.count) return;
    const detail = /^(Finiture|Strade5)/.test(o.name),
      soil = o.name.startsWith('Suolo');
    const canHit = !detail && !['Vernice', 'Pitture', 'Ombre auto', 'Erbe'].includes(m);
    const id = o.userData.name || o.name;
    const row = livelli.get(id);
    const items = row
      ? partizione(p, m, idx.array, row)
      : dividi(p, m, idx.array, soil ? 42 : detail ? 16 : 22);
    if (row) applied++;
    for (const k of items) {
      for (let j = 0; j < k.ids.length; j++) k.box.expandByPoint(work.fromBufferAttribute(p, k.ids[j]));
      if (canHit) {
        k.order = collidable.length;
        collidable.push(k);
      }
      k.sphere = k.box.getBoundingSphere(new T.Sphere());
    }
    g.computeBoundingSphere();
    idx.setUsage(T.DynamicDrawUsage);
    if (soil && m !== 'Torrenti') o.material.side = T.FrontSide;
    raw.push({ g, items, o, soil, detail });
  });
  const expected = livelli.size;
  if (applied !== expected) throw Error('Livelli geografici incompleti · ' + applied + ' / ' + expected);
  livelli.clear();
  const buckets = raggruppa(root, raw),
    blocks = sagoma(root, buckets);
  const stats = {
    applied,
    batches: buckets.length,
    source: raw.length,
    leaves: 0,
    total: 0,
    zones: 0,
    draws: 0,
    excluded: 0,
    hidden: 0,
    outside: 0,
    distance: 0,
    triangles: 0,
    levels: [0, 0, 0, 0, 0, 0],
    isolati: 0,
    hlod: 0,
    ms: 0,
  };
  const identity = new T.Matrix4();
  for (const b of buckets) {
    const { o, soil, detail } = b;
    const mat = o.material.name;
    const primary = mat === 'Villa' || mat === 'Monumenti';
    b.max = soil
      ? Infinity
      : primary
        ? 460
        : o.name.startsWith('Strade5')
          ? 136
          : detail
            ? 172
            : /auto$/.test(mat)
              ? 232
              : mat === 'Arredo'
                ? 220
                : mat === 'Vernice'
                  ? 155
                  : Infinity;
    b.shadow = o.castShadow ? (detail ? 16 : 29) : 0;
    const partition = new Map();
    for (const k of b.items) {
      stats.total += k.ids.length / 3;
      const c = k.sphere.center;
      const key = Math.floor(c.x / 110) * 1024 + Math.floor(c.z / 110);
      let h = partition.get(key);
      if (!h) {
        h = { box: new T.Box3(), list: [], active: true };
        partition.set(key, h);
      }
      h.box.union(k.box);
      h.list.push(k);
      k.salt = ((Math.floor(c.x * 79) ^ Math.floor(c.z * 37)) & 31) / 31;
    }
    b.sectors = Array.from(partition.values());
    for (const s of b.sectors) s.sphere = s.box.getBoundingSphere(new T.Sphere());
    // La griglia tiene una corona di oggetti anche dietro la camera per
    // proiettare le ombre. Fai un ultimo test con il frustum specifico del
    // colore o della cascata, sulle sole celle con indici in questo lotto.
    b.attive = [];
    if (o.matrixWorld.equals(identity)) {
      o.frustumCulled = true;
      o.intersectsFrustum = (frustum) => {
        for (let i = 0; i < b.attive.length; i++) if (frustum.intersectsBox(b.attive[i])) return true;
        return false;
      };
    }
    b.dirty = true;
    b.retire = b.detail && b.g.index.count > 3000;
    b.lastUsed = -Infinity;
    if (b.retire) b.g.index.setUsage(T.StreamDrawUsage);
    stats.leaves += b.items.length;
    stats.zones += b.sectors.length;
  }
  function cull(camera, q, range = 1, density = 0, force = false) {
    if (!eye.aggiorna(camera, q, range, density, force)) return false;
    const start = performance.now();
    const hide = eye.ortho ? null : visibility?.(eye.origin);
    const origin = eye.origin;
    stats.excluded = stats.hidden = stats.outside = stats.distance = stats.triangles = stats.draws = 0;
    stats.hlod = stats.isolati = 0;
    stats.levels.fill(0);
    stats.pagine = 0;
    blocks?.aggiorna(eye, hide, stats);
    stats.levels[5] = stats.isolati;
    let changed = false;
    for (const b of buckets) {
      const { g, sectors, o, shadow, max, soil } = b;
      let update = b.dirty;
      b.dirty = false;
      for (const zone of sectors) {
        const { center: c, radius: r } = zone.sphere;
        const dz = c.distanceTo(origin);
        const active =
          eye.vista(c, r, dz, shadow) &&
          (soil || eye.ortho || dz - r <= Math.max(eye.reach, 258 * eye.factor)) &&
          (eye.ortho || eye.profondita(c) - r < eye.horizon);
        if (active !== zone.active) {
          zone.active = active;
          update = true;
        }
        if (!active) {
          stats.outside += zone.list.length;
          continue;
        }
        for (const k of zone.list) {
          const { center, radius } = k.sphere;
          const d = center.distanceTo(origin),
            m = eye.metri(d, radius);
          let level = -1;
          k.hidden = false;
          if (
            k.block?.far ||
            m > max * (k.level < 0 ? 0.96 : 1.05) ||
            (!soil && !k.block && d - radius > eye.reach && !eye.ortho)
          ) {
            stats.distance++;
          } else if (
            !eye.vista(center, radius, d, shadow) ||
            (!eye.ortho && eye.profondita(center) - radius > eye.horizon)
          ) {
            stats.outside++;
          } else if (hide && !soil && d - radius > Math.max(shadow, 16) && hide(k.sphere)) {
            k.hidden = true;
            stats.hidden++;
          } else {
            level = stadio(m * (0.965 + 0.07 * k.salt), k.level);
            stats.levels[level]++;
          }
          k.level = level;
          const draw = level < 0 ? -1 : Math.min(level, k.levels.length - 1);
          if (k.draw !== draw) {
            k.draw = draw;
            update = true;
          }
        }
      }
      if (update) {
        b.attive.length = 0;
        let n = 0;
        for (const zone of sectors)
          if (zone.active)
            for (const k of zone.list)
              if (k.draw !== -1) {
                const ids = k.levels[k.draw];
                if (ids.length) b.attive.push(k.box);
                g.index.array.set(ids, n);
                n += ids.length;
              }
        o.visible = n > 0;
        g.setDrawRange(0, n);
        g.index.clearUpdateRanges();
        if (n) {
          g.index.addUpdateRange(0, n);
          g.index.needsUpdate = true;
        }
        if (shadow) changed = true;
      }
      if (b.retire) {
        if (o.visible) b.lastUsed = start;
        else if (
          Number.isFinite(b.lastUsed) &&
          start - b.lastUsed > 13500 &&
          g.boundingSphere.distanceToPoint(origin) > max * eye.factor + 36
        ) {
          // Three ricrea i buffer dagli array in RAM se si torna nella zona.
          g.dispose();
          b.lastUsed = -Infinity;
        }
        if (Number.isFinite(b.lastUsed)) stats.pagine++;
      }
      if (o.visible) {
        stats.triangles += g.drawRange.count / 3;
        stats.draws++;
      }
    }
    if (stats.isolati) stats.draws++;
    stats.triangles += stats.hlod;
    stats.excluded = stats.hidden + stats.outside + stats.distance;
    stats.ms = performance.now() - start;
    return changed;
  }
  return { buckets, collidable, stats, eye, cull, blocks };
}
