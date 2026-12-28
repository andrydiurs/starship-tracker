# Starship Tracker (sito statico)

Static site with no build step: `index.html`, `style.css`, `app.js`, `favicon.svg`, `data/tracker.json`.
**All of the content lives in `data/tracker.json`.** For a daily update you only edit that file.

## Running it locally
`app.js` loads the JSON with `fetch`, so you have to serve the folder over HTTP. Opening it as `file://` won't work.

    python3 -m http.server 8000     # then open http://localhost:8000

It works on any static host as is (GitHub Pages, Netlify, …). The only external dependency is Google Fonts, and it's optional: without it the site falls back to system fonts.

## Keys in `tracker.json`
| Key | Contents |
|---|---|
| `ULTIMO_AGGIORNAMENTO` | Text shown in the header, e.g. `"23 ott 2026, 09:10"` (Rome time) |
| `PROSSIMO_VOLO` | Top panel: `volo`, `net`/`netBreve`, `licenzaFaa`/`licenzaBreve`, `netStorico`/`licenzaStorico` (facoltativi), `sito`, `obiettivo`, plus `ship` and `booster` = `{titolo, versione, stato{label,tone}, milestones[{nome, fatto, data, nota, src}]}` (progress bar = completed milestones) |
| `NEWS` | `{data, sez, testo, src, nc?}`, newest first. The first 6 are visible and the rest go under "Notizie precedenti". `sez` = section tag (siti/prototipi/test/lanci) |
| `IN_BREVE` | One summary sentence per section `{siti, prototipi, test, lanci}` |
| `SITI`, `TEST`, `LANCI` | Rows for each tab: a short title and summary (`breve`), longer text for the "dettagli" expander (`note`/`ultimo`), `data`, `src` = source link |
| `VEICOLI` | Prototipi tab: one card per existing Ship or Super Heavy (see format below). Destroyed/expended vehicles and test articles are omitted |
| `NON_CONFERMATI`, `NC_SRC`, `NORMATIVO` | Unconfirmed items and regulatory notes (Siti tab) |
| `VOLI_FUTURI` | Flight 16 / Flight 15 cards in the Lanci tab: `{titolo, aperto, proprieta[{label,value,badge?}], fonti[], dettagli?}` |
| `LEGENDE`, `NOTA_PROTOTIPI` | Status legends and the note for the Prototipi tab |
| `FONTI` | Main sources (footer) |
| `X_POSTS` | "Dal mondo X" posts for each section (see below) |

### Conventions
- **Dates:** short Italian format (`"23 ott"`, `"9-10 set"`). Times are always Rome time.
- **Unconfirmed:** `"nc": true` on an item shows it greyed out with a "non confermato" badge.
- **Sources (`src`):** `{ "label": "NSF, 18 ott", "url": "https://..." }`.
- Status colours (`stato`, `esito`) are mapped in `app.js`: Pronto/Completato = green, In test/In attesa/In corso = blue, Anomalia = amber, In costruzione/Ritirato = grey.

### `PROSSIMO_VOLO`: riquadri compatti (dal 18 dic 2026)

I tre riquadri in cima alla home (Data NET, Licenza FAA, Tappe pre-volo) devono mostrare solo lo stato attuale, leggibile a colpo d'occhio:

- `netBreve` e `licenzaBreve`: valore breve (es. `"20 dic, 22:00–23:15"`, `"Modifica Rev. 11.0"`), senza parentesi lunghe.
- `net` e `licenzaFaa`: al massimo 1-2 righe brevi con lo stato di oggi. **Non aggiungere mai** «Aggiornamento GG mmm: …» in coda al testo esistente: sostituire il testo con lo stato aggiornato. La cronologia dei giorni precedenti va, se utile, in `netStorico` / `licenzaStorico`, che `app.js` mostra in un `<details>` «Storico data e licenza» chiuso di default sotto le tappe. Evitare anche nelle note delle `milestones` di accodare aggiornamenti giorno per giorno.
- `data/tracker.json` viene caricato con `?v=<timestamp>` e `cache: "no-store"`, quindi il browser prende sempre i dati nuovi.

### `VEICOLI` (sezione Prototipi)

Solo i veicoli **ancora esistenti**: Ship e Super Heavy (Booster). Niente test article (es. S43.1) e niente prototipi distrutti, spesi o persi in mare. La chiave resta `VEICOLI`; ogni scheda è un oggetto:

L'ordine in pagina lo calcola `app.js` (`ordinaVeicoli`), così resta corretto anche se la routine aggiunge schede in fondo all'array: numero di serie decrescente, con i Booster allineati alla Ship della stessa generazione (numero del booster + 20, es. B25 accanto a S45, B24 accanto a S44). A parità di chiave viene prima la Ship, poi il Booster. L'ordine nel JSON non conta. I filtri Ship/Booster usano lo stesso criterio (solo decrescente sul proprio numero). Le date dei test (`prove`) restano cronologiche nel JSON (la routine le aggiunge in coda); `app.js` le mostra in scheda dalla più recente alla più vecchia.

    {
      "serial": "Booster 23",          // nome in scheda
      "tipo": "Booster",               // "Ship" | "Booster" (filtro)
      "versione": "V3",
      "stato": "In test",              // In costruzione | In test | Pronto | In attesa | Ritirato
      "luogo": "Mega Bay 1",
      "luogoNc": true,                 // opzionale: il luogo è non confermato
      "volo": "Flight 16",             // "" se non assegnato
      "voloNc": true,                  // assegnazione non ufficiale (in scheda: «prob.»)
      "volato": false,                 // true = ha già volato quel volo (es. Ship 42 / Flight 15)
      "breve": "…",                    // riassunto sotto l'intestazione
      "note": "…",                     // testo del pulsante «dettagli»
      "data": "26 nov",                // ultimo aggiornamento della scheda (ora di Roma)
      "src": { "label": "…", "url": "https://…" },
      "prove": [                       // in JSON: ordine cronologico (dal più vecchio); in scheda app.js le inverte (più recente in alto)
        {
          "data": "15-17 ott",         // data breve in ora di Roma
          "tipo": "Prova crio estesa (12 h)",
          "luogo": "Massey's",
          "esito": "Completato",       // Completato | Esito non confermato | Esito non comunicato | Anomalia
          "nota": "…",                 // opzionale
          "nc": true,                  // opzionale: voce non confermata
          "src": { "label": "…", "url": "https://…" }
        }
      ]
    }

Nella routine giornaliera: aggiorna `stato`, `luogo`/`luogoNc`, `volo`/`voloNc`, `breve`, `note`, `data` e `src` se cambia la situazione del veicolo; aggiungi una voce in `prove` (in coda, restando in ordine cronologico) per ogni nuovo test, static fire, spin prime o rollout/rollback rilevante, solo con data verificata. Non invertire `prove` nel JSON: in pagina `app.js` mostra le date dalla più recente alla più vecchia al momento del render. Non reinserire veicoli distrutti o test article. La chiave `TEST` resta il registro cronologico di tutte le prove a terra (anche Raptor e pad) e non viene letta dalle schede.

### `X_POSTS`
`{ "siti": [post…], "prototipi": [...], "test": [...], "lanci": [...] }`, where each post is:

    { "id": "2113…", "autore": "@VickiCocks15", "data": "22 ott", "ora": "23:50", "media": "video",
      "testo": "…", "url": "https://x.com/VickiCocks15/status/2113…",
      "immagini": [ { "tipo": "foto"|"video", "url": "https://pbs.twimg.com/media/XXXX.jpg", "w": 1920, "h": 1080 } ] }

Only real posts, with the original `pbs.twimg.com` URL (for videos, the `amplify_video_thumb` frame).
`app.js` builds `?format=jpg&name=small` for the thumbnail and `name=large` for the enlarged view.
If an image doesn't load, a placeholder appears and tapping it opens the post on X.

## Resoconti mensili

Sezione narrativa, un articolo per mese, raggiungibile dal link «Resoconti mensili» in testata.

- `resoconti/index.html`: archivio (legge `data/resoconti/index.json`, mesi dal più recente).
- `resoconti/AAAA-MM.html`: pagina del mese; è il template `resoconti/page.tpl` compilato. Il JS ricava il mese dal nome del file (oppure da `?m=AAAA-MM`).
- `resoconti/resoconti.js` e `resoconti/resoconti.css`: rendering e stile di lettura (si appoggiano a `../style.css`).
- `data/resoconti/AAAA-MM.json`: contenuto del mese.

### Formato di `data/resoconti/AAAA-MM.json`

```json
{
  "id": "2026-10", "mese": "Ottobre 2026", "titolo": "…", "occhiello": "Resoconto mensile",
  "periodo": "1-23 ottobre 2026", "aggiornato": "23 ott 2026, 10:30",
  "nota": "Copre gli eventi dal … (aggiornato al …)", "sommario": "una frase per l'archivio",
  "intro": ["paragrafo", "paragrafo"],
  "sezioni": [
    { "k": "siti|prototipi|test|lanci", "titolo": "Cantieri", "sottotitolo": "…",
      "blocchi": [
        { "p": "Testo con [link](https://…) e **grassetto**" },
        { "x": { "autore": "@utente", "data": "4 ott", "ora": "05:45", "testo": "didascalia in italiano",
                 "url": "https://x.com/…/status/…",
                 "immagini": [ { "tipo": "foto|video", "url": "https://pbs.twimg.com/….jpg", "w": 2048, "h": 1366 } ] } }
      ] }
  ],
  "novembre": { "titolo": "Cosa aspettarsi a …", "blocchi": [ { "p": "…" } ] },
  "fonti": [ { "label": "…", "url": "https://…" } ]
}
```

