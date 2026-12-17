import { MeshBasicMaterial, Vector3 } from 'three';
import { Batch, matte, group } from '../sistemi/Scena.js';
import { cuscini, creatura, figuranti, osso, oro, rosso, verde, creta, legno } from './Fondale.js';
import { passaggio } from '../dispensa/Sagre.js';
import { Cartelli } from './Cartelli.js';
const { PI, max, min, sin, cos, abs, hypot, atan2 } = Math;
const tau = 2 * PI;
const clamp = (t) => min(1, max(0, t));
const colpo = (t) => sin(PI * clamp(t));
const bias = new Vector3();
const tessuti = [0x966042, 0xab6040, 0x667c6c, 0x6b594f, 0x795456, 0x627b80];
const saturo = (t, x) => (x ? clamp(t / x) : 1);
export class Spettacolo {
  constructor(fx) {
    this.fx = fx;
    this.c = fx.c;
    this.root = group(fx.root, 'La compagnia · scene collettive');
    this.cartelli = new Cartelli(this.c);
    const v = {};
    const nuovo = (k, m, lim = 32, mat = matte) => {
      const batch = (v[k] = new Batch(this.root, m, lim, mat, true));
      batch.mesh.name = 'Luco · ' + k;
      batch.mesh.castShadow = [
        'divano',
        'schienale',
        'nave',
        'tavola',
        'cinghiale',
        'molla',
        'corriera',
        'pinguino',
        'pagnotta',
      ].includes(k);
      return batch;
    };
    const lim = {
      lastra: 512,
      luce: 960,
      filo: 492,
      persona: 120,
      braccio: 240,
      gamba: 240,
      pagnotta: 256,
      tortello: 60,
      nave: 8,
    };
    for (let [k, m] of Object.entries({ ...cuscini(), ...figuranti() })) nuovo(k, m, lim[k]);
    const lum = new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.79,
      depthWrite: false,
    });
    for (let k of [
      'pinguino',
      'zampa_arancio',
      'cinghiale',
      'zoccolo',
      'capra',
      'camaleonte',
      'mucca',
      'cinta',
    ]) {
      const geo = creatura(k, k === 'cinta');
      nuovo(
        k,
        geo,
        k === 'zoccolo'
          ? 264
          : k === 'zampa_arancio'
            ? 74
            : k === 'camaleonte'
              ? 80
              : k === 'mucca'
                ? 8
                : 40,
        k === 'cinta' ? lum : matte,
      );
      if (k === 'zoccolo') nuovo('spettro', geo, 160, lum);
    }
    this.v = v;
    this.tutti = Object.values(v);
  }
  reset() {
    for (let p of this.tutti) p.flush();
    this.cartelli.reset();
  }
  fune(x, y, z, a, b, c, col = oro, r = 1) {
    const dx = a - x,
      dy = b - y,
      dz = c - z,
      h = hypot(dx, dz);
    this.v.filo.at(
      x + dx * 0.5,
      y + dy * 0.5,
      z + dz * 0.5,
      atan2(dx, dz),
      r,
      r,
      hypot(h, dy),
      -atan2(dy, h),
      0,
      col,
    );
  }
  bestia(nome, x, y, z, ang, S, t, vel = 1) {
    const v = this.v,
      piede = nome === 'spettro' ? v.spettro : v.zoccolo;
    const r = sin(t * 15) * vel;
    const base = y + 0.002 * abs(r) * S;
    v[nome === 'spettro' ? 'cinta' : nome].at(x, base, z, ang, S, S, S, 0.054 * r, 0.021 * cos(t * 8));
    const dx = cos(ang),
      dz = sin(ang);
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        const u = dx * i * 0.022 + dz * j * 0.035,
          l = dx * j * 0.035 - dz * i * 0.022;
        piede.at(
          x + u * S,
          base + 0.048 * S,
          z + l * S,
          ang,
          S,
          S,
          S,
          0.61 * r * i * j,
          0,
          nome === 'spettro' ? 0x72ffed : 0xffffff,
        );
      }
  }
  persona(q, c, t, sc = 1, cammina = true) {
    const { x, y, z, yaw } = q,
      v = this.v,
      dx = cos(yaw),
      dz = sin(yaw);
    const fase = cammina ? sin(t * 8.7) : 0;
    const h = y + sc * (0.02 * abs(fase));
    v.persona.at(x, h, z, yaw, sc, sc, sc, 0.054, 0, c);
    for (let i of [-1, 1]) {
      const u = i * sc;
      v.gamba.at(x + 0.119 * dx * u, h + 0.81 * sc, z - 0.119 * dz * u, yaw, sc, sc, sc, i * 0.53 * fase);
      v.braccio.at(
        x + 0.264 * dx * u,
        h + 1.36 * sc,
        z - 0.264 * dz * u,
        yaw,
        sc,
        sc,
        sc,
        cammina ? -0.42 * i * fase : -0.96,
        0.08 * i,
        c,
      );
    }
  }
  scena(q, s, dt) {
    const v = this.v,
      { k, x, y, z, t, yaw: a, info: u } = q;
    const f = saturo(t, q.vita),
      b = colpo(f),
      dx = cos(a),
      dz = sin(a);
    const scrivi = (line, col = 0xffedbf, h = 1, r = 1) => this.cartelli.dici(x, y + h, z, line, col, r);
    const carico = max(0.01, min(1, t * 4.9));
    const sc = q.vita ? max(0.01, min(carico, 5 * (q.vita - t))) : carico;
    switch (k) {
      case 'fumetto':
        scrivi(u[0], u[1], t * 0.18, sc);
        break;
      case 'nave':
        v.nave.at(x, y, z, a, 1, 1, 1, 0.009 * sin(t * 2.4), 0.016 * sin(t * 2));
        if (t < 0.14 || abs(t - 5.8) < 0.105) scrivi('GIANA   /   150', oro, 21);
        if (this.fx.time % 0.04 < dt)
          for (let i of [-1, 1])
            this.fx.piece(
              bias.set(x + 7 * dx * i + dz * 21, y + 0.74, z - 7 * dz * i + dx * 21),
              osso,
              5,
              0.64,
              0.79,
              'dust',
              7,
            );
        break;
      case 'divano':
      case 'riparo': {
        const volo = k === 'divano',
          aperto = volo ? u[1] : 1,
          tilt = volo && u[0] ? PI * 0.5 * (1 - aperto) : 0;
        const w = volo ? 0.36 + 0.64 * aperto : 1;
        const h = volo ? y - 0.43 : y;
        v.divano.at(x, h, z, a, w, 1, 1, 0, tilt);
        const d = 0.33;
        v.schienale.at(
          x - d * dz - 0.43 * dx * sin(tilt),
          h + 0.43 * cos(tilt),
          z - d * dx + 0.43 * dz * sin(tilt),
          a,
          w,
          1,
          1,
          (1 - aperto) * 1.53,
          tilt,
        );
        break;
      }
      case 'camaleonte': {
        const l = q.serial ? 3.6 : 4.2;
        v.camaleonte.at(
          x,
          y - 0.052,
          z,
          a - PI * 0.5,
          l,
          l,
          l,
          q.serial ? 0.26 : 0.91 * sin(t * 14),
          u === 1 ? sin(24 * t) : 0,
        );
        break;
      }
      case 'molla':
        v.molla.at(x, y + 0.006, z, a, sc, sc * (1 + 0.53 * sin(19 * t) * max(0, 1 - t)), sc);
        break;
      case 'cinghiale':
        this.bestia(k, x, y, z, a, 8.4, t, u === 2 ? 0.11 : 1);
        break;
      case 'capra':
        this.bestia(k, x, y, z, a, 7.7, t, 0.41);
        break;
      case 'pinguino': {
        const vai = t > u + 1.73,
          passo = vai ? sin(t * 12) : 0,
          rot = t < u ? (-PI * 2 * t) / u : 0;
        v.pinguino.at(x, y + 0.014 * abs(passo), z, a, 5.3, 5.3, 5.3, rot, 0.123 * passo);
        for (let i of [-1, 1]) {
          const h = i * 0.074,
            w = 0.031 + i * passo * 0.067;
          v.zampa_arancio.at(
            x + h * dx + w * dz,
            y + max(0, i * passo) * 0.064,
            z - h * dz + w * dx,
            a,
            5.3,
            5.3,
            5.3,
            0.31 * i * passo,
          );
        }
        if (!vai && t > u) scrivi('BUT WHY?', 0xa5e6ff, 0.87);
        break;
      }
      case 'cena':
        v.tavola.at(x, y, z, a, sc, sc, sc);
        break;
      case 'sputo':
        v.luce.at(x, y, z, a, 0.35, 0.31, 0.45, t * 16, 0, 0xb1ec60);
        for (let i = 0; i < 5; i++) {
          const u = t * 23 + i * 1.257;
          v.luce.at(
            x + 0.21 * sin(u),
            y + 0.21 * cos(u),
            z + 0.11 * sin(9 * t),
            u,
            0.117,
            0.134,
            0.145,
            0,
            0,
            0x8dbd36,
          );
        }
        break;
      case 'pasta':
        v.tortello.at(x, y + 0.05, z, q.id, 0.35, 0.35, 0.35);
        break;
      case 'tortello':
        v.tortello.at(x, y, z, a + t * 8, 1, 1, 1, t * 12);
        break;
      case 'ragù':
        v.luce.at(x, y + 0.006, z, t * 0.1, 1.04, 0.035, 0.917, 0, 0, 0x9e2d17);
        v.luce.at(x + 0.4, y + 0.006, z + 0.12, t * 0.1, 0.52, 0.031, 0.422, 0, 0, rosso);
        break;
      case 'crema': {
        for (let j = 0; j < 8; j++) {
          const ang = a + j * 2.4,
            p = j < 5 ? 0.24 : 0.132,
            h = y - 0.21 + j * 0.127;
          const X = x + p * sin(ang),
            Z = z + p * cos(ang),
            l = 0.25 + 0.28 * f;
          v.luce.at(
            X,
            h - l * 0.5,
            Z,
            ang,
            0.25 * sc,
            l * sc,
            0.141 * sc,
            0,
            0.11,
            u === 1 ? 0xdc9c55 : 0xfff6eb,
          );
          v.luce.at(
            X + 0.034 * sin(ang),
            h - 0.121,
            Z + 0.072 * cos(ang),
            ang,
            0.066,
            0.044,
            0.071,
            0,
            0,
            u === 2 ? (j % 2 ? 0x5c315d : 0xb53533) : oro,
          );
        }
        break;
      }
      case 'voto':
        scrivi('VOTA   •   ' + max(0, 5 - t).toFixed(1) + ' s', oro, 0.15);
        break;
      case 'finestra':
        v.babbo.at(x, y, z, a, sc, sc, sc);
        break;
      case 'd20':
        scrivi(String(u), u >= 16 ? 0xadff9d : oro, 0.21 + 0.14 * b, sc * 1.23);
        if (t < 0.24) v.luce.at(x, y, z, 32 * t, 0.188, 0.21, 0.2, t * 11, 0, 0x843346);
        break;
      case 'invito':
      case 'rogito':
      case 'strappo':
      case 'riappare':
        for (let j = 0; j < (k === 'strappo' ? 6 : 1); j++) {
          const l = k === 'strappo' ? 0.26 : 1,
            off = j ? sin(j * 13) * f : 0;
          v.lettera.at(
            x + off,
            y + (k === 'invito' ? 1.86 : 0.72) + 0.39 * b - 0.54 * abs(off),
            z + off * 0.27,
            a + f * 6,
            sc * l,
            sc * l,
            sc,
            0,
            j + f * 1.42,
          );
        }
        break;
      case 'abbandono':
        v.mancino.at(x, y - 0.82 * clamp(t * 2), z, a, sc, sc, sc, 1.5 * min(t * 2, 1), 1.01);
        break;
      case 'amico':
      case 'corteo': {
        const amico = k === 'amico',
          S = u[2] || 1;
        if (!q.comparsa)
          this.persona(q, amico ? 0x55e2a7 : tessuti[u[0] % 6] || osso, t, S, !amico || q.moving);
        if (amico) {
          v.mancino.at(x + dz * 0.56 * S, y + 1.18 * S, z + dx * 0.56 * S, a, S);
          scrivi('+  ' + (u[4] || 'Alleato'), 0x8ffac7, 1.96 * S);
        }
        break;
      }
      case 'corriera':
        v.corriera.at(x, y, z, a, sc, sc, sc, 0, 0.021 * sin(11 * t));
        scrivi('GREZZANO', oro, 2.58);
        break;
      case 'gancio':
        if ((q.b?.chi ?? q.membro) === (s.member || 0)) {
          const p = this.c.tip || this.c.engine.cam.position;
          this.fune(x, y, z, p.x, p.y, p.z, 0xf4b84d, 0.8);
        }
        break;
      case 'fune': {
        const [x1, y1, z1] = u;
        const h = (y + y1) * 0.5 + 0.91 + 0.073 * sin(t * 11),
          X = (x + x1) * 0.5,
          Z = (z + z1) * 0.5;
        this.fune(x, y + 1.1, z, X, h, Z, 0xe0af66, 1.42);
        this.fune(x1, y1 + 1.1, z1, X, h, Z, 0xe0af66, 1.42);
        v.lastra.at(X, h - 0.15, Z, a, 0.15, 0.31, 0.05, 0.13, sin(t * 9) * 0.29, rosso);
        break;
      }
      case 'palla':
        v.luce.at(x, y, z, a, 0.35, 0.35, 0.35, 0, t * 9, 0xffb243);
        break;
      case 'retro':
      case 'ieri': {
        const r = k === 'ieri',
          S = u[0] || 1;
        // Il corpo cade, ma la sagoma della posizione storica resta nel mirino.
        if (!q.comparsa) this.persona(q, r ? 0xe4bef6 : 0xb68abb, -t, r ? S * sc : S, false);
        for (let j = 0; j < 9; j++) {
          const theta = (j / 9 - t) * tau;
          v.lastra.at(
            x + cos(theta) * 0.48 * S,
            y + 0.84 * S + 0.74 * sin(theta) * S,
            z,
            a,
            0.124,
            0.019,
            0.028,
            0,
            theta,
            0xd5a3fb,
          );
        }
        break;
      }
      case 'giro':
        for (let i = 0; i < 4; i++) {
          const u = a + PI * 0.5 * i;
          v.luce.at(
            x + 0.57 * cos(u),
            y + 0.82 + 0.25 * sin(5 * t),
            z + 0.57 * sin(u),
            -u,
            0.34,
            0.046,
            0.047,
            0,
            0,
            oro,
          );
        }
        break;
      case 'lampo':
      case 'scossa':
      case 'ritorno':
        if (t < dt * 1.8 || !q.acceso) {
          q.acceso = true;
          for (let j = 0; j < 7; j++)
            this.fx.piece(q, k === 'ritorno' ? 0xb37bda : 0xffed9a, 3.61, 0.046, 0.29, 'glow', 4);
        }
        break;
    }
  }
  mito(m, dt) {
    const { x, y, z } = m.pos,
      t = max(0, m.life - m.left),
      S = clamp(2 * min(t, m.left));
    if (!S) return;
    const { x: dx, z: dz } = m.dir,
      a = atan2(dx, dz),
      v = this.v;
    const batte = (u) => (u < 0 ? 0 : Math.pow(max(0, 1 - (u % 1.31) * 3.4), 2));
    const tocco = batte(t - 0.47);
    if (m.key === 'mucca') {
      const passo = 2.12 * cos(((t - 0.47) * PI) / 1.31),
        h = y + 1.89 * (1 - tocco);
      this.bestia('mucca', x + dx * passo, h, z + dz * passo, a + PI, 62 * S, t, 0.23);
      for (let j = 0; j < 20; j++) {
        const ang = t * 1.3 + (tau * j) / 20;
        v.luce.at(
          x + cos(ang) * 4 * S,
          h + 4.8 * S + sin(ang * 2),
          z + sin(ang) * 4 * S,
          ang,
          0.141,
          0.361,
          0.141,
          0,
          ang,
          0xffd76e,
        );
      }
      if (tocco > 0.55)
        this.fx.piece(
          bias.set(x + sin(47 * t) * 3, y + 0.08, z + cos(47 * t) * 3),
          osso,
          4,
          0.38,
          0.52,
          'dust',
        );
    } else if (m.key === 'cinta') {
      for (let l = -2; l <= 2; l++) {
        const k = passaggio(m, t) - abs(l) * 1.61;
        const X = x + dx * k + dz * l * 2.17,
          Z = z + dz * k - dx * l * 2.17;
        const Y = this.c.level.alt(X, Z);
        this.bestia('spettro', X, Y, Z, a, 13 * S, t + l);
        if ((t * 29 + l * 0.37) % 1 < dt * 29)
          this.fx.piece(bias.set(X, Y + 0.52, Z), 0x68ffd7, 1.21, 0.14, 0.54, 'glow', 0.43);
      }
    } else if (m.key === 'forno') {
      const h = y + 0.82 * S;
      v.lastra.at(x, h, z, a, 3.93 * S, 1.64 * S, 2.83 * S, 0, 0, 0xae4923);
      v.luce.at(x, y + 1.61 * S, z, a, 3.89 * S, 2.36 * S, 2.61 * S, 0, 0, creta);
      for (let i of [-1, 1]) {
        v.luce.at(
          x + dx * 1.42 * S * i,
          y + 0.83 * S,
          z + dz * 1.42 * S * i,
          a,
          2.71 * S,
          1.65 * S,
          0.18,
          0,
          0,
          0x662510,
        );
        v.luce.at(
          x + dx * 1.47 * S * i,
          y + 0.73 * S,
          z + dz * 1.47 * S * i,
          a,
          2.28 * S,
          1.38 * S,
          0.2,
          0,
          0,
          0xff8121,
        );
      }
      if (t % 0.05 < dt) this.fx.piece(bias.set(x, y + 2.46, z), 0xffb557, 3.41, 0.1, 0.59, 'glow', 5);
    } else if (m.key === 'lampredotto') {
      const R = S * min(1, m.left * 0.72);
      v.luce.at(x, y + 1.62, z, a, 2.1 * R, 2.1 * R, 2.1 * R, 0, 0, 0x311032);
      for (let i = 0; i < 47; i++) {
        const phi = t * 3.9 + i * 2.39,
          r = (1.39 + i * 0.119) * R;
        const X = x + cos(phi) * r,
          Y = y + 1.63 + 0.067 * i * sin(phi),
          Z = z + sin(phi) * r;
        v.luce.at(X, Y, Z, -phi, 0.116, 0.098, 0.55, 0.2, t * 4, i % 2 ? 0xcd8a62 : 0xd591ff);
        if (i % 8 === 0) v.tortello.at(X, Y, Z, t, 0.69, 0.69, 0.69, phi, t * 3);
      }
    } else if (m.key === 'sagra') {
      // Festoni sospesi fra i due sostegni del palco.
      for (let j of [-1, 1])
        v.lastra.at(
          x + j * dz * 6 * S,
          y + 3.5 * S,
          z - j * dx * 6 * S,
          a,
          0.128,
          7 * S,
          0.128,
          0,
          0,
          legno,
        );
      for (let i = -9; i <= 9; i++) {
        const h = y + S * (5.22 + i * i * 0.016),
          r = i * 0.632 * S;
        v.lastra.at(
          x + dz * r,
          h,
          z - dx * r,
          a,
          0.61 * S,
          0.69 * S,
          0.051,
          0.31 * sin(i + t * 5),
          0.1 + i * 0.04,
          [osso, verde, rosso][(i + 10) % 3],
        );
      }
    }
  }
  tick(dt, s, battle) {
    const { c, v } = this,
      cam = c.engine.regia || c.engine.cam;
    const piazza = c.game?.piazza;
    this.cartelli.lampo = max(0, this.cartelli.lampo - dt * 5.7);
    this.cartelli.inizia(s, piazza, cam, battle);
    if (piazza)
      for (let q of piazza.azioni) {
        if (q.fine) continue;
        const r = (q.x - cam.position.x) ** 2 + (q.z - cam.position.z) ** 2;
        if (r > 26896 && q.k !== 'nave') continue;
        if (q.k === 'amico') q.moving = q.prevX != null && Math.hypot(q.x - q.prevX, q.z - q.prevZ) > 0.001;
        q.prevX = q.x;
        q.prevZ = q.z;
        this.scena(q, s, dt);
      }
    for (let m of battle.feste || []) this.mito(m, dt);
    for (let a of battle.attese || [])
      if (a.live && a.w?.key === 'sagra') {
        const f = a.left / a.life,
          { x, y, z } = a.pos;
        const r = Math.floor(abs(x * 4 + z)) % 3;
        if (!r) v.tortello.at(x, y + 21 * f, z, f * 12, 1.38, 1.38, 1.38, f * 21);
        else if (r === 1) v.pagnotta.at(x, y + 24 * f, z, f * 7, 0.84, 0.84, 0.84, f * 18);
        else v.luce.at(x, y + 24 * f, z, f * 8, 1.38, 0.27, 1.38, f * 14, 1, rosso);
      }
    for (let a of c.game?.zombies?.actors || []) {
      if (a.dead || !(a.baked || a.frozen || a.honey || a.float)) continue;
      const { x, y, z, scale: S, yaw } = a;
      if (a.baked)
        v.pagnotta.at(x, y, z, yaw, S * 1.21, S * 1.21, S * 1.21, 0, 0.04 * sin(this.fx.time * 7));
      else if (a.frozen || a.honey) {
        const ghiaccio = a.frozen;
        for (let j = 0; j < 6; j++) {
          const ang = j * 2.4,
            c = j & 1;
          v.luce.at(
            x + 0.25 * S * sin(ang),
            y + S * (0.29 + 0.165 * j),
            z + 0.25 * S * cos(ang),
            ang,
            0.184 * S,
            0.75 * S,
            0.27 * S,
            0,
            0.11,
            ghiaccio ? (c ? 0xdbf6ff : 0x75a8de) : c ? oro : 0xe5941e,
          );
        }
      }
    }
    for (let p of this.tutti) p.flush();
    this.cartelli.fine();
  }
}
