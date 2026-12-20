import { FPS_MOBILE, opzioniPortatili, TITOLI } from './Portatile.js';
import { imposta, portatile, DESKTOP, NOMI, TRAGUARDI, PRIORITA, VOCI } from './Profili.js';
import { consiglia } from './BancoProva.js';
const labels = ['Minime', 'Basse', 'Medie', 'Alte', 'Ultra'];
const poco = ['No', 'Bassa', 'Media', 'Alta'];
const perc = (n) => Math.round(n * 100) + '%';
const flag = ['No', 'Sì'];
const scelte = [
  ['textureSize', 'Texture', ['512 px', '1K', '2K', '4K']],
  ['shadows', 'Ombre', labels],
  ['foliage', 'Vegetazione', VOCI.foliage.map(perc)],
  ['distance', 'Distanza visiva', ['Ridotta', 'Media', 'Alta', 'Molto alta', 'Massima']],
  ['ambient', 'Occlusione ambientale', ['No', 'Bassa', 'Alta', 'Ultra']],
  ['volumeLight', 'Luce volumetrica', poco],
  ['reflections', 'Riflessi', ['Minimi', 'Bassi', 'Medi', 'Alti', 'Ultra']],
  ['particles', 'Particelle', VOCI.particles.map(perc)],
  ['lod', 'Livello di dettaglio', ['Aggressivo', 'Ridotto', 'Bilanciato', 'Qualità', 'Massimo']],
  ['aa', 'Antialiasing', ['No', 'FXAA', 'Temporale']],
  ['sharp', 'Nitidezza', null],
  ['bloom', 'Bagliore', null],
  ['blur', 'Sfocatura in movimento', flag],
  ['dof', 'Profondità nelle scene', flag],
  ['grain', 'Grana della pellicola', flag],
];
function add(p, tag, txt = '', cls = '') {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = txt;
  p.append(n);
  return n;
}
export function pannello(body, opt, save, change, prova) {
  const mobile = portatile(opt);
  const voci = mobile ? opzioniPortatili(VOCI) : VOCI;
  const traguardi = mobile ? FPS_MOBILE : TRAGUARDI;
  const row = add(body, 'div', '', 'profili13');
  const buttons = {};
  const widgets = new Map();
  row.classList.toggle('portatili', mobile);
  for (const [k, t] of Object.entries(mobile ? { ...TITOLI, custom: NOMI.custom } : DESKTOP)) {
    const b = (buttons[k] = add(row, 'button', t));
    b.dataset.profile = k;
    b.onclick = () => set('preset', k);
  }
  const wrap = add(body, 'div', '', 'configura13');
  const a = add(wrap, 'div'),
    b = add(wrap, 'div');
  function campo(section, [k, t, labels, values]) {
    const label = add(section, 'label', '', 'opzione13');
    const name = add(label, 'span', t);
    let el;
    if (labels) {
      const options = values || voci[k] || [false, true];
      if (mobile && ['resolution', 'particles', 'foliage'].includes(k)) labels = options.map(perc);
      if (mobile && k === 'reflections') labels = ['Statici', 'Semplificati', 'Suolo', 'Dinamici mirati'];
      if (mobile && k === 'shadows') labels = ['Semplificate', ...labels.slice(1)];
      labels = labels.slice(0, options.length);
      el = add(label, 'select');
      for (const [i, title] of labels.entries()) el.add(new Option(title, String(options[i])));
      el.onchange = () => set(k, options[el.selectedIndex]);
      widgets.set(k, () => (el.value = String(opt[k])));
    } else {
      const out = add(name, 'output');
      el = add(label, 'input');
      Object.assign(el, { type: 'range', min: 0, max: 1, step: 0.01, value: opt[k] });
      el.oninput = () => set(k, +el.value);
      widgets.set(k, () => {
        el.value = opt[k];
        out.value = perc(opt[k]);
      });
    }
    el.dataset.video = k;
    el.setAttribute('aria-label', t);
    if (k === 'priority')
      widgets.set('fissa', () => {
        el.disabled = !opt.dynamic;
        label.classList.toggle('mute', el.disabled);
      });
  }
  add(a, 'h3', 'Prestazioni');
  for (const spec of [
    ['goal', 'Limite FPS', traguardi.map((x) => (x ? x + ' FPS' : 'Illimitati')), traguardi],
    ['dynamic', 'Risoluzione dinamica', flag],
    ['priority', 'Riduci prima', Object.values(PRIORITA), Object.keys(PRIORITA)],
    ['resolution', 'Scala di partenza', VOCI.resolution.map(perc)],
    ['stats', 'Contatore FPS', flag],
  ])
    campo(a, spec);
  const dato = add(a, 'p', '', 'param13');
  add(a, 'h3', 'Esplorazione');
  campo(a, ['season', 'Stagione', ['Primavera', 'Estate', 'Autunno', 'Inverno']]);
  campo(a, ['evening', 'Tramonto', flag]);
  const bench = add(a, 'div', '', 'consiglio13');
  const avvia = add(bench, 'button', 'Prova automatica', 'prova13');
  const puo = prova.consenti();
  avvia.disabled = !puo;
  const note = add(
    bench,
    'p',
    puo
      ? (mobile ? 'Circa 8' : 'Circa 12') + ' s fra gli infetti al Valeri e i tetti durante il temporale.'
      : 'La prova è disponibile dal menu principale tra una partita e l’altra.',
  );
  const breve = add(bench, 'div', '', 'esito13'),
    use = add(bench, 'button', 'Applica il consiglio');
  use.hidden = true;
  avvia.onclick = () => {
    avvia.disabled = true;
    prova.esegui((r) => {
      avvia.disabled = false;
      if (!r) {
        note.textContent = 'Prova interrotta. Le impostazioni sono state ripristinate.';
        return;
      }
      mostra();
      bench.scrollIntoView({ block: 'nearest' });
    });
  };
  function mostra() {
    const r = prova.banco.risultato;
    if (!r) return;
    breve.replaceChildren();
    const pick = consiglia(r.voci, opt.goal, r.hz);
    if (!pick) return;
    note.textContent =
      'Profilo consigliato per questa prova. La tabella mostra gli FPS medi e il tempo entro cui viene disegnato il 95% dei fotogrammi.';
    add(breve, 'strong', NOMI[pick.id] + '   ·   ' + pick.fps.toFixed(1) + ' FPS');
    const table = add(breve, 'table');
    const header = add(table.createTHead(), 'tr');
    for (const label of ['Profilo', 'FPS', 'P95']) add(header, 'th', label);
    const body = table.createTBody();
    for (const v of r.voci) {
      const tr = body.insertRow();
      tr.classList.toggle('best', v === pick);
      const name = add(tr, 'th', NOMI[v.id]);
      name.scope = 'row';
      add(tr, 'td', v.fps.toFixed(1));
      add(tr, 'td', v.p95.toFixed(1) + ' ms');
      tr.style.setProperty('--v', v.fps / Math.max(...r.voci.map((row) => row.fps)));
    }
    use.hidden = pick.id === opt.preset;
    use.onclick = () => set('preset', pick.id);
  }
  add(
    a,
    'small',
    mobile
      ? 'Le prestazioni si adattano al carico del dispositivo quando la risoluzione dinamica è attiva.'
      : 'F10   /   Prestazioni e viste diagnostiche',
    'richiamo13',
  );
  add(b, 'h3', 'Qualità di rendering');
  for (const spec of scelte) if (!mobile || !['dof', 'grain', 'blur'].includes(spec[0])) campo(b, spec);
  function sync() {
    for (const [id, el] of Object.entries(buttons)) el.setAttribute('aria-pressed', id === opt.preset);
    for (const fn of widgets.values()) fn();
    dato.textContent = prova.misure();
    mostra();
  }
  function set(k, v) {
    imposta(opt, k, v);
    save();
    change(k === 'stats' || k === 'evening' ? k : 'video');
    sync();
  }
  sync();
}
