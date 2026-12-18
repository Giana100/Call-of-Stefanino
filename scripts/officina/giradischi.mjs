// Fotogrammi WebGL originali del modello 3D. Nessuna interpolazione video.
import { camera } from './campioni.mjs';
import { join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
const [root, out, ...selezione] = process.argv.slice(2);
const numeri = selezione.length ? selezione.map(Number) : [75, 20, 31, 25, 38, 55, 56];
const ff = process.env.FFMPEG || 'ffmpeg',
  hz = 30,
  frames = 300;
await mkdir(out, { recursive: true });
const gira = `
const {identita}=await import('./src/dispensa/Identita.js');
const stampa=document.createElement('canvas');
stampa.width=1920;stampa.height=1080;
const g=stampa.getContext('2d',{alpha:false});
let raggio,meta,altezza;
function direzione(t){
 const a=-.945+t*Math.PI*2;
 return [Math.sin(a),altezza+.105*Math.sin(t*Math.PI*2),Math.cos(a)];
}
window.carica=n=>{
 scegli(n);
 meta=identita(rig.w);
 altezza=[55,56].includes(n) ? .84:n===25 ? .5:.343;
 raggio=0;
 for(let i=0;i<48;i++)raggio=Math.max(raggio,rig.vista(direzione(i/48),false,1.105));
 return {nome:rig.w.name,chiave:rig.w.key,numero:n};
};
window.scatto=t=>{
 const d=direzione(t);
 const cam=rig.camera;
 cam.position.fromArray(d).setLength(raggio);cam.lookAt(0,0,0);
 rig.disegna();
 g.drawImage(rig.r.domElement,0,0);
 g.fillStyle='#101c1c';
 g.fillRect(0,986,1920,94);
 g.fillStyle='#65706a';
 g.fillRect(0,986,1920,2);
 g.fillStyle='#edba63';
 g.fillRect(0,986,1920*t,2);
 g.fillStyle='#ffeac8';
 g.font='700 45px barlow-condensed';
 g.fillText('DISPENSA',46,1048);
 g.fillStyle='#fabe66';g.font='700 26px ibm-plex-mono';
 g.fillText('™',222,1038);
 g.fillText('N° '+rig.w.number,296,1045);
 g.font='700 37px barlow-condensed';g.fillStyle='#f4f1e9';
 g.fillText(rig.w.name,413,1045,760);
 g.font='700 24px ibm-plex-mono';g.fillStyle='#b2c2ba';g.textAlign='right';
 g.fillText(meta.divisione.toUpperCase()+'   /   '+meta.modello,1718,1043,505);
 g.fillStyle='#ffca78';
 g.fillText(String(Math.floor(t*360)).padStart(3,'0')+'°',1872,1043);
 g.textAlign='left';
 return stampa.toDataURL('image/jpeg',.985).slice(23);
};
`;
await camera(
  root,
  1920,
  986,
  async (p, errors) => {
    for (const n of numeri) {
      const art = await p.evaluate((n) => carica(n), n);
      const file = join(out, n + '-' + art.chiave);
      const enc = spawn(
        ff,
        [
          '-loglevel',
          'error',
          '-y',
          '-f',
          'image2pipe',
          '-framerate',
          String(hz),
          '-vcodec',
          'mjpeg',
          '-i',
          'pipe:0',
          '-an',
          '-c:v',
          'libx264',
          '-threads',
          '3',
          '-preset',
          'veryfast',
          '-crf',
          '15',
          '-vf',
          'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
          '-colorspace',
          'bt709',
          '-color_primaries',
          'bt709',
          '-color_trc',
          'bt709',
          '-movflags',
          '+faststart',
          '-metadata',
          'title=DISPENSA™ · ' + art.nome,
          file + '.mp4',
        ],
        { stdio: ['pipe', 'inherit', 'inherit'] },
      );
      const fine = once(enc, 'exit');
      try {
        for (let j = 0; j < frames; j++) {
          const buf = Buffer.from(await p.evaluate((t) => scatto(t), j / frames), 'base64');
          if (j === 0) await writeFile(file + '.jpg', buf);
          if (errors.length) throw Error(errors[0]);
          if (!enc.stdin.write(buf)) await once(enc.stdin, 'drain');
        }
      } finally {
        enc.stdin.end();
      }
      if ((await fine)[0] !== 0) throw Error(file);
      console.log(art.numero, art.nome, frames);
    }
  },
  gira,
);
