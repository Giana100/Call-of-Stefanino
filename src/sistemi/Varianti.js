// Dettagli di lavoro e abiti del paese. Ogni variante condivide un'unica mesh tra tutti gli esemplari.
export function abiti(Tailor) {
  const part = () => new Tailor(false),
    jacket = part(),
    hat = new Tailor(),
    web = part(),
    horn = part(),
    rag = part(),
    brim = new Tailor(),
    bubbles = part(),
    veil = part(),
    masks = part(),
    straps = part(),
    bells = part(),
    butcher = part(),
    bandage = part();
  jacket.tube(
    [
      [9, 17, 15],
      [13, 18, 15],
      [36, 20, 16],
      [41, 17, 16],
    ],
    0xbf5235,
    14,
  );
  for (const x of [-1, 1]) jacket.box(x * 11, 30, 14.8, 3.2, 34, 1.5, 0xfbeea1, x * 0.13);
  jacket.box(0, 31, 17, 13, 9, 1.3, 0xeee6bc).box(0, 31, 17.7, 2, 7, 0.9, 0x403d38, 0.04);
  hat.tube(
    [
      [2.82, 8.52, 10.85, -0.94],
      [3, 10.01, 13.02, 1.05],
      [3.61, 10.17, 13.26, 1.17],
      [4.2, 9.95, 12.9, 0.68],
      [5, 10.1, 13],
      [11, 9.3, 12],
      [14, 6, 8],
      [15, 3, 4],
    ],
    0xfdaf2f,
    18,
  );
  hat.box(0, 13.4, 0, 4.7, 3.8, 17, 0xde8020);
  for (const x of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      web.box(x * (23 - i * 2), 51 - 14 * i, -9, 36, 2.25, 3.4, 0x444945, x * (0.38 - i * 0.4));
      web.box(x * (41 - i * 2), 48 - i * 19, -9, 2.5, 24, 3, 0x868479, x * (0.5 - i * 0.14));
    }
    horn.oval(x * 8, -5, 3, 5, 12, 9, 0x8a493e, 9);
    bubbles.oval(x * 11, 24, 6, 16, 24, 18, 0x606440, 10);
    masks.oval(x * 11, 0, 1, 7.2, 12, 8, 0xc0ae96, 12).oval(x * 12, 1, 8, 4, 2.1, 2.2, 0x225e56, 7);
    straps.box(x * 12, 22, 12, 5, 53, 4, 0x704058, x * 0.17).box(x * 15, 38, -2, 4, 5, 28, 0xb0a28a);
    bells.box(x * 7, 28, 15, 3.4, 44, 3.2, 0x7a5727, x * 0.16);
    butcher.box(x * 12.6, 39, 11, 5.2, 30, 5.4, 0xe1a4a1, x * 0.19);
  }
  horn.oval(0, -5, 11, 7.6, 8.1, 4.5, 0x2a1c22).oval(0, -5, 15.5, 4, 4, 1.5, 0xea5f3a);
  rag.tube(
    [
      [-9, 20, 13],
      [11, 21, 16],
      [22, 19, 14],
    ],
    0x6f6446,
    10,
    0.12,
    9,
  );
  brim.tube(
    [
      [2.81, 8.63, 10.43, -0.82],
      [3, 18.8, 18.8],
      [3.44, 19.1, 19.1],
      [4, 18.87, 18.74],
      [5.3, 11, 13],
      [14, 10, 12],
      [17, 8, 10],
    ],
    0xdcb276,
    18,
  );
  brim.tube(
    [
      [6, 11.3, 13],
      [9, 11.2, 13],
    ],
    0x6b4027,
    18,
  );
  for (let i = 0; i < 9; i++) bubbles.oval(14 * Math.sin(i), 12 + i * 3.6, 21, 4, 5, 5, 0xa2bb4a);
  veil.tube(
    [
      [-16, 14, 18],
      [6, 13, 16],
      [16, 9, 12],
    ],
    0x425276,
    12,
    0.2,
    7,
  );
  bells.tube(
    [
      [10, 12, 12, 19],
      [12, 10.5, 10.5, 19],
      [16, 8, 8, 19],
      [27, 6, 6, 19],
      [28, 2, 2, 19],
    ],
    0xd9a64e,
    12,
  );
  bells.oval(0, 10, 19, 2.4, 5, 2.4, 0x62431e);
  butcher.tube(
    [
      [-24, 22, 17],
      [13, 20, 18],
      [38, 18, 17],
    ],
    0xf5d7ce,
    17,
    0.026,
    5,
  );
  for (let i = -2; i < 3; i++) butcher.box(i * 5, 7, 18 - Math.abs(i) * 1.2, 2.8, 25, 1.4, 0xac6c68);
  bandage.tube(
    [
      [3.1, 9.4, 11.8],
      [7, 9.7, 11.9],
      [10, 9.4, 11.8],
    ],
    0xbeb294,
    12,
    0.06,
  );
  return { jacket, hat, web, horn, rag, brim, bubbles, veil, masks, straps, bells, butcher, bandage };
}
export const tags = [
  null,
  'jacket',
  'hat',
  'web',
  'horn',
  'rag',
  'brim',
  'bubbles',
  'veil',
  'masks',
  'straps',
  'bells',
  'butcher',
  'bandage',
];
export const headwear = new Set([2, 4, 6, 8, 9, 13]);
