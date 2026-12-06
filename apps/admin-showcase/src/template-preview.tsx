import { useMemo, useState } from 'react';
import { AdminTemplate, type TemplateService } from '../../../packages/admin-templates/template';
import { localizeTemplate, templateCatalog, templateDomains, type TemplateId } from '../../../packages/admin-templates/catalog';
import '../../../packages/ui/components.css';
import type { Locale } from './catalog';

const locales = {
  en: { template: 'Template', scenario: 'Example scenario', standard: 'Example data', empty: 'Empty response',
    error: 'Service error', allow: 'Allow sample acknowledgment', source: 'Local example fixtures' },
  ar: { template: 'القالب', scenario: 'السيناريو التجريبي', standard: 'بيانات تجريبية', empty: 'استجابة فارغة',
    error: 'خطأ في الخدمة', allow: 'اسمح بتأكيد الاطلاع التجريبي', source: 'بيانات تجريبية محلية' },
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

const ids = Object.keys(templateCatalog) as TemplateId[];
const domains = Object.keys(templateDomains) as Array<keyof typeof templateDomains>;

export function TemplatePreview({ locale }: { locale: Locale }) {
  const t = locales[locale];
  const [id, setId] = useState<TemplateId>('dashboard');
  const [scenario, setScenario] = useState<'standard' | 'empty' | 'error'>('standard');
  const [allow, setAllow] = useState(false);
  const [reviewed, setReviewed] = useState<ReadonlySet<string>>(() => new Set());
  const service = useMemo<TemplateService>(() => ({
    mode: 'example',
    permittedActions: allow ? new Set(ids) : undefined,
    fetch: async (template, signal) => {
      if (signal.aborted || scenario === 'error') throw new Error('Example unavailable');
      return { sourceLabel: t.source, records: scenario === 'empty' ? [] : [{
        id: `${template}-primary`,
        label: localizeTemplate(templateCatalog[template].record, locale),
        context: localizeTemplate(contextValues[template], locale),
        status: reviewed.has(`${template}-primary`) ? 'ready' : 'review',
      }] };
    },
    acknowledge: async ({ template, record }) => {
      if (!allow || record !== `${template}-primary`) throw new Error('Example denied');
      setReviewed((previous) => new Set([...previous, record]));
    },
  }), [allow, locale, reviewed, scenario, t.source]);

  return <div className="nx-template-preview">
    <div className="nx-chart-controls">
      <label>{t.template} <select value={id} onChange={(event) => setId(event.target.value as TemplateId)}>
        {domains.map((domain) => <optgroup key={domain} label={localizeTemplate(templateDomains[domain], locale)}>
          {ids.filter((id) => templateCatalog[id].domain === domain).map((id) =>
            <option key={id} value={id}>{localizeTemplate(templateCatalog[id].title, locale)}</option>)}
        </optgroup>)}
      </select></label>
      <label>{t.scenario} <select value={scenario} onChange={(event) => setScenario(event.target.value as typeof scenario)}>
        <option value="standard">{t.standard}</option><option value="empty">{t.empty}</option><option value="error">{t.error}</option>
      </select></label>
      <label><input type="checkbox" checked={allow} onChange={(event) => setAllow(event.target.checked)} /> {t.allow}</label>
    </div>
    <AdminTemplate template={id} locale={locale} service={service} />
  </div>;
}
