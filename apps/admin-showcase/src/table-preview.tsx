import '../../../packages/tables/styles.css';
import { matchesUtcDateRange, type TableDateRange } from '../../../packages/tables/date-range';
import { useCallback, useMemo, useState } from 'react';
import { dateFormat, normalizeSearch, numberFormat } from '../../../packages/i18n/index';
import type { ColumnDef, ColumnFiltersState } from '@tanstack/react-table';
import { DataTable, type TableQuery } from '../../../packages/tables/data-table';
import { NxCard, StatusBadge } from '../../../packages/ui/primitives';
import type { Locale } from './catalog';

const labels = {
  en: {
    caption: 'Synthetic accounts table', search: 'Search accounts', columns: 'Manage columns', previous: 'Previous page',
    next: 'Next page', pageSize: 'Rows per page', page: 'Page', selected: 'Selected', selectPage: 'Select this page',
    selectRow: 'Select row', details: 'Details', close: 'Close details', empty: 'No accounts match these filters.',
    loading: 'Loading accounts', error: 'The request could not be completed.', retry: 'Retry', save: 'Save view',
    restore: 'Restore saved view', csv: 'Export CSV', json: 'Export JSON', print: 'Print this page',
    exportDenied: 'The export service denied the request.', exportBusy: 'Preparing authorized export',
    moveEarlier: 'Move earlier', moveLater: 'Move later', width: 'Column width', listed: 'Listed',
    account: 'Account', status: 'Status', date: 'Created', active: 'Active', review: 'Review', all: 'All statuses',
    from: 'From date', to: 'To date', mock: 'Simulate server pagination', grant: 'Grant demo export capability',
    view: 'Saved view', standardView: 'Standard', secondaryView: 'Review',
    virtual: 'Virtualize rows', bulk: 'Archive selected examples', mode: 'All records and permissions on this page are simulated.',
  },
  ar: {
    caption: 'جدول حسابات اصطناعية', search: 'ابحث في الحسابات', columns: 'أدر الأعمدة', previous: 'الصفحة السابقة',
    next: 'الصفحة التالية', pageSize: 'صفوف لكل صفحة', page: 'الصفحة', selected: 'المحدد', selectPage: 'حدد هذه الصفحة',
    selectRow: 'حدد الصف', details: 'التفاصيل', close: 'أغلق التفاصيل', empty: 'لا توجد حسابات تطابق المرشحات.',
    loading: 'جارٍ تحميل الحسابات', error: 'تعذر إكمال الطلب.', retry: 'أعد المحاولة', save: 'احفظ العرض',
    restore: 'استعد العرض المحفوظ', csv: 'صدّر CSV', json: 'صدّر JSON', print: 'اطبع هذه الصفحة',
    exportDenied: 'رفضت خدمة التصدير الطلب.', exportBusy: 'جارٍ إعداد التصدير المخوّل',
    moveEarlier: 'قدّم العمود', moveLater: 'أخّر العمود', width: 'عرض العمود', listed: 'معروض',
    account: 'الحساب', status: 'الحالة', date: 'أُنشئ', active: 'نشط', review: 'للمراجعة', all: 'كل الحالات',
    from: 'من تاريخ', to: 'إلى تاريخ', mock: 'حاكِ ترقيم الصفحات من الخادم', grant: 'امنح صلاحية تصدير تجريبية',
    view: 'العرض المحفوظ', standardView: 'القياسي', secondaryView: 'المراجعة',
    virtual: 'اعرض الصفوف عند التمرير', bulk: 'أرشف الأمثلة المحددة', mode: 'جميع السجلات والصلاحيات في الصفحة محاكية.',
  },
} as const;

type Account = { id: string; account: string; status: 'active' | 'review'; date: string };

function filterValue(filters: ColumnFiltersState, id: string) {
  return filters.find((filter) => filter.id === id)?.value;
}

function filterAccounts(accounts: Account[], query: TableQuery) {
  const search = normalizeSearch(query.search);
  const status = filterValue(query.filters, 'status');
  const range = (filterValue(query.filters, 'date') ?? {}) as TableDateRange;
  const items = accounts.filter((account) => (
    (!status || account.status === status) && matchesUtcDateRange(account.date, range) &&
    Object.values(account).some((value) => normalizeSearch(value).includes(search))
  ));
  const [sort] = query.sorting;
  if (!sort || !['account', 'status', 'date'].includes(sort.id)) return items;
  const key = sort.id as 'account' | 'status' | 'date';
  return items.sort((a, b) => a[key].localeCompare(b[key], undefined, { numeric: true }) * (sort.desc ? -1 : 1));
}

