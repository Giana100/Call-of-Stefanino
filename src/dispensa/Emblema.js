// Inchiostri dell'officina, composti nella stessa texture dell'etichetta.
const insegne = [
  ['#073b32', 'MESSAGGI', '150 / MIN   •   GIANA', 'PORTO DI LUCO   •   150'],
  ['#205743', 'MIMESI', 'VIVAIO MENGA', 'BIO  /  05 SECONDI'],
  ['#15346b', 'PIE', 'TAPPEZZERIE • LUCO', 'TENERE VERTICALE   ↑'],
  ['#173246', 'TESEO', 'CANTIERE NAVALMECCANICO', 'LUCO • IX'],
  ['#364946', 'NO FLY', 'QUOTA MINIMA 1 cm', 'ZONA DI LANCIO • STEFI'],
  ['#19415d', 'COMUNE', 'ILLUMINAZIONE PUBBLICA', 'GUASTI  •  45 GG.'],
  ['#124d42', 'EURO 6', 'EMISSIONI ZERO', 'COLLAUDATO  /  ITALO'],
  ['#4a2a24', '2011', 'RICORDI DI LUCO', 'SIMO  /  ISTANTANEA'],
  ['#144582', 'ΓΙΑΟΥΡΤΙ', 'GRECO • 1,2 KG', 'NICCO  /  TOP'],
  ['#761c31', 'XX', 'MATTE', 'BANG!'],
  ['#4a4337', 'CATASTO', 'FOGLIO 05 • PART. 20', 'CERRE  /  LUCO'],
  ['#852a24', 'XIV', 'PRANZO SOCIALE', 'RAGÙ  /  FATTO IN CASA'],
  ['#2f5654', 'POIANA', 'OFFICINA MECCANICA', 'GIRI / MIN.   × 100'],
  ['#8a2721', 'IO NON CI', 'SI PREGA DI CONFERMARE', 'FORSE DOPO CENA'],
  ['#8e201d', '11 €', 'PREZZO AL PEZZO', 'SCHIACCIATA • EXTRA DURA'],
  ['#8d3c1d', 'FUNI', 'CANAPA RITORTA', 'LATO A   ◀ ▶   LATO B'],
  ['#1d4459', 'BUT WHY?', 'DIREZIONE POGGIO', 'SERVIZIO POLARE'],
  ['#224844', 'VOTA', 'SEGGIO N° 05', '5 SECONDI • 5 OPZIONI'],
  ['#923529', 'PRO LOCO', 'LUCO DI MUGELLO', 'SAGRA  •  TAVOLO N° 19'],
  ['#41203c', '−1164', 'ARCHIVIO TEMPORALE', '3 SECONDI    /    LUCO'],
];
export function emblema(w, g, box, testo, dot, mono) {
  const [col, title, sub, tag] = insegne[w.gruppo.numero - 1],
    crema = '#ffeac6',
    oro = '#e5b261',
    nero = '#18151a';
  const t = (s, x, y, h, c, m = 920) => testo(s, x, y, h, c, m, 'center', mono);
  box(0, 0, 1024, 1024, col);
  if (w.key === 'dado') {
    // Ogni triangolo ha un'isola indipendente. Il 6 e il 9 hanno la linea di base.
    for (let i = 0; i < 20; i++) {
      const x = ((i % 5) + 0.5) * 204.8,
        y = (Math.floor(i / 5) + 0.5) * 204.8;
      testo(String(i + 1), x, y + 58, 96, crema, 111);
      if (i === 5 || i === 8) box(x - 21, y + 66, 42, 5, oro);
    }
    box(0, 820, 1024, 204, crema);
    testo(tag, 512, 983, 197, col);
    return;
  }
  box(16, 16, 992, 544, oro);
  box(23, 23, 978, 530, col);
  t('★    ' + sub + '    ★', 512, 142, 72, crema);
  testo(title, 512, 406, 272, crema, 890);
  box(153, 477, 718, 6, oro);
  dot(512, 479, 19, oro);
  box(0, 576, 1024, 224, crema);
  box(0, 594, 1024, 4, col);
  box(0, 777, 1024, 4, col);
  testo(tag, 512, 745, 147, col, 925);
  t((w.gruppo.autore || 'LUCO').toUpperCase() + '   •   ' + w.serial, 512, 948, 96, crema);
  if (w.key === 'meganavi') {
    box(0, 0, 1024, 576, '#0c201c');
    box(0, 0, 1024, 95, '#1c7760');
    t('●  TERMINALE   /   150', 512, 68, 64, '#f3fbdf');
    for (const [i, s] of ['$ python3 notifiche.py', '> gruppo connesso', '> nave in attesa', '█'].entries())
      testo(s, 40, 201 + 97 * i, 69, i === 2 ? '#ffd886' : '#96ffb0', 948, 'left', mono);
  } else if (w.key === 'foto') {
    const cielo = g.createLinearGradient(0, 0, 0, 400);
    cielo.addColorStop(0, '#89b3c4');
    cielo.addColorStop(1, '#f9c28a');
    box(0, 0, 1024, 576, cielo);
    dot(677, 184, 89, '#ffe7ab');
    for (let j = 0; j < 4; j++)
      for (let x = 0; x < 1024; x += 3) {
        const y = 264 + 76 * j + Math.sin(0.007 * x + 2 * j) * 58 + Math.sin(0.015 * x + j) * 28;
        box(x, y, 4, 384, ['#699194', '#436661', '#565839', '#22342d'][j]);
      }
    for (let j = 0; j < 14; j++) {
      const x = j * 41 + 260,
        y = 344 + 41 * Math.sin(j * 0.62);
      box(x, y, 47, 55, '#efbe82');
      box(x - 4, y - 14, 54, 15, '#983f22');
      for (let a = 0; a < 2; a++) box(x + a * 18 + 6, y + 12, 8, 15, nero);
    }
    box(472, 202, 61, 206, '#e9bf81');
    box(465, 176, 75, 28, '#80332d');
    box(499, 138, 6, 44, nero);
    box(488, 153, 28, 6, nero);
    for (let x of [480, 506]) box(x, 214, 15, 44, nero);
    t('16  •  12  •  2011', 734, 548, 42, oro, 481);
  } else if (w.key === 'usucapione') {
    box(0, 0, 1024, 576, crema);
    g.strokeStyle = '#84513a';
    g.lineWidth = 5;
    for (let j = 0; j < 15; j++) {
      const x = (j % 5) * 202,
        y = Math.floor(j / 5) * 190;
      g.strokeRect(x + 7, y + 11, 187, 168);
      g.fillStyle = '#c17153';
      g.fillRect(x + 17, y + 19, 123, 64);
      t(String(247 + j), x + 103, y + 146, 52, col, 143);
    }
  } else if (w.key === 'proloco') {
    // Tovaglia in tela cerata, quadretti a due passate.
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 32; i++)
        box(i * 32, 800 + j * 32, 32, 32, [crema, '#df8973', '#b5291c'][(j % 2) + (i % 2)]);
    box(0, 576, 1024, 224, '#173957');
    dot(116, 680, 88, oro);
    dot(116, 680, 68, '#518692');
    dot(116, 658, 34, crema);
    t('DIVINA PASTORA', 615, 720, 88, crema, 745);
  } else if (w.key === 'sondaggio') {
    box(0, 0, 1024, 576, crema);
    for (let [i, nome] of ['Esplode', 'Capra', 'Grezzano', 'Nel gruppo', 'Domani'].entries()) {
      const y = 20 + 109 * i;
      box(45, y, 86, 85, col);
      box(53, y + 7, 70, 71, crema);
      testo(i + 1 + '   ' + nome, 182, y + 71, 81, col, 754, 'left', mono);
    }
  }
}
