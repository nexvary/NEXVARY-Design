import { installation } from './installation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AdminTemplate, TemplateServiceError, type TemplateService } from '../../../packages/admin/templates/template';
import { localizeTemplate, templateCatalog, templateDomains, type TemplateId } from '../../../packages/admin/templates/catalog';
import '../../../packages/ui/components.css';
import '../../../packages/admin/templates/styles.css';
import type { Locale } from './catalog';
import { AdministrativeWorkflow } from '../../../packages/admin/workflows/view';
import { createWorkflowSample, sampleScope } from './workflow-sample';
import { createDomainExamples } from './domain-template-samples';
import { domains as operationalTemplates } from '../../../packages/admin/templates/domain';

const locales = {
  en: { template: 'Template', scenario: 'Example scenario', standard: 'Example data', empty: 'Empty response',
    error: 'Service error', denied: 'Access denied', offline: 'Offline', invalid: 'Invalid input',
    partial: 'Partial results', stale: 'Previously fetched', slow: 'Delayed response', allow: 'Allow sample acknowledgment', operations: 'Allow example operations', source: 'Local example fixtures' },
  ar: { template: 'القالب', scenario: 'السيناريو التجريبي', standard: 'بيانات تجريبية', empty: 'استجابة فارغة',
    error: 'خطأ في الخدمة', denied: 'الوصول مرفوض', offline: 'غير متصل', invalid: 'مدخلات غير صالحة',
    partial: 'نتائج جزئية', stale: 'سجلات سابقة', slow: 'استجابة مؤجلة', allow: 'اسمح بتأكيد الاطلاع التجريبي', operations: 'اسمح بالعمليات التجريبية', source: 'بيانات تجريبية محلية' },
};
const contextValues = {
  dashboard: ['Last 7 days', 'آخر ٧ أيام'], users: ['Owner role', 'دور المالك'],
  'user-details': ['Example profile · Enabled', 'ملف تجريبي · مفعّل'],
  roles: ['Example document review', 'مراجعة مستند تجريبي'],
  organizations: ['Example member', 'عضو تجريبي'], workspaces: ['Example North', 'مؤسسة الشمال التجريبية'],
  teams: ['4 sample members', '٤ أعضاء تجريبيين'], members: ['Pending preview', 'معاينة قيد الانتظار'],
  activity: ['10:42 UTC', '١٠:٤٢ UTC'], 'security-logs': ['Simulated identity signal', 'إشارة هوية محاكية'],
  audit: ['Example owner', 'مالك تجريبي'], sessions: ['09:18 UTC', '٠٩:١٨ UTC'],
  notifications: ['Unread preview', 'معاينة غير مقروءة'], integrations: ['Disconnected preview', 'معاينة غير متصلة'],
  'api-keys': ['Read-only scope', 'نطاق للقراءة فقط'], webhooks: ['Awaiting sample delivery', 'بانتظار تسليم تجريبي'],
  billing: ['USD 29.00 · Example', '٢٩٫٠٠ دولارًا أمريكيًا · تجريبي'],
  subscriptions: ['One month · Example', 'شهر واحد · تجريبي'], licenses: ['4 of 10 seats · Example', '٤ من ١٠ مقاعد · تجريبي'],
  'system-settings': ['Default appearance', 'المظهر الافتراضي'], 'security-settings': ['Policy review pending', 'مراجعة السياسة قيد الانتظار'],
  languages: ['RTL and LTR available', 'الاتجاهان متاحان'], files: ['Text document', 'مستند نصي'],
  reports: ['Example reporting week', 'أسبوع تقارير تجريبي'], analytics: ['Simulated snapshot', 'لقطة محاكية'],
  support: ['Example first response queue', 'قائمة استجابة أولى تجريبية'], content: ['Draft translation', 'مسودة ترجمة'],
  deployments: ['Sample staging', 'بيئة اختبار تجريبية'], updates: ['Example stable channel', 'قناة مستقرة تجريبية'],
  backups: ['Example daily cadence', 'جدولة يومية تجريبية'], recovery: ['Example 0.9.0', 'إصدار 0.9.0 تجريبي'],
  'system-health': ['Simulated monitor', 'مراقب محاكى'], 'service-status': ['Sample degraded state', 'حالة متدهورة تجريبية'],
  maintenance: ['Example Sunday 01:00 UTC', 'الأحد ٠١:٠٠ UTC · تجريبي'],
} as const satisfies Record<TemplateId, readonly [string, string]>;

const scenarios = ['standard', 'empty', 'error', 'denied', 'offline', 'invalid', 'partial', 'stale', 'slow'] as const;

