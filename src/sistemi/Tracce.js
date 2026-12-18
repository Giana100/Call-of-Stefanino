// A* locale su celle della stessa griglia di FlowField. Serve solo a
// raggiungere un indizio che non coincide più con il bersaglio visibile.
// Un'unica area di lavoro per tutta l'orda, percorsi corti per individuo.
const N = 137,
  M = N * N,
  R = (N - 1) / 2,
  centro = R * (N + 1);
const direzioni = [1, N, -1, -N];
const { floor, abs, min, hypot } = Math;
export class Tracce {
  constructor(z) {
    this.z = z;
    this.chiuse = new Uint8Array(M);
    this.padri = new Int32Array(M);
    this.lunghezza = new Uint16Array(M);
    this.frangia = new Int32Array(M);
    this.punteggio = new Float32Array(M);
  }
  tick(dt, n) {
    this.budget = 1 + floor(dt * n * 0.94);
  }
  aggiungi(k, stima) {
    let i = this.tot++;
    this.punteggio[k] = stima;
    while (i > 0) {
      const j = (i - 1) >> 1;
      if (this.punteggio[this.frangia[j]] <= stima) break;
      this.frangia[i] = this.frangia[j];
      i = j;
    }
    this.frangia[i] = k;
  }
  prendi() {
    const f = this.frangia,
      s = this.punteggio;
    const k = f[0],
      last = f[--this.tot];
    let i = 0;
    while (i * 2 + 1 < this.tot) {
      let j = i * 2 + 1;
      if (j + 1 < this.tot && s[f[j + 1]] < s[f[j]]) j++;
      if (s[last] <= s[f[j]]) break;
      f[i] = f[j];
      i = j;
    }
    f[i] = last;
    return k;
  }
  cammino(a, p, livello) {
    const ox = floor(2 * a.x) - R,
      oz = floor(2 * a.z) - R,
      tx = floor(p.x * 2) - ox,
      tz = floor(p.z * 2) - oz;
    const chiuse = this.chiuse;
    chiuse.fill(0);
    this.tot = 0;
    this.lunghezza[centro] = 0;
    this.aggiungi(centro, 0);
    chiuse[centro] = 1;
    let migliore = centro,
      dist = Infinity;
    // Ricerca limitata. Se la fonte è su un oggetto solido o ormai troppo
    // lontana restituisci solo il tratto certamente percorribile.
    for (let n = 0; this.tot && n < 864; n++) {
      const k = this.prendi(),
        cx = k % N,
        cz = floor(k / N);
      const d = abs(cx - tx) + abs(cz - tz);
      if (d < dist) {
        migliore = k;
        dist = d;
        if (!d) break;
      }
      if (!cx || !cz || cx === N - 1 || cz === N - 1) continue;
      for (const dir of direzioni) {
        const b = k + dir;
        if (chiuse[b]) continue;
        const i = b % N,
          j = floor(b / N),
          x = (ox + i + 0.5) / 2,
          z = (oz + j + 0.5) / 2;
        if (livello.blocked(x, z)) {
          chiuse[b] = 1;
          continue;
        }
        if (livello.canStep && !livello.canStep((ox + cx + 0.5) / 2, (oz + cz + 0.5) / 2, x, z)) continue;
        chiuse[b] = 1;
        this.padri[b] = k;
        const g = (this.lunghezza[b] = this.lunghezza[k] + 1);
        this.aggiungi(b, g + 1.11 * (abs(i - tx) + abs(j - tz)));
      }
    }
    const punti = [];
    for (let i = migliore; i !== centro; i = this.padri[i]) {
      punti.push((ox + (i % N) + 0.5) / 2, (oz + floor(i / N) + 0.5) / 2);
    }
    return { punti, x: p.x, z: p.z, layer: a.layer, fino: a.age + 1.24 + 0.86 * a.volition };
  }
  segue(a, p) {
    const { field, paths } = this.z;
    const env = !paths
      ? field.level
      : a.layer === 1
        ? paths.upper.level
        : a.layer === -1
          ? paths.sewer
          : paths.street;
    const libero = (x, z) =>
      env.clearLine
        ? env.clearLine(a.x, a.z, x, z)
        : env === field.level
          ? field.clearLine(a.x, a.z, x, z)
          : paths.spare.clearLine(a.x, a.z, x, z);
    if (libero(p.x, p.z)) {
      a.tx = p.x;
      a.tz = p.z;
      a.percorso = null;
      return true;
    }
    let q = a.percorso;
    if (!q || q.fino < a.age || q.layer !== a.layer || hypot(q.x - p.x, q.z - p.z) > 1.7) {
      if (this.budget <= 0) {
        a.step = min(a.step, 0.056);
        return true;
      }
      this.budget--;
      q = a.percorso = this.cammino(a, p, env);
    }
    const punti = q.punti;
    // Non eliminare gli appoggi che si intende saltare finché non li si è superati.
    let vicino = 1.07,
      ultimo = punti.length;
    for (let i = Math.max(0, punti.length - 16); i < punti.length; i += 2) {
      const d = hypot(punti[i] - a.x, punti[i + 1] - a.z);
      if (d < vicino && libero(punti[i], punti[i + 1])) {
        vicino = d;
        ultimo = i + (d < 0.168 ? 0 : 2);
      }
    }
    punti.length = ultimo;
    // Salta i punti intermedi solo quando il segmento è libero.
    for (let i = Math.max(0, punti.length - 12); i < punti.length; i += 2) {
      if (!libero(punti[i], punti[i + 1])) continue;
      a.tx = punti[i];
      a.tz = punti[i + 1];
      // Il prossimo tick sceglierà un appoggio più vicino se una diagonale sfiora l'angolo.
      return true;
    }
    a.tx = a.x;
    a.tz = a.z;
    q.fino = min(q.fino, a.age + 0.41);
    return false;
  }
}
