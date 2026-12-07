import { expect, test, type Page } from '@playwright/test';

function panel(page: Page) {
  const pageRoot = page.getByRole('main');
  const card = pageRoot.locator('.nx-template-card');
  const detail = card.getByRole('region', { name: 'Details', exact: true });
  const scenario = pageRoot.getByRole('combobox', { name: 'Example scenario' });
  const select = (id: string) => pageRoot.getByRole('combobox', { name: 'Template', exact: true }).selectOption(id);
  const grant = () => pageRoot.getByRole('checkbox', { name: 'Allow example operations' }).check();
  const open = async (label: string) => {
    const row = card.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) });
    await row.getByRole('button', { name: 'Details', exact: true }).click();
  };
  const activate = async (action: string) => {
    await detail.getByRole('button', { name: action, exact: true }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: action, exact: true }).click();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
  };
  return { card, detail, scenario, select, grant, open, activate };
}

test('dashboard and identity templates render health, authorized user actions and safe account details', async ({ page }) => {
  await page.goto('/#templates');
  const { card, detail, scenario, select, grant, open, activate } = panel(page);
  await expect(card.getByText('North Studio', { exact: true })).toBeVisible();
  await expect(card.getByText('Project status', { exact: true })).toBeVisible();
  await scenario.selectOption('offline');
  await expect(card.getByRole('alert')).toContainText('The record service is offline.');
  await expect(card.getByText('North Studio')).toHaveCount(0);
  await scenario.selectOption('standard');

  await select('users');
  await open('Example editor');
  await expect(detail.getByRole('button', { name: 'Disable account' })).toHaveCount(0);
  await grant();
  await activate('Disable account');
  await expect(detail.getByRole('button', { name: 'Enable account' })).toBeVisible();
  await expect(detail.getByText('Disabled', { exact: true })).toBeVisible();
  await scenario.selectOption('denied');
  await expect(card.getByRole('alert')).toHaveText('Access to these records was denied.');

  await scenario.selectOption('standard');
  await select('user-details');
  await expect(card.getByText('editor@example.invalid')).toBeVisible();
  await expect(card.getByText('Multi-factor authentication')).toBeVisible();
  await scenario.selectOption('empty');
  await expect(card.getByText('No records to display.')).toBeVisible();
  await expect(card.getByText('editor@example.invalid')).toHaveCount(0);
});

test('organization and workspace switching clears stale scope and teams and invitations use their service actions', async ({ page }) => {
  await page.goto('/#templates');
  const { card, detail, select, grant, open, activate } = panel(page);
  await select('workspaces');
  await expect(card.getByRole('rowheader', { name: 'Editorial workspace' })).toBeVisible();
  await select('organizations');
  await grant();
  await open('Revoked example');
  await activate('Switch organization');
  await expect(detail.getByRole('alert')).toHaveText('The service denied this action.');
  await open('Example South');
  await activate('Switch organization');
  await select('workspaces');
  await expect(card.getByRole('rowheader', { name: 'Research workspace' })).toBeVisible();
  await expect(card.getByRole('rowheader', { name: 'Editorial workspace' })).toHaveCount(0);
  await open('Research workspace');
  await activate('Switch workspace');
  await expect(card.getByRole('cell', { name: 'Selected', exact: true })).toBeVisible();

  await select('teams');
  await open('Example research team');
  await expect(detail.getByText('0', { exact: true })).toBeVisible();
  await activate('Request team review');
  await expect(detail.getByText('Pending', { exact: true })).toBeVisible();

  await select('members');
  await open('Example invitation');
  await detail.getByLabel('Invite by email').fill('invalid@example.test');
  await activate('Send invitation');
  await expect(detail.getByRole('alert')).toHaveText('The service rejected these values.');
  await detail.getByLabel('Invite by email').fill('sample@example.invalid');
  await activate('Send invitation');
  await expect(detail.getByText('Sent', { exact: true })).toBeVisible();
});

