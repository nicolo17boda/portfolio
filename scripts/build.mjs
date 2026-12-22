import { readFile, mkdir, readdir, writeFile, rm, cp } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { legalPages } from './legal.mjs';
import { assertPublishable, assertLocalMedia, securityHeaders } from './security.mjs';
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const safeLink = (v) => {
  if (/[\\\u0000-\u0020]/.test(v)) throw Error('Link non valido');
  if (!/^(https:\/\/|mailto:|\/(?!\/))/.test(v)) throw Error(`Link non consentito: ${v}`);
  return esc(v);
};
export async function build({
  out = path.join(root, 'dist'),
  projectsDir = path.join(root, 'content/projects'),
} = {}) {
  const s = JSON.parse(await readFile(path.join(root, 'content/site.json'), 'utf8'));
  const mark = (await readFile(path.join(root, 'public/brand/mark.svg'), 'utf8')).replace(
    'fill="#00162b"',
    'fill="currentColor"',
  );
  const brandMark = (className) =>
    mark.replace('<svg ', `<svg class="${className}" aria-hidden="true" focusable="false" `);

  const siteUrl = new URL(s.url);
  if (siteUrl.protocol !== 'https:' || siteUrl.username || siteUrl.password)
    throw Error('URL del sito non valido');
  await assertPublishable(path.join(root, 'public'));
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await cp(path.join(root, 'public'), out, { recursive: true });
  const projects = [];
  for (const dir of await readdir(projectsDir, { withFileTypes: true })) {
    if (!dir.isDirectory() || dir.name.startsWith('_')) continue;
    const folder = path.join(projectsDir, dir.name),
      p = JSON.parse(await readFile(path.join(folder, 'project.json'), 'utf8'));
    if (!['draft', 'published'].includes(p.status)) throw Error('Stato progetto non valido');
    if (p.status !== 'published') continue;
    if (
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug) ||
      !p.title ||
      !p.year ||
      !p.category ||
      projects.some((x) => x.slug === p.slug)
    )
      throw Error('Controlla titolo, slug univoco, anno e categoria');
    const mediaCopies = new Map();
    p.media = async (file) => {
      if (!file || file.includes('..') || path.isAbsolute(file) || !/^[-\w./]+$/.test(file))
        throw Error('Percorso media non valido');
      await assertLocalMedia(folder, file);
      const dest = path.join(out, 'media', p.slug, file);
      if (!mediaCopies.has(file))
        mediaCopies.set(
          file,
          (async () => {
            await mkdir(path.dirname(dest), { recursive: true });
            await cp(path.join(folder, file), dest);
          })(),
        );
      await mediaCopies.get(file);
      return `/media/${p.slug}/${file}`;
    };
    projects.push(p);
  }
  projects.sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title));
  const image = async (p, m, eager = false) => {
    if (!m?.src || !m.alt) throw Error('Immagine: src e alt obbligatori');
    const src = await p.media(m.src);
    const set = m.variants?.length
      ? ` srcset="${(await Promise.all(m.variants.map(async (v) => `${await p.media(v.src)} ${Number(v.width)}w`))).join(', ')}" sizes="(max-width: 700px) 100vw, 90vw"`
      : '';
    return /* HTML */ `<figure>
      <img
        src="${src}"
        alt="${esc(m.alt)}"
        ${set}
        ${m.width ? `width="${Number(m.width)}"` : ''}
        ${m.height ? `height="${Number(m.height)}"` : ''}
        loading="${eager ? 'eager' : 'lazy'}"
        decoding="async"
      />${m.caption ? /* HTML */ `<figcaption>${esc(m.caption)}</figcaption>` : ''}
    </figure>`;
  };
  const nav = [
    ['/progetti/', 'Progetti'],
    ['/chi-sono/', 'Chi sono'],
    ['/contatti/', 'Contatti'],
  ];
  const urls = [];
  async function page(route, title, description, body, { noindex = false, og = '' } = {}) {
    urls.push({ route, noindex });
    const html = /* HTML */ `<!doctype html>
      <html lang="it">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>${esc(title)} · nik0z</title>
          <meta name="description" content="${esc(description)}" />
          <meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow'}" />
          <link rel="canonical" href="${esc(s.url + route)}" />
          <meta property="og:type" content="website" />
          <meta property="og:locale" content="it_IT" />
          <meta property="og:title" content="${esc(title)} · nik0z" />
          <meta property="og:description" content="${esc(description)}" />
          <meta property="og:url" content="${esc(s.url + route)}" />
          ${og ? /* HTML */ `<meta property="og:image" content="${esc(s.url + og)}" />` : ''}
          <meta name="theme-color" content="#00162b" />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
          <link
            rel="preload"
            href="/fonts/plus-jakarta-sans-latin.woff2"
            as="font"
            type="font/woff2"
            crossorigin
          />
          <script src="/theme.js"></script>
          <script src="/interactions.js" defer></script>
          <link rel="stylesheet" href="/style.css" />
        </head>
        <body>
          <a class="skip" href="#main">Salta al contenuto</a>
          <header>
            <a class="logo" href="/" aria-label="nik0z — Home">${brandMark('brand-mark')}</a>
            <div class="header-actions">
              <nav aria-label="Navigazione principale">
                ${nav
                  .map(
                    ([url, label]) =>
                      /* HTML */ `<a
                        href="${url}"
                        ${route.startsWith(url) ? 'aria-current="page"' : ''}
                        >${label}</a
                      >`,
                  )
                  .join('')}
              </nav>
              <button
                class="theme-toggle"
                type="button"
                data-theme-toggle
                aria-label="Tema scuro"
                aria-pressed="false"
                title="Passa al tema scuro"
                hidden
              >
                <svg
                  class="theme-icon icon-moon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M20.5 13.2A8.5 8.5 0 0 1 10.8 3.5a8.5 8.5 0 1 0 9.7 9.7Z" />
                </svg>
                <svg
                  class="theme-icon icon-sun"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  focusable="false"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path
                    d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"
                  />
                </svg>
              </button>
            </div>
          </header>
          <main id="main" tabindex="-1">${body}</main>
          <footer>
            <a class="logo" href="/" aria-label="nik0z — Home">${brandMark('brand-mark')}</a
            ><span
              >© ${new Date().getFullYear()}
              ${esc(s.legalName || s.name)}${s.vat ? ` · P. IVA ${esc(s.vat)}` : ''}${s.address
                ? ` · ${esc(s.address)}`
                : ''}${s.registrations ? ` · ${esc(s.registrations)}` : ''}</span
            >
            <nav class="legal-nav" aria-label="Informazioni legali">
              <a href="/privacy/">Privacy</a><a href="/cookie/">Cookie policy</a
              ><a href="/termini/">Termini e condizioni</a
              ><a href="/recesso/">Diritto di recesso</a>
            </nav>
            <a href="#main">Torna su ↑</a>
          </footer>
        </body>
      </html>`;
    const dest =
      route === '/404/' ? path.join(out, '404.html') : path.join(out, route, 'index.html');
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, html);
  }
  const label = (n, t) =>
    /* HTML */ `<div class="eyebrow"><span>${n}</span><span>${t}</span></div>`;
  const empty = /* HTML */ `<div class="empty">
    <span class="zero" aria-hidden="true">00<span>↗</span></span>
    <div>
      <h2>Nuovi progetti,<br />in arrivo.</h2>
      <p>Sto preparando una selezione dei miei lavori.<br />Questo è il posto in cui trovarli.</p>
      <a class="text-link" href="/chi-sono/">Intanto, mi presento ↗</a>
    </div>
  </div>`;
  const cards = async (list) =>
    /* HTML */ `<div class="cards">
      ${(
        await Promise.all(
          list.map(
            async (p) =>
              /* HTML */ `<a class="card" data-category="${esc(p.category)}" href="/progetti/${p.slug}/"
                >${p.cover
                  ? await image(p, p.cover)
                  : /* HTML */ `<div class="type-cover">${esc(p.title)}<span>↗</span></div>`}
                <div class="card-title">
                  <h2>${esc(p.title)}</h2>
                  <span>↗</span>
                </div>
                <p>${esc(p.category)} · ${esc(p.year)}</p></a
              >`,
          ),
        )
      ).join('')}
    </div>`;
  await page(
    '/',
    'Nicolò · Graphic Designer',
    s.bio,
    /* HTML */ `<section class="hero">
        ${label('PORTFOLIO', 'DESIGN DELLA COMUNICAZIONE')}
        <div class="manifesto"><h1>Idee chiare.<br /><span>Forme</span><br />che parlano.</h1><div class="brand-panel">${brandMark('hero-mark')}<span>NIK0Z / SEGNO E IDENTITÀ</span></div></div>
        <div class="hero-bottom">
          <p class="identity">Nicolò · Graphic Designer</p>
          <div>
            <p class="intro">${esc(s.bio)}</p>
            <a class="text-link" href="/progetti/">Esplora i progetti ↓</a>
          </div>
        </div>
      </section>
      <section class="section">
        ${label('01', 'PROGETTI SELEZIONATI')}${projects.some((p) => p.featured)
          ? await cards(projects.filter((p) => p.featured))
          : projects.length
            ? /* HTML */ `<a class="big-link" href="/progetti/">Scopri i progetti ↗</a>`
            : empty}
      </section>
      <section class="section disciplines">${label('02', 'IL MIO CAMPO DI GIOCO')}<h2>Tra immagini,<br />segni e interfacce.</h2><div class="discipline-list"><span>01 / Graphic design</span><span>02 / Fotografia</span><span>03 / Sviluppo web</span></div></section>
      <section class="contact-strip">
        ${label('03', 'PARLIAMONE')}<a class="big-link" href="/contatti/"
          >Le idee iniziano<br />da una conversazione.<span>↗</span></a
        >
      </section>`,
  );
  await page(
    '/progetti/',
    'Progetti',
    'L’archivio dei progetti di Nicolò.',
    /* HTML */ `${label('01', 'ARCHIVIO')}
      <div class="page-heading">
        <h1>Progetti<span class="count">(${String(projects.length).padStart(2, '0')})</span></h1>
        <p>Identità visiva, tipografia<br />e progetti digitali.</p>
      </div>
      ${projects.length ? `<div class="filters" aria-label="Filtra i progetti" hidden><button type="button" data-filter="" aria-pressed="true">Tutti</button>${[...new Set([...(s.categories || []), ...projects.map(p => p.category)])].filter(c => projects.some(p => p.category === c)).map(c => `<button type="button" data-filter="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('')}</div><p class="filter-status" role="status" aria-live="polite"></p>` + await cards(projects) : empty}`,
  );
  const timeline = (rows) =>
    rows
      .map(
        ([date, title, text]) =>
          /* HTML */ `<div class="timeline-row">
            <span>${esc(date)}</span>
            <div>
              <h3>${esc(title)}</h3>
              <p>${esc(text)}</p>
            </div>
          </div>`,
      )
      .join('');
  await page(
    '/chi-sono/',
    'Chi sono',
    s.bio,
    /* HTML */ `${label('02', 'CHI SONO')}
      <div class="page-heading">
        <h1>Piacere,<br />sono Nicolò<span class="accent">.</span></h1>
      </div>
      <div class="bio-grid">
        ${brandMark('bio-mark')}
        <div>
          <p class="intro">${esc(s.bio)}</p>
          ${s.portrait
            ? /* HTML */ `<img
                class="portrait"
                src="${safeLink(s.portrait)}"
                alt="Ritratto di Nicolò"
              />`
            : ''}${s.cv
            ? /* HTML */ `<a class="text-link" href="${safeLink(s.cv)}">Scarica il CV (PDF) ↓</a>`
            : ''}
        </div>
      </div>
      <section class="section">${label('01', 'FORMAZIONE')}${timeline(s.education)}</section>
      <section class="section">${label('02', 'ESPERIENZE')}${timeline(s.experience)}</section>`,
  );
  await page(
    '/contatti/',
    'Contatti',
    'Contatti e collaborazioni con Nicolò, graphic designer.',
    /* HTML */ `${label('03', 'CONTATTI')}
      <div class="page-heading">
        <h1>Facciamo<br />due parole<span class="accent">↗</span></h1>
      </div>
      <div class="contact-body">
        <p class="intro">
          Un progetto, un’idea o una collaborazione.<br />La prossima conversazione può iniziare
          qui.
        </p>
        ${s.email
          ? /* HTML */ `<a class="email" href="mailto:${esc(s.email)}">${esc(s.email)} ↗</a>`
          : '<p class="contact-note">I miei recapiti professionali saranno disponibili a breve.</p>'}${s.links
          .map(
            (l) =>
              /* HTML */ `<p>
                <a class="text-link" href="${safeLink(l.url)}">${esc(l.label)} ↗</a>
              </p>`,
          )
          .join('')}<a class="text-link" href="/privacy/">Informativa privacy ↗</a>
      </div>`,
  );
  const privacyDraft = /* HTML */ `<p class="notice">
      Bozza per l’anteprima · Informativa da completare prima della pubblicazione.
    </p>
    <h2>Configurazione del sito</h2>
    <p>
      Questo portfolio statico non integra analytics, pixel, moduli, newsletter, account o contenuti
      incorporati da servizi esterni. Font Plus Jakarta Sans e media serviti localmente. Il codice
      non imposta cookie né utilizza sessionStorage. La sola preferenza del tema chiaro o scuro
      viene salvata in localStorage con la chiave nik0z-theme, senza invio al server. Puoi
      eliminarla cancellando i dati del sito dal browser.
    </p>
    <h2>Titolare e contatti</h2>
    <p>
      Il portfolio è di Nicolò (nik0z). Nome completo, recapito del titolare e dati professionali
      devono essere confermati.
    </p>
    <h2>Navigazione e log tecnici</h2>
    <p>
      Hosting e CDN possono trattare indirizzi IP, data e ora, URL richiesti e informazioni tecniche
      del dispositivo per erogare e proteggere il servizio. Fornitori, dati effettivi, base
      giuridica, interesse legittimo ove applicabile, destinatari e conservazione saranno indicati
      dopo la scelta dell’hosting.
    </p>
    <h2>Richieste via email</h2>
    <p>
      Quando sarà attivato il recapito email, saranno trattati indirizzo, contenuto del messaggio e
      dati forniti per rispondere. Le richieste di preventivo possono richiedere misure
      precontrattuali; per le altre richieste va definita la base giuridica coerente con la
      finalità. Fornitore email, destinatari e criteri di conservazione sono da confermare.
    </p>
    <h2>Trasferimenti e conservazione</h2>
    <p>
      Devono essere verificati localizzazione dei fornitori, eventuali trasferimenti fuori dal SEE,
      garanzie applicabili e tempi di cancellazione per log e corrispondenza. Non sono ancora
      configurati fornitori di produzione.
    </p>
    <h2>Diritti</h2>
    <p>
      Nei casi previsti dal GDPR puoi chiedere accesso, rettifica, cancellazione, limitazione,
      portabilità e opporti al trattamento; ove il trattamento si basi sul consenso, puoi revocarlo.
      Il recapito per esercitare i diritti deve essere inserito. Puoi proporre reclamo al Garante
      per la protezione dei dati personali.
    </p>
    <h2>Cancellazione dei dati</h2>
    <p>
      Puoi chiedere la cancellazione dei dati personali nei casi previsti dall’articolo 17 del GDPR.
      Alcuni dati possono essere conservati quando necessario per obblighi di legge o tutela di
      diritti. La richiesta non comporta automaticamente la cancellazione di ogni documento. Il
      recapito per inviarla deve essere completato prima della pubblicazione; non inviare documenti
      di identità se non richiesti per una verifica necessaria e proporzionata.
    </p>
    <h2>Minori</h2>
    <p>
      Il sito non offre account, newsletter o servizi che richiedano il consenso dei minori. Per
      eventuali futuri servizi della società dell’informazione offerti direttamente ai minori e
      basati sul consenso, sotto i 14 anni in Italia sarà necessaria l’autorizzazione di chi
      esercita la responsabilità genitoriale.
    </p>
    <h2>Verifica prima del lancio</h2>
    <p>
      Questa bozza non descrive ancora un servizio in produzione. Devono essere verificati anche gli
      script, i cookie e le richieste eventualmente aggiunti dall’hosting.
    </p>`;
  await page(
    '/privacy/',
    'Privacy',
    'Informazioni sul trattamento dei dati personali.',
    /* HTML */ `${label('INFORMAZIONI', 'PRIVACY')}
      <div class="page-heading">
        <h1>Privacy<span class="accent">.</span></h1>
      </div>
      <article class="prose">
        ${s.privacy.approved
          ? s.privacy.sections
              .map(
                (x) =>
                  /* HTML */ `<h2>${esc(x.title)}</h2>
                    <p class="preserve-lines">${esc(x.text)}</p>`,
              )
              .join('')
          : privacyDraft}
      </article>`,
    { noindex: !s.privacy.approved },
  );
  await legalPages(page, s, esc);
  for (const p of projects) {
    let blocks = '';
    for (const b of p.blocks || []) {
      if (b.type === 'text')
        blocks += /* HTML */ `<section class="prose">
          ${b.title ? /* HTML */ `<h2>${esc(b.title)}</h2>` : ''}
          <p class="preserve-lines">${esc(b.text)}</p>
        </section>`;
      else if (b.type === 'image') blocks += await image(p, b);
      else if (b.type === 'gallery')
        blocks += /* HTML */ `<div class="gallery">
          ${(await Promise.all(b.images.map((m) => image(p, m)))).join('')}
        </div>`;
      else if (b.type === 'video')
        blocks += /* HTML */ `<figure>
          <video
            controls
            preload="none"
            aria-label="${esc(b.title)}"
            ${b.poster ? `poster="${await p.media(b.poster)}"` : ''}
          >
            <source src="${await p.media(b.src)}" />
            ${b.captions
              ? /* HTML */ `<track
                  kind="captions"
                  src="${await p.media(b.captions)}"
                  srclang="it"
                  label="Italiano"
                  default
                />`
              : ''}
          </video>
          <figcaption>${esc(b.caption || '')}</figcaption>
          ${b.transcript ? /* HTML */ `<p>${esc(b.transcript)}</p>` : ''}
        </figure>`;
      else throw Error('Tipo blocco sconosciuto');
    }
    await page(
      `/progetti/${p.slug}/`,
      p.seoTitle || p.title,
      p.seoDescription || p.description,
      /* HTML */ `${label(esc(p.year), esc(p.category))}
        <div class="page-heading"><h1>${esc(p.title)}</h1></div>
        <p class="intro">${esc(p.description)}</p>
        ${p.role ? /* HTML */ `<p class="role">Ruolo · ${esc(p.role)}</p>` : ''}${p.cover
          ? await image(p, p.cover, true)
          : ''}${[
          ['Cliente', p.client],
          ['Obiettivi', p.objectives],
          ['Concept', p.concept],
          ['Contesto', p.context],
          ['Sviluppo', p.development],
          ['Risultato', p.result],
        ]
          .filter(([, v]) => v)
          .map(
            ([k, v]) =>
              /* HTML */ `<section class="prose">
                <h2>${k}</h2>
                <p class="preserve-lines">${esc(v)}</p>
              </section>`,
          )
          .join('')}${blocks}${p.credits?.length
          ? /* HTML */ `<section class="prose">
              <h2>Crediti</h2>
              ${p.credits.map((c) => /* HTML */ `<p>${esc(c)}</p>`).join('')}
            </section>`
          : ''}${(p.links || [])
          .map(
            (l) =>
              /* HTML */ `<p>
                <a class="text-link" href="${safeLink(l.url)}">${esc(l.label)} ↗</a>
              </p>`,
          )
          .join('')}<a class="back" href="/progetti/">← Tutti i progetti</a>`,
      { og: p.cover ? `/media/${p.slug}/${p.cover.src}` : '' },
    );
  }
  await page(
    '/404/',
    'Pagina non trovata',
    'Questa pagina non è disponibile.',
    /* HTML */ `<div class="page-heading">
        <h1>Fuori pagina<span class="accent">.</span></h1>
      </div>
      <p>Il contenuto che cerchi non è disponibile.</p>
      <a class="text-link" href="/">Torna alla home ↗</a>`,
    { noindex: true },
  );
  await writeFile(
    path.join(out, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .filter((x) => !x.noindex)
  .map((x) => `  <url>\n    <loc>${esc(s.url + x.route)}</loc>\n  </url>`)
  .join('\n')}
</urlset>\n`,
  );
  await writeFile(
    path.join(out, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: ${s.url}/sitemap.xml\n`,
  );
  await writeFile(
    path.join(out, '_headers'),
    '/*\n' +
      Object.entries(securityHeaders)
        .map(([name, value]) => `  ${name}: ${value}`)
        .join('\n') +
      '\n',
  );
  return projects;
}
if (typeof process !== 'undefined' && process.argv[1] === fileURLToPath(import.meta.url)) {
  await build();
  console.log('Build completata in dist/');
}
