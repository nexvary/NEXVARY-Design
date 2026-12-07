import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const pageNames = [
  'Overview', 'Security command', 'Security Terminal & Diagnostics', 'Audit log', 'Users & roles', 'Identity security', 'Sessions',
  'Content', 'Languages', 'Redirects', 'Product catalog', 'Contact requests', 'Service settings',
  'Deployments', 'Updates', 'Recovery & rollback', 'Settings', 'Sign-in preview',
  'Password confirmation', 'MFA challenge', 'Component preview', 'Data table preview', 'Administrative templates', 'Update center preview', 'Design system documentation', 'Chart preview', 'Account workflow preview', 'About the Developer', 'Passkey preview',
];

test('renders every owner-console view from the navigation', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Navigation' });
  await expect(nav.getByRole('link')).toHaveCount(pageNames.length);
  for (const name of pageNames) {
    const link = nav.getByRole('link', { name, exact: true });
    await link.click();
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
    await expect(link).toHaveAttribute('aria-current', 'page');
    if (!['About the Developer', 'Security Terminal & Diagnostics', 'Chart preview', 'Account workflow preview', 'Administrative templates', 'Update center preview', 'Design system documentation'].includes(name)) await expect(page.getByRole('main').getByText('Simulated data', { exact: true })).toBeVisible();
  }
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'About the Developer', level: 1 })).toBeVisible();
});

test('dashboard changes example periods and exposes chart values', async ({ page }) => {
  await page.goto('/');
  await page.getByText('View chart values').click();
  await expect(page.getByRole('row')).toHaveCount(8);
  await expect(page.getByRole('cell', { name: '23', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '30 days' }).click();
  await expect(page.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('cell', { name: '19', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: '23', exact: true })).toHaveCount(0);
});

test('filters records and handles bidi search and locale persistence', async ({ page }) => {
  await page.goto('/#users');
  const search = page.getByRole('searchbox', { name: 'Search records' });
  await search.fill('reviewer');
  await expect(page.getByRole('row')).toHaveCount(2);
  await search.fill('missing');
  await expect(page.getByText('No records match your search.')).toBeVisible();
  await page.getByRole('button', { name: 'العربية' }).click();
  await page.getByRole('searchbox', { name: 'ابحث في السجلات' }).fill('مُـرَاجِع تَجْرِيبِي');
  await expect(page.getByRole('row')).toHaveCount(2);
  await expect(page.getByRole('rowheader', { name: 'مراجع تجريبي' })).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { level: 1, name: 'المستخدمون والأدوار' })).toBeVisible();
});

test('serves the extracted redirect icons and both original notices', async ({ page, request }) => {
  await page.goto('/#redirects');
  const icons = page.locator('.redirect-gallery img');
  await expect(icons).toHaveCount(12);
  for (const icon of await icons.all()) {
    await expect.poll(() => icon.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  }
  for (const path of ['LICENSE-REDIRECT-ICONS.txt', 'kufi-OFL.txt', 'bundled-javascript.md']) {
    const response = await request.get(`/licenses/${path}`);
    expect(response.ok()).toBeTruthy();
    expect(await response.text()).not.toContain('<!doctype html>');
  }
});

test('authentication previews perform no network requests or credential writes', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (['xhr', 'fetch'].includes(request.resourceType()) || request.method() !== 'GET') requests.push(request.url());
  });
  await page.goto('/#login');
  await expect(page.getByLabel('Sample password')).toHaveAttribute('readonly', '');
  await page.getByRole('button', { name: 'Preview next step' }).click();
  await expect(page.getByRole('status')).toContainText('Preview complete');
  expect(requests).toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['nx-showcase-locale']);
});

for (const width of [360, 390, 768, 1024, 1440, 1920]) {
  test(`fits viewport in both directions at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/');
    for (const locale of ['en', 'ar']) {
      if (locale === 'ar') await page.getByRole('button', { name: 'العربية' }).click();
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
      const assets = await page.evaluate(async () => {
        await document.fonts.ready;
        return {
          scrollWidth: document.documentElement.scrollWidth,
          contentWidth: document.documentElement.clientWidth,
        };
      });
      expect(assets.scrollWidth).toBeLessThanOrEqual(assets.contentWidth);
    }
  });
}

test('mobile drawer supports keyboard dismiss and RTL navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByText('Skip to content')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  const menu = page.getByRole('button', { name: 'Navigation', exact: true });
  await menu.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(menu).toBeFocused();
  await page.getByRole('button', { name: 'العربية' }).click();
  await page.getByRole('button', { name: 'التنقل', exact: true }).click();
  const drawer = page.getByRole('dialog');
  await expect(drawer).toBeVisible();
  expect(await drawer.evaluate((element) => element.getBoundingClientRect().right)).toBe(390);
  await drawer.getByRole('link', { name: 'الجلسات', exact: true }).click();
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page.getByRole('heading', { name: 'الجلسات', level: 1 })).toBeVisible();
});

test('axe finds no WCAG A/AA violations in sampled flows', async ({ page }) => {
  await page.goto('/');
  async function check() {
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
  }
  await check();
  await page.setViewportSize({ width: 390, height: 850 });
  await page.getByRole('button', { name: 'العربية' }).click();
  await check();
  await page.getByRole('button', { name: 'التنقل', exact: true }).click();
  await check();
  await page.getByRole('dialog').getByRole('link', { name: 'المستخدمون والأدوار' }).click();
  await check();
  await page.goto('/#mfa');
  await check();
});
