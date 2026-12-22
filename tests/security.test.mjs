import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { build } from '../scripts/build.mjs';
import { assertPublishable, assertLocalMedia } from '../scripts/security.mjs';
import { createPreviewServer } from '../scripts/serve.mjs';

test('la pubblicazione rifiuta file nascosti, tipi inattesi e symlink', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'portfolio-files-'));
  try {
    await writeFile(path.join(dir, '.env'), 'TEST_ONLY=value');
    await assert.rejects(assertPublishable(dir));
    await rm(path.join(dir, '.env'));
    await writeFile(path.join(dir, 'payload.js'), '');
    await assert.rejects(assertPublishable(dir));
    await rm(path.join(dir, 'payload.js'));
    await symlink('/etc/hosts', path.join(dir, 'image.png'));
    await assert.rejects(assertPublishable(dir));
    await assert.rejects(assertLocalMedia(dir, 'image.png'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('HTML nei contenuti viene escapato e link javascript vengono rifiutati', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'portfolio-escape-'));
  try {
    const projectsDir = path.join(dir, 'projects');
    const projectDir = path.join(projectsDir, 'demo');
    await mkdir(projectDir, { recursive: true });
    const project = {
      status: 'published',
      slug: 'demo',
      title: '<script>alert(1)</script>',
      year: '2026',
      category: 'Test',
      description: '<img src=x onerror=alert(1)>',
      blocks: [],
      links: [],
    };
    const file = path.join(projectDir, 'project.json');
    await writeFile(file, JSON.stringify(project));
    const out = path.join(dir, 'dist');
    await build({ out, projectsDir });
    const html = await readFile(path.join(out, 'progetti/demo/index.html'), 'utf8');
    assert.doesNotMatch(html, /<script>|<img src=x/);
    assert.match(html, /&lt;script&gt;/);
    project.links = [{ label: 'Link', url: 'javascript:alert(1)' }];
    await writeFile(file, JSON.stringify(project));
    await assert.rejects(build({ out, projectsDir }));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('server: percorsi privati, symlink, metodi e intestazioni', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'portfolio-http-'));
  const base = path.join(dir, 'dist');
  await mkdir(base);
  await writeFile(path.join(base, 'index.html'), '<h1>Portfolio</h1>');
  await writeFile(path.join(base, '404.html'), 'Non trovato');
  await writeFile(path.join(dir, 'secret.txt'), 'TEST_SECRET');
  await symlink(path.join(dir, 'secret.txt'), path.join(base, 'leak.txt'));
  const server = createPreviewServer(base);
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const origin = `http://127.0.0.1:${server.address().port}`;
    for (const route of [
      '/admin',
      '/.env',
      '/.git/config',
      '/%2e%2e%2fsecret.txt',
      '/leak.txt',
      '/_headers',
      '/%ZZ',
    ]) {
      const res = await fetch(origin + route);
      assert.equal(res.status, 404, route);
      assert.doesNotMatch(await res.text(), /TEST_SECRET/);
    }
    const page = await fetch(origin);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-security-policy'), /script-src 'self'/);
    assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
    assert.equal((await fetch(origin, { method: 'POST' })).status, 405);
    const head = await fetch(origin, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  }
});
