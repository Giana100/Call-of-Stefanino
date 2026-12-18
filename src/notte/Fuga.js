import { MeshBasicMaterial, AdditiveBlending, DoubleSide, Ray, Vector3, Color } from 'three';
import { Model, lit, soloFisica } from '../sistemi/Scena.js';
import { placeNear } from '../sistemi/InteractionManager.js';
// La cerniera e l'angolo descrivono sia il profilo dell'anta che il suo
// volume di collisione. Il solo portellone posteriore resta interattivo.
const { sin, cos, PI } = Math;
export function abbandono(i, l, w) {
  const lato = [-1, 0, 1, -1, 0, -1, 0, 1, 0, 0][i] || 0;
  const urto = [0, 3, 4, 7, 8].includes(i);
  const v = l / 2 - 0.928;
  const u = lato * (w / 2 - 0.018);
  const a = -lato * (0.74 + 0.102 * (i % 3));
  return {
    lato,
    urto,
    u,
    v,
    a,
    lun: v + 0.302,
    indice: i,
    emergenza: i % 3 !== 2,
    accesa: i % 4 === 0 || i === 3,
  };
}
export function anta(c, b, info) {
  const { lato, u, v, a, lun } = info;
  if (!lato) return;
  const ang = Math.atan2(b.n, b.m) + a;
  const x = u - lun * sin(a) * 0.5,
    z = v - lun * cos(a) * 0.5;
  return c.interactions.add({
    x: b.x + b.m * x + b.n * z,
    z: b.z - b.n * x + b.m * z,
    y: b.y + 0.3,
    n: sin(ang),
    m: cos(ang),
    w: 0.102,
    d: lun,
    h: 1.085,
    kind: 'portiera',
    material: 'Metallo',
    solid: true,
    disabled: true,
    climb: true,
    strike: () => b.alarm(5),
  });
}
export function danni(m, q, telaio) {
  const { lato: s, u, v, a, lun, urto, indice } = q;
  const { paint, lower, roof, tip, front, w, L } = telaio;
  const colore = 0x343735,
    gomma = 0x161818;
  if (s) {
    function pt(z, y, h = 0) {
      const x = s * h;
      return [u + cos(a) * x + sin(a) * z, y, v - sin(a) * x + cos(a) * z];
    }
    const lamiera = (z, y, h, d, dy, dh, c) => m.box(pt(z, y, h), [dh, dy, d], c, [0, a, 0]);
    // Scocca, pannello interno, mappa della tasca, maniglia e retrovisore.
    lamiera(-lun * 0.5, (lower + 0.29) * 0.5, 0, lun, lower - 0.29, 0.075, paint);
    lamiera(-lun * 0.5, (lower + 0.37) * 0.5, -0.043, lun - 0.027, lower - 0.35, 0.038, 0x393633);
    lamiera(-lun * 0.55, 0.457, -0.071, lun * 0.74, 0.105, 0.032, gomma);
    lamiera(-lun * 0.5, 0.674, -0.094, lun * 0.5, 0.052, 0.065, 0x48443e);
    lamiera(-lun * 0.782, 0.755, 0.044, 0.15, 0.043, 0.028, gomma);
    lamiera(-lun * 0.782, 0.763, 0.058, 0.125, 0.014, 0.013, 0x9ba19f);
    lamiera(-lun * 0.5, 0.47, 0.042, lun, 0.052, 0.021, colore);
    lamiera(-lun * 0.5, lower, 0.008, lun, 0.052, 0.083, gomma);
    const ha = pt(-lun, lower),
      hb = pt(-lun + 0.01, roof - 0.033, -0.073),
      hc = pt(tip - front + 0.03, roof - 0.033, -0.073),
      hd = pt(0, lower);
    m.beam(ha, hb, 0.046, 0.039, paint)
      .beam(hb, hc, 0.048, 0.038, paint)
      .beam(hc, hd, 0.044, 0.043, colore);
    for (let i = 0; i < 7; i++) {
      const z = -lun + 0.082 + 0.142 * i;
      // Piccole creste di cristallo nel profilo tranciato. Doppia faccia.
      const A = pt(z - 0.066, lower + 0.02),
        B = pt(z + 0.001, lower + 0.035 + sin(i * 3.73) ** 4 * 0.131, -0.011),
        C = pt(z + 0.056, lower + 0.02);
      m.tri(A, B, C, 0x578084).tri(A, C, B, 0xafd1cb);
    }
    m.pipe(pt(-0.091, lower + 0.025, 0), pt(-0.121, lower + 0.107, 0.121), 0.025, colore);
    lamiera(-0.13, lower + 0.135, 0.137, 0.105, 0.086, 0.179, paint);
    lamiera(-0.188, lower + 0.135, 0.137, 0.008, 0.069, 0.146, 0x95acb5);
    m.box([s * (w + 0.016), 0.615, v - lun * 0.5], [0.043, lower - 0.333, lun - 0.023], gomma);
    m.box([s * (w - 0.068), lower + 0.013, v - lun * 0.5], [0.21, 0.038, lun - 0.011], gomma);
    // Poggiatesta, volante e tracolla lasciata sul sedile.
    for (const j of [-1, 1]) {
      m.box([j * w * 0.51, lower + 0.046, -0.263], [0.416, 0.393, 0.107], 0x463f39, [-0.114, 0, 0]);
      m.box([j * w * 0.51, lower + 0.309, -0.299], [0.256, 0.143, 0.132], 0x49433c);
    }
    const ruota = (t) => [
      w * 0.525 + 0.172 * cos(t),
      lower + 0.104 + 0.164 * sin(t),
      front - 0.36 + 0.054 * sin(t),
    ];
    for (let i = 0; i < 12; i++) m.pipe(ruota((i * PI) / 6), ruota(((i + 1) * PI) / 6), 0.016, gomma, 5);
    m.pipe(ruota(0), ruota(PI), 0.029, gomma);
    m.beam(
      [s * (w - 0.165), roof - 0.07, -0.341],
      [s * (w - 0.39), lower - 0.012, -0.022],
      0.039,
      0.019,
      0x805534,
    );
  }
  if (urto) {
    // Frattura a stella proiettata sulla pendenza esatta del parabrezza.
    const vertice = (x, y) => [x, y, front + ((tip - front) * (y - lower)) / (roof - lower) + 0.008];
    const x = indice % 2 ? 0.21 : -0.18,
      y = lower + 0.21;
    for (let j = 0; j < 11; j++) {
      const ang = (j * PI * 2) / 11;
      const d = (t, a) => vertice(x + cos(a) * t, y + sin(a) * t * 0.68);
      let p = d(0.033, ang);
      m.pipe(p, d(0.036, ang + 0.58), 0.003, 0xcbd1cd, 3);
      for (let k = 1; k < 4; k++) {
        const v = d(k * (0.069 + 0.024 * sin(j * 4)) + 0.023, ang + 0.163 * cos(k * 4.01 + j));
        m.pipe(p, v, 0.0033, 0x9bb7bf, 3);
        if (k === 2 && j % 2) m.pipe(p, d(0.199, ang - 0.621), 0.0024, 0x93b5be, 3);
        p = v;
      }
    }
    // Paraurti sganciato sul lato colpito, bordo del cofano sollevato.
    const droite = indice % 2 ? 1 : -1;
    m.box([droite * w * 0.463, 0.406, L - 0.007], [w + 0.052, 0.104, 0.087], colore, [
      0.265,
      -0.05 * droite,
      -0.137 * droite,
    ]);
    m.box([droite * w * 0.64, lower - 0.025, L - 0.375], [0.441, 0.042, 0.59], paint, [
      0.158,
      0,
      0.04 * droite,
    ]);
    m.box([droite * w * 0.661, 0.727, L - 0.018], [0.319, 0.15, 0.093], 0x222322, [
      0,
      0.17,
      -0.186 * droite,
    ]);
    m.box([droite * w * 0.611, 0.687, L + 0.039], [0.168, 0.038, 0.022], 0x90816e, [
      0,
      0.17,
      0.057 * droite,
    ]);
  }
}

