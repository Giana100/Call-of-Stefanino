'use strict';
const D = JSON.parse(document.getElementById('dati').textContent);
const qs = (s) => document.querySelector(s);
const tre = (a, b, c) => [a, b, c].map((nome) => D.volti.find((o) => o.id === nome));
function ritratto(o) {
  return `<img src="${o.foto}" alt="">`;
}
if (D.fondo) qs('.cielo').style.backgroundImage = `url(${D.fondo})`;
qs('.ritrattiIntro').innerHTML = tre('camilla', 'francesco', 'stefano').map(ritratto).join('');
const capitoli = {
  volti: [
    'I Boscaioli',
    'Le 21 schede anticipano la collezione. Nel gioco, ogni ritratto si sblocca al primo incontro.',
  ],
  carte: [
    'Potenziamenti',
    'Apri una carta per confrontare i livelli. A ogni aumento di livello ne scegli una tra cinque.',
  ],
  oggetti: [
    'Cimeli',
    'Cerca casse, frigoriferi e altari. Conservi gli effetti dei cimeli fino alla fine della partita.',
  ],
  coppie: [
    'Sinergie',
    'Riunisci entrambi gli ingredienti nella stessa partita. Il nuovo effetto si attiva in automatico.',
  ],
  eventi: [
    'Incarichi',
    'Segui l’indicatore sullo schermo e rispetta il tempo limite. Gli incarichi sono facoltativi.',
  ],
  regole: ['Come si gioca', ''],
};
const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const filtri = qs('#attrezzi'),
  famiglia = qs('#tipo'),
  rarita = qs('#rarita'),
  testo = qs('#q'),
  lista = qs('#lista'),
  dialog = qs('dialog');
let pagina;
const iniziale = () => (Object.hasOwn(capitoli, location.hash.slice(1)) ? location.hash.slice(1) : 'volti');
const color = (o) => D.colori[o.grado] || '#d7f690';
const grado = (o) => (pagina === 'volti' ? D.gradi[o.grado] : D.rarita[o.grado]);
const evidenza = (o) => `<span class="etichetta">${grado(o)}</span>`;
const accoppiate = (o) => D.coppie.filter((r) => r.a === o.nome || r.b === o.nome);
const formato = (t) => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
const listaNomi = (e) => e.map((o) => `<option value="${o}">${o}</option>`).join('');
function descrivi() {
  const k = iniziale();
  pagina = k;
  if (dialog.open) dialog.close();
  qs('#capitoli').innerHTML = Object.entries(capitoli)
    .map(
      ([p, [nome]]) =>
        `<a href="#${p}" ${k === p ? 'aria-current="page"' : ''}>${nome} ${D[p] ? '<i>' + D[p].length + '</i>' : ''}</a>`,
    )
    .join('');
  const active = qs('[aria-current]');
  const nav = qs('#capitoli');
  nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  qs('#nota').textContent = capitoli[k][1];
  filtri.hidden = k === 'regole';
  qs('#istruzioni').hidden = !filtri.hidden;
  lista.hidden = filtri.hidden;
  qs('#vuoto').hidden = true;
  if (filtri.hidden) return;
  const volti = k === 'volti';
  const fam =
    k === 'carte'
      ? ['Novità', 'Classiche', 'Cooperativa', 'Maestrie']
      : k === 'eventi'
        ? [...new Set(D.eventi.map((o) => o.ricompensa))]
        : [];
  famiglia.hidden = !fam.length;
  famiglia.innerHTML =
    '<option value="">' +
    (k === 'eventi' ? 'Tutti i premi' : 'Tutte le carte') +
    '</option>' +
    listaNomi(fam);
  rarita.hidden = !['volti', 'carte', 'oggetti'].includes(k);
  rarita.innerHTML = '<option value="">Tutte le rarità</option>' + listaNomi(volti ? D.gradi : D.rarita);
  testo.placeholder = {
    volti: 'Nome, ruolo o abilità',
    carte: 'Nome o effetto',
    oggetti: 'Cimelio o effetto',
    coppie: 'Ingrediente o sinergia',
    eventi: 'Incarico o ricompensa',
  }[k];
  lista.className = k;
  azzera();
}
function figure(o) {
  if (pagina === 'volti')
    return `<span class="busto">${ritratto(o)}<span class="orologio">${o.durata} s</span></span>
    <span class="nome">${evidenza(o)}<strong>${o.nome}</strong><span class="ruolo">${o.ruolo}</span>
    <span class="abilita">${o.titolo}</span></span>`;
  if (pagina === 'eventi')
    return `<span class="riga"><b class="etichetta">${formato(o.limite)}</b><strong>${o.nome}</strong><span>${o.testo}</span><em>${o.ricompensa}</em></span>`;
  const coppia = pagina === 'coppie';
  const nota = coppia ? 'Sinergia' : grado(o) + ' · ' + (o.tipo || 'Cimelio');
  return `<span class="icona">${o.segno}</span><span class="riga"><span class="etichetta">${nota}</span>
 <strong>${o.nome}</strong>
 ${coppia ? `<em>${o.a} + ${o.b}</em>` : ''}
 <span>${o.gradi ? o.gradi[0] : o.descrizione}</span></span>`;
}
function mostra() {
  if (pagina === 'regole') return;
  const parole = norm(testo.value.trim()).split(/\s+/);
  const perNome = pagina === 'volti' && D.volti.some((v) => norm(v.nome) === parole.join(' '));
  const elementi = D[pagina].filter((o) => {
    if (perNome && norm(o.nome) !== parole.join(' ')) return false;
    if (famiglia.value && famiglia.value !== (o.tipo || o.ricompensa)) return false;
    if (rarita.value && grado(o) !== rarita.value) return false;
    const descrizione = norm(
      [
        o.nome,
        o.ruolo,
        o.titolo,
        o.descrizione,
        o.passiva,
        o.speciale,
        o.a,
        o.b,
        o.tipo,
        o.testo,
        o.ricompensa,
        o.condizione,
        o.gradi?.[0],
      ].join(' '),
    );
    return parole.every((k) => descrizione.includes(k));
  });
  qs('#numero').textContent = elementi.length + ' / ' + D[pagina].length;
  qs('#vuoto').hidden = !!elementi.length;
  lista.replaceChildren(
    ...elementi.map((o) => {
      const e = document.createElement(['eventi', 'coppie'].includes(pagina) ? 'article' : 'button');
      e.style.setProperty('--r', color(o));
      if (e.tagName === 'BUTTON') {
        e.type = 'button';
        e.setAttribute('aria-haspopup', 'dialog');
        e.addEventListener('click', () => apri(o));
      }
      e.innerHTML = figure(o);
      return e;
    }),
  );
}
function azzera() {
  testo.value = famiglia.value = rarita.value = '';
  mostra();
}

