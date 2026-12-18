import { CanvasTexture, SRGBColorSpace, PlaneGeometry, MeshBasicMaterial, Mesh } from 'three';
const { sin, cos, PI, round, min, max } = Math;
const mestieri = {
  'LA MACINA': [0, 'Georgia,serif', 'bold ', 0.633],
  'IL CAMBIO': [1, 'barlow-condensed,sans-serif', 'italic 800 ', 0.808],
  'IL ROCCHETTO': [2, 'Georgia,serif', 'italic bold ', 0.656],
  'CARTE DI LUCO': [3, 'Georgia,serif', '500 ', 0.617],
  'IL TORNIO': [4, 'Georgia,serif', 'bold ', 0.634],
};

// Marchi disegnati, graffi nella vernice e piccoli rivetti. La più grande
// delle targhe occupa 512 px in orizzontale. Nessuna grafica da foto.
function fregio(a, id, x, y, s) {
  a.save();
  a.translate(x, y);
  a.scale(s, s);
  a.lineWidth = 0.068;
  function arco(u, v, r, p = 0, t = PI * 2) {
    a.beginPath();
    a.arc(u, v, r, p, t);
    a.stroke();
  }
  function linea(...p) {
    a.beginPath();
    a.moveTo(...p[0]);
    p.slice(1).forEach((q) => a.lineTo(...q));
    a.stroke();
  }
  if (id === 0) {
    linea([-0.81, -0.59], [0.57, 0.51]);
    for (let j = 0; j < 3; j++) {
      const u = -0.43 + j * 0.34,
        v = -0.37 + j * 0.281;
      a.beginPath();
      a.ellipse(u + 0.19, v - 0.068, 0.256, 0.083, -0.44, 0, PI * 2);
      a.fill();
      a.beginPath();
      a.ellipse(u - 0.127, v + 0.23, 0.158, 0.104, 1.28, 0, PI * 2);
      a.fill();
    }
  } else if (id === 1) {
    arco(0, 0, 0.755);
    arco(0, 0, 0.603);
    for (let j = 0; j < 6; j++) linea([0, 0], [0.603 * cos((j * PI) / 3), 0.603 * sin((j * PI) / 3)]);
  } else if (id === 2) {
    for (const t of [-1, 1]) {
      arco(-0.418, 0.314 * t, 0.241);
      linea([-0.213, 0.197 * t], [0.914, -0.493 * t], [0.46, -0.344 * t]);
    }
  } else if (id === 3) {
    for (const t of [-1, 1])
      linea(
        [0, -0.44],
        [0.37 * t, -0.598],
        [0.78 * t, -0.497],
        [0.78 * t, 0.51],
        [0.37 * t, 0.453],
        [0, 0.601],
        [0, -0.44],
      );
  } else {
    a.beginPath();
    a.moveTo(-0.34, -0.691);
    a.lineTo(0.34, -0.691);
    a.bezierCurveTo(-0.31, -0.153, 1.21, -0.24, 0.398, 0.674);
    a.lineTo(-0.398, 0.674);
    a.bezierCurveTo(-1.21, -0.24, 0.31, -0.153, -0.34, -0.691);
    a.stroke();
    linea([-0.559, 0.15], [0.559, 0.15]);
    linea([-0.5, 0.296], [0.5, 0.296]);
  }
  a.restore();
}
export function smalto(text, fg, bg, width, height, small = '', interno = false) {
  if (typeof document === 'undefined')
    return new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ color: bg }));
  const canvas = document.createElement('canvas'),
    w = (canvas.width = width < 0.97 ? 192 : width < 1.87 ? 320 : 512),
    h = (canvas.height = max(38, round((w * height) / width)));
  const a = canvas.getContext('2d');
  let n = w * 1253 + h;
  const rnd = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  const stile = mestieri[text],
    via = text.startsWith('VIA ');
  a.fillStyle = bg;
  a.fillRect(0, 0, w, h);
  const gradient = a.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, '#241a103f');
  gradient.addColorStop(0.419, '#ffffe318');
  gradient.addColorStop(0.79, '#ffffdd09');
  gradient.addColorStop(1, '#28191247');
  a.fillStyle = gradient;
  a.fillRect(0, 0, w, h);
  a.fillStyle = a.strokeStyle = fg;
  const b = max(3, min(h * 0.053, 9));
  a.lineWidth = via ? 2 : 1.62;
  a.strokeRect(b, b, w - b * 2, h - b * 2);
  if (stile?.[0] === 3 || stile?.[0] === 4) {
    a.lineWidth = 1;
    a.strokeRect(b + 3, b + 3, w - b * 2 - 6, h - b * 2 - 6);
  }
  a.textAlign = 'center';
  a.textBaseline = 'middle';
  const [id, font, weight, k] = stile || [null, 'barlow-condensed,sans-serif', '700 ', 0.795];
  const fontSize = round(h * k * (small ? 0.753 : 1));
  a.font = via ? 'bold ' + round(h * 0.631) + 'px Georgia,serif' : weight + fontSize + 'px ' + font;
  if ('letterSpacing' in a) a.letterSpacing = via ? '1.5px' : id === 1 ? '3px' : stile ? '1.35px' : '0px';
  const iw = stile ? min(w * 0.13, h * 0.935) : w * 0.058;
  const tw = w - iw * 2 - 0.066 * w;
  a.fillText(text, w * 0.5, h * (small ? 0.378 : id === 1 ? 0.498 : 0.523), tw);
  if (stile && !small)
    for (const t of [iw * 0.61, w - iw * 0.61]) fregio(a, id, t, h * 0.498, min(iw * 0.359, 0.391 * h));
  if (small) {
    a.font = '600 ' + round(h * 0.19) + 'px barlow-condensed,sans-serif';
    a.fillText(small, w * 0.5, h * 0.768, w * 0.827);
  }
  for (let i = 0; i < w * h * 0.072; i++) {
    a.fillStyle = i % 3 ? '#16140726' : '#f1dab83a';
    a.fillRect(rnd() * w, rnd() * h, rnd() * 2 + 0.45, rnd() * 1.72 + 0.41);
  }
  for (const x of [b * 1.5, w - b * 1.5])
    for (const y of [b * 1.5, h - b * 1.5]) {
      a.fillStyle = '#4e4436';
      a.beginPath();
      a.arc(x, y, 1.983, 0, PI * 2);
      a.fill();
      a.fillStyle = '#d3bda0';
      a.fillRect(x - 1.5, y - 1.376, 2.121, 1.188);
    }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const m = new MeshBasicMaterial({ map, toneMapped: false });
  if (interno) m.color.setRGB(0.763, 0.704, 0.641);
  return new Mesh(new PlaneGeometry(width, height), m);
}
