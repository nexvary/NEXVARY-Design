import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import { asLocale, dateFormat, direction, normalizeSearch, numberFormat, validationMessage } from '../packages/i18n/index';

test('locale helpers normalize Arabic search and format dates, numbers and validation', () => {
  expect(asLocale('AR-EG')).toBe('ar');
  expect(asLocale('xx')).toBe('en');
  expect(direction('ar')).toBe('rtl');
  expect(direction('en')).toBe('ltr');
  expect(normalizeSearch('  مُـرَاجِع ١۲  ', 'ar')).toBe('مراجع 12');
  const instant = new Date('2025-01-02T00:00:00Z');
  expect(dateFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(instant)).toBe('January 2, 2025');
  expect(dateFormat('ar', { dateStyle: 'long', timeZone: 'UTC' }).format(instant)).toContain('يناير');
  expect(numberFormat('en', { style: 'percent' }).format(.35)).toBe('35%');
  expect(numberFormat('ar').format(123)).toBe('١٢٣');
  expect(validationMessage('ar', 'dateOrder')).toBe('يجب أن يلي تاريخ النهاية تاريخ البداية.');
  expect(validationMessage('en', 'unknown')).toBeUndefined();
});

test('translation gate rejects missing keys and empty localized values', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'nx-i18n-'));
  try {
    const fixture = join(directory, 'messages.ts');
    await writeFile(fixture, 'const messages = { en: { title: "Example", detail: "OK" }, ar: { title: "" } };');
    const result = spawnSync(process.execPath, ['scripts/check-translations.mjs', fixture], { encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('missing Arabic key detail');
    expect(result.stderr).toContain('empty Arabic value');
  } finally {
    await rm(directory, { recursive: true });
  }
});

test('Arabic table search and form labels persist through direction changes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 840 });
  await page.goto('/#tables');
  await page.getByRole('button', { name: 'العربية' }).click();
  const root = page.locator('html');
  await expect(root).toHaveAttribute('dir', 'rtl');
  await page.getByRole('searchbox', { name: 'ابحث في الحسابات' }).fill('حِـسَاب تَجْرِيبِي ١');
  await expect(page.getByRole('cell', { name: 'حساب تجريبي ١', exact: true })).toBeVisible();
  await page.goto('/#components');
  await expect(page.getByLabel('اسم تجريبي', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(root).toHaveAttribute('dir', 'ltr');
  await expect(page.getByLabel('Sample name', { exact: true })).toBeVisible();
});
