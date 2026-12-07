import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('native form primitives preserve keyboard state and validate sample uploads', async ({ page }) => {
  await page.goto('/#components');
  const main = page.getByRole('main');
  await main.getByRole('textbox', { name: 'Sample name' }).fill('Demo name');
  await main.getByRole('textbox', { name: 'Notes' }).fill('first\nsecond');
  await expect(main.getByRole('textbox', { name: 'Notes' })).toHaveValue('first\nsecond');
  await main.getByRole('combobox', { name: 'Department' }).selectOption('engineering');
  await expect(main.getByRole('combobox', { name: 'Department' })).toHaveValue('engineering');
  const selected = main.getByRole('group', { name: 'Available teams' });
  await selected.getByRole('checkbox', { name: 'Engineering' }).focus();
  await page.keyboard.press('Space');
  await expect(selected.getByRole('checkbox', { name: 'Engineering' })).toBeChecked();
  await selected.getByRole('checkbox', { name: 'Design' }).uncheck();
  await expect(selected.getByRole('checkbox', { name: 'Design' })).not.toBeChecked();
  await main.getByRole('radio', { name: 'Design' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(main.getByRole('radio', { name: 'Engineering' })).toBeChecked();
  const toggle = main.getByRole('switch', { name: 'Show sample data' });
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).not.toBeChecked();
  const slider = main.getByRole('slider', { name: 'Display level' });
  await slider.focus();
  await page.keyboard.press('End');
  await expect(slider).toHaveValue('100');
  await expect(main.getByRole('button', { name: 'Loading example' })).toBeDisabled();

  const password = main.getByLabel('Sample password', { exact: true });
  await main.getByRole('button', { name: 'Show password' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await expect(password).toHaveValue('example-only');
  await main.getByLabel('Sample code').fill('010101');
  await expect(main.getByLabel('Sample code')).toHaveValue('010101');

  const upload = main.getByLabel('Upload text file');
  await upload.setInputFiles({ name: 'demo.bin', mimeType: 'application/octet-stream', buffer: Buffer.from('sample') });
  await expect(upload).toHaveAttribute('aria-invalid', 'true');
  await expect(upload).toHaveAccessibleDescription('Choose a text file no larger than 4 KB.');
  await upload.setInputFiles({ name: 'demo.txt', mimeType: 'text/plain', buffer: Buffer.from('sample') });
  await expect(main.locator('output')).toHaveText('demo.txt');
});

test('overlays manage keyboard focus, selection and confirmation', async ({ page }) => {
  await page.goto('/#components');
  await page.getByRole('tab', { name: 'Fields' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Overlays' })).toHaveAttribute('aria-selected', 'true');
  const opener = page.getByRole('button', { name: 'Open dialog' });
  await opener.click();
  let modal = page.getByRole('dialog', { name: 'Sample details' });
  await expect(modal.getByLabel('Sample name')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await page.getByRole('button', { name: 'Open actions' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Review example' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('Sample event recorded');
  await page.getByRole('button', { name: 'Confirm sample action' }).click();
  const confirm = page.getByRole('alertdialog');
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await confirm.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(confirm).toHaveCount(0);
  await page.getByRole('button', { name: 'Expand details' }).click();
  await expect(page.getByRole('button', { name: 'Expand details' })).toHaveAttribute('aria-expanded', 'true');
});

test('mobile RTL drawer mirrors and tree keyboard reaches and selects a child', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 840 });
  await page.goto('/#components');
  await page.getByRole('button', { name: 'العربية' }).click();
  await page.getByRole('tab', { name: 'النوافذ والقوائم' }).click();
  await page.getByRole('button', { name: 'افتح القائمة الجانبية' }).click();
  const drawer = page.getByRole('dialog', { name: 'تفاصيل تجريبية' });
  await expect(drawer).toBeVisible();
  expect((await drawer.boundingBox())!.x + (await drawer.boundingBox())!.width).toBe(390);
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'الحالات' }).click();
  const tree = page.getByRole('tree');
  const root = tree.getByRole('treeitem', { name: 'مساحة عمل تجريبية' });
  await root.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(root).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowDown');
  const child = tree.getByRole('treeitem', { name: 'مستند تجريبي' });
  await expect(child).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(child).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.nx-code').first()).toContainText('<button type="button">Example</button>');
  await expect(page.locator('.nx-code').first().locator('button')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('component fields and open dialog pass sampled Axe checks', async ({ page }) => {
  await page.goto('/#components');
  async function check() {
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
  }
  await expect(page.getByRole('tab', { name: 'Fields' })).toBeVisible();
  await check();
  await page.getByRole('tab', { name: 'Overlays' }).click();
  await page.getByRole('button', { name: 'Open dialog' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await check();
});

test('dates and accordion expose selection and validation states', async ({ page }) => {
  await page.goto('/#components');
  const single = page.getByLabel('Single date');
  await single.fill('2026-12-12');
  await expect(single).toHaveValue('2026-12-12');
  const start = page.getByLabel('Start date');
  const end = page.getByLabel('End date');
  await start.fill('2026-12-12');
  await end.fill('2026-12-11');
  await expect(end).toHaveAccessibleDescription('End date must follow the start date.');
  await end.fill('2026-12-13');
  await expect(end).not.toHaveAttribute('aria-invalid', 'true');
  const calendar = page.locator('.nx-calendar');
  await calendar.getByRole('button', { name: 'Go to the Next Month' }).click();
  await calendar.getByRole('grid').getByRole('button').first().click();
  await expect(calendar.getByRole('gridcell', { selected: true })).toHaveCount(1);
});

test('popover, tooltip and toast expose readable context and dismissal', async ({ page }) => {
  await page.goto('/#components');
  await page.getByRole('tab', { name: 'Overlays' }).click();
  const tooltipTrigger = page.getByRole('button', { name: 'Focusable tooltip' });
  await tooltipTrigger.focus();
  await expect(page.getByRole('tooltip')).toHaveText('Additional context');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await page.getByRole('button', { name: 'Open popover' }).click();
  await expect(page.getByRole('dialog', { name: 'Sample details' })).toContainText('This interaction uses sample data.');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Show notification' }).click();
  await expect(page.getByText('Sample notification', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByText('Sample notification', { exact: true })).toHaveCount(0);
});

test('status examples render semantic labels and report clipboard failure', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', { value: () => Promise.reject(new Error('Clipboard fixture')) });
  });
  await page.goto('/#components');
  await page.getByRole('tab', { name: 'Feedback' }).click();
  const panel = page.getByRole('tabpanel', { name: 'Feedback' });
  await expect(panel.getByRole('img', { name: 'Demo workspace' })).toBeVisible();
  await expect(panel.getByRole('alert')).toHaveText('Example error');
  await expect(panel.getByRole('progressbar', { name: 'Sample progress' })).toHaveAttribute('value', '45');
  await expect(panel.getByText('No example data')).toBeVisible();
  await expect(panel.getByText('Review', { exact: true })).toHaveAttribute('aria-current', 'step');
  await expect(panel.locator('.nx-skeleton').first()).toHaveAttribute('aria-hidden', 'true');
  await expect(panel.locator('.nx-code').last()).toContainText('"mode": "preview"');
  await panel.getByRole('button', { name: 'Copy example' }).click();
  await expect(panel.getByText('Clipboard unavailable')).toBeVisible();
});

test('native select preserves keyboard choice and accepts selection after touch focus', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 840 }, hasTouch: true });
  try {
    const page = await context.newPage();
    await page.goto('/#components');
    const selection = page.getByRole('combobox', { name: 'Department' });
    await selection.tap();
    await selection.selectOption('engineering');
    await expect(selection).toHaveValue('engineering');
    await selection.focus();
    await selection.press('Escape');
    await expect(selection).toBeFocused();
    await expect(selection).toHaveValue('engineering');
  } finally { await context.close(); }
});

test('native select changes selection by keyboard and keeps it after tabbing away', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Native popup keyboard automation is exercised in Chromium.');
  await page.goto('/#components');
  const selection = page.getByRole('combobox', { name: 'Department' });
  await selection.focus();
  await selection.press('ArrowDown');
  await expect(selection).toHaveValue('engineering');
  await selection.press('Tab');
  await expect(selection).not.toBeFocused();
  await expect(selection).toHaveValue('engineering');
});

test('single date field retains one complete date and rejects an invalid calendar day', async ({ page }) => {
  await page.goto('/#components');
  const date = page.getByLabel('Single date');
  await date.focus();
  await date.fill('2028-02-29');
  await date.press('Tab');
  await expect(date).toHaveValue('2028-02-29');
  await date.evaluate((field: HTMLInputElement) => {
    field.value = '2027-02-29';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(date).toHaveValue('');
});
