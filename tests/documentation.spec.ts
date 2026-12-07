import { expect, test } from '@playwright/test';

test('documentation previews theme, width, direction and live tokens', async ({ page }) => {
  await page.goto('/#documentation');
  await page.getByRole('combobox', { name: 'Preview theme' }).selectOption('light');
  await page.getByRole('combobox', { name: 'Preview width' }).selectOption('phone');
  await page.getByRole('combobox', { name: 'Preview direction' }).selectOption('rtl');
  const preview = page.locator('.nx-docs-frame');
  await expect(preview).toHaveAttribute('data-preview-width', '360');
  await expect(preview).toHaveAttribute('dir', 'rtl');
  await page.getByRole('tab', { name: 'Tokens and icons' }).click();
  await expect(page.getByText('#eff4fa', { exact: true })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Filter icons' }).fill('passkeys');
  await expect(page.locator('.nx-icon-gallery li')).toHaveCount(1);
  await expect(page.locator('.nx-icon-gallery li')).toHaveText('passkeys');
});

test('documentation shows install commands, copy feedback and all three example links', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      value: (value: string) => { sessionStorage.setItem('test-docs-copy', value); return Promise.resolve(); },
    });
  });
  await page.goto('/#documentation');
  await page.getByRole('tab', { name: 'Integration' }).click();
  const tab = page.getByRole('tabpanel', { name: 'Integration' });
  await expect(tab.getByRole('link')).toHaveCount(3);
  await tab.getByRole('button', { name: 'Copy code' }).click();
  await expect(tab.getByRole('status')).toHaveText('Code copied.');
  expect(await page.evaluate(() => sessionStorage.getItem('test-docs-copy'))).toContain('npm run build:packages');
  await page.getByRole('button', { name: 'العربية' }).click();
  await expect(page.getByRole('heading', { name: 'توثيق نظام التصميم', level: 1 })).toBeVisible();
});
