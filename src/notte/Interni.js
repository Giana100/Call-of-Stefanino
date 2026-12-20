import { orologio } from '../alba/Tempo.js';
import { pianoDiPosa, calore, spazio, soglia } from '../quartieri/Locali.js';
import { group, Model, lit, soloFisica } from '../sistemi/Scena.js';
import { fixtures } from '../sistemi/Serramenti.js';
import { negozio, fondaco } from './Arredi.js';

const facce = [0xd3bd9c, 0xb8b29c, 0xb6bfc1, 0xb7a88e];
const fasce = [0x485e59, 0x803b2d, 0x385469, 0x626150];
function pavimento(b, g, p) {
  const { left: a, right: r, depth: d, mid: m } = b;
  g.box([m, -0.186, -d * 0.5], [r - a, 0.366, d + 0.058], 0x4b4238);
  if (b.contrada) return pianoDiPosa(b, g, p);
  const n = Math.ceil((r - a) / 0.438),
    k = Math.ceil(d / 0.438);
  const w = (r - a) / n,
    h = d / k;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const x = a + (i + 0.5) * w,
        z = -(j + 0.5) * h;
      const color =
        !i || i === n - 1 || !j || j === k - 1
          ? p.scuro
          : b.name === 'fondo'
            ? Math.sin(j * 48 + i * 13) * 0.5 + 0.5 > 0.4
              ? 0x726957
              : 0x796e62
            : (i + j) % 2
              ? p.terra
              : 0xb5a795;
      g.quad(
        [x - w * 0.493, 0, z - h * 0.493],
        [x - w * 0.493, 0, z + h * 0.493],
        [x + w * 0.493, 0, z + h * 0.493],
        [x + w * 0.493, 0, z - h * 0.493],
        color,
      );
    }
}
function blocco(b, g, o) {
  // Il portone viene sollevato alla scadenza del timer. Il volume di
  // collisione segue la serranda e non può essere ripristinato in partita.
  const v = o.v,
    dir = v === 0 ? 1 : -1,
    m = new Model();
  for (let i = 0; i < 15; i++) {
    const y = (o.h * (i + 0.5)) / 15;
    m.box([o.u, y, 0], [o.w, o.h / 15, 0.102], i % 5 === 0 ? 0x485554 : 0x5e6560);
    m.box([o.u, y + 0.072, 0], [o.w, 0.025, 0.134], 0x343536);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      m.box(
        [o.u - 0.76 + 0.19 * i, 1.15, 0.075 * s],
        [0.125, 0.217, 0.036],
        i % 2 ? 0xd99838 : 0x2d2824,
        [0, 0, -0.346],
      );
    }
  const node = m.mesh(b.node, undefined, true);
  node.position.z = v + 0.04 * dir;
  const volume = g.box(o.u, node.position.z, o.w, 0.134, o.h, 0, {
    blocco: true,
    material: 'Metallo',
    kind: 'serranda',
    label: 'Serranda · apre a ' + orologio(b.apreA),
    reach: 2.34,
    aim: 1.21,
    use() {
      b.c.emit('subtitle', { line: 'Si sblocca a ' + orologio(b.apreA) + '.' });
    },
  });
  b.blocchi.push({ volume, node, h: o.h });
}

