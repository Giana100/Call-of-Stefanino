import { rapporto } from '../alba/Rapporto.js';
import { colori, mmss } from './Protocollo.js';
import { CARDS } from '../sistemi/PowerUpManager.js';
const $ = (id) => document.getElementById(id);
export const numero = (n) => n.toLocaleString('it-IT');
export const colonna = [
  ['kills', 'Zombie'],
  ['assists', 'Assist'],
  ['bosses', 'Boss'],
  ['revives', 'Soccorso'],
  ['downs', 'A terra'],
  ['level', 'Lv.'],
  ['earned', 'Stefanini'],
];
export function node(parent, tag, txt, css) {
  const e = document.createElement(tag);
  if (txt !== undefined) e.textContent = txt;
  if (css) e.className = css;
  parent.appendChild(e);
  return e;
}
export function tabella(where, rows, host, live = false) {
  const table = node(where, 'table', undefined, 'matchData');
  const head = node(node(table, 'thead'), 'tr');
  node(head, 'th', 'Operatore');
  for (const [, s] of colonna) node(head, 'th', s);
  if (live) node(head, 'th', 'Ping');
  const body = node(table, 'tbody');
  for (const q of rows) {
    const row = node(body, 'tr', undefined, q.id === host.net.me ? 'me' : '');
    const who = host.room.players.find((p) => p.id === q.id);
    row.style.setProperty('--member', colori[q.slot]);
    const name = node(row, 'th');
    node(name, 'span', (q.id === host.room.leader ? '★  ' : '') + q.name);
    if (live) {
      const list = q.build.map(([id, n]) => (CARDS[id]?.name || id) + (n > 1 ? ' ×' + n : ''));
      const build = node(name, 'small', list.join(' · ') || 'Kit iniziale');
      build.title = build.textContent;
    }
    for (const [k] of colonna) node(row, 'td', numero(q[k]));
    if (live) node(row, 'td', who?.online ? (who.ping ?? '–') + ' ms' : 'Assente');
  }
}
function salva(host, r) {
  const row = r.board.rows.find((s) => s.id === host.net.me);
  if (!row) return;
  const key = 'stefanino.fine.12',
    id = r.code + '-' + r.seed + '-' + row.id;
  if (host.record === id) return;
  host.record = id;
  try {
    if (localStorage.getItem(key) === id) return;
    localStorage.setItem(key, id);
  } catch {}
  const d = host.c.diary;
  d.inc('games');
  d.high('survival', Math.floor(r.elapsed));
  d.high('level', row.level);
  d.high('combo', row.combo);
  for (const key of ['kills', 'bosses', 'earned']) d.inc(key, row[key]);
  d.inc('minutes', Math.floor(r.elapsed / 60));
  d.save();
}
export function fine(host, r) {
  const { rows, awards } = r.board;
  salva(host, r);
  if (host.summary !== r.seed) {
    host.summary = r.seed;
    $('endStats').replaceChildren();
    $('endTitles').replaceChildren();
    $('endTime').textContent =
      (r.estratto ? 'Estrazione riuscita   /   ' : 'Ultimo rapporto   /   ') + mmss(r.elapsed);
    $('fallen').querySelector('h2').textContent = r.estratto ? 'Estrazione riuscita' : 'Luco è caduta';
    $('endLine').textContent =
      (rows.length === 1 ? 'Un giocatore' : rows.length + ' giocatori') +
      '　/　' +
      (r.estratto ? 'In salvo oltre il paese.' : 'Il Valeri è ancora aperto.');
    const mia = rows.find((a) => a.id === host.net.me);
    $('miaAlba').replaceChildren();
    if (mia?.rendiconto) rapporto($('miaAlba'), mia.rendiconto, host.c, { online: true });
    tabella($('endStats'), rows, host);
    for (const a of awards) {
      const q = rows.find((q) => q.id === a.id);
      const card = node($('endTitles'), 'div');
      card.style.setProperty('--member', colori[q.slot]);
      node(card, 'b', a.name);
      node(
        card,
        'span',
        a.ids.length === rows.length && rows.length > 1
          ? 'Tutta la squadra'
          : a.ids.map((id) => rows.find((q) => q.id === id).name).join(' · '),
      );
      node(card, 'small', a.metric + ' · ' + numero(a.value));
    }
    host.c.foley.chord(0.55, [1, 0.85, 0.74, 0.62]);
  }
  for (const [action, id, line] of [
    ['again', 'againRoom', 'Riprova'],
    ['lobby', 'backRoom', 'Torna alla lobby'],
  ]) {
    const count = r.choice?.filter(([p, k]) => k === action).length || 0;
    $(id).textContent =
      (host.leader ? '' : 'Vota · ') + line + (count ? '   ' + count + '/' + r.players.length : '');
  }
}
