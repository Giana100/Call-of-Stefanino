import { inquadratura } from './Foto.js';
import { Vector3, Ray, Quaternion, Euler } from 'three';
import { Posa, windowed, smooth, ossa, angle } from '../moto/Archivio.js';
import { Model } from '../sistemi/Scena.js';
const { max, min, abs, hypot, sin, cos, atan2, PI } = Math;
const tone = [
  'saluto',
  'sorriso',
  'ironia',
  'delusione',
  'risata',
  'curioso',
  'gioia',
  'pensiero',
  'mastica',
  'indignazione',
  'riposo',
  'sonno',
  'attesa',
  'esulta',
  'soffio',
  'curioso',
  'ammicca',
  'ascolto',
  'gioia',
  'benevolenza',
  'sorriso',
  'gioia',
  'occhietto',
];
const aim = new Vector3(),
  bend = new Vector3(),
  rot = new Euler(),
  q = new Quaternion();
const ease = (a, b, w) => a + (b - a) * w;
const yawTo = (a, b) => atan2(b.x - a.x, a.z - b.z);
const turn = (a, b, w) => a + angle(b - a) * w;
const blend = (t, end, len = 0.39) => windowed(t, 0, len, end - len, end);
const props = { 7: 'cup', 8: 'bread', 10: 'chair', 12: 'watch', 15: 'phone', 21: 'cup', 22: 'phone' };
function utensile(parent, kind) {
  const m = new Model();
  if (kind === 'chair') {
    for (const k of [-1, 1]) {
      m.pipe([k * 0.198, 0.025, -0.18], [k * 0.19, 0.94, -0.23], 0.018, 0x272e2a);
      m.pipe([k * 0.2, 0.016, 0.211], [k * 0.19, 0.45, 0.19], 0.019, 0x303833);
      m.pipe([k * 0.19, 0.212, -0.198], [k * 0.19, 0.212, 0.192], 0.011, 0x5c6359);
    }
    for (let i = 0; i < 4; i++)
      m.box([0, 0.424, (i - 1.5) * 0.113], [0.454, 0.042, 0.102], i % 2 ? 0x9c552d : 0xba6935);
    for (let i = 0; i < 3; i++)
      m.box([0, 0.726 + i * 0.088, -0.209 - i * 0.005], [0.434, 0.078, 0.03], 0xa4592f, [-0.06, 0, 0]);
  } else if (kind === 'cup') {
    m.drum([0, -0.004, 0], 0.033, 0.079, 0xe8e2cf, null, 16, 0.049);
    m.drum([0, 0.036, 0], 0.041, 0.003, 0x3e2313, null, 16);
    m.drum([0, -0.019, 0], 0.041, 0.013, 0xab3927, null, 16, 0.044);
    m.oval([-0.054, 0.003, 0], [0.044, 0.056, 0.014], 0xe3ddce);
  } else if (kind === 'bread') {
    m.box([0, 0, 0], [0.199, 0.059, 0.148], 0xce833e);
    m.box([0, 0.007, 0], [0.202, 0.029, 0.15], 0x993526);
    m.oval([0, 0.029, 0], [0.235, 0.05, 0.168], 0xd99545, null, 14);
    for (let j = 0; j < 14; j++)
      m.oval([sin(j * 2.6) * 0.077, 0.051, cos(j * 1.02) * 0.049], [0.017, 0.008, 0.013], 0xffdc9d);
  } else if (kind === 'phone') {
    m.box([0, 0, 0], [0.085, 0.16, 0.014], 0x151e23);
    m.box([0, 0, -0.008], [0.078, 0.146, 0.004], 0x64cedb);
    for (let j = 0; j < 2; j++)
      m.drum([0.024, 0.062 - 0.021 * j, 0.008], 0.009, 0.005, 0x4e666d, [PI / 2, 0, 0], 10);
  } else {
    m.drum([0, 0, 0], 0.047, 0.032, 0x212626, [0, 0, PI / 2]);
    m.drum([0, 0.041, 0], 0.03, 0.02, 0x63635c);
    m.drum([0, 0.052, 0], 0.025, 0.004, 0x8cc4cc);
  }
  return m.mesh(parent, undefined, true);
}
// Orologio assoluto del server. Ogni scheletro ricostruisce la posa in locale.
export function inCorso(p, time) {
  const e = p?.emote;
  return e && e.at <= time && time < e.until ? e : null;
}
// Posizioni della sala su due file. Il corpo mostrato durante un gesto può
// compiere un mezzo passo verso il compagno senza alterare la simulazione.
export function fila(roster, p) {
  const n = roster.length,
    i = roster.indexOf(p),
    back = i >= 4;
  const dx =
      n <= 4 ? (i - (n - 1) * 0.5) * 1.49 : ((i % 4) - 1.75 + (back ? 0.5 : 0)) * 2.03 * (back ? 1.21 : 1),
    dz = back ? -1.47 : 0;
  return {
    x: 69.65 + 0.8253 * dx + 0.56464 * dz,
    z: -134.72 - 0.56464 * dx + 0.8253 * dz,
    dx,
    yaw: PI - 0.6 + dx * 0.104,
  };
}
function partner(h, p, lobby, time) {
  const member = h.room.players.find((q) => q.id === p);
  return lobby ? member && fila(h.room.players, member) : h.replica?.members.get(p)?.sample(time);
}
export function avvicina(h, s, p, lobby, time, e) {
  const t = (time - e.at) / 1000,
    span = (e.until - e.at) / 1000;
  const mix = blend(t, span, 0.61),
    me = lobby ? fila(h.room.players, p) : s;
  if (e.code === 5) {
    let nearest,
      dist = Infinity;
    for (const q of h.room.players) {
      if (q.id === p.id || !q.online) continue;
      const other = partner(h, q.id, lobby, time);
      if (!other || other.life === 'dead') continue;
      const d = hypot(me.x - other.x, me.z - other.z);
      if (d < dist) {
        dist = d;
        nearest = other;
      }
    }
    if (nearest) s.yaw = turn(s.yaw, yawTo(me, nearest), mix * 0.95);
  }
  if (!e.group) return;
  const first = e.group[0],
    to = first === p.id ? e.group[1] : first;
  const buddy = h.room.players.find((q) => q.id === to);
  if (buddy?.emote?.at !== e.at) return;
  const other = partner(h, to, lobby, time);
  if (!other) return;
  if (e.code === 22) {
    const owner = p.id === first ? me : other;
    const regia = h.allies.regia;
    const yaw = lobby ? PI - 0.6 : regia.on && regia.at === e.at ? yawTo(me, regia.camera) : owner.yaw;
    s.yaw = turn(s.yaw, yaw, mix);
    return;
  }
  const yaw = yawTo(me, other),
    dist = hypot(me.x - other.x, me.z - other.z);
  const space = [1.03, 1.04, 0.44, 1.03][e.code - 18];
  const distance = (dist - space) * 0.5;
  if (dist > 0.001) {
    const x = me.x + distance * sin(yaw),
      z = me.z - distance * cos(yaw);
    if (lobby || !h.c.level.blocked(x, z)) {
      s.x = ease(me.x, x, mix);
      s.z = ease(me.z, z, mix);
      if (!s.layer) s.y = ease(s.y, h.c.level.alt(x, z), mix);
    }
    s.yaw = turn(s.yaw, yaw, mix);
  }
}
export class Gesto {
  constructor(mesh) {
    this.mesh = mesh;
    this.pose = new Posa();
    this.clip = new Posa();
    this.wrist = [new Quaternion(), new Quaternion()];
  }
  hide() {
    if (this.item) this.item.visible = false;
  }
  dispose() {
    if (this.item) {
      this.item.removeFromParent();
      this.item.geometry.dispose();
      this.item = null;
    }
  }
  idle(p, time, s, slot) {
    const weight = 1 - min(1, hypot(s.vx, s.vz) / 0.55);
    if (!weight) return;
    // Scelta e fase dipendono dall'orologio della stanza. Chi arriva a metà
    // attesa vede lo stesso gesto degli altri, compreso il cambio di appoggio.
    const beat = time / 6800 + slot * 0.391;
    const phase = beat - Math.floor(beat);
    const clip = ['xs_Akimbo_ID', 'xs_Proud_ID', 'xs_Followed_ID', 'xs_Neutral_ID'][
      (Math.floor(beat) + slot) % 4
    ];
    const neutral = this.pose.leggi('xs_Neutral_ID', beat * 1.63, true);
    const accent = this.clip.leggi(clip, phase, true);
    neutral.interpola(
      accent,
      blend(phase, 1, 0.166) * (clip === 'xs_Followed_ID' ? 0.56 : 0.94),
      ossa.busto,
    );
    p.interpola(neutral, weight, ossa.busto);
    p.ruota(q.setFromAxisAngle(bend.set(0, 1, 0), 0.16 * weight * sin(beat * 5)), ossa.capo, 2);
    p.ricomponi();
  }
  render(body, dt, time, id, base, e) {
    const { code: k, group } = e,
      t = (time - e.at) / 1000,
      end = (e.until - e.at) / 1000;
    const phase = t / end,
      weight = blend(t, end),
      w = sin(t * 7);
    const a = {
      emotion: tone[k],
      affect: weight,
      fingers: [0.18, 0.23],
      wrists: [],
      hold: weight,
      simple: 0,
    };
    const pose = this.pose.copia(base),
      v = pose.v;
    const clip = (name, at = phase, mask = ossa.tutto, loop = false) =>
      pose.interpola(this.clip.leggi(name, at, loop), 1, mask);
    const arm = (i, x, y, z, spread = 0.55, down = -0.33) =>
      pose.arto(i, false, aim.set(x, y, z), bend.set((i ? 1 : -1) * spread, down, 0.12));
    const wrist = (i, x, y, z = 0) => {
      a.wrists[i] = this.wrist[i].setFromEuler(rot.set(x, y, z, 'YXZ'));
    };
    const right = (x, y, z) => arm(0, x, y, z);
    const chest = (x, y, z) => pose.ruota(q.setFromEuler(rot.set(x, y, z, 'YXZ')), ossa.busto);
    const reach = windowed(t, 0.53, 1.12, 2.65, 3.21);
    const owner = group?.[0] === id;
    let prop = props[k],
      lift = 0;
    switch (k) {
      case 0:
        clip('ky_Waving', phase, ossa.busto);
        a.fingers[0] = 0.035;
        a.tilt = 0.08 * w;
        break;
      case 1:
        right(-0.19, 0.48 + 0.03 * w, 0.4);
        wrist(0, -PI / 2, -0.61, 1.25);
        a.fingers[0] = [1, 1, 1, 1, 0.04];
        a.nod = 0.12 * w;
        break;
      case 2: {
        const gap = 0.047 + 0.169 * (1 - abs(sin(t * 5.13)));
        for (let i = 0; i < 2; i++) {
          arm(i, (i ? 1 : -1) * gap, 0.36 + 0.024 * w, 0.36);
          wrist(i, -1.96, (i ? -1 : 1) * 0.41);
          a.fingers[i] = 0.055;
        }
        a.tilt = -0.12;
        break;
      }
      case 3:
        chest(0.18, 0, -0.08);
        right(-0.045, 0.602, 0.333);
        wrist(0, -2.86, 0.1, -0.3);
        a.nod = 0.23;
        a.look = 0.16 * sin(t * 8);
        break;
      case 4:
        chest(-0.085 + 0.071 * sin(t * 18), 0, 0.066 * w);
        right(-0.036, 0.253, 0.219);
        arm(1, 0.036, 0.16, 0.19);
        a.nod = -0.16 + 0.11 * sin(t * 18);
        break;
      case 5:
        chest(0, 0.257, 0);
        right(-0.11, 0.46, 0.66);
        wrist(0, -1.57, 0.14);
        a.fingers[0] = [0.02, 1, 1, 1, 0.43];
        a.look = -0.18;
        break;
      case 6:
        v[0].x += sin(6 * t) * 0.132;
        v[0].y -= 0.052 * (1 + cos(12 * t));
        for (let i = 0; i < 2; i++) {
          const sign = i ? 1 : -1;
          pose.arto(
            i,
            true,
            aim
              .copy(base.v[i + 14])
              .add(base.v[0])
              .sub(v[0]),
            bend.set(sign * 0.12, 0, 0.72),
          );
          v[i + 16]
            .copy(base.v[i + 16])
            .add(base.v[0])
            .sub(v[0]);
          arm(i, sign * 0.389 + 0.18 * w, 0.46 + sign * 0.35 * w, 0.19 + 0.09 * sin(t * 4));
          a.fingers[i] = 0.91;
        }
        chest(0.061, 0.36 * w, 0.196 * w);
        a.tilt = -w * 0.29;
        break;
      case 7:
        clip('lu_espresso', phase, ossa.busto);
        lift = windowed(phase, 0.19, 0.38, 0.57, 0.75);
        wrist(0, -1.36, 0.41);
        a.fingers[0] = 0.72;
        a.nod = -lift * 0.135;
        break;
      case 8:
        lift = windowed(phase, 0.12, 0.35, 0.48, 0.69);
        for (let i = 0; i < 2; i++) arm(i, (i ? 1 : -1) * 0.123, 0.31 + lift * 0.273, 0.343 - lift * 0.135);
        a.fingers = [0.59, 0.59];
        a.nod = 0.14 + 0.08 * lift;
        break;
      case 9:
        clip('lu_ma_come', phase, ossa.busto);
        for (let i = 0; i < 2; i++) {
          wrist(i, -2.46, i ? -0.5 : 0.5);
          a.fingers[i] = [0.42, 0.51, 0.55, 0.55, 0.61];
        }
        a.tilt = 0.118 * w;
        break;
      case 10:
        if (t < 0.88) clip('ky_Sit_Chair_Down', t / 0.88);
        else if (t > end - 0.88) clip('ky_Sit_Chair_StandUp', 1 - (end - t) / 0.88);
        else clip('ky_Sit_Chair_Idle', t / 3.6, ossa.tutto, true);
        for (let i = 0; i < 2; i++) arm(i, i ? 0.19 : -0.19, 0.116, 0.273);
        a.look = 0.38 * sin(t * 1.62);
        break;
      case 11:
        if (phase < 0.32) clip('ky_Lie_Down', phase / 0.32);
        else if (phase > 0.68) clip('ky_Lie_StandUp', (phase - 0.68) / 0.32);
        else clip('ky_Lie_Idle', t / 2.6, ossa.tutto, true);
        break;
      case 12:
        arm(1, -0.011, 0.396, 0.33);
        right(-0.12, 0.44 + 0.04 * w, 0.27);
        wrist(1, -1.46, -1.24);
        a.nod = 0.46;
        break;
      case 13:
        clip('ky_Cheering', phase * 2, ossa.tutto, true);
        a.fingers = [0.91, 0.92];
        a.nod = -0.19;
        break;
      case 14:
        lift = smooth((t - 1.1) / 0.53);
        right(-0.037, 0.563 - 0.091 * lift, 0.24 + 0.35 * lift);
        wrist(0, -2.16 + lift * 0.9, 0.22);
        a.tilt = 0.12;
        break;
      case 15:
        clip('lu_cellulare', phase, ossa.busto);
        a.nod = 0.43;
        a.fingers = [0.62, 0.51];
        break;
      case 16:
        clip('lu_occhiali', phase, ossa.busto);
        a.look = 0.25 * sin(t * 3.2);
        a.nod = 0.16;
        break;
      case 17:
        chest(0, 0.32 * sin(t * 2.57), 0);
        a.look = 0.52 * sin(t * 2.57);
        a.nod = 0.13 * w;
        break;
      case 18: {
        const tap = windowed(t, 0.69, 1.21, 1.35, 1.97);
        right(-0.31 + 0.31 * tap, 0.76 + 0.06 * tap, 0.19 + 0.292 * tap);
        wrist(0, -2.98, 0.11);
        a.fingers[0] = 0.048;
        a.nod = -0.09 + 0.08 * w;
        break;
      }
      case 19:
        right(-0.223 + 0.196 * reach, 0.201 + 0.056 * w * reach, 0.153 + 0.308 * reach);
        wrist(0, -1.54, 0.04);
        a.fingers[0] = 0.81;
        a.nod = 0.083 * w;
        break;
      case 20:
        for (let i = 0; i < 2; i++)
          arm(
            i,
            (i ? 1 : -1) * (0.54 - 0.341 * reach),
            0.433 + (i ? 0.105 : -0.082),
            0.17 + 0.38 * reach,
            0.73,
            0.12,
          );
        chest(0.045, 0, 0.17 * reach);
        a.look = 0.46;
        a.tilt = 0.07;
        break;
      case 21:
        lift = windowed(t, 1.99, 2.4, 2.62, 3.01);
        right(-0.237 + 0.185 * reach, 0.386 + 0.194 * reach, 0.161 + 0.31 * reach - 0.285 * lift);
        wrist(0, -1.42, 0.21);
        a.fingers[0] = 0.69;
        a.nod = -0.167 * lift;
        break;
      case 22:
        clip('xs_Neutral_ID', phase, ossa.busto, true);
        if (owner) {
          right(-0.24, 0.72, 0.499);
          wrist(0, -1.69, 0.17);
          a.fingers[0] = 0.71;
          a.look = -0.28;
        } else {
          prop = null;
          const style = id % 5;
          if (style === 0) {
            clip('xs_Akimbo_ID', phase, ossa.busto, true);
            chest(0, -0.08, 0.05);
          } else if (style === 1 || style === 4) {
            const hand = style === 1 ? 0 : 1,
              sign = hand ? 1 : -1;
            arm(
              hand,
              sign * (0.34 + 0.077 * sin(t * 8 + id)),
              0.745 + 0.034 * cos(id + t * 4),
              0.173,
              0.63,
              0.11,
            );
            wrist(hand, -2.42, sign * 0.3, sign * 0.34);
            a.fingers[hand] = style === 1 ? 0.06 : [0.04, 0.04, 0.96, 0.96, 0.68];
          } else if (style === 2) {
            right(-0.18, 0.46 + 0.013 * w, 0.35);
            wrist(0, -PI / 2, -0.61, 1.25);
            a.fingers[0] = [1, 1, 1, 1, 0.04];
          } else {
            arm(0, -0.41, 0.84, 0.11, 0.62, 0.14);
            arm(1, 0.41, 0.84, 0.11, 0.62, 0.14);
            a.fingers = [0.92, 0.93];
            chest(0.03, 0.08, 0.046);
          }
          a.tilt = 0.09 * cos(id);
        }
        a.nod = -0.116;
        break;
    }
    pose.interpola(base, 1 - weight).ricomponi();
    body.pose(pose, dt, time / 1000, a);
    this.hide();
    if (!prop) return;
    if (this.kind !== prop || !this.item) {
      this.dispose();
      this.kind = prop;
      this.item = utensile(this.mesh, prop);
    }
    const obj = this.item;
    obj.visible = true;
    obj.scale.setScalar(weight);
    obj.rotation.set(0, 0, 0);
    obj.position.copy(v[0]).add(v[8]);
    if (prop === 'chair') {
      obj.position.set(0, 0, -0.032 - 0.37 * (1 - weight));
      obj.scale.setScalar(blend(t, end, 0.245));
    } else if (prop === 'watch') {
      obj.position.copy(v[0]).add(v[9]).lerp(aim.copy(v[0]).add(v[7]), 0.24);
    } else if (prop === 'cup') {
      obj.position.x += 0.046;
      obj.position.z += 0.051;
      obj.rotation.x = -lift * 0.71;
    } else if (k === 22) {
      obj.position.y += 0.062;
      obj.position.z += 0.014;
      obj.rotation.set(0.15, -0.4, 0);
    } else {
      obj.position.copy(v[9]).lerp(v[8], 0.5).add(v[0]);
      if (k === 15) {
        obj.position.y += 0.048;
        obj.rotation.x = -0.45;
      }
    }
  }
}

