import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const widths = [[360, 768], [390, 768], [768, 768], [1024, 1280], [1440, 1920], [1920, 1920], [3840, 3840]] as const;

test('official backgrounds serve a single local asset matched to viewport and theme', async ({ browser, baseURL }) => {
  for (const [width, expected] of widths) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    try {
      const page = await context.newPage();
      const resources: string[] = [];
      const outgoing: string[] = [];
      page.on('request', (request) => {
        const url = new URL(request.url());
        if (url.origin !== new URL(baseURL!).origin) outgoing.push(url.origin);
        if (url.pathname.includes('-background-')) resources.push(url.pathname);
      });
      const theme = width % 3 === 0 ? 'light' : 'dark';
      const tone = theme === 'light' ? 'day' : 'night';
      const imagePattern = new RegExp(`nexvary-${tone}-background-${expected}(?:-[\\w-]+)?\\.webp$`);
      const loaded = page.waitForResponse((response) => imagePattern.test(new URL(response.url()).pathname));
      await page.goto(`/?theme=${theme}#developer`);
      const response = await loaded;
      expect(response.ok()).toBeTruthy();
      const bytes = (await response.body()).byteLength;
      expect(bytes).toBeLessThan(expected * 155);
      await expect(page.locator('.admin-workspace')).toHaveCSS('background-image', new RegExp(imagePattern.source.replace('$', '')));
      const seal = page.getByRole('img', { name: 'NEXVARY corporate seal' });
      await expect(seal).toBeVisible();
      expect(await seal.evaluate(async (image: HTMLImageElement) => { await image.decode(); return image.naturalWidth; })).toBe(512);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      expect(resources).toHaveLength(1);
      expect(outgoing).toEqual([]);
    } finally {
      await context.close();
    }
  }
});

test('Arabic system theme follows media, protects contrast and keeps graphics static under reduced motion', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('nx-showcase-locale', 'ar'));
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('/#settings');
  const content = page.getByRole('main');
  const theme = content.getByRole('combobox', { name: 'النمط', exact: true });
  const workspace = page.locator('.admin-workspace');
  await theme.selectOption('system');
  await expect(workspace).toHaveCSS('background-image', /day-background/);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(workspace).toHaveCSS('animation-name', 'none');
  await expect(workspace).toHaveCSS('transition-property', 'all');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(workspace).toHaveCSS('background-image', /night-background/);
  await content.getByRole('combobox', { name: 'شدة الخلفية' }).selectOption('strong');
  await expect(workspace).toHaveCSS('--nx-graphic-strength', '38%');
  await content.getByRole('checkbox', { name: 'تباين عالٍ' }).check();
  await expect(workspace).toHaveCSS('background-image', 'none');
  await page.reload();
  await expect(workspace).toHaveCSS('background-image', 'none');
  await content.getByRole('checkbox', { name: 'تباين عالٍ' }).uncheck();
  await expect(workspace).toHaveCSS('background-image', /night-background/);
  await page.emulateMedia({ contrast: 'more' });
  if (await page.evaluate(() => matchMedia('(prefers-contrast: more)').matches)) {
    await page.reload();
    await expect(workspace).toHaveCSS('background-image', 'none');
  }
});

test('English day and Arabic night About screens pass sampled accessibility checks', async ({ page }) => {
  for (const [theme, locale] of [['light', 'en'], ['dark', 'ar']]) {
    await page.addInitScript((language) => localStorage.setItem('nx-showcase-locale', language), locale);
    await page.goto(`/?theme=${theme}#developer`);
    await expect(page.getByRole('heading', { name: locale === 'en' ? 'About the Developer' : 'عن المطور', level: 1 })).toBeVisible();
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  }
});

for (const language of ['en', 'ar'] as const) {
  test(`About has no horizontal overflow or sampled contrast failures across the viewport matrix in ${language}`, async ({ page }) => {
    test.setTimeout(75_000);
    await page.goto('/?theme=light#developer');
    if (language === 'ar') await page.getByRole('button', { name: 'العربية' }).click();
    const heading = page.getByRole('main').getByRole('heading', { level: 1 });
    for (const width of [360, 390, 768, 1024, 1440, 1920, 3840]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(heading).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const audit = await new AxeBuilder({ page }).include('main').withRules(['color-contrast']).analyze();
      expect(audit.violations.map(({ id, nodes }) => ({ width, id, nodes: nodes.map((node) => node.target) }))).toEqual([]);
    }
  });
}
