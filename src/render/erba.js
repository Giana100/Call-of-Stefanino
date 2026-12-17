import { cresce } from './calpestio.js';
import { raccolto } from './stagioni.js';
import * as T from 'three';

export function casuale(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function fili() {
  const rand = casuale(1483);
  const pos = [],
    col = [],
    indice = [],
    n = [];
  const color = new T.Color();
  for (let j = 0; j < 26; j++) {
    const a = j * 2.39996,
      r = 0.028 + rand() * 0.29,
      dx = Math.cos(a),
      dz = Math.sin(a);
    const x = dx * r,
      z = dz * r;
    const w = 0.006 + 0.011 * rand(),
      h = 0.15 + 0.141 * rand(),
      k = pos.length / 3;
    const tilt = 0.045 + 0.132 * rand();
    color.set([0x647332, 0x7f883b, 0x99964d, 0x52652d, 0xa18a49][j % 5]);
    for (let v = 0; v < 3; v++) {
      const f = v * 0.5;
      for (let l = 0; l < (v === 2 ? 1 : 2); l++) {
        const d = (l * 2 - 1) * w * (1 - f * f),
          s = tilt * f * f;
        pos.push(x + dx * s + dz * d, h * f - 0.026, z + dz * s - dx * d);
        const light = 0.43 + 0.79 * f;
        col.push(color.r * light, color.g * light, color.b * light);
        n.push(dx * 0.47, 0.892, dz * 0.47);
      }
    }
    indice.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4);
  }
  return geometria(pos, col, n, indice);
}

// Otto culmi e spighe sfalsate. Si riusa la stessa istanza su tutta la valle.
function spighe(dettaglio = false) {
  const v = [],
    col = [],
    n = [],
    ids = [],
    c = new T.Color();
  const rand = casuale(5798);
  function point(x, y, z, t) {
    v.push(x, y, z);
    c.set(t).multiplyScalar(0.49 + y * 0.86);
    col.push(c.r, c.g, c.b);
    n.push(0.316, 0.872, 0.376);
  }
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * 0.136 - 0.2 + 0.06 * (rand() - 0.5),
      z = (i >> 2) * 0.14 - 0.07 + 0.081 * (rand() - 0.5);
    const h = 0.491 + 0.222 * rand(),
      dx = rand() * 0.112 - 0.038,
      dz = rand() * 0.123 - 0.046;
    if (dettaglio) {
      for (let j = 0; j < 9; j++) {
        const f = j / 9,
          ang = 2.39996 * j + 2.81 * i,
          q = Math.sin(ang),
          p = Math.cos(ang);
        const xx = x + dx * (1.08 + f * 0.29),
          zz = z + dz * (1.08 + f * 0.29),
          yy = h + 0.016 + f * 0.106;
        const b = v.length / 3,
          larg = 0.008 - 0.003 * f,
          long = 0.029 - 0.005 * f;
        const tint = j % 3 === 0 ? 0xffdf93 : 0xc0923e;
        point(xx + q * 0.006, yy - 0.015, zz + p * 0.006, 0x936328);
        point(xx + q * 0.016 + p * larg, yy + 0.012, zz + p * 0.016 - q * larg, tint);
        point(xx + q * 0.016 - p * larg, yy + 0.012, zz + p * 0.016 + q * larg, tint);
        point(xx + q * long, yy + 0.03, zz + p * long, 0xfad690);
        point(xx + q * 0.061 + dx * 0.09, yy + 0.11, zz + p * 0.061 + dz * 0.09, 0xf5d99a);
        ids.push(b, b + 1, b + 2, b + 1, b + 2, b + 3, b + 2, b + 3, b + 4);
      }
      continue;
    }
    const start = v.length / 3;
    for (let j = 0; j < 2; j++) {
      const f = 1 - 2 * j;
      point(x + f * 0.009, -0.025, z + f * 0.011, 0x86773d);
      point(x + dx + f * 0.005, h, z + dz + f * 0.004, 0xc9af56);
    }
    ids.push(start, start + 1, start + 2, start + 1, start + 2, start + 3);
    const m = v.length / 3;
    point(x + dx, h - 0.03, z + dz, 0x987030);
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 2;
      point(
        x + dx * 1.16 + 0.013 * Math.sin(a),
        h + 0.052,
        z + dz * 1.16 + 0.013 * Math.cos(a),
        j % 2 === 0 ? 0xf5d471 : 0xbe8c3e,
      );
      ids.push(m, m + 1 + j, m + 1 + ((j + 1) % 4), m + 5, m + 1 + j, m + 1 + ((j + 1) % 4));
    }
    point(x + dx * 1.42, h + 0.161, z + dz * 1.42, 0xf4d89a);
    const k = v.length / 3;
    point(x + 0.34 * dx, h * 0.34, z + 0.34 * dz, 0x7b7633);
    point(x + 0.12, h * 0.62, z - 0.033, 0xbfa14a);
    point(x + 0.103, h * 0.59, z + 0.022, 0x9a9346);
    point(x + 0.174, h * 0.9, z - 0.009, 0xeee59e);
    ids.push(k, k + 1, k + 2, k + 1, k + 2, k + 3);
  }
  return geometria(v, col, n, ids);
}