test('chronological logs preserve source and time and support audit filtering and empty results', async ({ page }) => {
  await page.goto('/#templates');
  const { card, select, scenario } = panel(page);
  await select('activity');
  const items = card.getByRole('rowheader');
  await expect(items).toHaveText(['Latest event', 'First event']);
  await expect(card.locator('tbody time').first()).toHaveAttribute('datetime', '2026-01-02T10:42:00.000Z');

  await select('security-logs');
  const unknown = card.getByRole('row').filter({ hasText: 'Unattributed signal' });
  await expect(unknown.getByRole('cell', { name: 'Unknown' })).toBeVisible();
  await expect(card.getByText('Sample identity provider')).toBeVisible();
  await expect(card.getByText('Simulated data', { exact: true })).toBeVisible();

  await select('audit');
  await card.getByRole('combobox', { name: 'Filter by Event type' }).selectOption('Change');
  await expect(items).toHaveText(['Policy edited']);
  await scenario.selectOption('empty');
  await expect(card.getByText('No records to display.')).toBeVisible();
});

test('session controls, notification states, integrations and webhook delivery honor service results', async ({ page }) => {
  await page.goto('/#templates');
  const { card, detail, select, grant, open, activate } = panel(page);
  await select('sessions');
  await open('Current device');
  await expect(detail.getByText('Current session', { exact: true })).toBeVisible();
  await grant();
  await expect(detail.getByRole('button', { name: 'Revoke session' })).toHaveCount(0);
  await open('Managed device');
  await activate('Revoke session');
  await expect(detail.getByRole('alert')).toHaveText('The service denied this action.');
  await open('Other device');
  await activate('Revoke session');
  await expect(detail.getByText('Revoked', { exact: true })).toBeVisible();

  await select('notifications');
  await open('Example release notice');
  await expect(detail.getByText('Unread', { exact: true })).toBeVisible();
  await activate('Mark as read');
  await expect(detail.getByText('Read', { exact: true })).toBeVisible();
  await activate('Mark as unread');
  await expect(detail.getByText('Unread', { exact: true })).toBeVisible();

  await select('integrations');
  const states = card.getByRole('combobox', { name: 'Filter by Connection status' });
  for (const state of ['Connected', 'Pending', 'Unavailable']) await expect(states.getByRole('option', { name: state })).toBeAttached();
  await open('Inventory adapter');
  await activate('Validate connection');
  await expect(detail.getByText('Connected', { exact: true })).toBeVisible();

  await select('webhooks');
  await expect(card.getByRole('cell', { name: '204' })).toBeVisible();
  await card.getByRole('combobox', { name: 'Filter by Delivery status' }).selectOption('pending');
  await expect(card.getByRole('rowheader')).toHaveText(['Pending delivery']);
  await open('Pending delivery');
  await activate('Review delivery');
  await expect(detail.getByRole('alert')).toHaveText('The service rejected these values.');
});

