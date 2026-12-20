import { comandoHome, paginaHome } from './avvio/Home.js';
import { periferiche } from './tocco/Dispositivo.js';
import { combinazioneOpera } from './superficie.js';
import { videoDati, portatile } from './video/Profili.js';
import { pannello } from './video/Impostazioni.js';
import { avatarDefaults } from './avatar.js';
import { EQUIPMENT } from './sistemi/Dispensa.js';
import { defaults, ripristinaComandi } from './player.js';
const $ = (s) => document.getElementById(s),
  key = 'stefanino.1';
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
export const profile = {
  ...avatarDefaults,
  ...saved.profile,
};
const mobile = periferiche().mobile;
export const videoSalvato = mobile ? portatile(saved.opt ?? {}) : !!saved.opt?.preset;
export const opt = {
  combattimento: mobile ? 1 : 0,
  aiutoMira: 0.46,
  cambioAuto: mobile,
  ricaricaAuto: mobile,
  scavalcaAuto: mobile,
  rapidaCarte: false,
  sensitivity: 1,
  airControl: 0.36,
  hrtf: true,
  toggle: false,
  fov: 69,
  shake: 0.75,
  lampi: 1,
  riduci: false,
  bob: 0.74,
  quality: 1,
  ao: true,
  evening: false,
  blur: false,
  dynamic: true,
  stats: false,
  numbers: 1,
  direction: true,
  haptic: true,
  voice: true,
  didascalie: true,
  master: 0.74,
  ambience: 0.54,
  fx: 0.84,
  ...saved.opt,
  ...videoDati(saved.opt ?? {}, periferiche()),
};
export const binds = ripristinaComandi(saved.binds);
const gearFields = ['cloth', 'vest', 'gloves', 'accent', 'gear'];
const divise = Array.from({ length: 9 }, (_, i) => saved.divise?.[i] ?? null);
const colori = [
  [0, 0, 0, 0, 0],
  [3, 2, 2, 1, 1],
  [0, 4, 1, 3, 2],
  [2, 1, 0, 2, 1],
  [4, 3, 4, 4, 2],
  [0, 2, 1, 3, 2],
  [1, 1, 3, 0, 1],
  [4, 0, 0, 1, 0],
  [3, 0, 0, 1, 2],
];
function conservaDivisa() {
  divise[profile.outfit] = gearFields.map((k) => profile[k]);
}
function divisa(i) {
  conservaDivisa();
  profile.outfit = i;
  gearFields.forEach((field, j) => {
    const initial = j === 4 ? colori[i][j] : data[1][j + 1][2][colori[i][j]];
    profile[field] = divise[i]?.[j] ?? initial;
  });
}
export const pretty = (k) =>
  ({
    ShiftLeft: 'Maiusc',
    ControlLeft: 'Ctrl',
    Space: 'Spazio',
    Mouse0: 'Mouse SX',
    Mouse2: 'Mouse DX',
    Mouse1: 'Mouse 3',
  })[k] || k.replace(/^Key|^Digit/, '');
