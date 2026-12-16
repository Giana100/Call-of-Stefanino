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
| level, effetti, audio | Oggetti interattivi, ambiente, bersagli, effetti e audio |

## Verifiche

49 test Node coprono il controller a 30, 60 e 120 Hz, la validazione Khronos dell’asset, il caricamento da rete, la navigazione e le intersezioni con gli ostacoli. In una prova di 31 s nel browser integrato di macOS, profilo Bilanciata, viewport 1920 × 1080 e buffer 1813 × 1020, il contatore ha registrato 119,5 FPS medi su 3.544 intervalli con P95 di 9,0 ms. Una seconda prova di 55 s con profilo Alta, viewport 1280 × 720 e buffer finale 1792 × 1007 ha registrato 119,1 FPS medi su 6.391 intervalli. Sono intervalli di requestAnimationFrame dopo il riscaldamento e con pause escluse. La misura dipende da dispositivo, scena e impostazioni. Per ripeterla selezionare **Impostazioni → Video → Mostra prestazioni**. Il test ha usato anche le associazioni da tastiera per tiro continuo e mira, poiché il browser integrato non ha concesso Pointer Lock.

## Crediti

Vedi [fonti e attribuzioni del modello](assets/crediti.txt) e [licenza Three.js](THREE-LICENSE.txt). Dati derivati © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), inclusi in [assets/dati](assets/dati). Font Barlow, Barlow Condensed e IBM Plex Mono sotto licenza OFL inclusa nell’HTML. Il codice e i modelli del gioco sono originali. Le fotografie di Maps, Earth e Street View non sono incorporate.
