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
export function adattaScheda(h) {
  const el = $('incontroHud');
  if (!el || el.hidden || !h.touch) {
    h.ultimaScheda = '';
    return;
  }
  const compagni = $('compagniHud'),
    squadra = $('teammates');
  const key = [
    h.c.comparsa?.ultima,
    h.w,
    h.h,
    h.config.layout,
    h.config.mancino,
    squadra?.hidden,
    squadra?.childElementCount,
    compagni?.childElementCount,
    $('boss')?.hidden,
    h.tasti.cards.hidden,
    h.tasti.alt.hidden,
    h.tasti.sprint.hidden,
    h.tasti.interact.hidden,
  ].join('/');
  if (h.ultimaScheda === key) return;
  el.classList.remove('stretta', 'minima');
  let { width: w, height: alto } = el.getBoundingClientRect();
  if (!w || !alto) return;
  h.ultimaScheda = key;
  const l = h.l,
    t = h.t;
  const ostacoli = [];
  for (const e of [
    ...Object.values(h.tasti),
    $('valoriTouch'),
    $('tempoTouch'),
    $('expTouch'),
    $('boss'),
    squadra,
    compagni,
  ]) {
    if (!e || e.hidden) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    ostacoli.push({
      left: r.left - l - 4,
      right: r.right - l + 4,
      top: r.top - t - 4,
      bottom: r.bottom - t + 4,
      peso: e === squadra || e === compagni ? 0.5 : 1,
    });
  }
  const miraX = innerWidth * 0.5 - l,
    miraY = innerHeight * 0.5 - t;
  ostacoli.push({ left: miraX - 20, top: miraY - 18, right: miraX + 20, bottom: miraY + 18, peso: 4 });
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
  const hud = $('hud').getBoundingClientRect();
  el.style.setProperty('--x-incontro', x + l - hud.left + 'px');
  el.style.setProperty('--y-incontro', y + t - hud.top + 'px');
}