function voce(k, v) {
  return `<section class="voce"><h3>${k}</h3><p>${v}</p></section>`;
}
function apri(o) {
  const volto = pagina === 'volti';
  const c = qs('#scheda');
  c.style.setProperty('--r', color(o));
  c.innerHTML = `<header>${volto ? ritratto(o) : o.segno}<div>${evidenza(o)}<h2 id="dTitolo">${o.nome}</h2>
  <b>${volto ? o.ruolo + ' · ' + o.durata + ' secondi' : o.tipo || 'Cimelio'}</b></div></header>`;
  if (volto)
    c.innerHTML +=
      `<p class="storia">${o.descrizione}</p>` +
      voce('Reclutamento', o.condizione) +
      voce('Passiva', o.passiva) +
      voce(o.titolo + ' · ' + o.tempo + ' s', o.speciale) +
      `<blockquote>«${o.saluto}»</blockquote>`;
  else {
    if (o.gradi) {
      const max = o.gradi.length,
        maestria = o.tipo === 'Maestrie';
      c.innerHTML += `<section class="grado"><label for="rango">Livello <output id="rangoOut"></output></label>
   <input type="range" id="rango" min="1" max="${max}" value="1" step="1" ${max === 1 ? 'disabled' : ''}>
   <p aria-live="polite" id="effetto"></p>${maestria ? '<small>La maestria non ha limite. Qui sono mostrati i primi dieci livelli.</small>' : ''}</section>`;
    } else
      c.innerHTML +=
        voce('Effetto', o.descrizione) +
        voce('Quantità massima', o.max === 1 ? 'Un esemplare' : o.max + ' esemplari');
    for (const q of accoppiate(o))
      c.innerHTML += voce(q.nome, `<b>Con ${q.a === o.nome ? q.b : q.a}</b> · ${q.descrizione}`);
    if (o.gradi) {
      const r = qs('#rango');
      const livello = () => {
        qs('#rangoOut').textContent = r.value + ' / ' + (o.tipo === 'Maestrie' ? '∞' : o.gradi.length);
        qs('#effetto').textContent = o.gradi[Number(r.value) - 1];
      };
      r.addEventListener('input', livello);
      livello();
    }
  }
  dialog.showModal();
  dialog.scrollTop = 0;
}
const video = D.risorse
  .map(([href, nome, tempo]) => `<a href="${href}"><span>${nome}</span><i>${tempo} ↗</i></a>`)
  .join('');
