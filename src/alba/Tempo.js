// Secondi di simulazione. Il rallentamento del mondo agisce sui nemici,
// senza posticipare le tappe condivise. I capitoli sono etichette narrative.
export const ALBA = 900;
export const TRAMONTO = [
  [0, 'Tramonto', 'Il Valeri è ancora aperto. Guarda cosa luccica per strada.'],
  [120, 'Qualcosa non torna', 'Qualcuno corre anche senza avere il fiato.'],
  [240, 'Cala la notte', 'Un passo diverso si mescola agli altri.'],
  [360, 'Blackout', 'Cerca il quadro elettrico e tieni pronta la torcia.'],
  [480, 'Luco è caduta', 'La provinciale è piena. Ci vediamo sui tetti.'],
  [600, 'Il contagio', 'Stanno cambiando. E il bar ha finito il ghiaccio.'],
  [720, 'L’ultima notte', 'Le serrande cedono. Mancano tre minuti.'],
  [900, 'La resa dei conti', 'Abbatti il capo per aprire la via di fuga.'],
  [900, 'Apocalisse', 'La corriera aspetta. Puoi ancora cambiare strada.'],
].map(([at, name, line], id) => ({ id, at, name, line }));
export const ESITI = ['Resisti', 'Estrazione', 'Infinita', 'Inferno'];
export const CORRIERA = Object.freeze({ x: 48.61, z: -103.82, layer: 0 });
export function orologio(t) {
  const secondi = Math.max(0, Math.floor(t + 1e-6));
  return String(Math.floor(secondi / 60)).padStart(2, '0') + ':' + String(secondi % 60).padStart(2, '0');
}
export function capitolo(t, superato = false) {
  return superato ? 8 : t + 1e-6 >= ALBA ? 7 : Math.min(6, Math.floor((t + 1e-6) / 120));
}
// Pressione continua di riferimento per la salute, l'andatura e le mutazioni.
// A parità di tempo gli stessi moltiplicatori valgono su PC e su telefono.
export function pericolo(t) {
  const u = Math.max(0, t) / ALBA;
  return 1 + 8 * u + 16 * Math.min(1, u) * u;
}
// L'illuminazione cambia in modo continuo. Non dipende dalla rapidità
// con cui la squadra abbatte i boss. I detriti usano livelli discreti.
export function tenebra(t) {
  const u = Math.max(0, Math.min(1, t / 396));
  return 0.37 + 0.63 * u * u * (3 - 2 * u);
}
export function usura(t) {
  return Math.min(38, 1 + t / 36);
}
export function statoIniziale(seconds = 0) {
  return {
    seconds,
    danger: pericolo(seconds),
    chapter: capitolo(seconds),
    active: 0,
    phase: 'idle',
    boss: null,
    timer: 0,
    finale: false,
    scelta: 0,
    estratto: false,
    secondaAlba: 0,
  };
}
export function sfida(index) {
  return index === 0 ? 240 : index === 1 ? 600 : ALBA + (index - 2) * 120;
}
export function percorso(s, scelta) {
  if (!s.finale || s.estratto || ![1, 2, 3].includes(scelta)) return false;
  if (scelta === 3 && !s.secondaAlba) s.secondaAlba = s.seconds;
  s.scelta = scelta;
  return true;
}
