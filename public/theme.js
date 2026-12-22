(() => {
  const root = document.documentElement;
  const preference = window.matchMedia('(prefers-color-scheme: dark)');
  const storageKey = 'nik0z-theme';
  let selectedTheme = null;
  let button;

  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved === 'light' || saved === 'dark') selectedTheme = saved;
  } catch {
    // Il cambio tema funziona anche quando la memoria locale è disabilitata.
  }

  function applyTheme() {
    const theme = selectedTheme || (preference.matches ? 'dark' : 'light');
    const dark = theme === 'dark';
    root.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#00162b' : '#efefef');
    document
      .querySelector('link[rel="icon"]')
      ?.setAttribute('href', dark ? '/brand/mark-light.svg' : '/favicon.svg');
    if (button) {
      button.setAttribute('aria-pressed', String(dark));
      button.title = dark ? 'Passa al tema chiaro' : 'Passa al tema scuro';
    }
  }

  applyTheme();
  preference.addEventListener('change', () => {
    if (!selectedTheme) applyTheme();
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    selectedTheme = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null;
    applyTheme();
  });

  document.addEventListener('DOMContentLoaded', () => {
    button = document.querySelector('[data-theme-toggle]');
    if (!button) return;
    applyTheme();
    button.hidden = false;
    button.addEventListener('click', () => {
      selectedTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(storageKey, selectedTheme);
      } catch {
        // Conserva la scelta per questa pagina anche senza localStorage.
      }
      applyTheme();
    });
  });
})();
