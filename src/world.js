import { indiceStrada } from './sistemi/Passaggi.js';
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

import { sonde } from './render/sonde.js';
import { rivesti } from './render/materia.js';
import { preparaTexture } from './avvio/texture.js';
import { istanze } from './render/istanze.js';
import { portali } from './render/portali.js';
import { cells } from './cells.js';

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
import { suoloLuco } from './sistemi/Suolo.js';
const { terrain, alt } = suoloLuco();
let shadowFocus = v(1e4, 1e4, 1e4),
  shadowWidth = 0;
async function unpack(input) {
  nav = input.nav;
  const map = $('mapImg'),
    url = URL.createObjectURL(new Blob([input.map], { type: 'image/png' }));
  map.src = url;
  const [result] = await Promise.all([new GLTFLoader().parseAsync(input.glb, ''), map.decode?.()]);
  URL.revokeObjectURL(url);
  return result.scene;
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
const ripetuti = [];
function registra(o) {
  const { ruolo, distanza, specie } = o.userData;
  if (!ruolo || !distanza) throw Error('Dati di istanza incompleti ' + o.name);
  const a = o.instanceMatrix.array.slice(),
    m = o.material;
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  o.frustumCulled = false;
  o.castShadow = ruolo !== 'prato';
  o.receiveShadow = ruolo !== 'fronde';
  if (ruolo === 'fronde') {
    m.map.anisotropy = coarse ? 2 : 4;
    foglie(T, m, wind);
  }
  ripetuti.push({ o, a, ruolo, specie, distanza });
}

function updateDetails() {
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

export async function createWorld(canvas, avvio) {
  const input = await avvio.assets();
  world = canvas;
  build();
  resize(1);
  model = await unpack(input);
  input.glb = input.map = null;
  avvio.update(4, 0.83);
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
  const sectors = territorio(
    model,
    tiles,
    alt,
    () => {
      shadowDirty = true;
    },
    input.catalog,
  );
  let rangeFactor = 1;
  function sectorUpdate(camera, range = rangeFactor) {
    const zoom = camera.isOrthographicCamera
      ? 1
      : Math.max(1, Math.min(1.9, Math.round(bins.eye.factor * 5) * 0.2));
    sectors.update(camera, quality, range * zoom, bins.eye.lead);
  }
  const roofs = new Superfici(model);
  const gates = portali(model, sky);
  const bins = cells(model, visibility(alt), input.livelli);
  avvio.stats.gerarchia = bins.stats;
  const field = istanze(model, ripetuti, wind, visibility(alt));
  avvio.stats.istanze = field.stats;
  await avvio.fase(5);
  const pbr = await preparaTexture(avvio, renderer, coarse ? 1024 : 2048);
  const gi = sonde(scene, renderer, pbr, fill);
  pbr.info.trattati = rivesti(model, pbr, gi, skyMat.uniforms);
  pbr.info.ibl = !!gi.reflection;
  pbr.info.probes = 1024 * 1024;
  const textures = new Set();
  for (const layer of Object.values(pbr.surfaces)) {
    textures.add(layer.map);
    textures.add(layer.mask);
    textures.add(layer.normal);
  }
  model.traverse((o) => {
    const m = o.material;
    if (m)
      for (const slot of ['map', 'normalMap', 'bumpMap', 'emissiveMap', 'alphaMap'])
        if (m[slot]?.image) textures.add(m[slot]);
  });
  let index = 0;
  for (const t of textures) {
    renderer.initTexture(t);
    avvio.update(5, 0.74 + (0.26 * ++index) / Math.max(1, textures.size));
  }
  let occlusion = true,
    blur = 0,
    old = 0,
    t = 0;
  function tune(opt) {
    quality = Number(opt.quality);
    occlusion = quality > 0 && opt.ao;
    blur = opt.blur;
    details = quality > 0;
    field.refresh();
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
    const transfer = gates.inizio(cam, s);
    if (transfer) shadowDirty = true;
    if (!gates.closed) {
      updateDetails();
      bins.eye.height = renderer.domElement.height;
      if (bins.cull(cam, quality, rangeFactor, scene.fog?.density, transfer)) shadowDirty = true;
      sectorUpdate(cam);
      if (field.update(cam, bins.eye)) shadowDirty = true;
    }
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
    gates.fine();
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
    if (aerial) camera.position.y = temp;
    if (bins.cull(camera, quality, range)) shadowDirty = true;
    sectorUpdate(camera, range);
    field.update(camera, bins.eye);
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
    pbr,
    gi,
    wind,
    bins,
    portali: gates,
    field,
    hdr: !!sulPosto,
    sectors,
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
    strade: (level) => indiceStrada(nav, extra, level),
    hit,
    tune,
    resize,
    get ratio() {
      return ratio;
    },
    touchShadow: () => (shadowDirty = true),
  };
}
