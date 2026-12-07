import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const nonce = () => randomBytes(24).toString('base64url');
const timeout = 90_000;
const account = 'owner@example.invalid';
const strictCookie = '; Path=/; Secure; HttpOnly; SameSite=Strict';

export function identityFixture(clock: () => number, socketOrigin: () => string) {
  let salt = randomBytes(24);
  let password = scryptSync('fixture-password', salt, 32);
  const totp = randomBytes(20);
  const recovery = nonce().slice(0, 16);
  const recoveryIds = new Set([hash(recovery)]);
  const sessions = new Map<string, { tenant: string; expires: number }>();
  const challenges = new Map<string, number>();
  const csrfGrants = new Map<string, number>();
  const consumedSteps = new Set<number>();
  const resets = new Map<string, number>();
  let latestReset: string | undefined;
  let failed = 0;
  let lockedUntil = 0;
  const audit: { event: string; at: number }[] = [];

  const auditEvent = (event: string) => audit.push({ event, at: clock() });

  function send(response: ServerResponse, status: number, body: Record<string, unknown>, cookies?: string[]) {
    response.writeHead(status, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...(cookies ? { 'Set-Cookie': cookies } : {}),
    });
    response.end(JSON.stringify(body));
  }

  function cookie(request: IncomingMessage, name: string): string | undefined {
    const candidate = request.headers.cookie?.split(';').map((value) => value.trim()).find((value) => value.startsWith(name + '='));
    const value = candidate?.slice(name.length + 1);
    return value && /^[a-z0-9_-]{32}$/i.test(value) ? value : undefined;
  }

  async function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
    let data = '';
    for await (const chunk of request) {
      data += String(chunk);
      if (Buffer.byteLength(data) > 4096) throw new Error('fixture limit');
    }
    const parsed: unknown = JSON.parse(data);
    if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw new Error('invalid fixture');
    return parsed as Record<string, unknown>;
  }

  function newSession(response: ServerResponse) {
    const token = nonce();
    sessions.set(hash(token), { tenant: 'north', expires: clock() + timeout });
    send(response, 200, { state: 'accepted' }, [
      '__Host-nx-session=' + token + strictCookie,
      '__Host-nx-challenge=' + strictCookie + '; Max-Age=0',
    ]);
  }

  function codeFor(step: number) {
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(step));
    const mac = createHmac('sha1', totp).update(counter).digest();
    const offset = mac.at(-1)! & 15;
    return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
  }

  async function authenticate(request: IncomingMessage, response: ServerResponse) {
    const csrf = cookie(request, '__Host-nx-csrf');
    if (request.method !== 'POST' || request.headers.origin !== socketOrigin() ||
      request.headers['content-type'] !== 'application/json' || !csrf ||
      request.headers['x-csrf-token'] !== csrf || (csrfGrants.get(hash(csrf)) ?? 0) < clock()) {
      auditEvent('csrf-denied');
      send(response, 403, { state: 'denied' });
      return;
    }
    const body = await readBody(request);
    if (body.flow === 'login') {
      if (lockedUntil > clock()) {
        send(response, 423, { state: 'locked', until: new Date(lockedUntil).toISOString() });
        return;
      }
      if (lockedUntil) { failed = 0; lockedUntil = 0; }
      const candidate = scryptSync(typeof body.password === 'string' ? body.password : '', salt, 32);
      if (body.email !== account || !timingSafeEqual(password, candidate)) {
        failed += 1;
        if (failed === 3) lockedUntil = clock() + 60_000;
        auditEvent('login-denied');
        send(response, 401, { state: 'denied' });
        return;
      }
      failed = 0;
      const challenge = nonce();
      challenges.set(hash(challenge), clock() + timeout);
      auditEvent('password-accepted');
      send(response, 200, { state: 'challenge' }, ['__Host-nx-challenge=' + challenge + strictCookie]);
      return;
    }
    if (body.flow === 'challenge-mfa' || body.flow === 'recovery') {
      const challenge = cookie(request, '__Host-nx-challenge');
      const expiry = challenge ? challenges.get(hash(challenge)) : undefined;
      if (!challenge || !expiry || expiry <= clock()) { send(response, 410, { state: 'expired' }); return; }
      const step = Math.floor(clock() / 30_000);
      const accepted = body.flow === 'challenge-mfa'
        ? body.code === codeFor(step) && !consumedSteps.has(step)
        : typeof body.recoveryCode === 'string' && recoveryIds.delete(hash(body.recoveryCode));
      if (!accepted) { auditEvent('mfa-denied'); send(response, 401, { state: 'denied' }); return; }
      if (body.flow === 'challenge-mfa') consumedSteps.add(step);
      challenges.delete(hash(challenge));
      auditEvent('mfa-accepted');
      newSession(response);
      return;
    }
    if (body.flow === 'forgot') {
      if (body.email === account) {
        latestReset = nonce();
        resets.clear();
        resets.set(hash(latestReset), clock() + 60_000);
      }
      auditEvent('recovery-requested');
      send(response, 200, { state: 'accepted' });
      return;
    }
    if (body.flow === 'reset') {
      const token = cookie(request, '__Host-nx-reset');
      if (!token || (resets.get(hash(token)) ?? 0) <= clock()) {
        send(response, 410, { state: 'expired' });
        return;
      }
      if (typeof body.newPassword !== 'string' || body.newPassword.length < 12 || body.newPassword.length > 128) {
        send(response, 400, { state: 'denied' });
        return;
      }
      resets.delete(hash(token));
      sessions.clear();
      challenges.clear();
      salt = randomBytes(24);
      password = scryptSync(body.newPassword, salt, 32);
      auditEvent('password-reset');
      send(response, 200, { state: 'accepted' }, ['__Host-nx-reset=' + strictCookie + '; Max-Age=0']);
      return;
    }
    if (body.flow === 'logout') {
      const token = cookie(request, '__Host-nx-session');
      if (token) sessions.delete(hash(token));
      auditEvent('session-ended');
      send(response, 200, { state: 'accepted' }, ['__Host-nx-session=' + strictCookie + '; Max-Age=0']);
      return;
    }
    send(response, 400, { state: 'denied' });
  }

  return {
    audit,
    currentCode: () => codeFor(Math.floor(clock() / 30_000)),
    recovery,
    get latestReset() { return latestReset; },
    handle(request: IncomingMessage, response: ServerResponse, next: () => void) {
      const pathname = new URL(request.url ?? '/', 'https://localhost').pathname;
      if (pathname === '/fixture-csrf') {
        const token = nonce();
        csrfGrants.set(hash(token), clock() + 300_000);
        send(response, 200, { token }, ['__Host-nx-csrf=' + token + strictCookie]);
      } else if (pathname.startsWith('/fixture-reset-link/')) {
        const token = pathname.slice('/fixture-reset-link/'.length);
        if ((resets.get(hash(token)) ?? 0) > clock() && request.method === 'GET') {
          send(response, 200, { state: 'accepted' }, ['__Host-nx-reset=' + token + strictCookie]);
        } else {
          send(response, 410, { state: 'expired' });
        }
      } else if (pathname === '/fixture-auth') {
        void authenticate(request, response).catch(() => { if (!response.headersSent) send(response, 400, { state: 'retry' }); });
      } else if (pathname.startsWith('/fixture-tenant/')) {
        const token = cookie(request, '__Host-nx-session');
        const session = token ? sessions.get(hash(token)) : undefined;
        if (!session || session.expires <= clock() || pathname !== '/fixture-tenant/' + session.tenant) {
          auditEvent('resource-denied');
          send(response, 403, { state: 'denied' });
        } else {
          send(response, 200, { state: 'accepted' });
        }
      } else {
        next();
      }
    },
  };
}
