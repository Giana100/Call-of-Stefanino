import { NOMI, indizio } from '../boscaioli/Nomi.js';
import { FORME } from '../alba/Nascondigli.js';

export function contesto(c, s, extra = '') {
  const q = c.interactions.near;
  const v = c.coop?.me;
  if (v?.life === 'dead') return { tipo: 'osserva', testo: 'Visuale →', alt: '← Visuale' };
  if (v?.life === 'down') return v.carriedBy ? null : { testo: 'Chiama aiuto' };
  if (v?.carry) return { tipo: 'posa', testo: 'Posa a terra' };
  if (v?.help || c.coop?.you.hint)
    return { tipo: 'soccorso', testo: v?.help ? 'Tieni premuto' : 'Rianima • tieni', alt: 'Trasporta' };
  if (s.action || s.rapida || s.vault > 0 || s.swap > 0.01) return null;
  if (q?.compagno) {
    const o = q.compagno;
    const risposte = o.requisito === 'quiz' && !o.esito ? indizio[o.id] : null;
    if (risposte) return { tipo: 'quiz', testo: risposte[1], alt: risposte[2], o };
    return { testo: (o.esito || o.requisito === 'libero' ? 'Recluta ' : 'Aiuta ') + NOMI[o.id].nome };
  }
  if (q?.loot) {
    const scambia = q.loot.granata
      ? c.loadout.granate.filter((k) => k != null).length >= 2
      : c.loadout.items.filter((k) => k != null).length >= 2;
    return { testo: !q.loot.open ? 'Apri' : scambia ? 'Scambia' : 'Raccogli' };
  }
  if (q?.tesoro) return { testo: FORME[q.tesoro.tipo].azione.split(' · ')[0] };
  if (q?.detach) return { testo: 'Lascia scala' };
  if (q?.ladder) return { testo: s.layer ? 'Scendi' : 'Sali' };
  if (q?.portal)
    return {
      testo: s.layer
        ? 'Risali'
        : s.ads > 0.54 && q.portal.open
          ? 'Chiudi'
          : q.portal.open
            ? 'Scendi'
            : 'Apri • tieni',
    };
  const vedi = c.interactions.prompt || extra;
  if (!vedi) return null;
  const primo = vedi.split(/\s+(?:·|\/|—)\s+/)[0];
  return {
    tipo: vedi === 'Scavalca' ? 'jump' : undefined,
    testo: primo.length <= 22 ? primo : primo.split(' ').slice(0, 2).join(' '),
  };
}
export function agisci(c, q, alt) {
  if (!q) return;
  if (q.tipo === 'osserva') return c.coop?.host.aid.watch(alt ? -1 : 1);
  if (q.tipo === 'quiz') {
    if (c.coop) c.coop.host.act('risposta', { serial: q.o.serial, scelta: +alt });
    else c.bosco.usa(c, c.player.s, q.o, +alt);
    return;
  }
  if ((q.tipo === 'soccorso' && alt) || q.tipo === 'posa') return 'discard';
  return q.tipo === 'jump' ? 'jump' : 'interact';
}
