import { expect, test } from '@playwright/test';

test('renders all chart variants with labeled synthetic data and a readable table', async ({ page }) => {
  await page.goto('/#charts');
  const card = page.locator('.nx-chart-card');
  const select = page.getByRole('combobox', { name: 'Chart type' });
  const figures = {
    line: 'Line', area: 'Area', bar: 'Bar', stacked: 'Stacked bars', pie: 'Pie', donut: 'Donut',
    radar: 'Radar', scatter: 'Scatter', heatmap: 'Heatmap', gauge: 'Gauge', sparkline: 'Sparkline',
  };
  for (const [id, name] of Object.entries(figures)) {
    await select.selectOption(id);
    await expect(card.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(card.getByText('Simulated data', { exact: true })).toBeVisible();
    const rendered = id === 'heatmap' ? '.nx-heatmap-cell' : id === 'gauge' ? 'meter' : '.recharts-surface';
    await expect(card.locator(rendered).first()).toBeVisible();
    await page.getByRole('checkbox', { name: 'Stream example updates' }).focus();
    await page.keyboard.press('Tab');
    await expect(card.getByText('View chart data')).toBeFocused();
  }
  await page.keyboard.press('Enter');
  await expect(card.getByRole('table', { name: 'Sparkline' }).getByRole('row')).toHaveCount(8);
});

test('labels unavailable, stale, error, loading and partial data without inventing missing points', async ({ page }) => {
  await page.goto('/#charts');
  const card = page.locator('.nx-chart-card');
  const select = page.getByRole('combobox', { name: 'Data state' });
  for (const [value, label] of [
    ['empty', 'No data'], ['loading', 'Loading data'], ['error', 'Data could not be loaded'], ['unavailable', 'Source unavailable'],
  ]) {
    await select.selectOption(value!);
    await expect(card.getByRole('status')).toHaveText(label!);
    await expect(card.locator('.nx-chart-canvas')).toHaveCount(0);
  }
  await select.selectOption('stale');
  await expect(card.getByText('Stale data', { exact: true })).toBeVisible();
  await select.selectOption('partial');
  await expect(card.getByText('Partial data', { exact: true })).toBeVisible();
  await card.getByText('View chart data').click();
  await expect(card.getByRole('cell', { name: 'Unavailable', exact: true })).toHaveCount(1);
});

test('comparison and streaming controls update charts with a localized readable summary', async ({ page }) => {
  await page.clock.install();
  await page.goto('/#charts');
  await expect(page.locator('.metric-card').getByText('412', { exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Time range' }).selectOption('monthly');
  await expect(page.locator('.metric-card').getByText('620', { exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Stream example updates' }).check();
  await page.clock.fastForward(1100);
  await expect(page.locator('.metric-card').getByText('621', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'العربية' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: 'معاينة الرسوم', level: 1 })).toBeVisible();
  await expect(page.locator('.nx-chart-meta')).toContainText('بيانات المعرض');
});
