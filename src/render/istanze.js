import * as T from 'three';
import { foglie } from '../paesaggio.js';
const larghezze = [1.105, 1.295, 1.303, 0.362, 0.234, 1.325, 0.935, 0.755];

// Le tre rappresentazioni condividono la stessa soglia per pixel. Le due
// immagini complementari si sovrappongono solo nella fascia di transizione.
function transizione(mat, livello, parametri) {
  const source = mat.onBeforeCompile,
    key = mat.customProgramCacheKey();
  mat.onBeforeCompile = function (s, r) {
    source.call(this, s, r);
    s.uniforms.cambioAlberi = parametri;
    const head = 'varying float distanzaPianta;\n';
    s.vertexShader =
      head +
      'uniform vec4 cambioAlberi;\n' +
      (livello ? 'attribute vec3 specieLuco;\n' : '') +
      s.vertexShader
        .replace(
          '#include <uv_vertex>',
          '#include <uv_vertex>\n' +
            (livello ? 'vMapUv=(vMapUv*.986+vec2(.007)+specieLuco.xy)*vec2(.25,.5);' : ''),
        )
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vec3 origineAlbero=instanceMatrix[3].xyz;
          float scalaPianta=.94+.12*fract(dot(origineAlbero.xz,vec2(.0321,.0163)));
          distanzaPianta=cambioAlberi.y>0.?cambioAlberi.y:
            length(cameraPosition-origineAlbero)*cambioAlberi.x*scalaPianta;
          ` + (livello ? 'transformed.xz*=specieLuco.z;' : ''),
        );
    const test =
      livello === 0
        ? 'if(rumoreAlbero<primaFascia)discard;'
        : livello === 1
          ? 'if(rumoreAlbero>=primaFascia || rumoreAlbero<secondaFascia)discard;'
          : 'if(rumoreAlbero>=secondaFascia)discard;';
    s.fragmentShader =
      head +
      'uniform vec4 cambioAlberi;\n' +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
       float primaFascia=smoothstep(.78,1.,distanzaPianta/cambioAlberi.z);
       float secondaFascia=smoothstep(.78,1.,distanzaPianta/cambioAlberi.w);
       float rumoreAlbero=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       ` + test,
      );
  };
  mat.customProgramCacheKey = () => key + '.chiome.' + livello;
}
function profilo(singolo, count) {
  const g = new T.BufferGeometry(),
    xyz = [],
    uv = [],
    normal = [],
    indices = [],
    color = [];
  const lati = singolo ? 1 : 3;
  function punto(x, y, z, u, v, c) {
    xyz.push(x, y, z);
    uv.push(u, v);
    normal.push(x * 0.58, 0.78, z * 0.58);
    color.push(c * 0.975, c, c * 0.946);
  }
  for (let i = 0; i < lati; i++) {
    const a = (Math.PI * i) / lati;
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const l = x - 0.5;
      punto(Math.cos(a) * l, y - 0.009, Math.sin(a) * l, x, 1 - y, y ? 0.98 : 0.68);
    }
  }
  if (!singolo) {
    // Sezione superiore per preservare la massa della chioma dai tetti.
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ])
      punto((x - 0.5) * 0.71, 0.687, (y - 0.5) * 0.59, 0.05 + x * 0.9, 0.025 + 0.55 * y, 0.94);
  }
  for (let k = 0; k < xyz.length / 3; k += 4) indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
  for (const [name, a, size] of [
    ['position', xyz, 3],
    ['normal', normal, 3],
    ['color', color, 3],
    ['uv', uv, 2],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(a, size));
  g.setIndex(indices);
  g.setAttribute(
    'specieLuco',
    new T.InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage),
  );
  return g;
}
function limita(attribute, used) {
  attribute.clearUpdateRanges();
  if (used > 0) {
    attribute.addUpdateRange(0, used * attribute.itemSize);
    attribute.needsUpdate = true;
  }
}
function chiome(root, orig, wind, count, level, uniform) {
  const mat = orig.clone(),
    far = level === 2;
  mat.name = 'Alberi';
  foglie(T, mat, wind);
  transizione(mat, level, uniform);
  const o = new T.InstancedMesh(profilo(far, count), mat, count);
  o.name = far ? 'Colline · chiome' : 'Valle · chiome';
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  o.frustumCulled = false;
  o.castShadow = false;
  o.receiveShadow = false;
  root.add(o);
  const a = o.instanceMatrix.array,
    t = o.geometry.getAttribute('specieLuco');
  let n = 0,
    flat = false,
    world;
  function begin(cam) {
    flat = cam.isOrthographicCamera;
    world = cam.matrixWorld.elements;
    n = 0;
  }
  function add(spec, src, p) {
    t.setXYZ(n, spec % 4, spec >> 2, larghezze[spec]);
    const j = 16 * n++;
    if (!far) {
      for (let i = 0; i < 16; i++) a[j + i] = src[p + i];
      return;
    }
    // Cartolina orientata verso l'osservatore. In pianta il centro della
    // chioma rimane sull'albero, senza ribaltare il tronco sul terreno.
    const h = src[p + 5],
      orbit = flat ? 1 : Math.max(0, Math.min(1, (world[9] - 0.37) / 0.6));
    const sy = h * (1 - 0.36 * orbit);
    const r = 1 / Math.max(0.0001, Math.hypot(world[0], world[2]));
    const x = world[0] * r,
      z = world[2] * r;
    const t0 = Math.sqrt(1 - orbit * orbit);
    a[j] = x * h;
    a[j + 1] = 0;
    a[j + 2] = z * h;
    a[j + 4] = z * orbit * sy;
    a[j + 5] = t0 * sy;
    a[j + 6] = -x * orbit * sy;
    a[j + 8] = -z * t0 * h;
    a[j + 9] = orbit * h;
    a[j + 10] = x * t0 * h;
    a[j + 12] = src[p + 12] - a[j + 4] * 0.5;
    a[j + 13] = src[p + 13] + h * (0.5 + 0.116 * orbit) - a[j + 5] * 0.5;
    a[j + 14] = src[p + 14] - a[j + 6] * 0.5;
  }
  function end() {
    o.count = n;
    o.visible = n > 0;
    limita(o.instanceMatrix, n);
    limita(t, n);
    return n;
  }
  return { o, begin, add, end };
}

