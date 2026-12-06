import { useEffect, useRef, useState } from 'react';
import { Activity, Copy, ShieldCheck } from 'lucide-react';
import catalog from './catalog.json';
import { NxCard, StatusBadge } from '../ui/primitives';

type Locale = 'en' | 'ar';
type ConnectedMode = 'local' | 'agent';
type Mode = 'demo' | 'manual' | ConnectedMode;
type ResultStatus = 'completed' | 'review' | 'denied' | 'unavailable' | 'timed-out';
type Severity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational' | 'Unknown';
type Report = {
  scope: ConnectedMode | 'demo';
  durationMs: number;
  checks: readonly {
    id: string;
    status: ResultStatus;
    severity: Severity;
    confidence: 'bounded' | 'unknown';
  }[];
};

export type DiagnosticsAdapter = {
  mode: ConnectedMode;
  authorizedPresetIds: readonly string[];
  run: (id: string, signal: AbortSignal) => Promise<Report>;
};

const words = {
  en: {
    demo: 'Demo Mode', manual: 'Manual Diagnostics', local: 'Local Inspection', agent: 'Agent-Based Inspection',
    disconnected: 'No authorized inspection service is connected for this mode.',
    synthetic: 'Simulated data', connected: 'Authorized adapter connected', copy: 'Copy command', copied: 'Copied',
    copyError: 'Clipboard unavailable. Select and copy the command.', preset: 'Diagnostic preset',
    run: 'Run diagnostics', cancel: 'Cancel diagnostics', canceled: 'Diagnostics canceled.',
    executionError: 'Diagnostics could not be completed.', results: 'Results', scope: 'Scope',
    duration: 'Duration', success: 'Completed', review: 'Needs review', inaccessible: 'Unavailable or denied',
    confidence: 'Confidence', bounded: 'Bounded evidence', unknown: 'Unknown',
    status: { completed: 'Completed', review: 'Needs review', denied: 'Denied', unavailable: 'Unavailable', 'timed-out': 'Timed out' },
    severity: { Critical: 'Critical', High: 'High', Medium: 'Medium', Low: 'Low', Informational: 'Informational', Unknown: 'Unknown' },
    reviewLimit: 'A completed check describes the evidence it could read. It does not establish that a host is free of compromise.',
    permissions: 'Permissions', user: 'Local user', owner: 'Current account owner', risk: 'Risk', low: 'Low',
    readOnly: 'Read only', unsupported: 'This preset is unavailable in this mode.',
  },
  ar: {
    demo: 'الوضع التجريبي', manual: 'الفحص اليدوي', local: 'الفحص المحلي', agent: 'الفحص عبر وكيل',
    disconnected: 'لا توجد خدمة فحص مخوّلة متصلة بهذا الوضع.',
    synthetic: 'بيانات محاكية', connected: 'محول مخوّل متصل', copy: 'انسخ الأمر', copied: 'تم النسخ',
    copyError: 'الحافظة غير متاحة. يمكنك تحديد نص الأمر ونسخه.', preset: 'نوع الفحص',
    run: 'شغّل الفحص', cancel: 'ألغِ الفحص', canceled: 'تم إلغاء الفحص.',
    executionError: 'تعذر إكمال الفحص.', results: 'النتائج', scope: 'النطاق',
    duration: 'المدة', success: 'مكتملة', review: 'تتطلب مراجعة', inaccessible: 'متعذرة أو مرفوضة',
    confidence: 'مستوى الثقة', bounded: 'أدلة محدودة', unknown: 'غير معروف',
    status: { completed: 'مكتمل', review: 'يتطلب مراجعة', denied: 'مرفوض', unavailable: 'غير متاح', 'timed-out': 'انتهت المهلة' },
    severity: { Critical: 'حرج', High: 'عالٍ', Medium: 'متوسط', Low: 'منخفض', Informational: 'معلوماتي', Unknown: 'غير معروف' },
    reviewLimit: 'يصف الفحص المكتمل الأدلة التي أمكن قراءتها. اكتماله لا يثبت خلو الجهاز من الاختراق.',
    permissions: 'الصلاحيات', user: 'مستخدم محلي', owner: 'مالك الحساب الحالي', risk: 'المخاطر', low: 'منخفض',
    readOnly: 'للقراءة فقط', unsupported: 'نوع الفحص غير متاح في هذا الوضع.',
  },
};

const modes: Mode[] = ['demo', 'manual', 'local', 'agent'];

const illustration: Report = {
  scope: 'demo',
  durationMs: 180,
  checks: [
    { id: 'accounts', status: 'completed', severity: 'Informational', confidence: 'bounded' },
    { id: 'ssh', status: 'review', severity: 'Medium', confidence: 'bounded' },
    { id: 'network', status: 'unavailable', severity: 'Unknown', confidence: 'unknown' },
  ],
};

