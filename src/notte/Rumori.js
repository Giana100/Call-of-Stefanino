import { dist } from './Visioni.js';
const { sin, cos, exp, min, max, PI } = Math;
const TAU = 2 * PI;

// Coppia di campanelli meccanici con martelletto alternato.
function squillo(ctx) {
  const sr = 24000,
    clip = ctx.createBuffer(1, sr * 1.64, sr),
    d = clip.getChannelData(0);
  for (let j = 0; j < 27; j++) {
    if (j > 9 && j < 15) continue;
    const f = j % 2 ? 1177 : 987,
      b = 123 + j * 1143;
    for (let i = b; i < d.length; i++) {
      const t = (i - b) / sr;
      d[i] +=
        0.139 *
        min(1, t * 3300) *
        (sin(TAU * f * t) * exp(-18 * t) +
          0.82 * sin(TAU * f * 1.473 * t) * exp(-23 * t) +
          0.54 * sin(TAU * f * 2.667 * t) * exp(-36 * t) +
          0.36 * sin(TAU * f * 4.31 * t) * exp(-43 * t));
    }
  }
  return clip;
}
function dietro(s, x, z) {
  return {
    x: s.x - z * sin(s.yaw) + x * cos(s.yaw),
    z: s.z + z * cos(s.yaw) + x * sin(s.yaw),
    y: s.feet + 0.061,
  };
}

export function rumore(c, s, rnd, k, o) {
  const a = c.audio,
    t = c.terrore;
  const play = (nome, p, rate = 1, intensity = 0.86, reference = 8, delay = 0, priority = 4) =>
    a.presa(nome, { position: p, intensity, reference, rate, priority, delay });
  const voce = (id, position) => {
    const buffer = a.battute.prendi(id);
    if (buffer)
      c.sound.sound('voce', {
        position,
        buffer,
        priority: 6,
        delay: 0.08,
        rate: 1,
        reference: 9,
        intensity: 0.84,
      });
    return buffer?.duration || 3.74;
  };
  switch (k) {
    case 'corsa': {
      const lato = rnd() < 0.5 ? -1 : 1;
      // L'origine rimane nella strada anche quando il giocatore si gira.
      const partenza = { x: s.x, z: s.z, feet: s.feet, yaw: s.yaw };
      const passi = [];
      for (let i = 0; i < 9; i++) {
        const f = i / 8;
        const p = dietro(partenza, lato * (4.77 - 8.8 * f), 7.24 - 4.64 * sin(PI * f));
        if (!s.layer) p.y = c.level.alt(p.x, p.z) + 0.057;
        if (!s.layer && !c.fisica.libero(s, p.x, p.z, p.y, 1.63, 0.16)) continue;
        passi.push(p);
      }
      if (passi.length < 4) {
        passi.length = 0;
        for (let i = 0; i < 6; i++)
          passi.push(dietro(partenza, lato * (0.97 - 0.365 * i), 4.81 - i * 0.51));
      }
      let j = 0,
        prossimo = 0;
      return {
        tempo: 2.55,
        origine: passi[0],
        mostra(eta) {
          if (eta < prossimo || j >= passi.length) return;
          const position = passi[j++];
          const material =
            s.layer < 0 ? 'water' : s.layer === 1 ? 'tile' : c.level.surface(position.x, position.z);
          a.play('step', {
            position,
            material,
            priority: 6,
            rate: j % 2 ? 0.91 : 1.047,
            reference: 4.96,
            intensity: 0.69 + 0.29 * sin((j * PI) / passi.length),
            velocity: { x: -lato * cos(partenza.yaw) * 5, z: -lato * sin(partenza.yaw) * 5 },
          });
          if (j % 2) play('cloth', position, 0.86, 0.406, 5, 0.025);
          if (j === passi.length - 1) play('gasp', position, 0.78, 0.42, 4);
          prossimo = eta + 0.211 + rnd() * 0.051;
        },
      };
    }
    case 'voce': {
      const p = o || dietro(s, 12 * (rnd() - 0.5), 9.1 + rnd() * 4.9);
      p.y += 1.37;
      const id = ['chiamata', 'chiamata2', 'chiamata3'][Math.floor(rnd() * 3)];
      return { tempo: voce(id, p) + 0.63, origine: p };
    }
    case 'telefono': {
      if (!a.context) return;
      const buffer = (t.squillo ??= squillo(a.context));
      let prossimo = 0;
      return {
        tempo: 5.21,
        origine: o,
        mostra(eta) {
          if (eta < prossimo) return;
          c.sound.sound('voce', {
            buffer,
            position: o,
            rate: 0.96,
            reference: 11,
            priority: 4,
            intensity: 0.74,
          });
          prossimo = eta + 2.54;
        },
      };
    }
    case 'radio': {
      const id = ['radio1', 'radio2', 'radio3'][Math.floor(rnd() * 3)];
      play('switch', o, 1.27, 0.681, 9);
      a.play('radio', { position: o, priority: 4, reference: 8, intensity: 0.314 });
      const durata = voce(id, o);
      return { tempo: durata + 0.58, origine: o };
    }
    case 'bussano': {
      const p = { x: o.x, y: o.y + 1.08, z: o.z };
      let n = 0;
      const ritardo = [0.02, 0.42, 0.635, 2.03, 2.39];
      return {
        tempo: 3.21,
        origine: p,
        mostra(eta) {
          if (o.aperto > 0.057) return false;
          if (eta < ritardo[n] || n >= ritardo.length) return;
          play('knuckle', p, 0.62 + 0.067 * n, 0.94, 6);
          play('tin', p, 0.48 + 0.043 * n, 0.374, 5, 0.024);
          n++;
        },
      };
    }
    case 'risata': {
      const p = { x: o.x - o.n * 0.63, y: o.y + 1.28, z: o.z - o.m * 0.63 };
      a.play('laugh', { position: p, intensity: 0.65, reference: 6, rate: 0.997, priority: 5 });
      play('latch', p, 0.79, 0.62, 4.78, 1.13);
      return { tempo: 2, origine: p };
    }
    case 'campane': {
      const p = { x: 132, y: 27, z: -89 },
        spazio = max(39, dist(s, p) * 0.47);
      let j = 0;
      const fine = 2 + Math.floor(3 * rnd());
      return {
        tempo: fine * 1.46,
        origine: p,
        mostra(eta) {
          if (j >= fine || eta < j * 1.38) return;
          a.play('bell', {
            position: p,
            rate: [0.568, 0.507, 0.68, 0.552][j],
            priority: 3,
            reference: spazio,
            intensity: 0.88,
          });
          play('bell', p, 0.707, 0.432, spazio, 0.09);
          j++;
        },
      };
    }
    case 'silenzio':
      return { tempo: 3.24 + rnd() * 3.43 };
  }
}
