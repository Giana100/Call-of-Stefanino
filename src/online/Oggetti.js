// Indici stabili definiti dall'ordine delle stesse costruzioni nel client e sul server.
const keys = {
  door: 'open turn broken t',
  window: 'open turn broken t',
  gate: 'open turn broken t',
  shutter: 'open turn broken t',
  secret: 'open turn broken t',
  barrel: 'x y z roll vx vy vz awake',
  valve: 'open',
  skylight: 'open obtained',
  pot: 'disabled',
};
export function strutture(c) {
  const rows = [];
  const add = (o, s, k = '') => rows.push({ o, keys: s.split(' '), k });
  for (const o of c.interactions.all) if (Object.hasOwn(keys, o.kind)) add(o, keys[o.kind], o.kind);
  for (const o of c.under.portals) add(o, 'open angle', 'lid');
  for (const o of c.parking.cars) add(o, 'open checked loaded timer');
  for (const o of c.props.sheds) add(o, 'on motor stock');
  for (const o of c.props.bells) add(o, 'time next');
  for (const o of c.props.drinks) add(o, 'busy');
  for (const o of c.props.market) add(o, 'disabled picked', 'stall');
  add(c.pumps, 'count');
  return rows;
}
export function firma(c) {
  let n = 0;
  for (const p of c.loot.items) {
    n = Math.imul(n ^ Math.round(p.x * 32), 16777619) ^ p.id;
    n = Math.imul(n ^ Math.round(p.z * 32), 16777619) ^ p.layer;
  }
  return n;
}
export const coordinateAuto = 'x z n m turn velocity travel age brake beep signal park'.split(' ');
export const tipoAuto = 'type hw hd h skin radius event'.split(' ');
