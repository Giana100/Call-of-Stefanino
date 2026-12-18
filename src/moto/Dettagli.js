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
// Colori dei frammenti sul rig. Ogni famiglia usa un'unica istanza
// disegnata solo mentre le particelle sono presenti nell'inquadratura.
const residui = {
  pistacchio: 0x96ac45,
  spicchi: 0xff9a23,
  cannolo: 0xffecc6,
  doppi: 0xf9e7c4,
  pastina: 0xffc451,
  spuma: 0xf7cc60,
  popcorn: 0xffecad,
  rigatoni: 0xffc24a,
  tortello: 0xe99537,
  mulino: 0xf8f1bb,
  pepe: 0x452d1c,
  lasagna: 0xcc4315,
  reggiano: 0xffde79,
  olio: 0xb59d1a,
  vinsanto: 0xc18134,
  occhio: 0xcc392b,
  magnum: 0xdea062,
  balsamico: 0x4b2625,
  guidato: 0xe39142,
  panettone: 0xc87825,
  cacciucco: 0xcd4623,
  nduja: 0xff5921,
  gelato: 0xef909e,
  prosecco: 0xeee78c,
  miele: 0xf4a019,
  mozzarella: 0xfff4df,
  uovo: 0xd8bb60,
  farina: 0xfffaef,
  burrata: 0xfff5dc,
  gazzosa: 0xadedff,
  anguria: 0xf95443,
  mattarello: 0xffefcb,
  padella: 0xe7bd35,
  cinque: 0xffbc88,
  cucchiaio: 0xffd5af,
  forno: 0xffaf5b,
  sagra: 0xd79244,
  cinta: 0x81ffed,
  viola: 0xb43585,
  fionda: 0xb55f3f,
  chianti: 0x9d2549,
  brodo: 0xdab336,
  yogurt: 0xfffbec,
  tornio: 0xccb58d,
  quattordici: 0xd88637,
  proloco: 0xeeb868,
};
const gocce = [
  'spicchi',
  'spuma',
  'olio',
  'vinsanto',
  'balsamico',
  'prosecco',
  'miele',
  'gazzosa',
  'anguria',
  'viola',
  'chianti',
  'brodo',
  'gelato',
  'cacciucco',
  'yogurt',
  'uovo',
];
const fumi = {
  mulino: 0xfcf0c9,
  pepe: 0x604227,
  lasagna: 0xffddb4,
  panettone: 0xffe39b,
  cacciucco: 0xfbefd2,
  nduja: 0xff6d30,
  gelato: 0xbbecff,
  prosecco: 0xffdf8d,
  uovo: 0xabbb53,
  farina: 0xfff9db,
  forno: 0xe4d5c8,
  sagra: 0xe6d1ad,
  viola: 0x9e2874,
  brodo: 0xffdfa4,
  mattarello: 0xfffcdf,
};
export class Dettagli {
  constructor(kit, k) {
    const parent = kit.root;
    const group = (this.root = new T.Group());
    group.name = 'Accessori · ' + k;
    parent.add(group);
    this.extra = [];
    this.k = k;
    this.versato = gocce.includes(k);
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
      residui[k] ||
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
        'undici',
        'quattordici',
        'yogurt',
        'tornio',
        'proloco',
        'chianti',
        'brodo',
        'balestra',
        'viola',
      ].includes(k)
    ) {
      this.crumb = bits(
        group,
        'Briciole',
        16,
        residui[k] ||
          (k === 'fagioli'
            ? 0x98412c
            : k === 'uvetta'
              ? 0x633148
              : k === 'parmigiano'
                ? 0xffdc8e
                : 0xe6af63),
      );
    }
    if (
      fumi[k] ||
      [
        'quattordici',
        'yogurt',
        'comune',
        'meganavi',
        'proloco',
        'teseo',
        'retro',
        'tornio',
        'chianti',
        'brodo',
        'viola',
        'filone',
        'gorgonzola',
        'caffe',
        'zuppa',
        'lampredotto',
        'mortadella',
        'lambrusco',
      ].includes(k)
    ) {
      this.mist = bits(
        group,
        k === 'filone' ? 'Farina' : 'Vapore',
        27,
        fumi[k] || (k === 'gorgonzola' ? 0xb576eb : k === 'lambrusco' ? 0x8c1f37 : 0xfff6da),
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
      // I due semidischi del dosatore ruotano sul bordo prima del travaso.
      this.flaps = [];
      for (let sign of [-1, 1]) {
        let joint = new T.Group();
        kit.pack.add(joint);
        joint.position.set(42 * sign, 44, 0);
        const disco = shape(
          joint,
          new T.CylinderGeometry(42, 42, 4, 16, 1, false, sign < 0 ? 0 : Math.PI, Math.PI),
          0xffbe34,
        );
        disco.position.x = -42 * sign;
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
      if (this.versato) {
        o.rotation.set(0.22 * sin(i), 0, 0.28 * sin(i * 5));
        o.scale.set(size * 0.81, size * (1.1 + f * 2.1), size * 0.71);
      } else o.scale.set(size * 1.39, size, size * 0.779);
      o.updateMatrix();
      mesh.setMatrixAt(mesh.count++, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  steam(start, t, amount = 1, side = 1) {
    const m = this.mist;
    if (!m || amount < 0.024) return;
    const flour =
        this.k === 'filone' || this.k === 'farina' || this.k === 'mulino' || this.k === 'mattarello',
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
