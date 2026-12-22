import { lstat, readdir } from 'node:fs/promises';
import path from 'node:path';

export const securityHeaders = {
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self'; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// Solo file destinati alla pubblicazione; nessun collegamento a file esterni.
export async function assertPublishable(directory, publicRoot = directory) {
  const allowed = new Set([
    '.css',
    '.svg',
    '.png',
    '.jpg',
    '.jpeg',
    '.webp',
    '.avif',
    '.gif',
    '.ico',
    '.pdf',
    '.mp4',
    '.webm',
    '.vtt',
    '.woff',
    '.woff2',
    '.txt',
  ]);
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) {
      throw new Error(`File nascosto o collegamento non pubblicabile: ${file}`);
    }
    if (entry.isDirectory()) await assertPublishable(file, publicRoot);
    else if (
      !entry.isFile() ||
      (!allowed.has(path.extname(entry.name).toLowerCase()) &&
        !(directory === publicRoot && ['theme.js', 'interactions.js'].includes(entry.name)))
    ) {
      throw new Error(`Tipo di file non pubblicabile: ${file}`);
    }
  }
}

export async function assertLocalMedia(folder, file) {
  let current = folder;
  for (const part of file.split('/')) {
    if (!part || part.startsWith('.')) throw new Error('Percorso media non valido');
    current = path.join(current, part);
    if ((await lstat(current)).isSymbolicLink())
      throw new Error('Collegamento media non consentito');
  }
  if (!(await lstat(current)).isFile()) throw new Error('Il media deve essere un file');
}
