import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const themes = [
  ['signature', '#020817', 'dark'],
  ['light', '#eff4fa', 'light'],
  ['dark', '#12141d', 'dark'],
  ['command', '#030d0b', 'dark'],
] as const;

for (const [id, background, colorScheme] of themes) {
  test(`${id} theme paints its semantic surface and passes sampled contrast checks`, async ({ page }) => {
    await page.goto('/#settings');
    await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption(id);
    const root = page.locator('html');
    await expect(root).toHaveAttribute('data-theme', id);
    await expect(root).toHaveCSS('color-scheme', colorScheme);
    const backgroundToken = () => root.evaluate((element) =>
      getComputedStyle(element).getPropertyValue('--nx-background').trim());
    expect(await backgroundToken()).toBe(background);
    await page.goto('/#overview');
    await expect(root).toHaveAttribute('data-theme', id);
    const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
  });
}

test('contrast, motion and theme remain selected in RTL after reload', async ({ page }) => {
  await page.goto('/#settings');
  await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption('light');
  await page.getByRole('checkbox', { name: 'High contrast' }).check();
  await page.getByRole('checkbox', { name: 'Reduce motion' }).check();
  await page.getByRole('button', { name: 'العربية' }).click();
  await page.reload();
  const root = page.locator('html');
  await expect(root).toHaveAttribute('dir', 'rtl');
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(root).toHaveAttribute('data-contrast', 'high');
  await expect(root).toHaveAttribute('data-motion', 'reduced');
  await expect(page.getByRole('checkbox', { name: 'تباين عالٍ' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'تقليل الحركة' })).toBeChecked();
  const tokens = await root.evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.getPropertyValue('--nx-motion-fast').trim(), style.getPropertyValue('--nx-border-width').trim()];
  });
  expect(Number.parseFloat(tokens[0]!)).toBe(0);
  expect(tokens[1]).toBe('2px');
  await expect(page.getByRole('button', { name: 'English' })).toHaveCSS('transition-duration', '0s');
});

test('OS preferences work without enabling a saved override', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  await page.goto('/');
  const tokens = await page.locator('html').evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.getPropertyValue('--nx-motion-fast').trim(), style.getPropertyValue('--nx-focus').trim()];
  });
  expect(Number.parseFloat(tokens[0]!)).toBe(0);
  expect(tokens[1]?.toLowerCase()).toContain('highlight');
});

test('Signature palette matches the brief and product CSS can override shared tokens', async ({ page }) => {
  await page.goto('/');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'signature');
  const palette = ['--nx-background', '--nx-cyan', '--nx-blue', '--nx-silver'];
  const results = await root.evaluate((element, palette) => {
    const style = getComputedStyle(element);
    return palette.map((token) => style.getPropertyValue(token).trim());
  }, palette);
  expect(results).toEqual(['#020817', '#63e7ff', '#3b82f6', '#d8f6ff']);
  await page.addStyleTag({ content: ':root[data-product="sample"] { --nx-accent-foreground: #f0dfad; }' });
  await root.evaluate((element) => { element.dataset.product = 'sample'; });
  await expect(page.getByRole('link', { name: 'Overview', exact: true })).toHaveCSS('color', 'rgb(240, 223, 173)');
});

test('shell switches layout at the documented thresholds', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Navigation' });
  const columns = (selector: string) => page.locator(selector).evaluate((element) =>
    getComputedStyle(element).gridTemplateColumns.split(' ').length);

  await page.setViewportSize({ width: 1121, height: 850 });
  expect(await columns('.overview-grid')).toBe(2);
  await page.setViewportSize({ width: 1120, height: 850 });
  expect(await columns('.overview-grid')).toBe(1);
  await page.setViewportSize({ width: 851, height: 850 });
  await expect(nav).toBeVisible();
  await page.setViewportSize({ width: 850, height: 850 });
  await expect(nav).toBeHidden();
  await page.setViewportSize({ width: 561, height: 850 });
  expect(await columns('.metrics-grid')).toBe(4);
  await page.setViewportSize({ width: 560, height: 850 });
  expect(await columns('.metrics-grid')).toBe(2);
});
