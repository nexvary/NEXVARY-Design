import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve, sep } from 'node:path';
import { chromium, expect } from '@playwright/test';

const project = JSON.parse(await readFile('package.json', 'utf8'));
const temporary = await mkdtemp(join(tmpdir(), 'nx-package-consumers-'));
const examples = ['react-vite', 'react-rest', 'laravel-inertia'];

function npm(args, cwd, capture = false) {
  return execFileSync('npm', args, capture ? { cwd, encoding: 'utf8' } : { cwd, stdio: 'inherit' });
}

async function serve(path, callback) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      const target = resolve(path, `.${url.pathname === '/' ? '/index.html' : url.pathname}`);
      if (!target.startsWith(`${path}${sep}`)) throw new Error('Out of scope');
      response.setHeader('Content-Type', types[extname(target)] ?? 'application/octet-stream');
      response.end(await readFile(target));
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  try { await callback(`http://127.0.0.1:${server.address().port}/`); }
  finally { await new Promise((done) => server.close(done)); }
}

try {
  const packed = project.workspaces.map((item) => {
    const directory = resolve(item);
    const [output] = JSON.parse(npm(['pack', '--json', '--pack-destination', temporary], directory, true));
    if (!output.integrity || !output.files.some(({ path }) => path === 'dist/index.js') ||
      !output.files.some(({ path }) => path === 'dist/types/index.d.ts')) {
      throw new Error(`Missing bundle, integrity or declarations for ${item}`);
    }
    return join(temporary, output.filename);
  });

  for (const example of examples) {
    const source = resolve('examples', example);
    const instance = join(temporary, example);
    await cp(source, instance, { recursive: true, filter: (file) => !['vendor', 'node_modules', 'dist', 'build'].includes(basename(file)) });
    npm(['install', '--ignore-scripts', '--package-lock=false', '--no-audit', '--no-fund', ...packed], instance);
    npm(['run', 'build'], instance);
    if (example === 'laravel-inertia') {
      await stat(join(instance, 'public/build/app.js'));
      await stat(join(instance, 'public/build/app.css'));
    }
  }

  const browser = await chromium.launch({ executablePath: process.env.NX_CHROMIUM_PATH });
  try {
    const page = await browser.newPage();
    await serve(join(temporary, 'react-vite', 'dist'), async (url) => {
      await page.goto(url);
      await expect(page.getByRole('heading', { name: 'Sample workspace' })).toBeVisible();
      await page.getByRole('link', { name: 'Display settings' }).click();
      await expect(page.getByRole('heading', { name: 'Display settings' })).toBeVisible();
    });
    await serve(join(temporary, 'react-rest', 'dist'), async (url) => {
      await page.goto(url);
      await expect(page.getByText('Example service · 24')).toBeVisible();
    });
  } finally { await browser.close(); }

  process.stdout.write('Ten tarballs installed in three independent consumers. React/Vite and REST browser smoke checks passed.\n');
} finally {
  await rm(temporary, { recursive: true, force: true });
}
