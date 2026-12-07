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

test('component family links, interactive dashboard scenarios and documented verification stay reachable', async ({ page }) => {
  await page.goto('/#documentation');
  const families = page.getByRole('navigation', { name: 'Component families' });
  await expect(families.getByRole('link')).toHaveCount(10);
  await expect(families.getByRole('link', { name: 'Form fields and validation' })).toHaveAttribute('href', '#components');
  await expect(families.getByRole('link', { name: 'Identity workflows' })).toHaveAttribute('href', '#identity-preview');
  await expect(families.getByRole('link', { name: 'Security diagnostics' })).toHaveAttribute('href', '#diagnostics');
  const dashboard = page.locator('.nx-template-card').filter({ has: page.getByRole('heading', { name: 'Main Dashboard' }) });
  await expect(dashboard.getByText('Active', { exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Dashboard scenario' }).selectOption('supportDesk');
  await expect(dashboard.getByText('Degraded', { exact: true })).toBeVisible();
  await expect(dashboard.getByText('Operations workspace', { exact: true })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Accessibility and migration' }).click();
  await expect(page.getByText(/manual screen-reader review is still required/)).toBeVisible();
  await expect(page.getByText(/0\.0\.0 to 0\.0\.1 package migration/)).toBeVisible();
  await expect(page.getByText('npm run verify:updates', { exact: false })).toBeVisible();
  await page.getByRole('tab', { name: 'Examples' }).click();
  await families.getByRole('link', { name: 'Form fields and validation' }).click();
  await expect(page.getByRole('textbox', { name: 'Sample name' })).toBeVisible();
});