function waitForExample(signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', cancel);
      resolve();
    }, 4000);
    function cancel() {
      window.clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener('abort', cancel, { once: true });
  });
}

const ids = Object.keys(templateCatalog) as TemplateId[];
const domains = Object.keys(templateDomains) as Array<keyof typeof templateDomains>;

function readTemplate(): TemplateId {
  const id = location.hash.split('/')[1];
  return ids.find((candidate) => candidate === id) ?? 'dashboard';
}

export function TemplatePreview({ locale }: { locale: Locale }) {
  const t = locales[locale];
  const [id, setId] = useState(readTemplate);
  useEffect(() => {
    const restore = () => { if (location.hash.startsWith('#templates')) setId(readTemplate()); };
    window.addEventListener('hashchange', restore);
    return () => window.removeEventListener('hashchange', restore);
  }, []);
  const [scenario, setScenario] = useState<typeof scenarios[number]>('standard');
  const [allow, setAllow] = useState(false);
  const [allowOperations, setAllowOperations] = useState(false);
  const [sample, setSample] = useState<{ organization: 'north' | 'south'; workspace: string }>({ organization: 'north', workspace: '' });
  const [examples] = useState(createDomainExamples);
  const [workflows] = useState(createWorkflowSample);
  const workflow = id === 'system-settings' ? 'settings' : id === 'roles' || id === 'content' ? id : undefined;
  const reviewed = useRef(new Set<string>());
  const service = useMemo<TemplateService>(() => ({
    mode: 'example',
    scopeKey: `${sample.organization}:${sample.workspace}`,
    perform: async (request, signal) => examples.perform(request, allowOperations, sample, setSample, signal),
    permittedActions: allow ? new Set(ids) : undefined,
    fetch: async (template, signal) => {
      signal.throwIfAborted();
      if (scenario === 'denied') throw new TemplateServiceError('access-denied');
      if (scenario === 'offline' || scenario === 'invalid') throw new TemplateServiceError(scenario);
      if (scenario === 'error') throw new TemplateServiceError('unavailable');
      if (scenario === 'slow') await waitForExample(signal);
      const records = examples.records(template, locale, sample, scenario === 'stale');
      return {
        availability: scenario === 'partial' || scenario === 'stale' ? scenario : 'complete',
        updatedAt: scenario === 'stale' ? '2026-01-01T10:42:00.000Z' : undefined,
        sourceLabel: t.source, records: scenario === 'empty' ? [] :
          records ? (scenario === 'partial' || scenario === 'stale' ? records.slice(0, 1) : records)
            .map((record) => ({ ...record, actions: allowOperations ? record.actions : undefined })) : [{
        id: `${template}-primary`,
        label: localizeTemplate(templateCatalog[template].record, locale),
        context: localizeTemplate(contextValues[template], locale),
        status: reviewed.current.has(`${template}-primary`) ? 'ready' : 'review',
      }] };
    },
    acknowledge: async ({ template, record }, signal) => {
      signal.throwIfAborted();
      if (!allow || record !== `${template}-primary`) throw new Error('Example denied');
      reviewed.current.add(record);
    },
  }), [allow, allowOperations, examples, locale, sample, scenario, t.source]);

  return <div className="nx-template-preview">
    <div className="nx-chart-controls">
      <label>{t.template} <select value={id} onChange={(event) => { location.hash = `templates/${event.target.value}`; }}>
        {domains.map((domain) => <optgroup key={domain} label={localizeTemplate(templateDomains[domain], locale)}>
          {ids.filter((id) => templateCatalog[id].domain === domain).map((id) =>
            <option key={id} value={id}>{localizeTemplate(templateCatalog[id].title, locale)}</option>)}
        </optgroup>)}
      </select></label>
      {!installation?.templates && <><label>{t.scenario} <select value={scenario} onChange={(event) => setScenario(event.target.value as typeof scenario)}>
        {scenarios.map((value) => <option key={value} value={value}>{t[value]}</option>)}
      </select></label>
      <label><input type="checkbox" checked={allow} onChange={(event) => setAllow(event.target.checked)} /> {t.allow}</label>
      {operationalTemplates[id]?.actions && <label><input type="checkbox" checked={allowOperations}
        onChange={(event) => setAllowOperations(event.target.checked)} /> {t.operations}</label>}</>}
    </div>
    <AdminTemplate template={id} locale={locale} service={installation?.templates ?? service} />
    {!installation?.templates && workflow && scenario === 'standard' && <AdministrativeWorkflow
      workflow={workflow} scope={sampleScope} locale={locale} client={workflows} />}

  </div>;
}
