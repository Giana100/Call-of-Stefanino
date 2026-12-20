const { sin, cos, max, min, exp } = Math;
const soglia = Math.sqrt(-Math.log(0.09));
// Distanza nominale alla quale resta il 9% del contrasto. La foschia
// supplementare dipende da quota, avvallamenti e avvezione del vento.
export function portata(w, t = 0) {
  if (w < 3) return 120;
  if (w < 5) return 90;
  if (w < 8) return 70;
  if (w < 11) return 50;
  if (w < 16) return 35;
  if (w < 21) return 25;
  return 28 + 7.6 * sin(t * 0.129 + w * 1.68) + 5.3 * cos(t * 0.331 - w * 0.93);
}

export function visibilita(p, q = {}) {
  const { buio, time } = p;
  const piena = q.orePiccole;
  const base = piena ? min(30, portata(buio, time)) : portata(buio, time);
  const ora = time * 0.129;
  const respiro = 0.058 * sin(time * 0.231 + buio * 1.96) + 0.032 * cos(time * 0.383 - 0.61 * buio);
  const picco = buio >= 21 ? 1 - 0.22 * p.evento : 1;
  const segnale = 1 - 0.24 * (q.presagio || 0);
  const distanza = max(14, base * (1 + (piena ? 0.46 : 1) * respiro) * picco * segnale);
  const passaggio = q.mist ? min(12.35 + 1.39 * sin(time * 0.19), distanza) : distanza;
  p.visibilita = base;
  p.mira = 0;
  p.haze = soglia / passaggio;
  p.raggio = passaggio;
  p.inquietudine = min(1, 0.32 + 0.055 * buio + (piena ? 0.63 : 0) + 0.21 * p.horror);
  p.ventoX = 0.45 * time + (1.04 + 2.68 * p.wind) * sin(ora);
  p.ventoZ = -0.178 * time + (0.58 + p.wind) * sin(0.046 * time);
}

export function foschiaLocale(p, engine, options) {
  const cam = engine.cam,
    alt = engine.alt;
  const pos = cam?.position;
  if (!pos || !alt) return;
  const { x, z, y } = pos,
    terra = alt(x, z);
  const h = max(0, y - terra - 1.6);
  const diradamento =
    0.092 * sin((x - p.ventoX) * 0.068 + (z - p.ventoZ) * 0.036) * cos((z - p.ventoZ) * 0.041);
  const quota = 1 + 0.23 * (1 - exp(-h * 0.241));
  const fattore = 1 + diradamento + 0.081 * Math.tanh((terra + 5) * 0.045);
  // Il cannocchiale aiuta a separare i profili nella foschia. Le parti
  // nascoste dagli edifici o dai banchi locali rimangono tali.
  p.mira = options.mira || 0;
  p.raggio *= quota * fattore * (1 + 0.245 * p.mira);
  if (options.sotto) p.raggio = min(p.raggio, 21.5);
  p.haze = soglia / p.raggio;
  p.riparo = !!options.riparo;
  p.sotto = !!options.sotto;
}
