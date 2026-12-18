import { MathUtils, Quaternion } from 'three';
import { Posa, wrap, expFade, angle, windowed, ossa, smooth, saturate } from './Archivio.js';
import { V, Appoggi, passo } from './Appoggi.js';
import { stabilizza } from './Locomozione.js';
import { azione } from './RegoleOrda.js';
import { GESTO, BATTUTA } from '../sistemi/Contatto.js';
import { bestia } from './Morsi.js';

const { max, min, sin, cos, exp, abs, PI, hypot, floor } = Math;
const { clamp, lerp } = MathUtils;
const x = V(1),
  y = V(0, 1),
  z = V(0, 0, 1),
  v = V(),
  u = V(),
  b = V(),
  w = V(),
  target = V(),
  pole = V();
const Q = new Quaternion(),
  tau = 2 * PI;
const studio = new Posa(),
  ref = new Posa();
const move = new Set(['hunt', 'drag', 'rush', 'charge']);
const forward = (p, rad, axis = x, mask = ossa.busto, j = 0) =>
  p.ruota(Q.setFromAxisAngle(axis, rad), mask, j);
function reach(p, i, alpha, tx, ty, tz, side = 0.8, down = -0.51, back = -0.77) {
  if (alpha < 0.00001) return;
  target.copy(p.v[8 + i]).lerp(v.set(tx, ty, tz), min(1, alpha));
  p.arto(i, false, target, pole.set((i ? 1 : -1) * side, down, back));
}
// Gamba in flessione o distesa nel verso del baricentro, punta orientata dopo l'IK.
function step(p, i, tx, ty, tz, spread = 0, bend = 1) {
  const q = p.v,
    d = i ? 1 : -1;
  p.arto(i, true, target.set(tx, ty, tz), pole.set(d * spread, -0.17, bend));
  q[16 + i].copy(q[14 + i]).add(v.set(0.032 * d, -0.044, 0.17));
}
function shift(p, side, bow, drop, torque = 0) {
  const r = p.root;
  r.x += side;
  r.y -= drop;
  forward(p, bow);
  forward(p, -side * 2.1, z);
  forward(p, torque, y);
}
function limbs(p, a) {
  const q = p.v,
    r = q[0],
    width = a.size;
  for (let i = 0; i < 2; i++) {
    // La maglia può allargarsi senza alterare la lunghezza delle braccia.
    const side = i ? 1 : -1;
    u.subVectors(q[i + 4], q[1]).multiplyScalar(width - 1);
    q[4 + i].add(u);
    q[6 + i].add(u);
    q[8 + i].add(u);
    q[10 + i].x *= 1 + (width - 1) * 0.62;
    const ow = q[8 + i],
      sh = q[4 + i];
    const free = min(0.33, width * 0.196);
    // Evita che avambraccio e dita taglino il petto passando da un gesto a un altro.
    if (ow.y < sh.y + 0.032 && ow.y > -0.12 && abs(ow.z - sh.z) < 0.164 && ow.x * side < free) {
      ow.z += smooth((free - ow.x * side) / 0.15) * max(0, sh.z + 0.182 - ow.z);
    }
    if (ow.y + r.y < 0.081) ow.y = 0.081 - r.y;
    if (a.body.removed[2 + i]) continue;
    pole.subVectors(q[i + 6], sh);
    if (pole.lengthSq() < 1e-6) pole.set(side, -0.47, -0.62);
    p.arto(i, false, ow, pole);
  }
}
function personal(p, a, m, t, phase) {
  const h = a.type,
    k = sin(phase),
    c = cos(phase),
    side = m.bias;
  if (a.boss) return;
  switch (h) {
    case 0:
      shift(p, 0.031 * side + 0.018 * k, 0.082, 0.025, 0.125 * side);
      break;
    case 1:
      shift(p, 0.018 * c, 0.15 + (a.rush ? 0.17 : 0), 0.026, -0.27 * k);
      reach(p, 1, 0.52, 0.32, 0.31 - 0.3 * c, 0.22 - 0.49 * c);
      break;
    case 2:
      shift(p, 0.047 * k, 0.031, 0.046 + 0.021 * abs(k), 0.041 * k);
      for (let i = 0; i < 2; i++)
        reach(p, i, 0.58, (i ? 1 : -1) * 0.388, -0.081, 0.21 + (i ? -0.15 : 0.15) * c, 0.4);
      break;
    case 4:
      shift(p, 0.01 * side, 0.071 + 0.113 * sin(t * 3), 0.043);
      reach(p, 0, 0.633, -0.098, 0.427, 0.317);
      reach(p, 1, 0.34, 0.259, 0.51, 0.333);
      break;
    case 6:
      shift(p, -0.021, 0.166, 0.064, 0.063);
      reach(p, 1, 0.82, 0.31, 0.183, 0.442 + 0.096 * k, 0.25);
      break;
    case 7:
      shift(p, 0.083 * sin(phase + 0.4), -0.096, 0.108 + 0.033 * k, 0.09 * c);
      for (let i = 0; i < 2; i++) reach(p, i, 0.56, (i ? 1 : -1) * 0.54, 0.221, 0.195);
      break;
    case 8: {
      const snap = Math.tanh(sin(phase * 1.43) * 6.5);
      shift(p, 0.039 * snap, 0.19, 0.118, 0.34 * snap);
      forward(p, -0.39 * snap, y, ossa.capo, 1);
      break;
    }
    case 9:
      shift(p, -0.024 * k, 0.052, 0.05, 0.16 * c);
      for (let i = 0; i < 2; i++)
        reach(p, i, 0.6, (i ? 1 : -1) * (0.414 + 0.17 * k), 0.415 + 0.251 * c, 0.354);
      break;
    case 10: {
      const load = 1 - smooth((a.howl - 0.04) / 0.35);
      shift(p, 0.024 * k, 0.14 + load * 0.316, 0.107 + load * 0.226, -0.17 * c);
      if (load > 0) for (let i = 0; i < 2; i++) reach(p, i, load, (i ? 1 : -1) * 0.342, 0.109, -0.225);
      break;
    }
    case 11:
      shift(p, 0, -0.076, 0.021, 0.051 * sin(t));
      reach(p, 1, 0.94, 0.058, 0.767 + 0.115 * c, 0.23, 0.93);
      reach(p, 0, 0.96, -0.086, 0.468 + 0.145 * c, 0.31, 0.97);
      break;
    case 12:
      shift(p, -0.064 * sin(phase - 0.69), -0.053, 0.088 + 0.032 * abs(c), -0.19 * k);
      reach(p, 0, 0.72, -0.158, 0.194, 0.318);
      reach(p, 1, 0.89, 0.163, 0.122, 0.274);
      break;
    case 13:
      shift(p, -0.026, 0.161, 0.092, -0.216);
      reach(p, 1, 0.48, 0.426, 0.428, 0.664);
  }
}
// Gambe risolte dal bacino, polsi sul suolo o sull'intonaco. Il risveglio
// trasferisce il peso sui piedi prima di ridare velocità all'infetto.
function riposo(p, a, m) {
  const k = a.riposo,
    alpha = smooth(a.pesoRiposo);
  if (!alpha || !k || k === 6) return;
  const q = p.v,
    r = p.root,
    bias = m.bias,
    sec = a.age;
  const seduto = k === 3,
    inginocchiato = k === 4,
    muro = k === 2,
    osserva = k === 5;
  const lato = bias > 0 ? 1 : -1,
    respiro = sin(sec * 1.64 + a.seed);
  const gomito = muro ? max(0.167, (a.riparo || 0.309) / a.scale - 0.045) : 0.28;
  ref.copia(p);
  r.set(
    0.028 * bias,
    seduto ? 0.168 : inginocchiato ? 0.48 : muro ? 0.742 : osserva ? 0.85 : 0.799,
    muro ? -0.014 : seduto ? -0.182 : -0.027,
  );
  const arco = muro ? -0.167 : seduto ? 0.117 : inginocchiato ? 0.242 : osserva ? 0.087 : 0.286;
  q[1].set((muro ? 0.072 : 0.042) * lato, 0.467 + 0.006 * respiro, arco);
  q[1].setLength(0.493 + 0.006 * respiro);
  q[2].copy(q[1]).add(v.set(0.036 * lato, osserva ? 0.202 : 0.139, osserva ? 0.076 : 0.159));
  q[3]
    .copy(q[2])
    .add(
      v.set((osserva ? 0.012 : 0.04) * sin(sec * 0.86), osserva ? -0.018 : -0.147, osserva ? 0.152 : 0.065),
    );
  if (a.wake) {
    const alza = windowed(1 - a.wake / 0.66, 0, 0.14, 0.41, 0.83);
    forward(p, -0.97 * alza, x, ossa.capo, 1);
    r.z += 0.08 * alza;
  }
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1,
      aperto = d === lato;
    q[4 + i].copy(q[1]).add(v.set(0.187 * d, 0.039 * d * lato, 0.01 * d));
    q[10 + i].set(0.095 * d, 0, 0);
    if (seduto) {
      p.arto(
        i,
        true,
        target.set(d * 0.213, 0.099 - r.y, aperto ? 0.788 : 0.421),
        pole.set(d * 0.27, 1, 0.18),
      );
      q[16 + i].copy(q[14 + i]).add(v.set(0.073 * d, aperto ? 0.11 : -0.044, 0.123));
      reach(p, i, 1, d * 0.281, aperto ? 0.037 : -0.063, aperto ? 0.271 : -0.078, 1, 0.62, -0.61);
    } else if (inginocchiato) {
      if (aperto) {
        step(p, i, d * 0.134, 0.088 - r.y, 0.44, 0.14, 0.92);
        reach(p, i, 1, d * 0.175, 0.096, 0.442);
      } else {
        step(p, i, d * 0.152, 0.102 - r.y, -0.383, 0.11, 1.04);
        q[16 + i].copy(q[14 + i]).add(v.set(d * 0.017, -0.041, -0.172));
        reach(p, i, 1, d * 0.282, -0.219, 0.247);
      }
    } else {
      step(
        p,
        i,
        d * (osserva ? 0.154 : 0.187),
        0.093 - r.y,
        (muro ? 0.287 : 0.019) + d * 0.096,
        0.22,
        0.96,
      );
      if (muro && aperto) reach(p, i, 1, d * 0.356, 0.124, -gomito - r.z, 1, 0.46, 0.72);
      else if (osserva && aperto) reach(p, i, 1, d * 0.124, 0.49, 0.288, 1, -0.48, -0.67);
      else reach(p, i, 1, d * (0.231 + 0.014 * respiro), -0.17, arco * 0.89 + 0.051 * d, 0.7, -0.5, -1);
    }
  }
  if (alpha < 1) p.interpola(ref, 1 - alpha).ricomponi();
}

