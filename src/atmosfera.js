import * as T from 'three';
import { preparaCielo, DynamicWeatherSystem } from './meteoCielo.js';
import { visibilita, foschiaLocale } from './notte/Visibilita.js';
import { banchi } from './render/Banchi.js';
import { Rovine } from './meteoRovine.js';
import { aggiornaMateriali } from './meteoMateriali.js';

export { DynamicWeatherSystem } from './meteoCielo.js';
const { clamp, smoothstep, lerp } = T.MathUtils;
const saturate = (x) => clamp(x, 0, 1);
const toRad = Math.PI / 180;
const C = (n) => new T.Color(n);
const v = new T.Vector3();
const days = [0xd7e7ed, 0x4283ba, 0xffefce, 0xeff4ff, 0xc3ab8a, 0xffebcd];
const late = [0xffc695, 0x566da3, 0xffb052, 0xe3dcfa, 0xc7886d, 0xffc386];
const dusk = [0xf89972, 0x46306d, 0xff7140, 0xb4b8f3, 0xae6964, 0xf78a43];
const dark = [0x655f82, 0x1f2147, 0xc16e87, 0x9bb6ec, 0x957da0, 0x9badf6];
const moon = [0x4e678b, 0x0d172c, 0xaecdee, 0xadcafb, 0x547295, 0xb7d7ff];
const red = [0xbb4d41, 0x290e26, 0xeb6263, 0xd7b2c5, 0xb95347, 0xf79f8b];
const end = [0xa8273c, 0x140b20, 0xc7629b, 0xd3a0bd, 0xb74263, 0xcf96c1];
const palette = [days, late, dusk, dark, moon, red, end].map((list) => list.map(C));
const cloud = C(0x5f6a82),
  stone = C(0x354460),
  ash = C(0x443946);
const flash = C(0x98b6ff);
const CIELO = C(0x415770),
  BRINA = C(0x94b4d6),
  OMBRA = C(0x081222);

export function fase(w) {
  return w >= 21 ? 6 : w >= 16 ? 5 : w >= 11 ? 4 : w >= 7 ? 3 : w >= 4 ? 2 : w >= 1 ? 1 : 0;
}
export function crepuscolo(w) {
  return w < 1
    ? 0
    : w < 3
      ? 0.456 + 0.077 * (w - 1)
      : w < 5
        ? 0.617 + 0.069 * (w - 3)
        : w < 8
          ? 0.782 + 0.046 * (w - 5)
          : Math.min(1, 0.909 + 0.016 * (w - 8));
}

