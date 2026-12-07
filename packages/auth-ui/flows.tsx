import { Icon, type IconName } from '@nexvary/icons';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, ErrorState, Input, OTPInput, PasswordInput } from '@nexvary/ui';
import { NxCard, StatusBadge } from '@nexvary/ui';

export const authFlows = [
  'login', 'logout', 'forgot', 'reset', 'change', 'verify-email', 'enroll-mfa', 'challenge-mfa',
  'passkeys', 'recovery', 'access-denied', 'locked',
] as const;

export type AuthFlow = typeof authFlows[number];
const flowIcons = {
  login: 'key', logout: 'external-link', forgot: 'mail', reset: 'restore', change: 'lock', 'verify-email': 'certificate',
  'enroll-mfa': 'mfa', 'challenge-mfa': 'mfa', passkeys: 'fingerprint', recovery: 'restore', 'access-denied': 'shield', locked: 'lock',
} as const satisfies Record<AuthFlow, IconName>;

export type AuthLocale = 'en' | 'ar';
export type AuthResult =
  | { state: 'accepted' | 'denied' | 'retry' | 'challenge' | 'expired' | 'invalid' | 'pending-verification' | 'verified' | 'canceled' }
  | { state: 'locked'; until?: string };

export type AuthRequest = {
  flow: AuthFlow; email?: string; password?: string; newPassword?: string; code?: string; recoveryCode?: string;
};
export type AuthAdapter = {
  kind: 'demonstration' | 'service';
  submit: (request: AuthRequest, signal: AbortSignal) => Promise<AuthResult>;
};

export type PasskeyCeremony = {
  kind: AuthAdapter['kind'];
  authenticate: (signal: AbortSignal) => Promise<AuthResult>;
};

const messages = {
  en: {
    login: 'Sign in', logout: 'Sign out', forgot: 'Request password reset', reset: 'Reset password', change: 'Change password',
    'verify-email': 'Verify email', 'enroll-mfa': 'Enable multifactor authentication',
    'challenge-mfa': 'Verify authentication code', passkeys: 'Use a passkey', recovery: 'Use a recovery code',
    'access-denied': 'Access denied', locked: 'Account locked', email: 'Email address', password: 'Password',
    newPassword: 'New password', show: 'Show password', hide: 'Hide password', code: 'Authentication code', recoveryCode: 'Recovery code',
    missing: 'This action requires a connected account service.', pending: 'Processing request', accepted: 'Request accepted.',
    denied: 'The account service declined this request.', retry: 'The request could not be completed. Try again.',
    challenge: 'Additional verification is required.', expired: 'This request has expired.',
    until: 'Try again after', preview: 'Simulated data', cancel: 'Cancel passkey request', canceled: 'Passkey request canceled.',
    invalid: 'Check the values and try again.', 'pending-verification': 'Email verification is pending.', verified: 'Email verified.',
    passwordRule: 'Choose a different password with at least', characters: 'characters',
  },
  ar: {
    login: 'تسجيل الدخول', logout: 'تسجيل الخروج', forgot: 'اطلب إعادة تعيين كلمة المرور', reset: 'أعد تعيين كلمة المرور',
    change: 'غيّر كلمة المرور', 'verify-email': 'تحقق من البريد الإلكتروني', 'enroll-mfa': 'فعّل المصادقة متعددة العوامل',
    'challenge-mfa': 'تحقق من رمز المصادقة', passkeys: 'استخدم مفتاح مرور', recovery: 'استخدم رمز استرداد',
    'access-denied': 'الوصول مرفوض', locked: 'الحساب مقفل', email: 'عنوان البريد الإلكتروني', password: 'كلمة المرور',
    newPassword: 'كلمة المرور الجديدة', show: 'اعرض كلمة المرور', hide: 'أخفِ كلمة المرور', code: 'رمز المصادقة', recoveryCode: 'رمز الاسترداد',
    missing: 'يتطلب هذا الإجراء خدمة حسابات متصلة.', pending: 'جارٍ معالجة الطلب', accepted: 'تم قبول الطلب.',
    denied: 'رفضت خدمة الحسابات الطلب.', retry: 'تعذر إكمال الطلب. أعد المحاولة.',
    challenge: 'يلزم تحقق إضافي.', expired: 'انتهت صلاحية هذا الطلب.',
    until: 'أعد المحاولة بعد', preview: 'بيانات محاكية', cancel: 'ألغِ طلب مفتاح المرور', canceled: 'أُلغي طلب مفتاح المرور.',
    invalid: 'تحقق من القيم وحاول مرة أخرى.', 'pending-verification': 'التحقق من البريد الإلكتروني قيد الانتظار.', verified: 'تم التحقق من البريد الإلكتروني.',
    passwordRule: 'اختر كلمة مرور مختلفة بطول لا يقل عن', characters: 'أحرف',
  },
} as const;