function carrera(p, a, m, g, t) {
  const n = g.n,
    k = sin(t * tau),
    d = n % 2 ? 1 : -1,
    a0 = n % 5;
  const tilt = d * (0.017 + 0.014 * (n % 3));
  const fast = g.mode === 'charge',
    stiff = g.mode === 'drag';
  const lurch = fast ? sin(t * tau * 2) * 0.14 : 0;
  const pitch = fast ? 0.244 + lurch : stiff ? 0.089 : 0.139;
  shift(
    p,
    tilt * (0.65 + k * 0.38),
    pitch * (0.73 + ((0.13 * n) % 1)),
    stiff ? 0.021 : 0.012,
    tilt * 2.07 + 0.093 * k,
  );
  const amp = fast ? 0.14 : stiff ? 0.087 : 0.113;
  const wave = cos(t * tau + tilt * 12),
    side = d === 1 ? 1 : 0;
  if (a0 === 0) reach(p, side, 0.56, 0.285 * d, 0.43 + amp * k, 0.631 - 0.115 * wave);
  if (a0 === 1) reach(p, 1 - side, 0.62, -0.44 * d, 0.25 + amp * k, 0.527 + 0.12 * wave);
  if (a0 === 2) reach(p, side, 0.67, 0.26 * d, -0.066, 0.182 - 0.13 * wave, 0.8);
  if (a0 === 3) reach(p, side, 0.61, 0.365 * d, 0.19 + 0.22 * k, -0.038 + 0.34 * wave);
  if (a0 === 4) reach(p, 1 - side, 0.614, -0.143 * d, 0.467 - 0.083 * k, 0.248 + 0.143 * wave);
  if (n >= 5) forward(p, 0.154 * d, y, ossa.capo, 1);
  if (n >= 10) reach(p, 1, 0.5, 0.182, 0.61, 0.251);
}
// Peso dell’attacco. L'instant d'extension est le même que le test de portée dans ZombieManager.
function strike(p, g, t, a, m) {
  const n = g.n,
    hold = g.mode === 'grab',
    bite = a.bite || (!hold && (n === 4 || n === 13 || n === 18));
  const recoil = windowed(t, 0, 0.26, 0.29, 0.469),
    snap = windowed(t, 0.25, 0.485, hold ? 0.71 : 0.56, 0.998);
  const follow = windowed(t, 0.515, 0.694, 0.72, 1);
  const head = a.bite || n === 13;
  const side = a.armLoss ? +!a.body.removed[3] : n % 2;
  const d = side ? 1 : -1,
    strong = n % 4;
  const drag = 0.083 * follow * (hold ? 1 : 0);
  p.root.z += snap * (bite ? 0.183 : 0.087) - recoil * 0.077 - drag;
  shift(
    p,
    0.064 * d * (snap - recoil),
    snap * (bite ? 0.56 : 0.271) - 0.163 * recoil,
    0.055 * snap + 0.04 * recoil,
    d * (0.383 * recoil - 0.39 * snap - 0.19 * follow),
  );
  if (!hold && n >= 10) {
    shift(p, -d * 0.079 * recoil, -snap * 0.133, 0.046 * follow, 0.337 * d * follow);
    reach(p, 1 - side, recoil, -0.18 * d, 0.637, 0.416);
  }
  if (bite) forward(p, (head ? 0.39 : -0.23) * snap - 0.134 * recoil, x, ossa.capo, 1);
  const sweep = n % 5 === 1 || n === 8 || n === 19;
  const low = n === 7 || n === 17 || (hold && (n === 1 || n === 5));
  const both = hold || n === 2 || n === 9 || n === 12 || n === 14;
  const ty = (low ? 0.098 : n === 5 ? 0.693 : n === 14 ? 0.314 : 0.486) + ((n % 3) - 1) * 0.073;
  for (let i = 0; i < 2; i++) {
    if (a.body.removed[2 + i]) continue;
    const r = i ? 1 : -1,
      leading = i === side;
    const weight = leading || both ? 1 : 0.31;
    const out = hold ? 0.33 + 0.09 * (strong % 3) : sweep ? 0.57 : 0.319;
    const arc = sin(PI * windowed(t, 0.17, 0.494, 0.5, 1));
    const elbow = n === 16;
    reach(p, i, recoil * weight, r * (out + 0.12), low ? -0.015 : 0.65 - 0.09 * (strong % 3), -0.148);
    const sideEnd = hold
      ? max(0.085, out - 0.3 * follow - 0.06 * snap)
      : sweep
        ? -0.165
        : strong === 0
          ? 0.155
          : 0.25;
    const fz = hold ? 0.93 - 0.463 * follow : elbow ? 0.302 : bite ? 0.49 : 0.938;
    reach(
      p,
      i,
      snap * weight,
      r * (sideEnd + 0.112 * arc),
      ty + (low ? -0.23 : 0.24) * arc - 0.181 * follow,
      fz,
      elbow ? 1.41 : 0.711,
      elbow ? 0.14 : -0.42,
      elbow ? 0.762 : -0.87,
    );
    if (!leading && !both) reach(p, i, snap * 0.57, r * 0.413, 0.199, -0.085);
    if (hold) reach(p, i, follow * 0.63, r * 0.145, 0.329 + 0.051 * (n % 4), 0.354);
    if (bite && !a.bite) reach(p, i, snap * 0.76, r * 0.262, 0.244 + 0.103 * r, 0.593);
  }
}

