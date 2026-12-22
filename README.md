# nik0z — portfolio

Sito statico senza dipendenze, cookie o risorse remote. Un piccolo script locale gestisce il tema chiaro/scuro. Node.js 20+ per generare il sito.

## Avvio

### Live Server (Go Live)

Apri questa cartella `portfolio` in VS Code e premi **Go Live** nella barra in basso. La configurazione del progetto serve `dist/` su http://127.0.0.1:5500, così pagine, CSS e immagini hanno la radice corretta. Se Live Server è già attivo, fermalo e riavvialo per applicare le impostazioni. Apri l'indirizzo senza aggiungere `/dist/`.

La cartella `dist/` è già presente e l'anteprima può essere aperta subito. Dopo modifiche a `content/`, `public/` o al generatore, esegui `npm run build`: Live Server aggiorna l'anteprima dei file generati.

### Server Node.js

```sh
npm run dev
```

Apri http://127.0.0.1:4321. Dopo una modifica, riavvia il server per rigenerare. `npm run build` genera `dist/`; `npm test` verifica archivio vuoto, pubblicazione, media, sitemap e ritiro di una bozza. Pubblica solo `dist/`, mai `content/`. Il dominio non è stato modificato.

## Progetti

Copia `content/projects/_modello` in una cartella senza prefisso `_`, ad esempio `content/projects/manifesto`. Modifica `project.json`, aggiungi i media nella stessa cartella. `status` accetta `draft` o `published`: una bozza non genera pagina, media né voce in sitemap. `featured: true` la mostra in home; `order` crescente determina l’ordine. Lo slug deve essere unico, con lettere minuscole, numeri e trattini.

Copertina (oppure `null` per una copertina tipografica):

```json
{"src":"cover.webp","alt":"Descrizione della composizione","width":1600,"height":1200,"caption":"Didascalia facoltativa","variants":[{"src":"cover-800.webp","width":800},{"src":"cover.webp","width":1600}]}
```

Le varianti vanno preparate e caricate: il generatore non ricampiona le immagini. Preferisci WebP/AVIF, dimensioni esplicite e file ottimizzati. `blocks` supporta:

```json
[
  {"type":"text","title":"Il processo","text":"Testo del progetto"},
  {"type":"image","src":"dettaglio.webp","alt":"Dettaglio tipografico"},
  {"type":"gallery","images":[{"src":"a.webp","alt":"Prima applicazione"},{"src":"b.webp","alt":"Seconda applicazione"}]},
  {"type":"video","src":"film.mp4","title":"Presentazione","poster":"poster.webp","captions":"sottotitoli.vtt","transcript":"Trascrizione del parlato","caption":"Crediti del video"}
]
```

Video solo locali; inserisci sottotitoli e trascrizione quando necessari. `context`, `development`, `result`, `role`, `credits` (lista di testi) e `links` (lista di `{ "label": "Sito", "url": "https://…" }`) sono facoltativi. Le sezioni vuote non appaiono. Il test crea un progetto dimostrativo temporaneo e lo elimina; l’archivio consegnato è vuoto.

## Bio, contatti e CV

Modifica `content/site.json`: bio, formazione, esperienze, email, profili, dati professionali. Nessun recapito è inventato. Per CV e ritratto inserisci i file in `public/` e configura `cv: "/cv.pdf"` o `portrait: "/ritratto.webp"`. I valori vuoti nascondono questi elementi. Non mettere file privati in `public/`: tutto il suo contenuto viene pubblicato. Il nome completo, la partita IVA, la sede e le iscrizioni, quando applicabili, sono configurabili nel footer.

## Prima della pubblicazione

Vedi [SICUREZZA.md](SICUREZZA.md) per la verifica dei 14 scenari di attacco. La build genera `dist/_headers`: le intestazioni si applicano solo sugli hosting compatibili, altrimenti vanno configurate nel provider. Il server Node locale le applica direttamente. Pubblicare esclusivamente `dist/`; `public/` accetta solo i tipi di risorse previsti e rifiuta file nascosti o symlink.

Vedi [VERIFICHE.md](VERIFICHE.md) per l'esito dei 20 punti richiesti, le modifiche e i controlli ancora da completare. Il sito è una vetrina personale non commerciale. Le pagine `/cookie/`, `/termini/` e `/recesso/` sono collegate nel footer e restano bozze noindex in attesa della verifica finale.

