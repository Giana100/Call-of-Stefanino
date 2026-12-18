import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const A = 0.55179772,
  B = 0.83397799,
  X = 61.41447439,
  Z = -141.14437977,
  H = 4.34;
const world = (u, v) => [X + A * u + B * v, Z - B * u + A * v];
const local = (x, z) => [(x - X) * A - (z - Z) * B, (x - X) * B + (z - Z) * A];
const V = (...a) => new T.Vector3(...a);
const angle = Math.atan2(B, A);
function panel(text, w, h, fg, bg, style = 'bold') {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.round((768 * h) / w);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = style + ' ' + canvas.height * 0.6 + 'px Georgia';
  ctx.fillText(text, 384, canvas.height * 0.5, 699);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture }));
}
export function createLevel(engine) {
  const { cam, scene } = engine,
    room = new T.Group(),
    range = new T.Group(),
    rc = new T.Raycaster();
  const pads = [],
    solid = [],
    solidIn = [],
    table = [],
    targets = [],
    geometry = new Map();
  let inside = false;
  for (const g of [room, range]) {
    g.position.set(X, 0, Z);
    g.rotation.y = angle;
    scene.add(g);
  }
  const wood = 0x854b2b,
    oak = 0xb07543,
    steel = 0x262d2e,
    cream = 0xe7ddc1,
    red = 0x803436,
    gold = 0xe7ae57;
  function block(g, x, y, z, w, h, d, col, m = 'Legno', shape = 0) {
    const key = [g.id, m, shape].join('/');
    let data = geometry.get(key);
    if (!data) {
      data = { g, m, items: [] };
      geometry.set(key, data);
    }
    const geo = shape
      ? new T.CylinderGeometry(w, w, h, 14).toNonIndexed()
      : new T.BoxGeometry(w, h, d).toNonIndexed();
    geo.translate(x, y, z);
    if (g === range) {
      // Appoggio continuo sui pendii. Le superfici superiori restano orizzontali.
      const pos = geo.attributes.position,
        h0 = floor(x, z);
      for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) - h0 < 0.065)
          pos.setY(i, Math.min(pos.getY(i), floor(pos.getX(i), pos.getZ(i)) - 0.025));
      }
      geo.computeVertexNormals();
    }
    const co = new Float32Array(geo.attributes.position.count * 3),
      k = new T.Color(col);
    for (let i = 0; i < co.length; i += 3) k.toArray(co, i);
    geo.setAttribute('color', new T.BufferAttribute(co, 3));
    data.items.push(geo);
  }
  const box = (x, y, z, w, h, d, c, m) => block(room, x, H + y, z, w, h, d, c, m);
  const tube = (x, y, z, r, h, c, m) => block(room, x, H + y, z, r, h, r, c, m, 1);
  function sign(g, x, y, z, label, w, h, fg, bg, rot = 0) {
    if (engine.simulation) return;
    const a = panel(label, w, h, fg, bg);
    a.rotation.y = rot;
    a.position.set(x, y, z);
    g.add(a);
  }
  // Interno interpretativo del bar. Le coordinate locali seguono il fronte GIS.
  box(5, -0.11, -5, 10, 0.2, 10, 0xb9a189, 'Pietre');
  for (let i = 0; i < 16; i++) {
    box((i + 0.5) * 0.63, 0, -5, 0.618, 0.02, 10, [0xc9b39f, 0xb9a08a, 0xbfa991][i % 3], 'Pietre');
    box(5, 0.011, -i * 0.63, 10, 0.002, 0.009, 0xa08771, 'Pietre');
  }
  box(5, 3.52, -5, 10, 0.1, 10, 0xffeed3);
  for (const x of [0.06, 9.95]) box(x, 1.75, -5, 0.12, 3.5, 10, cream, 'Calce');
  for (const z of [-0.08, -9.96]) box(5, 1.75, z, 10, 3.5, 0.13, cream, 'Calce');
  for (let i = 0; i < 6; i++) box(5, 3.33, -i * 1.92 - 0.4, 10, 0.24, 0.22, wood);
  for (const x of [0.15, 9.85]) {
    box(x, 0.55, -5, 0.064, 1.11, 10, wood);
    box(x, 1.11, -5, 0.082, 0.052, 10, oak);
  }
  box(3.65, 0.5, -7.45, 7.04, 1, 1.13, wood);
  box(3.65, 1.04, -7.43, 7.23, 0.11, 1.29, 0xe4d4b7, 'Pietre');
  solidIn.push([3.6, -7.45, 3.67, 0.67], [4.9, -9.67, 4.9, 0.34]);
  for (let i = 0; i < 13; i++)
    box(0.41 + i * 0.538, 0.51, -6.87, 0.473, 0.84, 0.042, i % 2 ? oak : 0x9e6235);
  box(3.7, 0.15, -6.74, 6.96, 0.046, 0.054, gold, 'Metallo');
  box(4, 1.78, -9.73, 7.3, 3.25, 0.26, 0x302a26);
  for (let j = 0; j < 3; j++) {
    box(3.98, 1.18 + j * 0.53, -9.48, 7.27, 0.062, 0.39, oak);
    for (let i = 0; i < 27; i++) {
      const x = 0.71 + i * 0.247,
        y = 1.21 + j * 0.53,
        h = 0.184 + 0.12 * Math.abs(Math.sin(7.71 * i * j + 0.48 * i)),
        color = [0x70713c, 0xb56c37, 0x423b35, 0x275348][(i + 3 * j) % 4];
      tube(x, y + h / 2, -9.46, 0.065, h, color, 'Vetro');
      tube(x, y + h + 0.045, -9.46, 0.026, 0.09, color, 'Vetro');
      tube(x, y + h / 2, -9.46, 0.066, 0.079, cream);
    }
  }
  sign(room, 4, H + 2.99, -9.48, 'C A F F È    V A L E R I', 5.1, 0.52, '#e5b866', '#282d28');
  for (const [text, y] of [
    ['OGGI', 2.35],
    ['Caffè   ·   Cappuccino', 2.01],
    ['Schiacciata   ·   Pizza', 1.67],
    ['Cantucci   ·   Vin santo', 1.33],
  ])
    sign(room, 8.71, H + y, -9.82, text, 1.82, 0.34, '#f8edda', '#2c3d35');
  box(1.6, 1.36, -7.4, 1.24, 0.56, 0.64, steel, 'Metallo');
  box(1.6, 1.44, -7.05, 1.18, 0.18, 0.13, 0xa2a4a0, 'Metallo');
  for (let j = 0; j < 6; j++) {
    tube(0.974 + j * 0.213, 1.7, -7.4, 0.08, 0.12, cream);
    tube(3.9 + 0.3 * j, 1.15, -7.2, 0.064, 0.15, cream);
  }
  for (const [x, z] of [
    [7.9, -2.4],
    [7.9, -5.3],
    [1.45, -4.38],
  ]) {
    tube(x, 0.81, z, 0.65, 0.081, oak);
    tube(x, 0.406, z, 0.064, 0.79, steel);
    tube(x, 0.053, z, 0.37, 0.08, steel);
    tube(x, 0.942, z, 0.074, 0.194, 0xa5462b);
    tube(x, 1.083, z, 0.116, 0.144, 0x375d39);
    for (const k of [-1, 1]) {
      const u = x + k * 0.938;
      box(u, 0.489, z, 0.51, 0.066, 0.5, wood);
      box(u + k * 0.236, 0.746, z, 0.048, 0.535, 0.48, wood);
      for (const i of [-0.2, 0.2])
        for (const j of [-0.2, 0.2]) box(u + i, 0.244, z + j, 0.038, 0.49, 0.038, steel);
    }
    solidIn.push([x, z, 1.22, 0.65]);
  }
  for (const [x, w, y, h] of [
    [2.41, 1.69, 1.43, 2.76],
    [6.75, 2.83, 1.73, 1.5],
  ]) {
    box(x, y, -0.172, w + 0.15, h + 0.14, 0.11, wood);
    box(x, y, -0.234, w, h, 0.032, 0xc4d5d1, 'Vetro');
    for (let i = -1; i <= 1; i++) box(x + (w * i) / 2, y, -0.265, 0.063, h, 0.088, wood);
    box(x, y + h * 0.23, -0.265, w, 0.06, 0.083, wood);
  }
  sign(room, 2.41, H + 1.57, -0.328, 'USCITA', 0.61, 0.19, '#eff6ed', '#1c675f', Math.PI);
  for (const x of [2.5, 5, 7.5]) {
    tube(x, 3, -5.25, 0.015, 0.76, steel);
    tube(x, 2.64, -5.25, 0.24, 0.221, steel);
    tube(x, 2.519, -5.25, 0.199, 0.04, 0xffdf8d, 'Lampada');
    const glow = new T.PointLight(0xffcb84, 7, 6);
    glow.position.set(x, H + 2.47, -5.25);
    room.add(glow);
  }
  // Piazzole ludiche nell'area libera oltre la strada. Nessun bersaglio su un edificio.
  const floor = (x, z) => engine.alt(...world(x, z));
  for (const [i, [x, z]] of [
    [-7, 27],
    [-3.6, 30],
    [0, 32],
    [4, 30],
    [7.4, 32.5],
  ].entries()) {
    const h = floor(x, z);
    pads.push([x, z, 0.51, 0.46]);
    block(range, x, h + 0.055, z, 1.15, 0.197, 0.88, steel, 'Metallo');
    block(range, x, h + 0.738, z + 0.106, 0.118, 1.476, 0.112, 0x343636, 'Metallo');
    const pivot = new T.Group();
    pivot.position.set(x, h + 1.44, z - 0.04);
    pivot.rotation.y = Math.PI + Math.atan2(x - 1.25, z - 19.92);
    range.add(pivot);
    block(range, x, h + 1.44, z + 0.046, 0.19, 0.13, 0.17, steel, 'Metallo');
    for (const [j, c] of [0x252e32, 0xfad38c, 0x322e2a, 0xff743c, 0x281e19].entries()) {
      const mesh = new T.Mesh(
        new T.CircleGeometry([0.565, 0.508, 0.38, 0.263, 0.106][j], 40),
        new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.56 }),
      );
      mesh.position.z = j * 0.006;
      mesh.userData.target = i;
      mesh.castShadow = j === 0;
      pivot.add(mesh);
    }
    sign(range, x, h + 0.57, z - 0.08, '0' + (i + 1), 0.42, 0.25, '#ffd998', '#151e1f', Math.PI);
    targets.push({ pivot, timer: 0 });
  }
  for (const [x, z] of [
    [1.25, 21.8],
    [-5.9, 20.2],
    [4.98, 25.25],
  ]) {
    const h = floor(x, z);
    table.push([x, z, 1.34, 0.32]);
    block(range, x, h + 0.44, z, 2.68, 0.89, 0.63, 0x505f54, 'Metallo');
    block(range, x, h + 0.91, z, 2.74, 0.07, 0.695, steel, 'Metallo');
    for (const i of [-1, 1]) block(range, x + i, h + 0.465, z, 0.128, 0.921, 0.665, 0xe7a748, 'Metallo');
    sign(range, x, h + 0.545, z - 0.323, 'LUCO    /    01', 1.28, 0.256, '#e5e5d7', '#313d39', Math.PI);
  }
  for (const { g, m, items } of geometry.values()) {
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: m === 'Metallo' ? 0.43 : 0.73,
      metalness: m === 'Metallo' ? 0.28 : 0,
    });
    if (m === 'Lampada' || m === 'Vetro') {
      mat.emissive.set(m === 'Vetro' ? 0x474a4e : 0xffd266);
      mat.emissiveIntensity = m === 'Vetro' ? 0.45 : 3;
    }
    const mesh = new T.Mesh(mergeGeometries(items), mat);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.m = m;
    g.add(mesh);
    for (const q of items) q.dispose();
  }
  solid.push(
    ...table,
    ...pads,
    [0.32, 3.67, 0.36, 0.36],
    [3.49, 3.59, 0.36, 0.36],
    [1.08, 1.61, 0.36, 0.36],
    [-1.24, 1.55, 0.36, 0.36],
  );
  // Le sagome dei tavoli, delle sedute e dei sostegni seguono lo stesso
  // sistema di coordinate locale delle mesh. Un piedistallo non chiude la piazzola.
  const sagome = engine.contorni;
  function scatola([u, v, w, d], h, kind, material, y) {
    const [x, z] = world(u, v);
    return { x, z, y: y ?? floor(u, v), w: w * 2, d: d * 2, h, n: B, m: A, kind, material };
  }
  const interne = [];
  if (sagome) {
    for (const o of table) sagome.aggiungi(scatola(o, 0.945, 'tavolo', 'Metallo'));
    for (const [u, v] of pads)
      sagome.aggiungi(scatola([u, v + 0.08, 0.082, 0.086], 1.72, 'bersaglio', 'Metallo'));
    for (const o of solid.slice(table.length + pads.length))
      sagome.aggiungi(scatola(o, 0.86, 'tavolo', 'Legno'));
    const locale = (p, h, kind = 'parete') => {
      const a = scatola(p, h, kind, 'Legno', H);
      interne.push({
        ...a,
        hw: a.w / 2,
        hd: a.d / 2,
        solid: true,
        radius: Math.hypot(a.w, a.d) / 2,
        edificio: kind === 'parete',
      });
    };
    for (const p of [
      [0.04, -5, 0.075, 5],
      [9.95, -5, 0.075, 5],
      [5, -0.125, 5, 0.17],
      [5, -9.96, 5, 0.075],
    ])
      locale(p, 3.49);
    for (const [i, p] of solidIn.entries())
      locale(p, [1.1, 3.03][i] || 0.858, i === 0 ? 'bancone' : i === 1 ? 'parete' : 'tavolo');
  }
  room.visible = false;
  room.updateMatrixWorld(true);
  range.updateMatrixWorld(true);
  const coll = (x, z, items, p = 0.21) =>
    items.some(([a, b, w, d]) => Math.abs(x - a) < w + p && Math.abs(z - b) < d + p);
  function blocked(x, z) {
    const [u, v] = local(x, z);
    if (inside) return u < 0.4 || u > 9.61 || v < -9.47 || v > -0.58 || coll(u, v, solidIn, 0.24);
    if (sagome) return sagome.occupato(x, z);
    if (engine.blocked(x, z) || coll(u, v, solid)) return true;
    return (
      engine.blocked(x + 0.1, z) ||
      engine.blocked(x - 0.1, z) ||
      engine.blocked(x, z + 0.1) ||
      engine.blocked(x, z - 0.1)
    );
  }
  function vault(x, z, dx, dz) {
    if (inside) return;
    for (let d = 0.19; d < 1.29; d += 0.12) {
      const [a, b] = local(x + dx * d, z + dz * d);
      if (coll(a, b, table, 0.04)) {
        const r = d + 1.55,
          X = x + dx * r,
          Z = z + dz * r;
        if (!blocked(X, Z) && !coll(...local(X, Z), pads, 0.3))
          return { x: X, z: Z, contact: d + 0.09, handY: engine.alt(x, z) + 0.79 };
      }
    }
    // I muretti bassi del paese sono superabili solo se l'arco e la zona di arrivo sono liberi.
    const base = engine.alt(x, z),
      v = V(dx, 0, dz);
    const low = engine.hit(new T.Ray(V(x, base + 0.32, z), v), 1.38);
    if (
      !low ||
      !['Pietre', 'Pietra a vista', 'Muratura', 'Arredo', 'Ferro', 'Sasso', 'Siepe'].includes(low.material)
    )
      return;
    const dst = low.distance + 1.23,
      X = x + dx * dst,
      Z = z + dz * dst;
    if (blocked(X, Z) || Math.abs(engine.alt(X, Z) - base) > 0.3) return;
    for (const side of [-0.185, 0, 0.185]) {
      for (const h of [1.01, 1.42, 2.04]) {
        const check = new T.Ray(V(x - dz * side, base + h, z + dx * side), v);
        if (engine.hit(check, dst + 0.14)) return;
      }
    }
    const contact = low.distance + 0.058;
    const crown = engine.hit(
      new T.Ray(V(x + dx * contact, base + 1.08, z + dz * contact), V(0, -1, 0)),
      0.91,
    );
    const handY = crown?.point?.y ?? base + 0.753;
    return { x: X, z: Z, contact, handY, fence: low.material === 'Ferro' };
  }
  function hit(ray, max = 190) {
    const wall = inside ? null : engine.hit(ray, max);
    rc.ray.copy(ray);
    rc.far = wall?.distance ?? max;
    const h = rc.intersectObject(inside ? room : range, true)[0];
    if (!h) return wall;
    const normal = h.face.normal.clone().transformDirection(h.object.matrixWorld);
    if (normal.dot(ray.direction) > 0) normal.negate();
    return {
      distance: h.distance,
      normal,
      point: h.point,
      material: h.object.userData.m || 'Metallo',
      target: h.object.userData.target,
    };
  }
  function context(s) {
    const [a, b] = local(s.x, s.z);
    if (Math.abs(a - 2.41) < 1.49 && Math.abs(b) < 2.61)
      return inside ? 'Esci dal Valeri' : 'Entra al Valeri';
    if (!inside && coll(a, b, table, 1.21)) return 'Scavalca';
    return '';
  }
  function changeRoom(player) {
    inside = !inside;
    room.visible = inside;
    range.visible = !inside;
    engine.model.visible = !inside;
    player.s.indoor = +inside;
    player.moveTo(...world(2.41, inside ? -1.78 : 2.38), inside ? -0.986 : 2.156);
    engine.touchShadow();
  }
  function update(dt) {
    for (const [i, o] of targets.entries()) {
      o.timer = Math.max(0, o.timer - dt);
      const pulse = Math.sin((Math.PI * o.timer) / 0.64);
      o.pivot.rotation.x = -pulse * 1.11;
      o.pivot.children[1].material.emissive.setRGB(pulse * 0.28, pulse * 0.93, pulse * 0.47);
      o.pivot.updateMatrixWorld();
    }
  }
  return {
    cam,
    room,
    range,
    survey(enabled) {
      room.visible = inside && !enabled;
      range.visible = !inside && !enabled;
      engine.model.visible = !inside || enabled;
    },
    contorni: sagome,
    interne,
    geoBlocked: (x, z) =>
      sagome ? sagome.occupato(x, z) : engine.blocked(x, z) || coll(...local(x, z), solid),
    blocked,
    get inside() {
      return inside;
    },
    outdoor: solid.map(([u, v, w, d]) => {
      const [x, z] = world(u, v);
      return { x, z, r: Math.hypot(w, d) };
    }),
    vault,
    hit,
    context,
    changeRoom,
    update,
    ring: (i) => {
      targets[i].timer = 0.64;
    },
    alt: (x, z) =>
      inside
        ? H + 0.014
        : engine.alt(x, z) +
          (((v) => v[0] > -2.5 && v[0] < 6.1 && v[1] > 0 && v[1] < 5.35)(local(x, z)) ? 0.066 : 0),
    surface: (x, z) => (inside ? 'Pietre' : engine.alt(x, z, true)),
    near: (s) => {
      const [a, b] = local(s.x, s.z);
      return !inside && Math.abs(a) < 13 && b > 14 && b < 36;
    },
    rangePoint: world(1.25, 19.92),
    rangeYaw: Math.PI - angle + Math.atan2(1.25, 32 - 19.92),
    rangePitch: Math.atan2(floor(0, 32) + 1.44 - floor(1.25, 19.92) - 1.68, Math.hypot(1.25, 12.08)),
  };
}
