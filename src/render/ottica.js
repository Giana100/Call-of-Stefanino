import { Frustum, Matrix4, Vector3, MathUtils } from 'three';
const { clamp, degToRad } = MathUtils;

export const distanze = [20, 50, 100, 200, 400];
export function stadio(m, prev = -1, soglie = distanze) {
  let level = 0;
  while (level < soglie.length && m > soglie[level] * (prev < 0 ? 1 : prev <= level ? 1.07 : 0.94)) level++;
  return level;
}

// Errore proiettato relativo a un fotogramma 1080p, FOV verticale 72°.
// Un teleobiettivo non aumenta il costo degli oggetti fuori quadro.
export function scalaOttica(camera, height = 1080) {
  if (camera.isOrthographicCamera) return clamp((height * camera.zoom) / (2 * camera.top * 6), 0.34, 3.5);
  const focal = (0.726543 * (camera.zoom || 1)) / Math.tan(degToRad(camera.fov || 72) * 0.5);
  return clamp(focal * Math.pow(Math.max(0.16, height / 1080), 0.64), 0.46, 5.6);
}
export class Ottica {
  constructor() {
    this.frustum = new Frustum();
    this.proj = new Matrix4();
    this.origin = new Vector3(1e7, 1e7, 1e7);
    this.dir = new Vector3();
    this.vec = new Vector3();
    this.lead = new Vector3();
    this.rev = 0;
    this.height = 1080;
    this.base = 1;
  }
  aggiorna(camera, q = 2, range = 1, density = 0, force = false) {
    const vec = camera.getWorldDirection(this.vec);
    const ortho = camera.isOrthographicCamera;
    const height = this.height;
    const factor = scalaOttica(camera, height) * this.base * [0.71, 0.88, 1][q] * range;
    const horizon = ortho || !density ? Infinity : 20 * Math.ceil(3 / (density * 20));
    const key = ortho ? camera.right / camera.zoom : camera.aspect;
    const move = this.origin.distanceToSquared(camera.position);
    if (
      !force &&
      this.rev &&
      q === this.q &&
      key === this.key &&
      horizon === this.horizon &&
      this.ortho === ortho &&
      Math.abs(factor - this.factor) < 0.024 * factor &&
      move < (ortho ? 1e-8 : 1.35) &&
      this.dir.dot(vec) > 0.9977
    )
      return false;
    this.rev++;
    this.ortho = ortho;
    this.q = q;
    this.key = key;
    this.dir.copy(vec);
    this.horizon = horizon;
    this.frustum.setFromProjectionMatrix(
      this.proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    this.lead.copy(camera.position);
    if (!ortho && move > 0.01 && move < 16)
      this.lead.addScaledVector(this.vec.subVectors(camera.position, this.origin), 2.35);
    this.origin.copy(camera.position);
    this.factor = factor;
    this.range = range;
    this.screen = ortho ? (2 * camera.top) / (camera.zoom * height) : 0;
    this.reach = ortho
      ? Infinity
      : Math.min(1420, [215, 360, 540][q] * range * Math.max(1, factor ** 0.78));
    return true;
  }
  // Il margine tiene conto della corsa, della rotazione fra due aggiornamenti
  // e del contributo degli oggetti esterni alle ombre vicino alla camera.
  vista(center, r, d, shadow = 0) {
    if (this.ortho) {
      for (const plane of this.frustum.planes) if (plane.distanceToPoint(center) < -r - 0.1) return false;
      return true;
    }
    if (d - r < shadow) return true;
    const pad = r + 1.65 + 0.082 * d;
    for (const plane of this.frustum.planes) if (plane.distanceToPoint(center) < -pad) return false;
    return true;
  }
  profondita(c) {
    const d = this.dir,
      o = this.origin;
    return (c.x - o.x) * d.x + (c.y - o.y) * d.y + (c.z - o.z) * d.z;
  }
  metri(d, r) {
    return this.ortho
      ? (this.screen * 745) / this.base
      : Math.max(0, d - Math.min(r * 0.65, 13)) / this.factor;
  }
}

// La profondità scritta dalle sagome vicine evita il calcolo delle superfici
// nascoste. Rispetta sempre le precedenze esplicite di scena e materiale.
// Il passaggio dei trasparenti continua a usare l'ordine di Three.
export function ordineOpachi() {
  const valori = new WeakMap();
  function fascia(a) {
    const o = a.object,
      m = a.material;
    if (o.isSkinnedMesh || o.name.startsWith('Presenze')) return 0;
    const v = valori.get(m);
    if (v !== undefined) return v;
    const name = m.name;
    // Sui bordi quasi complanari lascia scossaline, pluviali e
    // coprigiunti sopra i muri e mantieni la precedenza dei fondi.
    const i = /Rame e zinco|Coprigiunti|Alberi|Macchia|Prato di Luco/.test(name)
      ? 5
      : /Colline|Campagna|Torrenti/.test(name)
        ? 4
        : /Strade|Parcheggi|Marciap|Campo|Piazze|Pietre/.test(name)
          ? 3
          : /Calce|lateriz|intonaco|muratura|sasso|pietr|anness|monument|villa|cotto|Loggiat|Serramenti|Persiane|Sentieri|Luco · isolati/i.test(
                name,
              )
            ? 2
            : 1;
    valori.set(m, i);
    return i;
  }
  return (a, b) =>
    a.groupOrder - b.groupOrder ||
    a.renderOrder - b.renderOrder ||
    fascia(a) - fascia(b) ||
    a.material.id - b.material.id ||
    a.materialVariant - b.materialVariant ||
    a.z - b.z ||
    a.id - b.id;
}
