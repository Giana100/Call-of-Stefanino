import * as T from 'three';

// Le chiusure dei passaggi influenzano solo la visibilità. La geometria dei
// raggi non viene mai rimossa e un portello aperto si può guardare da sotto.
export function portali(model, sky) {
  const list = [],
    restore = [],
    view = new T.Frustum(),
    clip = new T.Matrix4(),
    sphere = new T.Sphere(new T.Vector3(), 1.22);
  const state = {
    hole: null,
    top: 0,
    closed: false,
    areas: 0,
    registra(...nodes) {
      for (const o of nodes) if (o && !list.includes(o)) list.push(o);
    },
    inizio(camera, s) {
      const was = state.closed;
      state.closed = !!s.indoor;
      if (s.layer < 0 && !s.climbing && !camera.isOrthographicCamera) {
        const p = state.hole;
        state.closed = true;
        if (p?.z > 0) {
          camera.updateMatrixWorld(true);
          sphere.center.set(p.x, state.top, p.y);
          view.setFromProjectionMatrix(
            clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
          );
          state.closed = !view.intersectsSphere(sphere);
        }
      }
      if (state.closed)
        for (const o of list)
          if (o.visible) {
            restore.push(o);
            o.visible = false;
          }
      return was !== state.closed;
    },
    fine() {
      for (const o of restore) o.visible = true;
      restore.length = 0;
    },
  };
  state.registra(model, sky);
  return state;
}

// I condotti sterzano solo nelle camere. Mantieni il tratto in uso, i due
// raccordi e le camere da cui sono visibili. Le diramazioni dietro il muro
// restano nella geometria dei raggi. La foschia assorbe ciò che supera 57 m.
export function reteVisiva(root, parts, entries) {
  const draw = [],
    collision = [];
  for (const [i, [source, material]] of parts.entries()) {
    const original = source.geo();
    if (i < 2) collision.push(new T.Mesh(original, material));
    const geometry = new T.BufferGeometry();
    for (const name of Object.keys(original.attributes))
      geometry.setAttribute(name, original.getAttribute(name));
    geometry.boundingSphere = original.boundingSphere;
    const n = original.attributes.position.count;
    const index = new T.BufferAttribute(n < 65535 ? new Uint16Array(n) : new Uint32Array(n), 1);
    index.setUsage(T.DynamicDrawUsage);
    geometry.setIndex(index);
    const o = new T.Mesh(geometry, material);
    o.receiveShadow = true;
    o.castShadow = i < 2;
    o.name = 'Gallerie · ' + i;
    root.add(o);
    draw.push(o);
  }
  let old = null;
  function seleziona(region) {
    if (!region || region === old) return;
    old = region;
    const near = new Set();
    function add(r) {
      near.add(r);
      for (const seg of r.arcs) {
        near.add(seg);
        near.add(seg.a);
        near.add(seg.b);
      }
    }
    if (region.room) add(region);
    else {
      add(region.a);
      add(region.b);
    }
    for (let i = 0; i < draw.length; i++) {
      const g = draw[i].geometry;
      let used = 0,
        start = 0;
      for (const [id, end] of entries) {
        if (near.has(id)) for (let j = start; j < end[i]; j++) g.index.array[used++] = j;
        start = end[i];
      }
      g.setDrawRange(0, used);
      g.index.clearUpdateRanges();
      if (used) {
        g.index.addUpdateRange(0, used);
        g.index.needsUpdate = true;
      }
      draw[i].visible = used > 0;
    }
    return near.size;
  }
  return { collision, seleziona };
}
