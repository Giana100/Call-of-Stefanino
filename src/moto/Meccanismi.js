import { aggiornaDosatore } from './Dosatore.js';
import { arti } from './Arti.js';
import { BufferAttribute, MathUtils, Vector3, Matrix4, Quaternion } from 'three';
import { configura } from '../brigata/Aspetto.js';
import { smooth, saturate, windowed } from './Archivio.js';
import { M } from '../dispensa/Impasto.js';
const { PI, sin, cos, exp, min, max } = Math,
  TAU = 2 * PI;
const pulse = (u, a, b) => sin(PI * saturate((u - a) / (b - a)));
const tamponi = [
  [0, 0],
  [0x94421f, M.legno],
  [0xcc8939, M.ottone],
  [0x2e6161, M.smalto],
];
const moduli = [2, 4, 1, 5, 0];
function rivesti(mesh, k) {
  if (!mesh.isMesh || (mesh.userData.pelle || 0) === k) return;
  const attributi = mesh.geometry;
  const prima = (mesh.userData.originale ??= attributi.getAttribute('ricetta'));
  if (!k) attributi.setAttribute('ricetta', prima);
  else {
    const b = (mesh.userData.rivestimento ??= new BufferAttribute(prima.array.slice(), 4, true)),
      a = b.array;
    a.set(prima.array);
    const [c, m] = tamponi[k];
    for (let i = 0; i < a.length; i += 4) {
      if (![M.inox, M.ottone, M.legno, M.smalto].includes(a[i + 3])) continue;
      const t = 0.52 + (a[i] + a[i + 1] + a[i + 2]) / 890;
      a[i] = min(255, (c >> 16) * t);
      a[i + 1] = min(255, ((c >> 8) & 255) * t);
      a[i + 2] = min(255, (c & 255) * t);
      a[i + 3] = m;
    }
    b.needsUpdate = true;
    attributi.setAttribute('ricetta', b);
  }
  mesh.userData.pelle = k;
}
// Il punto di contatto di ciascun ricambio rimane solidale al corpo.
function cantiere(kit, d, reload) {
  const barca = d.barca === 9;
  for (const [i, n] of moduli.entries()) {
    const mesh = kit.pieces[n];
    mesh.visible = !barca;
    if (barca) continue;
    const k = d.pezzi?.[i] || 0;
    rivesti(mesh, k);
    const f = k === 0 ? 1 : k === 1 ? 1.14 : k === 2 ? 0.88 : 1.23;
    const long = i < 2;
    if (i !== 4) {
      if (long) {
        mesh.scale.set(1 + (1 - f) * 0.5, 1 + (1 - f) * 0.5, f);
        mesh.position.z += (mesh.userData.home.z - (i === 0 ? -265 : 12)) * (f - 1);
      } else {
        mesh.scale.set(1 + (1 - f) * 0.4, f, 1 + (f - 1) * 0.66);
        mesh.position.y += (mesh.userData.home.y - (i === 2 ? -89 : -24)) * (f - 1);
      }
    }
    const grado = windowed(reload, 0.17, 0.39, 0.63, 0.92);
    if (grado) {
      const a = windowed(reload, 0.23, 0.46, 0.52, 0.81);
      mesh.position.x -= grado * (i === 2 ? 82 : 14);
      mesh.position.y += grado * [44, 7, -71, 36, 0][i];
      mesh.position.z += grado * [-43, 34, 0, -11, 0][i];
      if (n === 1) mesh.rotation.z += TAU * smooth((reload - 0.27) / 0.48);
      else if (n === 2) mesh.rotation.z += a * PI;
    }
  }
  kit.pack.visible = barca;
  kit.end = barca ? -431 : -265 - 157 * kit.slide.scale.z;
}
// Ogni faccia dell'icosaedro è descritta dalle prime 60 posizioni del gruppo.
// Costruiamo la base di lettura dalla geometria invece di indovinare gli angoli.
const basi = new Map();
export function assettoDado(geometria, n) {
  if (basi.has(n)) return basi.get(n);
  const pos = geometria.getAttribute('position'),
    uv = geometria.getAttribute('uv');
  for (let i = 0; i < 60; i += 3) {
    const numero = 1 + Math.floor(uv.getX(i) * 15 - 10) + Math.floor((1 - uv.getY(i + 2)) * 5) * 5;
    if (n !== numero) continue;
    const a = new Vector3().fromBufferAttribute(pos, i),
      b = new Vector3().fromBufferAttribute(pos, i + 1),
      c = new Vector3().fromBufferAttribute(pos, i + 2);
    const x = b.sub(a).normalize(),
      z = new Vector3().crossVectors(x, c.sub(a)).normalize(),
      y = new Vector3().crossVectors(z, x);
    const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z)).invert();
    basi.set(n, q);
    return q;
  }
  return new Quaternion();
}
const posaDado = new Quaternion().setFromAxisAngle(new Vector3(0.44, 0.84, 0.04).normalize(), -1.05);
export function meccanica(kit, item, d, dt, m, reload, alt, inspect = 0, rare = false) {
  const { cell, slide, pack } = kit;
  const raise = sin(PI * reload),
    check = windowed(inspect, 0.12, 0.31, 0.72, 0.95);
  const mano = (kit.mano ??= { spin: 0, rpm: 0, angolo: 0, slitta: 0, secondo: 8, serie: 0, tempo: 0 });
  mano.tempo += dt;
  if (d.gesto?.[1] !== mano.serie && d.gesto?.[0] === kit.id) {
    mano.serie = d.gesto[1];
    mano.secondo = 0;
  }
  mano.secondo += dt;
  const q = mano.secondo;
  const attivo = pulse(m, 0, 0.39),
    speciale = rare ? windowed(inspect, 0.26, 0.41, 0.603, 0.792) : 0;
  switch (item) {
    case 'meganavi': {
      mano.rpm = MathUtils.damp(
        mano.rpm,
        m < 0.448 ? 19 : check * (rare ? 22 : 4.7),
        m < 0.44 ? 24 : 4,
        dt,
      );
      mano.spin = (mano.spin + mano.rpm * dt) % TAU;
      slide.rotation.z = mano.spin;
      slide.position.z += attivo * 16;
      pack.visible = (reload > 0.04 && reload < 0.946) || !!(rare && check);
      pack.rotation.x = 0.29 - 0.24 * raise;
      pack.position.y += 11 * raise;
      cell.position.y -= attivo * 4;
      break;
    }
    case 'teseo':
      cantiere(kit, d, reload);
      if (d.barca === 9) {
        pack.rotation.z += 0.055 * sin(mano.tempo * 3.22) + check * 0.16 * sin(18 * inspect);
        pack.rotation.x += attivo * 0.26 + raise * 0.24;
        pack.position.z += attivo * 58;
      } else {
        slide.position.z += 17 * pulse(m, 0, 0.17);
        if (speciale) {
          kit.pieces[5].position.y += 48 * speciale;
          slide.position.z -= 33 * speciale;
          kit.pieces[4].position.z += 29 * speciale;
          cell.position.y -= 45 * speciale;
        }
      }
      break;
    case 'divano': {
      mano.angolo = MathUtils.damp(mano.angolo, alt ? 1 : 0, 22, dt);
      const piega = pulse(m, 0, 0.47);
      cell.scale.y -= 0.28 * raise;
      cell.scale.z -= 0.15 * raise;
      cell.visible = m > 0.57 || m < 0.15;
      cell.position.z -= 254 * smooth(m / 0.16) * (1 - smooth((m - 0.45) / 0.21));
      slide.position.z -= 152 * piega;
      break;
    }
    case 'mimetico':
      slide.scale.z += 5.9 * pulse(m, 0, 0.17);
      slide.position.z -= 43 * pulse(m, 0, 0.17);
      cell.position.y += check * 11 + raise * 26 + 1.04 * sin(mano.tempo * 4.5);
      cell.rotation.y +=
        (rare ? TAU * smooth((inspect - 0.2) / 0.52) : 0.68 * check * sin(inspect * 15)) +
        pulse(q, 0, 0.57) * 2.1;
      cell.position.z -= 234 * windowed(m, 0, 0.16, 0.32, 0.49);
      cell.scale.setScalar(1 - 0.99 * windowed(m, 0.086, 0.157, 0.319, 0.45));
      break;
    case 'nofly':
      cell.position.y -= 56 * pulse(q, 0, 0.32);
      cell.scale.x += 0.39 * pulse(q, 0.06, 0.24);
      slide.rotation.z +=
        0.42 * attivo + check * (rare ? TAU * smooth((inspect - 0.25) / 0.43) : 0.19 * sin(20 * inspect));
      cell.position.z += raise * 86;
      break;
    case 'comune':
      slide.rotation.z += TAU * smooth(m / 0.39) + raise * PI * 2 + check * 0.62 * sin(inspect * 10);
      cell.rotation.z += 0.33 * attivo;
      pack.visible = (!!d.ticket && (q < 2 || reload > 0 || inspect > 0)) || !!(check && rare);
      pack.position.y -= 82 * (1 - max(raise, check, pulse(q, 0, 2)));
      break;
    case 'cinghiale':
      cell.position.z -= 176 * smooth(m / 0.2) * (1 - smooth((m - 0.62) / 0.21));
      cell.position.y += 9 * pulse(m, 0.01, 0.221);
      cell.visible = m < 0.18 || m > 0.78;
      cell.rotation.y += 0.19 * check * sin(inspect * 29);
      slide.rotation.z += (check * 0.27 + attivo * 0.17) * sin(mano.tempo * 21);
      break;
    case 'foto':
      slide.position.y += attivo * 23;
      slide.rotation.x += attivo * 0.19;
      cell.position.z -= 82 * (1 - smooth(m / 0.69));
      cell.position.y += 37 * (1 - smooth(m / 0.69));
      cell.position.x -= 96 * pulse(q, 0, 0.71) + 42 * check;
      cell.rotation.z += 0.36 * pulse(q, 0, 0.71) + 0.26 * check;
      cell.rotation.x += 0.47 * check;
      if (speciale) {
        cell.position.x -= 65 * speciale;
        cell.position.y += 44 * speciale;
        cell.rotation.y -= 0.53 * speciale * sin(inspect * 24);
      }
      break;
    case 'yogurt':
      mano.angolo = MathUtils.damp(mano.angolo, d.yogurt || 0, 18, dt);
      slide.rotation.z -= (TAU * mano.angolo) / 3;
      cell.scale.x -= 0.056 * attivo;
      cell.scale.z -= 0.042 * attivo;
      pack.visible = (reload > 0.13 && reload < 0.9) || !!(rare && check);
      break;
    case 'dado': {
      const r = smooth(m / 0.28),
        numero = d.dado || 20;
      cell.quaternion.copy(posaDado).multiply(assettoDado(cell.geometry, numero));
      cell.rotateX(TAU * (1 - r) + TAU * smooth((inspect - 0.24) / 0.48));
      cell.rotateY(TAU * 2 * (1 - r) + TAU * smooth((inspect - 0.24) / 0.48));
      cell.position.x -= 56 * raise;
      slide.rotation.x += 0.82 * pulse(m, 0, 0.18) + 0.66 * raise;
      pack.visible = (numero >= 2 && numero <= 5 && m < 0.86) || !!(rare && check);
      pack.scale.z = max(0.01, windowed(m, 0.02, 0.14, 0.72, 0.86), rare ? check : 0);
      pack.position.z += 70 * (1 - pack.scale.z);
      break;
    }
    case 'usucapione':
      cell.position.y -= 98 * raise;
      cell.rotation.y += 0.49 * raise;
      slide.rotation.x -= TAU * min(1, (d.possesso || 0) / 20) + check * 1.37;
      slide.position.z += attivo * 12;
      break;
    case 'quattordici':
      cell.position.z -= 175 * windowed(m, 0, 0.161, 0.38, 0.51);
      cell.position.y += 44 * attivo + 76 * speciale;
      cell.rotation.y += speciale * 1.43;
      cell.rotation.z += m < 0.5 ? TAU * smooth(m / 0.38) : 0;
      cell.visible = m < 0.13 || m > 0.49;
      slide.rotation.z += (raise + check) * PI;
      slide.position.z += 37 * raise;
      break;
    case 'tornio':
      mano.rpm = MathUtils.damp(mano.rpm, d.giri * 0.105 || check * (rare ? 24 : 6) + attivo * 6, 12, dt);
      mano.spin = (mano.spin + mano.rpm * dt) % TAU;
      slide.rotation.z = mano.spin;
      cell.position.z -= 35 * min(1, mano.rpm / 25);
      slide.position.z -= 33 * pulse(m, 0, 0.32);
      break;
    case 'nonci':
      slide.rotation.x -= 0.19 * pulse(m, 0, 0.16);
      slide.position.y -= 21 * pulse(m, 0, 0.16);
      cell.position.z -= 145 * pulse(m, 0.088, 0.34);
      cell.position.x -= raise * 109;
      cell.rotation.y += raise * 0.29 - 0.62 * speciale;
      cell.position.z += 64 * speciale;
      slide.rotation.x -= 0.53 * speciale;
      break;
    case 'undici':
      cell.visible = !d.dente || q < 0.52;
      if (d.dente) {
        cell.position.z += 405 * pulse(q, 0, 1.14);
        cell.position.y += 162 * pulse(q, 0, 1.14);
        cell.rotation.y -= 0.91 * pulse(q, 0.14, 1.14);
        pack.visible = q > 0.43 && q < 1.08;
        pack.position.y += 92 - 508 * (q - 0.43) ** 2;
        pack.rotation.z += q * 16;
      }
      slide.rotation.x += 0.21 * check;
      kit.end = d.dente ? -345 : -564;
      break;
    case 'fune':
      cell.visible = !d.gancio || m < 0.18;
      if (d.gancio) cell.position.z -= 221 * smooth(m / 0.17);
      else slide.position.z -= 141 * pulse(m, 0, 0.21);
      if (reload) {
        slide.position.z += 74 * raise;
        cell.position.z += 97 * raise;
      }
      if (speciale) {
        slide.position.z -= 48 * speciale;
        cell.position.z -= 71 * speciale;
        slide.rotation.z += TAU * smooth((inspect - 0.26) / 0.487);
        cell.rotation.z -= TAU * smooth((inspect - 0.26) / 0.487);
      }
      break;
    case 'pinguino':
      cell.rotation.y +=
        check * (rare ? TAU * smooth((inspect - 0.2) / 0.5) : 0.57 * sin(inspect * 24)) +
        0.16 * sin(mano.tempo * 2.31);
      cell.position.y += 2 * sin(mano.tempo * 4.2) + 14 * attivo;
      cell.position.z -= 199 * windowed(m, 0, 0.18, 0.38, 0.64);
      cell.visible = m < 0.19 || m > 0.6;
      slide.position.z -= 69 * pulse(m, 0, 0.31);
      slide.scale.z += 0.33 * raise;
      break;
    case 'sondaggio':
      cell.position.y -= 111 * windowed(m, 0, 0.32, 0.53, 0.78);
      cell.visible = m < 0.32 || m > 0.61;
      slide.position.y += 13 * raise;
      slide.rotation.x += 0.36 * raise;
      pack.visible = !!(check || reload);
      pack.rotation.z += 0.7 + 0.14 * sin(32 * inspect);
      pack.position.x -= 48 * check + 54 * speciale;
      pack.rotation.x += 0.81 * speciale;
      slide.rotation.x -= 0.77 * speciale;
      cell.position.y -= 42 * speciale;
      break;
    case 'proloco':
      mano.spin = (mano.spin + dt * (m < 0.19 ? 21 : 2 * check)) % TAU;
      slide.rotation.z = mano.spin;
      cell.position.y -= 8 * attivo;
      pack.visible = !!d.santino || !!(rare && check);
      if (d.santino) pack.position.x -= 153 * (1 - smooth(q / 0.47));
      break;
    case 'retro':
      slide.rotation.x -= TAU * ((d.finestra || 0) / 3 + smooth(m / 0.32) + smooth((inspect - 0.2) / 0.54));
      cell.rotation.x += PI * 2 * smooth((reload - 0.13) / 0.71);
      if (rare) {
        slide.rotation.x += TAU * 3 * smooth((inspect - 0.173) / 0.634);
        cell.rotation.x -= TAU * smooth((inspect - 0.279) / 0.437);
        cell.position.y -= 33 * speciale;
      }
      cell.position.y -= 57 * raise;
      break;
  }
  return mano;
}
export function risistema(kit) {
  for (const o of kit.pieces) {
    o.position.copy(o.userData.home);
    o.rotation.set(0, 0, 0);
    o.scale.setScalar(1);
    o.visible = o !== kit.pack;
  }
}
import { cerniere } from './Cerniere.js';
export function squadra(kit, tool, dt, s, fired) {
  sincronizza(kit, tool, dt, s, fired);
  cerniere(kit, tool.key, kit.dalColpo, s.reload, s.inspect, s.rare, false);
}
function sincronizza(kit, tool, dt, s, fired) {
  const item = tool.key;
  const v = s.aspetto || 0;
  if (kit.identita !== v) {
    kit.identita = v;
    kit.segni = configura(v);
  }
  risistema(kit);
  kit.dalColpo = fired ? 0 : min(9, (kit.dalColpo ?? 9) + dt);
  if (!tool.gruppo) {
    if (item === 'uvetta') aggiornaDosatore(kit, s.reload || 0, s.ammo);
    arti(
      kit,
      item,
      kit.dalColpo,
      max(0, s.reload || 0),
      s.inspect > 0 ? 1 - s.inspect : 0,
      !!s.rare,
      s.fire || 0,
    );
    if (tool.throwable)
      kit.cell.visible = kit.dalColpo < 0.097 || kit.dalColpo > (item === 'prosciutto' ? 1.24 : 0.416);
    return;
  }
  const mano = meccanica(
    kit,
    item,
    kit.segni,
    dt,
    kit.dalColpo,
    max(0, s.reload || 0),
    kit.segni.alt,
    s.inspect > 0 ? 1 - s.inspect : 0,
    !!s.rare,
  );
  if (item === 'divano') kit.root.rotation.z = (-mano.angolo * PI) / 2;
}

