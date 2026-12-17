// Amplitude, cadence, vertical recoil, lateral lean, forward pitch, shoulder swing, unevenness.
const walk = [
  [0.43, 1, 2.7, 0.04, 0.17, 0.38, 0],
  [0.25, 1.17, 1, 0.125, 0.22, 0.45, 0.2],
  [0.51, 0.79, 4.1, 0.018, 0.08, 0.26, 0.05],
  [0.39, 1.14, 3.1, 0.09, 0.32, 0.6, 0],
  [0.35, 0.77, 1.1, 0.11, 0.13, 0.19, 0.52],
  [0.29, 1.2, 5, 0.026, 0.28, 0.32, 0.11],
  [0.56, 0.97, 2.2, 0.051, 0.11, 0.69, 0.23],
  [0.36, 0.92, 3.2, 0.13, 0.19, 0.52, 0.38],
];
const run = [
  [0.67, 1.05, 5, 0.035, 0.29, 0.73, 0],
  [0.78, 0.97, 6, 0.066, 0.46, 0.66, 0.07],
  [0.53, 1.12, 4, 0.12, 0.31, 0.59, 0.17],
  [0.73, 0.91, 3.1, 0.064, 0.37, 0.96, 0.05],
  [0.59, 1.07, 6.2, 0.122, 0.35, 0.55, 0.21],
  [0.64, 0.83, 2.92, 0.12, 0.18, 0.64, 0.34],
];
// Relative swing of the two arms, torso pitch, yaw, weight transfer.
const strikes = [
  [1.57, 0.26, 0.25, 0.38, 2],
  [0.33, 1.37, 0.15, -0.53, -3],
  [1.22, 1.18, 0.34, 0.01, -6],
  [0.79, 1.78, -0.089, 0.29, 5],
  [0.28, 0.42, 0.59, -0.08, -9],
];
const { hypot, max, min, cos, sin } = Math;
export function poseFor(a) {
  const p = (a.blend ??= {});
  const speed = hypot(a.vx, a.vz);
  const w = walk[a.gait],
    r = run[a.runStyle];
  const k = min(1, max(0, (speed - 1.33) * 0.68));
  const strike = strikes[a.bite ? 4 : a.attackStyle];
  const wave = sin(Math.PI * a.swing);
  const drag = a.crawl || a.kind === 'strisciante';
  const prone = a.sleep ? 1 : a.wake ? a.wake / 0.66 : drag ? min(1, a.crawl ? a.downed : 1) : 0;
  const climb = a.climbing ? 1 : 0;
  const spider = a.kind === 'ragno' ? 1 : 0;
  const limp = a.limp ? 1 : 0;
  const trip = min(1, a.tripped * 3.5);
  const phase = a.walk * (w[1] * (1 - k) + r[1] * k) + a.walkPhase;
  const walkWave = sin(phase);
  p.phase = phase;
  p.prone = prone;
  p.roll =
    (w[3] * (1 - k) + r[3] * k) * walkWave * a.aim +
    (a.wobble ? 0.18 * sin(1.4 * a.walk) : 0) +
    a.flinch * a.hitSide * 0.14;
  p.pitch =
    w[4] * (1 - k) +
    k * r[4] +
    strike[2] * wave +
    spider * 0.52 +
    trip * 0.53 +
    limp * 0.112 -
    climb * 0.32 +
    prone * 0.034;
  p.turn = wave * strike[3] - 0.15 * a.flinch * a.hitSide;
  p.lift =
    (w[2] * (1 - k) + r[2] * k) * Math.abs(cos(phase)) * a.aim -
    (spider * 29 + trip * 20 + limp * 7) +
    strike[4] * wave;
  p.reach = w[5] * (1 - k) + r[5] * k;
  p.step = w[0] * (1 - k) + r[0] * k;
  p.drag = max(limp * 0.49, w[6] * (1 - k) + r[6] * k);
  p.left = wave * (a.armLoss ? 1.48 : strike[1]);
  p.right = wave * (a.armLoss ? 1.48 : strike[0]);
  p.lean = prone * 1.39;
  p.crawl = drag;
  p.climb = climb;
  return p;
}
