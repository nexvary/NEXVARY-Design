import { Icon } from '@nexvary/icons';
import { useEffect, useRef, useState } from 'react';
import { dateFormat, normalizeSearch } from '@nexvary/i18n';
import { Alert, Button, ConfirmAction, EmptyState, ErrorState, LoadingState, NxCard, SearchBox, StatusBadge } from '@nexvary/ui';
import { DomainActions, DomainFacts, DomainFilter, DomainValue, templateFieldLabel, templateValue, type TemplateActionResult } from './domain-view';
import { domains, safeFacts, type TemplateAction, type TemplateActionRequest, type TemplateFacts } from './domain';
import { localizeTemplate, templateCatalog, type TemplateId, type TemplateLocale } from './catalog';

export type TemplateRecord = {
  id: string; label: string; context: string; status: 'ready' | 'review' | 'unavailable';
  facts?: TemplateFacts;
  actions?: readonly TemplateAction[];
};

export type TemplateResult = {
  records: readonly TemplateRecord[];
  availability?: 'complete' | 'partial' | 'stale';
  sourceLabel?: string;
  updatedAt?: string;
};

export type TemplateProblem = 'access-denied' | 'offline' | 'invalid' | 'unavailable';

export class TemplateServiceError extends Error {
  readonly reason: TemplateProblem;

  constructor(reason: TemplateProblem) {
    super(reason);
    this.name = 'TemplateServiceError';
    this.reason = reason;
  }
}

export type TemplateService = ({ mode: 'example'; scopeKey?: string } | { mode: 'service'; scopeKey: string }) & {
  fetch: (template: TemplateId, signal: AbortSignal) => Promise<TemplateResult>;
  permittedActions?: ReadonlySet<TemplateId>;
  perform?: (request: TemplateActionRequest, signal: AbortSignal) => Promise<TemplateActionResult | void>;
  acknowledge?: (request: { template: TemplateId; record: string }, signal: AbortSignal) => Promise<void>;
};

const words = {
  en: {
    ready: 'Ready', review: 'Needs review', unavailable: 'Unavailable', sample: 'Simulated data', source: 'Source',
    details: 'Details', hide: 'Close details', name: 'Record', state: 'Status', find: 'Filter records', empty: 'No records to display.',
    loading: 'Loading template records', error: 'Unable to load these records.', retry: 'Retry', action: 'Acknowledge record',
    confirm: 'Confirm acknowledgment', cancel: 'Cancel', ack: 'The configured service handles this action.',
    cancelLoad: 'Cancel loading', canceled: 'Loading canceled.', 'access-denied': 'Access to these records was denied.',
    offline: 'The record service is offline.', invalid: 'The service rejected the request.', partial: 'Some records could not be loaded.',
    stale: 'Showing previously fetched records.', clear: 'Clear filter', acknowledgingError: 'Unable to acknowledge this record.',
    acknowledged: 'Record acknowledged.', applied: 'Request accepted.',
  },
  ar: {
    ready: 'جاهز', review: 'للمراجعة', unavailable: 'غير متاح', sample: 'بيانات محاكية', source: 'المصدر',
    details: 'التفاصيل', hide: 'أغلق التفاصيل', name: 'السجل', state: 'الحالة', find: 'صفِّ السجلات', empty: 'لا توجد سجلات للعرض.',
    loading: 'جارٍ تحميل سجلات القالب', error: 'تعذر تحميل السجلات.', retry: 'أعد المحاولة', action: 'أكّد الاطلاع على السجل',
    confirm: 'تأكيد الاطلاع', cancel: 'إلغاء', ack: 'تتولى الخدمة المكوّنة تنفيذ هذا الإجراء.',
    cancelLoad: 'ألغِ التحميل', canceled: 'أُلغي التحميل.', 'access-denied': 'رُفض الوصول إلى هذه السجلات.',
    offline: 'خدمة السجلات غير متصلة.', invalid: 'رفضت الخدمة الطلب.', partial: 'تعذر تحميل بعض السجلات.',
    stale: 'تُعرض سجلات جُلبت سابقًا.', clear: 'امسح التصفية', acknowledgingError: 'تعذر تأكيد الاطلاع على السجل.',
    acknowledged: 'تم تأكيد الاطلاع على السجل.', applied: 'قُبل الطلب.',
  },
};