export function condizioni({
  mode = 'day',
  degrado = 0,
  quality = 1,
  night,
  buio = 0,
  orePiccole = false,
  presagio = 0,
  weather = 'auto',
  flicker = 0,
  blackout = 0,
  mist = false,
  bloodMoon = false,
  purple = false,
  time = 0,
} = {}) {
  const menu = mode === 'menu';
  degrado = mode === 'night' ? Math.max(1, Math.floor(Number(degrado) || 1)) : 0;
  buio = mode === 'night' ? Math.max(1, Number(buio || degrado)) : 0;
  const input = night != null && Number.isFinite(+night) ? saturate(+night) : crepuscolo(buio);
  night = menu ? lerp(0.187, 0.983, input) : input;
  const stage = fase(degrado);
  const pulse = buio >= 21 ? 0.5 + 0.5 * Math.sin(1.1 * time + degrado * 3.18) : 0;
  // Il ritmo di distorsione cambia ancora oltre il quarto d’ora.
  const disturb =
    buio >= 21 ? 0.61 + 0.39 * Math.pow(0.5 + 0.5 * Math.sin(degrado * 2.176 + 0.24 * time), 2) : 1;
  const scarlet = bloodMoon
    ? 1
    : menu
      ? smoothstep(input, 0.52, 0.99) * 0.84
      : smoothstep(buio, 20, 25) * smoothstep(night, 0.5, 0.94) * 0.19;
  // Un banco di foschia a intervalli pseudo-casuali. Il tempo di gioco
  // mantiene gli eventi fermi in pausa.
  const t = time + degrado * 7.721;
  const periodo = Math.floor(t / 9);
  const seme = Math.abs(Math.sin(periodo * 294.712) * 976.21) % 1;
  const evento = buio < 21 ? 0 : 1 - smoothstep(Math.abs((t % 9) - 1.7 - seme * 5.2), 0.24, 1.28);
  const horror = menu ? 0 : smoothstep(buio, 20, 25) * (0.69 + 0.31 * pulse) * disturb;
  const damage = menu
    ? input * 0.64
    : saturate(Math.max(0, degrado - 3) * 0.049 + 0.048 * Math.max(0, degrado - 6));
  const nightLights = smoothstep(night, 0.205, 0.42);
  if (weather === 'auto')
    weather =
      degrado >= 16
        ? 'cenere'
        : degrado >= 11
          ? 'temporale'
          : degrado >= 7
            ? 'pioggia'
            : menu && input > 0.73
              ? 'cenere'
              : 'sereno';
  const storm =
    weather === 'temporale' ? 1 : weather === 'pioggia' ? 0.64 : weather === 'cenere' ? 0.11 : 0;
  const wind = menu
    ? 0.14 + 0.67 * input
    : saturate(0.13 + degrado * 0.039 + storm * 0.21 + 0.11 * Math.sin(time * 1.9));
  const clouded = saturate(storm * 0.71 + smoothstep(night, 0.42, 1) * 0.14);
  const dim =
    (1 -
      0.22 * smoothstep(buio, 6, 8) -
      0.25 * smoothstep(buio, 10, 12) -
      0.234 * smoothstep(buio, 15, 17)) *
    (1 - 0.94 * presagio);
  const flick = saturate(Math.max(flicker, menu ? input * 0.84 : buio >= 4 ? 0.317 : 0));
  const power = saturate(
    (1 - blackout) *
      nightLights *
      dim *
      (1 -
        flick *
          (0.24 + 0.76 * Math.pow(0.5 + 0.5 * Math.sin(time * 10.4 + 1.3 * Math.sin(time * 17.74)), 4))),
  );
  const haze = menu
    ? 0.0036 + input * 0.0172
    : [0.0059, 0.0041, 0.00365][clamp(Math.round(quality), 0, 2)] +
      (stage >= 2 ? 0.0042 : 0) +
      storm * 0.0061 +
      damage * 0.0052 +
      scarlet * 0.0092 +
      horror * 0.008 +
      evento * seme * 0.019;
  const p = {
    mode,
    buio,
    orePiccole,
    presagio,
    stage,
    degrado,
    weather,
    quality: clamp(Math.round(quality), 0, 2),
    time,
    night,
    power,
    blackout: saturate(blackout),
    flick,
    damage,
    scarlet,
    horror: saturate(horror + 0.37 * evento),
    evento,
    haze: mist ? Math.max(0.079, haze) : haze,
    purple,
    mist,
    bloodMoon,
    storm,
    wind,
    clouded,
    cinema: mode !== 'day',
    hover: menu ? input : 0,
  };
  if (buio) visibilita(p, { mist, presagio, orePiccole });
  return p;
}

function polar(y, target) {
  const az = 303 * toRad;
  const a = y * toRad;
  return target.set(Math.sin(az) * Math.cos(a), Math.sin(a), -Math.cos(az) * Math.cos(a));
}

function paletteMix(target, index, n, p) {
  const k = n < 0.18 ? 0 : n < 0.38 ? 1 : n < 0.63 ? 2 : 3;
  const bounds = [0, 0.18, 0.38, 0.63, 1];
  const f = smoothstep(n, bounds[k], bounds[k + 1]);
  return target
    .copy(palette[k][index])
    .lerp(palette[k + 1][index], f)
    .lerp(palette[5][index], p.scarlet)
    .lerp(palette[6][index], p.horror);
}

