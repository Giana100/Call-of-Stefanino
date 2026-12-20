import { Figura, preparaBoscaioli } from './boscaioli/Officina.js';
import { Avvio } from './avvio/Avvio.js';
import { preparaProgrammi } from './avvio/programmi.js';
import { Cooperativa } from './online/Cooperativa.js';
import { EQUIPMENT, FOOD, foodUnlocked } from './sistemi/Dispensa.js';
import { mete } from './quartieri/Mete.js';
import { Atlante } from './sistemi/Atlante.js';
import { Interfaccia } from './sistemi/Interfaccia.js';
import { proteggiPartita } from './superficie.js';
import { gestisciPuntatore } from './puntatore.js';
import { rilievo } from './fisica/Rilievo.js';
import { createGeo } from './geodebug.js';
import { createWorld } from './world.js';
import { ingresso } from './paese/Ingresso.js';
import { createAvatar } from './avatar.js';
import { createLevel } from './level.js';
import { GameModeManager, durata } from './modalita.js';
import { cintura } from './dispensa/Cintura.js';
import { FAMIGLIE, famiglia } from './dispensa/Scorte.js';
import { mirino } from './dispensa/Mirino.js';
import { vetrina } from './arsenale.js';
import { ProgressionManager } from './catalogo.js';
import { Studio } from './moto/Studio.js';
import { Officina } from './dispensa/Officina.js';
import { portatile } from './video/Profili.js';
import { Cadenza, Regolatore } from './video/Regolatore.js';
import { BancoProva } from './video/BancoProva.js';
import { Diagnosi } from './video/Diagnosi.js';
let diagnosi;
import { Regia } from './moto/Regia.js';
import { provino } from './paese/Provino.js';
import { makePlayer } from './player.js';
import { createViewmodel } from './viewmodel.js';
import { createAudio } from './audio.js';
import { createEffects } from './effetti.js';
import { menu, binds, profile, opt, pretty } from './menu.js';
const $ = (s) => document.getElementById(s),
  game = $('game'),
  D = Math.PI / 180;
import { Comandi } from './tocco/Comandi.js';
import { save, videoSalvato } from './menu.js';
import { Mira } from './alba/Mira.js';
const mira = new Mira();
const avvio = new Avvio({ salvato: videoSalvato, save });
const report = (e) => {
  if (avvio.interrotto) return;
  if (!avvio.stats.ready) {
    avvio.fail();
    document.getElementById('recuperoVideo')?.remove();
  }
  $('fail').hidden = false;
  $('fail').textContent = e?.message?.startsWith('Download di Luco')
    ? e.message
    : 'Avvio interrotto · ' +
      String(e?.message || e).replace(/[.]+$/, '') +
      '. Verifica WebGL 2 e ricarica la pagina.';
  console.error(e);
};
addEventListener('error', (e) => {
  if (e.error) report(e.error);
});
addEventListener('unhandledrejection', (e) => report(e.reason));
const cadenza = new Cadenza(),
  regolatore = new Regolatore(),
  banco = new BancoProva();
let controlli;
const servizio = {
  banco,
  tocco: (body) => controlli?.editor.impostazioni(body),
  consenti: () => mode === 'menu' && !started && !online?.playing,
  esegui: (done) => {
    if (!servizio.consenti()) return done(null);
    diagnosi?.chiudi();
    banco.avvia({ engine, manager, opt, player, vm, orologio: cadenza }, (r) => {
      last = 0;
      cadenza.reset();
      done(r);
    });
  },
  misure() {
    if (!engine) return '';
    const p = engine.pbr.info,
      canvas = engine.renderer.domElement;
    const volume = portatile(opt)
      ? engine.film?.stats?.hdr
        ? 'Mobile HDR'
        : 'Mobile'
      : engine.hdr
        ? 'HDR'
        : 'Profilo compatibile senza HDR';
    const cap = p.error ? 'Materiali incorporati' : 'Ambiente fino a ' + p.selected + ' px';
    return (
      canvas.width +
      ' × ' +
      canvas.height +
      ' px  ·  ' +
      volume +
      '. ' +
      cap +
      ', armi fino a ' +
      engine.video.fpsTextures +
      ' px.' +
      (opt.dynamic ? ' Obiettivo ' + opt.goal + ' FPS.' : '')
    );
  },
};
const avatar = createAvatar($('avatar')),
  audio = createAudio(),
  editor = menu(avatar, configure, servizio);
const progress = new ProgressionManager();
let online,
  manager,
  showroom,
  editing = false,
  monitor = false,
  music = false;
let geo,
  regia,
  studio,
  restoreStudio,
  officina,
  engine,
  level,
  player,
  vm,
  fx,
  mode = 'menu',
  view = '',
  started = false,
  last = 0,
  promptTime = 0,
  seenTime = 0,
  transfer = 0;
let escRelease = null;
let holdAim = false,
  arrow = {},
  keys = {},
  stats = [],
  windowMs = 0,
  nframes = 0,
  statText = '',
  lastHud = 0,
  maxDt = 0,
  allMs = 0,
  allFrames = 0;
