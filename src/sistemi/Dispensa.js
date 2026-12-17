import { RICETTE } from '../dispensa/Ricette.js';
export const EQUIPMENT = RICETTE;
export const FOOD = EQUIPMENT;
export const PRODUCTS_BY_ID = Object.fromEntries(FOOD.map((v) => [v.key, v]));
export const MYTHS = FOOD.filter((v) => v.oneUse);
export const GIORNO = [0, 1];
export const STARTERS = [PRODUCTS_BY_ID.uvetta.id, PRODUCTS_BY_ID.salame.id];
export function isFood(id) {
  return !!EQUIPMENT[id]?.food;
}
export function foodUnlocked(diary, id) {
  return (
    GIORNO.includes(id) || STARTERS.includes(id) || !!diary?.data.equipment.includes(EQUIPMENT[id]?.key)
  );
}
export function mealCards(diary, current, items) {
  return FOOD.map((a) => {
    const found = foodUnlocked(diary, a.id),
      worn = current === a.id;
    const usable = found && (!a.oneUse || !!items?.includes(a.id));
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
          : a.oneUse && found
            ? 'Lancio singolo'
            : 'Da scoprire',
    };
  });
}
export class Loadout {
  constructor(diary, night = true) {
    this.diary = diary;
    this.items = [...STARTERS];
    this.levels = new Map();
    this.consumed = false;
    // I ritrovamenti rimangono esposti nel diario. Una partita riparte sempre dalla dotazione comune.
    if (!night)
      for (const a of FOOD)
        if (!a.oneUse && foodUnlocked(diary, a.id) && !this.items.includes(a.id)) this.items.push(a.id);
  }
  pickup(item, player, run) {
    const v = EQUIPMENT[item.id];
    if (!v?.food) return false;
    const s = player.s;
    if (!this.items.includes(v.id)) this.items.push(v.id);
    if (v.oneUse) this.consumed = false;
    this.levels.set(v.id, Math.max(item.rank ?? v.rarity, this.levels.get(v.id) || 0));
    if (v.key === 'parmigiano') run.shield = Math.max(run.shield, 180);
    s.mag[v.id] = v.capacity;
    if (s.weapon !== v.id) player.equip(v.id);
    else {
      s.reload = -1;
      s.ammo = v.capacity;
    }
    this.diary?.add('equipment', v.key);
    this.diary?.save();
    return true;
  }
  consume(id) {
    if (!EQUIPMENT[id]?.oneUse) return;
    this.consumed = true;
    this.items = this.items.filter((w) => w !== id);
  }
  modifier(id) {
    return 1 + (this.levels.get(id) || 0) * 0.12;
  }
}
