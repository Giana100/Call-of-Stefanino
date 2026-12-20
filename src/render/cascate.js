import { MathUtils, Vector3 } from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';

const lati = [448, 768, 1024, 1536, 2048];
const orizzonte = [32, 50, 68, 92, 133];
const intervallo = [0.221, 0.143, 0.097, 0.068, 0.041];

// Un solo sole e un atlante 2:1. Le camere del Sole vengono stabilizzate
// sulla griglia dei texel e sfumate per il 10% finale di ciascuna fascia.
export function cascata(renderer) {
  const sun = new SunLight(0xffefd7, 3.32);
  sun.name = 'Luco · sole a due cascate';
  sun.castShadow = true;
  const map = sun.shadow;
  // Il fascio a spalla ha un proprio intervallo di aggiornamento.
  map.autoUpdate = false;
  const stats = { size: 0, far: 0, split: 0, frames: 0, layers: 2, level: -1 };
  const focus = new Vector3(),
    forward = new Vector3(),
    dir = new Vector3();
  let force = true,
    time = 0,
    previous = null,
    angle = 0;
  function tune(q) {
    const lod = MathUtils.clamp(Math.round(q), 0, 4);
    const side = Math.min(lati[lod], Math.floor(renderer.capabilities.maxTextureSize / 2));
    if (stats.level === lod && side === stats.size) return;
    stats.level = lod;
    stats.size = side;
    if (map.map) {
      map.map.dispose();
      map.map = null;
    }
    map.mapSize.setScalar(side);
    map.camera.near = 0.25;
    map.radius = 1.36;
    map.bias = [-0.00014, -0.00009, -0.000066, -0.000046, -0.00004][lod];
    map.normalBias = [0.051, 0.037, 0.03, 0.023, 0.018][lod];
    force = true;
  }
  function update(camera, light, elapsed, dirty, closed = false) {
    const q = stats.level;
    time += elapsed;
    const aerial = camera.isOrthographicCamera;
    const turn = dir.dot(camera.getWorldDirection(forward));
    const moved = focus.distanceToSquared(camera.position);
    const change =
      previous !== camera ||
      force ||
      !map.map ||
      moved > 2.4 ||
      turn < 0.978 ||
      Math.abs((camera.fov || 0) - angle) > 3.6;
    const due = time >= intervallo[q];
    if (!change && (closed || !(due || (dirty && time > intervallo[q] * 0.54)))) return;
    const extent = aerial ? Math.max(40, camera.position.y - camera.near + 128) : orizzonte[q];
    map.camera.far = extent;
    sun.position.copy(light);
    sun.updateMatrixWorld();
    map.radius = Math.min(2.3, Math.max(1, map.radius));
    stats.far = extent;
    stats.split = (camera.near + extent) * 0.25 + 0.5 * Math.sqrt(Math.max(0, camera.near) * extent);
    stats.frames++;
    map.needsUpdate = true;
    renderer.shadowMap.needsUpdate = true;
    previous = camera;
    angle = camera.fov || 0;
    focus.copy(camera.position);
    dir.copy(forward);
    time = 0;
    force = false;
  }
  tune(2);
  return {
    sun,
    stats,
    tune,
    update,
    riprendi(r) {
      renderer = r;
      force = true;
      previous = null;
      map.needsUpdate = true;
    },
    invalidate() {
      force = true;
    },
  };
}
