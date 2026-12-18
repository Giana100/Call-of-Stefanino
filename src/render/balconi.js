import * as T from 'three';
import { pezzi } from './parti.js';

function condizionatore() {
  const p = pezzi();
  p.box(0, 0.359, 0, 0.822, 0.555, 0.326, 0xd6d1c2);
  p.box(0.284, 0.359, 0.166, 0.203, 0.532, 0.016, 0xe2ded3);
  p.box(0.284, 0.518, 0.176, 0.138, 0.045, 0.009, 0x495356);
  p.box(0.272, 0.52, 0.181, 0.086, 0.013, 0.003, 0xe5e2d1);
  p.asta([-0.111, 0.36, 0.16], [-0.111, 0.36, 0.174], 0.229, 0x383937, 22);
  for (let i = 0; i < 11; i++)
    p.forma(new T.TorusGeometry(0.025 + i * 0.019, 0.0038, 4, 19), -0.111, 0.36, 0.186, 1, 1, 1, 0xbbb7a9);
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3;
    p.asta(
      [-0.111, 0.36, 0.19],
      [-0.111 + 0.229 * Math.cos(a), 0.36 + 0.229 * Math.sin(a), 0.19],
      0.004,
      0xa7a59b,
      4,
    );
  }
  for (const s of [-1, 1]) {
    p.box(s * 0.27, 0.043, 0, 0.092, 0.087, 0.344, 0x615b50);
    p.asta([0.422, 0.16 + s * 0.039, 0], [0.53, 0.16 + s * 0.039, -0.028], 0.021, 0xdcd2af);
    p.asta([0.53, 0.16 + s * 0.039, -0.028], [0.53, 0.16 + s * 0.039, -0.306], 0.021, 0xdcd2af);
  }
  for (let k = 0; k < 7; k++) p.box(-0.413, 0.352, k * 0.034 - 0.111, 0.006, 0.35, 0.022, 0x575649);
  return p.unisci();
}

function tessili() {
  const p = pezzi();
  const ferro = 0x76716a;
  for (const s of [-1, 1]) {
    const x = s * 0.846;
    p.asta([x, -0.071, -0.02], [x, 1.34, 0.047], 0.017, ferro);
    p.asta([x, 0.548, -0.18], [x, 1.262, 0.043], 0.011, ferro);
    p.asta([x, 0, -0.24], [x, 0, 0.048], 0.029, ferro);
  }
  for (const s of [-1, 1]) p.asta([s * 0.846, 1.339, 0.047], [0, 1.303, 0.047], 0.004, 0x534734, 4);
  const colors = [0xe5dec8, 0x8dabad, 0x923a2b];
  for (let j = 0; j < 3; j++) {
    const width = [0.46, 0.595, 0.374][j];
    const h = [0.45, 0.694, 0.35][j];
    const offset = [-0.55, 0.02, 0.563][j];
    const g = new T.PlaneGeometry(width, h, 16, 10),
      v = g.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        y = v.getY(i),
        f = 0.5 - y / h;
      const wrinkle = 0.027 * Math.sin(x * 47 + j) + 0.022 * Math.sin(x * 19 - j);
      v.setXYZ(
        i,
        x,
        y + Math.abs(offset + x) * 0.043 + wrinkle * f * 0.32,
        (wrinkle - 0.022 * Math.cos(x * 9.1)) * f + 0.097 * f * f,
      );
    }
    g.computeVertexNormals();
    p.forma(g, offset, 1.306 - h * 0.5, 0.046, 1, 1, 1, colors[j]);
    for (const s of [-1, 1]) {
      const x = offset + s * (width * 0.5 - 0.038);
      p.box(x, 1.305 + Math.abs(x) * 0.043, 0.047, 0.014, 0.072, 0.028, 0xbf965e, 0, 0.11, -0.082 * s);
    }
  }
  return p.unisci();
}

