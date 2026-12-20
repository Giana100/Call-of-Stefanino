import { Ray } from 'three';
import { stream } from '../sistemi/bilanciamento.js';
import { piazze, spazio, mescola, tetti, CAMPO, COMUNE, dist } from '../boscaioli/Posti.js';
import { CORRIERA } from './Tempo.js';
const { sin, cos, PI, atan2, abs, max } = Math;
export const TIPI = [
  // Involucro, nome, ingombro, altezza, grado minimo, azione
  ['mistero', 'Cassa misteriosa', 0.79, 0.64, 0.66, 0, 'Apri'],
  ['frigo', 'Frigorifero', 0.78, 0.75, 1.75, 1, 'Apri'],
  ['forziere', 'Forziere', 0.88, 0.54, 0.57, 2, 'Apri'],
  ['baule', 'Baule', 0.95, 0.62, 0.61, 1, 'Apri'],
  ['bibite', 'Distributore', 0.9, 0.74, 1.81, 2, 'Acquista · 18 S'],
  ['caveau', 'Cassaforte', 0.8, 0.66, 0.96, 2, 'Forza'],
  ['zaino', 'Zaino abbandonato', 0.47, 0.33, 0.58, 0, 'Raccogli'],
  ['pacco', 'Pacco alimentare', 0.53, 0.42, 0.36, 0, 'Raccogli'],
  ['altare', 'Altare di Badia', 0.75, 0.65, 1.48, 3, 'Invoca · attira gli infetti'],
  ['maledetto', 'Cofanetto maledetto', 0.62, 0.49, 0.59, 3, 'Apri · maledizione 18 s'],
  ['corrente', 'Quadro elettrico', 0.56, 0.47, 1.17, 0, 'Riattiva'],
  ['fungo', 'Porcino leggendario', 0.5, 0.43, 0.58, 4, 'Raccogli'],
].map(([id, nome, w, d, h, grado, azione], i) => ({ id, nome, w, d, h, grado, azione, i }));
export const FORME = Object.fromEntries(TIPI.map((o) => [o.id, o]));
export const crocevia = (q, s) => q.layer === s.layer && abs(q.y - (s.feet ?? s.y)) < 2.1;
export const SEGNI = ['#dae2c6', '#94efa3', '#90bbff', '#da94ff', '#ffcc64', '#ff7862'];

