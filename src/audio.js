// Paesaggio sonoro originale. Il sintetizzatore prepara brevi campioni
// monofonici in memoria. Le sorgenti nello spazio sono tutte in metri Three.js.
import * as T from 'three';

const TAU = Math.PI * 2,
  R = Math.random;
const range = (a, b) => a + (b - a) * R();
const unit = (n) => Math.min(1, Math.max(0, n));

export function surface(material) {
  const name = String(material?.name ?? material ?? '').toLowerCase();
  if (/ferro|metall|acciaio|arredo|rete|vernice auto|segnali|allumin|steel|metal/.test(name))
    return 'metal';
  if (/vetro|cristall|glass|serrament|vetrin/.test(name)) return 'glass';
  if (/legno|persian|porton|wood|parquet|tronco/.test(name)) return 'wood';
  if (/alberi|erb|campagna|campo|siepe|collin|grass|foglie|prato/.test(name)) return 'grass';
  if (/sentier|ghiaia|sabbia|dirt|gravel|terra battuta/.test(name)) return 'dirt';
  if (/torrenti|water|acqua/.test(name)) return 'water';
  if (/strad|parcheggi|asfalt|road|vernice|pitture/.test(name)) return 'road';
  if (/muratura|intonaco|cotto|laterizio|calce|brick|plaster/.test(name)) return 'brick';
  return 'stone';
}

