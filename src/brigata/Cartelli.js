import { Vector3 } from 'three';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
import { GUARNIZIONI, VOTI } from './Registro.js';
const { min, max, round, floor, cos, sin } = Math;
const vista = new Vector3();
const element = (p, k, cls = '') => {
  const el = document.createElement(k);
  el.className = cls;
  p.append(el);
  return el;
};
function scrivi(el, t) {
  if (el.textContent !== t) el.textContent = t;
}
function contatore(k, d, s, c) {
  switch (k) {
    case 'meganavi':
      return s.reload > 0
        ? '$ python3 notifiche.py  ' + floor(s.reload * 100) + '%'
        : 'Portacontainer   ' + (d.navi || 0) + ' / 150';
    case 'dado':
      return d.dado
        ? 'D20    ' +
            d.dado +
            '   ·   ' +
            (d.dado === 20
              ? 'Fuori copione'
              : d.dado > 15
                ? 'Critico'
                : d.dado === 15
                  ? 'Il babbo'
                  : d.dado > 5
                    ? 'Colpo normale'
                    : d.dado > 1
                      ? 'BANG!'
                      : 'Colpo inverso')
        : 'D20    /    Tira il dado';
    case 'divano':
      return s.alt ? 'Di taglio  ·  90°' : 'Tieni il secondario per le porte';
    case 'mimetico':
      return 'Secondario   /   Richiama i camaleonti';
    case 'teseo':
      return d.barca === 9 ? '9 sì, 0 no   /   Fuoco di bordata' : 'Cantiere   ' + (d.barca || 0) + ' / 9';
    case 'nofly':
      return 'Secondario   /   Trampolino';
    case 'comune':
      return d.ticket
        ? 'Pratica aperta   /   45 giorni lavorativi'
        : s.ammo
          ? 'Lampioni accesi   ' + s.ammo
          : 'R   /   Scrivi al Comune';
    case 'cinghiale':
      return 'Silenzioso  ·  Attenzione ai tortelli';
    case 'yogurt':
      return GUARNIZIONI[d.yogurt || 0] + '   /   Secondario per cambiare';
    case 'usucapione':
      return d.possesso
        ? d.possesso.toFixed(1) +
            ' s   /   ' +
            (d.possesso < 5 ? '5 s · Arma' : d.possesso < 10 ? '10 s · Armatura' : '20 s · Alleato')
        : 'Tieni nel mirino   /   5 · 10 · 20 s';
    case 'foto':
      return 'Album   ' + (d.scatti?.length || 0) + ' / 16    ·    P sfoglia';
    case 'quattordici':
      return 'Porzioni servite   ' + (d.tortelli || 0) + ' / 14';
    case 'tornio':
      return d.giri
        ? d.giri + ' giri/min   ·   Rilascia per lanciare'
        : 'Tieni premuto vicino a un infetto';
    case 'nonci':
      return 'Invito singolo   /   Risposta automatica';
    case 'undici':
      return d.dente ? 'Un dente in meno   ·   Portata 50%' : 'Secondario   /   Mangia metà';
    case 'fune':
      return d.gancio ? 'Aggancia il secondo sfidante' : 'Aggancia il primo sfidante';
    case 'pinguino':
      return 'Prossima fermata   /   Poggio di Luco';
    case 'proloco':
      return d.santino ? 'Divina Pastora   /   Precisione ×10' : 'Secondario   /   Piega il santino';
    case 'sondaggio':
      return 'Una testa, un voto   /   Tasti 1–5';
    case 'retro':
      return d.finestra
        ? 'Giustifica il colpo    ' + d.finestra.toFixed(1) + ' s'
        : 'Mira   /   −1.164 giorni';
    default:
      return '';
  }
}
export class Cartelli {
  constructor(c) {
    this.c = c;
    this.album = new Map();
    this.targhe = [];
    const parent = typeof document !== 'undefined' && document.getElementById('hud');
    if (!parent) return;
    this.area = element(parent, 'div', 'compagnia13');
    this.stato = element(this.area, 'div', 'marchio13');
    this.scheda = element(this.area, 'div', 'scheda13');
    this.titolo = element(this.scheda, 'strong');
    this.domanda = element(this.scheda, 'p');
    this.domanda.textContent = 'Che si fa di questo coglione?';
    this.righe = VOTI.map((line, i) => {
      const l = element(this.scheda, 'div');
      l.setAttribute('role', 'button');
      l.onclick = () => {
        const urna = c.game.piazza?.proposte;
        if (!urna || !c.controlli?.gioco) return;
        if (c.coop) c.coop.host.act('voto', { urna: urna.id, scelta: i });
        else c.game.piazza.vota(0, urna.id, i);
        urna.scelto = i;
      };
      element(l, 'kbd').textContent = String(i + 1);
      element(l, 'span').textContent = line;
      return [l, element(l, 'b')];
    });
    this.scatti = element(this.area, 'div', 'polaroid13');
    this.foto = element(this.scatti, 'canvas');
    this.foto.width = 416;
    this.foto.height = 326;
    this.did = element(this.scatti, 'b');
    element(this.scatti, 'small').textContent = 'Secondario strappa  ·  P + secondario ricompone';
    this.nebbia = element(this.area, 'div', 'nebbia13');
    this.flash = element(this.area, 'div', 'flash13');
  }
  reset() {
    this.album.clear();
    this.last = '';
    this.usati = 0;
    this.lampo = 0;
    if (this.area) this.area.hidden = true;
    if (this.c.engine.scene?.userData) delete this.c.engine.scene.userData.istantanea;
  }
  // Il canvas WebGL è letto soltanto allo scatto, dopo il mondo e prima
  // delle mani. Nessuna immagine passa attraverso il server della partita.
  prepara(n) {
    if (!this.area) return;
    const u = this.c.engine.scene.userData;
    u.istantanea = (src, cam) => {
      delete u.istantanea;
      const c = document.createElement('canvas');
      c.width = 416;
      c.height = 326;
      const ctx = c.getContext('2d', { alpha: false }),
        a = src.width,
        b = src.height;
      const y = (b * 0.5) / Math.tan((cam.fov * Math.PI) / 360);
      const w = y * 1.52,
        h = y * 1.19;
      ctx.fillStyle = '#433328';
      ctx.fillRect(0, 0, 416, 326);
      ctx.drawImage(src, (a - w) * 0.5, (b - h) * 0.5, w, h, 0, 0, 416, 326);
      this.album.set(n, c);
      while (this.album.size > 16) this.album.delete(this.album.keys().next().value);
      this.last = '';
      this.lampo = 1;
    };
  }
  stampa(d) {
    const [id, bordi] = d.carta;
    const firma = id + '-' + d.strappo + '-' + d.taglio + '-' + bordi.filter((x) => x[4]).length;
    if (this.last === firma) return;
    this.last = firma;
    const ctx = this.foto.getContext('2d');
    const img = this.album.get(id);
    ctx.fillStyle = '#454440';
    ctx.fillRect(0, 0, 416, 326);
    if (img) ctx.drawImage(img, 0, 0);
    for (const [i, [u, v, h, skin, via]] of bordi.entries()) {
      const x = u * 416,
        y = v * 326,
        r = max(11, h * 98);
      if (via) {
        ctx.beginPath();
        for (let j = 0; j < 28; j++) {
          const a = (j * Math.PI) / 14;
          ctx.lineTo(
            x + r * (0.62 + 0.1 * sin(3 * j)) * cos(a),
            y + r * (1.67 + 0.16 * cos(9 * j)) * sin(a),
          );
        }
        ctx.closePath();
        ctx.fillStyle = '#221b16';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#e6d9be';
        ctx.stroke();
      } else if (!img || i === d.taglio) {
        ctx.strokeStyle = i === d.taglio ? '#ffcc45' : '#fff7d9';
        ctx.lineWidth = 3;
        ctx.strokeRect(x - r * 0.63, y - r * 1.55, r * 1.26, r * 3.1);
      }
    }
    const nome = bordi[d.taglio]?.[5];
    scrivi(
      this.did,
      'N° ' + id + '   •   ' + (nome || (!bordi.length ? 'Luco di Mugello' : 'Archivio 2011')),
    );
  }
  inizia(s, piazza, cam, battle) {
    if (!this.area) return;
    this.cam = cam;
    this.usati = 0;
    const tool = EQUIPMENT[s.weapon],
      d = s.gruppo || {},
      urna = piazza?.proposte;
    const vista = tool?.gruppo;
    this.area.hidden = !(vista || urna || piazza?.azioni.length || d.accecato > 0 || this.lampo > 0.01);
    if (this.area.hidden) return;
    this.stato.hidden = !vista;
    if (vista) scrivi(this.stato, contatore(tool.key, d, s));
    this.scheda.hidden = !urna;
    if (urna) {
      const info = urna.info;
      scrivi(this.titolo, 'Sondaggio ' + info[5] + '   /   ' + max(0, 5 - urna.t).toFixed(1) + ' s');
      for (let [i, [el, n]] of this.righe.entries()) {
        el.classList.toggle('scelto', i === urna.scelto);
        scrivi(n, '' + info[i]);
      }
    }
    this.scatti.hidden = !d.carta || tool?.key !== 'foto' || !!urna;
    if (!this.scatti.hidden) this.stampa(d);
    this.nebbia.hidden = !(d.accecato > 0);
    this.flash.hidden = this.lampo < 0.01;
    if (!this.flash.hidden)
      this.flash.style.opacity =
        0.69 * this.lampo * (this.c.opt.lampi ?? 1) * (this.c.opt.riduci ? 0.256 : 1);
  }
  dici(x, y, z, line, color, scale = 1) {
    if (!this.area || this.usati >= 18) return;
    vista.set(x, y, z);
    const l = vista.distanceToSquared(this.cam.position);
    if (l > 4100) return;
    vista.project(this.cam);
    if (vista.z < -1 || vista.z > 1 || Math.abs(vista.x) > 1.08 || Math.abs(vista.y) > 1.08) return;
    const el = (this.targhe[this.usati++] ??= element(this.area, 'span', 'fumetto13'));
    el.hidden = false;
    scrivi(el, line);
    el.style.color = '#' + color.toString(16).padStart(6, '0');
    el.style.left = (50 + 50 * vista.x).toFixed(2) + '%';
    el.style.top = (50 - 50 * vista.y).toFixed(2) + '%';
    el.style.transform =
      'translate(-50%,-100%) scale(' + max(0.54, min(1.3, scale * (1.19 - l * 0.00025))).toFixed(3) + ')';
  }
  fine() {
    for (let i = this.usati; i < this.targhe.length; i++) this.targhe[i].hidden = true;
  }
}
