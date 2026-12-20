import { capanna } from './quartieri/Capanna.js';
import { tascabile } from './render/tascabile.js';
import { limitiAutomatici, limitiPortatili } from './video/Portatile.js';
import { matrice, massimi, portatile } from './video/Profili.js';
import { regolazioni } from './video/Regolatore.js';
import { perimetro } from './fisica/Perimetro.js';
import { Contorni } from './fisica/Contorni.js';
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
import { superficie } from './res6.js';
import { ordineOpachi } from './render/ottica.js';
import { campoDensita } from './render/Bruma.js';
import { cinema } from './render/cinema.js';
import lamps6 from './lampioni6.json';
import shops6 from './locali_luce6.json';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { rami } from './render/rami.js';
import { edera } from './render/edera.js';
import { stagione } from './render/stagioni.js';
import { calpestio, pota } from './render/calpestio.js';
import { prato } from './render/erba.js';
import { orme } from './render/orme.js';
import { strade } from './render/strade.js';
import { accessi } from './render/accessi.js';
import { balconi } from './render/balconi.js';
import { ferramenta } from './render/parti.js';
import { caffe } from './render/caffe.js';
import { cascata } from './render/cascate.js';
import { sonde } from './render/sonde.js';
import { contrade } from './quartieri/Contrade.js';
import { varchiPubblici } from './notte/Piante.js';
import { sezioni } from './render/Sezioni.js';
import { rivesti } from './render/materia.js';
import { preparaTexture } from './avvio/texture.js';
import { istanze } from './render/istanze.js';
import { portali } from './render/portali.js';
import { cells } from './cells.js';

const $ = (s) => document.getElementById(s),
  v = (...a) => new T.Vector3(...a);
const clamp = T.MathUtils.clamp,
  D = Math.PI / 180;
let coarse = false;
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
  wind = { value: 0, stagione: stagione() };
