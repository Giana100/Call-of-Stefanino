import * as T from 'three';
import { danni } from '../notte/Fuga.js';
import { Model, group, place, V, Batch, lit, steel } from './Scena.js';
import { VEHICLES } from './bilanciamento.js';
import { motocarro, pneumatico } from './Motocarro.js';
const { PI, cos, sin } = Math;
const rubber = 0x1b2023,
  frame = 0x383f40,
  chrome = 0xadbbb9,
  glass = 0x263942,
  sky = 0x4f6875,
  shadow = 0x151c21,
  red = 0xbc3125,
  cream = 0xffeabc,
  amber = 0xf68726,
  white = 0xe9e6d9;
const dx = [0, 0, PI / 2],
  dz = [PI / 2, 0, 0];
const paints = [0xa2382c, 0x506e61, 0xe5dcc6, 0x426075, 0xafafa5, 0xc49c51, 0x454445, 0x6a8696, 0x716957];
function number(m, x, y, z, sign = 1) {
  m.box([x, y, z], [0.347, 0.094, 0.021], white);
  for (const d of [-1, 1]) m.box([x + 0.153 * d, y, z + 0.013 * sign], [0.028, 0.094, 0.01], 0x375593);
  m.box([x, y, z + 0.013 * sign], [0.201, 0.019, 0.006], frame);
}
function wheels(m, z, w, r = 0.283) {
  for (const side of [-1, 1]) {
    const x = (w * 0.5 - 0.071) * side;
    pneumatico(m, x, z, r, r * 0.637, r, chrome, 16);
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3;
      m.box(
        [x + side * r * 0.368, r + r * 0.442 * cos(a), z + r * 0.442 * sin(a)],
        [0.022, r * 0.204, r * 0.137],
        frame,
        [a, 0, 0],
      );
    }
    m.drum([x + side * r * 0.419, r, z], 0.037, 0.021, chrome, dx, 8);
  }
}
function stripe(m, lo, hi, tint) {
  // Profilo trasversale con normali verso l’esterno.
  const [a, b, w] = lo,
    [x, y, v] = hi;
  m.quad([-w, b, a], [-v, y, x], [v, y, x], [w, b, a], tint);
}
function car(type, paint, danno) {
  // Lo stesso ingombro della compatta, con abitacolo accessibile al posto guida.
  const i10 = type === 'i10';
  const [length, width] = VEHICLES[i10 ? 'panda2' : type],
    w = width / 2,
    L = length / 2;
  const old = type === 'panda',
    long = type === 'berlina',
    high = type === 'panda2';
  const roof = i10 ? 1.508 : old ? 1.419 : high ? 1.537 : 1.382,
    lower = i10 ? 0.894 : high ? 0.918 : 0.872,
    back = -L + 0.138,
    front = L - 0.848;
  const rearTop = back + (long ? 0.514 : i10 ? 0.444 : old ? 0.147 : 0.327),
    tip = front - (long ? 0.65 : i10 ? 0.613 : old ? 0.311 : 0.441);
  const rearAxle = back + 0.496,
    frontAxle = L - 0.619;
  const m = new Model(),
    lid = new Model();
  // Scocca, sottoporta e vani ruota separati dal portellone.
  m.box([0, 0.434, 0], [width - 0.395, 0.427, length - 0.24], rubber);
  m.box([0, (0.581 + lower) / 2, 0.024], [width, lower - 0.581, length - 0.229], paint);
  m.box([0, 0.737, back + 0.158], [width - 0.143, 0.258, 0.145], shadow);
  m.box([0, 0.417, 0.01], [width - 0.281, 0.264, length - 0.194], paint);
  m.box(
    [0, 0.421, (frontAxle + rearAxle) * 0.5],
    [width - 0.027, 0.315, frontAxle - rearAxle - 0.634],
    paint,
  );
  m.box([0, 0.417, -L + 0.239], [width - 0.08, 0.332, 0.262], paint);
  m.box([0, 0.417, L - 0.232], [width - 0.08, 0.332, 0.271], paint);
  for (const q of [frontAxle, rearAxle]) {
    wheels(m, q, width, high ? 0.303 : 0.281);
    for (let j = 0; j < 7; j++)
      for (const s of [-1, 1]) {
        const x = s * (w - 0.024),
          a = 0.16 + j * 0.42;
        m.box(
          [x, 0.294 + 0.328 * sin(a), q + 0.336 * cos(a)],
          [0.098, 0.055, 0.155],
          old || high ? frame : paint,
          [a - PI / 2, 0, 0],
        );
      }
  }
  if (i10) {
    m.box([0, lower - 0.021, 0.745], [1.36, 0.255, 0.37], rubber);
    for (const side of [-1, 1]) {
      m.box([side * 0.397, 1.011, -0.215], [0.438, 0.429, 0.117], frame, [0.13, 0, 0]);
      m.box([side * 0.397, 1.274, -0.253], [0.227, 0.151, 0.12], rubber, [0.13, 0, 0]);
      m.box([side * 0.619, 0.652, 1.789], [0.23, 0.037, 0.041], white, [0, side * 0.371, -side * 0.34]);
      m.oval([side * 0.568, 0.452, 1.761], [0.133, 0.115, 0.063], rubber);
      m.oval([side * 0.568, 0.452, 1.804], [0.08, 0.078, 0.043], cream);
    }
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6;
      m.box([-0.397 + 0.162 * cos(a), 0.949 + 0.162 * sin(a), 0.478], [0.094, 0.021, 0.026], rubber, [
        0,
        0,
        a + PI / 2,
      ]);
    }
    m.box([-0.397, 0.949, 0.483], [0.32, 0.056, 0.037], frame);
    m.oval([0, 0.724, L - 0.013], [0.082, 0.047, 0.023], chrome);
    for (let j = 0; j < 3; j++)
      m.box([0, 0.346 + j * 0.052, L - 0.008], [0.95 - j * 0.12, 0.038, 0.034], rubber);
  } else
    m.box([0, lower + 0.141, (back + tip) / 2 + 0.398], [width - 0.42, 0.32, tip - back - 0.742], shadow);
  for (const s of [-1, 1]) {
    m.box([s * 0.274, lower - 0.04, L - 0.032], [0.195, 0.042, 0.039], chrome);
    m.box([s * 0.333, lower + 0.069, front - 0.112], [0.492, 0.014, 0.026], frame, [0.025, 0, 0.13]);
    m.pipe(
      [s * (w - 0.063), lower + 0.045, front - 0.036],
      [s * (w - 0.123), roof - 0.064, tip + 0.029],
      0.014,
      frame,
    );
  }
  m.box(
    [0, lower - 0.026, (front + L) / 2 - 0.064],
    [width - 0.049, 0.021, L - front - 0.125],
    paint,
    [0.051, 0, 0],
  );
  const cab = [
    [back, lower, w - 0.018],
    [rearTop, roof, w - 0.107],
    [tip, roof, w - 0.107],
    [front, lower, w - 0.017],
    [L - 0.127, lower - 0.035, w - 0.072],
  ];
  for (let j = 1; j < 4; j++) stripe(m, cab[j], cab[j + 1], j === 2 ? sky : paint);
  for (const s of [-1, 1]) {
    const pt = (z, y, b) => [b * s, y, z];
    const bottom = w - 0.013,
      top = w - 0.106;
    const side = [
      pt(back, lower, bottom),
      pt(rearTop, roof, top),
      pt(tip, roof, top),
      pt(front, lower, bottom),
    ];
    const aperta = danno?.lato === s;
    if (aperta || (i10 && s < 0)) {
      side[2] = pt((tip + rearTop) / 2, roof, top);
      side[3] = pt((back + front) / 2, lower, bottom);
    }
    m.quad(...(s === 1 ? side : side.reverse()), glass);
    for (const [base, end, tint, breadth] of [
      [back, rearTop, paint, 0.119],
      [(back + front) / 2, (tip + rearTop) / 2, frame, 0.082],
      [front, tip, paint, 0.089],
    ]) {
      m.beam(pt(base, lower, bottom), pt(end, roof, top), 0.048, breadth, tint);
    }
    m.box(pt((back + front) * 0.5, lower, bottom), [0.057, 0.053, front - back], rubber);
    m.box(pt((rearTop + tip) * 0.5, roof - 0.04, top), [0.047, 0.081, tip - rearTop + 0.062], paint);
    m.box(pt((back + front) * 0.5, 0.604, w), [0.024, 0.051, front - back - 0.088], old ? rubber : frame);
    m.box(
      pt((rearAxle + frontAxle) * 0.5, 0.28, w - 0.015),
      [0.045, 0.082, frontAxle - rearAxle - 0.652],
      rubber,
    );
    for (const q of [front - 0.11, (back + front) * 0.5, back + 0.296])
      m.box(pt(q, 0.753, w), [0.014, 0.232, 0.009], frame);
    if (!aperta) {
      for (const q of old ? [(back + front) * 0.5 + 0.179] : [back + 0.466, (back + front) * 0.5 + 0.18])
        m.box(pt(q, 0.783, w + 0.017), [0.032, 0.037, 0.163], frame);
      m.pipe(pt(front - 0.146, 0.991, w - 0.077), pt(front - 0.188, 1.018, w + 0.066), 0.021, frame);
      m.box(pt(front - 0.174, 1.045, w + 0.097), [0.153, 0.092, 0.129], paint);
      m.box(pt(front - 0.24, 1.045, w + 0.098), [0.133, 0.073, 0.013], sky);
    }
    m.box(pt(L - 0.074, 0.731, w - 0.192), [0.298, 0.136, 0.095], cream);
    m.box(pt(L - 0.067, 0.724, w - 0.039), [0.056, 0.114, 0.068], amber);
    m.box(pt(-L + 0.094, 0.745, w - 0.081), [0.166, 0.387, 0.116], red);
    m.box(pt(-L + 0.031, 0.806, w - 0.081), [0.144, 0.062, 0.018], high ? cream : amber);
    m.box(pt(-L + 0.097, 0.482, w - 0.085), [0.134, 0.226, 0.116], paint);
    if (high)
      m.pipe(
        pt(rearTop + 0.16, roof + 0.046, w - 0.168),
        pt(tip - 0.09, roof + 0.046, w - 0.168),
        0.023,
        rubber,
      );
  }
  m.box([0, roof - 0.012, (rearTop + tip) / 2], [width - 0.173, 0.074, tip - rearTop + 0.032], paint);
  m.box([0, 0.699, L - 0.086], [0.827, 0.207, 0.088], rubber);
  for (let j = 0; j < 4; j++)
    m.box([0, 0.632 + j * 0.043, L - 0.039], [0.813, 0.017, 0.017], old ? chrome : frame);
  m.box([0, 0.725, L - 0.015], [0.084, 0.081, 0.036], 0x95705b);
  for (const s of [-1, 1])
    m.box([0, 0.421, s * (L - 0.077)], [width - 0.032, 0.193, 0.122], old ? frame : paint);
  m.box([0, 0.333, L - 0.022], [1.052, 0.114, 0.051], rubber);
  number(m, 0, 0.463, L - 0.005);
  m.pipe([-w + 0.161, 0.236, -L + 0.189], [-w + 0.172, 0.229, -L + 0.009], 0.043, frame);
  m.box([0, 0.609, -L + 0.211], [width - 0.327, 0.389, 0.059], rubber);
  // Battuta, tasca e ammortizzatori sul portellone.
  const reach = rearTop + L - 0.048;
  const tilt = Math.atan2(reach, roof - lower);
  lid.box(
    [0, (lower - roof) * 0.5, -reach * 0.5],
    [width - 0.304, Math.hypot(reach, roof - lower), 0.059],
    glass,
    [tilt, 0, 0],
  );
  lid.box([0, 0.008, -0.027], [width - 0.218, 0.07, 0.149], paint);
  lid.box([0, lower - roof - 0.179, -reach], [width - 0.309, 0.342, 0.089], paint);
  lid.box([0, lower - roof - 0.029, -reach - 0.044], [0.351, 0.064, 0.029], frame);
  number(lid, 0, lower - roof - 0.182, -reach - 0.054, -1);
  lid.box([-0.052, (lower - roof) * 0.727, -reach * 0.727 - 0.042], [0.537, 0.019, 0.025], rubber, [
    0,
    tilt * 0.061,
    -0.08,
  ]);
  for (const sign of [-1, 1])
    lid.beam([sign * (w - 0.118), 0, 0], [sign * (w - 0.141), lower - roof, -reach], 0.076, 0.066, paint);
  if (danno) danni(m, danno, { paint, lower, roof, tip, front, w, L });
  return { m, lid, hinge: [0, roof, rearTop] };
}

