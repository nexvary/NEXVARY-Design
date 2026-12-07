import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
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

async function serve(path, callback, workflow) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp' };
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      if (workflow && url.pathname === '/example-settings') {
        await workflow.handle(request, response);
        return;
      }
      const target = resolve(path, `.${url.pathname === '/' ? '/index.html' : url.pathname}`);
      if (!target.startsWith(`${path}${sep}`)) throw new Error('Out of scope');
      response.setHeader('Content-Type', types[extname(target)] ?? 'application/octet-stream');
      if (workflow && url.pathname === '/') {
        const html = await readFile(target, 'utf8');
        response.setHeader('Set-Cookie', `example=${workflow.session}; HttpOnly; SameSite=Strict; Path=/`);
        response.end(html.replace(/<script\b/i, `<meta name="example-workflow-csrf" content="${workflow.csrf}"><script`));
      } else response.end(await readFile(target));
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  try { await callback(`http://127.0.0.1:${server.address().port}/`); }
  finally { await new Promise((done) => server.close(done)); }
}

function exampleWorkflow() {
  const session = randomUUID();
  const csrf = randomUUID();
  let settings = { id: 'settings', version: 1, name: 'Packaged example', locale: 'en', theme: 'system',
    momentaryLock: true, integrationLabel: '', notifications: true };

  return { session, csrf, async handle(request, response) {
    const origin = `http://${request.headers.host}`;
    if (request.method !== 'POST' || request.headers.origin !== origin ||
      request.headers.cookie !== `example=${session}` || request.headers['x-csrf-token'] !== csrf ||
      request.headers['content-type'] !== 'application/json') {
      response.writeHead(403).end();
      return;
    }
    let body = '';
    for await (const chunk of request) {
      body += chunk;
      if (body.length > 4096) { response.writeHead(413).end(); return; }
    }
    const input = JSON.parse(body);
    if (input.scope?.organization !== 'example-org' || input.scope.workspace !== 'operations') {
      response.writeHead(403).end();
      return;
    }
    if (input.read === 'settings') {
      response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(settings));
      return;
    }
    const draft = input.mutation?.value;
    if (input.mutation?.action !== 'save-settings' || draft?.id !== settings.id ||
      typeof draft.name !== 'string' || !draft.name.trim() || draft.name.length > 100) {
      response.writeHead(422).end();
      return;
    }
    if (draft.version !== settings.version) { response.writeHead(409).end(); return; }
    settings = { ...settings, name: draft.name.trim(), version: settings.version + 1 };
    response.writeHead(204).end();
  } };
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
    if (example === 'react-vite') {
      const branding = join(instance, 'public', 'product');
      await mkdir(branding, { recursive: true });
      for (const tone of ['day', 'night']) {
        await cp(resolve(`packages/admin/brand/nexvary-${tone}-background-768.webp`), join(branding, `${tone}.webp`));
      }
    }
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
      const workspace = page.locator('.admin-workspace');
      await expect(workspace).toHaveCSS('background-image', /nexvary-night-background/);
      const customNight = page.waitForResponse('**/product/night.webp');
      await page.goto(url + '?productBrand');
      expect((await customNight).ok()).toBeTruthy();
      await expect(workspace).toHaveCSS('background-image', /product\/night.webp/);
      const customDay = page.waitForResponse('**/product/day.webp');
      await page.locator('html').evaluate((element) => { element.dataset.theme = 'light'; });
      expect((await customDay).ok()).toBeTruthy();
      await expect(workspace).toHaveCSS('background-image', /product\/day.webp/);
      const chartRequest = page.waitForResponse((response) => /\/assets\/analytics-[^/]+\.js$/.test(response.url()));
      await page.getByRole('link', { name: 'Product analytics', exact: true }).click();
      expect((await chartRequest).ok()).toBeTruthy();
      const profile = page.getByRole('combobox', { name: 'Product profile' });
      await expect(profile.getByRole('option')).toHaveCount(6);
      const examples = ['Support response volume', 'Research review activity', 'Message delivery volume',
        'Managed workspace requests', 'Publishing activity', 'Urban project activity'];
      for (const [index, title] of examples.entries()) {
        await profile.selectOption(String(index));
        await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
        await expect(page.locator('.nx-chart-canvas svg').first()).toBeVisible();
      }
      await page.getByRole('combobox', { name: 'Language' }).selectOption('ar');
      await expect(page.getByRole('heading', { name: 'نشاط المشاريع الحضرية', exact: true })).toBeVisible();
      await page.getByText('اعرض بيانات الرسم', { exact: true }).click();
      await expect(page.getByRole('cell', { name: '١٨', exact: true })).toBeVisible();

    });
    await serve(join(temporary, 'react-rest', 'dist'), async (url) => {
      await page.goto(url);
      await expect(page.getByText('Example service · 24')).toBeVisible();
      const status = page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Example service' }) });
      await expect(status.getByRole('cell', { name: 'Degraded' })).toBeVisible();
      const settings = page.getByRole('region', { name: 'Manage settings' });
      const name = settings.getByLabel('Name', { exact: true });
      await expect(name).toHaveValue('Packaged example');
      await name.fill('Saved from installed package');
      await settings.getByRole('button', { name: 'Save', exact: true }).click();
      await expect(settings.getByText('Changes saved.')).toBeVisible();
      await page.reload();
      await expect(name).toHaveValue('Saved from installed package');
    }, exampleWorkflow());
  } finally { await browser.close(); }

  process.stdout.write('Ten tarballs installed in three independent consumers. React/Vite and REST browser smoke checks passed, including six analytics profiles and a scoped settings save from installed packages.\n');
} finally {
  await rm(temporary, { recursive: true, force: true });
}
