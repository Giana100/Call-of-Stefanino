import { stati } from '../sistemi/Sensi.js';
import { angolo } from './Protocollo.js';
const { round, min, max } = Math;
const text = new TextEncoder(),
  decode = new TextDecoder();
// Stato immutabile per nascita. Le variabili di posa vengono ricostruite
// localmente dal tempo del server e dai cambi di stato del singolo attore.
const attributes = [
  'serialNo',
  'type',
  'id',
  'boss',
  'stage',
  'seed',
  'style',
  'skin',
  'pose',
  'walkPhase',
  'walkSpeed',
  'aggression',
  'volition',
  'size',
  'scale',
  'name',
  'color',
  'danger',
  'ruolo',
  'volto',
  'gait',
  'runStyle',
  'attackStyle',
  'fallStyle',
  'mutation',
  'maxHp',
  'echo',
  'iteration',
];
export const info = (a) => attributes.map((k) => a[k]);
export const fromInfo = (values) => Object.fromEntries(attributes.map((k, i) => [k, values[i]]));
const flags = [
  'dead',
  'climbing',
  'sleep',
  'translucent',
  'limp',
  'wobble',
  'crawl',
  'dragging',
  'sees',
  'leap',
  'berserk',
  'stun',
  'rush',
  'ink',
  'activeSkill',
  'vault',
];
const clamp = (x, n) => min(n, max(0, x));
const SIZE = 32;
export function horde(list) {
  const buf = new Uint8Array(list.length * SIZE);
  const view = new DataView(buf.buffer);
  let o = 0;
  const u8 = (n) => view.setUint8(o++, n);
  function i16(v) {
    view.setInt16(o, v, true);
    o += 2;
  }
  function u32(v) {
    view.setUint32(o, v, true);
    o += 4;
  }
  function u16(v) {
    view.setUint16(o, v, true);
    o += 2;
  }
  for (const a of list) {
    u32(a.serialNo);
    i16(round(a.x * 32));
    i16(round(a.z * 32));
    i16(round(a.y * 128));
    u8(round((angolo(a.yaw) / Math.PI + 1) * 127));
    u8(round(clamp(a.aim, 1) * 255));
    u16(round(a.walk * 122));
    u16(round((a.hp / a.maxHp) * 65535));
    let bits = 0;
    for (let i = 0; i < flags.length; i++) if (a[flags[i]]) bits |= 1 << i;
    u16(bits);
    u8(round(clamp(a.swing, 1) * 255));
    let gone = 0;
    for (let i = 0; i < 6; i++) if (a.body.removed[i]) gone |= 1 << i;
    u8(gone | ((a.layer + 1) << 6));
    u8((round(clamp(a.flinch, 1) * 15) << 4) | round(clamp(a.cast, 1) * 15));
    u8((round(clamp(a.chant, 1) * 15) << 4) | round(clamp(a.pulse, 1) * 15));
    u8(round(clamp(a.birth, 1) * 255));
    u8(round(clamp(a.grow, 1) * 255));
    u16(clamp(round(a.age * 30), 65535));
    u8((a.attackStyle << 4) | round(clamp(a.downed, 1) * 15));
    u8(a.aimId % 256);
    const q = a.swing && a.assalto;
    u8((q ? q.tipo | (q.mano << 3) | (q.esito << 4) : 0) | ((a.piastre || 0) << 6));
    if (q) {
      u8(round(clamp(q.x * 480 + 128, 255)));
      u8(round(clamp(q.h * 145, 255)));
      u8(round(clamp(q.z * 147 + 66, 255)));
    } else if (a.edge?.arco || a.edge?.caduta || a.atterrato > 0) {
      const e = a.edge,
        modo = a.atterrato ? 7 : e.caduta ? 3 : e.vetro ? 2 : 1;
      u8(max(0, stati.indexOf(a.stato)) | 128 | (modo << 4));
      u8(round(255 * clamp(a.atterrato ? a.atterrato / 0.69 : e.t, 1)));
      const h = round(15 * clamp(((e?.altezza || 0) + 0.36) / 2.53, 1));
      const d = round(15 * clamp(((e?.appoggio || 0) + 1.04) / 2.37, 1));
      u8((h << 4) | d);
    } else {
      // Riusa i tre byte del contatto per la posa quando le mani sono libere.
      u8(max(0, stati.indexOf(a.stato)) | ((a.riposo || 0) << 4) | (a.dormiente ? 128 : 0));
      u8(round(255 * clamp(a.edge?.t ?? a.pesoRiposo ?? 0, 1)));
      u8(
        a.leap
          ? 192 + round(63 * clamp(a.leap / 0.68, 1))
          : a.wake
            ? 128 + round(63 * clamp(a.wake / 0.66, 1))
            : a.tripped
              ? 64 + round(63 * clamp(a.tripped / 0.39, 1))
              : round(63 * clamp(2 * (a.riparo || 0), 1)),
      );
    }
  }
  return buf.subarray(0, o);
}
// Due maschere trasmettono solo i valori cambiati, senza ripetere i nomi
// dei campi otto volte per scatto. Il loro ordine fa parte del protocollo.
const fields = (
  'move x y z yaw pitch crouch prone stamina slideTime airJumps vx vz vertical sprint posture slide vault glideTime wading ' +
  'tVault hold hand ladderPhase ladderU ladderH ladderDir ladderFast ladderUp air layer climb ads inspect phase dash ' +
  'weapon reload fire bread health max shield armor life grace bleed limit help helper progress carry carriedBy money ready action doing ladder eye rapido torcia aspetto rare cambio rimbalzi corsaMuro'
).split(' ');
const maschere = Math.ceil(fields.length / 32);
const known = new Set(['id', ...fields]);
function writeMember(row) {
  // Mantieni l'intero oggetto se il server aggiunge un campo sperimentale.
  for (const k in row) if (!known.has(k)) return row;
  const out = [row.id, ...new Array(maschere).fill(0)];
  for (let i = 0; i < fields.length; i++) {
    const v = row[fields[i]];
    if (v === undefined) continue;
    out[1 + (i >>> 5)] |= 1 << (i & 31);
    out.push(v);
  }
  return out;
}
function readMember(row) {
  if (!Array.isArray(row)) return row;
  let j = 1 + maschere;
  const result = { id: row[0] };
  for (let i = 0; i < fields.length; i++)
    if (row[1 + (i >>> 5)] & (1 << (i & 31))) result[fields[i]] = row[j++];
  if (j !== row.length) throw Error('Delta giocatore troncato');
  return result;
}
// La codifica dei corpi (32 byte) si fa una volta per tick. Ciascun
// osservatore riceve i soli indici selezionati dal suo punto di vista.
export function subset(bytes, indices) {
  if (indices.length * SIZE === bytes.byteLength) return bytes;
  const src = new Uint32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4),
    dst = new Uint32Array(indices.length * (SIZE / 4));
  let at = 0;
  for (const index of indices) {
    const start = index * (SIZE / 4);
    for (let j = start; j < start + SIZE / 4; j++) dst[at++] = src[j];
  }
  return new Uint8Array(dst.buffer);
}
const stride = SIZE;
export function pack(header, bits) {
  const h = text.encode(JSON.stringify({ ...header, players: header.players.map(writeMember) }));
  const out = new Uint8Array(5 + h.length + bits.length);
  out[0] = 83;
  new DataView(out.buffer).setUint32(1, h.length, true);
  out.set(h, 5);
  out.set(bits, 5 + h.length);
  return out;
}
export function unpack(buffer) {
  const view = new DataView(buffer),
    size = view.getUint32(1, true);
  if (size > buffer.byteLength - 5 || (buffer.byteLength - size - 5) % stride)
    throw Error('Scatto troncato');
  const m = JSON.parse(decode.decode(new Uint8Array(buffer, 5, size)));
  m.players = m.players.map(readMember);
  const list = (m.zombies = []);
  let o = 5 + size;
  while (o < buffer.byteLength) {
    const bits = view.getUint16(o + 16, true);
    const z = {
      serialNo: view.getUint32(o, true),
      x: view.getInt16(o + 4, true) / 32,
      z: view.getInt16(o + 6, true) / 32,
      y: view.getInt16(o + 8, true) / 128,
      yaw: (view.getUint8(o + 10) / 127 - 1) * Math.PI,
      aim: view.getUint8(o + 11) / 255,
      walk: view.getUint16(o + 12, true) / 122,
      hpUnit: view.getUint16(o + 14, true) / 65535,
      swing: view.getUint8(o + 18) / 255,
      removed: view.getUint8(o + 19) & 63,
      layer: (view.getUint8(o + 19) >> 6) - 1,
      flinch: (view.getUint8(o + 20) >> 4) / 15,
      cast: (view.getUint8(o + 20) & 15) / 15,
      chant: (view.getUint8(o + 21) >> 4) / 15,
      pulse: (view.getUint8(o + 21) & 15) / 15,
      birth: view.getUint8(o + 22) / 255,
      grow: view.getUint8(o + 23) / 255,
      age: view.getUint16(o + 24, true) / 30,
      attackStyle: view.getUint8(o + 26) >> 4,
      downed: (view.getUint8(o + 26) & 15) / 15,
      aimId: view.getUint8(o + 27),
    };
    const f = view.getUint8(o + 28);
    z.piastre = f >> 6;
    z.assalto =
      f & 7
        ? {
            tipo: f & 7,
            mano: (f >> 3) & 1,
            esito: (f >> 4) & 3,
            x: (view.getUint8(o + 29) - 128) / 480,
            h: view.getUint8(o + 30) / 145,
            z: (view.getUint8(o + 31) - 66) / 147,
          }
        : null;
    for (let i = 0; i < flags.length; i++) z[flags[i]] = !!(bits & (1 << i));
    const pose = z.assalto ? 6 : view.getUint8(o + 29);
    z.stato = stati[pose & 15] || stati[0];
    z.intent = z.sees ? 'chase' : 'track';
    const speciale = (z.vault && !!(pose & 128)) || (pose & 240) === 240;
    z.riposo = speciale ? 0 : (pose >> 4) & 7;
    z.dormiente = !speciale && !!(pose & 128);
    const alpha = z.assalto ? 0 : view.getUint8(o + 30) / 255;
    z.pesoRiposo = z.riposo ? alpha : 0;
    z.animazioneVarco = z.vault || z.climbing ? alpha : 0;
    const h = z.assalto ? 0 : view.getUint8(o + 31),
      v = (h & 63) / 63;
    const modo = speciale ? (pose >> 4) & 7 : 0;
    z.salto =
      modo > 0 && modo < 4
        ? {
            vetro: modo === 2,
            caduta: modo === 3,
            t: alpha,
            altezza: ((h >> 4) * 2.53) / 15 - 0.36,
            appoggio: ((h & 15) * 2.37) / 15 - 1.04,
          }
        : null;
    z.atterrato = modo === 7 ? alpha * 0.69 : 0;
    z.tripped = !speciale && h >> 6 === 1 ? v * 0.39 : 0;
    z.wake = !speciale && h >> 6 === 2 ? v * 0.66 : 0;
    z.riparo = h < 64 ? v * 0.5 : 0;
    z.leap = !speciale && h >> 6 === 3 ? v * 0.68 : 0;
    list.push(z);
    o += stride;
  }
  return m;
}
