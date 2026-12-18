import percorsi from '../../assets/percorsi.json' with { type: 'json' };
// Traslazioni nel riferimento del modello, prima dell'IK. Coordinate in
// quarti di mm e tempi normalizzati al singolo gesto, non ai frame a video.
function interpola(p, t, c) {
  if (!c) return;
  let i = 0;
  while (i + 8 < c.length && t > c[i + 4]) i += 4;
  const u = Math.max(0, Math.min(1, (t - c[i]) / (c[i + 4] - c[i])));
  for (let j = 0; j < 3; j++) p[j] += (c[i + j + 1] + u * (c[i + j + 5] - c[i + j + 1])) * 0.25;
}
export function distanzaPolsi(s, tool, reload, left, right) {
  const r = percorsi[tool.key];
  if (!r) return;
  let g,
    t = 0;
  if (s.inspect > 0) {
    g = s.rare ? r.raro : r.esamina;
    t = 1 - s.inspect;
  } else if (reload > 0) {
    g = r.ricarica;
    t = reload;
  } else if (s.swap > 0) {
    g = r.cambio;
    t = Math.asin(Math.min(1, s.swap)) / Math.PI;
  } else if (s.gesture?.weapon === s.weapon) {
    g = r[s.gesture.kind];
    t = s.gesture.t / s.gesture.duration;
  } else if (s.rapida?.kind === 'grenade' && s.rapida.id === tool.id) {
    g = r.uso;
    t = ((s.rapida.t - 0.208) / 0.64) * (tool.key === 'prosciutto' ? 1 : 0.68);
  } else if (s.motionWeapon === s.weapon) {
    g = r.uso;
    t = s.motionAge / (tool.key === 'prosciutto' ? 1.58 : 0.91);
  }
  if (!g || !(t >= 0 && t <= 1.000001)) return;
  interpola(right, t * 10000, g[0]);
  interpola(left, t * 10000, g[1]);
}
