import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import assert from 'node:assert/strict';

// Tocca il nodo di ciascuna sorgente nel vero mix di Chrome, dopo
// filtraggio e HRTF. Non intercetta il microfono né l'audio di altre app.
async function misura() {
  const a = L.c.audio,
    c = a.context,
    cam = L.engine.cam;
  const b = c.createBuffer(1, c.sampleRate * 0.56, c.sampleRate),
    signal = b.getChannelData(0);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let seed = 3333;
  for (let i = 0; i < signal.length; i++) {
    seed = (seed * 16807) % 2147483647;
    signal[i] = (seed / 2147483647 - 0.5) * 0.22;
  }
  const o = cam.position.clone(),
    sin = Math.sin(L.s.yaw),
    cos = Math.cos(L.s.yaw);
  const az = (x, z) => ({ x: o.x + x * cos + z * sin, z: o.z + x * sin - z * cos, y: o.y });
  const options = [];
  for (let i = 0; i < 48; i++) {
    const t = (i * Math.PI) / 24,
      p = az(10 * Math.sin(t), 10 * Math.cos(t));
    a.campo.raggi = 0;
    const mat = a.campo.ostacolo(p);
    options.push({ p, mat });
  }
  const zone = options.find((v) => !v.mat);
  const closed =
    options.find((v) => v.mat && /Calce|Murat|Pietr|Sass|Later|Inton|Muro/i.test(v.mat)) ||
    options.find((v) => v.mat);
  if (!zone || !closed) throw Error(JSON.stringify(options.map((p) => p.mat)));
  async function prova(position) {
    a.campo.raggi = 0;
    const source = a.play('collaudo', { position, buffer: b, rate: 1, priority: 8, reference: 1.4 });
    const pan = source.luco.pan,
      stereo = c.createChannelSplitter(2);
    pan.connect(stereo);
    const data = new Float32Array(2048),
      chan = [0, 1].map((j) => {
        const a = c.createAnalyser();
        a.fftSize = 2048;
        stereo.connect(a, j);
        return a;
      });
    const power = [0, 0],
      deriv = [0, 0];
    for (let i = 0; i < 7; i++) {
      await sleep(57);
      for (let j = 0; j < 2; j++) {
        chan[j].getFloatTimeDomainData(data);
        for (let n = 1; n < 2048; n++) {
          power[j] += data[n] ** 2;
          deriv[j] += (data[n] - data[n - 1]) ** 2;
        }
      }
    }
    stereo.disconnect();
    const [l, r] = power;
    return {
      mode: pan.panningModel,
      db: Number((10 * Math.log10((l + r) / 28672)).toFixed(2)),
      lato: Number((10 * Math.log10(l / r)).toFixed(2)),
      energiaAcuta: Number(((deriv[0] + deriv[1]) / (l + r)).toFixed(4)),
      mat: source.luco.ostacolo,
      taglio: Math.round(source.luco.filter.frequency.value),
    };
  }
  return {
    banca: a.samples.numero,
    sx: await prova(az(-1.44, 0)),
    dx: await prova(az(1.44, 0)),
    aperto: await prova(zone.p),
    chiuso: await prova(closed.p),
  };
}
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', 1280, 720);
    await p.hit('#play');
    await p.wait('L.mode==="play"');
    await p.ev('L.play();L.c.player.moveTo(68.35661,-137.95406,-.776,.04);void 0');
    await p.sleep(580);
    const v = await p.ev('(' + misura.toString() + ')()');
    console.log(JSON.stringify(v, null, 2));
    assert.equal(v.banca, 239);
    assert.equal(v.sx.mode, 'HRTF');
    assert.ok(v.sx.lato > 2 && v.dx.lato < -2);
    assert.ok(v.aperto.db < v.sx.db - 5);
    assert.ok(v.chiuso.db < v.aperto.db - 2 && v.chiuso.energiaAcuta < v.aperto.energiaAcuta);
    await p.close();
  }),
);