function partiziona(b) {
  const { a, ruolo, o } = b,
    grid = new Map();
  const albero = ruolo === 'fronde',
    herb = ruolo === 'prato';
  const cell = albero ? 64 : herb ? 20 : 18;
  const p = new T.Vector3();
  const salti = new Float32Array(a.length / 16);
  o.geometry.computeBoundingSphere();
  const local = o.geometry.boundingSphere;
  const sizes = new Float32Array(a.length / 16);
  for (let i = 0, j = 0; i < a.length; i += 16, j++) {
    const x = a[i + 12],
      y = a[i + 13],
      z = a[i + 14];
    const key = Math.floor(x / cell) * 1024 + Math.floor(z / cell);
    let part = grid.get(key);
    if (!part) {
      part = { ids: [], box: new T.Box3(), reach: 0 };
      grid.set(key, part);
    }
    part.ids.push(i);
    part.box.expandByPoint(p.set(x, y, z));
    const sc = Math.max(
      Math.hypot(a[i], a[i + 1], a[i + 2]),
      Math.abs(a[i + 5]),
      Math.hypot(a[i + 8], a[i + 9], a[i + 10]),
    );
    sizes[j] = Math.max(0.12, sc * (local.radius + local.center.length()));
    salti[j] = ((Math.imul(j + 1, 1664525) ^ Math.imul(j + 7919, 0x45d9f3b)) >>> 0) / 4294967296;
    part.reach = Math.max(part.reach, sizes[j]);
  }
  for (const s of grid.values()) {
    s.sphere = s.box.getBoundingSphere(new T.Sphere());
    s.sphere.radius += s.reach;
    s.ids = Uint32Array.from(s.ids);
  }
  b.sizes = sizes;
  b.scelta = salti;
  b.celle = Array.from(grid.values());
  b.distanza = Math.min(b.distanza, herb ? 56 : albero ? Infinity : 92);
}

