import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { build } from '../scripts/build.mjs';

test('pagine informative raggiungibili, nessun tracker o modulo nel sito generato', async () => {
  const out = await mkdtemp(path.join(os.tmpdir(), 'portfolio-check-'));
  try {
    await build({ out });
    for (const route of [
      '',
      'progetti',
      'chi-sono',
      'contatti',
      'privacy',
      'cookie',
      'termini',
      'recesso',
    ]) {
      const html = await readFile(path.join(out, route, 'index.html'), 'utf8');
      for (const legal of ['privacy', 'cookie', 'termini', 'recesso'])
        assert.ok(html.includes(`href="/${legal}/"`));
      assert.match(html, /<main id="main" tabindex="-1">/);
      assert.doesNotMatch(html, /<(iframe|form|input)\b/i);
      assert.doesNotMatch(html, /\b(?:src|poster)="https?:\/\//i);
      assert.doesNotMatch(html, /®/);
      assert.deepEqual(
        [...html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)].map((match) => match[0]),
        ['<script src="/theme.js"></script>'],
      );
      assert.match(html, /data-theme-toggle/);
      for (const img of html.matchAll(/<img\b[^>]*>/g)) {
        assert.match(img[0], /alt="[^"]*"/);
        if (/alt=""/.test(img[0])) assert.match(img[0], /aria-hidden="true"/);
      }
    }
    const cookie = await readFile(path.join(out, 'cookie/index.html'), 'utf8');
    assert.match(cookie, /non ci sono cookie facoltativi/);
    assert.match(cookie, /noindex, nofollow/);
    const privacy = await readFile(path.join(out, 'privacy/index.html'), 'utf8');
    assert.match(privacy, /Cancellazione dei dati/);
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});

test('contrasto dei colori del testo e del focus', async () => {
  const css = await readFile(new URL('../public/style.css', import.meta.url), 'utf8');
  const color = (name) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`))[1];
  const luminance = (hex) =>
    hex
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16) / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
      .reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) =>
    (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
  assert.ok(ratio(color('ink'), color('paper')) >= 4.5);
  assert.ok(ratio(color('accent'), color('paper')) >= 4.5);
  const dark = css.match(/:root\[data-theme='dark'\]\s*\{([^}]+)\}/)[1];
  const darkColor = (name) => dark.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`))[1];
  assert.ok(ratio(darkColor('ink'), darkColor('paper')) >= 4.5);
  assert.ok(ratio(darkColor('accent'), darkColor('paper')) >= 4.5);
  for (const name of ['logo.svg', 'mark.svg', 'mark-light.svg']) {
    const svg = await readFile(new URL(`../public/brand/${name}`, import.meta.url), 'utf8');
    assert.doesNotMatch(svg, /<rect\b/);
  }
});
