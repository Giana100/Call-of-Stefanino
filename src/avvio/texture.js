import {
  Color,
  CompressedTexture,
  DataTexture,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  RGB_ETC2_Format,
  RGBA_ETC2_EAC_Format,
  RGB_S3TC_DXT1_Format,
  RGBA_S3TC_DXT5_Format,
  RGBA_ASTC_4x4_Format,
  RGBAFormat,
  UnsignedByteType,
  SRGBColorSpace,
  CompressedCubeTexture,
} from 'three';
import { installaContatti } from '../dispensa/Occlusione.js';
import { installaDettaglio } from '../dispensa/Satinatura.js';
import { periferiche } from '../tocco/Dispositivo.js';
import { espandi } from './gzip.js';

// ETC1S contiene due piani di intensità indipendenti per le normali.
// Scegli un formato WebGL nativo prima di transcodificare. Lo stesso archivio
// viene usato anche da chi non ha alcuna estensione di compressione.
export function formati(has, webkit = false) {
  // Su WebKit il supporto dichiarato non garantisce il caricamento delle
  // catene ETC/ASTC tramite Metal. Conserva KTX2 sul disco e in rete e
  // consegna i livelli già decodificati al driver, con limite a 1024 px.
  if (webkit) return { mode: 'RGBA', base: 13, mask: 13, albedo: RGBAFormat, other: RGBAFormat };
  if (has('WEBGL_compressed_texture_s3tc') && has('WEBGL_compressed_texture_s3tc_srgb'))
    return { mode: 'BC1/3', base: 2, mask: 3, albedo: RGB_S3TC_DXT1_Format, other: RGBA_S3TC_DXT5_Format };
  if (has('WEBGL_compressed_texture_etc'))
    return { mode: 'ETC2', base: 0, mask: 1, albedo: RGB_ETC2_Format, other: RGBA_ETC2_EAC_Format };
  if (has('WEBGL_compressed_texture_astc'))
    return { mode: 'ASTC', base: 10, mask: 10, albedo: RGBA_ASTC_4x4_Format, other: RGBA_ASTC_4x4_Format };
  return { mode: 'RGBA', base: 13, mask: 13, albedo: RGBAFormat, other: RGBAFormat };
}
const bridge = `
self.onmessage=async({data})=>{
  try{
    if(data.wasm){
      await prepara(data.wasm);
      self.postMessage({ready:true});
    }else{
      const result=decodifica(data.bytes,data.config);
      self.postMessage(result,result.planes.flat().map(m=>m.data.buffer));
    }
  }catch(e){self.postMessage({error:e.message||'Errore Basis'})}
};
`;
function richiesta(worker, msg) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Decoder KTX2 non raggiungibile')), 12000);
    worker.onerror = (e) => {
      e.preventDefault();
      clearTimeout(timer);
      reject(Error(e.message || 'Worker non disponibile'));
    };
    worker.onmessage = ({ data }) => {
      clearTimeout(timer);
      if (data.error) reject(Error(data.error));
      else resolve(data);
    };
    // Conserva il blocco compresso fino alla conferma, così è possibile riprovare
    // su browser con limitazioni ai thread.
    worker.postMessage(msg);
  });
}
async function decoders(wasm, n) {
  const threads = [];
  const script = __LUCO_BASIS__;
  const url = (text) => URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
  const release = () => {
    for (const w of threads) w.terminate();
  };
  if (typeof Worker === 'function') {
    const src = url(script + bridge);
    try {
      for (let i = 0; i < n; i++) threads.push(new Worker(src, { name: 'Luco · KTX2 ' + (i + 1) }));
      await Promise.all(threads.map((w) => richiesta(w, { wasm })));
      return {
        count: n,
        all: threads.map((w) => (bytes, config) => richiesta(w, { bytes, config })),
        release,
      };
    } catch {
      release();
    } finally {
      URL.revokeObjectURL(src);
    }
  }
  const src = url(script + '\nexport {prepara,decodifica};');
  try {
    const local = await import(src);
    await local.prepara(wasm);
    return { count: 0, all: [local.decodifica], release() {} };
  } finally {
    URL.revokeObjectURL(src);
  }
}

