import * as T from 'three';
import { casuale } from './erba.js';

function tralcio() {
  const v = [],
    idx = [],
    n = [],
    rgb = [],
    vento = [];
  const r = casuale(548132);
  const c = new T.Color();
  function add(x, y, z, tinta, l, k, nx, ny, nz) {
    v.push(x, y, z);
    n.push(nx, ny, nz);
    c.set(tinta).multiplyScalar(l);
    rgb.push(c.r, c.g, c.b);
    vento.push(k);
  }
  const forme = [0x364f24, 0x405e23, 0x4f672d, 0x596e31, 0x304929];
  for (let a = -3; a < 4; a++) {
    const lung = 0.92 - 0.116 * Math.abs(a) + r() * 0.08,
      steps = Math.floor(lung * 19);
    let prev;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        x = 0.093 * a * Math.pow(t, 0.66) + 0.02 * Math.sin(j * 0.83 + 0.91 * a),
        y = t * lung - 0.032,
        z = 0.019 + 0.011 * Math.cos(a + j * 0.56);
      const k = v.length / 3;
      for (const s of [-1, 1]) add(x + s * 0.005, y, z, 0x544326, 1, 0, 0, 0.28, 0.96);
      if (j) idx.push(prev, prev + 1, k, k, k + 1, prev + 1);
      prev = k;
      if (j === 0) continue;
      const face = v.length / 3,
        angle = (j % 2 ? 1 : -1) * (0.62 + 0.86 * r()),
        w = 0.7 + r() * 0.66;
      const tint = forme[Math.floor(r() * 5)];
      const ax = Math.cos(angle) * w,
        ay = Math.sin(angle) * w;
      add(x, y, z + 0.007, tint, 0.61, 0, 0, 0.39, 0.912);
      // Nervatura e lobi dell'edera comune, il picciolo resta sul fusto.
      for (const [u, d] of [
        [-0.046, 0.022],
        [-0.054, -0.026],
        [-0.024, -0.037],
        [0, -0.088],
        [0.024, -0.037],
        [0.054, -0.026],
        [0.046, 0.022],
      ]) {
        const f = 1 + r() * 0.28,
          h = 0.014 - 0.51 * d;
        add(
          x + f * (ax * u + ay * d),
          y + f * (ay * u - ax * d),
          z + 0.018 + h,
          tint,
          0.91 + 0.37 * r(),
          h * 12,
          u * 6.1,
          0.29,
          0.91,
        );
      }
      for (let j = 1; j <= 6; j++) idx.push(face, face + j, face + j + 1);
    }
  }
  const g = new T.BufferGeometry();
  for (const [name, arr, width] of [
    ['position', v, 3],
    ['color', rgb, 3],
    ['normal', n, 3],
    ['vento', vento, 1],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(arr, width));
  g.setIndex(idx);
  return g;
}

export function edera(kit, wind, alt) {
  const mat = new T.MeshStandardMaterial({
    name: 'Edera',
    roughness: 0.81,
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.ritmo = wind;
    s.uniforms.anno = wind.stagione;
    s.vertexShader =
      'attribute float vento; uniform float ritmo; uniform vec4 anno;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     float vs=sin(ritmo*3.41+instanceMatrix[3].x*.49+position.x*9.11+position.y*6.1);
     transformed.z+=vento*vs*.019;
     transformed.y+=vento*.009*sin(7.3*position.x+vs);
     vColor.rgb*=vec3(1.+anno.y*.27,1.+.16*anno.x-.15*anno.z,1.-.11*anno.y);
    `,
      );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''),
    );
  };
  const posa = kit.batch('Edera sui muretti', tralcio, 32, mat, 'finitura', false);
  const r = casuale(90189);
  let n = 0;
  const esempi = [];
  function muro(latoA, latoB, h, w) {
    if (h < 0.51 || r() > 0.159) return;
    const sign = r() > 0.5 ? 1 : -1;
    const [x1, y1, z1] = latoA(w * 0.5 * sign, 0),
      [x2, y2, z2] = latoB(w * 0.5 * sign, 0);
    const L = Math.hypot(x2 - x1, z2 - z1);
    if (L < 1.1) return;
    const ux = ((x2 - x1) / L) * sign,
      uz = ((z2 - z1) / L) * sign;
    const x = (x1 + x2) / 2 - uz * 0.003,
      z = (z1 + z2) / 2 + ux * 0.003;
    const contatto = alt(x - uz * 0.125, z + ux * 0.125, true);
    if (contatto !== 'Campagna' && contatto !== 'Campo') return;
    const y = alt(x, z),
      dy = (y1 + y2) * 0.5 - y;
    if (Math.abs(dy) > 0.086) return;
    const sx = 0.84 + 0.43 * r(),
      sy = Math.min(h + dy + 0.018, 0.76 + r() * 0.68);
    posa(x, y, z, ux, uz, sx, sy, 0.79 + r() * 0.32, (sign * sx * (y2 - y1)) / L);
    if (n < 4) esempi.push([x, y, z, ux, uz]);
    n++;
  }
  return { muro, esempi };
}
