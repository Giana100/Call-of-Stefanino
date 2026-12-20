import * as T from 'three';
import { Batch, group, matte, Model, lit } from '../sistemi/Scena.js';
import { vehicle } from '../sistemi/Mezzi.js';
import { dist } from '../boscaioli/Posti.js';
import { FORME, SEGNI, PULLMAN } from './Nascondigli.js';
import { ATTIVITA, PREMI } from './Occasioni.js';
import { orologio } from './Tempo.js';
import { cassa } from './Suppellettili.js';
const { PI, sin, cos, round, min, max, hypot, abs, ceil, atan2 } = Math;
const by = (id) => document.getElementById(id);
const scrivi = (a, v) => {
  if (a.textContent !== v) a.textContent = v;
};
const tinta = (alpha = 1) =>
  new T.MeshBasicMaterial({ transparent: true, opacity: alpha, depthWrite: false, toneMapped: false });

function ultimaCorsa() {
  const autobus = vehicle('bus').m.mesh(null, matte, true);
  const tela = document.createElement('canvas');
  tela.width = 512;
  tela.height = 80;
  const g = tela.getContext('2d');
  g.fillStyle = '#0e1519';
  g.fillRect(0, 0, 512, 80);
  g.fillStyle = '#ffbd50';
  g.font = 'bold 61px monospace';
  g.textAlign = 'center';
  g.fillText('19  •  LUCO', 256, 61);
  for (let i = 0; i < 512; i += 4) {
    g.fillStyle = '#12141952';
    g.fillRect(i, 0, 1, 80);
    g.fillRect(0, i, 512, 1);
  }
  const tex = new T.CanvasTexture(tela);
  tex.colorSpace = T.SRGBColorSpace;
  const materiale = new T.MeshBasicMaterial({ map: tex, toneMapped: false });
  const cartello = new T.Mesh(new T.PlaneGeometry(1.738, 0.272), materiale);
  cartello.position.set(-1.072, 2.227, 0.664);
  cartello.rotation.y = -PI / 2;
  const davanti = cartello.clone();
  davanti.position.set(0, 2.345, 3.447);
  davanti.rotation.y = 0;
  autobus.add(cartello, davanti);
  const fari = new Model();
  for (const k of [-1, 1]) {
    fari.box([k * 0.852, 0.8, 3.467], [0.266, 0.096, 0.018], 0xffefb2);
    fari.box([k * 0.928, 0.816, -3.45], [0.146, 0.25, 0.018], 0xe62f16);
    for (const d of [-0.818, 2.86]) {
      fari.box([-1.174, 1.355, d + 0.39 * k], [0.015, 2.04, 0.019], 0xffbc58);
      fari.box([-1.176, 0.309, d], [0.017, 0.031, 0.8], 0xffe986);
    }
  }
  autobus.partenza = fari.mesh(autobus, lit);
  return autobus;
}
function rotta(m, s) {
  let nota = m ? ATTIVITA[m.id].testo : '';
  let p = m?.p;
  if (!m) return null;
  switch (m.id) {
    case 'difesa':
      nota = `Difendi il Valeri · ${min(60, m.tempo | 0)}/60 s${!m.stadio ? ' · 16 m' : ''}`;
      break;
    case 'scorta':
      nota = m.stadio
        ? 'Raggiungete l’edicola insieme · ' + m.hp + '% PV'
        : 'Trova e accompagna il superstite';
      break;
    case 'sotto':
      nota = m.stadio ? `Resisti nei tunnel · ${m.tempo | 0}/90 s` : 'Scendi dal tombino · resisti 90 s';
      if (m.stadio) p = null;
      break;
    case 'alto':
      if (!s.layer && m.base) {
        p = m.base;
        nota = 'Sali dalla scala indicata';
      }
      break;
    case 'proteggi':
      nota = m.stadio ? `Difendi · ${m.tempo | 0}/40 s · ${m.hp}% PV` : 'Raggiungi il gruppo e offri aiuto';
      break;
    case 'frigo':
      nota = 'Salva le provviste · frigo ' + floorSalute(m.hp) + '%';
      break;
    case 'libera':
      nota = 'Libera il prigioniero · ripulisci 8 m';
      break;
  }
  return { p, nota };
}
const floorSalute = (v) => max(0, min(100, v | 0));
const nomi = ['Estrazione', 'Infinita', 'Inferno'];
const dettagli = ['Parti dalla fermata', 'Resisti oltre l’alba', 'Pressione +60%'];
export class Fiera {
  constructor(c) {
    this.c = c;
    this.root = group(c.root, 'Tesori · il giro delle botteghe');
    this.casse = new Map();
    this.lampada = new Batch(this.root, new T.OctahedronGeometry(1, 0), 148, tinta(), true);
    this.ombra = new Batch(
      this.root,
      new T.CircleGeometry(0.5, 10).rotateX(-PI / 2),
      160,
      new T.MeshBasicMaterial({ transparent: true, opacity: 0.38, color: 0x101119, depthWrite: false }),
    );
    this.aureola = new Batch(
      this.root,
      new T.RingGeometry(0.135, 0.16, 16).rotateX(-PI / 2),
      80,
      tinta(0.72),
      true,
    );
    this.traccia = new Batch(this.root, new T.CylinderGeometry(0.022, 0.13, 1, 8), 32, tinta(0.18), true);
    this.batch = [this.lampada, this.ombra, this.aureola, this.traccia];
    this.proiezione = new T.Vector3();
    by('hud').insertAdjacentHTML(
      'beforeend',
      `<div id="obiettivo" hidden><small>Fuori programma</small><output></output><b></b><span></span><em></em></div>
   <div id="bussolaAlba" hidden><i></i><span></span></div>
   <div id="strada" hidden><strong></strong><div>${nomi.map((v, i) => `<button type="button" data-rotta="${i + 1}"><kbd>${7 + i}</kbd><span>${v}</span><small>${dettagli[i]}</small></button>`).join('')}</div></div>`,
    );
    this.scelte = [...by('strada').querySelectorAll('button')];
    for (const b of this.scelte)
      b.onclick = () => {
        const v = +b.dataset.rotta;
        if (this.c.game.state.scelta === v && document.documentElement.classList.contains('mano')) {
          by('strada').classList.toggle('espansa');
          return;
        }
        this.scegli(v);
      };
    this.reset();
  }
  reset() {
    this.t = this.notifica = this.next = 0;
    this.dest = null;
    this.aperti = new Map();
    by('strada').classList.remove('espansa');
    for (const k of ['obiettivo', 'bussolaAlba', 'strada']) by(k).hidden = true;
    for (const b of this.batch) b.flush();
    this.root.visible = false;
  }
  get guida() {
    return !this.c.coop || this.c.coop.guida === this.c.coop.net.me;
  }
  scegli(v) {
    if (!this.guida || !this.c.game.state.finale) return false;
    by('strada').classList.remove('espansa');
    if (this.c.coop) this.c.coop.host.act('percorso', { scelta: v });
    else this.c.tesori.scegli(this.c, v);
    return true;
  }
  tasto(e) {
    if (
      !this.c.tesori.attivo ||
      !this.c.game.state.finale ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      !this.guida ||
      !/^(Digit|Numpad)[789]$/.test(e.code)
    )
      return false;
    e.preventDefault();
    if (!e.repeat) this.scegli(Number(e.code.at(-1)) - 6);
    return true;
  }
  segnale(d) {
    const c = this.c,
      s = c.player.s;
    if (d.tipo === 'tesoro') {
      if (dist(d, s) < 19) c.foley.play('switch', d, 0.71);
      if (d.a !== (c.coop?.net.me ?? 0)) return;
      c.foley.chord(0.55, d.volte === 2 ? [1, 1.25, 1.5, 2, 2.5] : [1, 1.25, 1.5]);
      if (d.volte === 2) c.gui?.notice('Schiacciata quantistica', 'Bottino raddoppiato', 'quantica', true);
      if (d.t === 'maledetto')
        c.gui?.event('subtitle', { line: 'Malocchio　/　+35% danni subiti per 18 s' });
      return;
    }
    if (d.tipo === 'strada') {
      this.notifica = this.t + 3;
      c.gui?.notice(nomi[d.scelta - 1], dettagli[d.scelta - 1], 'luna', true);
      return;
    }
    const v = ATTIVITA[d.id];
    if (!v) return;
    if (d.tipo === 'riuscito') {
      c.foley.chord(0.66, [1, 1.198, 1.61, 2, 2.44]);
      c.gui?.notice(
        'Completato · ' + v.nome,
        PREMI[v.premio] + ' · +' + d.xp + ' EXP · +' + d.monete + ' S',
        'coin',
        true,
      );
    } else if (d.tipo === 'perso') c.gui?.event('announce', { line: 'Occasione persa · ' + v.nome });
    else if (d.tipo === 'inizio') c.foley.chord(0.42, [1, 1.5]);
  }
  direzione(q, s, testo) {
    const h = by('bussolaAlba');
    this.dest = q;
    if (!q) {
      h.hidden = true;
      return;
    }
    h.hidden = false;
    const d = dist(q, s);
    const p = this.proiezione.set(q.x, q.y + 2.11, q.z);
    const cam = this.c.engine.cam;
    p.project(cam);
    const ang = atan2(q.x - s.x, s.z - q.z) - s.yaw;
    const bordo = p.z > 1 || p.z < -1 || abs(p.x) > 0.862 || abs(p.y) > 0.75;
    const x = bordo ? 0.5 + 0.413 * sin(ang) : 0.5 + p.x * 0.5;
    const y = bordo ? 0.49 - 0.299 * cos(ang) : 0.5 - p.y * 0.5;
    h.style.transform = `translate(${round(x * innerWidth)}px,${round(y * innerHeight)}px) translate(-50%,-50%)`;
    h.classList.toggle('lato', bordo);
    h.classList.toggle('vicino', d < 3.15);
    h.style.setProperty('--a', bordo ? ang + 'rad' : '0rad');
    scrivi(h.lastElementChild, (testo ? testo + '  ·  ' : '') + round(d) + ' m');
  }
  aggiorna(s) {
    const t = this.c.tesori,
      st = this.c.game.state;
    const b = by('strada');
    b.hidden = !st.finale || st.estratto;
    if (!b.hidden) {
      b.classList.toggle('scelto', !!st.scelta);
      b.classList.toggle('invitato', !this.guida);
      scrivi(
        b.firstElementChild,
        this.guida
          ? st.scelta
            ? 'Percorso'
            : 'È l’alba. Dove si va?'
          : st.scelta
            ? nomi[st.scelta - 1]
            : 'Il caposquadra sceglie la strada',
      );
      for (let i = 0; i < 3; i++) {
        const e = this.scelte[i];
        e.disabled = !this.guida;
        e.classList.toggle('scelta', st.scelta === i + 1);
      }
    }
    const m = t.missione,
      r = rotta(m, s);
    const bus = st.finale && st.scelta === 1 && t.uscita;
    const h = by('obiettivo');
    h.hidden = !m && !bus;
    let meta = null,
      testo = '';
    if (!h.hidden) {
      const [a, o, n, nota, premio] = h.children;
      const d = bus ? null : ATTIVITA[m.id];
      meta = bus || r.p;
      scrivi(a, bus ? 'Via di fuga' : 'Fuori programma');
      scrivi(o, bus ? round(dist(s, bus)) + ' m' : orologio(max(0, ceil(m.fine - t.t))));
      scrivi(n, bus ? 'L’ultima corriera' : d.nome);
      scrivi(nota, bus ? 'Raggiungi la fermata e sali' : r.nota);
      scrivi(
        premio,
        bus ? (this.c.coop ? 'La squadra parte insieme' : 'Concludi la partita') : '◆  ' + PREMI[d.premio],
      );
      h.classList.toggle('ultimo', !bus && m.fine - t.t < 12);
    }
    if (!bus) {
      const avv = t.lista.find((o) => o.segnale > t.t && !o.aperto);
      if (avv) {
        meta = avv;
        testo = FORME[avv.tipo].nome;
      }
    }
    return { meta, testo };
  }

