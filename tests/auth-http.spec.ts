import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { createServer } from 'vite';
import { createSameOriginAuthAdapter } from '../packages/auth-ui/http';
import { identityFixture } from './fixtures/identity-service/backend';

test('the auth HTTP adapter fails closed on untrusted URLs, invalid responses and aborted requests', async () => {
  for (const path of ['https://fixture.invalid/auth', '//fixture.invalid/auth', '/relative/../fixture-auth', '/fixture-auth?other=1']) {
    expect(() => createSameOriginAuthAdapter({ path, csrf: () => '' })).toThrow(/root-relative/);
  }
  const request = { flow: 'login' as const, email: 'owner@example.invalid', password: 'fixture-password' };
  const adapter = createSameOriginAuthAdapter({
    path: '/fixture-auth', csrf: () => 'csrf-fixture-token', fetcher: async (path, options) => {
      expect(path).toBe('/fixture-auth');
      expect(options?.credentials).toBe('same-origin');
      expect(options?.mode).toBe('same-origin');
      expect(options?.redirect).toBe('error');
      expect(options?.cache).toBe('no-store');
      return new Response(JSON.stringify({ state: 'accepted', hidden: 'never surfaced' }), {
        status: 403, headers: { 'Content-Type': 'application/json' },
      });
    },
  });
  expect(await adapter.submit(request, new AbortController().signal)).toEqual({ state: 'retry' });
  const aborted = new AbortController();
  aborted.abort();
  await expect(adapter.submit(request, aborted.signal)).rejects.toHaveProperty('name', 'AbortError');
});

