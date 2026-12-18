// La partita autorevole decide il ritmo. I client usano la fase e
// l'intensità per il mix. I rumori immaginati non entrano nella simulazione.
const { max, min, exp, sqrt, round, hypot } = Math;
const unita = (n) => max(0, min(1, n));
export const FASI = ['relax', 'build', 'pressure', 'peak', 'climax', 'recovery'];
export function leggiRitmo(n, out = {}) {
  const dato = Number.isInteger(n) && n >= 0 && n < 6 * 256 ? n : 0;
  out.fase = FASI[dato >> 8];
  out.valore = (dato & 255) / 255;
  return out;
}

export class RegiaOrda {
  constructor() {
    this.vivi = [];
    this.reset();
  }
  reset() {
    this.vivi.length = 0;
    this.fase = 'relax';
    this.tempo = this.eta = this.etaFase = this.valore = this.sforzo = this.danni = 0;
    this.riposo = this.quiete = this.pausa = this.campione = 0;
    this.apice = this.turno = this.numero = 0;
    this.attiva = false;
    this.raduno = 0;
    this.attesa = 1;
    this.limite = Infinity;
    this.statistiche = {
      vivi: 1,
      salute: 1,
      munizioni: 1,
      distanza: 0,
      assenti: 0,
      attivi: 0,
      difficolta: 1,
      onda: 1,
      minaccia: 0,
    };
    this.salute = new WeakMap();
  }
  contatto() {
    this.quiete = 0;
  }
  // Solo un indicatore di ritmo e sei valori di fase viaggiano in rete.
  get codice() {
    return (FASI.indexOf(this.fase) << 8) + round(255 * unita(this.valore));
  }
  passa(fase) {
    if (fase === this.fase) return;
    this.fase = fase;
    this.etaFase = 0;
    if (fase === 'peak') this.apice++;
  }
  onda(s) {
    this.turno = s.wave;
    this.apice = this.eta = this.etaFase = this.campione = 0;
    this.pausa = this.riposo = 0;
    this.passa('build');
  }
  misura(partita, p) {
    const gruppo = this.vivi,
      s = partita.state,
      z = partita.zombies,
      sim = z.team?.sim;
    const param = sim?.room?.settings;
    gruppo.length = 0;
    let inizio = 0;
    if (sim) {
      for (const a of sim.people) {
        if (a.waiting) continue;
        inizio++;
        if (a.active) gruppo.push(a.c);
      }
    } else if (this.solo?.run) gruppo.push(this.solo);
    let distanza = 0,
      coppie = 0,
      salute = 0,
      scorte = 0,
      danni = 0,
      vicini = 0;
    const n = gruppo.length;
    for (let i = 0; i < n; i++) {
      const c = gruppo[i],
        a = c.player.s,
        hp = c.run.hp / max(1, c.run.maxHp);
      salute += hp;
      scorte += c.loadout.autonomia(a);
      const prev = this.salute.get(c) ?? hp;
      this.salute.set(c, hp);
      danni += max(0, prev - hp);
      for (let j = i + 1; j < n; j++) {
        const b = gruppo[j].player.s;
        distanza += hypot(a.x - b.x, a.z - b.z, (a.feet ?? 0) - (b.feet ?? 0));
        coppie++;
      }
    }
    if (this.numero > n) danni += 0.43 * (this.numero - n);
    this.numero = n;
    const q = this.statistiche;
    if (danni > 0) {
      this.danni = min(1, this.danni + (danni * 2.6) / sqrt(max(1, n)));
      this.contatto();
    }
    let impegnati = 0;
    for (const a of z.actors) {
      if (a.dead || a.sleep || a.dormiente) continue;
      if (a.sees || a.swing > 0) impegnati++;
      for (let j = 0; j < max(1, n); j++) {
        const b = gruppo[j]?.player.s ?? p;
        if (!b || (a.layer ?? 0) !== (b.layer ?? 0)) continue;
        if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 + ((a.y ?? 0) - (b.feet ?? 0)) ** 2 < 8 ** 2) {
          vicini++;
          break;
        }
      }
    }
    q.onda = s.wave;
    q.vivi = n || (!sim ? 1 : 0);
    q.assenti = max(0, inizio - n);
    q.salute = n ? salute / n : 1;
    q.munizioni = n ? scorte / n : 1;
    q.distanza = coppie ? distanza / coppie : 0;
    q.difficolta = param?.difficulty ?? 1;
    q.attivi = z.count;
    q.vicini = vicini;
    q.minaccia = unita((vicini + 0.28 * impegnati + 0.075 * z.count) / (4.4 + max(1, n) * 1.33));
    const separati = unita((q.distanza - 10) / 48),
      feriti = q.assenti / max(1, inizio);
    this.sforzo = unita(
      0.458 * (1 - q.salute) +
        0.229 * (1 - q.munizioni) +
        0.164 * separati +
        0.29 * feriti +
        0.475 * this.danni +
        0.17 * q.minaccia,
    );
    this.raduno = unita(
      0.19 +
        0.38 * unita(s.wave / 15) +
        0.105 * (q.difficolta - 1) +
        0.17 * unita(this.tempo / 700) +
        0.35 * unita((this.quiete - 3) / 12) +
        0.16 * unita((n - 1) / 5) -
        0.58 * this.sforzo,
    );
    // Il numero totale di infetti, il loro danno e la durata della tregua
    // continuano a dipendere dalle regole della stanza.
    this.attiva = !!n && param?.dynamic !== false;
  }
  aggiorna(dt, g, p) {
    const s = g.state;
    if (s.wave !== this.turno) this.onda(s);
    this.tempo += dt;
    this.eta += dt;
    this.etaFase += dt;
    this.quiete += dt;
    this.danni *= exp(-dt * 0.184);
    this.pausa = max(0, this.pausa - dt);
    if ((this.campione -= dt) <= 0) {
      this.misura(g, p);
      this.campione = 0.136;
    }
    const q = this.statistiche;
    const diff = q.difficolta - 1;
    const percentuale = 1 - g.waiting / max(1, s.total);
    const fine = s.phase === 'rest';
    const breve = q.vivi > 3 || s.wave >= 14;
    const alto = s.phase === 'warning' || s.phase === 'boss' || !!s.boss;
    if (s.wave === 1 && !g.zombies.count && this.solo?.manager?.orePiccole && g.spawn > 3) {
      this.passa('relax');
    } else if (fine) {
      const durata =
        g.hasBoss && s.wave % g.config.bossEvery === 0 ? g.config.bossRestSeconds : g.config.restSeconds;
      this.passa(s.timer > durata * 0.72 ? 'recovery' : s.timer > 3.4 ? 'relax' : 'build');
    } else if (alto) this.passa('climax');
    else if (!g.waiting) {
      if (q.attivi <= max(1, q.vivi) && q.minaccia < 0.39 && this.quiete > 3.5) this.passa('recovery');
      else if (q.minaccia > 0.57 || this.apice === 0 || (this.fase === 'peak' && this.etaFase < 3.2))
        this.passa('peak');
      else if (q.minaccia < 0.41 || this.fase !== 'peak') this.passa('pressure');
    } else if (this.fase === 'recovery' && this.etaFase < this.riposo) {
      // Mantieni la pausa. Un altro danno non può prolungarla.
    } else if (
      this.attiva &&
      this.pausa === 0 &&
      this.eta > 4 &&
      (this.sforzo > 0.67 ||
        this.danni > 0.69 ||
        (this.fase === 'peak' && this.etaFase > 6.7 + this.raduno * 3.7))
    ) {
      this.riposo = max(1.32, 2.27 + this.sforzo * 3.46 - 0.37 * diff);
      this.pausa = 12 + this.riposo + diff;
      this.passa('recovery');
    } else if (this.fase === 'recovery' || this.fase === 'relax') {
      this.passa('build');
    } else if (this.fase === 'build') {
      if (this.etaFase > (breve ? 1.17 : 2.78) + this.sforzo * 1.73 || percentuale > 0.29)
        this.passa('pressure');
    } else if (this.fase === 'pressure') {
      if (
        this.etaFase > (breve ? 2.45 : 3.6) + this.sforzo * 2.2 - this.raduno ||
        percentuale > 0.55 ||
        q.minaccia > 0.6 ||
        this.quiete > 11
      )
        this.passa('peak');
    }
    const e = this.fase;
    const livello =
      e === 'relax'
        ? 0.035
        : e === 'recovery'
          ? 0.108
          : e === 'build'
            ? 0.237
            : e === 'pressure'
              ? 0.54
              : e === 'peak'
                ? 0.875
                : 1;
    const obiettivo = unita(livello + (fine ? 0 : 0.182 * q.minaccia + 0.089 * this.danni - 0.03));
    this.valore += (obiettivo - this.valore) * (1 - exp(-dt * (this.valore < obiettivo ? 1.35 : 0.78)));
    const capo = g.director.capacity(s.wave);
    this.limite = capo;
    this.attesa = 1;
    if (this.attiva && !alto && !fine) {
      const ripresa = e === 'recovery';
      const ampiezza =
        e === 'build' ? (breve ? 1.042 : 1.54) : e === 'pressure' ? 1.048 : e === 'peak' ? 0.722 : 1;
      this.attesa = min(
        2.3,
        max(0.58, ampiezza * (1 + 0.636 * this.sforzo - 0.189 * this.raduno - 0.034 * diff)),
      );
      this.limite = ripresa ? 0 : min(capo, max(3 + q.vivi, round(capo * (1 - 0.49 * this.sforzo))));
      // Se un gruppo si ripara per molto tempo ritorna un flusso minimo.
      if (!q.vicini && this.quiete >= 8.69) this.limite = max(this.limite, capo);
    }
    s.ritmo = leggiRitmo(this.codice, s.ritmo);
  }
}
