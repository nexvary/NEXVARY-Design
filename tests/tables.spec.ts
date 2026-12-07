import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { matchesUtcDateRange } from '../packages/tables/date-range';
import { makeCsv } from '../packages/tables/export';

test('CSV quotes delimiters and escapes text formulas without changing numeric export values', () => {
  const csv = makeCsv({
    columns: ['Account', 'Comment'],
    rows: [['=1+1', 'name, "note"'], [' \u200b@SUM(1)', -42], ['\tformula', '+3'], [null, 'safe']],
  });
  expect(csv.split('\r\n')).toEqual([
    '"Account","Comment"', '"\'=1+1","name, ""note"""', '"\' \u200b@SUM(1)","-42"', '"\'\tformula","\'+3"', '"","safe"',
  ]);
});

test('table sorts, filters, paginates and opens a record detail', async ({ page }) => {
  await page.goto('/#tables');
  const table = page.getByRole('table', { name: 'Synthetic accounts table' });
  await expect(table.getByRole('row')).toHaveCount(11);
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByText('Page 2')).toBeVisible();
  await table.getByRole('button', { name: 'Account' }).click();
  await expect(table.getByRole('columnheader', { name: 'Account' })).toHaveAttribute('aria-sort', 'ascending');
  await expect(page.getByText('Page 1')).toBeVisible();
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('review');
  await expect(table.getByRole('cell', { name: 'Active', exact: true })).toHaveCount(0);
  await page.getByRole('searchbox', { name: 'Search accounts' }).fill('Demo account 1');
  const row = table.getByRole('row').filter({ has: page.getByRole('cell', { name: 'Demo account 1', exact: true }) });
  await row.getByRole('button', { name: 'Details' }).click();
  const detail = page.getByRole('region', { name: 'Details' });
  await expect(detail).toContainText('Demo account 1');
  await expect(detail).toBeFocused();
  await page.getByRole('button', { name: 'Close details' }).click();
  await expect(row.getByRole('button', { name: 'Details' })).toBeFocused();
  await page.getByLabel('From date').fill('2026-01-01');
  await expect(page.getByText('No accounts match these filters.')).toBeVisible();
});

test('column layout can be reordered, resized and restored', async ({ page }) => {
  await page.goto('/#tables');
  await page.getByText('Manage columns', { exact: true }).click();
  await page.getByRole('button', { name: 'Move earlier Created' }).click();
  const table = page.getByRole('table');
  await expect(table.getByRole('columnheader').nth(2)).toContainText('Created');
  const width = page.getByRole('slider', { name: 'Column width Created' });
  await width.focus();
  await page.keyboard.press('End');
  await expect(width).toHaveValue('480');
  await page.getByRole('button', { name: 'Save view' }).click();
  await page.getByRole('checkbox', { name: 'Created', exact: true }).uncheck();
  await expect(table.getByRole('columnheader', { name: 'Created' })).toHaveCount(0);
  await page.reload();
  await page.getByText('Manage columns', { exact: true }).click();
  await page.getByRole('button', { name: 'Restore saved view' }).click();
  await expect(table.getByRole('columnheader').nth(2)).toContainText('Created');
  await expect(page.getByRole('slider', { name: 'Column width Created' })).toHaveValue('480');
});

test('synthetic service supports pagination, virtual rows and authorized export', async ({ page }) => {
  await page.goto('/#tables');
  const csv = page.getByRole('button', { name: 'Export CSV' });
  await expect(csv).toBeDisabled();
  await page.getByRole('checkbox', { name: 'Simulate server pagination' }).check();
  const search = page.getByRole('searchbox', { name: 'Search accounts' });
  await search.fill('not-found');
  await search.fill('sample');
  await expect(page.getByRole('cell', { name: '=SAMPLE(3)', exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Grant demo export capability' }).check();
  const download = page.waitForEvent('download');
  await csv.click();
  expect(await readFile(await (await download).path(), 'utf8')).toContain('"\'=SAMPLE(3)"');
  const json = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  expect(JSON.parse(await readFile(await (await json).path(), 'utf8')).rows).toHaveLength(1);
  await search.fill('');
  await page.getByRole('combobox', { name: 'Rows per page' }).selectOption('100');
  await page.getByRole('checkbox', { name: 'Virtualize rows' }).check();
  const scroller = page.locator('.nx-table-scroll');
  await expect(scroller.getByRole('cell', { name: 'Demo account 1', exact: true })).toBeVisible();
  await expect.poll(async () => scroller.locator('.nx-table-data-row').count()).toBeLessThan(24);
  await scroller.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await expect(page.getByRole('cell', { name: 'Demo account 100', exact: true })).toBeVisible();
});

test('opt-in bulk action applies only to selected examples', async ({ page }) => {
  await page.goto('/#tables');
  const button = page.getByRole('button', { name: 'Archive selected examples' });
  await page.getByRole('checkbox', { name: 'Select row demo-1', exact: true }).check();
  await expect(button).toBeDisabled();
  await page.getByRole('checkbox', { name: 'Grant demo export capability' }).check();
  await expect(button).toBeEnabled();
  await button.click();
  await expect(page.getByRole('cell', { name: 'Demo account 1', exact: true })).toHaveCount(0);
  await expect(page.getByRole('cell', { name: 'Demo account 2', exact: true })).toBeVisible();
  await expect(button).toBeDisabled();
});

test('a wide table exposes a visible keyboard scroll region without an extra desktop tab stop', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 840 });
  await page.goto('/#tables');
  const scroller = page.getByRole('region', { name: 'Synthetic accounts table', exact: true });
  await expect(scroller).toHaveAttribute('tabindex', '0');
  await scroller.focus();
  await expect(scroller).toBeFocused();
  await expect(scroller).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => scroller.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  await expect(scroller.getByRole('table')).toHaveAccessibleName('Synthetic accounts table');
  await page.getByRole('button', { name: 'العربية' }).click();
  const rtl = page.getByRole('region', { name: 'جدول حسابات اصطناعية', exact: true });
  await rtl.focus();
  await expect(rtl).toHaveCSS('direction', 'rtl');
  await expect(rtl.getByRole('columnheader').first()).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(rtl).toHaveCount(0);
  await expect(page.getByRole('table', { name: 'جدول حسابات اصطناعية', exact: true })).toBeVisible();
});

