// Mesh originali e finiture della collezione Officina. L'asse X in Blender
// coincide con Z del rig. Un blocco dati per forma, indipendente dal colore.
import * as T from 'three';
import { unzlibSync } from 'three/addons/libs/fflate.module.js';
import officina from '../assets/officina.js';
import dispensa from '../assets/dispensa.js';

const decode = (data) => {
  const compressed = Uint8Array.fromBase64
    ? Uint8Array.fromBase64(data)
    : Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  return unzlibSync(compressed);
};
const read = (data) => JSON.parse(new TextDecoder().decode(decode(data)));
function collection(archive) {
  const palette = archive.palette.map(([rgb, m, r, style]) => [
    ...new T.Color('#' + rgb).toArray(),
    m,
    r,
    style,
  ]);
  let forms;
  const instances = new Map();
  function packed(id) {
    forms ??= read(archive.forms);
    if (!instances.has(id)) {
      const [, , , transforms, occlusion] = archive.catalogue[id];
      instances.set(id, { rows: read(transforms), shading: decode(occlusion) });
    }
    return instances.get(id);
  }
  return (id) => ({ ...packed(id), palette, forms });
}
const source = collection(officina),
  kitchen = collection(dispensa);

// Una sola texture condivisa, con mipmap per evitare lo sfarfallio sul legno
// e sulla trama. I campioni sono ancorati al modello in spazio locale.
let grains;
function grain() {
  if (grains) return grains;
  const n = 256,
    rgba = new Uint8Array(n * n * 4);
  let seed = 98763545;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const line = Array.from({ length: n }, () => random());
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = 4 * (y * n + x);
      rgba[k] = random() * 255;
      rgba[k + 1] = line[y] * 139 + random() * 72 + 22;
      rgba[k + 2] = (x % 4 === 0 || y % 4 === 0 ? 54 : 153) + random() * 35 + Math.sin((x + y) * 0.8) * 35;
      rgba[k + 3] = Math.round(255 * (random() > 0.988 ? 1 : 0.17 * random()));
    }
  const tex = new T.DataTexture(rgba, n, n, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.needsUpdate = true;
  grains = tex;
  return tex;
}
const varyings = 'varying vec3 opP; varying vec4 opK;\n';
function finish(food = false) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  m.name = 'Officina • legno, tela e metallo';
  m.onBeforeCompile = (shader) => {
    shader.uniforms.opGrain = { value: grain() };
    shader.vertexShader =
      varyings +
      'attribute vec4 finitura;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nopP=position;opK=finitura;',
      );
    shader.fragmentShader =
      varyings +
      'uniform sampler2D opGrain;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
       #include <color_fragment>
       vec2 uvSt = vec2(opP.z+.32*opP.x,opP.y+opP.x*.82);
       vec4 fibres=texture2D(opGrain,uvSt*.021);
       float mottle=texture2D(opGrain,uvSt*.00032).r;
       float v = texture2D(opGrain,uvSt*.0026).r;
       float style=floor(opK.b*255.+.5);
       float wear = opK.a*clamp(.08+.34*v-.17*mottle,0.,.32);
       float shade = 1. + .32*(fibres.r-.5) + .17*(v-.5);
       if(style==3.) {
          float wave=sin(uvSt.x*.024+uvSt.y*.011)+.5*sin(uvSt.x*.066);
          float t=uvSt.y*.0018+wave*.005+.003*(v-.5);
          float rings=texture2D(opGrain,vec2(uvSt.x*.001,t)).g;
          shade*=.47+1.1*rings+.23*(mottle-.5);
          wear*=.65;
       } else if(style==4. || style==2.) {
          shade*=.82+fibres.b*.39;
          wear*=.45;
       } else if(style==1.) {
          shade*=.86+.31*texture2D(opGrain,uvSt*vec2(.0016,.026)).g;
       }
       if(style>=7.){
         vec2 q0=vec2(opP.z+opP.y*.32+opP.x*.58,opP.y-.71*opP.x);
         float pores = texture2D(opGrain,q0*.00284).r;
         float toast = texture2D(opGrain,q0*.00043).r;
         float fleck = texture2D(opGrain,q0*.0114).a;
         if(style==7.){
           float blister=smoothstep(.61,.9,pores)*smoothstep(.39,.83,toast);
           shade*=.87+.34*(pores-.44)+.39*(toast-.43)-.43*blister;
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.061,.009),.46*blister);
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.91,.7),.5*smoothstep(.42,.72,fleck));
         }else if(style==8.){
           shade*=.93+.29*(pores-.37)+.25*(toast-.58);
         }else{
           diffuseColor.rgb*=.96+.16*sin(opP.x*.13+opP.z*.07+4.*toast)+.26*(pores-.45);
         }
         wear=0.;
       }
       float chips=smoothstep(.54,.89,fibres.a)*(.06+.24*opK.a);
       vec3 base=diffuseColor.rgb*shade*(.86+.23*mottle);
       diffuseColor.rgb=mix(base,vec3(.36,.334,.28),clamp(wear+chips,0.,.48));
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
       roughnessFactor = clamp(opK.g+.082*opK.r+.135*(v-.5)+.12*(fibres.r-.5)-wear*.18,.21,.96);`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
       metalnessFactor = min(.83,opK.r+wear*.7);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
       float rim = 1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       outgoingLight += (.003 + .025*metalnessFactor)*vec3(.90,.95,1.)*(.26+rim*rim);
       // Attenua i picchi dei riflessi anche quando il gioco disattiva il tone mapping.
       outgoingLight = outgoingLight / (1. + ${food ? '.55' : '.91'} * outgoingLight);
       #include <opaque_fragment>
    `,
        );
  };
  m.customProgramCacheKey = () => (food ? 'mugello-10' : 'officina-10');
  return m;
}

