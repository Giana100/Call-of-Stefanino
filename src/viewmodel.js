// Overlay sportivo. Le quote di questo spazio di animazione sono in millimetri.
import * as T from 'three';
import { dito, pollice } from './render/dita.js';
import { tessileFPS, sporco, contatti } from './render/tessuto.js';
import { EQUIPMENT, PRODUCTS_BY_ID } from './sistemi/Dispensa.js';
import { inquadra } from './dispensa/Inquadratura.js';
import { creaPioggia } from './moto/Dosatore.js';
import { Dettagli } from './moto/Dettagli.js';
import { solveArm, AnimationController, GRIPS } from './sistemi/AnimationController.js';
import { creaScultura } from './officina.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const V = T.Vector3,
  PI = Math.PI,
  clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp;
const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const edge = 0x41494c,
  axis = new V(0, 0, 1);
function group(p) {
  let o = new T.Group();
  p.add(o);
  return o;
}
function mesh(p, g, m) {
  let o = new T.Mesh(g, m);
  p.add(o);
  return o;
}
function mat(m = 0.18, r = 0.57) {
  return new T.MeshStandardMaterial({ vertexColors: true, metalness: m, roughness: r });
}
// Raggruppa le parti rigide. Per ogni vertice mantiene gli indici delle ossa
// e la tinta di base, così le modifiche al profilo non ricreano le geometrie.
function batch() {
  const pos = [],
    nor = [],
    rgb = [],
    indices = [],
    bones = [],
    weights = [],
    superficie = [],
    swatches = [];
  function put(geo, c, x, y, z, rot = [0, 0, 0], bone = 0, scale = [1, 1, 1]) {
    const id = pos.length / 3,
      m = new T.Matrix4().compose(
        new V(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(...rot)),
        new V(...scale),
      );
    geo.applyMatrix4(m);
    const a = geo.attributes,
      k = Array.isArray(c) ? c : [c, 1],
      col = new T.Color(typeof k[0] === 'string' ? 0xffffff : k[0]).multiplyScalar(k[1]);
    for (let i = 0; i < a.position.count; i++) {
      pos.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i));
      nor.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
      rgb.push(col.r, col.g, col.b);
      if (a.fine) superficie.push(a.fine.getX(i), a.fine.getY(i), a.fine.getZ(i));
      else superficie.push(0, 0, 1);
      if (typeof bone === 'function') {
        let n = bone(a.position.getZ(i), i),
          b = Math.floor(n);
        bones.push(b, n === b ? b : b + 1, 0, 0);
        weights.push(1 - (n - b), n - b, 0, 0);
      } else {
        bones.push(bone, 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
    }
    if (typeof k[0] === 'string') swatches.push([id, pos.length / 3, k[0], k[1]]);
    for (let i = 0; i < (geo.index?.count ?? a.position.count); i++)
      indices.push(id + (geo.index ? geo.index.getX(i) : i));
    geo.dispose();
  }
  function box(c, x, y, z, w, h, d, r = 0, rot, b) {
    put(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, rot, b);
  }
  function cyl(c, x, y, z, r, h, dir = 'z', n = 16, b, r2 = r) {
    put(
      new T.CylinderGeometry(r, r2, h, n),
      c,
      x,
      y,
      z,
      dir === 'z' ? [PI / 2, 0, 0] : dir === 'x' ? [0, 0, -PI / 2] : [0, 0, 0],
      b,
    );
  }
  function ring(c, x, y, z, r, t, dir = 'z', n = 24, b) {
    put(
      new T.TorusGeometry(r, t, 6, n),
      c,
      x,
      y,
      z,
      dir === 'z' ? [0, 0, 0] : dir === 'x' ? [0, PI / 2, 0] : [PI / 2, 0, 0],
      b,
    );
  }
  function oval(c, x, y, z, w, h, d, b, rot) {
    put(new T.SphereGeometry(1, 12, 8), c, x, y, z, rot, b, [w, h, d]);
  }
  function finish(parent, material, joints) {
    const geo = new T.BufferGeometry();
    const attr = (name, arr, n) => geo.setAttribute(name, new T.Float32BufferAttribute(arr, n));
    attr('position', pos, 3);
    attr('normal', nor, 3);
    attr('color', rgb, 3);
    geo.setIndex(indices);
    let obj;
    if (joints) {
      attr('superficie13', superficie, 3);
      geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(bones, 4));
      attr('skinWeight', weights, 4);
      obj = new T.SkinnedMesh(geo, material);
      obj.add(joints[0]);
      obj.bind(new T.Skeleton(joints));
      obj.frustumCulled = false;
      parent.add(obj);
    } else obj = mesh(parent, geo, material);
    const tint = new T.Color();
    obj.recolor = (p) => {
      const a = geo.attributes.color;
      for (const [from, to, k, v] of swatches) {
        tint.set(p[k]).multiplyScalar(v);
        for (let i = from; i < to; i++) a.setXYZ(i, tint.r, tint.g, tint.b);
      }
      a.needsUpdate = true;
    };
    return obj;
  }
  return { put, box, cyl, ring, oval, finish };
}
function bones() {
  const list = [];
  function joint(name, parent, x, y, z) {
    const b = new T.Bone();
    b.name = name;
    b.position.set(x, y, z);
    if (parent >= 0) list[parent].add(b);
    return list.push(b) - 1;
  }
  return { joint, list };
}
function arm(scene, rig, side, tracce) {
  const left = side < 0,
    g = 'gloves',
    a = 'accent',
    s = 'cloth';
  const textile = mat(0.025, 0.86),
    palm = batch(),
    fingers = bones();
  const pattern = { value: 0 },
    tint = { value: new T.Color() },
    apertura = { value: 0 };
  tessileFPS(textile, pattern, tint, apertura, tracce, false);
  const { box, oval } = palm;
  fingers.joint('Carpo', -1, 0, 0, 0);
  // Palmo, dorso anatomico, protezione sulle nocche, pollice opponibile.
  oval(g, side * 33, 0, 0, 22, 44, 40);
  oval([g, 0.75], side * 42, -3, 21, 25, 34, 28);
  box([g, 1.22], side * 49, 2, 2, 18, 66, 54, 8, [0, -side * 0.22, 0]);
  box('vest', side * 58, 3, 1, 6, 51, 37, 2, [0, -side * 0.22, 0]);
  for (let j = -1; j < 2; j++) box([g, 1.7], side * 61, 1 + j * 11, 1, 4, 5, 26, 1, [0, -side * 0.22, 0]);
  box([a, 0.28], side * 60, 26, 1, 5, 3, 20, 1);
  const [thumb, thumbTip] = pollice(palm, side, fingers);
  const knuckles = [];
  for (let j = 0; j < 4; j++) knuckles.push(dito(palm, side, j, fingers));
  for (const e of [-1, 1]) {
    for (let j = 0; j < 13; j++) {
      const z = -20 + 3.35 * j;
      palm.box([g, 2.12], side * (56.12 + z * 0.213), e * 28.27 + 2, z, 0.96, 0.89, 2.21, 0.32, [
        0,
        -side * 0.22,
        0,
      ]);
    }
  }
  const hand = palm.finish(rig, textile, fingers.list);
  hand.name = left ? 'Guanto sinistro' : 'Guanto destro';
  const sleeve = batch(),
    fore = bones();
  fore.joint('Polso', -1, 0, 0, 0);
  fore.joint('Radio', 0, 0, 0, 117);
  fore.joint('Gomito', 1, 0, 0, 151);
  function shape(pts, c) {
    const geo = new T.LatheGeometry(
      pts.map(([z, r]) => new T.Vector2(r, z)),
      36,
    );
    if (c === s) {
      const p = geo.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j),
          y = p.getY(j),
          z = p.getZ(j);
        const a = Math.atan2(z, x),
          fall = smooth(43, 85, y);
        const amount =
          1 +
          fall *
            (0.023 * Math.sin(a * 4 + 0.03 * y) +
              0.013 * Math.sin(a * 7 - 0.026 * y) +
              0.021 * Math.sin(a * 3 + y * 0.098));
        p.setXYZ(j, x * amount, y + fall * 3.64 * Math.sin(3 * a + 0.074 * y), z * amount);
      }
      geo.computeVertexNormals();
    }
    sleeve.put(geo, c, 0, 0, 0, [PI / 2, 0, 0], (z) => clamp(z / 139, 0, 1.999), [1, 1, 0.92]);
  }
  shape(
    [
      [-17, 1],
      [-15, 27],
      [0, 32],
      [41, 35],
      [55, 34],
      [58, 1],
    ],
    g,
  );
  shape(
    [
      [12, 33],
      [14, 35],
      [31, 36],
      [34, 34],
    ],
    'vest',
  );
  shape(
    [
      [22, 36],
      [24, 36.3],
    ],
    [g, 1.7],
  );
  shape(
    [
      [38, 30],
      [46, 37],
      [64, 37],
      [69, 41],
      [75, 43],
      [81, 41],
      [86, 45],
      [93, 43],
      [101, 47],
      [126, 50],
      [149, 56],
      [163, 55],
      [179, 57],
      [188, 60],
      [193, 56],
      [202, 59],
      [224, 58],
      [236, 62],
      [248, 59],
      [270, 63],
      [290, 60],
      [328, 50],
      [328, 0],
    ],
    s,
  );
  shape(
    [
      [42, 35],
      [44, 39],
      [59, 40],
      [64, 37],
    ],
    [s, 0.63],
  );
  for (let k of [47, 56])
    shape(
      [
        [k, 40],
        [k + 1.5, 40],
      ],
      [s, 1.55],
    );
  sleeve.box('vest', 0, 33, 23, 27, 9, 23, 4);
  sleeve.box(edge, 0, 38, 23, 21, 5, 18, 3);
  sleeve.box([g, 1.6], 0, 40.6, 23, 13.7, 0.84, 11.5, 0.36);
  for (let j = -2; j <= 2; j++) sleeve.box([g, 0.51], j * 2.45, 41.15, 23, 0.96, 0.64, 8.47);
  sleeve.box([a, 0.38], -8.43, 40.53, 23, 1.81, 0.65, 8.47);
  shape(
    [
      [68, 41],
      [69, 41.5],
    ],
    [s, 0.65],
  );
  // Rinforzo in tessuto cucito sul lato esterno del polso.
  for (let i = -3; i <= 3; i++) {
    const f = i * 0.225;
    sleeve.box([g, 1.35], Math.sin(f) * 37, Math.cos(f) * 34, 13, 5, 1.75, 3, 0.8, [0, 0, -f]);
  }
  const fabric = mat(0.02, 0.87);
  for (const k of [47, 56])
    for (let i = 0; i < 32; i++) {
      const a = (2 * PI * i) / 32;
      sleeve.box(
        [g, 1.61],
        Math.sin(a) * 40,
        Math.cos(a) * 36.89,
        k + 0.26,
        4.46,
        0.74,
        0.91,
        0,
        [0, 0, -a],
        (z) => z / 139,
      );
    }
  tessileFPS(fabric, pattern, tint, apertura, tracce, true);
  const part = sleeve.finish(scene, fabric, fore.list);
  part.name = left ? 'Avambraccio sinistro' : 'Avambraccio destro';
  const braccio = part.geometry;
  const { position, normal } = braccio.attributes;
  const pieghe = position.array.slice(),
    anatomia = position.array.slice();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    if (z < 62 || Math.hypot(x, y) < 2) continue;
    const f = clamp((z - 58) / 270, 0, 1);
    const angolo = Math.atan2(y, x);
    const interno = Math.cos(angolo) * side;
    const gomito = smooth(0.63, 1, f);
    const a = 36.5 + 19 * smooth(0, 0.78, f) - 5.5 * gomito;
    const b = Math.sin(angolo * 3.1 + f * 2.39) * 0.031 + 0.04 * interno * Math.sin(f * PI);
    anatomia[i * 3] = side * 2.93 * Math.sin(f * PI) + a * (1 + b) * Math.cos(angolo);
    anatomia[i * 3 + 1] = a * 0.91 * (1 + b) * Math.sin(angolo) + 4.2 * gomito;
  }
  braccio.computeBoundingSphere();
  const tessuto = normal.array.slice();
  position.array.set(anatomia);
  braccio.computeVertexNormals();
  const osso = normal.array.slice();
  position.array.set(pieghe);
  normal.array.set(tessuto);
  let scoperto = false;
  const wrist = new V(),
    dir = new V(),
    elbow = new V(),
    pole = new V(),
    shoulder = new V();
  const presaQ = new T.Quaternion(),
    assetto = new T.Euler();
  function pose(x, y, z, open, reach, fire, run, t, twist = 0, vincolo) {
    const p = vincolo?.p,
      peso = vincolo?.peso ?? 0;
    hand.position.set(x, y, z);
    hand.rotation.set(
      (left ? -0.07 : -0.275) + reach * 0.21,
      side * (0.05 + reach * 0.24),
      -side * 0.065 - reach * 0.18 + twist,
    );
    if (peso > 0) {
      presaQ.setFromEuler(assetto.set(p[3], p[4], p[5] + twist * 0.035, 'YZX'));
      hand.quaternion.slerp(presaQ, peso);
    }
    apertura.value = clamp(peso > 0 ? mix(open, (p[6] + p[7] + p[8] + p[9]) * 0.25, peso) : open, 0, 1);
    fingers.list[thumb].rotation.x = 0.21 * open - 0.04 * fire;
    fingers.list[thumbTip].rotation.y = -side * (0.31 * open - 0.047 * fire);
    fingers.list[thumbTip].rotation.x = 0.15 * open;
    fingers.list[thumb].rotation.y = -side * 0.18 * open;
    fingers.list[thumb].rotation.z = 0;
    if (peso > 0) {
      const a = fingers.list[thumb].rotation,
        b = fingers.list[thumbTip].rotation;
      a.x = mix(a.x, p[10], peso);
      a.y = mix(a.y, p[11], peso);
      a.z = p[12] * peso;
      b.y = mix(b.y, p[13], peso);
      b.x *= 1 - peso;
    }
    for (let j = 0; j < 4; j++) {
      let [i, k, l] = knuckles[j],
        f = open * (1 - j * 0.06);
      if (!left && j === 0) f = Math.max(f, 0.2 - 0.26 * fire);
      f = clamp(f + 0.035 * Math.sin(5.2 * t + j * 1.65) * open, -0.15, 1.12);
      if (peso > 0) f = mix(f, p[6 + j] - (j === 0 && !left ? 0.065 * fire : 0), peso);
      if (vincolo?.libera) f = mix(f, 0.94, vincolo.libera);
      fingers.list[i].rotation.y = -side * (0.365 * f + 0.011 * (1 - peso) * Math.sin(t * 3 + j));
      fingers.list[i].rotation.x = (1.5 - j) * 0.091 * f;
      fingers.list[k].rotation.y = -side * 0.893 * f;
      fingers.list[l].rotation.y = -side * 0.95 * f;
    }
    wrist
      .set(side * 52, -7, 24)
      .applyQuaternion(hand.quaternion)
      .add(hand.position)
      .applyQuaternion(rig.quaternion)
      .add(rig.position);
    shoulder.set(
      side * (186 + 4 * Math.cos(2.2 * t)),
      -192 + Math.sin(t * 2.6) * 5 - 21 * run,
      69 + run * 17,
    );
    pole.set(
      side * (396 + 31 * run + Math.max(0, wrist.y + 100) * 1.3),
      -424 - 27 * run,
      -161 + 0.38 * wrist.z,
    );
    solveArm(shoulder, wrist, pole, 321, 285, elbow);
    // L'avambraccio del rig termina al gomito. Quando la presa sale
    // teniamo la giunzione, incluso il raggio della manica, sotto il
    // bordo inferiore della camera delle mani (54° di campo verticale).
    elbow.y = Math.min(elbow.y, 0.50952545 * elbow.z - 81);
    dir.subVectors(elbow, wrist);
    part.position.copy(wrist);
    part.scale.z = clamp(dir.length() / 278, 0.44, 2.72);
    part.quaternion.setFromUnitVectors(axis, dir.normalize());
    fore.list[0].rotation.z = side * 0.42 - reach * 0.56;
    fore.list[1].rotation.z = reach * 0.37;
    fore.list[2].rotation.x = 0.08 + run * 0.14;
  }
  function customize(p) {
    pattern.value = Number(p.outfit) || 0;
    tint.value.set(p.skin);
    hand.recolor(p);
    const corto = pattern.value === 1;
    if (corto !== scoperto) {
      scoperto = corto;
      position.array.set(corto ? anatomia : pieghe);
      normal.array.set(corto ? osso : tessuto);
      normal.needsUpdate = position.needsUpdate = true;
    }
    part.recolor({ ...p, cloth: corto ? p.vest : p.cloth });
  }
  return { pose, customize, wrist, elbow, hand, part, apertura };
}

