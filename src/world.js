import { fermate } from './fermate.js';
import { androne } from './androni.js';
import { Superfici } from './sistemi/Superfici.js';
import { aggiungiMuri } from './muri.js';
import { aggiungiEdifici } from './edifici.js';
import { collisions, territorio, visibility } from './territorio.js';
import { patina } from './patina.js';
import { foglie, torrente, suolo } from './paesaggio.js';
import { botteghe } from './botteghe.js';
import { valeri } from './valeri.js';
import * as T from 'three';

import { luciSerali } from './luce6.js';
import { superficie, post6 } from './res6.js';
import lamps6 from './lampioni6.json';
import shops6 from './locali_luce6.json';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { cells } from './cells.js';
import { downloadScene } from './download.js';
const $ = (s) => document.getElementById(s),
  v = (...a) => new T.Vector3(...a);
const clamp = T.MathUtils.clamp,
  D = Math.PI / 180;
const coarse = false,
  walking = true;
let nav,
  model,
  scene,
  renderer,
  cam,
  sun,
  fill,
  sky,
  skyMat,
  evening = false,
  world;
let sulPosto, luci6;
const segni6 = new Set();
let shadowDirty = true,
  dirty = true,
  quality = 1,
  ratio = 1;
const ground = [],
  trees = [],
  casts = [],
  wind = { value: 0 };
const grid = Array.from({ length: 100 * 90 }, () => []);
let shadowFocus = v(1e4, 1e4, 1e4),
  shadowWidth = 0;