// Le forme organiche condividono le normali sui bordi dolci. Rispetta gli spigoli
// di tagli, originali incisi e placche rigide dell'oggetto, anche nello stesso batch.
function soften(g, weld) {
  const n = g.attributes.normal;

  // I vertici di una superficie sono contigui nella tabella di origine ma non negli indici.
  let count = 0;
  for (const i of weld) if (i >= count) count = i + 1;
  const accum = new Float32Array(count * 3);
  for (let j = 0; j < n.count; j++)
    if (weld[j]) {
      const k = weld[j] * 3;
      accum[k] += n.getX(j);
      accum[k + 1] += n.getY(j);
      accum[k + 2] += n.getZ(j);
    }
  const tmp = new T.Vector3();
  for (let j = 0; j < n.count; j++)
    if (weld[j]) {
      tmp.fromArray(accum, weld[j] * 3).normalize();
      if (tmp.x * n.getX(j) + tmp.y * n.getY(j) + tmp.z * n.getZ(j) > 0.77)
        n.setXYZ(j, tmp.x, tmp.y, tmp.z);
    }
}
// Le superfici affini sono unite in quattro sole geometrie. Le targhette
// stampate non contengono nomi o indizi sugli oggetti ancora da trovare.
export function creaScultura(rig, spec) {
  const food = spec.food === true,
    archive = food ? dispensa : officina,
    slot = food ? spec.index : spec.id;
  const [name, end, grip] = archive.catalogue[slot];
  if (name !== spec.name.toUpperCase() || archive.version !== 3)
    throw Error('Collezione Officina non allineata');
  const { rows, shading, forms, palette } = (food ? kitchen : source)(slot);
  let offset = 0;
  const root = new T.Group();
  root.name = name;
  rig.add(root);
  const buckets = Array.from({ length: 4 }, () => ({ n: 0, cursor: 0 }));
  for (const [key, , part] of rows) buckets[part].n += forms[key][1].length * 0.75;
  for (const b of buckets) {
    b.pos = new Float32Array(b.n * 3);
    b.cols = new Float32Array(b.n * 3);
    b.attr = new Uint8Array(b.n * 4);
    if (food) b.weld = new Uint32Array(b.n);
  }
  const r = new T.Euler(),
    m = new T.Matrix4(),
    p = new T.Vector3();
  const tmp = new Float32Array(3 * 8192);
  for (const [key, material, part, x, y, z, rx, ry, rz] of rows) {
    const [pts, indices] = forms[key],
      b = buckets[part];
    const [red, green, blue, metal, rough, style] = palette[material];
    // La terna XYZ in Blender compone Rz · Ry · Rx. Three usa gli assi locali.
    m.makeRotationFromEuler(r.set(rx * 0.00001, ry * 0.00001, rz * 0.00001, 'ZYX')).setPosition(x, y, z);
    if (pts.length > tmp.length) throw Error('Superficie troppo grande');
    for (let j = 0; j < pts.length; j += 3) {
      p.fromArray(pts, j).applyMatrix4(m);
      tmp[j] = p.y / 32;
      tmp[j + 1] = p.z / 32;
      tmp[j + 2] = p.x / 32;
    }
    for (let i = 0; i < indices.length; i += 4) {
      const edge = indices[i + 3] * 255;
      for (let j = i; j < i + 3; j++) {
        const vi = indices[j] * 3,
          idx = b.cursor++,
          a = idx * 3,
          c = idx * 4;
        b.pos[a] = tmp[vi];
        b.pos[a + 1] = tmp[vi + 1];
        b.pos[a + 2] = tmp[vi + 2];
        const ao = 1 - shading[offset + indices[j]] * 0.047;
        b.cols[a] = red * ao;
        b.cols[a + 1] = green * ao;
        b.cols[a + 2] = blue * ao;
        if (food && style >= 7) b.weld[idx] = 1 + offset + indices[j];
        b.attr[c] = metal;
        b.attr[c + 1] = rough;
        b.attr[c + 2] = style;
        b.attr[c + 3] = edge;
      }
    }
    offset += pts.length / 3;
  }
  if (offset !== shading.length) throw Error('Dati di occlusione incompleti');
  const coat = finish(food);
  const pieces = buckets.map(({ pos, cols, attr, weld }, part) => {
    if (food && !pos.length) return new T.Group();
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('color', new T.BufferAttribute(cols, 3));
    g.setAttribute('finitura', new T.BufferAttribute(attr, 4, true));
    g.computeVertexNormals();
    if (weld) soften(g, weld);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const mat =
      part === 3 && !food
        ? new T.MeshPhysicalMaterial({
            color: 0x799493,
            metalness: 0.24,
            roughness: 0.19,
            transparent: true,
            opacity: 0.085,
            depthWrite: false,
          })
        : coat;
    const item = new T.Mesh(g, mat);
    item.name = (
      food ? ['Oggetto', 'Carica', 'Meccanismo', 'Confezione'] : ['Sagoma', 'Tessera', 'Inserto', 'Vetro']
    )[part];
    root.add(item);
    return item;
  });
  const cell = pieces[1],
    slide = pieces[2];
  if (food) {
    const pack = pieces[3];
    pack.visible = false;
    for (const e of pieces)
      if (e.geometry) {
        const center = e.geometry.boundingBox.getCenter(new T.Vector3());
        e.geometry.translate(-center.x, -center.y, -center.z);
        e.position.copy(center);
        e.userData.home = center;
      }
    return { root, end, grip, cell, slide, pack, pieces, color: new T.Color(spec.color) };
  }
  // Il fulcro del gesto viene compensato qui, prima dell'animazione.
  cell.geometry.translate(51, 85, 34);
  cell.position.set(-51, -85, -34);
  return { root, end, grip, cell, slide, color: new T.Color(0xffd395) };
}
