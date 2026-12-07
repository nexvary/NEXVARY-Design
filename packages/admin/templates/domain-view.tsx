import { useState } from 'react';
import { dateFormat, numberFormat } from '@nexvary/i18n';
import { Button, ConfirmAction, FileUpload, Input, Progress } from '@nexvary/ui';
import { localizeTemplate, type TemplateId, type TemplateLocale } from './catalog';
import { actions, domains, fields, safeFacts, states, validFact, type TemplateAction, type TemplateActionRequest,
  type TemplateFacts, type TemplateField } from './domain';

const words = {
  en: { unknown: 'Unknown', yes: 'Yes', no: 'No', cancel: 'Cancel', confirm: 'Confirm this action?',
    notice: 'The configured service decides whether to accept this request.', email: 'Invite by email',
    file: 'Select a text file', invalidFile: 'Select a text file up to 1 MiB.', saved: 'Request accepted.',
    denied: 'The service denied this action.', invalid: 'The service rejected these values.',
    unavailable: 'The service could not complete this action.', preview: 'Proposed policy', filter: 'Filter by', all: 'All values' },
  ar: { unknown: 'غير معروف', yes: 'نعم', no: 'لا', cancel: 'إلغاء', confirm: 'هل تؤكد هذا الإجراء؟',
    notice: 'تحدد الخدمة المهيأة ما إذا كان الطلب مقبولًا.', email: 'أرسل دعوة بالبريد الإلكتروني',
    file: 'اختر ملفًا نصيًا', invalidFile: 'اختر ملفًا نصيًا بحجم لا يتجاوز ١ ميبي بايت.', saved: 'قُبل الطلب.',
    denied: 'رفضت الخدمة هذا الإجراء.', invalid: 'رفضت الخدمة هذه القيم.',
    unavailable: 'تعذر إكمال هذا الإجراء.', preview: 'السياسة المقترحة', filter: 'صفِّ حسب', all: 'جميع القيم' },
};

export class TemplateActionError extends Error {
  constructor(readonly reason: 'denied' | 'invalid' | 'unavailable') {
    super(reason);
    this.name = 'TemplateActionError';
  }
}

export type TemplateActionResult = { preview?: TemplateFacts };
export const templateFieldLabel = (field: TemplateField, locale: TemplateLocale) => fields[field][locale === 'ar' ? 1 : 0];

export function templateValue(field: TemplateField, value: unknown, locale: TemplateLocale) {
  if (!validFact(field, value)) return words[locale].unknown;
  const kind = fields[field][2];
  if (kind === 'state') return localizeTemplate(states[value as keyof typeof states], locale);
  if (kind === 'time') return dateFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(String(value)));
  if (kind === 'boolean') return value ? words[locale].yes : words[locale].no;
  if (kind === 'percent' || kind === 'progress') return numberFormat(locale, { style: 'percent' }).format(Number(value) / 100);
  if (kind === 'count') return numberFormat(locale).format(Number(value));
  return String(value);
}

export function DomainValue({ field, value, locale }: { field: TemplateField; value: unknown; locale: TemplateLocale }) {
  const text = templateValue(field, value, locale);
  if (fields[field][2] === 'time' && typeof value === 'string' && validFact(field, value)) return <time dateTime={value}><bdi>{text}</bdi></time>;
  if (fields[field][2] === 'progress' && typeof value === 'number' && validFact(field, value)) return <>
    <Progress label={templateFieldLabel(field, locale)} value={value} /><bdi>{text}</bdi>
  </>;
  return <bdi>{text}</bdi>;
}

export function DomainFacts({ template, facts, locale }: { template: TemplateId; facts: TemplateFacts; locale: TemplateLocale }) {
  return <dl className="nx-template-facts">{domains[template]?.fields.map((field) => <div key={field}>
    <dt>{templateFieldLabel(field, locale)}</dt><dd><DomainValue field={field} value={facts[field]} locale={locale} /></dd>
  </div>)}</dl>;
}

