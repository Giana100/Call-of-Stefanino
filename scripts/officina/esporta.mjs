// Esportazione glTF 2.0 / GLB delle sculture Hero. Texture e perni interni.
// Prima generare i dati con atlante.cjs (PROFILO=3) e trame.mjs.
import fs from 'node:fs';
import { resolve, join } from 'node:path';
import { validateBytes } from 'gltf-validator';
import * as T from 'three';
const [dest = 'dist/Dispensa/GLB', src = 'dist/Dispensa/Dati', ...numeri] = process.argv.slice(2);
const out = resolve(dest);
fs.mkdirSync(out, { recursive: true });
const catalogo = JSON.parse(fs.readFileSync(join(src, 'matrici.json')));
const bin = fs.readFileSync(join(src, 'geometrie.bin'));
const materiali = Object.fromEntries(Object.entries(catalogo.M).map(([k, v]) => [v, k]));
const metal = [
  0.27, 0.84, 0.8, 0, 0, 0, 0, 0.225, 0.053, 0, 0, 0, 0, 0, 0, 0, 0.056, 0.056, 0, 0, 0, 0, 0, 0, 0.053, 0,
  0.063, 0.016, 0.53, 0, 0.016, 0.66,
];
const ruvido = [
  0.28, 0.35, 0.336, 0.77, 0.86, 0.402, 0.524, 0.164, 0.25, 0.485, 0.729, 0.32, 0.39, 0.75, 0.24, 0.461,
  0.34, 0.34, 0.39, 0.275, 0.65, 0.539, 0.86, 0.4, 0.25, 0.21, 0.112, 0.133, 0.51, 0.729, 0.133, 0.26,
  0.319, 0.89, 0.311, 0.311, 0.63,
];
const parti = ['Corpo', 'Porzione', 'Meccanismo', 'Ricambio', 'Snodo', 'Ottica', 'Cristallo', 'Riserva'];
const fattore = Array.from({ length: 256 }, (_, i) => new T.Color(i / 255, 0, 0).convertSRGBToLinear().r);
const word = (n) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
};
const pad = (n, v = 0) => Buffer.alloc((4 - (n % 4)) % 4, v);
function chunk(data, key) {
  const all = Buffer.concat([data, pad(data.length, key === 'JSON' ? 32 : 0)]);
  return Buffer.concat([word(all.length), Buffer.from(key), all]);
}
const array = ([p, n, w], tipo) =>
  new tipo(bin.buffer.slice(bin.byteOffset + p, bin.byteOffset + p + n * w));