test('named table views persist separate layouts and print includes labeled headers and full virtual pages', async ({ page }) => {
  await page.goto('/#tables');
  const table = page.getByRole('table', { name: 'Synthetic accounts table' });
  await page.getByText('Manage columns', { exact: true }).click();
  const view = page.getByRole('combobox', { name: 'Saved view' });
  const accountDate = page.getByRole('checkbox', { name: 'Created', exact: true });
  const status = page.getByRole('checkbox', { name: 'Status', exact: true });
  await expect(view).toHaveValue('standard');
  await accountDate.uncheck();
  await page.getByRole('button', { name: 'Save view', exact: true }).click();
  await accountDate.check();
  await status.uncheck();
  await view.selectOption('review');
  await page.getByRole('button', { name: 'Save view', exact: true }).click();
  await page.reload();
  await page.getByText('Manage columns', { exact: true }).click();
  await page.getByRole('button', { name: 'Restore saved view', exact: true }).click();
  await expect(table.getByRole('columnheader', { name: 'Created' })).toHaveCount(0);
  await expect(table.getByRole('columnheader', { name: 'Status' })).toBeVisible();
  await view.selectOption('review');
  await page.getByRole('button', { name: 'Restore saved view', exact: true }).click();
  await expect(table.getByRole('columnheader', { name: 'Status' })).toHaveCount(0);
  await expect(table.getByRole('columnheader', { name: 'Created' })).toBeVisible();

  await page.getByRole('combobox', { name: 'Rows per page' }).selectOption('100');
  await page.getByRole('checkbox', { name: 'Virtualize rows' }).check();
  await expect.poll(() => table.locator('.nx-table-data-row').count()).toBeLessThan(100);
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(table.locator('.nx-table-data-row')).toHaveCount(100);
  await expect(page.locator('.nx-table-toolbar')).toBeHidden();
  await expect(table.getByRole('columnheader', { name: 'Account' })).toBeVisible();
  await expect(table.getByRole('columnheader', { name: 'Created' })).toBeVisible();
  await expect(table.getByRole('button', { name: 'Account' })).toHaveCount(0);
  await expect(table.getByRole('cell', { name: 'Demo account 100' })).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.emulateMedia({ media: 'screen' });
  await expect.poll(() => table.locator('.nx-table-data-row').count()).toBeLessThan(100);
});

test('localized date filters include both selected UTC dates', async ({ page }) => {
  await page.goto('/#tables');
  await page.getByRole('button', { name: 'العربية' }).click();
  await page.getByLabel('من تاريخ').fill('2025-01-01');
  await page.getByLabel('إلى تاريخ').fill('2025-01-01');
  const table = page.getByRole('table', { name: 'جدول حسابات اصطناعية' });
  await expect(table.getByRole('cell', { name: 'حساب تجريبي ١', exact: true })).toBeVisible();
  await expect(table.getByRole('cell', { name: 'حساب تجريبي ٢', exact: true })).toHaveCount(0);
  await page.getByLabel('من تاريخ').fill('2025-01-02');
  await expect(table.locator('.nx-table-data-row')).toHaveCount(0);
});


test('date range assigns zoned timestamps to the inclusive UTC date and rejects invalid days', () => {
  const day = { from: '2026-01-01', to: '2026-01-01' };
  expect(matchesUtcDateRange('2025-12-31T22:00:00-02:00', day)).toBe(true);
  expect(matchesUtcDateRange('2026-01-02T01:59:59.999+02:00', day)).toBe(true);
  expect(matchesUtcDateRange('2026-01-02T02:00:00+02:00', day)).toBe(false);
  expect(matchesUtcDateRange('2026-01-01T01:59:59+02:00', day)).toBe(false);
  expect(matchesUtcDateRange('2026-02-30', { from: '2026-02-01' })).toBe(false);
});
