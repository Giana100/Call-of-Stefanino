import { UAV } from './bilanciamento.js';
import { drone } from './Motocarro.js';
import { distance2 } from './Scena.js';
const { PI, sin, cos, ceil, min, max, abs, sqrt, atan2, exp } = Math;
const tau = PI * 2;
const lines = [
  'Ape in volo. Speriamo regga.',
  'Contatti multipli in zona. Saranno una quarantina, forse di più, un li ho contati.',
  'Carburante in esaurimento. Si torna dal Valeri.',
];
export class RadarSystem {
  constructor(c, vehicle = c.root ? drone(c.root) : null) {
    this.c = c;
    this.fly = vehicle;
    this.cache = new Map();
    this.reset();
  }
  reset() {
    this.left = 0;
    this.wave = 0;
    this.time = 0;
    this.radio = 0;
    this.next = 0;
    this.audio = 0;
    this.cache.clear();
    if (this.fly) this.fly.body.visible = false;
    if (this.canvas) this.canvas.hidden = true;
  }
  covers(id) {
    const p = UAV.find((a) => a.id === id);
    return !!p && this.left >= p.duration;
  }
  start(service, wave) {
    this.left = service.duration;
    this.time = 0;
    this.next = 0;
    this.audio = 0;
    this.radio = 0;
    this.wave = this.left === Infinity ? wave + (this.c.game.state.phase === 'rest' ? 1 : 0) : 0;
    this.cache.clear();
  }
  endWave(wave) {
    if (this.wave && this.wave <= wave) this.land();
  }
  land() {
    this.wave = 0;
    this.left = 0;
    if (this.fly) this.fly.body.visible = false;
    this.c.emit('radio', { line: lines[2] });
  }
  flight(dt, s) {
    const t = this.time,
      a = t * 0.531 + sRad(this.c.seed);
    const u = this.fly,
      center = u.body.position;
    const anchor = this.c.coop?.last?.market?.radar;
    if (anchor) s = { ...s, x: anchor[3], z: anchor[4] };
    const y = this.c.level.alt(s.x, s.z) + 18.5 + sin(t * 0.863) * 1.53;
    if (t <= dt + 0.0001) center.set(s.x + sin(a) * 13, y, s.z + cos(a) * 13);
    const smooth = 1 - exp(-dt * 2.23);
    center.x += (s.x + sin(a) * 14 - center.x) * smooth;
    center.z += (s.z + cos(a) * 14 - center.z) * smooth;
    center.y += (y - center.y) * smooth;
    u.body.rotation.set(0.061 + 0.08 * sin(t * 3.51), a + 1.326, -0.18 + 0.08 * sin(t * 2.35), 'YXZ');
    u.body.visible = s.layer >= 0 && !s.indoor;
    u.lamps.visible = t % 0.58 < 0.34;
    u.rotors[0].rotation.y = t * 46;
    u.rotors[1].rotation.y = -t * 45;
    if (u.body.visible && (this.audio -= dt) <= 0) {
      const f = 0.969 + 0.13 * sin(t * 4.76) + 0.051 * cos(t * 8);
      this.audio = 0.446 / f;
      this.c.foley.play('motorino', center, 0.53, f, 18);
      this.c.foley.play('tractor', center, 0.33, f * 1.14, 16);
    }
  }
  tick(dt, s) {
    const c = this.c,
      timers = c.run.timers;
    if (this.left > 0) {
      this.time += dt;
      this.left -= dt;
      if (this.left <= 0) this.land();
      else {
        if (!this.radio) {
          c.emit('radio', { line: lines[0] });
          this.radio++;
        } else if (this.radio === 1 && this.time > 6 && c.game.zombies.actors.length > 3) {
          c.emit('radio', { line: lines[1] });
          this.radio++;
        }
        if (this.fly) this.flight(dt, s);
      }
    }
    const remaining = max(this.left, timers.wide || 0, timers.reveal || 0, timers.priority || 0);
    if (remaining <= 0) {
      if (this.canvas) this.canvas.hidden = true;
      return;
    }
    if ((this.next -= dt) > 0 || !this.fly) return;
    this.next = c.low ? 1 / 14 : 1 / 24;
    this.canvas ??= document.getElementById('scopeMap');
    this.canvas.hidden = false;
    this.draw(s, timers, this.left || remaining);
  }
  draw(s, b, left) {
    const ctx = this.canvas.getContext('2d');
    const radius = b.wide ? 100 : 70,
      R = 171,
      ratio = R / radius;
    const c = this.c,
      t = c.run.time,
      angle = s.yaw,
      co = cos(angle),
      si = sin(angle),
      pulse = (t * 0.53) % 1;
    const sweep = pulse * tau - PI / 2;
    const map = document.getElementById('mapImg');
    const dot = (x, y, r, color, fill = true) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, tau);
      if (fill) {
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    };
    const shape = (points, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
      ctx.closePath();
      ctx.fill();
    };
    ctx.clearRect(0, 0, 366, 414);
    ctx.save();
    ctx.translate(183, 180);
    ctx.lineWidth = 2;
    dot(0, 0, R + 4, '#102023e6');
    dot(0, 0, R + 3, '#f8f4dcaa', false);
    ctx.save();
    dot(0, 0, R, '#0b191c');
    ctx.clip();
    if (map?.naturalWidth && s.layer >= 0) {
      ctx.save();
      ctx.globalAlpha = 0.38;
      ctx.rotate(-angle);
      ctx.drawImage(map, (-1000 - s.x) * ratio, (-850 - s.z) * ratio, 2000 * ratio, 1800 * ratio);
      ctx.restore();
    }
    if (s.layer < 0) c.atlas?.underground(ctx, ratio, s, angle);
    for (let i = 1; i < 4; i++) dot(0, 0, (i * R) / 4, '#e0f9cc37', false);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -R);
      ctx.strokeStyle = '#faf8e030';
      ctx.stroke();
      ctx.rotate(PI / 2);
    }
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R, sweep - 0.844, sweep);
    ctx.closePath();
    ctx.fillStyle = '#6deca634';
    ctx.fill();
    ctx.strokeStyle = '#98fbbe93';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(R * cos(sweep), R * sin(sweep));
    ctx.stroke();
    const put = (a, kind, col, id) => {
      const x = (a.x - s.x) * ratio,
        z = (a.z - s.z) * ratio;
      const d = sqrt(x * x + z * z);
      if (d > R && kind !== 4) return;
      const f = d > R - 23 && kind === 4 ? (R - 23) / d : 1;
      let u = (x * co + z * si) * f,
        v = (z * co - x * si) * f;
      const h = (a.y ?? c.level.alt(a.x, a.z)) - s.feet;
      if (kind === 4) {
        dot(u, v, 13, '#101c20');
        dot(u, v, 12, col, false);
        ctx.fillStyle = col;
        ctx.font = 'bold 17px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(id, u, v + 6);
        return;
      }
      if (kind !== 0 && !b.wide && !b.priority && kind !== 3) {
        const blip = this.cache.get(id);
        if (blip && t - blip.t < 0.77 && (atan2(v, u) - sweep + tau * 2) % tau > 0.44) {
          const oldX = (blip.x - s.x) * ratio,
            oldZ = (blip.z - s.z) * ratio;
          u = oldX * co + oldZ * si;
          v = oldZ * co - oldX * si;
        } else this.cache.set(id, { x: a.x, z: a.z, t });
      }
      dot(u, v, kind === 3 ? 14 : 8, '#11191bcc');
      if (kind === 1) dot(u, v, 5.6, col);
      else if (kind === 0) {
        ctx.fillStyle = col;
        ctx.fillRect(u - 4, v - 4, 8, 8);
      } else {
        const r = kind === 3 ? 12 : 8;
        shape([u, v - r, u + r, v, u, v + r, u - r, v], col);
        if (kind === 3) dot(u, v, 5, '#541d2d');
      }
      if (abs(h) > 2.1) {
        const j = h > 0 ? -1 : 1,
          o = kind === 3 ? 15 : 10;
        shape([u - 5, v + o * j, u, v + (o + 7) * j, u + 5, v + o * j], '#ffffff');
      }
    };
    for (const a of c.stores.stores) put(a, 4, a.spec.color, a.spec.id[0].toUpperCase());
    if (b.reveal) for (const a of c.provviste?.vicini(s, radius, []) ?? []) put(a, 0, '#f4c566');
    if (b.reveal)
      for (const a of c.loot.all) if (!a.taken && distance2(s, a) < radius * radius) put(a, 0, '#74e4ce');
    if (this.cache.size > 192) this.cache.clear();
    for (const a of c.game.zombies.actors) {
      if (a.dead) continue;
      if (a.boss) {
        put(a, 3, '#ff475e', a.id);
        continue;
      }
      if (a.type && (this.left || b.priority || b.wide))
        put(a, 2, b.priority ? '#ffe155' : '#ffa24d', a.id);
      if (!a.type && (this.left || b.wide)) put(a, 1, '#ff716b', a.id);
    }
    ctx.restore();
    ctx.font = 'bold 21px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff9de';
    ctx.fillText('N', -sin(angle) * 155, -cos(angle) * 155 + 6);
    shape([0, -20, 14, 15, 0, 9, -14, 15], '#082322');
    shape([0, -16, 11, 12, 0, 6, -11, 12], '#dffffd');
    ctx.fillStyle = '#101a1ee5';
    ctx.fillRect(-143, 184, 286, 41);
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = '#eaf9db';
    ctx.fillText(
      (this.left ? 'APE' : 'RADAR') +
        '  ' +
        radius +
        ' m   ' +
        (this.wave ? 'ON. ' + this.wave : ceil(left) + ' s'),
      0,
      213,
    );
    ctx.restore();
  }
}
function sRad(seed) {
  return (seed % 62832) / 10000;
}