export function TablePreview({ locale }: { locale: Locale }) {
  const t = labels[locale];
  const [server, setServer] = useState(false);
  const [virtual, setVirtual] = useState(false);
  const [grant, setGrant] = useState(false);
  const [archived, setArchived] = useState<ReadonlySet<string>>(() => new Set());
  const number = useMemo(() => numberFormat(locale), [locale]);
  const dates = useMemo(() => dateFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }), [locale]);
  const records = useMemo<Account[]>(() => Array.from({ length: 168 }, (_, index): Account => ({
    id: `demo-${index + 1}`,
    account: locale === 'ar' ? `حساب تجريبي ${number.format(index + 1)}` :
      index === 2 ? '=SAMPLE(3)' : `Demo account ${index + 1}`,
    status: index % 4 === 0 ? 'review' : 'active',
    date: `2025-${String(1 + (index % 6)).padStart(2, '0')}-${String(1 + (index % 28)).padStart(2, '0')}`,
  })).filter((record) => !archived.has(record.id)), [archived, locale, number]);

  const columns = useMemo<ColumnDef<Account>[]>(() => [
    { accessorKey: 'account', header: t.account, size: 280 },
    { accessorKey: 'status', header: t.status, size: 160,
      filterFn: 'equals', cell: (cell) => <StatusBadge tone={cell.row.original.status === 'active' ? 'good' : 'attention'}>
        {t[cell.row.original.status]}</StatusBadge> },
    { accessorKey: 'date', header: t.date, size: 185, filterFn: (row, _id, range: TableDateRange) => matchesUtcDateRange(row.original.date, range),
      cell: (cell) => <bdi>{dates.format(new Date(`${cell.row.original.date}T00:00Z`))}</bdi> },
  ], [dates, t]);

  const loadPage = useCallback(async (query: TableQuery, signal: AbortSignal) => {
    await new Promise<void>((resolve, reject) => {
      const handle = window.setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, 120);
      function abort() { window.clearTimeout(handle); reject(new DOMException('Canceled', 'AbortError')); }
      signal.addEventListener('abort', abort, { once: true });
    });
    const matches = filterAccounts(records, query);
    const first = query.pagination.pageIndex * query.pagination.pageSize;
    return { rows: matches.slice(first, first + query.pagination.pageSize), total: matches.length };
  }, [records]);

  return <NxCard className="nx-table-showcase">
    <p className="description">{t.mode}</p>
    <div className="nx-table-controls">
      <label><input type="checkbox" checked={server} onChange={(event) => setServer(event.target.checked)} /> {t.mock}</label>
      <label><input type="checkbox" checked={virtual} onChange={(event) => setVirtual(event.target.checked)} /> {t.virtual}</label>
      <label><input type="checkbox" checked={grant} onChange={(event) => setGrant(event.target.checked)} /> {t.grant}</label>
    </div>
    <DataTable key={server ? 'server' : 'local'} locale={locale} labels={t} records={records}
      loadPage={server ? loadPage : undefined} virtual={virtual} savedViewKey="nx-showcase-table-view"
      savedViews={[{ id: 'standard', label: t.standardView }, { id: 'review', label: t.secondaryView }]}
      searchFields={['account', 'status', 'date']}
      columns={columns} getId={(account) => account.id}
      rowDetails={(account) => <p><bdi>{account.account}</bdi> · {t[account.status]}</p>}
      renderFilters={(filters, update) => {
        const range = (filterValue(filters, 'date') ?? {}) as TableDateRange;
        const status = String(filterValue(filters, 'status') ?? '');
        function set(id: string, value: unknown) {
          update([...filters.filter((filter) => filter.id !== id), ...(value ? [{ id, value }] : [])]);
        }
        return <>
          <label>{t.status} <select value={status} onChange={(event) => set('status', event.target.value)}>
            <option value="">{t.all}</option><option value="active">{t.active}</option><option value="review">{t.review}</option>
          </select></label>
          <label>{t.from} <input type="date" value={range.from ?? ''} onChange={(event) => set('date', { ...range, from: event.target.value })} /></label>
          <label>{t.to} <input type="date" value={range.to ?? ''} onChange={(event) => set('date', { ...range, to: event.target.value })} /></label>
        </>;
      }}
      bulk={{ label: t.bulk, allowed: grant, run: async (ids) => {
        if (!grant) throw new Error('Denied');
        setArchived((previous) => new Set([...previous, ...ids]));
      } }}
      exportData={{ allowed: grant, request: async ({ query, selectedIds, columns }) => {
        if (!grant) throw new Error('Denied');
        const allowed = ['account', 'status', 'date'] as const;
        const fields = allowed.filter((field) => columns.includes(field)).sort((a, b) => columns.indexOf(a) - columns.indexOf(b));
        const matched = filterAccounts(records, query).filter((account) => !selectedIds.length || selectedIds.includes(account.id));
        return { columns: fields.map((field) => t[field]), rows: matched.map((account) => fields.map((field) => account[field])) };
      } }} />
  </NxCard>;
}
