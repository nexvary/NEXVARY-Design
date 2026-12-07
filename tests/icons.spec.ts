import { expect, test } from '@playwright/test';
import { artworkIconNames, brandIconNames, iconNames, symbolIconNames } from '../packages/icons/index';

test('all catalog icons render as passive local vectors with isolated gradients', async ({ page }) => {
  await page.goto('/#documentation');
  await page.getByRole('tab', { name: 'Tokens and icons' }).click();
  const gallery = page.locator('.nx-icon-gallery');
  await expect(gallery.locator('li')).toHaveCount(iconNames.length);
  const snapshot = await gallery.locator('li svg').evaluateAll((icons) => icons.map((icon) => ({
    name: icon.getAttribute('data-icon'),
    hidden: icon.getAttribute('aria-hidden'),
    tags: [...icon.querySelectorAll('*')].map((node) => node.localName),
    ids: [...icon.querySelectorAll('[id]')].map((node) => node.id),
    paints: [...icon.querySelectorAll('[fill^="url("]')].map((node) => node.getAttribute('fill')),
    active: Boolean(icon.querySelector('[href], [xlink\\:href], [onclick], [onload]')),
  })));
  const ids = snapshot.flatMap((entry) => entry.ids);
  expect(new Set(ids).size).toBe(ids.length);
  expect(snapshot.map((entry) => entry.name)).toEqual(iconNames);
  for (const entry of snapshot) {
    expect(entry.hidden).toBe('true');
    expect(entry.active).toBe(false);
    expect(entry.tags.every((tag) => ['defs', 'path', 'linearGradient', 'stop'].includes(tag))).toBe(true);
    expect(entry.paints).toEqual(entry.ids.map((id) => `url(#${id})`));
  }
  expect(snapshot.filter((entry) => entry.ids.length === 2)).toHaveLength(artworkIconNames.length);
  expect(snapshot.filter((entry) => entry.ids.length === 0)).toHaveLength(symbolIconNames.length + brandIconNames.length);
});

test('small RTL drawer icons and conventional controls retain their labels in both themes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('nx-showcase-locale', 'ar'));
  for (const theme of ['light', 'dark']) {
    await page.goto(`/?theme=${theme}`);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await page.getByRole('button', { name: 'التنقل', exact: true }).click();
    const drawer = page.getByRole('dialog', { name: 'التنقل', exact: true });
    const link = drawer.getByRole('link', { name: 'نظرة عامة', exact: true });
    await expect(link.locator('svg[data-icon="dashboard"]')).toHaveAttribute('width', '18');
    await expect(link.locator('linearGradient')).toHaveCount(2);
    const close = drawer.getByRole('button', { name: 'إغلاق', exact: true });
    await expect(close.locator('svg[data-icon="close"] path')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'التنقل', exact: true })).toBeFocused();
  }
});
