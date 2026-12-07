import { expect, test } from '@playwright/test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, type ViteDevServer } from 'vite';

let server: ViteDevServer;
let origin: string;
let cache: string;

test.beforeAll(async () => {
  cache = await mkdtemp(join(tmpdir(), 'nx-acceptance-vite-'));
  server = await createServer({
    cacheDir: cache, optimizeDeps: { entries: ['tests/fixtures/ui-acceptance/index.html'] },
    server: { host: '127.0.0.1', port: 0, watch: null }, logLevel: 'error',
    plugins: [{ name: 'authorized-clock-fixture', configureServer(vite) {
      vite.middlewares.use('/fixture-clock', (request, response) => {
        if (request.method !== 'GET') { response.writeHead(405).end(); return; }
        response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
          .end(JSON.stringify({ timestampMs: Date.UTC(2026, 0, 1, 11), timeZone: 'UTC', source: 'Fixture time service' }));
      });
    } }],
  });
  await server.listen();
  origin = server.resolvedUrls!.local[0]!;
});

test.afterAll(async () => {
  await server?.close();
  if (cache) await rm(cache, { recursive: true, force: true });
});

function fixture(view: string, dir = 'ltr') {
  return new URL(`/tests/fixtures/ui-acceptance/index.html?fixture=${view}&dir=${dir}`, origin).href;
}