export function livello(chain, limit) {
  let i = 0;
  while (i + 1 < chain.length && chain[i].width > limit) i++;
  return i;
}
function superficie(name, { planes, color }, config, registry) {
  const [map, normal, mask] = planes.map((chain, idx) => {
    const { data, width, height } = chain[0],
      fmt = idx ? config.other : config.albedo;
    const tex =
      fmt === RGBAFormat
        ? new DataTexture(data, width, height)
        : new CompressedTexture(chain, width, height, fmt, UnsignedByteType);
    tex.name = 'Luco · ' + name + [' · colore', ' · normale', ' · rugosità'][idx];
    tex.colorSpace = idx ? NoColorSpace : SRGBColorSpace;
    tex.wrapS = tex.wrapT = RepeatWrapping;
    tex.flipY = false;
    tex.generateMipmaps = false;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.magFilter = LinearFilter;
    tex.mipmaps = chain;
    tex.needsUpdate = true;
    registry.push({ name, idx, tex, chain, first: 0 });
    return tex;
  });
  return { map, normal, mask, mean: new Color(...color.map((x) => x / 255)).convertSRGBToLinear() };
}
async function sonde(file) {
  const pixels = new Uint8Array(await espandi(file));
  if (pixels.length !== 1024 * 2048 * 4) throw Error('Atlante di irraggiamento incompleto');
  const t = new DataTexture(pixels, 1024, 2048, RGBAFormat);
  t.name = 'Luco · luce riflessa e orizzonte';
  t.magFilter = t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
export async function panoramica(file) {
  const raw = new Uint16Array(await espandi(file)),
    faces = [];
  if (raw.length !== 6 * 3 * (128 ** 2 + 64 ** 2 + 32 ** 2 + 16 ** 2 + 8 ** 2))
    throw Error('Sonda HDR incompleta');
  let offset = 0;
  for (let face = 0; face < 6; face++) {
    const mipmaps = [];
    for (let width = 128; width >= 8; width >>= 1) {
      const data = new Uint16Array(width * width * 4);
      for (let j = 0; j < data.length; j += 4) {
        data[j] = raw[offset++];
        data[j + 1] = raw[offset++];
        data[j + 2] = raw[offset++];
        data[j + 3] = 0x3c00;
      }
      mipmaps.push({ width, height: width, data });
    }
    faces.push({ width: 128, height: 128, mipmaps });
  }
  // La variante RGBA di CompressedCubeTexture accetta livelli prefiltrati
  // espliciti, inclusa la base. Evita sei render target temporanei.
  const t = new CompressedCubeTexture(faces, RGBAFormat, HalfFloatType);
  t.name = 'Campagna · sonda speculare GGX';
  t.isPMREMTexture = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

export async function preparaTexture(avvio, renderer, initialLimit = 2048) {
  const start = performance.now(),
    extra = avvio.extra,
    registry = [],
    surfaces = {};
  const jobs = [...extra.keys()].filter((k) => k.startsWith('pbr/'));
  const env = Promise.all([
    panoramica(extra.get('campagna')),
    sonde(extra.get('sonde')),
    extra.has('contatti') ? espandi(extra.get('contatti')).then(installaContatti) : null,
  ]);
  extra.delete('sonde');
  extra.delete('contatti');
  extra.delete('campagna');
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const config = formati((name) => renderer.extensions.has(name), periferiche().webkit);
  const small = navigator.deviceMemory && navigator.deviceMemory <= 4;
  const limit = Math.min(
    renderer.capabilities.maxTextureSize,
    config.mode === 'RGBA' || small ? 1024 : 2048,
  );
  config.limit = limit;
  const info = (avvio.stats.materiali = {
    format: config.mode,
    limit,
    decoded: 0,
    total: jobs.length,
    bytes: 0,
  });
  // Solo il decoder compresso rimane disponibile per le finiture in arrivo.
  const archivio = extra.get('basis');
  let done = 0,
    pool;
  try {
    const wasm = await espandi(archivio);
    pool = await decoders(wasm, small || navigator.hardwareConcurrency < 4 ? 1 : 2);
    info.workers = pool.count;
    const pending = jobs.slice();
    await Promise.all(
      pool.all.map(async (run) => {
        while (pending.length) {
          const key = pending.shift(),
            name = key.slice(4);
          const data = await run(extra.get(key), config);
          surfaces[name] = superficie(name, data, config, registry);
          extra.delete(key);
          info.decoded = ++done;
          avvio.update(5, (0.74 * done) / jobs.length);
          if (!pool.count) await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }),
    );
  } catch (e) {
    // Conserva le finiture incorporate nel GLB se una policy del browser blocca
    // sia il worker sia il modulo di riserva.
    info.error = e.message;
    console.warn('Luco · materiali di riserva', e.message);
    for (const { tex } of registry) tex.dispose();
    registry.length = 0;
    for (const key of Object.keys(surfaces)) delete surfaces[key];
  } finally {
    pool?.release();
    extra.delete('basis');
    for (const k of jobs) extra.delete(k);
  }
  let richiesta = initialLimit,
    filtro = 4;
  function select(size, aniso = 4) {
    richiesta = size;
    filtro = aniso;
    let bytes = 0,
      max = 0,
      cpu = 0;
    for (const item of registry) {
      const { chain, tex } = item;
      const i = livello(chain, size);
      const filter = Math.min(aniso, maxAniso);
      if (item.first !== i || filter !== tex.anisotropy) {
        if (item.first !== i) {
          tex.dispose();
          const m = chain[i];
          tex.image = tex.isDataTexture ? m : { width: m.width, height: m.height };
          tex.mipmaps = chain.slice(i);
          item.first = i;
        }
        tex.anisotropy = filter;
        tex.needsUpdate = true;
      }
      max = Math.max(max, tex.mipmaps[0]?.width || 0);
      for (const mip of chain) cpu += mip.data.byteLength;
      for (const mip of tex.mipmaps) bytes += mip.data.byteLength;
    }
    info.bytes = bytes;
    info.selected = Math.min(limit, size, max);
    info.cpu = cpu;
  }
  // L'oggetto texture rimane lo stesso per non ricompilare gli shader o
  // invalidare gli uniform già collegati ai materiali della mappa.
  function rilascia() {
    if (!avvio.manifest) return;
    for (const item of registry)
      if (item.first > 0) {
        item.chain = item.chain.slice(item.first);
        item.first = 0;
      }
    select(richiesta, filtro);
  }
  const larghezza = (key) => registry.find((it) => it.name === key.slice(4))?.chain[0].width || 0;
  async function apri() {
    if (!archivio || info.error) return null;
    const decoder = await decoders(await espandi(archivio), 1);
    return {
      chiudi: decoder.release,
      async aggiorna(key, bytes, cap) {
        const data = await decoder.all[0](bytes, { ...config, limit: Math.min(limit, cap) });
        const nome = key.slice(4);
        const gruppo = registry.filter((it) => it.name === nome);
        if (gruppo.length !== 3 || data.planes.length !== 3) throw Error('Materiale non disponibile');
        for (const item of gruppo) {
          item.chain = data.planes[item.idx];
          item.first = -1;
        }
        select(richiesta, filtro);
      },
    };
  }
  select(initialLimit);
  installaDettaglio(surfaces.dispensa);
  const [panorama, volume] = await env;
  info.ms = Math.round(performance.now() - start);
  return { surfaces, panorama, volume, select, info, apri, larghezza, rilascia };
}