// Appoggi alternativi per gli infetti a terra. Il polso in trazione arretra
// della distanza coperta dal bacino nella stessa frazione del passo.
function crawl(p, g, t, a, m, low) {
  const n = g.n,
    spider = a.type === 3 || (n === 2 && !a.crawl),
    rate = spider ? 0.444 : 0.175;
  const S = sin(t * tau),
    C = cos(t * tau),
    scuttle = spider ? 0.156 : 0.037;
  const q = p.v,
    r = q[0],
    d = n % 2 ? 1 : -1;
  const sign = n === 3 ? -1 : 1,
    cold = a.sleep;
  const h = cold ? 0.142 : rate + (n === 9 ? 0.065 : n === 8 ? -0.043 : 0) + 0.023 * C + 0.012 * S;
  r.set(0.029 * S + d * 0.04 * (n === 5), h, -0.126);
  q[1].set(0.039 * S, (cold ? -0.008 : spider ? -0.027 : 0.094) + 0.022 * C, 0.476);
  q[2].set(0.058 * S, cold ? 0.013 : spider ? 0.109 : 0.203, 0.676);
  q[3].copy(q[2]).add(v.set(-0.06 * S, cold ? -0.106 : -0.04, 0.12));
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    q[4 + i].copy(q[1]).add(v.set(side * 0.193, 0.05 * S * side, -0.044 * side * C));
    const tick = wrap(t + (n === 4 ? 0.115 * i : n === 7 ? 0.384 * i : 0.5 * i)),
      lift = saturate((tick - 0.466) / 0.534);
    const span = n === 1 ? 0.546 : n === 6 ? 0.254 : n === 7 ? 0.617 : 0.397;
    const motion = tick < 0.466 ? 0.5 - tick / 0.466 : smooth(lift) - 0.5;
    const hand = spider ? 0.393 : 0.291;
    let tx = side * (hand + (n === 1 ? 0.14 : n === 3 && side > 0 ? -0.076 : 0) + scuttle * sin(PI * lift));
    const ty = -r.y + 0.088 + (cold ? 0 : sin(PI * lift) * (spider ? 0.235 : n === 9 ? 0.194 : 0.126));
    const tz = 0.634 + motion * span + sign * 0.081 * side * (n === 3 || n === 6);
    reach(p, i, 1, tx, ty, cold ? 0.397 : tz, 1, 0.29, -1.31);
    const leg = wrap(t + 0.5 * i + 0.49);
    const open = spider ? 0.41 : n === 5 ? 0.339 : 0.098;
    const toeHeight = -h + 0.096 + (spider ? 0.163 : 0.027) * sin(PI * saturate((leg - 0.45) / 0.55));
    step(
      p,
      i,
      side * (open + 0.072),
      toeHeight,
      spider ? -0.375 + 0.189 * cos(leg * tau) : -0.753 + 0.064 * side * S,
      spider ? 1.4 : 1,
      spider ? 0.281 : -0.27,
    );
    q[16 + i].copy(q[14 + i]).add(v.set(side * 0.058, -0.056, -0.154));
  }
  if (a.sleep) forward(p, -0.957, z, ossa.capo, 1);
  if (low && a.swing) strike(p, bestia.strike[a.bite ? 4 : a.attackStyle], 1 - a.swing, a, m);
}
// L'asse di caduta ruota attorno a un punto sull'anca. L'inclinazione è distinta
// dallo spostamento nel quartiere, deciso dal motore fisico.
// L'anticipo e il recupero appartengono alla clip. Solo nella finestra
// di contatto torace, peso e polsi seguono la mira registrata dal server.
function carica(p, a, q) {
  const t = 1 - a.swing,
    prende = q.tipo === GESTO.presa,
    morde = q.tipo === GESTO.morso;
  const scala = q.tipo === GESTO.scala;
  const corpo = p.v,
    r = p.root,
    d = q.mano ? 1 : -1;
  const l = windowed(t, 0.222, BATTUTA.contatto - 0.031, prende && q.esito === 1 ? 0.645 : 0.552, 0.848);
  const vuoto = q.esito === 2 ? windowed(t, BATTUTA.contatto, 0.706, 0.766, 0.985) : 0;
  if (vuoto > 0) {
    shift(p, 0.043 * vuoto * d, 0.177 * vuoto, 0.068 * vuoto, -0.267 * d * vuoto);
    reach(p, q.mano, vuoto, 0.495 * d, -0.158, 0.456, 1.31, -0.16, 0.356);
  }
  if (!l) return;
  const basso = a.crawl || a.type === 3 || a.type === 5;
  if (!scala && !basso) {
    // Trasferimento del baricentro verso la spalla anteriore.
    const inginocchiato = 1 - smooth((q.h - 0.397) / 0.916);
    const avanti = smooth((q.z - 0.329) / 0.541);
    const lean = 0.27 + 0.664 * inginocchiato + 0.214 * avanti + (morde ? 0.273 : 0);
    r.z = lerp(r.z, 0.042 + 0.146 * avanti + (morde ? 0.126 : 0), l);
    r.x = lerp(r.x, q.x * 0.31 - d * 0.027, l);
    r.y = lerp(r.y, 0.862 - 0.382 * inginocchiato, l);
    v.copy(corpo[1]).normalize();
    u.set(q.x * 0.235, cos(lean), sin(lean)).normalize();
    u.lerpVectors(v, u, l).normalize();
    p.ruota(Q.setFromUnitVectors(v, u), ossa.busto);
    // Il braccio guida la rotazione della linea delle spalle.
    v.subVectors(corpo[5], corpo[4]).normalize();
    // Vettore laterale ortogonale all'asse del petto.
    b.copy(corpo[1]).normalize();
    u.set(1, 0, prende ? 0 : d * 0.481)
      .projectOnPlane(b)
      .normalize();
    u.lerpVectors(v, u, l).normalize();
    if (v.dot(u) > 0.01) p.ruota(Q.setFromUnitVectors(v, u), ossa.braccia, 1);
    if (morde) {
      v.subVectors(corpo[2], corpo[1]).normalize();
      u.set(q.x - r.x, q.h - r.y, q.z - r.z)
        .sub(corpo[1])
        .normalize();
      u.lerpVectors(v, u, l).normalize();
      p.ruota(Q.setFromUnitVectors(v, u), ossa.capo, 1);
    }
  }
}
function afferra(p, a, q) {
  if (q.tipo === GESTO.morso) return;
  const t = 1 - a.swing,
    prende = q.tipo === GESTO.presa;
  const alpha = windowed(
    t,
    0.279,
    BATTUTA.contatto - 0.02,
    prende && q.esito === 1 ? 0.641 : 0.55,
    q.esito === 2 ? 0.736 : 0.836,
  );
  for (let i = 0; i < 2; i++) {
    if (a.body.removed[i + 2] || (!prende && i !== q.mano)) continue;
    const presa = prende ? (i ? 0.133 : -0.133) : 0;
    reach(p, i, alpha, q.x + presa - p.root.x, q.h - p.root.y, q.z - p.root.z, 0.61, -0.48, -0.62);
  }
}
function tumble(p, n, f, end = false) {
  const i = n % 4,
    k = floor(n / 4),
    d = i === 3 ? -1 : 1;
  const back = i === 1,
    az = i >= 2;
  const h = smooth(f),
    lean = smooth(f * 1.58),
    hit = sin(f * PI),
    q = p.v;
  const angle = az ? d * 1.328 : back ? -1.46 : 1.448;
  p.root.y = lerp(p.root.y, 0.151 + 0.022 * (n % 3), h);
  p.root.x += az ? d * (0.176 + 0.041 * k) * h : 0.066 * hit;
  p.root.z += az ? -0.048 * h : (back ? -0.296 : 0.324) * h;
  forward(p, angle * (0.23 * lean + 0.77 * h), az ? z : x);
  forward(p, (k - 1) * 0.403 * h + ((n % 3) - 1) * 0.26 * hit, y);
  forward(p, -0.16 * angle * h, x, ossa.capo, 1);
  for (let j = 0; j < 2; j++) {
    const side = j ? 1 : -1,
      catching = !end && (i === 0 || (az && side === -d));
    const e = az ? 0.65 : back ? 0.37 : -0.43;
    reach(
      p,
      j,
      max(h, hit * 0.67),
      side * (az ? 0.361 : 0.289 + 0.11 * hit),
      catching ? 0.067 : 0.19 * hit + 0.061,
      catching ? 0.761 : e + 0.19 * side,
      0.64,
      0.2,
      -0.52,
    );
    const tx = az ? -d * 0.66 : side * (0.149 + 0.101 * hit),
      tz = az ? side * 0.22 : back ? 0.707 : -0.737;
    const foot = q[14 + j];
    step(
      p,
      j,
      lerp(foot.x, tx, h),
      lerp(foot.y, 0.096 - p.root.y + 0.087 * (k === 1 && side === d), h),
      lerp(foot.z, tz, h),
      0.53,
      back ? 0.33 : -0.58,
    );
  }
}
function recover(p, n, t) {
  const a = 1 - smooth(t);
  tumble(p, n === 6 || n === 1 ? 1 : n === 4 ? 2 : 0, a);
  const push = sin(t * PI),
    d = n % 2 ? 1 : -1;
  shift(p, d * 0.067 * push, (n === 7 ? -0.216 : 0.318) * push, 0, d * (0.28 + 0.07 * (n % 3)) * push);
  reach(p, n % 2, push, 0.361 * d, n === 2 ? 0.628 : 0.045, push * 0.31 + 0.289);
  if (n === 3 || n === 5) reach(p, 1 - (n % 2), push, -0.29 * d, -0.29, 0.396);
}
// Lo scavalco conserva il piano del davanzale nello spazio del corpo.
// Il contatto delle mani anticipa la rotazione delle gambe.
function davanzale(p, a, e) {
  const t = e?.t ?? 0,
    f = a.atterrato ? 1 - a.atterrato / 0.69 : t;
  const w = a.atterrato
    ? windowed(f, -0.25, 0.05, 0.19, 1)
    : e.caduta
      ? windowed(t, 0, 0.18, 0.877, 1.2)
      : windowed(t, 0.04, 0.343, 0.666, 0.949);
  if (w < 0.003) return;
  ref.copia(p);
  const q = p.v,
    r = p.root;
  if (a.atterrato) {
    r.set(0.034, 0.382 + 0.11 * f, 0.045);
    q[1].set(-0.057, 0.245, 0.331);
    q[2].set(-0.053, 0.359, 0.488);
    q[3].set(-0.069, 0.274, 0.61);
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1;
      q[10 + i].set(d * 0.092, 0, 0);
      q[4 + i].copy(q[1]).add(v.set(d * 0.19, 0.034 * d, 0));
      step(p, i, d * 0.243, 0.096 - r.y, d * 0.212, 0.45, 1.15);
      reach(p, i, 1, d * 0.317, -r.y + 0.088, 0.564, 1, -0.37, -0.62);
    }
  } else if (e.caduta) {
    const b = sin(t * PI);
    shift(p, 0.044 * b, -0.11 * b, 0.078, -0.2 * b);
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1;
      reach(
        p,
        i,
        1,
        d * (0.365 + 0.4 * b),
        0.39 + 0.41 * sin(t * PI + 0.42 * d),
        0.384 - 0.188 * b,
        1,
        0.19,
        -0.62,
      );
      step(p, i, d * (0.216 + b * 0.13), -0.775 + 0.241 * b, 0.237 * d, 0.6, 0.8);
    }
  } else {
    const s = e.appoggio / a.scale,
      h = e.altezza / a.scale;
    const alza = sin(PI * t),
      roll = sin((t - 0.27) * PI) * 0.16;
    const cap = e.vetro ? 0.29 : 0.392;
    r.set(roll * 0.25, cap + 0.058 * (1 - alza), -0.127);
    q[1].set(-roll * 0.168, 0.162, 0.436);
    q[2].set(0.038, 0.206, 0.632);
    q[3].set(0.041, 0.128, 0.757);
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1;
      q[4 + i].copy(q[1]).add(v.set(d * 0.19, 0.026 * d, -d * 0.03));
      q[10 + i].set(d * 0.095, 0, 0);
      const lato = d * (0.106 + 0.053 * alza);
      // I talloni si sollevano in successione fino a superare il davanzale.
      p.arto(
        i,
        true,
        target.set(lato, 0.113 - r.y + 0.084 * sin(PI * t + d * 0.43), -0.479 + 0.193 * d + 0.318 * t),
        pole.set(d * 1.45, 0.94, 1.1),
      );
      q[16 + i].copy(q[14 + i]).add(v.set(d * 0.04, -0.064, 0.16));
      const contact = windowed(t, 0.09, 0.297, 0.54, 0.716);
      reach(
        p,
        i,
        1,
        d * 0.296,
        (h + 0.063) * contact - r.y + 0.206 * (1 - contact),
        (0.143 + s - r.z) * contact + 0.61 * (1 - contact) + 0.11 * d * (1 - contact),
        1,
        0.86,
        -0.42,
      );
    }
  }
  p.interpola(ref, 1 - w).ricomponi();
}

