import { createGeo } from './geodebug.js';
import { createWorld } from './world.js';
import { createAvatar } from './avatar.js';
import { createLevel } from './level.js';
import { makePlayer, tools } from './player.js';
import { createViewmodel } from './viewmodel.js';
import { createAudio } from './audio.js';
import { createEffects } from './effetti.js';
import { menu, binds, profile, opt, pretty } from './menu.js';
const $ = (s) => document.getElementById(s),
  game = $('game'),
  D = Math.PI / 180;
const report = (e) => {
  $('fail').hidden = false;
  $('fail').textContent = e?.message?.startsWith('Download di Luco')
    ? e.message
    : 'Avvio interrotto · ' + (e?.message || e) + '. Verifica WebGL 2 e ricarica la pagina.';
  console.error(e);
};
addEventListener('error', (e) => {
  if (e.error) report(e.error);
});
addEventListener('unhandledrejection', (e) => report(e.reason));
const avatar = createAvatar($('avatar')),
  audio = createAudio(),
  editor = menu(avatar, configure);
let geo,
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
  hitTime = 0,
  seenTime = 0,
  actualLock = false,
  transfer = 0;
let lockTried = false,
  warned = false,
  holdAim = false,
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
function configure(k) {
  audio.volume(opt.master, opt.ambience, opt.fx);
  if (!k || ['quality', 'ao', 'evening', 'blur', 'dynamic'].includes(k)) engine?.tune(opt);
  $('perf').hidden = !opt.stats;
}
function resize() {
  avatar.resize();
  engine?.resize();
  geo?.resize();
  vm?.resize(innerWidth / innerHeight);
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
  game.hidden = !on;
  document.body.dataset.mode = on ? 'play' : 'menu';
}
function panel(name = '') {
  view = name;
  $('overlay').hidden = !name;
  for (const k of ['pause', 'settings', 'mapBox']) $(k).hidden = name !== k;
  if (name === 'settings') editor.section(0);
}
function resetInput() {
  keys = {};
  arrow = {};
  holdAim = false;
  player?.cancel();
}
function lock() {
  if (document.pointerLockElement === game || lockTried) return;
  lockTried = true;
  const fallback = () => {
    if (mode === 'play' && !warned) {
      display('Mouse libero   /   Frecce per ruotare senza limiti', 3);
      warned = true;
    }
  };
  try {
    if (game.requestPointerLock) game.requestPointerLock()?.catch(fallback);
    else fallback();
  } catch {
    fallback();
  }
}
function play() {
  if (!engine || !player || $('play').disabled) return;
  const fresh = !started;
  mode = 'play';
  lockTried = false;
  controls(true);
  panel();
  resetInput();
  game.focus({ preventScroll: true });
  lock();
  audio.unlock();
  audio.volume(opt.master, opt.ambience, opt.fx);
  if (fresh) {
    started = true;
    locationLabel('Valeri');
    display('M   Mappa e bersagli     /     Esc   Pausa', 3.5);
  }
  if (profile.name !== $('username').textContent) $('username').textContent = profile.name;
  vm.customize(profile);
  vm.resize(innerWidth / innerHeight);
  last = 0;
  windowMs = nframes = 0;
  transfer = 0;
  $('fade').style.opacity = 0;
}
function pause(page = 'pause') {
  if (!started || mode === 'menu') return;
  mode = 'pause';
  actualLock = false;
  resetInput();
  audio.suspend(true);
  if (document.pointerLockElement) document.exitPointerLock();
  const s = player.s;
  $('recap').textContent =
    s.shots +
    ' colpi   ·   ' +
    s.hits +
    ' centri   ·   ' +
    Math.floor(s.time / 60) +
    ' min ' +
    Math.floor(s.time % 60) +
    ' s' +
    (opt.stats ? '\n' + statText : '');
  panel(page);
}
function closePanel() {
  if (mode === 'menu') panel();
  else if (view === 'mapBox') play();
  else panel('pause');
}
function edit() {
  mode = 'menu';
  controls(false);
  panel();
  $('play').disabled = false;
  $('startText').textContent = 'TORNA IN GIOCO';
  avatar.resize();
  last = 0;
}
$('edit').onclick = edit;
$('play').onclick = play;
$('continue').onclick = play;
document.querySelectorAll('.settings').forEach((b) => (b.onclick = () => panel('settings')));
document.querySelectorAll('.close,.closePanel').forEach((b) => (b.onclick = closePanel));
function map() {
  pause('mapBox');
  const s = player.s;
  $('mapYou').style.cssText =
    'left:' + (s.x + 1000) * 0.05 + '%;top:' + (s.z + 850) / 18 + '%;transform:rotate(' + s.yaw + 'rad)';
}
$('mapBtn').onclick = map;
function survey() {
  if (!engine || !started || mode === 'geo') return;
  if (mode === 'play') pause();
  level.survey(true);
  panel();
  mode = 'geo';
  $('hud').hidden = true;
  geo ??= createGeo(engine, () => {
    geo.close();
    level.survey(false);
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
  if (player.s.indoor) level.changeRoom(player);
  const spots = {
    range: [...level.rangePoint, level.rangeYaw, level.rangePitch, 'Area bersagli'],
    val: [68.35661, -137.95406, -0.806, 0.08, 'Valeri'],
    jim: [-156.1, 122.3, -0.922, 0.092, 'Bar Jimmy'],
  };
  const [x, z, yaw, pitch, name] = spots[destination];
  player.moveTo(x, z, yaw, pitch);
  locationLabel(name);
  player.s.posture = 0;
  play();
}
$('toRange').onclick = $('goRan').onclick = () => jumpTo('range');
$('home').onclick = $('goVal').onclick = () => jumpTo('val');
$('goJim').onclick = () => jumpTo('jim');
function action(code, down) {
  const k = Object.keys(binds).find((n) => binds[n] === code);
  if (!k) {
    if (code.startsWith('Arrow')) arrow[code] = down;
    return;
  }
  if (k === 'aim' && opt.toggle) {
    if (down) keys.aim = holdAim = !holdAim;
    return;
  }
  if (down && !keys[k]) {
    if (k === 'map') return map();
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
  if (mode === 'geo') return;
  if ((mode === 'play' || view === 'pause') && e.code === 'F8' && !e.repeat) {
    e.preventDefault();
    survey();
    return;
  }
  if (!e.repeat && view === 'settings' && editor.captureKey(e.code)) {
    e.preventDefault();
    return;
  }
  if (e.code === 'Escape' && !e.repeat) {
    if (mode === 'play') pause();
    else if (view === 'pause') play();
    else if (view) closePanel();
    return;
  }
  if (mode !== 'play') {
    if (view === 'mapBox' && e.code === binds.map && !e.repeat) play();
    return;
  }
  if (e.metaKey || e.altKey || e.code === 'F5') return;
  e.preventDefault();
  if (!e.repeat) action(e.code, true);
});
document.addEventListener('keyup', (e) => {
  if (mode === 'play') action(e.code, false);
});
document.addEventListener('contextmenu', (e) => {
  if (mode === 'play' || view === 'settings') e.preventDefault();
});
document.addEventListener('mousedown', (e) => {
  if (view === 'settings' && editor.captureKey('Mouse' + e.button)) {
    e.preventDefault();
    return;
  }
  if (mode !== 'play' || e.target !== game) return;
  e.preventDefault();
  if (!document.pointerLockElement) lock();
  action('Mouse' + e.button, true);
});
document.addEventListener('mouseup', (e) => {
  if (mode === 'play') action('Mouse' + e.button, false);
});
document.addEventListener('mousemove', (e) => {
  if (mode === 'play' && (document.pointerLockElement === game || e.target === game)) {
    const dx = e.movementX,
      dy = e.movementY;
    if (Math.abs(dx) + Math.abs(dy) < 1250) player.look(dx, dy, opt);
  }
});
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === game) {
    actualLock = true;
    if (mode !== 'play') document.exitPointerLock();
  } else if (actualLock && mode === 'play') {
    actualLock = false;
    pause();
  }
});
addEventListener('blur', () => {
  if (mode === 'play') pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') pause();
});
function text(id, t) {
  if ($(id).textContent !== t) $(id).textContent = t;
}
function hud(dt, s) {
  if ((promptTime -= dt) <= 0) text('message', '');
  if ((seenTime -= dt) <= 0) $('discovery').style.opacity = 0;
  hitTime = Math.max(0, hitTime - dt);
  $('marker').style.opacity = Math.min(1, hitTime * 7);
  if (hitTime <= 0) text('event', '');
  const cross = $('sight');
  cross.style.setProperty(
    '--gap',
    6 + s.speed * 5 + s.kick * 10 + s.sprint * 8 + Math.abs(s.air) * 9 + 'px',
  );
  cross.style.opacity = (1 - s.ads) * (1 - s.sprint);
  $('loadmeter').style.transform = 'scaleX(' + (s.reload >= 0 ? s.reload : s.ammo / s.maxAmmo) + ')';
  $('endurance').style.transform = 'scaleX(' + s.stamina + ')';
  if ((lastHud -= dt) > 0) return;
  lastHud = 0.036;
  const name = tools[s.weapon].name;
  text('gearName', '0' + (s.weapon + 1) + '   /   ' + name);
  text('ammo', String(s.ammo).padStart(2, '0'));
  text('total', String(s.maxAmmo));
  text(
    'charge',
    s.reload >= 0
      ? 'RICARICA  ' + Math.floor(s.reload * 100) + '%'
      : s.ammo < 5
        ? pretty(binds.reload) + '  RICARICA'
        : s.weapon
          ? 'IMPULSI   ·   ∞'
          : 'RAFFICA   ·   ∞',
  );
  text(
    'stance',
    s.vault > 0.1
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
  const ctx = level.context(s);
  const line = ctx
    ? '<kbd>' + pretty(ctx === 'Scavalca' ? binds.jump : binds.interact) + '</kbd>' + ctx
    : '';
  if ($('context').innerHTML !== line) $('context').innerHTML = line;
  $('score').hidden = !level.near(s);
  text('score', 'BERSAGLI    ' + s.scores.filter(Boolean).length + ' / 5   ·   ' + s.hits + ' CENTRI');
}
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
  const ratio = engine.ratio;
  if (opt.dynamic) {
    const next = fps < 53 ? Math.max(0.64, ratio - 0.09) : fps > 58 ? Math.min(1, ratio + 0.042) : ratio;
    if (Math.abs(next - ratio) > 0.003) engine.resize(next);
  }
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
  engine.setRange(
    opt.dynamic && engine.ratio < 0.82 ? 0.78 : opt.dynamic && engine.ratio < 0.94 ? 0.91 : 1,
  );
  text('perf', statText);
  nframes = windowMs = maxDt = 0;
}
function tick(t) {
  const ms = last ? t - last : 0;
  last = t;
  const dt = Math.min(0.06, Math.max(0.001, (ms || 16.67) * 0.001));
  if (mode === 'menu' && !view) avatar.update(dt);
  if (mode === 'geo') geo.frame(dt);
  if (mode === 'play') {
    if (transfer > 0) {
      const before = transfer;
      transfer = Math.max(0, transfer - dt);
      $('fade').style.opacity = transfer > 0.14 ? 1 : 0;
      if (transfer <= 0.14 && before > 0.14) {
        level.changeRoom(player);
        locationLabel(player.s.indoor ? 'Bar Pizzeria Valeri' : 'Via Traversi');
      }
    }
    const s = player.s;
    s.evening = opt.evening;
    const keyX = (arrow.ArrowRight ? 1 : 0) - (arrow.ArrowLeft ? 1 : 0),
      keyY = (arrow.ArrowDown ? 1 : 0) - (arrow.ArrowUp ? 1 : 0);
    if (keyX || keyY) player.look(keyX * 995 * dt, keyY * 702 * dt, opt);
    level.update(dt);
    const shot = player.update(dt, keys, opt);
    vm.update(dt, s);
    if (shot) {
      const h = level.hit(shot);
      fx.shoot(engine.cam, s.weapon, vm.muzzle);
      if (h) {
        const ok = h.target !== undefined;
        fx.hit(h.point, h.normal, h.material, ok);
        audio.play(ok ? 'target' : 'hit', { position: h.point, material: h.material, weapon: s.weapon });
        if (ok) {
          s.hits++;
          s.scores[h.target]++;
          level.ring(h.target);
          hitTime = 0.36;
          text('event', 'CENTRO   /   0' + (h.target + 1));
        }
      }
    }
    fx.update(dt, s, engine.cam);
    audio.update(dt, s, engine.cam);
    engine.draw(dt, s, vm);
    hud(dt, s);
    track(ms);
  }
  requestAnimationFrame(tick);
}
controls(false);
requestAnimationFrame(tick);
async function init() {
  engine = await createWorld(game, (txt, percent) => {
    text('startText', percent == null ? 'Caricamento · ' + txt : 'CARICAMENTO   /   ' + txt);
    if (percent != null) $('play').style.setProperty('--download', percent + '%');
  });
  level = createLevel(engine);
  engine.geoBlocked = level.geoBlocked;
  player = makePlayer(level, audio);
  vm = createViewmodel();
  fx = createEffects(engine.scene, level.alt, audio);
  configure();
  resize();
  vm.customize(profile);
  text('startText', 'Preparazione luci');
  player.update(0.016, {}, opt);
  vm.update(0.016, player.s);
  engine.draw(0.016, player.s, vm);
  $('play').disabled = false;
  text('startText', 'ENTRA A LUCO');
}
init().catch(report);
