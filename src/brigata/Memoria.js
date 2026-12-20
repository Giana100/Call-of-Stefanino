import {
  V,
  P,
  centro,
  attivo,
  ricordo,
  riporta,
  quant,
  ferma,
  libera,
  vivo,
  faccia,
  posa,
} from './Piazza.js';
import { alleato } from './Incontro.js';
const { min, max, abs, hypot } = Math;
const alto = V(0, 1, 0);
function pagine(b) {
  const d = b.d;
  d.scatti = b.album.map((f) => [f.id, f.bordi.length, f.bordi.filter((r) => r.via).length]);
  const f = b.album.find((f) => f.id === d.scelta) ?? b.album.at(-1);
  if (!f) {
    delete d.carta;
    delete d.scelta;
    return;
  }
  d.scelta = f.id;
  d.carta = [f.id, f.bordi.map((r) => [r.u, r.v, r.d, r.dati.skin, +!!r.via, r.dati.name])];
  d.taglio = f.bordi.findIndex((r) => !r.via);
}
export function scatta(b, ray, s, w) {
  const dir = ray.direction,
    dx = V().crossVectors(dir, alto).normalize(),
    dy = V().crossVectors(dx, dir).normalize();
  const bordi = [];
  for (const a of b.z.actors) {
    if (a.dead || a.regia || a.downUntil) continue;
    const d = centro(a).sub(ray.origin),
      z = d.dot(dir);
    if (z < 0.22 || z > w.range) continue;
    const u = 0.5 + d.dot(dx) / (z * 1.52),
      v = 0.5 - d.dot(dy) / (z * 1.19);
    if (u < 0.015 || u > 0.985 || v < 0 || v > 1 || !b.visibile(ray.origin, a)) continue;
    bordi.push({
      a,
      u: quant(u),
      v: quant(v),
      d: quant(min(0.86, (1.47 * a.scale) / z)),
      dati: ricordo(a),
      via: false,
    });
  }
  bordi.sort((a, b) => hypot(a.u - 0.5, a.v - 0.5) - hypot(b.u - 0.5, b.v - 0.5));
  const id = (b.d.foto || 0) + 1;
  b.d.foto = id;
  b.d.scelta = id;
  b.album.push({ id, bordi });
  if (b.album.length > 16) b.album.shift();
  pagine(b);
  b.crea('lampo', ray.at(0.75, V()), 0.34, null, { info: id });
  b.dica(
    bordi.length
      ? 'Negativo n. ' + id + ' · ' + bordi.length + ' inquadrati'
      : 'Negativo n. ' + id + ' · Paesaggio',
  );
}
export function strappa(b) {
  const f = b.album.find((f) => f.id === b.d.scelta);
  const r = f?.bordi.find((r) => !r.via && attivo(r.a, r.dati.serial) && !r.a.regia);
  if (!r) {
    b.dica('Nessuna figura da strappare. Sfoglia l’album o scatta.');
    return;
  }
  const a = r.a;
  r.via = true;
  b.crea('strappo', centro(a), 0.77, null, { info: a.skin });
  b.cancella(a, b.w);
  pagine(b);
  b.d.strappo = (b.d.strappo || 0) + 1;
  return 0.47;
}
export function sfoglia(b, ricomponi) {
  const d = b.d;
  if (!b.album.length) return;
  if (!ricomponi) {
    const i = b.album.findIndex((f) => f.id === d.scelta);
    d.scelta = b.album[(i + b.album.length - 1) % b.album.length].id;
    pagine(b);
    return;
  }
  let n = 0;
  for (const f of b.album)
    for (const r of f.bordi)
      if (r.via) {
        if (b.m.ritorni.some((v) => v.dati.serial === r.dati.serial)) continue;
        const a = riporta(b, r.dati);
        if (a) {
          a.ricomposto = true;
          r.a = a;
          r.dati = ricordo(a);
          r.via = false;
          n++;
          b.crea('riappare', centro(a), 0.84);
        } else {
          b.m.ritorni.push({ al: b.c.game.state.seconds, dati: r.dati, foto: true });
          r.via = false;
          n++;
        }
      }
  if (n) b.dica('Nastro adesivo · ' + n + ' ritorni indesiderati');
  pagine(b);
}
function occupa(b, ray, w, dt) {
  const d = b.d;
  const a = b.bersaglio(ray, w.range, 0.057)?.actor;
  if (!a || a.regia) {
    d.possesso = 0;
    b.pratica = null;
    return;
  }
  if (b.pratica?.id !== a.serialNo) b.pratica = { id: a.serialNo, t: 0 };
  const o = b.pratica;
  o.t += dt;
  d.possesso = quant(o.t);
  if (o.t >= 5 && !a.disarmato) {
    a.disarmato = true;
    d.arma = a.ability || a.name;
    d.potenza = min(128, 26 + (a.boss ? 62 : 0) + a.danger * 2);
    b.punto(a, 'Atto I · Arma acquisita');
    b.crea('rogito', centro(a), 1.3, null, { info: 1 });
  }
  if (o.t >= 10 && !a.espropriato) {
    a.espropriato = true;
    const spessore = max(40, Math.round(175 * a.armor));
    d.armatura = (d.armatura || 0) + spessore;
    b.c.run.corazza = (b.c.run.corazza || 0) + spessore;
    a.piastre = a.armor = 0;
    b.punto(a, 'Atto II · Armatura +' + spessore);
    b.crea('rogito', centro(a), 1.3, null, { info: 2 });
  }
  if (o.t + 1e-7 >= 20) {
    alleato(b, a, w);
    b.pratica = null;
    d.possesso = 0;
  }
}
export function intimazione(b, ray, s, w, power, muzzle) {
  const d = b.d;
  return b.combat.direct(
    ray,
    w.range,
    w,
    power + (d.potenza || 0),
    { push: d.arma ? 8 : 3, stun: d.arma ? 0.75 : 0.11 },
    muzzle,
    d.arma ? 2 : 1,
  );
}
// L'epoca passata è una seconda linea temporale simulata. Il suo abitante
// condivide la posizione del bersaglio ma ha tipo, età e identità propri.
function paradosso(b, ray, w) {
  const hit = b.bersaglio(ray, w.range, 0.036);
  const a = hit?.actor;
  if (!a || a.regia || a.ritorno > b.combat.elapsed) return;
  const passato = {
    ...ricordo(a),
    boss: false,
    type: (a.type + 3) % 5,
    skin: (a.skin + 1) % 5,
    style: (a.style + 3) % 7,
    danger: max(1, a.danger - 3),
    maxHp: 42,
    scale: 0.98,
  };
  const q = b.crea(
    'retro',
    P(a),
    3,
    (q) => {
      if (!vivo(q)) q.fine = true;
      else b.d.finestra = quant(max(0, 3 - q.t));
    },
    { info: [a.scale, passato.skin, 1164, a.type, a.style, a.skin], vitaPrima: a.hp, passato, yaw: a.yaw },
  );
  if (!ferma(q, a)) {
    q.fine = true;
    return;
  }
  a.sospeso = true;
  a.hp = 0;
  b.fantasma = q;
  b.d.finestra = 3;
  q.chiudi = () => {
    b.fantasma = null;
    b.d.finestra = 0;
    if (!vivo(q)) return;
    a.hp = q.vitaPrima;
    a.sospeso = false;
    if (q.annulla) return;
    a.yaw = Math.atan2(b.s.x - a.x, b.s.z - a.z);
    a.cool = 0.95;
    a.stun = 0.85;
    a.ritorno = b.combat.elapsed + 1.26;
    b.punto(a, 'Oh, allora?', 0xffc885);
    b.crea('riappare', centro(a), 0.76);
  };
}
export function conferma(b, ray, s, w, power, muzzle) {
  const q = b.fantasma;
  if (!q || q.fine || !vivo(q)) return b.combat.direct(ray, w.range, w, power, { push: 4 }, muzzle);
  const hit = b.bersaglio(ray, w.range, 0.082);
  if (hit?.actor !== q.attore) {
    b.m.chiudi(q);
    return b.combat.direct(ray, w.range, w, power, { push: 4 }, muzzle);
  }
  const a = q.attore;
  a.hp = q.vitaPrima;
  a.sospeso = false;
  libera(q);
  q.chiudi = null;
  q.fine = true;
  b.d.finestra = 0;
  b.fantasma = null;
  b.cancella(a, w);
  b.traccia(muzzle, hit.point, w);
  const end = centro(a);
  b.crea('ieri', P(q), 1.59, null, { info: q.info, yaw: q.yaw });
  b.battuta(P(q, 2.54), '−1.164 giorni', 0xb499f9);
  b.crea(
    'ritorno',
    end,
    2.45,
    (q) => {
      if (q.t < 0.31) return;
      const passato = riporta(b, q.era);
      if (!passato) return;
      b.traccia(end, muzzle, w);
      b.cancella(passato, w);
      q.fine = true;
      b.d.passato = (b.d.passato || 0) + 1;
    },
    { era: q.passato },
  );
  return hit;
}
export function aggiornaMira(b, dt, s, w, possibile) {
  if (possibile && s.ads > 0.78 && s.reload < 0) {
    if (w.key === 'usucapione') return occupa(b, b.mira(), w, dt);
    if (w.key === 'retro' && !b.fantasma) paradosso(b, b.mira(), w);
  }
  if (b.pratica) {
    b.pratica = null;
    b.d.possesso = 0;
  }
}
