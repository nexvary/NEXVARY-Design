import { useCallback, useRef, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable, type ServerPage, type TableQuery } from '../../../packages/tables/data-table';
import '../../../packages/tables/styles.css';

type Item = { id: string; name: string; group: string; note: string };
const rows = Array.from({ length: 21 }, (_, index): Item => ({
  id: String(index + 1), name: index === 1 ? 'مُراجعة' : `Row ${index + 1}`,
  group: index % 2 === 0 ? 'Review' : 'READY', note: 'Excluded marker',
}));
const columns: ColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' }, { accessorKey: 'group', header: 'Group' }, { accessorKey: 'note', header: 'Note' },
];
const labels = {
  caption: 'Evidence results', search: 'Search examples', columns: 'Columns', previous: 'Previous', next: 'Next', pageSize: 'Page size',
  page: 'Page', selected: 'Selected', selectPage: 'Select page', selectRow: 'Select record', details: 'Details', close: 'Close',
  empty: 'Dataset is empty.', loading: 'Fetching page', error: 'Page request failed.', retry: 'Retry', save: 'Save', restore: 'Restore',
  csv: 'Export CSV', json: 'Export JSON', print: 'Print', exportDenied: 'Denied', exportBusy: 'Busy', moveEarlier: 'Move earlier',
  moveLater: 'Move later', width: 'Width', listed: 'Listed',
};
const idFor = (item: Item) => item.id;

export function TableEvidence() {
  const [server, setServer] = useState(false);
  const [selectionMode, setSelectionMode] = useState<'single' | 'page' | 'across-pages'>('across-pages');
  const [lastQuery, setLastQuery] = useState<TableQuery>();
  const [listed, setListed] = useState(rows);
  const [aborted, setAborted] = useState(false);
  const release = useRef<() => void>(null);
  const fail = useRef(true);

  const page = useCallback(async (query: TableQuery, signal: AbortSignal): Promise<ServerPage<Item>> => {
    setLastQuery(query);
    if (query.search === 'slow') {
      signal.addEventListener('abort', () => setAborted(true), { once: true });
      return new Promise((resolve) => {
        release.current = () => resolve({ rows: [{ id: 'stale', name: 'Stale result', group: 'READY', note: '' }], total: 1 });
      });
    }
    if (query.search === 'retry' && fail.current) {
      fail.current = false;
      throw new Error('Fixture rejected');
    }
    const group = query.filters.find(({ id }) => id === 'group')?.value;
    const selected = rows.filter((item) => (!group || item.group === group) &&
      (!query.search || query.search === 'retry' || item.name.toLowerCase().includes(query.search.toLowerCase())));
    const { pageIndex, pageSize } = query.pagination;
    return { rows: selected.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize), total: selected.length };
  }, []);

  return <>
    <label><input type="checkbox" checked={server} onChange={(event) => setServer(event.target.checked)} />Use fixture service</label>
    <label>Selection policy<select value={selectionMode} onChange={(event) => setSelectionMode(event.target.value as typeof selectionMode)}>
      <option value="across-pages">Across pages</option><option value="page">Current page</option><option value="single">Single</option>
    </select></label>
    <button onClick={() => setListed(rows.slice(0, 1))}>Replace local records</button>
    <button onClick={() => release.current?.()}>Resolve old request</button>
    <pre data-testid="table-query">{JSON.stringify(lastQuery)}</pre>
    {aborted && <p>Previous request canceled</p>}
    <DataTable key={String(server)} locale="en" labels={labels} getId={idFor} records={listed} columns={columns}
      searchFields={['name', 'group']} selectionMode={selectionMode} loadPage={server ? page : undefined}
      renderFilters={(filters, update) =>
        <label>Group filter<select value={String(filters.find(({ id }) => id === 'group')?.value ?? '')}
          onChange={(event) => update(event.target.value ? [{ id: 'group', value: event.target.value }] : [])}>
          <option value="">All</option><option value="READY">Ready</option><option value="Review">Review</option>
        </select></label>}
    />
  </>;
}