export function istanze(root, rows, wind, visibility) {
  const branche = new Map(),
    tracked = [],
    materials = new Map();
  let source,
    n = 0,
    old = -1;
  const parametri = { value: new T.Vector4(1, 0, 62, 157) };
  const stats = { total: 0, near: 0, mid: 0, far: 0, grass: 0, props: 0, excluded: 0, ms: 0 };
  for (const item of rows) {
    const { o, ruolo, a } = item;
    stats.total += a.length / 16;
    if (ruolo === 'tronco') branche.set(o.userData.lotto.slice(-2), item);
    if (ruolo === 'fronde') {
      n += a.length / 16;
      source = o.material;
    }
    if (ruolo === 'tronco' || ruolo === 'fronde') {
      if (!materials.has(o.material)) {
        const m = o.material.clone();
        if (ruolo === 'fronde') foglie(T, m, wind);
        transizione(m, 0, parametri);
        materials.set(o.material, m);
      }
      o.material = materials.get(o.material);
    }
  }
  for (const item of rows) {
    if (item.ruolo === 'tronco') continue;
    if (item.ruolo === 'fronde') {
      item.branches = branche.get(item.o.userData.lotto.slice(-2));
      if (item.branches?.a.length !== item.a.length) throw Error('Chioma priva del suo tronco');
    }
    partiziona(item);
    tracked.push(item);
  }
  const mid = chiome(root, source, wind, n, 1, parametri),
    far = chiome(root, source, wind, n, 2, parametri);
  const look = new T.Vector3();
  const conf = { density: 0, level: 1 };
  const volume = new T.Box3(),
    riga = new T.Box3();
  // I limiti di Three riguarderebbero tutte le istanze dell'intero paese.
  // Ricalcola solo l'inviluppo delle pose già scelte dalla griglia spaziale.
  for (const b of tracked)
    if (b.ruolo !== 'fronde') {
      const o = b.o;
      o.frustumCulled = true;
      o.boundingSphere = new T.Sphere();
      o.boundingBox = new T.Box3();
      o.intersectsFrustum = (frustum) => frustum.intersectsBox(o.boundingBox);
      o.geometry.computeBoundingBox();
    }
  const pose = new T.Matrix4();
  function update(camera, eye) {
    if (old === eye.rev) return false;
    const start = performance.now();
    old = eye.rev;
    const q = eye.q,
      aerial = eye.ortho,
      origin = eye.origin;
    const hide = aerial ? null : visibility(origin);
    const foliage = conf.density || [0.2, 0.61, 0.85][q];
    const d0 = [28, 46, 62][q] * conf.level,
      d1 = [78, 119, 164][q] * conf.level,
      scale = eye.factor;
    const ortho = aerial ? eye.metri(0, 0) : 0;
    parametri.value.set(1 / scale, ortho, d0, d1);
    const panorama = aerial || eye.horizon > 1200;
    stats.near = stats.grass = stats.props = stats.excluded = 0;
    mid.begin(camera);
    far.begin(camera);
    let changed = false;
    for (const b of tracked) {
      const { o, a, ruolo, specie, branches, celle, scelta, sizes } = b;
      const tree = ruolo === 'fronde',
        grass = ruolo === 'prato';
      const limit = b.distanza * (grass ? 0.5 + 0.5 * foliage : 1);
      const near = tree ? d0 / 0.94 : limit;
      const max = tree
        ? Math.min(panorama ? 2200 : 1140, [495, 825, 1175][q] * Math.max(1, scale))
        : limit * scale;
      const shadow = grass || (!o.castShadow && !tree) ? 0 : 19;
      const germogli = ruolo === 'rami';
      const dst = o.instanceMatrix.array,
        trunk = branches?.o.instanceMatrix.array;
      let used = 0;
      volume.makeEmpty();
      for (const part of celle) {
        const { center, radius } = part.sphere,
          d = center.distanceTo(origin);
        if (!aerial && (d > radius + max || eye.profondita(center) - radius > eye.horizon)) continue;
        if (!eye.vista(center, radius, d, shadow)) continue;
        if (hide && d - radius > shadow && hide(part.sphere)) continue;
        for (let k = 0; k < part.ids.length; k++) {
          const i = part.ids[k],
            j = i >> 4,
            s = scelta[j];
          const p = look.set(a[i + 12], a[i + 13], a[i + 14]);
          const dist = origin.distanceTo(p),
            r = sizes[j];
          if (!aerial && (dist > max + r || eye.profondita(p) > eye.horizon + r)) continue;
          if (!eye.vista(p, r, dist, shadow)) continue;
          const real = aerial ? ortho : dist / scale;
          if (tree) {
            if (real > 185 && s > Math.min(1, 0.43 + foliage * 0.8)) continue;
            if (real >= d1 * 0.732) far.add(specie, a, i);
            if (real <= d1 / 0.94 && real >= d0 * 0.732) mid.add(specie, a, i);
          } else {
            if (germogli && (s > foliage || real > limit * (0.67 + 0.33 * foliage))) continue;
            if (grass && (s > foliage || real > limit * (0.58 + 0.42 * s))) continue;
            if (!grass && real > Math.min(limit, 9 + 98 * r) * (0.87 + 0.13 * s)) continue;
          }
          if (real > near) continue;
          if (!tree) {
            pose.fromArray(a, i);
            volume.union(riga.copy(o.geometry.boundingBox).applyMatrix4(pose));
          }
          const dest = 16 * used++;
          for (let k = 0; k < 16; k++) dst[dest + k] = a[i + k];
          if (tree) for (let k = 0; k < 16; k++) trunk[dest + k] = branches.a[i + k];
        }
      }
      if (used !== o.count && !grass) changed = true;
      if (used && !tree) {
        // Includi il movimento delle punte al vento e le correzioni del fondo.
        o.boundingBox.copy(volume).expandByScalar(grass || germogli ? 0.85 : 0.15);
        o.boundingBox.getBoundingSphere(o.boundingSphere);
      }
      o.count = used;
      o.visible = used > 0;
      limita(o.instanceMatrix, used);
      if (tree) {
        branches.o.count = used;
        branches.o.visible = used > 0;
        limita(branches.o.instanceMatrix, used);
        stats.near += used;
      } else if (grass) stats.grass += used;
      else stats.props += used;
    }
    stats.mid = mid.end();
    stats.far = far.end();
    stats.excluded = Math.max(
      0,
      stats.total - stats.grass - stats.props - stats.near * 2 - stats.mid - stats.far,
    );
    stats.ms = performance.now() - start;
    return changed;
  }
  return {
    stats,
    conf,
    update,
    refresh() {
      old = -1;
    },
  };
}
