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

  const scenario = page.getByRole('combobox', { name: 'Example scenario' });
  await scenario.selectOption('empty');
  await expect(page.getByText('No records to display.')).toBeVisible();
  await scenario.selectOption('error');
  await expect(page.getByRole('alert')).toContainText('Unable to load these records.');
  await page.getByRole('button', { name: 'العربية' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: 'الفوترة', level: 2 })).toBeVisible();
});
