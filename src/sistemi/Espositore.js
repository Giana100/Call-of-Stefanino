import * as T from 'three';
import { creaScultura } from '../officina.js';
import { EQUIPMENT } from './Dispensa.js';
import { V, group } from './Scena.js';

// Riutilizza le sculture della Dispensa, senza creare un modello per ognuna
// delle 1080 casse. Un solo oggetto esposto, tre sagome recenti in memoria.
export class Espositore {
  constructor(c, parent) {
    this.c = c;
    this.root = group(parent, 'Contenuto della cassa');
    this.cache = new Map();
    this.point = V();
    this.unit = V();
    this.handle = V();
    this.reset();
  }
  reset() {
    this.root.visible = false;
    this.item = null;
  }
  load(id) {
    let product = this.cache.get(id);
    if (product) {
      this.cache.delete(id);
      this.cache.set(id, product);
      return product;
    }
    const pivot = group(this.root, 'Tagliere');
    const model = creaScultura(pivot, EQUIPMENT[id], 'terra');
    model.root.rotation.y = Math.PI * 0.5;
    model.root.updateWorldMatrix(true, true);
    const bounds = new T.Box3();
    model.root.traverseVisible((o) => {
      if (!o.isMesh) return;
      bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
      o.material.emissive.setHex(0x211c19);
      o.receiveShadow = true;
    });
    const center = bounds.getCenter(V()),
      size = bounds.getSize(V());
    model.root.position.set(-center.x, -bounds.min.y, -center.z);
    const scale = Math.min(0.498 / size.x, 0.372 / size.z, 0.335 / size.y);
    product = { pivot, scale, center: size.y * scale * 0.5 };
    this.cache.set(id, product);
    if (this.cache.size > 3) {
      const old = this.cache.keys().next().value;
      const node = this.cache.get(old).pivot;
      const materials = new Set();
      node.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          materials.add(o.material);
        }
      });
      for (const m of materials) m.dispose();
      this.root.remove(node);
      this.cache.delete(old);
    }
    return product;
  }
  display(a, time) {
    if (!a || a.lift < 0.37) {
      this.reset();
      return;
    }
    if (a !== this.item) {
      if (this.product) this.product.pivot.visible = false;
      this.item = a;
      this.product = this.load(a.id);
      this.product.pivot.visible = true;
    }
    this.root.visible = true;
    const { pivot, scale, center } = this.product;
    const opening = Math.min(1, (a.lift - 0.37) / 0.56);
    const take = a.taken ? Math.min(1, (time - a.takenAt) / 0.29) : 0;
    const q = opening * opening * (3 - 2 * opening);
    const reach = take * take * (3 - 2 * take);
    this.point.set(0, 0.285 + 0.084 * q, 0).applyMatrix4(a.mat);
    a.mat.decompose(pivot.position, pivot.quaternion, this.unit);
    pivot.position.copy(this.point);
    if (take > 0) {
      const camera = this.c.engine.cam;
      this.handle
        .set(-0.144, -0.124 - center, -0.42)
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
      pivot.position.lerp(this.handle, reach);
      pivot.position.y += Math.sin(take * Math.PI) * 0.22;
      pivot.rotateX(take * 0.53);
      pivot.rotateZ(take * -0.37);
    }
    pivot.scale.setScalar(scale * q * (1 - reach ** 2));
  }
}
