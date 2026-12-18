// Verifica il catalogo costruito da pubblica.mjs con le immagini originali del banco.
const assert = require('node:assert/strict');
const { readFileSync, mkdirSync } = require('node:fs');
const { resolve, join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = process.env.LUCO_PLAYWRIGHT
  ? require(resolve(process.env.LUCO_PLAYWRIGHT))
  : require('playwright');
const { LISTINO } = require('../../src/dispensa/Ricette.js');
const { prepara } = require('../../src/dispensa/Stampi.js');
const file = process.argv[2] || 'dist/Dispensa/Dispensa.html',
  cartella = process.argv[3] || 'dist/Dispensa/schede';
const dir = 'dist/Dispensa/verifica';
mkdirSync(dir, { recursive: true });
(async () => {
  const browser = await chromium.launch({ channel: process.env.LUCO_CHROME || 'chrome', headless: true });
  try {
    const p = await browser.newPage({ offline: true, viewport: { width: 1440, height: 810 } });
    const errori = [];
    p.on('pageerror', (e) => errori.push(e.message));
    p.on('console', (e) => {
      if (e.type() === 'error' || e.text().startsWith('Vista 3D')) errori.push(e.text());
    });
    const url = pathToFileURL(resolve(file)).href;
    await p.goto(url);
    const inizio = LISTINO.find((a) => a.key === 'uvetta');
    assert.equal(await p.textContent('h1'), inizio.name);
    await p.waitForTimeout(630);
    await p.screenshot({ path: dir + '/armeria.jpg', quality: 93 });
    assert.equal(await p.locator('[data-sku]').count(), LISTINO.length);
    let t = 0;
    for (const w of LISTINO) {
      const modello = prepara(w, 0);
      const tri = modello.parts.reduce((n, x) => n + (x ? x.idx.length / 3 : 0), 0);
      const [titolo, scelto, visuale, img, fotogramma, tot] = await p.evaluate(async (numero) => {
        const b = document.querySelector('[data-sku="' + numero + '"]');
        b.click();
        const p = document.getElementById('photo');
        await p.decode();
        await new Promise(requestAnimationFrame);
        const q = (s) => document.querySelector(s);
        return [
          q('h1').textContent,
          q('[data-sku][aria-pressed=true]').dataset.sku,
          !q('#display3d').hidden,
          p.src.split(',')[1],
          q('#mov dd:last-child').textContent,
          q('#geometria b').textContent,
        ];
      }, w.number);
      assert.equal(titolo, w.name);
      assert.equal(+scelto, w.number);
      assert.equal(+fotogramma, w.number);
      assert.equal(visuale, true);
      assert.equal(+tot.replace(/[^0-9]/g, ''), tri);
      assert(
        Buffer.from(img, 'base64').equals(readFileSync(join(cartella, w.number + '.webp'))),
        'Render ' + w.name,
      );
      t += tri;
    }
    await p.click('#next');
    assert.equal(await p.textContent('h1'), LISTINO[0].name);
    await p.click('#prev');
    assert.equal(await p.textContent('h1'), LISTINO.at(-1).name);
    const download = p.waitForEvent('download');
    await p.click('#csv');
    const archivio = await download;
    await archivio.saveAs(dir + '/Articoli.csv');
    assert.equal(readFileSync(dir + '/Articoli.csv', 'utf8').split('\r\n').length, LISTINO.length + 1);
    await p.fill('#search', 'MEGANAVI-150');
    assert.match(await p.textContent('h1'), /MEGANAVI/);
    await p.click('button[data-pane=tech]');
    await p.screenshot({ path: dir + '/mitraglia.jpg', quality: 92 });
    await p.setViewportSize({ width: 390, height: 844 });
    await p.goto(url + '?mobile#' + inizio.number);
    await p.waitForTimeout(660);
    await p.screenshot({ path: dir + '/armeria390.jpg', quality: 90 });
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errori, []);
    console.log(
      'Chrome offline ·',
      LISTINO.length,
      'anteprime, schede e fotogrammi corrispondenti ·',
      t,
      'triangoli · ricerca, CSV e passaggio tra ultimo e primo articolo verificati',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