async function unpack(progress) {
  const payload = $('payload'),
    encoded = payload.textContent.trim();
  const bytes =
    encoded.length < 200
      ? await downloadScene((n) => progress('LUCO   ' + n + '%', n))
      : Uint8Array.fromBase64
        ? Uint8Array.fromBase64(encoded)
        : decode64(encoded);
  function decode64(s) {
    const raw = atob(s),
      b = new Uint8Array(raw.length);
    for (let i = 0; i < b.length; i++) b[i] = raw.charCodeAt(i);
    return b;
  }
  payload.remove();
  progress('Terreno');
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buffer = await new Response(stream).arrayBuffer();
  const sizes = new Uint32Array(buffer, 0, 3);
  const glb = buffer.slice(12, 12 + sizes[0]);
  // Recompose vertex buffers byte for byte after the offline compression filter.
  const rawGLB = new Uint8Array(glb),
    view = new DataView(glb);
  const jsonSize = view.getUint32(12, true);
  const { accessors, bufferViews } = JSON.parse(
    new TextDecoder().decode(rawGLB.subarray(20, 20 + jsonSize)),
  );
  for (const a of accessors) {
    const b = bufferViews[a.bufferView],
      stride = b.byteLength / a.count;
    const off = 28 + jsonSize + (b.byteOffset || 0);
    const input = rawGLB.slice(off, off + b.byteLength);
    for (let byte = 0; byte < stride; byte++) {
      let prev = 0;
      for (let i = 0; i < a.count; i++) {
        const value = input[byte * a.count + i];
        prev = a.type === 'SCALAR' ? (prev + value) & 255 : value;
        rawGLB[off + i * stride + byte] = prev;
      }
    }
  }
  nav = new Uint8Array(buffer, 12 + sizes[0], sizes[1]);
  const map = new Uint8Array(buffer, 12 + sizes[0] + sizes[1], sizes[2]);
  $('mapImg').src = URL.createObjectURL(new Blob([map], { type: 'image/png' }));
  return (await new GLTFLoader().parseAsync(glb, '')).scene;
}
function terrain(obj) {
  const pos = obj.geometry.attributes.position.array,
    ids = obj.geometry.index.array;
  for (let n = 0; n < ids.length; n += 3) {
    const a = 3 * ids[n],
      b = 3 * ids[n + 1],
      c = 3 * ids[n + 2];
    const ax = pos[a],
      ay = pos[a + 1],
      az = pos[a + 2],
      bx = pos[b],
      bz = pos[b + 2],
      cx = pos[c],
      cz = pos[c + 2];
    const ex = bx - ax,
      ez = bz - az,
      fx = cx - ax,
      fz = cz - az,
      d = ex * fz - fx * ez;
    // I raccordi sottili tra materiali sono triangoli validi. Scartare soltanto
    // i lati collineari evita di perdere la quota lungo marciapiedi e argini.
    if (d === 0) continue;
    const t = [ax, az, ay, ex, ez, fx, fz, 1 / d, pos[b + 1] - ay, pos[c + 1] - ay, obj.material.name];
    for (
      let i = Math.floor((Math.min(ax, bx, cx) + 1000) / 20);
      i <= Math.floor((Math.max(ax, bx, cx) + 1000) / 20);
      i++
    ) {
      for (
        let j = Math.floor((Math.min(az, bz, cz) + 850) / 20);
        j <= Math.floor((Math.max(az, bz, cz) + 850) / 20);
        j++
      )
        if (i >= 0 && j >= 0 && i < 100 && j < 90) grid[i + 100 * j].push(t);
    }
  }
}
function alt(x, z, mat = false) {
  x = clamp(x, -999.97, 999.97);
  z = clamp(z, -849.97, 949.97);
  const box = grid[Math.floor((x + 1000) / 20) + 100 * Math.floor((z + 850) / 20)];
  for (const t of box) {
    const dx = x - t[0],
      dz = z - t[1],
      u = (dx * t[6] - t[5] * dz) * t[7],
      w = (t[3] * dz - dx * t[4]) * t[7];
    if (u >= -0.0002 && w >= -0.0002 && u + w <= 1.0002) return mat ? t[10] : t[2] + u * t[8] + w * t[9];
  }
  return 0;
}
import { correggiVicolo } from './vicolo.js';
let vicoloBlocked = (x, z, b) => b;
let extraBlocked = () => false;
function blocked(x, z) {
  if (x < -996 || x > 996 || z < -846 || z > 946) return true;
  const k = Math.floor((z + 850) * 2) * 4000 + Math.floor((x + 1000) * 2);
  return vicoloBlocked(x, z, extraBlocked(x, z) || (androne(x, z) ?? !!(nav[k >> 3] & (1 << (k % 8)))));
}
function build() {
  renderer = new T.WebGLRenderer({
    canvas: world,
    antialias: !coarse,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = false;
  scene = new T.Scene();
  luci6 = luciSerali(T, scene, lamps6, shops6);
  sulPosto = post6(T, renderer, coarse);
  cam = new T.PerspectiveCamera(49, innerWidth / innerHeight, 0.15, 5200);
  skyMat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      zenith: { value: new T.Color() },
      horizon: { value: new T.Color() },
      lightdir: { value: v() },
      glow: { value: new T.Color() },
    },
    vertexShader:
      'varying vec3 p;void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:
      'varying vec3 p; uniform vec3 zenith,horizon,lightdir,glow; float rnd(vec2 p){vec3 r=fract(vec3(p.xyx)*.1031);r+=dot(r,r.yzx+33.33);return fract((r.x+r.y)*r.z);}float wind(vec2 p){vec2 a=floor(p),t=fract(p);t=t*t*(3.-2.*t);return mix(mix(rnd(a),rnd(a+vec2(1,0)),t.x),mix(rnd(a+vec2(0,1)),rnd(a+1.),t.x),t.y);}void main(){vec3 d=normalize(p);float f=pow(clamp(d.y*1.46,0.,1.),.55);float q=max(dot(d,lightdir),0.);vec3 color=mix(horizon,zenith,f);vec2 x=vec2(2.4,4.7)*d.xz/(max(d.y,.0)+.19);float haze=wind(x)*.54+wind(2.5*x)*.265+wind(5.6*x)*.14+wind(13.*x)*.055;color=mix(color,horizon*1.2,smoothstep(.52,.83,haze)*.55*smoothstep(0.,.15,d.y));color+=glow*(.38*pow(q,12.)+.65*pow(q,350.)+3.*smoothstep(.99986,.9999,q));gl_FragColor=vec4(color,1.);\n#include <colorspace_fragment>\n}',
  });
  sky = new T.Mesh(new T.SphereGeometry(4500, 32, 18), skyMat);
  sky.renderOrder = -10;
  scene.add(sky);
  scene.fog = new T.FogExp2(0xd4e1df, 0.0034);
  sun = new T.DirectionalLight();
  sun.castShadow = true;
  const size = 2048;
  sun.shadow.mapSize.set(size, size);
  sun.shadow.radius = 1.62;
  sun.shadow.camera.near = 3;
  sun.shadow.camera.far = 2700;
  fill = new T.HemisphereLight();
  scene.add(fill, sun, sun.target);
  changeLight(false);
}
function resize(scale = ratio) {
  ratio = scale;
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      quality === 2 ? 1.4 : 1,
      Math.sqrt((quality === 0 ? 1382400 : 2073600) / (innerWidth * innerHeight)),
    ) * ratio,
  );
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
function changeLight(flip = true) {
  if (flip) evening = !evening;
  const e = evening;
  sun.color.set(e ? 0xffa462 : 0xffedcf);
  sun.intensity = e ? 2.64 : 3.32;
  fill.color.set(e ? 0xced7ff : 0xe3edff);
  fill.groundColor.set(e ? 0xb17c60 : 0xc5ab89);
  fill.intensity = e ? 1.03 : 1.54;
  const u = skyMat.uniforms;
  u.horizon.value.set(e ? 0xffcba2 : 0xd0dfe1);
  u.zenith.value.set(e ? 0x4d72a5 : 0x4288bf);
  u.glow.value.set(e ? 0xffac58 : 0xfff5cf);
  u.lightdir.value.copy(e ? v(-0.968628, 0.139173, 0.205888) : v(0.154508, 0.669131, 0.726905)).normalize();
  scene.fog.color.copy(u.horizon.value);
  shadowDirty = dirty = true;
  for (const m of segni6) m.emissiveIntensity = e ? 0.41 : 0.014;
}
// Le modanature e le finiture dei tetti sono aggiuntive rispetto alle pareti complete.
const detailCells = [],
  canopies = [];
