import { CanvasTexture, SRGBColorSpace } from 'three';

// Una sola mappa di ombre ambientali, in coordinate di facciata, prodotta
// all'avvio. I segni sono originali, deterministici e indipendenti dal sole.
export function velature() {
  if (typeof document === 'undefined') return null;
  const t = document.createElement('canvas');
  t.width = t.height = 1536;
  const a = t.getContext('2d');
  a.fillStyle = '#ffffff';
  a.fillRect(0, 0, t.width, t.height);
  const tex = new CanvasTexture(t);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  let pag = 0;
  function dipingi(f, segni) {
    if (!segni.length) return null;
    const n = pag++;
    if (n >= 64) throw Error('Atlante velature pieno');
    const sx = (n % 8) * 192,
      sy = Math.floor(n / 8) * 192;
    const L = Math.max(1, f.l),
      H = Math.max(3, Math.max(...segni.map((o) => o[1] + o[3] / 2))) + 1;
    const u = (x) => sx + 6 + (x * 180) / L,
      v = (y) => sy + 6 + ((H - y) * 180) / (H + 2);
    let seed = f.id * 919 + f.lato * 13;
    function rand() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    a.save();
    a.beginPath();
    a.rect(sx, sy, 192, 192);
    a.clip();
    // Aloni a due raggi e colature tra i davanzali e il basamento.
    for (const [x, y, w, h, d, tipo] of segni) {
      const x0 = u(x - w * 0.5),
        y0 = v(y + h * 0.5),
        W = u(w) - u(0),
        Q = v(0) - v(h);
      for (const k of [0.44, 1.61]) {
        const off = (Math.min(0.079, d * 0.18) * k * 180) / (H + 2);
        a.save();
        a.shadowBlur = Math.max(1.5, d * 25 * k);
        a.shadowColor = k > 1 ? '#38291853' : '#31281f80';
        a.shadowOffsetY = off;
        a.fillStyle = '#595348';
        a.fillRect(x0 + 0.8, y0 + 0.8, Math.max(W - 1.6, 1), Math.max(Q - 1.6, 1));
        a.restore();
      }
      if (tipo === 'gronda' || tipo === 'finestra') {
        const g = a.createLinearGradient(0, y0 + Q, 0, y0 + Q + 30);
        g.addColorStop(0, '#443c2949');
        g.addColorStop(0.4, '#72533319');
        g.addColorStop(1, '#774d2700');
        a.fillStyle = g;
        for (let e = 0; e < (tipo === 'gronda' ? 19 : 6); e++) {
          const k = x0 + 0.6 + (W - 1.2) * (e === 0 ? 0.02 : e === 1 ? 0.976 : rand());
          a.fillRect(k, y0 + Q, 0.37 + rand() * 1.9, 4 + rand() * 26);
        }
      }
    }
    const sol = v(0);
    for (let i = 0; i < 39; i++) {
      const x = sx + rand() * 192,
        y = sol + (rand() - 0.5) * 16,
        r = 1 + rand() * 17;
      const g = a.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, '#58472d42');
      g.addColorStop(1, '#61523900');
      a.fillStyle = g;
      a.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let j = 0; j < 4; j++) {
      let x = u(rand() * L),
        y = v(1 + rand() * (H - 2));
      a.strokeStyle = '#513e3147';
      a.lineWidth = 0.54;
      a.beginPath();
      a.moveTo(x, y);
      for (let i = 0; i < 18; i++) {
        a.lineTo((x += rand() * 2.94 - 1.65), (y += rand() * 2.4 - 0.36));
        if (i === 6) {
          a.lineTo(x + 1.97, y + 0.61);
          a.lineTo(x + 2.6, y + 3.25);
          a.moveTo(x, y);
        }
      }
      a.stroke();
    }
    for (let j = 0; j < 2600; j++) {
      a.fillStyle = j % 4 === 0 ? '#695b452a' : '#7661471c';
      a.fillRect(sx + rand() * 192, sy + rand() * 192, 1.37, 0.791 + rand() * 0.367);
    }
    a.restore();
    return (vtx, i) => [
      Math.min(sx + 188, Math.max(sx + 3, u(vtx[i]))) / 1536,
      1 - Math.min(sy + 188, Math.max(sy + 3, v(vtx[i + 1]))) / 1536,
    ];
  }
  return { tex, dipingi };
}