export function AdminTemplate(props: { template: TemplateId; locale: TemplateLocale; service: TemplateService }) {
  return <LoadedTemplate key={`${props.template}:${props.service.scopeKey ?? 'example'}`} {...props} />;
}

function LoadedTemplate({ template, locale, service }: { template: TemplateId; locale: TemplateLocale; service: TemplateService }) {
  const text = words[locale];
  const definition = templateCatalog[template];
  const [state, setState] = useState<
    { state: 'loading' | 'canceled' } | { state: 'error'; reason: TemplateProblem } | { state: 'ready'; result: TemplateResult }
  >({ state: 'loading' });
  const pendingFetch = useRef<AbortController>(null);
  const pendingAction = useRef<AbortController>(null);
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState<TemplateRecord>();
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    pendingFetch.current = controller;
    setState({ state: 'loading' });
    Promise.resolve().then(() => {
      controller.signal.throwIfAborted();
      return service.fetch(template, controller.signal);
    }).then((result) => {
      if (controller.signal.aborted) return;
      const records = result.records.map(({ id, label, context, status, facts, actions }) =>
        ({ id, label, context, status, facts: safeFacts(template, facts), actions }));
      setSelected((previous) => previous && records.find((record) => record.id === previous.id));
      const { availability, sourceLabel, updatedAt } = result;
      setState({ state: 'ready', result: { availability, sourceLabel, updatedAt, records } });
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      setSelected(undefined);
      setFeedback('');
      setState({ state: 'error', reason: error instanceof TemplateServiceError ? error.reason : 'unavailable' });
    });
    return () => {
      controller.abort();
      pendingAction.current?.abort();
    };
  }, [service, template, reload]);

  const title = localizeTemplate(definition.title, locale);
  const context = localizeTemplate(definition.context, locale);
  const candidates = state.state === 'ready' ? state.result.records : [];
  const domain = domains[template];
  const showFacts = candidates.some((candidate) => candidate.facts);
  const visible = showFacts ? domain?.fields ?? [] : [];
  const filterField = showFacts ? domain?.filter : undefined;
  const filterOptions = filterField ? [...new Set(candidates.flatMap((candidate) => {
    const value = candidate.facts?.[filterField];
    return typeof value === 'string' ? [value] : [];
  }))] : [];
  const query = normalizeSearch(search, locale);
  const records = candidates.filter((record) =>
    (!filterField || !filterOptions.includes(filter) || record.facts?.[filterField] === filter) &&
    normalizeSearch([record.label, record.context, ...visible.map((field) => templateValue(field, record.facts?.[field], locale))]
      .join(' '), locale).includes(query));
  if (domain?.sort) {
    const occurred = (record: TemplateRecord) => Date.parse(record.facts?.occurredAt ?? '') || -Infinity;
    records.sort((a, b) => occurred(b) - occurred(a));
  }
  const availability = state.state === 'ready' ? state.result.availability : undefined;
  const allowAction = state.state === 'ready' && availability !== 'stale' && selected?.status !== 'unavailable' &&
    service.permittedActions?.has(template) && service.acknowledge;
  const retry = () => setReload((previous) => previous + 1);
  const domainActions = availability !== 'stale' && selected?.status !== 'unavailable' && service.perform ?
    (domain?.actions ?? []).filter((action) => selected?.actions?.includes(action) &&
      (action !== 'revoke-session' || selected.facts?.session !== 'current')) : [];
  async function perform(request: TemplateActionRequest) {
    const controller = new AbortController();
    pendingAction.current = controller;
    const receipt = await service.perform?.(request, controller.signal);
    controller.signal.throwIfAborted();
    return receipt;
  }
  const timestamp = state.state === 'ready' && state.result.updatedAt ? new Date(state.result.updatedAt) : undefined;

  return <NxCard className="nx-template-card">
    <div className="nx-chart-header"><h2><Icon name={definition.icon} size={20} /> {title}</h2>{service.mode === 'example' && <StatusBadge>{text.sample}</StatusBadge>}</div>
    {state.state === 'ready' && state.result.sourceLabel && <p className="description">{text.source} <bdi>{state.result.sourceLabel}</bdi>
      {timestamp && Number.isFinite(timestamp.valueOf()) && <> · <time dateTime={timestamp.toISOString()}>
        {dateFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp)}
      </time></>}
    </p>}
    {state.state === 'loading' && <>
      <LoadingState label={text.loading} />
      <Button onClick={() => {
        pendingFetch.current?.abort();
        setSelected(undefined);
        setState({ state: 'canceled' });
      }}>{text.cancelLoad}</Button>
    </>}
    {state.state === 'canceled' && <Alert title={text.canceled}><Button onClick={retry}>{text.retry}</Button></Alert>}
    {state.state === 'error' && <ErrorState message={state.reason === 'unavailable' ? text.error : text[state.reason]}
      action={state.reason === 'access-denied' ? undefined : <Button onClick={retry}>{text.retry}</Button>} />}
    {state.state === 'ready' && <>
      {(availability === 'stale' || availability === 'partial') && <Alert title={text[availability]} />}
      {definition.display === 'collection' && <SearchBox label={text.find} clearLabel={text.clear}
        value={search} onClear={() => setSearch('')} onChange={(event) => setSearch(event.target.value)} />}
      {filterField && filterOptions.length > 0 && <DomainFilter field={filterField} options={filterOptions}
        locale={locale} value={filterOptions.includes(filter) ? filter : ''} onChange={setFilter} />}
      {!records.length ? <EmptyState title={text.empty} /> : definition.display === 'collection' ?
        <div className="table-wrap"><table>
          <thead><tr><th scope="col">{text.name}</th><th scope="col">{context}</th><th scope="col">{text.state}</th>
            {visible.map((field) => <th key={field} scope="col">{templateFieldLabel(field, locale)}</th>)}
            <th scope="col">{text.details}</th></tr></thead>
          <tbody>{records.map((item) => <tr key={item.id}>
            <th scope="row"><bdi>{item.label}</bdi></th><td><bdi>{item.context}</bdi></td><td>{text[item.status]}</td>
            {visible.map((field) => <td key={field}><DomainValue field={field} value={item.facts?.[field]} locale={locale} /></td>)}
            <td><Button onClick={() => { setSelected(item); setFeedback(''); }}>{text.details}</Button></td>
          </tr>)}</tbody>
        </table></div>
        : <div className="nx-template-records">{records.map((item) => <NxCard key={item.id} className="nx-template-item">
          <h3><bdi>{item.label}</bdi></h3><p>{context} · <bdi>{item.context}</bdi></p>
          {item.facts && <DomainFacts template={template} locale={locale} facts={item.facts} />}
          <StatusBadge tone={item.status === 'ready' ? 'good' : 'attention'}>{text[item.status]}</StatusBadge>
          <Button onClick={() => { setSelected(item); setFeedback(''); }}>{text.details}</Button>
        </NxCard>)}</div>}
    </>}
    {state.state === 'ready' && selected && <section className="nx-table-details" aria-label={text.details}>
      <h3><bdi>{selected.label}</bdi></h3>
      <p>{context} · <bdi>{selected.context}</bdi></p>
      {selected.facts && <DomainFacts template={template} locale={locale} facts={selected.facts} />}
      {selected.facts && domainActions.length > 0 && <DomainActions key={selected.id} template={template} recordId={selected.id}
        available={domainActions} facts={selected.facts} locale={locale} run={perform} onComplete={() => {
          setFeedback(text.applied);
          retry();
        }} />}
      <div className="nx-action-row">
        {allowAction && <ConfirmAction trigger={text.action} title={text.confirm} description={text.ack}
          confirm={text.action} cancel={text.cancel} onError={() => {
            if (!pendingAction.current?.signal.aborted) setFeedback(text.acknowledgingError);
          }}
          onConfirm={async () => {
            const controller = new AbortController();
            pendingAction.current = controller;
            await allowAction({ template, record: selected.id }, controller.signal);
            controller.signal.throwIfAborted();
            setSelected(undefined);
            setFeedback(text.acknowledged);
            retry();
          }} />}
        <Button onClick={() => setSelected(undefined)}>{text.hide}</Button>
      </div>
    </section>}
    {feedback && <p role="status">{feedback}</p>}
  </NxCard>;
}
