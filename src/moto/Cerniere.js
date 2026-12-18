// Appoggi nel riferimento locale dello stampo in mm, misurati sulle superfici
// con scripts/officina/snodi.py. La rotazione avviene sul contatto, anche
// quando il centro della mesh è molto distante (mestolo, gancio, manopola).
import { Vector3, MathUtils, Mesh, MeshStandardMaterial, CylinderGeometry } from 'three';
const punto = new Vector3(),
  asse = new Vector3();
function vincola(mesh, x, y, z) {
  const base = mesh.userData.home;
  punto.set(x, y, z).sub(base);
  asse.copy(punto).multiply(mesh.scale).applyQuaternion(mesh.quaternion);
  mesh.position.copy(base).add(punto).sub(asse);
}
function corsa(m, x, y = x, z = x) {
  const p = m.position,
    h = m.userData.home;
  p.set(h.x + (p.x - h.x) * x, h.y + (p.y - h.y) * y, h.z + (p.z - h.z) * z);
}
const { smoothstep: su } = MathUtils;
const campana = (x, a, b, c, d) => su(x, a, b) - su(x, c, d);
export function cerniere(kit, key, tempo, ricarica = 0, ispezione = 0, raro = false, locale = true) {
  const { base, cell: c, slide: b, pack: p, pieces } = kit;
  const u = ricarica > 0 ? ricarica : 0,
    i = ispezione > 0 ? 1 - ispezione : 0;
  const uso = tempo >= 0 && tempo < 1.52;
  switch (key) {
    case 'doppi':
      // L'impugnatura destra e il suo cannolo sono una sola coppia rigida.
      base.position
        .subVectors(base.userData.home, c.userData.home)
        .applyQuaternion(c.quaternion)
        .add(c.position);
      base.quaternion.copy(c.quaternion);
      break;
    case 'fune': {
      // I due cavi sono separati perché uno dei ganci può essere già partito.
      const cime = (kit.cime ??= {});
      for (const s of [-1, 1]) {
        const g = s < 0 ? c : b;
        if (!g.isMesh) continue;
        const l = -(g.position.z - g.userData.home.z);
        if (!cime[s]) {
          const corda = new Mesh(
            new CylinderGeometry(3.95, 3.95, 1, 8),
            new MeshStandardMaterial({ color: 0xb28b50, roughness: 0.84 }),
          );
          corda.rotation.x = Math.PI / 2;
          corda.name = 'Cavo di canapa ' + (s > 0 ? 'destro' : 'sinistro');
          kit.root.add(corda);
          cime[s] = corda;
        }
        const corda = cime[s];
        corda.visible = g.visible && l > 11;
        if (corda.visible) {
          corda.scale.y = l + 3.1;
          corda.position.set(33 * s, -56, -364 - l * 0.5);
        }
      }
      break;
    }
    case 'dado':
      corsa(c, 0.18, 1, 1);
      if (p.visible) {
        // Il pennone esce dal foro centrale del puntale.
        p.position.z = -227 - 75.5 * p.scale.z;
      }
      break;
    case 'meganavi':
      // Tastierino estraibile nelle guide sul retro del terminale.
      p.position.z -= 19;
      p.position.y += 9;
      if (p.visible) p.position.z += 4 * Math.sin(u * Math.PI);
      break;
    case 'mimetico':
      // I piedi del camaleonte escono dalla sella solo al salto.
      if (!uso) corsa(c, 0, 0.025, 0);
      break;
    case 'nonci':
      corsa(c, 0.86, 1, 0.84);
      break;
    case 'popcorn':
      corsa(c, 1, 0.43, 1);
      break;
    case 'lasagna':
      // Sfoglia e ripieno si aprono a libro dallo stesso lato.
      c.rotation.x -= 0.0035 * (c.position.y - c.userData.home.y);
      b.rotation.x -= 0.003 * (b.position.y - b.userData.home.y);
      vincola(c, 73, 0, -88);
      vincola(b, 2, 26, 38);
      break;
    case 'foto': {
      const estrai = Math.max(campana(i, 0.17, 0.315, 0.694, 0.839), campana(u, 0.18, 0.34, 0.71, 0.866));
      if (uso && !estrai) {
        // Prima la fotografia esce lungo il piano dei rulli, poi viene presa.
        c.position.copy(c.userData.home);
        c.position.z -= 48 * (1 - su(tempo, 0, 0.43));
        c.rotation.set(0, 0, 0);
      } else {
        c.position.copy(c.userData.home);
        const scosta = campana(i, 0.11, 0.247, 0.797, 0.936) + campana(u, 0.1, 0.27, 0.81, 0.95);
        c.position.z += 58 * scosta + 56 * estrai;
        c.position.y += 166 * estrai;
        c.position.x -= (153 + (raro ? 36 : 0)) * estrai;
        c.rotation.set(1.03 * estrai, raro ? 0.37 * Math.sin(i * 20) * estrai : 0, 0.32 * estrai);
      }
      vincola(b, 0, -5, -51);
      break;
    }
    case 'reggiano':
      vincola(c, 0, 60, -115);
      break;
    case 'olio':
      vincola(c, 0, -60, -139);
      break;
    case 'usucapione':
      vincola(c, 0, -124, -42);
      break;
    case 'occhio':
      vincola(b, 1, -4, 44);
      break;
    case 'divano':
      if (!uso) vincola(c, 59, -66, -154);
      break;
    case 'guidato':
      if (!uso) vincola(c, -34, -10, -220);
      break;
    case 'panettone':
      c.position.y = c.userData.home.y + (c.scale.y - 1) * 92;
      break;
    case 'cinghiale':
      if (!uso) vincola(c, -19, -46, -210);
      break;
    case 'pinguino':
      if (!uso) vincola(c, 0, -55, -153);
      break;
    case 'cacciucco':
      corsa(c, 1, 0.075, 1);
      break;
    case 'zuppa':
      b.rotation.y -= Math.max(0, b.userData.home.x - b.position.x) * 0.004;
      vincola(b, 46, 21, -102);
      break;
    case 'salame':
      vincola(b, -1, 33, -316);
      break;
    case 'forno':
      vincola(b, 0, -52, 60);
      break;
    case 'lampredotto': {
      // La calotta è parte dello stesso panino in volo e in mano.
      const v = c.scale.x,
        apertura = campana(i, 0.136, 0.319, 0.633, 0.879);
      b.rotation.z = -0.49 * apertura;
      b.position.set(0, 30 * apertura * v, 0).add(c.position);
      asse.subVectors(b.userData.home, c.userData.home).multiplyScalar(v).applyQuaternion(c.quaternion);
      b.position.add(asse);
      b.scale.multiplyScalar(v);
      b.visible = c.visible;
      break;
    }
    case 'cinta':
      vincola(b, 5, 29, -306);
      break;
    case 'chianti':
      if (!uso) vincola(b, -1, 88, -173);
      break;
    case 'balestra':
      corsa(c, 0.1, 0.07, 0.35);
      break;
    case 'brodo':
      // La corona segue l'anello di ottone. Oscilla con il panino.
      b.rotation.z += 0.003 * (b.position.y - b.userData.home.y);
      vincola(b, -12, 29, -78);
      b.position.y -= (1 - c.scale.y) * 14;
      break;
    case 'teseo':
      if (!p.visible) {
        // Lo sportello rettangolare di Teseo resta nella guida. Ruotarlo
        // di un giro completo scollava la testa a metà della manovra.
        if (u) c.rotation.z = 0.126 * Math.sin(c.rotation.z);
        corsa(c, 0.016, 0.013, 0.018);
        corsa(b, 0.08, 0.07, 0.09);
        corsa(pieces[4], 0.05, 0.1, 0.1);
        corsa(pieces[5], 0.07, 0.04, 0.08);
      }
      break;
    case 'sondaggio':
    case 'yogurt': {
      const penna = key === 'sondaggio';
      const prendi = Math.max(
        campana(u, 0.103, 0.21, 0.825, 0.925),
        penna || raro ? campana(i, 0.13, 0.265, 0.748, 0.91) : 0,
      );
      p.visible = locale && prendi > 0.001;
      if (p.isMesh) {
        p.position.x -= penna ? 132 : 81;
        p.position.y -= (1 - prendi) * 534;
        p.position.z += penna ? 79 : 45;
        if (penna) p.rotation.z -= 0.34;
      }
      if (penna) vincola(b, 37, -68, 16);
      break;
    }
  }
}
