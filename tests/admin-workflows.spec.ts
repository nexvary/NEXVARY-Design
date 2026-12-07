import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, type ViteDevServer } from 'vite';
import { workflowFixture } from './fixtures/admin-workflows/backend';

let server: ViteDevServer;
let origin = '';
let cache: string;
const fixture = workflowFixture(() => origin);

test.beforeAll(async () => {
  cache = await mkdtemp(join(tmpdir(), 'nx-workflow-fixtures-'));
  server = await createServer({
    cacheDir: cache, logLevel: 'error', optimizeDeps: { entries: ['tests/fixtures/admin-workflows/index.html'] },
    server: { host: '127.0.0.1', port: 0, watch: null },
    plugins: [{ name: 'workflow-fixture', configureServer(vite) { vite.middlewares.use(fixture.middleware); } }],
  });
  await server.listen();
  const address = server.httpServer?.address();
  if (!address || typeof address === 'string') throw new Error('Missing loopback server');
  origin = `http://127.0.0.1:${address.port}`;
});
test.afterAll(async () => {
  await server?.close();
  if (cache) await rm(cache, { recursive: true, force: true });
});

async function actor(browser: Browser, organization = 'north', workspace = 'studio', write = true, publish = true) {
  const context = await browser.newContext();
  const { id, csrf } = fixture.session(organization, workspace, write, publish);
  await context.addCookies([{ name: 'workflow', value: id, url: origin, httpOnly: true, sameSite: 'Strict' }]);
  await context.addInitScript((token) => Object.defineProperty(window, 'workflowCsrf', { value: token }), csrf);
  const page = await context.newPage();
  const open = (query: string) => page.goto(`${origin}/tests/fixtures/admin-workflows/?${query}`);
  const post = (data: unknown, token = csrf) => context.request.post(`${origin}/fixture-workflows`, {
    data, headers: { Origin: origin, 'X-CSRF-Token': token },
  });
  return { context, page, open, post };
}

const scope = { organization: 'north', workspace: 'studio' };

test('creates and edits a role, assigns and revokes it, and audits allowed and denied operations', async ({ browser }) => {
  const { context, page, open, post } = await actor(browser);
  try {
    await open('view=roles');
    await expect(page.getByText('Read-only role')).toBeVisible();
    await expect(page.getByLabel('Name', { exact: true })).toBeDisabled();
    await page.getByLabel('Select record').selectOption('');
    await page.getByLabel('Name', { exact: true }).fill('Editorial reviewer');
    await page.getByLabel('Resource scope').selectOption('articles');
    await page.getByLabel('Edit content').check();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Changes saved.')).toBeVisible();
    await page.getByLabel('Select record').selectOption({ label: 'Editorial reviewer' });
    await expect(page.getByLabel('Edit content')).toBeChecked();
    await expect(page.getByLabel('Resource scope')).toHaveValue('articles');
    await page.getByLabel('Name', { exact: true }).fill('Editorial lead');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Editorial lead');
    for (const action of ['Assign role', 'Revoke role']) {
      await page.getByRole('button', { name: action }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: action }).click();
      await expect(page.getByRole('alertdialog')).toBeHidden();
    }
    await expect(page.getByRole('button', { name: 'Assign role' })).toBeVisible();
    const replace = { action: 'save-role', value: { id: 'reader', version: 1, name: 'Changed', resource: 'all', permissions: [] } };
    expect((await post({ scope, mutation: replace })).status()).toBe(403);
    expect((await post({ scope: { ...scope, organization: 'south' }, read: 'roles' })).status()).toBe(403);
    expect((await post({ scope: { ...scope, workspace: 'archive' }, mutation: replace })).status()).toBe(403);
    expect((await post({ scope, read: 'roles' }, 'wrong')).status()).toBe(403);
    expect(fixture.audit.filter((event) => event.scope === 'north:studio').map((event) => event.action))
      .toEqual(expect.arrayContaining(['save-role', 'assign', 'revoke', 'scope-denied', 'mutation-rejected']));
  } finally { await context.close(); }

  const other = await actor(browser, 'south');
  try {
    await other.open('view=roles&org=south');
    await expect(other.page.getByLabel('Member').locator('option')).toHaveText('South editor');
    expect((await other.post({ scope, read: 'roles' })).status()).toBe(403);
  } finally { await other.context.close(); }
});

