import { useEffect, useState } from 'react';
import { Button, ConfirmAction, EmptyState, ErrorState, LoadingState, SearchBox } from '../ui';
import { NxCard, StatusBadge } from '../ui/primitives';
import { localizeTemplate, templateCatalog, type TemplateId, type TemplateLocale } from './catalog';

export type TemplateRecord = {
  id: string; label: string; context: string; status: 'ready' | 'review' | 'unavailable';
};

export type TemplateResult = {
  records: readonly TemplateRecord[];
  sourceLabel?: string;
  updatedAt?: string;
};

export type TemplateService = ({ mode: 'example'; scopeKey?: string } | { mode: 'service'; scopeKey: string }) & {
  fetch: (template: TemplateId, signal: AbortSignal) => Promise<TemplateResult>;
  permittedActions?: ReadonlySet<TemplateId>;
  acknowledge?: (request: { template: TemplateId; record: string }) => Promise<void>;
};

const words = {
  en: {
    ready: 'Ready', review: 'Needs review', unavailable: 'Unavailable', sample: 'Simulated data', source: 'Source',
    details: 'Details', hide: 'Close details', name: 'Record', state: 'Status', find: 'Filter records', empty: 'No records to display.',
    loading: 'Loading template records', error: 'Unable to load these records.', retry: 'Retry', action: 'Acknowledge record',
    confirm: 'Confirm acknowledgment', cancel: 'Cancel', ack: 'The configured service handles this action.',
  },
  ar: {
    ready: 'جاهز', review: 'للمراجعة', unavailable: 'غير متاح', sample: 'بيانات محاكية', source: 'المصدر',
    details: 'التفاصيل', hide: 'أغلق التفاصيل', name: 'السجل', state: 'الحالة', find: 'صفِّ السجلات', empty: 'لا توجد سجلات للعرض.',
    loading: 'جارٍ تحميل سجلات القالب', error: 'تعذر تحميل السجلات.', retry: 'أعد المحاولة', action: 'أكّد الاطلاع على السجل',
    confirm: 'تأكيد الاطلاع', cancel: 'إلغاء', ack: 'تتولى الخدمة المكوّنة تنفيذ هذا الإجراء.',
  },
};

export function AdminTemplate(props: { template: TemplateId; locale: TemplateLocale; service: TemplateService }) {
  return <LoadedTemplate key={`${props.template}:${props.service.scopeKey ?? 'example'}`} {...props} />;
}

function LoadedTemplate({ template, locale, service }: { template: TemplateId; locale: TemplateLocale; service: TemplateService }) {
  const text = words[locale];
  const definition = templateCatalog[template];
  const [state, setState] = useState<{ state: 'loading' | 'error' } | { state: 'ready'; result: TemplateResult }>({ state: 'loading' });
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<TemplateRecord>();
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setState({ state: 'loading' });
    Promise.resolve().then(() => service.fetch(template, controller.signal)).then((result) => {
      if (!controller.signal.aborted) setState({ state: 'ready', result });
    }).catch(() => {
      if (!controller.signal.aborted) setState({ state: 'error' });
    });
    return () => controller.abort();
  }, [service, template, reload]);

  const title = localizeTemplate(definition.title, locale);
  const context = localizeTemplate(definition.context, locale);
  const candidates = state.state === 'ready' ? state.result.records : [];
  const normalize = (value: string) => value.normalize('NFKD').toLowerCase().replace(/[\p{M}\u0640]/gu, '');
  const records = candidates.filter((record) => normalize(`${record.label} ${record.context}`).includes(normalize(search.trim())));
  const allowAction = service.permittedActions?.has(template) && service.acknowledge;
  const timestamp = state.state === 'ready' && state.result.updatedAt ? new Date(state.result.updatedAt) : undefined;

  return <NxCard className="nx-template-card">
    <div className="nx-chart-header"><h2>{title}</h2>{service.mode === 'example' && <StatusBadge>{text.sample}</StatusBadge>}</div>
    {state.state === 'ready' && state.result.sourceLabel && <p className="description">{text.source} <bdi>{state.result.sourceLabel}</bdi>
      {timestamp && Number.isFinite(timestamp.valueOf()) && <> · <time dateTime={timestamp.toISOString()}>
        {new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp)}
      </time></>}
    </p>}
    {state.state === 'loading' && <LoadingState label={text.loading} />}
    {state.state === 'error' && <ErrorState message={text.error} action={<Button onClick={() => setReload((previous) => previous + 1)}>{text.retry}</Button>} />}
    {state.state === 'ready' && <>
      {definition.display === 'collection' && <SearchBox label={text.find} value={search} onChange={(event) => setSearch(event.target.value)} />}
      {!records.length ? <EmptyState title={text.empty} /> : definition.display === 'collection' ?
        <div className="table-wrap"><table>
          <thead><tr><th scope="col">{text.name}</th><th scope="col">{context}</th><th scope="col">{text.state}</th><th scope="col">{text.details}</th></tr></thead>
          <tbody>{records.map((item) => <tr key={item.id}>
            <th scope="row"><bdi>{item.label}</bdi></th><td><bdi>{item.context}</bdi></td><td>{text[item.status]}</td>
            <td><Button onClick={() => { setSelected(item); setFeedback(''); }}>{text.details}</Button></td>
          </tr>)}</tbody>
        </table></div>
        : <div className="nx-template-records">{records.map((item) => <NxCard key={item.id} className="nx-template-item">
          <h3><bdi>{item.label}</bdi></h3><p>{context} · <bdi>{item.context}</bdi></p>
          <StatusBadge tone={item.status === 'ready' ? 'good' : 'attention'}>{text[item.status]}</StatusBadge>
          <Button onClick={() => { setSelected(item); setFeedback(''); }}>{text.details}</Button>
        </NxCard>)}</div>}
    </>}
    {selected && <section className="nx-table-details" aria-label={text.details}>
      <h3><bdi>{selected.label}</bdi></h3>
      <p>{context} · <bdi>{selected.context}</bdi></p>
      <div className="nx-action-row">
        {allowAction && <ConfirmAction trigger={text.action} title={text.confirm} description={text.ack}
          confirm={text.action} cancel={text.cancel} onError={() => setFeedback(text.error)}
          onConfirm={async () => {
            await allowAction({ template, record: selected.id });
            setSelected(undefined);
            setReload((previous) => previous + 1);
          }} />}
        <Button onClick={() => setSelected(undefined)}>{text.hide}</Button>
      </div>
      <p role="status">{feedback}</p>
    </section>}
  </NxCard>;
}
