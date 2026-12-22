import { createServer } from 'node:http';
import { readFile, stat, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, root } from './build.mjs';
import { securityHeaders } from './security.mjs';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.vtt': 'text/vtt',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
};

export function createPreviewServer(base = path.join(root, 'dist')) {
  return createServer(async (req, res) => {
    for (const [name, value] of Object.entries(securityHeaders)) res.setHeader(name, value);
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' });
      res.end();
      return;
    }
    try {
      const url = new URL(req.url, 'http://localhost');
      const pathname = decodeURIComponent(url.pathname);
      if (
        pathname.includes('\\') ||
        pathname.split('/').some((part) => part.startsWith('.') || part === '_headers')
      )
        throw Error();
      const resolvedBase = await realpath(base);
      let file = path.resolve(resolvedBase, '.' + pathname);
      const inside = (value) => value === resolvedBase || value.startsWith(resolvedBase + path.sep);
      if (!inside(file)) throw Error();
      file = await realpath(file);
      if (!inside(file)) throw Error();
      if ((await stat(file)).isDirectory()) file = await realpath(path.join(file, 'index.html'));
      if (!inside(file)) throw Error();
      const data = await readFile(file);
      res.writeHead(200, {
        'Content-Type': types[path.extname(file)] || 'application/octet-stream',
      });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      const fallback = await readFile(path.join(base, '404.html')).catch(
        () => 'Pagina non trovata',
      );
      res.end(req.method === 'HEAD' ? undefined : fallback);
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await build();
  createPreviewServer().listen(4321, '127.0.0.1', () =>
    console.log('Anteprima: http://127.0.0.1:4321'),
  );
}
