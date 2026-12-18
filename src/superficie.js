// Opera può consumare il secondo clic come Indietro prima che arrivi al DOM.
export function combinazioneOpera(win, binds) {
  return (
    binds.aim === 'Mouse2' &&
    binds.fire === 'Mouse0' &&
    (!!win.opr ||
      /\b(?:OPR|Opera)\//i.test(win.navigator.userAgent) ||
      !!win.navigator.userAgentData?.brands?.some(({ brand }) => /^Opera\b/i.test(brand)))
  );
}

export function proteggiPartita(canvas, stato, binds) {
  const doc = canvas.ownerDocument;
  const win = doc.defaultView;
  const qui = (e) => {
    const t = e.target;
    if (
      !stato() ||
      t?.isContentEditable ||
      t?.closest?.(
        'input,select,textarea,a[href],[contenteditable],[role=textbox],#settings,#arsenal,#menu,#book,#entrance,#lineup',
      )
    )
      return false;
    return (
      t === canvas ||
      t === doc.body ||
      t === doc.documentElement ||
      doc.pointerLockElement === canvas ||
      !!t?.closest?.('#hud,#overlay,#cut,#fade,#game,#survivalPanel,#mouseInfo')
    );
  };
  let mira = false,
    ignora = false;
  // Solo mentre il destro è giù. Nessuna voce artificiale nella cronologia.
  // Se il browser tenta di scaricare la partita, può chiedere conferma.
  function uscita(e) {
    if (!mira || stato() !== 'play' || doc.hidden) return;
    e.preventDefault();
    e.returnValue = true;
  }
  const disarma = () => win.removeEventListener('beforeunload', uscita);
  // Anche se il browser invia contextmenu dopo lo sgancio, la superficie
  // della pausa rimane protetta. Non cancellare pointerdown della mira.
  // In Chromium così si sopprimerebbe anche mousedown, usato per sparare.
  for (const type of ['contextmenu', 'auxclick', 'dragstart', 'selectstart'])
    doc.addEventListener(
      type,
      (e) => {
        if (qui(e) && (type !== 'auxclick' || e.button < 3)) e.preventDefault();
      },
      true,
    );
  doc.addEventListener(
    'mousedown',
    (e) => {
      if (e.button === 0) ignora = false;
      if (e.button === 2) {
        mira = qui(e) && stato() === 'play';
        if (mira && combinazioneOpera(win, binds)) win.addEventListener('beforeunload', uscita);
      }
      if (!qui(e)) return;
      if (e.button === 2) e.preventDefault();
      // Se il blocco cade fra i due tasti, il secondo clic di mira + tiro
      // non deve premere il comando di pausa apparso sotto il puntatore.
      if (e.button === 0 && mira && e.buttons & 2 && stato() !== 'play') {
        ignora = true;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  doc.addEventListener(
    'mouseup',
    (e) => {
      if (e.button === 2) {
        if (mira || qui(e)) e.preventDefault();
        mira = false;
        disarma();
      } else if (e.button === 0 && ignora) e.preventDefault();
    },
    true,
  );
  doc.addEventListener(
    'click',
    (e) => {
      if (e.button === 0 && ignora && e.detail > 0) {
        ignora = false;
        if (!qui(e)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  // Limita anche lo scorrimento orizzontale del trackpad sul mondo 3D,
  // lasciando intatti zoom, scorrimento delle liste e gesti sul resto del sito.
  doc.addEventListener(
    'wheel',
    (e) => {
      if (
        !e.ctrlKey &&
        !e.metaKey &&
        Math.abs(e.deltaX) > Math.abs(e.deltaY) &&
        qui(e) &&
        (e.target === canvas || e.target === doc.body || e.target?.closest?.('#hud'))
      )
        e.preventDefault();
    },
    { capture: true, passive: false },
  );
  const reset = () => {
    mira = ignora = false;
    disarma();
  };
  doc.addEventListener('pointercancel', reset, true);
  win.addEventListener('blur', reset);
  doc.addEventListener('visibilitychange', reset);
  return disarma;
}