Il testo viene sottoposto a escape; sono supportati solo `[testo](url)` e `**grassetto**`. Date e orari in ora di Roma.

### Timeline orizzontale (facoltativa)

Se il JSON del mese contiene la chiave `timeline`, `resoconti.js` disegna prima della sezione «Cosa aspettarsi» (id `#timeline`) una timeline orizzontale con corsie (righe) e date (colonne). Campi: `titolo`, `sottotitolo`, `mesi[]`, `corsie[{id,nome,tag}]` (id usati: S42, B22, PAD, S43, B23), `colonne[{d, s?, m, w?}]` (`m` = indice in `mesi`, `w` = larghezza in colonne), `eventi[{d, c, k: test|spost|tappa, t, x?, nc?, tr?, hl?, fonte:{label,url}|{label,ref:"#sezione"}, altre?[]}]`, `avviso`, `nota`. Le fonti devono venire solo dal resoconto, dai report e da `tracker.json`; `~` = data approssimata, `†` (`tr`) = dato dal tracker, `nc` = non confermato (tratteggio).

### Aggiungere un mese

1. Creare `data/resoconti/AAAA-MM.json` nel formato sopra.
2. Aggiungere in cima a `resoconti` in `data/resoconti/index.json` la voce `{ id, mese, titolo, periodo, aggiornato, sommario, copertina, stato }` (`copertina` = URL pbs.twimg.com; `stato` facoltativo, es. «in corso»; toglierlo al mese chiuso).
3. Creare la pagina: copiare `resoconti/2026-10.html` in `resoconti/AAAA-MM.html` e aggiornare `<title>` e le descrizioni (il contenuto arriva dal JSON).
4. Provare in locale con `python3 -m http.server` e pubblicare su `main`.

### Cache

- I dati JSON (`data/tracker.json`, `data/resoconti/*.json`) sono letti con `fetch(..., { cache: "no-cache" })`: l'aggiornamento quotidiano basta modificarli, non serve altro.
- CSS e JS sono richiamati con `?v=AAAAMMGG<lettera>` (es. `style.css?v=20261027a`) in `index.html`, `resoconti/page.tpl`, nelle pagine dei mesi, in `dati/index.html` e in `raptor/index.html`. Quando si modifica CSS o JS, aumentare la versione in tutti questi file.
- `nav.js` disegna il menù delle pagine (Tracker, Prossimo volo, Voli passati, Raptor, Resoconti, Dati SpaceX, Infrastrutture IA) su tutte le pagine. Da 960px è una colonna a sinistra; sotto, un pulsante «Menù». La voce della pagina corrente ha `aria-current="page"`.
- Tutte le icone SVG inline hanno `width`/`height` espliciti, così restano piccole anche con un CSS vecchio o assente.

## Raptor (`raptor/`)

Scheda sul motore, aperta dal menù «Raptor» (colonna a sinistra, o tendina «Menù» su schermi stretti).

- `raptor/index.html`: descrizione, schema del ciclo, schede Raptor 1–4 con la spinta in evidenza. Sul Raptor 3 la barra a colori elenca le dichiarazioni (269, 280, 250, ~230 t).
- `raptor/raptor.css`, `raptor/flow.css`, `raptor/flow.js`: pagina e controlli schema statico ↔ GIF.
- `raptor/assets/`: tavola SVG e GIF originali di Rivoluzione Spaziale, disegno non modificato, licenza CC BY 4.0 (`ATTRIBUTION.txt`). Non ripubblicare il testo di quell'articolo.

Le spinte in pagina sono dichiarazioni pubbliche, con fonte. Non sono dati certificati di ingegneria.

## Dati SpaceX (`dati/`)

Pagina con grafici e tabelle costruiti dal file Excel di Master Dati (`SpaceX_aggiornato.xlsx`).

- `dati/index.html`, `dati/dati.css`, `dati/dati.js`: pagina, stile e logica (grafici con Chart.js da CDN, tabelle con ricerca, filtri e ordinamento).
- `data/spacex.json`: dati generati, **non modificarlo a mano**.
- `tools/xlsx_to_json.py`: convertitore. Legge il file Excel (solo lettura, valori calcolati) e riscrive il JSON. Non aggiunge né stima numeri: copia solo ciò che è nel file.

Per aggiornare dopo una nuova versione del file Excel:

```bash
python3 -m pip install openpyxl          # una volta sola
python3 tools/xlsx_to_json.py /percorso/SpaceX_aggiornato.xlsx --out data/spacex.json
```

Il convertitore stampa eventuali avvisi (es. nomi di missione diversi tra fogli); finiscono anche in `meta.avvisi` e sono mostrati nella scheda «Archivio» della pagina. La data «Dati aggiornati al» viene dal foglio «Modifiche».

