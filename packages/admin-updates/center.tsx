import { useEffect, useRef, useState } from 'react';
import { Button, ConfirmAction, Progress } from '../ui/index';
import { NxCard, StatusBadge } from '../ui/primitives';

export const releaseChannels = ['stable', 'beta', 'development', 'enterprise'] as const;
export type ReleaseChannel = typeof releaseChannels[number];
export type UpdateLocale = 'en' | 'ar';
export type UpdateAction = 'install' | 'rollback';
export type UpdateStep = 'download' | 'verification' | 'backup' | 'installation' | 'health' | 'rollback';
type Status = 'pending' | 'running' | 'passed' | 'failed' | 'unavailable';
export type UpdateReport = {
  installed: string;
  available?: string;
  channel: ReleaseChannel;
  notes?: string;
  maintenance: boolean;
  rollbackAvailable?: boolean;
  stages: Readonly<Partial<Record<UpdateStep, { status: Status; progress?: number }>>>;
  history: readonly { id: string; version: string; action: UpdateAction; recordedAt: string }[];
};
export type UpdateSource = {
  mode: 'example' | 'service';
  check: (channel: ReleaseChannel, signal: AbortSignal) => Promise<UpdateReport>;
  permittedActions?: ReadonlySet<UpdateAction>;
  run?: (action: UpdateAction, release: { channel: ReleaseChannel; installed: string; available?: string },
    signal: AbortSignal, onReport: (report: UpdateReport) => void) => Promise<UpdateReport>;
};

const en = {
  title: 'Update center', current: 'Installed version', available: 'Available version', channel: 'Release channel',
  stable: 'Stable', beta: 'Beta', development: 'Development', enterprise: 'Enterprise', notes: 'Release notes',
  check: 'Check for updates', checking: 'Checking for updates', install: 'Install', rollback: 'Rollback',
  installPrompt: 'Confirm installation', rollbackPrompt: 'Confirm rollback', cancel: 'Cancel',
  approval: 'The release service must authorize and validate this request.', sample: 'Simulated data',
  maintenance: 'Maintenance status', enabled: 'Enabled', disabled: 'Inactive', stages: 'Update stages',
  download: 'Download', verification: 'Package verification', backup: 'Backup', installation: 'Installation',
  health: 'Health checks', pending: 'Pending', running: 'Running', passed: 'Passed', failed: 'Failed', unavailable: 'Unavailable',
  history: 'Update history', unknown: 'Unknown', error: 'The release service could not complete the request.',
};
const ar: Record<keyof typeof en, string> = {
  title: 'مركز التحديثات', current: 'الإصدار المثبّت', available: 'الإصدار المتاح', channel: 'قناة الإصدار',
  stable: 'مستقرة', beta: 'تجريبية', development: 'تطوير', enterprise: 'مؤسسية', notes: 'ملاحظات الإصدار',
  check: 'تحقق من التحديثات', checking: 'جارٍ التحقق من التحديثات', install: 'ثبّت', rollback: 'تراجع',
  installPrompt: 'أكّد التثبيت', rollbackPrompt: 'أكّد التراجع', cancel: 'إلغاء',
  approval: 'يجب أن تخوّل خدمة الإصدارات هذا الطلب وتتحقق منه.', sample: 'بيانات محاكية',
  maintenance: 'حالة الصيانة', enabled: 'مفعّلة', disabled: 'غير نشطة', stages: 'مراحل التحديث',
  download: 'التنزيل', verification: 'التحقق من الحزمة', backup: 'النسخة الاحتياطية', installation: 'التثبيت',
  health: 'فحوص السلامة', pending: 'قيد الانتظار', running: 'جارٍ التنفيذ', passed: 'ناجح', failed: 'فشل', unavailable: 'غير متاح',
  history: 'سجل التحديثات', unknown: 'غير معروف', error: 'تعذر على خدمة الإصدارات إكمال الطلب.',
};

const stepIds: UpdateStep[] = ['download', 'verification', 'backup', 'installation', 'health', 'rollback'];

