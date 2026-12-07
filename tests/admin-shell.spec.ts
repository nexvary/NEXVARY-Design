import { expect, test } from '@playwright/test';

test('desktop compact navigation preserves route links after reload', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Compact sidebar' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  const nav = page.getByRole('navigation', { name: 'Navigation' });
  await expect(nav.getByRole('link', { name: 'Updates' })).toBeVisible();
  await nav.getByRole('link', { name: 'Updates' }).click();
  await expect(page).toHaveURL(/#updates$/);
});

test('palette keyboard navigation, empty state, dismiss and page focus', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Search navigation' });
  await page.keyboard.press('Control+k');
  const palette = page.getByRole('dialog', { name: 'Search navigation' });
  const input = palette.getByRole('searchbox');
  await expect(input).toBeFocused();
  await input.fill('missing');
  await expect(palette.getByRole('status')).toHaveText('No matching destinations.');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await input.fill('rollback');
  await page.keyboard.press('ArrowDown');
  await expect(palette.getByRole('link', { name: 'Recovery & rollback' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#rollback$/);
  await expect(page.getByRole('main')).toBeFocused();
});

test('nested navigation and context permissions share the palette filter', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Navigation' });
  const expand = nav.getByRole('button', { name: 'Deployments' });
  await expect(nav.getByRole('link', { name: 'Security command' })).toHaveAccessibleDescription('3 sample reviews');
  await expand.click();
  await expect(nav.getByRole('link', { name: 'Updates' })).not.toBeVisible();
  await page.getByRole('button', { name: 'Search navigation' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Updates' }).click();
  await expect(expand).toHaveAttribute('aria-expanded', 'true');
  const controls = page.getByRole('button', { name: 'Console controls' });
  const dialog = page.getByRole('dialog', { name: 'Console controls' });
  await controls.click();
  await dialog.getByRole('combobox', { name: 'Workspace' }).selectOption('publishing');
  await dialog.getByRole('combobox', { name: 'Organization' }).selectOption('research');
  await expect(dialog.getByRole('combobox', { name: 'Workspace' })).toHaveValue('observation');
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(nav.getByRole('link', { name: 'Contact requests' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Search navigation' }).click();
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Contact requests' })).toHaveCount(0);
});

test('shell tools expose workspace appearance, notification state and profile', async ({ page }) => {
  await page.goto('/#audit');
  await page.getByRole('button', { name: 'Console controls' }).click();
  const tools = page.getByRole('dialog', { name: 'Console controls' });
  await tools.getByRole('combobox', { name: 'Theme' }).selectOption('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await tools.getByText('Keyboard shortcuts', { exact: true }).click();
  await expect(tools.getByText('Ctrl/⌘ + K')).toBeVisible();
  await tools.getByRole('button', { name: 'Close' }).click();
  await expect(page).toHaveURL(/#audit$/);
  await page.getByRole('button', { name: 'Notifications' }).click();
  const notifications = page.getByRole('dialog', { name: 'Notifications' });
  await notifications.getByRole('button', { name: 'Mark as read' }).click();
  await expect(notifications.getByRole('button', { name: 'Read', exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Profile' }).click();
  await expect(page.getByRole('dialog', { name: 'Profile' }).getByText('owner@example.invalid')).toBeVisible();
});

test('a refused fullscreen request produces recoverable feedback', async ({ page }) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Denied', 'NotAllowedError'));
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Console controls' }).click();
  const tools = page.getByRole('dialog', { name: 'Console controls' });
  await tools.getByRole('button', { name: 'Enter fullscreen' }).click();
  await expect(tools.getByRole('status')).toHaveText('Fullscreen is unavailable.');
  await tools.getByRole('button', { name: 'Close' }).click();
  await expect(tools).toHaveCount(0);
});

test('fullscreen control handles supported enter and exit and discloses unavailable support', async ({ page }) => {
  await page.addInitScript(() => {
    let active: HTMLElement | null = null;
    Object.defineProperty(document, 'fullscreenEnabled', { value: !location.search.includes('unsupported') });
    Object.defineProperty(document, 'fullscreenElement', { get: () => active });
    Element.prototype.requestFullscreen = async function () {
      active = this as HTMLElement;
      document.dispatchEvent(new Event('fullscreenchange'));
    };
    document.exitFullscreen = async () => {
      active = null;
      document.dispatchEvent(new Event('fullscreenchange'));
    };
  });
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Console controls' });
  const controls = page.getByRole('dialog', { name: 'Console controls' });
  await trigger.click();
  await controls.getByRole('button', { name: 'Enter fullscreen' }).click();
  await controls.getByRole('button', { name: 'Exit fullscreen' }).click();
  await expect(controls.getByRole('button', { name: 'Enter fullscreen' })).toBeEnabled();
  await page.goto('/?unsupported');
  await trigger.click();
  await expect(controls.getByRole('button', { name: 'Enter fullscreen' })).toBeDisabled();
  await expect(controls.getByRole('status')).toHaveText('Fullscreen is unavailable.');
});

test('only selected presentation preferences survive account control interactions', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Compact sidebar' }).click();
  await page.getByRole('button', { name: 'Console controls' }).click();
  const controls = page.getByRole('dialog', { name: 'Console controls' });
  await controls.getByRole('combobox', { name: 'Theme' }).selectOption('light');
  await controls.getByRole('combobox', { name: 'Organization' }).selectOption('research');
  await controls.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Notifications' }).click();
  await page.getByRole('button', { name: 'Mark as read' }).click();
  await page.keyboard.press('Escape');
  const storage = await page.evaluate(() => ({ persistent: { ...localStorage }, temporary: { ...sessionStorage } }));
  expect(Object.keys(storage.persistent).sort()).toEqual([
    'nx-showcase-appearance', 'nx-showcase-locale', 'nx-showcase-sidebar',
  ]);
  expect(storage.temporary).toEqual({});
  expect(JSON.stringify(storage)).not.toMatch(/owner@example|research|observation/i);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Compact sidebar' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Notifications' }).click();
  await expect(page.getByRole('button', { name: 'Mark as read' })).toBeEnabled();
});
