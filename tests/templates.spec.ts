import { expect, test } from '@playwright/test';

test('catalog renders all thirty-four configured administrative templates with sample disclosure', async ({ page }) => {
  await page.goto('/#templates');
  const menu = page.getByRole('combobox', { name: 'Template', exact: true });
  await expect(menu.getByRole('option')).toHaveCount(34);
  const options = await menu.locator('option').evaluateAll((nodes: HTMLOptionElement[]) =>
    nodes.map((node) => ({ id: node.value, title: node.text })));
  const card = page.locator('.nx-template-card');
  for (const option of options) {
    await menu.selectOption(option.id);
    await expect(card.getByRole('heading', { level: 2, name: option.title, exact: true })).toBeVisible();
    await expect(card.locator('h2 svg[data-icon] linearGradient')).toHaveCount(2);
    await expect(card.getByText('Local example fixtures')).toBeVisible();
    await expect(card.getByText('Simulated data', { exact: true })).toBeVisible();
  }
});

test('templates distinguish errors, absence and authorized example actions', async ({ page }) => {
  await page.goto('/#templates');
  await page.getByRole('combobox', { name: 'Template', exact: true }).selectOption('billing');
  await expect(page.getByText('USD 29.00 · Example')).toBeVisible();
  await page.getByRole('button', { name: 'Details', exact: true }).click();
  const detail = page.getByRole('region', { name: 'Details', exact: true });
  await expect(detail.getByRole('button', { name: 'Acknowledge record' })).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Allow sample acknowledgment' }).check();
  await detail.getByRole('button', { name: 'Acknowledge record' }).click();
  const confirmation = page.getByRole('alertdialog', { name: 'Confirm acknowledgment' });
  await confirmation.getByRole('button', { name: 'Acknowledge record' }).click();
  await expect(detail).toHaveCount(0);
  await expect(page.getByRole('cell', { name: 'Ready', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'العربية' }).click();
  await expect(page.getByText('٢٩٫٠٠ دولارًا أمريكيًا · تجريبي')).toBeVisible();
  await page.getByRole('button', { name: 'English' }).click();
  const scenario = page.getByRole('combobox', { name: 'Example scenario' });
  await scenario.selectOption('empty');
  await expect(page.getByText('No records to display.')).toBeVisible();
  await scenario.selectOption('error');
  await expect(page.getByRole('alert')).toContainText('Unable to load these records.');
  await page.getByRole('button', { name: 'العربية' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: 'الفوترة', level: 2 })).toBeVisible();
});

test('templates distinguish permission denial, offline, invalid, partial and stale responses', async ({ page }) => {
  await page.goto('/#templates');
  const main = page.getByRole('main');
  const scenario = main.getByRole('combobox', { name: 'Example scenario' });
  await main.getByRole('combobox', { name: 'Template', exact: true }).selectOption('users');
  await main.getByRole('checkbox', { name: 'Allow sample acknowledgment' }).check();
  await scenario.selectOption('denied');
  await expect(main.getByRole('alert')).toHaveText('Access to these records was denied.');
  await expect(main.getByRole('button', { name: 'Retry' })).toHaveCount(0);
  await expect(main.getByRole('table')).toHaveCount(0);
  await scenario.selectOption('offline');
  await expect(main.getByRole('alert')).toContainText('The record service is offline.');
  await main.getByRole('button', { name: 'Retry' }).click();
  await expect(main.getByRole('alert')).toContainText('The record service is offline.');
  await scenario.selectOption('invalid');
  await expect(main.getByRole('alert')).toContainText('The service rejected the request.');
  await scenario.selectOption('partial');
  await expect(main.getByRole('status').filter({ hasText: 'Some records could not be loaded.' })).toBeVisible();
  await expect(main.getByRole('table')).toBeVisible();
  await main.getByRole('searchbox', { name: 'Filter records' }).fill('unmatched fixture');
  await expect(main.getByText('No records to display.')).toBeVisible();
  await main.getByRole('button', { name: 'Clear filter' }).click();
  await expect(main.getByRole('table')).toBeVisible();
  await scenario.selectOption('stale');
  await expect(main.getByRole('status').filter({ hasText: 'Showing previously fetched records.' })).toBeVisible();
  await expect(main.locator('time')).toHaveAttribute('datetime', '2026-01-01T10:42:00.000Z');
  await main.getByRole('button', { name: 'Details', exact: true }).click();
  await expect(main.getByRole('button', { name: 'Acknowledge record' })).toHaveCount(0);

  await main.getByRole('combobox', { name: 'Template', exact: true }).selectOption('system-health');
  await expect(main.getByText('Simulated monitor')).toBeVisible();
  await expect(main.locator('time')).toHaveAttribute('datetime', '2026-01-01T10:42:00.000Z');
  await scenario.selectOption('offline');
  await expect(main.getByRole('alert')).toContainText('The record service is offline.');
  await expect(main.getByText('Simulated monitor')).toHaveCount(0);
});

test('template loading can be canceled and a replaced request never revives old records', async ({ page }) => {
  await page.clock.install();
  await page.goto('/#templates');
  const main = page.getByRole('main');
  const scenario = main.getByRole('combobox', { name: 'Example scenario' });
  await scenario.selectOption('slow');
  await expect(main.getByRole('status').filter({ hasText: 'Loading template records' })).toBeVisible();
  await main.getByRole('button', { name: 'Cancel loading' }).click();
  await page.clock.fastForward(5000);
  await expect(main.getByRole('status').filter({ hasText: 'Loading canceled' })).toBeVisible();
  await main.getByRole('button', { name: 'Retry' }).click();
  await expect(main.getByRole('status').filter({ hasText: 'Loading template records' })).toBeVisible();
  await scenario.selectOption('empty');
  await page.clock.fastForward(5000);
  await expect(main.getByText('No records to display.')).toBeVisible();
  await expect(main.getByRole('button', { name: 'Details', exact: true })).toHaveCount(0);
});
