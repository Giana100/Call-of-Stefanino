// Posiziona le schede non interattive tra i tasti, dopo la scelta
// della mano e del layout. Candidati lungo i bordi degli altri elementi.
export function spazio(L, H, w, h, blocchi, x0, y0) {
  const dx = Math.max(0, L - w),
    dy = Math.max(0, H - h);
  const vincola = (v, l) => Math.min(l, Math.max(0, v));
  const x = vincola(x0, dx),
    y = vincola(y0, dy);
  let costo = Infinity,
    scelta = { x, y };
  function prova(a, b) {
    let p = (Math.abs(x - a) + Math.abs(y - b)) * 0.005;
    for (const r of blocchi) {
      const dw = Math.min(a + w, r.right) - Math.max(a, r.left);
      if (dw <= 0) continue;
      const dh = Math.min(b + h, r.bottom) - Math.max(b, r.top);
      if (dh <= 0) continue;
      p += (dw * dh + 60) * (r.peso ?? 1);
      if (p >= costo) return;
    }
    if (p < costo) {
      costo = p;
      scelta = { x: a, y: b };
    }
  }
  prova(x, y);
  if (costo === 0) return { ...scelta, costo };
  const cx = new Set([x, 0, dx]),
    cy = new Set([y, 0, dy]);
  for (const { left, top, right, bottom } of blocchi) {
    if (left >= w && left < L) cx.add(left - w);
    if (right <= dx && right > 0) cx.add(right);
    if (top >= h && top < H) cy.add(top - h);
    if (bottom <= dy && bottom > 0) cy.add(bottom);
  }
  for (const a of cx) for (const b of cy) prova(a, b);
  return { ...scelta, costo };
}
const $ = (id) => document.getElementById(id);
// Nel browser mobile anche le barre di Safari cambiano l'area libera.
// Il posto degli alleati dipende dai tasti effettivamente visibili. A parità
// di spazio preferiamo due ritratti affiancati, poi una colonna sul fianco.
function disponiGruppo(h, gruppo, blocchi, hud) {
  const lato = h.config.mancino;
  let migliore = null;
  for (const forma of ['ritratti', 'pila', 'breve', 'colonna']) {
    if (gruppo.childElementCount < 2 && (forma === 'pila' || forma === 'colonna')) continue;
    gruppo.dataset.forma = forma;
    const { width: w, height: a } = gruppo.getBoundingClientRect();
    if (!a || !w) return;
    const x0 = lato ? h.w - w - 9 : 9,
      y0 = h.pos.map.y + h.pos.map.h / 2 + 5;
    const p = spazio(h.w, h.h, w, a, blocchi, x0, y0);
    p.costo += 2 * (Math.max(0, w - h.w) + Math.max(0, a - h.h));
    if (!migliore || p.costo < migliore.costo) migliore = { ...p, forma };
    if (p.costo < 20) break;
  }
  const { x, y, forma } = migliore;
  if (gruppo.dataset.forma !== forma) gruppo.dataset.forma = forma;
  gruppo.style.setProperty('--x-gruppo', x + h.l - hud.left + 'px');
  gruppo.style.setProperty('--y-gruppo', y + h.t - hud.top + 'px');
}

export function adattaScheda(h) {
  const el = $('incontroHud'),
    compagni = $('compagniHud'),
    squadra = $('teammates'),
    note = $('notices'),
    obiettivo = $('obiettivo');
  if (
    !h.compatto ||
    !h.w ||
    !h.h ||
    !el ||
    (el.hidden && compagni?.hidden !== false && !note?.firstElementChild)
  ) {
    h.ultimaScheda = '';
    return;
  }
  const rapida = $('sceltaVeloce');
  const key = [
    h.touch,
    h.c.comparsa?.ultima,
    h.w,
    h.h,
    h.config.layout,
    h.config.mancino,
    squadra?.hidden,
    squadra?.childElementCount,
    el.hidden,
    compagni?.hidden,
    compagni?.childElementCount,
    $('boss')?.hidden,
    $('soldiTouch')?.textContent.length,
    rapida?.hidden,
    obiettivo?.hidden,
    obiettivo?.querySelector('span')?.textContent?.length,
    $('cue')?.hidden,
    $('ritrovamento')?.hidden,
    note?.textContent,
    $('strada')?.hidden,
    $('strada')?.className,
    ...['cards', 'alt', 'sprint', 'interact', 'grenade', 'pin', 'dash', 'stick', 'jump', 'reload'].map(
      (k) => h.tasti[k]?.hidden,
    ),
  ].join('/');
  if (h.ultimaScheda === key) return;
  h.ultimaScheda = key;
  const l = h.l,
    t = h.t,
    hud = $('hud').getBoundingClientRect(),
    ostacoli = [];
  function aggiungi(e, peso = 1) {
    if (!e || e.hidden) return;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) return;
    ostacoli.push({
      left: r.left - l - 4,
      right: r.right - l + 4,
      top: r.top - t - 4,
      bottom: r.bottom - t + 4,
      peso,
    });
  }
  for (const e of [
    ...Object.values(h.tasti),
    $('valoriTouch'),
    $('tempoTouch'),
    $('expTouch'),
    $('boss'),
    rapida,
    obiettivo,
    $('cue')?.classList.contains('danger') ? null : $('cue'),
    $('strada'),
    $('ritrovamento'),
  ])
    aggiungi(e);
  aggiungi(squadra, 0.65);
  const miraX = innerWidth * 0.5 - l,
    miraY = innerHeight * 0.5 - t;
  ostacoli.push({ left: miraX - 20, top: miraY - 18, right: miraX + 20, bottom: miraY + 18, peso: 4 });
  // La riga dell'incarico può crescere anche senza cambiare risoluzione.
  // Ogni avviso parte dalla sua posizione CSS e si sposta solo se serve.
  if (note?.firstElementChild) {
    note.style.removeProperty('--scarto-nota');
    const r = note.getBoundingClientRect();
    if (r.width && r.height) {
      const x0 = r.left - l,
        y0 = r.top - t;
      const pos = spazio(h.w, h.h, r.width, r.height, ostacoli, x0, y0);
      note.style.setProperty('--scarto-nota', `${pos.x - x0}px ${pos.y - y0}px`);
      aggiungi(note);
    }
  }
  if (compagni && !compagni.hidden) disponiGruppo(h, compagni, ostacoli, hud);
  if (el.hidden) return;
  el.classList.remove('stretta', 'minima');
  const { width: w, height: alto } = el.getBoundingClientRect();
  if (!w || !alto) {
    h.ultimaScheda = '';
    return;
  }
  aggiungi(compagni, 0.8);
  const tipo = h.h > h.w;
  const x0 = tipo ? (h.w - w) * 0.5 : h.config.mancino ? h.w * 0.87 - w : h.w * 0.13;
  const y0 = tipo ? 0.285 * h.h : 0.238 * h.h;
  let scelta = spazio(h.w, h.h, w, alto, ostacoli, x0, y0);
  for (const modo of ['stretta', 'minima']) {
    if (scelta.costo < 30) break;
    el.classList.add(modo);
    const r = el.getBoundingClientRect();
    scelta = spazio(h.w, h.h, r.width, r.height, ostacoli, x0, y0);
  }
  const { x, y } = scelta;
  el.style.setProperty('--x-incontro', x + l - hud.left + 'px');
  el.style.setProperty('--y-incontro', y + t - hud.top + 'px');
}
