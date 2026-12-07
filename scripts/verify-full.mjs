import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { access, cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const bundle = resolve(process.argv[2] ?? 'full-bundle');
const evidence = resolve(process.env.NX_FULL_EVIDENCE ?? 'full-evidence');
const temporary = await mkdtemp(join(tmpdir(), 'nexvary-qualification-'));
const target = join(temporary, 'Full console');
const next = join(temporary, 'Side by side Custom');
const windows = process.platform === 'win32';
const wrappers = { install: 'Install', start: 'Start', stop: 'Stop' };
const capture = (...args) => execFileSync(...args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
function wrapper(action, root, args) {
  const file = join(root, windows ? `${wrappers[action]}-NEXVARY-Design.cmd` : `${action}.sh`);
  if (!windows) return capture('bash', [file, ...args]);
  const arguments_ = [file, ...args];
  if (arguments_.some((value) => /["%\r\n]/.test(value))) throw new Error('Unsupported test path for cmd.exe.');
  return execFileSync('cmd.exe', ['/d', '/s', '/c', `"${arguments_.map((value) => `"${value}"`).join(' ')}"`],
    { windowsVerbatimArguments: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
}

try {
  await mkdir(evidence, { recursive: true });
  const command = ['--target', target, '--template', 'full', '--locale', 'en', '--theme', 'signature', '--yes', '--no-open'];
  const output = wrapper('install', bundle, command);
  const url = output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert(url, 'Installer must build and start the installed application.');
  assert.equal((await fetch(url)).status, 200);
  const packageManifest = JSON.parse(await readFile(join(target, 'package.json'), 'utf8'));
  assert.equal(Object.keys(packageManifest.dependencies).filter((key) => key.startsWith('@nexvary/')).length, 10);
  assert.deepEqual(await readFile(join(target, 'dist', 'brand', 'nexvary-corporate-seal.webp')),
    await readFile('public/brand/nexvary-corporate-seal.webp'));
  assert.throws(() => wrapper('install', bundle, command), 'An occupied destination must reject a second install.');
  assert.throws(() => wrapper('stop', bundle, ['--target', join(temporary, 'missing')]), 'Stop must not resolve an unrelated process.');
  const state = JSON.parse(await readFile(join(target, '.nexvary-preview.json'), 'utf8'));
  assert.equal(state.port, Number(new URL(url).port));
  assert.equal((await fetch(url + '/__nx-stop', { method: 'POST' })).status, 403);
  const repeated = wrapper('start', target, ['--no-open']);
  assert(repeated.includes(url));
  execFileSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', '--config', 'playwright.installed.config.ts', '--update-snapshots=none'], {
    stdio: 'inherit', env: { ...process.env, NX_FULL_URL: url, NX_FULL_EVIDENCE: evidence },
  });
  const previous = await readFile(join(target, 'dist', 'index.html'));
  const custom = wrapper('install', bundle, ['--target', next, '--template', 'custom', '--modules', 'clock', '--locale', 'ar', '--yes', '--no-open']);
  assert(custom.includes('Skipped optional modules: authentication, charts, diagnostics, updates'));
  assert((await readFile(join(next, 'dist', 'index.html'), 'utf8')).includes('lang="ar"'));
  wrapper('stop', next, []);
  assert.deepEqual(await readFile(join(target, 'dist', 'index.html')), previous);
  if (process.env.NX_FULL_PREVIEW) await cp(join(target, 'dist'), resolve(process.env.NX_FULL_PREVIEW), { recursive: true });
  wrapper('stop', target, []);
  await assert.rejects(fetch(url));
  await assert.rejects(access(join(target, '.nexvary-preview.json')));
  process.stdout.write(`Full package and loopback lifecycle verified on ${process.platform}.\n`);
} finally {
  for (const item of [target, next]) {
    try { await access(join(item, '.nexvary-preview.json')); wrapper('stop', item, []); }
    catch (error) { if (error.code !== 'ENOENT') console.error('Preview cleanup:', error.message); }
  }
  await rm(temporary, { recursive: true, force: true });
}
