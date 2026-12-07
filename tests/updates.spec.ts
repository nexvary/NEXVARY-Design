import { expect, test } from '@playwright/test';

test('release preview checks channels and runs only confirmed mock installation and rollback', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (request) => { if (request.method() !== 'GET') writes.push(request.method()); });
  await page.goto('/#update-preview');
  const main = page.getByRole('main');
  const install = main.getByRole('button', { name: 'Install', exact: true });
  const rollback = main.getByRole('button', { name: 'Rollback', exact: true });
  const channel = main.getByRole('combobox', { name: 'Release channel' });
  await expect(channel.getByRole('option')).toHaveCount(4);
  await expect(install).toBeDisabled();
  await expect(rollback).toBeDisabled();
  await main.getByRole('button', { name: 'Check for updates' }).click();
  await expect(main.getByText('1.1.0', { exact: true })).toBeVisible();
  await expect(install).toBeDisabled();
  await main.getByRole('checkbox', { name: 'Grant example update capability' }).check();
  await install.click();
  const confirm = page.getByRole('alertdialog', { name: 'Confirm installation' });
  await confirm.getByRole('button', { name: 'Cancel' }).click();
  await expect(main.getByText('1.0.0', { exact: true })).toBeVisible();
  await install.click();
  await confirm.getByRole('button', { name: 'Install', exact: true }).click();
  await expect(rollback).toBeEnabled();
  await expect(main.getByRole('progressbar', { name: 'Package verification' })).toHaveAttribute('value', '100');
  await expect(main.getByText('Install · 1.1.0')).toBeVisible();
  await rollback.click();
  await page.getByRole('alertdialog', { name: 'Confirm rollback' }).getByRole('button', { name: 'Rollback', exact: true }).click();
  await expect(main.getByText('Rollback · 1.0.0')).toBeVisible();
  expect(writes).toEqual([]);
});

test('a rejected channel restores the last confirmed release and exposes safe failure text', async ({ page }) => {
  await page.goto('/#update-preview');
  const main = page.getByRole('main');
  const channel = main.getByRole('combobox', { name: 'Release channel' });
  await channel.selectOption('beta');
  await main.getByRole('button', { name: 'Check for updates' }).click();
  await expect(main.getByText('1.2.0-beta.1', { exact: true })).toBeVisible();
  await main.getByRole('checkbox', { name: 'Simulate service failure' }).check();
  await channel.selectOption('enterprise');
  await main.getByRole('button', { name: 'Check for updates' }).click();
  await expect(main.getByRole('alert')).toHaveText('The release service could not complete the request.');
  await expect(channel).toHaveValue('beta');
  await page.getByRole('button', { name: 'العربية' }).click();
  await expect(main.getByRole('heading', { name: 'مركز التحديثات', level: 2 })).toBeVisible();
});
