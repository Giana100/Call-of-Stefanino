// Il browser può consegnare sia eventi sia Promise, anche dopo avere cambiato schermata.
// Soltanto pointerLockElement conferma l'acquisizione effettiva.
export function gestisciPuntatore(
  canvas,
  { pausa, avviso, riprendi = () => {} },
  doc = document,
  timer = globalThis,
) {
  let primoClic = false,
    attivo = false,
    acquisito = false,
    rilascio = false,
    attesa = false;
  let tentativo = 0,
    timeout,
    timerUscita,
    scadenzaEsc = 0,
    dopoUscitaNativa = 0,
    ripresaDifferita,
    ritentaDaTastiera = false;
  const disponibile = typeof canvas.requestPointerLock === 'function';
  const nostro = () => doc.pointerLockElement === canvas;
  function annulla() {
    ++tentativo;
    timer.clearTimeout(timeout);
    timer.clearTimeout(ripresaDifferita);
    ripresaDifferita = undefined;
    timeout = undefined;
  }
  function continua() {
    if (attesa) riprendi();
    attesa = false;
  }
  // Un gesto utile durante la ripresa ha precedenza su un tentativo da Esc
  // ancora senza esito. La sua attivazione potrebbe scadere prima del timeout.
  function gesto() {
    if (attesa && timeout !== undefined) annulla();
    continua();
    avviso('');
  }
  function conferma() {
    annulla();
    acquisito = true;
    continua();
    dopoUscitaNativa = 0;
    primoClic = ritentaDaTastiera = false;
    avviso('');
  }
  function rifiuto(numero) {
    if (!attivo || numero !== tentativo) return;
    if (nostro() && !rilascio) return conferma();
    annulla();
    acquisito = false;
    // Dopo lo sblocco nativo con Esc il browser può rifiutare anche un clic
    // immediato. Riprova una volta per la ripresa già chiesta dal giocatore.
    // Una nuova pausa, la perdita del focus o un'altra cattura la annullano.
    const residuo = dopoUscitaNativa - timer.performance.now();
    if (residuo > 0 && !doc.hidden && !doc.pointerLockElement) {
      attesa = primoClic = ritentaDaTastiera = true;
      avviso('ripristino');
      ripresaDifferita = timer.setTimeout(() => {
        ripresaDifferita = undefined;
        dopoUscitaNativa = 0;
        if (
          !attivo ||
          !attesa ||
          doc.hidden ||
          doc.hasFocus?.() === false ||
          (doc.pointerLockElement && !nostro())
        ) {
          if (attivo && attesa) avviso('ripresa');
          return;
        }
        chiedi();
      }, residuo);
      return;
    }
    avviso(attesa ? 'ripresa' : primoClic ? 'libero' : 'alternativo');
  }
  function chiedi() {
    if (!attivo || !disponibile || timeout !== undefined || ripresaDifferita !== undefined || rilascio)
      return;
    if (doc.hidden) {
      avviso(attesa ? 'ripresa' : 'libero');
      return;
    }
    if (nostro()) return conferma();
    const numero = ++tentativo;
    timeout = timer.setTimeout(() => rifiuto(numero), 900);
    try {
      const risultato = canvas.requestPointerLock();
      risultato?.then?.(
        () => {
          if (numero === tentativo && attivo && nostro() && !rilascio) conferma();
        },
        () => rifiuto(numero),
      );
    } catch {
      rifiuto(numero);
    }
  }
  function fineUscita() {
    timer.clearTimeout(timerUscita);
    rilascio = false;
  }
  function libera() {
    if (!nostro() || rilascio) return;
    rilascio = true;
    try {
      // Alcuni browser non notificano l'uscita se la scheda è in background.
      timerUscita = timer.setTimeout(() => {
        fineUscita();
        if (attivo) chiedi();
      }, 450);
      doc.exitPointerLock();
    } catch {
      fineUscita();
    }
  }
  function esci() {
    attivo = acquisito = attesa = ritentaDaTastiera = false;
    annulla();
    avviso('');
    libera();
  }
  function cambia() {
    if (nostro()) {
      if (!attivo) libera();
      else if (!rilascio) conferma();
      return;
    }
    if (rilascio) {
      fineUscita();
      if (attivo) chiedi();
      return;
    }
    if (attivo && acquisito) {
      // In alcuni browser l'evento nativo precede il keydown dello stesso Esc.
      scadenzaEsc = timer.performance.now() + 110;
      dopoUscitaNativa = timer.performance.now() + 1550;
      esci();
      pausa();
    }
  }
  doc.addEventListener('pointerlockchange', cambia);
  doc.addEventListener('visibilitychange', () => {
    if (!doc.hidden && attivo && !acquisito) chiedi();
  });
  doc.addEventListener('pointerlockerror', () => {
    if (timeout !== undefined) rifiuto(tentativo);
  });
  return {
    entra(daEsc = false) {
      attivo = true;
      scadenzaEsc = 0;
      annulla();
      attesa = disponibile && (daEsc || timer.performance.now() < dopoUscitaNativa);
      primoClic = ritentaDaTastiera = disponibile;
      avviso(disponibile ? '' : 'alternativo');
      if (rilascio && !nostro()) fineUscita();
      chiedi();
    },
    esci,
    get attesa() {
      return attesa;
    },
    get catturato() {
      return attivo && nostro() && !rilascio;
    },
    ripresaEsc() {
      const consentita = timer.performance.now() >= scadenzaEsc;
      scadenzaEsc = 0;
      return consentita;
    },
    fineEsc() {
      scadenzaEsc = 0;
    },
    // Sempre nello stesso evento di input, senza rinvii che perdano l'attivazione.
    tasto() {
      if (!attivo || !disponibile || this.catturato || !ritentaDaTastiera) return;
      if (ripresaDifferita !== undefined) return;
      gesto();
      ritentaDaTastiera = false;
      if (timeout === undefined) chiedi();
      else ritentaDaTastiera = true;
    },
    clic() {
      if (!attivo || !disponibile || this.catturato) return false;
      // Un clic di recupero non deve azionare l'oggetto che si ha in mano.
      if (ripresaDifferita !== undefined) return true;
      const recupero = primoClic;
      gesto();
      primoClic = ritentaDaTastiera = false;
      chiedi();
      return recupero;
    },
  };
}