function synth(ctx, kind, mat, weapon) {
  const sr = ctx.sampleRate;
  const len =
    {
      bell: 2.48,
      bird: 1.11,
      insects: 1.06,
      breath: 1.38,
      shot: 0.58,
      step: 0.3,
      land: 0.47,
      reload: 0.51,
      target: 0.47,
      swap: 0.53,
      vault: 0.47,
    }[kind] || 0.36;
  const buffer = ctx.createBuffer(1, Math.ceil(len * sr), sr);
  const a = buffer.getChannelData(0);
  // Oscillatore a inviluppo esponenziale e frequenza variabile.
  function note(start, dur, level, hz, end = hz, attack = 0.001, decay = 6) {
    const n = Math.floor(start * sr),
      count = Math.min(a.length - n, Math.floor(sr * dur));
    let phase = range(-0.6, 0.6),
      gain = level,
      f = (TAU * hz) / sr;
    const down = Math.exp(-decay / count),
      glide = Math.exp(Math.log(end / hz) / count);
    for (let i = 0; i < count; i++) {
      phase += f;
      a[n + i] += Math.sin(phase) * gain * Math.min(1, i / (attack * sr), (count - i) / (0.005 * sr));
      gain *= down;
      f *= glide;
    }
  }
  // Rumore filtrato su due frequenze di taglio, con attacco e coda propri.
  function noise(start, dur, level, lo, hi, attack = 0.0015, decay = 5.8) {
    const n = Math.floor(start * sr),
      count = Math.min(a.length - n, Math.floor(sr * dur));
    const b1 = 1 - Math.exp((-TAU * lo) / sr),
      b2 = 1 - Math.exp((-TAU * hi) / sr);
    let v = 0,
      u = 0,
      g = level,
      k = Math.exp(-decay / count);
    for (let i = 0; i < count; i++) {
      const white = R() * 2 - 1;
      v += (white - v) * b2;
      u += (white - u) * b1;
      a[n + i] += (v - u) * g * Math.min(1, i / (attack * sr), (count - i) / (0.012 * sr));
      g *= k;
    }
  }
  function snap(t, level, scale = 1) {
    noise(t, 0.049, 0.76 * level, 1100, 11200, 0.0004);
    note(t, 0.064, 0.14 * level, 1750 * scale, 1170 * scale);
    note(t + 0.003, 0.09, 0.23 * level, 560 * scale, 455 * scale);
    noise(t + 0.008, 0.042, 0.5 * level, 390, 5200);
  }
  function scuff(t, amount) {
    noise(t, 0.158, 0.46 * amount, 490, 3840, 0.024);
    noise(t + 0.018, 0.186, 0.26 * amount, 2150, 8460, 0.019, 4);
  }
  const resonators = {
    metal: [920, 2134, 3363, 5260],
    glass: [1510, 3472, 5260, 6270],
    wood: [199, 357, 681],
    stone: [545, 1130],
    brick: [457, 840],
    road: [304, 687],
    dirt: [194],
    grass: [137],
    water: [395, 770],
  };
  const impact = (t, strength) => {
    const long = mat === 'metal' || mat === 'glass';
    for (const [i, hz] of (resonators[mat] || resonators.stone).entries()) {
      note(
        t + i * 0.001,
        long ? 0.32 : 0.109,
        (strength * (long ? 0.18 : 0.125)) / (1 + i * 0.55),
        hz,
        hz * 0.982,
      );
    }
    if (mat === 'water') {
      noise(t, 0.27, 0.62 * strength, 620, 5420, 0.013);
      for (let i = 0; i < 7; ++i)
        note(t + R() * 0.12, 0.066, 0.073 * strength, range(280, 1180), range(1190, 2120));
    } else if (mat === 'dirt' || mat === 'grass') {
      scuff(t, 1.54 * strength);
      noise(t, 0.2, 0.8 * strength, 70, 540, 0.009);
      for (let i = 0; i < 16; i++)
        noise(
          t + R() * 0.106,
          range(0.01, 0.035),
          strength * range(0.08, 0.26),
          1400,
          mat === 'grass' ? 8200 : 4300,
          0.00065,
        );
    } else {
      noise(t, 0.083, strength * (mat === 'wood' ? 0.65 : 0.85), 310, mat === 'wood' ? 2470 : 7430, 0.0004);
      for (let i = 0; i < (long ? 4 : 9); i++)
        noise(t + 0.009 + R() * 0.102, 0.042, 0.24 * strength, 690, 6300, 0.0008);
    }
  };
  switch (kind) {
    case 'shot':
      // Due timbri distinti per le pulsazioni elettriche.
      snap(0, 0.8, weapon ? 1.27 : 0.81);
      noise(0, 0.053, 1.32, 640, 14300, 0.0003);
      noise(0.001, 0.203, 1.17, 80, 4700, 0.0017);
      noise(0.023, 0.5, 0.68, 80, 1050, 0.012);
      note(0, 0.047, 0.5, weapon ? 466 : 374, 124, 0.0007, 3.5);
      note(0.003, 0.32, 0.62, weapon ? 116 : 97, 43, 0.003, 6.3);
      note(0.004, 0.114, 0.168, weapon ? 2601 : 1370, weapon ? 496 : 254);
      note(0.015, 0.213, 0.132, weapon ? 987 : 524, weapon ? 340 : 160, 0.005);
      note(0.078, 0.294, 0.063, weapon ? 533 : 289, weapon ? 589 : 252, 0.009);
      break;
    case 'step':
    case 'land': {
      const landing = kind === 'land',
        s = landing ? 1.35 : 1;
      const toe = range(0.044, 0.069);
      note(0, 0.136, 0.28 * s, 137, 49, 0.003);
      noise(0.001, 0.17, 0.95 * s, 48, 650, 0.004);
      impact(0.006, 0.51 * s);
      noise(toe, 0.12, 0.58 * s, 90, 1540, 0.007);
      scuff(toe, 0.67 * s);
      // Fruscio della giacca e tintinnio degli accessori.
      scuff(0.11, 0.39 * s);
      if (landing || R() > 0.28) snap(0.103, 0.085 * s, 1.37);
      if (landing) {
        note(0.014, 0.361, 0.33, 79, 39, 0.005);
        noise(0.033, 0.322, 1.25, 42, 1220, 0.002);
        snap(0.115, 0.35);
        scuff(0.167, 1.36);
      }
      break;
    }
    case 'jump':
    case 'vault':
      scuff(0, 1.27);
      noise(0.007, 0.26, 0.62, 195, 1580, 0.018);
      snap(0.074, 0.34);
      if (kind === 'vault') {
        impact(0.106, 0.64);
        scuff(0.166, 1.04);
        snap(0.285, 0.21);
      }
      break;
    case 'ads':
      scuff(0, 0.31);
      noise(0.009, 0.074, 0.28, 330, 3420, 0.01);
      snap(0.043, 0.19, 0.65);
      break;
    case 'swap':
      scuff(0, 1.12);
      snap(0.036, 0.49, 0.73);
      noise(0.052, 0.25, 0.46, 200, 2630, 0.047);
      snap(0.168, 0.29, 1.22);
      break;
    case 'reload':
      snap(0, 0.7, 1.36);
      snap(0.043, 0.56, 0.65);
      noise(0.059, 0.173, 0.69, 740, 4520, 0.023);
      note(0.043, 0.23, 0.126, 498, 154, 0.014);
      snap(0.173, 0.31, 0.79);
      if (weapon === 2) {
        snap(0.289, 0.32, 1.48);
        note(0.278, 0.19, 0.07, 399, 116);
      }
      break;
    case 'insert':
      snap(0.001, 0.93, 0.72);
      note(0.007, 0.137, 0.23, 216, 96);
      noise(0.021, 0.103, 0.65, 360, 3800);
      snap(0.083, 0.42, 1.26);
      note(0.084, 0.19, 0.074, 550, 1130, 0.02);
      break;
    case 'ready':
      snap(0.008, 0.47, 0.95);
      note(0, 0.15, 0.076, 431, 993, 0.012);
      note(0.046, 0.25, 0.053, 1370, 1380, 0.009);
      break;
    case 'dry':
      snap(0.001, 0.47, 1.7);
      note(0.026, 0.12, 0.1, 302, 193);
      break;
    case 'clink':
      noise(0, 0.018, 0.34, 2240, 9580, 0.00032);
      note(0, 0.172, 0.163, 2641, 2631, 0.00068);
      note(0.002, 0.105, 0.119, 4274, 4266, 0.00066);
      note(0.009, 0.12, 0.072, 1701, 1676, 0.001);
      break;
    case 'hit':
      impact(0, 0.94);
      noise(0.003, 0.19, 0.39, 80, 1140);
      break;
    case 'target':
      snap(0, 0.47, 1.42);
      note(0.002, 0.31, 0.218, 1196, 1180);
      note(0.034, 0.41, 0.167, 1772, 1760);
      note(0.035, 0.125, 0.078, 2440, 2413);
      break;
    case 'ui':
      note(0, 0.09, 0.095, 919, 713);
      snap(0.004, 0.104, 1.9);
      break;
    case 'interact':
      snap(0, 0.48, 0.49);
      scuff(0.018, 0.65);
      note(0.017, 0.279, 0.13, 371, 368);
      note(0.094, 0.252, 0.096, 554);
      break;
    case 'breath':
      for (const [t, hi] of [
        [0, 2200],
        [0.49, 1540],
      ]) {
        noise(t, 0.485, 0.45, 412, hi, 0.172, 2.86);
        noise(t + 0.038, 0.571, 0.51, 79, 539, 0.108, 3.15);
        noise(t + 0.064, 0.446, 0.193, 1350, 3400, 0.143, 3.22);
      }
      break;
    case 'bird': {
      const hz = range(1830, 2940);
      note(0.01, 0.2, 0.204, hz * 0.85, hz * 1.08, 0.029, 2);
      note(0.18, 0.083, 0.122, hz * 1.11, hz * 0.95, 0.009, 1.74);
      for (let i = 0; i < 3; i++)
        note(0.399 + i * 0.099, 0.089, 0.14, hz * 0.78, hz * range(1.07, 1.32), 0.014, 1.92);
      break;
    }
    case 'insects':
      for (let i = 0; i < 14; i++) {
        const t = 0.014 + i * 0.043;
        note(t, 0.024, 0.047, 4410, 4475, 0.004, 1.63);
        noise(t, 0.026, 0.059, 3910, 7130, 0.006, 3);
      }
      break;
    case 'bell':
      for (const [i, hz] of [233, 469, 562, 711, 932, 1252, 1619, 2212].entries())
        note(0.01, 2.4, 0.16 / (1 + 0.11 * i), hz, hz * 0.999, 0.003, 4.6 + i * 0.38);
      break;
  }
  // Margine prima del compressore per sovrapporre più voci.
  for (let i = 0; i < a.length; i++) a[i] = a[i] / (1 + 0.62 * Math.abs(a[i]));
  return buffer;
}

