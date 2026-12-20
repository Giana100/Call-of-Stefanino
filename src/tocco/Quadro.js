import { adattaScheda } from './Spazio.js';
import { icona } from '../dispensa/Cintura.js';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
import { RARITIES } from '../sistemi/bilanciamento.js';
import { TRAMONTO, orologio } from '../alba/Tempo.js';

const $ = (id) => document.getElementById(id);
const { abs, min, max, ceil, round, PI, cos, sin, hypot } = Math;
const scrivi = (n, s) => {
  if (n.textContent !== s) n.textContent = s;
};
const acceso = (n, b) => {
  if (n.hidden === !!b) n.hidden = !b;
};
const barra = (n, v) => (n.style.transform = 'scaleX(' + max(0, min(1, v)) + ')');
const abbrevia = (w) =>
  w.name
    .replace('Mitragliatrice a Uvetta', 'Uvetta')
    .replace(/^(.+?)(?: del | della | alla | di | con ).+$/, '$1');
export const schermo = `<section id="quadroTouch" aria-label="Stato">
 <div id="valoriTouch"><div><b id="hpTouch"></b><i id="lvTouch"></i></div><div class="lineaTouch"><i></i></div><span id="soldiTouch"></span></div>
 <div id="tempoTouch"><b></b><span></span></div>
 <div id="expTouch"><span></span><div class="lineaTouch"><i></i></div></div>
 <div id="ruotaTouch" hidden>Ruota il telefono per vedere meglio</div>
</section>`;

// La bussola di base indica soltanto compagni, destinazioni e strade.
// I nemici restano una ricompensa dei servizi radar del paese.
function carta(c, s, el) {
  const g = el.getContext('2d'),
    r = 92;
  const radar = $('scopeMap');
  if (!radar.hidden) {
    g.clearRect(0, 0, r * 2, r * 2);
    g.drawImage(radar, 0, 0, 366, 366, 0, 0, 184, 184);
    g.drawImage(radar, 60, 366, 246, 48, 26, 154, 132, 26);
    return;
  }
  g.fillStyle = '#162726';
  g.fillRect(0, 0, 184, 184);
  const map = $('mapImg'),
    u = 1.46,
    si = sin(s.yaw),
    co = cos(s.yaw);
  g.save();
  g.translate(r, r);
  if (s.layer < 0) c.atlas.underground(g, u, s, s.yaw);
  else if (map.naturalWidth) {
    g.save();
    g.rotate(-s.yaw);
    g.globalAlpha = 0.89;
    const dx = ((s.x + 1000) * map.naturalWidth) / 2000,
      dz = ((s.z + 850) * map.naturalHeight) / 1800;
    const w = map.naturalWidth * 0.05,
      h = map.naturalHeight / 18;
    g.drawImage(map, dx - w, dz - h, w * 2, h * 2, -u * 100, -u * 100, u * 200, u * 200);
    g.restore();
  }
  g.beginPath();
  g.arc(0, 0, 76, -PI * 0.65, -PI * 0.35);
  g.lineTo(0, 0);
  g.closePath();
  g.fillStyle = '#fffae940';
  g.fill();
  g.lineWidth = 2.2;
  g.strokeStyle = '#10201f';
  function punto(o, col, lato = 5, forza = false) {
    const x = (o.x - s.x) * u,
      z = (o.z - s.z) * u;
    const d = hypot(x, z);
    if (d > 78 && !forza) return;
    const k = min(1, 78 / (d || 1));
    g.beginPath();
    g.arc(k * (co * x + si * z), k * (-si * x + co * z), lato, 0, 2 * PI);
    g.fillStyle = col;
    g.fill();
    g.stroke();
  }
  if (c.fiera?.dest) punto(c.fiera.dest, '#ffc354', 7, true);
  for (const o of c.bosco.attivi) punto(o, '#c5fa8c', 4.5, true);
  if (c.coop)
    for (const a of c.coop.members.values()) {
      const q = a.last;
      if (q && q.id !== c.coop.net.me && q.life !== 'dead')
        punto(q, q.life === 'up' ? '#71deff' : '#ff8076', 6, true);
    }
  g.fillStyle = '#fffde5';
  g.font = 'bold 21px sans-serif';
  g.textAlign = 'center';
  g.strokeText('N', -si * 71, -co * 71 + 8);
  g.fillText('N', -si * 71, -co * 71 + 8);
  g.beginPath();
  g.moveTo(0, -15);
  g.lineTo(-10, 11);
  g.lineTo(0, 7);
  g.lineTo(10, 11);
  g.closePath();
  g.fillStyle = '#ffbf50';
  g.fill();
  g.stroke();
  g.restore();
}