export function UpdateCenter({ locale, initial, source }: { locale: UpdateLocale; initial: UpdateReport; source?: UpdateSource }) {
  const t = locale === 'ar' ? ar : en;
  const [report, setReport] = useState(initial);
  const [channel, setChannel] = useState(initial.channel);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(false);
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => current.current?.abort(), []);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

  async function check() {
    if (!source || current.current) return;
    const controller = new AbortController();
    current.current = controller;
    setBusy(true);
    setChecking(true);
    setError(false);
    try {
      const next = await source.check(channel, controller.signal);
      if (!controller.signal.aborted) { setReport(next); setChannel(next.channel); }
    } catch {
      if (!controller.signal.aborted) { setChannel(report.channel); setError(true); }
    } finally {
      if (!controller.signal.aborted) { current.current = null; setBusy(false); setChecking(false); }
    }
  }

  async function run(action: UpdateAction) {
    if (!source?.run || !source.permittedActions?.has(action) || current.current) throw new Error('Unavailable');
    const controller = new AbortController();
    current.current = controller;
    setBusy(true);
    setError(false);
    try {
      const intent = { channel: report.channel, installed: report.installed, available: report.available };
      const next = await source.run(action, intent, controller.signal, (progress) => {
        if (!controller.signal.aborted) setReport(progress);
      });
      if (!controller.signal.aborted) { setReport(next); setChannel(next.channel); }
    } catch (error) {
      if (!controller.signal.aborted) setError(true);
      throw error;
    } finally {
      if (!controller.signal.aborted) { current.current = null; setBusy(false); }
    }
  }

  return <div className="nx-update-center">
    <NxCard className="nx-template-card">
      <div className="nx-chart-header"><h2>{t.title}</h2>{source?.mode === 'example' && <StatusBadge>{t.sample}</StatusBadge>}</div>
      <dl className="developer-details">
        <div><dt>{t.current}</dt><dd><bdi>{report.installed}</bdi></dd></div>
        <div><dt>{t.available}</dt><dd><bdi>{report.available ?? t.unknown}</bdi></dd></div>
        <div><dt>{t.maintenance}</dt><dd>{report.maintenance ? t.enabled : t.disabled}</dd></div>
      </dl>
      <div className="nx-chart-controls">
        <label>{t.channel} <select value={channel} disabled={busy || !source}
          onChange={(event) => setChannel(event.target.value as ReleaseChannel)}>
          {releaseChannels.map((entry) => <option key={entry} value={entry}>{t[entry]}</option>)}
        </select></label>
        <Button onClick={() => void check()} loading={checking} loadingLabel={t.checking} disabled={busy || !source}>{t.check}</Button>
        {(['install', 'rollback'] as const).map((action) => <ConfirmAction key={action} trigger={t[action]}
          title={action === 'install' ? t.installPrompt : t.rollbackPrompt} description={t.approval}
          cancel={t.cancel} confirm={t[action]} disabled={busy || channel !== report.channel || !source?.run ||
            !source.permittedActions?.has(action) || (action === 'install' && !report.available) || (action === 'rollback' && !report.rollbackAvailable)}
          onConfirm={() => { void run(action).catch(() => setError(true)); }} />)}
      </div>
      {error && <p role="alert">{t.error}</p>}
      {report.notes && <section className="nx-update-notes"><h3>{t.notes}</h3><p>{report.notes}</p></section>}
    </NxCard>
    <NxCard className="nx-template-card">
      <h2>{t.stages}</h2>
      <ul className="nx-security-records">{stepIds.map((id) => {
        const stage = report.stages[id];
        const { status = 'unavailable', progress } = stage ?? {};
        const percentage = typeof progress === 'number' && Number.isFinite(progress) ? Math.max(0, Math.min(100, progress)) : undefined;
        return <li key={id}><strong>{t[id]}</strong>
          {percentage !== undefined && <Progress label={t[id]} value={percentage} />}
          <StatusBadge tone={status === 'passed' ? 'good' : status === 'failed' ? 'critical' : 'neutral'}>{t[status]}</StatusBadge>
        </li>;
      })}</ul>
    </NxCard>
    <NxCard className="nx-template-card">
      <h2>{t.history}</h2>
      {!report.history.length && <p>{t.unavailable}</p>}
      <ul className="nx-security-records">{report.history.map((entry) => {
        const recordedAt = new Date(entry.recordedAt);
        return <li key={entry.id}><span>{t[entry.action]} · <bdi>{entry.version}</bdi></span>
          {Number.isFinite(recordedAt.valueOf()) && <time dateTime={recordedAt.toISOString()}><bdi>{date.format(recordedAt)}</bdi></time>}
        </li>;
      })}</ul>
    </NxCard>
  </div>;
}
