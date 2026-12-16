import assert from 'node:assert/strict';
import test from 'node:test';
import { gestisciPuntatore } from '../src/puntatore.js';

function pagina(tipo = 'eventi') {
  let seq = 0,
    ora = 500;
  const timers = new Map(),
    chiamate = [],
    esiti = [];
  const orologio = {
    performance: { now: () => ora },
    setTimeout(fn, delta) {
      timers.set(++seq, { fn, quando: ora + delta });
      return seq;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
  };
  const stato = { richieste: 0, uscite: 0, pause: 0, riavvii: 0, msg: '' };
  const doc = new EventTarget();
  doc.pointerLockElement = null;
  doc.exitPointerLock = () => stato.uscite++;
  const canvas = {};
  if (tipo !== 'assente')
    canvas.requestPointerLock = () => {
      stato.richieste++;
      if (tipo === 'throw') throw Error('Attivazione necessaria');
      if (tipo === 'promise') return new Promise((resolve, reject) => esiti.push({ resolve, reject }));
    };
  const mouse = gestisciPuntatore(
    canvas,
    {
      avviso(m) {
        stato.msg = m;
        chiamate.push(m);
      },
      pausa() {
        stato.pause++;
      },
      riprendi() {
        stato.riavvii++;
      },
    },
    doc,
    orologio,
  );
  return {
    s: stato,
    m: mouse,
    esiti,
    doc,
    canvas,
    avanza(delta) {
      ora += delta;
      for (const [id, t] of timers)
        if (t.quando <= ora) {
          timers.delete(id);
          t.fn();
        }
    },
    evento(cattura) {
      doc.pointerLockElement = cattura ? canvas : null;
      doc.dispatchEvent(new Event('pointerlockchange'));
    },
    errore() {
      doc.dispatchEvent(new Event('pointerlockerror'));
    },
  };
}

test('Esc ripetuto dieci volte · rilascio del gioco, chiusura pausa, riaggancio sul canvas', () => {
  const { s, m, evento } = pagina();
  m.entra();
  evento(true);
  for (let i = 0; i < 10; i++) {
    m.esci();
    evento(false);
    assert.ok(m.ripresaEsc());
    m.entra(true);
    assert.equal(m.attesa, true);
    evento(true);
    assert.equal(m.catturato, true);
    assert.equal(m.attesa, false);
    assert.equal(m.clic(), false);
    assert.equal(s.msg, '');
  }
  assert.deepEqual([s.richieste, s.uscite, s.riavvii, s.pause], [11, 10, 10, 0]);
});
test('Sblocco nativo prima del keydown · un solo gesto apre una sola pausa', () => {
  const { s, m, evento, avanza } = pagina();
  m.entra();
  evento(true);
  evento(false);
  evento(false);
  assert.equal(s.pause, 1);
  assert.equal(m.ripresaEsc(), false);
  m.fineEsc();
  assert.ok(m.ripresaEsc());
  m.entra(true);
  evento(true);
  evento(false);
  avanza(160);
  assert.equal(m.ripresaEsc(), true);
  assert.equal(s.pause, 2);
});
test('Esc rapido prima della conferma di uscita · acquisizione attesa, senza seconda pausa', () => {
  const { m, s, evento } = pagina();
  m.entra();
  evento(true);
  m.esci();
  m.entra(true);
  assert.equal(m.attesa, true);
  assert.equal(m.catturato, false);
  assert.equal(s.richieste, 1);
  evento(false);
  assert.equal(s.richieste, 2);
  evento(true);
  assert.equal(m.catturato, true);
  assert.equal(s.pause, 0);
});
test('API senza Promise · pointerlockerror recuperato sulla prima azione da tastiera', () => {
  const { m, s, evento, errore } = pagina();
  m.entra(true);
  errore();
  assert.equal(s.msg, 'ripresa');
  assert.equal(m.attesa, true);
  m.tasto();
  assert.equal(s.richieste, 2);
  evento(true);
  assert.ok(m.catturato);
  assert.equal(m.attesa, false);
  assert.equal(s.msg, '');
  assert.equal(s.riavvii, 1);
  m.tasto();
  assert.equal(s.richieste, 2);
});
test('Rifiuto asincrono · il primo clic è riservato alla cattura, anche dopo un tasto rifiutato', async () => {
  const { m, s, esiti, evento } = pagina('promise');
  m.entra(true);
  esiti[0].reject(Error('Negato'));
  await Promise.resolve();
  assert.equal(s.msg, 'ripresa');
  m.tasto();
  esiti[1].reject(Error('Negato'));
  await Promise.resolve();
  assert.equal(s.msg, 'libero');
  assert.equal(m.clic(), true);
  assert.equal(s.richieste, 3);
  evento(true);
  esiti[2].resolve();
  await Promise.resolve();
  assert.equal(s.msg, '');
  assert.ok(m.catturato);
  assert.equal(m.clic(), false);
});
test('Successo tardivo a menu aperto · liberare solo il canvas del gioco, non bloccare altri elementi', () => {
  const { m, s, doc, evento } = pagina();
  m.entra();
  m.esci();
  evento(true);
  assert.equal(s.uscite, 1);
  evento(false);
  assert.equal(s.pause, 0);
  assert.equal(m.catturato, false);
  doc.pointerLockElement = {};
  m.esci();
  assert.equal(s.uscite, 1);
});
test('Richiesta obsoleta respinta dopo la ripresa · non altera la nuova acquisizione', async () => {
  const { m, s, esiti, evento } = pagina('promise');
  m.entra();
  m.esci();
  m.entra(true);
  esiti[0].reject(Error());
  await Promise.resolve();
  assert.equal(s.msg, '');
  evento(true);
  esiti[1].resolve();
  await Promise.resolve();
  assert.equal(m.catturato, true);
  assert.equal(s.riavvii, 1);
});
test('Browser senza evento o senza API · nessun blocco permanente della partita', () => {
  const a = pagina();
  a.m.entra(true);
  a.avanza(1000);
  assert.equal(a.s.msg, 'ripresa');
  assert.equal(a.m.clic(), true);
  a.avanza(1000);
  assert.equal(a.m.attesa, false);
  assert.equal(a.s.msg, 'alternativo');
  assert.equal(a.m.clic(), false);
  const b = pagina('assente');
  b.m.entra(true);
  assert.equal(b.m.attesa, false);
  assert.equal(b.m.clic(), false);
  assert.equal(b.s.msg, 'alternativo');
  const c = pagina('throw');
  c.m.entra(true);
  assert.equal(c.s.msg, 'ripresa');
  c.m.esci();
  c.avanza(2000);
  assert.equal(c.s.msg, '');
});
test('Il primo gesto utile può riagganciare anche se Esc non ha ancora avuto risposta', async () => {
  for (const tipo of ['clic', 'tasto']) {
    const { m, s, esiti, evento } = pagina('promise');
    m.entra(true);
    const risposta = m[tipo]();
    if (tipo === 'clic') assert.equal(risposta, true);
    assert.equal(s.richieste, 2);
    esiti[0].reject(Error());
    await Promise.resolve();
    evento(true);
    assert.ok(m.catturato);
    assert.equal(s.riavvii, 1);
    assert.equal(s.msg, '');
  }
});

test('Rientro in primo piano dopo Esc · la richiesta riparte solo a partita attiva', () => {
  const { m, s, doc, evento } = pagina();
  doc.hidden = true;
  m.entra(true);
  assert.equal(s.richieste, 0);
  assert.equal(s.msg, 'ripresa');
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(s.richieste, 1);
  evento(true);
  assert.equal(s.riavvii, 1);
  m.esci();
  evento(false);
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(s.richieste, 1);
});
test('Uscita senza pointerlockchange · un Esc rapido non congela la partita', () => {
  const { m, s, doc, evento, avanza } = pagina();
  m.entra();
  evento(true);
  m.esci();
  m.entra(true);
  doc.pointerLockElement = null;
  avanza(475);
  assert.equal(s.richieste, 2);
  evento(true);
  assert.equal(s.riavvii, 1);
  assert.ok(m.catturato);
});

test('Rientro rapido dopo Esc nativo · un singolo ritento e clic riservati fino alla conferma', async () => {
  for (const input of ['Esc', 'pulsante']) {
    const { m, s, esiti, evento, avanza, errore } = pagina('promise');
    m.entra();
    evento(true);
    evento(false);
    avanza(210);
    m.entra(input === 'Esc');
    esiti[1].reject(new DOMException('Uscita recente', 'SecurityError'));
    await Promise.resolve();
    errore();
    assert.equal(s.msg, 'ripristino');
    assert.ok(m.attesa);
    assert.ok(m.clic());
    m.tasto();
    assert.ok(m.clic());
    avanza(1100);
    assert.equal(s.richieste, 2);
    assert.equal(s.riavvii, 0);
    avanza(300);
    assert.equal(s.richieste, 3);
    evento(true);
    avanza(4000);
    assert.equal(s.richieste, 3);
    assert.equal(s.riavvii, 1);
    assert.ok(m.catturato && !m.attesa);
    assert.equal(s.msg, '');
  }
});

test('Ripresa differita · una nuova pausa, il cambio di focus o un altro elemento la annullano', () => {
  for (const caso of ['pausa', 'focus', 'nascosta', 'altro']) {
    const { m, s, doc, avanza, evento, errore } = pagina();
    m.entra();
    evento(true);
    evento(false);
    avanza(200);
    m.entra(true);
    errore();
    if (caso === 'pausa') m.esci();
    if (caso === 'focus') doc.hasFocus = () => false;
    if (caso === 'nascosta') doc.hidden = true;
    if (caso === 'altro') doc.pointerLockElement = {};
    avanza(3000);
    assert.equal(s.richieste, 2);
    assert.equal(s.riavvii, 0);
    assert.equal(s.msg, caso === 'pausa' ? '' : 'ripresa');
  }
});

test('Ripresa differita · un secondo rifiuto lascia esplicita la richiesta di un gesto', () => {
  const { s, m, evento, avanza, errore } = pagina();
  m.entra();
  evento(true);
  evento(false);
  avanza(200);
  m.entra(true);
  errore();
  avanza(1600);
  errore();
  avanza(12000);
  assert.equal(s.richieste, 3);
  assert.equal(s.msg, 'ripresa');
  assert.equal(m.clic(), true);
  evento(true);
  assert.equal(s.riavvii, 1);
  assert.ok(m.catturato);
});
