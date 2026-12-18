import { EQUIPMENT, GIORNO } from './sistemi/Dispensa.js';
// I numeri dei vecchi depositi restano validi. L’oggetto e l’anteprima
// provengono entrambi dal catalogo alimentare.
const valido = (id) => Number.isInteger(id) && EQUIPMENT[id] && !EQUIPMENT[id].oneUse;
export class ProgressionManager {
  constructor(storage) {
    try {
      this.storage = storage ?? window.localStorage;
      const value = JSON.parse(this.storage.getItem('luco.scoperte.2'));
      if (value && Array.isArray(value.found)) this.data = value;
    } catch {}
    const ritirata = this.data?.found.includes(1) || this.data?.current === 1;
    this.data ??= { found: [...GIORNO], record: 0, current: GIORNO[0] };
    const ids = new Set([...GIORNO, ...this.data.found.filter((i) => valido(i))]);
    this.data.found = [...ids];
    if (!ids.has(this.data.current)) this.data.current = GIORNO[0];
    this.data.record = Number(this.data.record) || 0;
    if (ritirata) this.save();
  }
  has(id) {
    return this.data.found.includes(id);
  }
  save() {
    try {
      this.storage.setItem('luco.scoperte.2', JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }
  discover(id) {
    if (!valido(id) || this.has(id)) return false;
    this.data.found.push(id);
    this.save();
    return true;
  }
  equip(id) {
    if (!this.has(id)) return false;
    this.data.current = id;
    this.save();
    return true;
  }
  record(points) {
    this.data.record = Math.max(this.data.record, points);
    this.save();
    return this.data.record;
  }
}
