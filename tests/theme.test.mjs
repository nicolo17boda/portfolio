import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../public/theme.js', import.meta.url), 'utf8');

function setup({ saved = null, dark = false, blocked = false } = {}) {
  const handlers = {};
  const attributes = {};
  const root = { dataset: {} };
  const button = {
    hidden: true,
    setAttribute: (name, value) => {
      attributes[name] = value;
    },
    addEventListener: (event, listener) => {
      handlers[event] = listener;
    },
  };
  const preference = {
    matches: dark,
    addEventListener: (event, listener) => {
      handlers.system = listener;
    },
  };
  const meta = {
    setAttribute: (name, value) => {
      attributes.meta = value;
    },
  };
  const icon = {
    setAttribute: (name, value) => {
      attributes.icon = value;
    },
  };
  const storage = new Map(saved ? [['nik0z-theme', saved]] : []);
  const document = {
    documentElement: root,
    querySelector: (selector) =>
      selector === '[data-theme-toggle]' ? button : selector.startsWith('meta') ? meta : icon,
    addEventListener: (event, listener) => {
      handlers.ready = listener;
    },
  };
  const window = {
    matchMedia: () => preference,
    localStorage: {
      getItem: (key) => {
        if (blocked) throw Error();
        return storage.get(key);
      },
      setItem: (key, value) => {
        if (blocked) throw Error();
        storage.set(key, value);
      },
    },
    addEventListener: (event, listener) => {
      handlers.storage = listener;
    },
  };
  vm.runInNewContext(source, { window, document });
  handlers.ready();
  return { root, button, attributes, handlers, preference, storage };
}

test('tema del dispositivo, cambio manuale, icona e scelta persistente', () => {
  const page = setup({ dark: true });
  assert.equal(page.root.dataset.theme, 'dark');
  assert.equal(page.button.hidden, false);
  assert.equal(page.attributes['aria-pressed'], 'true');
  assert.equal(page.attributes.icon, '/brand/mark-light.svg');
  page.handlers.click();
  assert.equal(page.root.dataset.theme, 'light');
  assert.equal(page.attributes['aria-pressed'], 'false');
  assert.equal(page.attributes.meta, '#efefef');
  assert.equal(page.storage.get('nik0z-theme'), 'light');
  assert.equal(
    setup({ saved: page.storage.get('nik0z-theme'), dark: true }).root.dataset.theme,
    'light',
  );
  page.handlers.system();
  assert.equal(page.root.dataset.theme, 'light');
  page.handlers.click();
  assert.equal(page.root.dataset.theme, 'dark');
});

test('storage disabilitato o invalido e cambio preferenza di sistema', () => {
  for (const options of [{ blocked: true }, { saved: 'unexpected' }]) {
    const page = setup(options);
    assert.equal(page.root.dataset.theme, 'light');
    page.preference.matches = true;
    page.handlers.system();
    assert.equal(page.root.dataset.theme, 'dark');
    assert.doesNotThrow(() => page.handlers.click());
    assert.equal(page.root.dataset.theme, 'light');
  }
});

test('sincronizzazione del tema tra schede e ripristino dopo cancellazione', () => {
  const page = setup({ saved: 'dark', dark: false });
  page.handlers.storage({ key: 'nik0z-theme', newValue: 'light' });
  assert.equal(page.root.dataset.theme, 'light');
  page.handlers.storage({ key: 'nik0z-theme', newValue: 'dark' });
  assert.equal(page.root.dataset.theme, 'dark');
  page.handlers.storage({ key: null, newValue: null });
  assert.equal(page.root.dataset.theme, 'light');
});