// Un solo disegno per coppia di fari, senza aggiungere luci a ogni shader.
// I triangoli aderiscono alla strada e terminano al primo ostacolo.
const riverbero = new MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.302,
  depthWrite: false,
  side: DoubleSide,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -1,
  blending: AdditiveBlending,
});
export function fari(c, b) {
  if (soloFisica()) return;
  const { urto, indice } = b.relitti,
    l = b.dim,
    w = b.trigger.hw;
  const m = new Model(),
    fanali = new Model(),
    r = new Ray(),
    col = new Color();
  const pos = [];
  for (const s of [-1, 1]) {
    if (urto && s === (indice % 2 ? 1 : -1)) continue;
    const ascissa = s * (w - 0.192);
    fanali.box([ascissa, 0.731, l - 0.016], [0.263, 0.101, 0.013], 0xfff5c8);
    const from = placeNear(b, ascissa, l + 0.045, 0.716);
    pos.push(from);
    const cols = 7,
      rows = 10;
    let prec;
    for (let j = 0; j <= cols; j++) {
      const cur = [],
        f = (j * 2) / cols - 1,
        ang = s * 0.081 + f * 0.302;
      r.origin.copy(from);
      r.direction.set(b.n * cos(ang) + b.m * sin(ang), -0.061, b.m * cos(ang) - b.n * sin(ang)).normalize();
      const portata = Math.min(9.6, c.level.hit(r, 9.6)?.distance ?? 9.6);
      for (let i = 0; i <= rows; i++) {
        const p = r.at((i * portata) / rows, new Vector3());
        p.y = c.level.alt(p.x, p.z) + 0.034;
        const t = from.distanceTo(p) / 9.6;
        cur.push({
          p: p.toArray(),
          v: (1 - f * f) * Math.max(0, 1 - t) ** 1.71 * Math.min(1, i * 0.59) * (i === rows ? 0 : 1),
        });
        if (!prec || !i) continue;
        const a = prec[i - 1],
          d = prec[i],
          e = cur[i],
          g = cur[i - 1];
        m.tri(a.p, d.p, e.p, 0xffffff).tri(a.p, e.p, g.p, 0xffffff);
        for (const [k, v] of [a, d, e, a, e, g].entries())
          col
            .set(0xffeebf)
            .multiplyScalar(v.v)
            .toArray(m.c, m.c.length - 18 + k * 3);
      }
      prec = cur;
    }
  }
  b.bulbi = fanali.mesh(b.node, lit);
  b.fascio = m.mesh(c.parking.root, riverbero);
  b.origini = pos;
}
export function sinistro(c, b) {
  const f = b.relitti;
  if (b.anta) b.anta.disabled = !c.run?.night;
  b.normale.visible = !c.run?.night || !b.rottame;
  if (b.rottame) b.rottame.visible = !b.normale.visible;
  b.segnale.visible = false;
  b.tempoFari = 0;
  if (c.run?.night && !b.bulbi) fari(c, b);
  if (b.bulbi) b.bulbi.visible = b.fascio.visible = false;
}
export function accendi(c, b, d, dt) {
  b.tempoFari = Math.max(0, b.tempoFari - dt);
  const f = b.relitti;
  const luce = c.run?.night && (b.tempoFari > 0 || f.accesa || b.timer > 0);
  const lampi = (c.opt?.lampi ?? 1) > 0.14 && !c.opt?.riduci;
  const t = c.coop?.sky?.now ?? c.run?.time ?? 0;
  const scatto = (t + f.indice * 0.352) % (1.061 + f.indice * 0.026) < 0.412;
  b.segnale.visible = !!(c.run?.night && f.emergenza && (scatto || !lampi));
  if (b.bulbi) {
    b.bulbi.visible = luce;
    b.fascio.visible = luce && d < (c.low ? 25 : 45) ** 2;
  }
}