qs('#istruzioni').innerHTML = `<div class="guida">
<div><h2>Una stanza per il gruppo</h2>
<ol>
<li>Apri <a href="https://callofstefanino.online/" target="_blank" rel="noreferrer">il gioco</a> in Safari o Chrome. Ruota il telefono e scegli <b>Gioca subito</b>.</li>
<li>Dal menu apri <b>Cooperativa</b>, poi <b>Crea stanza</b>. Con <b>Condividi</b> scegli WhatsApp. Puoi anche copiare il link o il codice.</li>
<li>Gli altri toccano <b>Entra nella stanza</b> e poi <b>Pronto</b>. In una partita già iniziata scelgono prima l’equipaggiamento. Se il browser della chat non gestisce bene il gioco, apri il link in Safari o Chrome.</li>
<li>Quando siete pronti, chi ha creato la stanza preme <b>Avvia partita</b>. Potete entrare in otto, anche da dispositivi diversi.</li>
</ol>
<h2>La prima sera</h2>
<p>In solitaria scegli <b>Fino all’alba</b>. Usa lo stick sinistro per muoverti e trascina a destra per guardarti intorno. Su PC usa WASD e il mouse. Puoi scegliere il tiro manuale, la mira assistita o l’attacco automatico. Lancia le granate e attiva le armi mitologiche di persona.</p>
<p>Raccogli cristalli e scegli una carta per livello. In cooperativa, le carte ti aspettano dietro il pulsante Potere. In singolo la scelta normale ferma il tempo e la selezione rapida lo lascia scorrere.</p>
<h2>Quattro salti e gorgonzola</h2>
<p>Porta <b>Double Jump al livello 3</b> per aggiungere tre salti in aria al primo da terra. C’è un’altra strada. Prendi <b>Canguro di Luco</b> e <b>Piccione del Mugello</b> per sbloccare <b>Aviazione rurale</b>. Con il suo salto in più basta Double Jump al livello 2. Premi di nuovo il salto a ogni stacco.</p>
<p>Tieni la <b>Mitragliatrice a Uvetta</b> e abbina <b>Gorgonzola tossico</b> a <b>Pavimento di lava</b>. La sinergia <b>Fonduta del Mugello</b> estende l’aura di 2 metri. Se non trovi le carte che cerchi, usa <b>Cambia le carte</b> nella scelta completa. Ogni nuova mano a pagamento parte da 50 Stefanini e il costo sale di 25 a ogni cambio nella stessa scelta.</p>
<p class="discreto">Due prove con Aviazione rurale hanno richiesto 41 e 49 cambi di carte, per 3.125 e 3.750 Stefanini. Nel filmato dei salti la combinazione è pronta al livello 19. Al livello 22 arriva anche il quinto salto. Conserva una riserva per il Valeri. Il seme e la Fortuna influenzano le proposte.</p>
<p>Ascolta le voci. Avvicinati e usa <b>F</b> o il pulsante contestuale. Puoi avere due alleati in solitaria, di più con Capobranco. La squadra online ne condivide quattro nelle impostazioni iniziali. Quando senti il saluto mancano dieci secondi.</p>
</div>
<aside><h2>Da sera a mattina</h2>
<div class="ore">${D.fasi.map((o) => `<div><b>${o.ora}</b><span>${o.name}</span></div>`).join('')}</div>
<p>Affronta i miniboss al quarto e al decimo minuto. Dopo il boss finale puoi cercare la corriera, continuare all’infinito o aumentare la difficoltà con Inferno. In squadra decide il caposquadra.</p>
${video ? `<h2>Materiali di gioco</h2><div class="risorse">${video}</div>` : ''}
<p class="discreto">Le figure sono ricostruzioni stilizzate in Blender dai riferimenti disponibili. I ruoli e le battute sono di fantasia. Le voci sono sintetiche. I due Simone si distinguono per ruolo e ritratto.</p>
</aside></div>`;
for (const el of [famiglia, rarita, testo]) el.addEventListener('input', mostra);
qs('#azzera').addEventListener('click', azzera);
qs('#chiudi').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});
window.addEventListener('hashchange', () => {
  descrivi();
  document.querySelector('nav').scrollIntoView({ block: 'start' });
});
descrivi();
