import { group } from '../sistemi/Scena.js';
import { cammino, distanza2 } from './Incontri.js';
import { gatto, pinguino, branco } from './Fauna.js';
import { prete, corsa, panca, tornitore, custode } from './Personaggi.js';
import { CIMELIO } from '../sistemi/Fiorini.js';
import { esponi } from './Banchi.js';
import { moto } from './Moto.js';
import { chicche } from './Chicche.js';
import { teche } from './Ricordi.js';
import { transatlantico, rotta, vedetta } from './Transatlantico.js';
const { sin, cos, abs, min, max, atan2 } = Math;
const modelli = {
  ...teche,
  ...chicche,
  moto,
  prete,
  corsa,
  panca,
  tornitore,
  custode,
  pinguino,
  gatto,
  cinghiali: (r) => branco(r, false),
  caprioli: (r) => branco(r, true),
  nave: transatlantico,
};
const inMarcia = new Set(['pinguino', 'gatto', 'corsa']);

export function suona(c, id, p, voce = false, ampiezza = 6) {
  const a = c.audio;
  if (
    !a?.context ||
    a.context.state !== 'running' ||
    !a.speechLevel ||
    c.opt.master <= 0 ||
    c.opt.fx <= 0 ||
    (voce && !c.opt.voice)
  )
    return false;
  const buffer = a.paese.prendi(id);
  if (!buffer) return false;
  a.play('campo', {
    buffer,
    position: { x: p.x, y: p.y, z: p.z },
    rate: 1,
    priority: id === 'nave' ? 24 : 5,
    intensity: id === 'nave' ? 0.76 : 0.94,
    reference: ampiezza,
  });
  return true;
}
export class Paese {
  constructor(c) {
    this.c = c;
    this.root = group(c.root, 'Cartoline da Luco');
    this.segnale = document.getElementById('meganavi');
    this.voce = document.getElementById('vociLuco');
    this.riduci = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reset();
  }
  async prepara() {
    // Anche il modello raro viene costruito durante il caricamento. Niente lavoro di
    // geometria, allocazione di canvas o richieste di rete al passaggio della nave.
    this.banchi = esponi(this.root);
    let ultimo = performance.now();
    for (const o of this.c.incontri.elenco) {
      const make = modelli[o.spec.id];
      if (!make) continue;
      const nod = group(this.root, 'Luco · ' + o.spec.id);
      o.anima = make(nod);
      o.radice = nod;
      if (o.spec.id === 'nave') this.vedetta = vedetta(o, this.c.engine);
      nod.visible = false;
      o.pos = {};
      if (performance.now() - ultimo > 7) {
        await new Promise((ok) => setTimeout(ok, 0));
        ultimo = performance.now();
      }
    }
  }
  reset() {
    this.root.visible = false;
    clearTimeout(this.titolo);
    this.vedetta?.reset();
    this.ora = this.sub = 0;
    this.segnale.hidden = true;
    this.voce.hidden = true;
    for (const o of this.c.incontri.elenco) if (o.radice) o.radice.visible = false;
  }
  avvia() {
    this.reset();
    this.root.visible = true;
    for (const o of this.c.incontri.attivi) {
      const root = o.radice;
      if (!root) continue;
      const { x, y, z, yaw, spec } = o;
      root.position.set(x, y, z);
      root.rotation.set(0, yaw, 0, 'YXZ');
      Object.assign(o, {
        mostrato: 0,
        sentito: false,
        svanito: false,
        inVista: false,
        annunciata: false,
        parla: -20,
        prossimo: -1,
      });
      Object.assign(o.pos, { x, y, z, passo: 0, salto: 0, ciclo: 0 });
      if (
        o.spec.posti[o.indice][4] === undefined &&
        spec.id !== 'dogana' &&
        spec.id !== 'piano' &&
        spec.id !== 'citofono'
      )
        this.inclina(o);
    }
  }
  inclina(o) {
    const { radice: r } = o,
      { x, z } = r.position;
    const n = sin(r.rotation.y) * 0.285,
      m = cos(r.rotation.y) * 0.285,
      y = this.c.level.alt;
    r.rotation.x = -atan2(y(x + n, z + m) - y(x - n, z - m), 0.57);
    r.rotation.z = atan2(y(x + m, z - n) - y(x - m, z + n), 0.57);
  }
  nota(o, t) {
    const { spec } = o;
    o.sentito = true;
    if (spec.voce && this.c.opt.didascalie) {
      this.voce.textContent = spec.voce;
      this.voce.hidden = false;
      this.sub = 2.9;
    }
    const { x, y, z } = o.pos;
    suona(
      this.c,
      spec.id,
      { x, y: y + (spec.alto || 1.16), z },
      !!spec.voce,
      spec.id === 'pinguino' ? 8 : 5,
    );
    o.parla = t;
  }
  novita(o, t, s) {
    const { c } = this,
      { spec } = o;
    if (o.mostrato === o.contatore) return;
    o.mostrato = o.contatore;
    const mio = o.autore === (c.coop?.net.me ?? 0),
      recente = t - o.istante < 1.5;
    if (mio && spec.ricordo) {
      c.diary.fiorini.aggiorna();
      const novita = c.diary.add('ricordi', spec.id);
      const salvato = novita && c.diary.save() && c.diary.fiorini.disponibile;
      if (salvato) c.diary.fiorini.aggiorna();
      if (recente) {
        c.display(
          (novita ? 'Cimelio · ' : 'Già in raccolta · ') +
            spec.ricordo +
            (salvato ? '   +' + CIMELIO + ' ƒ' : ''),
          2.65,
        );
        c.foley.chord(0.44, [1, 1.26, 1.5, 2]);
      }
    } else if (recente) {
      if (mio && o.cura) c.display('Idromiele al contrario   +' + Math.round(o.cura) + ' PV', 2.4);
      if (!spec.vicino && !spec.ricordo && !s.layer && distanza2(o, s) < 17 ** 2) this.nota(o, t);
    }
  }
  tick(dt, s) {
    const c = this.c,
      f = c.incontri;
    // In rete il tempo visivo avanza fra due istantanee per evitare scatti
    // alle zampe. L'orologio autoritativo resta quello del server.
    const t = (this.ora = c.coop ? max(f.ora, min(f.ora + 0.16, this.ora + dt)) : f.ora);
    const ridotto = c.opt.riduci || this.riduci.matches;
    this.banchi?.(c, s, dt, ridotto);
    if (this.sub > 0 && ((this.sub -= dt) <= 0 || !c.opt.didascalie)) {
      this.voce.hidden = true;
      this.sub = 0;
    }

    for (const o of f.attivi) {
      const { radice: r, spec, pos: p } = o,
        id = spec.id;
      if (!r) continue;
      if (id === 'nave') {
        o.inVista = false;
        r.visible = rotta(o, t, s, c, r);
        if (!o.annunciata && (this.vedetta?.visibile(o.inVista) ?? o.inVista)) {
          o.annunciata = true;
          // Cinque secondi reali anche quando la simulazione limita dt sui dispositivi lenti.
          this.titolo = setTimeout(() => {
            this.segnale.hidden = true;
          }, 5000);
          this.segnale.dataset.quieto = ridotto ? '1' : '0';
          this.segnale.hidden = false;
          suona(c, id, r.position, false, 185);
        }
        continue;
      }
      this.novita(o, t, s);
      const d = distanza2(o, s);
      if (
        o.ritirato ||
        s.indoor ||
        s.layer < 0 ||
        d > ((id === 'custode' ? 157 : c.low ? 61 : 94) + o.lunghezza) ** 2
      ) {
        r.visible = false;
        continue;
      }
      if (id === 'custode') {
        if (d < 33 ** 2) o.svanito = true;
        if (o.svanito) {
          r.visible = false;
          continue;
        }
      }
      if (inMarcia.has(id)) {
        cammino(o, t, c.level.alt, p);
        r.position.set(p.x, p.y, p.z);
        r.rotation.y = p.verso;
        this.inclina(o);
      }
      r.visible = true;
      if (
        spec.vicino &&
        !o.sentito &&
        !s.layer &&
        distanza2(p, s) < spec.vicino ** 2 &&
        abs(p.y - s.feet) < 2.45 &&
        (id !== 'pinguino' || o.contatore) &&
        f.vede(s, p, spec.alto || 1.13)
      )
        this.nota(o, t);
      if (o.anima && typeof o.anima === 'function' && t >= o.prossimo) {
        o.anima(t, p, o, ridotto);
        o.prossimo = t + (d > 44 ** 2 ? 0.102 : d > 23 ** 2 ? 0.044 : 0);
      }
    }
  }
}
