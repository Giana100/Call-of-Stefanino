// Dati condivisi. Il browser invia intenzioni, mai coordinate del giocatore o premi.
export const PROTOCOLLO = 28;
export const POSTI = 8;
export const HZ = 30,
  SNAP = 15;
export const CODICI = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const ROOM_RE = new RegExp('^[' + CODICI + ']{6}$');
export const colori = [
  '#97e7a8',
  '#77b8ff',
  '#ff7773',
  '#ffdc63',
  '#ce95ff',
  '#ffa462',
  '#5ee9ef',
  '#ff92c5',
];
export const difficolta = ['Passeggiata', 'Classica', 'Invasione', 'Incubo'];
export const eventi = ['Nessuno', 'Rari', 'Normali', 'Frenetici'];
export const status = {
  lobby: 'In attesa',
  countdown: 'Preparazione',
  intro: 'Tramonto',
  play: 'In partita',
  over: 'Fine partita',
};
export const iniziali = Object.freeze({
  max: POSTI,
  difficulty: 1,
  friendly: false,
  dynamic: true,
  frequency: 2,
  late: true,
  locked: false,
  penalty: 20,
  respawn: 45,
  allies: 4,
});
export const errori = {
  version: 'Versione incompatibile. Ricarica la pagina per aggiornare il gioco.',
  code: 'Servono sei lettere o numeri. Evita 0, O, I, L e 1.',
  region: 'Sede di gioco non disponibile. Controlla il codice o riapri il link di invito.',
  missing: 'Stanza inesistente. Verifica il codice con il caposquadra.',
  expired: 'Stanza scaduta. Crea una nuova stanza.',
  seat: 'Posto non più riservato. Puoi entrare con il codice della stanza.',
  reserved: 'Sei già in questa stanza. Usa Rientra in partita per recuperare il posto.',
  abandoned: 'Hai lasciato questa partita. Puoi tornare alla prossima.',
  finished: 'Partita finita. Attendi il ritorno in lobby.',
  full: 'Stanza piena. Anche i posti in riconnessione sono riservati.',
  closed: 'Il caposquadra ha bloccato gli ingressi.',
  started: 'La squadra non accetta nuovi ingressi durante la partita.',
  countdown: 'Partenza in corso. Riprova tra qualche secondo.',
  kicked: 'Il caposquadra ti ha escluso dalla stanza.',
  busy: 'Il server ha raggiunto la capacità disponibile. Riprova tra poco.',
  denied: 'Operazione riservata al caposquadra.',
  ready: 'Aspetta che tutti siano pronti e connessi.',
  locked: 'Azione non disponibile in questa fase.',
  active: 'Sei già in una stanza.',
  invalid: 'Richiesta non valida.',
  rate: 'Troppe richieste. Riprova fra poco.',
  connection: 'Server non raggiungibile. Controlla la connessione e riprova.',
  conflict: 'Hai riaperto questa partita in un’altra scheda.',
  income: 'Stefanini insufficienti.',
  unavailable: 'Oggetto o azione non più disponibile.',
  range: 'Avvicinati al punto indicato.',
  load: 'Caricamento non completato. Riprovate a dare il pronto.',
  reboot: 'Il server si è riavviato. Crea una nuova stanza.',
  offline: 'Apri il sito del gioco per usare il multiplayer.',
};
export const EMOTE = [
  'Saluto',
  'Pollice in su',
  'Applauso sarcastico',
  'Facepalm',
  'Risata',
  'Indica',
  'Balla',
  'Caffè',
  'Schiacciata',
  'Ma che vuoi?',
  'Siediti',
  'Fai il morto',
  'Orologio',
  'Esultanza',
  'Bacio',
  'Telefono',
  'Ispeziona',
  'Guardati attorno',
  'Batti cinque',
  'Stretta di mano',
  'Abbraccio',
  'Brindisi',
  'Selfie di squadra',
];
export const DUE = 18;
export const PING = [
  'Venite qui',
  'Aiuto',
  'Oggetto disponibile',
  'Pericolo',
  'Boss',
  'Negozio',
  'Punto di interesse',
  'Rianimatemi',
  'Seguitemi',
  'Aspettate',
  'Grazie',
  'Ma che cazzo fai?',
];
export const TASTI = [
  'forward',
  'back',
  'left',
  'right',
  'sprint',
  'jump',
  'aim',
  'fire',
  'interact',
  'prone',
  'crouch',
  'dash',
  'reload',
  'inspect',
  'discard',
  'one',
  'two',
  'cycle',
  'album',
  'walk',
  'grenade',
  'selectGrenade',
  'melee',
  'torch',
];
export const mask = Object.freeze(Object.fromEntries(TASTI.map((k, i) => [k, 1 << i])));
export const encodeKeys = (keys) => TASTI.reduce((m, k, i) => m | (keys[k] ? 1 << i : 0), 0);
export const decodeKeys = (m, keys = {}) => {
  for (let i = 0; i < TASTI.length; i++) keys[TASTI[i]] = !!(m & (1 << i));
  return keys;
};
export function angolo(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
export const normalizza = (s) => (typeof s === 'string' ? s.replace(/[ -]/g, '').toUpperCase() : '');
// Un invito incollato può contenere il testo della condivisione. Ricava
// soltanto il codice, senza navigare né utilizzare il dominio ricevuto.
export function daInvito(raw) {
  if (typeof raw !== 'string') return '';
  const text = raw.trim();
  const m = text.match(/(?:^|\s)(?:https?:\/\/[^\s/?#]+)?\/join\/([a-z0-9]{6})(?=\/?(?:[?#\s]|$))/i);
  const code = normalizza(m ? m[1] : text);
  return ROOM_RE.test(code) ? code : '';
}
export const testo = (s, len = 20) =>
  typeof s === 'string'
    ? Array.from(
        s
          .normalize('NFC')
          .replace(/[\p{Cc}\p{Cf}<>]/gu, ' ')
          .replace(/\s+/gu, ' ')
          .trim(),
      )
        .slice(0, len)
        .join('')
    : '';
export function divisa(raw) {
  const r = { name: testo(raw?.name) || 'Stefanino' };
  for (const key of ['gear', 'accessory', 'outfit', 'beard', 'hair', 'face']) {
    const n = raw?.[key];
    r[key] = Number.isInteger(n) && n >= 0 && n <= (key === 'outfit' ? 8 : 2) ? n : 0;
  }
  for (const [key, d] of Object.entries({
    skin: '#c68a63',
    hairColor: '#362a25',
    cloth: '#a09375',
    vest: '#293533',
    gloves: '#23292a',
    accent: '#cf623d',
  })) {
    const c = raw?.[key];
    r[key] = typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c) ? c : d;
  }
  return r;
}
export const preset = ['Avanguardia', 'Infermeria', 'Ricognizione'];
export const mmss = (seconds) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)].map((n) => String(n).padStart(2, '0')).join(':');
export function parametri(s, raw, min = 1) {
  const next = { ...s };
  for (const [k, top] of [
    ['max', POSTI],
    ['difficulty', difficolta.length - 1],
    ['frequency', eventi.length - 1],
    ['penalty', 100],
  ]) {
    const n = raw?.[k];
    if (Number.isInteger(n) && n >= (k === 'max' ? min : 0) && n <= top) next[k] = n;
  }
  for (const k of ['late', 'locked', 'friendly', 'dynamic'])
    if (typeof raw?.[k] === 'boolean') next[k] = raw[k];
  if ([15, 30, 45, 60, 90, 120].includes(raw?.respawn)) next.respawn = raw.respawn;
  if (Number.isInteger(raw?.allies) && raw.allies >= 0 && raw.allies <= 8) next.allies = raw.allies;
  return next;
}
