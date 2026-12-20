// La presenza del touchscreen da sola non esclude mouse e tastiera.
export function periferiche(w = globalThis) {
  const n = w.navigator ?? {},
    media = (s) => w.matchMedia?.(s)?.matches ?? false;
  const ua = n.userAgent || '';
  const ios =
    /iP(ad|od|hone)/.test(ua) || (/Macintosh/.test(ua) && n.maxTouchPoints > 1 && !/Chrome\//.test(ua));
  const android = /Android/i.test(ua);
  // Include iPad con sito desktop, Safari e le WebView basate su WebKit.
  const webkit =
    ios || (/AppleWebKit\//.test(ua) && !/(Chrome|Chromium|Edg|OPR)\//.test(ua) && /Macintosh/.test(ua));
  const touch = n.maxTouchPoints > 0 || media('(any-pointer:coarse)') || media('(pointer:coarse)');
  const mouse = media('(any-pointer:fine)') || media('(hover:hover)');
  const mobile =
    ios || android || !!n.userAgentData?.mobile || media('(pointer:coarse)') || (touch && !mouse);
  const width = w.innerWidth || w.screen?.width || 1280,
    height = w.innerHeight || w.screen?.height || 720;
  const tablet = mobile && Math.min(w.screen?.width || width, w.screen?.height || height) >= 600;
  return {
    mobile,
    ios,
    webkit,
    android,
    touch,
    mouse,
    width,
    height,
    tablet,
    landscape: width > height,
    memoria: n.deviceMemory || 0,
    core: n.hardwareConcurrency || 0,
    pixel: w.devicePixelRatio || 1,
    tipo: ios
      ? tablet
        ? 'iPad'
        : 'iPhone'
      : android
        ? tablet
          ? 'Tablet Android'
          : 'Android'
        : mobile
          ? tablet
            ? 'Tablet'
            : 'Telefono'
          : 'Computer',
  };
}
export const predefiniti = {
  modalita: 'auto',
  layout: 2,
  mancino: false,
  sensibilita: 1,
  verticale: 0.84,
  pad: 1,
  invertiX: false,
  invertiY: false,
  autoScatto: true,
  blocco: false,
  gyro: false,
  forzaGyro: 0.64,
  vibra: true,
  disposizioni: {},
};
const entro = (v, a, b, f) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : f;
export function preferenze(raw) {
  const p = { ...predefiniti, ...raw };
  for (const [k, v] of Object.entries(predefiniti)) {
    if (typeof v === 'boolean') p[k] = typeof p[k] === 'boolean' ? p[k] : v;
    if (typeof v === 'number') p[k] = entro(p[k], 0.1, 3, v);
  }
  p.layout = [2, 3, 4].includes(raw?.layout) ? raw.layout : 2;
  p.modalita = ['auto', 'touch', 'mouse', 'pad'].includes(p.modalita) ? p.modalita : 'auto';
  if (!p.disposizioni || typeof p.disposizioni !== 'object' || Array.isArray(p.disposizioni))
    p.disposizioni = {};
  else p.disposizioni = { ...p.disposizioni };
  return p;
}
export const attivo = (d, p, ultimo) =>
  p.modalita !== 'auto' ? p.modalita : ultimo || (d.mobile ? 'touch' : 'mouse');
export function padAttivo() {
  try {
    return Array.from(navigator.getGamepads?.() || []).find(
      (q) => q?.connected && q.mapping === 'standard',
    );
  } catch {
    return null;
  }
}
export function assi(x, y, morto = 0.13) {
  const r = Math.hypot(x, y);
  if (!Number.isFinite(r) || r <= morto) return [0, 0];
  const k = Math.min(1, (r - morto) / (1 - morto)) / r;
  return [x * k, y * k];
}
export function angoli(dx, dy, config) {
  return [dx * (config.invertiX ? -1 : 1), dy * (config.invertiY ? -1 : 1) * config.verticale];
}
// Il delta di rotazione attorno al mondo verticale diventa lo spostamento
// orizzontale. La rotazione attorno al bordo alto cambia con il landscape.
const gradi = (a) => (((a % 360) + 540) % 360) - 180;
export function orienta(a, b, rotazione) {
  const r = (rotazione * Math.PI) / 180;
  const dx = -gradi(b.alpha - a.alpha);
  const dy = -(gradi(b.beta - a.beta) * Math.cos(r) + gradi(b.gamma - a.gamma) * Math.sin(r));
  return Math.abs(dx) > 35 || Math.abs(dy) > 35 ? [0, 0] : [dx, dy];
}
export class Orientamento {
  constructor(c) {
    this.c = c;
    this.leggi = this.leggi.bind(this);
  }
  azzera() {
    this.prima = undefined;
  }
  stop() {
    removeEventListener('deviceorientation', this.leggi);
    this.attivo = false;
    this.azzera();
  }
  async abilita(gesto = false) {
    const api = globalThis.DeviceOrientationEvent;
    if (!api || !globalThis.isSecureContext) return false;
    if (this.attivo) return true;
    try {
      if (api.requestPermission && (!gesto || (await api.requestPermission()) !== 'granted')) return false;
      addEventListener('deviceorientation', this.leggi);
      this.attivo = true;
      return true;
    } catch {
      return false;
    }
  }
  leggi(e) {
    if (
      !this.c.gioco ||
      !this.c.touch ||
      document.hidden ||
      ![e.alpha, e.beta, e.gamma].every(Number.isFinite)
    )
      return this.azzera();
    const angolo = screen.orientation?.angle ?? globalThis.orientation ?? 0;
    const q = { alpha: e.alpha, beta: e.beta, gamma: e.gamma, angolo, t: e.timeStamp };
    if (this.prima && this.prima.angolo === angolo && q.t - this.prima.t < 220) {
      const [x, y] = orienta(this.prima, q, angolo);
      if (Math.abs(x) + Math.abs(y) > 0.067) this.c.guarda(x, y, (Math.PI / 180) * this.c.config.forzaGyro);
    }
    this.prima = q;
  }
}
