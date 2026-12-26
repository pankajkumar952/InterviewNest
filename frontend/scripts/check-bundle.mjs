import { gzipSync } from 'node:zlib';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const distDirectory = path.resolve(scriptDirectory, '../dist');
const html = readFileSync(path.join(distDirectory, 'index.html'), 'utf8');
const sitemap = readFileSync(path.join(distDirectory, 'sitemap.xml'), 'utf8');
const robots = readFileSync(path.join(distDirectory, 'robots.txt'), 'utf8');
const entryPath = html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];

if (!entryPath) throw new Error('Production entry script was not found in dist/index.html');
if (!/<link rel="canonical" href="https:\/\/[^"]+\/" \/>/.test(html)) {
  throw new Error('Production homepage canonical URL was not generated');
}
if (!sitemap.includes('<loc>https://') || !sitemap.includes('/support</loc>')) {
  throw new Error('Production sitemap is missing absolute public route URLs');
}
if (!robots.includes('Sitemap: https://') || !robots.includes('/sitemap.xml')) {
  throw new Error('Production robots.txt is missing the absolute sitemap location');
}

const entry = readFileSync(path.join(distDirectory, entryPath.replace(/^\//, '')), 'utf8');
const entryGzipBytes = gzipSync(entry).byteLength;
const maxEntryGzipBytes = 100 * 1024;
if (entryGzipBytes > maxEntryGzipBytes) {
  throw new Error(`Initial JavaScript is ${entryGzipBytes} gzip bytes; budget is ${maxEntryGzipBytes}`);
}

const sdkNames = ['socket.io-client', 'livekit-client', '@mediapipe/', '@heygen/'];
const entryHasSdk = sdkNames.some((name) => entry.includes(name));
if (entryHasSdk) {
  throw new Error('A real-time or avatar SDK was included in the initial JavaScript entry');
}

const maxChunkGzipBytes = 150 * 1024;
const oversizedChunks = readdirSync(path.join(distDirectory, 'assets'))
  .filter((name) => name.endsWith('.js'))
  .map((name) => ({
    name,
    gzipBytes: gzipSync(readFileSync(path.join(distDirectory, 'assets', name))).byteLength,
  }))
  .filter((chunk) => chunk.gzipBytes > maxChunkGzipBytes);

if (oversizedChunks.length) {
  throw new Error(
    `JavaScript chunks exceeded ${maxChunkGzipBytes} gzip bytes: ` +
    oversizedChunks.map((chunk) => `${chunk.name} (${chunk.gzipBytes})`).join(', ')
  );
}

console.log(`Bundle budgets passed: entry ${entryGzipBytes} gzip bytes; chunks <= ${maxChunkGzipBytes}.`);
