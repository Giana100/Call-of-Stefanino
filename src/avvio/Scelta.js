import { portatile, DESKTOP, PROFILI, imposta } from '../video/Profili.js';
import { PORTATILI, TITOLI, scegliPortatile, FPS_MOBILE } from '../video/Portatile.js';
import { periferiche } from '../tocco/Dispositivo.js';

export function impronte(m) {
  return new Set(
    [...(m.web || []), ...(m.statico || []), ...Object.values(m.ridotti || {}).flat()].flatMap(
      (f) => f.parts,
    ),
  );
}
export function calcolaPeso(files, blocco, presente) {
  let totale = 0,
    cache = 0;
  const visti = new Set();
  for (const { parts, size } of files)
    parts.forEach((id, i) => {
      if (visti.has(id)) return;
      visti.add(id);
      const n = Math.min(blocco, size - i * blocco);
      totale += n;
      if (presente.has(id)) cache += n;
    });
  return { totale, cache, rete: totale - cache };
}
export function capienze(renderer, dev = periferiche()) {
  const gl = renderer.extensions;
  const compresso =
    !dev.webkit &&
    (gl.has('WEBGL_compressed_texture_astc') ||
      gl.has('WEBGL_compressed_texture_etc') ||
      (gl.has('WEBGL_compressed_texture_s3tc') && gl.has('WEBGL_compressed_texture_s3tc_srgb')));
  const maxTextureSize = renderer.capabilities.maxTextureSize;
  const ridotto = (!compresso && !dev.webkit) || (dev.memoria > 0 && dev.memoria <= 4);
  return {
    maxTextureSize,
    compresso,
    ridotto,
    limite: Math.min(2048, maxTextureSize, ridotto || !compresso ? 1024 : 2048),
  };
}
export function elenco(m, opt, limite = 2048, presente = new Set()) {
  const mobile = portatile(opt);
  const px = mobile ? Math.min(opt.textureSize, limite) : limite;
  const atlante = mobile ? px : 4096;
  const variante = (r, n) => m.ridotti?.[r]?.find((q) => q.name === n);
  const pronti = (f) => f.parts.every((id) => presente.has(id));
  const hd = !mobile || (opt.baseVideo === 'mobileHigh' && px >= 2048);
  const tutto = m.web
    .filter((q) => hd || q.name !== 'vicini')
    .map((f) => {
      if (f.name === 'atlante') return variante(atlante, f.name) ?? f;
      if (f.name.startsWith('pbr/')) return variante(px, f.name) ?? f;
      return f;
    });
  const subito = [],
    dopo = [];
  for (const f of tutto) {
    if (pronti(f)) {
      subito.push(f);
      continue;
    }
    if (f.name === 'vicini') {
      dopo.push(f);
      continue;
    }
    if (f.name.startsWith('pbr/')) {
      dopo.push(f);
      continue;
    }
    subito.push(f);
  }
  const peso = (files) => calcolaPeso(files, m.block, presente);
  return {
    px,
    hd,
    atlante,
    tutto,
    subito,
    dopo,
    completo: peso(tutto),
    veloce: peso(subito),
    aggiunte: peso(dopo),
  };
}

const mb = (n) =>
  n <= 0
    ? '0 MB'
    : n < 100000
      ? Math.ceil(n / 1000) + ' kB'
      : (n / 1000000).toFixed(1).replace('.', ',') + ' MB';
const $ = (id) => document.getElementById(id);
export async function scegliAvvio({ manifest, cache, free, opt, renderer, salvato }) {
  const dev = periferiche(),
    cap = capienze(renderer, dev),
    mobile = portatile(opt);
  let presenti = new Set();
  try {
    if (cache) presenti = new Set(await cache.keys());
  } catch {}
  const overlay = $('attesa'),
    scheda = $('scaricamento'),
    scelta = $('avvioVideo');
  const livelli = mobile ? PORTATILI : PROFILI;
  const profili = mobile ? TITOLI : DESKTOP;
  const temp = { ...opt };
  let ripresa = false;
  try {
    ripresa = mobile && sessionStorage.getItem('luco.riavvioVideo') === '1';
    sessionStorage.removeItem('luco.riavvioVideo');
  } catch {}
  if (ripresa) imposta(temp, 'preset', PORTATILI[0]);
  else if (mobile && !salvato) imposta(temp, 'preset', scegliPortatile(dev, cap));
  for (const id of livelli) {
    const fps = mobile ? ' · ' + FPS_MOBILE[livelli.indexOf(id)] + ' FPS' : '';
    scelta.add(new Option(profili[id] + fps, id));
  }
  if (temp.preset === 'custom') scelta.add(new Option('Personalizzato', 'custom'));
  scelta.value = temp.preset;
  let piano;
  const dati = () => {
    piano = elenco(manifest, temp, cap.limite, presenti);
    const { completo, veloce, aggiunte } = piano;
    $('datiAvvio').textContent = dev.tipo + (mobile ? '  ·  ' + piano.px + ' px' : '');
    $('pesoVeloce').textContent = veloce.rete ? mb(veloce.rete) + ' ora' : 'Pronto';
    $('pesoCompleto').textContent = completo.rete ? mb(completo.rete) + ' ora' : 'Pronto';
    $('preloadCache').textContent = mb(completo.cache) + ' / ' + mb(completo.totale);
    $('preloadSpazio').textContent = mb(completo.rete);
    $('preloadVeloce').textContent = aggiunte.rete
      ? 'Poi ' + mb(aggiunte.rete) + ' in sottofondo.'
      : 'Tutti i dettagli sono già disponibili.';
    $('preloadCompleto').textContent = completo.rete
      ? 'Prepara tutti i dettagli prima di entrare.'
      : 'Usa i dettagli già salvati sul dispositivo.';

    const limite = !cache || free < completo.rete * 1.2 + 4 * 1024 * 1024;
    $('preloadAvviso').textContent =
      ripresa && temp.preset === PORTATILI[0]
        ? 'Grafica ridotta per il riavvio. Puoi cambiarla anche dal menu.'
        : limite
          ? 'Spazio locale limitato. Alcuni dati resteranno solo in memoria.'
          : navigator.onLine === false
            ? 'Sei offline. Puoi usare i dati già salvati.'
            : '';
  };
  scelta.onchange = () => {
    imposta(temp, 'preset', scelta.value);
    dati();
  };
  dati();
  overlay.classList.add('scegli');
  scheda.hidden = false;
  const modo = await new Promise((resolve) => {
    $('preRapido').onclick = () => resolve('subito');
    $('preCompleto').onclick = () => resolve('tutto');
  });
  overlay.classList.remove('scegli');
  scheda.hidden = true;
  $('preRapido').onclick = $('preCompleto').onclick = scelta.onchange = null;
  Object.assign(opt, temp);
  return { modo, cap, piano, presenti };
}
