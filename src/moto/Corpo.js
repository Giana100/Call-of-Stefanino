import * as T from 'three';
import { ritratto } from '../render/ritratto.js';
import { V } from './Appoggi.js';
import { scalaOttica, stadio } from '../render/ottica.js';
const fasce = [10, 25, 50, 100];
import { costume, guardaroba, rig, riposo } from './Costume.js';
import { Volto } from './Volto.js';
import { avatarDefaults } from '../avatar.js';
const { sin, cos, abs, min, max } = Math,
  { clamp } = T.MathUtils;
const xx = V(1),
  yy = V(0, 1),
  zz = V(0, 0, 1),
  x = V(),
  y = V(),
  z = V(),
  v = V(),
  w = V(),
  axis = V(),
  pivot = V();
const inv = new T.Quaternion(),
  q = new T.Quaternion(),
  mat = new T.Matrix4();
function upright(out, right, spine) {
  y.copy(spine).normalize();
  z.crossVectors(right, y);
  if (z.lengthSq() < 0.0001) return;
  z.normalize();
  x.crossVectors(y, z).normalize();
  out.setFromRotationMatrix(mat.makeBasis(x, y, z));
}
function facing(out, a, b, up = yy) {
  z.subVectors(b, a);
  if (z.lengthSq() < 1e-8) return;
  z.normalize();
  x.crossVectors(up, z);
  if (x.lengthSq() < 0.00001) return;
  x.normalize();
  y.crossVectors(z, x);
  out.setFromRotationMatrix(mat.makeBasis(x, y, z));
}
function down(out, a, b, rest) {
  // Se l'asse è quasi verticale la rotazione minima conserva l'orientamento del palmo.
  v.subVectors(a, b).normalize();
  w.copy(yy).applyQuaternion(rest);
  if (v.dot(w) < -0.95) {
    axis.copy(xx).applyQuaternion(rest);
    upright(out, axis, v);
  } else out.setFromUnitVectors(w, v).multiply(rest);
}
function material(fp, banco) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.827, metalness: 0.022 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.primaPersona = fp;
    shader.uniforms.luceBanco = banco;
    shader.vertexShader =
      'uniform float primaPersona; attribute float zona; varying vec3 tessuto; varying float regione;\n' +
      shader.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntessuto=position;regione=zona;')
        .replace(
          '#include <project_vertex>',
          `
       // Le spalle e il collo restano dietro il piano degli occhi nella vista soggettiva.
       if(primaPersona>.5 && zona<.5){
          float chest=smoothstep(-.37,.38,position.y);
          transformed.z-=chest*.318;
          transformed.x*=1.-.071*chest;
       }
       #include <project_vertex>`,
        );
    shader.fragmentShader =
      'uniform float primaPersona,luceBanco; varying vec3 tessuto; varying float regione;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
   if(primaPersona>.5 && (regione>.5 || length(vViewPosition)<.185))discard;
   `,
      );
    ritratto(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
       if(luceBanco>.001){
         float t13=smoothstep(-.37,.49,tessuto.y);
         vec3 lampada13=normalize(vec3(.42,.54,.69));
         float energia13=.22+.42*max(0.,dot(normal,lampada13))+.25*max(0.,normal.y);
         outgoingLight+=diffuseColor.rgb*vec3(1.,.721,.48)*energia13*t13*luceBanco;
       }
       #include <opaque_fragment>
    `,
    );
  };
  m.customProgramCacheKey = () => 'luco13.corpo';
  return m;
}

