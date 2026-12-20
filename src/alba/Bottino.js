import { TIPI, FORME } from './Nascondigli.js';
import { ATTIVITA } from './Occasioni.js';
const { round, max } = Math;
const cento = (n) => round(n * 100);
const pos = (q) => [cento(q.x), cento(q.y), cento(q.z), q.layer, cento(q.yaw || 0)];
const luogo = ([x, y, z, layer, yaw]) => ({ x: x / 100, y: y / 100, z: z / 100, layer, yaw: yaw / 100 });
// Al primo ingresso il server fissa anche le posizioni delle casse. Il seed
// da solo non basta se un giocatore entra dopo la distruzione di una porta.
export function inviaTesori(t, last, full, n) {
  if (!full && n % 6 !== 0) return;
  const dati = [],
    chiusi = [],
    visti = [];
  for (const o of t.lista) {
    const key = 'cassa' + o.serial;
    const b = [o.serial, round(o.aperto * 1000), o.rotto ? 1 : 0, cento(o.segnale)];
    const stato = b.join();
    const prima = last.get(key);
    visti.push(o.serial);
    if (!full && prima === stato) continue;
    last.set(key, stato);
    if (full || !prima) b.push(FORME[o.tipo].i, ...pos(o), +!!o.evento);
    dati.push(b);
  }
  const prima = last.get('casse') || [];
  if (prima.length !== visti.length || prima.at(-1) !== visti.at(-1)) {
    const adesso = new Set(visti);
    for (const id of prima)
      if (!adesso.has(id)) {
        last.delete('cassa' + id);
        chiusi.push(id);
      }
    last.set('casse', visti);
  }
  const m = t.missione;
  const a = m
    ? [
        m.id,
        m.serial,
        cento(m.fine),
        pos(m.p),
        m.stadio,
        round(m.tempo * 10),
        m.cassa || 0,
        m.gruppo,
        round(m.hp),
        m.base ? pos(m.base) : 0,
        m.guida ?? -1,
      ]
    : 0;
  const k = JSON.stringify(a),
    cambia = k !== last.get('incarico');
  if (cambia) last.set('incarico', k);
  if (!dati.length && !chiusi.length && !cambia && !full) return;
  return [dati, chiusi, a, full && t.uscita ? pos(t.uscita) : 0];
}
export function riceviTesori(t, m) {
  t.t = m.seconds ?? m.time;
  if (!m.fiera) return;
  const [dati, chiusi, incarico, uscita] = m.fiera;
  if (uscita) t.uscita = luogo(uscita);
  const ids = m.full ? new Set(dati.map((a) => a[0])) : null;
  if (ids || chiusi.length)
    for (let i = t.lista.length - 1; i >= 0; i--) {
      const o = t.lista[i];
      if (ids ? !ids.has(o.serial) : chiusi.includes(o.serial)) t.togli(o);
    }
  const index = new Map(t.lista.map((o) => [o.serial, o]));
  for (const [serial, aperto, rotto, segnale, i, ...p] of dati) {
    let o = index.get(serial);
    if (!o && i != null) o = t.aggiungi({ ...luogo(p), tipo: TIPI[i].id, evento: !!p[5] }, serial);
    if (!o) continue;
    o.aperto = aperto / 1000;
    o.rotto = !!rotto;
    o.segnale = segnale / 100;
  }
  let a = null;
  if (incarico) {
    const [id, serial, fine, p, stadio, tempo, cassa, gruppo, hp, base, guida] = incarico;
    a = {
      id,
      serial,
      fine: fine / 100,
      p: luogo(p),
      stadio,
      tempo: tempo / 10,
      cassa,
      gruppo,
      hp,
      base: base ? luogo(base) : null,
      guida,
      prompt: ATTIVITA[id].prompt,
    };
  }
  t.occasioni.attuale = a;
  for (const o of t.e.lista) o.evento = !!a?.gruppo.includes(o.serial);
}
