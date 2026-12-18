# Luco 17 · Le botteghe di Luco

**Call of Stefanino 0.12.0 · protocollo 27**. Checkpoint locale sul ramo `locale/luco-chicche-armeria`, a partire da `25a66b7`. Il sito pubblico e il repository remoto restano alla versione precedente.

## Avvio

Nella cartella della consegna apri **Indice.html** per le anteprime oppure **Gioca.html** per la partita in solitaria. L’HTML autonomo contiene il gioco e le risorse. Funziona senza rete in Chrome con WebGL 2. Lascia il file nella stessa posizione se vuoi ritrovare i progressi.

Per le stanze locali estrai **Sorgenti.zip**. Dal terminale nella cartella `Call-of-Stefanino`, con Node.js 24 e accesso al registro npm per la prima installazione, esegui

```sh
npm ci
npm run dev
```

Apri [il gioco sullo stesso computer](http://127.0.0.1:8798/) e scegli **Cooperativa**. Crea una stanza e usa il codice nella seconda finestra. Per provare profili indipendenti usa due profili del browser distinti. Con le impostazioni predefinite il server accetta connessioni dal computer su cui è avviato. Il file autonomo e il sito locale hanno archivi separati. Client e server devono usare la stessa versione del protocollo.

## Menu e comandi

**Gioca** entra nell’esplorazione. **Zombie** inizia la sopravvivenza. **Ore piccole** parte alle tre dal Valeri. La voce **Cooperativa** conserva gestione della squadra, codici e voce. Il panorama usa la scena di Luco in tempo reale. In modalità movimento ridotto la visuale del menu resta ferma. L’audio parte solo dopo un gesto.

Usa le frecce e Invio per scegliere, Esc per tornare e G per la guida. Su controller standard puoi usare la croce direzionale, conferma e indietro. La guida mostra le associazioni correnti, il saldo e il percorso delle botteghe. Le prove su schermi piccoli riguardano i menu, la vetrina e gli sportelli. Per l’azione in prima persona consiglio mouse e tastiera.

## Il primo acquisto

1. Scegli **Gioca**. Premi **M**, apri **Botteghe** e raggiungi **Carte di Luco**. Entra con **W** e premi **F** davanti al cofanetto a sinistra del torchio. Ritira i **120 fiorini** una volta per profilo.
2. Chiudi con **Esc** e torna alla mappa. Raggiungi **Il Cambio**, entra e usa **F** alla cassa accanto alla bici. In esplorazione la mappa porta alla soglia. Di notte indica soltanto la destinazione.
3. Scegli **Tortello del Mugello** e conferma la spesa di **75 fiorini**. Restano **45**. Una ricetta già sbloccata è gratuita. Una ricetta acquistata risulta posseduta.
4. Premi **Equipaggia per il giorno**. La scelta vale dalla prossima esplorazione. La partita in corso conserva lo zaino. Le ondate e la squadra continuano a usare le rispettive regole.

| Ricetta | Fiorini |
|---|---:|
| Sparacantucci | 55 |
| Mattarello della nonna | 65 |
| Tortello del Mugello | 75 |
| Fiasco del Chianti | 90 |
| Il Tornio del Poiana | 110 |
| Cinghiale Catalitico Euro 6 | 130 |
| BUT WHY? 🐧 | 150 |
| MEGANAVI-150 | 185 |

La valuta è esclusivamente di gioco. Ogni cimelio nuovo vale **30 fiorini**. Ogni 50 Stefanini guadagnati in totale ne ricavi un altro. Il saldo deriva dalla dote, dagli incassi e da una ricevuta univoca per ricetta. Gli Stefanini della partita restano disponibili.

Il registro `luco.fiorini.1` e il diario vivono nei dati locali del profilo del browser. Non c’è sincronizzazione cloud. Cambiare origine, percorso del file o profilo può rendere il salvataggio inaccessibile. Cancellare i dati del browser o chiudere l’ultima finestra privata può eliminarlo. Dove la scrittura non è disponibile l’acquisto si ferma. Il profilo locale è modificabile da chi controlla il dispositivo e non conferisce vantaggi alla partita condivisa.

Due schede serializzano il controllo della ricevuta e la scrittura con Web Locks. In assenza di Web Locks, una transazione IndexedDB svolge la stessa funzione. Il diario riunisce gli sblocchi e preserva la scelta più recente anche se una vecchia scheda salva automaticamente. Il server verifica le interazioni che modificano la partita e assegna gli oggetti contesi. Non accetta richieste di accredito del profilo o di modifica dello zaino dal negozio.

## Incontri nel paese

La partita estrae **26 possibili incontri e oggetti** da posizioni associate al loro tema. La stanza usa un seme comune. Il sorteggio resta stabile attraversando i settori e non altera quello delle ondate. Il gioco determina la posizione dei passanti da un orologio condiviso. I comandi del laboratorio restano fuori dalla versione consegnata.

- Il **pinguino** ha il 27,5% di probabilità di comparire. Si incammina in salita. Entro nove metri dice «But why?» una sola volta. In **Opzioni** puoi silenziare le voci del paese e mantenere i sottotitoli. Restano il vento, gli insetti e gli stormi visibili. I cinguettii singoli e di gruppo sono stati rimossi.
- **MEGANAVI** ha il 3,2% di probabilità di attraversare il cielo. La nave passa al massimo una volta per partita e non collide. Quando lo scafo entra in vista compare il titolo per cinque secondi, insieme al segnale sonoro. L’evento atmosferico è indipendente dall’attacco della ricetta MEGANAVI-150.
- Il **gatto nero** salta una volta e scappa senza spostare il giocatore. Nei campi puoi incrociare cinghiali, caprioli e lo **Spaventafossi**, una figura originale a blocchi con cappello, mantello e occhi bianchi. Ho evitato di riprodurre Herobrine.
- Cerca il corridore con gli occhiali, la panca con i manubri, il prete, il tornitore e la moto verde ispirata alla Z900. La brochure Flowpay è un omaggio indipendente. Il nome Asa Akira appare soltanto in un cruciverba di fantasia.
- Lo skateboard con il saluto, la gamba di legno, la dogana, il cartello stradale, la sedia, il citofono, il pianoforte e la cartolina hanno oggetti e testi di scena propri. La dogana non tocca il saldo. Tra due usi del piano passano cinque secondi, tra due chiamate al citofono quattordici.
- Con **F** raccogli il cimelio Chris Reeve, la scheda di cioccolato, la custodia illustrata di American Wasteland e il pan di ramerino. Sono ricordi del profilo e non occupano gli slot delle armi.
- L’**idromiele al contrario** cura il 25% della salute massima arrotondato all’intero e si ferma al limite. La bottiglia resta disponibile se sei già in piena salute. Un solo partecipante può berla. Da 38/100 il vincitore della contesa è salito a 63/100, il compagno è rimasto a 38/100. La dose restituisce un quarto della barra senza cancellare il pericolo dopo un errore.

Le riprese di pinguino, nave e gatto usano la camera di prova con arma e gran parte dell’interfaccia nascoste. Il filmato delle botteghe mostra due avvii del file autonomo, con chiusura di Chrome tra le due riprese. I modelli e le voci sono originali. Il pinguino usa una voce inglese sintetica generata localmente con Piper. Le sorgenti sono [LJ Speech](https://keithito.com/LJ-Speech-Dataset/), il [modello inglese](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD) e [Paola per le battute italiane](https://huggingface.co/rhasspy/piper-voices/blob/main/it/it_IT/paola/medium/MODEL_CARD). Nessun estratto da video o film. Lo script `scripts/contrappunti.py` accetta `--why` con un file audio autorizzato al posto del modello inglese.

## Armeria e Blender

Il Pistacchio come arma è stato ritirato dal catalogo, dalle estrazioni e dagli equipaggiamenti. Restano le decorazioni e gli ingredienti. L’ID storico 1 e il numero di banco 01 restano liberi. L’esplorazione nuova parte con Rigatoni d’Assalto e Mitragliatrice a Uvetta. Il vecchio profilo di prova ha conservato record, statistiche degli altri prodotti e altri sblocchi.

**Dispensa_84.blend** è la scena modificabile. I fotogrammi **02–85** sono un indice dei modelli. Passa al **20** per la Mitragliatrice a Uvetta, ID 22. Usa **F12** per il render del solo articolo scelto. Il totale di **2.053.317 triangoli** comprende i ricambi e tutte le 247 parti degli 84 articoli. In gioco si disegna il modello in uso, con versioni semplificate per i compagni e per gli oggetti a terra.

Le matrici nascono in Blender. La costruzione specifica di ogni articolo, le finiture WebGL e le animazioni interattive sono gestite anche da Three.js. Ho usato Blender MCP per il controllo dei dati e la ricostruzione BMesh delle cinque parti dell’Uvetta. La generazione della scena completa e i render Cycles sono stati eseguiti con Blender 5.3.1 in processi separati. La scena aperta dall’utente è rimasta invariata. Le istruzioni per rigenerare tutto sono in `scripts/officina/README.md`.

**Dispensa.html** contiene la vetrina 3D offline e i render. Usa le frecce per scorrere e **/** per cercare. **Articoli.csv** associa i numeri alle ricette. In **Modelli_GLB.zip** ci sono 84 modelli glTF binari statici in metri con colori dei vertici. Escludono le parti visibili soltanto in ricarica e non replicano gli shader interattivi. Il validatore glTF ha restituito zero errori e zero avvisi. La verifica delle geometrie a riposo ha contato **2.012.907 triangoli**.

## Mouse e ritorno alla partita

La protezione segue il gioco, la pausa, la mappa e i cambi di cattura del puntatore. Intercetta il menu contestuale e impedisce che il secondo clic di mira e tiro azioni per errore un comando di pausa appena apparso. Le impostazioni, i campi di testo, la cronologia e il comando Indietro restano utilizzabili.

Ho usato Chrome 159.0.8154.108, con un profilo temporaneo, una pagina neutra e una voce precedente reale nella cronologia. Ho provato destro rilasciato prima del sinistro, destro tenuto durante il sinistro e rilascio incrociato. Ho controllato mira, fuoco, Esc, perdita di focus, riaggancio, cattura negata e Indietro esplicito.

| Superficie | Prima | Ora |
|---|---|---|
| Pagina neutra | 0 su 3 soppressi | 0 su 3 soppressi |
| Gioco con puntatore catturato | Nessun menu generato | Nessun menu generato |
| Pausa appena sganciata | 0 su 3 soppressi | 3 su 3 soppressi |
| Mappa | 0 su 3 soppressi | 3 su 3 soppressi |
| Gioco con cattura negata | Prova aggiunta in seguito | 6 su 6 soppressi |
| Impostazioni | Menu bloccato | Menu disponibile |

In Chrome non ho riprodotto la navigazione accidentale, neppure nella versione precedente. La prova conferma la correzione del menu contestuale e del clic che cade sulla pausa. Resta da verificare il gesto fisico sul computer dove avveniva il problema. [Opera](https://help.opera.com/en/latest/shortcuts/#go-backward-and-forward-through-a-tabs-history-with-rocker-gestures) e [Vivaldi](https://help.vivaldi.com/desktop/shortcuts/rocker-gestures/) documentano un gesto nativo di navigazione con il destro tenuto e un clic sinistro. Il browser può interpretarlo prima che la pagina riceva l’evento. Se succede, usa **Opzioni → Mira con un clic** e rilascia il destro prima di sparare, riassegna **Mira** a un tasto oppure disattiva i gesti combinati nelle impostazioni del browser.

## Misure e prove

Mac con Apple M3 Pro, Node.js 24.16.0 e Chrome in modalità automatizzata. I risultati descrivono questa macchina e questi scenari. Il test con otto finestre simula la contesa per una sola GPU. Nessuna prova fisica su otto computer, controller hardware, telefoni, Safari, Opera o Vivaldi.

- **400 test Node superati**. Con 5.000 semi sono stati estratti tutti i punti di ogni incontro. Il controllo geometrico usa le capsule del gioco, le posizioni possibili e i percorsi a terra. Non certifica la corrispondenza con ogni punto del paese reale.
- **19 formati** del menu. Navigazione da tastiera, tocco emulato, controller standard simulato, voce, guida, vetrina, rotazione del modello, modalità a movimento ridotto e avvio silenzioso.
- **Due browser** con la stessa stanza hanno ricevuto gli stessi 18 incontri nel sorteggio provato. Il gatto ha saltato una volta. Le quattro raccolte e l’idromiele contesi hanno avuto un solo destinatario ciascuno. L’acquisto fatto da un giocatore è rimasto nel suo profilo, senza cambiare gli inventari condivisi.
- **16 prove fra finestre** con uno stesso profilo, otto con Web Locks e otto con IndexedDB. Verificati ritiro, ricette identiche, fondi insufficienti, scrittura da una scheda rimasta indietro e disponibilità di uno sblocco gratuito.
- **Due processi di Chrome, stesso profilo offline**. Acquisto dall’interfaccia e riapertura del file autonomo con 45 fiorini, una dote, una sola ricevuta e il Tortello equipaggiato. Verificati anche il primo avvio e la migrazione da un salvataggio che aveva il Pistacchio selezionato.
- **Nave in vista**. Titolo per 4.997,6 ms. Su 336 fotogrammi rilevati, il 95° percentile degli intervalli passa da 17,8 a 18,0 ms. Il fotogramma più lento all’ingresso dura 17,4 ms. Il lavoro massimo per gli incontri è 2,2 ms. Nessun nuovo collegamento di programmi WebGL al passaggio. La scena completa continua a usare i propri buffer.
- **Otto viste 3D** sullo stesso Mac. Un client in qualità alta, uno media e sei minime. Fra 11,3 e 13,2 FPS per vista. Tutti hanno concordato su scorte, raccolta, porta e tombino. Verificata la rianimazione da parte del secondo giocatore.
- **Una vista e sette partecipanti simulati**. Stessa ondata 20 con temporale, otto torce, cento infetti e il Doppio. La vista 1920 × 1080 in qualità alta ha misurato 59,9 FPS e un 95° percentile di 16,8 ms sui 930 fotogrammi osservati.
- **Quattro client** con rianimazione, invito, due stanze, rinforzi, riconnessione, boss, classifica e rivincita. Verificate anche le cinque botteghe, la gestione dello zaino, la risposta ai colpi e l’audio binaurale con ostacoli.
- **Percorso in esplorazione**. In 624,16 secondi reali ho misurato 3.916,36 metri su 36 settori e 37.280 fotogrammi di simulazione. Dei 21 scavalcamenti, 13 usano l’appoggio, tre il passaggio rapido, tre la salita e due la presa. Zero compenetrazioni o anomalie rilevate dal test. Il percorso automatico ha registrato due mancate prese e una sosta in un angolo, poi ha ripreso il cammino.
- **F9, 108 personaggi**. A 1920 × 1080, il campione di 600 intervalli misurati con `performance.now()` ha dato 60,0 FPS e un 95° percentile di 18,5 ms. È un test separato dal temporale in cooperativa.
- **Produzione locale**. Verificati pagina, download, origini, restrizioni del laboratorio, connessione al server e riapertura autonoma. Il percorso distribuito non espone `window.L`. Il collaudo locale non ha aggiornato Heroku o GitHub.

## Come ripetere i controlli

Dalla radice del sorgente, dopo `npm ci`, usa i comandi in sequenza. Le prove browser usano Chrome e profili temporanei. Ogni build di laboratorio scrive nella cartella `dist`. La prova di produzione prepara anche l’HTML autonomo per i due controlli successivi.

```sh
npm test
npm run test:puntatore
npm run test:menu
npm run test:incontri
npm run test:banchi
npm run test:contrade
npm run test:inventario
npm run test:assalto
npm run test:risposta
npm run test:spazio
npm run test:scenari
npm run test:tempesta
npm run test:cammino
npm run test:produzione
npm run test:browser
npm run test:riapertura
```

Per provare un incontro senza attendere il sorteggio, avvia solo sul computer locale

```sh
node scripts/build.mjs --fast --lab
LUCO_DEV=1 LUCO_LOOPBACK=1 NODE_ENV=development node server.mjs
```

Apri una partita in solitaria su [127.0.0.1](http://127.0.0.1:8798/). Dalla console `L.incontri.lista()` restituisce identificatore, numero di posizioni, presenza e punto attivo. `L.incontri.visita('pinguino', 0)` cerca un seme compatibile e porta al primo punto. Puoi usare anche `'nave'` o `'gatto'`, oppure l’identificatore di un’altra voce dell’elenco. Chiudi il server di prova e usa `npm run dev` per tornare alla versione di gioco.

Per rigenerare la scena Blender e il catalogo segui `scripts/officina/README.md`. La prova delle schede apre la vetrina offline, decodifica e confronta ogni anteprima con il render originale, verifica nome, triangoli e fotogramma, poi controlla ricerca, passaggio dall’ultimo al primo articolo ed esportazione CSV.
