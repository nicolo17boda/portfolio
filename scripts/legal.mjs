export async function legalPages(page, site, esc) {
  const contact = site.email
    ? /* HTML */ `<a href="mailto:${esc(site.email)}">Contatta il titolare: ${esc(site.email)}</a>`
    : 'Il recapito del titolare deve essere completato prima della pubblicazione.';
  const draft = /* HTML */ `<p class="notice">
    Bozza per l’anteprima: dati del titolare e configurazione del servizio da verificare prima della
    pubblicazione.
  </p>`;
  const render = (route, title, body) =>
    page(
      route,
      title,
      title + ' del portfolio nik0z.',
      /* HTML */ `<div class="page-heading"><h1>${title}</h1></div>
        <article class="prose">${draft}${body}</article>`,
      { noindex: true },
    );
  await render(
    '/cookie/',
    'Cookie policy',
    /* HTML */ `<h2>Cookie e tracciamento</h2>
      <p>
        Il codice di questo portfolio non imposta cookie e non integra analytics, pixel
        pubblicitari, SDK esterni o contenuti incorporati di terze parti. Il font Plus Jakarta Sans
        è ospitato sullo stesso sito, senza richieste a Google Fonts da parte dei visitatori. Le
        risorse del sito sono locali.
      </p>
      <h2>Preferenza del tema</h2>
      <p>
        Quando scegli il tema chiaro o scuro, il browser salva soltanto questa preferenza sul tuo
        dispositivo, con la chiave nik0z-theme. Non viene inviata al server e non viene usata per
        tracciarti. Rimane finché la sostituisci o cancelli i dati del sito dal browser. Se la
        memoria locale è disabilitata, il pulsante funziona comunque per la pagina aperta.
      </p>
      <h2>Scelte e consenso</h2>
      <p>
        In questa configurazione non ci sono cookie facoltativi da accettare o rifiutare, quindi non
        viene mostrato un banner di consenso. Eventuali strumenti di tracciamento futuri
        richiederanno una nuova verifica e, quando necessario, saranno bloccati fino alla scelta
        dell’utente, con possibilità di rifiutare e revocare il consenso.
      </p>
      <h2>Hosting e richieste tecniche</h2>
      <p>
        La verifica del servizio di hosting in produzione è ancora da completare. I log delle
        richieste al server sono distinti dai cookie: le relative informazioni devono essere
        descritte nell’informativa privacy.
      </p>
      <p><a href="/privacy/">Leggi l’informativa privacy</a></p>`,
  );
  await render(
    '/termini/',
    'Termini e condizioni',
    /* HTML */ `<h2>Uso del portfolio</h2>
      <p>
        Questo sito è una vetrina personale non commerciale e presenta il percorso e i lavori di
        ${esc(site.legalName || site.name)}. La consultazione è gratuita. Non contiene un carrello,
        pagamenti, abbonamenti o procedure per concludere acquisti online.
      </p>
      <h2>Eventuali incarichi</h2>
      <p>
        La consultazione del portfolio non comporta l’acquisto di servizi. Eventuali incarichi
        richiedono un accordo separato che definisca prestazioni, prezzo complessivo, imposte e
        costi applicabili, tempi e condizioni prima dell’accettazione.
      </p>
      <h2>Contenuti e diritti</h2>
      <p>
        L’accesso al sito non attribuisce automaticamente diritti di riutilizzo sui lavori
        presentati. Per ciascun contenuto valgono le licenze e le autorizzazioni applicabili;
        eventuali marchi di terzi appartengono ai rispettivi titolari.
      </p>
      <h2>Contatti</h2>
      <p>${contact}</p>
      <p><a href="/recesso/">Informazioni sul diritto di recesso</a></p>
      <p><a href="/privacy/">Trattamento dei dati personali</a></p>`,
  );
  await render(
    '/recesso/',
    'Diritto di recesso',
    /* HTML */ `<h2>Consultazione del sito</h2>
      <p>
        Su questo portfolio non è possibile acquistare beni o servizi. La semplice navigazione non
        costituisce un contratto di acquisto e non genera pagamenti da annullare.
      </p>
      <h2>Contratti conclusi separatamente</h2>
      <p>
        Questa pagina non esclude i diritti del consumatore per eventuali contratti conclusi a
        distanza, anche via email. Quando applicabile, il diritto di recesso può essere esercitato
        generalmente entro 14 giorni. Decorrenza, modalità, modulo tipo ed eventuali eccezioni
        devono essere comunicati prima della conclusione del contratto, in relazione al servizio
        effettivamente offerto.
      </p>
      <p>Le informazioni qui riportate non sostituiscono le condizioni di un eventuale incarico.</p>
      <p>${contact}</p>`,
  );
}
