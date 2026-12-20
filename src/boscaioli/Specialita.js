import { NOMI } from './Nomi.js';
import { xyz, dist } from './Posti.js';
import { guarda } from './Sentieri.js';
const { max, min, round, abs } = Math;
export const valido = (a, o) =>
  a.layer === o.layer && !a.dead && !a.sospeso && !a.downUntil && abs(a.y - o.y) < 2.44;
export function presenti(c, o, r) {
  const d = c.combat.prodigi;
  return c.game.zombies.actors
    .filter((a) => valido(a, o) && dist(a, o) < r && d.linea(o.x, o.y + 0.83, o.z, a, r + 0.4))
    .sort((a, b) => dist(a, o) - dist(b, o));
}
function ferisci(c, o, a, n, spinta = 1) {
  if (!valido(a, o)) return;
  const dir = c.combat.prodigi.dir.set(a.x - o.x, 0, a.z - o.z).normalize();
  const danno = round(n * (1 + min(2.15, c.run.level * 0.025)));
  c.game.zombies.limbs.apply(a, danno, 1, { area: true, dir, push: spinta });
  if (a.dead) o.uccisi++;
}
function scarica(c, o, r, n, lim = 64, stun = 0, push = 1) {
  const lista = presenti(c, o, r).slice(0, lim);
  for (const a of lista) {
    if (stun) a.stun = max(a.stun || 0, stun * (a.boss ? 0.24 : 1));
    ferisci(c, o, a, n, push);
  }
  return lista;
}
export function ordinario(co, o, c, dt) {
  const p = c.player.s;
  o.fuoco -= dt;
  if (o.fuoco > 0 || o.edge || o.tempo > 0) return;
  const x = NOMI[o.id];
  const punta = x.carattere === 'punta',
    distanza = ['distanza', 'sciame', 'radio'].includes(x.carattere);
  const R = punta ? 3.65 : distanza ? 19 : o.id === 'cassano' ? 2.87 : 10.5;
  const lista = presenti(c, o, R);
  o.fuoco = 0.216;
  const a = lista[0];
  if (!a) return;
  guarda(o, a.x, a.z, 0.094);
  o.fuoco = punta ? 0.73 : 1.34 - 0.076 * x.grado;
  o.azione = o.id === 'cassano' ? 'morso' : 'colpo';
  o.tempo = 0.65;
  co.avvisa(o, 'colpo', -1, { punti: [xyz(a)] });
  co.dopo(o, 0.251, () => {
    if (o.stato !== 'attivo') return;
    for (const b of lista.slice(0, punta ? 3 : 1)) {
      if (valido(b, o) && dist(b, o) < R + 1 && c.combat.prodigi.linea(o.x, o.y + 0.82, o.z, b, R + 1.4))
        ferisci(c, o, b, (punta ? 48 : 28) + 6 * x.grado, punta ? 3 : 1);
    }
  });
}
// Le capacità sono chiamate nel contesto del giocatore che ha reclutato l'alleato.
// Anche i colpi differiti transitano dal sistema danni e attribuiscono EXP e crediti.
export function attiva(co, o, c) {
  const r = c.run,
    t = co.t,
    grado = NOMI[o.id].grado;
  let punti = [],
    tipo = o.id;
  const vicini = co.membri.filter((a) => a.active && a.s.layer === o.layer && dist(a.s, o) < 25);
  const gruppo = (fn) => {
    for (const a of vicini) fn(a.c.run, a);
  };
  const entrambi = co.lista.some(
    (a) => a.stato === 'attivo' && a.id === (o.id === 'pietro' ? 'camilla' : 'pietro'),
  );
  o.azione = 'dono';
  o.tempo = 1.31;
  o.uso++;
  switch (o.id) {
    case 'andrea':
      gruppo((r) => (r.corazza = min(r.corazza + 18, 500)));
      punti = scarica(c, o, 7, 31, 64, 0.57, 13);
      break;
    case 'camilla':
      gruppo((r) => r.heal(entrambi ? 48 : 24));
      punti = presenti(c, o, 11);
      for (const a of punti) a.honey = max(a.honey || 0, a.boss ? 1 : 4);
      break;
    case 'francesco':
      gruppo((r) => {
        r.timers.dash = 0;
        r.timers.burst = 0;
        r.dashes = r.dashMax;
      });
      punti = scarica(c, o, 19, 138, 7, 0.58, 3);
      break;
    case 'italo':
      o.sciame = t + 5;
      for (let i = 1; i <= 12; i++)
        co.dopo(o, 0.394 * i, () => {
          const a = presenti(c, o, 10)[i % 2] || presenti(c, o, 10)[0];
          if (a) ferisci(c, o, a, 51);
        });
      break;
    case 'leonardo':
      punti = scarica(c, o, 10, 19, 64, 2);
      break;
    case 'lorenzo': {
      const k = (Math.floor(co.rnd() * 3) + (o.ultima ?? 0) + 1) % 4;
      tipo = ['pizza', 'gelo', 'copie', 'festa'][k];
      o.ultima = k;
      if (!k) punti = scarica(c, o, 13, 155, 13, 1, 5);
      if (k === 1) {
        punti = presenti(c, o, 16);
        for (const a of punti) c.combat.prodigi.gela(a, 3.5);
      }
      if (k === 2) {
        o.copie = t + 6;
        o.ira = t + 6;
        for (let i = 0; i < 5; i++) co.dopo(o, i + 0.21, () => scarica(c, o, 14, 49, 3));
      }
      if (k === 3) co.exp(c, 85);
      break;
    }
    case 'matteo':
      punti = presenti(c, o, 32);
      for (const a of punti) c.combat.prodigi.gela(a, 4);
      gruppo((r) => r.freeRolls++);
      break;
    case 'anna':
      gruppo((r) => {
        r.heal(15);
        r.timer('grace', 2);
      });
      break;
    case 'cassano':
      co.indica(o, c, false);
      gruppo((r) => r.timer('fiuto', 2.6));
      o.azione = 'fiuto';
      o.tempo = 2.05;
      break;
    case 'ilaria':
      gruppo((r) => {
        r.heal(35);
        r.timers.frost = 0;
      });
      o.azione = 'aiuto';
      break;
    case 'elena':
      o.sotto = t + 6;
      break;
    case 'atleta':
      gruppo((r, a) => {
        r.timer('marathon', 5);
        a.s.stamina = 1;
      });
      break;
    case 'npc1':
      punti = presenti(c, o, 18)
        .filter((a) => (a.x - o.x) * Math.sin(o.yaw) + (a.z - o.z) * Math.cos(o.yaw) > 0.46 * dist(o, a))
        .slice(0, 5);
      for (const a of punti) {
        ferisci(c, o, a, 44, 8);
        a.stun = 1.9;
      }
      break;
    case 'npc2':
      o.ira = t + 5;
      break;
    case 'npc3':
      co.indica(o, c, true);
      break;
    case 'npc4':
      gruppo((r) => r.timer('segnale', 7));
      for (let j = 0; j < 3; j++)
        co.dopo(o, 0.32 * j, () => {
          const p = scarica(c, o, 20, 76, 5, 0.34);
          if (p.length) co.avvisa(o, 'tuono', -1, { punti: p.map(xyz) });
        });
      break;
    case 'niccolo':
      o.bonus = ['rapido', 'corsa', 'danni'][Math.floor(co.rnd() * 3)];
      o.brindisi = t + 8;
      tipo = o.bonus;
      break;
    case 'pietro':
      punti = scarica(c, o, 8, 91, 64, 1.61, 5);
      if (entrambi) co.dopo(o, 0.71, () => scarica(c, o, 8, 91, 64, 1.61, 5));
      o.azione = 'colpo';
      o.tempo = 0.66;
      break;
    case 'simone':
      gruppo((r, a) => {
        co.w.provviste.regala(a.s, o, 'officina', 1.25);
        r.timer('motore', 5);
      });
      break;
    case 'stefano':
      for (let i = 0; i < 3; i++)
        co.dopo(o, 0.12 + i * 0.44, () => {
          const a = presenti(c, o, 6.8);
          if (a[0]) guarda(o, a[0].x, a[0].z, 0.097);
          for (const z of a)
            if ((z.x - o.x) * Math.sin(o.yaw) + (z.z - o.z) * Math.cos(o.yaw) > -0.22 * dist(z, o))
              ferisci(c, o, z, 85, 3);
          o.azione = 'colpo';
          o.tempo = 0.66;
        });
      break;
    case 'tiziano':
      gruppo((r) => {
        r.idromiele = (r.idromiele || 0) + 1;
        r.heal(12);
      });
      break;
  }
  co.avvisa(o, 'dono', o.uso === 1 || o.uso % 4 === 0 ? 1 : -1, {
    speciale: tipo,
    punti: punti.slice(0, 10).map(xyz),
  });
  o.carica = NOMI[o.id].tempo;
}
export function benefici(co) {
  const alleati = co.lista.filter((q) => q.stato === 'attivo');
  for (const a of co.membri) {
    if (!a.active) continue;
    const r = a.c.run,
      bonus = {};
    for (const o of alleati) {
      const x = NOMI[o.id];
      for (const k in x.bonus) bonus[k] = (bonus[k] || 0) + x.bonus[k];
      if (o.brindisi > co.t) bonus[o.bonus] = (bonus[o.bonus] || 0) + 0.4;
      if (o.sotto > co.t && a.s.layer === o.layer && dist(o, a.s) < 5) bonus.riparo = true;
    }
    bonus.difesa = min(0.72, bonus.difesa || 0);
    r.aiuto = bonus;
    r.powers.bonus = (bonus.fortuna || 0) * 0.15;
  }
}