function corolle(tipo) {
  const v = [],
    col = [],
    n = [],
    ids = [],
    t = new T.Color();
  const rng = casuale(535 + tipo);
  function add(x, y, z, c, shade = 1) {
    t.set(c).multiplyScalar(shade);
    v.push(x, y, z);
    col.push(t.r, t.g, t.b);
    n.push(0.22, 0.925, 0.32);
  }
  for (let k = 0; k < 4; k++) {
    let x = 0.17 * Math.cos(k * 2.4),
      z = 0.18 * Math.sin(k * 2.4),
      h = 0.27 + 0.26 * rng();
    const base = v.length / 3;
    for (let j = 0; j < 3; j++) {
      const a = j * 2.0944;
      add(x + 0.004 * Math.cos(a), -0.016, z + 0.004 * Math.sin(a), 0x4f6327);
      add(x + 0.061 + 0.003 * Math.cos(a), h, z + 0.003 * Math.sin(a), 0x848638);
      const q = base + 2 * j,
        r = base + 2 * ((j + 1) % 3);
      ids.push(q, q + 1, r, r, q + 1, r + 1);
    }
    x += 0.061;
    const q = tipo === 1 ? 6 : 10;
    const c = tipo === 0 ? 0xf7e9cd : tipo === 1 ? 0xcd2520 : 0x896aa8;
    for (let j = 0; j < q; j++) {
      const a = (6.283 * j) / q + z,
        dx = Math.cos(a),
        dz = Math.sin(a),
        m = v.length / 3;
      const w = tipo === 1 ? 0.017 : 0.006;
      add(x, h, z, c, 0.53);
      add(x + 0.024 * dx + w * dz, h + 0.009, z + 0.024 * dz - w * dx, c, 0.94);
      add(x + 0.042 * dx, h + (0.006 + rng() * 0.017), z + 0.042 * dz, c, 1.15);
      add(x + 0.024 * dx - w * dz, h + 0.012, z + 0.024 * dz + w * dx, c, 0.84);
      add(x, h + 0.011, z, tipo === 1 ? 0x211815 : 0xedb73c);
      ids.push(m, m + 1, m + 2, m, m + 2, m + 3, m + 4, m + 1, m + 3);
    }
  }
  return geometria(v, col, n, ids);
}

function geometria(pos, col, normal, idx) {
  const g = new T.BufferGeometry();
  for (const [s, a] of [
    ['position', pos],
    ['color', col],
    ['normal', normal],
  ])
    g.setAttribute(s, new T.Float32BufferAttribute(a, 3));
  g.setIndex(idx);
  return g;
}

