# Mugello Warfare · Verifica della versione 0.3

Le misure qui sotto si riferiscono a Chrome 159 in modalità headless con accelerazione Metal su Apple M3 Pro. Le prove usano la stessa mappa di Luco. Il monitor interno e l’intervallo reale fra due chiamate del browser misurano aspetti diversi della fluidità.

## Build autonoma

Il comando `npm run test:browser` ha aperto l’HTML offline in un profilo nuovo, avviato il gioco, aperto il sottosuolo sulla mappa e lo zaino, poi è rientrato nel menu. Da F9 ha selezionato il Lanciamortadelle e lanciato **Prova 108 infetti**. Dopo la misura ha usato la superarma, verificato cinque carte diverse e selezionato la prima da tastiera.

**60,0 FPS medi con 108 infetti** a 1920 × 1080, ondata 25. In 10 secondi, su 601 intervalli misurati con `performance.now()` a inizio callback, il 95° percentile è stato di **20,0 ms**. Il dato descrive il tempo trascorso fra due esecuzioni nel browser, incluse le variazioni di pianificazione. Il monitor di gioco, basato sui timestamp di `requestAnimationFrame`, in quel momento indicava 60,0 FPS e 16,7 ms al 95° percentile.

## Cinque scenari controllati

La seconda procedura usa una copia strumentata della build per contare gli attori, fissare il carico, registrare i tempi e ripetere i movimenti. Qualità **Bilanciata**, occlusione ambientale attiva, risoluzione dinamica disattivata, 1920 × 1080 effettivi per tutta la prova. Ogni registrazione dura 15 secondi dopo 4,27 secondi di riscaldamento. Il giocatore resta davanti al Valeri, con protezione dai colpi. Nella prova di combattimento il livello è alzato per evitare pause di scelta durante le raffiche.

| Scena | Attivi | In vista¹ | Intervalli | FPS | P95 ms | P99 ms | Max ms | Oltre 25 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Giorno · strada e traffico | 0 | 0 | 900 | 60,0 | 16,7 | 16,8 | 16,8 | 0 |
| Ondata 6 · visuale in movimento | 29–32 | 10–31 | 900 | 60,0 | 16,8 | 16,8 | 16,8 | 0 |
| Ondata 25 · visuale fissa | 108 | 77–96 | 900 | 60,0 | 16,7 | 16,8 | 16,8 | 0 |
| Ondata 25 · rotazione | 108 | 25–99 | 900 | 60,0 | 16,7 | 16,8 | 16,8 | 0 |
| Ondata 22 · raffiche e pioggia viola | 107–108 | 39–93 | 900 | 60,0 | 16,8 | 16,8 | 16,8 | 0 |

¹ Numero di infetti ammessi al disegno, con livello di dettaglio variabile. Il conteggio degli attivi comprende anche gli infetti fuori dall’inquadratura. I due gruppi differiscono perché la simulazione continua quando si volta lo sguardo.

I 4.500 intervalli derivano dai timestamp di `requestAnimationFrame`. I 60 Hz del browser limitano la frequenza osservabile. Queste prove non misurano la latenza del monitor fisico, la velocità di caricamento da rete o le prestazioni su altre GPU. Nelle scene con visuale in movimento il campo visivo oscilla lungo un arco di circa 238°. I controlli non coprono ogni combinazione di luogo, meteo e hardware.

## Controlli funzionali

- **141 test automatici superati** con `npm test`. La suite include movimento, collisioni, percorsi, carte, scoperte, economia, poteri, animazioni, eventi, traffico e formati dei modelli.
- **Partita a velocità normale in Chrome** con mira e input automatizzati, senza forzare ondate o eliminazioni. Dal punto iniziale, il primo boss è stato sconfitto in circa 183 secondi di gioco, con 93 eliminazioni, 109 colpi e cinque scelte di carte. È una prova del ciclo della partita. Il tempo dipende dalla precisione e dalle scelte del giocatore.
- **Simulazione accelerata fino all’ondata 21** con eliminazioni pilotate. Verificati i boss 5, 10, 15 e 20, le ricompense, le scelte speciali, il cambio di fase e la tregua di 45 secondi.
- **Percorsi dell’orda** in Chrome. Almeno uno dei quattro infetti ha raggiunto e attaccato il bersaglio entro 36 secondi simulati in 390 prove sui tetti, 19 sotterranee e 1.021 in superficie. I tre campioni per scala possono ricadere sulla stessa porzione di tetto. Il controllo cerca rifugi irraggiungibili, senza richiedere che ogni variante segua la stessa strada.
- **Esplorazione** con prove di movimento, scivolata, scatto, planata, presa e discesa dalle scale, tombini, finestre, cancelli, saracinesche, lucernari, valvole e ritorno in strada. Verificati i punti d’accesso delle 130 scale e l’interazione con i 38 lucernari.
- **Casse** con verifica delle 360 celle, dei 4.320 candidati stradali e della selezione di 1.080 posizioni a partita. Corrette 489 posizioni in prossimità di oggetti, carreggiate o cambi di pendenza.
- **Profilo** con prove di livelli consecutivi, cambio mano, dieci evoluzioni, vite extra, sconfitta definitiva, ricaricamento della pagina e conservazione delle scoperte. F9 isola i record dalle prove.
- **Tre botteghe** con acquisto delle 22 offerte, controllo dei prezzi e degli effetti, volo e scadenza dell’Ape. Provati i dodici modificatori delle ondate, i dieci eventi di paese e i sei tipi di sorvolo.
- **Traffico** con 15 simulazioni di 270 secondi a 20 Hz. Nessuna sovrapposizione rilevata tra i veicoli simulati. Controllati 118.557 ingombri campionati rispetto agli ostacoli statici. In alcuni incroci si formano code.
- **Dispensa** con prove dei 20 oggetti, della mira, dei gesti specifici, delle reazioni localizzate degli infetti, del trascinamento e delle cadute. Un’esplosione ha eliminato 108 infetti comuni. In una seconda prova il boss è sopravvissuto con circa otto secondi di stordimento. I 20 file GLB sono passati nel validatore glTF con zero errori e zero avvisi.

## Come ripetere la prova

Installa le dipendenze con Node 24 e compila dalla cartella del progetto.

```sh
npm ci
npm test
npm run build
npm run test:browser
```

Per la prova manuale apri il gioco, premi **F9** e seleziona **Prova 108 infetti**. Per i primi 60 secondi puoi osservare il monitor dall’inizio dell’ondata 25 senza subire danni. Confronta risoluzione, FPS e P95 nella stessa inquadratura. Per confronti a risoluzione fissa disattiva la risoluzione dinamica nelle impostazioni.

Le prove sul dispositivo di sviluppo lasciano da verificare altri browser, hardware di fascia media, vibrazione su controller fisico e resa delle voci installate. I [limiti dell’ambiente e della simulazione](MUGELLO-WARFARE.md#limiti-della-simulazione) sono indicati nelle note di versione.
