import { flushSync } from 'react-dom';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable,
  type ColumnDef, type ColumnFiltersState, type ColumnOrderState, type ColumnSizingState,
  type PaginationState, type RowSelectionState, type SortingState, type VisibilityState,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { normalizeSearch, numberFormat } from '@nexvary/i18n';
import { Checkbox } from '@nexvary/ui';
import { makeCsv, saveDataset, type ExportDataset } from './export';

export type TableQuery = {
  search: string; filters: ColumnFiltersState; pagination: PaginationState; sorting: SortingState;
};

type TableView = { visibility: VisibilityState; order: ColumnOrderState; sizing: ColumnSizingState };

export interface ServerPage<T> {
  rows: T[];
  total: number;
}

type TableLabels = {
  caption: string; search: string; columns: string; previous: string; next: string; pageSize: string; page: string;
  selected: string; selectPage: string; selectRow: string; details: string; close: string; empty: string; loading: string;
  error: string; retry: string; save: string; restore: string; csv: string; json: string; print: string;
  view?: string; exportDenied: string; exportBusy: string; moveEarlier: string; moveLater: string; width: string; listed: string;
};

type Props<T> = {
  locale: 'en' | 'ar'; labels: TableLabels; columns: ColumnDef<T>[]; getId: (item: T) => string;
  records?: T[];
  loadPage?: (query: TableQuery, signal: AbortSignal) => Promise<ServerPage<T>>;
  renderFilters?: (filters: ColumnFiltersState, update: (next: ColumnFiltersState) => void) => ReactNode;
  rowDetails?: (value: T) => ReactNode;
  savedViewKey?: string;
  savedViews?: readonly { id: string; label: string }[];
  searchFields?: readonly string[];
  selectionMode?: 'single' | 'page' | 'across-pages';
  virtual?: boolean;
  bulk?: { label: string; allowed: boolean; run: (ids: string[]) => Promise<void> };
  exportData?: {
    allowed: boolean;
    request: (request: { format: 'csv' | 'json'; query: TableQuery; selectedIds: string[]; columns: string[] }) => Promise<ExportDataset>;
  };
};

const defaults = {
  search: '', filters: [], pagination: { pageIndex: 0, pageSize: 10 }, sorting: [],
} satisfies TableQuery;