function rivestimento(m, r) {
  if (m === 9) return [r > 125 ? 'frassino' : 'rovere', 233, 141];
  if ([1, 2, 28].includes(m)) return ['acciaio', 162, 83];
  if ([4, 5, 6, 22, 29, 32, 33, 35].includes(m)) {
    const d = m === 22 ? 57 : m === 32 ? 24 : 86;
    return ['mollica', d, d];
  }
  if (m === 15 || m === 31) return ['stampa', 1, 1];
  return [null, 1, 1];
}
let indice = [];
for (const art of catalogo.modelli) {
  if (numeri.length && !numeri.includes(String(art.numero))) continue;
  const name = String(art.numero).padStart(2, '0') + '_' + art.nome.replaceAll(' ', '_');
  const accessors = [],
    bufferViews = [],
    nodes = [],
    meshes = [],
    materials = [],
    images = [],
    textures = [],
    blocks = [],
    refs = new Map(),
    cache = new Map();
  const scenes = [{ name: art.nome, nodes: [0] }],
    radice = {
      name: art.nome,
      children: [],
      extras: { numero: art.numero, ricetta: art.chiave, descrizione: art.descrizione },
    };
  nodes.push(radice);
  let offset = 0,
    tri = 0;
  function segment(b, target) {
    const bytes = Buffer.from(b.buffer, b.byteOffset, b.byteLength);
    const padding = pad(bytes.length);
    const view =
      bufferViews.push({
        buffer: 0,
        byteOffset: offset,
        byteLength: bytes.length,
        ...(target ? { target } : {}),
      }) - 1;
    blocks.push(bytes, padding);
    offset += bytes.length + padding.length;
    return view;
  }
  function attr(a, type, componentType, count, extra = {}) {
    return (
      accessors.push({
        bufferView: segment(a, type === 'SCALAR' ? 34963 : 34962),
        componentType,
        count,
        type,
        ...extra,
      }) - 1
    );
  }
  function texture(file) {
    if (cache.has(file)) return cache.get(file);
    const source =
      images.push({
        name: file.split('/').at(-1),
        mimeType: file.endsWith('.png') ? 'image/png' : 'image/jpeg',
        bufferView: segment(fs.readFileSync(join(src, file))),
      }) - 1;
    const info = { index: textures.push({ source }) - 1 };
    cache.set(file, info);
    return info;
  }
  function finitura(m, trama) {
    const sigla = materiali[m] + ' ' + (trama || '');
    if (refs.has(sigla)) return refs.get(sigla);
    const pbr = { roughnessFactor: ruvido[m], metallicFactor: metal[m] || 0 };
    const mat = { name: sigla.trim(), pbrMetallicRoughness: pbr };
    if (trama === 'stampa') {
      pbr.baseColorTexture = texture('etichette/' + art.numero + '.png');
    } else if (trama) {
      pbr.baseColorTexture = texture('trame/' + trama + '-map.jpg');
      pbr.metallicRoughnessTexture = texture('trame/' + trama + '-arm.jpg');
      mat.occlusionTexture = { ...pbr.metallicRoughnessTexture, strength: 0.72 };
      mat.normalTexture = { ...texture('trame/' + trama + '-norm.jpg'), scale: 0.87 };
    }
    if (m === 26) {
      pbr.baseColorFactor = [1, 1, 1, 0.136];
      mat.alphaMode = 'BLEND';
    }
    if (m === 14) mat.emissiveFactor = [1, 0.49, 0.07];
    const index = materials.push(mat) - 1;
    refs.set(sigla, index);
    return index;
  }
  const gerarchia = new Map();
  for (const b of art.parti) {
    const pos = array(b.pos, Float32Array),
      n = array(b.n, Int8Array),
      col = array(b.col, Uint8Array),
      uv = array(b.uv, Uint16Array),
      ix = array(b.idx, b.idx[2] === 4 ? Uint32Array : Uint16Array);
    const primitives = [],
      groups = new Map();
    for (let i = 0; i < ix.length; i += 3) {
      const j = ix[i];
      const m = col[j * 4 + 3],
        data = rivestimento(m, col[j * 4]);
      const key = finitura(m, data[0]);
      if (!groups.has(key)) groups.set(key, { data, m, indices: [] });
      groups.get(key).indices.push(j, ix[i + 1], ix[i + 2]);
    }
    for (const [
      material,
      {
        data: [trama, sx, sy],
        m,
        indices,
      },
    ] of groups) {
      const xyz = [],
        norm = [],
        tinta = [],
        tc = [],
        lookup = new Map(),
        dir = new T.Vector3();
      const stamp = trama === 'stampa';
      const pigmento = m === 16 || m === 17 ? new T.Color(catalogo.lacca[m - 16]).toArray() : null;
      const ids = indices.map((i) => {
        if (lookup.has(i)) return lookup.get(i);
        const j = lookup.size;
        lookup.set(i, j);
        const [x, y, z] = [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]];
        xyz.push(0.001 * x, 0.001 * y, 0.001 * z);
        dir.fromArray(n, 3 * i).normalize();
        norm.push(dir.x, dir.y, dir.z);
        if (stamp) tc.push(uv[2 * i] / 65535, 1 - uv[2 * i + 1] / 65535);
        else {
          if (trama) tc.push((z + 0.784 * x) / sx, (y - 0.414 * x + 0.229 * z) / sy);
          for (let k = 0; k < 3; k++)
            tinta.push(
              Math.round(
                65535 * (pigmento?.[k] ?? fattore[col[4 * i + k]]) * (1 - (0.39 * uv[2 * i]) / 65535),
              ),
            );
          tinta.push(65535);
        }
        return j;
      });
      const size = lookup.size,
        box = new T.Box3().setFromArray(xyz);
      const vertices = new Float32Array(xyz),
        normal = new Float32Array(norm),
        uvs = new Float32Array(tc),
        u16 = size < 65536;
      const a = {
        POSITION: attr(vertices, 'VEC3', 5126, size, { min: box.min.toArray(), max: box.max.toArray() }),
        NORMAL: attr(normal, 'VEC3', 5126, size),
      };
      if (!stamp) a.COLOR_0 = attr(new Uint16Array(tinta), 'VEC4', 5123, size, { normalized: true });
      if (trama) a.TEXCOORD_0 = attr(uvs, 'VEC2', 5126, size);
      if (trama && !stamp) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(vertices, 3));
        g.setAttribute('normal', new T.BufferAttribute(normal, 3));
        g.setAttribute('uv', new T.BufferAttribute(uvs, 2));
        g.setIndex(ids);
        g.computeTangents();
        const t = g.attributes.tangent.array,
          V = new T.Vector3(),
          N = new T.Vector3();
        for (let i = 0; i < size; i++) {
          N.fromArray(normal, i * 3);
          V.fromArray(t, 4 * i);
          if (!(V.lengthSq() > 0.00001) || Math.abs(N.dot(V)) > 0.00005) {
            V.set(0, 1, 0);
            if (Math.abs(N.y) > 0.85) V.set(1, 0, 0);
            V.cross(N)
              .normalize()
              .toArray(t, 4 * i);
          }
        }
        a.TANGENT = attr(t, 'VEC4', 5126, size);
      }
      const el = u16 ? new Uint16Array(ids) : new Uint32Array(ids);
      primitives.push({
        attributes: a,
        indices: attr(el, 'SCALAR', u16 ? 5123 : 5125, el.length),
        material,
      });
      tri += ids.length / 3;
    }
    const label = parti[b.i] + ' / ' + art.nome;
    const mesh = meshes.push({ name: label, primitives }) - 1;
    const padre = gerarchia.get(b.padre);
    const translation = b.pivot.map((x, i) => (x - (padre?.pivot[i] || 0)) * 0.001);
    const id = nodes.push({ mesh, name: label, translation, extras: { gruppo: b.i } }) - 1;
    gerarchia.set(b.i, { id, pivot: b.pivot });
    if (b.i === 3) scenes.push({ name: 'Ricambio', nodes: [id] });
    else if (padre) (nodes[padre.id].children ??= []).push(id);
    else radice.children.push(id);
  }
  const doc = {
    asset: { version: '2.0', generator: 'DISPENSA™ · Luco / 18' },
    scenes,
    scene: 0,
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: offset }],
  };
  if (images.length) Object.assign(doc, { images, textures });
  const json = chunk(Buffer.from(JSON.stringify(doc)), 'JSON'),
    payload = chunk(Buffer.concat(blocks), 'BIN\0');
  const data = Buffer.concat([
    Buffer.from('glTF'),
    word(2),
    word(12 + json.length + payload.length),
    json,
    payload,
  ]);
  const { issues } = await validateBytes(data, { maxIssues: 7 });
  if (issues.numErrors + issues.numWarnings) throw Error(JSON.stringify({ name, issues }));
  const file = name.replace(/[<>:"/\\|?*]/g, '') + '.glb';
  fs.writeFileSync(join(out, file), data);
  indice.push({
    numero: art.numero,
    file,
    tri,
    gruppi: meshes.length,
    scene: scenes.length,
    texture: images.length,
    byte: data.length,
    errori: issues.numErrors,
    avvisi: issues.numWarnings,
  });
  console.log(name, tri, meshes.length, data.length);
}
fs.writeFileSync(join(out, 'indice.json'), JSON.stringify(indice, null, 2));
