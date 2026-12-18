import * as T from 'three';
import { Espositore } from './Espositore.js';
import posti from './posti.json' with { type: 'json' };
import { LOOT, RARITIES, stream, weighted } from './bilanciamento.js';
import { gesto } from '../moto/Repertorio.js';
import { creaScultura } from '../officina.js';
import { famiglia, lanciabile } from '../dispensa/Scorte.js';
import { FOOD, EQUIPMENT, MYTHS } from './Dispensa.js';
import { Batch, group, Model, V, lit, distance2, matte } from './Scena.js';

const granate = FOOD.filter(lanciabile);
const esclusi = granate.map((w) => w.id);
const { abs, cos, sin, floor, min, max } = Math;
export const cellId = (x, z) => floor((x + 1000) / LOOT.cell) + 20 * floor((z + 850) / LOOT.cell);
// Due oggetti ai piedi possono trovarsi a pochi centimetri. La direzione
// del mirino ha precedenza sulla distanza sia qui sia sul server.
export function vistaOggetto(s, a, d = distance2(s, a)) {
  if (d > LOOT.reach ** 2) return Infinity;
  const l = Math.sqrt(d);
  const mira = ((a.x - s.x) * sin(s.yaw) - (a.z - s.z) * cos(s.yaw)) / max(0.001, l);
  if (l > 0.86 && mira < -0.11) return Infinity;
  const vert = Math.atan2((a.y ?? s.feet) + (a.pivot ? 0.18 : 0.39) - s.feet - s.eye, l);
  return 0.225 * d + 2.07 * (1 - mira) + 0.54 * abs(vert - s.pitch);
}
export function candidates(index) {
  const a = posti[index],
    x = (index % 20) * LOOT.cell - 1000,
    z = floor(index / 20) * LOOT.cell - 850;
  const arr = [];
  for (let j = 0; j < a.length; j += 2)
    arr.push({ x: x + a[j] / 4, z: z + a[j + 1] / 4, layer: 0, cell: index });
  return arr;
}
const take = (a, rng) => a.splice(Math.min(a.length - 1, Math.floor(a.length * rng())), 1)[0];
export function selectSites(seed, extra = [], valid = () => true) {
  const rng = stream(seed ^ 1039),
    list = [],
    e = new Map();
  for (const p of extra) {
    const k = cellId(p.x, p.z);
    if (!e.has(k)) e.set(k, []);
    if (valid(p)) e.get(k).push({ ...p, cell: k });
  }
  for (let k = 0; k < posti.length; k++) {
    const road = candidates(k).filter(valid);
    if (road.length < LOOT.perCell) throw Error('Insufficienti siti della cella ' + k);
    const bonus = e.get(k) || [];
    const recovery = bonus.filter((a) => a.layer > 0),
      lower = bonus.filter((a) => a.layer < 0);
    // Il deposito iniziale si sposta nel vicinato tra partite.
    if (k === 150)
      road.splice(
        0,
        2,
        ...road
          .slice(0, 2)
          .sort((a, b) => distance2(a, { x: 68, z: -138 }) - distance2(b, { x: 68, z: -138 })),
      );
    const initial = k === 150 ? road.splice(rng() < 0.78 ? 0 : 1, 1)[0] : take(road, rng);
    list.push(initial);
    const reserved = [];
    if (recovery.length && (rng() < 0.74 || k === 150)) reserved.push(take(recovery, rng));
    if (lower.length && (rng() < 0.85 || k === 150)) reserved.push(take(lower, rng));
    while (reserved.length < LOOT.perCell - 1) {
      const advanced = lower.length || recovery.length;
      const pool = advanced && rng() < 0.21 ? (lower.length ? lower : recovery) : road;
      reserved.push(take(pool, rng));
    }
    list.push(...reserved);
  }
  return list;
}
export function drawRarity(rng, bonus = 1, minimum = 0) {
  return weighted(RARITIES, (t) => (t.id < minimum ? 0 : t.weight * (t.id >= 2 ? bonus : 1)), rng).id;
}
export function drawFood(rank, rng, exclude) {
  if (rank === 5 && rng() < LOOT.mythicChance) {
    const rare = MYTHS.filter((v) => !exclude?.has(v.id));
    if (rare.length) return rare[Math.min(rare.length - 1, Math.floor(rng() * rare.length))];
  }
  const pool = FOOD.filter((v) => !v.oneUse && v.rarity <= rank && !exclude?.has(v.id));
  return (
    weighted(
      pool,
      (v) =>
        (v.rarity === rank ? 4 : v.rarity === rank - 1 ? 2 : 1) *
        (v.key === 'uvetta' || v.key === 'salame' ? 0.4 : 1),
      rng,
    ) ?? FOOD[0]
  );
}
export function box() {
  const oak = 0x926033,
    ochre = 0xbb854b,
    edge = 0x484439;
  const m = new Model();
  m.box([0, 0.046, 0], [0.54, 0.093, 0.42], oak);
  m.box([0, 0.195, 0], [0.495, 0.194, 0.388], 0x55392c);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      m.box([0, 0.105 + 0.084 * j, 0.21 * s], [0.54, 0.079, 0.031], j % 2 ? oak : ochre);
      m.box([s * 0.268, 0.105 + 0.084 * j, 0], [0.032, 0.076, 0.42], j % 2 ? ochre : oak);
    }
    for (const i of [-1, 1]) {
      m.box([s * 0.266, 0.164, i * 0.217], [0.048, 0.324, 0.035], edge);
      m.box([s * 0.256, 0.27, i * 0.239], [0.014, 0.016, 0.015], 0xc7c2aa);
    }
    m.box([0, 0.202, 0.23 * s], [0.217, 0.124, 0.012], 0xffe3a9);
    m.box([0, 0.219, 0.24 * s], [0.154, 0.023, 0.013], 0x922f2a);
    m.box([0, 0.18, 0.24 * s], [0.122, 0.013, 0.013], 0x273f38);
  }
  // Feltro e due listelli su cui viene presentato il contenuto.
  m.box([0, 0.301, 0], [0.488, 0.022, 0.373], 0x6f392b);
  for (const side of [-1, 1]) m.box([0, 0.321, side * 0.144], [0.484, 0.031, 0.043], oak);
  return m;
}
export function lid() {
  const m = new Model();
  m.box([0, 0, 0.212], [0.586, 0.044, 0.47], 0x996b3c);
  for (let j = 0; j < 4; j++)
    m.box([0, 0.023, 0.046 + 0.112 * j], [0.574, 0.014, 0.104], j % 2 ? 0xcf9c68 : 0xb88653);
  m.box([0, 0.032, 0.211], [0.13, 0.016, 0.461], 0xf0cf89);
  m.box([0, 0.041, 0.211], [0.07, 0.016, 0.454], 0x815134);
  return m;
}
const etichettaGranata = new T.Color(0xef583b);
const tint = RARITIES.map((r) => new T.Color(r.color));
export class LootDistributionManager {
  constructor(c) {
    this.c = c;
    const parent = (this.root = group(c.root, 'Provviste · depositi'));
    this.tray = new Espositore(c, parent);
    this.boxes = new Batch(parent, box(), 96);
    this.lids = new Batch(parent, lid(), 96);
    this.strips = new Batch(parent, new T.BoxGeometry(0.419, 0.018, 0.421), 96, lit, true);
    this.spark = new Batch(parent, new T.OctahedronGeometry(0.026), 192, lit, true);
    this.ray = new T.Ray(V(), V(0, -1, 0));
    this.p = V();
    this.quat = new T.Quaternion();
    this.o = new T.Object3D();
    this.mat = new T.Matrix4();
    this.extra = [];
    this.reset();
  }
  reset() {
    this.tray.reset();
    for (const a of this.dropped || []) this.forget(a);
    this.dropped = [];
    this.near = null;
    this.inView = [];
    this.items = [];
    this.all = [];
    this.extra = [];
    this.riserve = [];
    this.time = 0;
    this.innate = 0;
    this.next = 0;
    this.whistle = 0.7;
  }
  elevated() {
    const c = this.c,
      a = [];
    for (const l of c.ladders.outdoor) {
      for (const apart of [2.87, 2.32, 2.09]) {
        const x = l.hi.x - l.n * apart,
          z = l.hi.z - l.m * apart;
        const y = c.engine.roofs.tile(x, z);
        if (!Number.isFinite(y) || abs(y - l.cap) > 1.43) continue;
        if (
          [
            [-0.34, 0.27],
            [0.34, 0.27],
            [-0.34, -0.27],
            [0.34, -0.27],
          ].some(([u, v]) => abs(c.engine.roofs.tile(x + u, z + v) - y) > 0.28)
        )
          continue;
        a.push({ x, z, y, layer: 1, access: l.id });
        break;
      }
    }
    for (const r of c.under.rooms)
      if (r.kind !== 'segreto')
        a.push({
          x: r.x - 2.22,
          z: r.z + 1.99,
          y: r.y + (r.kind === 'allagata' ? 0.173 : 0),
          layer: -1,
          access: r.id,
        });
    return a;
  }
  start() {
    this.reset();
    const c = this.c;
    this.extra = this.elevated();
    const sites = selectSites(c.seed, this.extra, (p) => !c.level.blocked(p.x, p.z) || p.layer !== 0);
    this.rng = stream(c.seed ^ 913);
    let ids = new Set();
    for (const a of sites) {
      if (this.items.length % 3 === 0) ids = new Set(esclusi);
      this.make(a, 0, ids);
      this.items.push(a);
      ids.add(a.id);
    }
    this.ordinari = this.items.length;
    this.scaffali();
  }
  // Una granata ed entrambi i rifornimenti hanno un posto proprio.
  // Un flusso separato conserva coordinate e rarità delle tre armi.
  scaffali() {
    const rng = stream(this.c.seed ^ 0x53415244);
    for (let i = 0; i < posti.length; i++) {
      const trio = this.items.slice(i * 3, i * 3 + 3);
      const validi = candidates(i).filter(
        (p) =>
          !this.c.level.blocked(p.x, p.z) &&
          trio.every((q) => q.layer || distance2(p, q) > 9) &&
          !this.c.interactions.solids.some(
            (q) =>
              q.solid &&
              !q.layer &&
              !q.ghost &&
              q.kind !== 'traffic' &&
              distance2(p, q) < (q.radius + 0.52) ** 2,
          ),
      );
      const bustine = trio.map((p) => famiglia(EQUIPMENT[p.id])).filter((f) => f >= 0);
      if (validi.length < 3) continue;
      const g = weighted(granate, (w) => 1 / (1 + w.rarity * 0.56), rng);
      const a = this.make(take(validi, rng), g.rarity);
      Object.assign(a, { id: g.id, name: g.name, rank: g.rarity, granata: true });
      this.items.push(a);
      this.riserve.push(
        {
          ...take(validi, rng),
          tipo: 'pacco',
          f: bustine.length ? bustine[floor(rng() * bustine.length)] : floor(rng() * 8),
          angle: rng() * 6.28,
        },
        { ...take(validi, rng), tipo: 'cassetta', f: -1, angle: rng() * 6.28 },
      );
    }
  }
  make(a, floorTier = 0, ids = null) {
    const rng = this.rng;
    const roll = rng(),
      n = a.layer === 0 ? 1 : LOOT.rareZoneBoost;
    const r = drawRarity(() => roll, n, floorTier);
    const food = drawFood(r, rng, ids);
    Object.assign(a, {
      id: food.id,
      name: food.name,
      rank: r,
      roll,
      min: floorTier,
      boost: n,
      angle: rng() * 6.28,
      code: this.all.length,
      open: false,
      taken: false,
      lift: 0,
      die: 0,
    });
    this.all.push(a);
    return a;
  }
  prize(p, rank = 2) {
    const c = this.c;
    const s = c.player.s;
    const dest = { x: p.x, z: p.z, y: p.y, layer: p.layer ?? s.layer };
    if (!dest.layer && c.level.blocked(dest.x, dest.z)) {
      dest.x = s.x;
      dest.z = s.z;
      dest.layer = s.layer;
      dest.y = s.feet;
    }
    if (dest.layer > 0 && !Number.isFinite(c.engine.roofs.roof(dest.x, dest.z))) dest.layer = 0;
    if (!dest.layer) dest.y = undefined;
    this.next = 0;
    return this.make(dest, rank);
  }
  forget(a) {
    const materials = new Set();
    a.pivot.removeFromParent();
    a.pivot.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        materials.add(o.material);
      }
    });
    for (const m of materials) m.dispose();
  }
  droppedModel(tool, yaw) {
    if (this.c.engine.simulation) return new T.Group();
    const pivot = new T.Group(),
      item = creaScultura(pivot, tool, 'terra');
    const inclinazione = tool.key === 'uvetta' ? -1.02 : tool.compact ? 0 : -1.42;
    item.root.rotation.set(0, 0.91 - yaw, inclinazione);
    item.root.updateMatrixWorld(true);
    const bounds = new T.Box3();
    item.root.traverseVisible((o) => {
      if (!o.isMesh) return;
      // La scatola ruotata sovrastima la quota per i profili asimmetrici.
      // Misura i vertici del solo LOD a terra una volta, al rilascio.
      bounds.expandByObject(o, true);
      o.receiveShadow = o.castShadow = true;
    });
    const center = bounds.getCenter(V());
    item.root.position.set(-center.x, -bounds.min.y, -center.z);
    pivot.scale.setScalar(0.001);
    this.root.add(pivot);
    return pivot;
  }
  luogo(s) {
    const c = this.c;
    for (const angle of [0, -0.56, 0.56, -1.2, 1.2, 2.3, -2.3, Math.PI]) {
      const yaw = s.yaw + angle;
      for (const d of [1.06, 0.82, 0.56, 0.32]) {
        const x = s.x + sin(yaw) * d,
          z = s.z - cos(yaw) * d;
        if (c.traversal.blocked(s, x, z)) continue;
        if (d > 0.55 && c.traversal.blocked(s, (x + s.x) / 2, (z + s.z) / 2)) continue;
        if (
          !s.layer &&
          c.under?.portals?.some((a) => a.open && (a.x - x) ** 2 + (a.z - z) ** 2 < 0.85 ** 2)
        )
          continue;
        const y =
          s.layer < 0
            ? c.under.floor(x, z)
            : s.layer === 1
              ? c.engine.roofs.roof(x, z)
              : c.traversal.ground(x, z);
        if (!Number.isFinite(y) || abs(y - s.feet) > 0.51) continue;
        return { x, z, y: y + 0.012, layer: s.layer };
      }
    }
  }
  rilascia(dati, posto) {
    const c = this.c,
      s = c.player.s,
      tool = EQUIPMENT[dati.id];
    if (!tool || s.indoor) return false;
    // Una cassa diventa la base dell'arma restituita. Uno scambio
    // successivo riutilizza la stessa posizione, anche su tetti e sottosuolo.
    const luogo = posto?.pivot
      ? posto
      : posto?.open && Number.isFinite(posto.y)
        ? { ...posto, y: posto.y + 0.347 }
        : posto?.appoggio
          ? posto
          : this.luogo(s);
    if (!luogo) return false;
    const { x, y, z, layer } = luogo,
      yaw = s.yaw;
    const pivot = new T.Group();
    const supporto = posto?.pivot ? posto.supporto : posto?.open ? posto.code : undefined;
    if (supporto != null) this.all[supporto].sostiene = true;
    const a = {
      ...dati,
      x,
      y,
      z,
      layer,
      yaw,
      supporto,
      open: true,
      name: tool.name,
      pivot,
      age: 0,
      uid: this.nuovoUid?.(),
      home: V(x, y + 0.163, z),
      origin: V(s.x + 0.21 * sin(yaw), s.feet + s.eye * 0.55, s.z - 0.21 * cos(yaw)),
    };
    pivot.position.copy(a.origin);
    this.dropped.push(a);
    c.foley.emit?.('drop', { tool, pos: a.home });
    return true;
  }
  drop(s) {
    const id = s.weapon,
      tool = EQUIPMENT[id],
      c = this.c;
    if (
      !tool?.food ||
      !s.onGround ||
      s.climbing ||
      s.action ||
      s.traverse ||
      s.indoor ||
      s.swap > 0.01 ||
      s.slide > 0.05 ||
      s.reload >= 0 ||
      s.rapida
    )
      return false;
    const next = c.loadout.items.find((k) => k !== id);
    if (next === undefined || !c.loadout.items.includes(id)) return false;
    const dove = this.luogo(s);
    if (!dove) return false;
    gesto(s, 'lascia', 0.51);
    c.interactions.animate(
      s,
      'place',
      V(dove.x, dove.y + 0.16, dove.z),
      () => {
        const l = c.loadout;
        if (
          !l.items.includes(id) ||
          !l.items.includes(next) ||
          s.layer !== dove.layer ||
          distance2(s, dove) > 2.36 ** 2
        )
          return;
        if (!this.rilascia(l.dati(id, s, c.run), { ...dove, appoggio: true })) return;
        l.togli(id, s, c.run);
        c.player.equip(next, true);
        c.emit('subtitle', { line: 'Hai posato ' + tool.name });
      },
      0.54,
    );
    return true;
  }
  drops(dt, s) {
    let best = this.near ? vistaOggetto(s, this.near) : LOOT.reach ** 2;
    for (const a of this.dropped) {
      const prev = a.age;
      a.age += dt;
      const d = distance2(s, a);
      // La scheda e il residuo rimangono a terra senza trattenere i
      // materiali di tutte le armi incontrate durante la partita.
      if (s.layer !== a.layer || d > (this.c.low ? 21 : 33) ** 2) {
        if (a.pivot.parent) {
          if (d > 49 ** 2) {
            this.forget(a);
            a.pivot = new T.Group();
          } else a.pivot.visible = false;
        }
        continue;
      }
      if (!a.pivot.parent) a.pivot = this.droppedModel(EQUIPMENT[a.id], a.yaw);
      const u = min(1, a.age / 0.287);
      const dest = this.p.set(a.x, a.y, a.z);
      a.pivot.position.lerpVectors(a.origin, dest, u);
      a.pivot.position.y += 0.075 * sin(Math.PI * u);
      a.pivot.rotation.z = (1 - u) * -0.64;
      if (prev < 0.287 && u === 1) this.c.foley.play('tap', a, 0.62, 0.62);
      a.pivot.visible = true;
      if (u === 1 && a.pivot.visible && abs(s.feet - a.y) < 1.14 && vistaOggetto(s, a, d) < best) {
        best = vistaOggetto(s, a, d);
        this.near = a;
      }
    }
  }
  take(a, s) {
    const c = this.c;
    if (a.taken) return;
    if (a.pivot) {
      c.interactions.animate(
        s,
        'pickup',
        a.home,
        () => {
          const i = this.dropped.indexOf(a);
          if (
            i < 0 ||
            a.taken ||
            s.layer !== a.layer ||
            distance2(s, a) > 2.75 ** 2 ||
            !c.loadout.pickup(a, c.player, c.run, a)
          )
            return;
          a.taken = true;
          this.dropped.splice(i, 1);
          if (a.supporto != null)
            this.all[a.supporto].sostiene = this.dropped.some((b) => b.supporto === a.supporto);
          this.forget(a);
          c.emit('pickup', a);
          this.near = null;
          c.interactions.delay = 0;
          c.foley.play('paper', a, 0.4, 1.17);
        },
        0.353,
      );
      return;
    }
    const v = V(a.x, a.y + (a.open ? 0.487 : 0.363), a.z);
    c.interactions.animate(
      s,
      'pickup',
      v,
      () => {
        if (a.taken || s.layer !== a.layer || distance2(s, a) > 2.75 ** 2) return;
        if (!a.open) {
          a.open = true;
          if (!a.granata) a.rank = drawRarity(() => a.roll, a.boost * c.run.powers.luck, a.min);
          c.foley.play('creak', v, 0.76, 1.24);
          c.emit('subtitle', { line: RARITIES[a.rank].name + '   /   ' + a.name });
          c.game.zombies.director.signal(v, 5, 'dispensa');
        } else if (c.loadout.pickup(a, c.player, c.run, a)) {
          a.taken = true;
          a.takenAt = this.time;
          a.die = 32;
          c.foley.chord(0.69, [1, 1.26, 1.49]);
          if (!c.run.night) c.run.reward('secret');
          c.emit('pickup', a);
          this.near = null;
        }
        c.interactions.delay = 0;
      },
      a.open ? 0.353 : 0.479,
    );
    c.audio.play('interact');
  }
  support(a) {
    const c = this.c;
    const alt = a.layer ? a.y : c.traversal.ground(a.x, a.z);
    this.ray.origin.set(a.x, alt + 0.62, a.z);
    let surface;
    if (a.layer >= 0) surface = c.level.hit(this.ray, 1.01);
    const support = !a.layer ? (c.interactions?.floor(a.x, a.z) ?? -Infinity) : -Infinity;
    if (support >= (surface?.point.y ?? alt)) surface = null;
    a.y = surface && surface.normal.y > 0.62 ? surface.point.y : alt;
    if (!Number.isFinite(a.y)) a.y = alt;
    const root = this.o;
    root.position.set(a.x, a.y + 0.011, a.z);
    root.rotation.set(0, a.angle, 0);
    if (surface && surface.normal.y > 0.62) {
      const up = V(0, 1, 0);
      root.quaternion.premultiply(this.quat.setFromUnitVectors(up, surface.normal));
    }
    root.updateMatrix();
    a.mat = root.matrix.clone();
  }
  tick(dt, s) {
    this.time += dt;
    const c = this.c;
    if ((this.next -= dt) <= 0 || !this.last || distance2(this.last, s) > 100) {
      this.last = { x: s.x, z: s.z };
      const range = c.low ? 42 : LOOT.renderDistance;
      this.next = 0.44;
      this.inView = this.all.filter(
        (a) => distance2(s, a) < range ** 2 && (!a.taken || a.sostiene || a.die > 0),
      );
    }
    this.near = null;
    this.whistle -= dt;
    if (s.indoor) {
      this.root.visible = false;
      return;
    }
    this.root.visible = true;
    let best = LOOT.reach ** 2,
      display = 9 ** 2,
      show = null;
    for (const a of this.inView) {
      if (a.layer < 0 !== s.layer < 0) continue;
      if (a.taken && !a.sostiene && (a.die -= dt) <= 0) continue;
      if (!a.mat) this.support(a);
      const d = distance2(s, a);
      const dy = abs(s.feet - a.y);
      if (!a.taken && s.layer === a.layer && dy < 1.14 && vistaOggetto(s, a, d) < best && !s.climbing) {
        best = vistaOggetto(s, a, d);
        this.near = a;
      }
      if (!a.taken && d < 38 && dy < 2 && this.whistle <= 0 && s.layer === a.layer) {
        this.whistle = 5;
        c.foley.play('tone', a, 0.16, 1.36, 1.64);
        c.foley.play('tone', a, 0.13, 1.78, 1.64, 0.134);
      }
      this.boxes.place(a.mat);
      a.lift = min(1, a.lift + (a.open ? dt * 3.92 : 0));
      if (a.open && a.layer === s.layer && dy < 2.12) {
        if (a.taken && this.time - a.takenAt < 0.29) {
          display = -1;
          show = a;
        } else if (!a.taken && d < display) {
          display = d;
          show = a;
        }
      }
      this.o.position.set(0, 0.36, -0.212);
      this.o.rotation.set(-a.lift * 2.64, 0, 0);
      this.o.updateMatrix();
      this.lids.place(this.mat.multiplyMatrices(a.mat, this.o.matrix));
      if (a.taken) continue;
      const t = a.granata ? etichettaGranata : tint[a.rank];
      this.strips.place(this.mat.multiplyMatrices(a.mat, this.o.matrix.makeTranslation(0, 0.324, 0)), t);
      if (d < 20 ** 2)
        for (let j = 0; j < 2; j++) {
          const u = (this.time * 0.57 + a.angle + j * 0.52) % 1;
          this.spark.at(
            a.x + cos(u * 5) * 0.11,
            a.y + 0.48 + u * 0.36,
            a.z + sin(u * 5) * 0.11,
            a.angle + u * 7,
            0.71,
            1.1 * sin(Math.PI * u),
            0.71,
            0,
            0,
            t,
          );
        }
    }
    this.tray.display(show, this.time);
    this.drops(dt, s);
    this.boxes.flush();
    this.lids.flush();
    this.strips.flush();
    this.spark.flush();
  }
}
