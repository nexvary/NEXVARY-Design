import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = 'dist';
const index = await readFile(join(root, 'index.html'), 'utf8');
const entry = index.match(/<script[^>]+src="\.\/(assets\/[^"]+\.js)"/)?.[1];
const assets = await readdir(join(root, 'assets'));
const charts = assets.find((name) => name.startsWith('chart-preview-') && name.endsWith('.js'));

if (!entry || !charts) throw new Error('Expected both the entry and a separate lazy charts bundle');

const budgets = [
  [join(root, entry), 95 * 1024],
  [join(root, 'assets', charts), 170 * 1024],
];
for (const [asset, limit] of budgets) {
  const content = await readFile(asset);
  const sized = gzipSync(content).length;
  process.stdout.write(`${asset}: ${sized} gzip bytes (limit ${limit})\n`);
  if (sized > limit) process.exitCode = 1;
}
