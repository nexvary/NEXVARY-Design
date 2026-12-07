import { expect, test, type Page } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { templateCatalog } from '../packages/admin/templates/catalog';

const diagnostics: { categories: { id: string; en: string }[] } = JSON.parse(
  await readFile(new URL('../packages/security-diagnostics/catalog.json', import.meta.url), 'utf8'),
);

const evidence = process.env.NX_FULL_EVIDENCE ?? 'full-evidence';
const strictVisual = process.env.NX_FULL_VISUAL === '1';

async function rendered(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
  });
}

async function picture(page: Page, name: string) {
  await rendered(page);
  await mkdir(evidence, { recursive: true });
  await page.screenshot({ path: join(evidence, `${name}.png`), animations: 'disabled' });
}

async function route(page: Page, hash: string, heading: string) {
  await page.goto(`/#${hash}`);
  await expect(page.getByRole('heading', { level: 1, name: heading, exact: true })).toBeVisible();
}

test('packed Full Installation matches the three existing approved screenshots', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 980 });
  await page.clock.setFixedTime(new Date('2025-06-30T12:34:00Z'));
  await page.addInitScript(() => localStorage.setItem('nx-showcase-clock', JSON.stringify({ timeZone: 'UTC', hourCycle: 'h23' })));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Overview', level: 1 })).toBeVisible();
  if (strictVisual) { await rendered(page); await expect(page).toHaveScreenshot('overview-desktop.png', { animations: 'disabled' }); }
  await picture(page, '01-overview-signature-1440');
  await page.goto('/?theme=light');
  await expect(page.locator('.admin-workspace')).toHaveCSS('background-image', /day-background/);
  if (strictVisual) { await rendered(page); await expect(page).toHaveScreenshot('overview-day.png', { animations: 'disabled' }); }
  await picture(page, '02-overview-light-1440');
  await page.getByRole('button', { name: 'العربية', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 900 });
  await route(page, 'developer', 'عن المطور');
  await expect(page.getByRole('img', { name: 'ختم شركة NEXVARY' })).toBeVisible();
  if (strictVisual) { await rendered(page); await expect(page).toHaveScreenshot('developer-mobile-rtl.png', { animations: 'disabled' }); }
  await picture(page, '03-about-rtl-390x900');
});

test('all packaged template routes work and service failure states stay visible', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await route(page, 'templates/dashboard', 'Administrative templates');
  const picker = page.getByRole('combobox', { name: 'Template', exact: true });
  await expect(picker.locator('option')).toHaveCount(34);
  const card = page.locator('.nx-template-card');
  for (const [id, template] of Object.entries(templateCatalog)) {
    await page.goto(`/#templates/${id}`);
    const heading = card.getByRole('heading', { level: 2, name: template.title[0], exact: true });
    await expect(heading).toBeVisible();
    await expect(heading.locator(`svg[data-icon="${template.icon}"]`)).toBeVisible();
  }
  await picker.selectOption('roles');
  await expect(page).toHaveURL(/#templates\/roles$/);
  const scenario = page.getByRole('combobox', { name: 'Example scenario' });
  await scenario.selectOption('slow');
  await expect(card.getByText('Loading template records')).toBeVisible();
  await scenario.selectOption('empty');
  await expect(card.getByText('No records to display.')).toBeVisible();
  await scenario.selectOption('error');
  await expect(card.getByRole('alert')).toContainText('Unable to load these records.');
  await scenario.selectOption('denied');
  await expect(card.getByRole('alert')).toContainText('Access to these records was denied.');
  await scenario.selectOption('standard');
  await expect(card.getByText('Local example fixtures')).toBeVisible();
  await picture(page, '04-roles-1920');
});