import { suoloLuco } from './sistemi/Suolo.js';
const { terrain, alt } = suoloLuco();
let ombre;
let profilo = massimi(matrice('medium'));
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
function costruisciRenderer() {
  renderer = new T.WebGLRenderer({
    canvas: world,
    antialias: !coarse,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.setOpaqueSort(ordineOpachi());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = false;
}
function build() {
  costruisciRenderer();
  scene = new T.Scene();
  luci6 = luciSerali(T, scene, lamps6, shops6);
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
  sky.renderOrder = 99;
  scene.add(sky);
  scene.fog = new T.FogExp2(0xd4e1df, 0.0034);
  ombre = cascata(renderer);
  sulPosto = coarse ? tascabile(T, renderer) : cinema(T, renderer, false, ombre);
  sun = ombre.sun;
  fill = new T.HemisphereLight();
  scene.add(fill, sun);
  changeLight(false);
}
function resize(scale = ratio) {
  ratio = scale;
  const dpr =
    Math.min(
      devicePixelRatio,
      profilo.maxDpr,
      Math.sqrt(profilo.pixels / Math.max(1, innerWidth * innerHeight)),
    ) * ratio;
  const canvas = renderer.domElement;
  if (
    Math.abs(dpr - renderer.getPixelRatio()) > 0.00001 ||
    canvas.width !== Math.floor(innerWidth * dpr) ||
    canvas.height !== Math.floor(innerHeight * dpr)
  )
    renderer.setDrawingBufferSize(innerWidth, innerHeight, dpr);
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
  // Il salice alla fermata ricadeva fin sotto gli occhi dei passeggeri.
  // Potatura laterale identica sui tre LOD. Il fusto resta nella stessa aiuola.
  if (ruolo === 'tronco' || ruolo === 'fronde') {
    for (let i = 0; i < a.length; i += 16) {
      if (Math.abs(a[i + 12] - 48.81) > 0.05 || Math.abs(a[i + 14] + 100.71) > 0.05) continue;
      for (const k of [0, 1, 2, 8, 9, 10]) a[i + k] *= 0.44;
    }
  }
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
    const show = details;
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
export async function createWorld(canvas, avvio, opzioni) {
  coarse = portatile(opzioni || {});
  world = canvas;
  build();
  const input = await avvio.assets(opzioni, renderer);
  const memoriaLimitata = navigator.deviceMemory > 0 && navigator.deviceMemory <= 4;
  profilo = massimi(opzioni ?? matrice('medium'), renderer.capabilities, memoriaLimitata);
  resize(opzioni?.resolution ?? 1);
  model = await unpack(input);
  input.glb = input.map = null;
  avvio.update(4, 0.83);
  prepareModel();
  const extra = aggiungiEdifici(T, scene, alt, model, detailCells);
  const kit = ferramenta(model, ripetuti),
    rampicanti = edera(kit, wind, alt);
  extra.push(...aggiungiMuri(T, model, alt, rampicanti.muro));
  avvio.stats.rampicanti = rampicanti.esempi;
  botteghe(T, model, alt, extra);
  fermate(T, model, alt, extra);
  vicoloBlocked = correggiVicolo(T, model, alt, ripetuti);
  valeri(T, model, alt);
  capanna(model);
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
  let rangeFactor = 1,
    forzaDettagli = false;
  const video = { frame: 0 };
  function sectorUpdate(camera, range = rangeFactor) {
    const zoom = camera.isOrthographicCamera
      ? 1
      : Math.max(1, Math.min(1.9, Math.round(bins.eye.factor * 5) * 0.2));
    sectors.update(camera, quality, range * zoom, bins.eye.lead);
  }
  const roofs = new Superfici(model);
  const gates = portali(model, sky);
  const fineLuco = perimetro(scene, alt);
  avvio.stats.citofoni = accessi(kit, model, ripetuti, (scene.userData.infissi = []));
  avvio.stats.cordoli = strade(kit, model, alt);
  avvio.stats.terrazze = balconi(kit, model, wind, alt, (scene.userData.balconi = []));
  const suoloEsistente = calpestio(model, alt);
  const bins = cells(model, visibility(alt), input.livelli);
  if (sulPosto && !coarse) scene.userData.campoDensita = campoDensita(alt);
  avvio.stats.gerarchia = bins.stats;
  caffe(kit, alt);
  avvio.stats.finiture = kit.chiudi();
  const contrada = contrade(model, bins, ripetuti, alt, roofs, scene.userData);
  avvio.stats.quartieri = scene.userData.quartieri = contrada.stats;
  const passaggi = sezioni(bins, varchiPubblici);
  passaggi.attiva(true);
  avvio.stats.aperture = passaggi.stats;
  const ingressi = sezioni(bins);
  const sopra = contrada.superficie(suoloEsistente);
  avvio.stats.ripuliti = pota(ripetuti, sopra);
  const pratoVicino = prato(model, sopra, blocked, wind);
  const impronte = orme(model, sopra, alt);
  avvio.stats.rami = rami(model, ripetuti, wind);
  const field = istanze(model, ripetuti, wind, visibility(alt));
  avvio.stats.istanze = field.stats;
  await avvio.fase(5);
  const pbr = await preparaTexture(avvio, renderer, profilo.worldTextures);
  const gi = sonde(scene, renderer, pbr, fill);
  Object.assign(gi.u, contrada.chiarore.uniformi);
  pbr.info.trattati = rivesti(model, pbr, gi, skyMat.uniforms, wind.stagione);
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
  function adatta(opt, step = 0) {
    const update = regolazioni(opt, step);
    Object.assign(video, profilo, update);
    if (coarse) {
      const l = limitiAutomatici(opt, step);
      const vis = limitiPortatili(opt.baseVideo, l.dettaglio);
      video.detail = vis.detail;
      video.geometry = vis.geometry;
      video.luci = l.luci;
      video.animazioni = profilo.animazioni * l.velocita;
      video.worldTextures = Math.min(profilo.worldTextures, l.texture, pbr.info.limit);
      video.fpsTextures = Math.min(profilo.fpsTextures, l.texture);
      video.shadows = l.ombre;
      ombre.tune(l.ombre);
      scene.userData.limiteFanali = l.luci;
      scene.userData.fanali.forEach(({ light }, i) => {
        light.visible = i < profilo.luci;
      });
      pbr.select(video.worldTextures, opt.aniso);
      details = l.dettaglio > 0;
    }
    scene.userData.particelle = update.particles;
    field.conf.level = video.detail;
    field.conf.density = update.foliage;
    bins.eye.base = video.geometry;
    rangeFactor = profilo.view * update.range;
    forzaDettagli = true;
    field.refresh();
    sulPosto?.tune({ ...opt, ...update, reflections: [0, 0.75, 1.23, 2, 3][update.reflections] });
    if (Math.abs(update.resolution - ratio) > 0.001) resize(update.resolution);
  }
  function tune(raw) {
    // Anche le viste di ispezione possono fornire solo le vecchie tre qualità.
    const opt = { ...matrice(['potato', 'medium', 'high'][raw.quality]), ...raw };
    quality = +opt.quality;
    profilo = massimi(opt, renderer.capabilities, memoriaLimitata);
    wind.stagione.set(opt.season);
    if (!coarse) pbr.select(profilo.worldTextures, opt.aniso);
    details = opt.lod > 0;
    if (evening !== !!opt.evening) changeLight();
    scene.fog.density = [0.006, 0.0043, 0.0037][quality] * profilo.haze;
    if (!coarse) ombre.tune(opt.shadows);
    resize(opt.resolution);
    adatta(opt);
    shadowDirty = true;
  }
  function draw(dt, s, vm, cinematic = false) {
    video.frame++;
    fineLuco(cam.position);
    wind.value += dt;
    impronte.update(dt, s, scene.userData.atmosfera);
    sky.position.copy(cam.position);
    const transfer = gates.inizio(cam, s);
    if (transfer) {
      shadowDirty = true;
      ombre.invalidate();
    }
    if (!gates.closed) {
      updateDetails();
      bins.eye.height = renderer.domElement.height;
      if (bins.cull(cam, quality, rangeFactor, scene.fog?.density, transfer || forzaDettagli))
        shadowDirty = true;
      forzaDettagli = false;
      if (contrada.aggiorna(bins.eye)) shadowDirty = true;
      sectorUpdate(cam);
      pratoVicino.update(bins.eye, scene.userData.atmosfera, field.conf.density);
      if (field.update(cam, bins.eye)) shadowDirty = true;
    }
    ombre.update(cam, skyMat.uniforms.lightdir.value, dt, shadowDirty, gates.closed);
    shadowDirty = false;
    luci6(cam.position, evening);
    renderer.info.reset();
    renderer.autoClear = true;
    const vista = scene.userData.diagnosi;
    if (vista) vista.draw(scene, cam, sky);
    else if (sulPosto)
      sulPosto(
        scene,
        cam,
        evening,
        s,
        !s.indoor && quality > 0 ? skyMat.uniforms.lightdir.value : null,
        cinematic,
      );
    else renderer.render(scene, cam);
    gates.fine();
    scene.userData.istantanea?.(renderer.domElement, cam);
    if (vm && !vista) {
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(vm.scene, vm.camera);
      renderer.autoClear = true;
    }
  }
  function geoView(camera) {
    const restore = cam;
    fineLuco(camera.position);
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
    if (contrada.aggiorna(bins.eye)) shadowDirty = true;
    sectorUpdate(camera, range);
    field.update(camera, bins.eye);
    pratoVicino.update(bins.eye, scene.userData.atmosfera, field.conf.density);
    sky.position.copy(camera.position);
    shadowDirty = true;
    ombre.update(camera, skyMat.uniforms.lightdir.value, 0.2, true);
    luci6(camera.position, evening);
    renderer.info.reset();
    renderer.autoClear = true;
    renderer.render(scene, camera);
    sky.visible = true;
    scene.fog = fog;
    fog.density = density;
    ombre.invalidate();
    cam = restore;
    shadowDirty = true;
  }
  function hit(ray, reach) {
    return bins.hit(ray, reach);
  }
  return {
    sun,
    video,
    adatta,
    ombre,
    impronte,
    pratoVicino,
    fill,
    skyMat,
    segni6,
    pbr,
    chiarore: contrada.chiarore,
    gi,
    wind,
    bins,
    ingressi,
    portali: gates,
    field,
    get hdr() {
      return !!sulPosto;
    },
    get film() {
      return sulPosto;
    },
    sectors,
    geoView,
    prime: sectors.prime,
    setRange(scale) {
      rangeFactor = scale;
    },
    scene,
    cam,
    get renderer() {
      return renderer;
    },
    model,
    roofs,
    draw,
    esterna(dt, s, camera) {
      const save = cam;
      cam = camera;
      try {
        draw(dt, s, null, true);
      } finally {
        cam = save;
      }
    },
    alt,
    blocked,
    contorni: new Contorni(alt, true, roofs),
    strade: (level) => indiceStrada(nav, extra, level),
    hit,
    tune,
    resize,
    get ratio() {
      return ratio;
    },
    smontaVideo(vm) {
      // Rimuove gli ascoltatori di rilascio quando appartengono ancora
      // al vecchio contesto. Geometrie CPU e stato partita restano vivi.
      const materiali = new Set();
      for (const root of [scene, vm?.scene])
        root?.traverse((o) => {
          if (o.isInstancedMesh) o.dispatchEvent({ type: 'dispose' });
          if (o.material)
            for (const m of Array.isArray(o.material) ? o.material : [o.material]) materiali.add(m);
        });
      for (const m of materiali) if (renderer.properties.has(m)) m.dispose();
      renderer.dispose();
    },
    ripristina(opt, step) {
      costruisciRenderer();
      ombre.riprendi(renderer);
      sulPosto = coarse ? tascabile(T, renderer) : cinema(T, renderer, false, ombre);
      adatta(opt, step);
      resize(video.resolution);
      shadowDirty = forzaDettagli = true;
    },
    touchShadow: () => (shadowDirty = true),
  };
}