function tasche(t, c, s) {
  const l = c.loadout;
  for (let j = 0; j < 4; j++) {
    const gran = j >= 2;
    const n = gran ? t['g' + (j - 2)] : j ? t.two : t.one;
    const id = gran ? l.granate[j - 2] : l.items[j],
      w = id != null ? EQUIPMENT[id] : null;
    const attivo = !!w && (gran ? j - 2 === l.selezione : id === s.weapon);
    n.classList.toggle('inUso', attivo);
    n.classList.toggle('vuoto', !w);
    if (n.oggetto !== id || !n.dataset.fatto) {
      n.dataset.fatto = '1';
      n.oggetto = id;
      n.style.setProperty(
        '--rango',
        w ? RARITIES[l.levels.get(id) ?? w.rarity]?.color || '#fdf9e4' : '#dce4d7',
      );
      n.children[1].innerHTML = gran && w ? icona(w) : w ? abbrevia(w) : '–';
      n.setAttribute('aria-label', w ? w.name : gran ? 'Granata vuota' : 'Arma vuota');
    }
    if (gran) continue;
    const testo = !w
      ? ''
      : attivo && s.reload >= 0
        ? '↻ ' + round(s.reload * 100) + '%'
        : w.renewable === false && !w.oneUse
          ? w.key === 'parmigiano'
            ? ceil(s.shield) + ' PV'
            : '∞'
          : String(s.mag[id] ?? 0) +
            (w.oneUse ? '' : ' / ' + (c.run.timers.energy ? '∞' : l.reserve[id] || 0));
    scrivi(n.lastElementChild, testo);
  }
}

export function aggiornaTocco(h, s) {
  const { c, tasti: t } = h;
  const r = c.run,
    v = c.coop?.me;
  const aiuto = v && v.life !== 'up';
  const libero = !aiuto && !v?.help && !v?.carry && !s.climbing;
  const w = EQUIPMENT[s.weapon],
    q = h.azione();
  acceso(t.interact, !!q);
  acceso(t.alt, !!q?.alt);
  if (q) scrivi(t.interact.lastElementChild, q.testo);
  if (q?.alt) scrivi(t.alt.lastElementChild, q.alt);
  t.interact.classList.toggle('soccorso', q?.tipo === 'soccorso');
  acceso(t.sprint, h.config.blocco && libero);
  acceso(t.pin, c.coop && v?.life !== 'dead');
  acceso(t.grenade, libero && c.loadout.selezionata != null);
  acceso(t.dash, libero && r.dashMax);
  if (r.dashMax) {
    scrivi(t.dash.lastElementChild, r.dashes > 0 ? String(r.dashes) : ceil(r.timers.dash || 0) + 's');
    t.dash.classList.toggle('esaurito', !r.dashes);
  }
  acceso(t.stick, v?.life !== 'dead' && !v?.carriedBy);
  for (const k of ['aim', 'fire', 'melee', 'crouch']) acceso(t[k], libero);
  acceso(t.jump, libero || s.climbing);
  acceso(t.reload, libero && (w.renewable !== false || w.key === 'comune'));
  t.reload.classList.toggle('esaurito', s.reload >= 0 || (!s.ammo && !c.loadout.reserve[s.weapon]));
  t.crouch.classList.toggle('bloccato', !!s.posture);
  t.aim.classList.toggle('bloccato', s.ads > 0.48 || s.guarding);
  t.fire.classList.toggle('bloccato', h.ui.auto());
  if (!h.dita.leva) t.stick.classList.toggle('stanco', s.stamina <= 0.1);
  barra(t.stick.lastElementChild.firstElementChild, s.stamina);
  acceso(t.cards, r.hand && !aiuto && h.rapide.box.hidden);
  if (r.hand) scrivi(t.cards.lastElementChild, 'Potere  +' + Math.max(1, r.pending.length));
  const vita = max(0, ceil(r.hp));
  scrivi($('hpTouch'), '✚ ' + vita);
  barra($('valoriTouch').querySelector('.lineaTouch i'), vita / r.maxHp);
  $('valoriTouch').classList.toggle('ferito', vita / r.maxHp < 0.36);
  scrivi($('lvTouch'), r.night ? 'LV ' + r.level : '');
  scrivi(
    $('soldiTouch'),
    Math.floor(r.economy.balance) +
      ' S' +
      (r.lives ? '  ✚ ' + r.lives : '') +
      (r.night ? '  /  ' + c.game.state.active + ' Z' : ''),
  );
  const orologioT = $('tempoTouch'),
    st = c.game.state;
  scrivi(orologioT.firstElementChild, orologio(r.night ? st.seconds : s.time));
  scrivi(orologioT.lastElementChild, r.night ? TRAMONTO[st.chapter]?.name || 'Luco' : 'Esplorazione');
  acceso($('expTouch'), r.night);
  if (r.night) {
    scrivi($('expTouch').firstElementChild, r.xp + ' / ' + r.threshold + ' EXP');
    barra($('expTouch').querySelector('i'), r.xp / r.threshold);
  }
  carta(c, s, $('mappaTouch'));
  tasche(t, c, s);
  adattaScheda(h);
}