test('installed navigation, clock, identity, diagnostics and updates run without production services', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/');
  await expect(page.locator('.topbar-clock')).toContainText('Africa/Cairo');
  const nav = page.getByRole('navigation', { name: 'Navigation', exact: true });
  await expect(nav.getByRole('link', { name: 'Administrative templates', exact: true })).toBeVisible();
  const disclosure = nav.getByRole('button', { name: 'Deployments' });
  const recovery = nav.getByRole('link', { name: 'Recovery & rollback', exact: true });
  await expect(recovery).toBeVisible();
  await disclosure.click();
  await expect(recovery).not.toBeVisible();
  await disclosure.click();
  await expect(recovery).toBeVisible();
  await picture(page, '13-navigation-en-1920');
  const command = page.getByRole('button', { name: 'Search navigation', exact: true });
  await command.click();
  await page.getByRole('searchbox', { name: 'Search navigation' }).fill('Audit log');
  await page.getByRole('dialog').getByRole('link', { name: 'Audit log' }).click();
  await expect(page.getByRole('heading', { name: 'Audit log', level: 1 })).toBeVisible();
  await page.goto('/?theme=dark#command');
  await expect(page.locator('.admin-workspace')).toHaveCSS('background-image', /night-background/);
  await picture(page, '05-security-night-1920');
  await route(page, 'charts', 'Chart preview');
  await expect(page.locator('.recharts-surface')).toBeVisible();
  await picture(page, '06-charts-1920');
  await route(page, 'tables', 'Data table preview');
  await expect(page.getByRole('table')).toBeVisible();
  await picture(page, '07-tables-1920');
  await route(page, 'identity-preview', 'Account workflow preview');
  const flow = page.getByRole('combobox', { name: 'Identity workflow' });
  for (const value of ['login','forgot','reset','change','challenge-mfa','passkeys','recovery']) {
    await flow.selectOption(value);
    await expect(page.locator('.nx-auth-card h2').first()).toBeVisible();
  }
  await route(page, 'diagnostics', 'Security Terminal & Diagnostics');
  const diagnosticsSelect = page.getByRole('combobox');
  const run = page.getByRole('button', { name: 'Run diagnostics', exact: true });
  for (const category of diagnostics.categories) {
    await diagnosticsSelect.selectOption(category.id);
    await run.click();
    await expect(page.getByRole('listitem').filter({ hasText: category.en })).toContainText('Needs review');
  }
  await page.getByRole('button', { name: 'Manual Diagnostics', exact: true }).click();
  await expect(page.locator('.diagnostic-manual')).toBeVisible();
  for (const mode of ['Local Inspection','Agent-Based Inspection']) {
    await page.getByRole('button', { name: mode, exact: true }).click();
    await expect(run).toBeDisabled();
    await expect(page.getByText('No authorized inspection service is connected for this mode.')).toBeVisible();
  }
  await page.getByRole('button', { name: 'Demo Mode', exact: true }).click();
  await run.click();
  await picture(page, '08-diagnostics-demo-1920');
  await route(page, 'update-preview', 'Update center preview');
  await expect(page.locator('.nx-update-center').getByText('1.0.0-rc.3')).toBeVisible();
  await page.getByRole('button', { name: 'Check for updates' }).click();
  await expect(page.getByRole('button', { name: 'Install', exact: true })).toBeDisabled();
  await picture(page, '09-update-center-1920');
});

test('installed mobile and tablet layouts show RTL navigation, settings and official assets', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/?theme=light');
  await page.getByRole('button', { name: 'العربية', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('dir','rtl');
  await picture(page,'10-overview-ar-light-768');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'التنقل', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'التنقل' });
  await expect(drawer.getByRole('link', { name: 'نظرة عامة', exact: true }).locator('svg[data-icon="dashboard"]')).toBeVisible();
  await picture(page,'11-mobile-menu-ar-390');
  await page.keyboard.press('Escape');
  await route(page,'developer','عن المطور');
  const seal = page.getByRole('img',{name:'ختم شركة NEXVARY'});
  await expect(seal).toBeVisible();
  await expect.poll(() => seal.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(512);
  await picture(page,'12-mobile-about-ar-390');
});