export const authFlowLabel = (locale: AuthLocale, flow: AuthFlow) => messages[locale][flow];

const demo = {
  email: 'owner@example.invalid', password: 'example-only', newPassword: 'example-new-only', code: '010101', recoveryCode: 'DEMO-ONLY',
};

const fieldsByFlow: Record<AuthFlow, readonly (keyof typeof demo)[]> = {
  login: ['email', 'password'], logout: [], forgot: ['email'], reset: ['newPassword'], change: ['password', 'newPassword'],
  'verify-email': [], 'enroll-mfa': ['code'], 'challenge-mfa': ['code'], passkeys: [], recovery: ['recoveryCode'], 'access-denied': [], locked: [],
};

type FlowProps = {
  flow: AuthFlow; locale: AuthLocale; preview?: boolean; adapter?: AuthAdapter;
  enrollmentInformation?: ReactNode; passkeyHint?: ReactNode; passkeyCeremony?: PasskeyCeremony;
  passwordMinimum?: number; onResult?: (result: AuthResult) => void;
};

export function AuthFlowCard(props: FlowProps) {
  return <ActiveAuthFlow key={props.flow} {...props} />;
}

function ActiveAuthFlow({ flow, locale, preview = false, adapter, enrollmentInformation, passkeyHint, passkeyCeremony,
  passwordMinimum = 8, onResult }: FlowProps) {
  const t = messages[locale];
  const kind = preview ? 'demonstration' : 'service';
  const passkey = flow === 'passkeys' && passkeyCeremony?.kind === kind ? passkeyCeremony : undefined;
  const connected = Boolean(passkey || adapter?.kind === kind);
  const minimum = Number.isInteger(passwordMinimum) && passwordMinimum >= 1 && passwordMinimum <= 128 ? passwordMinimum : 8;
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<AuthResult>();
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!connected || active.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const fields = Object.fromEntries(fieldsByFlow[flow].map((key) => [key, String(values.get(key) ?? '')]));
    if (flow === 'change' && !preview && ((values.get('newPassword')?.toString().length ?? 0) < minimum ||
      values.get('password') === values.get('newPassword'))) {
      setResult({ state: 'invalid' });
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setResult(undefined);
    try {
      const response = passkey ? await passkey.authenticate(controller.signal) :
        await adapter!.submit({ flow, ...fields }, controller.signal);
      if (!controller.signal.aborted) {
        setResult(response);
        onResult?.(response);
      }
    } catch {
      if (!controller.signal.aborted) setResult({ state: 'retry' });
    } finally {
      if (!controller.signal.aborted) {
        setPending(false);
        active.current = null;
        if (!preview) form.reset();
      }
    }
  }

  if (flow === 'access-denied' || flow === 'locked') return <ErrorState message={t[flow]} />;

  const timestamp = result?.state === 'locked' && result.until ? new Date(result.until) : undefined;
  return <NxCard className="nx-auth-card">
    <h2><Icon name={flowIcons[flow]} size={20} /> {t[flow]}</h2>
    {preview && <StatusBadge>{t.preview}</StatusBadge>}
    {!connected && <p className="description">{t.missing}</p>}
    {flow === 'enroll-mfa' && enrollmentInformation}
    {flow === 'passkeys' && passkeyHint}
    {flow === 'change' && !preview && <p>{t.passwordRule} {minimum} {t.characters}.</p>}
    <form onSubmit={(event) => void submit(event)}>
      {fieldsByFlow[flow].map((key) => {
        const common = { label: t[key], name: key, required: true, disabled: pending || !connected,
          readOnly: preview, defaultValue: preview ? demo[key] : undefined };
        switch (key) {
          case 'password':
          case 'newPassword':
            return <PasswordInput key={key} {...common} autoComplete={key === 'password' ? 'current-password' : 'new-password'}
              showLabel={t.show} hideLabel={t.hide} />;
          case 'code': return <OTPInput key={key} {...common} />;
          case 'email': return <Input key={key} {...common} type="email" dir="ltr" autoComplete="email" />;
          default: return <Input key={key} {...common} dir="ltr" autoComplete="off" />;
        }
      })}
      <Button type="submit" variant="primary" loading={pending} loadingLabel={t.pending} disabled={!connected}>{t[flow]}</Button>
      {flow === 'passkeys' && pending && <Button type="button" onClick={() => {
        active.current?.abort();
        active.current = null;
        setPending(false);
        const result: AuthResult = { state: 'canceled' };
        setResult(result);
        onResult?.(result);
      }}>{t.cancel}</Button>}
    </form>
    <p role="status">{result ? t[result.state] : ''}{timestamp && Number.isFinite(timestamp.valueOf()) && <>
      {' '}{t.until} <time dateTime={timestamp.toISOString()}>{new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(timestamp)}</time>
    </>}</p>
  </NxCard>;
}
