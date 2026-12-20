// Il profilo regola solo la presentazione. Collisioni, tempo e simulazione
// non importano questo modulo. Le quote sono su pixel fisici con un tetto
// all'area di partenza per contenere il costo sui display Retina.
export const PORTATILI = ['mobileLow', 'mobileMedium', 'mobileHigh'];
export const TITOLI = { mobileLow: 'Mobile Low', mobileMedium: 'Mobile Medium', mobileHigh: 'Mobile High' };
export const FPS_MOBILE = [30, 45, 60];
export function scegliPortatile(device, cap = {}) {
  const { core, memoria, ios } = device;
  if (
    (memoria > 0 && memoria <= 3) ||
    (core > 0 && core <= 4) ||
    (cap.maxTextureSize && cap.maxTextureSize <= 4096) ||
    cap.ridotto
  )
    return PORTATILI[0];
  if (((memoria >= 8 && core >= 8) || (ios && core >= 8)) && cap.compresso !== false) return PORTATILI[2];
  return PORTATILI[1];
}
export function opzioniPortatili(v) {
  return {
    ...v,
    textureSize: [512, 1024, 2048],
    foliage: [0.1, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8, 1],
    particles: [0.15, 0.2, 0.4, 0.55, 0.7, 0.85, 1],
    resolution: [0.5, 0.6, 0.675, 0.75, 0.8, 0.9, 1],
    aa: ['off', 'fxaa'],
    lod: [0, 1, 2, 3],
    distance: [0, 1, 2, 3],
    shadows: [0, 1, 2, 3],
    reflections: [0, 1, 2, 3],
  };
}
export function matricePortatile(id) {
  const i = PORTATILI.indexOf(id);
  return {
    preset: id,
    baseVideo: id,
    quality: i,
    textureSize: [512, 1024, 2048][i],
    shadows: [0, 2, 3][i],
    foliage: [0.2, 0.4, 0.65][i],
    distance: [0, 1, 2][i],
    ambient: [0, 1, 2][i],
    ao: i > 0,
    volumeLight: i,
    reflections: [0, 1, 3][i],
    particles: [0.2, 0.4, 0.7][i],
    lod: [0, 1, 3][i],
    aa: 'fxaa',
    aniso: [1, 2, 4][i],
    bloom: [0, 0.28, 0.6][i],
    sharp: [0.45, 0.39, 0.38][i],
    dof: false,
    blur: false,
    grain: false,
    resolution: [0.6, 0.75, 0.9][i],
  };
}
export function limitiPortatili(id, livello) {
  const i = PORTATILI.indexOf(id);
  return {
    // Resa obiettivo massima circa 720×405, 1200×675, 1696×954.
    maxDpr: [1.5, 2, 2.5][i],
    pixels: [840000, 1440000, 2000000][i],
    detail: [0.53, 0.67, 0.8, 0.98][livello],
    geometry: [0.61, 0.74, 0.89, 1][livello],
    animazioni: [0.46, 0.68, 0.91][i],
    luci: [1, 2, 3][i],
    fascia: i,
  };
}
export function limitiAutomatici(opt, step) {
  const costo = Math.max(0, step);
  const liv = Math.min(opt.lod, 3);
  return {
    ombre: Math.max(0, opt.shadows - (costo >= 5 ? 1 : 0) - (costo >= 8 ? 1 : 0)),
    dettaglio: Math.max(0, liv - (costo >= 4 ? 1 : 0) - (costo >= 8 ? 1 : 0)),
    texture: Math.min(opt.textureSize, costo >= 10 ? 512 : costo >= 7 ? 1024 : 2048),
    luci: Math.max(0, PORTATILI.indexOf(opt.baseVideo) + 1 - Math.floor(costo / 4)),
    velocita: Math.max(0.42, 1 - 0.051 * costo),
  };
}
// Né la batteria né il browser forniscono una misura affidabile della
// temperatura. Il costo sostenuto dei frame e l'eventuale pressione sullo
// heap segnalano la necessità di alleggerire il rendering.
export class CaricoContinuo {
  constructor() {
    this.reset();
  }
  reset() {
    this.minimo = this.lenti = this.stabili = this.tagli = 0;
  }
  memoria() {
    this.minimo = Math.max(8, this.minimo);
    this.stabili = 0;
    this.tagli++;
  }
  registra(rapporto, heap) {
    const saturo = heap?.jsHeapSizeLimit > 0 && heap.usedJSHeapSize / heap.jsHeapSizeLimit > 0.79;
    if (saturo) {
      if (this.minimo < 8) this.memoria();
      this.stabili = 0;
    }
    if (rapporto < 0.86) {
      this.lenti++;
      this.stabili = 0;
    } else if (rapporto > 0.973) {
      this.lenti = Math.max(0, this.lenti - 1);
      this.stabili++;
    } else this.stabili = this.lenti = 0;
    if (this.lenti >= 7) {
      this.minimo = Math.min(11, this.minimo + 2);
      this.lenti = 0;
    }
    if (this.stabili >= 31 && !saturo) {
      this.minimo = Math.max(0, this.minimo - 1);
      this.stabili = 0;
    }
    return this.minimo;
  }
}
