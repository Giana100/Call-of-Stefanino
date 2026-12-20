import { capienza, dotazione, famiglia, lanciabile, pacco, limita } from '../dispensa/Scorte.js';
import { RICETTE } from '../dispensa/Ricette.js';
// Il numero 1 appartiene ai salvataggi storici. Non lo riassegniamo.
// FOOD è la lista da enumerare. EQUIPMENT è l'indice per ID persistente.
export const FOOD = RICETTE;
export const EQUIPMENT = [];
for (const w of FOOD) EQUIPMENT[w.id] = w;
Object.freeze(EQUIPMENT);
export const PRODUCTS_BY_ID = Object.fromEntries(FOOD.map((v) => [v.key, v]));
export const MYTHS = FOOD.filter((v) => v.oneUse);
export const GIORNO = [PRODUCTS_BY_ID.rigatoni.id, PRODUCTS_BY_ID.uvetta.id];
export const STARTERS = [PRODUCTS_BY_ID.uvetta.id, PRODUCTS_BY_ID.salame.id];
export function isFood(id) {
  return !!EQUIPMENT[id]?.food;
}
export function foodUnlocked(diary, id) {
  if (!Number.isInteger(id) || !isFood(id)) return false;
  return (
    GIORNO.includes(id) || STARTERS.includes(id) || !!diary?.data.equipment.includes(EQUIPMENT[id]?.key)
  );
}
export function mealCards(diary, current, items) {
  return FOOD.map((a) => {
    const found = foodUnlocked(diary, a.id),
      worn = current === a.id;
    const usable = found && (items ? items.includes(a.id) : !a.oneUse);
    return {
      id: a.id,
      name: a.name,
      found,
      worn,
      usable,
      stato: worn
        ? 'In uso'
        : usable
          ? 'Disponibile'
          : items && found
            ? 'Fuori dallo zaino'
            : a.oneUse && found
              ? 'Lancio singolo'
              : 'Da scoprire',
    };
  });
}
export class Loadout {
  constructor(diary, night = true, orePiccole = false) {
    this.diary = diary;
    this.night = night;
    let main = night ? STARTERS[0] : diary?.data.dayKit;
    const chosen = EQUIPMENT[main];
    if (!chosen || !foodUnlocked(diary, main) || chosen.oneUse || lanciabile(chosen))
      main = night ? STARTERS[0] : GIORNO[0];
    this.items = night ? [main] : [main, main === GIORNO[1] ? GIORNO[0] : GIORNO[1]];
    this.orePiccole = night && orePiccole;
    if (this.orePiccole) this.items = [PRODUCTS_BY_ID.cantucci.id];
    this.levels = new Map();
    this.consumed = false;
    this.reserve = {};
    for (const id of this.items) this.reserve[id] = this.orePiccole ? 0 : dotazione(EQUIPMENT[id], true);
    const prima =
      !night && lanciabile(chosen) && foodUnlocked(diary, chosen.id) ? chosen : PRODUCTS_BY_ID.pane;
    this.granate = [prima.id, null];
    this.qualita = [prima.rarity, 0];
    this.selezione = 0;
    this.revisione = 0;
  }
  inizia(c) {
    this.ctx = c;
    for (const id of [...this.items, ...this.granate]) if (id != null) c.run?.armi?.add(id);
    const s = c.player.s;
    s.mag.fill(0);
    for (const id of this.items) s.mag[id] = this.orePiccole ? 4 : EQUIPMENT[id].capacity;
    s.swap = 0;
    s.rapida = null;
    if (this.items.includes(PRODUCTS_BY_ID.parmigiano.id)) c.run.shield = 180;
    c.player.equip(this.items[0], true);
  }
  get selezionata() {
    return this.granate[this.selezione];
  }
  get quantita() {
    return +(this.granate[0] != null) + +(this.granate[1] != null);
  }
  cambiaGranata() {
    if (this.granate[1 - this.selezione] == null) return false;
    this.selezione = 1 - this.selezione;
    return true;
  }
  lancia() {
    const i = this.selezione,
      id = this.granate[i];
    if (id == null) return;
    const rank = this.qualita[i];
    this.granate[i] = null;
    this.qualita[i] = 0;
    this.cambiaGranata();
    this.revisione++;
    return { id, rank };
  }
  // La stessa istantanea viene usata a terra e per gli scambi in cooperativa.
  dati(id, s, run) {
    const w = EQUIPMENT[id];
    return pacco(w, {
      rank: this.levels.get(id),
      charge: s.mag[id],
      reserve: this.reserve[id] ?? 0,
      guard: run?.shield,
    });
  }
  registra(w) {
    this.diary?.add('equipment', w.key);
    this.diary?.save();
    this.revisione++;
  }
  rimuovi(id, s, run) {
    delete this.reserve[id];
    this.levels.delete(id);
    if (s) s.mag[id] = 0;
    if (EQUIPMENT[id]?.key === 'parmigiano' && run) run.shield = 0;
    this.revisione++;
  }
  togli(id, s, run) {
    const i = this.items.indexOf(id);
    if (i < 0 || this.items.length < 2) return false;
    this.items.splice(i, 1);
    this.rimuovi(id, s, run);
    return true;
  }
  deposito(dati, posto) {
    if (!this.ctx) return true;
    return !!this.ctx.loot?.rilascia(dati, posto);
  }
  pickup(item, player, run, posto = null, rapido = false) {
    const w = EQUIPMENT[item?.id];
    if (!w?.food) return false;
    const { s } = player,
      p = pacco(w, item);
    if (lanciabile(w)) {
      const vuoto = this.granate.indexOf(null),
        i = vuoto < 0 ? this.selezione : vuoto;
      const id = this.granate[i];
      if (id != null && !this.deposito(pacco(EQUIPMENT[id], { rank: this.qualita[i] }), posto))
        return false;
      this.granate[i] = w.id;
      this.qualita[i] = p.rank;
      this.selezione = i;
      this.registra(w);
      return true;
    }
    // Se la ricetta è già presente si scambia quella copia. In questo modo
    // il vecchio caricatore non si somma al nuovo e non si duplica il grado.
    const esiste = this.items.indexOf(w.id);
    const i =
      esiste >= 0
        ? esiste
        : this.items.length < 2
          ? this.items.length
          : Math.max(0, this.items.indexOf(s.weapon));
    const id = this.items[i];
    if (id != null) {
      if (!this.deposito(this.dati(id, s, run), posto)) return false;
      this.rimuovi(id, s, run);
    }
    this.items[i] = w.id;
    this.levels.set(w.id, p.rank);
    this.reserve[w.id] = p.reserve;
    if (w.oneUse) this.consumed = false;
    if (w.key === 'parmigiano') run.shield = p.guard;
    s.mag[w.id] = p.charge;
    if (s.weapon !== w.id) player.equip(w.id, rapido);
    else {
      s.reload = -1;
      s.ammo = p.charge;
    }
    this.registra(w);
    return true;
  }
  consume(id) {
    if (!EQUIPMENT[id]?.oneUse) return;
    this.consumed = true;
    this.items = this.items.filter((w) => w !== id);
    this.rimuovi(id, this.ctx?.player.s, this.ctx?.run);
    // Attrezzo base di emergenza anche se si consumano due mitologiche.
    if (!this.items.length) {
      const k = PRODUCTS_BY_ID.salame.id;
      this.items.push(k);
      this.reserve[k] = 0;
      if (this.ctx) this.ctx.player.s.mag[k] = 1;
    }
  }
  // Una porzione corrisponde a un caricatore di dimensioni specifiche.
  // Un prelievo parziale non erode il contenuto che rimane nel contenitore.
  limite(w) {
    return Math.ceil(capienza(w) * (this.ctx?.run?.capienza || 1));
  }
  serve(f) {
    return this.items.filter(
      (i) => famiglia(EQUIPMENT[i]) === f && this.reserve[i] < this.limite(EQUIPMENT[i]),
    );
  }
  rifornisci(f, porzioni = 1) {
    if (!Number.isFinite(porzioni) || porzioni <= 0 || f < 0) return 0;
    const q = (i) => this.reserve[i] / this.limite(EQUIPMENT[i]);
    const before = porzioni;
    for (const i of this.serve(f).sort((a, b) => q(a) - q(b))) {
      const w = EQUIPMENT[i];
      const n = limita(porzioni * w.capacity + 1e-6, 0, this.limite(w) - this.reserve[i]);
      if (!n) continue;
      this.reserve[i] += n;
      porzioni -= n / w.capacity;
    }
    if (before > porzioni) this.revisione++;
    return before - porzioni;
  }
  manca() {
    return this.items.some((id) => this.reserve[id] < this.limite(EQUIPMENT[id]));
  }
  pieno() {
    for (const id of this.items) this.reserve[id] = this.limite(EQUIPMENT[id]);
    this.revisione++;
  }
  carica(w, quanti) {
    if (this.reserve[w.id] == null) return this.ctx ? 0 : quanti;
    const n = limita(quanti, 0, this.reserve[w.id]);
    this.reserve[w.id] -= n;
    if (n) this.revisione++;
    return n;
  }
  autonomia(s) {
    const utili = this.items.filter((id) => famiglia(EQUIPMENT[id]) >= 0);
    if (!utili.length) return 0.4;
    let sum = 0;
    for (const i of utili) sum += Math.min(1, (this.reserve[i] + s.mag[i]) / (EQUIPMENT[i].capacity * 3));
    return sum / utili.length;
  }
  modifier(id) {
    return 1 + (this.levels.get(id) || 0) * 0.12;
  }
}
