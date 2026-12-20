// Sensi dell'orda. Ray test nei volumi di simulazione, anche sul server
// dove il paesaggio completo non è caricato come scena grafica.
const { sin, cos, abs, hypot, min, max, floor } = Math;
const niente = Object.freeze([]);
export const caratteri = [
  'aggressivo',
  'esitante',
  'curioso',
  'dormiente',
  'instabile',
  'rabbioso',
  'opportunista',
  'osservatore',
  'finto morto',
  'imprevedibile',
];
export const stati = [
  'inattivo',
  'vaga',
  'sente',
  'indaga',
  'avvista',
  'insegue',
  'attacca',
  'perso',
  'cerca',
  'stordito',
];
export const posaRiposo = Object.freeze({
  inPiedi: 0,
  chino: 1,
  muro: 2,
  seduto: 3,
  ginocchio: 4,
  osserva: 5,
  disteso: 6,
});
const ritardi = [0.032, 0.464, 0.18, 0.312, 0.23, 0.16, 0.32, 1.06, 0.057, 0.27];
export function indole(a) {
  const k = a.boss ? 0 : a.kind === 'finto' ? 8 : floor(a.volition * 10) % 10;
  // Si riusano i parametri sorteggiati alla nascita. Nessuna modifica alla
  // sequenza casuale condivisa con tipo, pressione e ricompense.
  a.carattere = caratteri[k];
  a.riflessi = ritardi[k] * (0.67 + 0.3 * (1 + sin(a.seed)));
  a.udito = (0.91 + 0.23 * cos(a.seed * 2.39)) * (k === 2 ? 1.65 : k === 3 ? 0.71 : k === 6 ? 1.24 : 1);
  a.cono = cos(((57 + 18 * (1 + sin(a.seed * 0.71)) + (k === 7 ? 23 : 0)) * Math.PI) / 180);
  a.tenacia = a.memory * (k === 0 || k === 5 ? 1.58 : k === 1 ? 0.72 : k === 2 ? 1.32 : 1);
  a.aggression *= k === 0 ? 1.13 : k === 1 ? 0.92 : 1;
  a.sleep = k === 8 && !a.boss;
  a.dormiente = k === 3 && !a.boss && ![3, 5].includes(a.type);
  a.riposo = a.sleep ? 6 : a.dormiente ? 1 + (a.gait % 4) : 0;
  a.pesoRiposo = a.riposo ? 1 : 0;
  a.atterrato = a.discesaDopo = a.tentativo = a.prossimoVarco = 0;
  a.rincorsa = null;
  a.indizio = a.visto = a.sentito = null;
  a.attesa = a.tempoStato = 0;
  a.attivoDa = a.ultimoContatto = -20;
  a.ultimoSegnale = -9;
  a.inciampo = 3.5 + 5 * a.volition;
  a.stato = 'inattivo';
  a.guarda = NaN;
  a.riparo = null;
  a.sosta = 0;
  a.persoDa = -1;
  a.pista = null;
  a.percorso = null;
  a.luce = false;
  a.impeto = 0;
  a.ritmo = 1;
  a.sees = false;
  a.memory = 0;
  a.seekX = a.x;
  a.seekZ = a.z;
}
export function stato(a, nome) {
  if (a.stato !== nome) {
    a.stato = nome;
    a.tempoStato = 0;
  }
}
export function ricorda(a, p, fonte, durata, scarto = 0) {
  // Copia a valore. Mai conservare un riferimento alla posizione del giocatore.
  const x = p.x + scarto * sin(a.seed + a.age * 1.3),
    z = p.z + scarto * cos(a.seed + a.age * 1.3);
  const q = { x, z, layer: p.layer || 0, feet: p.feet ?? p.y ?? a.y, fonte, tempo: a.age };
  if (fonte === 'vista') a.visto = q;
  else if (fonte !== 'pattuglia') a.sentito = q;
  if (fonte !== 'pattuglia') a.ultimoContatto = a.age;
  a.indizio = q;
  a.memory = durata;
  a.seekX = q.x;
  a.seekZ = q.z;
  a.persoDa = -1;
  return q;
}
// SAT segmento/scatola orientata. Anche una persiana sottile ripara dalla
// vista. Si trasforma la quota per le pareti lungo strade in pendenza.
function chiude(o, q, c) {
  if (
    !o.solid ||
    o.ghost ||
    o.disabled ||
    o.layer < 0 ||
    o.h < 0.045 ||
    o.material === 'Rete' ||
    (q.vista && o.window && o.material === 'Vetro')
  )
    return false;
  const x = q.x - o.x,
    z = q.z - o.z;
  if (abs(x) > q.rx + o.radius || abs(z) > q.rz + o.radius) return false;
  const u = x * o.m - z * o.n,
    v = x * o.n + z * o.m;
  const du = q.dx * o.m - q.dz * o.n,
    dv = q.dx * o.n + q.dz * o.m;
  const au = abs(du),
    av = abs(dv);
  if (abs(u) > o.hw + au || abs(v) > o.hd + av || abs(u * dv - v * du) > o.hw * av + o.hd * au)
    return false;
  const p = o.pendenza || 0,
    y = q.y - o.y - o.h * 0.5 - p * u,
    dy = q.dy - p * du,
    ay = abs(dy);
  if (
    abs(y) > o.h * 0.5 + ay ||
    abs(u * dy - y * du) > o.hw * ay + o.h * 0.5 * au ||
    abs(v * dy - y * dv) > o.hd * ay + o.h * 0.5 * av
  )
    return false;
  // Un varco può tagliare una sola porzione della facciata. Verifica il
  // punto d'intersezione, non il centro del segmento.
  if (o.cede || c.notte) {
    const t = min(1, max(-1, o.hw >= o.hd && av > 0.001 ? -v / dv : au > 0.001 ? -u / du : 0));
    if (c.fisica?.escluso(o, q.x + t * q.dx, q.z + t * q.dz)) return false;
  }
  return true;
}
export function occhi(a) {
  return (
    a.y +
    (a.crawl || a.type === 3 || a.type === 5 || a.sleep
      ? 0.5
      : a.pesoRiposo > 0.55 && [3, 4].includes(a.riposo)
        ? 0.905
        : 1.53) *
      a.scale
  );
}
export function testa(p) {
  return (p.feet ?? p.y ?? 0) + (p.eye ?? (p.posture === 2 ? 0.49 : p.posture === 1 ? 1.08 : 1.55));
}
export class Sensi {
  constructor(z) {
    this.z = z;
    this.sezione = {};
    this.celle = new Set();
  }
  ostacolo(a, p, y = occhi(a), h = testa(p), vista = true) {
    const z = this.z,
      c = z.paths?.c,
      m = c?.engine?.contorni || z.engine?.contorni;
    if (a.layer < 0 !== p.layer < 0) return 'soletta';
    if (a.layer < 0 || !m || !c)
      return (z.paths?.line(a, p) ?? z.field.clearLine(a.x, a.z, p.x, p.z)) ? '' : 'parete';
    const q = this.sezione;
    q.vista = vista;
    q.dx = (p.x - a.x) * 0.5;
    q.dz = (p.z - a.z) * 0.5;
    q.dy = (h - y) * 0.5;
    q.x = a.x + q.dx;
    q.y = y + q.dy;
    q.z = a.z + q.dz;
    q.rx = abs(q.dx);
    q.rz = abs(q.dz);
    const trovo = this.celle;
    trovo.clear();
    // Raccolta per tratti corti. Un campo aperto da trenta metri non
    // deve interrogare tutto il quartiere adiacente.
    const l = hypot(q.dx, q.dz),
      n = 1 + floor(l / 4);
    for (let i = 0; i < n; i++) {
      const t = (2 * i + 1) / n - 1;
      m.vicini(q.x + q.dx * t, q.z + q.dz * t, l / n + 0.036, trovo);
      if (n > 1 && m.alt(q.x + q.dx * t, q.z + q.dz * t) > q.y + q.dy * t + 0.04) return 'terra';
    }
    for (const o of trovo) if (chiude(o, q, c)) return o.material || 'parete';
    const blocchi = c.interactions;
    for (const o of blocchi?.local ?? blocchi?.solids ?? niente)
      if (chiude(o, q, c)) return o.material || 'oggetto';
    for (const o of c.game?.piazza?.ripari || niente) if (chiude(o, q, c)) return 'riparo';
    return '';
  }
  vede(a, p, d, ghost, registra = false) {
    const z = this.z;
    if (registra) a.luce = false;
    if (a.layer < 0 !== p.layer < 0 || ((p.hidden || ghost) && d > 1.2) || d > max(35, a.perception * 1.45))
      return false;
    const dx = p.x - a.x,
      dz = p.z - a.z,
      h = testa(p),
      y = occhi(a);
    const fronte = (sin(a.yaw) * dx + cos(a.yaw) * dz) / max(0.01, d);
    const ampiezza = hypot(d, h - y);
    const pitch = p.pitch || 0,
      yaw = p.yaw || 0;
    const fascio =
      p.torcia && (cos(yaw) * dz - sin(yaw) * dx) * cos(pitch) + (y - h) * sin(pitch) > ampiezza * 0.909;
    const campo = min(
      z.visibilita ?? 120,
      a.perception * (p.posture === 2 ? 0.54 : p.posture === 1 ? 0.79 : 1) * (z.blind ? 0.58 : 1),
    );
    const illuminato = fascio && ampiezza < min(33, campo * 1.6);
    if (!illuminato && (ampiezza > campo || (fronte < a.cono && d > 1.86))) return false;
    if (this.ostacolo(a, p, y, h)) return false;
    if (registra) a.luce = !!illuminato;
    return true;
  }
  ascolta(a, p, d, raggio) {
    if (!raggio || d >= raggio * a.udito) return 0;
    const cambio = a.layer < 0 !== p.layer < 0;
    const y = a.y + 1.2,
      h = (p.feet ?? p.y ?? a.y) + 0.56,
      l = hypot(d, h - y);
    const r = raggio * a.udito;
    if (l >= r) return 0;
    if (cambio) {
      const port = this.z.paths?.under?.nearest?.(a.x, a.z);
      if (
        !port?.open ||
        hypot(a.x - port.x, a.z - port.z) > 9.1 ||
        hypot(p.x - port.x, p.z - port.z) > 10.6
      )
        return 0;
      return max(0, r * 0.63 - l);
    }
    const m = this.ostacolo(a, p, y, h, false);
    return max(0, r * (!m ? 1 : /vetro|porta|siepe|foglie|legno/i.test(m) ? 0.68 : 0.38) - l);
  }
  passi(a, p, d, ghost) {
    if (p.hidden || ghost) return 0;
    const r = p.climbing
      ? 10
      : p.sprint > 0.25
        ? 15
        : p.speed > 0.27
          ? p.posture
            ? p.silenzioso
              ? 1.35
              : 2.32
            : p.silenzioso
              ? 2.55
              : 6.2
          : 0;
    return this.ascolta(a, p, d, r);
  }
}
