import { expect, test } from '@playwright/test';
import { resolveServerTime } from '../packages/admin/digital-clock';

test('the bilingual developer page uses only the approved destinations and copies the company email', async ({ page }) => {
  const remote: string[] = [];
  page.on('request', (request) => {
    if (!new URL(request.url()).hostname.match(/^(localhost|127\.0\.0\.1)$/)) remote.push(request.url());
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      value: (value: string) => { sessionStorage.setItem('test-clipboard', value); return Promise.resolve(); },
    });
  });
  await page.goto('/');
  await page.getByRole('link', { name: 'About the Developer' }).click();
  const content = page.getByRole('main');
  const seal = content.getByRole('img', { name: 'NEXVARY corporate seal' });
  await expect(seal).toBeVisible();
  const image = await seal.evaluate((element: HTMLImageElement) => element.decode().then(() => ({
    width: element.naturalWidth, source: new URL(element.currentSrc).pathname,
  })));
  expect(image).toEqual({ width: 512, source: '/brand/nexvary-corporate-seal.webp' });
  const official = {
    'Visit official website': 'https://nexvary.com/',
    Facebook: 'https://www.facebook.com/share/14p9krEn5ij/',
    YouTube: 'https://www.youtube.com/@NexvaryInc',
    X: 'https://x.com/Nexvary',
    GitHub: 'https://github.com/nexvary',
  };
  for (const [name, url] of Object.entries(official)) {
    const link = content.getByRole('link', { name, exact: true });
    await expect(link).toHaveAttribute('href', url);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
  await expect(content.getByRole('link')).toHaveCount(6);
  await expect(content.getByRole('link', { name: 'Contact NEXVARY' })).toHaveAttribute('href', 'mailto:info@nexvary.com');
  await content.getByRole('button', { name: 'Copy email' }).click();
  await expect(content.getByRole('status')).toHaveText('Email address copied.');
  expect(await page.evaluate(() => sessionStorage.getItem('test-clipboard'))).toBe('info@nexvary.com');
  await expect(content.getByText('Powered by NEXVARY Inc.')).toBeVisible();
  await page.getByRole('button', { name: 'العربية' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(content.getByRole('heading', { name: 'عن المطور', level: 1 })).toBeVisible();
  await expect(content.getByRole('img', { name: 'ختم شركة NEXVARY' })).toBeVisible();
  expect(remote).toEqual([]);
});

test('clock ticks independently and saves time zone, format and optional display', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-07T13:04:05.000Z') });
  await page.goto('/#settings');
  const clock = page.locator('.nx-clock');
  await expect(clock.locator('time')).toBeVisible();
  const firstInstant = await clock.locator('time').getAttribute('datetime');
  await page.clock.fastForward(4000);
  await expect(clock.locator('time')).not.toHaveAttribute('datetime', firstInstant!);
  await page.getByRole('button', { name: 'Console controls' }).click();
  const tools = page.getByRole('dialog', { name: 'Console controls' });
  await tools.getByRole('combobox', { name: 'Clock time zone' }).selectOption('UTC');
  await tools.getByRole('combobox', { name: 'Time format' }).selectOption('h12');
  await tools.getByRole('checkbox', { name: 'Show seconds' }).uncheck();
  await tools.getByRole('checkbox', { name: 'Show date' }).uncheck();
  await tools.getByRole('button', { name: 'Close' }).click();
  await expect(clock).toContainText('UTC');
  await expect(clock.locator('time')).toHaveText(/^01:04\s*PM$/);
  await expect(clock.locator('small')).toHaveCount(0);
  await expect(clock.locator('.nx-clock-server')).toHaveCount(0);
  await page.reload();
  await expect(clock.locator('time')).toHaveText(/^01:04\s*PM$/);
  await page.getByRole('button', { name: 'Console controls' }).click();
  await tools.getByRole('checkbox', { name: 'Show clock' }).uncheck();
  await tools.getByRole('button', { name: 'Close' }).click();
  await expect(clock).toHaveCount(0);
});

test('server estimates reject absent, invalid, future and stale samples', () => {
  const now = Date.UTC(2026, 11, 7, 13);
  const sample = { timestampMs: now - 9000, receivedAtMs: now - 1000, maxAgeMs: 1500 };
  expect(resolveServerTime(undefined, now)).toBeUndefined();
  expect(resolveServerTime(sample, now)).toBe(now - 8000);
  expect(resolveServerTime(sample, now + 501)).toBeUndefined();
  expect(resolveServerTime({ ...sample, receivedAtMs: now + 1 }, now)).toBeUndefined();
  expect(resolveServerTime({ ...sample, timestampMs: NaN }, now)).toBeUndefined();
});

test('automatic palette follows the system and saves background intensity', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/#settings');
  const settings = page.getByRole('main');
  await settings.getByRole('combobox', { name: 'Theme', exact: true }).selectOption('system');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await settings.getByRole('combobox', { name: 'Background intensity' }).selectOption('off');
  await expect(page.locator('.admin-workspace')).toHaveCSS('background-image', 'none');
  await page.reload();
  await expect(root).toHaveAttribute('data-background', 'off');
});