export function device(rig, small, id = small ? 6 : 0, variant = 0, limite) {
  return creaScultura(rig, EQUIPMENT[id] ?? EQUIPMENT[0], 'fps', variant, limite);
}
function smonta(kit) {
  const risorse = new Set();
  kit.root.removeFromParent();
  kit.root.traverse((o) => {
    if (o.geometry) risorse.add(o.geometry);
    if (o.material) risorse.add(o.material);
    if (o.isInstancedMesh) risorse.add(o);
  });
  for (const a of risorse) a.dispose();
}
export function createViewmodel(variante = () => 0) {
  let limite;
  function regola(px) {
    if (limite === px) return;
    limite = px;
    for (const id of presenti) {
      smonta(kits[id]);
      kits[id] = null;
    }
    presenti.clear();
  }
  const camera = new T.PerspectiveCamera(54, 16 / 9, 8, 2300);
  const scene = new T.Scene(),
    rig = group(scene),
    muzzle = new V();
  scene.name = 'Prima persona';
  rig.name = 'Attrezzatura';
  const hemi = new T.HemisphereLight(0xf8fbff, 0xb19170, 1.34);
  const sun = new T.DirectionalLight(0xfff1d8, 2.74);
  sun.position.set(-0.66, 0.85, 0.32);
  const rim = new T.DirectionalLight(0xabc8ed, 2.05);
  rim.position.set(0.51, 0.33, -0.88);
  scene.add(hemi, sun, rim);
  const animation = new AnimationController();
  const kits = [],
    presenti = new Set();
  const usura = sporco(),
    contatto = contatti(usura.tracce);
  const left = arm(scene, rig, -1, usura.tracce),
    right = arm(scene, rig, 1, usura.tracce);
  // Quando esce dalla cache l'ultimo kit che usa un materiale, Three
  // libera anche il programma. Questi campioni restano fuori dalla
  // scena e mantengono i programmi per la vita della visuale in soggettiva.
  let campioni;
  function campioniArmi() {
    if (campioni) return campioni;
    const prepara = (spec) => {
      // Bastano le stesse proprietà del materiale per la precompilazione.
      const kit = creaScultura(new T.Group(), spec, 'fps', 0, 48);
      const fx = new Dettagli(kit, spec.key);
      contatto.vesti(kit);
      return { kit, fx };
    };
    const pizza = prepara(PRODUCTS_BY_ID.pizza);
    const tortello = prepara(PRODUCTS_BY_ID.quattordici);
    const vetro = prepara(PRODUCTS_BY_ID.uvetta);
    const riserva = prepara(PRODUCTS_BY_ID.vinsanto);
    campioni = new T.Group();
    campioni.visible = false;
    campioni.add(
      tortello.kit.base,
      pizza.kit.cell,
      pizza.fx.cheese[0],
      pizza.fx.crumb,
      tortello.fx.mist,
      vetro.kit.pieces[6],
      riserva.kit.base,
      riserva.kit.pieces[6],
      creaPioggia(),
    );
    return campioni;
  }
  function customize(profile = {}) {
    const p = {
      skin: '#c68a63',
      cloth: '#48554a',
      vest: '#293533',
      gloves: '#23292a',
      accent: '#eab259',
      ...profile,
    };
    for (const [key, value] of Object.entries(p))
      if (typeof value === 'string' && /^[a-f0-9]{6}$/i.test(value)) p[key] = '#' + value;
    left.customize(p);
    right.customize(p);
  }
  function resize(aspect) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  let swayX = 0,
    swayY = 0;
  const darkSun = new T.Color(0xffa35b),
    daySun = new T.Color(0xfff1d8);
  let evening = 0;
  function update(dt, state, meteo) {
    usura.update(dt, state, meteo);
    // Durante il gesto il modello da lancio usa il suo rig originale.
    // La primaria rimane nello slot con tutto il proprio stato.
    const azione = state.rapida;
    if (azione?.kind === 'grenade') {
      const t = azione.t,
        mano = t >= 0.119 && t < 0.767;
      const swap =
        t < 0.119
          ? t / 0.119
          : t < 0.274
            ? 1 - (t - 0.119) / 0.155
            : t < 0.58
              ? 0
              : t < 0.767
                ? (t - 0.58) / 0.187
                : 1 - (t - 0.767) / 0.233;
      const w = mano ? azione.id : state.weapon;
      state = Object.assign(Object.create(state), {
        weapon: w,
        ads: state.ads * (1 - Math.min(1, t * 8.4)),
        swap,
        motionAge: 6,
        motionWeapon: mano ? w : -1,
        gesture: null,
        kick: 0,
        flash: 0,
        primario: false,
      });
    }
    const {
      time = 0,
      ads = 0,
      speed = 0,
      sprint = 0,
      strafe = 0,
      forward = 0,
      phase = 0,
      bob = 1,
      land = 0,
      air = 0,
      crouch = 0,
      prone = 0,
      vault = 0,
      lookX = 0,
      lookY = 0,
      kick = 0,
      reload = -1,
      empty = false,
      swap = 0,
      weapon: scelta = 0,
      wall = 0,
    } = state;
    const weapon = EQUIPMENT[scelta] ? scelta : 0;
    const active = +EQUIPMENT[weapon].compact;
    const stile = variante(weapon);
    let kit = kits[weapon];
    if (!kit || kit.variante !== stile) {
      if (kit) {
        smonta(kit);
        presenti.delete(weapon);
      }
      kit = kits[weapon] = device(rig, !!active, weapon, stile, limite);
    }
    if (!kit.root.visible || !presenti.has(weapon)) {
      presenti.delete(weapon);
      presenti.add(weapon);
      if (presenti.size > (limite >= 4096 ? 2 : 5)) {
        const id = presenti.values().next().value;
        smonta(kits[id]);
        presenti.delete(id);
        kits[id] = null;
      }
      for (const id of presenti) kits[id].root.visible = id === weapon;
    }
    const fade = 1 - Math.exp(-dt * 15),
      den = Math.max(dt, 0.004);
    swayX = mix(swayX, clamp(lookX / den, -4, 4), fade);
    swayY = mix(swayY, clamp(lookY / den, -4, 4), fade);
    evening = mix(evening, state.evening ? 1 : 0, 1 - Math.exp(-dt * 5));
    sun.intensity = 3.2 - evening * 1.39;
    sun.color.copy(daySun).lerp(darkSun, evening);
    hemi.intensity = 1.63 - evening * 0.83;
    rim.intensity = 2.42 - evening * 0.85;
    const ease = (a, b) => smooth(a, b, reload);
    // Posa con curve d'ingresso e di uscita distinte per mano e dispositivo.
    const busy = ease(0.0, 0.22) - ease(empty ? 0.81 : 0.72, 1);
    const emptyTrip = empty ? ease(0.75, 0.79) - ease(0.8, 0.875) : 0;
    const aim = ads * (1 - busy) * (1 - swap) * (1 - vault) * (1 - wall);
    const hip = 1 - aim,
      s = sprint * hip * (1 - busy);
    const drift = hip * hip;
    const gait = speed * bob * hip;
    const xWave = Math.sin(phase),
      yWave = Math.sin(phase * 2 - 0.52),
      zWave = Math.cos(phase);
    const breathing = Math.sin(time * 2.42) * 1.24 + Math.sin(time * 1.57) * 0.54;
    const lift = land * (0.35 + 0.65 * bob);
    const bounce = (5 + s * 7) * yWave * gait;
    const narrow = clamp(camera.aspect / 1.42, 0.52, 1);

    rig.position.set(
      ((139 - 10 * active) * narrow + strafe * 10 - swayX * 2.4 + Math.sin(time * 1.79) * 1.65) * drift +
        gait * (9 + 8 * s) * xWave +
        22 * busy +
        43 * swap +
        25 * wall +
        16 * vault,
      (-58 + 3 * active + breathing - 3 * strafe * strafe + air * 7 - 7 * crouch + 5 * prone) * hip +
        swayY * 2.2 * drift +
        bounce -
        28 * s -
        193 * swap -
        51 * wall -
        70 * vault -
        15 * lift -
        3 * kick +
        5 * busy,
      -406 +
        active * 25 +
        aim * (61 - 12 * active) +
        gait * (zWave * 6 + forward * 5) +
        wall * 60 +
        swap * 33 +
        busy * 13 +
        kick * (22 - 8 * aim) +
        14 * s,
    );
    const pitch =
      0.091 * hip +
      0.007 * breathing * drift +
      0.008 * swayY * drift +
      kick * (0.078 - 0.047 * aim) +
      0.019 * gait * yWave +
      0.07 * busy -
      0.071 * emptyTrip -
      0.105 * swap -
      0.57 * wall -
      0.39 * vault -
      0.034 * lift -
      0.061 * air * hip;
    const yaw =
      0.151 * hip +
      0.009 * swayX * drift +
      0.015 * strafe * hip +
      0.016 * gait * xWave +
      0.49 * s +
      0.29 * busy +
      0.33 * wall +
      0.27 * swap +
      0.15 * vault +
      0.009 * kick * Math.sin(time * 35);
    const bank =
      -0.095 * drift -
      0.054 * strafe * hip +
      0.02 * gait * zWave -
      0.029 * swayX * drift -
      0.29 * s -
      0.49 * busy -
      0.18 * wall -
      0.31 * swap +
      0.29 * vault -
      0.065 * prone * hip;
    const check = Math.sin(PI * (state.inspect || 0)) ** 2 * (1 - aim) * (1 - busy);
    rig.position.y += check * 61;
    rig.position.x += check * 28;
    rig.rotation.set(
      pitch + 0.09 * check,
      yaw + check * 0.33,
      bank + check * (-0.27 + 0.18 * Math.cos(time * 3 + weapon)),
      'YXZ',
    );
    const down =
      T.MathUtils.smoothstep(-(state.pitch || 0), 0.82, 1.47) *
      (1 - aim) *
      (1 - busy) *
      (state.action || state.climbing ? 0 : 1);
    // Quando si spegne il vicolo, si abbassa la mano per seguire la figura.
    // Mira e gesti d'interazione hanno sempre precedenza sul preavviso.
    const ascolto =
      (meteo?.presagio || 0) *
      (1 - aim) *
      (1 - busy) *
      (1 - check) *
      (1 - down) *
      (state.action || state.climbing || azione ? 0 : 1);
    rig.position.x += 61 * ascolto;
    rig.position.y -= 88 * ascolto;
    rig.rotation.x -= 0.087 * ascolto;
    rig.position.x += 112 * down;
    rig.position.y -= 47 * down;
    rig.rotation.z -= 0.328 * down;
    rig.rotation.y -= 0.08 * down;
    animation.pose(dt, state, rig, kit, EQUIPMENT[weapon], left, right, muzzle, camera.aspect);
    const libero =
      state.action || state.climbing || state.grips || azione
        ? 0
        : (1 - busy) * (1 - check) * (1 - swap) * (1 - wall) * (1 - down) * (1 - vault);
    const chiave = EQUIPMENT[weapon].key;
    const fase =
      azione?.kind === 'grenade' && azione.id === weapon
        ? (azione.t - 0.208) / 0.64
        : state.motionWeapon === weapon
          ? state.motionAge / (GRIPS[chiave]?.[5] || 1)
          : 1;
    inquadra(camera, chiave, aim, libero, state, fase);
    rig.visible = !(EQUIPMENT[weapon].zoom && ads > 0.82);
    left.part.visible = right.part.visible = rig.visible;
    contatto.update(kit, rig, left, right);
  }
  customize();
  update(0, { time: 0, weapon: 0, shots: 0, motionAge: 5, motionWeapon: -1, reload: -1 });
  return {
    scene,
    camera,
    update,
    customize,
    resize,
    muzzle,
    rig,
    kits,
    campioniArmi,
    regola,
    arms: [right, left],
    animation,
    usura,
    contatto,
  };
}