Grafici e tabelle sono descritti negli array `CHARTS` e `TABLES` in `dati/dati.js`: per aggiungerne uno basta una nuova voce con `id`, `tab`, `title` e una funzione `build`.

## Voli passati

- `voli/` è la pagina dei voli di prova già fatti (IFT-1 … ultimo volo): per ognuno una breve descrizione con curiosità, obiettivi e risultato con icone per singolo obiettivo, veicoli, fonte e almeno un video di @SpaceX su X. Non c'è un giudizio complessivo di successo o fallimento.
- I dati stanno in `data/voli.json`. Per aggiungere un volo si aggiunge un oggetto in fondo a `voli` (stessi campi degli altri). Ogni video è l'id di un post di @SpaceX con la sua miniatura `pbs.twimg.com`.
- Le miniature sono leggere; l'incorporamento ufficiale di X (`widgets.js`) si carica solo quando si tocca una miniatura.

## Prossimo volo (`prossimo-volo/`)

- Pagina dedicata al prossimo volo (ora Flight 15, B22 + S42): due conti alla rovescia (decollo e cattura della Ship), schede di Super Heavy e Ship con render ufficiali SpaceX (`prossimo-volo/assets/*.webp`, fotogrammi dei video V3 di spacex.com/vehicles/starship) e timeline con stati fatto / in corso / prossimo calcolati sull'orologio. Orari sempre in ora di Roma via `Intl`.
- Tutti i dati in `data/volo-prossimo.json`. **Per uno slittamento basta cambiare `decollo_utc`** (ISO UTC, apertura della finestra) e, se serve, `riserva_utc`, `faa_fine_utc`, `stato_testo` e `aggiornato`. Gli eventi (`eventi`) sono secondi rispetto a T-0 dalla timeline ufficiale SpaceX (negativi = conto alla rovescia a terra); `v` è `pre`, `booster`, `ship` o `both`. La cattura della Ship è l'evento `s_catch`, quella del booster `b_catch`. `accensioni` e `rientro` (intervalli in secondi) accendono il bagliore dei motori e del rientro sulle immagini.
- Test: `?t=T-600`, `?t=T+400` (o `T%2B400`), `?t=T+21:40:00`, oppure `?t=2026-11-14T20:00:00Z`; `&speed=60` accelera l'orologio.

## Infrastrutture IA (`ia/`)

Sezione aggiunta il 28 dic 2026 su richiesta di Andrea: i grandi cantieri delle infrastrutture per l'intelligenza artificiale (xAI/SpaceX e Colossus, Stargate di OpenAI/Oracle/SoftBank, hyperscaler come Meta, Microsoft, Amazon, Google, CoreWeave, e i data center orbitali Starmind) e gli accordi stipulati.

- `ia/index.html`, `ia/ia.js`, `ia/ia.css`: due viste con linguette, **Cantieri IA** (filtro per operatore) e **Accordi stipulati** (filtri per categoria e per parte). `#accordi` apre direttamente la seconda vista.
- Dati in `data/ia.json`, letti con `fetch(..., { cache: "no-cache" })`.

### Formato di `data/ia.json`

| Chiave | Contenuto |
|---|---|
| `ultimoAggiornamento` | Testo in alto, es. `"28 dic 2026, 22:55"` (ora di Roma) |
| `intro` | Frase di presentazione sotto il titolo |
| `cantieri` | `{ id, nome, operatore, luogo, stato, capacita, breve, dettagli, data, nc, src: { label, url }, altreFonti?: [{ label, url }] }` |
| `accordi` | `{ id, titolo, parti, categoria, valore, breve, dettagli, data, nc, src: { label, url }, altreFonti?: [{ label, url }] }` |

- `id`: breve, univoco, usato come ancora (`ia/#id`).
- `operatore`: usato per il filtro; scrivere sempre lo stesso nome per lo stesso operatore (es. `"SpaceX (xAI)"`, `"OpenAI / Oracle (Stargate)"`).
- `parti`: elenco separato da virgole (es. `"Microsoft, Constellation Energy"`); ogni nome diventa un filtro.
- `categoria`: `Energia`, `Calcolo e Cloud`, `Joint venture` o `Chip e Hardware`.
- `stato`: il colore del badge dipende dall'inizio del testo: «Operativo…» verde, «In costruzione…» blu, «Autorizzato…»/«Approvato…» ambra, altro grigio.
- `data`: data breve italiana del fatto o della fonte (`"17 dic 2026"`, `"mag 2026"`).
- `nc: true`: mostra il badge «non confermato».
- Per aggiornare una voce si sostituisce lo stato attuale in `breve`/`stato`/`capacita` e si aggiorna `src`; non inventare numeri o URL.
