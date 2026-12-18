import assert from 'node:assert/strict';
import test from 'node:test';
import { Group } from 'three';
import { creaScultura, stampo } from '../src/dispensa/Modello.js';
import { volume, specchio } from '../src/dispensa/Livello.js';
import { profiloVino } from '../src/dispensa/Vendemmia.js';
import { PRODUCTS_BY_ID } from '../src/sistemi/Dispensa.js';

test('Riserva · volume integrato e quota del pelo libero su 1999 pendenze', () => {
  const v = volume(0, 14),
    f = new Float32Array(profiloVino.length * 3);
  for (let i = -999; i <= 999; i++) {
    const p = Math.max(-100, Math.min(100, Math.tan((Math.PI * i) / 2000)));
    const quota = specchio(p, f);
    assert(Math.abs(volume(p, quota) / v - 1) < 0.000002);
    for (let j = 0; j < f.length; j += 3) {
      const r = f[j],
        beta = f[j + 1],
        z = f[j + 2];
      assert(r >= 0 && r < 53 && z >= -565 && z <= -32);
      const h = (-Math.cos(beta) * r + p * (z + 230) - quota) / Math.hypot(1, p);
      assert(h < 0.0001);
      if (beta > 0.0001 && beta < Math.PI - 0.0001) assert(Math.abs(h) < 0.0001);
      if (j === 0 || j === f.length - 3) assert(beta * r < 0.0001);
    }
  }
});
test('Riserva · UV, centro e rotazione del vino sono indipendenti per ciascun giocatore', () => {
  const w = PRODUCTS_BY_ID.vinsanto;
  for (const [modo, lod] of [
    ['fps', 0],
    ['studio', 3],
    ['squadra', 1],
  ]) {
    const tipo = stampo(w, lod).parts[0],
      prima = tipo.uv.slice();
    const gruppo = new Group(),
      a = creaScultura(gruppo, w, modo),
      b = creaScultura(gruppo, w, modo);
    const uniformi = (kit) => {
      const shader = { vertexShader: '#include <begin_vertex>', fragmentShader: '', uniforms: {} };
      kit.base.material.onBeforeCompile(shader);
      assert(shader.vertexShader.includes('sezioni18'));
      return shader.uniforms;
    };
    const x = uniformi(a),
      y = uniformi(b);
    a.root.rotation.set(-0.18, 0.27, 1.1);
    gruppo.updateMatrixWorld(true);
    a.base.onBeforeRender();
    b.base.onBeforeRender();
    assert.notDeepEqual(x.sezioni18.value, y.sezioni18.value);
    assert(Math.abs(x.verticale18.value.length() - 1) < 0.00001);
    assert.equal(Math.round(x.asse18.value.y + a.base.position.y), -40);
    assert.deepEqual(tipo.uv, prima);
    const attr = a.base.geometry.attributes.uv;
    for (let j = 0; j < attr.count; j++) {
      if (tipo.col[4 * j + 3] !== 27) continue;
      const idx = Math.floor(attr.getY(j) * 16);
      assert(Math.abs(tipo.pos[j * 3 + 2] + tipo.pivot[2] - profiloVino[idx][0]) < 0.01);
    }
    a.base.userData.esploso = true;
    a.base.onBeforeRender();
    assert.equal(x.asse18.value.w, 0);
    assert.equal(y.asse18.value.w, 1);
  }
});
