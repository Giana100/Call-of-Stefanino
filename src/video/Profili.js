import {
  PORTATILI,
  TITOLI,
  FPS_MOBILE,
  scegliPortatile,
  matricePortatile,
  limitiPortatili,
  opzioniPortatili,
} from './Portatile.js';
// Il numero di qualità precedente resta l'indice dei tre gruppi di materiali
// per le rovine, gli interni e le animazioni. Ogni altra voce è indipendente.
export const DESKTOP = {
  potato: 'PC DEL COMUNE',
  low: 'Basso',
  medium: 'Medio',
  high: 'Alto',
  ultra: 'CERN DI GINEVRA',
  custom: 'Personalizzato',
};
export const NOMI = { ...DESKTOP, ...TITOLI };
export const PROFILI = Object.keys(DESKTOP).slice(0, -1);
export const portatile = (o) => PORTATILI.includes(o.baseVideo || o.preset);
export const TRAGUARDI = [30, 60, 90, 120, 0];
export const PRIORITA = { pixel: 'Risoluzione', effetti: 'Effetti', orizzonte: 'Distanza e vegetazione' };
export const VOCI = {
  textureSize: [512, 1024, 2048, 4096],
  shadows: [0, 1, 2, 3, 4],
  foliage: [0.1, 0.3, 0.6, 0.85, 1],
  distance: [0, 1, 2, 3, 4],
  ambient: [0, 1, 2, 3],
  volumeLight: [0, 1, 2, 3],
  reflections: [0, 1, 2, 3, 4],
  particles: [0.15, 0.35, 0.6, 0.85, 1],
  lod: [0, 1, 2, 3, 4],
  aa: ['off', 'fxaa', 'taa'],
  resolution: [0.67, 0.75, 0.85, 1],
  season: [0, 1, 2, 3],
};
const qualita = [0, 1, 1, 2, 2];
export function matrice(nome) {
  if (PORTATILI.includes(nome)) return matricePortatile(nome);
  const index = PROFILI.indexOf(nome),
    i = index < 0 ? 2 : index;
  return {
    preset: PROFILI[i],
    baseVideo: PROFILI[i],
    quality: qualita[i],
    textureSize: [512, 1024, 2048, 2048, 4096][i],
    shadows: i,
    foliage: VOCI.foliage[i],
    distance: i,
    ambient: [0, 0, 1, 2, 3][i],
    ao: i >= 2,
    volumeLight: Math.max(0, i - 1),
    reflections: i,
    particles: VOCI.particles[i],
    lod: i,
    aa: i >= 3 ? 'taa' : 'fxaa',
    aniso: [1, 2, 4, 8, 12][i],
    bloom: [0, 0.33, 0.61, 0.83, 0.88][i],
    sharp: [0.41, 0.42, 0.45, 0.48, 0.38][i],
    dof: i > 1,
    blur: false,
    grain: false,
    resolution: [0.75, 0.85, 1, 1, 1][i],
  };
}
export const VARIABILI = Object.keys(matrice('medium')).filter(
  (k) => !['preset', 'baseVideo', 'ao', 'quality', 'aniso'].includes(k),
);
const bounded = (v, min, max, dflt) => (Number.isFinite(v) ? Math.max(min, Math.min(v, max)) : dflt);
const chosen = (v, a, dflt) => (a.includes(v) ? v : dflt);
function custom(data, mobile = portatile(data)) {
  const profili = mobile ? PORTATILI : PROFILI;
  const voci = mobile ? opzioniPortatili(VOCI) : VOCI;
  const o = matrice(mobile ? chosen(data.baseVideo, profili, PORTATILI[1]) : PROFILI[data.lod] || 'medium');
  o.preset = 'custom';
  o.baseVideo = chosen(data.baseVideo, profili, o.baseVideo);
  for (const name of VARIABILI) {
    const val = data[name];
    if (voci[name]) o[name] = chosen(val, voci[name], o[name]);
    else if (typeof o[name] === 'boolean') o[name] = typeof val === 'boolean' ? val : o[name];
    else o[name] = bounded(val, 0, 1, o[name]);
  }
  return collega(o);
}
function collega(o) {
  o.quality = qualita[o.lod];
  o.aniso = { 512: 1, 1024: 2, 2048: o.lod > 2 ? 8 : 4, 4096: 12 }[o.textureSize];
  o.ao = o.ambient > 0;
  if (portatile(o)) {
    o.aniso = Math.min(o.aniso, 4);
    o.blur = o.grain = o.dof = false;
  }
  return o;
}
export function videoDati(saved = {}, device, cap) {
  if (device?.mobile || (device == null && portatile(saved))) {
    const id = chosen(saved.preset, PORTATILI, scegliPortatile(device ?? {}, cap));
    const own = saved.preset === 'custom' && portatile(saved);
    const row = own ? custom(saved, true) : matrice(id);
    const personal = own
      ? { ...row }
      : saved.personal && portatile(saved.personal)
        ? custom(saved.personal, true)
        : null;
    const goal = chosen(
      portatile(saved) ? saved.goal : null,
      FPS_MOBILE,
      FPS_MOBILE[PORTATILI.indexOf(row.baseVideo)],
    );
    return {
      ...row,
      personal,
      goal,
      season: chosen(saved.season, VOCI.season, 1),
      dynamic: !portatile(saved) || saved.dynamic !== false,
      priority: chosen(saved.priority, Object.keys(PRIORITA), 'effetti'),
      evening: saved.evening === true,
      stats: saved.stats === true,
      gestione: 2,
    };
  }
  const old = chosen(+saved.quality, [0, 1, 2], 1);
  const nome = Object.hasOwn(DESKTOP, saved.preset) ? saved.preset : ['low', 'medium', 'high'][old];
  let row = nome === 'custom' ? custom(saved, false) : matrice(nome);
  let prior = saved.personal && typeof saved.personal === 'object' ? custom(saved.personal, false) : null;
  if (
    !Object.hasOwn(DESKTOP, saved.preset) &&
    ((saved.ao === false && row.ambient) || saved.blur === true)
  ) {
    if (saved.ao === false) row.ambient = 0;
    row.blur = !!saved.blur;
    row.preset = 'custom';
    collega(row);
  }
  if (row.preset === 'custom') prior = { ...row };
  const goal = chosen(saved.goal, TRAGUARDI, saved.dynamic === false ? 0 : 60);
  return {
    ...row,
    personal: prior,
    goal,
    season: chosen(saved.season, VOCI.season, 1),
    dynamic: saved.dynamic !== false && goal !== 0,
    priority: chosen(saved.priority, Object.keys(PRIORITA), 'pixel'),
    evening: saved.evening === true,
    stats: saved.stats === true,
    gestione: 1,
  };
}
function snapshot(o) {
  return Object.fromEntries(Object.keys(matrice('medium')).map((k) => [k, o[k]]));
}
export function imposta(opt, k, v) {
  if (k === 'preset') {
    if (v === 'custom') {
      const data = opt.personal || snapshot(opt);
      Object.assign(opt, custom(data));
      opt.personal = snapshot(opt);
    } else if (PORTATILI.includes(v)) {
      Object.assign(opt, matrice(v), {
        goal: FPS_MOBILE[PORTATILI.indexOf(v)],
        dynamic: true,
        gestione: 2,
      });
      if (opt.personal && !portatile(opt.personal)) opt.personal = null;
    } else if (PROFILI.includes(v) && !portatile(opt)) Object.assign(opt, matrice(v));
  } else if (VARIABILI.includes(k)) {
    const o = custom({ ...opt, [k]: v });
    Object.assign(opt, o);
    opt.personal = { ...o };
  } else if (k === 'goal' && (portatile(opt) ? FPS_MOBILE : TRAGUARDI).includes(v)) {
    opt.goal = v;
    if (!v) opt.dynamic = false;
  } else if (k === 'dynamic') {
    opt.dynamic = !!v;
    if (opt.dynamic && !opt.goal) opt.goal = 60;
  } else if (k === 'priority' && PRIORITA[v]) opt.priority = v;
  else if (k === 'season' && VOCI.season.includes(v)) opt.season = v;
  else if (k === 'stats' || k === 'evening') opt[k] = !!v;
  return opt;
}
export function massimi(o, cap = {}, small = false) {
  const i = VOCI.distance.includes(o.distance) ? o.distance : ([0, 2, 3][o.quality] ?? 2);
  const q = PROFILI.indexOf(o.baseVideo || o.preset);
  const output = q >= 0 ? q : 3;
  const size = Math.min(
    cap.maxTextureSize || 4096,
    small ? 1024 : portatile(o) ? 2048 : 4096,
    o.textureSize ?? 2048,
  );
  return {
    fpsTextures: size,
    worldTextures: Math.min(size, 2048),
    maxDpr: [1, 1, 1, 1.4, 2][output],
    pixels: [1210000, 1620000, 2073600, 2073600, 4147200][output],
    view: [0.78, 0.88, 0.96, 1, 1.31][i],
    haze: [1.19, 1.12, 1, 1, 0.81][i],
    detail: [0.72, 0.8, 0.95, 1, 1.19][o.lod ?? i],
    // Le collisioni e i punti di interazione conservano la geometria originale.
    geometry: [0.83, 0.9, 1, 1, 1.23][o.lod ?? i],
    ...(portatile(o) ? limitiPortatili(o.baseVideo || o.preset, o.lod ?? 0) : {}),
  };
}
