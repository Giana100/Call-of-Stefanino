import * as T from 'three';
import { pezzi, valeri, jimmy, locale, fronte } from './parti.js';

function sedia() {
  const p = pezzi(),
    steel = 0x4a4a43,
    wood = 0x995634;
  for (const s of [-1, 1]) {
    const x = s * 0.188;
    p.asta([x * 1.12, 0.015, -0.207], [x, 0.448, -0.175], 0.014, steel, 7);
    p.asta([x * 1.12, 0.015, 0.197], [x, 0.458, 0.168], 0.014, steel, 7);
    p.asta([x, 0.45, 0.168], [x, 0.864, 0.248], 0.015, steel, 7);
    p.asta([x, 0.433, -0.192], [x, 0.433, 0.179], 0.015, steel, 7);
    p.asta([x * 1.12, 0, 0.197], [x * 1.12, 0.032, 0.197], 0.016, 0x252624);
    p.asta([x * 1.12, 0, -0.207], [x * 1.12, 0.032, -0.207], 0.016, 0x252624);
  }
  p.asta([-0.192, 0.276, 0.179], [0.192, 0.276, 0.179], 0.012, steel);
  for (let j = 0; j < 6; j++)
    p.box(0, 0.458, 0.146 - j * 0.061, 0.43, 0.019, 0.055, j % 3 === 1 ? 0x834a30 : wood);
  for (let j = 0; j < 3; j++) {
    p.box(0, 0.682 + j * 0.075, 0.191 + j * 0.014, 0.433, 0.065, 0.02, j === 1 ? 0x955436 : wood, 0, 0.18);
    for (const s of [-1, 1])
      p.ellisse(0.18 * s, 0.682 + j * 0.075, 0.18 + j * 0.014, 0.006, 0.006, 0.004, 0xc3b49e);
  }
  return p.unisci();
}

function tazzina() {
  const p = pezzi(),
    c = 0xf4efde;
  p.cilindro(0, 0.007, 0, 0.069, 0.014, c, 18, 1.09);
  p.cilindro(0, 0.018, 0, 0.027, 0.013, c, 16);
  p.cilindro(0, 0.044, 0, 0.027, 0.047, c, 16, 1.48);
  p.cilindro(0, 0.068, 0, 0.036, 0.002, 0x562611, 16);
  p.cilindro(0, 0.069, 0, 0.032, 0.002, 0x8f4b20, 16);
  p.forma(new T.TorusGeometry(0.015, 0.004, 6, 12), 0.043, 0.045, 0, 1, 1.1, 1, c);
  p.asta([-0.03, 0.017, 0.041], [0.067, 0.018, 0.033], 0.0026, 0xbab9ae);
  p.ellisse(-0.041, 0.017, 0.043, 0.014, 0.0027, 0.009, 0xbab9ae);
  p.box(0.018, 0.002, -0.11, 0.068, 0.003, 0.035, 0xeadcbd, -0.34);
  p.box(0.018, 0.004, -0.11, 0.025, 0.001, 0.035, 0xa03223, -0.34);
  return p.unisci();
}

function tovaglioli() {
  const p = pezzi();
  p.box(0, 0.072, 0, 0.106, 0.138, 0.061, 0x9d2418);
  p.box(0, 0.009, 0, 0.114, 0.017, 0.065, 0x423931);
  p.box(0, 0.141, 0, 0.11, 0.013, 0.063, 0xbdb7a9);
  p.box(0, 0.148, 0, 0.079, 0.002, 0.024, 0x453531);
  p.box(0, 0.165, 0, 0.065, 0.038, 0.004, 0xfff4e5, 0, 0.19);
  for (const s of [-1, 1]) {
    p.box(0, 0.085, 0.031 * s, 0.073, 0.039, 0.003, 0xf1e9d5);
    for (let j = 0; j < 3; j++)
      p.box(0, 0.076 + j * 0.009, 0.033 * s, 0.036 + j * 0.008, 0.003, 0.001, 0xa54932);
  }
  return p.unisci();
}

