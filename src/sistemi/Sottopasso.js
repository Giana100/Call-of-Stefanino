import * as T from 'three';
import { reteVisiva } from '../render/portali.js';
import { Model, V, group, lit, Batch } from './Scena.js';
import { ROOM_EDGE as R, PIPE_EDGE as W } from './Rete.js';
const { PI, abs, sin, cos, atan2, ceil, min, max } = Math;
const wall = 0xb58268,
  slab = 0x878581,
  stone = 0x636661,
  metal = 0x52736f,
  iron = 0x373e41,
  paint = 0xd68f34;
const tau = 2 * PI;
const portalR = 0.784;
const glsl = `
 varying vec3 vPr;
 varying vec3 vNr;
 uniform vec4 lamps[6];
 uniform float boreTime;
 uniform float buio;
 float tileHash(vec2 cell) {
   vec3 p=fract(cell.xyx*vec3(.117,.167,.193));
   p+=dot(p,p.yzx+19.773);return fract((p.x+p.y)*p.z);
 }
 float wetWave(vec2 uv){
  return sin(uv.x*9.+uv.y*14.+boreTime*2.82)*.41
        +sin(uv.y*24.-uv.x*6.+boreTime*4.)*.25
        +sin(uv.x*19.+uv.y*3.-boreTime*1.72)*.34;
 }
 vec3 dampArch(vec3 albedo, vec3 diretto){
  vec3 f=normalize(vNr),eye=normalize(cameraPosition-vPr);
  vec3 N=dot(f,eye)<0.?-f:f;
  vec2 uv=abs(f.y)>.73?vPr.xz:vec2(abs(f.x)>.67?vPr.z:vPr.x,vPr.y);
  float wet=.14;
 #ifdef BRICK
  vec2 p=uv*(abs(f.y)>.75?vec2(1.76,2.08):vec2(2.98,6.87));
  p.x+=.5*mod(floor(p.y),2.);
  vec2 edge=min(fract(p),1.-fract(p));
  float joint=smoothstep(.022,.076,min(edge.x*2.,edge.y));
  float grain=tileHash(floor(uv*71.));
  float m=tileHash(floor(p));
  albedo=mix(vec3(.191,.167,.128),albedo*(.56+.68*m),joint);
  albedo*=.83+grain*.33;
  wet=.33+.17*sin(vPr.z*2.1+vPr.x*1.2);
 #endif
 #ifdef POOL
  vec2 u=vPr.xz;
  float ripple=wetWave(u);
  N=normalize(vec3(.079*ripple,1.,.048*wetWave(u.yx)));
  float fres=pow(1.-abs(dot(N,eye)),3.);
  wet=.98;
  albedo=mix(vec3(.021,.066,.066),vec3(.104,.188,.151),fres)*(.86+.28*ripple);
 #endif
  vec3 fall=vec3(.124,.19,.205)+vec3(.2,.25,.23)*max(0.,1.-distance(cameraPosition,vPr)*.145);
  vec3 sheen=vec3(0.);
  for(int i=0;i<6;i++){
   vec3 delta=lamps[i].xyz-vPr;
   float d2=dot(delta,delta);
   vec3 L=delta*inversesqrt(max(.04,d2));
   vec3 tone=lamps[i].w>0.?vec3(1.,.585,.282):vec3(.31,.79,.89);
   vec3 light=tone*abs(lamps[i].w)/(1.+d2*.14);
   fall+=light*(.32+.79*max(dot(N,L),0.));
   vec3 halfWay=normalize(L+eye);
   float spec=pow(max(dot(halfWay,N),.0),42.);
   sheen+=light*spec*wet*1.1;
 #ifdef POOL
   // Proiezione speculare delle plafoniere sulle onde, nelle coordinate effettive delle luci.
   vec3 mirror=normalize(vec3(delta.x,-delta.y,delta.z));
   float ratio=max(0.,dot(mirror,-eye+vec3(N.x,0.,N.z)*.33));
   sheen+=tone*abs(lamps[i].w)*.59*pow(min(1.,ratio),143.)/(1.+d2*.018);
 #endif
  }
  // La torcia è calcolata dal renderer con il test di ombra. La luce
  // delle plafoniere e il riflesso dell'acqua restano legati alla galleria.
  vec3 locale=mix(vec3(1.), vec3(.244,.335,.415), buio);
  vec3 torcia=min(diretto,vec3(1.17))*mix(vec3(1.),albedo/(.028+albedo),.19);
  return albedo*fall*locale+sheen*(1.-.41*buio)+torcia*(1.+wet*.36);
 }
`;
function surface(u, flag = 'DUCT') {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  m.defines = { [flag]: 1 };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader =
      'varying vec3 vPr; varying vec3 vNr;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        'vPr=(modelMatrix*vec4(transformed,1.)).xyz;vNr=normal;\n#include <project_vertex>',
      );
    shader.fragmentShader =
      glsl +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight=dampArch(diffuseColor.rgb,reflectedLight.directDiffuse);\n#include <opaque_fragment>',
      );
  };
  m.customProgramCacheKey = () => 'condotto-' + flag;
  return m;
}
function vaultSide(i) {
  const t = (PI * i) / 10;
  return [-W * cos(t), 2.04 + sin(t) * 1.19];
}
function shaft(m, r) {
  const a = r.y + 3.37,
    b = r.top - 0.003;
  for (let j = 0; j < 24; j++) {
    const p = (j * tau) / 24,
      q = ((j + 1) * tau) / 24;
    const point = (angle, y, radius = portalR) => [r.x + sin(angle) * radius, y, r.z + cos(angle) * radius];
    const edge = (t) => point(t, a, R / max(abs(sin(t)), abs(cos(t))));
    m.quad(point(p, a), point(q, a), point(q, b), point(p, b), stone);
    m.quad(point(p, a), point(q, a), edge(q), edge(p), slab);
  }
}
function furnishing(m, r) {
  const { x, y, z } = r;
  if (r.kind === 'cantina' || r.kind === 'segreto') {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const a = x + 2.77 * i,
          b = z + 2.85 * j;
        m.drum([a, y + 0.6, b], 0.476, 1.18, 0x865336, null, 14, 0.434);
        for (let h = 0; h < 4; h++)
          m.drum([a, y + 0.11 + h * 0.313, b], 0.49 - h * 0.009, 0.065, 0x393d36, null, 14);
        m.drum([a, y + 1.198, b], 0.39, 0.029, 0x996b43, null, 14);
      }
  } else if (r.kind === 'pompe' || r.kind === 'centrale') {
    for (const side of [-1, 1]) {
      const a = x + side * 2.79,
        b = z - 2.73;
      m.box([a, y + 1.11, b], [1.26, 2.22, 1.1], 0x32514f);
      m.box([a, y + 1.4, b + 0.556], [1.07, 0.96, 0.07], 0x939482);
      m.pipe([a, y + 2.13, b], [a, y + 3.4, b], 0.181, 0x615341);
      for (let j = 0; j < 5; j++) {
        m.box([a - 0.38 + j * 0.19, y + 1.27, b + 0.601], [0.079, 0.112, 0.084], j % 2 ? paint : 0xa43f2a);
        m.box([a, y + 0.32 + j * 0.083, b + 0.565], [0.78, 0.037, 0.044], iron);
      }
      m.drum([a, y + 1.63, b + 0.64], 0.16, 0.09, 0xe3dabb, [PI / 2, 0, 0], 12);
      m.pipe([a, y + 1.63, b + 0.69], [a - 0.054, y + 1.71, b + 0.69], 0.012, iron);
    }
  } else {
    for (let i = 0; i < 5; i++)
      m.box([x + 2.76, y + 0.08 + i * 0.127, z + 2.75], [1.37, 0.089, 1.06], 0x78563b, [
        0,
        sin(i) * 0.25,
        0,
      ]);
  }
}
function room(model, dry, r) {
  const { x, y, z } = r;
  model.box([x, y - 0.12, z], [R * 2, 0.24, R * 2], stone);
  if (r.lid) shaft(model, r);
  else model.box([x, y + 3.47, z], [2 * R, 0.2, 2 * R], slab);
  for (const [n, m] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const a = x + n * R,
      b = z + m * R;
    const point = (side, h) => [a + m * side, y + h, b - n * side];
    const wallPart = (l, r) => model.quad(point(l, 0), point(r, 0), point(r, 3.39), point(l, 3.39), wall);
    if (r.ends.some((d) => d[0] === n && d[1] === m)) {
      wallPart(-R, -W);
      wallPart(W, R);
      for (let i = 0; i < 10; i++) {
        const [p, h] = vaultSide(i),
          [q, k] = vaultSide(i + 1);
        model.quad(point(p, h), point(q, k), point(q, 3.38), point(p, 3.38), slab);
      }
    } else wallPart(-R, R);
  }
  for (const u of [-1, 1]) dry.box([x + u * 2.3, y + 3.28, z], [0.18, 0.18, 2 * R], iron);
  furnishing(dry, r);
}
function corridor(m, d, seg, pools, lamps, leaks, id) {
  const { a, b, n, m: w, ax, az, len } = seg;
  const p = (t, h, s) => [ax + t * n + s * w, a.y + h + ((b.y - a.y) * t) / len, az + t * w - s * n];
  const quad = (u, v, color) =>
    m.quad(p(0, u[1], u[0]), p(0, v[1], v[0]), p(len, v[1], v[0]), p(len, u[1], u[0]), color);
  for (let j = -1; j <= 10; j++) {
    const u = j === -1 ? [-W, 0] : vaultSide(j),
      v = j === 10 ? [W, 0] : vaultSide(j + 1);
    quad(u, v, wall);
  }
  quad([-W, 0], [W, 0], slab);
  const width = seg.wet ? 1.835 : 0.57,
    water = seg.wet ? 0.164 : 0.034;
  pools.quad(p(0, water, -width), p(0, water, width), p(len, water, width), p(len, water, -width), metal);
  for (const side of [-1, 1]) {
    const edge = side > 0 ? W - 0.12 : -W + 0.12;
    d.pipe(p(0, 1.19, edge), p(len, 1.19, edge), 0.091, side === 1 ? 0x915533 : metal);
    d.pipe(p(0, 1.52, edge), p(len, 1.52, edge), 0.047, iron);
    d.beam(p(0, 0.035, side * 0.59), p(len, 0.035, side * 0.59), 0.063, 0.071, stone);
  }
  const count = ceil(len / 8.6);
  for (let i = 0; i < count; i++) {
    const t = (len * (i + 0.5)) / count;
    const q = sin(id * 128 + i * 4.76);
    for (const side of [-1, 1]) {
      const o = side * (W - 0.171);
      d.pipe(p(t - 0.083, 1.19, o), p(t + 0.083, 1.19, o), 0.123, iron);
      d.pipe(p(t, 0, o + 0.056 * side), p(t, 1.96, o + 0.056 * side), 0.053, 0x6b6558);
    }
    const l = p(t, 2.71, 0);
    lamps.push({ p: V(...l), q: q < -0.33 ? -1 : 1, phase: id * 3.91 + i, strobe: q > 0.75 });
    d.box(p(t, 3.1, 0), [0.6, 0.18, 0.26], iron);
    if (q > 0.56) {
      const v = V(...p(t, 1.11, -W + 0.22));
      leaks.push(v);
      d.pipe(p(t, 1.19, -W + 0.13), p(t, 1.11, -W + 0.22), 0.046, 0x814636);
    }
  }
}
function ring() {
  const m = new Model();
  for (let j = 0; j < 28; j++) {
    const a = (tau * j) / 28,
      b = (tau * (j + 1)) / 28;
    const p = (t, r, h) => [r * sin(t), h, r * cos(t)];
    m.quad(p(a, 0.723, 0.012), p(b, 0.723, 0.012), p(b, 0.87, 0.012), p(a, 0.87, 0.012), 0x514e43);
    m.quad(p(a, 0.87, 0.012), p(b, 0.87, 0.012), p(b, 0.87, -0.22), p(a, 0.87, -0.22), iron);
    m.quad(p(a, 0.723, -0.109), p(b, 0.723, -0.109), p(b, 0.723, 0.012), p(a, 0.723, 0.012), 0x262e28);
    if (!(j % 4)) m.drum(p(a, 0.822, 0.019), 0.019, 0.017, 0x969785, null, 6);
  }
  return m;
}
function lid() {
  const m = new Model();
  m.drum([0, 0.016, 0.711], 0.722, 0.066, 0x3a413e, null, 36);
  m.drum([0, 0.051, 0.711], 0.661, 0.009, 0x61605a, null, 32);
  for (let j = 0; j < 18; j++) {
    const t = (tau * j) / 18;
    m.box([sin(t) * 0.47, 0.06, cos(t) * 0.47 + 0.711], [0.071, 0.024, 0.28], 0x393e3c, [0, t, 0]);
  }
  m.drum([0, 0.057, 0.711], 0.277, 0.03, 0x665c48, null, 18);
  for (const i of [-1, 1]) m.box([i * 0.121, 0.078, 0.708], [0.053, 0.026, 0.274], 0xb39a6f);
  m.box([0, 0.076, 0.686], [0.28, 0.032, 0.054], 0xc09560);
  m.box([0, 0.06, 1.32], [0.18, 0.055, 0.057], iron);
  m.pipe([-0.14, 0.094, 1.32], [0.14, 0.094, 1.32], 0.023, paint);
  return m;
}
function rat() {
  const m = new Model();
  m.oval([0, 0.106, 0], [0.151, 0.177, 0.366], 0x423b33);
  m.oval([0, 0.109, 0.184], [0.109, 0.102, 0.153], 0x665548);
  for (const x of [-1, 1]) {
    m.oval([x * 0.054, 0.183, 0.14], [0.053, 0.068, 0.032], 0x97705d);
    m.oval([x * 0.044, 0.136, 0.217], [0.02, 0.02, 0.02], 0x100c0b);
  }
  m.pipe([0, 0.077, -0.15], [0.078, 0.011, -0.46], 0.012, 0xb08c76, 5, 0.005);
  return m;
}
function cut(model, uniform) {
  const seen = new Set();
  model.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh) return;
    const mat = obj.material;
    if (
      seen.has(mat) ||
      ![
        'Campagna',
        'Marciapiedi',
        'Strade',
        'Sentieri',
        'Piazze',
        'Parcheggi',
        'Vernice',
        'Pitture',
        'Ombre auto',
      ].includes(mat.name)
    )
      return;
    seen.add(mat);
    const base = mat.onBeforeCompile,
      key = mat.customProgramCacheKey();
    mat.onBeforeCompile = function (shader, renderer) {
      base.call(this, shader, renderer);
      shader.uniforms.well = uniform;
      shader.vertexShader =
        'varying vec2 wellPos;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          'wellPos=(modelMatrix*vec4(transformed,1.)).xz;\n#include <project_vertex>',
        );
      shader.fragmentShader =
        'varying vec2 wellPos;uniform vec3 well;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\nif(well.z>0.&&distance(wellPos,well.xy)<well.z)discard;',
        );
    };
    mat.customProgramCacheKey = () => key + '.pozzo';
    mat.needsUpdate = true;
  });
}
export class Sottopasso {
  constructor(c, network) {
    this.c = c;
    this.net = network;
    this.hole = { value: V() };
    cut(c.engine.model, this.hole);
    this.root = group(c.root, 'Luco sotterranea');
    this.out = group(c.root, 'Botole');
    this.u = {
      buio: { value: 0 },
      boreTime: { value: 0 },
      lamps: { value: Array.from({ length: 6 }, () => new T.Vector4()) },
    };
    this.lamps = [];
    this.leaks = [];
    const entries = [];
    const m = new Model(),
      dry = new Model(),
      pools = new Model();
    const stop = (id) => entries.push([id, [m.v.length / 3, dry.v.length / 3, pools.v.length / 3]]);
    for (const r of network.rooms) {
      room(m, dry, r);
      const pos = V(r.x + 1.62, r.y + 2.89, r.z + 0.63);
      this.lamps.push({
        p: pos,
        q: r.kind === 'pompe' ? 1 : -1,
        phase: r.id,
        strobe: r.kind === 'abbandono',
      });
      dry.box([pos.x, pos.y + 0.24, pos.z], [0.694, 0.2, 0.278], iron);
      if (r.kind === 'allagata') pools.box([r.x, r.y + 0.142, r.z], [R * 2, 0.045, R * 2], metal);
      stop(r);
    }
    network.segments.forEach((s, i) => {
      corridor(m, dry, s, pools, this.lamps, this.leaks, i);
      stop(s);
    });
    const visual = reteVisiva(
      this.root,
      [
        [m, surface(this.u, 'BRICK')],
        [dry, surface(this.u)],
        [pools, surface(this.u, 'POOL')],
      ],
      entries,
    );
    this.surfaces = visual.collision;
    this.seleziona = visual.seleziona;
    if (c.engine.portali) c.engine.portali.hole = this.hole.value;
    this.bulb = new Batch(this.root, new T.BoxGeometry(0.447, 0.079, 0.178), 44, lit, true);
    this.drops = new Batch(this.root, new T.OctahedronGeometry(0.017), 84, lit, true);
    this.rats = new Batch(this.root, rat(), 50);
    const rim = ring(),
      ironMat = new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        metalness: 0.48,
        roughness: 0.59,
      });
    this.lids = new Batch(this.out, lid(), network.portals.length, ironMat);
    this.rims = new Batch(this.out, rim, network.portals.length, ironMat);
    this.ratAt = -1;
    this.waterSound = 0;
    this.tint = new T.Color(0x1b302f);
    this.col = new T.Color(0xb2d7d4);
    this.active = [];
    this.rc = new T.Raycaster();
    this.root.visible = false;
    for (const o of this.surfaces) o.updateMatrixWorld();
  }
  hit(ray, reach) {
    if (!this.root.visible) return null;
    this.rc.ray.copy(ray);
    this.rc.far = reach;
    this.rc.near = 0.003;
    const h = this.rc.intersectObjects(this.surfaces, false)[0];
    if (!h) return null;
    const normal = h.face.normal.clone();
    if (normal.dot(ray.direction) > 0) normal.negate();
    return { point: h.point, distance: h.distance, normal, material: 'Pietre' };
  }
  reset() {
    this.root.visible = false;
    this.out.visible = true;
    this.hole.value.z = 0;
    this.ratAt = -1;
    this.waterSound = 0;
  }
  draw(s, t, dt) {
    const p = this.net.nearest(s.x, s.z);
    const depth = s.layer < 0 || (s.climbing && this.c.ladders.active?.portal);
    const near = (p.x - s.x) ** 2 + (p.z - s.z) ** 2 < 21 * 21;
    const open = near && (p.angle > 0.005 || p.open);
    this.root.visible = !!(depth || open);
    this.hole.value.set(p.x, p.z, open ? 0.768 : 0);
    for (const a of this.net.portals) {
      if ((a.x - s.x) ** 2 + (a.z - s.z) ** 2 > 58 ** 2) continue;
      this.rims.at(a.x, a.top, a.z);
      this.lids.at(a.x, a.top, a.z - 0.711, 0, 1, 1, 1, -a.angle * 1.64);
    }
    this.rims.flush();
    this.lids.flush();
    if (!this.root.visible) return;
    const { engine: e } = this.c;
    const areas = this.seleziona(depth ? this.net.sector(s.x, s.z) || p : p);
    if (e.portali) {
      e.portali.top = p.top;
      if (areas) e.portali.areas = areas;
    }
    const notte = this.c.run?.night;
    const ripristino = Math.min(1, (this.c.pumps?.count || 0) / 3);
    this.u.buio.value = notte ? 1 - 0.37 * ripristino : 0;
    if (depth) {
      const amount = s.climbing ? T.MathUtils.smoothstep(p.top - e.cam.position.y, -0.6, 2.7) : 1;
      if (e.scene.fog) {
        e.scene.fog.color.lerp(this.tint, amount);
        e.scene.fog.density = T.MathUtils.lerp(e.scene.fog.density, 0.061, amount);
      }
      e.fill.color.lerp(this.col, amount * 0.88);
      e.fill.intensity = T.MathUtils.lerp(
        e.fill.intensity,
        notte ? 0.44 + 0.23 * ripristino : 1.53,
        amount,
      );
      e.sun.intensity *= 1 - 0.996 * amount;
    }
    this.u.boreTime.value = t;
    this.active.length = 0;
    for (const a of this.lamps) {
      a.d = a.p.distanceToSquared(e.cam.position);
      if (a.d > 48 * 48) continue;
      const f = t + a.phase;
      const w =
        a.strobe && !(this.c.pumps?.count >= 3) && sin(1.83 * f) > 0.65
          ? 0.07 + 0.84 * max(0, cos(44 * f) * sin(f * 6))
          : 1;
      a.level = w;
      this.active.push(a);
      if (w > 0.23)
        this.bulb.at(a.p.x, a.p.y + 0.078, a.p.z, 0, 1, 1, 1, 0, 0, a.q > 0 ? 0xffedb5 : 0x9dede9);
    }
    this.active.sort((a, b) => a.d - b.d);
    this.u.lamps.value.forEach((v, i) => {
      const a = this.active[i];
      if (a) v.set(a.p.x, a.p.y, a.p.z, a.q * a.level * (notte ? 0.956 + 0.616 * ripristino : 2.72));
      else v.w = 0;
    });
    this.waterSound -= dt;
    for (const v of this.leaks) {
      const d = v.distanceToSquared(e.cam.position);
      if (d > 36 * 36) continue;
      for (let i = 0; i < 6; i++) {
        const age = (t * 1.7 + i * 0.1626) % 1;
        this.drops.at(
          v.x + 0.017 * sin(i),
          v.y - age * age * 1.057,
          v.z,
          0,
          0.65,
          1.3 + age * 2,
          0.65,
          0,
          0,
          0x83b7b4,
        );
      }
      if (d < 109 && this.waterSound <= 0) {
        this.waterSound = 1.31 + 0.42 * sin(t);
        this.c.foley.play('drip', v, 0.45, 1 + 0.13 * sin(t));
      }
    }
    for (const a of this.net.rooms) {
      if ((s.x - a.x) ** 2 + (s.z - a.z) ** 2 > 23 ** 2) continue;
      const theta = t * 0.72 + a.id;
      for (let j = 0; j < 2; j++) {
        const u = theta + j * 0.36,
          x = a.x + 2.64 * cos(u),
          z = a.z + 2.37 * sin(u);
        this.rats.at(x, a.y + 0.013 * abs(sin(t * 19)), z, -u, 1, 1, 1, 0.034 * sin(t * 19));
      }
    }
    this.rats.flush();
    this.bulb.flush();
    this.drops.flush();
  }
}
