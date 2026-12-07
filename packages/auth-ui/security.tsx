import { useState } from 'react';
import { ConfirmAction } from '@nexvary/ui';
import { NxCard, StatusBadge } from '@nexvary/ui';
import type { AuthLocale } from './flows';

export const roleNames = ['Owner', 'Super Admin', 'Admin', 'Security', 'Manager', 'Editor', 'Operator', 'Agent', 'Viewer'] as const;

export type RoleDefinition = { id: string; label: string; capabilities: readonly string[] };
export type SecurityRecord = {
  id: string; label: string; detail?: string; category: 'session' | 'trusted-device' | 'passkey' | 'notification' | 'audit';
  active?: boolean; canRevoke?: boolean;
};

const words = {
  en: { title: 'Account security', session: 'Session', 'trusted-device': 'Trusted device', passkey: 'Passkey',
    notification: 'Security notification', audit: 'Audit event', active: 'Active', revoke: 'Revoke',
    confirm: 'Confirm revocation', description: 'The account service must authorize this change.', cancel: 'Cancel',
    error: 'Could not revoke this entry.', roles: 'Configured roles', empty: 'No account security records.' },
  ar: { title: 'أمان الحساب', session: 'جلسة', 'trusted-device': 'جهاز موثوق', passkey: 'مفتاح مرور',
    notification: 'إشعار أمني', audit: 'حدث تدقيق', active: 'نشط', revoke: 'ألغِ الوصول',
    confirm: 'أكّد إلغاء الوصول', description: 'يجب أن تخوّل خدمة الحسابات هذا التغيير.', cancel: 'إلغاء',
    error: 'تعذر إلغاء الوصول لهذا السجل.', roles: 'الأدوار المكوّنة', empty: 'لا توجد سجلات لأمان الحساب.' },
};

export function AccountSecurity({ locale, records, roles, revoke }: {
  locale: AuthLocale; records: readonly SecurityRecord[]; roles: readonly RoleDefinition[];
  revoke?: (id: string) => Promise<void>;
}) {
  const t = words[locale];
  const [feedback, setFeedback] = useState('');
  return <NxCard className="nx-auth-card">
    <h2>{t.title}</h2>
    {!records.length && <p>{t.empty}</p>}
    <ul className="nx-security-records">{records.map((record) => <li key={record.id}>
      <div><strong><bdi>{record.label}</bdi></strong><small>{t[record.category]}{record.detail && <> · <bdi>{record.detail}</bdi></>}</small></div>
      {record.active && <StatusBadge tone="good">{t.active}</StatusBadge>}
      {revoke && record.canRevoke && <ConfirmAction trigger={t.revoke} title={t.confirm} description={t.description}
        confirm={t.revoke} cancel={t.cancel} onError={() => setFeedback(t.error)} onConfirm={async () => { await revoke(record.id); setFeedback(''); }} />}
    </li>)}</ul>
    <h2>{t.roles}</h2>
    <ul className="nx-security-records">{roles.map((role) => <li key={role.id}>
      <strong><bdi>{role.label}</bdi></strong><span><bdi>{role.capabilities.join(', ')}</bdi></span>
    </li>)}</ul>
    <p role="status">{feedback}</p>
  </NxCard>;
}

export function RecoveryCodes({ codes, heading, reveal, hide }: {
  codes: readonly string[]; heading: string; reveal: string; hide: string;
}) {
  const [visible, setVisible] = useState(false);
  return <NxCard className="nx-auth-card">
    <h2>{heading}</h2>
    <button className="icon-button" type="button" aria-expanded={visible}
      onClick={() => setVisible(!visible)}>{visible ? hide : reveal}</button>
    {visible && <ul className="nx-security-records">{codes.map((code) => <li key={code}><bdi>{code}</bdi></li>)}</ul>}
  </NxCard>;
}