function commercial(type, paint) {
  const [l, w] = VEHICLES[type],
    L = l / 2,
    W = w / 2;
  const bus = type === 'bus',
    truck = type === 'camion';
  const h = bus ? 2.787 : truck ? 2.74 : 2.26;
  const m = new Model(),
    panel = bus ? 0xe6debc : truck ? 0xd2d0b9 : paint;
  const nose = bus ? L - 0.12 : truck ? L - 0.144 : L - 0.72;
  const back = bus ? -L + 0.094 : truck ? L - 1.89 : L - 1.78;
  const topFront = nose - (bus ? 0.163 : truck ? 0.193 : 0.499);
  const waist = bus ? 1.147 : truck ? 1.47 : 1.161;
  const r = bus ? 0.426 : truck ? 0.41 : 0.32;
  const a = L - l * 0.203,
    b = -L + l * 0.223;
  for (const z of [a, b]) wheels(m, z, w, r);
  m.box([0, 0.56, 0], [w - 0.441, 0.382, l - 0.22], rubber);
  m.box([0, 0.592, (a + b) / 2], [w - 0.052, 0.47, a - b - r * 2.2], panel);
  m.box([0, 0.646, -L + (b + L - r) / 2], [w - 0.041, 0.534, b + L - r * 1.1], panel);
  m.box([0, 0.634, L - (L - a - r) / 2], [w - 0.036, 0.449, L - a - r * 1.03], paint);
  m.box([0, (waist + r * 2) * 0.5, 0], [w - 0.04, waist - r * 2, l - 0.16], paint);
  m.box([0, h - 0.194, (back + topFront) / 2], [w - 0.103, 0.394, topFront - back + 0.146], paint);
  m.box(
    [0, (waist + h - 0.16) * 0.5, (back + topFront) / 2],
    [w - 0.12, h - 0.16 - waist, topFront - back + 0.12],
    glass,
  );
  const h2 = h - 0.269;
  stripe(m, [topFront, h2, W - 0.056], [nose, waist, W - 0.026], sky);
  m.box([0, 0.895, L - 0.093], [w - 0.066, 0.573, 0.147], paint);
  m.box([0, 0.737, L - 0.014], [w * 0.584, 0.391, 0.05], rubber);
  for (const s of [-1, 1]) {
    m.box([s * 0.474, waist + 0.115, nose - 0.051], [0.664, 0.029, 0.026], rubber, [0.133, 0.07, -0.083]);
    m.box([s * (W - 0.009), waist - 0.138, back + 0.28], [0.041, 0.056, 0.231], frame);
    m.box([s * (W - 0.019), waist - 0.213, back + 0.083], [0.026, 0.466, 0.011], rubber);
  }
  m.box([0, 0.388, L - 0.075], [w - 0.073, 0.201, 0.125], frame);
  m.box([0, 0.399, -L + 0.076], [w - 0.091, 0.192, 0.117], frame);
  for (let j = 0; j < 5; j++) m.box([0, 0.56 + 0.069 * j, L + 0.02], [w * 0.504, 0.017, 0.019], chrome);
  number(m, 0, 0.391, L - 0.003);
  number(m, 0, 0.487, -L + 0.008, -1);
  for (const s of [-1, 1]) {
    const x = s * (W - 0.037);
    m.beam([x, waist, nose], [x, h2, topFront], 0.049, 0.123, paint);
    const pt = (y, z) => [x, y, z];
    const flank = [
      pt(waist, topFront - 0.151),
      pt(h2, topFront - 0.151),
      pt(h2, topFront),
      pt(waist, nose),
    ];
    m.quad(...(s === 1 ? flank : flank.reverse()), glass);
    m.box([x, (waist + h2) * 0.5, back], [0.117, h2 - waist, 0.12], paint);
    m.box([s * (W - 0.198), 0.8, L - 0.003], [0.313, 0.132, 0.071], cream);
    m.box([s * (W - 0.122), 0.816, -L + 0.046], [0.217, 0.28, 0.102], red);
    m.box([s * (W - 0.122), 0.733, -L - 0.01], [0.203, 0.072, 0.025], cream);
    m.pipe([x, waist + 0.582, nose - 0.381], [x + s * 0.235, waist + 0.477, nose - 0.47], 0.021, rubber);
    m.box([x + s * 0.221, waist + 0.391, nose - 0.501], [0.146, 0.27, 0.085], rubber);
    m.box([x + s * 0.221, waist + 0.391, nose - 0.549], [0.12, 0.226, 0.015], sky);
    for (const z of [a, b]) m.box([x, 0.534, z - r - 0.066], [0.065, 0.557, 0.082], rubber);
  }
  if (bus) {
    for (let i = 0; i < 8; i++) {
      const u = -L + 0.814 * i + 0.232;
      for (const s of [-1, 1]) {
        m.box([s * (W - 0.041), 1.748, u], [0.037, 1.28, 0.081], frame);
        m.box([s * (W - 0.061), 2.117, u + 0.312], [0.028, 0.044, 0.55], 0x658187);
      }
    }
    for (const d of [-0.818, 2.86]) {
      m.box([-W, 1.329, d], [0.058, 2.233, 0.799], frame);
      m.box([-W - 0.043, 0.25, d], [0.12, 0.08, 0.84], amber);
      for (const t of [-1, 1]) {
        const v = d + t * 0.184;
        m.box([-W - 0.047, 0.804, v], [0.024, 0.052, 0.36], frame);
        m.pipe([-W - 0.067, 0.958, v + t * 0.105], [-W - 0.067, 1.733, v + t * 0.105], 0.015, amber);
        m.box([-W - 0.067, 0.348, v], [0.012, 0.049, 0.285], cream);
      }
      for (const s of [-1, 1]) m.box([-W - 0.017, 1.339, d + 0.181 * s], [0.044, 1.93, 0.321], glass);
    }
    m.box([0, h + 0.067, -0.52], [1.58, 0.136, 2.378], chrome);
    for (const side of [-1, 1]) m.box([W * side, 1.053, 0], [0.026, 0.142, l - 0.19], 0xeba431);
    m.box([0, 2.345, L - 0.046], [1.33, 0.274, 0.059], rubber);
    for (let j = 0; j < 14; j++)
      m.box([-0.52 + 0.077 * j, 2.342, L - 0.012], [0.051, j % 4 === 2 ? 0.102 : 0.062, 0.029], amber);
  } else {
    const top = truck ? 3.076 : h;
    const len = back + L - 0.174;
    m.box([0, (top + 0.89) / 2, -L + len / 2 + 0.069], [w - 0.022, top - 0.89, len], panel);
    for (const s of [-1, 1]) {
      m.box([s * W, 1.16, -L + len / 2 + 0.071], [0.025, 0.123, len], truck ? 0xca781e : frame);
      if (truck)
        for (let i = 0; i < 18; i++)
          m.box([s * W, 2.158, -L + 0.181 + (i * len) / 18], [0.038, 1.488, 0.047], 0xb3b4ac);
      else {
        m.box([s * W, 1.816, -L + len / 2 + 0.069], [0.041, 0.337, len * 0.61], 0x286353);
        m.box([s * (W + 0.018), 1.821, -L + len / 2 + 0.075], [0.022, 0.066, len * 0.51], cream);
      }
      m.box([s * W * 0.444, 1.54, -L + 0.011], [0.041, 1.158, 0.04], chrome);
    }
    if (!truck) {
      m.box([0, 1.112, L - 0.421], [w - 0.118, 0.145, 0.602], paint);
      m.box([0, 2.23, -0.05], [w - 0.115, 0.123, l - 0.886], panel);
    }
  }
  return { m };
}
function tractor() {
  const m = new Model();
  m.box([0, 0.69, 0], [1.138, 0.558, 2.535], frame);
  m.box([0, 0.683, 1.481], [1.35, 0.422, 0.491], rubber);
  m.box([0, 1.219, 0.758], [1.212, 0.773, 1.494], 0x826324);
  m.box([0, 1.356, 0.779], [1.23, 0.644, 1.468], 0xcb4326);
  m.box([0, 1.303, 1.52], [0.96, 0.603, 0.043], frame);
  for (let j = 0; j < 6; j++) m.box([0, 1.124 + 0.076 * j, 1.553], [0.776, 0.022, 0.027], chrome);
  m.box([0, 1.839, -0.595], [1.361, 1.435, 1.245], glass);
  m.box([0, 2.583, -0.588], [1.731, 0.128, 1.661], cream);
  m.pipe([0.46, 1.55, 0.423], [0.46, 2.674, 0.423], 0.059, frame);
  m.pipe([0.46, 2.674, 0.423], [0.46, 2.761, 0.58], 0.054, frame);
  for (const s of [-1, 1]) {
    for (const z of [-1.274, 0.051]) m.box([s * 0.708, 1.787, z], [0.074, 1.579, 0.082], frame);
    for (let j = 0; j < 10; j++)
      m.box([s * 0.618, 1.33, 0.636 + j * 0.079], [0.028, 0.291, 0.04], frame, [0.29, 0, 0]);
    m.box([s * 0.619, 1.55, 0.832], [0.036, 0.076, 1.22], cream);
    m.box([s * 0.693, 1.938, -0.351], [0.034, 1.074, 0.055], rubber);
    m.box([s * 0.716, 1.801, -0.236], [0.056, 0.045, 0.172], chrome);
    m.box([s * 0.837, 1.421, -0.94], [0.376, 0.116, 1.364], 0xc7472c);
    m.drum([s * 0.403, 1.443, 1.571], 0.092, 0.061, cream, dz, 9);
    m.box([s * 0.644, 0.651, 0.143], [0.363, 0.062, 0.449], frame);
  }
  for (const [z, r] of [
    [-0.933, 0.641],
    [1.059, 0.408],
  ]) {
    wheels(m, z, 1.667, r);
    for (const s of [-1, 1]) {
      m.drum([s * (0.76 + 0.365 * r), r, z], r * 0.496, 0.065, 0xefc34f, dx, 12);
      for (let j = 0; j < 16; j++) {
        const a = (PI * j) / 8;
        m.box([s * 0.759, r + r * cos(a), z + r * sin(a)], [0.591 * r, 0.057, r * 0.236], rubber, [
          a,
          s * 0.22,
          0,
        ]);
      }
    }
  }
  m.drum([-0.531, 2.718, -1.128], 0.094, 0.152, amber);
  return { m };
}
function twoWheels(type, paint) {
  const m = new Model(),
    bike = type === 'bici';
  const r = bike ? 0.326 : 0.236,
    L = bike ? 0.561 : 0.636;
  for (const s of [-1, 1]) {
    if (bike) {
      for (let j = 0; j < 14; j++) {
        const p = (i) => [0, r + r * cos((i * PI) / 7), s * L + r * sin((i * PI) / 7)];
        m.pipe(p(j), p(j + 1), 0.022, rubber, 5);
        m.pipe([0, r, s * L], p(j), 0.005, chrome, 3);
      }
      m.pipe([0, r, s * L], [0, r + 0.064, s * 0.043], 0.019, paint);
    } else pneumatico(m, 0, s * L, r, 0.115);
  }
  if (bike) {
    for (const s of [-1, 1]) {
      m.pipe([0, 0.314, -0.555], [s * 0.063, 0.83, -0.176], 0.017, paint);
      m.pipe([s * 0.051, 0.391, 0.007], [s * 0.049, 0.88, 0.422], 0.021, paint);
    }
    m.pipe([0, 0.306, 0], [0, 0.971, -0.147], 0.023, frame);
    m.pipe([0, 0.778, -0.152], [0, 0.852, 0.437], 0.026, paint);
    m.pipe([0, r, L], [0, 1.062, 0.384], 0.027, chrome);
    m.oval([0, 0.947, -0.156], [0.233, 0.079, 0.278], rubber);
  } else {
    m.box([0, 0.333, -0.041], [0.374, 0.119, 1.112], frame);
    m.oval([0, 0.533, -0.437], [0.512, 0.473, 0.883], paint);
    m.oval([0, 0.751, -0.323], [0.468, 0.16, 0.841], rubber);
    m.oval([0, 0.711, 0.451], [0.503, 0.852, 0.301], paint, [-0.19, 0, 0]);
    m.drum([0, 0.972, 0.59], 0.109, 0.071, cream, dz);
    m.box([0, 0.663, -0.826], [0.184, 0.083, 0.058], red);
    for (const s of [-1, 1]) {
      m.pipe([s * 0.138, 1.032, 0.431], [s * 0.261, 1.222, 0.44], 0.011, chrome);
      m.oval([s * 0.247, 1.246, 0.446], [0.141, 0.072, 0.061], frame);
    }
  }
  m.pipe([-0.278, 1.041, 0.382], [0.278, 1.041, 0.382], 0.021, frame);
  // Conducente generico con casco e mani sul manubrio.
  const y = bike ? 0.961 : 0.823,
    coat = bike ? 0x9e963f : 0x425869;
  m.oval([0, y + 0.283, -0.028], [0.46, 0.686, 0.331], coat, [bike ? 0.54 : 0.21, 0, 0], 10);
  m.oval([0, y + 0.663, 0.059], [0.273, 0.294, 0.271], 0xbc8464);
  m.oval([0, y + 0.728, 0.023], [0.342, 0.257, 0.377], bike ? white : rubber);
  m.oval([0, y + 0.678, 0.143], [0.29, 0.116, 0.116], glass);
  for (const s of [-1, 1]) {
    m.pipe([s * 0.165, y + 0.416, 0.04], [s * 0.239, y + 0.178, 0.148], 0.089, coat, 7, 0.064);
    m.pipe([s * 0.239, y + 0.178, 0.148], [s * 0.237, 1.048, 0.392], 0.064, coat, 7, 0.04);
    m.oval([s * 0.228, 1.046, 0.382], [0.094, 0.094, 0.103], 0x302c27);
    if (!bike) {
      m.pipe([s * 0.129, y, -0.14], [s * 0.127, 0.651, 0.205], 0.098, shadow);
      m.pipe([s * 0.127, 0.651, 0.205], [s * 0.149, 0.414, 0.059], 0.076, shadow);
      m.oval([s * 0.149, 0.397, 0.131], [0.123, 0.09, 0.222], rubber);
    }
  }
  return { m, bike };
}
export function vehicle(type, index = 1, danno) {
  const paint = paints[index % paints.length];
  if (type === 'ape') return { m: motocarro(paint) };
  if (type === 'bici' || type === 'motorino') return twoWheels(type, paint);
  if (type === 'trattore') return tractor();
  if (['furgone', 'camion', 'bus'].includes(type))
    return commercial(type, type === 'bus' ? 0xb96827 : paint);
  return car(type, paint, danno);
}
export function bicyclePedals(parent) {
  const legs = [];
  const unit = new Model().drum([0, 0, 0], 0.068, 1, 0x324053, null, 7, 0.079).geo();
  for (const side of [-1, 1]) {
    const upper = new T.Mesh(unit, steel),
      lower = new T.Mesh(unit, steel),
      foot = new Model().oval([0, 0, 0.059], [0.128, 0.109, 0.239], rubber).mesh(parent);
    parent.add(upper, lower);
    legs.push({ side, upper, lower, foot });
  }
  const a = V(),
    b = V(),
    k = V(),
    axis = V(0, 1, 0),
    vec = V();
  function bone(mesh, i, j) {
    vec.subVectors(j, i);
    mesh.scale.y = vec.length();
    mesh.quaternion.setFromUnitVectors(axis, vec.normalize());
    mesh.position.lerpVectors(i, j, 0.5);
  }
  return (t) => {
    for (const { side, upper, lower, foot } of legs) {
      a.set(0.129 * side, 0.924, -0.142);
      b.set(0.12 * side, 0.383 + 0.181 * sin(t) * side, 0.143 * cos(t) * side);
      const u = b.y - a.y,
        v = b.z - a.z,
        d = Math.sqrt(u * u + v * v);
      const cross = Math.sqrt(Math.max(0, 0.422 ** 2 - d * d * 0.25));
      k.lerpVectors(a, b, 0.5);
      k.y += (v * cross) / d;
      k.z -= (u * cross) / d;
      bone(upper, a, k);
      bone(lower, k, b);
      foot.position.copy(b);
    }
  };
}
