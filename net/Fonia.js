import { valido } from '../src/online/Segnale.js';
// SFU su WSS. Nessuna decodifica, registrazione o coda di ritrasmissione.
// La selezione è per ricevente ed è limitata alla stanza del peer autenticato.
export function inoltraVoce(p, data) {
  if (!p.mic || !p.peer || p.peer.player !== p || !valido(data)) return 0;
  let count = 0;
  data.writeUInt32LE(p.id, 2);
  for (const q of p.room.players.values()) {
    if (
      !q.peer ||
      q === p ||
      !q.listen ||
      q.muted?.has(p.id) ||
      q.peer.queued > 24576 ||
      (data[1] && !q.opus)
    )
      continue;
    q.peer.send(data);
    count++;
  }
  return count;
}
