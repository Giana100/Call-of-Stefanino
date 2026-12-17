import * as T from 'three';
// Piccoli oggetti costruiti una volta sola. Colori in spazio lineare nelle mesh condivise.
export const V = (...xyz) => new T.Vector3(...xyz);
export const UP = V(0, 1, 0);
const color = new T.Color(),
  matrix = new T.Matrix4(),
  rot = new T.Quaternion(),
  euler = new T.Euler(),
  pos = V(),
  scale = V(),
  p = V(),
  q = V();
const sources = new Map();
function shape(id, create) {
  if (!sources.has(id)) {
    const g = create();
    sources.set(id, g.index ? g.toNonIndexed() : g);
  }
  return sources.get(id);
}
const cube = shape('box', () => new T.BoxGeometry(1, 1, 1));
const sphere = (n) => shape('s' + n, () => new T.SphereGeometry(0.5, n, Math.ceil(n * 0.65)));
const cylinder = (n, r = 1) => shape('c' + n + '-' + r, () => new T.CylinderGeometry(r, 1, 1, n));
export const matte = new T.MeshLambertMaterial({ vertexColors: true });
export const lit = new T.MeshBasicMaterial({ vertexColors: true });
const emissiveTint = new T.MeshBasicMaterial();
export const steel = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.33 });
// Il server costruisce le stesse interazioni senza materializzare i vertici.
let soloVolumi = false;
export function soloFisica() {
  return soloVolumi;
}
export function fisica(fn) {
  const previous = soloVolumi;
  soloVolumi = true;
  try {
    return fn();
  } finally {
    soloVolumi = previous;
  }
}
export class Model {
  constructor() {
    this.v = [];
    this.n = [];
    this.c = [];
  }
  add(g, xyz, s, tint, rotation) {
    if (soloVolumi) return this;
    if (rotation?.isQuaternion) rot.copy(rotation);
    else if (rotation) rot.setFromEuler(euler.set(...rotation, 'YXZ'));
    else rot.identity();
    scale.set(...s);
    matrix.compose(pos.set(...xyz), rot, scale);
    color.set(tint);
    const a = g.attributes;
    for (let i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i).applyMatrix4(matrix);
      q.fromBufferAttribute(a.normal, i).divide(scale).applyQuaternion(rot).normalize();
      this.v.push(p.x, p.y, p.z);
      this.n.push(q.x, q.y, q.z);
      this.c.push(color.r, color.g, color.b);
    }
    return this;
  }
  box(xyz, s, tint, r) {
    return this.add(cube, xyz, s, tint, r);
  }
  oval(xyz, s, tint, r, n = 8) {
    return this.add(sphere(n), xyz, s, tint, r);
  }
  drum(xyz, r, h, tint, rotation, n = 10, rt = r) {
    return this.add(cylinder(n, rt / r), xyz, [r, h, r], tint, rotation);
  }
  pipe(a, b, r, tint, n = 7, rt = r) {
    const u = V(...a),
      v = V(...b).sub(u),
      d = v.length();
    if (d < 1e-6) return this;
    u.addScaledVector(v, 0.5);
    return this.drum(
      u.toArray(),
      r,
      d,
      tint,
      new T.Quaternion().setFromUnitVectors(UP, v.normalize()),
      n,
      rt,
    );
  }
  beam(a, b, w, d, tint) {
    const u = V(...a),
      v = V(...b).sub(u),
      h = v.length();
    if (h < 1e-6) return this;
    return this.box(
      u.addScaledVector(v, 0.5).toArray(),
      [w, h, d],
      tint,
      new T.Quaternion().setFromUnitVectors(UP, v.normalize()),
    );
  }
  tri(a, b, c, tint) {
    if (soloVolumi) return this;
    const norm = V(...b)
      .sub(V(...a))
      .cross(V(...c).sub(V(...a)))
      .normalize();
    this.v.push(...a, ...b, ...c);
    color.set(tint);
    for (let i = 0; i < 3; i++) {
      this.n.push(norm.x, norm.y, norm.z);
      this.c.push(color.r, color.g, color.b);
    }
    return this;
  }
  quad(a, b, c, d, tint) {
    return this.tri(a, b, c, tint).tri(a, c, d, tint);
  }
  geo() {
    const g = new T.BufferGeometry();
    for (const [id, arr] of [
      ['position', this.v],
      ['normal', this.n],
      ['color', this.c],
    ])
      g.setAttribute(id, new T.Float32BufferAttribute(arr, 3));
    g.computeBoundingSphere();
    return g;
  }
  mesh(parent, mat = matte, shadow = false) {
    const mesh = new T.Mesh(this.geo(), mat);
    mesh.receiveShadow = true;
    mesh.castShadow = shadow;
    parent?.add(mesh);
    return mesh;
  }
}
const spin = new T.Quaternion();
export class Batch {
  constructor(parent, geo, count, material = matte, tint = false) {
    const geometry = geo instanceof Model ? geo.geo() : geo;
    // Per le primitive senza colori per vertice basta la tinta per istanza.
    if (material === lit && !geometry.attributes.color) material = emissiveTint;
    const mesh = (this.mesh = new T.InstancedMesh(geometry, material, count));
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.max = count;
    this.n = 0;
    if (tint) {
      mesh.setColorAt(0, color.set(0xffffff));
      mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    }
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.receiveShadow = !!(material.isMeshLambertMaterial || material.isMeshStandardMaterial);
    parent?.add(mesh);
  }
  at(x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0, tint) {
    if (this.n >= this.max) return;
    spin.setFromEuler(euler.set(rx, ry, rz, 'YXZ'));
    this.place(matrix.compose(pos.set(x, y, z), spin, scale.set(sx, sy, sz)), tint);
  }
  place(m, tint) {
    if (this.n >= this.max) return;
    this.mesh.setMatrixAt(this.n, m);
    if (tint != null) this.mesh.setColorAt(this.n, color.set(tint));
    this.n++;
  }
  flush() {
    const m = this.mesh;
    m.count = this.n;
    m.visible = !!this.n;
    if (m.visible)
      for (const a of [m.instanceMatrix, m.instanceColor]) {
        if (!a) continue;
        a.clearUpdateRanges();
        a.addUpdateRange(0, this.n * a.itemSize);
        a.needsUpdate = true;
      }
    this.n = 0;
  }
}
export function group(parent, name) {
  const g = new T.Group();
  g.name = name;
  parent.add(g);
  return g;
}
export const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
export function place(parent, mesh, x, y, z, ry = 0) {
  parent.add(mesh);
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  return mesh;
}