function limone() {
  const p = pezzi();
  p.cilindro(0, 0.162, 0, 0.131, 0.324, 0x9c4d32, 10, 1.37);
  p.cilindro(0, 0.29, 0, 0.187, 0.049, 0xc77045, 10);
  p.cilindro(0, 0.326, 0, 0.161, 0.009, 0x4e3824);
  p.asta([0, 0.309, 0], [0.014, 0.718, 0.021], 0.021, 0x674932);
  const leaf = new T.SphereGeometry(1, 5, 3);
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4,
      r = 0.107 + 0.104 * Math.cos(i * 0.416) ** 2;
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      y = 0.598 + (0.441 * i) / 34;
    p.asta([0.011, 0.498 + i * 0.014, 0.012], [x, y, z], 0.008, 0x61533c, 4, 0.43);
    for (let s = 0; s < 3; s++) {
      const b = a + s * 2.3;
      p.forma(
        leaf,
        x + 0.033 * Math.cos(b),
        y + s * 0.022,
        z + 0.033 * Math.sin(b),
        0.092,
        0.026,
        0.037,
        [0x384d27, 0x60712a, 0x526332][(i + s) % 3],
        -b,
        0,
        0.26 * s,
      );
    }
    if (i % 4 === 1) p.forma(leaf, x, y - 0.045, z, 0.042, 0.054, 0.042, 0xe1ac33, a, 0.27);
  }
  return p.unisci();
}

function colmo() {
  const v = [],
    c = [],
    ix = [];
  const tint = new T.Color(0xaf6550);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 11; j++) {
      const a = (j / 10 - 0.5) * 3.61;
      const side = i === 0 ? 1.012 : 0.963;
      v.push(i === 0 ? -0.022 : 1, 0.149 * Math.cos(a) * side - 0.006, 0.178 * Math.sin(a) * side);
      const s = (0.79 + 0.17 * Math.cos(a)) * (i ? 0.8 : 1.1);
      c.push(tint.r * s, tint.g * s, tint.b * s);
    }
  }
  for (let j = 0; j < 10; j++) ix.push(j, j + 1, j + 11, j + 1, j + 12, j + 11);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