  richiedi(u) {
    if (this.casse.has(u.id)) return this.casse.get(u.id);
    const { base, perno, lid } = cassa(u);
    const o = { perno, base: new Batch(this.root, base, 48) };
    if (perno) o.lid = new Batch(this.root, lid, 48);
    this.batch.push(o.base);
    if (perno) this.batch.push(o.lid);
    this.casse.set(u.id, o);
    return o;
  }
  tick(dt, s) {
    const c = this.c,
      q = c.tesori;
    if (!q.attivo) return;
    this.root.visible = true;
    if (!this.pullman) {
      const { x, z, yaw } = PULLMAN;
      this.pullman = ultimaCorsa();
      this.root.add(this.pullman);
      this.pullman.position.set(x, q.bus.y + 0.02, z);
      this.pullman.rotation.set(-0.02, yaw, -0.003, 'YXZ');
    }
    this.pullman.partenza.visible = c.game.state.finale;
    this.t += dt;
    if (this.t >= this.next || !this.rot) {
      this.next = this.t + 0.115;
      this.rot = this.aggiorna(s);
    }
    this.direzione(this.rot.meta, s, this.rot.testo);
    const t = q.t;
    for (const slot of q.lista) {
      const { x, y, z, layer, yaw, tipo, serial, aperto, rotto } = slot;
      const missione = q.missione?.cassa === serial,
        chiama = missione || slot.segnale > t;
      const r = dist(slot, s),
        u = FORME[tipo];
      if (layer < 0 !== s.layer < 0 && r > 7) continue;
      if (r > (c.low ? 30 : 54) && !chiama) continue;
      if (r > 130) continue;
      const primario = SEGNI[u.grado],
        colore = chiama ? 0xffcf72 : primario;
      if (!aperto) {
        const v = sin(t * 3.71 + serial);
        if (chiama || r < 26) {
          const b = chiama ? 0.112 : 0.059;
          this.lampada.at(x, y + u.h + 0.26 + 0.053 * v, z, 1.71 * t, b, b * 1.47, b, 0, 0, colore);
          if (r < 13 || chiama)
            this.aureola.at(
              x,
              y + u.h + 0.19 + 0.025 * v,
              z,
              t,
              0.81 + 0.11 * v,
              1,
              0.81 + 0.11 * v,
              0,
              0,
              colore,
            );
        }
        if (chiama || (u.grado >= 3 && r < 14))
          this.traccia.at(x, y + u.h + 1, z, 0, 1, 2, 1, 0, 0, colore);
      }
      if (aperto && ['zaino', 'pacco', 'fungo'].includes(tipo)) continue;
      const a = this.richiedi(u);
      a.base.at(x, y, z, yaw);
      this.ombra.at(x, y + 0.031, z, yaw, u.w * 1.42, 1, u.d * 1.33);
      if (a.lid) {
        const [dx, dy, dz, modalita] = a.perno;
        const l = aperto ? min(1, max(0, (t - aperto) * 2.413)) : 0;
        const rad = (rotto ? 0.23 : 1.71) * l * (2 - l);
        const anta = modalita === 'anta';
        a.lid.at(
          x + dx * cos(yaw) + dz * sin(yaw),
          y + dy,
          z - dx * sin(yaw) + dz * cos(yaw),
          yaw - (anta ? rad : 0),
          1,
          1,
          1,
          anta ? 0 : -rad,
        );
      }
    }
    for (const b of this.batch) b.flush();
  }
}