// Anche il banco mostra il funzionamento degli snodi. Gli stati sono
// dimostrativi e non modificano la partita o gli sblocchi dell'operatore.
export function dimostra(kit, tool, dt, u) {
  riproduci(kit, tool, dt, u);
  cerniere(kit, tool.key, 8, 0, 1 - u, true, false);
}
function riproduci(kit, tool, dt, u) {
  risistema(kit);
  const k = tool.key,
    i = sin(PI * u);
  if (tool.gruppo) {
    const d = {
      dado: 20,
      yogurt: u > 0.25 && u < 0.78 ? 2 : 0,
      barca: u > 0.36 && u < 0.74 ? 9 : 0,
      possesso: 20 * i,
      santino: u > 0.35 && u < 0.717,
      giri: 167 * i,
    };
    meccanica(kit, k, d, dt, 8, 0, false, u, true);
    if (k === 'divano') kit.cell.scale.y -= 0.33 * i;
    if (k === 'fune') kit.slide.position.z -= 42 * i;
    if (k === 'nonci') kit.cell.position.z -= 57 * i;
    if (k === 'teseo') kit.pack.rotation.z += 0.17 * sin(22 * u);
    if (k === 'cinghiale') kit.cell.rotation.x -= 0.24 * i;
    if (k === 'quattordici') kit.cell.rotation.y += 0.81 * i;
    return;
  }
  arti(kit, k, 8, 0, u, true);
  if (!i) return;
  const { cell: c, slide: b } = kit;
  switch (k) {
    case 'pane':
      c.scale.y -= 0.121 * i;
      break;
    case 'schiaccio':
      c.rotation.y += TAU * smooth(u);
      break;
    case 'pizza':
      c.rotation.y += 0.648 * i;
      b.position.y += 21 * i;
      break;
    case 'filone':
      c.position.z -= 46 * i;
      break;
    case 'mortadella':
      c.rotation.z += 2.45 * i;
      break;
    case 'gorgonzola':
      b.position.y += 37 * i;
      break;
    case 'pala':
      kit.base.rotation.z -= 0.19 * i;
      break;
    case 'uvetta':
      b.rotation.z += TAU * 2 * smooth(u);
      break;
    case 'ceci':
      b.scale.z += 0.47 * i;
      b.position.z += 25 * i;
      c.position.z += 47 * i;
      break;
    case 'cantucci':
      c.position.y += 32 * i;
      if (kit.pieces[4]) kit.pieces[4].position.y += 32 * i;
      break;
    case 'pecorino':
      c.rotation.x += TAU * smooth(u);
      break;
    case 'grissini':
      b.scale.z -= 0.25 * i;
      break;
    case 'prosciutto':
      c.rotation.y += TAU * smooth(u);
      break;
    case 'zuppa':
      b.position.y += 42 * i;
      b.rotation.z -= 0.63 * i;
      break;
    case 'salame':
      b.rotation.x += i * 0.77;
      break;
    case 'fagioli':
      b.rotation.z += TAU * smooth(u);
      break;
    case 'caffe':
      b.rotation.x -= 0.78 * i;
      break;
    case 'lambrusco':
      b.position.y += 38 * i;
      break;
    case 'parmigiano':
      c.rotation.z += 0.44 * i;
      break;
    case 'lampredotto':
      b.position.y += 42 * i;
      b.rotation.z -= 0.41 * i;
      break;
  }
}