export function SecurityDiagnostics({ locale, adapters = [] }: {
  locale: Locale;
  adapters?: readonly DiagnosticsAdapter[];
}) {
  const [mode, setMode] = useState<Mode>('demo');
  const [preset, setPreset] = useState('quick');
  const [report, setReport] = useState<Report>();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const request = useRef<AbortController | null>(null);
  const t = words[locale];
  const number = new Intl.NumberFormat(locale, { style: 'unit', unit: 'millisecond' });
  const adapter = adapters.find((entry) => entry.mode === mode);
  const permitted = mode === 'demo' ? preset === 'quick' : Boolean(adapter?.authorizedPresetIds.includes(preset));

  useEffect(() => () => request.current?.abort(), []);

  function clear() {
    request.current?.abort();
    request.current = null;
    setPending(false);
    setReport(undefined);
    setFeedback('');
  }

  async function run() {
    if (!permitted || request.current) return;
    setFeedback('');
    setReport(undefined);
    if (mode === 'demo') {
      setReport(illustration);
      return;
    }
    if (!adapter) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    try {
      const received = await adapter.run(preset, controller.signal);
      if (request.current === controller && !controller.signal.aborted) {
        if (received.scope === mode) setReport(received);
        else setFeedback(t.executionError);
      }
    } catch {
      if (request.current === controller && !controller.signal.aborted) setFeedback(t.executionError);
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending(false);
      }
    }
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback(t.copied);
    } catch {
      setFeedback(t.copyError);
    }
  }

  return <div className="diagnostic-stack">
    <NxCard className="diagnostic-card">
      <div className="diagnostic-modes">
        {modes.map((entry) => <button type="button" className="icon-button" key={entry}
          aria-pressed={mode === entry} onClick={() => { clear(); setMode(entry); }}>{t[entry]}</button>)}
      </div>
      {mode !== 'manual' && <>
        <p className="description">{mode === 'demo' ? t.synthetic : adapter ? t.connected : t.disconnected}</p>
        <label className="diagnostic-select">{t.preset}
          <select value={preset} disabled={pending} onChange={(event) => { clear(); setPreset(event.target.value); }}>
            {catalog.presets.map((item) => <option key={item.id} value={item.id}>{item[locale]}</option>)}
          </select>
        </label>
        {!permitted && <p className="description">{t.unsupported}</p>}
        <div className="diagnostic-modes">
          <button type="button" className="primary-button" disabled={!permitted || pending} onClick={() => void run()}>
            <Activity size={18} aria-hidden="true" />{t.run}
          </button>
          {pending && <button type="button" className="icon-button" onClick={() => { clear(); setFeedback(t.canceled); }}>{t.cancel}</button>}
        </div>
      </>}
      <p role="status">{feedback}</p>
    </NxCard>
    {mode === 'manual' && <div className="diagnostic-manual">
      {catalog.commands.map((command) => <NxCard className="diagnostic-card" key={command.id}>
        <h2>{command[locale]}</h2>
        <p className="description">{command.purpose[locale]}</p>
        <p><bdi>{command.systems}</bdi> · {t.permissions} · {command.permission === 'owner' ? t.owner : t.user}</p>
        <p>{t.risk} · {t.low} · {t.readOnly}</p>
        <pre dir="ltr"><code>{command.command}</code></pre>
        <button type="button" className="icon-button" onClick={() => void copy(command.command)}><Copy size={16} aria-hidden="true" />{t.copy}</button>
        <p>{command.result[locale]}</p>
        <p className="description">{command.limits[locale]}</p>
      </NxCard>)}
    </div>}
    {report && <NxCard className="diagnostic-card">
      <div className="diagnostic-summary"><ShieldCheck aria-hidden="true" size={18} /><h2>{t.results}</h2>
        <StatusBadge>{report.scope === 'demo' ? t.synthetic : t[report.scope]}</StatusBadge>
      </div>
      <p>{t.scope} · {t[report.scope]} · {t.duration} · {number.format(report.durationMs)}</p>
      <p>{t.success} {report.checks.filter((check) => check.status === 'completed').length} · {t.review} {report.checks.filter((check) => check.status === 'review').length} · {t.inaccessible} {report.checks.filter((check) => !['completed', 'review'].includes(check.status)).length}</p>
      <ul className="diagnostic-results">{report.checks.map((check, index) => <li key={`${check.id}-${index}`}>
        <strong>{catalog.presets.find((item) => item.id === check.id)?.[locale] ?? t.unknown}</strong>
        <span>{t.status[check.status] ?? t.unknown} · {t.severity[check.severity] ?? t.unknown} · {t.confidence} {t[check.confidence] ?? t.unknown}</span>
      </li>)}</ul>
      <p className="description">{t.reviewLimit}</p>
    </NxCard>}
  </div>;
}