// Stesse pose per la taratura dei guanti sull'avatar a figura intera.
export function fletti(prima, seconda, j, g, amount) {
  const thumb = j === 4;
  prima.rotation.set(
    thumb ? -0.6 - 0.27 * amount : 0.031 * (j - 1),
    thumb ? g * 0.59 : 0,
    g * (thumb ? -0.32 - amount * 0.43 : -0.99 * amount),
    'YXZ',
  );
  seconda.rotation.set(thumb ? 0.32 : 0, 0, -g * (thumb ? 0.57 : 1.41) * amount);
}
export class Corpo {
  constructor(profile = {}, seed = 0) {
    this.profile = { ...avatarDefaults, ...profile };
    this.fp = { value: 0 };
    this.banco = { value: 0 };
    this.face = new Volto(seed);
    const mesh = (this.mesh = new T.SkinnedMesh(costume(this.profile), material(this.fp, this.banco)));
    mesh.name = 'Corpo · ' + this.profile.name;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    const b = (this.bones = rig.map(([name]) => Object.assign(new T.Bone(), { name })));
    this.positions = riposo.map((v) => v.clone());
    this.rotations = rig.map(() => new T.Quaternion());
    for (let i = 0; i < b.length; i++) {
      const id = rig[i][1];
      b[i].position.copy(riposo[i]);
      if (id !== -1) {
        b[i].position.sub(riposo[id]);
        b[id].add(b[i]);
      } else mesh.add(b[i]);
    }
    mesh.bind(new T.Skeleton(b));
    mesh.boundingSphere = new T.Sphere(V(0, 0.84), 1.98);
    this.point = [V(), V()];
  }
  preparaLod() {
    this.livelli ??= guardaroba(this.mesh.geometry, this.profile);
    this.lod ??= -1;
    return this;
  }
  dettaglio(metri, camera, altezza) {
    if (!this.livelli) this.preparaLod();
    const d = metri / (camera ? scalaOttica(camera, altezza) : 1);
    this.lod = stadio(d, this.lod, fasce);
    this.mesh.geometry = this.livelli[this.lod];
    return this.lod;
  }
  place(x, y, z, yaw, scale = 1) {
    const m = this.mesh;
    m.position.set(x, y, z);
    m.rotation.y = yaw;
    m.scale.setScalar(scale);
    return this;
  }
  joint(id) {
    const b = this.bones[id],
      parent = rig[id][1],
      pos = this.positions,
      r = this.rotations;
    if (parent < 0) {
      b.position.copy(pos[id]);
      b.quaternion.copy(r[id]);
      return;
    }
    inv.copy(r[parent]).invert();
    b.position.subVectors(pos[id], pos[parent]).applyQuaternion(inv);
    b.quaternion.multiplyQuaternions(inv, r[id]);
  }
  pose(p, dt, time, args = {}) {
    const a = p.v,
      pos = this.positions,
      r = this.rotations,
      b = this.bones;
    const { simple = 0, look = 0, nod = 0, tilt = 0, object = null, fingers, reach = 0 } = args;
    this.poseData = p;
    for (let i = 0; i < 18; i++) {
      pos[i].copy(a[0]);
      if (i) pos[i].add(a[i]);
    }
    axis.subVectors(a[11], a[10]);
    // L'asse che collega le anche rimane coerente anche durante la strisciata.
    w.copy(a[1]).normalize().lerp(yy, 0.47).normalize();
    upright(r[0], axis, w);
    axis.subVectors(a[5], a[4]);
    upright(r[1], axis, a[1]);
    pos[1].addScaledVector(a[1], -0.874);
    pos[3].copy(a[1]).multiplyScalar(0.984).add(a[0]);
    down(r[3], pos[2], pos[3], r[1]);
    facing(r[2], a[2], a[3], axis.copy(yy).applyQuaternion(r[1]).lerp(yy, 0.68));
    r[2]
      .multiply(q.setFromAxisAngle(yy, look))
      .multiply(q.setFromAxisAngle(xx, nod - 0.007))
      .multiply(q.setFromAxisAngle(zz, tilt));
    this.joint(0);
    this.joint(1);
    this.joint(3);
    this.joint(2);
    for (let k = 0; k < 2; k++) {
      const g = k ? 1 : -1;
      const arm = 4 + k,
        elbow = 6 + k,
        wrist = 8 + k,
        hip = 10 + k,
        knee = 12 + k,
        foot = 14 + k,
        toe = 16 + k;
      down(r[arm], a[arm], a[elbow], r[1]);
      down(r[elbow], a[elbow], a[wrist], r[arm]);
      r[wrist].copy(r[elbow]);
      if (args.wrists?.[k]) r[wrist].slerp(args.wrists[k], args.hold ?? 1);
      else if (object || reach) {
        q.setFromAxisAngle(xx, -1.37).multiply(inv.setFromAxisAngle(yy, g * (k ? 0.5 : 0.23)));
        r[wrist].slerp(q, reach || 0.69);
      }
      down(r[hip], a[hip], a[knee], r[0]);
      down(r[knee], a[knee], a[foot], r[hip]);
      facing(r[foot], a[foot], a[toe]);
      r[foot].multiply(q.setFromAxisAngle(xx, -0.309));
      pos[toe].copy(riposo[toe]).sub(riposo[foot]).applyQuaternion(r[foot]).add(pos[foot]);
      r[toe].copy(r[foot]);
      this.joint(arm);
      this.joint(elbow);
      this.joint(wrist);
      this.joint(hip);
      this.joint(knee);
      this.joint(foot);
      this.joint(toe);
      this.point[k].copy(pos[wrist]).add(pivot.set(-g * 0.017, -0.076, 0.007).applyQuaternion(r[wrist]));
      if (simple > 0) continue;
      for (let j = 0; j < 5; j++) {
        const base = 30 + k * 10 + j * 2,
          each = fingers?.[k];
        const amount = clamp(
          (typeof each === 'number' ? each : each?.[j]) ??
            0.146 + 0.05 * j + 0.042 * sin(time * 2.01 + k + j * 0.67),
          0,
          1.1,
        );
        fletti(b[base], b[base + 1], j, g, amount);
      }
    }
    if (simple === 0) this.face.update(b, dt, time, args);
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.skeleton.dispose();
    if (this.livelli) for (const g of this.livelli) g.dispose();
    else this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
