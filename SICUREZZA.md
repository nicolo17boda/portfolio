# Verifica di sicurezza — 22 dicembre 2026

Ambito: repository locale, generatore statico e server di anteprima. Nessun test eseguito sul dominio pubblico. Non è una garanzia di invulnerabilità: account di hosting, DNS, accessi al repository e configurazione del provider restano da verificare.

| Attacco richiesto | Esito |
| --- | --- |
| 1. Script nello username | Nessun username o input dei visitatori. Testato l'escaping HTML dei contenuti; rifiutati link `javascript:`. Escapati anche gli URL nei metadati. |
| 2. Cambiare ID nell'URL | Nessun oggetto privato o API con ID. Gli slug identificano pagine pubbliche. Testata l'esclusione delle bozze e dei relativi media dalla build e il blocco dei percorsi fuori da `dist/` nel server locale. |
| 3. Digitare `/admin` | Nessun pannello admin. Il server locale risponde 404; lo stesso comportamento va verificato sull'hosting. |
| 4. API key nel browser | Nessuna integrazione API. La ricerca di alcuni pattern noti non ha trovato credenziali nei file di public, dist, content e scripts; non è una scansione esaustiva di ogni possibile segreto. |
| 5. Prompt injection dell'AI | Nessun modello AI, chatbot o strumento agentico nel sito. |
| 6. Admin alla registrazione | Nessuna registrazione, ruolo o gestione utenti. |
| 7. Modificare il prezzo | Nessun prezzo o checkout. Modificare il DOM nel proprio browser non modifica il sito pubblicato. |
| 8. Falsificare un pagamento | Nessuna procedura di pagamento o webhook. |
| 9. Riscattare 100 volte | Nessun coupon, credito o riscatto. |
| 10. Ordinare quantità negative | Nessun ordine o carrello. |
| 11. Indovinare il codice login | Nessun login o codice di accesso del sito. Proteggere separatamente gli account del provider e del repository. |
| 12. Interrogare il database | Nessun database, query o backend applicativo. |
| 13. `.env` in Git | Nessun percorso `.env` o file chiave riconosciuto nei nomi dei file della cronologia locale esaminata. Aggiunte esclusioni Git. La build rifiuta file nascosti e tipi inattesi in `public/`; il server locale nega dotfile. Non è una verifica completa dei contenuti di tutta la cronologia o di branch remoti non disponibili. |
| 14. Caricare una non-foto | Nessun upload accessibile ai visitatori. I media sono inseriti dal proprietario. Bloccati symlink nei media e nella cartella pubblica. Il controllo delle estensioni non certifica il contenuto o l'innocuità dei file: pubblicare solo media verificati, soprattutto SVG e PDF. |

## Protezioni implementate

- Server di anteprima limitato a localhost, con soli metodi GET/HEAD, controllo dei percorsi reali e risposte prive di dettagli interni.
- Intestazioni CSP (script solo dallo stesso sito, script inline disabilitati; connessioni, oggetti, form e framing disabilitati), `nosniff`, Referrer-Policy e Permissions-Policy.
- File `dist/_headers` generato per hosting che supportano questo formato. **Non viene applicato automaticamente da ogni provider**, né da Live Server di VS Code. Per gli altri server configurare intestazioni equivalenti nel provider; il solo file nel repository non attiva la protezione.
- Build con blocco dei file nascosti, dei symlink e delle estensioni inattese in `public/`. L’unico file JavaScript ammesso è `public/theme.js`, dedicato alla preferenza visiva. Non inserire segreti neppure nei formati ammessi: i file di `public/` sono pubblici.

## Verifica al deploy

Pubblicare esclusivamente `dist/`, senza la radice del repository. Verificare HTTPS, intestazioni HTTP effettive e risposte 404 per `/admin`, `/.env`, `/.git/config`, `/content/site.json` e `/scripts/build.mjs`; disabilitare directory listing e fallback indiscriminati alle pagine del sito. Controllare che il provider non inietti script o aggiunga API. Usare MFA e accessi limitati per hosting, DNS e Git.

Se in futuro vengono aggiunti login, upload, pagamenti, database o AI, serve una nuova revisione: le attuali assenze non costituiscono protezioni per funzionalità future.