function obstacle(p, g, t, a) {
  const n = g.n,
    side = n % 2 ? 1 : -1;
  const poleHeight = a.edge?.ladder;
  if (g.mode === 'climb') {
    const rung = poleHeight?.gap || 0.32;
    const h = poleHeight ? a.y - (poleHeight.base ?? a.edge.y) : 2 * rung * t;
    const phase = h / (2 * rung),
      k = cos(phase * tau);
    p.root.set(
      0.037 * k * side + (n === 1 ? 0.085 : -0.012),
      0.787 + (n === 4 ? 0.031 : -0.017) + 0.027 * sin(phase * tau * 2),
      -0.053,
    );
    shift(p, 0.014 * side, 0.103 * (n === 3 ? -1 : 1), 0, -0.201 * k);
    for (let i = 0; i < 4; i++) {
      const foot = i >= 2,
        d = i % 2 ? 1 : -1;
      const height = h + (foot ? 0.225 : 1.42);
      const shift = (i + (foot ? 1 : 0)) % 2;
      const c = (height / rung - 0.5 - shift) * 0.5;
      const stepPhase = smooth((wrap(c) - 0.246) * 2);
      const moving = sin(PI * stepPhase);
      const y = ((floor(c) + stepPhase) * 2 + 0.5 + shift) * rung - h - p.root.y;
      const distance = poleHeight?.portal ? 0.45 : poleHeight?.wild ? 0.257 : 0.41;
      if (foot)
        step(p, i % 2, d * (n === 4 ? 0.209 : 0.121), y + 0.093, distance - 0.132 - moving * 0.066, 0.3);
      else
        reach(
          p,
          i,
          1,
          d * (n === 2 ? 0.305 : n === 7 ? 0.139 : 0.209),
          y + 0.013,
          distance - 0.036 - moving * (n === 5 ? 0.18 : 0.088),
          0.83,
          -0.6,
          -0.5,
        );
    }
    if (n === 5 || n === 1) forward(p, n === 1 ? 0.276 : -0.16, z, ossa.busto);
    if (n === 3 || n === 6) forward(p, n === 6 ? 0.63 : -0.63, x, ossa.capo, 1);
    return;
  }
  const air = sin(PI * t),
    wide = n % 3 === 2;
  shift(
    p,
    side * air * 0.089,
    air * (n === 4 ? 0.08 : 0.314),
    air * 0.141,
    side * (wide ? 0.67 : 0.256) * air,
  );
  for (let j = 0; j < 2; j++) {
    const d = j ? 1 : -1;
    reach(p, j, air, d * (n === 1 ? 0.391 : 0.241), wide && side === d ? 0.627 : -0.093, 0.37 - 0.357 * t);
    const v = p.v[14 + j],
      high = wide && side === d ? 0.45 : 0.239;
    step(p, j, v.x + air * d * 0.17, v.y + air * high, v.z + (j ? -0.32 : 0.32) * air, 0.77);
  }
}
function impulse(p, a, m, g, t, lab) {
  const n = g.n,
    zone = n < 4 ? 0 : n < 8 ? 1 : 2 + floor((n - 8) / 3),
    dir = zone < 2 ? n % 4 : (n - 8) % 3;
  const side = zone % 2 ? 1 : -1;
  const ex = lab ? (dir === 1 ? -side * 0.96 : 0.116 * side) : m.dxHit;
  const ez = lab ? (dir === 2 ? 1 : dir === 3 ? -0.63 : -0.85) : m.dzHit;
  const ey = lab ? (dir === 3 ? 0.789 : 0.091) : m.dyHit;
  const twist = lab ? 1 : m.twist;
  const envelope = sin(PI * saturate(t * 1.89)) * exp(-t * 2) + 0.39 * sin(PI * t);
  const w = envelope * (lab ? 1.331 : m.force);
  shift(
    p,
    0.09 * ex * w,
    0.184 * ez * w,
    (0.069 - 0.042 * ey) * w,
    twist * w * (0.076 * ex + side * 0.158 * ez),
  );
  if (zone === 0) {
    forward(p, w * 0.42 * ez, x, ossa.capo, 1);
    forward(p, -w * 0.462 * ex, z, ossa.capo, 1);
  }
  if (zone === 1) p.root.z += 0.064 * w * ez;
  if (zone === 2 || zone === 3) {
    reach(p, zone - 2, w, 0.441 * side + 0.197 * ex, 0.311 + 0.066 * ey, 0.317 * ez, 1, -0.355, ez);
  }
  if (zone >= 4) {
    p.root.y -= 0.086 * w;
    const j = zone - 4;
    u.copy(p.v[14 + j]);
    step(p, j, u.x + 0.186 * w * ex, min(u.y + 0.129 * w, -0.356), u.z + 0.28 * ez * w, 0.54);
  }
}