const toMs = () => performance.now();
const frontespizio = ingresso({ stato: () => ({ mode, view }), binds, pretty, opt });
function configure(k) {
  audio.volume(opt.master, opt.ambience, opt.fx);
  if (!k || k === 'video' || k === 'evening') {
    regolatore.reset();
    cadenza.reset();
    windowMs = nframes = 0;
    engine?.tune(opt);
    if (k === 'video') avvio.dettagli?.programma(580);
    vm?.regola(engine.video.fpsTextures);
    if (manager) manager.session.low = opt.quality === 0;
  }
  $('perf').hidden = !(opt.stats || monitor);
}
function resize() {
  avatar.resize();
  engine?.resize();
  geo?.resize();
  studio?.resize();
  vm?.resize(innerWidth / innerHeight);
  const out = document.querySelector('#settings.video13 .param13');
  if (out) out.textContent = servizio.misure();
}
addEventListener('resize', resize);
function display(text, seconds = 2) {
  $('message').textContent = text;
  promptTime = seconds;
}
function locationLabel(text) {
  $('landmark').textContent = text;
  seenTime = 2.4;
  $('discovery').style.opacity = 1;
}
function controls(on) {
  $('menu').hidden = on;
  $('hud').hidden = !on;
  game.hidden = false;
  document.body.dataset.mode = on ? 'play' : 'menu';
}
function panel(name = '') {
  view = name;
  if (avvio.stats.ready) $('menu').inert = !!name && mode === 'menu';
  $('survivalPanel').hidden = !['cards', 'shop', 'journal', 'banco'].includes(name);
  if (!$('survivalPanel').hidden) manager.session.gui.open(name);
  $('overlay').hidden = !name;
  for (const k of ['pause', 'settings', 'mapBox', 'over', 'dev', 'arsenal']) $(k).hidden = name !== k;
  if (name === 'settings') editor.section(0);
  if (name === 'arsenal') {
    countOwned();
    showroom ??= vetrina(
      progress,
      (id) => {
        const c = manager.session,
          tool = EQUIPMENT[id];
        if (manager.night || !tool || (c.run && !c.inventory().includes(id))) return;
        if (!foodUnlocked(c.diary, id) || (tool.oneUse && !c.loadout?.items.includes(id))) return;
        if (!tool.oneUse) {
          c.diary.carry(id);
          if (progress.has(id)) progress.equip(id);
        }
        if (c.run && c.inventory().includes(id)) player.equip(id, true);
        countOwned();
      },
      () => manager?.session,
    );
    showroom.open();
  }
  if (mode === 'menu' && name) {
    const btn = $(name)?.querySelector('button.close');
    btn?.focus({ preventScroll: true });
  }
}
function resetInput() {
  mira.reset();
  controlli?.reset();
  disarmaUscita();
  if (regia) regia.keys = {};
  keys = {};
  arrow = {};
  holdAim = false;
  player?.cancel();
}
const mouse = gestisciPuntatore(game, {
  pausa: () => pause(),
  riprendi: () => audio.unlock(),
  avviso: (state) => {
    const node = $('mouseInfo');
    node.hidden = !state;
    node.dataset.state = state;
    node.textContent =
      state === 'ripristino'
        ? 'Ripristino del mouse…  ·  Esc per restare in pausa'
        : state === 'ripresa'
          ? 'Clic o un tasto di movimento per riprendere'
          : state === 'libero'
            ? 'Clic per bloccare il mouse  ·  Frecce per ruotare'
            : state
              ? 'Mouse libero  ·  Frecce per ruotare'
              : '';
  },
});
function play(daEsc = false) {
  if (perso || !engine || !player || $('play').disabled) return;
  const fresh = !started;
  mode = 'play';
  controls(true);
  panel();
  resetInput();
  game.focus({ preventScroll: true });
  if (!controlli || controlli.mouse) mouse.entra(daEsc === true);
  else mouse.esci();
  if (!mouse.attesa) audio.unlock();
  audio.volume(opt.master, opt.ambience, opt.fx);
  if (fresh) {
    started = true;
    if (!manager.night) locationLabel('Valeri');
    if (!controlli?.touch)
      display(
        controlli?.pad
          ? 'A  Salto　 /　 X  Interagisci　 /　 LT  Mira　 /　 RT  Attacca'
          : manager.night
            ? pretty(binds.interact) +
              '  Interagisci    /    ' +
              (manager.session.coop ? 'J' : pretty(binds.journal)) +
              '  Zaino e diario    /    ' +
              pretty(binds.cycle) +
              '  Dotazione'
            : pretty(binds.map) +
              '   Mappa    /    Esc   Pausa    /    ' +
              pretty(binds.cycle) +
              '   Dotazione    /    ' +
              pretty(binds.inspect) +
              '   Ispeziona',
        3.5,
      );
  }
  if (profile.name !== $('username').textContent) $('username').textContent = profile.name;
  vm.customize(profile);
  vm.resize(innerWidth / innerHeight);
  last = 0;
  windowMs = nframes = 0;
  transfer = 0;
  $('fade').style.opacity = 0;
}
let sagome;
function pause(page = 'pause') {
  sagome?.toggle(false);
  if (!started || mode === 'menu' || mode === 'squad') return;
  mode = 'pause';
  resetInput();
  $('geoBtn').hidden = $('motionBtn').hidden = $('edit').hidden = !!manager.session.coop;
  if (['shop', 'journal', 'cards', 'team', 'banco'].includes(page)) {
    audio.unlock();
    manager.sound.stopNotes();
    manager.sound.stopSpeech();
  } else audio.suspend(true);
  mouse.esci();
  const s = player.s;
  $('recap').textContent = manager.night
    ? 'Luco fino all’alba' +
      '    /    ' +
      durata(manager.t) +
      '    /    ' +
      manager.kills +
      ' eliminati    /    ' +
      manager.bosses +
      ' boss'
    : s.shots +
      ' colpi   ·   ' +
      s.hits +
      ' centri   ·   ' +
      Math.floor(s.time / 60) +
      ' min ' +
      Math.floor(s.time % 60) +
      ' s' +
      (opt.stats ? '\n' + statText : '');
  $('pause').querySelector('.arm').hidden = manager.night;
  panel(page);
}
function closePanel() {
  if (view === 'over') return toMenu();
  if (mode === 'menu') panel();
  else if (view === 'mapBox') play();
  else panel('pause');
}
function countOwned() {
  manager?.session?.diary?.fiorini?.aggiorna();
  const n = FOOD.filter((a) => foodUnlocked(manager?.session.diary, a.id)).length;
  text('owned', String(n).padStart(2, '0') + ' / ' + FOOD.length);
  text('handle', profile.name);
}
function edit(on = true, daEsc = false) {
  editing = on;
  $('menu').classList.toggle('editing', on);
  $('wardrobe').hidden = !on;
  $('hub').hidden = on;
  if (started) {
    if (!on) {
      manager.game.zombies.rig.profile(profile);
      return play(daEsc);
    }
    mode = 'menu';
    controls(false);
    panel();
  }
  countOwned();
  avatar.home?.(!on);
  avatar.resize();
  last = 0;
}
function resetSession() {
  regia?.end();
  if (player?.s.indoor) level.changeRoom(player);
  manager.clear();
  fx.reset();
  resetInput();
  stats = [];
  allFrames = allMs = nframes = windowMs = promptTime = seenTime = 0;
  lastHud = 0;
  started = false;
  monitor = false;
  statText = '';
  text('perf', '');
  text('event', '');
  text('message', '');
  $('fade').style.opacity = 0;
  $('perf').hidden = !opt.stats;
  $('discovery').style.opacity = 0;
  manager.mix = 0;
  mouse.esci();
  panel();
}
function toMenu() {
  if (online?.page || online?.room) online.leave();
  mode = 'menu';
  resetSession();
  controls(false);
  edit(false);
  audio.suspend(!music);
  regolatore.reset();
  engine.adatta(opt);
  engine.resize(Math.min(0.9, opt.resolution));
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}
function start(night, test = null, skip = false, orePiccole = false) {
  sagome?.toggle(false);
  if (!manager || $('play').disabled) return;
  resetSession();
  if (!night) manager.session.diary.fiorini.aggiorna();
  manager.orePiccole = !!(orePiccole && night && !test);
  audio.unlock();
  audio.volume(opt.master, opt.ambience, opt.fx);
  player = manager.session.player = makePlayer(level, audio, EQUIPMENT, manager.session);
  manager.session.operatore.start(profile);
  regolatore.reset();
  engine.adatta(opt);
  if (night && !test && !skip) {
    mode = 'intro';
    controls(true);
    $('hud').hidden = true;
    $('cut').hidden = false;
    $('fade').style.opacity = 1;
    last = 0;
    return;
  }
  monitor = !!test && !test.online && $('monitor').checked;
  $('perf').hidden = !(monitor || opt.stats);
  manager.start(night, test);
  if (test?.online) {
    mode = 'squad';
    return;
  }
  play();
}
function skipIntro() {
  if (mode !== 'intro') return;
  manager.start(true);
  play();
}
function gameOver() {
  mode = 'over';
  resetInput();
  mouse.esci();
  manager.finish();
  $('hud').hidden = true;
  panel('over');
}
function syncMusic() {
  $('listen').setAttribute('aria-pressed', music);
  $('listen').setAttribute('aria-label', music ? 'Disattiva audio del menu' : 'Attiva audio del menu');
  $('listen').querySelector('span').textContent = music ? 'AUDIO ON' : 'AUDIO OFF';
}
$('listen').onclick = () => {
  music = !music;
  if (music) audio.unlock();
  else audio.suspend(true);
  syncMusic();
};
$('skip').onclick = skipIntro;
$('edit').onclick = $('person').onclick = () => {
  if (!online?.room) edit(true);
};
$('doneEdit').onclick = () => (online?.changing ? online.done() : edit(false));
$('play').onclick = $('dayAgain').onclick = () => start(false);
$('night').onclick = () => start(true);
$('orePiccole').onclick = () => start(true, null, true, true);
$('retry').onclick = () => start(true, null, true, manager.orePiccole);
document.querySelectorAll('.return').forEach((b) => (b.onclick = toMenu));
document.querySelectorAll('.arm').forEach((b) => (b.onclick = () => panel('arsenal')));
$('testTime').onclick = () =>
  start(true, {
    seconds: Math.min(3600, Math.max(0, Number($('jump').value) || 0)),
    boss: $('force').value || null,
    stage: +$('stage').value || null,
    hour: $('hour').value === '' ? undefined : +$('hour').value,
    weather: $('weather').value,
    modifier: $('modifier').value,
    incident: $('incident').value,
    kit: $('sampleWeapon').value === '' ? undefined : Number($('sampleWeapon').value),
  });