export function prato(root, alt, blocked, wind) {
  const orizzonte = { value: 16 },
    freddo = { value: 0 };
  const mat = new T.MeshStandardMaterial({
    name: 'Prato di Luco',
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.96,
  });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { brezza: wind, campo: orizzonte, stagione: freddo, anno: wind.stagione });
    s.vertexShader =
      'attribute float coltura; uniform vec4 anno;uniform float brezza,campo,stagione;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 suolo=instanceMatrix[3].xyz;
      float dist=length(cameraPosition-suolo);
      float sale=fract(suolo.x*1.31+suolo.z*.43);
      float onda=sin(brezza*1.86+suolo.x*.66+suolo.z*.796);
      float d=1.-smoothstep(campo*.67,campo,dist);
      vec2 folata=vec2(.127+.122*onda,.065*cos(sale+brezza*2.13));
      transformed.xz+=position.y*(folata+.083*sin(brezza*2.3+sale*3.+position.z*11.));
      transformed.y*=d*(1.-.46*stagione)*mix(1.,anno.w,coltura);
      vColor.rgb=mix(vColor.rgb,vColor.g*vec3(.57,1.18,.32),anno.x*(.29+.69*coltura));
      vColor.rgb*=mix(vec3(.77,.92,.88),vec3(1.34,1.09,.81),sale);
      vColor.rgb=mix(vColor.rgb,vColor.g*vec3(1.26,.816,.373),stagione*.75);
    `,
      );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''),
    );
  };
  const make = (name, g, n) => {
    g.setAttribute(
      'coltura',
      new T.Uint8BufferAttribute(
        new Uint8Array(g.attributes.position.count).fill(name.startsWith('Spighe') ? 1 : 0),
        1,
      ),
    );
    const o = new T.InstancedMesh(g, mat, n);
    o.name = name;
    o.frustumCulled = false;
    o.receiveShadow = true;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    o.count = 0;
    o.visible = false;
    root.add(o);
    return o;
  };
  const groups = [
    make('Fili d’erba', fili(), 4800),
    ...['Margherite', 'Papaveri', 'Fiordalisi'].map((name, i) => make(name, corolle(i), 165)),
    make('Spighe', spighe(), 4300),
    make('Spighe · reste', spighe(true), 340),
  ];

  // Cache ad anello da 64 metri per lato. Fra due passi si campiona
  // solo la striscia nuova. Le coordinate assolute fissano specie e densità.
  const side = 128,
    total = side * side;
  const keys = new Int32Array(total).fill(-1),
    height = new Float32Array(total),
    seme = new Uint8Array(total);
  const pt = new T.Vector3();
  let rev = -1,
    oldSeason = -1;
  const stats = { blades: 0, flowers: 0, ms: 0, samples: 0 };
  function emit(o, p, phase, scale, h) {
    if (o.count >= o.instanceMatrix.count) return;
    const i = o.count++ * 16,
      a = o.instanceMatrix.array;
    const v = Math.sin(phase) * scale,
      u = Math.cos(phase) * scale;
    a[i] = u;
    a[i + 2] = v;
    a[i + 5] = h;
    a[i + 8] = -v;
    a[i + 10] = u;
    a[i + 12] = p.x;
    a[i + 13] = p.y;
    a[i + 14] = p.z;
  }
  function update(eye, env, density) {
    freddo.value = Math.min(
      1,
      (env?.damage || 0) * 0.68 + wind.stagione.value.y * 0.57 + wind.stagione.value.z * 0.85,
    );
    const season = wind.stagione.index;
    if (rev === eye.rev && season === oldSeason) return;
    oldSeason = season;
    const start = performance.now();
    rev = eye.rev;
    const q = density || [0.1, 0.6, 0.85][eye.q],
      origin = eye.origin;
    const r = (orizzonte.value = Math.min(23, (8.6 + 9.4 * q) * Math.sqrt(eye.factor)));
    const radius = Math.ceil((r + 1) * 2),
      xx = Math.floor(origin.x * 2),
      zz = Math.floor(origin.z * 2);
    stats.samples = 0;
    for (const o of groups) o.count = 0;
    if (!eye.ortho)
      for (let z = zz - radius; z <= zz + radius; z++)
        for (let x = xx - radius; x <= xx + radius; x++) {
          const d2 = (x - xx) ** 2 + (z - zz) ** 2;
          if (d2 > radius * radius) continue;
          let code = Math.imul(x, 99106141) ^ Math.imul(z, 5701679);
          code = Math.imul(code ^ (code >>> 16), 0x45d9f3b);
          code = (code ^ (code >>> 16)) >>> 0;
          if ((code & 255) > 255 * q) continue;
          const X = 0.5 * (x + ((code >>> 8) & 255) / 256),
            Z = 0.5 * (z + ((code >>> 16) & 255) / 256);
          pt.set(X, origin.y, Z);
          if (!eye.vista(pt, 2.2, Math.sqrt(d2) * 0.5)) continue;
          const i = (x & 127) + side * (z & 127),
            key = (x + 2048) * 8192 + (z + 2048);
          if (keys[i] !== key) {
            keys[i] = key;
            const verde = cresce(alt, X, Z);
            seme[i] = verde ? raccolto(X, Z) : 0;
            height[i] =
              verde &&
              seme[i] !== 255 &&
              !blocked(X, Z) &&
              (seme[i] ||
                (cresce(alt, X + 0.255, Z) &&
                  cresce(alt, X - 0.255, Z) &&
                  cresce(alt, X, Z + 0.255) &&
                  cresce(alt, X, Z - 0.255)))
                ? alt(X, Z)
                : -200;
            stats.samples++;
          }
          if (height[i] < -100) continue;
          pt.y = height[i];
          if (origin.distanceToSquared(pt) > (r + 1) * (r + 1)) continue;
          const a = (code >>> 24) / 256;
          const macchia = 0.48 + 0.31 * Math.sin(0.62 * X + 0.41 * Z) + 0.2 * Math.cos(Z * 1.27);
          if (seme[i]) {
            const dir = ((seme[i] - 1) * Math.PI) / 32;
            const sx = Math.sin(dir),
              sz = Math.cos(dir);
            const sp = Z * sz - X * sx,
              ofs = Math.round(sp / 0.44) * 0.44 - sp;
            pt.x -= sx * ofs;
            pt.z += sz * ofs;
            const lung = 0.648 + macchia * 0.312 + a * 0.219;
            emit(groups[4], pt, dir, 1, lung);
            if (d2 < (4.1 + 1.5 * a) ** 2 * 4 && season < 2 && q > 0.47) emit(groups[5], pt, dir, 1, lung);
            if (a < 0.982) continue;
          }
          if (a * 0.34 > macchia) continue;
          const h = 0.24 + 0.63 * macchia + 0.34 * a;
          const turn = (6.283 * ((code >> 11) & 255)) / 256;
          emit(groups[0], pt, turn, 0.71 + 0.37 * macchia + 0.4 * a, h);
          if (season < 2 && a > (season === 0 ? 0.898 : 0.937) && macchia > 0.46)
            emit(groups[1 + ((code >>> 10) % 3)], pt, turn, 0.75 + 0.28 * macchia, h);
        }
    for (const o of groups) {
      o.visible = o.count > 0;
      if (o.count > 0) {
        const m = o.instanceMatrix;
        m.clearUpdateRanges();
        m.addUpdateRange(0, o.count * 16);
        m.needsUpdate = true;
      }
    }
    stats.grain = groups[4].count * 8;
    stats.blades = groups[0].count * 26;
    stats.flowers = (groups[1].count + groups[2].count + groups[3].count) * 4;
    stats.ms = performance.now() - start;
  }
  return { update, groups, stats };
}
