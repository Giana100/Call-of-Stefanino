import * as T from 'three';
// Raggruppa le superfici per cella e per materiale una sola volta, senza duplicare vertici.
// I raggi utilizzano i triangoli originali anche quando il livello grafico cambia.
export function cells(root, visibility) {
  const buckets = [],
    collidable = [],
    a = new T.Vector3(),
    b = a.clone(),
    c = a.clone(),
    point = a.clone();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.name.startsWith('Orizzonte') || o.name.startsWith('Verde'))
      return;
    const g = o.geometry,
      idx = g.index,
      p = g.attributes.position,
      m = o.material.name;
    if (!idx) return;
    const detail = /^(Finiture|Strade5)/.test(o.name),
      soil = o.name.startsWith('Suolo');
    const canHit = !detail && !['Vernice', 'Pitture', 'Ombre auto', 'Erbe'].includes(m);
    if (!canHit && detail) return;
    const groups = new Map(),
      cell = soil ? 40 : 22;
    for (let i = 0; i < idx.count; i += 3) {
      const aa = idx.array[i],
        bb = idx.array[i + 1],
        cc = idx.array[i + 2];
      a.fromBufferAttribute(p, aa);
      b.fromBufferAttribute(p, bb);
      c.fromBufferAttribute(p, cc);
      const key =
        Math.floor((a.x + b.x + c.x) / (3 * cell)) * 500 + Math.floor((a.z + b.z + c.z) / (3 * cell));
      let group = groups.get(key);
      if (!group) {
        group = { box: new T.Box3(), p, m, ids: [], on: false };
        groups.set(key, group);
      }
      group.box.expandByPoint(a).expandByPoint(b).expandByPoint(c);
      group.ids.push(aa, bb, cc);
    }
    const items = Array.from(groups.values());
    for (const k of items) {
      k.ids = new idx.array.constructor(k.ids);
      k.sphere = k.box.getBoundingSphere(new T.Sphere());
      if (canHit) collidable.push(k);
    }
    if (!soil) {
      g.computeBoundingSphere();
      idx.setUsage(T.DynamicDrawUsage);
      buckets.push({ g, items, o });
    }
  });
  const last = new T.Vector3(1e5, 1e5, 1e5),
    forward = new T.Vector3(),
    now = forward.clone();
  let prev = -1,
    zoom,
    scale;
  function cull(camera, q, range = 1) {
    camera.getWorldDirection(now);
    const ortho = camera.isOrthographicCamera;
    const zoomKey = ortho ? camera.right / camera.zoom : camera.fov * camera.aspect * range;
    if (
      zoomKey === zoom &&
      scale === ortho &&
      q === prev &&
      last.distanceToSquared(camera.position) < (ortho ? 0.000001 : 36) &&
      forward.dot(now) > 0.981
    )
      return false;
    zoom = zoomKey;
    scale = ortho;
    const frustum = ortho
      ? new T.Frustum().setFromProjectionMatrix(
          new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        )
      : null;
    prev = q;
    last.copy(camera.position);
    forward.copy(now);
    const hide = !ortho && visibility?.(camera.position);
    const max = [145, 230, 370][q] * range,
      fov = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.hypot(camera.aspect, 1));
    const cos = Math.cos(Math.min(1.52, fov + 0.37));
    let changed = false;
    for (const { g, items, o } of buckets) {
      let update = false;
      for (const item of items) {
        const { center, radius } = item.sphere;
        a.subVectors(center, last);
        const d = a.length();
        const on = ortho
          ? frustum.intersectsBox(item.box)
          : d - radius < max &&
            (d < radius + 66 || a.dot(forward) + radius + 26 > cos * d) &&
            (!hide || d < 80 || !hide(item.sphere));
        if (item.on !== on) {
          item.on = on;
          update = true;
        }
      }
      if (!update && g.drawRange.count !== Infinity) continue;
      let n = 0;
      for (const item of items)
        if (item.on) {
          g.index.array.set(item.ids, n);
          n += item.ids.length;
        }
      o.visible = n > 0;
      g.setDrawRange(0, n);
      g.index.clearUpdateRanges();
      if (n) g.index.addUpdateRange(0, n);
      g.index.needsUpdate = true;
      changed = true;
    }
    return changed;
  }
  function hit(ray, range = 190) {
    let closest = range * range,
      out = null;
    for (const k of collidable) {
      if (k.box.distanceToPoint(ray.origin) ** 2 > closest || !ray.intersectsBox(k.box)) continue;
      const { p, ids, m } = k;
      for (let i = 0; i < ids.length; i += 3) {
        a.fromBufferAttribute(p, ids[i]);
        b.fromBufferAttribute(p, ids[i + 1]);
        c.fromBufferAttribute(p, ids[i + 2]);
        if (!ray.intersectTriangle(a, b, c, false, point)) continue;
        const d = ray.origin.distanceToSquared(point);
        if (d >= closest || d < 0.00001) continue;
        closest = d;
        const normal = T.Triangle.getNormal(a, b, c, new T.Vector3());
        if (normal.dot(ray.direction) > 0) normal.negate();
        out = { distance: Math.sqrt(d), point: point.clone(), normal, material: m };
      }
    }
    return out;
  }
  return { cull, hit };
}