let details = true;
// Il GLB conserva ogni esemplare. Vicino alla camera usiamo i modelli completi,
// oltre la corona di passaggio bastano due piani per conservare il profilo di ogni albero.
const ripetuti = [],
  ultimo = v(1e5, 1e5, 1e5);
let statoHD = null,
  larghezzaAerea = 0,
  altezzaAerea = 0,
  distanzaChiome = 0,
  vicini = 0,
  lontani = 0,
  arredi = 0,
  prati = 0;
function profilo(spec, aereo = false) {
  const w = [1.105, 1.295, 1.303, 0.362, 0.234, 1.325, 0.935, 0.755][spec];
  const mesh = new T.BufferGeometry(),
    p = [],
    n = [],
    uv = [],
    c = [];
  for (let i = 0; i < 2; i++) {
    for (const [x, h] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const a = w * (x - 0.5),
        b = (h - 0.5) * 0.055;
      if (aereo) {
        // In pianta due sezioni sovrapposte mostrano la chioma anche dall'alto.
        const d = ((h - 0.5) * 0.68 + 0.095) * w;
        p.push(i ? d : a * 0.82, i ? 0.625 : 0.629, i ? -a * 0.82 : d);
      } else p.push(i ? b : a, h - 0.008, i ? a : b);
      n.push(0, 1, 0);
      uv.push(((spec % 4) + 0.006 + 0.988 * x) / 4, (Math.floor(spec / 4) + 0.006 + 0.988 * (1 - h)) / 2);
      c.push(...(h ? [0.96, 0.99, 0.93] : [0.61, 0.64, 0.57]));
    }
  }
  for (const [ch, data, s] of [
    ['position', p, 3],
    ['normal', n, 3],
    ['uv', uv, 2],
    ['color', c, 3],
  ])
    mesh.setAttribute(ch, new T.Float32BufferAttribute(data, s));
  mesh.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  return mesh;
}
function registra(o) {
  const { ruolo, distanza, specie } = o.userData;
  if (!ruolo || !distanza) throw Error('Dati di istanza incompleti ' + o.name);
  const a = o.instanceMatrix.array.slice(),
    m = o.material;
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  o.frustumCulled = false;
  o.castShadow = ruolo !== 'prato';
  o.receiveShadow = ruolo !== 'fronde';
  let far = null;
  if (ruolo === 'fronde') {
    m.map.anisotropy = coarse ? 2 : 4;
    foglie(T, m, wind);
    far = new T.InstancedMesh(profilo(specie), m, o.count);
    far.instanceMatrix.setUsage(T.DynamicDrawUsage);
    far.frustumCulled = false;
    far.castShadow = true;
    far.receiveShadow = false;
    scene.add(far);
  }
  ripetuti.push({
    o,
    a,
    ruolo,
    far,
    profiloStrada: far?.geometry,
    profiloAlto: far && profilo(specie, true),
    r2: distanza ** 2,
    mask: new Uint8Array(a.length / 16).fill(3),
  });
}
function livelli() {
  const ortho = cam.isOrthographicCamera,
    destra = ortho ? cam.right : 0,
    alto = ortho ? cam.top : 0;
  // Il limite comprende anche le chiome ai bordi della visuale, dove lo Z di nebbia è minore.
  const distanza = ortho ? 0 : 80 * Math.ceil(3.8 / (80 * (scene.fog?.density || 0.0001)));
  if (
    distanza === distanzaChiome &&
    statoHD === details &&
    larghezzaAerea === destra &&
    altezzaAerea === alto &&
    ultimo.distanceToSquared(cam.position) < 6.25
  )
    return;
  larghezzaAerea = destra;
  altezzaAerea = alto;
  distanzaChiome = distanza;
  const vicino = alto < 135 && destra * alto <= 24000;
  statoHD = details;
  ultimo.copy(cam.position);
  const { x, y, z } = ultimo;
  vicini = 0;
  lontani = 0;
  arredi = 0;
  prati = 0;
  for (const { o, a, ruolo, far, profiloStrada, profiloAlto, r2, mask } of ripetuti) {
    if (far) far.geometry = ortho ? profiloAlto : profiloStrada;
    const disegna = details && vicino && (ruolo !== 'prato' || alto < 58);
    const dist2 = r2 * [0.16, 0.46, 1][quality];
    let changed = false,
      nearCount = 0,
      farCount = 0;
    for (let k = 0, j = 0; k < a.length; k += 16, j++) {
      const dx = a[k + 12] - x,
        dy = a[k + 13] - y,
        dz = a[k + 14] - z;
      const d2 = dx * dx + dy * dy + dz * dz;
      const fuori = ortho
        ? Math.abs(dx) > destra + 28 || Math.abs(dz) > alto + 28
        : d2 > distanza * distanza;
      const dettaglio =
        disegna &&
        (ortho
          ? Math.abs(dx) < destra + 14 && Math.abs(dz) < alto + 14
          : d2 < dist2 * (mask[j] === 1 ? 1.2 : 1));
      const use = dettaglio ? 1 : far && !fuori ? 0 : 2;
      if (mask[j] !== use) {
        mask[j] = use;
        changed = true;
      }
    }
    if (changed) {
      for (let k = 0, j = 0; k < a.length; k += 16, j++) {
        if (mask[j] === 2) continue;
        const into = mask[j] ? o : far;
        if (!into) continue;
        const dst = into.instanceMatrix.array;
        let at = 16 * (mask[j] ? nearCount++ : farCount++);
        for (let i = k; i < k + 16; i++) dst[at++] = a[i];
      }
      for (const part of far ? [o, far] : [o]) {
        part.count = part === o ? nearCount : farCount;
        part.visible = part.count > 0;
        if (part.visible) part.instanceMatrix.needsUpdate = true;
      }
      shadowDirty = true;
    }
    if (far) {
      vicini += o.count;
      lontani += far.count;
    }
    if (ruolo === 'arredo') arredi += o.count;
    if (ruolo === 'prato') prati += o.count;
  }
}

