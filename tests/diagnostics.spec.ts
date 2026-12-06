import { expect, test } from '@playwright/test';

test('diagnostics keeps illustrative results out of disconnected real modes', async ({ page }) => {
  const mutations: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') mutations.push(request.method());
  });
  await page.goto('/#diagnostics');
  const main = page.getByRole('main');
  await expect(main.getByText('Simulated data')).toBeVisible();
  await expect(main.getByRole('combobox', { name: 'Diagnostic preset' }).getByRole('option')).toHaveCount(12);
  await main.getByRole('button', { name: 'Run diagnostics' }).click();
  await expect(main.getByRole('heading', { name: 'Results' })).toBeVisible();
  await expect(main.getByText('Completed 1 · Needs review 1 · Unavailable or denied 1')).toBeVisible();
  for (const name of ['Local Inspection', 'Agent-Based Inspection']) {
    await main.getByRole('button', { name, exact: true }).click();
    await expect(main.getByText('No authorized inspection service is connected for this mode.')).toBeVisible();
    await expect(main.getByRole('button', { name: 'Run diagnostics' })).toBeDisabled();
    await expect(main.getByRole('heading', { name: 'Results' })).toHaveCount(0);
  }
  expect(mutations).toEqual([]);
});

test('manual registry offers read-only local command copy and Arabic controls', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      value: (value: string) => { sessionStorage.setItem('test-command', value); return Promise.resolve(); },
    });
  });
  await page.goto('/#diagnostics');
  const main = page.getByRole('main');
  await main.getByRole('button', { name: 'Manual Diagnostics' }).click();
  await expect(main.getByRole('button', { name: 'Copy command' })).toHaveCount(4);
  const card = main.locator('.diagnostic-manual .diagnostic-card').filter({ hasText: 'List local listeners' });
  await card.getByRole('button', { name: 'Copy command' }).click();
  await expect(main.getByRole('status')).toHaveText('Copied');
  expect(await page.evaluate(() => sessionStorage.getItem('test-command'))).toBe('ss -lntu');
  await page.getByRole('button', { name: 'العربية' }).click();
  await expect(main.getByRole('heading', { name: 'أوامر الطرفية الأمنية' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});
