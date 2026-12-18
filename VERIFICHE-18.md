# Luco 18 · Officina DISPENSA™

**Call of Stefanino 0.13.0 · protocollo 27**. Dal menu principale, premi **F9** e poi **Studio DISPENSA™ 3D**. Usa **Esc** per tornare al pannello. La scorciatoia è disponibile anche nella copia per giocatore singolo. Se passi direttamente dalla versione 16, ricarica le vecchie schede prima di creare una stanza.

## Registro

Il [rilievo iniziale](scripts/officina/rilievi.json) e le [osservazioni sulle immagini](scripts/officina/giudizi.json) riguardano i numeri dal 02 all’85 inclusi. Il numero ritirato 01 rimane libero. Le varianti di etichetta condividono forma e animazione. Il catalogo comprende i 20 prodotti della Compagnia.

| Profilo | Triangoli totali per gli 84 modelli |
|---|---:|
| Studio | 3.842.466 |
| Prima persona | 2.075.984 |
| Compagno vicino | 418.388 |
| Compagno a media distanza | 177.175 |
| Compagno lontano | 101.691 |
| A terra | 121.472 |
| Icona | 520.707 |

I totali includono i ricambi. In gioco la selezione avviene per oggetto, distanza e visibilità. Prima del lavoro i modelli in soggettiva totalizzavano 2.053.317 triangoli. Il peso maggiore dei dettagli è concentrato nell'ispezione a pieno schermo.

## Controlli

- Le forme importate e quelle procedurali passano dallo stesso costruttore. In Blender sono state rigenerate le matrici ricorrenti, le forme organiche e la disposizione per gravità dei 192, 96 o 48 acini. Le tessere PBR derivano da lavorazioni procedurali e dai materiali [CC0](https://polyhaven.com/license) [Fine Grained Wood](https://polyhaven.com/a/fine_grained_wood), [Oak Veneer 02](https://polyhaven.com/a/oak_veneer_02) e [Galvanized Sheet Metal](https://polyhaven.com/a/galvanized_sheet_metal).
- **588 profili**. La verifica su vertici, indici e normali ha riscontrato zero triangoli degeneri, facce ripetute, normali nulle o discordanti secondo la soglia dello script, duplicati a parità di attributi o bordi con più di due facce. Esistono bordi aperti di stampe e cuciture. Le unioni tra solidi, gli innesti e i contatti intenzionali vengono conservati.
- [Blender BVH](scripts/officina/riscontro.py) misura i contatti e le distanze. Le correzioni comprendono 293 appoggi e 812 spostamenti di separazione. Le due metà dei Doppi restano distinte. I chicchi nella tramoggia mantengono distanze individuali. Sugli altri modelli le distanze statiche rilevate fra isole e appoggi rimangono sotto 1 mm. Le scorte fuori campo sono escluse.
- Il [controllo interno alle isole](scripts/officina/serie18/ripiegamenti.py) ha isolato 416 segnalazioni in lavorazione. La prova finale con soglia di 0,025 mm non ne ha trovate. [Controllo delle superfici](scripts/officina/complanari.mjs) senza coppie di facce concordi sovrapposte secondo il criterio implementato. Le prove dipendono dal campionamento e non costituiscono una garanzia di assenza di qualsiasi intersezione.
- Il file Blender riaperto e verificato contiene 84 oggetti radice, 255 gruppi, 93 immagini e 84 inquadrature. Il gioco usa l'occlusione calcolata su 494 gruppi di studio e prima persona. L'esportazione GLB conserva gli snodi e include i materiali. Le animazioni e i materiali dinamici di gioco restano nel runtime.
- [Proiezione](scripts/officina/inquadrature.mjs) e [contatto con i guanti](scripts/officina/guanti.mjs) esaminano le pose anche a 0,25×. Il contatto è misurato su un campo di distanze discretizzato. Guanto morbido e cibi deformabili ammettono una leggera compressione locale. Il braccio può attraversare il punto di mira nei fendenti. La valutazione artistica è interna e basata su render e scatti di gioco.
- Le ombre diurne e serali vengono compilate prima della partita. Il test a qualità Media ha provato due giri degli 84 articoli, compreso lo svuotamento della cache, senza nuovi collegamenti grafici o richieste di asset. Lo studio ha attraversato 588 combinazioni di articolo e illuminazione.

## Ripetere i test

Esegui i comandi con Node 24 e Chrome installati, uno per volta, nella cartella del progetto. Il test di produzione rigenera anche la versione per giocatore singolo.

```sh
npm ci
npm test
npm run test:studio
npm run test:video
npm run test:produzione
```

Per le misure del server e del client usa `npm run benchmark` a macchina libera. Per rigenerare gli asset vedi il [banco Blender](scripts/officina/README.md). Gli strumenti per le prove di sviluppo funzionano su loopback e non sono necessari per usare il visore di produzione.
