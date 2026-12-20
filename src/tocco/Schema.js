// Rettangoli in pixel CSS, all'interno dell'area sicura. Una disposizione
// per numero di dita e orientamento. Si specchia la posizione, non il testo.
const { min, max } = Math;
export const nomi = {
  stick: 'Movimento',
  map: 'Mappa',
  menu: 'Azioni',
  pause: 'Pausa',
  crouch: 'Abbassati',
  dash: 'Scatto',
  jump: 'Salta',
  fire: 'Attacca',
  aim: 'Mira',
  reload: 'Ricarica',
  grenade: 'Lancia',
  melee: 'Mischia',
  interact: 'Interagisci',
  one: 'Arma 1',
  two: 'Arma 2',
  g0: 'Granata 1',
  g1: 'Granata 2',
  cards: 'Scegli il potere',
  alt: 'Azione alternativa',
  pin: 'Segnala',
  sprint: 'Blocca corsa',
};
const limita = (n, a, b) => max(a, min(b, n));
export const pagina = (p, w, h) => p.layout + '-' + (w > h ? 'orizzontale' : 'verticale');
export function disposizione(p, w, h) {
  const vert = h >= w;
  const u = vert ? limita(min(w / 394, h / 697), 0.76, 1.62) : limita(min(w / 735, h / 361), 0.71, 1.53);
  const custom = p.disposizioni[pagina(p, w, h)] || {};
  const W = w / u,
    H = h / u,
    X = W * 0.5;
  const R = W - min(89, W * 0.108),
    alto = H - 109;
  const dita = p.layout;
  const t = vert
    ? {
        stick: [83, H - 178, 119],
        crouch: [49, H - 81, 49],
        melee: [112, H - 78, 45],
        fire: dita > 2 ? [51, 172, 69] : [W - 81, H - 164, 72],
        aim: dita > 3 ? [W - 53, 171, 55] : [W - 43, H - 235, 53],
        dash: [W - 104, H - 85, 46],
        jump: [W - 41, H - 93, 56],
        reload: [W - 145, H - 129, 44],
        grenade: [W - 147, H - 196, 47],
        interact: [W - 99, H - 305, 156, 48],
        alt: [W - 104, H - 361, 136, 41],
        cards: [X, H - 416, 128, 43],
        pin: [W - 29, 101, 42],
        sprint: [80, H - 275, 42],
      }
    : {
        stick: [min(98, W * 0.135), H - 99, 118],
        crouch: [min(190, W * 0.252), H - 40, 49],
        melee: [39, H - 199, 44],
        fire: dita > 2 ? [min(185, W * 0.265), 109, 67] : [R, alto, 72],
        aim: dita > 3 ? [W - 136, 44, 52] : [W - 45, H - 182, 53],
        dash: [W - 155, H - 61, 49],
        jump: [W - 37, H - 44, 56],
        reload: [W - 96, H - 36, 44],
        grenade: [W - 160, H - 136, 47],
        interact: [W - 165, H - 202, 157, 49],
        alt: [W - 174, H - 255, 137, 40],
        cards: [X, H - 103, 139, 42],
        pin: [W - 36, 90, 41],
        sprint: [110, H - 193, 43],
      };
  Object.assign(t, {
    map: [49, 50, 82, 82],
    menu: [W - 81, 29, 43],
    pause: [W - 30, 29, 43],
    one: [X - 89, H - 31, 91, 43],
    two: [X + 6, H - 31, 91, 43],
    g0: [X + 76, H - 31, 40, 43],
    g1: [X + 120, H - 31, 40, 43],
  });
  const rect = {};
  for (const [id, [x, y, b, a = b]] of Object.entries(t)) {
    const z = custom[id] || {},
      k = Number.isFinite(z.scala) ? limita(z.scala, 0.64, 1.8) : 1;
    const larg = min(w, max(30, b * u * k)),
      alt = min(h, max(30, a * u * k));
    const alpha = Number.isFinite(z.alpha)
      ? limita(z.alpha, 0.15, 1)
      : id === 'stick'
        ? 0.64
        : id === 'fire'
          ? 0.9
          : 0.84;
    let cx = Number.isFinite(z.x) ? z.x * w : x * u;
    if (p.mancino) cx = w - cx;
    rect[id] = {
      x: limita(cx, larg / 2, w - larg / 2),
      y: limita(Number.isFinite(z.y) ? z.y * h : y * u, alt / 2, h - alt / 2),
      w: larg,
      h: alt,
      k,
      alpha,
    };
  }
  return { u, rect };
}
export function posizione(btn, t) {
  const s = btn.style;
  s.left = t.x + 'px';
  s.top = t.y + 'px';
  s.width = t.w + 'px';
  s.height = t.h + 'px';
  s.setProperty('--opacita', t.alpha);
  s.fontSize = Math.min(t.h / 4.45, 17) + 'px';
}
