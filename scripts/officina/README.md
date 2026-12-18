# Officina di Luco

## DISPENSA™ · edizione 17

Il catalogo contiene 84 articoli. Il primo numero in uso è 02. Il ritiro del Pistacchio ha lasciato libero il numero di banco 01 e l’ID di gioco 1. Ogni voce in `src/dispensa/Ricette.js` usa uno stampo del gioco, con materiali, etichetta e animazioni specifiche. Il manifesto include il numero di banco e l'ID usato nel diario. Tieni separati questi due numeri quando modifichi gli articoli.

### Stampi

La libreria di Blender contiene le geometrie condivise. Per le sette forme della Sagra, i tre livelli di dettaglio sono generati da `blender --background --factory-startup --python-exit-code 1 --python scripts/officina/sagra.py` in `assets/sagra.json`. Il repository include il pacchetto generato `assets/matrici.js`. Per rigenerarlo dalla radice, con Blender 5 e Node 24, esegui

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/officina/matrice.py -- dist/Dispensa/Stampi
node scripts/officina/pressa.mjs dist/Dispensa/Stampi
```

### Banco Blender e catalogo 3D offline

Il passaggio di tipografia richiede Chrome e Playwright per disegnare le etichette con i font del gioco. La variabile `LUCO_PLAYWRIGHT` può indicare il percorso di una copia già installata. Per i passaggi successivi servono Blender 5 e le dipendenze di sviluppo del progetto. Usa una cartella vuota per le anteprime quando rigeneri i modelli.

```sh
node scripts/officina/atlante.cjs dist/Dispensa/Dati
blender --background --factory-startup --python-exit-code 1 --python scripts/officina/banco.py -- dist/Dispensa/Dati dist/Dispensa/Dispensa.blend
blender --background dist/Dispensa/Dispensa.blend --python-exit-code 1 --python scripts/officina/verifica_banco.py -- dist/Dispensa/Dati
blender --background dist/Dispensa/Dispensa.blend --python-exit-code 1 --python scripts/officina/schede.py -- dist/Dispensa/schede
node scripts/officina/catalogo/pubblica.mjs dist/Dispensa/schede dist/Dispensa
node scripts/officina/verifica_catalogo.cjs dist/Dispensa/Dispensa.html dist/Dispensa/schede
```

In Blender il fotogramma coincide con il numero di banco. F12 renderizza su fondo trasparente il solo articolo selezionato. Le etichette sono incorporate, i perni nelle coordinate del modello. La raccolta 02 contiene parti di ricambio e trasformazioni normalmente nascoste. La scena riproduce le finiture con materiali Cycles. In partita le animazioni reagiscono agli input e i materiali sono shader WebGL.

Apri `dist/Dispensa/Dispensa.html` per consultare offline i modelli ruotabili e le finiture, leggere le etichette ed esportare il catalogo CSV. Frecce sinistra e destra per scorrere, / per cercare. Le anteprime di Blender restano disponibili se manca WebGL.

## Esportazione GLB

Dalla radice del progetto, con Node e le dipendenze di sviluppo installate, esegui

```sh
node scripts/officina/esporta.mjs dist/Officina/GLB
```

L’esportatore legge l’archivio usato dal gioco e produce un GLB statico per ciascuna voce. Integra la patina nei colori dei vertici. Ogni file passa attraverso glTF Validator prima della scrittura. L’aspetto in altri programmi varia con luce e gestione del colore.

## Archivio delle edizioni 8 e 10

Le istruzioni che seguono documentano gli strumenti storici e si riferiscono ai file e ai comandi delle rispettive revisioni. La distribuzione corrente usa il banco dell’edizione 17 descritto sopra.

### Rigenerazione da Blender

All’epoca il gioco distribuito e i test Node usavano direttamente `assets/officina.js`. Per lavorare sulla sorgente, usa una cartella di destinazione dedicata. Il seguente esempio presuppone il comando `blender` nel PATH e l’esecuzione dalla radice del repository. Il passaggio di consegna salva la scena e renderizza una tavola con Cycles.

```sh
blender --background --factory-startup --python-exit-code 1 --python-expr "import runpy,pathlib; runpy.run_path('scripts/officina/officina.py',init_globals={'DEST':str(pathlib.Path('dist/Officina/fonte').resolve())})"
blender --background dist/Officina/fonte/Officina.blend --python-exit-code 1 --python scripts/officina/consegna.py -- dist/Officina
blender --background --factory-startup --python-exit-code 1 --python scripts/officina/occlusione.py -- dist/Officina/fonte/officina.js dist/Officina/officina.js
```

Per utilizzare le famiglie del catalogo colloca le versioni TTF di Barlow Condensed e IBM Plex Mono sotto `dist/Officina`, rispettivamente come `barlow-condensed.ttf` e `ibm-plex-mono.ttf`. Se mancano, Blender usa il carattere predefinito. Conserva le licenze OFL quando distribuisci i caratteri.

Per aggiornare il gioco, sostituisci l’archivio in `assets` con il file finale `dist/Officina/officina.js`, che comprende l’occlusione. Esegui `npm run build` e `npm test`, quindi rigenera i GLB. L’ordine di `src/catalogo.js` conserva l’associazione con i salvataggi. Le dimensioni della tavola, l’inquadratura e i materiali del gioco sono gestiti separatamente.

### Dispensa · Mugello Warfare

La seconda collezione contiene venti oggetti. Per ricavare un GLB statico di ciascuno dall’archivio già pronto del gioco, eseguire

```sh
node scripts/officina/esporta.mjs --dispensa dist/Dispensa/GLB
```

L’esportazione usa la posa a riposo, esclude gli accessori visibili soltanto durante la ricarica e verifica ogni modello con glTF Validator. Per modificare gli oggetti usare le collezioni di `Dispensa.blend`. Le parti mobili della versione browser sono gestite da `src/sistemi/AnimationController.js`.

Per rigenerare il sorgente modificabile e il pacchetto con ombre di contatto, usare lo stesso ambiente Blender della prima raccolta e i font indicati sopra sotto `dist/Dispensa`.

```sh
blender --background --factory-startup --python-exit-code 1 --python-expr "import runpy,pathlib; runpy.run_path('scripts/officina/tavola.py',init_globals={'DEST':str(pathlib.Path('dist/Dispensa/fonte').resolve())})"
blender --background dist/Dispensa/fonte/Dispensa.blend --python-exit-code 1 --python scripts/officina/consegna.py -- dist/Dispensa
blender --background --factory-startup --python-exit-code 1 --python scripts/officina/occlusione.py -- dist/Dispensa/fonte/dispensa.js dist/Dispensa/dispensa.js
```

Il browser carica la versione finale da `assets/dispensa.js`. La numerazione segue `FOOD` in `src/sistemi/Dispensa.js`. Le prime quindici posizioni del catalogo generale restano riservate all’Officina.