export function DomainFilter({ field, options, locale, value, onChange }: {
  field: TemplateField; options: readonly string[]; locale: TemplateLocale; value: string; onChange: (value: string) => void;
}) {
  return <label>{words[locale].filter} {templateFieldLabel(field, locale)}
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{words[locale].all}</option>
      {options.map((option) => <option key={option} value={option}>{templateValue(field, option, locale)}</option>)}
    </select>
  </label>;
}

type Runner = (request: TemplateActionRequest) => Promise<TemplateActionResult | void>;

export function DomainActions({ template, recordId, available, facts, locale, run, onComplete }: {
  template: TemplateId; recordId: string; available: readonly TemplateAction[]; facts: TemplateFacts;
  locale: TemplateLocale; run: Runner; onComplete: () => void;
}) {
  const text = words[locale];
  const [email, setEmail] = useState('');
  const [file, setFile] = useState<File>();
  const [sessionMinutes, setSessionMinutes] = useState(String(facts.sessionMinutes ?? ''));
  const [mfa, setMfa] = useState(facts.mfa ?? false);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<'saved' | TemplateActionError['reason']>();
  const [preview, setPreview] = useState<TemplateFacts>();

  async function execute(action: TemplateAction) {
    if (pending || (action === 'upload-file' && !file)) return;
    setPending(true);
    setResult(undefined);
    setPreview(undefined);
    const record = { template, recordId };
    try {
      let receipt: TemplateActionResult | void = undefined;
      if (action === 'invite-member') receipt = await run({ ...record, action, input: { email: email.trim() } });
      else if (action === 'upload-file' && file) receipt = await run({ ...record, action, input: { file } });
      else if (action === 'preview-policy') receipt = await run({ ...record, action, input: { sessionMinutes: Number(sessionMinutes), mfa } });
      else if (action !== 'upload-file') receipt = await run({ ...record, action, input: undefined });
      if (action === 'preview-policy') setPreview(safeFacts(template, receipt?.preview));
      else onComplete();
      setResult('saved');
    } catch (error: unknown) {
      setResult(error instanceof TemplateActionError ? error.reason : 'unavailable');
    } finally {
      setPending(false);
    }
  }

  return <div className="nx-template-actions">
    {available.includes('invite-member') && <Input label={text.email} type="email" value={email}
      onChange={(event) => setEmail(event.target.value)} />}
    {available.includes('upload-file') && <FileUpload label={text.file} acceptedTypes={['text/plain']}
      maximumBytes={1024 * 1024} invalidFile={text.invalidFile} onFiles={([next]) => setFile(next)} />}
    {available.includes('preview-policy') && <>
      <Input type="number" min={5} max={1440} label={templateFieldLabel('sessionMinutes', locale)}
        value={sessionMinutes} onChange={(event) => setSessionMinutes(event.target.value)} />
      <label><input type="checkbox" checked={mfa} onChange={(event) => setMfa(event.target.checked)} />
        {templateFieldLabel('mfa', locale)}</label>
    </>}
    <div className="nx-action-row">{available.map((action) => {
      const label = actions[action][locale === 'ar' ? 1 : 0];
      const disabled = pending || (action === 'invite-member' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) ||
        (action === 'upload-file' && !file) || (action === 'preview-policy' &&
          (!Number.isInteger(Number(sessionMinutes)) || Number(sessionMinutes) < 5 || Number(sessionMinutes) > 1440));
      if (action === 'open-folder') return <Button key={action} disabled={disabled} onClick={() => { void execute(action).catch(() => {}); }}>{label}</Button>;
      return <ConfirmAction key={action} disabled={disabled} trigger={label} title={text.confirm} description={text.notice}
        cancel={text.cancel} confirm={label} onConfirm={() => execute(action)} />;
    })}</div>
    {result && <p role={result === 'saved' ? 'status' : 'alert'}>{text[result]}</p>}
    {preview && <section aria-label={text.preview}><h4>{text.preview}</h4><DomainFacts template={template} locale={locale} facts={preview} /></section>}
  </div>;
}