export function balconi(kit, model, wind, alt, punti) {
  const tessuto = new T.MeshStandardMaterial({
    name: 'Stendini',
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.96,
  });
  tessuto.onBeforeCompile = (s) => {
    s.uniforms.tempoStoffa = wind;
    s.vertexShader =
      'uniform float tempoStoffa;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     float bordi=(1.-smoothstep(.739,.79,abs(position.x)))*smoothstep(.02,.68,1.3-position.y);
     float onda=sin(tempoStoffa*2.+instanceMatrix[3].x+position.y*2.539+sin(position.x*5.3));
     float a=fract(instanceMatrix[3].y*.91+instanceMatrix[3].x*.67+(position.x<-.29?-1.:(position.x>.33?1.:0.))*.418);
     if(abs(position.x)<.79&&position.y<1.32){
       vColor.rgb=mix(vColor.rgb,vColor.gbr,smoothstep(.1,.56,a))*(.54+.57*a);
       if(a>.69)vColor.rgb=mix(vColor.rgb,vec3(.14,.23,.38),.67);
     }
     transformed.y+=bordi*(a-.5)*.28;
     transformed.z+=bordi*.096*onda;
     transformed.y+=bordi*.035*onda*onda;`,
      );
  };
  const cotto = new T.MeshStandardMaterial({
    name: 'Coprigiunti',
    vertexColors: true,
    roughness: 0.84,
    side: T.DoubleSide,
  });
  const appendi = kit.batch('Panni al sole', tessili, 57, tessuto);
  const vaso = kit.batch('Agrumi in vaso', limone, 32, undefined, 'pianta', false);
  const aria = kit.batch('Unità esterne', condizionatore, 41);
  const coppo = kit.batch('Coppi dei colmi', colmo, 34, cotto, 'finitura', false);
  let terrazzi = 0,
    creste = 0;
  const campioni = {};
  const angolo = (k, x, y, z, ux, uz) => {
    (campioni[k] ??= []).length < 5 &&
      Math.abs(x) < 250 &&
      Math.abs(z) < 250 &&
      campioni[k].push([x, y, z, ux, uz]);
  };
  const avoid = new Set();
  model.traverse((o) => {
    if (o.isInstancedMesh || o.material?.name !== 'Dettagli') return;
    const { position: p, color: c } = o.geometry.attributes;
    const ids = o.geometry.index.array;
    if (!c || !ids) return;
    for (let i = 0; i + 5 < ids.length; i += 3) {
      const a = ids[i],
        b = ids[i + 1],
        e = ids[i + 5];
      if (ids[i + 3] !== a || ids[i + 2] !== ids[i + 4]) continue;
      const dy = p.getY(e) - p.getY(a);
      if (Math.abs(dy - 0.179) < 0.0014) {
        const x = p.getX(a),
          z = p.getZ(a),
          y = p.getY(a);
        const sx = p.getX(e) - x,
          sz = p.getZ(e) - z;
        if (Math.abs(Math.hypot(sx, sz) - 0.094) > 0.0014) continue;
        const dx = p.getX(b) - x,
          dz = p.getZ(b) - z,
          w = Math.hypot(dx, dz);
        if (w < 0.68 || Math.abs((sx * dx + sz * dz) / w) > 0.002) continue;
        const n = Math.ceil(w / 0.363),
          lift = p.getY(b) - y;
        for (let j = 0; j < n; j++) {
          const f = j / n;
          coppo(
            x + sx * 1.6702 + f * dx,
            y + 0.075 + f * lift,
            z + sz * 1.6702 + f * dz,
            dx / w,
            dz / w,
            w / n,
            1,
            1,
            lift / n,
          );
        }
        creste++;
        continue;
      }
      // Superficie superiore della soletta in pietra del generatore.
      if (
        i < 18 ||
        Math.abs(dy) > 0.001 ||
        ids[i - 13] !== a ||
        ids[i - 16] !== b ||
        Math.abs(p.getY(ids[i - 18]) + 0.07 - p.getY(a)) > 0.0015 ||
        Math.round(c.getX(a) * 255) !== 171 ||
        Math.round(c.getY(a) * 255) !== 141 ||
        Math.round(c.getZ(a) * 255) !== 100
      )
        continue;
      const x = p.getX(a),
        z = p.getZ(a),
        y = p.getY(a);
      const dx = p.getX(b) - x,
        dz = p.getZ(b) - z,
        L = Math.hypot(dx, dz);
      if (L < 1.75) continue;
      const ux = dx / L,
        uz = dz / L;
      const D = (p.getX(e) - x) * uz - (p.getZ(e) - z) * ux;
      if (D < 0.74 || D > 2.52 || y < alt(x + dx * 0.5, z + dz * 0.5) + 1.92) continue;
      const key = [x, y, z].map((v) => Math.round(v * 60)).join('.');
      if (avoid.has(key)) continue;
      avoid.add(key);
      terrazzi++;
      const seed = Math.abs(Math.floor(x * 79 + z * 133 + y * 17)) % 100;
      if (punti && !(L > 3.86 && D > 0.8 && seed < 22)) {
        const lungo = L * 0.58;
        punti.push({
          x: x + ux * lungo + uz * D * 0.46,
          y,
          z: z + uz * lungo - ux * D * 0.46,
          n: -uz,
          m: ux,
        });
      }
      // Centro libero tra le due fioriere di bordo. Gli apparecchi
      // rimangono addossati alla parete, dietro la linea delle fioriere.
      if (L > 3.86 && D > 0.8 && seed < 22) {
        const xx = x + ux * L * 0.5 + uz * 0.28,
          zz = z + uz * L * 0.5 - ux * 0.28;
        appendi(xx, y + 0.013, zz, ux, uz);
        angolo('steso', xx, y, zz, ux, uz);
      } else if (seed < 44 && D > 1.09 && L > 2.9) {
        const xx = x + ux * 0.719 + uz * (D - 0.247),
          zz = z + uz * 0.719 - ux * (D - 0.247);
        aria(xx, y + 0.012, zz, ux, uz);
        angolo('tele', xx, y, zz, ux, uz);
      } else if (seed > 51 && L > 2.63) {
        const xx = x + ux * 1.093 + uz * 0.441,
          zz = z + uz * 1.093 - ux * 0.441;
        vaso(xx, y + 0.017, zz, ux, uz, 0.74 + (seed % 42) * 0.011);
        angolo('vaso', xx, y, zz, ux, uz);
      }
    }
  });
  return { terrazzi, creste, campioni };
}