// Inquadra il gesto da un lato libero. Se il corridoio è troppo stretto
// conserva la visuale FPS. La telecamera non modifica le coordinate inviate.
export class RegiaGesto {
  constructor(host) {
    this.host = host;
    this.ray = new Ray();
    this.focus = new Vector3();
    this.camera = new Vector3();
  }
  forget() {
    this.pending = null;
    this.generation = (this.generation || 0) + 1;
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
    document.getElementById('saveSelfie').hidden = true;
  }
  save() {
    if (!this.url) return;
    const a = document.createElement('a');
    a.download = 'Luco-squadra.jpg';
    a.href = this.url;
    a.click();
  }
  afterDraw() {
    if (!this.pending) return;
    const e = this.pending;
    this.pending = null;
    if (!this.on || this.at !== e.at || this.host.self?.emote?.at !== e.at || this.host.showBoss.live)
      return;
    const gen = this.generation;
    this.host.c.engine.renderer.domElement.toBlob(
      (blob) => {
        if (!blob || gen !== this.generation || this.shutter !== e.at || !this.host.room) return;
        if (this.url) URL.revokeObjectURL(this.url);
        this.url = URL.createObjectURL(blob);
        document.getElementById('saveSelfie').hidden = false;
        this.host.alert('Selfie pronto · ' + this.host.nomeTasto('team') + ' per salvarlo');
      },
      'image/jpeg',
      0.93,
    );
  }
  clear() {
    this.on = false;
    this.pending = null;
    this.next = 0;
    this.at = 0;
    document.body.classList.remove('gesto', 'selfie', 'flashFoto');
  }
  view(keys) {
    const h = this.host,
      r = h.replica,
      me = r?.me,
      now = h.net.now(),
      e = inCorso(h.self, now);
    if (
      !e ||
      !me ||
      me.life !== 'up' ||
      me.help ||
      me.carry ||
      me.climb ||
      me.bread ||
      me.air ||
      h.ui.mode !== 'play' ||
      keys.fire ||
      keys.ads ||
      keys.forward ||
      keys.left ||
      keys.right ||
      keys.back ||
      keys.jump ||
      keys.interact
    ) {
      if (this.on || this.at) this.clear();
      return;
    }
    const c = h.c,
      cam = c.engine.cam;
    const photoKey = e.code === 22 ? e.group.join('-') + ':' + cam.aspect : '';
    if (this.at !== e.at || this.photoKey !== photoKey || now >= this.next) {
      this.photoKey = photoKey;
      this.next = now + 110;
      const owner = e.group ? r.members.get(e.group[0])?.last : me;
      const pair = e.group && e.code !== 22,
        photo = e.code === 22;
      const group = (e.group || [me.id])
        .map((id) => r.members.get(id)?.last)
        .filter((v) => v && v.life === 'up');
      if (!group.length) {
        this.clear();
        return;
      }
      this.focus.set(0, 0, 0);
      for (const v of group) this.focus.add(aim.set(v.x, v.y, v.z));
      this.focus.multiplyScalar(1 / group.length);
      const low = e.code === 11 || e.code === 10;
      this.focus.y += low ? 0.75 : photo ? 1.36 : 1.07;
      const buddy = pair && group[1];
      const heading =
        pair && owner && buddy ? yawTo(owner, buddy) + PI / 2 : (owner || me).yaw + (photo ? 0 : 0.38);
      let reach = low ? 2.52 : pair ? 2.26 : 2.02;
      if (photo)
        for (const v of group)
          reach = max(reach, hypot(this.focus.x - v.x, this.focus.z - v.z) * 1.53 + 1.5);
      const ray = this.ray;
      const frame = photo && inquadratura(this.focus, group, heading, cam, (r, d) => c.raycast(r, d));
      let best = frame ? this.camera.copy(frame).distanceTo(this.focus) : 0;
      if (photo && frame) this.next = e.until;
      ray.origin.copy(this.focus);
      if (!frame)
        for (const offset of [0, -0.77, 0.77, PI, -1.48, 1.48]) {
          const az = heading + offset;
          ray.direction.set(sin(az), photo ? 0.18 : low ? 0.32 : 0.091, -cos(az)).normalize();
          const hit = c.raycast(ray, reach + 0.22);
          const dist = hit ? hit.distance - 0.22 : reach;
          if (dist > best + 0.08) {
            ray.at(dist, this.camera);
            best = dist;
          }
          if (best >= reach - 0.03) break;
        }
      this.on = best > 1.01;
      this.at = e.at;
      document.body.classList.toggle('gesto', this.on);
      document.body.classList.toggle('selfie', !!this.on && photo);
    }
    if (!this.on) return;
    cam.position.copy(this.camera);
    cam.lookAt(this.focus);
    cam.updateMatrixWorld();
    c.operatore.body.mesh.visible = false;
    const flash =
      !c.opt.riduci && c.opt.lampi > 0.5 && e.code === 22 && now - e.at >= 2240 && now - e.at < 2400;
    document.body.classList.toggle('flashFoto', flash);
    if (e.code === 22 && now - e.at >= 2240 && this.shutter !== e.at) {
      this.shutter = e.at;
      this.pending = e;
      c.foley.play('switch', null, 0.93, 1.6);
    }
  }
}