function gerani() {
  const p = pezzi();
  let seed = 267;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 13; i++) {
    const ang = 2.4 * i,
      r = 0.032 + 0.108 * rnd();
    const x = Math.cos(ang) * r,
      z = Math.sin(ang) * r,
      y = 0.089 + rnd() * 0.124;
    p.asta([0, 0.0, 0], [x, y, z], 0.005, 0x4a582a, 4, 0.39);
    for (let j = 0; j < 3; j++) {
      const a = ang + j * 2.2,
        b = 0.43 + 0.21 * j;
      // Foglie curve su steli orientati intorno al centro del vaso.
      p.forma(
        new T.SphereGeometry(1, 5, 3),
        x * b + 0.039 * Math.cos(a),
        y * b,
        z * b + 0.039 * Math.sin(a),
        0.052,
        0.011,
        0.041,
        [0x405425, 0x4b642e, 0x638032][j],
        -a,
        0.25,
        rnd() - 0.4,
      );
    }
    if (i % 3 === 0) continue;
    for (let j = 0; j < 6; j++) {
      const a = 2.399 * j,
        rr = 0.012 + 0.022 * rnd();
      p.forma(
        new T.IcosahedronGeometry(1, 0),
        x + rr * Math.cos(a),
        y + 0.04 - 0.004 * j,
        z + rr * Math.sin(a),
        0.028,
        0.015,
        0.026,
        [0xb51b32, 0xec4454, 0xe75a55, 0x9b1833][j % 4],
        a,
        a * 0.4,
      );
    }
  }
  return p.unisci();
}

function bottiglia() {
  const p = pezzi();
  p.cilindro(0, 0.083, 0, 0.033, 0.166, 0x285748, 12, 0.94);
  p.cilindro(0, 0.181, 0, 0.031, 0.03, 0x326a4e, 12, 0.41);
  p.cilindro(0, 0.224, 0, 0.0128, 0.056, 0x244839, 12);
  p.cilindro(0, 0.256, 0, 0.014, 0.016, 0xb88445, 12);
  p.cilindro(0, 0.092, 0, 0.0336, 0.077, 0xe7dbb8, 12);
  p.cilindro(0, 0.084, 0, 0.0339, 0.018, 0x8d4031, 12);
  p.cilindro(-0.109, 0.046, 0.043, 0.028, 0.092, 0xc7b7a0, 12, 1.19);
  p.cilindro(-0.109, 0.092, 0.043, 0.031, 0.002, 0x68371d, 12);
  return p.unisci();
}
export function caffe(kit, alt) {
  const s = kit.batch('Valeri · sedie', sedia, 48);
  const t = kit.batch('Tazzine di caffè', tazzina, 18);
  const n = kit.batch('Portatovaglioli', tovaglioli, 22);
  const b = kit.batch('Bottiglia e bicchiere', bottiglia, 24);
  const f = kit.batch('Vasi fioriti', gerani, 29, undefined, 'pianta', false);
  // Quote lette sui nove piani dei tavoli del modello. Il suolo invece
  // segue la pendenza del marciapiede e si valuta a ogni singola seduta.
  const dehors = [
    [-1.24, 1.55, 4.902],
    [1.08, 1.61, 5.057],
    [0.32, 3.67, 4.895],
    [3.49, 3.66, 5.08],
  ];
  for (const [i, [u, d, h]] of dehors.entries()) {
    const a = i === 0 || i === 3 ? 0.06 : -0.13;
    for (const sign of [-1, 1]) {
      const x = u + Math.sin(a) * sign * 0.585,
        y = d + Math.cos(a) * sign * 0.585;
      if (i === 0 && sign === 1) continue;
      const [xx, zz] = fronte(valeri, x, y);
      locale(
        valeri,
        s,
        x,
        y,
        alt(xx, zz) - 0.013,
        (sign < 0 ? Math.PI : 0) - a + 0.085 * Math.sin(6.4 * i + 2 * sign),
      );
    }
    if (i !== 3) locale(valeri, t, u - 0.104, d + 0.13, h + 0.001, i * 0.47);
    if (i === 0 || i === 3) locale(valeri, n, u + 0.16, d - 0.14, h + 0.001, 0.19);
    if (i === 2) locale(valeri, b, u + 0.193, d - 0.13, h + 0.001);
  }
  for (const [x, h] of [
    [-0.726, 4.24],
    [0.138, 4.296],
    [3.314, 4.485],
  ])
    locale(valeri, f, x, 4.934, h - 0.01, x, 1.36);
  const rosso = [
    [6.04, -4.063],
    [8.45, -4.052],
    [13.16, -4.07],
    [15.49, -4.092],
    [18.02, -4.094],
  ];
  for (const [i, [u, h]] of rosso.entries()) {
    if (i !== 2) locale(jimmy, n, u + 0.09, 1.69, h + 0.001, 0.17 * i);
    if (i % 2 === 0) locale(jimmy, t, u - 0.19, 1.93, h + 0.001, 0.34 * i);
    if (i === 1 || i === 2) locale(jimmy, b, u + 0.18, 2.021, h + 0.001, 0.35 * i);
  }
}