for (const w of FOOD) $('sampleWeapon').add(new Option(w.name, w.id));
$('benchmark').onclick = () => {
  $('monitor').checked = true;
  start(true, {
    seconds: 840,
    modifier: 'none',
    stress: true,
    seed: 88,
    kit: $('sampleWeapon').value === '' ? undefined : Number($('sampleWeapon').value),
  });
};
$('continue').onclick = play;
document.querySelectorAll('.settings').forEach((b) => (b.onclick = () => panel('settings')));
document.querySelectorAll('.close,.closePanel').forEach((b) => (b.onclick = closePanel));
function map() {
  pause('mapBox');
  manager.session.atlas.open();
}
$('mapBtn').onclick = map;
function animationStudio() {
  if (!manager || editing || mode === 'studio') return;
  const prev = mode,
    screen = view,
    focus = document.activeElement;
  if (mode === 'play') pause();
  restoreStudio = () => {
    studio.hide();
    mode = prev;
    if (prev === 'play') {
      mode = 'pause';
      pause();
    } else {
      panel(screen);
      focus?.focus({ preventScroll: true });
    }
    last = 0;
  };
  studio ??= new Studio(profile, () => restoreStudio());
  studio.a.subject.spec = null;
  studio.setPerson();
  mode = 'studio';
  studio.open();
  last = 0;
}
$('motionBtn').onclick = $('motionDev').onclick = animationStudio;
$('dispensaDev').onclick = () => {
  if (!manager || editing || officina) return;
  const prev = mode;
  const esci = () => {
    officina?.chiudi();
    officina = null;
    mode = prev;
    last = 0;
    $('dispensaDev').focus({ preventScroll: true });
  };
  officina = new Officina(profile, esci);
  mode = 'officina';
  last = 0;
};
function survey() {
  if (!engine || !started || mode === 'geo') return;
  if (mode === 'play') pause();
  manager.survey(true, fx);
  level.survey(true);
  panel();
  mode = 'geo';
  $('hud').hidden = true;
  geo ??= createGeo(engine, () => {
    geo.close();
    level.survey(false);
    manager.survey(false, fx);
    mode = 'pause';
    $('hud').hidden = false;
    const s = player.s;
    engine.draw(0, s, vm);
    pause();
  });
  if (player.s.indoor) {
    const pos = engine.cam.position.clone(),
      quaternion = engine.cam.quaternion.clone();
    engine.cam.position.set(68.35661, engine.alt(68.35661, -137.95406) + 1.68, -137.95406);
    engine.cam.rotation.set(0.08, 0.806, 0, 'YXZ');
    geo.open();
    engine.cam.position.copy(pos);
    engine.cam.quaternion.copy(quaternion);
  } else geo.open();
}
$('geoBtn').onclick = survey;
function jumpTo(destination) {
  if (manager.night) {
    manager.session.atlas.goto(destination);
    return;
  }
  fx.reset();
  if (player.s.indoor) level.changeRoom(player);
  const o = manager.session.stores.stores[2];
  const spots = {
    edi: [o.x + o.n * 3, o.z + o.m * 3, Math.atan2(-o.n, o.m), -0.059, 'Edicola'],
    range: [...level.rangePoint, level.rangeYaw, level.rangePitch, 'Area bersagli'],
    val: [68.35661, -137.95406, -0.806, 0.08, 'Valeri'],
    jim: [-156.1, 122.3, -0.922, 0.092, 'Bar Jimmy'],
  };
  const [x, z, yaw, pitch, name] = spots[destination] ?? mete[destination].arrivo;
  player.moveTo(x, z, yaw, pitch);
  locationLabel(name);
  player.s.posture = 0;
  play();
}
$('toRange').onclick = $('goRan').onclick = () => jumpTo('range');
$('home').onclick = $('goVal').onclick = () => jumpTo('val');
$('goJim').onclick = () => jumpTo('jim');
$('goEdi').onclick = () => jumpTo('edi');
$('meteArtigiani').onclick = (e) => {
  const k = e.target.closest('button')?.dataset.meta;
  if (k && Object.hasOwn(mete, k)) jumpTo(k);
};
function action(code, down) {
  const k = Object.keys(binds).find((n) => binds[n] === code);
  if (!k) {
    if (code.startsWith('Arrow')) arrow[code] = down;
    return;
  }
  if (
    down &&
    (k === 'fire' ||
      k === 'aim' ||
      k === 'melee' ||
      k === 'grenade' ||
      k === 'cycle' ||
      k === 'one' ||
      k === 'two')
  )
    mira.manuale(0.45);
  if (k === 'aim' && opt.toggle && !EQUIPMENT[player.s.weapon].secondario) {
    if (down) keys.aim = holdAim = !holdAim;
    return;
  }
  if (down && !keys[k]) {
    if (online?.playing) {
      if (!online.aid.allow(k)) return;
      online.replica.press(k);
      if (k === 'interact' || k === 'discard') {
        keys[k] = true;
        return;
      }
    }
    if (k === 'journal') return pause('journal');
    if (k === 'map') return map();
    if (k === 'cycle') {
      const ids = manager.session.inventory();
      player.equip(ids[(ids.indexOf(player.s.weapon) + 1) % ids.length]);
      return;
    }
    if (k === 'interact' && player.s.rapida) return;
    if (k === 'interact' && manager.session.interactions?.activate(player.s)) {
      keys[k] = true;
      return;
    }
    if (k === 'interact' && manager.loot.near) {
      const l = manager.loot.near;
      if (progress.discover(l.id)) {
        progress.equip(l.id);
        const c = manager.session;
        c.loadout.pickup(l, player, c.run);
        c.diary.carry(l.id);
        manager.items.push(l.name);
        display('SCOPERTA    /    ' + l.name + '     ·     ' + pretty(binds.inspect) + '   Ispeziona', 3);
        audio.play('interact');
        countOwned();
      }
      return;
    }
    if (k === 'interact' && (manager.night || player.s.layer || player.s.climbing)) return;
    if (k === 'interact' && level.context(player.s) && level.context(player.s) !== 'Scavalca') {
      if (!transfer) {
        transfer = 0.28;
        audio.play('interact');
        resetInput();
      }
      return;
    }
    player.press(k);
  }
  keys[k] = down;
}
document.addEventListener('keydown', (e) => {
  if (officina || controlli?.editor?.aperto) return;
  if (manager?.session?.album?.aperto) return manager.session.album.tasto(e);
  if (frontespizio.tasto(e)) return;
  if (banco.acceso) {
    if (e.code === 'Escape') banco.fine(false);
    e.preventDefault();
    return;
  }
  if (e.code === 'F10' && avvio.stats.ready) {
    e.preventDefault();
    if (!e.repeat) {
      diagnosi ??= new Diagnosi(engine, manager, vm, avvio, opt);
      if (!diagnosi.aperto) diagnosi.apri();
      else if (!e.shiftKey) diagnosi.chiudi();
      if (e.shiftKey && mode === 'play') diagnosi.cambia(1);
    }
    return;
  }
  if (
    diagnosi?.aperto &&
    mode === 'play' &&
    !online?.radio.writing &&
    (e.code === 'PageUp' || e.code === 'PageDown')
  ) {
    e.preventDefault();
    if (!e.repeat) diagnosi.cambia(e.code === 'PageUp' ? -1 : 1);
    return;
  }
  if (!e.repeat && view === 'settings' && editor.captureKey(e.code)) {
    e.preventDefault();
    return;
  }
  if (controlli?.rapide.tasto(e)) return;
  if (online?.key(e)) return;
  if (mode === 'play' && manager.session?.fiera.tasto(e)) return;
  const urna = mode === 'play' && manager.session?.game.piazza?.proposte;
  if (urna && /^(Digit|Numpad)[1-5]$/.test(e.code) && !e.metaKey && !e.altKey && !e.ctrlKey) {
    e.preventDefault();
    if (!e.repeat) {
      const scelta = Number(e.code.at(-1)) - 1;
      if (online?.playing) online.act('voto', { urna: urna.id, scelta });
      else manager.session.game.piazza.vota(0, urna.id, scelta);
      urna.scelto = scelta;
    }
    return;
  }
  if (mode === 'studio') {
    studio.key(e);
    return;
  }
  if (mode === 'geo') return;
  if (['shop', 'cards', 'journal', 'banco'].includes(view)) {
    if (!e.metaKey && !e.altKey) {
      if (!e.repeat) {
        if (e.code === 'Escape' && view !== 'cards') escRelease = view;
        else manager.session.gui.key(e.code);
      }
      if (e.code !== 'Tab' && e.code !== 'Enter' && e.code !== 'Space') e.preventDefault();
    }
    return;
  }
  if (mode === 'intro') {
    if (['Escape', 'Enter', 'Space'].includes(e.code)) {
      e.preventDefault();
      skipIntro();
    }
    return;
  }
  if (
    e.code === 'F9' &&
    !e.repeat &&
    manager &&
    !editing &&
    mode !== 'over' &&
    (!view || ['pause', 'dev'].includes(view))
  ) {
    e.preventDefault();
    if (view === 'dev') closePanel();
    else if (mode === 'menu') panel('dev');
    else pause('dev');
    return;
  }
  if (mode === 'play' && e.code === 'F4' && !e.altKey && !e.metaKey) {
    e.preventDefault();
    if (!e.repeat) (sagome ??= rilievo(engine)).toggle();
    return;
  }
  if (mode === 'play' && ['F6', 'F7'].includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'F6') regia.toggleHud();
      else {
        resetInput();
        regia.mode(e.shiftKey ? (regia.live ? 0 : 2) : (regia.enabled + 1) % 3, player.s);
      }
    }
    return;
  }
  if (
    (mode === 'play' || (mode === 'menu' && !view) || view === 'dev' || view === 'pause') &&
    e.code === 'F8' &&
    !e.repeat &&
    !editing
  ) {
    e.preventDefault();
    if (e.shiftKey && started) survey();
    else animationStudio();
    return;
  }
  if (e.code === 'Escape') {
    if (mode === 'play' || view || editing) e.preventDefault();
    if (e.repeat) return;
    if (mode === 'play') pause();
    else {
      if (view === 'pause') {
        if (mouse.ripresaEsc()) escRelease = view;
      } else if (view === 'mapBox') escRelease = view;
      else if (view) closePanel();
      else if (editing) edit(false, true);
    }
    return;
  }
  if (mode !== 'play') {
    if (view === 'mapBox' && e.code === binds.map && !e.repeat) play();
    return;
  }
  if (regia.free) {
    regia.keys[e.code] = true;
    if (!e.metaKey) e.preventDefault();
    return;
  }
  if (e.metaKey || e.altKey || e.code === 'F5') return;
  e.preventDefault();
  if (!e.repeat) {
    if (e.code.startsWith('Arrow') || e.code === 'Enter' || Object.values(binds).includes(e.code))
      mouse.tasto();
    action(e.code, true);
  }
});
document.addEventListener('keyup', (e) => {
  if (officina) return;
  if (online?.radio.up(e)) return;
  if (mode === 'play' && regia.free) {
    regia.keys[e.code] = false;
    return;
  }
  if (e.code === 'Escape') {
    mouse.fineEsc();
    const v = escRelease;
    escRelease = null;
    if (v && view === v && mode === 'pause') {
      // Chromium completa il proprio rilascio di Esc dopo gli handler del tasto.
      // Un lock richiesto nello stesso frame viene acquisito e subito annullato.
      setTimeout(() => {
        if (view !== v || mode !== 'pause' || document.hidden || !document.hasFocus()) return;
        if (v === 'journal' || v === 'shop' || v === 'banco') manager.session.gui.leave(true);
        else play(true);
      }, 36);
      return;
    }
  }
  if (mode === 'play') action(e.code, false);
});
const disarmaUscita = proteggiPartita(
  game,
  () =>
    mode === 'play' ||
    mode === 'intro' ||
    (started && mode === 'pause' && view !== 'settings' && view !== 'arsenal')
      ? mode
      : '',
  binds,
);
document.addEventListener('mousedown', (e) => {
  if (e.sourceCapabilities?.firesTouchEvents || (!controlli?.mouse && mode === 'play')) return;
  if (online?.mouse(e, true)) {
    if (e.target === game || e.button === 1) e.preventDefault();
    return;
  }
  if (view === 'settings' && editor.captureKey('Mouse' + e.button)) {
    e.preventDefault();
    return;
  }
  if (mode !== 'play' || e.target !== game) return;
  e.preventDefault();
  if (mouse.clic() || regia.free) return;
  action('Mouse' + e.button, true);
});
document.addEventListener('mouseup', (e) => {
  if (e.sourceCapabilities?.firesTouchEvents || (!controlli?.mouse && mode === 'play')) return;
  if (online?.mouse(e, false)) return;
  if (mode === 'play') action('Mouse' + e.button, false);
});
document.addEventListener('mousemove', (e) => {
  if (online?.radio.writing || online?.radio.wheel.move(e)) return;
  if (mode === 'play' && controlli?.mouse && !mouse.attesa && (mouse.catturato || e.target === game)) {
    const dx = e.movementX,
      dy = e.movementY;
    if (Math.abs(dx) + Math.abs(dy) < 1250) {
      if (regia.free) regia.look(dx, dy, opt.sensitivity);
      else {
        if (Math.abs(dx) + Math.abs(dy) > 2) mira.manuale(0.22);
        player.look(dx, dy, opt);
      }
    }
  }
});
let cambioRotella = 0;
game.addEventListener(
  'wheel',
  (e) => {
    if (e.defaultPrevented || online?.radio?.wheel?.openNow || online?.radio?.writing) return;
    if (mode === 'play' && regia.live) {
      regia.fov = Math.max(18, Math.min(87, regia.fov + 0.038 * e.deltaY));
      e.preventDefault();
    } else if (mode === 'play' && player?.s.ads > 0.1 && EQUIPMENT[player.s.weapon].zoom) {
      const s = player.s;
      s.zoomTarget = Math.min(
        EQUIPMENT[s.weapon].zoom,
        Math.max(
          1.5,
          s.zoomTarget *
            Math.exp(-Math.max(-0.3, Math.min(0.3, e.deltaY * (e.deltaMode ? 0.041 : 0.0024)))),
        ),
      );
      e.preventDefault();
    } else if (mode === 'play' && e.deltaY && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      const ora = performance.now();
      if (ora >= cambioRotella) {
        action(binds.cycle, true);
        action(binds.cycle, false);
        cambioRotella = ora + 241;
      }
    }
  },
  { passive: false },
);
addEventListener('blur', () => {
  escRelease = null;
  if (mode === 'play') pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') pause();
  else if ((mode === 'menu' && !started && music) || mode === 'intro' || mode === 'over')
    audio.suspend(document.hidden);
});
function text(id, t) {
  if ($(id).textContent !== t) $(id).textContent = t;
}
function hud(dt, s) {
  if ((promptTime -= dt) <= 0) text('message', '');
  if ((seenTime -= dt) <= 0) $('discovery').style.opacity = 0;
  const cross = $('sight');
  cross.style.setProperty(
    '--gap',
    6 + s.speed * 5 + s.kick * 10 + s.sprint * 8 + Math.abs(s.air) * 9 + 'px',
  );
  const tool = EQUIPMENT[s.weapon],
    guard = tool.key === 'parmigiano';
  mirino(tool, s, regia.live || (manager.session.coop?.me && manager.session.coop.me.life !== 'up'));
  cross.style.opacity =
    s.climbing || s.action || s.guarding ? 0 : (1 - (tool.zoom ? 1 : 0.17) * s.ads) * (1 - s.sprint);
  $('loadmeter').style.transform =
    'scaleX(' +
    (s.reload >= 0 ? s.reload : s.drawPower || (guard ? s.shield / 180 : s.ammo / s.maxAmmo)) +
    ')';
  $('endurance').style.transform = 'scaleX(' + s.stamina + ')';
  controlli?.hud(dt, s, manager.loot.near ? 'Apri deposito' : level.context(s));
  if ((lastHud -= dt) > 0) return;
  lastHud = 0.036;
  const fixed = !tool.renewable && !tool.oneUse;
  const c = manager.session,
    loaded = c.loadout.reserve[s.weapon] || 0;
  const famigliaMunizioni = FAMIGLIE[famiglia(tool)]?.breve;
  const displayLoot = cintura(c, s, binds, pretty);
  text('gearName', tool.name);
  text('ammo', guard ? String(Math.ceil(s.shield)) : fixed ? '∞' : String(s.ammo).padStart(2, '0'));
  $('total').parentElement.classList.toggle('fixedAmmo', (fixed && !guard) || tool.oneUse);
  text('total', guard ? '180' : c.run?.timers.energy ? '∞' : String(loaded));
  text(
    'charge',
    s.reload >= 0
      ? 'RICARICA  ' + Math.floor(s.reload * 100) + '%'
      : guard
        ? s.shield > 0
          ? s.guarding
            ? 'IN PARATA'
            : pretty(binds.aim) + '  PARA'
          : 'SCUDO ESAURITO'
        : s.drawPower
          ? 'TENSIONE   ' + Math.round(s.drawPower * 100) + '%'
          : tool.oneUse
            ? 'CARICA UNICA'
            : !fixed && !loaded && !s.ammo
              ? 'SCORTE ESAURITE'
              : !fixed && loaded && s.ammo < Math.min(5, s.maxAmmo * 0.32)
                ? pretty(binds.reload) + '  RICARICA'
                : (famigliaMunizioni || tool.family).toUpperCase() + (fixed ? '' : '   ·   ' + s.maxAmmo),
  );
  text(
    'stance',
    s.climbing
      ? 'SCALA'
      : s.slide > 0.16
        ? 'SCIVOLATA'
        : s.dashTime
          ? 'SCATTO'
          : s.vault > 0.1
            ? 'SCAVALCAMENTO'
            : Math.abs(s.air) > 0.18
              ? 'SALTO'
              : s.posture === 2
                ? 'PRONO'
                : s.posture === 1
                  ? 'ACCOVACCIATO'
                  : s.sprint > 0.45
                    ? 'SPRINT'
                    : s.indoor
                      ? 'INTERNO'
                      : s.layer < 0
                        ? 'SOTTOSUOLO'
                        : s.layer > 0
                          ? 'IN QUOTA'
                          : 'IN PIEDI',
  );
  const deg = ((Math.round(s.yaw / D) % 360) + 360) % 360;
  text(
    'compass',
    ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(deg / 45) % 8] +
      '  ' +
      String(deg).padStart(3, '0') +
      '°',
  );
  let ctx = s.layer || s.climbing ? '' : level.context(s);
  if (manager.night && ctx !== 'Scavalca') ctx = '';
  if (manager.loot.near) ctx = 'Apri deposito';
  ctx = manager.session.interactions?.near?.compagno ? '' : manager.session.interactions?.prompt || ctx;
  const line =
    ctx && !displayLoot
      ? '<kbd>' +
        (controlli?.pad
          ? ctx === 'Scavalca'
            ? 'A'
            : 'X'
          : pretty(ctx === 'Scavalca' ? binds.jump : binds.interact)) +
        '</kbd>' +
        ctx
      : '';
  if ($('context').innerHTML !== line) $('context').innerHTML = line;
  $('score').hidden = manager.night || !level.near(s);
  text('score', 'BERSAGLI    ' + s.scores.filter(Boolean).length + ' / 5   ·   ' + s.hits + ' CENTRI');
}
let perso = false;
const recupero = document.createElement('div');
recupero.id = 'recuperoVideo';
recupero.setAttribute('role', 'status');
recupero.textContent = 'Ripristino della grafica in corso…';
function adattaCarico(step) {
  if (!engine) return;
  const prev = engine.video.fpsTextures;
  engine.adatta(opt, step);
  if (prev !== engine.video.fpsTextures) {
    vm?.regola(engine.video.fpsTextures);
    if (prev < engine.video.fpsTextures) avvio.dettagli?.programma(1300);
  }
}
function riduciCarico() {
  if (portatile(opt) && !perso && engine) {
    adattaCarico(regolatore.alleggerisci());
    engine.pbr.rilascia?.();
  }
}
addEventListener('memorypressure', riduciCarico);
game.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  perso = true;
  avvio.stats.interruzioni = (avvio.stats.interruzioni || 0) + 1;
  // Non c'è ancora una sessione da ripristinare. Lascia accessibile il
  // pulsante Riprova anche quando il driver non invia contextrestored.
  if (!avvio.stats.ready) {
    avvio.interrotto = true;
    if (portatile(opt)) {
      try {
        sessionStorage.setItem('luco.riavvioVideo', '1');
      } catch {}
    }
    avvio.fail();
    recupero.remove();
    $('fail').hidden = false;
    $('fail').textContent = 'Avvio grafico interrotto. Tocca Riprova per ripartire dai dati salvati.';
    return;
  }
  if (banco.acceso) banco.fine(false);
  if (mode === 'play') pause();
  else resetInput();
  document.body.append(recupero);
  engine?.smontaVideo(vm);
});
game.addEventListener('webglcontextrestored', () => {
  if (avvio.interrotto) return;
  // Dopo il ripristino WebGL riassocia il canvas alla stessa partita.
  queueMicrotask(() => {
    perso = false;
    last = windowMs = nframes = 0;
    cadenza.reset();
    if (engine) {
      if (portatile(opt)) regolatore.alleggerisci();
      engine.ripristina(opt, regolatore.step);
      vm?.regola(engine.video.fpsTextures);
    }
    resetInput();
    recupero.remove();
    avvio.stats.ripristini = (avvio.stats.ripristini || 0) + 1;
  });
});
function track(ms) {
  if (ms <= 0) return;
  windowMs += ms;
  nframes++;
  maxDt = Math.max(maxDt, ms);
  if (player.s.time > 1.5) {
    allMs += ms;
    allFrames++;
    stats.push(ms);
    if (stats.length > 3600) stats.splice(0, 600);
  }
  if (windowMs < 1050 || allFrames < 1) return;
  const fps = (nframes * 1000) / windowMs,
    avg = (allFrames * 1e3) / (allMs || 1);
  const relativo = opt.dynamic ? (60 * fps) / Math.min(opt.goal || 60, cadenza.hz) : 60;
  manager.game.zombies.rig.adjust(relativo, opt.quality);
  manager.session.low =
    opt.quality === 0 || (opt.dynamic && (relativo < 47 || (manager.session.low && relativo < 57)));
  if (!diagnosi?.viste.id && regolatore.valuta(fps, opt, cadenza.hz, performance.memory))
    adattaCarico(regolatore.step);
  const canvas = engine.renderer.domElement;
  statText =
    fps.toFixed(1) +
    ' FPS   ·   ' +
    canvas.width +
    ' × ' +
    canvas.height +
    '\nMedia ' +
    avg.toFixed(1) +
    ' FPS   ·   ' +
    allFrames +
    ' fotogrammi';
  if (stats.length > 30) {
    const tail = stats.slice().sort((a, b) => a - b);
    statText +=
      '\nP95 ' +
      tail[Math.floor(0.95 * tail.length)].toFixed(1) +
      ' ms   ·   ' +
      engine.renderer.info.render.calls +
      ' draw';
  }
  if (monitor) {
    const m = engine.renderer.info.memory,
      heap = performance.memory;
    statText +=
      '\n' +
      manager.game.state.active +
      ' NPC  /  ' +
      manager.game.state.danger.toFixed(2) +
      ' pericolo\n' +
      m.geometries +
      ' geometrie  ·  ' +
      m.textures +
      ' texture\n' +
      (heap ? Math.round(heap.usedJSHeapSize / 1048576) + ' MiB JS' : 'Heap JS non esposto') +
      '  ·  Fase ' +
      manager.env.state.stage;
  }
  text('perf', statText);
  nframes = windowMs = maxDt = 0;
}
function tick(t) {
  // Alcuni browser segnalano contextlost dopo il draw che l'ha causato.
  // Mantieni l'animazione in attesa senza nascondere altri errori di rendering.
  try {
    disegnaFrame(t);
  } catch (e) {
    if (!avvio.stats.ready || (!perso && !engine?.renderer.getContext().isContextLost())) throw e;
    last = 0;
    requestAnimationFrame(tick);
  }
}
function disegnaFrame(t) {
  if (perso) {
    last = 0;
    requestAnimationFrame(tick);
    return;
  }
  if (banco.acceso) {
    try {
      banco.avanza(t);
    } catch (error) {
      console.warn('Prova grafica interrotta', error);
      banco.fine(false);
    }
    requestAnimationFrame(tick);
    return;
  }
  if (!cadenza.accetta(t, opt.goal)) {
    requestAnimationFrame(tick);
    return;
  }
  const ms = last ? t - last : 0;
  last = t;
  const dt = Math.min(0.06, Math.max(0.001, (ms || 16.67) * 0.001));
  if (officina) {
    officina.frame(dt);
    requestAnimationFrame(tick);
    return;
  }
  if (manager?.session?.album?.aperto) {
    manager.session.album.frame(dt);
    requestAnimationFrame(tick);
    return;
  }
  if (mode === 'studio') {
    studio.frame(dt);
    requestAnimationFrame(tick);
    return;
  }
  controlli?.frame(dt);
  if (diagnosi?.aperto) diagnosi.inizia(mode);
  if (view === 'arsenal') showroom.frame(dt);
  if (mode === 'menu' || (mode === 'squad' && !online?.playing)) frontespizio.frame(t);
  if (mode === 'menu' && !view) {
    const fermo = frontespizio.ridotto();
    if (manager && !started) manager.background(dt, frontespizio.notturno() && !editing, avatar, fermo);
    avatar.update(dt, fermo);
  }
  if (mode === 'intro' && !document.hidden && manager.intro(dt)) skipIntro();
  if (mode === 'over')
    manager.sound.update(dt, { mode: 'over', cam: engine.cam, night: 1, player: player.s });
  if (mode === 'geo') geo.frame(dt);
  if (mode === 'squad') online.frame(dt);
  if ((mode === 'play' && !mouse.attesa) || online?.playing) {
    if (transfer > 0) {
      const before = transfer;
      transfer = Math.max(0, transfer - dt);
      $('fade').style.opacity = transfer > 0.14 ? 1 : 0;
      if (transfer <= 0.14 && before > 0.14) {
        fx.reset();
        level.changeRoom(player);
        locationLabel(player.s.indoor ? 'Bar Pizzeria Valeri' : 'Via Traversi');
      }
    }
    const s = player.s;
    s.evening = manager.night || opt.evening;
    const keyX = (arrow.ArrowRight ? 1 : 0) - (arrow.ArrowLeft ? 1 : 0),
      keyY = (arrow.ArrowDown ? 1 : 0) - (arrow.ArrowUp ? 1 : 0);
    if (keyX || keyY) {
      mira.manuale(0.22);
      player.look(keyX * 995 * dt, keyY * 702 * dt, opt);
    }
    level.update(dt);
    const net = manager.session.coop;
    const input = mode === 'play' && !mouse.attesa ? keys : {};
    net?.adjust(dt);
    const guida =
      mode === 'play' && !mouse.attesa && !regia.live ? mira.tick(dt, manager.session, input, opt) : input;
    const held = net ? online.aid.filter(guida) : guida;
    const shot = player.update(dt, held, opt);
    net?.input(dt, held);
    const pausa = Math.min(dt, manager.session.stop);
    manager.session.stop -= pausa;
    // Anche i gesti pilotati dal tempo assoluto si fermano sull'impatto.
    // Nessun blocco per input, fisica, rete o per un nuovo sparo.
    if (shot || pausa < dt * 0.66) vm.update(shot ? dt : dt - pausa, s, engine.scene.userData.atmosfera);
    if (shot) {
      if (!shot.rapida && EQUIPMENT[s.weapon].key === 'foto')
        manager.session.fx.spettacolo.cartelli.prepara((s.gruppo?.foto || 0) + 1);
      if (!net) manager.session.fire(shot, vm);
      else {
        net.flights.muzzle = manager.session.tip
          .copy(vm.muzzle)
          .applyQuaternion(engine.cam.quaternion)
          .add(engine.cam.position);
        if (shot.rapida?.kind !== 'melee')
          manager.session.foley.emit('fireFood', { tool: EQUIPMENT[shot.rapida?.id ?? s.weapon] });
      }
    }
    if (net) {
      online.aid.view(dt, s);
      online.allies.regia.view(input);
    }
    fx.update(dt, s, engine.cam);
    audio.update(dt, s, engine.cam);
    manager.step(dt, s);
    sagome?.tick(manager.session, s, dt);
    manager.session.operatore.tick(dt, s, vm);
    if (regia.live) regia.draw(dt, s, vm);
    else
      engine.draw(
        dt,
        s,
        net?.me && (net.me.life !== 'up' || net.me.carry || online.allies.regia.on) ? null : vm,
      );
    if (net) online.allies.regia.afterDraw();
    hud(dt, s);
    track(ms);
    if (net) online.hud?.(dt, s);
    else if (manager.hp <= 0 || manager.game.state.estratto) gameOver();
    else if (
      !manager.session.incontro.finale &&
      manager.session.combat.catastrophe < 2.85 &&
      mode === 'play' &&
      manager.session.run.deal() &&
      (!opt.rapidaCarte || controlli?.pad)
    )
      pause('cards');
    controlli?.rapide.aggiorna();
  }
  if (diagnosi?.aperto) diagnosi.fine(t, ms, online);
  requestAnimationFrame(tick);
}
controls(false);
edit(false);
async function init() {
  engine = await createWorld(game, avvio, opt);
  level = createLevel(engine);
  engine.geoBlocked = level.geoBlocked;
  await avvio.fase(6);
  player = makePlayer(level, audio, EQUIPMENT);
  player.equip(progress.data.current, true);
  vm = createViewmodel((id) => manager?.session?.diary.scheda(id)?.variante ?? 0);
  fx = createEffects(engine.scene, level.alt, audio);
  configure();
  resize();
  vm.customize(profile);
  avvio.update(6, 0.48);
  await preparaBoscaioli(avvio.extra);
  player.update(0.016, {}, opt);
  vm.update(0.016, player.s);
  manager = new GameModeManager(engine, level, audio, progress, profile, opt, display);
  const session = manager.session;
  audio.prepara(
    session,
    avvio.extra.get('campioni'),
    avvio.extra.get('battute'),
    avvio.extra.get('paese'),
    avvio.extra.get('vociBosco'),
  );
  avvio.extra.delete('vociBosco');
  avvio.extra.delete('paese');
  avvio.extra.delete('battute');
  avvio.extra.delete('campioni');
  regia = new Regia(session);
  session.atlas = new Atlante(session);
  session.gui = new Interfaccia(session, { pause, play, binds, pretty, toMenu });
  controlli = session.controlli = new Comandi(session, {
    save,
    play,
    pause,
    closePanel,
    skipIntro,
    action,
    map,
    display,
    binds,
    pretty,
    resetInput,
    get mode() {
      return mode;
    },
    get view() {
      return view;
    },
    get online() {
      return online;
    },
    keys: () => keys,
    auto: () => mira.auto,
    cambia(cattura) {
      resetInput();
      if (cattura) mouse.entra();
      else {
        mouse.esci();
        audio.unlock();
      }
    },
    guarda(x, y, sensitivity) {
      if ((Math.abs(x) + Math.abs(y)) * sensitivity > 1.5) mira.manuale(0.18);
      player.look(x, y, { sensitivity });
    },
  });
  const z = manager.game.zombies;
  z.rig.prime(profile);
  session.operatore.start(profile);
  avvio.update(6, 1);
  await avvio.fase(7);
  await session.paese.prepara();
  await preparaProgrammi(avvio, manager, vm, player);
  await avvio.fase(8);
  // Prima riconciliazione con le superfici del mondo e i corpi inattivi.
  level.update(0);
  player.s.groundY = session.traversal.ground(player.s.x, player.s.z);
  z.rig.stepPhysics(0, level, session.paths);
  player.update(0.001, {}, opt);
  await avvio.fase(9);
  z.field.update(0, player.s);
  session.contact = (h, w) => {
    const ok = h.target !== undefined;
    if (ok) fx.hit(h.point, h.normal, h.material, ok, w.color);
    if (ok)
      audio.play(ok ? 'target' : 'hit', {
        position: h.point,
        material: h.material,
        weapon: player.s.weapon,
      });
    if (ok) {
      player.s.hits++;
      player.s.scores[h.target]++;
      level.ring(h.target);
      session.risposta.bersaglio('Centro   /   0' + (h.target + 1));
    }
  };
  $('journalBtn').onclick = () => pause('journal');
  window.addEventListener('focus', () => {
    if (mode === 'menu' && !started) countOwned();
  });
  window.addEventListener('pagehide', () => {
    session.run?.flush();
    session.diary.save();
  });
  countOwned();
  await avvio.sync();
  online = new Cooperativa({
    manager,
    engine,
    profile,
    opt,
    binds,
    pretty,
    vm,
    audio,
    fx,
    display,
    play,
    pause,
    toMenu,
    resetInput,
    get mode() {
      return mode;
    },
    get view() {
      return view;
    },
    get player() {
      return player;
    },
    wardrobe: (on) => {
      started = false;
      mode = on ? 'menu' : 'squad';
      controls(false);
      panel();
      edit(on);
      $('menu').hidden = !on;
    },
    prepare: (r) =>
      start(
        true,
        { online: true, seed: r.seed, leader: r.players.find((p) => p.id === r.leader)?.profile },
        true,
      ),
    end: () => {
      mode = 'squad';
      mouse.esci();
      resetInput();
      panel();
      $('hud').hidden = true;
    },
    squad: () => {
      mode = 'squad';
      resetSession();
      controls(false);
      $('menu').hidden = true;
      $('hud').hidden = true;
      audio.unlock();
      engine.adatta(opt);
    },
  });
  $('play').disabled =
    $('night').disabled =
    $('orePiccole').disabled =
    document.querySelector('#hub .arm').disabled =
      false;
  text('startText', 'Esplorazione');
  frontespizio.inizia(session);
  if (avvio.interrotto) return;
  $('menu').classList.add('ready');
  tick(performance.now());
  avvio.finish(engine, opt);
  if (typeof __LUCO_LAB__ !== 'undefined' && __LUCO_LAB__ && location.hostname === '127.0.0.1')
    window.L = {
      Figura,
      mira,
      controlli,
      get officina() {
        return officina;
      },
      incontri: provino(session),
      assets: avvio.stats,
      opt,
      configure,
      cadenza,
      regolatore,
      banco,
      get diagnosi() {
        return diagnosi;
      },
      online,
      action,
      play,
      pause,
      keys: () => keys,
      binds,
      manager,
      vm,
      profile,
      engine,
      level,
      c: session,
      get s() {
        return player.s;
      },
      get mode() {
        return mode;
      },
      get view() {
        return view;
      },
      get z() {
        return manager.game.zombies;
      },
      get r() {
        return online.replica;
      },
    };
}
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', () => init().catch(report), { once: true });
else init().catch(report);
