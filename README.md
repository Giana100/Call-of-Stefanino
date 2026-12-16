# Call of Stefanino

FPS originale per browser desktop ambientato a Luco di Mugello. Si parte davanti al Bar Pizzeria Valeri. Il paese è esplorabile liberamente, con cinque bersagli sportivi facoltativi nel piazzale oltre la strada.

[Gioca su Heroku](https://cod-fainiwarfare-c44912e1e736.herokuapp.com/) · [Scarica l’HTML offline](https://cod-fainiwarfare-c44912e1e736.herokuapp.com/download)

## Prima partita

Personalizza l’operatore, trascina il personaggio per ruotarlo e usa la rotella per avvicinare il volto. Premi **Entra a Luco**. Avvicinati alla porta centrale del bar e premi **F** per entrare. La mappa **M** collega Valeri, Bar Jimmy e bersagli. Il menu **Esc** permette di modificare il profilo senza perdere la sessione.

| Comandi iniziali | Funzione |
|---|---|
| WASD e mouse | Movimento e visuale |
| Maiusc sinistro | Sprint in avanti |
| Spazio | Salto o scavalcamento se il passaggio è libero |
| C, Ctrl sinistro | Accovacciato, prono |
| Mouse sinistro, destro | Tiro, mira |
| R, 1, 2 | Ricarica, Lume 07, Vela 02 |
| F, M, Esc | Interazione, mappa, pausa |

Quando il blocco del puntatore non è disponibile, le frecce consentono una rotazione continua. In Impostazioni si possono rimappare tasti e pulsanti, attivare la mira a interruttore, regolare visuale, suoni, oscillazione e qualità video. Le preferenze e l’operatore si salvano in locale per origine. L’HTML offline non richiede un server. Il browser deve supportare WebGL 2 e DecompressionStream.

Sul server di gioco il modello di Luco pesa 26,9 MB. Il primo accesso mostra la percentuale ricevuta. Il browser scarica i 26 blocchi in gruppi di massimo quattro, riutilizza i blocchi già in cache e ritenta i singoli trasferimenti interrotti. È possibile personalizzare il personaggio durante il caricamento. L’HTML offline contiene già tutta la scena.

## Versione 0.1

- Due dispositivi sportivi di fantasia, mani scheletriche animate, celle espulse, particelle e impatti per materiale.
- Collisioni su griglia da 50 cm integrate da ostacoli locali e verifiche sul percorso di scavalcamento. Intersezioni dei colpi sulle superfici principali del modello. Foglie e decorazioni minute sono semplificate.
- Modello HD del territorio con istanze, dettagli regolati per distanza, ombre del sole, riflessi procedurali, illuminazione serale e suoni sintetizzati in Web Audio. Occlusione, bloom e sfocatura richiedono il profilo Bilanciata o Alta su hardware compatibile. Il profilo Alta aggiunge diffusione della luce a schermo.
- L’interno giocabile del Valeri, gli arredi mobili e l’area dei bersagli sono interpretazioni originali per il gioco. L’ingresso avviene con una breve dissolvenza. Il resto del paese è rappresentato dall’esterno. Le facciate combinano riferimenti visivi, cartografia e stime.
- Versione per singolo giocatore, senza combattimento obbligatorio. Nessun dato del personaggio è inviato al server.

## Verifica geografica

Parti dal Valeri e premi **F8**, oppure apri la verifica dal menu di pausa. La simulazione si ferma. Il ritorno ripristina anche l’eventuale interno. Usa **WASD** per muoverti, **Q/E** per la quota, trascina per guardarti intorno e usa la rotella per lo zoom. **V** alterna volo e vista ortografica. **G** mostra la griglia, **F** il reticolo dei triangoli, **C** le collisioni e **M** misura fra due punti. Con **H** riduci i comandi. Puoi cercare un settore come V15, salvare viste in questo browser ed esportare immagini.

Ogni unità è un metro. L’area di 3,60 km² è divisa in 1.440 settori da 50 × 50 m. L’origine locale in EPSG 3003 è E 1.692.132,60553 m, N 4.874.694,63562 m, quota 304 m. X cresce verso est, Z verso sud e Y verso l’alto. Il registro distingue il riscontro visivo mirato su un fronte dal controllo parziale e dalle zone ancora da verificare. Un riscontro mirato riguarda solo il soggetto visibile dalla postazione.

Le classi indicano l’affidabilità dell’elemento selezionato. A riguarda la geometria metrica della sagoma, B la presenza confermata da più viste, C una stima parziale e D una ricostruzione provvisoria. La vernice, l’usura e gli interni sono interpretazioni grafiche. Le misure non hanno valore catastale.

Le correzioni di 178 coperture, i pluviali, le delimitazioni e i dettagli vengono applicati al caricamento. Le superfici e le piante aggiunte in 489 celle arrivano per vicinanza in 68 pacchetti con identificativo basato sul contenuto. L’HTML autonomo incorpora anche questi pacchetti. Gli asset originali e i loro indici rimangono il riferimento per la scena di base.

## Sviluppo

Usare Node.js 24 e npm. Dalla cartella del repository:

```sh
npm ci
npm test
npm run dev
```

Aprire http://127.0.0.1:8798. Il comando `npm run build` genera la pagina web `index.html` e la versione autonoma `dist/Call_of_Stefanino.html`. Su Heroku il Procfile avvia il server Node e la compilazione avviene con lo script heroku-postbuild. Il file compresso `assets/luco.bin` include GLB, griglia di navigazione e mappa. Può essere sostituito usando `node scripts/pack.mjs CARTELLA` con Luco_HD.glb, nav.bin e mappa.png nello stesso formato e sistema di riferimento della scena originale.

| Moduli | Responsabilità |
|---|---|
| main, menu, avatar | Sessione, input, profilo e interfaccia |
| player, viewmodel | Movimento, tiro, transizioni e animazione in prima persona |
| world, cells, res6, luce6 | Caricamento, partizione, materiali, postproduzione e luci |
| geodebug, territorio | Viste di verifica, filtri, misure, caricamento dei settori e visibilità |
| edifici, muri, patina, botteghe, valeri | Correzioni ambientali in scala metrica |
| level, effetti, audio | Oggetti interattivi, ambiente, bersagli, effetti e audio |

## Verifiche

59 test Node coprono il controller a 30, 60 e 120 Hz, il modello glTF, gli asset, gli ostacoli, gli accessi al Valeri, Banco e Poste, lo streaming, i settori e la visibilità in ortografica.

Con la revisione geografica in prova nel browser integrato di macOS, profilo Alta, finestra 1280 × 720 e buffer finale 1792 × 1007, il contatore ha registrato 119,3 FPS medi su 4.654 intervalli, P95 finale 9,6 ms. La misura riguarda una sessione locale dopo il riscaldamento, con pause escluse. Per ripeterla selezionare **Impostazioni → Video → Mostra prestazioni**. Nel browser integrato sono stati usati i comandi da tastiera poiché il blocco del puntatore non era disponibile. I risultati dipendono dalla macchina e dall’area del paese.

## Crediti

Vedi [fonti e attribuzioni del modello](assets/crediti.txt) e [licenza Three.js](THREE-LICENSE.txt). Dati derivati © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), inclusi in [assets/dati](assets/dati). Font Barlow, Barlow Condensed e IBM Plex Mono sotto licenza OFL inclusa nell’HTML. Il codice e i modelli del gioco sono originali. Le fotografie di Maps, Earth e Street View non sono incorporate.
