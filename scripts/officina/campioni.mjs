// Rendering senza server HTTP. Un solo contesto GPU per l'intera tiratura.
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import sharp from 'sharp';
import { LISTINO } from '../../src/dispensa/Ricette.js';
const req = createRequire(import.meta.url);
const { chromium } = process.env.LUCO_PLAYWRIGHT
  ? req(resolve(process.env.LUCO_PLAYWRIGHT))
  : req('playwright');
export async function camera(root, w, h, fn, ext = '') {
  const bundle = await build({
    nodePaths: [resolve('node_modules')],
    plugins: process.env.PRIMA
      ? [
          {
            name: 'confronta',
            setup(build) {
              build.onResolve({ filter: /^\.\/Modello\.js$/ }, (args) =>
                args.importer.endsWith('/Set.js')
                  ? { path: resolve(process.env.PRIMA, 'src/dispensa/Modello.js') }
                  : null,
              );
            },
          },
        ]
      : [],
    stdin: {
      contents: `
  import * as T from 'three';
  import {SetFotografico} from './src/dispensa/Set.js';
  import {installaContatti} from './src/dispensa/Occlusione.js';
  window.setContatti=s=>installaContatti(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer);
  import {installaDettaglio} from './src/dispensa/Satinatura.js';
  import {LISTINO} from './src/dispensa/Ricette.js';
  window.LISTINO=LISTINO;
  window.apri=async (urls,w,h)=>{
   const ent=await Promise.all(urls.map(async ([k,url])=>{
     const t=await new T.TextureLoader().loadAsync(url);
     t.colorSpace=k==='map'?T.SRGBColorSpace:T.NoColorSpace;
     t.wrapS=t.wrapT=T.RepeatWrapping;
     t.flipY=false;
     t.anisotropy=4;
     return [k,t];
   }));
   installaDettaglio(Object.fromEntries(ent));
   const rig=window.rig=new SetFotografico(document.querySelector('canvas'),{w,h,ombra:2048});
   window.scegli=(num,uso='studio',stile=0)=>{
     const kit=rig.mostra(LISTINO.find(w=>w.number===num),stile,uso);
     return {pezzi:kit.pieces.map(m=>m.geometry?.index.count/3||0),raggio:rig.raggio};
   };
   window.foto=(v,luce=1,pros=false,zoom=1)=>{
     if(rig.idxLuce!==luce)rig.luce(luce);
     rig.vista(v,pros?false:undefined);
     rig.cam.zoom*=zoom;rig.cam.updateProjectionMatrix();
     const info=rig.disegna();
     return {...info,png:rig.r.domElement.toDataURL().split(',')[1]};
   };
   ${ext}
  };`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    minify: true,
  });
  const browser = await chromium.launch({
    headless: true,
    channel: process.env.LUCO_CHROME || 'chrome',
    args: ['--enable-webgl', '--ignore-gpu-blocklist'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    p.setDefaultTimeout(60000);
    const errors = [];
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message.slice(-1420));
    });
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text());
        console.error(m.text().slice(-1420));
      }
    });
    await p.setContent(
      '<!DOCTYPE html><html lang="it"><meta charset="utf-8"><body style="margin:0"><canvas></canvas></body></html>',
    );
    for (const name of ['barlow-condensed', 'ibm-plex-mono']) {
      const data = (
        await readFile('node_modules/@fontsource/' + name + '/files/' + name + '-latin-700-normal.woff2')
      ).toString('base64');
      await p.evaluate(
        async ([n, s]) => {
          document.fonts.add(
            await new FontFace(n, 'url(data:font/woff2;base64,' + s + ')', { weight: '700' }).load(),
          );
          await document.fonts.ready;
        },
        [name, data],
      );
    }
    await p.addScriptTag({ content: bundle.outputFiles[0].text });
    if(!process.env.PRIMA && !process.env.SENZA_CONTATTI){
      const {gunzipSync}=await import('node:zlib');
      await p.evaluate(data=>window.setContatti(data),gunzipSync(await readFile('assets/contatti.bin')).toString('base64'));
    }
    const maps = await Promise.all(
      ['map', 'normal', 'mask'].map(async (k) => [
        k,
        'data:image/png;base64,' + (await readFile(join(root, k + '.png'))).toString('base64'),
      ]),
    );
    await p.evaluate(([maps, w, h]) => apri(maps, w, h), [maps, w, h]);
    await fn(p, errors);
    if (errors.length) throw Error('Errori di rendering ' + errors.length);
  } finally {
    await browser.close();
  }
}
if (resolve(process.argv[1]) === resolve('scripts/officina/campioni.mjs')) {
  const [root, out, ...numeri] = process.argv.slice(2);
  const {
    W = 1060,
    H = 762,
    V = '[0,1,2,3,4,5,6,7]',
    LUCE = '1',
    USO = 'studio',
    STILE = '0',
  } = process.env;
  await mkdir(out, { recursive: true });
  const prove = [];
  await camera(root, Number(W), Number(H), async (p, errors) => {
    for (const num of numeri.length ? numeri.map(Number) : LISTINO.map((w) => w.number)) {
      const misure = await p.evaluate(([n, u, v]) => scegli(n, u, v), [num, USO, Number(STILE)]);
      console.log(num, misure.pezzi.join('+'), Math.round(misure.raggio * 1000));
      for (const [i, v] of JSON.parse(V).entries()) {
        const { png, ...info } = await p.evaluate(([v, l]) => foto(v, l), [v, +LUCE]);
        if (errors.length) throw Error('Rendering fallito');
        prove.push({ num, v, ...info });
        await sharp(Buffer.from(png, 'base64'))
          .jpeg({ quality: 94, chromaSubsampling: '4:4:4' })
          .toFile(join(out, num + '-' + (Array.isArray(v) ? 'v' + i : v) + '.jpg'));
      }
    }
  });
  await writeFile(join(out, 'rilievo.json'), JSON.stringify(prove));
}