function updateDetails() {
  livelli();
  const distance = [50, 78, 115][quality];
  for (const o of detailCells) {
    const limit = distance + (o.visible ? 20 : 0);
    const show = details && (o.boundingBox ?? o.geometry.boundingBox).distanceToPoint(cam.position) < limit;
    if (o.visible !== show) {
      o.visible = show;
      shadowDirty = true;
    }
  }
  for (const o of canopies) {
    const show = details && (walking || orbit.getDistance() < (coarse ? 180 : 400));
    if (o.visible !== show) {
      o.visible = show;
      shadowDirty = true;
    }
  }
}
function prepareModel() {
  let tri = 0;
  model.traverse((o) => {
    if (!o.isMesh) return;
    tri += (o.geometry.index.count / 3) * (o.isInstancedMesh ? o.count : 1);
    if (o.isInstancedMesh) {
      registra(o);
      return;
    }
    const soil = o.name.startsWith('Suolo'),
      foliage = o.name.startsWith('Verde'),
      far = o.name.startsWith('Orizzonte'),
      m = o.material;
    const U = skyMat.uniforms;
    superficie(T, m, { lucoSky: U.zenith, lucoHorizon: U.horizon, lucoSun: U.lightdir });
    if (m.name === 'Insegne locali') {
      segni6.add(m);
      m.emissiveIntensity = 0.014;
    }
    if (m.name === 'Ombre auto') {
      m.depthWrite = false;
      m.polygonOffset = true;
      m.polygonOffsetFactor = -1;
      m.polygonOffsetUnits = -2;
    }
    if (soil) {
      ground.push(o);
      terrain(o);
    }
    if (o.name.startsWith('Finiture') || o.name.startsWith('Strade5')) {
      o.geometry.computeBoundingBox();
      detailCells.push(o);
    }
    if (o.name.startsWith('Verde_vicino')) canopies.push(o);
    if (m.map) {
      m.map.anisotropy = coarse ? 2 : 4;
    }
    o.castShadow =
      !soil &&
      !far &&
      !o.name.startsWith('Strade5') &&
      !['Vernice', 'Pitture', 'Strade', 'Marciapiedi', 'Ombre auto', 'Sentieri', 'Campo'].includes(m.name);
    o.receiveShadow = !far && !foliage;
    if (
      [
        'Ferro',
        'Rete',
        'Siepe',
        'Segnali',
        'Serramenti',
        'Dettagli',
        'Arredo',
        'Persiane verdi',
        'Calce',
        'Cotto',
        'Vetro botteghe',
        'Vernice auto',
      ].includes(m.name)
    )
      m.shadowSide = T.DoubleSide;
    if (foliage && m.name === 'Alberi') {
      trees.push(o);
      o.geometry.computeBoundingSphere();
      foglie(T, m, wind);
    }
    if (m.name === 'Torrenti') torrente(m, U, wind);
    if (m.name === 'Campagna' || far) suolo(m, far);
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });

  scene.add(model);
  model.updateMatrixWorld(true);
}
function shadow() {
  const c = cam.isOrthographicCamera
    ? v(cam.position.x, alt(cam.position.x, cam.position.z), cam.position.z)
    : walking
      ? cam.position.clone().addScaledVector(cam.getWorldDirection(v()), 8)
      : orbit.target.clone();
  const distance = walking ? 60 : orbit.getDistance();
  const r = cam.isOrthographicCamera
    ? Math.max(40, Math.hypot(cam.right, cam.top) * 1.08)
    : walking
      ? 52
      : Math.round(clamp(distance * 0.68, 46, 1150) / 15) * 15;
  if (!shadowDirty && shadowWidth === r && c.distanceTo(shadowFocus) < r * 0.22) return;
  shadowFocus.copy(c);
  shadowWidth = r;
  const light = skyMat.uniforms.lightdir.value;
  const across = v()
      .crossVectors(v(0, 1, 0), light)
      .normalize(),
    up = v().crossVectors(light, across);
  const step = (2 * r) / sun.shadow.mapSize.x;
  for (const axis of [across, up]) {
    const d = axis.dot(c);
    c.addScaledVector(axis, Math.round(d / step) * step - d);
  }
  sun.target.position.copy(c);
  sun.position.copy(c).addScaledVector(skyMat.uniforms.lightdir.value, 1300);
  const h = sun.shadow.camera;
  h.left = h.bottom = -r;
  h.right = h.top = r;
  h.near = Math.max(1, 1260 - r * 1.92);
  h.far = 1340 + r * 1.92;
  h.updateProjectionMatrix();
  sun.shadow.bias = coarse ? -0.000087 : -0.000039;
  sun.shadow.normalBias = clamp(r * (coarse ? 0.0009 : 0.00049), 0.012, 0.23);
  renderer.shadowMap.needsUpdate = true;
  shadowDirty = false;
}