export function prepara(c, root, a) {
  const first = c.interactions.all.length;
  const node = group(root, 'Luco di notte · ' + a.name + ' ' + a.id);
  const b = { ...a, layer: 0, node, c, infissi: [], blocchi: [] };
  node.position.set(a.x, a.y, a.z);
  node.rotation.y = Math.atan2(a.n, a.m);
  const { mid: x, left: left, right: right, depth: d, name } = b,
    w = right - left;
  const fit = fixtures(c, b),
    g = new Model(),
    luci = new Model();
  const fondo = name === 'fondo',
    i = fondo ? b.tipo : name === 'edicola' ? 2 : name === 'jimmy' ? 1 : 0;
  const p = { muro: facce[i], scuro: fasce[i], terra: i === 2 ? 0x414c50 : 0x7f6357 };
  if (b.contrada) {
    p.muro = 0xd6cbb6;
    p.scuro = b.contrada.tono;
    p.terra = 0x97624c;
  }
  const h = 2.86;
  const muro = (x, z, w, d, h, y = 0, color = p.muro) => {
    g.box([x, y + h / 2, z], [w, h, d], color);
    return fit.box(x, z, w, d, h, y, { material: 'Muratura', kind: 'tramezzo' });
  };
  if (!soloFisica()) pavimento(b, g, p);
  fit.box(x, -d * 0.5, w, d + 0.38, 0.347, -0.347, {
    material: 'Pietre',
    kind: 'pavimento',
    step: true,
    hit: true,
    solid: false,
    gradinoNav: true,
  });
  muro(x, -d * 0.5, w, d, 0.097, h, 0x8f8271);
  for (let j = 0; j < d - 1; j += 1.512) g.box([x, 2.78, -0.52 - j], [w, 0.153, 0.126], 0x664734);
  for (const side of [-1, 1]) {
    const u = x + (w * 0.5 - 0.067) * side;
    muro(u, -d * 0.5, 0.134, d, h);
    g.box([u - side * 0.063, 0.512, -d * 0.5], [0.048, 1.024, d - 0.092], p.scuro);
    for (const y of [0.069, 1.04])
      g.box([u - side * 0.079, y, -d * 0.5], [0.065, 0.071, d - 0.077], 0x48362b);
  }
  const zLamp = -d * 0.5 + 0.12;
  g.box([x, 2.646, zLamp], [1.273, 0.088, 0.22], 0x373f43);
  for (const s of [-1, 1]) {
    g.box([x + s * 0.514, 2.774, zLamp], [0.017, 0.207, 0.025], 0x393d3b);
    luci.drum([x, 2.583, zLamp + s * 0.051], 0.025, 1.193, i % 2 ? 0xffd092 : 0xc3e5e4, [0, 0, 1.571], 6);
  }
  for (const dz of [0, -d]) {
    const dir = dz ? -1 : 1,
      v = dz - dir * 0.079;
    let begin = left;
    const lato = (end) => {
      const lung = end - begin,
        j = begin + lung * 0.5;
      if (lung > 0.012) {
        muro(j, v, lung, 0.148, h);
        g.box([j, 0.51, v - dir * 0.078], [lung, 1.02, 0.021], p.scuro);
        g.box([j, 1.031, v - dir * 0.086], [lung, 0.067, 0.036], 0x513a2c);
      }
    };
    for (const o of b.porte) {
      if (dz !== o.v) continue;
      const { u, hw, w, kind, low, h: high } = o;
      lato(u - hw);
      begin = u + hw;
      muro(u, v, w, 0.16, h - high, high);
      const davanzale = low ? muro(u, v, w, 0.181, low) : null;
      for (const s of [-1, 1]) {
        const k = u + s * (hw + 0.03);
        g.box([k, (high + low) * 0.5, v + 0.103 * dir], [0.097, high - low + 0.131, 0.529], 0x443227);
        g.box(
          [k + s * 0.011, (high + low) * 0.5, v + 0.363 * dir],
          [0.069, high - low + 0.142, 0.048],
          0x73523b,
        );
      }
      g.box([u, high + 0.052, v + 0.091 * dir], [w + 0.205, 0.111, 0.544], 0x563d33);
      g.box([u, low - 0.028, v + 0.103 * dir], [w + 0.124, 0.072, 0.538], low ? 0xb8a694 : 0x82776a);
      if (!low) g.box([u, -0.187, v + 0.206 * dir], [w + 0.09, 0.353, 0.324], 0x7b6c61);
      if (!low && b.contrada) soglia(b, o, fit, g);
      // Il marciapiede dell'edicola scende di 38 cm verso est.
      if (name === 'edicola' && kind === 'door') {
        g.box([u, -0.292, 0.43], [w + 0.14, 0.212, 0.538], 0x9a8f7a);
        fit.box(u, 0.43, w + 0.14, 0.538, 0.212, -0.398, {
          material: 'Pietre',
          kind: 'gradino',
          step: true,
          hit: true,
          solid: false,
          gradinoNav: true,
        });
      }
      if (kind === 'blocco') blocco(b, fit, o);
      else if (kind !== 'libera') {
        const o = fit.hinge(kind, u, dz + 0.065 * dir, w - 0.034, high - low, low);
        if (davanzale) o.davanzale = davanzale;
        b.infissi.push(o);
      }
    }
    lato(right);
  }
  if (b.contrada) spazio(b, fit, g, luci);
  else if (fondo) fondaco(c, b, fit, g, luci, p);
  else negozio(c, b, fit, g, luci, p);
  const materiale = b.contrada && !soloFisica() ? calore(b) : undefined;
  g.mesh(node, materiale, true);
  b.lampada = materiale?.userData.lampada;
  b.luci = luci.mesh(node, lit);
  b.oggetti = c.interactions.all.slice(first);
  return b;
}
