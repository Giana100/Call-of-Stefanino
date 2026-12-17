import * as T from 'three';
import { pezzi } from './parti.js';

function ghisa(grata) {
  const p = pezzi();
  if (grata) {
    const ferro = 0x403b34;
    p.box(0, 0.001, 0, 0.387, 0.006, 0.474, 0x241f19);
    for (let k = -5; k <= 5; k++)
      p.box(0, 0.008, 0.04 * k, 0.359, 0.012, 0.016, k % 2 === 0 ? 0x49443d : ferro);
    for (let s of [-1, 1]) {
      p.box(s * 0.182, 0.009, 0, 0.024, 0.014, 0.487, ferro);
      p.box(0, 0.009, s * 0.229, 0.367, 0.014, 0.023, 0x54493c);
      p.box(s * 0.067, 0.006, 0, 0.013, 0.009, 0.432, ferro);
    }
  } else {
    p.cilindro(0, 0.003, 0, 0.281, 0.009, 0x423a31, 28);
    for (let r of [0.283, 0.248, 0.077])
      p.forma(new T.TorusGeometry(r, 0.007, 5, 28), 0, 0.008, 0, 1, 1, 1, 0x63594a, 0, Math.PI / 2);
    for (let j = -4; j <= 4; j++)
      for (let k = -4; k <= 4; k++) {
        const r = Math.hypot(j, k);
        if (r < 1.9 || r > 4.44) continue;
        p.box(j * 0.051, 0.01, k * 0.051, 0.032, 0.006, 0.017, 0x584f41, 0.64);
      }
    for (let s of [-1, 1]) p.box(s * 0.183, 0.011, 0, 0.035, 0.01, 0.046, 0x191714);
  }
  return p.unisci();
}

function cartaccia() {
  const p = pezzi();
  const g = new T.PlaneGeometry(0.14, 0.099, 7, 6);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++)
    a.setZ(i, 0.012 + 0.016 * Math.cos(a.getX(i) * 52) * Math.sin(a.getY(i) * 98));
  g.computeVertexNormals();
  p.forma(g, 0, 0.005, 0, 1, 1, 1, 0xd4ccad, 0, -Math.PI / 2);

  return p.unisci();
}

function minuti() {
  const p = pezzi(),
    base = new T.IcosahedronGeometry(1, 0);
  let seed = 421;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 13; i++) {
    const a = rnd() * 6.283,
      r = rnd() * 0.142,
      h = 0.004 + rnd() * 0.014;
    p.forma(
      base,
      r * Math.cos(a),
      h * 0.188,
      r * Math.sin(a),
      h,
      h * 0.57,
      h * 1.12,
      [0x736451, 0x8b8477, 0x54463b, 0x635e57][i % 4],
      a,
      0.1,
      0.1,
    );
  }
  return p.unisci();
}
function cicca() {
  const p = pezzi();
  p.asta([0, 0.004, 0], [0.017, 0.004, 0.007], 0.0044, 0xb87f41, 7);
  p.asta([0, 0.004, 0], [-0.014, 0.004, -0.004], 0.0043, 0xdacdb3, 7);
  p.asta([-0.014, 0.004, -0.004], [-0.019, 0.004, -0.005], 0.0041, 0x39302b, 6);
  return p.unisci();
}
function foglie() {
  const p = pezzi();
  for (let j = 0; j < 5; j++) {
    const g = new T.PlaneGeometry(0.07, 0.137, 3, 6);
    const v = g.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const a = v.getY(i) / 0.069,
        b = v.getX(i) / 0.035;
      v.setXYZ(
        i,
        v.getX(i) * Math.sqrt(1 - a * a),
        v.getY(i),
        Math.abs(b) * 0.007 + 0.008 * a * a + 0.004 * Math.sin(a * 5),
      );
    }
    g.computeVertexNormals();
    p.forma(
      g,
      0.117 * Math.sin(j * 3.8),
      0.013,
      0.132 * Math.cos(j * 1.3),
      0.79,
      0.73,
      1,
      [0x8c662d, 0x6e4827, 0xa57133, 0x645226, 0x855331][j],
      j * 2.39,
      -1.565,
    );
  }
  return p.unisci();
}