test('settings preserve changes across validation and transport failures, support cancel, and enforce permission', async ({ browser }) => {
  const { context, page, open, post } = await actor(browser);
  try {
    await open('view=settings');
    const name = page.getByLabel('Name', { exact: true });
    await expect(name).toHaveValue('North');
    await name.fill('Temporary');
    await expect(page.getByText('Unsaved changes')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(name).toHaveValue('North');
    await name.fill('');
    const save = page.getByRole('button', { name: 'Save', exact: true });
    await save.click();
    await expect(page.getByRole('alert')).toHaveText('Review the entered values.');
    await name.fill('Updated North');
    await page.getByLabel('Default language').selectOption('ar');
    await page.getByLabel('Default theme').selectOption('dark');
    await page.getByLabel('Lock inactive sessions').uncheck();
    await page.getByLabel('Integration display name').fill('Calendar');
    await page.getByLabel('Enable notifications').uncheck();
    await page.route('**/fixture-workflows', (route) => route.abort(), { times: 1 });
    await save.click();
    await expect(page.getByRole('alert')).toHaveText('The service could not complete the operation.');
    await expect(name).toHaveValue('Updated North');
    await save.click();
    await expect(page.getByText('Changes saved.')).toBeVisible();
    await expect(save).toBeDisabled();
    const saved = await (await post({ scope, read: 'settings' })).json();
    expect(saved).toMatchObject({ name: 'Updated North', locale: 'ar', theme: 'dark',
      momentaryLock: false, integrationLabel: 'Calendar', notifications: false });
    expect((await post({ scope, mutation: { action: 'save-settings', value: { ...saved, version: 1 } } })).status()).toBe(409);
  } finally { await context.close(); }

  const reader = await actor(browser, 'north', 'studio', false, false);
  try {
    await reader.open('view=settings');
    await reader.page.getByLabel('Name', { exact: true }).fill('Denied');
    await reader.page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(reader.page.getByRole('alert')).toHaveText('This operation was denied.');
  } finally { await reader.context.close(); }
});

test('bilingual content uses text preview, draft, publish, unpublish, revisions, and server permission', async ({ browser }) => {
  const { context, page, open, post } = await actor(browser);
  try {
    await open('view=content&lang=ar');
    await expect(page.getByRole('region', { name: 'إدارة المحتوى' })).toHaveAttribute('dir', 'rtl');
    await page.getByLabel('اختر سجلًا').selectOption('');
    await page.getByLabel('العنوان').fill('Release notes');
    await page.getByLabel('النص').fill('<b>Preview as text</b>');
    await page.getByRole('button', { name: 'المعاينة' }).click();
    const preview = page.getByRole('article', { name: 'المعاينة' });
    await expect(preview).toContainText('<b>Preview as text</b>');
    await expect(preview.locator('b')).toHaveCount(0);
    await page.getByLabel('لغة المحتوى').selectOption('ar');
    await page.getByLabel('العنوان').fill('ملاحظات الإصدار');
    await page.getByLabel('النص').fill('محتوى عربي');
    await page.getByRole('button', { name: 'احفظ' }).click();
    await page.getByLabel('اختر سجلًا').selectOption({ label: 'ملاحظات الإصدار' });
    await expect(page.getByText('مسودة', { exact: true })).toBeVisible();
    await page.getByLabel('لغة المحتوى').selectOption('ar');
    await page.getByLabel('النص').fill('محتوى عربي محدّث');
    await page.getByRole('button', { name: 'احفظ' }).click();
    await expect(page.getByRole('region', { name: 'سجل المراجعات' }).getByRole('listitem')).toHaveCount(2);
    for (const name of ['انشر', 'ألغِ النشر']) {
      await page.getByRole('button', { name, exact: true }).click();
      await page.getByRole('alertdialog').getByRole('button', { name, exact: true }).click();
      await expect(page.getByRole('alertdialog')).toBeHidden();
    }
    await expect(page.getByRole('region', { name: 'سجل المراجعات' }).getByRole('listitem')).toHaveCount(4);
    const data = await (await post({ scope, read: 'content' })).json();
    const article = data.items.find((item: { title: { en: string } }) => item.title.en === 'Release notes');
    expect(article).toMatchObject({ version: 4, published: false, title: { ar: 'ملاحظات الإصدار', en: 'Release notes' } });
    const writer = await actor(browser, 'north', 'studio', true, false);
    try {
      expect((await writer.post({ scope, mutation: { action: 'publish', value: { id: article.id, version: 4 } } })).status()).toBe(403);
    } finally { await writer.context.close(); }
  } finally { await context.close(); }
});

test('scoped workflows remain keyboard accessible on a narrow Arabic viewport', async ({ browser }) => {
  const { context, page, open } = await actor(browser);
  try {
    await page.setViewportSize({ width: 375, height: 780 });
    for (const [view, heading] of [['roles', 'إدارة الأدوار'], ['settings', 'إدارة الإعدادات'], ['content', 'إدارة المحتوى']]) {
      await open(`view=${view}&lang=ar`);
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
      await expect(page.getByRole('group', { busy: false }).first()).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
      const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).include('main').analyze();
      expect(audit.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) }))).toEqual([]);
    }

    const picker = page.getByLabel('اختر سجلًا');
    await picker.focus();
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('لغة المحتوى')).toBeFocused();
  } finally { await context.close(); }
});
