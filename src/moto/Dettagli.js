import * as T from 'three';
import { smooth, windowed, saturate, wrap } from './Archivio.js';
import { V } from './Appoggi.js';
const { sin, cos, PI, max, min, abs } = Math,
  { lerp, clamp } = T.MathUtils;
const o = new T.Object3D(),
  p = V(),
  q = V(),
  v = V(),
  up = V(0, 1);
function shape(parent, geometry, tint, shine = 0.75, metal = 0.01) {
  const mesh = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ color: tint, roughness: shine, metalness: metal }),
  );
  parent.add(mesh);
  return mesh;
}
function bits(parent, name, count, color, smoke) {
  const object = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, smoke ? 1 : 0),
    smoke
      ? new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.091, depthWrite: false })
      : new T.MeshStandardMaterial({ color, roughness: 0.72 }),
    count,
  );
  object.frustumCulled = false;
  object.name = name;
  parent.add(object);
  return object;
}
export class Dettagli {
  constructor(kit, k) {
    const parent = kit.root;
    const group = (this.root = new T.Group());
    group.name = 'Accessori · ' + k;
    parent.add(group);
    this.extra = [];
    this.k = k;
    if (k === 'pizza') {
      this.cheese = Array.from({ length: 4 }, () =>
        shape(group, new T.CylinderGeometry(0.78, 1.46, 1, 6), 0xffecad),
      );
      this.slice = shape(group, new T.SphereGeometry(1, 11, 7), 0xc93f25, 0.4);
      this.slice.scale.set(13, 4, 12);
      // Il taglio segue la stessa coordinata del bordo, anche se il disco ruota sotto le mani.
      const m = kit.cell.material,
        old = m.onBeforeCompile,
        uniform = (this.bite = { value: 0 });
      m.onBeforeCompile = (shader) => {
        old(shader);
        shader.fragmentShader =
          'uniform float morso;\n' +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            `#include <color_fragment>
           if (morso>.01 && length(opP.xz-vec2(-23.,95.))<(29.+3.2*sin(opP.x*.43))*morso) discard;`,
          );
        shader.uniforms.morso = uniform;
      };
      m.customProgramCacheKey = () => 'crosta-morso-1';
      m.side = T.DoubleSide;
      m.needsUpdate = true;
    }
    if (
      [
        'pizza',
        'pane',
        'cantucci',
        'schiaccio',
        'pecorino',
        'parmigiano',
        'filone',
        'grissini',
        'uvetta',
        'fagioli',
        'lampredotto',
      ].includes(k)
    ) {
      this.crumb = bits(
        group,
        'Briciole',
        16,
        k === 'fagioli' ? 0x98412c : k === 'uvetta' ? 0x633148 : k === 'parmigiano' ? 0xffdc8e : 0xe6af63,
      );
    }
    if (['filone', 'gorgonzola', 'caffe', 'zuppa', 'lampredotto', 'mortadella', 'lambrusco'].includes(k)) {
      this.mist = bits(
        group,
        k === 'filone' ? 'Farina' : 'Vapore',
        27,
        k === 'gorgonzola' ? 0xb576eb : k === 'lambrusco' ? 0x8c1f37 : 0xfff6da,
        true,
      );
    }
    if (k === 'caffe') {
      this.pod = shape(group, new T.CylinderGeometry(24, 17, 33, 14), 0xa72b1e, 0.28, 0.44);
      const lid = shape(this.pod, new T.CylinderGeometry(27, 27, 3, 14), 0xe0c9a3, 0.37, 0.55);
      lid.position.y = 17;
      shape(lid, new T.TorusGeometry(15, 1.82, 6, 15), 0x9c6a35).rotation.x = PI / 2;
    }
    if (k === 'cantucci') {
      this.cookie = shape(group, new T.CapsuleGeometry(9, 35, 3, 8), 0xca7e2a);
      for (let i = 0; i < 7; i++) {
        const a = i * 5.21;
        shape(this.cookie, new T.IcosahedronGeometry(3, 0), i % 2 ? 0xffdfa8 : 0x8e4f25).position.set(
          8 * cos(a),
          sin(i * 3.44) * 17,
          8 * sin(a),
        );
      }
    }
    if (k === 'lambrusco') {
      this.liquid = shape(group, new T.CylinderGeometry(25, 24, 7, 20), 0x78132a, 0.094, 0.071);
      this.liquid.position.set(0, 16, -77);
    }
    if (k === 'uvetta') {
      // La piega del cartoncino si apre prima dell'inclinazione del pacchetto.
      this.flaps = [];
      for (let sign of [-1, 1]) {
        let joint = new T.Group();
        kit.pack.add(joint);
        joint.position.set(28 * sign, 77, 0);
        shape(joint, new T.BoxGeometry(28, 4, 53), 0xbc7930).position.x = -14 * sign;
        this.flaps.push(joint);
      }
    }
    this.time = 0;
  }
  clear() {
    for (const child of this.root.children) child.visible = false;
    if (this.bite) this.bite.value = 0;
  }
  crumbs(start, t, amount = 1, life = 1) {
    const mesh = this.crumb;
    if (!mesh || t <= 0 || t > 1) return;
    mesh.visible = true;
    mesh.count = 0;
    for (let i = 0; i < 16; i++) {
      const f = (t - ((i * 0.116) % 1) * 0.24) / 0.76;
      if (f < 0 || f > 1) continue;
      const d = sin(PI * f) * amount;
      o.position.set(
        start[0] + sin(16.37 * i) * (4 + 68 * f) * amount,
        start[1] + (7 + cos(i * 4) * 47) * f - 183 * f * f * life,
        start[2] + 41 * f * cos(24 * i),
      );
      o.rotation.set(i + f * 12, i * 2 + f * 9, 11 * f);
      const size = d * (this.k === 'fagioli' ? 6.3 : 2.1 + 0.64 * sin(i * 13));
      o.scale.set(size * 1.39, size, size * 0.779);
      o.updateMatrix();
      mesh.setMatrixAt(mesh.count++, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  steam(start, t, amount = 1, side = 1) {
    const m = this.mist;
    if (!m || amount < 0.024) return;
    const flour = this.k === 'filone',
      paint = this.k === 'gorgonzola',
      wine = this.k === 'lambrusco';
    m.visible = true;
    for (let i = 0; i < m.count; i++) {
      const u = wrap(i * 0.1762 + t),
        h = sin(u * PI),
        x = sin(i * 84.1),
        z = cos(i * 54.3);
      o.position.set(
        start[0] + x * (9 + u * 19) + side * (flour ? 74 * u : 13 * sin(u * 6 + i)),
        start[1] + (paint ? 6 : flour ? 37 : 103) * u + z * 11 * u - (wine ? 157 * u * u : 0),
        start[2] + z * (7 + 23 * u) - (paint ? 127 * u : 0),
      );
      o.rotation.set(i, u * 1.4, i * 32);
      const size = h * amount * ((flour ? 6 : 4.1) + u * 14);
      o.scale.set(size, size * 1.36, size * 0.84);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  filante(cell, tip, t) {
    if (t < 0.012) return;
    this.slice.visible = true;
    this.slice.position.fromArray(tip);
    this.slice.rotation.z = t * 0.5;
    for (let i = 0; i < 4; i++) {
      const mesh = this.cheese[i],
        amount = 1 - smooth((t - 0.75 - 0.044 * i) / 0.106);
      mesh.visible = amount > 0.008;
      p.copy(cell.position).add(v.set(-35 + 4.18 * i, 13, -2.144 * i));
      q.copy(this.slice.position);
      q.x += 3.1 * (i - 2);
      q.lerp(p, 1 - amount);
      mesh.position.lerpVectors(p, q, 0.5);
      v.subVectors(q, p);
      mesh.scale.set(1.2 - 0.71 * t, v.length(), 1.2 - 0.71 * t);
      mesh.quaternion.setFromUnitVectors(up, v.normalize());
    }
  }
}
