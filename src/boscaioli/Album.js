import * as T from 'three';
import { BOSCAIOLI, GRADO, COLORI } from './Nomi.js';
import { Figura, liberaFigure, ritratto, TINTE } from './Officina.js';
import { orologio } from '../alba/Tempo.js';
const $ = (id) => document.getElementById(id),
  due = (n) => String(n).padStart(2, '0');
const scena = () => {
  const s = new T.Scene();
  s.background = new T.Color('#182726');
  s.add(new T.HemisphereLight(0xfff6eb, 0xc6a789, 1.71));
  for (const [x, y, z, col, i] of [
    [-3, 4, 3, 0xffe2c3, 2.62],
    [4, 2, 2, 0xb4d5ff, 1.42],
    [1, 2, -3, 0xffd892, 3.72],
  ]) {
    const o = new T.DirectionalLight(col, i);
    o.position.set(x, y, z);
    s.add(o);
  }
  const piede = new T.Mesh(
    new T.CircleGeometry(1.7, 48),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;void main(){
   float d=length(p);
   float r=smoothstep(.003,0.,abs(d-.411))*.33+smoothstep(.0015,0.,abs(d-.37))*.16;
   gl_FragColor=vec4(mix(vec3(.01,.03,.02),vec3(.87,.98,.66),step(0.01,r)),r+.68*exp(-19.*d*d));}`,
    }),
  );
  piede.rotation.x = -Math.PI / 2;
  s.add(piede);
  return s;
};
const pins = `<svg viewBox="0 0 64 60" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="3" aria-hidden="true"><path d="M31 51V7L13 27h8L9 41h46L43 27h7L31 7M14 51h36M18 56h27M6 32l5-6M57 31l-4-5"/></svg>`;
export class Album {
  constructor(c, registro) {
    this.c = c;
    this.mem = registro;
    this.view = document.createElement('dialog');
    this.view.id = 'raccolta';
    this.view.setAttribute('aria-label', 'Collezione dei Boscaioli');
    document.body.append(this.view);
    this.view.innerHTML = `<header>${pins}<div><small>Luco di Mugello &nbsp; / &nbsp; Collezione</small><h2>I Boscaioli</h2></div><strong id="quantiB"></strong><button id="esciB" aria-label="Torna al menu">×</button></header>
  <div class="albumCorpo"><section><div class="grigliaB" id="grigliaB"></div><div id="medaglieB"></div></section>
   <div id="palcoB" aria-label="Trascina per ruotare il personaggio" tabindex="0"><div class="mancaB"></div><div id="angoloB"><span>↔</span> Trascina per ruotare</div></div>
   <section id="datiB"></section>
  </div>`;
    this.camera = new T.PerspectiveCamera(27, 1, 0.05, 32);
    const palco = $('palcoB');
    palco.onpointerdown = (e) => {
      palco.setPointerCapture(e.pointerId);
      this.last = e.clientX;
    };
    palco.onpointermove = (e) => {
      if (!palco.hasPointerCapture(e.pointerId)) return;
      this.angolo += (e.clientX - this.last) * 0.014;
      this.last = e.clientX;
    };
    palco.onwheel = (e) => {
      this.zoom = Math.max(0.86, Math.min(1.57, this.zoom - e.deltaY * 0.001));
      e.preventDefault();
    };
    $('esciB').onclick = () => this.view.close();
    this.view.onclose = () => this.fine();
    $('boscaioli').onclick = () => this.apri();
    this.conta();
  }
  conta() {
    $('totaliB').textContent = due(this.mem.totale) + ' / ' + BOSCAIOLI.length;
  }
  get aperto() {
    return this.view.open;
  }
  apri() {
    if (this.aperto || !this.c?.manager || !this.c.engine?.renderer) return;
    this.scena ??= scena();
    this.t = 0;
    this.zoom = 1;
    this.conta();
    $('menu').hidden = true;
    this.view.showModal();
    const lista = $('grigliaB');
    lista.replaceChildren();
    for (const [i, v] of BOSCAIOLI.entries()) {
      const nota = this.mem.scheda(v.id),
        btn = document.createElement('button');
      btn.className = nota ? 'scoperto' : 'segreto';
      btn.title = nota ? v.nome : 'Sconosciuto ' + due(i + 1);
      btn.setAttribute('aria-label', btn.title);
      btn.style.setProperty('--r', nota ? COLORI[v.grado] : '#79918e');
      btn.innerHTML = `<img alt="" src="${ritratto(v.id)}"><span>${due(i + 1)}</span>`;
      btn.onclick = () => this.scegli(i);
      lista.append(btn);
    }
    $('quantiB').textContent = this.mem.totale + ' / ' + BOSCAIOLI.length;
    $('medaglieB').innerHTML =
      this.mem.spunte
        .map(
          (v) =>
            `<div class="${v.ok ? 'fatto' : ''}"><i>${v.ok ? '◆' : '◇'}</i> ${v.nome}<small>${Math.min(this.mem.totale, v.n)} / ${v.n}</small></div>`,
        )
        .join('') + (this.mem.salvato ? '' : '<div>Salvataggio locale non disponibile</div>');
    this.scegli(
      Math.max(
        0,
        BOSCAIOLI.findIndex((v) => this.mem.scheda(v.id)),
      ),
    );
    $('esciB').focus({ preventScroll: true });
  }
  scegli(i) {
    const v = BOSCAIOLI[i],
      d = this.mem.scheda(v.id);
    this.idx = i;
    this.fig?.chiudi();
    this.fig = null;
    for (const [n, node] of [...$('grigliaB').children].entries())
      node.setAttribute('aria-pressed', i === n);
    const dati = $('datiB');
    dati.scrollTop = 0;
    dati.style.setProperty('--r', d ? COLORI[v.grado] : '#c9d8d4');
    this.view.classList.toggle('mistero', !d);
    if (!d) {
      this.view.querySelector('.mancaB').innerHTML = `<img alt="" src="${ritratto(v.id)}"><b>?</b>`;
      dati.innerHTML = `<small>Figura ${due(i + 1)} &nbsp; / &nbsp; ${BOSCAIOLI.length}</small><h3>Sconosciuto</h3><p>I Boscaioli si nascondono per il paese. Ascolta le voci, guarda sui tetti e scendi nelle gallerie.</p><div class="schedaB"><span>Come sbloccarlo</span>Avvicinati durante una partita fino all’alba. L’incontro sarà sufficiente.</div>`;
      return;
    }
    this.angolo = -0.28;
    this.fig = new Figura(v.id, { lod: 0, variante: d.variante });
    this.scena.add(this.fig.root);
    const unlocked = v.frasi.filter((_, k) => d.frasi & (1 << k));
    dati.innerHTML = `<small>${GRADO[v.grado]} &nbsp; / &nbsp; ${v.durata} s &nbsp; / &nbsp; ${v.ruolo}</small>
    <h3>${v.nome}</h3><p>${v.descrizione}</p>
    <div class="schedaB"><span>${v.titolo} &nbsp; · &nbsp; ${v.tempo} s</span>${v.speciale}<em>${v.passiva}</em></div>
    <div class="numeriB">${[
      [d.incontri, 'Incontri'],
      [orologio(d.decimi / 10), 'In squadra'],
      [d.uccisi, 'Abbattuti'],
      [d.rianimati, 'Rianimati'],
    ]
      .map(([n, k]) => `<span><b>${n}</b>${k}</span>`)
      .join('')}</div>
    <div class="coloriB"><span>Divisa</span>${TINTE.map((q, i) => `<button data-tinta="${i}" aria-pressed="${d.variante === i}" title="${q}" aria-label="${q}"></button>`).join('')}<b id="nomeTinta">${TINTE[d.variante]}</b></div>
    <div class="paroleB"><span>Battute &nbsp; ${unlocked.length}/4</span><button id="ascoltaB" aria-label="Ascolta la battuta successiva"></button></div>`;
    for (const btn of dati.querySelectorAll('[data-tinta]'))
      btn.onclick = () => {
        const n = Number(btn.dataset.tinta);
        this.mem.cambia(v.id, n);
        this.fig.variante(n);
        $('nomeTinta').textContent = TINTE[n];
        for (const k of dati.querySelectorAll('[data-tinta]')) k.setAttribute('aria-pressed', k === btn);
      };
    let k = 0;
    const frase = () => ($('ascoltaB').textContent = '▷   «' + unlocked[k] + '»');
    frase();
    $('ascoltaB').onclick = async () => {
      if (this.prev) k = (k + 1) % unlocked.length;
      frase();
      this.prev = true;
      await this.c.audio.unlock?.();
      const sample = this.c.audio.bosco.prendi(v.id + v.frasi.indexOf(unlocked[k]));
      if (sample) this.c.audio.play('campo', { buffer: sample, priority: 6, rate: 1 });
    };
    this.prev = false;
  }

  tasto(e) {
    if (e.code === 'Escape') {
      this.view.close();
      e.preventDefault();
      return;
    }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      this.scegli((this.idx + (e.code === 'ArrowRight' ? 1 : -1) + BOSCAIOLI.length) % BOSCAIOLI.length);
      $('grigliaB').children[this.idx].scrollIntoView({ block: 'nearest' });
      e.preventDefault();
    }
  }
  frame(dt) {
    const m = this.c.engine.renderer,
      cam = this.camera;
    this.t += dt;
    const rect = $('palcoB').getBoundingClientRect();
    if (!(rect.width > 0)) return;
    const scale = this.fig?.size || 1.81,
      height = scale * (this.fig?.id === 'cassano' ? 1.72 : 1);
    const dist = Math.max(
      (height * 2.41 * innerHeight) / rect.height / this.zoom,
      (1.95 * innerHeight) / rect.width,
    );
    cam.position.set(0, scale * 0.72, dist);
    cam.lookAt(0, scale * 0.45, 0);
    cam.aspect = innerWidth / innerHeight;
    cam.setViewOffset(
      innerWidth,
      innerHeight,
      innerWidth * 0.5 - rect.x - rect.width * 0.5,
      innerHeight * 0.5 - rect.y - rect.height * 0.47,
      innerWidth,
      innerHeight,
    );
    if (this.fig) {
      this.fig.root.rotation.y = this.angolo + Math.sin(this.t * 0.62) * 0.11;
      this.fig.posa('ritratto', (this.t / 3.93) % 1, dt, 0.065 * Math.sin(this.t * 1.42));
    }
    const auto = m.autoClear;
    m.autoClear = true;
    m.setRenderTarget(null);
    m.render(this.scena, cam);
    m.autoClear = auto;
  }
  fine() {
    this.fig?.chiudi();
    this.fig = null;
    this.mem.salva();
    liberaFigure(true);
    $('menu').hidden = false;
    $('boscaioli').focus({ preventScroll: true });
  }
}
