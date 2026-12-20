# Ripetere le misure di Luco

Esegui i comandi dalla radice del progetto con Node 24 e Google Chrome. Per indicare un eseguibile diverso imposta `CHROME_BIN`. Prima installa le dipendenze con `npm ci`. Chiudi gli altri giochi, lascia il computer collegato all’alimentazione e mantieni le stesse impostazioni di sistema fra le prove. Controlla il nome della GPU in `freddo.json`. Un renderer software falserebbe il confronto con un chip grafico.

| Comando | Carico |
| --- | --- |
| `npm run benchmark:mobile -- dist/campioni 26` | Quattro profili, due scene da 26 secondi ciascuna |
| `npm run benchmark -- --breve` | Tre scene di 2,2 s, utili per controllare che la raccolta dei dati funzioni |
| `npm run benchmark` | Dieci scene, prima senza il limite di Chrome, poi col ritmo normale del browser |
| `npm run benchmark -- --durata` | Le dieci scene in entrambe le modalità più almeno 30 minuti continuativi nella stanza a otto |
| `npm run test:campi` | 31 punti di vista. Confronta gli stessi pixel HDR prima e dopo il ritaglio per la camera e le due mappe d’ombra |
| `npm run test:festa -- 8` | Otto browser sulla stessa macchina, mira dal tetto e lancio simultaneo di un compagno. Richiede molta memoria |

## Confronto desktop e mobile

[portatili.mjs](portatili.mjs) genera otto misure in sequenza su un computer. Alto usa 1440 × 810 a DPR 1. Per Mobile Low, Medium e High, Chrome emula uno schermo Android orizzontale di 844 × 390 punti a DPR 2,5 con multitocco. CPU e GPU rimangono quelle del computer. La prova non misura temperatura, batteria o velocità di un telefono fisico.

- **Valeri** fa camminare il giocatore con attacco automatico durante l’inizio di una partita.
- **Assedio** muove la visuale al minuto 14 con 200 avversari, protezione attiva e fuoco automatico spento.
- Dopo 4,1 s di assestamento il test misura gli intervalli tra le chiamate di disegno del motore. Le frequenze rappresentano i fotogrammi disegnati. Il tempo di CPU di una chiamata non misura direttamente il tempo della GPU. Controlla anche il 95° percentile in millisecondi e la risoluzione realmente impiegata.
- La destinazione contiene `sistema.json`, `riepilogo.json`, un'immagine e i dati per ogni coppia di scena e profilo. Il secondo argomento accetta durate da 5 a 40 secondi.

## Banco desktop e rete

Il banco costruisce una versione strumentata che si collega al server locale. Le funzioni di laboratorio restano escluse dalla versione giocabile. Entrambe le passate usano Alto a 1.920 × 1.080 senza risoluzione dinamica, ciascuna con un profilo temporaneo nuovo. La seconda segue il ritmo di Chrome, che può cambiare a seconda del sistema. Le misure del primo avvio e del riavvio con cache includono avvio degli script, preparazione del paese e attesa del menu. Per i tempi di rete reali occorre ripetere la visita di produzione.

La prova completa dedica 2,3 s di assestamento a ciascuna scena e poi misura 11 s. L’evento del Lanciamortadelle occupa 5,5 s. Per l’online un browser gioca con altri sette partecipanti di rete attivi. Il server imposta l’ondata 20 con Specchio, temporale e cento avversari mantenuti in campo. Il banco aggiunge anche una prova del solo server, con 90 passi di riscaldamento e 600 misurati per configurazione. I tempi locali non stimano la latenza su Internet.

## Leggere i risultati

Ogni esecuzione scrive in una nuova cartella `dist/misure/<data UTC>/`. La cartella contiene i dati della macchina, i risultati del server, le sottocartelle `libero` e `sincronizzato`. In ciascuna ci sono le immagini, i dati grezzi, `versione.json` con browser e revisione, `risultati.csv` e `dati.json`. La prova lunga aggiunge i campioni di circa dieci secondi in `lunga.jsonl` e `durata.csv`.

- Si esclude il primo intervallo di ogni scena. **fps** è 1.000 diviso per il tempo medio in millisecondi. **low** è 1.000 diviso per il tempo medio dell’1% dei fotogrammi più lenti, arrotondando per eccesso il numero dei campioni.
- **slow33** e **slow50** contano gli intervalli oltre 33 e 50 ms. Il secondo gruppo è compreso nel primo. **P95** e **P99** sono tempi di fotogramma in ms.
- **draw** e **tri** includono le passate accessorie. L’aggregato pesa ogni scenario allo stesso modo ed esclude il menu. Per i ritardi si sommano gli episodi e per la memoria si riporta il picco.
- **process** è il massimo campionato del processo di rendering in MiB, ricavato con `ps` dove disponibile. **peak** riguarda lo heap JavaScript. **memory** stima texture e buffer in MiB, inclusi i livelli delle texture compresse. Le tre misure si sovrappongono e non vanno sommate. I campi GPU vuoti indicano che il driver non espone i timer richiesti.
- **req** conta le richieste HTTP in gioco e **link** i collegamenti di programmi WebGL. **up** e **down** sono il traffico applicativo in kB/s. **KB** in `server.csv` è il totale al secondo verso la squadra.

Per confrontare due versioni usa la stessa macchina e lo stesso browser, con rete, risoluzione e scena equivalenti. Confronta separatamente i due regimi. Eventuali scatti del browser durante una cattura o una variazione della frequenza del chip possono influire in particolare sui valori estremi.