test('subscription, license and language templates show expiry, usage and incomplete locale readiness', async ({ page }) => {
  await page.goto('/#templates');
  const { card, select, scenario } = panel(page);
  await select('subscriptions');
  await card.getByRole('combobox', { name: 'Filter by Renewal status' }).selectOption('expired');
  await expect(card.getByRole('rowheader')).toHaveText(['Standard plan']);
  await expect(card.locator('time')).toHaveAttribute('datetime', '2026-01-01T10:42:00.000Z');
  await select('licenses');
  const active = card.getByRole('row').filter({ hasText: 'Studio license' });
  await expect(active.getByRole('cell', { name: '4', exact: true })).toBeVisible();
  await expect(active.getByRole('cell', { name: '10', exact: true })).toBeVisible();
  const expired = card.getByRole('row').filter({ hasText: 'Archive license' });
  await expect(expired).toContainText('Expired');
  await expect(expired.locator('time')).toHaveAttribute('datetime', '2026-01-01T10:42:00.000Z');
  await scenario.selectOption('empty');
  await expect(card.getByText('No records to display.')).toBeVisible();

  await scenario.selectOption('standard');
  await select('languages');
  await expect(card.getByRole('cell', { name: '75%', exact: true })).toBeVisible();
  await expect(card.getByRole('cell', { name: '12', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'العربية' }).click();
  await expect(card.getByRole('columnheader', { name: 'الرسائل غير المترجمة' })).toBeVisible();
  await expect(card.getByRole('cell', { name: /١٢/ })).toBeVisible();
});

test('security settings preview, file operations and report export use explicit service confirmation', async ({ page }) => {
  await page.goto('/#templates');
  const { card, detail, select, grant, open, activate, scenario } = panel(page);
  await select('security-settings');
  await card.getByRole('button', { name: 'Details', exact: true }).click();
  await expect(detail.getByRole('button', { name: 'Preview policy change' })).toHaveCount(0);
  await grant();
  await detail.getByLabel('Session duration (minutes)').fill('4');
  await expect(detail.getByRole('button', { name: 'Preview policy change' })).toBeDisabled();
  await detail.getByLabel('Session duration (minutes)').fill('45');
  await activate('Preview policy change');
  await expect(detail.getByRole('region', { name: 'Proposed policy' })).toContainText('45');

  await select('files');
  await open('Reports folder');
  await detail.getByLabel('Select a text file').setInputFiles({ name: 'image.png', mimeType: 'image/png', buffer: Buffer.from('fixture') });
  await expect(detail.getByText('Select a text file up to 1 MiB.')).toBeVisible();
  await expect(detail.getByRole('button', { name: 'Upload file' })).toBeDisabled();
  await detail.getByRole('button', { name: 'Open folder' }).click();
  await expect(card.getByRole('rowheader', { name: 'notes.txt' })).toBeVisible();
  await detail.getByLabel('Select a text file').setInputFiles({ name: 'example.txt', mimeType: 'text/plain', buffer: Buffer.from('fixture') });
  await activate('Upload file');
  await expect(card.getByRole('rowheader', { name: 'example.txt' })).toBeVisible();

  await select('reports');
  await card.getByRole('combobox', { name: 'Filter by Reporting period' }).selectOption('Day');
  await expect(card.getByRole('rowheader')).toHaveText(['Daily activity']);
  await open('Daily activity');
  await activate('Request export');
  await expect(detail.getByRole('alert')).toHaveText('The service denied this action.');
  await scenario.selectOption('empty');
  await expect(card.getByText('No records to display.')).toBeVisible();
});

test('operations templates render analytics freshness, ticket details, release versions, backups and authorized transitions', async ({ page }) => {
  await page.goto('/#templates');
  const { card, detail, select, grant, open, activate, scenario } = panel(page);
  await select('analytics');
  await expect(card.getByText('Sample analytics adapter')).toBeVisible();
  await expect(card.getByText('Events', { exact: true })).toBeVisible();
  await scenario.selectOption('stale');
  await expect(card.getByText('Showing previously fetched records.')).toBeVisible();
  await expect(card.getByText('Unknown', { exact: true })).toBeVisible();
  await scenario.selectOption('standard');
  await select('support');
  await open('Example ticket');
  await expect(detail.getByText('Example workspace request')).toBeVisible();
  await scenario.selectOption('empty');
  await expect(card.getByText('No records to display.')).toBeVisible();
  await scenario.selectOption('standard');

  await select('deployments');
  await scenario.selectOption('stale');
  await expect(card.getByRole('progressbar', { name: 'Progress' })).toHaveAttribute('value', '0');
  await expect(card.getByRole('cell', { name: 'Pending', exact: true })).toBeVisible();
  await scenario.selectOption('standard');
  await expect(card.getByRole('progressbar', { name: 'Progress' })).toHaveAttribute('value', '45');
  await select('updates');
  await expect(card.getByRole('cell', { name: '1.0.0', exact: true })).toBeVisible();
  await expect(card.getByRole('cell', { name: '1.1.0-beta.1', exact: true })).toBeVisible();
  await select('backups');
  for (const state of ['Scheduled', 'Completed', 'Failed']) await expect(card.getByRole('cell', { name: state, exact: true })).toBeVisible();
  await select('recovery');
  await grant();
  await open('Example checkpoint');
  await activate('Restore backup');
  await expect(detail.getByText('Pending', { exact: true })).toBeVisible();
  await activate('Roll back release');
  await expect(detail.getByText('Running', { exact: true })).toBeVisible();

  await select('service-status');
  await expect(card.getByRole('row').filter({ hasText: 'Reporting worker' })).toContainText('Degraded');
  await expect(card.getByRole('row').filter({ hasText: 'Queue worker' })).toContainText('Unknown');

  await select('maintenance');
  await page.getByRole('checkbox', { name: 'Allow example operations' }).uncheck();
  await card.getByRole('button', { name: 'Details', exact: true }).click();
  await expect(detail.getByRole('button', { name: 'Enable maintenance' })).toHaveCount(0);
  await grant();
  await detail.getByRole('button', { name: 'Enable maintenance' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(detail.getByText('No', { exact: true })).toBeVisible();
  await activate('Enable maintenance');
  await expect(detail.getByText('Yes', { exact: true })).toBeVisible();
});