function ciuffi() {
  const p = pezzi();
  for (let j = 0; j < 16; j++) {
    const g = new T.PlaneGeometry(0.011, 0.115, 1, 3);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const t = 0.5 + a.getY(i) / 0.115;
      a.setXYZ(i, a.getX(i) * (1 - t * t), t * 0.115, 0.072 * t * t);
    }
    g.computeVertexNormals();
    p.forma(
      g,
      0.071 * Math.cos(j * 3.6),
      -0.011,
      0.009 * Math.sin(j),
      0.8,
      0.54 + 0.38 * Math.sin(j) ** 2,
      0.47,
      [0x7b7c3c, 0x51592b, 0x808743][j % 3],
      j * 2.38,
    );
  }
  return p.unisci();
}
export function strade(kit, model, alt) {
  const matte = new T.MeshStandardMaterial({
    roughness: 0.87,
    vertexColors: true,
    side: T.DoubleSide,
    name: 'Bordo strada',
  });
  const grata = kit.batch('Caditoie in ghisa', () => ghisa(true), 21, undefined, 'finitura', false);
  const tondo = kit.batch('Chiusini a rilievo', () => ghisa(false), 22, undefined, 'finitura', false);
  const carta = kit.batch('Cartacce sui bordi', cartaccia, 15, matte, 'finitura', false);
  const ghiaia = kit.batch('Sassolini', minuti, 11, matte, 'finitura', false);
  const foglia = kit.batch('Foglie secche', foglie, 21, matte, 'finitura', false);
  const mozzicone = kit.batch('Mozziconi', cicca, 8, matte, 'finitura', false);
  const erba = kit.batch('Erba nelle fughe', ciuffi, 23, matte, 'prato', false);
  let state = 17;
  const rnd = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const campioni = {};
  function sample(k, x, y, z, dx, dz) {
    if (!campioni[k] && Math.hypot(x, z) < 220) campioni[k] = [x, y, z, dx, dz];
  }
  model.traverse((o) => {
    const m = o.material?.name;
    if (m === 'Vernice' && !o.isInstancedMesh) {
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const base = alt(p.getX(i), p.getZ(i)),
          h = p.getY(i) - base;
        if (h >= 0.011 && h < 0.047) p.setY(i, base + Math.min(0.016, h * 0.38));
      }
    }
    if (o.isInstancedMesh || !['Arredo', 'Pitture'].includes(m)) return;
    const idx = o.geometry.index.array,
      { position: p, uv } = o.geometry.attributes;
    for (let i = 0; i < idx.length - 5; i += 3) {
      const a = idx[i],
        b = idx[i + 1],
        c = idx[i + 2],
        e = idx[i + 5];
      if (idx[i + 3] !== a || idx[i + 4] !== c) continue;
      const x = p.getX(a),
        y = p.getY(a),
        z = p.getZ(a);
      const dx = p.getX(b) - x,
        dz = p.getZ(b) - z,
        bx = p.getX(e) - x,
        bz = p.getZ(e) - z;
      if (m === 'Pitture') {
        if (!uv) continue;
        const tile = Math.floor(uv.getX(a) * 4) + 4 * Math.floor(uv.getY(a) * 2);
        if (tile !== 4 && tile !== 5) continue;
        const w = Math.hypot(dx, dz),
          d = Math.hypot(bx, bz);
        if (w < 0.33 || w > 0.73 || d < 0.39 || d > 0.73) continue;
        const sign = Math.sign(dx * bz - dz * bx);
        const x0 = x + 0.5 * (dx + bx),
          y0 = 0.25 * (p.getY(b) + p.getY(c) + p.getY(e) + y),
          z0 = z + 0.5 * (dz + bz);
        if (Math.abs(y0 - alt(x0, z0)) > 0.091) continue;
        const q = tile === 4 ? w / 0.41 : w / 0.68;
        (tile === 4 ? grata : tondo)(
          x0,
          y0 + 0.001,
          z0,
          dx / w,
          dz / w,
          q,
          1,
          q,
          p.getY(b) - y,
          sign * (p.getY(e) - y),
        );
        sample(tile === 4 ? 'grata' : 'tombino', x0, y0, z0, dx / w, dz / w);
        continue;
      }
      if (Math.abs(p.getY(e) - y - 0.021) > 0.00065 || Math.abs(Math.hypot(bx, bz) - 0.02) > 0.00065)
        continue;
      const len = Math.hypot(dx, dz);
      if (len < 0.185 || len > 1.42 || Math.abs(bx * dx + bz * dz) > 0.0017) continue;
      const u = dx / len,
        v = dz / len;
      const chance = rnd();
      if (chance > 0.52) continue;
      const pad = chance < 0.133 ? 0.013 : 0.134 + rnd() * 0.192;
      const t = 0.12 + rnd() * 0.76,
        X = x + dx * t - bx * 50 * pad,
        Z = z + dz * t - bz * 50 * pad;
      if (alt(X, Z, true) !== 'Strade') continue;
      const Y = alt(X, Z);
      if (Math.abs(y + t * (p.getY(b) - y) - Y) > 0.175) continue;
      const scale = 0.61 + rnd() * 0.68;
      const tool =
        chance < 0.133
          ? erba
          : chance < 0.299
            ? foglia
            : chance < 0.336
              ? carta
              : chance < 0.397
                ? mozzicone
                : ghiaia;
      const theta = chance < 0.133 ? 0 : rnd() * 4.4;
      const cs = Math.cos(theta),
        sn = Math.sin(theta),
        tx = u * cs - v * sn,
        tz = v * cs + u * sn;
      const gx = (alt(X + 0.14, Z) - alt(X - 0.14, Z)) / 0.28,
        gz = (alt(X, Z + 0.14) - alt(X, Z - 0.14)) / 0.28;
      if (Math.hypot(gx, gz) > 0.45) continue;
      tool(
        X,
        Y + 0.002,
        Z,
        tx,
        tz,
        scale,
        scale,
        scale,
        (tx * gx + tz * gz) * scale,
        (tx * gz - tz * gx) * scale,
      );
      sample(chance < 0.133 ? 'erba' : chance < 0.299 ? 'foglie' : 'pietre', X, Y, Z, tx, tz);
    }
  });
  return campioni;
}
