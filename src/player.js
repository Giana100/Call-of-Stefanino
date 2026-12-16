import * as T from 'three';
const { clamp, damp } = T.MathUtils;
export const defaults = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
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
};
export const tools = [
  { name: 'LUME 07', capacity: 28, cycle: 0.096, duration: [1.72, 2.14], force: 0.024 },
  { name: 'VELA 02', capacity: 14, cycle: 0.179, duration: [1.37, 1.71], force: 0.038 },
];
export function makePlayer(level, audio, catalog = tools) {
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
    ammo: 28,
    maxAmmo: 28,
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
    mag: catalog.map((t) => t.capacity),
    scores: [0, 0, 0, 0, 0],
  };
  let winded = false,
    lunge = null,
    grounded = true,
    coyote = 0.1,
    queued = 0,
    fireQueue = 0,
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
    smoothed = 0;
  function moveTo(x, z, yaw, pitch = 0) {
    s.x = x;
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
    const k = 0.00172 * settings.sensitivity * (1 - 0.39 * s.ads);
    s.yaw += x * k;
    s.pitch = clamp(s.pitch - y * k, -1.47, 1.43);
    driftX += x * k;
    driftY += y * k;
  }
  function reload() {
    if (s.reload >= 0 || swapTime >= 0 || s.mag[s.weapon] === catalog[s.weapon].capacity || lunge) return;
    s.reload = 0;
    s.empty = s.mag[s.weapon] === 0;
    audio.play('reload', { weapon: s.weapon, empty: s.empty });
  }
  function press(key) {
    if (key === 'jump') queued = 0.16;
    if (key === 'crouch') s.posture = s.posture === 1 ? 0 : 1;
    if (key === 'prone') s.posture = s.posture === 2 ? 0 : 2;
    if (key === 'fire') fireQueue = 0.2;
    if (key === 'reload') reload();
    if (key === 'one' || key === 'two') {
      const w = key === 'one' ? 0 : 1;
      equip(w);
    }
    if (key === 'inspect' && s.reload < 0) s.inspect = 1;
  }
  function equip(w, fast = false) {
    if (!catalog[w]) return;
    if (fast) {
      s.reload = -1;
      swapTime = -1;
      s.swap = 0;
      s.weapon = next = w;
      s.ammo = s.mag[w];
      s.maxAmmo = catalog[w].capacity;
    } else if (w !== s.weapon && swapTime < 0 && !lunge) {
      s.reload = -1;
      swapTime = 0;
      next = w;
      audio.play('swap', { weapon: w });
    }
  }
  function locomotion(dt, key, opt) {
    s.inspect = Math.max(
      0,
      s.inspect - dt * (key.aim || key.fire || s.reload >= 0 || swapTime >= 0 ? 7 : 0.52),
    );
    const f = Number(!!key.forward) - Number(!!key.back),
      r = Number(!!key.right) - Number(!!key.left);
    const norm = Math.max(1, Math.hypot(f, r));
    const fx = Math.sin(s.yaw),
      fz = -Math.cos(s.yaw);
    let dx = (fx * f - fz * r) / norm,
      dz = (fz * f + fx * r) / norm;
    const wantSprint =
      key.sprint && f > 0 && !key.aim && !key.fire && !fireQueue && s.reload < 0 && swapTime < 0 && !lunge;
    if (wantSprint) s.posture = 0;
    if (s.stamina <= 0.02) winded = true;
    else if (s.stamina > 0.37) winded = false;
    const sprint = wantSprint && !winded;
    s.stamina = clamp(s.stamina + dt * (sprint ? -0.06 : 0.1), 0, 1);
    s.sprint = damp(s.sprint, sprint ? 1 : 0, wantSprint ? 9 : 18, dt);
    s.crouch = damp(s.crouch, s.posture === 1 ? 1 : 0, 14, dt);
    s.prone = damp(s.prone, s.posture === 2 ? 1 : 0, 9, dt);
    s.eye = damp(s.eye, [1.68, 1.08, 0.43][s.posture], s.posture === 2 ? 9 : 13, dt);
    const velocity =
      (sprint ? 6.95 : s.posture === 2 ? 1.04 : s.posture === 1 ? 2.05 : f < 0 ? 3.03 : 3.91) *
      (1 - s.ads * 0.48);
    const pull = grounded ? (dx || dz ? 18 : 24) : 4;
    s.vx = damp(s.vx, dx * velocity, pull, dt);
    s.vz = damp(s.vz, dz * velocity, pull, dt);
    if (queued > 0 && !lunge && coyote > 0) {
      queued = 0;
      if (s.posture) {
        s.posture = 0;
      } else {
        const end = level.vault(s.x, s.z, fx, fz);
        if (end) {
          lunge = { ...end, x0: s.x, z0: s.z, h0: s.feet, t: 0 };
          audio.play('vault');
        } else {
          s.vertical = 5.18;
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
      e.t = Math.min(1, e.t + dt / 0.53);
      const k = e.t * e.t * (3 - 2 * e.t);
      s.vault = Math.sin(e.t * Math.PI);
      s.x = e.x0 + (e.x - e.x0) * k;
      s.z = e.z0 + (e.z - e.z0) * k;
      s.vertical = 0;
      s.groundY = level.alt(s.x, s.z);
      s.feet = e.h0 + (level.alt(e.x, e.z) - e.h0) * k + s.vault * 1.18;
      if (e.t === 1) {
        lunge = null;
        s.land = 0.63;
        s.vault = 0;
        grounded = true;
        audio.play('land', { intensity: 0.6, material: level.surface(s.x, s.z) });
      }
    } else {
      const tx = s.x + s.vx * dt,
        tz = s.z + s.vz * dt;
      if (!level.blocked(tx, s.z)) s.x = tx;
      else s.vx = 0;
      if (!level.blocked(s.x, tz)) s.z = tz;
      else s.vz = 0;
      s.groundY = level.alt(s.x, s.z);
      if (!grounded) {
        s.vertical -= 16.8 * dt;
        s.feet += s.vertical * dt;
      }
      if (grounded || s.feet <= s.groundY) {
        if (!grounded) {
          s.land = clamp(-s.vertical / 5, 0.22, 1);
          audio.play('land', { intensity: s.land, material: level.surface(s.x, s.z) });
        }
        grounded = true;
        s.vertical = 0;
        s.feet = s.groundY;
        coyote = 0.095;
      }
    }
    queued = Math.max(0, queued - dt);
    coyote = Math.max(0, coyote - dt);
    const ms = Math.hypot(s.x - px, s.z - pz) / dt;
    const moving = grounded && !lunge ? clamp(ms / 4, 0, 1) : 0;
    s.speed = damp(s.speed, moving, 13, dt);
    s.air = damp(s.air, clamp(s.vertical / 5, -1, 1), 14, dt);
    s.forward = damp(s.forward, (f / norm) * moving, 17, dt);
    s.strafe = damp(s.strafe, (r / norm) * moving, 17, dt);
    s.phase += dt * s.speed * (9.14 + s.sprint * 4.86 + s.crouch * 2);
    const step = Math.floor(s.phase / Math.PI);
    if (step !== oldStep && moving > 0.16)
      audio.play('step', {
        material: level.surface(s.x, s.z),
        intensity: (0.55 + 0.42 * s.sprint) * (1 - 0.51 * s.prone),
      });
    oldStep = step;
    s.bob = opt.bob;
    smoothed = damp(smoothed, s.feet, grounded && !lunge ? 24 : 45, dt);
    s.land = damp(s.land, 0, 10, dt);
  }
  function update(dt, key, opt) {
    s.time += dt;
    nextFire = nextFire > 0 ? Math.max(-0.05, nextFire - dt) : 0;
    lastDry -= dt;
    s.lookX = clamp(driftX, -0.13, 0.13);
    s.lookY = clamp(driftY, -0.13, 0.13);
    driftX = driftY = 0;
    const pieces = Math.ceil(dt / 0.0084);
    for (let i = 0; i < pieces; i++) locomotion(dt / pieces, key, opt);
    if (swapTime >= 0) {
      swapTime += dt;
      s.swap = Math.sin(Math.min(1, swapTime / 0.48) * Math.PI);
      if (swapTime >= 0.24) s.weapon = next;
      if (swapTime >= 0.48) {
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
      s.reload += dt / tool.duration[+s.empty];
      if (was < 0.62 && s.reload >= 0.62) audio.play('insert', { weapon: s.weapon });
      if (s.reload >= 1) {
        s.reload = -1;
        s.ammo = s.mag[s.weapon] = tool.capacity;
        audio.play('ready', { weapon: s.weapon });
      }
    }
    s.kick *= Math.exp(-dt * 17);
    s.flash = Math.max(0, s.flash - dt * 15);
    recoil *= Math.exp(-dt * 12);
    side *= Math.exp(-dt * 13);
    const pulse = s.speed * opt.bob * (1 - 0.66 * s.ads);
    position.set(
      s.x,
      smoothed +
        s.eye +
        Math.sin(s.time * 1.93) * 0.004 * opt.bob +
        Math.sin(s.phase * 2) * 0.019 * pulse -
        0.092 * s.land * opt.shake,
      s.z,
    );
    cam.rotation.set(
      s.pitch + recoil * opt.shake - 0.032 * s.land * opt.shake - 0.082 * s.vault,
      -s.yaw + side * opt.shake,
      (-s.strafe * 0.024 + 0.009 * pulse * Math.sin(s.phase)) * opt.bob + side * 0.22,
      'YXZ',
    );
    cam.getWorldDirection(dir);
    if ((wallTimer -= dt) <= 0) {
      wallTimer = 0.052;
      const dist = level.hit(ray.set(position, dir), 1.06)?.distance ?? 1.1;
      wall = clamp((0.99 - dist) / 0.63, 0, 1);
    }
    s.wall = damp(s.wall, wall, 17, dt);
    const available = swapTime < 0 && s.reload < 0 && !lunge;
    const aim = key.aim && available && s.sprint < 0.43 && s.wall < 0.6;
    if (aim && s.ads < 0.04) audio.play('ads', { weapon: s.weapon });
    s.ads = damp(s.ads, aim ? 1 : 0, aim ? (s.weapon ? 23 : 17) : 20, dt);
    cam.fov = opt.fov + 5.7 * s.sprint - (s.weapon ? 0.215 : 0.305) * opt.fov * s.ads;
    cam.updateProjectionMatrix();
    let shot = null;
    if ((key.fire || fireQueue > 0) && available && s.sprint < 0.2 && nextFire <= 0) {
      fireQueue = 0;
      if (!s.ammo) {
        if (lastDry <= 0) {
          audio.play('dry');
          lastDry = 0.36;
        }
        reload();
      } else {
        nextFire += tool.cycle;
        s.ammo = --s.mag[s.weapon];
        s.shots++;
        s.kick = s.flash = 1;
        const spread =
          (0.011 + 0.021 * s.speed + 0.025 * Math.abs(s.air)) *
          (1 - 0.975 * s.ads) *
          (1 - 0.42 * s.prone - 0.19 * s.crouch);
        const angle = ++shotNo * 2.39996,
          r = Math.sqrt(Math.random()) * spread;
        const d = new T.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, -1)
          .normalize()
          .applyQuaternion(cam.quaternion);
        shot = new T.Ray(position.clone(), d);
        recoil += tool.force * (1 - 0.35 * s.ads);
        side += Math.sin(shotNo * 2.73) * 0.008;
        audio.play('shot', { weapon: s.weapon });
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
    cancel() {
      fireQueue = driftX = driftY = queued = 0;
    },
  };
}
