import { useRef, useState } from 'react';
import { AccountSecurity, AuthFlowCard, type AuthAdapter, type AuthFlow, type AuthResult,
  type PasskeyCeremony, type SecurityRecord } from '../../../packages/auth-ui/index';

const routes = ['change', 'verify-email', 'enroll-mfa', 'challenge-mfa', 'passkeys'] as const;
const records: SecurityRecord[] = [
  { id: 'desk', label: 'Fixture laptop', category: 'trusted-device', trust: 'trusted' },
  { id: 'mobile', label: 'Fixture phone', category: 'trusted-device', trust: 'untrusted' },
  { id: 'notification', label: 'New sign-in', category: 'notification', read: false,
    event: { type: 'New sign-in', source: 'Fixture account service', occurredAt: '2026-01-02T10:00:00.000Z' } },
  { id: 'early', label: 'First authorized audit event', category: 'audit',
    event: { type: 'Session opened', source: 'Identity service', occurredAt: '2026-01-01T10:00:00.000Z' } },
  { id: 'late', label: 'Latest authorized audit event', category: 'audit',
    event: { type: 'Session closed', source: 'Identity service', occurredAt: '2026-01-03T10:00:00.000Z' } },
];

export function AuthEvidence({ locale }: { locale: 'en' | 'ar' }) {
  const [flow, setFlow] = useState<AuthFlow>('change');
  const [calls, setCalls] = useState(0);
  const [pendingEmail, setPendingEmail] = useState(true);
  const [notification, setNotification] = useState(false);
  const [aborted, setAborted] = useState(false);
  const [readCount, setReadCount] = useState(0);
  const [passwordDone, setPasswordDone] = useState(false);
  const unlock = useRef<() => void>(null);

  const adapter: AuthAdapter = {
    kind: 'service',
    async submit(request, signal) {
      signal.throwIfAborted();
      setCalls((previous) => previous + 1);
      switch (request.flow) {
        case 'change':
          if (request.password !== 'approved-fixture') return { state: 'invalid' };
          await new Promise<void>((resolve) => { unlock.current = resolve; });
          signal.throwIfAborted();
          setPasswordDone(true);
          return { state: 'accepted' };
        case 'verify-email': {
          const state = pendingEmail ? 'pending-verification' : 'verified';
          setPendingEmail(false);
          return { state };
        }
        case 'enroll-mfa':
        case 'challenge-mfa': return { state: request.code === '246810' ? 'accepted' : 'denied' };
        default: throw new Error('Unexpected fixture submission');
      }
    },
  };

  const ceremony: PasskeyCeremony = {
    kind: 'service',
    authenticate(signal) {
      return new Promise<AuthResult>((resolve) => {
        signal.addEventListener('abort', () => setAborted(true), { once: true });
        unlock.current = () => resolve({ state: 'accepted' });
      });
    },
  };
  return <>
    <label>Fixture flow <select value={flow} onChange={(event) => setFlow(event.target.value as AuthFlow)}>
      {routes.map((route) => <option key={route}>{route}</option>)}
    </select></label>
    <button type="button" onClick={() => unlock.current?.()}>Resolve account operation</button>
    <p data-testid="auth-calls">{calls}</p>
    <p data-testid="read-count">{readCount}</p>
    {aborted && <p>Passkey adapter observed cancellation</p>}
    {passwordDone && <p>Account fixture recorded a password change</p>}
    <AuthFlowCard flow={flow} locale={locale} adapter={adapter} passkeyCeremony={ceremony}
      enrollmentInformation={<p>Fixture enrollment instructions</p>} />
    <AccountSecurity locale={locale} roles={[]} records={records.map((record) => record.id === 'notification'
      ? { ...record, read: notification } : record)}
      enrollment={[
        { id: 'registered', label: 'Passkey', state: 'registered' }, { id: 'unverified', label: 'Email', state: 'unverified' },
        { id: 'unavailable', label: 'TOTP', state: 'unavailable' },
      ]}
      markNotificationRead={async (id, signal) => {
        signal.throwIfAborted();
        if (id !== 'notification') throw new Error('Unexpected fixture scope');
        setReadCount((count) => count + 1);
        setNotification(true);
      }} />
  </>;
}
