// I proiettili restano di proprietà della partita. Nessuna posizione, collisione o
// durata arriva dai client. Solo gli effetti ottici a breve vita hanno un budget.
const { round } = Math;
const cm = (x) => round(x * 100) / 100;
const vec = (v) => (v ? [cm(v.x), cm(v.y), cm(v.z)] : null);
const visible = (o, v, d) => (o.x - v.x) ** 2 + (o.z - v.z) ** 2 <= d * d;
export class Lanci {
  constructor(g) {
    this.g = g;
    this.seq = 0;
    this.bursts = [];
    this.frame = -1;
    this.entities = 0;
  }
  flight(v) {
    if (v?.velocity && v.live) v.netId = ++this.seq;
  }
  effect(a, k, d) {
    if (k === 'siren') {
      a.deli = [++this.seq, a.s.x, a.s.feet, a.s.z, a.s.yaw, this.g.elapsed + 8.4, a.id].map(cm);
      return;
    }
    if (!['trace', 'crumbs', 'spray'].includes(k) || this.bursts.length >= 42) return;
    const v = d.start || d.pos;
    if (!v) return;
    this.bursts.push([
      ++this.seq,
      k,
      a.id,
      d.tool?.id ?? a.s.weapon,
      vec(v),
      vec(d.end || d.dir || d.normal),
      d.n,
      d.color,
      d.key,
    ]);
  }
  state() {
    const g = this.g;
    if (this.frame === g.n) return;
    this.frame = g.n;
    const flying = [],
      zones = [],
      gas = [],
      manifestazioni = [],
      cadute = [],
      stati = [];
    let ult;
    for (const a of g.people) {
      const c = a.c.combat;
      for (const v of c.shots)
        if (v.live) {
          v.netId ??= ++this.seq;
          flying.push([v.pos, [v.netId, v.tool.id, ...vec(v.pos), ...vec(v.velocity), cm(v.age), a.id]]);
        }
      for (const z of c.zones)
        if (z.live) {
          if (z.netRev !== z.revision) {
            z.netRev = z.revision;
            z.packet = [++this.seq, z.kind, ...vec(z.pos), cm(z.r), z.life, cm(g.elapsed + z.left)];
          }
          zones.push([z.pos, z.packet]);
        }
      for (const v of c.feste) {
        if (!v.packet)
          v.packet = [
            ++this.seq,
            v.w.id,
            ...vec(v.pos),
            cm(v.dir.x),
            cm(v.dir.z),
            cm(g.elapsed + v.left),
            v.seed,
          ];
        manifestazioni.push(v.packet);
      }
      for (const v of c.attese)
        if (v.live && v.w.key === 'sagra') {
          if (!v.netId) {
            v.netId = ++this.seq;
            v.packet = [v.netId, ...vec(v.pos), cm(v.life), cm(g.elapsed + v.left)];
          }
          cadute.push(v.packet);
        }
      if (c.catastrophe && a.deli && (!ult || ult[0] < a.deli[0])) ult = a.deli;
    }
    for (const a of g.z.actors) {
      const bits =
        (a.baked ? 1 : 0) |
        (a.frozen ? 2 : 0) |
        (a.honey ? 4 : 0) |
        (a.float ? 8 : 0) |
        (a.sospeso ? 16 : 0);
      if (bits && !a.dead) stati.push(a.serialNo, bits);
    }
    this.portate =
      manifestazioni.length || cadute.length || stati.length ? [manifestazioni, cadute, stati] : null;
    for (const v of g.z.ai.patches) {
      if (!v.packet) v.packet = [++this.seq, ...vec(v), v.r, v.layer, cm(g.elapsed + v.duration)];
      gas.push([v, v.packet]);
    }
    this.entities = flying.length + zones.length + gas.length + Number(!!ult);
    this.flying = flying;
    this.zones = zones;
    this.gas = gas;
    this.ult = ult;
  }
  packet(p, observer, full) {
    this.state();
    const select = (pairs, d) =>
      pairs.filter(([pos]) => full || visible(observer, pos, d)).map((x) => x[1]);
    const moving = select(this.flying, 118);
    const fields = [select(this.zones, 68), select(this.gas, 61), this.ult || null];
    if (this.portate) fields.push(this.portate);
    const sig = JSON.stringify(fields),
      changed = full || sig !== p.state.area;
    p.state.area = sig;
    const gone = p.state.moving && !moving.length;
    p.state.moving = !!moving.length;
    const bursts = [];
    for (const e of this.bursts) {
      if (e[0] <= (p.effectCursor || 0)) continue;
      const v = e[4];
      if (e[2] === p.id || (observer.x - v[0]) ** 2 + (observer.z - v[2]) ** 2 < 55 ** 2) bursts.push(e);
    }
    p.effectCursor = this.seq;
    if (!moving.length && !gone && !changed && !bursts.length) return;
    return [moving, changed ? fields : null, bursts];
  }
  flush() {
    this.bursts.length = 0;
  }
}