function ritual(p, g, t, a, m) {
  const state = g.mode,
    n = g.n,
    who = g.actor;
  const f = sin(PI * t),
    turn = sin(tau * t),
    lift = cos(tau * t),
    drive = m.stage / 4;
  const spell = state === 'cast',
    taunt = state === 'taunt',
    speak = state === 'laugh' || state === 'cry';
  const scream = state === 'cry',
    peak = state === 'phase' || state === 'turn',
    quiet = state === 'still';
  const cast = spell
    ? smooth(t * 1.8)
    : quiet
      ? 0.4 + 0.14 * turn
      : peak
        ? 0.73 * f
        : taunt
          ? 0.83 * f
          : 0.58 * f;
  const sig = state === 'cast' || taunt || state === 'intro' || state === 'end';
  const amount = state === 'end' ? 1 - smooth(t * 1.89) : spell ? smooth(t * 1.56) : 0.72 * f;
  // La posa del mestiere è un livello delle braccia, sovrapposto alla recitazione.
  if (sig || speak || move.has(state)) {
    const power = move.has(state) ? 0.18 + 0.069 * turn : speak ? 0.39 : sig ? 0.73 * amount : 0.31;
    p.interpola(
      ref.leggi(
        g.signature,
        spell ? min(0.59, 0.05 + t * 0.54) : move.has(state) ? 0.41 + 0.213 * lift : t,
        false,
      ),
      power,
      ossa.braccia,
    );
  }
  if (n) shift(p, -0.045 * turn, 0.139 * f, 0.035 + 0.044 * f, -0.252 * f);
  const tremor = sin((9.7 + drive * 17.1) * a.age + a.seed);
  const breath = (0.077 + 0.16 * drive) * sin(a.age * 2.83);
  shift(p, 0.027 * drive * tremor, 0.149 * drive, 0.043 * drive * (1 + 0.54 * turn), drive * tremor * 0.19);
  forward(p, breath * 0.58 + 0.074 * drive * tremor, z, ossa.capo, 1);
  if (state === 'intro') {
    const b = 1 - smooth(t);
    shift(p, -0.021 * b, 0.347 * b, 0.184 * b, (n ? 0.54 : -0.494) * b);
    forward(p, -0.42 * f, y, ossa.capo, 1);
  } else if (state === 'enter') {
    p.root.z -= 0.132 * (1 - smooth(t));
    shift(p, (n ? 1 : -1) * 0.057 * turn, 0.27 * f, 0.084 * sin(t * PI) ** 2, -0.37 * turn);
  } else if (peak) {
    if (state === 'phase') {
      shift(p, 0.076 * f, -0.267 * f, 0.139 * f, -0.414 * f);
      reach(p, 0, f, -0.514, 0.683, 0.327);
    }
    shift(p, tremor * f * 0.079, 0.43 * turn, 0.201 * max(0, turn), turn * 0.31);
    forward(p, tremor * 0.56 * f, x, ossa.capo, 1);
  } else if (speak) {
    const chuckle = scream ? sin(PI * t * 2) : sin(PI * t * (n ? 8 : 6));
    shift(p, 0, 0.26 * chuckle * f - 0.186 * f, 0.047 * chuckle * f, 0.06 * turn);
    forward(p, 0.273 * f * chuckle, x, ossa.capo, 1);
  } else if (state === 'stun' || state === 'hit') {
    const w = windowed(t, 0, 0.171, 0.34, 0.999);
    shift(
      p,
      (n ? -0.063 : 0.097) * w,
      (state === 'stun' ? 0.654 : -0.37) * w,
      (n ? 0.31 : 0.134) * w,
      (n ? 0.637 : -0.37) * w,
    );
  } else if (state === 'rise') {
    shift(p, -0.039 * f, 0.46 * (1 - smooth(t)), (n ? 0.22 : 0.126) * (1 - smooth(t)), 0.247 * turn);
    reach(p, n, f, n ? 0.284 : -0.184, 0.724, 0.519);
  }
  // La traiettoria allude al mestiere anche in assenza di oggetti di scena.
  if (who === 'specchio') {
    const face = spell ? sin(t * PI) : 0.1 * turn;
    forward(p, 0.119 * lift, y, ossa.capo, 1);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      reach(
        p,
        i,
        cast,
        side * (0.126 + 0.392 * face),
        0.578 + 0.123 * side * turn,
        0.287 + 0.247 * amount,
        0.577,
      );
    }
    shift(p, 0.013 * turn, -0.07, 0.005, spell ? -0.67 * turn : 0.117 * turn);
  } else if (who === 'campanaro') {
    const rope = spell ? smooth((t - 0.39) / 0.53) : 0.5 + 0.43 * lift;
    const h = 0.894 - 0.782 * rope;
    shift(p, 0.018 * turn, -0.154 + 0.183 * rope, 0.063 * rope, 0.16);
    reach(p, 0, 0.38 + 0.62 * cast, -0.073, h - 0.17, 0.327 - 0.096 * rope, 0.863);
    reach(p, 1, 0.456 + 0.544 * cast, 0.056, h, 0.33 - 0.13 * rope, 0.93);
    forward(p, -0.316 + 0.321 * rope, x, ossa.capo, 1);
  } else if (who === 'merenda') {
    const bite = spell ? smooth(t * 1.4) : 0.34 + 0.18 * lift;
    shift(p, 0.046 * turn, -0.131 + 0.254 * bite, 0.069 + 0.046 * turn, -0.089 * lift);
    for (let i = 0; i < 2; i++) {
      reach(
        p,
        i,
        0.28 + 0.72 * cast,
        (i ? 1 : -1) * (0.284 - 0.146 * bite),
        0.119 + 0.447 * bite,
        0.392 - 0.145 * bite,
        1.21,
      );
    }
    forward(p, 0.31 * bite, x, ossa.capo, 1);
  } else if (who === 'edicola') {
    const unfold = spell ? 1 - smooth(1 - 1.17 * t) : 0.52 + 0.42 * turn;
    shift(p, -0.036, 0.05, 0.082, -0.363 + 0.53 * unfold);
    reach(p, 0, cast + 0.17, -0.154 - 0.322 * unfold, 0.37, 0.411, 0.81);
    reach(p, 1, cast + 0.28, 0.239 + 0.187 * unfold, 0.463 + 0.248 * unfold, 0.211, 0.73);
    forward(p, 0.33 * turn, y, ossa.capo, 1);
  } else if (who === 'nebbia') {
    const mist = spell ? smooth(t) : 0.487 + 0.294 * lift;
    shift(p, 0.057 * turn, -0.193, 0.047, -0.369 * turn);
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1;
      reach(
        p,
        i,
        cast + 0.388,
        (0.346 + 0.321 * mist) * d,
        0.49 + d * 0.306 * turn,
        0.143 + 0.196 * lift,
        0.814,
        0.206,
        -0.7,
      );
    }
  }
  if (state === 'strike')
    strike(
      p,
      bestia.strike[(n ? 8 : 5) + ['specchio', 'campanaro', 'merenda', 'edicola', 'nebbia'].indexOf(who)],
      t,
      a,
      m,
    );
  if (state === 'end')
    tumble(
      p,
      (n ? 2 : 0) + (who === 'merenda' || who === 'specchio' ? 1 : 0),
      smooth((t - 0.16) / 0.55),
      true,
    );
}
function transition(p, g, t, a, m, preview) {
  const n = g.n,
    mode = g.mode,
    d = n % 2 ? 1 : -1,
    f = sin(PI * t),
    k = sin(t * tau);
  if (mode === 'strike' || mode === 'grab') strike(p, g, t, a, m);
  else if (mode === 'cry') {
    const shout = windowed(t, 0.205, 0.417, 0.714, 1);
    const gather = windowed(t, 0.001, 0.136, 0.25, 0.45);
    shift(
      p,
      0.035 * d * f,
      0.46 * gather - 0.321 * shout,
      0.167 * gather - 0.01 * shout,
      0.09 * (n % 4) * k,
    );
    forward(p, -0.438 * shout + 0.149 * gather, x, ossa.capo, 1);
    reach(p, n % 2, shout * 0.81, 0.294 * d, 0.48 + ((n % 4) - 1) * 0.135, 0.371);
  } else if (mode === 'see' || mode === 'turn') {
    const look = mode === 'see',
      l = look ? smooth((t - 0.071) / 0.276) : sin(PI * t * 4);
    shift(
      p,
      d * 0.057 * f,
      look ? 0.19 * k : 0.318 * (1 - t),
      look ? 0.063 * f : 0.141 * (1 - t),
      0.232 * d * k,
    );
    forward(p, d * (0.389 + 0.09 * (n % 4)) * (1 - t) * l, look ? y : z, ossa.capo, 1);
    reach(p, n % 2, f * 0.55, d * 0.247, 0.376 + 0.207 * k, 0.22 + 0.287 * t);
  } else if (mode === 'trip' || mode === 'reel') {
    const stumble = mode === 'trip',
      bump = !preview && a.age - m.bump < 0.51;
    const weight = windowed(t, 0, 0.277, 0.38, 1);
    const ex = bump ? m.braceX : d * 0.68,
      ez = bump ? m.braceZ : n % 3 === 0 ? -0.94 : 0.617;
    shift(p, ex * 0.112 * weight, (stumble ? 0.516 : 0.42 * ez) * weight, 0.176 * weight, 0.238 * ex * k);
    for (let i = 0; i < 2; i++)
      reach(p, i, weight, (i ? 1 : -1) * (0.388 + 0.106 * k), 0.252 + 0.071 * (n % 5), 0.28 + 0.247 * ez);
  } else if (mode === 'fall' || mode === 'end') {
    p.interpola(studio.leggi('xs_Neutral_ID', 0), 0.79);
    tumble(p, n, smooth(t / (mode === 'end' ? 0.67 : 0.97)), mode === 'end');
  } else if (mode === 'rise') {
    p.interpola(studio.leggi('xs_Neutral_ID', 0.45), 0.73);
    recover(p, n, t);
  } else if (mode === 'hit') impulse(p, a, m, g, t, preview);
  else if (mode === 'vault' || mode === 'climb') obstacle(p, g, t, a);
}