export function createAudio() {
  let ctx,
    master,
    ambience,
    fx,
    room,
    square,
    outdoors,
    stereoBed,
    paused = false;
  const levels = [0.85, 0.62, 0.84],
    pool = new Map(),
    voices = new Set();
  let nextBird = 0.57,
    nextBell = 8.6,
    nextBreath = 0,
    exertion = 0,
    foot = -1,
    inside = 0,
    lastSpeed = 0;
  const look = new T.Vector3(),
    up = new T.Vector3(),
    place = new T.Vector3(),
    perch = new T.Vector3();
  const gain = (v, to) => {
    const n = ctx.createGain();
    n.gain.value = v;
    n.connect(to);
    return n;
  };
  const smooth = (p, v, t = 0.05) => p.setTargetAtTime(v, ctx.currentTime, t);
  function volume(a, b, c) {
    [a, b, c].forEach((value, i) => {
      if (Number.isFinite(value)) levels[i] = unit(value);
    });
    if (ctx) {
      smooth(master.gain, levels[0]);
      smooth(ambience.gain, levels[1]);
      smooth(fx.gain, levels[2]);
    }
  }
  function spatial(pos, dist = 6, rolloff = 1) {
    const p = ctx.createPanner();
    p.distanceModel = 'inverse';
    p.panningModel = 'equalpower';
    p.refDistance = dist;
    p.rolloffFactor = rolloff;
    if (p.positionX) {
      p.positionX.value = pos.x;
      p.positionY.value = pos.y;
      p.positionZ.value = pos.z;
    } else p.setPosition(pos.x, pos.y, pos.z);
    return p;
  }
  function wind(seconds, cutoff) {
    const sr = ctx.sampleRate,
      n = Math.ceil(seconds * sr),
      b = ctx.createBuffer(1, n, sr);
    const a = b.getChannelData(0),
      k = 1 - Math.exp((-TAU * cutoff) / sr);
    let lo = 0,
      hi = 0,
      gust = 0;
    for (let i = 0; i < n; i++) {
      const w = 2 * R() - 1;
      lo += k * (w - lo);
      hi += 0.008 * (w - hi);
      gust += 0.000045 * (w - gust);
      a[i] =
        (lo - hi) *
        (0.7 + Math.min(1, 85 * Math.abs(gust))) *
        Math.min(1, i / (sr * 0.23), (n - i) / (sr * 0.23));
    }
    return b;
  }
  function loop(buffer, g, rate, pan) {
    const l = ctx.createBufferSource();
    l.loop = true;
    l.buffer = buffer;
    l.playbackRate.value = rate;
    pan.connect(outdoors);
    l.connect(gain(g, pan));
    l.start();
  }
  function init() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' });
    master = gain(levels[0], ctx.destination);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 8;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.132;
    comp.connect(master);
    ambience = gain(levels[1], comp);
    fx = gain(levels[2], comp);
    outdoors = gain(1, ambience);
    // Riflessioni ampie fra i palazzi. Il locale ha invece una risposta stereo corta.
    square = gain(0.205, comp);
    room = gain(0, comp);
    const far = ctx.createBiquadFilter();
    far.type = 'lowpass';
    far.frequency.value = 2130;
    fx.connect(far);
    for (const [ms, stereo, level] of [
      [0.108, -0.63, 0.69],
      [0.183, 0.51, 0.43],
      [0.334, 0.06, 0.192],
    ]) {
      const delay = ctx.createDelay(1);
      delay.delayTime.value = ms;
      const p = ctx.createStereoPanner();
      p.pan.value = stereo;
      far.connect(delay);
      delay.connect(p);
      p.connect(gain(level, square));
    }
    const con = ctx.createConvolver(),
      ir = ctx.createBuffer(2, Math.round(0.55 * ctx.sampleRate), ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const a = ir.getChannelData(ch);
      for (let i = 351; i < a.length; i++) a[i] = (R() - 0.5) * Math.pow(1 - i / a.length, 5.7);
    }
    con.buffer = ir;
    fx.connect(con);
    con.connect(room);
    stereoBed = gain(0.94, outdoors);
    const f = wind(4.72, 310),
      leaves = wind(3.53, 2850);
    for (const side of [-0.74, 0.74]) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = side;
      pan.connect(stereoBed);
      const l = ctx.createBufferSource();
      l.buffer = f;
      l.loop = true;
      l.playbackRate.value = side > 0 ? 0.942 : 1.071;
      l.connect(gain(0.15, pan));
      l.start(0, side > 0 ? 1.71 : 0.16);
    }
    loop(leaves, 0.046, 1.03, spatial({ x: 83, y: 10, z: -147 }, 9, 0.8));
    loop(leaves, 0.055, 0.84, spatial({ x: 46, y: 10, z: -99 }, 13, 0.8));
    loop(leaves, 0.067, 0.63, spatial({ x: -89, y: -2, z: 72 }, 25, 0.6));
    // Prepariamo la coda lunga della campana prima del primo rintocco.
    const prepareBell = () => {
      if (ctx && !pool.has('bell/stone/0/0')) pool.set('bell/stone/0/0', synth(ctx, 'bell', 'stone', 0));
    };
    if (globalThis.requestIdleCallback) globalThis.requestIdleCallback(prepareBell, { timeout: 4400 });
    else setTimeout(prepareBell, 120);
  }
  function unlock() {
    if (!ctx) {
      try {
        init();
      } catch {
        ctx = null;
        return;
      }
    }
    paused = false;
    if (ctx && ctx.state !== 'running') return ctx.resume().catch(() => {});
  }
  function suspend(flag = true) {
    paused = !!flag;
    if (!ctx || ctx.state === 'closed') return;
    if (paused) {
      for (const voice of voices) voice.stop();
      return ctx.suspend().catch(() => {});
    }
    return ctx.resume().catch(() => {});
  }
  function play(kind, data = {}) {
    if (!ctx || paused || ctx.state === 'closed') return;
    const ambient = kind === 'bird' || kind === 'insects' || kind === 'bell';
    const feet = kind === 'land' || kind === 'step',
      mat = feet || kind === 'hit' || kind === 'vault' ? surface(data.material) : 'stone';
    const w = kind === 'reload' && data.empty ? 2 : kind === 'shot' && data.weapon ? 1 : 0;
    const intensity = Number.isFinite(data.intensity) ? unit(data.intensity) : 1;
    const variant = kind === 'bell' || kind === 'ui' ? 0 : Math.floor(R() * 3);
    const key = [kind, mat, w, variant].join('/');
    if (!pool.has(key)) pool.set(key, synth(ctx, kind, mat, w));
    const src = ctx.createBufferSource();
    src.buffer = pool.get(key);
    src.playbackRate.value =
      kind === 'bell'
        ? 1
        : kind === 'breath'
          ? 0.858 + 0.38 * intensity
          : kind === 'bird'
            ? range(0.82, 1.21)
            : range(0.959, 1.049);
    const strength =
      {
        shot: 0.93,
        step: 0.57,
        jump: 0.77,
        ads: 0.69,
        hit: 0.77,
        target: 0.69,
        land: 0.75,
        swap: 0.86,
        breath: 0.965,
        ui: 0.64,
        bird: 0.43,
        insects: 0.32,
        bell: 0.61,
      }[kind] ?? 0.74;
    const output = ambient ? outdoors : fx;
    let pan;
    if (data.position && Number.isFinite(data.position.x + data.position.y + data.position.z)) {
      pan = spatial(
        data.position,
        kind === 'bell' ? 36 : ambient ? 7 : kind === 'target' ? 13 : 5,
        ambient ? 0.77 : 0.5,
      );
    } else if (feet || kind === 'swap' || kind === 'reload') {
      pan = ctx.createStereoPanner();
      if (feet) foot *= -1;
      pan.pan.value = feet ? foot * 0.147 : 0.16;
    }
    if (pan) pan.connect(output);
    const vol = gain(strength * intensity * range(0.93, 1.03), pan || output);
    src.connect(vol);
    if (voices.size >= 44) {
      const oldest = voices.values().next().value;
      oldest.stop();
      voices.delete(oldest);
    }
    voices.add(src);
    src.onended = () => {
      voices.delete(src);
      src.disconnect();
      vol.disconnect();
      pan?.disconnect();
    };
    src.start();
  }
  function update(dt, s, cam) {
    if (!ctx || paused) return;
    dt = Math.min(0.12, Math.max(0, dt));
    const l = ctx.listener;
    cam.getWorldPosition(place);
    cam.getWorldDirection(look);
    up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    if (l.positionX) {
      l.positionX.value = place.x;
      l.positionY.value = place.y;
      l.positionZ.value = place.z;
      l.forwardX.value = look.x;
      l.forwardY.value = look.y;
      l.forwardZ.value = look.z;
      l.upX.value = up.x;
      l.upY.value = up.y;
      l.upZ.value = up.z;
    } else {
      l.setPosition(place.x, place.y, place.z);
      l.setOrientation(look.x, look.y, look.z, up.x, up.y, up.z);
    }
    const roomMix = unit(+s.indoor || 0),
      speed = unit(s.speed || 0);
    if (Math.abs(roomMix - inside) > 0.024) {
      inside = roomMix;
      smooth(room.gain, 0.42 * inside, 0.12);
      smooth(square.gain, 0.205 * (1 - inside), 0.1);
      smooth(outdoors.gain, 1 - 0.78 * inside, 0.18);
    }
    if (Math.abs(speed - lastSpeed) > 0.045) {
      lastSpeed = speed;
      smooth(stereoBed.gain, 0.94 + 0.88 * speed * speed, 0.125);
    }
    const demand = unit(s.sprint || 0) * unit(speed * 1.85);
    exertion += (demand - exertion) * (1 - Math.exp(-dt * (demand > exertion ? 0.81 : 0.35)));
    nextBreath -= dt;
    if (exertion > 0.117 && nextBreath <= 0) {
      play('breath', { intensity: exertion * 0.82 });
      nextBreath = 1.77 - 0.75 * exertion + range(-0.069, 0.06);
    }
    nextBird -= dt;
    nextBell -= dt;
    if (nextBird < 0) {
      const a = TAU * R(),
        d = range(9, 32);
      perch.copy(place);
      perch.x += d * Math.sin(a);
      perch.z += d * Math.cos(a);
      perch.y += range(3, 8);
      play(s.evening ? 'insects' : 'bird', { position: perch });
      nextBird = s.evening ? range(1.2, 3.4) : range(2.7, 7.8);
    }
    if (nextBell <= 0) {
      play('bell', { position: { x: 132, y: 27, z: -89 } });
      nextBell = range(65, 133);
    }
  }
  return { unlock, volume, suspend, update, play };
}
