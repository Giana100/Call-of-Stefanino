import * as T from 'three';
import { griglia } from './render/griglia.js';

export function cells(root, visibility, livelli) {
  const { collidable, ...visuale } = griglia(root, visibility, livelli);
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone(),
    point = a.clone();
  // BVH sui gruppi di triangoli statici. Rimane valido quando cambiano i LOD
  // e riduce soprattutto il costo dei raggi corti vicino a mani, porte e arredi.
  function split(list) {
    const box = new T.Box3();
    for (const k of list) box.union(k.box);
    if (list.length <= 7) return { box, list };
    const sizes = box.getSize(new T.Vector3());
    const axis = sizes.x > sizes.z ? 'x' : 'z';
    list.sort((a, b) => a.sphere.center[axis] - b.sphere.center[axis]);
    const mid = list.length >> 1;
    return { box, axis, left: split(list.slice(0, mid)), right: split(list.slice(mid)) };
  }
  const tree = split(collidable),
    stack = [];
  function hit(ray, range = 190) {
    let closest = range * range,
      out = null;
    let index = Infinity;
    stack.push(tree);
    while (stack.length) {
      const node = stack.pop();
      if (node.box.distanceToPoint(ray.origin) ** 2 > closest || !ray.intersectsBox(node.box)) continue;
      if (!node.list) {
        if (ray.direction[node.axis] >= 0) stack.push(node.right, node.left);
        else stack.push(node.left, node.right);
        continue;
      }
      for (const k of node.list) {
        if (k.box.distanceToPoint(ray.origin) ** 2 > closest || !ray.intersectsBox(k.box)) continue;
        const { p, ids, m } = k;
        for (let i = 0; i < ids.length; i += 3) {
          a.fromBufferAttribute(p, ids[i]);
          b.fromBufferAttribute(p, ids[i + 1]);
          c.fromBufferAttribute(p, ids[i + 2]);
          if (!ray.intersectTriangle(a, b, c, false, point)) continue;
          const d = ray.origin.distanceToSquared(point);
          if (d > closest || d < 0.00001 || (d === closest && (!out || k.order >= index))) continue;
          index = k.order;
          closest = d;
          const normal = T.Triangle.getNormal(a, b, c, new T.Vector3());
          if (normal.dot(ray.direction) > 0) normal.negate();
          out = { distance: Math.sqrt(d), point: point.clone(), normal, material: m };
        }
      }
    }
    return out;
  }
  // La vista F10 può interrogare lo stesso albero dei colpi senza ricostruirlo.
  function vicine(pos, r) {
    const found = [],
      nodi = [tree];
    while (nodi.length) {
      const node = nodi.pop();
      if (node.box.distanceToPoint(pos) > r) continue;
      if (!node.list) nodi.push(node.left, node.right);
      else for (const k of node.list) if (k.box.distanceToPoint(pos) <= r) found.push(k);
    }
    return found;
  }
  return { ...visuale, hit, vicine };
}
