import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, access, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { build, root } from '../scripts/build.mjs';
export async function verify() {
  const temp = await mkdtemp(path.join(os.tmpdir(), 'nik0z-'));
  const out = path.join(temp, 'out'),
    projectsDir = path.join(temp, 'projects');
  await mkdir(projectsDir);
  try {
    await build({ out, projectsDir });
    assert.match(await readFile(path.join(out, 'progetti/index.html'), 'utf8'), /Nuovi progetti/);
    const dir = path.join(projectsDir, 'demo');
    await mkdir(dir);
    const p = JSON.parse(
      await readFile(path.join(root, 'content/projects/_modello/project.json'), 'utf8'),
    );
    p.slug = 'demo';
    p.title = 'Demo <locale>';
    p.cover = { src: 'cover.svg', alt: 'Composizione dimostrativa' };
    p.featured = true;
    p.blocks = [
      { type: 'text', title: 'Idea', text: 'Solo una prova locale.' },
      { type: 'gallery', images: [p.cover, p.cover] },
    ];
    await writeFile(
      path.join(dir, 'cover.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#c63c17"/></svg>',
    );
    await writeFile(path.join(dir, 'project.json'), JSON.stringify(p));
    await build({ out, projectsDir });
    await assert.rejects(access(path.join(out, 'progetti/demo/index.html')));
    await assert.rejects(access(path.join(out, 'media/demo/cover.svg')));
    p.status = 'published';
    await writeFile(path.join(dir, 'project.json'), JSON.stringify(p));
    await build({ out, projectsDir });
    assert.match(await readFile(path.join(out, 'sitemap.xml'), 'utf8'), /progetti\/demo/);
    assert.match(
      await readFile(path.join(out, 'progetti/demo/index.html'), 'utf8'),
      /Demo &lt;locale&gt;/,
    );
    await access(path.join(out, 'media/demo/cover.svg'));
    p.status = 'draft';
    await writeFile(path.join(dir, 'project.json'), JSON.stringify(p));
    await build({ out, projectsDir });
    await assert.rejects(access(path.join(out, 'progetti/demo/index.html')));
    assert.doesNotMatch(await readFile(path.join(out, 'sitemap.xml'), 'utf8'), /progetti\/demo/);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
test('archivio vuoto, pubblicazione e ritiro di una bozza con media', verify);
