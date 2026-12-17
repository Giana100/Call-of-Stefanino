import * as T from 'three';
// Un unico foglio per entrambe le edizioni del giornale, due bottiglie
// e le targhette del pane. Solo i dorsi necessari entrano nella geometria.
let foglio;
function carta() {
  if (foglio) return foglio;
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const a = c.getContext('2d');
  a.textAlign = 'center';
  const r = (x, y, w, h, c) => {
    a.fillStyle = c;
    a.fillRect(x, y, w, h);
  };
  const txt = (s, x, y, w, f, c) => {
    a.font = f;
    a.fillStyle = c;
    a.fillText(s, x, y, w);
  };
  for (let i = 0; i < 2; i++) {
    const fondo = i ? '#822933' : '#f7e3bc',
      inchiostro = i ? '#f8dfad' : '#66342b';
    a.save();
    a.translate(i * 512, 0);
    r(0, 0, 512, 512, fondo);
    for (const y of [29, 44, 467, 483]) r(0, y, 512, 5, inchiostro);
    txt('P O G G I O    D I    L U C O', 256, 107, 375, '700 32px barlow', inchiostro);
    txt(i ? 'ROSSO' : 'BIANCO', 256, 208, 461, 'bold 88px Georgia', inchiostro);
    for (let j = 0; j < 48; j++) {
      const h = 63 + 20 * sin(j * 0.165) + 31 * sin(0.071 * j);
      r(62 + j * 8, 372 - h, 7, h, inchiostro);
    }
    for (let j = 0; j < 3; j++) {
      a.beginPath();
      a.ellipse(258 + 22 * j, 257 - j * 12, 10, 44, 0, 0, Math.PI * 2);
      a.fill();
      r(254 + 22 * j, 260 - j * 12, 8, 47, inchiostro);
    }
    txt('M U G E L L O    ·    1 9 7 4', 256, 432, 401, '700 32px barlow', inchiostro);
    a.translate(0, 512);
    const terra = i ? '#b64124' : '#325468';
    r(0, 0, 512, 424, '#efe5cd');
    txt(i ? 'LA DOMENICA' : 'IL BORGO', 256, 72, 461, 'bold 72px Georgia', terra);
    r(20, 82, 472, 7, terra);
    txt(
      i ? 'L’Ape in cima al campanile' : 'Il pane va a ruba',
      256,
      133,
      469,
      'bold 44px Georgia',
      '#221f19',
    );
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 21; k++) {
        r(24 + 94 * j, 157 + 11 * k, 82 - (((k + 5 * j) * 31) % 25), 4, '#887c65');
      }
    r(21, 154, 272, 176, terra);
    r(21, 296, 272, 34, '#75452b');
    for (let j = 0; j < 11; j++) {
      const h = 33 + ((j * 37) % 65);
      r(31 + j * 23, 308 - h, 21, h, '#e2bc86');
      r(28 + j * 23, 304 - h, 26, 8, '#774026');
    }
    r(49, 192, 21, 102, '#e8cea4');
    r(47, 183, 25, 11, '#913326');
    r(0, 424, 512, 88, '#1e3b31');
    txt(
      i ? 'P A N E    C O M U N E' : 'F O R N O    V A L E R I',
      256,
      486,
      454,
      '800 49px barlow',
      '#ffe7b1',
    );
    a.restore();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  foglio = new T.MeshStandardMaterial({ map, roughness: 0.711 });
  foglio.name = 'Carta stampata · Mugello';
  return foglio;
}
const { sin, cos } = Math;
export function stampa(parent, index) {
  if (typeof document === 'undefined') return;
  const p = [],
    uv = [],
    ix = [];
  function striscia(n, slot, y0, y1, pt) {
    const start = p.length / 3;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        p.push(...pt(u, j));
        uv.push(0.5 * (slot + 0.006 + 0.988 * u), 1 - (j ? y0 + 3 : y1 - 3) / 1024);
        if (!j && i < n) {
          const k = start + i;
          ix.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1);
        }
      }
  }
  if (index === 0) {
    for (const s of [-1, 1])
      striscia(1, s === -1 ? 0 : 1, 936, 1024, (u, j) => [
        s * 0.624 + 0.258 * (u - 0.5),
        0.957 + j * 0.047,
        0.624,
      ]);
  } else if (index === 1) {
    for (let j = 0; j < 6; j++) {
      const x = j < 3 ? -0.825 + j * 0.133 : 0.438 + (j - 3) * 0.13;
      striscia(14, j % 3 ? 0 : 1, 0, 512, (u, k) => {
        const a = (2 * u - 1) * 1.29 + 0.16 * sin(j);
        return [x + 0.0551 * sin(a), 1.021 + k * 0.126, 0.448 + 0.0551 * cos(a)];
      });
    }
  } else {
    for (const s of [-1, 1])
      striscia(1, s === 1 ? 0 : 1, 512, 936, (u, j) => {
        const x = 0.375 * (u - 0.5),
          z = 0.386 * (0.5 - j),
          a = sin(5) * 0.073;
        return [s * 0.6 + cos(a) * x + sin(a) * z, 1.1246, 0.411 + cos(a) * z - sin(a) * x];
      });
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  const cartaStampata = new T.Mesh(g, carta());
  cartaStampata.receiveShadow = true;
  parent.add(cartaStampata);
  return cartaStampata;
}