// Due masse distinte su collo e arto. Le molle seguono i punti animati e l'impulso
// ruotato nello spazio dell'attore. I vincoli di lunghezza vengono riapplicati dopo.
class Molla {
  constructor() {
    this.x = V();
    this.v = V();
    this.k = -1;
  }
  step(dt, k, damping, drive, dir) {
    if (drive) this.v.addScaledVector(dir, drive);
    const N = min(7, Math.ceil(dt * 108)),
      h = dt / max(1, N);
    for (let i = 0; i < N; i++) {
      this.v.addScaledVector(this.x, -k * h).multiplyScalar(exp(-damping * h));
      this.x.addScaledVector(this.v, h);
    }
    return this.x;
  }
}
function spasmi(state, p, a, m, g, t, time, dt, preview, level) {
  const sec = time * (0.767 + 0.411 * m.flex) + a.seed,
    n = sin(sec * 2.71);
  const spasm = max(0, n) ** 12,
    spike = spasm * sin(sec * 24.1);
  const pant = sin(sec * 2.47 + 0.52 * n) + 0.29 * sin(sec * 5.09);
  const look = sin((sec + 0.138) * 1.91) * 0.58 + spasm * 0.34;
  const cry = g.mode === 'cry' || g.mode === 'laugh',
    bite = g.mode === 'strike' || g.mode === 'grab';
  const life = a.sleep ? 0.039 : g.mode === 'end' ? 1 - smooth(t * 3) : 1;
  const irregular = sin(sec * 17 + a.walkPhase);
  const action = (cry ? 0.84 : bite ? 0.55 : g.mode === 'cast' ? 0.45 : 0.03) * sin(PI * t);
  state.jaw = life * clamp(0.176 + action + 0.133 * pant + 0.046 * irregular + spasm * 0.326, 0, 1);
  state.curl = clamp(0.41 + 0.274 * irregular + 0.294 * n + (bite ? 0.354 : 0), 0.04, 0.97);
  state.lid = life * (1 - smooth((cos(sec * 2.04) - 0.969) * 34.1) * 0.92);
  state.eye = life * look;
  state.tilt = (m.bias * 0.165 + 0.242 * spike + 0.079 * pant) * life;
  if (!life || level > 2) return;
  if (a.boss) {
    const voce = clamp(a.recita || 0, 0, 1);
    const ira = clamp(m.stage * 0.25, 0, 1);
    const sillaba = voce * (0.26 + 0.22 * sin(a.age * 33) + 0.14 * sin(a.age * 65));
    state.jaw = clamp(state.jaw + life * (sillaba + ira * 0.11), 0, 1);
    if (a.id === 'specchio') state.tilt += life * (0.19 + 0.09 * ira) * sin(a.age * 2.74);
    if (a.id === 'campanaro') state.lid *= 1 - 0.77 * max(0, sin(a.age * 3.12)) ** 6;
    if (a.id === 'edicola') state.tilt -= life * (0.14 + 0.108 * sin(a.age * 7.16)) * (1 - ira * 0.6);
    if (a.id === 'merenda') state.jaw = max(state.jaw, life * (0.23 + 0.19 * cos(a.age * 10)));
    if (a.id === 'nebbia') state.lid *= 0.37 + 0.51 * max(0, sin(a.age * 2.04 + ira));
  }
  forward(p, life * 0.019 * pant);
  p.root.y += life * 0.006 * pant;
  const gaze = life * (sin(sec * 1.91) * 0.28 + spike * 0.41);
  forward(p, gaze, y, ossa.capo, 1);
  forward(p, state.tilt, z, ossa.capo, 1);
  forward(p, life * (0.157 * spike + 0.042 * sin(2.37 * sec)), x, ossa.capo, 1);
  if (level > 1) return;
  p.v[8].z += life * 0.018 * (irregular + spike);
  p.v[9].x += life * 0.016 * (n + spike);
  if (preview) return;
  const zone = m.impactZone;
  const dn = a.age - m.shock;
  if (dn > 1.1) {
    state.sprung = false;
    return;
  }
  const drive = m.take !== state.take;
  if (!state.sprung) {
    for (const spring of state.jiggle) {
      spring.v.set(0, 0, 0);
      spring.x.set(0, 0, 0);
    }
    state.sprung = true;
  }
  state.take = m.take;
  v.set(m.dxHit, m.dyHit + 0.18, m.dzHit);
  const hand = zone === 2 || zone === 3,
    side = zone % 2;
  const head = state.jiggle[0].step(dt, 217, 13, drive ? (zone === 0 ? 1.84 : 0.81) * m.force : 0, v);
  const limb = state.jiggle[1].step(dt, 124, 9, drive ? (hand ? 3.6 : 1.6) * m.force : 0, v);
  p.v[2].add(head);
  p.v[3].addScaledVector(head, 1.43);
  if (zone >= 4) {
    p.v[14 + side].addScaledVector(limb, 0.481);
    p.v[12 + side].addScaledVector(limb, 0.767);
  } else if (hand) {
    p.v[8 + side].add(limb);
    p.v[6 + side].addScaledVector(limb, 0.626);
  } else {
    p.v[1].addScaledVector(limb, 0.531);
    p.v[8].addScaledVector(limb, -0.428);
    p.v[9].addScaledVector(limb, -0.763);
  }
}
export class Branco {
  constructor() {
    this.p = new Posa();
    this.last = new Posa();
    this.support = new Appoggi();
    this.jiggle = [new Molla(), new Molla()];
    this.foot = {};
    this.reset();
  }
  reset() {
    this.stamp = -1;
    this.next = -1;
    this.id = '';
    this.fade = 0;
    this.take = 0;
    this.jaw = this.tilt = this.eye = this.curl = 0;
    this.lid = 1;
    this.support.reset();
    this.sprung = false;
    this.land = 0;
    this.mirror = null;
  }
  sample(a, time, level = 0, floorFn = null, entry = null, fraction = 0) {
    const m = a.film;
    const lab = !!entry;
    const dt = lab ? 0 : clamp(time - this.stamp, 0, 0.07);
    const p = this.p,
      q = p.v;
    // Ripetere il test balistico nello stesso fotogramma non fa avanzare la posa.
    if (!lab && this.stamp === time && this.id) return p;
    this.stamp = time;
    const g = entry || azione(a, m);
    const t = entry ? fraction : m.t,
      state = g.mode;
    const moving = move.has(state),
      boss = g.classe === 'Boss';
    const speed = lab
      ? moving
        ? state === 'charge'
          ? 5.5
          : state === 'rush'
            ? 3.36
            : state === 'hunt'
              ? 1.84
              : 0.844
        : 0
      : m.speed;
    const down = state === 'fall' || (state === 'rise' && !boss) || state === 'end';
    const edge = state === 'vault' || state === 'climb';
    const crawling =
      (lab ? state === 'belly' : a.crawl || a.type === 5 || a.type === 3 || a.sleep) && !down && !edge;
    const phase = lab ? t : m.clock + m.offset;
    const r = phase * tau;
    if (this.id !== g.id && !lab) {
      this.last.copia(p);
      this.fade = this.id ? 1 : 0;
      this.id = g.id;
      this.falloff =
        state === 'hit'
          ? 0.064
          : edge || state === 'strike' || state === 'grab' || state === 'end' || down
            ? 0.118
            : m.speed > 0.3
              ? 0.173
              : 0.238;
    }
    const amplitude = state === 'strike' || state === 'grab' ? 0.486 : state === 'cry' ? 0.76 : 0.849;
    const template = lab ? t : moving ? wrap(t) : t;
    p.leggi(g.base, template, false);
    // Un gesto sulla parte alta non interrompe la falcata. Solo azioni a corpo intero
    // sostituiscono anche le gambe. L'estremo di un ciclo incontra il suo primo fotogramma.
    if (g.loop && template > 0.874)
      p.interpola(ref.leggi(g.base, 0, false), smooth((template - 0.874) / 0.126));
    if (!crawling && !edge && !down) {
      if (!moving && state !== 'still') {
        ref.leggi(
          speed > 0.15 ? (speed > 2.43 ? 'xs_Zombie_FR' : 'xs_Zombie_FW') : 'qu_ZombieIdle',
          wrap(phase + 0.08),
          true,
        );
        p.interpola(ref, 0.89, ossa.gambe).interpola(ref, 1 - amplitude, ossa.busto);
      }
      const r0 = p.root;
      r0.x = clamp(r0.x, -0.087, 0.087);
      r0.z = clamp(r0.z, -0.102, 0.102);
      r0.y = clamp(r0.y, 0.717, 0.903);
      if (!a.boss) personal(p, a, m, time, r);
      if (moving) carrera(p, a, m, g, t);
    }
    if (crawling) {
      const crawlEntry = state === 'belly' ? g : bestia.belly[a.type === 3 ? 2 : a.gait];
      crawl(p, crawlEntry, phase, a, m, true);
    } else if (boss) ritual(p, g, t, a, m);
    else transition(p, g, t, a, m, lab);
    if (!lab && !down && !edge && !crawling) {
      if (a.wobble) forward(p, sin(r * 0.68 + a.seed) * 0.19, z);
      if (a.limp) shift(p, 0.033 * sin(r), 0.092, 0.075 * max(0, cos(r)));
      if (a.armLoss === 1) {
        const k = +a.body.removed[2];
        forward(p, (k ? 1 : -1) * 0.093, z);
        if (state !== 'strike' && state !== 'grab')
          reach(p, k, 0.329, k ? 0.391 : -0.391, 0.41 + 0.112 * cos(r), 0.66);
      }
      if (a.bite) forward(p, 0.179);
      if (a.type === 10 && a.leap === 0 && m.air > 0) this.land = 0.23;
      this.land = max(0, (this.land || 0) - dt);
      m.air = a.leap;
      if (this.land) shift(p, 0, 0.258 * sin((PI * this.land) / 0.23), 0.16 * sin((PI * this.land) / 0.23));
    }
    spasmi(this, p, a, m, g, t, lab ? g.seconds * t : time, dt, lab, level);
    if (this.fade > 0 && !lab) {
      this.fade = max(0, this.fade - dt / this.falloff);
      p.interpola(this.last, smooth(this.fade));
    }
    const aggancio = !lab && a.assalto && a.swing && !a.dead;
    if (aggancio) carica(p, a, a.assalto);
    stabilizza(p);
    limbs(p, a);
    if (!edge && !down && !crawling && level <= 2) {
      const sprint = saturate((speed - 2.7) / 2.1);
      const o = this.foot;
      o.alt = level ? null : floorFn;
      o.scale = a.scale;
      o.sprint = sprint;
      o.cheap = level > 0;
      o.stride = lab ? passo(speed) * a.scale : m.stride || passo(speed) * a.scale;
      o.leg = a.limp ? (a.body.damage[4] > a.body.damage[5] ? 1 : 2) : 0;
      if (lab) this.support.reset();
      this.support.tick(p, dt, a.x, a.y, a.z, a.yaw, lab ? 0 : m.dx, lab ? speed : m.dz, phase, o);
    } else this.support.reset();
    if (!lab && !down && !edge && !crawling && !aggancio && !a.dead && a.pesoRiposo) riposo(p, a, m);
    const passaggio = a.edge || a.salto;
    if (
      !lab &&
      !a.dead &&
      !aggancio &&
      (a.atterrato || (passaggio && (passaggio.arco || passaggio.caduta || passaggio === a.salto)))
    )
      davanzale(p, a, passaggio);
    if (crawling || down || level > 2 || a.pesoRiposo > 0.08) {
      let deficit = 0;
      for (let i = 0; i < 2; i++) {
        if (!a.body.removed[i + 4]) deficit = max(deficit, 0.077 - q[14 + i].y, 0.081 - q[12 + i].y);
        if (!a.body.removed[i + 2]) deficit = max(deficit, 0.07 - q[8 + i].y, 0.067 - q[6 + i].y);
      }
      const ground = max(deficit, 0.145 - q[2].y, 0.119 - q[1].y, 0.129);
      p.root.y = max(p.root.y, ground);
    }
    if (aggancio) afferra(p, a, a.assalto);
    return p;
  }
}
