import * as T from 'three';
import { MOVIMENTO as M } from './fisica/Capsula.js';
import { traiettoria } from './fisica/Scavalco.js';
import { EQUIPMENT, GIORNO } from './sistemi/Dispensa.js';
import { guida, interrompi } from './moto/Chiusino.js';
import { gesto } from './moto/Repertorio.js';
import { passo } from './moto/Appoggi.js';
import { oggetto } from './suono/Dispensa.js';
import { RUN } from './sistemi/bilanciamento.js';
const { clamp, damp } = T.MathUtils;
export const defaults = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
  walk: 'KeyZ',
  jump: 'Space',
  crouch: 'KeyC',
  prone: 'ControlLeft',
  reload: 'KeyR',
  one: 'Digit1',
  two: 'Digit2',
  interact: 'KeyF',
  fire: 'Mouse0',
  aim: 'Mouse2',
  map: 'KeyM',
  cycle: 'KeyQ',
  inspect: 'KeyI',
  album: 'KeyP',
  discard: 'KeyX',
  grenade: 'KeyG',
  selectGrenade: 'KeyH',
  melee: 'KeyV',
  torch: 'KeyL',
  talk: 'KeyK',
  vote: 'KeyU',
  emote: 'KeyJ',
  cards: 'KeyT',
  team: 'Tab',
  mark: 'Mouse1',
  chat: 'Enter',
  accept: 'KeyY',
  decline: 'KeyN',
  dash: 'KeyE',
  journal: 'KeyB',
};
// Prima i comandi che il giocatore ha spostato. Ai nuovi comandi
// aggiunti dopo il salvataggio assegnamo un tasto ancora libero.
export function ripristinaComandi(saved = {}) {
  const nomi = Object.keys(defaults),
    prescelti = {};
  const occupati = new Set(['Escape', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'MetaLeft', 'MetaRight']);
  for (const k of nomi) {
    let t = saved?.[k];
    if (k === 'discard' && t === 'KeyG' && !saved?.grenade) t = null;
    if (!t || typeof t !== 'string' || !/^[A-Za-z0-9]{1,24}$/.test(t) || occupati.has(t)) continue;
    prescelti[k] = t;
    occupati.add(t);
  }
  const result = { ...defaults, ...prescelti };
  for (const k of nomi)
    if (!prescelti[k] && !occupati.has(defaults[k])) {
      prescelti[k] = defaults[k];
      occupati.add(defaults[k]);
    }
  const extra = [
    ...Object.values(defaults),
    ...Array.from('VBNJKLHGUYPOZXTEASDFRWCMQI', (s) => 'Key' + s),
    ...Array.from('34567890', (s) => 'Digit' + s),
    'ShiftRight',
    'ControlRight',
    'Backquote',
    ...Array.from({ length: 10 }, (_, i) => 'Numpad' + i),
  ];
  for (const k of nomi)
    if (!prescelti[k]) {
      const code = extra.find((v) => !occupati.has(v));
      occupati.add(code);
      result[k] = code;
    }
  return result;
}
export const tools = GIORNO.map((id) => EQUIPMENT[id]);
export function makePlayer(level, audio, catalog = EQUIPMENT, systems = {}) {
  const cam = level.cam,
    position = cam.position,
    dir = new T.Vector3(),
    ray = new T.Ray();
  const s = {
    x: 68.35661,
    z: -137.95406,
    yaw: -0.776,
    pitch: 0.087,
    vx: 0,
    vz: 0,
    vertical: 0,
    groundY: 0,
    feet: 0,
    eye: 1.68,
    indoor: 0,
    air: 0,
    vault: 0,
    land: 0,
    evening: false,
    ads: 0,
    speed: 0,
    sprint: 0,
    phase: 0,
    strafe: 0,
    forward: 0,
    crouch: 0,
    prone: 0,
    posture: 0,
    weapon: 0,
    ammo: catalog[0].capacity,
    maxAmmo: catalog[0].capacity,
    swap: 0,
    flash: 0,
    reload: -1,
    empty: false,
    kick: 0,
    wall: 0,
    lookX: 0,
    lookY: 0,
    time: 0,
    shots: 0,
    hits: 0,
    bob: 1,
    stamina: 1,
    inspect: 0,
    rare: false,
    maintenance: 0,
    clack: (name, volume, pitch) => systems.foley?.play(name, null, volume, pitch),
    layer: 0,
    climbing: false,
    grips: null,
    mantle: 0,
    action: null,
    onGround: true,
    slide: 0,
    guarding: false,
    drawPower: 0,
    releasedPower: 0,
    motionAge: 6,
    motionWeapon: -1,
    serie: 0,
    gruppo: {},
    ordine: 0,
    impulso: false,
    primario: false,
    alt: false,
    zoomTarget: 1,
    zoom: 1,
    magnification: 1,
    raffica: 0,
    landForce: 0,
    momentum: 0,
    airJumps: 0,
    glideTime: 0,
    dashTime: 0,
    dashX: 0,
    dashZ: 0,
    slideTime: 0,
    hopTime: 0,
    mag: catalog.map((t) => t.capacity),
    scores: [0, 0, 0, 0, 0],
  };
  let winded = false,
    lunge = null,
    grounded = true,
    quotaStacco = null,
    coyote = M.coyote,
    urtoAt = -1,
    queued = 0,
    fireQueue = 0,
    triggerHeld = false,
    recoil = 0,
    side = 0,
    driftX = 0,
    driftY = 0,
    swapTime = -1,
    next = 0,
    oldStep = 0,
    wallTimer = 0,
    wall = 0,
    nextFire = 0,
    lastDry = 0,
    shotNo = 0,
    smoothed = 0,
    requestDash = false;
  function moveTo(x, z, yaw, pitch = 0) {
    systems.traversal?.cancel(s);
    s.x = x;
    s.layer = 0;
    s.onGround = true;
    s.climbing = s.guarding = false;
    s.autoDescend = false;
    s.rapida = s.traverse = s.rungs = s.action = s.grips = s.roof = null;
    s.teleport = (s.teleport || 0) + 1;
    quotaStacco = null;
    s.landForce =
      s.mantle =
      s.momentum =
      s.glideTime =
      s.drawPower =
      s.dashTime =
      s.slideTime =
      s.slide =
      s.hopTime =
      s.rimbalzi =
      s.corsaMuro =
      s.inclina =
      s.distacco =
      s.airJumps =
        0;
    coyote = M.coyote;
    s.appoggio = null;
    urtoAt = -1;
    queued = 0;
    requestDash = false;
    fireQueue = queued = 0;
    s.z = z;
    s.yaw = yaw;
    s.pitch = pitch;
    s.feet = s.groundY = level.alt(x, z);
    smoothed = s.feet;
    s.vx = s.vz = s.vertical = s.vault = s.air = 0;
    grounded = true;
    lunge = null;
    position.set(x, s.feet + s.eye, z);
    cam.rotation.set(pitch, -yaw, 0, 'YXZ');
  }
  moveTo(s.x, s.z, s.yaw, s.pitch);
  function look(x, y, settings) {
    const k = (0.00172 * settings.sensitivity * (1 - 0.39 * s.ads)) / Math.max(1, s.magnification * 0.76);
    s.yaw += x * k;
    if (s.climbing && s.rungs?.ladder) {
      const center = -s.rungs.ladder.angle,
        delta = s.yaw - center;
      s.yaw = center + clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -1.24, 1.24);
    }
    s.pitch = clamp(s.pitch - y * k, -1.47, 1.43);
    driftX += x * k;
    driftY += y * k;
  }
  function reload() {
    if (s.climbing || s.action || s.rapida) return;
    if (catalog[s.weapon].renewable === false) {
      if (s.ammo > 0 && !s.maintenance && swapTime < 0 && !lunge) s.maintenance = 1;
      return;
    }
    if (s.reload >= 0 || swapTime >= 0 || s.mag[s.weapon] === catalog[s.weapon].capacity || lunge) return;
    if (systems.loadout?.reserve?.[s.weapon] === 0 && !systems.run?.timers.energy) {
      if (lastDry <= 0) {
        audio.play('dry');
        lastDry = 0.33;
      }
      return;
    }
    s.reload = 0;
    s.serie = s.raffica = s.drawPower = 0;
    s.empty = s.mag[s.weapon] === 0;
    oggetto(audio, catalog[s.weapon], 'ricarica');
    audio.play('reload', { weapon: s.weapon, empty: s.empty });
  }
  function press(key) {
    if (s.climbing) {
      if (key === 'jump') systems.traversal?.detach(s, true);
      return;
    }
    if (key === 'torch') {
      s.torcia = !s.torcia;
      audio.presa?.('switch', { intensity: 0.45 });
      return;
    }
    if (s.rapida) return;
    if (key === 'selectGrenade') {
      if (systems.loadout?.cambiaGranata?.())
        oggetto(audio, catalog[systems.loadout.selezionata], 'estrai');
      return;
    }
    if (key === 'grenade' || key === 'melee') {
      if (s.action || lunge || swapTime >= 0 || s.showtime > 0 || !systems.loadout) return;
      const g = key === 'grenade',
        id = g ? systems.loadout.selezionata : s.weapon;
      if (id == null) {
        audio.play('dry');
        systems.emit?.('subtitle', { line: 'Nessun lanciabile nello zaino' });
        return;
      }
      s.rapida = { kind: key, id, t: 0, duration: g ? 0.54 : 0.408, contact: g ? 0.436 : 0.365 };
      s.reload = -1;
      s.drawPower = s.serie = s.raffica = s.inspect = s.maintenance = fireQueue = queued = 0;
      if (g) oggetto(audio, catalog[id], 'estrai');
      else audio.presa?.('cloth', { intensity: 0.65, rate: 1.31 });
      return;
    }
    if (key === 'jump' && s.action?.kind === 'lid') interrompi(s.action);
    if (key === 'jump') queued = M.buffer;
    if (key === 'dash') requestDash = true;
    if (key === 'crouch' && s.sprint > 0.65 && grounded && !lunge && !s.slideTime && s.stamina > 0.1) {
      s.slideTime = 0.71;
      s.spintaScivolo = Math.max(10.6, Math.hypot(s.vx, s.vz) * 1.43);
      s.scivoloX = s.vx;
      s.scivoloZ = s.vz;
      s.stamina -= 0.07;
      s.posture = 1;
      audio.play('vault');
      systems.emit?.('slide', s);
      return;
    }
    if ((key === 'crouch' || key === 'prone') && s.posture && systems.fisica) {
      const debout = key === 'crouch' ? (s.posture === 1 ? 1.82 : 1.24) : s.posture === 2 ? 1.82 : 0.61;
      if (!systems.fisica.libero(s, s.x, s.z, s.feet, debout)) return;
    }
    if (key === 'crouch') s.posture = s.posture === 1 ? 0 : 1;
    if (key === 'prone') s.posture = s.posture === 2 ? 0 : 2;
    if (key === 'album') s.ordine = 1;
    if (key === 'aim') s.impulso = true;
    if (key === 'reload' && catalog[s.weapon].key === 'comune') s.segnala = 1;
    if (key === 'fire') fireQueue = 0.2;
    if (key === 'reload') reload();
    if (key === 'one' || key === 'two') {
      const w = key === 'one' ? 0 : 1;
      const id = systems.loadout ? systems.loadout.items[w] : catalog === EQUIPMENT ? GIORNO[w] : w;
      if (id !== undefined) equip(id);
    }
    if (key === 'inspect' && s.reload < 0 && !s.inspect && !s.action) {
      s.rare = Math.random() < 0.03;
      s.inspect = 1;
      oggetto(audio, catalog[s.weapon], 'ispeziona');
    }
    if (key === 'discard') systems.loot?.drop(s);
  }
  function equip(w, fast = false) {
    if (!catalog[w] || (!fast && (s.climbing || s.rapida || swapTime >= 0 || lunge))) return;
    s.raffica = s.serie = s.drawPower = 0;
    s.maintenance = 0;
    if (fast) {
      s.rapida = null;
      gesto(s, 'vesti', 0.69);
      s.reload = -1;
      swapTime = -1;
      s.swap = 0;
      s.weapon = next = w;
      s.zoomTarget = catalog[w].zoom || 1;
      s.zoom = s.zoomTarget;
      s.ammo = s.mag[w];
      s.maxAmmo = catalog[w].capacity;
      s.motionAge = 6;
      nextFire = 0;
      fireQueue = 0;
    } else if (w !== s.weapon && swapTime < 0 && !lunge) {
      s.reload = -1;
      swapTime = 0;
      nextFire = 0;
      fireQueue = 0;
      next = w;
      oggetto(audio, catalog[w], 'estrai');
      audio.play('swap', { weapon: w });
    }
  }
  function locomotion(dt, key, opt) {
    const { run, traversal } = systems,
      lv = run?.lv;
    s.hopTime = Math.max(0, s.hopTime - dt);
    if (grounded || lunge || s.climbing || systems.events?.inverted) quotaStacco = null;
    if (s.climbing && traversal) {
      s.appoggio = null;
      lunge = null;
      const state = traversal.climb(s, key, dt);
      grounded = state === 'ground';
      s.onGround = grounded;
      s.speed = s.slide = s.sprint = s.inspect = s.air = 0;
      s.posture = s.slideTime = s.dashTime = s.drawPower = s.vault = queued = 0;
      s.eye = damp(s.eye, 1.68, 17, dt);
      s.bob = opt.bob;
      coyote = grounded ? M.coyote : 0;
      smoothed = s.feet;
      return;
    }
    s.inspect = Math.max(
      0,
      s.inspect -
        dt * (key.aim || key.fire || s.reload >= 0 || swapTime >= 0 ? 7 : s.rare ? 1 / 3.27 : 1 / 2.35),
    );
    const f = key.asseY ?? Number(!!key.forward) - Number(!!key.back),
      r = key.asseX ?? Number(!!key.right) - Number(!!key.left);
    const norm = Math.max(1, Math.hypot(f, r));
    const fx = Math.sin(s.yaw),
      fz = -Math.cos(s.yaw);
    let dx = (fx * f - fz * r) / norm,
      dz = (fz * f + fx * r) / norm;
    if (requestDash) {
      if (
        !lunge &&
        (!s.posture || !systems.fisica || systems.fisica.libero(s, s.x, s.z, s.feet, 1.82)) &&
        run?.dash()
      ) {
        s.dashTime = RUN.dashDuration;
        if (!grounded) s.vertical = Math.max(1.9, s.vertical * 0.62);
        s.dashX = (!f && !r ? fx : dx) * RUN.dashSpeed;
        s.dashZ = (!f && !r ? fz : dz) * RUN.dashSpeed;
        s.slideTime = 0;
        s.posture = 0;
        systems.emit?.('dash', s);
      }
      requestDash = false;
    }
    const sliding = s.slideTime > 0 && grounded;
    s.slideTime = Math.max(0, s.slideTime - dt);
    s.slide = damp(s.slide, sliding ? 1 : 0, 14, dt);
    if (
      sliding &&
      !s.slideTime &&
      key.sprint &&
      (!systems.fisica || systems.fisica.libero(s, s.x, s.z, s.feet, 1.82))
    )
      s.posture = 0;
    const wantSprint =
      !sliding &&
      !key.walk &&
      !s.rapida &&
      (!s.posture || !systems.fisica || systems.fisica.libero(s, s.x, s.z, s.feet, 1.82)) &&
      key.sprint &&
      f > 0 &&
      !key.aim &&
      !key.fire &&
      !fireQueue &&
      s.reload < 0 &&
      swapTime < 0 &&
      !lunge;
    if (wantSprint) s.posture = 0;
    if (s.stamina <= 0.02) winded = true;
    else if (s.stamina > 0.37) winded = false;
    const sprint = wantSprint && !winded;
    s.stamina = run?.timers.marathon
      ? 1
      : clamp(
          s.stamina +
            dt * (sprint ? -0.06 / (1 + 0.2 * (lv?.stamina || 0) + 0.18 * (lv?.furia || 0)) : 0.1),
          0,
          1,
        );
    s.momentum = clamp(s.momentum + dt * (sprint ? 0.33334 : -1.5), 0, 1);
    s.sprint = damp(s.sprint, sprint ? 1 : 0, wantSprint ? 9 : 18, dt);
    s.crouch = damp(s.crouch, s.posture === 1 ? 1 : 0, 14, dt);
    s.prone = damp(s.prone, s.posture === 2 ? 1 : 0, 9, dt);
    s.eye = damp(s.eye, sliding ? 0.7 : [1.68, 1.08, 0.43][s.posture], s.posture === 2 ? 9 : 13, dt);
    let pente = 1;
    if (grounded && !s.indoor && s.layer === 0 && (dx || dz) && !s.appoggio) {
      const d = (level.alt(s.x + dx * 0.33, s.z + dz * 0.33) - level.alt(s.x, s.z)) / 0.33;
      pente = 1 / (Math.sqrt(1 + Math.min(d * d, M.pendenza * M.pendenza)) * (1 + 0.21 * clamp(d, 0, 1)));
    }
    s.silenzioso = !!key.walk;
    const velocity =
      (sprint
        ? M.sprint
        : s.posture === 2
          ? M.terra
          : s.posture === 1
            ? M.accovacciato
            : key.walk || f < 0
              ? M.cammino
              : M.corsa) *
      pente *
      (1 - s.ads * 0.48) *
      (run?.speed || 1) *
      (1 + s.momentum * 0.06 * (lv?.momentum || 0)) *
      (s.wading ? 0.66 : 1);
    const pull = grounded
      ? dx || dz
        ? M.accelerazione
        : M.frenata
      : dx || dz
        ? clamp(opt.airControl ?? M.aria, 0, 1) * 11.6
        : 0.37;
    if (s.dashTime > 0) {
      s.vx = s.dashX;
      s.vz = s.dashZ;
      s.dashTime = Math.max(0, s.dashTime - dt);
    } else if (sliding) {
      const k = s.slideTime / 0.71;
      const modulo = Math.hypot(s.scivoloX, s.scivoloZ) || 1;
      const velocita = 3.2 + (s.spintaScivolo - 3.2) * k;
      const sterzoX = (s.scivoloX / modulo) * 0.76 + fx * 0.24;
      const sterzoZ = (s.scivoloZ / modulo) * 0.76 + fz * 0.24;
      s.vx = damp(s.vx, sterzoX * velocita, 15, dt);
      s.vz = damp(s.vz, sterzoZ * velocita, 15, dt);
    } else {
      s.vx = damp(s.vx, dx * velocity, pull, dt);
      s.vz = damp(s.vz, dz * velocity, pull, dt);
    }
    const gravity = (systems.events?.gravity ?? 1) * (1 - 0.07 * (lv?.luna || 0));
    let muro = false;
    s.distacco = Math.max(0, s.distacco - dt);
    if (!grounded && !lunge && !s.dashTime && !s.distacco && (lv?.parete || lv?.molla)) {
      const p = systems.fisica?.parete(s);
      if (p && queued > 0 && s.rimbalzi < lv.molla) {
        queued = 0;
        coyote = 0;
        s.rimbalzi++;
        s.distacco = 0.23;
        const radiale = s.vx * p.x + s.vz * p.z;
        s.vx += p.x * (7.3 - radiale);
        s.vz += p.z * (7.3 - radiale);
        s.vertical = 6.37 + lv.canguro * 0.32;
        if (run.syn.campanile && run.dashMax) {
          run.dashes = run.dashMax;
          run.timers.dash = 0;
        }
        audio.play('jump');
      } else if (p && key.jump && f > 0 && s.corsaMuro < 0.8 * lv.parete && s.vertical < 3.2) {
        const tangent = fx * p.z - fz * p.x;
        if (Math.abs(tangent) > 0.41) {
          const v = Math.sign(tangent) * Math.max(6.94, velocity * 1.1);
          s.vx = p.z * v - 0.68 * p.x;
          s.vz = -p.x * v - 0.68 * p.z;
          s.corsaMuro += dt;
          muro = true;
          s.inclina = damp(s.inclina, Math.sign(tangent), 12, dt);
          s.vertical = Math.max(0, s.vertical - dt * 5);
          if (Math.floor(s.corsaMuro * 4) !== Math.floor((s.corsaMuro - dt) * 4))
            audio.play('step', { material: 'stone' });
        }
      }
    }
    if (!muro) s.inclina = damp(s.inclina, 0, 12, dt);
    if (
      queued > 0 &&
      !lunge &&
      (coyote > 0 || (!grounded && s.airJumps < (lv?.double || 0) + (run?.syn.rapace ? 1 : 0)))
    ) {
      queued = 0;
      if (s.posture && systems.fisica && !systems.fisica.libero(s, s.x, s.z, s.feet, 1.82)) queued = 0;
      else if (s.posture && !sliding) s.posture = 0;
      else {
        s.slideTime = 0;
        s.posture = 0;
        const end = traversal ? traversal.vault(s, fx, fz) : level.vault(s.x, s.z, fx, fz);
        if (end) {
          lunge = { ...end, x0: s.x, z0: s.z, h0: s.feet, t: 0 };
          audio.play('vault');
          audio.presa?.('cloth', { intensity: 0.47, rate: end.fascia === 'rapido' ? 1.18 : 0.83 });
          if (end.height > 1.28) audio.presa?.('strain', { intensity: 0.49, delay: 0.08 });
        } else {
          if (coyote && !systems.events?.inverted) quotaStacco = s.feet;
          if (!coyote) {
            s.airJumps++;
            if (lv?.falco) run?.timer('falco', 3);
          } else if (s.hopTime && lv?.hop) {
            const boost = 1 + 0.044 * lv.hop;
            s.vx *= boost;
            s.vz *= boost;
          }
          s.vertical =
            Math.sqrt(2 * M.gravita * M.salto) *
            Math.sqrt(
              (1 + 0.2 * (lv?.jump || 0) + 0.14 * (lv?.canguro || 0)) *
                (1 + (s.hopTime ? 0.09 * (lv?.hop || 0) : 0)),
            );
          grounded = false;
          coyote = 0;
          audio.play('jump');
        }
      }
    }
    const px = s.x,
      pz = s.z;
    if (lunge) {
      const e = lunge;
      s.traverse = e;
      e.t = Math.min(1, e.t + dt / (e.duration || 0.53));
      const k = e.t * e.t * (3 - 2 * e.t);
      s.vault = Math.sin(e.t * Math.PI);
      if (e.entry) s.eye = 1.68 - s.vault * (e.window ? 0.72 : 0.34) - 0.16 * Math.sin(e.t * 2 * Math.PI);
      else if (e.window) s.eye = 1.68 - 0.55 * s.vault;
      s.x = e.x0 + (e.x - e.x0) * k;
      s.z = e.z0 + (e.z - e.z0) * k;
      s.vertical = 0;
      s.groundY = level.alt(s.x, s.z);
      s.feet = e.h0 + ((e.y ?? level.alt(e.x, e.z)) - e.h0) * k + s.vault * (e.arc || 1.18);
      if (e.fascia) {
        traiettoria(e, e.t, s);
        if (!e.presa && e.t >= e.at) {
          e.presa = true;
          audio.play('hit', { material: e.material, pan: -0.17, intensity: 0.41, rate: 0.83 });
          audio.presa?.('belt', { intensity: 0.23, delay: 0.077 });
        }
      }
      if (e.t === 1) {
        lunge = s.traverse = null;
        s.land = 0.63;
        s.rimbalzi = s.corsaMuro = s.airJumps = 0;
        s.glideTime = 0;
        traversal?.land(s, e);
        s.vault = 0;
        grounded = true;
        audio.play('land', { intensity: 0.6, material: level.surface(s.x, s.z) });
      }
    } else {
      const tx = s.x + s.vx * dt,
        tz = s.z + s.vz * dt;
      if (systems.fisica) {
        const speed = Math.hypot(s.vx, s.vz);
        const contact = systems.fisica.sposta(s, s.vx * dt, s.vz * dt, grounded);
        if (contact && speed - Math.hypot(s.vx, s.vz) > 2.25 && s.time > urtoAt) {
          audio.presa?.('sack', { intensity: 0.29, rate: 1.16 });
          audio.presa?.('belt', { intensity: 0.19, delay: 0.047 });
          urtoAt = s.time + 0.49;
        }
      } else {
        if (!(traversal ? traversal.blocked(s, tx, s.z) : level.blocked(tx, s.z))) s.x = tx;
        else s.vx = 0;
        if (!(traversal ? traversal.blocked(s, s.x, tz) : level.blocked(s.x, tz))) s.z = tz;
        else s.vz = 0;
      }
      s.groundY = traversal ? traversal.floor(s, s.x, s.z) : level.alt(s.x, s.z);
      if (systems.fisica?.presaTombino(s)) {
        grounded = false;
        coyote = 0;
        queued = 0;
        return;
      }
      if (grounded && s.groundY < s.feet - M.gradino && traversal) grounded = false;
      const invert = systems.events?.inverted && !s.traverse;
      if (invert) grounded = false;
      if (!grounded) {
        if (invert) s.vertical = Math.min(5.6, Math.max(1.8, s.vertical) + dt * 12);
        else if (!muro) s.vertical -= M.gravita * gravity * dt;
        if (key.jump && s.vertical < 0 && s.glideTime < (run?.durataPlanata || 0)) {
          s.glideTime += dt;
          s.vertical = Math.max(-1.75, s.vertical);
        }
        s.feet += (s.vertical + (invert || muro ? 0 : M.gravita * gravity * dt * 0.5)) * dt;
        traversal?.ceiling(s);
      }
      if (grounded || s.feet <= s.groundY) {
        if (!grounded) {
          s.land = clamp(-s.vertical / 5, 0.22, 1);
          s.landForce = clamp(-s.vertical / 10, 0, 1.65);
          s.hopTime = 0.36;
          s.rimbalzi = s.corsaMuro = s.airJumps = 0;
          s.glideTime = 0;
          // L'onda d'urto conserva tutta la velocità. Per il danno di un
          // salto volontario conta solo il dislivello sotto il primo stacco.
          // La planata può ridurre ulteriormente la velocità d'impatto.
          const impatto = Math.max(0, -s.vertical);
          const caduta =
            quotaStacco == null
              ? impatto
              : Math.min(
                  impatto,
                  Math.sqrt(2 * M.gravita * gravity * Math.max(0, quotaStacco - s.groundY)),
                );
          quotaStacco = null;
          const damage = run?.impact(impatto, caduta);
          if (damage) systems.emit?.('fall', { amount: damage });
          traversal?.land(s);
          audio.play('land', { intensity: s.land, material: level.surface(s.x, s.z) });
        }
        grounded = true;
        s.vertical = 0;
        s.feet = s.groundY;
        coyote = M.coyote;
      }
    }
    s.onGround = grounded;
    s.landForce = damp(s.landForce, 0, 6.4, dt);
    queued = Math.max(0, queued - dt);
    if (!grounded) coyote = Math.max(0, coyote - dt);
    const ms = Math.hypot(s.x - px, s.z - pz) / dt;
    const moving = grounded && !lunge ? clamp(ms / 4, 0, 1) : 0;
    s.speed = damp(s.speed, moving, 13, dt);
    s.air = damp(s.air, clamp(s.vertical / 5, -1, 1), 14, dt);
    s.forward = damp(s.forward, (f / norm) * moving, 17, dt);
    s.strafe = damp(s.strafe, (r / norm) * moving, 17, dt);
    if (grounded && !lunge && ms > 0.115 && s.slide < 0.45)
      s.phase += (dt * (ms * Math.PI * 2)) / passo(ms, Math.max(s.crouch, s.prone), s.sprint);
    const step = Math.floor(s.phase / Math.PI);
    if (step !== oldStep && moving > 0.16)
      audio.play('step', {
        material: level.surface(s.x, s.z),
        intensity:
          (0.55 + 0.42 * s.sprint) * (1 - 0.51 * s.prone) * (1 - 0.32 * s.crouch) * (key.walk ? 0.54 : 1),
      });
    oldStep = step;
    s.bob = opt.bob;
    smoothed = damp(smoothed, s.feet, grounded && !lunge ? 24 : 45, dt);
    s.land = damp(s.land, 0, 10, dt);
  }
  function update(dt, key, opt) {
    s.time += dt;
    if (s.gesture && (s.gesture.t += dt) >= s.gesture.duration) s.gesture = null;
    const cancel = key.fire || key.aim || key.sprint || s.climbing || s.action;
    if (cancel && (s.maintenance > 0 || s.inspect > 0.02)) {
      s.maintenance = 0;
      s.inspect = 0;
      gesto(s, 'annulla', 0.34);
    }
    if (s.maintenance > 0) s.maintenance = Math.max(0, s.maintenance - dt / 1.85);
    if (s.sprint > 0.7) s.running = true;
    if (s.running && s.sprint < 0.12) {
      s.running = false;
      if (!s.gesture) gesto(s, 'assetto', 0.59);
    }
    s.motionAge += dt;
    const lid = s.action?.kind === 'lid';
    const guided = lid && guida(s, dt, key, systems);
    if (!lid && s.action && (s.action.t += dt) >= s.action.duration) s.action = null;
    if (
      catalog[s.weapon].oneUse &&
      systems.loadout &&
      !systems.loadout.items.includes(s.weapon) &&
      s.ammo === 0 &&
      s.motionAge > 1.21
    )
      equip(systems.loadout.items[0]);
    nextFire = nextFire > 0 ? Math.max(-0.05, nextFire - dt) : 0;
    lastDry -= dt;
    s.lookX = clamp(driftX, -0.13, 0.13);
    s.lookY = clamp(driftY, -0.13, 0.13);
    driftX = driftY = 0;
    const pieces = Math.ceil(dt / 0.0084);
    if (guided) smoothed = s.feet;
    else for (let i = 0; i < pieces; i++) locomotion(dt / pieces, key, opt);
    if (swapTime >= 0) {
      swapTime += dt;
      const change = catalog[next].compact ? 0.238 : catalog[next].oneUse ? 0.376 : 0.294;
      s.swap = Math.sin(Math.min(1, swapTime / change) * Math.PI);
      if (swapTime >= change * 0.455 && s.weapon !== next) {
        s.weapon = next;
        s.zoom = s.zoomTarget = catalog[next].zoom || 1;
        gesto(s, 'estrae', 0.46);
        s.motionAge = 6;
      }
      if (swapTime >= change) {
        swapTime = -1;
        s.swap = 0;
        audio.play('ready', { weapon: s.weapon });
      }
    }
    const tool = catalog[s.weapon];
    s.ammo = s.mag[s.weapon];
    s.maxAmmo = tool.capacity;
    if (s.reload >= 0) {
      const was = s.reload;
      s.reload += (dt * (systems.run?.timers.kit ? 1.33 : 1)) / tool.duration[+s.empty];
      if (was < 0.62 && s.reload >= 0.62) {
        oggetto(audio, tool, 'chiudi');
        audio.play('insert', { weapon: s.weapon });
      }
      if (s.reload >= 1) {
        s.reload = -1;
        const room = tool.capacity - s.mag[s.weapon];
        const scorta = systems.run?.timers.energy ? room : (systems.loadout?.carica?.(tool, room) ?? room);
        s.ammo = s.mag[s.weapon] += scorta;
        if (tool.gruppo) s.rifornito = s.weapon;
        audio.play('ready', { weapon: s.weapon });
      }
    }
    s.kick *= Math.exp(-dt * 17);
    s.flash = Math.max(0, s.flash - dt * 15);
    recoil *= Math.exp(-dt * 12);
    side *= Math.exp(-dt * 13);
    const scossa = opt.shake * (opt.riduci ? 0.25 : 1);
    const pulse = s.speed * opt.bob * (1 - 0.66 * s.ads);
    position.set(
      s.x,
      smoothed +
        s.eye +
        Math.sin(s.time * 1.93) * 0.004 * opt.bob +
        Math.sin(s.phase * 2) * 0.019 * pulse -
        0.092 * s.land * scossa,
      s.z,
    );
    const filmCue = s.action?.kind === 'lid' ? s.action.lean : 0;
    const movie = systems.coop?.flights?.personal ?? systems.combat?.catastrophe ?? 0;
    const lookUp =
      movie && s.layer >= 0 && !s.climbing
        ? T.MathUtils.smoothstep(8.4 - movie, 0.08, 1.36) * T.MathUtils.smoothstep(movie, 3.76, 4.84)
        : 0;
    s.showtime = lookUp;
    cam.rotation.set(
      s.pitch +
        ((s.action?.pitch ?? s.pitch) - s.pitch) * filmCue +
        Math.max(0, 0.99 - s.pitch) * lookUp +
        recoil * scossa -
        0.032 * s.land * scossa -
        (s.traverse?.entry ? 0.144 : 0.062) * s.vault * opt.bob -
        0.048 * s.mantle,
      -s.yaw + side * scossa,
      (-s.strafe * 0.024 + 0.009 * pulse * Math.sin(s.phase)) * opt.bob +
        side * 0.22 * scossa +
        (0.095 * s.slide + 0.13 * s.inclina) * opt.bob,
      'YXZ',
    );
    position.y -= (s.action?.dip || 0) * (s.action?.releasing ? filmCue : 1);
    cam.getWorldDirection(dir);
    if ((wallTimer -= dt) <= 0) {
      wallTimer = 0.052;
      ray.set(position, dir);
      const dist = (systems.raycast ? systems.raycast(ray, 1.06) : level.hit(ray, 1.06))?.distance ?? 1.1;
      wall = clamp((0.99 - dist) / 0.63, 0, 1);
    }
    s.wall = damp(s.wall, wall, 17, dt);
    let contatto = false;
    if (s.rapida) {
      const a = s.rapida;
      if (s.action || s.climbing || lunge || systems.attivo?.() === false) s.rapida = null;
      else {
        a.t = Math.min(1, a.t + dt / a.duration);
        if (!a.done && a.t >= a.contact) {
          a.done = true;
          contatto = true;
        } else if (a.t >= 1) s.rapida = null;
      }
    }
    const available =
      !s.rapida && movie < 3.84 && swapTime < 0 && s.reload < 0 && !lunge && !s.climbing && !s.action;
    s.albumAperto = !!(key.album && available);
    s.alt = !!(key.aim && available);
    s.primario = !!(key.fire && available);
    const aim = !tool.secondario && key.aim && available && s.sprint < 0.43 && s.wall < 0.6;
    s.shield = systems.run?.shield || 0;
    s.guarding = !!(aim && tool.key === 'parmigiano' && s.shield);
    if (systems.run) systems.run.shieldUp = s.guarding;
    if (aim && s.ads < 0.04) audio.play('ads', { weapon: s.weapon });
    s.ads = damp(s.ads, aim ? 1 : 0, aim ? (tool.zoom ? (tool.key === 'grissini' ? 23 : 13) : 18) : 20, dt);
    s.zoom = damp(s.zoom, tool.zoom ? clamp(s.zoomTarget, 1.5, tool.zoom) : 1, 14, dt);
    const z = T.MathUtils.smootherstep(s.ads, 0.07, 1);
    s.magnification = tool.zoom ? Math.exp(Math.log(s.zoom) * z) : 1;
    cam.fov = tool.zoom
      ? (360 / Math.PI) *
        Math.atan(Math.tan(((opt.fov + 5.7 * s.sprint) * Math.PI) / 360) / s.magnification)
      : opt.fov + 5.7 * s.sprint - (tool.compact ? 0.215 : 0.305) * opt.fov * s.ads;
    cam.updateProjectionMatrix();
    systems.traversal?.pose(s, cam);
    let shot = null;
    if (contatto) {
      const a = s.rapida,
        g = a.kind === 'grenade';
      const carico = g ? systems.loadout.lancia() : { id: s.weapon };
      if (carico) {
        const d = new T.Vector3(0, g ? 0.068 : 0, -1).normalize().applyQuaternion(cam.quaternion);
        shot = new T.Ray(position.clone(), d);
        shot.rapida = { ...carico, kind: a.kind };
        if (g) {
          s.shots++;
          s.releasedPower = 1;
        }
        nextFire = Math.max(nextFire, 0.12);
        side += g ? 0.005 : -0.009;
        recoil += g ? 0.007 : 0.013;
      }
    }
    if (!available || s.motionAge > 0.27) {
      s.serie = 0;
      s.raffica = 0;
    }
    const charged = tool.carica;
    const singolo =
      tool.oneUse ||
      tool.key === 'tornio' ||
      tool.key === 'dado' ||
      tool.key === 'foto' ||
      tool.key === 'sondaggio';
    const barca = tool.key === 'teseo' && s.gruppo?.barca === 9;
    const ready = available && s.sprint < 0.2 && nextFire <= 0;
    if (charged && ready && key.fire && s.ammo) s.drawPower = Math.min(1, s.drawPower + dt / 0.91);
    const trigger = charged
      ? (!key.fire && (fireQueue > 0 || s.drawPower > 0)) || (!s.ammo && key.fire)
      : s.raffica > 0 || (key.fire && (!singolo || !triggerHeld)) || fireQueue > 0;
    // Un oggetto monouso richiede una nuova pressione dopo il cambio d'arma.
    triggerHeld = !!key.fire;
    if (trigger && ready) {
      s.releasedPower = s.drawPower;
      s.drawPower = 0;
      fireQueue = 0;
      if (!s.ammo) {
        if (lastDry <= 0) {
          oggetto(audio, tool, 'vuoto');
          audio.play('dry');
          lastDry = 0.36;
          gesto(s, 'vuoto', 0.67);
        }
        reload();
      } else {
        s.serie++;
        let step = tool.cycle;
        if (tool.key === 'tortello') {
          if (!s.raffica) s.raffica = Math.min(3, s.ammo);
          if (--s.raffica) step = 0.073;
        }
        if (barca) step = 0.92;
        if (tool.key === 'meganavi') step = 0.4 * (systems.run?.cadence || 1);
        if (tool.key === 'mulino') step *= 1.84 - Math.min(0.94, s.serie * 0.062);
        nextFire += step / (systems.run?.cadence || 1);
        if (tool.oneUse || (tool.renewable !== false && !systems.run?.timers.energy))
          s.ammo = --s.mag[s.weapon];
        if (!s.ammo && !tool.melee) oggetto(audio, tool, 'vuoto');
        s.motionAge = 0;
        s.motionWeapon = s.weapon;
        s.shots++;
        s.kick = s.flash = 1;
        if (s.gesture?.kind !== 'annulla') s.gesture = null;
        const sagra = tool.key === 'proloco' ? (s.gruppo?.santino ? 0.1 : 1) : 0;
        const spread =
          (sagra || (tool.zoom ? 0.72 : tool.key === 'teseo' && s.gruppo?.pezzi?.[3] ? 0.57 : 1)) *
          (0.011 + 0.021 * s.speed + 0.025 * Math.abs(s.air)) *
          (1 - (tool.zoom ? 0.999 : 0.975) * s.ads) *
          (1 - 0.42 * s.prone - 0.19 * s.crouch);
        const angle = ++shotNo * 2.39996,
          r = Math.sqrt(Math.random()) * spread;
        const onda = sagra * 0.064 * Math.sin(shotNo * 1.89);
        const d = new T.Vector3(Math.cos(angle) * r + onda, Math.sin(angle) * r + onda * 0.56, -1)
          .normalize()
          .applyQuaternion(cam.quaternion);
        shot = new T.Ray(position.clone(), d);
        recoil += (tool.force * (1 - 0.35 * s.ads)) / (systems.run?.massa || 1);
        side += Math.sin(shotNo * 2.73) * (tool.key === 'grissini' ? 0.0018 : 0.008) + onda * 0.6;
      }
    }
    fireQueue = Math.max(0, fireQueue - dt);
    return shot;
  }
  return {
    s,
    equip,
    moveTo,
    look,
    press,
    update,
    riallinea(v) {
      grounded = !v.air;
      coyote = grounded ? M.coyote : 0;
      if (v.y != null) smoothed = s.feet = v.y;
      for (const k of ['vx', 'vz', 'vertical', 'glideTime', 'airJumps', 'stamina', 'rimbalzi', 'corsaMuro'])
        if (Number.isFinite(v[k])) s[k] = v[k];
      s.onGround = grounded;
    },
    cancel() {
      s.ordine = 0;
      s.albumAperto = s.impulso = s.alt = s.primario = false;
      s.raffica = fireQueue = driftX = driftY = queued = s.drawPower = 0;
      requestDash = false;
    },
  };
}
