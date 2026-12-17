# Officina di Luco

I 15 modelli di fantasia sono costruiti in Blender. Ogni oggetto del catalogo è un esterno artistico nelle coordinate del gioco. Il file sorgente raggruppa i componenti grafici per raccolta e conserva la camera dello studio. La scomposizione consente di modificare pose, colori e animazione.

## Esportazione GLB

Dalla radice del progetto, con Node e le dipendenze di sviluppo installate, esegui

```sh
node scripts/officina/esporta.mjs dist/Officina/GLB
```

L’esportatore legge l’archivio usato dal gioco e produce un GLB statico per ciascuna voce. Integra la patina nei colori dei vertici. Ogni file passa attraverso glTF Validator prima della scrittura. L’aspetto in altri programmi varia con luce e gestione del colore.

## Rigenerazione da Blender

Il gioco distribuito e i test Node usano direttamente `assets/officina.js`. Per lavorare sulla sorgente, usa una cartella di destinazione dedicata. Il seguente esempio presuppone il comando `blender` nel PATH e l’esecuzione dalla radice del repository. Il passaggio di consegna salva la scena e renderizza una tavola con Cycles.

```sh
blender --background --factory-startup --python-exit-code 1 --python-expr "import runpy,pathlib; runpy.run_path('scripts/officina/officina.py',init_globals={'DEST':str(pathlib.Path('dist/Officina/fonte').resolve())})"
blender --background dist/Officina/fonte/Officina.blend --python-exit-code 1 --python scripts/officina/consegna.py -- dist/Officina
blender --background --factory-startup --python-exit-code 1 --python scripts/officina/occlusione.py -- dist/Officina/fonte/officina.js dist/Officina/officina.js
```

Per utilizzare le famiglie del catalogo colloca le versioni TTF di Barlow Condensed e IBM Plex Mono sotto `dist/Officina`, rispettivamente come `barlow-condensed.ttf` e `ibm-plex-mono.ttf`. Se mancano, Blender usa il carattere predefinito. Conserva le licenze OFL quando distribuisci i caratteri.

Per aggiornare il gioco, sostituisci l’archivio in `assets` con il file finale `dist/Officina/officina.js`, che comprende l’occlusione. Esegui `npm run build` e `npm test`, quindi rigenera i GLB. L’ordine di `src/catalogo.js` conserva l’associazione con i salvataggi. Le dimensioni della tavola, l’inquadratura e i materiali del gioco sono gestiti separatamente.

## Dispensa · Mugello Warfare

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
