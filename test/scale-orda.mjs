import { squadra } from './supporto12.js';
import { profilo, quota } from '../src/fisica/Contorni.js';
import assert from 'node:assert/strict';
const { g, step } = squadra(1),
  pl = g.people[0],
  p = pl.s,
  c = pl.c,
  z = g.z;
g.game.waiting = 0;
g.game.spawn = 901;
c.run.timer('grace', 990);
const fallimenti = [],
  urti = {},
  bloccati = [];
let ok = 0,
  lontano = 0,
  somma = 0;
for (const inv of [false, true])
  for (const [i, sc] of c.ladders.list.entries()) {
    const up = inv ? !!sc.portal : !sc.portal,
      start = up ? sc.lo : sc.hi,
      end = up ? sc.hi : sc.lo;
    c.player.moveTo(sc.x, sc.z, 0.618, 0);
    p.layer = 0;
    step(4);
    c.ladders.reset();
    if (sc.portal) sc.portal.open = true;
    const slot = { x: start.x, z: start.z, layer: start.layer, y: start.y };
    const segment = (x, z) =>
      slot.layer === 0
        ? c.paths.passaggi.line(x, z, start.x, start.z) && !c.paths.street.blocked(x, z)
        : slot.layer === 1
          ? c.paths.roofLine(x, z, start.x, start.z)
          : !c.under.blocked(x, z) && c.under.line({ x, z }, start);
    let libre = false;
    for (const d of [4.01, 3.1, 2.04, 1.3, 0.7]) {
      if (libre) break;
      for (let u = 0; u < 14; u++) {
        const an = Math.atan2(sc.n, sc.m) + u * 2.39996 + (start.layer === 1 ? Math.PI : 0);
        const x = start.x + d * Math.sin(an),
          z = start.z + d * Math.cos(an);
        if (segment(x, z)) {
          slot.x = x;
          slot.z = z;
          slot.y = c.paths.floor(x, z, slot);
          libre = true;
          if (d > 2.5) lontano++;
          somma += d;
          break;
        }
      }
    }
    if (!libre) bloccati.push([sc.id, up, sc.portal?.name]);
    const a = z.add(p, 4, null, slot, 0);
    Object.assign(a, {
      age: 3,
      birth: 1,
      riposo: 0,
      pesoRiposo: 0,
      sleep: false,
      dormiente: false,
      carattere: 'aggressivo',
      riflessi: 0.01,
      udito: 1.4,
      yaw: Math.atan2(start.x - slot.x, start.z - slot.z),
      pace: 2.01,
    });
    z.director.signal(
      { x: start.x, z: start.z, feet: start.y, layer: start.layer, scala: sc, sale: up },
      20,
      'scala',
      0.6,
    );
    c.player.moveTo(end.x, end.z, 0, 0);
    p.layer = end.layer;
    p.feet = end.y;
    p.onGround = true;
    p.groundY = end.y;
    p.hidden = true;
    c.run.timer('ghost', 14);
    let attiva = false,
      arrivo = false;
    for (let j = 0; j < 260; j++) {
      step(1);
      if (a.edge) {
        attiva = true;
        if (!sc.portal) {
          const m = c.engine.contorni;
          const r = m
            .zona(a.x, a.z)
            .find(
              (o) =>
                profilo(o, a.x, a.z, 0.205) &&
                !o.disabled &&
                quota(o, a.x, a.z) > a.y + 0.18 &&
                o.y < a.y + 1.44,
            );
          if (r) {
            const k = sc.id + ' ' + r.kind + ' ' + (up ? 'su' : 'giu');
            (urti[k] ??= []).push([+a.edge.t.toFixed(2), +(a.y - sc.hi.y).toFixed(2)]);
          }
        }
      }
      if (a.layer === end.layer) {
        arrivo = true;
        break;
      }
    }
    if (!arrivo)
      fallimenti.push([
        sc.id,
        up,
        p.layer,
        a.layer,
        attiva,
        a.stato,
        a.indizio?.fonte,
        Math.hypot(a.x - start.x, a.z - start.z).toFixed(2),
        c.paths.street.blocked(start.x, start.z),
      ]);
    else ok++;
    p.hidden = false;
    z.actors.splice(z.actors.indexOf(a), 1);
    z.pool.push(a);
    z.director.noises.length = 0;
  }
console.log(
  JSON.stringify({
    ok,
    numero: fallimenti.length,
    lontano,
    somma,
    bloccati,
    fallimenti,
    totUrti: Object.keys(urti).length,
    urti,
  }),
);

assert.equal(fallimenti.length, 0);
assert.equal(Object.keys(urti).length, 0);
assert.equal(bloccati.length, 0);
assert(ok >= 274 && lontano >= 0.91 * ok);