test('auth forms exercise a TLS service with MFA, recovery, revocation, tenant authorization and safe cookies', async ({ browser }) => {
  test.setTimeout(70_000);
  const cache = await mkdtemp(join(tmpdir(), 'nx-identity-tls-'));
  let origin = '';
  let now = Date.UTC(2026, 0, 1, 10, 0);
  const service = identityFixture(() => now, () => origin);
  let server: Awaited<ReturnType<typeof createServer>> | undefined;
  try {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1',
      '-nodes', '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=IP:127.0.0.1',
      '-keyout', join(cache, 'test.key'), '-out', join(cache, 'test.crt')], { stdio: 'ignore' });
    server = await createServer({
      cacheDir: join(cache, 'vite'), logLevel: 'error',
      server: { host: '127.0.0.1', port: 0, watch: null, ws: false, https: {
        key: await readFile(join(cache, 'test.key')), cert: await readFile(join(cache, 'test.crt')),
      } },
      optimizeDeps: { entries: ['tests/fixtures/identity-service/index.html'] },
      plugins: [{ name: 'test-identity-service', configureServer(vite) { vite.middlewares.use(service.handle); } }],
    });
    await server.listen();
    origin = new URL(server.resolvedUrls!.local[0]!).origin;
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    try {
      const page = await context.newPage();
      await page.goto(origin + '/tests/fixtures/identity-service/index.html');
      const flow = page.getByRole('combobox', { name: 'Account workflow' });
      const status = page.getByRole('status');
      const signIn = async (password: string) => {
        await flow.selectOption('login');
        await page.getByLabel('Email address').fill('owner@example.invalid');
        await page.getByLabel('Password', { exact: true }).fill(password);
        await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      };
      const crossSite = await context.request.post(origin + '/fixture-auth', {
        data: { flow: 'login' }, headers: { Origin: 'https://fixture.invalid' },
      });
      expect(crossSite.status()).toBe(403);
      expect(await crossSite.json()).toEqual({ state: 'denied' });

      for (let attempt = 0; attempt < 3; attempt++) {
        await signIn('incorrect-fixture-value');
        await expect(status).toHaveText('The account service declined this request.');
      }
      await signIn('fixture-password');
      await expect(status).toContainText('Account locked');
      await expect(status.locator('time')).toHaveAttribute('datetime', new Date(now + 60_000).toISOString());
      now += 61_000;
      await signIn('fixture-password');
      await expect(status).toHaveText('Additional verification is required.');
      expect((await context.request.get(origin + '/fixture-tenant/north')).status()).toBe(403);
      await flow.selectOption('challenge-mfa');
      const submitTotp = async () => {
        await page.getByLabel('Authentication code').fill(service.currentCode());
        await page.getByRole('button', { name: 'Verify authentication code', exact: true }).click();
      };
      await submitTotp();
      await expect(status).toHaveText('Request accepted.');
      const cookie = (await context.cookies()).find(({ name }) => name === '__Host-nx-session');
      expect(cookie).toMatchObject({ secure: true, httpOnly: true, sameSite: 'Strict', path: '/' });
      expect(await page.evaluate(() => document.cookie)).not.toContain('__Host-nx-session');
      expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
      expect((await context.request.get(origin + '/fixture-tenant/north')).status()).toBe(200);
      expect((await context.request.get(origin + '/fixture-tenant/south')).status()).toBe(403);
      await flow.selectOption('logout');
      await page.getByRole('button', { name: 'Sign out', exact: true }).click();
      await expect(status).toHaveText('Request accepted.');
      expect((await context.request.get(origin + '/fixture-tenant/north', {
        headers: { Cookie: '__Host-nx-session=' + cookie!.value },
      })).status()).toBe(403);

      await signIn('fixture-password');
      await expect(status).toHaveText('Additional verification is required.');
      await flow.selectOption('challenge-mfa');
      await submitTotp();
      await expect(status).toHaveText('The account service declined this request.');
      await flow.selectOption('recovery');
      await page.getByLabel('Recovery code').fill(service.recovery);
      await page.getByRole('button', { name: 'Use a recovery code' }).click();
      await expect(status).toHaveText('Request accepted.');
      now += 91_000;
      expect((await context.request.get(origin + '/fixture-tenant/north')).status()).toBe(403);
      await signIn('fixture-password');
      await expect(status).toHaveText('Additional verification is required.');
      await flow.selectOption('recovery');
      await page.getByLabel('Recovery code').fill(service.recovery);
      await page.getByRole('button', { name: 'Use a recovery code' }).click();
      await expect(status).toHaveText('The account service declined this request.');
      await flow.selectOption('forgot');
      const requestReset = async (email: string) => {
        await page.getByLabel('Email address').fill(email);
        const delivered = () => service.audit.filter(({ event }) => event === 'recovery-requested').length;
        const prior = delivered();
        await page.getByRole('button', { name: 'Request password reset' }).click();
        await expect.poll(delivered).toBe(prior + 1);
        await expect(status).toHaveText('Request accepted.');
      };
      await requestReset('unknown@example.invalid');
      expect(service.latestReset).toBeUndefined();
      await requestReset('owner@example.invalid');
      const expiredLink = service.latestReset!;
      now += 61_000;
      expect((await context.request.get(origin + '/fixture-reset-link/' + expiredLink)).status()).toBe(410);
      await requestReset('owner@example.invalid');
      const validLink = service.latestReset!;
      expect((await context.request.get(origin + '/fixture-reset-link/' + validLink)).status()).toBe(200);
      await flow.selectOption('reset');
      await page.getByLabel('New password', { exact: true }).fill('too-short');
      await page.getByRole('button', { name: 'Reset password', exact: true }).click();
      await expect(status).toHaveText('The account service declined this request.');
      await page.getByLabel('New password', { exact: true }).fill('updated-fixture-password');
      await page.getByRole('button', { name: 'Reset password', exact: true }).click();
      await expect(status).toHaveText('Request accepted.');
      expect((await context.request.get(origin + '/fixture-reset-link/' + validLink)).status()).toBe(410);
      await signIn('fixture-password');
      await expect(status).toHaveText('The account service declined this request.');
      await signIn('updated-fixture-password');
      await expect(status).toHaveText('Additional verification is required.');
      const serialized = JSON.stringify(service.audit);
      for (const secretText of ['owner@example.invalid', 'fixture-password', service.recovery, cookie!.value, validLink, expiredLink]) {
        expect(serialized).not.toContain(secretText);
      }
      expect(service.audit.map(({ event }) => event)).toContain('resource-denied');
    } finally {
      await context.close();
    }
  } finally {
    await server?.close();
    await rm(cache, { recursive: true, force: true });
  }
});