export class EnvironmentDecayManager {
  constructor(engine) {
    this.engine = engine;
    const layer = new T.Group();
    layer.name = 'Mugello • atmosfera';
    engine.scene.add(layer);
    this.layer = layer;
    preparaCielo(engine.skyMat);
    this.u = aggiornaMateriali(engine);
    this.weather = new DynamicWeatherSystem(layer);
    this.banchi = banchi(engine, layer);
    this.ruins = new Rovine(engine, layer);
    this.elapsed = 0;
    this.previous = undefined;
    this.state = {};
    this.update(0);
  }
  update(dt, options = {}) {
    const { scene, model, skyMat, sun, fill, wind, segni6 } = this.engine;
    this.elapsed += dt;
    const p = condizioni({ ...options, time: options.time ?? this.elapsed });
    p.inside = model.visible === false;
    if (p.buio) foschiaLocale(p, this.engine, options);
    else p.haze *= this.engine.video?.haze ?? 1;
    p.particles = this.engine.video?.particles;
    if (options.sharedSky) p.sharedSky = options.sharedSky;
    if (this.previous !== p.mode) {
      this.previous = p.mode;
      this.weather.reset();
    }
    const { degrado, night, time, damage, horror, wind: speed, storm, blackout } = p;
    this.weather.update(dt, p);
    this.banchi(p);
    this.layer.visible = !p.inside;
    this.ruins.update(p);
    const lightning = this.weather.flash * (options.lampi ?? 1);
    const sky = skyMat.uniforms;
    paletteMix(sky.horizon.value, 0, night, p).lerp(cloud, p.clouded * 0.63);
    paletteMix(sky.zenith.value, 1, night, p).lerp(stone, p.clouded * 0.41);
    paletteMix(sky.glow.value, 2, night, p);
    paletteMix(fill.color, 3, night, p);
    paletteMix(fill.groundColor, 4, night, p);
    paletteMix(sun.color, 5, night, p);
    if (p.buio) {
      const f = p.inquietudine;
      const bruma = (0.36 + f * 0.56) * (1 - 0.7 * p.scarlet);
      sky.horizon.value.lerp(CIELO, bruma);
      sky.zenith.value.lerp(OMBRA, bruma * 0.74);
      sky.glow.value.lerp(BRINA, bruma * 0.7);
      fill.color.lerp(BRINA, bruma * 0.59);
      fill.groundColor.lerp(OMBRA, 0.36 + 0.46 * f);
      sun.color.lerp(BRINA, bruma * 0.73);
    }
    if (p.purple) {
      sky.horizon.value.lerp(palette[3][1], 0.63);
      fill.color.lerp(palette[6][2], 0.41);
      sun.color.lerp(palette[3][2], 0.38);
      const weather = this.weather.motes.material.uniforms;
      weather.colore.value.setHex(0xde91ff);
      weather.densita.value = 0.93;
    }
    if (p.mist) sky.horizon.value.lerp(palette[4][3], 0.44);
    const violet = smoothstep(night, 0.4, 0.82);
    const weight = 1 - 0.55 * violet - 0.18 * storm;
    let altSun = night < 0.15 ? lerp(42, 13, night / 0.15) : 13 - (night - 0.15) * 45.4;
    if (p.mode === 'menu') altSun += 1.1;
    polar(altSun, sky.astro.value);
    const dir = sky.lightdir.value;
    v.copy(dir);
    if (night < 0.15) {
      dir
        .set(0.154508, 0.669131, 0.726905)
        .lerp(sky.astro.value, smoothstep(night, 0.0, 0.15))
        .normalize();
      sky.astro.value.copy(dir);
    } else polar(Math.max(5.8, altSun) + violet * 30, dir);
    if (v.distanceToSquared(dir) > 0.000025 || this.ultimoDegrado !== degrado) {
      this.engine.touchShadow?.();
      this.ultimoDegrado = degrado;
    }
    const soft = night > 0.445 ? 2.12 : 1.85;
    if (sun.shadow) sun.shadow.radius = soft;
    const loss = 1 - 0.71 * blackout;
    sun.intensity =
      (3.32 - 1.36 * smoothstep(night, 0, 0.42) - 0.92 * violet) * weight * loss + lightning * 2.7;
    fill.intensity =
      (1.53 - 0.48 * smoothstep(night, 0, 0.42) - 0.29 * violet) * (1 - 0.19 * storm) * loss +
      lightning * 1.54;
    if (p.buio) {
      const f = p.inquietudine;
      const riparo = p.riparo ? 0.71 : 1;
      sun.intensity *= (1 - 0.18 * f) * (p.riparo ? 0.56 : 1);
      fill.intensity *= (0.84 - 0.31 * f) * riparo;
    }
    sky.meteo.value.set(time, night, storm, horror);
    sky.copertura.value = p.buio ? 0.47 + 0.36 * night : 0;
    sky.folgore.value = lightning;
    const angolo = 2.3999632 * this.weather.serial;
    sky.fronte.value.set(Math.cos(angolo), Math.sin(angolo));
    if (scene.fog) {
      scene.fog.color.copy(sky.horizon.value).lerp(ash, p.scarlet * 0.24);
      if (lightning > 0) scene.fog.color.lerp(flash, lightning * 0.6);
      scene.fog.density = p.haze;
    }
    for (const m of segni6 || []) m.emissiveIntensity = 0.014 + p.power * 0.67;
    if (wind) wind.value += dt * (2.64 * speed);
    const u = this.u;
    u.tempoLuco.value = time;
    u.notteLuco.value = night;
    u.rovinaLuco.value = damage;
    u.bagnatoLuco.value = Math.max(
      this.weather.sunken,
      storm * 0.88,
      p.buio ? 0.36 + 0.25 * p.inquietudine : 0,
    );
    u.rovescioLuco.value = p.weather === 'pioggia' ? 0.651 : p.weather === 'temporale' ? 1 : 0;
    u.energiaLuco.value = p.power;
    u.incuboLuco.value = horror;
    u.ventoLuco.value = speed;
    p.direction = dir;
    p.lightning = lightning;
    p.wet = u.bagnatoLuco.value;
    this.engine.gi?.update(p, true, p.quality);
    this.state = scene.userData.atmosfera = p;
    return p;
  }
  reset() {
    this.elapsed = 0;
    this.weather.reset();
    this.ruins.reset();
    this.update(0, { mode: 'day' });
  }
}