export function DataTable<T>({ locale, labels, columns, getId, records, loadPage, renderFilters, rowDetails, savedViewKey, savedViews, searchFields,
  selectionMode = 'across-pages', virtual, bulk, exportData }: Props<T>) {
  const [query, setQuery] = useState<TableQuery>(defaults);
  const [server, setServer] = useState<{ page: ServerPage<T>; query: TableQuery; adapter: Props<T>['loadPage']; reload: number }>();
  const [fetchState, setFetchState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [reload, setReload] = useState(0);
  const [view, setView] = useState<TableView>({ order: [], sizing: {}, visibility: {} });
  const [activeView, setActiveView] = useState('');
  const availableViews = savedViews?.filter(({ id }) => /^[a-z0-9][a-z0-9-]{0,31}$/.test(id)) ?? [];
  const selectedView = availableViews.find(({ id }) => id === activeView) ?? availableViews[0];
  const viewKey = selectedView && savedViewKey ? `${savedViewKey}:${selectedView.id}` : savedViewKey;
  const [selected, setSelected] = useState<RowSelectionState>({});
  const [detail, setDetail] = useState<T>();
  const [pending, setPending] = useState(false);
  const [printing, setPrinting] = useState(false);
  const useVirtualRows = Boolean(virtual) && !printing;
  const [feedback, setFeedback] = useState('');
  const [keyboardScroll, setKeyboardScroll] = useState(false);
  const parent = useRef<HTMLDivElement>(null);
  const tableElement = useRef<HTMLTableElement>(null);

  useEffect(() => {
    const container = parent.current;
    const element = tableElement.current;
    if (!container || !element) return;
    const refresh = () => setKeyboardScroll(container.scrollWidth > container.clientWidth + 1 ||
      container.scrollHeight > container.clientHeight + 1);
    refresh();
    const resize = new ResizeObserver(refresh);
    resize.observe(container);
    resize.observe(element);
    return () => resize.disconnect();
  }, []);
  const detailsRegion = useRef<HTMLElement>(null);
  const detailsTrigger = useRef<HTMLButtonElement>(null);
  const number = numberFormat(locale);

  useEffect(() => {
    if (!loadPage) return;
    const controller = new AbortController();
    setFetchState('loading');
    Promise.resolve().then(() => loadPage(query, controller.signal)).then((page) => {
      if (controller.signal.aborted) return;
      if (!Array.isArray(page.rows) || !Number.isSafeInteger(page.total) || page.total < 0 ||
        page.rows.length > query.pagination.pageSize || page.rows.length > page.total) {
        throw new Error('Invalid table page');
      }
      const last = Math.max(0, Math.ceil(page.total / query.pagination.pageSize) - 1);
      if (query.pagination.pageIndex > last) {
        setQuery((previous) => ({ ...previous, pagination: { ...previous.pagination, pageIndex: last } }));
        return;
      }
      setServer({ page, query, adapter: loadPage, reload });
      setFetchState('idle');
    }).catch(() => {
      if (!controller.signal.aborted) setFetchState('error');
    });
    return () => controller.abort();
  }, [loadPage, query, reload]);

  useEffect(() => {
    if (detail !== undefined) detailsRegion.current?.focus();
  }, [detail]);

  useEffect(() => {
    if (selectionMode === 'page') setSelected({});
  }, [query, selectionMode]);

  useEffect(() => {
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); };
  }, []);

  const current = server?.query === query && server.adapter === loadPage && server.reload === reload ? server.page : undefined;
  const rows = loadPage ? current?.rows ?? emptyRecords as T[] : records ?? emptyRecords as T[];
  const table = useReactTable({
    data: rows,
    columns,
    getRowId: getId,
    state: {
      sorting: query.sorting, globalFilter: query.search, columnFilters: query.filters,
      pagination: query.pagination, rowSelection: selected,
      columnVisibility: view.visibility, columnOrder: view.order, columnSizing: view.sizing,
    },
    onSortingChange: (next) => setQuery((state) => ({
      ...state, sorting: typeof next === 'function' ? next(state.sorting) : next,
      pagination: { ...state.pagination, pageIndex: 0 },
    })),
    onPaginationChange: (next) => setQuery((state) => ({
      ...state, pagination: typeof next === 'function' ? next(state.pagination) : next,
    })),
    onColumnVisibilityChange: (next) => setView((state) => ({ ...state, visibility: typeof next === 'function' ? next(state.visibility) : next })),
    onColumnOrderChange: (next) => setView((state) => ({ ...state, order: typeof next === 'function' ? next(state.order) : next })),
    onColumnSizingChange: (next) => setView((state) => ({ ...state, sizing: typeof next === 'function' ? next(state.sizing) : next })),
    onRowSelectionChange: setSelected,
    enableMultiRowSelection: selectionMode !== 'single',
    getColumnCanGlobalFilter: searchFields ? (column) => searchFields.includes(column.id) : undefined,
    globalFilterFn: (row, column, value) => normalizeSearch(row.getValue(column), locale).includes(normalizeSearch(value, locale)),
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualFiltering: Boolean(loadPage), manualSorting: Boolean(loadPage), manualPagination: Boolean(loadPage),
    rowCount: loadPage ? current?.total ?? 0 : undefined,
  });

  const lastPage = Math.max(0, table.getPageCount() - 1);
  const pageIndex = query.pagination.pageIndex;
  useEffect(() => {
    if (!loadPage && pageIndex > lastPage) {
      setQuery((previous) => ({ ...previous, pagination: { ...previous.pagination, pageIndex: lastPage } }));
    }
  }, [lastPage, loadPage, pageIndex]);

  const displayed = table.getRowModel().rows;
  const virtualization = useVirtualizer({
    count: displayed.length,
    enabled: useVirtualRows,
    getScrollElement: () => parent.current,
    estimateSize: () => 43,
    overscan: 4,
  });
  const virtualRows = virtualization.getVirtualItems();
  const visible = useVirtualRows ? virtualRows.flatMap((entry) => displayed[entry.index] ?? []) : displayed;
  const first = virtualRows[0];
  const last = virtualRows.at(-1);
  const count = table.getVisibleLeafColumns().length + 1 + Number(Boolean(rowDetails));
  const selection = Object.keys(selected).filter((id) => selected[id]);
  const showTable = !loadPage || (fetchState === 'idle' && Boolean(current));
  const loading = Boolean(loadPage) && !showTable && fetchState !== 'error';

  function updateFilters(filters: ColumnFiltersState) {
    setQuery((previous) => ({ ...previous, filters, pagination: { ...previous.pagination, pageIndex: 0 } }));
  }

  function order(id: string, offset: number) {
    const order = table.getAllLeafColumns().map((column) => column.id);
    const index = order.indexOf(id);
    const swap = order[index + offset];
    if (!swap) return;
    order[index + offset] = id;
    order[index] = swap;
    table.setColumnOrder(order);
  }

  function saveView() {
    if (!viewKey) return;
    try { localStorage.setItem(viewKey, JSON.stringify(view)); } catch { setFeedback(labels.error); }
  }

  function restoreView() {
    if (!viewKey) return;
    try {
      const raw = localStorage.getItem(viewKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<TableView>;
      const known = new Set(table.getAllLeafColumns().map((column) => column.id));
      setView({
        order: Array.isArray(saved.order) ? [...new Set(saved.order.filter((id) => known.has(id)))] : [],
        sizing: Object.fromEntries(Object.entries(saved.sizing ?? {}).filter(([id, value]) => known.has(id) && Number.isFinite(value) && value >= 72 && value <= 480)),
        visibility: Object.fromEntries(Object.entries(saved.visibility ?? {}).filter(([id, value]) => known.has(id) && typeof value === 'boolean')),
      });
    } catch { setFeedback(labels.error); }
  }

  async function runExport(format: 'csv' | 'json') {
    if (!exportData?.allowed || pending) return;
    setPending(true);
    setFeedback(labels.exportBusy);
    try {
      const data = await exportData.request({ format, query, selectedIds: selection,
        columns: table.getVisibleLeafColumns().map((column) => column.id) });
      saveDataset(data, format);
      setFeedback('');
    } catch { setFeedback(labels.exportDenied); }
    finally { setPending(false); }
  }

  async function runBulk() {
    if (!bulk?.allowed || !selection.length || pending) return;
    setPending(true);
    try { await bulk.run(selection); setSelected({}); setFeedback(''); }
    catch { setFeedback(labels.error); }
    finally { setPending(false); }
  }

  return <div className="nx-table">
    <div className="nx-table-toolbar">
      <label>{labels.search}<input type="search" value={query.search} onChange={(event) => {
        const search = event.target.value;
        setQuery((previous) => ({ ...previous, search, pagination: { ...previous.pagination, pageIndex: 0 } }));
      }} /></label>
      {renderFilters?.(query.filters, updateFilters)}
      <details>
        <summary>{labels.columns}</summary>
        {table.getAllLeafColumns().map((column, index, all) => <div key={column.id} className="nx-column-settings">
          <Checkbox label={String(column.columnDef.header)} checked={column.getIsVisible()} onChange={column.getToggleVisibilityHandler()} />
          <button type="button" aria-label={`${labels.moveEarlier} ${String(column.columnDef.header)}`}
            disabled={index === 0} onClick={() => order(column.id, -1)}>↑</button>
          <button type="button" aria-label={`${labels.moveLater} ${String(column.columnDef.header)}`}
            disabled={index === all.length - 1} onClick={() => order(column.id, 1)}>↓</button>
          <input type="range" aria-label={`${labels.width} ${String(column.columnDef.header)}`} min="72" max="480"
            value={column.getSize()} onChange={(event) => {
              const width = Number(event.target.value);
              table.setColumnSizing((previous) => ({ ...previous, [column.id]: width }));
            }} />
        </div>)}
        {savedViewKey && <div className="nx-table-controls">
          {availableViews.length > 0 && <label>{labels.view ?? (locale === 'ar' ? 'العرض المحفوظ' : 'Saved view')}
            <select value={selectedView?.id} onChange={(event) => setActiveView(event.target.value)}>
              {availableViews.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>}
          <button type="button" onClick={saveView}>{labels.save}</button>
          <button type="button" onClick={restoreView}>{labels.restore}</button>
        </div>}
      </details>
      {exportData && <div className="nx-table-controls">
        <button type="button" disabled={!exportData.allowed || pending || !showTable} onClick={() => void runExport('csv')}>{labels.csv}</button>
        <button type="button" disabled={!exportData.allowed || pending || !showTable} onClick={() => void runExport('json')}>{labels.json}</button>
      </div>}
      <button type="button" onClick={() => {
        flushSync(() => setPrinting(true));
        try { window.print(); } finally { setPrinting(false); }
      }}>{labels.print}</button>
      {bulk && <button type="button" disabled={!bulk.allowed || !selection.length || pending} onClick={() => void runBulk()}>{bulk.label}</button>}
      <p role="status">{feedback || (selection.length ? `${labels.selected} ${number.format(selection.length)}` : '')}</p>
    </div>
    {loading && <p role="status">{labels.loading}</p>}
    {loadPage && fetchState === 'error' && <div role="alert">{labels.error} <button type="button" onClick={() => setReload((n) => n + 1)}>{labels.retry}</button></div>}
    <div ref={parent} className="nx-table-scroll" data-virtual={useVirtualRows}
      tabIndex={keyboardScroll ? 0 : undefined} role={keyboardScroll ? 'region' : undefined}
      aria-label={keyboardScroll ? labels.caption : undefined}>
      <table ref={tableElement}>
        <caption className="sr-only">{labels.caption}</caption>
        <thead>{table.getHeaderGroups().map((group) => <tr key={group.id}>
          <th scope="col" className="nx-table-selection">{selectionMode === 'single' ? <span className="sr-only">{labels.selected}</span> :
            <Checkbox label={labels.selectPage} mixed={table.getIsSomePageRowsSelected()}
              checked={table.getIsAllPageRowsSelected()} disabled={!showTable} onChange={table.getToggleAllPageRowsSelectedHandler()} />}
          </th>
          {group.headers.map((header) => {
            const sorted = header.column.getIsSorted();
            return <th key={header.id} scope="col" style={{ inlineSize: header.getSize() }}
              aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}>
              {header.column.getCanSort() ? <>
                <button type="button" onClick={header.column.getToggleSortingHandler()}>
                  {flexRender(header.column.columnDef.header, header.getContext())}
                  {sorted && <span aria-hidden="true"> {sorted === 'asc' ? '↑' : '↓'}</span>}
                </button>
                <span className="nx-table-print-label">{flexRender(header.column.columnDef.header, header.getContext())}</span>
              </> : flexRender(header.column.columnDef.header, header.getContext())}
            </th>;
          })}
          {rowDetails && <th scope="col" className="nx-table-row-details">{labels.details}</th>}
        </tr>)}</thead>
        <tbody>{showTable && <>
          {useVirtualRows && first && <tr aria-hidden="true"><td colSpan={count} style={{ height: first.start, padding: 0, border: 0 }} /></tr>}
          {visible.map((row) => <tr key={row.id} className="nx-table-data-row">
            <td className="nx-table-selection"><Checkbox label={`${labels.selectRow} ${row.id}`} checked={row.getIsSelected()} onChange={row.getToggleSelectedHandler()} /></td>
            {row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
            {rowDetails && <td className="nx-table-row-details"><button type="button" onClick={(event) => { detailsTrigger.current = event.currentTarget; setDetail(row.original); }}>{labels.details}</button></td>}
          </tr>)}
          {useVirtualRows && last && <tr aria-hidden="true"><td colSpan={count} style={{ height: Math.max(0, virtualization.getTotalSize() - last.end), padding: 0, border: 0 }} /></tr>}
        </>}</tbody>
      </table>
    </div>
    {showTable && !displayed.length && <p className="nx-table-empty">{labels.empty}</p>}
    <div className="nx-table-navigation">
      <label>{labels.pageSize}<select value={query.pagination.pageSize} onChange={(event) => table.setPageSize(Number(event.target.value))}>
        {[10, 25, 50, 100].map((size) => <option key={size} value={size}>{number.format(size)}</option>)}
      </select></label>
      <button type="button" disabled={!table.getCanPreviousPage() || !showTable} onClick={() => table.previousPage()}>{labels.previous}</button>
      <span>{labels.page} {number.format(query.pagination.pageIndex + 1)}</span>
      <button type="button" disabled={!table.getCanNextPage() || !showTable} onClick={() => table.nextPage()}>{labels.next}</button>
    </div>
    {detail !== undefined && rowDetails && <section ref={detailsRegion} tabIndex={-1} className="nx-table-details" aria-label={labels.details}>
      {rowDetails(detail)}
      <button type="button" onClick={() => { setDetail(undefined); detailsTrigger.current?.focus(); }}>{labels.close}</button>
    </section>}
  </div>;
}

const emptyRecords: never[] = [];

export { makeCsv };
