import type { AuthAdapter, AuthRequest, AuthResult } from './flows';

const ordinaryStates = ['accepted', 'denied', 'retry', 'challenge', 'expired', 'invalid', 'pending-verification', 'verified'] as const;

function decodeResult(body: unknown): AuthResult {
  if (!body || typeof body !== 'object' || !('state' in body)) return { state: 'retry' };
  if (body.state === 'locked') {
    const until = 'until' in body && typeof body.until === 'string' ? new Date(body.until) : undefined;
    return { state: 'locked', until: until && Number.isFinite(until.valueOf()) ? until.toISOString() : undefined };
  }
  const state = ordinaryStates.find((value) => value === body.state);
  return { state: state ?? 'retry' };
}

export function createSameOriginAuthAdapter({ path, csrf, fetcher = fetch }: {
  path: string;
  csrf: () => string;
  fetcher?: typeof fetch;
}): AuthAdapter {
  if (!/^\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i.test(path)) {
    throw new Error('An application-owned root-relative authentication endpoint is required.');
  }
  return {
    kind: 'service',
    async submit(request: AuthRequest, signal: AbortSignal): Promise<AuthResult> {
      signal.throwIfAborted();
      const token = csrf();
      if (!/^[a-z0-9_-]{16,256}$/i.test(token)) return { state: 'retry' };
      try {
        const response = await fetcher(path, {
          method: 'POST',
          credentials: 'same-origin',
          mode: 'same-origin',
          redirect: 'error',
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-CSRF-Token': token,
          },
          body: JSON.stringify(request),
          signal,
        });
        signal.throwIfAborted();
        if (![200, 400, 401, 403, 410, 423, 429].includes(response.status) ||
          !response.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return { state: 'retry' };
        const result = decodeResult(await response.json());
        if (!response.ok && ['accepted', 'challenge', 'pending-verification', 'verified'].includes(result.state)) return { state: 'retry' };
        return result;
      } catch {
        signal.throwIfAborted();
        return { state: 'retry' };
      }
    },
  };
}
