const glyphs = {
  jump: 'M10 34 24 19l14 15M7 23 24 5l17 18M19 34l5-5 5 5v8H19Z',
  wings:
    'M21 39C4 36 9 16 3 9c13 2 20 7 18 24Zm6 0c17-3 12-23 18-30-13 2-20 7-18 24ZM8 19l9 6m-7 3 7 4m23-13-9 6m7 3-7 4',
  bolt: 'M27 3 7 28h14l-3 17 23-29H27ZM12 10l5-5m16 30-7 8',
  life: 'M24 4q-11 11-7 17T24 44q10-15 6-22T24 4M8 14h7m18 0h7M4 21h9l2 8H8ZM44 21h-9l-2 8h7ZM12 36h5m14 0h5',
  drop: 'M24 4C19 13 9 24 9 30a15 14 0 0 0 30 0C39 24 29 13 24 4ZM16 29q-1 6 6 8m6-13 4 6',
  heart: 'M24 42C9 31 1 24 5 14q8-13 19-2 11-11 19 2c4 10-4 17-19 28ZM9 24h8l3-7 6 14 4-9h9',
  pulse: 'M3 25h10l5-15 9 28 6-15h12M8 16q13-22 32-3M9 33q17 20 31-1',
  boot: 'M12 6h15l1 16 9 7 6 2v9H8V23Zm-3 28h31M21 12h7m-8 6h8m-7 6 8-1m-4 6 8-3',
  magnet: 'M6 9h12v17a6 6 0 0 0 12 0V9h12v17a18 18 0 0 1-36 0ZM6 19h12m12 0h12M25 3l-3 7h5l-3 6',
  clover:
    'M23 23C4 10 20 1 24 9c5-8 20 1 1 14 13-19 22-3 14 1 8 5-1 20-14 1 19 13 3 22-1 14-5 8-20-1-1-14-13 19-22 3-14-1-8-5 1-20 14-1ZM24 24Q19 39 5 43',
  book: 'M24 39C16 34 11 34 4 34V9q12-2 20 5 8-7 20-5v25q-11-1-20 5Zm0-25v25M11 17l7 2m-7 5 7 2m12-7 7-2m-7 9 7-2',
  shield: 'M5 10 24 4l19 6C42 30 35 40 24 44 11 38 6 29 5 10ZM24 11l-12 4q2 15 12 21 10-6 12-21ZM24 11v25',
  wind: 'M4 16h22c11 0 6-14-1-9l-2 3M2 24h35c11 0 8-13 1-10M11 31h15c12 0 10 14 1 11l-3-4M4 38h9',
  flame:
    'M19 4c2 18-12 14-12 25a17 15 0 0 0 34 0q0-10-7-15 1 6-5 8Q29 9 19 4ZM24 27c9 7 7 14 0 17-10-5-4-12 0-17Z',
  ghost: 'M8 41V21a16 16 0 0 1 32 0v20l-8-5-8 6-8-6ZM15 20l6 4-4 2Zm18 0-6 4 4 2Z',
  shock: 'M24 4v21m-7-7 7 7 7-7M13 24C-9 31 13 42 24 42s33-11 11-18m-17 5q-11 6 6 6t6-6M7 12l4 5m30-5-4 5',
  ladder: 'M9 42 19 5m10 37L39 5M18 10h19M15 19h20M13 28h20M10 37h20',
  clock: 'M42 25a18 18 0 1 1-36 0 18 18 0 1 1 36 0ZM19 3h10M24 13v13l9 4M14 25h-3m14 12v-3m11-10h-3',
  coin: 'M44 24a20 20 0 1 1-40 0 20 20 0 1 1 40 0ZM31 17q-8-7-14 0t7 7q12 0 7 8t-15-1m8-21v28',
  bread: 'M9 23C-1 28 6 46 19 41l22-18C49 14 35 0 26 8ZM13 21l9 4m-3-11 11 5m-3-11 9 4',
  radar: 'M42 24a18 18 0 1 1-18-18M34 24a10 10 0 1 1-10-10m0 10L41 7M24 3v6m20 15h-5M24 39v6M8 24H3',
  bag: 'M9 17a15 12 0 0 1 30 0v24H9ZM20 5V3h8v2M9 23h30M15 29h18v8H15ZM6 21H4v15h3m35-15h2v15h-3',
};
export function icon(key) {
  return (
    '<svg class="sign" viewBox="0 0 48 48" aria-hidden="true"><path d="' +
    (glyphs[key] || glyphs.bread) +
    '"/></svg>'
  );
}
export function crest(key, number = 0) {
  const ticks = Array.from(
    { length: 36 },
    (_, i) => '<path d="M60 6v' + (i % 3 === 0 ? 9 : 4) + '" transform="rotate(' + i * 10 + ' 60 60)"/>',
  ).join('');
  return (
    '<div class="seal"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="47"/><circle cx="60" cy="60" r="40"/>' +
    ticks +
    '<path d="M60 1 56 5l4 5 4-5Z M60 110l-4 5 4 4 4-4Z"/></svg>' +
    icon(key) +
    '<b>' +
    number +
    '</b></div>'
  );
}
export function portrait(shop) {
  const val = shop === 'valeri',
    jim = shop === 'jimmy';
  return (
    '<svg class="portrait" aria-hidden="true" viewBox="0 0 160 162"><circle cx="80" cy="83" r="70" fill="currentColor" opacity=".17"/><path fill="#192826" d="M17 155q3-37 46-44l3-28h30l3 28q38 5 44 44Z"/><path fill="currentColor" d="m48 118 14-7 18 22 20-22 12 6-10 39H58Z"/><path fill="#a4654c" d="m65 95 31-1 2 16-16 17-21-16Z"/>' +
    (val
      ? '<circle cx="59" cy="26" r="23" fill="#c3b5a1"/><path fill="#c3b5a1" d="M43 79Q27 24 68 16q61-7 51 57Z"/>'
      : '') +
    '<path fill="#e5aa7f" d="M49 63c-18-12-12 18 3 20 7 37 56 42 60-2 13-6 14-28-1-19 5-50-65-45-62 1Z"/><path fill="#bb7253" stroke="none" d="M99 43q18 32-8 63 21-4 22-39l-1-21Z"/><path d="M57 63l13-2m19 0 14 1M64 70h2m28-1h2m-16 1-3 12 6 1m-10 9q6 5 15 0" stroke="#432b23" stroke-width="3"/>' +
    (jim
      ? '<path fill="#422c21" d="M48 68Q31 15 72 22q36-2 43 18v28l-7-3-3-22q-30 12-47 0l-5 25ZM53 79q29 41 54 0l1 14q-26 44-53 2Z"/><path fill="currentColor" d="m52 33 8-17 38-1 12 18Z"/>'
      : val
        ? '<path fill="#ddd0bd" d="M46 72q-8-56 35-49 46-5 36 44L98 39Q78 62 53 54Z"/><path fill="none" stroke="#31453f" stroke-width="3" d="M49 64h26q2 22-19 12Zm36 0h26l-6 12q-20 9-20-12Zm-10 4h10"/><circle fill="currentColor" cx="46" cy="87" r="5"/><circle fill="currentColor" cx="116" cy="87" r="5"/>'
        : '<path fill="#ede0c8" d="M45 68V44h11l-2 23Zm64-1-4-24h10v24ZM80 87q-12-7-21 10 14-1 21-6 9 6 21 6-8-19-21-10Z"/><path fill="#354d58" d="M38 42Q42 3 97 18q26 3 31 29L52 53Z"/><path fill="#202922" d="m41 43 76-5 14 12-68 4Z"/>') +
    '</svg>'
  );
}