export async function createWorld(canvas, progress) {
  world = canvas;
  progress('Terreno');
  build();
  resize(1);
  model = await unpack(progress);
  progress('Geometrie');
  prepareModel();
  const extra = aggiungiEdifici(T, scene, alt, model, detailCells);
  extra.push(...aggiungiMuri(T, model, alt));
  botteghe(T, model, alt, extra);
  fermate(T, model, alt, extra);
  vicoloBlocked = correggiVicolo(T, model, alt, ripetuti);
  valeri(T, model, alt);
  patina(T, model, alt);
  extraBlocked = collisions(extra);
  model.updateMatrixWorld(true);
  const tiles = new T.Group();
  tiles.name = 'Territorio';
  model.add(tiles);
  const sectors = territorio(model, tiles, alt, () => {
    shadowDirty = true;
  });
  let rangeFactor = 1;
  function sectorUpdate(camera, range = rangeFactor) {
    sectors.update(camera, quality, range);
  }
  const roofs = new Superfici(model);
  const bins = cells(model, visibility(alt));
  let occlusion = true,
    blur = 0,
    old = 0,
    t = 0;
  function tune(opt) {
    quality = Number(opt.quality);
    occlusion = quality > 0 && opt.ao;
    blur = opt.blur;
    details = quality > 0;
    statoHD = null;
    if (evening !== opt.evening) changeLight();
    scene.fog.density = [0.006, 0.0043, 0.0037][quality];
    const sm = [1024, 2048, 2048][quality];
    if (sun.shadow.mapSize.width !== sm) {
      sun.shadow.mapSize.setScalar(sm);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    resize([0.84, 1, 1][quality]);
    shadowDirty = true;
  }
  function draw(dt, s, vm) {
    wind.value += dt;
    sky.position.copy(cam.position);
    updateDetails();
    sectorUpdate(cam);
    if (bins.cull(cam, quality, rangeFactor, scene.fog?.density)) shadowDirty = true;
    if ((t += dt) - old > (quality > 0 ? 0.081 : 0.211)) {
      old = t;
      shadowDirty = true;
    }
    shadow();
    luci6(cam.position, evening);
    renderer.info.reset();
    renderer.autoClear = true;
    if ((occlusion || (quality > 0 && scene.userData.atmosfera?.cinema)) && sulPosto)
      sulPosto(
        scene,
        cam,
        evening,
        blur ? s.lookX : 0,
        blur ? s.lookY : 0,
        quality === 2 && !s.indoor ? skyMat.uniforms.lightdir.value : null,
        occlusion,
      );
    else renderer.render(scene, cam);
    if (vm) {
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(vm.scene, vm.camera);
      renderer.autoClear = true;
    }
  }
  function geoView(camera) {
    const restore = cam;
    const aerial = camera.isOrthographicCamera;
    cam = camera;
    camera.updateMatrixWorld(true);
    const temp = camera.position.y,
      fog = scene.fog,
      density = fog.density;
    // Allarga l’orizzonte solo in volo. A terra resta la distanza di gioco.
    const height = temp - alt(camera.position.x, camera.position.z);
    const flight = aerial ? 0 : clamp((height - 12) / 79, 0, 1);
    const range = 1 + flight * 1.8;
    fog.density = density * (1 - 0.6 * flight);
    if (aerial) {
      camera.position.y = alt(camera.position.x, camera.position.z) + 2;
      scene.fog = null;
      sky.visible = false;
    }
    updateDetails();
    if (aerial) {
      for (const o of detailCells)
        o.visible =
          camera.top < 135 &&
          (o.boundingBox ?? o.geometry.boundingBox).distanceToPoint(camera.position) <
            Math.hypot(camera.right, camera.top) + 12;
    }
    sectorUpdate(camera, range);
    if (aerial) camera.position.y = temp;
    if (bins.cull(camera, quality, range)) shadowDirty = true;
    sky.position.copy(camera.position);
    shadowDirty = true;
    shadow();
    luci6(camera.position, evening);
    renderer.info.reset();
    renderer.autoClear = true;
    renderer.render(scene, camera);
    sky.visible = true;
    scene.fog = fog;
    fog.density = density;
    cam = restore;
    shadowDirty = true;
  }
  function hit(ray, reach) {
    return bins.hit(ray, reach);
  }
  return {
    sun,
    fill,
    skyMat,
    segni6,
    wind,
    geoView,
    prime: sectors.prime,
    setRange(scale) {
      rangeFactor = scale;
    },
    scene,
    cam,
    renderer,
    model,
    roofs,
    draw,
    esterna(dt, s, camera) {
      const save = cam;
      cam = camera;
      try {
        draw(dt, s, null);
      } finally {
        cam = save;
      }
    },
    alt,
    blocked,
    hit,
    tune,
    resize,
    get ratio() {
      return ratio;
    },
    touchShadow: () => (shadowDirty = true),
  };
}