import { luoghi, punto } from '../paese/Atlante.js';
const percorsi = luoghi.flatMap((q) => q.posti.map((_, i) => punto(q, i, () => 0)));
export const PULLMAN = { x: 47.9, z: -106.83, yaw: Math.PI - 0.728 };
function sgombro(w, x, z) {
  if (
    (x - PULLMAN.x) ** 2 + (z - PULLMAN.z) ** 2 < 4.55 ** 2 ||
    Math.hypot(x - CORRIERA.x, z - CORRIERA.z) < 2.1
  )
    return false;
  // Davanti e dietro ai vetri scavalcabili deve restare spazio anche
  // per la rincorsa e l'atterraggio di chi insegue il giocatore.
  if (w.props.sheds.some((b) => (x - b.x) ** 2 + (z - b.z) ** 2 < 4.85 ** 2)) return false;
  // Lo spazio davanti alla cassa o all’anta del frigo serve anche per
  // mirare allo sportello. Un contenitore più vicino intercetterebbe F.
  for (const punti of [w.stores.stores, w.provviste.frigo]) {
    for (const q of punti) {
      const dx = x - q.x,
        dz = z - q.z;
      const fronte = dx * q.n + dz * q.m;
      if (fronte > -0.4 && fronte < q.reach + 0.78 && abs(dx * q.m - dz * q.n) < q.hw + 1.18) return false;
    }
  }
  for (const q of percorsi) {
    const dx = x - q.x,
      dz = z - q.z;
    const l = max(0, Math.min(q.lunghezza, dx * q.n + dz * q.m));
    if ((dx - l * q.n) ** 2 + (dz - l * q.m) ** 2 < 1.51 ** 2) return false;
  }
  for (const q of w.notte.locali)
    for (const u of q.porte) {
      const dx = x - u.x,
        dz = z - u.z;
      if (abs(dx * q.m - dz * q.n) > 1.32) continue;
      const a = dx * q.n + dz * q.m;
      if (a >= -q.depth - 2.1 && a <= 2.25) return false;
    }
  return true;
}
function crea(w, a, tipo, lista, rnd, ricerca = 3, centro = null) {
  const tipoD = FORME[tipo];
  const b = tipoD.w * 0.48 + 0.13,
    alto = tipoD.h > 1;
  if (alto && a.layer !== 0) return;
  const p = spazio(w, a, lista, ricerca, b);
  if (!p) return;
  const { x, y, z, layer } = p;
  // Lato apribile con spazio per avvicinarsi a piedi. Mai sul bordo
  // di una scala, nel varco di un portone o sopra una cassa della Dispensa.
  if (
    w.ladders.list.some(
      (q) => dist(q, p) < 1.31 || (q.lo && dist(q.lo, p) < 1.21) || (q.hi && dist(q.hi, p) < 1.21),
    ) ||
    w.loot.all.some((q) => !q.taken && q.layer === layer && abs(x - q.x) < 1.32 && abs(z - q.z) < 1.32)
  )
    return;
  if (!layer && (!sgombro(w, x, z) || dist(p, CAMPO) < 2.7)) return;
  if (w.bosco.punti.some((q) => q.layer === layer && dist(q, p) < 1.6)) return;
  const base = centro ? atan2(centro.x - x, centro.z - z) : rnd() * PI * 2;
  for (let i = 0; i < 8; i++) {
    const yaw = base + i * 0.785398;
    const aria = alto ? 1.64 : 1.23;
    let libero = true;
    for (let k = 1; k <= 2; k++) {
      const q = spazio(
        w,
        { x: x + sin(yaw) * aria * k * 0.5, y, z: z + cos(yaw) * aria * k * 0.5, layer },
        [],
        0,
        0.22,
      );
      if (!q || abs(q.y - y) > 0.31) {
        libero = false;
        break;
      }
    }
    if (libero) {
      const r = new Ray();
      r.origin.set(x + sin(yaw) * aria, y + 1.65, z + cos(yaw) * aria);
      r.direction.set(-sin(yaw) * aria, tipoD.h * 0.64 - 1.65, -cos(yaw) * aria);
      const lunghezza = r.direction.length() - 0.17;
      r.direction.normalize();
      if (w.notte.raggio(r, lunghezza)) continue;
      if (layer === -1 && !w.under.line(r.origin, p)) continue;
      return { x, y, z, layer, yaw, tipo, raggio: 3.3 };
    }
  }
}
export function nascondigli(w, seed) {
  const rnd = stream(seed ^ 9738207),
    lista = [];
  const add = (q, t, r = 2, centro) => {
    const f = crea(w, q, t, lista, rnd, r, centro);
    if (f) lista.push(f);
    return f;
  };
  const sparsi = mescola(
    TIPI.slice(0, 10).map((b) => b.id),
    rnd,
  );
  let pos = 0;
  const estrai = () => sparsi[pos++ % 10];
  function vicino(p, t, conta = 3, a = 3, b = 8) {
    for (let i = 0; i < conta; i++) {
      const yaw = rnd() * PI * 2,
        r = a + (b - a) * rnd();
      const ok = add({ ...p, x: p.x + sin(yaw) * r, z: p.z + cos(yaw) * r }, t, 1.42, p);
      if (ok) return ok;
    }
  }
  // Almeno un primo ritrovamento a portata di vista del Valeri.
  const giro = rnd();
  add(
    { x: 64.37 + 0.61 * giro, z: -138.16 - 1.2 * giro, layer: 0 },
    giro < 0.52 ? 'zaino' : 'mistero',
    1.71,
    CAMPO,
  ) || vicino(CAMPO, 'mistero', 10, 3.3, 6.2);
  for (const p of piazze) {
    vicino(p, estrai(), 4, 3, 10);
    vicino(p, estrai(), 3, 7, 15);
  }
  for (const b of w.props.places || []) if (Number.isFinite(b.x)) vicino(b, estrai(), 2, 2.6, 9.1);
  for (const b of mescola(tetti(w).slice(0, 44), rnd).slice(0, 22)) {
    const p = b.hi;
    add({ ...p, x: p.x - 2.83 * b.n, z: p.z - 2.83 * b.m }, rnd() < 0.42 ? 'forziere' : 'baule', 2.63, p);
  }
  for (const porta of w.under.portals) {
    vicino(porta.ladder.lo, rnd() < 0.55 ? 'caveau' : 'altare', 4, 2.3, 6.5) ||
      vicino(porta.ladder.lo, 'caveau', 6, 2, 6);
    vicino(porta.ladder.lo, 'maledetto', 6, 5, 11);
  }
  const locali = mescola(
    w.notte.locali.filter((b) => b.name === 'fondo' && dist(b, CAMPO) < 371),
    rnd,
  );
  for (const b of locali.slice(0, 18)) {
    const q = vicino(b, rnd() < 0.75 ? 'frigo' : 'caveau', 3, 1.2, 3);
    if (q) q.casa = true;
  }
  // Anche le contrade agricole e i sentieri esterni hanno punti d'interesse.
  for (let i = 0; i < 125 && lista.length < 142; i++) {
    const centro = i % 2 ? CAMPO : COMUNE;
    const yaw = rnd() * PI * 2,
      r = 45 + 490 * rnd() ** 1.37;
    add({ x: centro.x + r * sin(yaw), z: centro.z + r * cos(yaw), layer: 0 }, estrai(), 1.7);
  }
  const uscita = spazio(w, CORRIERA, [], 5, 0.46) || spazio(w, CORRIERA, [], 5, 0.33);
  return { lista, uscita };
}
export function colloca(w, p, tipo, lista, rnd, centro) {
  return crea(w, p, tipo, lista, rnd, 2.82, centro);
}
