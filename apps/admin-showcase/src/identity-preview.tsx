import { useState } from 'react';
import '../../../packages/ui/components.css';
import { AccountSecurity, AuthFlowCard, RecoveryCodes, authFlowLabel, authFlows,
  type AuthAdapter, type AuthFlow, type SecurityRecord,
} from '../../../packages/auth-ui/index';
import type { Locale } from './catalog';

const labels = {
  en: {
    flow: 'Identity workflow', linked: 'Use sample account adapter', reject: 'Simulate a rejected request',
    session: 'Example session', device: 'Example browser', passkey: 'Example passkey',
    notice: 'Example access notification', audit: 'Example account activity',
    owner: 'Owner', editor: 'Editor', reviewer: 'Workspace reviewer',
    recovery: 'Demonstration recovery codes', reveal: 'Reveal sample codes', hide: 'Hide sample codes',
    enrollment: 'An authorized account adapter supplies enrollment information.',
    ceremony: 'The host application connects the passkey action to an authorized ceremony.',
  },
  ar: {
    flow: 'مسار الهوية', linked: 'استخدم محوّل الحساب التجريبي', reject: 'حاكِ رفض الطلب',
    session: 'جلسة تجريبية', device: 'متصفح تجريبي', passkey: 'مفتاح مرور تجريبي',
    notice: 'إشعار وصول تجريبي', audit: 'نشاط حساب تجريبي',
    owner: 'مالك', editor: 'محرر', reviewer: 'مراجع مساحة العمل',
    recovery: 'رموز استرداد تجريبية', reveal: 'اكشف الرموز التجريبية', hide: 'أخفِ الرموز التجريبية',
    enrollment: 'يقدّم محوّل الحساب المخوّل معلومات التسجيل.',
    ceremony: 'يربط التطبيق المضيف إجراء مفتاح المرور بعملية تحقق مخوّلة.',
  },
} as const;

export function IdentityPreview({ locale }: { locale: Locale }) {
  const t = labels[locale];
  const [flow, setFlow] = useState<AuthFlow>('login');
  const [linked, setLinked] = useState(true);
  const [reject, setReject] = useState(false);
  const [revoked, setRevoked] = useState<ReadonlySet<string>>(() => new Set());
  const adapter: AuthAdapter = {
    kind: 'demonstration',
    async submit({ flow }, signal) {
      if (signal.aborted || reject) return { state: 'denied' };
      if (flow === 'login') return { state: 'challenge' };
      return { state: 'accepted' };
    },
  };
  const records: SecurityRecord[] = [
    { id: 'demo-session', label: t.session, category: 'session', active: true, canRevoke: true },
    { id: 'demo-device', label: t.device, category: 'trusted-device', active: true, canRevoke: true },
    { id: 'demo-passkey', label: t.passkey, category: 'passkey', active: true },
    { id: 'demo-notice', label: t.notice, category: 'notification' },
    { id: 'demo-audit', label: t.audit, category: 'audit' },
  ];
  return <div className="nx-auth-preview">
    <div className="nx-chart-controls">
      <label>{t.flow} <select value={flow} onChange={(event) => setFlow(event.target.value as AuthFlow)}>
        {authFlows.map((action) => <option value={action} key={action}>{authFlowLabel(locale, action)}</option>)}
      </select></label>
      <label><input type="checkbox" checked={linked} onChange={(event) => setLinked(event.target.checked)} /> {t.linked}</label>
      <label><input type="checkbox" checked={reject} onChange={(event) => setReject(event.target.checked)} /> {t.reject}</label>
    </div>
    <AuthFlowCard flow={flow} locale={locale} preview adapter={linked ? adapter : undefined}
      enrollmentInformation={<p className="description">{t.enrollment}</p>}
      passkeyHint={<p className="description">{t.ceremony}</p>} />
    <AccountSecurity locale={locale} records={records.filter(({ id }) => !revoked.has(id))}
      roles={[
        { id: 'owner-example', label: t.owner, capabilities: ['example:admin'] },
        { id: 'editor-example', label: t.editor, capabilities: ['example:edit'] },
        { id: 'custom-example', label: t.reviewer, capabilities: ['example:review'] },
      ]}
      revoke={linked ? async (id) => {
        if (reject) throw new Error('Sample rejection');
        setRevoked((previous) => new Set([...previous, id]));
      } : undefined} />
    <RecoveryCodes heading={t.recovery} reveal={t.reveal} hide={t.hide} codes={['DEMO-0142', 'DEMO-0143']} />
  </div>;
}