test('form contracts cover native callbacks, invalid values, keyboard limits and upload rejection', async ({ page }) => {
  await page.goto(fixture('fields'));
  const nativeAction = page.getByRole('button', { name: 'Save selection', exact: true });
  await nativeAction.click();
  await nativeAction.press('Enter');
  await expect(page.getByLabel('Submit count')).toHaveText('2');
  await expect(page.getByRole('button', { name: 'Saving selection' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Saving selection' })).toHaveAttribute('aria-busy', 'true');
  await expect(page.getByRole('button', { name: 'Unavailable action' })).toBeDisabled();
  const code = page.getByRole('textbox', { name: 'Account code' });
  await code.fill('abc');
  await expect(code).toHaveValue('abc');
  await expect(code).toHaveAttribute('aria-invalid', 'true');
  await expect(code).toHaveAccessibleDescription('Short account code Only digits allowed');

  const select = page.getByRole('combobox', { name: 'Department choice' });
  await select.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(select).toHaveValue('engineering');
  await page.keyboard.press('Escape');
  await expect(select).toBeFocused();
  await expect(select.getByRole('option', { name: 'Unavailable' })).toBeDisabled();

  const checkbox = page.getByRole('checkbox', { name: 'All departments' });
  await expect(checkbox).toBeChecked({ indeterminate: true });
  await checkbox.press('Space');
  await expect(checkbox).toBeChecked();
  expect(await checkbox.evaluate((input: HTMLInputElement) => input.indeterminate)).toBe(false);
  await checkbox.press('Space');
  await expect(checkbox).not.toBeChecked();

  const slider = page.getByRole('slider', { name: 'Capacity' });
  await expect(slider).toHaveAttribute('min', '10');
  await expect(slider).toHaveAttribute('max', '50');
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('25');
  await slider.press('Home');
  await slider.press('ArrowLeft');
  await expect(slider).toHaveValue('10');
  await slider.press('End');
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('50');

  const date = page.getByLabel('Review date');
  await date.fill('2025-12-31');
  expect(await date.evaluate((input: HTMLInputElement) => input.validity.rangeUnderflow)).toBe(true);
  await date.fill('2026-02-03');
  expect(await date.evaluate((input: HTMLInputElement) => input.validity.valid)).toBe(true);
  await date.fill('');
  expect(await date.evaluate((input: HTMLInputElement) => input.validity.valueMissing)).toBe(true);

  const upload = page.getByLabel('Evidence');
  await upload.setInputFiles({ name: 'long.txt', mimeType: 'text/plain', buffer: Buffer.alloc(17) });
  await expect(upload).toHaveAccessibleDescription('Select a small text file');
  await upload.setInputFiles({ name: 'valid.txt', mimeType: 'text/plain', buffer: Buffer.alloc(16) });
  await expect(page.getByLabel('Accepted filename')).toHaveText('valid.txt');
  await expect(upload).not.toHaveAttribute('aria-invalid', 'true');
  await upload.setInputFiles({ name: 'invalid.bin', mimeType: 'application/octet-stream', buffer: Buffer.alloc(2) });
  await expect(page.getByLabel('Accepted filename')).toBeEmpty();
});

test('calendars cross the year in both directions and the OTP input keeps left-to-right editing', async ({ page }) => {
  for (const dir of ['ltr', 'rtl']) {
    await page.goto(fixture('fields', dir));
    const calendar = page.locator('.nx-calendar');
    await expect(calendar.getByRole('grid')).toHaveCount(1);
    const before = await calendar.getByRole('grid').getAttribute('aria-label');
    await calendar.locator('button.rdp-button_next').click();
    await expect(calendar.getByRole('grid')).not.toHaveAttribute('aria-label', before!);
    await expect(calendar.getByRole('grid')).toHaveAccessibleName(/2026|٢٠٢٦/);
    await calendar.getByRole('grid').getByRole('button').first().click();
    await expect(calendar.getByRole('gridcell', { selected: true })).toHaveCount(1);
    const input = page.getByLabel('Verification code');
    await expect(input).toHaveAttribute('dir', 'ltr');
    await expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    await input.focus();
    await page.keyboard.insertText('1234567');
    await expect(input).toHaveValue('123456');
    await input.press('Home');
    await input.press('ArrowRight');
    await input.press('Backspace');
    await expect(input).toHaveValue('23456');
  }
});

test('overlays trap and restore focus, mirror drawer placement and enforce deliberate confirmation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 840 });
  for (const dir of ['ltr', 'rtl']) {
    await page.goto(fixture('overlays', dir));
    const opener = page.getByRole('button', { name: 'Open modal' });
    await opener.click();
    const modal = page.getByRole('dialog', { name: 'Example details' });
    await expect(modal.getByRole('button', { name: 'Focus first' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(modal.getByRole('button', { name: 'Dismiss details' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();

    await page.getByRole('button', { name: 'Open side drawer' }).click();
    const bounds = (await modal.boundingBox())!;
    expect(dir === 'rtl' ? bounds.x + bounds.width : bounds.x).toBe(390 * Number(dir === 'rtl'));
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Open side drawer' })).toBeFocused();
    const tabs = page.getByRole('tablist', { name: 'Fixture tabs' });
    await tabs.getByRole('tab', { name: 'First panel' }).focus();
    await page.keyboard.press(dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight');
    await expect(tabs.getByRole('tab', { name: 'Second panel' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Second panel' })).toContainText('Panel two content');
  }

  await page.getByRole('button', { name: 'Open side sheet' }).click();
  const sheet = page.getByRole('dialog', { name: 'Example details' });
  await expect(sheet).toContainText('Save the required change before closing.');
  await expect(sheet.getByRole('button', { name: 'Dismiss details' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Save required change' }).click();
  await sheet.getByRole('button', { name: 'Dismiss details' }).click();
  await expect(sheet).toHaveCount(0);

  const single = page.getByRole('region', { name: 'Single accordion' });
  const multiple = page.getByRole('region', { name: 'Multiple accordion' });
  await single.getByRole('button', { name: 'Second panel' }).press('Enter');
  await expect(single.getByRole('button', { name: 'First panel' })).toHaveAttribute('aria-expanded', 'false');
  await expect(single.getByRole('button', { name: 'Second panel' })).toHaveAttribute('aria-expanded', 'true');
  await multiple.getByRole('button', { name: 'Second panel' }).press('Enter');
  await expect(multiple.getByRole('button', { name: 'First panel' })).toHaveAttribute('aria-expanded', 'true');
  await expect(multiple.getByRole('button', { name: 'Second panel' })).toHaveAttribute('aria-expanded', 'true');


  const trigger = page.getByRole('button', { name: 'Request update' });
  await trigger.click();
  const confirm = page.getByRole('alertdialog', { name: 'Confirm update' });
  await expect(confirm.getByRole('button', { name: 'Keep current version' })).toBeFocused();
  await confirm.getByRole('button', { name: 'Keep current version' }).click();
  await expect(page.getByLabel('Update count')).toHaveText('0');
  await trigger.click();
  await confirm.getByRole('button', { name: 'Perform update' }).evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await expect(confirm).toHaveCount(0);
  await expect(page.getByLabel('Update count')).toHaveText('1');
  await expect(trigger).toBeFocused();

  await page.goto(fixture('edge'));
  for (const edge of ['upper left', 'upper right', 'lower left', 'lower right']) {
    await page.getByRole('button', { name: `Open ${edge} help` }).click();
    const popover = page.getByRole('dialog', { name: 'Edge help' });
    await expect(popover).toBeInViewport({ ratio: 0.99 });
    await page.keyboard.press('Escape');
  }
});

test('feedback announces changes and safely recovers from unavailable services and malformed data', async ({ page }) => {
  await page.addInitScript(() => {
    let attempted = false;
    Object.defineProperty(navigator.clipboard, 'writeText', { value: async () => {
      if (attempted) throw new Error('Fixture clipboard unavailable');
      attempted = true;
    } });
  });
  await page.goto(fixture('feedback'));
  await expect(page.getByRole('status').filter({ hasText: 'Routine notification' })).toHaveCount(1);
  await expect(page.getByRole('alert').filter({ hasText: 'Critical notification' })).toHaveCount(1);
  const progress = page.getByRole('progressbar', { name: 'Determinate progress' });
  await expect(progress).toHaveAttribute('value', '30');
  await expect(progress).toHaveAttribute('max', '80');
  expect(await page.getByRole('progressbar', { name: 'Waiting progress' }).getAttribute('value')).toBeNull();
  await expect(page.getByRole('img', { name: 'Example account' })).toContainText('EA');
  const loader = page.getByRole('status').filter({ hasText: 'Loading report' });
  await expect(loader.locator('.nx-skeleton')).toHaveAttribute('aria-hidden', 'true');
  await expect(loader.locator('.nx-skeleton')).toHaveCSS('animation-name', 'nx-loading-pulse');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(loader.locator('.nx-skeleton')).toHaveCSS('animation-name', 'none');
  await page.getByRole('button', { name: 'Advance to review' }).click();
  await expect(page.getByText('Review record')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.nx-stepper').getByRole('listitem').first()).toContainText('completed');
  await expect(page.locator('.nx-timeline time').first()).toHaveAttribute('datetime', '2026-01-01');

  await page.getByRole('button', { name: 'Clear search' }).press('Enter');
  await expect(page.getByRole('searchbox', { name: 'Search records' })).toHaveValue('');
  await expect(page.getByText('All records')).toBeVisible();
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.getByText('Nothing to review')).toHaveCount(0);
  await page.getByRole('button', { name: 'Retry listing' }).click();
  await expect(page.getByText('Listing recovered')).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: 'Service unavailable' })).toHaveCount(0);
  const resetButton = page.getByRole('button', { name: 'Advance to review' });
  await expect(resetButton).toHaveCSS('padding-inline-start', '12px');
  await expect(resetButton).toHaveCSS('border-inline-start-width', '1px');
  await expect(resetButton).toHaveCSS('border-start-start-radius', '8px');
  const copy = page.getByRole('button', { name: 'Copy value' });
  await copy.click();
  await expect(page.getByRole('status').filter({ hasText: 'Copied value' })).toHaveCount(1);
  await copy.click();
  await expect(page.getByRole('status').filter({ hasText: 'Could not copy' })).toHaveCount(1);

  await expect(page.getByRole('alert').filter({ hasText: 'Cannot display document' })).toHaveCount(1);
  await page.getByRole('button', { name: 'Use valid data' }).click();
  const json = page.getByLabel('Nested document');
  await expect(json).toContainText('<script>data</script>');
  await expect(json.locator('script')).toHaveCount(0);
  await expect(page.getByRole('alert').filter({ hasText: 'Cannot display document' })).toHaveCount(0);

  for (const [button, text, mode] of [['Send notice', 'Saved successfully', 'polite'], ['Send error', 'Update failed', 'assertive']]) {
    await page.getByRole('button', { name: button }).click();
    await expect(page.locator(`[aria-live="${mode}"]`).filter({ hasText: text })).toHaveCount(1);
    await page.getByRole('button', { name: 'Dismiss notification' }).click();
    await expect(page.getByRole('button', { name: 'Dismiss notification' })).toHaveCount(0);
  }
});

test('semantic tokens drive component surfaces and show authored product metadata', async ({ page }) => {
  await page.goto(fixture('feedback', 'rtl'));
  const tokens = await page.locator('html').evaluate((element) => {
    const styles = getComputedStyle(element);
    const names = ['font-latin', 'font-rtl', 'text-xs', 'text-sm', 'text-base', 'text-lg', 'space-1', 'space-3',
      'space-8', 'radius-sm', 'radius-pill', 'border-width', 'shadow', 'brand-gradient', 'overlay', 'z-sticky',
      'z-overlay', 'positive', 'warning', 'critical', 'muted', 'focus'];
    return Object.fromEntries(names.map((name) => [name, styles.getPropertyValue('--nx-' + name).trim()]));
  });
  for (const value of Object.values(tokens)) expect(value).not.toBe('');
  expect(parseFloat(tokens['z-overlay']!)).toBeGreaterThan(parseFloat(tokens['z-sticky']!));
  expect(new Set(['positive', 'warning', 'critical', 'muted'].map((name) => tokens[name])).size).toBe(4);
  const card = page.getByText('Token-backed content', { exact: true });
  for (const theme of ['signature', 'light', 'dark', 'command']) {
    const panel = await page.locator('html').evaluate((element, selectedTheme) => {
      element.dataset.theme = selectedTheme;
      const sample = document.createElement('span');
      element.append(sample);
      sample.style.backgroundColor = 'var(--nx-panel)';
      const color = getComputedStyle(sample).backgroundColor;
      sample.remove();
      return color;
    }, theme);
    await expect(card).toHaveCSS('background-color', panel);
  }
  await page.emulateMedia({ forcedColors: 'active' });
  for (const tone of ['neutral', 'good', 'warning', 'critical']) await expect(page.getByText(tone, { exact: true })).toBeVisible();
  for (const value of ['Fixture product', '2.3.4', '1.2.3', 'Fixture rights']) await expect(page.getByText(value, { exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveCSS('font-family', /Noto Kufi Arabic/);
  await page.emulateMedia({ forcedColors: 'none' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveCSS('font-family', /Inter/);
  await expect(page.locator('.sidebar .brand-symbol')).toHaveCSS('background-image', /linear-gradient/);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS('outline-style', 'solid');
  await expect(skip).toBeInViewport();
  const skipOrder = await skip.evaluate((link) => Number(getComputedStyle(link).zIndex));
  expect(skipOrder).toBe(parseFloat(tokens['z-overlay']!));
});

test('native Chromium clipboard paste fills and bounds an OTP field', async ({ page, browserName, context }) => {
  test.skip(browserName !== 'chromium', 'Browser clipboard automation uses Chromium permissions.');
  await page.goto(fixture('fields', 'rtl'));
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin });
  await page.evaluate(() => navigator.clipboard.writeText('78423199'));
  const input = page.getByLabel('Verification code');
  await input.focus();
  await page.keyboard.press('Control+v');
  await expect(input).toHaveValue('784231');
});

test('authorized diagnostic report UI separates bounded evidence from denied readings', async ({ page }) => {
  await page.goto(fixture('diagnostics'));
  await page.getByRole('button', { name: 'Agent-Based Inspection' }).click();
  await expect(page.getByText('Authorized adapter connected')).toBeVisible();
  await page.getByRole('button', { name: 'Run diagnostics' }).click();
  await expect(page.getByText(/Duration.*297/)).toBeVisible();
  await expect(page.getByText('Stale report', { exact: true })).toBeVisible();
  await expect(page.getByText(/Compare flagged results with the approved baseline/)).toBeVisible();
  const evidence = page.getByRole('listitem').filter({ hasText: 'UID-zero accounts' });
  await expect(evidence).toContainText('Medium');
  await expect(evidence).toContainText('Bounded evidence');
  await expect(evidence.getByText('2', { exact: true })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Runtime Security Scan' })).toContainText('Denied');
  await expect(page.getByText('fixture-secret-not-rendered')).toHaveCount(0);
});

test('release service notes stay plain text and history keeps versions and machine-readable chronology', async ({ page }) => {
  await page.goto(fixture('updates'));
  const prior = page.locator('li').filter({ hasText: 'Rollback · 1.0.0' });
  await expect(prior.locator('time')).toHaveAttribute('datetime', '2025-06-01T00:00:00.000Z');
  await page.getByRole('button', { name: 'Check for updates' }).click();
  const notes = page.locator('.nx-update-notes');
  await expect(notes).toContainText('<strong>Literal release note</strong>');
  await expect(notes.locator('strong')).toHaveCount(0);
  const history = page.locator('li').filter({ has: page.locator('time') });
  await expect(history).toHaveText([/Install · 1\.1\.0/, /Rollback · 1\.0\.0/]);
  await expect(history.first().locator('time')).toHaveAttribute('datetime', '2025-06-02T00:00:00.000Z');
  await expect(prior.locator('time')).toHaveAttribute('datetime', '2025-06-01T00:00:00.000Z');
});


test('connected diagnostics renders all twelve bilingual categories and distinguishes unavailable and denied', async ({ page }) => {
  const diagnosticsCatalog: typeof import('../packages/security-diagnostics/catalog.json') = JSON.parse(
    await readFile(new URL('../packages/security-diagnostics/catalog.json', import.meta.url), 'utf8'),
  );
  for (const locale of ['en', 'ar'] as const) {
    await page.goto(fixture('diagnostic-categories', locale === 'ar' ? 'rtl' : 'ltr'));
    await page.getByRole('button', { name: locale === 'ar' ? 'الفحص المحلي' : 'Local Inspection' }).click();
    const chooser = page.getByRole('combobox');
    const run = page.getByRole('button', { name: locale === 'ar' ? 'شغّل الفحص' : 'Run diagnostics' });
    for (const item of diagnosticsCatalog.categories) {
      await expect(chooser.getByRole('option', { name: item[locale], exact: true })).toHaveAttribute('value', item.id);
      await chooser.selectOption(item.id);
      await run.click();
      const row = page.getByRole('listitem').filter({ hasText: item[locale] });
      await expect(row).toContainText(locale === 'ar' ? 'غير متاح' : 'Unavailable');
      await expect(row.locator('svg[data-icon] linearGradient')).toHaveCount(2);
    }
    await page.getByRole('button', { name: locale === 'ar' ? 'الفحص عبر وكيل' : 'Agent-Based Inspection' }).click();
    await expect(chooser.locator('option[value="service-inventory"]')).toHaveCount(0);
    await chooser.selectOption('system-health');
    await run.click();
    await expect(page.getByRole('listitem').filter({ hasText: diagnosticsCatalog.categories[0]![locale] }))
      .toContainText(locale === 'ar' ? 'مرفوض' : 'Denied');
  }
});


test('API key listings render only explicit metadata and leave storage free of key material', async ({ page }) => {
  await page.goto(fixture('api-key-metadata'));
  await expect(page.getByRole('cell', { name: 'reports:read' })).toBeVisible();
  await expect(page.locator('time')).toHaveAttribute('datetime', '2026-01-03T10:42:00.000Z');
  await page.getByRole('button', { name: 'Details', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Details' })).toContainText('reports:read');
  await expect(page.getByText('synthetic-raw-material')).toHaveCount(0);
  const result = await page.evaluate(() => ({ html: document.body.innerHTML, local: Object.values(localStorage),
    session: Object.values(sessionStorage) }));
  expect(JSON.stringify(result)).not.toContain('synthetic-raw-material');
});


test('chart scales, category labels and diverging stack totals match the configured data', async ({ page }) => {
  await page.goto(fixture('charts'));
  const select = page.getByRole('combobox', { name: 'Fixture chart' });
  const card = page.locator('.nx-chart-card');
  const chart = card.locator('.nx-chart-canvas');
  const area = chart.locator('.recharts-area-area');
  await expect(area).toBeVisible();
  const baseline = await area.getAttribute('d');
  await expect(chart.locator('.recharts-yAxis-tick-labels')).toContainText('0');
  await page.getByRole('checkbox', { name: 'Use series minimum' }).check();
  await expect(area).not.toHaveAttribute('d', baseline!);
  const minimumLabels = chart.locator('.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value');
  await expect(minimumLabels.first()).toHaveText('10');

  await select.selectOption('bar');
  await expect(chart.locator('.recharts-xAxis-tick-labels')).toContainText('Category 1');
  const summary = card.getByText('View chart data', { exact: true });
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(card.getByRole('rowheader', { name: 'Category 24' })).toBeVisible();

  await select.selectOption('stacked');
  await expect(chart.locator('.recharts-bar').first()).toBeVisible();
  await expect(card.getByRole('columnheader', { name: 'Total', exact: true })).toBeVisible();
  await expect(card.getByRole('row').filter({ hasText: 'North' }).getByRole('cell').last()).toHaveText('40');
  await expect(card.getByRole('row').filter({ hasText: 'South' }).getByRole('cell').last()).toHaveText('5');
  await expect(card.getByRole('row').filter({ hasText: 'East' }).getByRole('cell').last()).toHaveText('Unavailable');

  await select.selectOption('radar');
  await expect(chart.locator('.recharts-polar-radius-axis')).toContainText('60');
  await expect(chart.locator('.recharts-polar-angle-axis')).toContainText('North');
  await expect(card.getByRole('row').filter({ hasText: 'North' }).getByRole('cell').first()).toHaveText('30');

  await select.selectOption('scatter');
  await expect(chart.locator('.recharts-xAxis-tick-labels')).toContainText('4,000');
  await expect(chart.locator('.recharts-yAxis-tick-labels')).toContainText('40');
  await expect(chart.locator('.recharts-scatter-symbol')).toHaveCount(2);
  await expect(card.getByRole('row').filter({ hasText: 'South' }).getByRole('cell').last()).toHaveText('2,000');
});

test('chart legends expose proportions, donut total and heatmap strength in text', async ({ page }) => {
  await page.goto(fixture('charts'));
  const select = page.getByRole('combobox', { name: 'Fixture chart' });
  const card = page.locator('.nx-chart-card');
  await select.selectOption('pie');
  const key = card.getByRole('list', { name: 'Category' });
  await expect(key.getByRole('listitem')).toHaveText(['North · 50%', 'South · 16.7%', 'East · 33.3%']);
  await expect(card.getByText(/Total.*60/)).toBeVisible();
  await card.getByText('View chart data', { exact: true }).click();
  await expect(card.getByRole('columnheader', { name: 'Share of total' })).toBeVisible();
  await expect(card.getByRole('row').filter({ hasText: 'West' }).getByRole('cell').last()).toHaveText('Unavailable');

  await select.selectOption('donut');
  await expect(card.locator('.nx-donut-plot').getByText(/Total.*60/)).toBeVisible();
  await expect(card.locator('.nx-donut-total')).not.toHaveAttribute('aria-hidden', 'true');

  await select.selectOption('heatmap');
  await expect(card.getByRole('list', { name: 'Intensity key' })).toContainText('High · 67%–100%');
  await expect(card.getByRole('columnheader', { name: 'Intensity' })).toBeVisible();
  await expect(card.getByRole('row').filter({ hasText: 'East' }).getByRole('cell').last()).toHaveText('67%');
  await expect(card.getByRole('row').filter({ hasText: 'West' }).getByRole('cell').last()).toHaveText('Unavailable');
});

test('live charts reject older readings and show stale state by time and forced colors', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T09:59:50.000Z') });
  await page.clock.pauseAt(new Date('2026-01-01T10:00:00.000Z'));
  await page.goto(fixture('charts'));
  await page.emulateMedia({ forcedColors: 'active' });
  const card = page.locator('.nx-chart-card');
  const compare = page.locator('.metric-card');
  await expect(compare).toContainText('Comparison +10 · Prior value 20');
  await page.getByRole('checkbox', { name: 'Missing prior' }).check();
  await expect(compare).toContainText('Comparison Unavailable · Prior value Unavailable');
  await expect(card.getByText('Stale data', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Receive newer snapshot' }).click();
  await expect(card.getByText('Current source')).toBeVisible();
  await expect(card.locator('time')).toHaveAttribute('datetime', '2026-01-01T10:00:00.800Z');
  await page.getByRole('button', { name: 'Receive older snapshot' }).click();
  await expect(card.getByText('Late old source')).toHaveCount(0);
  await page.clock.fastForward(1799);
  await expect(card.getByText('Stale data', { exact: true })).toHaveCount(0);
  await page.clock.fastForward(2);
  await expect(card.getByText('Stale data', { exact: true })).toBeVisible();
  await card.getByText('View chart data', { exact: true }).click();
  await expect(card.getByRole('cell', { name: '42', exact: true })).toBeVisible();
});


test('tables clamp pagination, search only configured fields and honor row selection policy', async ({ page }) => {
  await page.goto(fixture('tables'));
  const table = page.getByRole('table', { name: 'Evidence results' });
  const next = page.getByRole('button', { name: 'Next', exact: true });
  const previous = page.getByRole('button', { name: 'Previous', exact: true });
  const search = page.getByRole('searchbox', { name: 'Search examples' });
  await next.click();
  await next.click();
  await expect(table.getByRole('cell', { name: 'Row 21', exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Page size' }).selectOption('25');
  await expect(previous).toBeDisabled();
  await page.getByRole('combobox', { name: 'Page size' }).selectOption('10');
  await next.click();
  await search.fill('rEaDy');
  await expect(previous).toBeDisabled();
  await expect(table.locator('tbody .nx-table-data-row')).toHaveCount(10);
  await search.fill('مراجعة');
  await expect(table.getByRole('cell', { name: 'مُراجعة', exact: true })).toBeVisible();
  await search.fill('Excluded marker');
  await expect(page.getByText('Dataset is empty.')).toBeVisible();
  await search.fill('');

  const first = table.getByRole('checkbox', { name: 'Select record 1', exact: true });
  await first.check();
  await expect(table.getByRole('checkbox', { name: 'Select page' })).toHaveJSProperty('indeterminate', true);
  await next.click();
  await table.getByRole('checkbox', { name: 'Select record 11', exact: true }).check();
  await expect(page.getByRole('status')).toHaveText('Selected 2');
  await previous.click();
  await expect(first).toBeChecked();

  const policy = page.getByRole('combobox', { name: 'Selection policy' });
  await policy.selectOption('page');
  await table.getByRole('checkbox', { name: 'Select page' }).check();
  await expect(page.getByRole('status')).toHaveText('Selected 10');
  await next.click();
  await expect(page.getByRole('status')).toHaveText('');
  await previous.click();
  await policy.selectOption('single');
  await expect(table.getByRole('checkbox', { name: 'Select page' })).toHaveCount(0);
  await first.check();
  await table.getByRole('checkbox', { name: 'Select record 2', exact: true }).check();
  await expect(first).not.toBeChecked();
  await expect(page.getByRole('status')).toHaveText('Selected 1');

  await next.click();
  await page.getByRole('button', { name: 'Replace local records' }).click();
  await expect(previous).toBeDisabled();
  await expect(next).toBeDisabled();
  await expect(table.getByRole('cell', { name: 'Row 1', exact: true })).toBeVisible();
});

test('server tables pass query settings and ignore stale pages while preserving retry and empty states', async ({ page }) => {
  await page.goto(fixture('tables'));
  await page.getByLabel('Use fixture service').check();
  const table = page.getByRole('table', { name: 'Evidence results' });
  const query = page.getByTestId('table-query');
  await expect(table.getByRole('cell', { name: 'Row 1', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(query).toContainText('"pageIndex":1');
  await page.getByRole('combobox', { name: 'Page size' }).selectOption('25');
  await expect(query).toContainText('"pageSize":25');

  const search = page.getByRole('searchbox', { name: 'Search examples' });
  await search.fill('slow');
  await expect(page.getByText('Fetching page')).toBeVisible();
  await expect(table.locator('tbody .nx-table-data-row')).toHaveCount(0);
  await search.fill('Row');
  await page.getByRole('combobox', { name: 'Group filter' }).selectOption('Review');
  await expect(query).toContainText('"filters":[{"id":"group","value":"Review"}]');
  await expect(query).toContainText('"search":"Row"');
  await expect(query).toContainText('"pageIndex":0');
  await expect(table.getByRole('cell', { name: 'Row 1', exact: true })).toBeVisible();
  await expect(table.getByRole('cell', { name: 'READY', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Resolve old request' }).click();
  await expect(page.getByText('Previous request canceled')).toBeVisible();
  await expect(table.getByText('Stale result')).toHaveCount(0);

  await search.fill('retry');
  await expect(page.getByRole('alert')).toContainText('Page request failed.');
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(table.getByRole('cell', { name: 'Row 1', exact: true })).toBeVisible();
  await search.fill('missing');
  await expect(page.getByText('Dataset is empty.')).toBeVisible();
});


test('identity flows validate changes and keep email, MFA and passkey ceremonies distinct', async ({ page }) => {
  await page.goto(fixture('auth'));
  const flow = page.getByRole('combobox', { name: 'Fixture flow' });
  const card = page.locator('.nx-auth-card').first();
  const submit = (name: string) => card.getByRole('button', { name, exact: true }).click();

  await card.getByLabel('Password', { exact: true }).fill('approved-fixture');
  await card.getByLabel('New password', { exact: true }).fill('short');
  await submit('Change password');
  await expect(card.getByRole('status')).toHaveText('Check the values and try again.');
  await expect(page.getByTestId('auth-calls')).toHaveText('0');
  await card.getByLabel('Password', { exact: true }).fill('wrong');
  await card.getByLabel('New password', { exact: true }).fill('another-fixture');
  await submit('Change password');
  await expect(page.getByTestId('auth-calls')).toHaveText('1');
  await expect(card.getByRole('status')).toHaveText('Check the values and try again.');
  await card.getByLabel('Password', { exact: true }).fill('approved-fixture');
  await card.getByLabel('New password', { exact: true }).fill('different-fixture');
  await submit('Change password');
  await expect(card.getByText('Processing request')).toBeVisible();
  await page.getByRole('button', { name: 'Resolve account operation' }).click();
  await expect(card.getByRole('status')).toHaveText('Request accepted.');
  await expect(card.getByLabel('New password', { exact: true })).toHaveValue('');

  await flow.selectOption('verify-email');
  await submit('Verify email');
  await expect(card.getByRole('status')).toHaveText('Email verification is pending.');
  await submit('Verify email');
  await expect(card.getByRole('status')).toHaveText('Email verified.');

  await flow.selectOption('enroll-mfa');
  await expect(card.getByText('Fixture enrollment instructions')).toBeVisible();
  await card.getByLabel('Authentication code').fill('246810');
  await submit('Enable multifactor authentication');
  await expect(card.getByRole('status')).toHaveText('Request accepted.');
  await flow.selectOption('challenge-mfa');
  await card.getByLabel('Authentication code').fill('123456');
  await submit('Verify authentication code');
  await expect(card.getByRole('status')).toHaveText('The account service declined this request.');
  await card.getByLabel('Authentication code').fill('246810');
  await submit('Verify authentication code');
  await expect(card.getByRole('status')).toHaveText('Request accepted.');

  const submits = await page.getByTestId('auth-calls').textContent();
  await flow.selectOption('passkeys');
  await submit('Use a passkey');
  await submit('Cancel passkey request');
  await expect(page.getByText('Passkey adapter observed cancellation')).toBeVisible();
  await page.getByRole('button', { name: 'Resolve account operation' }).click();
  await expect(card.getByRole('status')).toHaveText('Passkey request canceled.');
  await expect(page.getByTestId('auth-calls')).toHaveText(submits!);
  await submit('Use a passkey');
  await page.getByRole('button', { name: 'Resolve account operation' }).click();
  await expect(card.getByRole('status')).toHaveText('Request accepted.');
});

test('account inventory renders device trust, enrollment, authorized audit order and localized notification details', async ({ page }) => {
  await page.goto(fixture('auth'));
  const laptop = page.getByRole('listitem').filter({ hasText: 'Fixture laptop' });
  const phone = page.getByRole('listitem').filter({ hasText: 'Fixture phone' });
  await expect(laptop.getByText('Trusted', { exact: true })).toBeVisible();
  await expect(phone.getByText('Untrusted', { exact: true })).toBeVisible();
  const enrollment = page.getByRole('region', { name: 'Enrollment summary' });
  for (const label of ['Registered', 'Unverified', 'Unavailable']) await expect(enrollment.getByText(label, { exact: true })).toBeVisible();
  const trail = page.getByRole('region', { name: 'Audit trail' });
  await expect(trail.getByRole('listitem').first()).toContainText('Latest authorized audit event');
  await expect(trail.getByRole('listitem').first().locator('time')).toHaveAttribute('datetime', '2026-01-03T10:00:00.000Z');

  await page.goto(fixture('auth', 'rtl'));
  const notice = page.getByRole('listitem').filter({ hasText: 'New sign-in' });
  await expect(notice.getByText('غير مقروء', { exact: true })).toBeVisible();
  await notice.getByRole('button', { name: 'افتح تفاصيل الإشعار' }).click();
  const details = page.getByRole('region', { name: 'إشعار أمني' });
  await expect(details.getByText('Fixture account service', { exact: true })).toBeVisible();
  await expect(details.locator('time')).toHaveAttribute('datetime', '2026-01-02T10:00:00.000Z');
  await details.getByRole('button', { name: 'عيّن كمقروء' }).click();
  await expect(page.getByTestId('read-count')).toHaveText('1');
  await expect(notice.getByText('مقروء', { exact: true })).toBeVisible();
});

async function confirmRelease(page: import('@playwright/test').Page, action: 'Install' | 'Rollback') {
  await page.getByRole('button', { name: action, exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: action, exact: true }).click();
}

test('release download can cancel safely and privileged operations require service permission and confirmation', async ({ page }) => {
  await page.goto(fixture('update-evidence'));
  const install = page.getByRole('button', { name: 'Install', exact: true });
  const rollback = page.getByRole('button', { name: 'Rollback', exact: true });
  await expect(install).toBeDisabled();
  await expect(rollback).toBeDisabled();
  await page.getByLabel('Grant release changes').check();
  await page.getByLabel('Connect release fixture').uncheck();
  await expect(install).toBeDisabled();
  await expect(rollback).toBeDisabled();
  await page.getByLabel('Connect release fixture').check();
  await rollback.click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByTestId('release-requests')).toHaveText('0');

  const scenario = page.getByRole('combobox', { name: 'Release fixture scenario' });
  await scenario.selectOption('denied');
  for (const operation of ['Install', 'Rollback'] as const) {
    await confirmRelease(page, operation);
    await expect(page.getByRole('alert')).toHaveText('The release service could not complete the request.');
  }
  await expect(page.getByTestId('release-requests')).toHaveText('2');
  await expect(page.getByText('1.0.0', { exact: true })).toBeVisible();
  await expect(page.getByText(/private fixture/)).toHaveCount(0);

  await scenario.selectOption('success');
  await confirmRelease(page, 'Install');
  const stage = page.getByRole('listitem', { name: 'Download', exact: true });
  await expect(stage.getByRole('progressbar')).toHaveAttribute('value', '40');
  await page.getByRole('button', { name: 'Cancel download' }).click();
  await expect(page.getByText('Release adapter observed cancellation')).toBeVisible();
  await expect(stage).toContainText('Canceled');
  await page.getByRole('button', { name: 'Advance release operation' }).click();
  await expect(stage).toContainText('Canceled');
  await expect(page.getByText('9.9.9', { exact: true })).toHaveCount(0);
  await expect(install).toBeEnabled();
});

test('release verification, backup, install and rollback preserve typed independent results', async ({ page }) => {
  await page.goto(fixture('update-evidence'));
  await page.getByLabel('Grant release changes').check();
  const scenario = page.getByRole('combobox', { name: 'Release fixture scenario' });
  const advance = () => page.getByRole('button', { name: 'Advance release operation' }).click();
  const stage = (name: string) => page.getByRole('listitem', { name, exact: true });
  await expect(stage('Package verification')).toContainText('Unavailable');
  for (const [failure, count, reason] of [
    ['verification', 2, 'Integrity check failed'], ['backup', 3, 'Storage unavailable'], ['installation', 4, 'Storage unavailable'],
  ] as const) {
    await scenario.selectOption(failure);
    await confirmRelease(page, 'Install');
    const sequence = ['Download', 'Package verification', 'Backup', 'Installation'];
    for (const name of sequence.slice(0, count)) {
      await expect(stage(name!)).toContainText('Running');
      if (name !== 'Download') await expect(page.getByRole('button', { name: 'Cancel download' })).toHaveCount(0);
      await advance();
    }
    await expect(stage(sequence[count - 1]!)).toContainText('Failed');
    await expect(stage(sequence[count - 1]!)).toContainText(reason);
    await expect(page.getByText(/private fixture/)).toHaveCount(0);
  }
  await scenario.selectOption('success');
  await confirmRelease(page, 'Install');
  await expect(stage('Installation')).toContainText('Pending');
  for (const name of ['Download', 'Package verification', 'Backup', 'Installation']) {
    await expect(stage(name)).toContainText('Running');
    await advance();
    await expect(stage(name)).toContainText('Passed');
  }
  await expect(page.getByText('1.1.0', { exact: true })).toBeVisible();
  await confirmRelease(page, 'Rollback');
  await expect(stage('Rollback')).toContainText('Running');
  await expect(stage('Installation')).toContainText('Passed');
  await advance();
  await expect(stage('Rollback')).toContainText('Passed');
  await expect(stage('Installation')).toContainText('Passed');
  await expect(page.getByText('1.0.0', { exact: true })).toBeVisible();
});


test('mobile admin drawer follows reading direction and wraps keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 830 });
  for (const direction of ['ltr', 'rtl']) {
    await page.goto(fixture('shell', direction));
    const trigger = page.getByRole('button', { name: 'Fixture navigation' });
    await trigger.click();
    const drawer = page.getByRole('dialog', { name: 'Fixture navigation' });
    const bounds = await drawer.boundingBox();
    expect(bounds).toBeTruthy();
    if (direction === 'ltr') expect(bounds!.x).toBeCloseTo(0, 0);
    else expect(bounds!.x + bounds!.width).toBeCloseTo(390, 0);
    const close = drawer.getByRole('button', { name: 'Close drawer' });
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(drawer.getByRole('link', { name: 'Fixture records' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await expect(trigger).toBeFocused();
  }
});

test('admin shell applies custom anchors, history, breadcrumbs, context actions and product identity', async ({ page }) => {
  await page.goto(fixture('shell'));
  const navigation = page.getByRole('navigation', { name: 'Fixture navigation' });
  const records = navigation.getByRole('link', { name: 'Fixture records' });
  await expect(records).toHaveAttribute('href', /route=records/);
  const prevented = await records.evaluate((link) => {
    let intercepted = true;
    document.addEventListener('click', (event) => {
      intercepted = event.defaultPrevented;
      event.preventDefault();
    }, { once: true });
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true }));
    return intercepted;
  });
  expect(prevented).toBe(false);
  await records.click();
  await expect(page).toHaveURL(/route=records/);
  await expect(records).toHaveAttribute('aria-current', 'page');
  const breadcrumbs = page.getByRole('navigation', { name: 'Fixture breadcrumb' });
  await expect(breadcrumbs.getByRole('link', { name: 'Home folder' })).toHaveAttribute('href', /route=home/);
  await expect(breadcrumbs.locator('[aria-current="page"]')).toHaveText('Records folder');
  await page.getByRole('button', { name: 'Review fixture' }).click();
  await expect(page.getByRole('status')).toHaveText('Fixture reviewed');
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Fixture home page' })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Fixture record page' })).toBeVisible();
  await breadcrumbs.getByRole('link', { name: 'Home folder' }).click();
  await expect(page.getByRole('heading', { name: 'Fixture home page' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Fixture product mark' })).toBeVisible();
  await page.getByRole('button', { name: 'Change example brand' }).click();
  await expect(page.getByRole('img', { name: 'Alternate product mark' })).toBeVisible();
  await expect(page.getByRole('complementary').getByText('Alternate product', { exact: true })).toBeVisible();
  await expect(page.getByText('Organization South')).toBeVisible();
});

test('clock ticks update only the clock and display an authorized time sample with its source', async ({ page }) => {
  const initial = new Date('2026-01-01T10:00:00.000Z');
  await page.clock.install({ time: initial.getTime() - 10000 });
  await page.clock.pauseAt(initial);
  await page.goto(fixture('clock'));
  const renderCount = page.getByTestId('shell-renders');
  const localTime = page.locator('.nx-clock time').first();
  await expect(localTime).toHaveAttribute('datetime', initial.toISOString());
  const before = await renderCount.textContent();
  await page.clock.fastForward(1000);
  await expect(localTime).toHaveAttribute('datetime', '2026-01-01T10:00:01.000Z');
  await expect(renderCount).toHaveText(before!);
  await page.getByRole('button', { name: 'Read authorized time sample' }).click();
  const server = page.locator('.nx-clock-server');
  await expect(server).toContainText('Server clock');
  await expect(server).toContainText('Fixture time service');
  await expect(server.locator('time')).toHaveAttribute('datetime', '2026-01-01T11:00:00.000Z');
  await expect(page.locator('.nx-clock')).toContainText('Local clock');
  await page.clock.fastForward(3100);
  await expect(server).toHaveCount(0);
});
