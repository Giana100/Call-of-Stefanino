const sagome = [
  ['#c59a48', '<circle r="33"/><path d="M-3 -4L0 1 3 -4 M0 5V17"/>'],
  [
    '#a77c5f',
    '<rect x="-31" y="-31" width="62" height="62" stroke-dasharray="8 4"/><path d="M-15 24L0 9 15 24 M-10 19V29H10V19"/>',
  ],
  ['#f1cc80', '<circle r="48"/><circle r="20"/><circle r="12" stroke-dasharray="1 2"/>'],
  ['#e8c88d', '<path d="M0 -64V-21 M0 21V64 M-64 0H-21 M21 0H64" stroke-width="3"/>'],
  ['#ffb557', '<path d="M-12 18L0 5 12 18 M-5 22H5 M-9 31H9 M-12 40H12"/>'],
  ['#c7838b', '<circle r="48" stroke-dasharray=".5 4.5"/><path d="M-10 0L0 -10 10 0 0 10Z"/>'],
  [
    '#e8c78c',
    '<circle r="53" stroke-dasharray="2 11.875"/><path d="M-12 -19L12 19H-12L12 -19ZM-52 0L-57 -4 M0 -52V-63"/>',
  ],
];
function vetro(i) {
  const [c, d] = sagome[i];
  let scala = '';
  for (let n = -8; n <= 8; n++)
    if (n) {
      const x = n * 15,
        a = n % 2 ? 2.4 : 5;
      scala += '<path d="M' + x + ' -' + a + 'v' + 2 * a + ' M-' + a + ' ' + x + 'h' + a * 2 + '"/>';
    }
  return (
    '<svg viewBox="-200 -200 400 400" fill="none" stroke="#181514" stroke-width=".85"><circle r="194" stroke="' +
    c +
    '" stroke-width="3"/><circle r="185" stroke-dasharray="1 4"/><path d="M-188 0H-5M5 0H188M0 -188V-5M0 5V188"/>' +
    scala +
    '<g stroke-width="1.5" stroke="' +
    c +
    '" style="filter:drop-shadow(0 1px 1px #24160d)">' +
    d +
    '</g><circle r="1.6" stroke="#fff4ca" stroke-width=".5" fill="#b32316"/></svg><b></b>'
  );
}
let lente;
export function mirino(tool, s, libero) {
  const a = tool.zoom && !libero ? Math.min(1, Math.max(0, (s.ads - 0.56) / 0.34)) : 0;
  if (!a) {
    if (lente) lente.hidden = true;
    return;
  }
  if (!lente) {
    lente = document.createElement('div');
    lente.id = 'vetro13';
    document.getElementById('hud').prepend(lente);
  }
  impostaLente(lente, tool, s.magnification, a);
}
export function impostaLente(lente, tool, ingrandimento, a) {
  lente.hidden = false;
  if (lente.dataset.tipo !== tool.key) {
    lente.innerHTML = vetro(tool.number - 31);
    lente.dataset.tipo = tool.key;
  }
  const valore = ingrandimento.toFixed(1) + '×   /   ' + tool.zoom + '×';
  if (lente.lastChild.textContent !== valore) lente.lastChild.textContent = valore;
  lente.style.opacity = a;
  lente.style.transform = 'translate(-50%,-50%) scale(' + (0.72 + 0.28 * a) + ')';
}