const labels = {
  forward: 'Avanti',
  back: 'Indietro',
  left: 'Sinistra',
  right: 'Destra',
  sprint: 'Sprint',
  walk: 'Cammina piano',
  jump: 'Salto / Scavalca',
  crouch: 'Accovacciati',
  prone: 'Posizione prona',
  reload: 'Rifornisci il caricatore',
  cycle: 'Alterna armi · anche rotellina',
  grenade: 'Usa lanciabile',
  selectGrenade: 'Altro lanciabile',
  melee: 'Mischia rapida',
  torch: 'Torcia',
  talk: 'Parla in squadra',
  vote: 'Vota in squadra',
  emote: 'Ruota dei gesti',
  cards: 'Scelta carte in squadra',
  team: 'Punteggio squadra',
  chat: 'Scrivi in chat',
  mark: 'Segnala · tieni per la ruota',
  accept: 'Accetta invito',
  decline: 'Rifiuta invito',
  inspect: 'Ispeziona',
  album: 'Album e gesto speciale',
  discard: 'Posa oggetto',
  dash: 'Scatto · carta Dash',
  journal: 'Zaino e diario',
  one: 'Arma principale',
  two: 'Arma secondaria',
  fire: 'Spara',
  aim: 'Mira',
  interact: 'Interagisci',
  map: 'Mappa',
};
const data = [
  [
    ['face', 'Volto', ['Ovale', 'Squadrato', 'Affilato']],
    ['skin', 'Carnagione', ['#f1c7a6', '#dc9d73', '#c68a63', '#9b6346', '#683e2d']],
    ['hair', 'Capelli', ['Sfumatura', 'Rasato', 'Ciuffo']],
    ['beard', 'Barba', ['Tre giorni', 'Rasato', 'Folta']],
    ['hairColor', 'Colore capelli', ['#1d1c1a', '#362a25', '#77472d', '#b88d5a', '#a9a69a']],
  ],
  [
    [
      'outfit',
      'Divisa',
      [
        'Tecnica',
        'Maniche corte',
        'Mimetica',
        'Notturna',
        'Alta quota',
        'Bosco',
        'Contrada',
        'Crinale',
        'Soccorso',
      ],
    ],
    ['cloth', 'Tessuto', ['#48554a', '#324a5e', '#252829', '#886950', '#a09375']],
    ['vest', 'Corpetto', ['#293533', '#242b36', '#2e2a27', '#6a5942', '#858367']],
    ['gloves', 'Guanti', ['#23292a', '#464f41', '#815837', '#4a5562', '#b79f73']],
    ['accent', 'Dettagli', ['#eab259', '#cf623d', '#7ac8d5', '#c4d589', '#dfd9ce']],
  ],
  [
    ['gear', 'Equipaggiamento', ['Corpetto', 'Imbrago', 'Zaino']],
    ['accessory', 'Accessori', ['Auricolare', 'Occhiali', 'Cuffie']],
    ['gloves', 'Guanti', ['#23292a', '#464f41', '#815837', '#4a5562', '#b79f73']],
    ['vest', 'Finitura', ['#293533', '#242b36', '#2e2a27', '#6a5942', '#858367']],
    ['accent', 'Distintivo', ['#eab259', '#cf623d', '#7ac8d5', '#c4d589', '#dfd9ce']],
  ],
];
const settings = [
  [
    ['combattimento', 'Combattimento', ['Classic FPS', 'Assisted', 'Roguelike Auto']],
    ['aiutoMira', 'Intensità della mira assistita', 0, 1, 0.05],
    ['cambioAuto', 'Cambia arma a riserva esaurita'],
    ['ricaricaAuto', 'Ricarica automatica'],
    ['scavalcaAuto', 'Scavalca automaticamente'],
    ['rapidaCarte', 'Carte rapide in partita'],
    ['sensitivity', 'Sensibilità mouse', 0.1, 3, 0.05],
    ['airControl', 'Controllo in aria', 0, 1, 0.02],
    ['fov', 'Campo visivo verticale', 48, 95, 1],
    ['bob', 'Oscillazione della testa', 0, 1, 0.05],
    ['shake', 'Scosse della visuale', 0, 1, 0.05],
    ['lampi', 'Intensità dei lampi', 0, 1, 0.05],
    ['riduci', 'Riduci pulsazioni e contraccolpi'],
    ['toggle', 'Mira con un clic'],
    ['numbers', 'Danni sui bersagli', ['Nascosti', 'Numeri', 'Numeri e zona']],
    ['direction', 'Indica direzione dei colpi'],
    ['haptic', 'Vibrazione controller'],
  ],
  [],
  [
    ['master', 'Volume generale', 0, 1, 0.01],
    ['ambience', 'Ambiente', 0, 1, 0.01],
    ['fx', 'Effetti e movimento', 0, 1, 0.01],
    ['voice', 'Annunciatore, radio e voci del paese'],
    ['didascalie', 'Sottotitoli degli incontri'],
    ['hrtf', 'Audio binaurale · cuffie'],
  ],
];
export function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ profile, opt, binds, divise }));
  } catch {
    $('saved').textContent = 'SESSIONE';
  }
}
export function menu(avatar, onchange, prova) {
  paginaHome();
  const buttons = (sect, current) =>
    Array.from($(sect).children).forEach((b, i) => b.classList.toggle('active', i === current));
  const button = (label, fn) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = fn;
    return b;
  };
  function apply() {
    conservaDivisa();
    save();
    avatar.customize(profile);
  }
  $('name').value = profile.name;
  $('name').oninput = (e) => {
    profile.name = e.target.value.trim() || 'Stefanino';
    apply();
  };
  $('name').onblur = () => {
    $('name').value = profile.name;
  };
  function panel(i) {
    buttons('tabs', i);
    $('options').replaceChildren();
    for (const [k, title, values] of data[i]) {
      const row = document.createElement('div');
      row.className = 'choice';
      row.textContent =
        k === 'outfit' ? title + '  ' + (profile.outfit + 1) + ' / ' + values.length : title;
      const choices = document.createElement('div');
      row.appendChild(choices);
      if (values[0].startsWith('#')) {
        choices.className = 'palette';
        for (const [j, v] of values.entries()) {
          const sw = button('', () => {
            profile[k] = v;
            apply();
            panel(i);
          });
          sw.className = 'chip';
          sw.style.setProperty('--col', v);
          sw.setAttribute('aria-label', title + ' ' + (j + 1));
          sw.setAttribute('aria-pressed', profile[k] === v);
          choices.append(sw);
        }
      } else {
        const change = (d) => {
          const next = (profile[k] + d + values.length) % values.length;
          if (k === 'outfit') divisa(next);
          else profile[k] = next;
          apply();
          panel(i);
        };
        const a = button('‹', () => change(-1)),
          b = button('›', () => change(1)),
          out = document.createElement('output');
        a.setAttribute('aria-label', title + ' precedente');
        b.setAttribute(
          'aria-label',
          title + (k === 'outfit' || k === 'beard' ? ' successiva' : ' successivo'),
        );
        out.textContent = values[profile[k]];
        choices.append(a, out, b);
      }
      $('options').append(row);
    }
  }
  [...$('tabs').children].forEach((b, i) => (b.onclick = () => panel(i)));
  panel(0);
  avatar.customize(profile);
  let capture = null;
  function section(i) {
    capture = null;
    buttons('sections', i);
    const body = $('settingsBody');
    body.replaceChildren();
    body.scrollTop = 0;
    function row(t) {
      const a = document.createElement('div');
      a.className = 'setting';
      a.textContent = t;
      body.append(a);
      return a;
    }
    $('settings').classList.toggle('video13', i === 1);
    if (i === 1) pannello(body, opt, save, onchange, prova);
    else if (i <= 2) {
      for (const [k, t, min, max, step] of settings[i]) {
        const a = row(t),
          sel = Array.isArray(min),
          range = step !== undefined;
        const el = document.createElement(sel ? 'select' : 'input'),
          out = document.createElement('span');
        el.setAttribute('aria-label', t);
        if (sel) {
          min.forEach((title, z) => el.add(new Option(title, z)));
          el.value = opt[k];
        } else if (range) {
          a.append(out);
          Object.assign(el, { type: 'range', min, max, step, value: opt[k] });
          out.textContent = opt[k];
        } else {
          el.type = 'checkbox';
          el.checked = opt[k];
        }
        el.oninput = () => {
          opt[k] = sel || range ? Number(el.value) : el.checked;
          out.textContent = opt[k];
          onchange(k);
          save();
        };
        a.append(el);
        if (k === 'toggle' && combinazioneOpera(window, binds)) {
          const aiuto = document.createElement('p');
          aiuto.textContent =
            'Opera · Se sparando torni indietro, disattiva “Rocker gestures” nelle impostazioni di Opera. Oppure attiva “Mira con un clic” e rilascia il destro prima di sparare.';
          aiuto.id = 'miraOpera';
          el.setAttribute('aria-describedby', aiuto.id);
          body.append(aiuto);
        }
      }
      if (i === 0) comandoHome(body);
    } else if (i === 5) prova.tocco?.(body);
    else if (i === 3) {
      for (const [k, t] of Object.entries(labels)) {
        const b = button(pretty(binds[k]), () => {
          if (capture) section(3);
          else {
            capture = k;
            b.textContent = 'Premi un tasto…';
          }
        });
        b.setAttribute('aria-label', t + ' · ' + pretty(binds[k]));
        row(t).append(b);
      }
      row('Esc · Pausa').append(
        button('Ripristina', () => {
          Object.assign(binds, defaults);
          save();
          section(3);
        }),
      );
    } else {
      body.innerHTML =
        '<p>CALL OF STEFANINO<br>Esplorazione di Luco e sopravvivenza fino all’alba. Personaggi e creature di fantasia. Il bar è una ricostruzione interpretativa. Il suo interno e gli elementi ludici sono di fantasia.</p><p>Territorio modellato da dati di <a href="https://www.regione.toscana.it/-/geoscopio-wms" target="_blank">Regione Toscana</a>, DTM Firenze CC BY 3.0 IT, DSM 2021, uso del suolo 2019 e banca dati edifici. Particelle rielaborate da Agenzia delle Entrate, CC BY 4.0. Meta e WRI, CHMv2 2026, immagini © 2016 Vantor, CC BY 4.0. Contiene dati Copernicus Sentinel-2 modificati (2025). Cartografia © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a> ODbL 1.0. Ortofoto 2022 copyright AGEA in consultazione.</p><p>Three.js · MIT. Barlow e IBM Plex Mono · OFL. Licenze incluse.</p>';
    }
  }
  function captureKey(code) {
    if (!capture) return false;
    if (!['Escape', 'MetaLeft', 'MetaRight', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10'].includes(code)) {
      const collision = Object.keys(binds).find((k) => binds[k] === code);
      if (collision) binds[collision] = binds[capture];
      binds[capture] = code;
      save();
    }
    const sc = $('settingsBody').scrollTop;
    section(3);
    $('settingsBody').scrollTop = sc;
    return true;
  }
  [...$('sections').children].forEach((b, i) => (b.onclick = () => section(i)));
  section(0);
  return { captureKey, section };
}
