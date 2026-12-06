import { expect, test } from '@playwright/test';

test('account preview exposes mock login, MFA, rejected and disconnected states without credential writes', async ({ page }) => {
  const calls: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET' || ['xhr', 'fetch'].includes(request.resourceType())) calls.push(request.url());
  });
  await page.goto('/#identity-preview');
  const card = page.locator('.nx-auth-card').first();
  await expect(card.getByLabel('Email address')).toHaveValue('owner@example.invalid');
  await expect(card.getByLabel('Email address')).toHaveAttribute('readonly', '');
  await card.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(card.getByRole('status')).toHaveText('Additional verification is required.');
  const flow = page.getByRole('combobox', { name: 'Identity workflow' });
  await flow.selectOption('challenge-mfa');
  await expect(card.getByLabel('Authentication code')).toHaveValue('010101');
  await card.getByRole('button', { name: 'Verify authentication code' }).click();
  await expect(card.getByRole('status')).toHaveText('Request accepted.');
  await page.getByRole('checkbox', { name: 'Simulate a rejected request' }).check();
  await flow.selectOption('reset');
  await card.getByRole('button', { name: 'Reset password' }).click();
  await expect(card.getByRole('status')).toHaveText('The account service declined this request.');
  await page.getByRole('checkbox', { name: 'Use sample account adapter' }).uncheck();
  await expect(card.getByRole('button', { name: 'Reset password' })).toBeDisabled();
  await flow.selectOption('access-denied');
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Access denied');
  expect(calls).toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['nx-showcase-locale']);
});

test('session revocation needs confirmation and recovery codes remain local', async ({ page }) => {
  await page.goto('/#identity-preview');
  const session = page.getByText('Example session', { exact: true });
  await page.getByRole('listitem').filter({ has: session }).getByRole('button', { name: 'Revoke' }).click();
  const confirm = page.getByRole('alertdialog', { name: 'Confirm revocation' });
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await confirm.getByRole('button', { name: 'Revoke' }).click();
  await expect(session).toHaveCount(0);
  await expect(page.getByText('Example browser', { exact: true })).toBeVisible();
  await expect(page.getByText('Workspace reviewer', { exact: true })).toBeVisible();
  await expect(page.getByText('DEMO-0142')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reveal sample codes' }).click();
  await expect(page.getByText('DEMO-0142')).toBeVisible();
  await page.getByRole('button', { name: 'Hide sample codes' }).click();
  await expect(page.getByText('DEMO-0142')).toHaveCount(0);
});