La pagina privacy è una **bozza noindex**, non un’informativa definitiva. Confermare con Nicolò nome completo e contatto del titolare, email professionale, posizione fiscale, hosting/CDN ed email provider. Documentare dati dei log, finalità e basi giuridiche, destinatari, conservazione, localizzazione, trasferimenti e garanzie; verificare accordi art. 28 dove applicabili. Compilare `privacy.sections` con oggetti `{ "title": "…", "text": "…" }` e impostare `approved: true` solo dopo aver verificato il testo rispetto ai servizi reali.

Fornitori di produzione attivi: nessuno configurato. Font: Plus Jakarta Sans variabile, servito localmente in WOFF2 con licenza SIL OFL in `public/fonts/OFL.txt`. Analytics, pixel, embed e moduli: assenti. Il codice non usa cookie; salva solo la preferenza del tema in localStorage (`nik0z-theme`), senza inviarla al server; non è stato aggiunto un banner. Riferimento: [Linee guida del Garante](https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9677876). Eventuali nuove integrazioni richiedono una verifica prima dell’attivazione.

Sul dominio finale verificare HTTPS, protezione degli accessi amministrativi, redirect, pagina 404 effettiva e assenza di script aggiunti dal provider. Con profilo browser pulito controllare Network e Application (cookie/storage), sia prima sia dopo la navigazione. Questa verifica di produzione è pendente. Controllare anche diritti di pubblicazione, riservatezza, licenze, crediti e autorizzazioni per ritratti; rimuovere metadati e dati personali superflui da media e CV.

## Esito delle verifiche

Build eseguita tramite runtime Node integrato: riuscita. Test con demo locale: archivio vuoto, pubblicazione e ritiro, esclusione delle bozze e relativi media, sitemap, escaping del titolo. Nessuna risorsa remota; il solo script locale `theme.js` gestisce il tema. CSS responsive, skip link, focus visibile e movimento ridotto implementati.

Verifica visiva desktop/smartphone e controllo rete/storage nel browser **ancora da eseguire**: il browser di questa sessione non è disponibile. Controllare home, archivio vuoto e demo pubblicata a 1440 e 390 px, navigazione Tab/Invio, zoom 200%, gallerie e video. `npm` non è disponibile nel PATH di questa sessione: per lo sviluppo ordinario serve Node.js installato.

## Identità visiva

Palette: blu `#00162b` e grigio chiaro `#efefef`. Logo SVG fornito dal proprietario, geometria invariata e colori adattati: `public/brand/logo.svg` (marchio blu senza riquadro), `mark.svg` (blu trasparente), `mark-light.svg` (chiaro trasparente). Favicon derivata dallo stesso simbolo. Il font Plus Jakarta Sans è locale, con subset latino e latino esteso e pesi variabili 200–800; nessuna richiesta a Google Fonts durante la navigazione. Fonte e licenza: https://github.com/google/fonts/tree/main/ofl/plusjakartasans.

Il tasto sole/luna nell’intestazione cambia il tema di tutte le pagine. La prima visita segue la preferenza del dispositivo; una scelta manuale viene ricordata localmente. Il marchio è trasparente e usa il colore del testo. Senza JavaScript il sito resta navigabile e segue il tema del dispositivo, senza mostrare un tasto inattivo.

## Evoluzione editoriale — dicembre 2026

Vedi `DESIGN-SYSTEM.md` per griglia, identità e interazioni. Categorie configurabili in `content/site.json`; l’archivio mostra filtri delle categorie con lavori pubblicati. Il sistema di gestione resta locale: modifica JSON e copia i media nella cartella del progetto, quindi genera il sito. Non è presente un pannello web.

Campi facoltativi aggiuntivi dei progetti: `client`, `objectives`, `concept`, `seoTitle`, `seoDescription`. Le interazioni sono in `public/interactions.js`; nessuna dipendenza esterna aggiunta.

Verifica di questa revisione: generazione completata con runtime integrato; esecuzione suite bloccata dal runtime (`process is not defined`, Node/npm non disponibili nel PATH). Verifica visuale alle diverse dimensioni e audit WCAG ancora da completare. Nessuna pubblicazione effettuata. Recapito, CV, software e profili devono essere forniti prima del lancio.
