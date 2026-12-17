import * as T from 'three';
import { toni } from './stagioni.js';
import { casuale } from './erba.js';

const chioma = [0.444, 0.506, 0.548, 0.144, 0.088, 0.524, 0.393, 0.318];
const tinte = [0x738939, 0x4c6728, 0x5e762e, 0x5b7534, 0x293f23, 0x829159, 0x657b31, 0x405b2b];
const scuro = 0x574333;
const alto = new T.Vector3(0, 1, 0);
function ramifica(legno, specie, lato) {
  const v = [],
    n = [],
    col = [],
    ix = [],
    peso = [];
  const rnd = casuale(88721 + specie * 661 + lato * 241);
  const c = new T.Color(),
    q = new T.Vector3(),
    dir = new T.Vector3();
  const pino = specie === 2,
    colonna = specie === 3 || specie === 4,
    olivo = specie === 5;
  const r = chioma[specie];
  function punto(p, normal, color, k) {
    v.push(p.x, p.y, p.z);
    n.push(normal.x, normal.y, normal.z);
    col.push(color.r, color.g, color.b);
    peso.push(k);
  }
  function centro(i, count) {
    const v = new T.Vector3();
    for (let j = i; j < i + count; j++) v.add(q.fromBufferAttribute(legno, j));
    return v.multiplyScalar(1 / count);
  }
  function ramo(a, b, d, weight) {
    const start = v.length / 3;
    const norm = b.clone().sub(a).normalize();
    const X = norm.clone().cross(alto).normalize(),
      Y = norm.clone().cross(X);
    for (let j = 0; j < 3; j++) {
      const t = 2.0944 * j;
      const N = X.clone().multiplyScalar(Math.sin(t)).addScaledVector(Y, Math.cos(t));
      c.set(scuro).multiplyScalar(0.75 + 0.23 * rnd());
      punto(a.clone().addScaledVector(N, d), N, c, 0);
      punto(b.clone().addScaledVector(N, d * 0.36), N, c, weight);
      const m = start + 2 * j,
        s = start + 2 * ((j + 1) % 3);
      ix.push(m, s, m + 1, m + 1, s, s + 1);
    }
  }
  function foglia(p, angle, size, k) {
    const start = v.length / 3;
    const d = new T.Vector3(
      Math.cos(angle),
      colonna ? 0.69 + rnd() : rnd() - 0.58,
      Math.sin(angle),
    ).normalize();
    const lat = d.clone().cross(alto).normalize();
    const N = d
      .clone()
      .multiplyScalar(0.32)
      .addScaledVector(alto, 0.75)
      .addScaledVector(lat, rnd() - 0.5)
      .normalize();
    c.set(tinte[specie]).multiplyScalar(0.75 + rnd() * 0.56);
    if (olivo && rnd() > 0.62) c.lerp(new T.Color(0xacb397), 0.31);
    const w = size * (pino ? 0.135 : olivo ? 0.156 : colonna ? 0.213 : 0.343);
    punto(p, N, c, k);
    const mid = p.clone().addScaledVector(d, size * 0.48);
    mid.y += size * 0.115;
    punto(mid.clone().addScaledVector(lat, w), N, c, k + 0.15);
    c.multiplyScalar(1.23);
    punto(p.clone().addScaledVector(d, size), N, c, k + 0.21);
    punto(mid.clone().addScaledVector(lat, -w), N, c, k + 0.15);
    ix.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  // Le dieci forcelle iniziano dopo i quattro tratti di fusto e le radici.
  // Ogni estremità è il centro dell'anello di sezione del ramo originario.
  for (let j = 0; j < 10; j++) {
    const at = 94 + j * 28;
    const nodo = centro(at + 4, 4);
    for (const [step, count] of [
      [12, 4],
      [19, 3],
      [25, 3],
    ]) {
      const a = centro(at + step, count);
      const theta = Math.atan2(a.z - nodo.z, a.x - nodo.x);
      for (let u = -1; u <= 1; u++) {
        const angle = theta + u * 0.831 + 0.22 * rnd();
        const len = r * (0.23 + 0.21 * rnd());
        const b = a
          .clone()
          .addScaledVector(
            dir.set(Math.cos(angle), colonna ? 0.86 : pino ? 0.045 : rnd() * 0.47 - 0.11, Math.sin(angle)),
            len,
          );
        if (b.y > 0.987) b.y = 0.987;
        ramo(a, b, colonna ? 0.00093 : 0.00161, 0.57);
        for (let m = 0; m < 6; m++) {
          const base = a.clone().lerp(b, (m + 1) / 6);
          const width = (olivo ? 0.013 : colonna ? 0.019 : pino ? 0.025 : 0.021) * (0.78 + rnd() * 0.57);
          foglia(base, angle + (m % 2 ? -1 : 1) * (0.44 + rnd() * 0.82), width, m * 0.084);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  for (const [id, a, width] of [
    ['position', v, 3],
    ['normal', n, 3],
    ['color', col, 3],
    ['punta', peso, 1],
    ['caduca', peso.map((k) => (!pino && !olivo && specie !== 4 && k > 0 ? 1 : 0)), 1],
  ])
    g.setAttribute(id, new T.Float32BufferAttribute(a, width));
  g.setIndex(ix);
  return g;
}

export function rami(model, rows, wind) {
  const verde = new T.MeshStandardMaterial({
    name: 'Rametti',
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.954,
  });
  verde.onBeforeCompile = (s) => {
    s.uniforms.tempoRami = wind;
    s.uniforms.foglia13 = wind.stagione;
    s.vertexShader =
      toni +
      'attribute float punta,caduca; uniform float tempoRami;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vec3 p=instanceMatrix[3].xyz;
    float r=tempoRami*1.61+dot(p.xz,vec2(.32,.21));
    float k=sin(r+.93*position.y);
    float flutter=sin(tempoRami*4.3+8.6*position.x+412.*position.z);
    transformed.xz+=vec2(.0043*k+.0028*flutter,.0021*sin(r*1.7))*punta;
    transformed.y+=punta*.003*flutter;
    vColor.rgb=coloreFronde(vColor.rgb,fract(dot(p.xz,vec2(.16251,.07927))),caduca);
    vColor.rgb*=vec3(.93+.089*k,.97+.104*k,.886+.126*k);
    `,
      );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''),
    );
  };
  let n = 0;
  for (const b of rows.slice()) {
    if (b.ruolo !== 'tronco' || b.o.geometry.attributes.position.count !== 374) continue;
    const g = ramifica(b.o.geometry.attributes.position, b.specie, n % 2);
    const o = new T.InstancedMesh(g, verde, b.a.length / 16);
    o.name = 'Rami fini ' + b.o.userData.lotto;
    o.frustumCulled = false;
    o.receiveShadow = true;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    o.matrixAutoUpdate = false;
    model.add(o);
    rows.push({ o, a: b.a, ruolo: 'rami', distanza: 19, specie: b.specie });
    n++;
  }
  return n;
}
