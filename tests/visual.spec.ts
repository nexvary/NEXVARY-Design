import { expect, test } from '@playwright/test';

test.skip(process.env.NX_VISUAL !== '1', 'Visual baselines use the pinned Playwright container');
test.use({ timezoneId: 'UTC', reducedMotion: 'reduce' });

test('desktop Overview baseline', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 980 });
  await page.clock.setFixedTime(new Date('2025-06-30T12:34:00Z'));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Overview', level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect(page).toHaveScreenshot('overview-desktop.png', { animations: 'disabled' });
});

test('Arabic mobile About baseline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.clock.setFixedTime(new Date('2025-06-30T12:34:00Z'));
  await page.addInitScript(() => {
    localStorage.setItem('nx-showcase-locale', 'ar');
    localStorage.setItem('nx-showcase-appearance', JSON.stringify({ theme: 'light' }));
  });
  await page.goto('/#developer');
  await expect(page.getByRole('heading', { name: 'عن المطور', level: 1 })).toBeVisible();
  await page.getByRole('img', { name: 'ختم شركة NEXVARY' }).evaluate((element: HTMLImageElement) => element.decode());
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect(page).toHaveScreenshot('developer-mobile-rtl.png', { animations: 'disabled' });
});

test('daytime Overview brand artwork', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 980 });
  await page.clock.setFixedTime(new Date('2025-06-30T12:34:00Z'));
  const image = page.waitForResponse((response) => response.url().includes('nexvary-day-background-1920'));
  await page.goto('/?theme=light');
  expect((await image).ok()).toBeTruthy();
  await expect(page.getByRole('heading', { name: 'Overview', level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect(page).toHaveScreenshot('overview-day.png', { animations: 'disabled' });
});
