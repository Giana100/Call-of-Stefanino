# I Boscaioli in Blender

Il gioco e la guida leggono le risorse compresse in `assets/boscaioli`. Per modificare i modelli, apri il file di lavoro oppure rigenera la scena da questi sorgenti con Blender 5.3.1. Le misure sono in metri. Le caratteristiche tratte dalle immagini sono parametrizzate a mano in [schede.py](schede.py).

## Verifica della scena

Dalla radice del repository, con l’eseguibile `blender` disponibile nel terminale, genera una copia in `dist/modelli` e riaprila per controllare rig, pesi e movimento.

```sh
blender -b --factory-startup --python-exit-code 1 --python scripts/boscaioli/atelier.py -- --archivio --dest dist/modelli
blender -b --factory-startup --disable-autoexec dist/modelli/I_Boscaioli.blend --python-exit-code 1 --python scripts/boscaioli/verifica.py
```

Nel file, seleziona lo scheletro del personaggio e scegli una delle sue azioni nell’editor azioni di Blender. Per ogni scheletro esistono tre mesh figlie. Mantieni visibile un solo livello di dettaglio per volta. Il cane ha un ciclo di corsa dedicato. Le azioni sono in [azioni.py](azioni.py) e [cane.py](cane.py).

## Aggiornamento del gioco

Crea i ritratti dal modello in Blender. Il secondo comando riconfeziona i due archivi delle geometrie e verifica la decodifica Meshopt. Il terzo ricostruisce la guida e i CSV. Per aggiornare il sito esegui infine `npm run build`.

```sh
blender -b --factory-startup --python-exit-code 1 --python scripts/boscaioli/atelier.py -- --foto busto --lato 420 --gradi 9 --campioni 16 --dest dist/modelli/ritratti
node scripts/boscaioli/prepara.mjs dist/modelli
npm run guida -- dist/taccuino
```

Il secondo argomento opzionale di `prepara.mjs` indica una cartella locale di riferimenti da confrontare con le schede. L’inventario risultante rimane nella cartella dei modelli. Non occorrono le immagini originali per rigenerare le risorse da queste schede.

[Nomi.js](../../src/boscaioli/Nomi.js) contiene passiva, rarità, frasi e vincoli di ingaggio. Gli identificativi tengono distinti i ruoli omonimi. [Specialita.js](../../src/boscaioli/Specialita.js) governa gli effetti. Per modificare le battute vocali consulta [voci.py](voci.py) e [il generatore originale](../battute.py). La voce Piper viene verificata contro le impronte del modello e della configurazione prima della sintesi.
