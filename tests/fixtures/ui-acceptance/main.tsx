import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ar, enUS } from 'react-day-picker/locale';
import {
  Accordion, Alert, Avatar, Badge, Button, Calendar, Card, Checkbox, ConfirmAction, CopyButton, DatePicker, Dialog, Drawer,
  EmptyState, ErrorState, FileUpload, Input, JSONViewer, LoadingState, OTPInput, Popover, Progress, SearchBox, Select,
  Sheet, Skeleton, Slider, Stepper, Tabs, Timeline, Toast,
} from '../../../packages/ui/index';
import { UpdateCenter, type UpdateReport } from '../../../packages/admin/updates/center';
import { AdminTemplate } from '../../../packages/admin/templates/template';
import { SecurityDiagnostics } from '../../../packages/security-diagnostics/diagnostics';
import diagnosticsCatalog from '../../../packages/security-diagnostics/catalog.json';
import { AuthEvidence } from './auth-evidence';
import { ChartEvidence } from './chart-evidence';
import { UpdateEvidence } from './update-evidence';
import { ClockEvidence, ShellEvidence } from './shell-evidence';
import { TableEvidence } from './table-evidence';
import { DeveloperAbout } from '../../../packages/identity/developer-about';
import '../../../packages/tokens/theme.css';
import '../../../packages/ui/components.css';

const params = new URLSearchParams(location.search);
const rtl = params.get('dir') === 'rtl';
const dir = rtl ? 'rtl' : 'ltr';
document.documentElement.dir = dir;
document.documentElement.lang = rtl ? 'ar' : 'en';

const sections = [
  { id: 'one', label: 'First panel', content: <p>Panel one content</p> },
  { id: 'two', label: 'Second panel', content: <p>Panel two content</p> },
];
const sampleDate = new Date(2025, 11, 16);
const circular: { itself?: unknown } = {};
circular.itself = circular;

function Fixture() {
  const [calls, setCalls] = useState(0);
  const [selected, setSelected] = useState(false);
  const [mixed, setMixed] = useState(true);
  const [locked, setLocked] = useState(true);
  const [single, setSingle] = useState('one');
  const [multiple, setMultiple] = useState<string[]>(['one']);
  const [toast, setToast] = useState<'notice' | 'error'>();
  const [step, setStep] = useState('find');
  const [filtered, setFiltered] = useState(true);
  const [requiresRetry, setRequiresRetry] = useState(true);
  const [query, setQuery] = useState('unmatched');
  const [broken, setBroken] = useState(true);
  const [files, setFiles] = useState<readonly File[]>([]);
  const [confirmations, setConfirmations] = useState(0);
  const [selection, setSelection] = useState<Date>();
  const popup = { title: 'Example details', description: 'Details for this task', close: 'Dismiss details' };
  const actions = <><Button>Focus first</Button><Button>Focus second</Button></>;
  const twoSteps = [{ id: 'find', label: 'Find record' }, { id: 'review', label: 'Review record' }];

  switch (params.get('fixture')) {
    case 'auth': return <AuthEvidence locale={rtl ? 'ar' : 'en'} />;
    case 'charts': return <ChartEvidence />;
    case 'update-evidence': return <UpdateEvidence />;
    case 'clock': return <ClockEvidence />;
    case 'shell': return <ShellEvidence />;
    case 'tables': return <TableEvidence />;
    case 'api-key-metadata': {
      const facts = { scope: 'reports:read', expiresAt: '2026-01-03T10:42:00.000Z', rawKey: 'synthetic-raw-material' };
      return <AdminTemplate template="api-keys" locale="en" service={{ mode: 'service', scopeKey: 'test-scope',
        fetch: async () => ({ records: [{ id: 'opaque-key-id', label: 'Report viewer', context: 'Workspace A',
          status: 'ready', facts }] }) }} />;
    }

    case 'diagnostic-categories':
      return <SecurityDiagnostics locale={rtl ? 'ar' : 'en'} adapters={[
        { mode: 'local', authorizedPresetIds: diagnosticsCatalog.categories.map(({ id }) => id),
          run: async (id, signal) => {
            signal.throwIfAborted();
            return { scope: 'local', durationMs: 1, checks: [{ id, status: 'unavailable', severity: 'Unknown', confidence: 'unknown' }] };
          } },
        { mode: 'agent', authorizedPresetIds: ['system-health'], run: async (id, signal) => {
          signal.throwIfAborted();
          return { scope: 'agent', durationMs: 1, checks: [{ id, status: 'denied', severity: 'Unknown', confidence: 'unknown' }] };
        } },
      ]} />;

    case 'diagnostics':
      return <><h1>Diagnostic report fixture</h1><SecurityDiagnostics locale={rtl ? 'ar' : 'en'} adapters={[{
        mode: 'agent', authorizedPresetIds: ['quick'],
        run: async (preset, signal) => {
          signal.throwIfAborted();
          if (preset !== 'quick') throw new Error('fixture denied');
          return {
            scope: 'agent', durationMs: 297, freshness: 'stale', checks: [
              { id: 'accounts', status: 'review', severity: 'Medium', confidence: 'bounded',
                evidence: { uidZeroCount: 2, raw: 'fixture-secret-not-rendered' } },
              { id: 'runtime', status: 'denied', severity: 'Unknown', confidence: 'unknown' },
            ],
          };
        },
      }]} /></>;

    case 'updates': {
      const initial: UpdateReport = { installed: '1.0.0', channel: 'stable', maintenance: false, stages: {},
        history: [{ id: 'stable-prior', version: '1.0.0', action: 'rollback', recordedAt: '2025-06-01T00:00:00.000Z' }] };
      return <><h1>Release service fixture</h1><UpdateCenter locale={rtl ? 'ar' : 'en'} initial={initial} source={{
        mode: 'service',
        async check(channel, signal) {
          signal.throwIfAborted();
          return { ...initial, channel, available: '1.1.0',
            notes: '<strong>Literal release note</strong>',
            history: [{ id: 'stable-latest', version: '1.1.0', action: 'install', recordedAt: '2025-06-02T00:00:00.000Z' },
              ...initial.history] };
        },
      }} /></>;
    }

    case 'fields':
      return <><h1>Fields and actions</h1><form noValidate onSubmit={(event) => { event.preventDefault(); setCalls(calls + 1); }}>
        <Button type="submit">Save selection</Button><output aria-label="Submit count">{calls}</output>
        <Button loading loadingLabel="Saving selection">Save selection</Button><Button disabled>Unavailable action</Button>
        <p id="input-hint">Short account code</p>
        <Input label="Account code" error="Only digits allowed" aria-describedby="input-hint" name="code" />
        <Select label="Department choice" defaultValue="design" options={[
          { value: 'design', label: 'Design' }, { value: 'engineering', label: 'Engineering' },
          { value: 'locked', label: 'Unavailable', disabled: true },
        ]} />
        <Checkbox label="All departments" checked={selected} mixed={mixed} onChange={(event) => {
          setMixed(false);
          setSelected(event.currentTarget.checked);
        }} />
        <Slider label="Capacity" min={10} max={50} step={5} defaultValue={20} />
        <DatePicker label="Review date" required min="2026-01-01" max="2026-12-31" />
        <Calendar mode="single" dir={dir} locale={rtl ? ar : enUS} defaultMonth={sampleDate}
          selected={selection} onSelect={setSelection} />
        <OTPInput label="Verification code" />
        <FileUpload label="Evidence" acceptedTypes={['text/plain', '.txt']} maximumBytes={16}
          invalidFile="Select a small text file" onFiles={setFiles} />
        <output aria-label="Accepted filename">{files[0]?.name}</output>
      </form></>;
    case 'overlays':
      return <><h1>Overlays</h1>
        <Dialog {...popup} trigger="Open modal">{actions}</Dialog>
        <Drawer {...popup} trigger="Open side drawer"><p>Drawer contents</p></Drawer>
        <Sheet {...popup} trigger="Open side sheet" closeDisabled={locked}>
          <p>Save the required change before closing.</p>
          <Button onClick={() => setLocked(false)}>Save required change</Button>
        </Sheet>
        <Tabs label="Fixture tabs" sections={sections} dir={dir} />
        <section aria-label="Single accordion"><Accordion mode="single" sections={sections} dir={dir} value={single} onChange={setSingle} /></section>
        <section aria-label="Multiple accordion"><Accordion sections={sections} dir={dir} value={multiple} onChange={setMultiple} /></section>
        <ConfirmAction trigger="Request update" title="Confirm update" description="This fixture only updates a counter"
          confirm="Perform update" cancel="Keep current version"
          onConfirm={async () => {
            setConfirmations((value) => value + 1);
            await new Promise((resolve) => setTimeout(resolve, 400));
          }} />
        <output aria-label="Update count">{confirmations}</output>
      </>;
    case 'edge':
      return <><h1>Edge placement</h1>
        {([
          ['upper left', { top: 4, left: 4 }], ['upper right', { top: 4, right: 4 }],
          ['lower left', { bottom: 4, left: 4 }], ['lower right', { bottom: 4, right: 4 }],
        ] as const).map(([edge, position]) => <div key={edge} style={{ position: 'fixed', ...position }}>
          <Popover trigger={`Open ${edge} help`} label="Edge help"><p>Guidance for the current view</p></Popover>
        </div>)}
      </>;
    default:
      return <><h1>Feedback</h1>
        <Card>Token-backed content</Card>
        {(['neutral', 'good', 'attention', 'critical'] as const).map((tone) => <Badge key={tone} tone={tone}>{tone === 'attention' ? 'warning' : tone}</Badge>)}
        <Alert title="Routine notification" /><Alert title="Critical notification" urgent />
        <Progress label="Determinate progress" value={30} maximum={80} /><Progress label="Waiting progress" />
        <Skeleton /><LoadingState label="Loading report" />
        <Avatar name="Example account" initials="EA" image="/tests/fixtures/ui-acceptance/no-such-image.webp" />
        <Stepper active={step} steps={twoSteps} completeLabel="completed" />
        <Button onClick={() => setStep('review')}>Advance to review</Button>
        <Timeline events={[
          { id: 'two', title: 'Second event', dateTime: '2026-01-02', dateLabel: 'January 2' },
          { id: 'one', title: 'First event', dateTime: '2026-01-01', dateLabel: 'January 1' },
        ]} />
        <Button onClick={() => setToast('notice')}>Send notice</Button><Button onClick={() => setToast('error')}>Send error</Button>
        <Toast open={toast !== undefined} onOpenChange={(open) => { if (!open) setToast(undefined); }}
          title={toast === 'error' ? 'Update failed' : 'Saved successfully'} close="Dismiss notification" label="Activity" urgent={toast === 'error'} />
        <SearchBox label="Search records" clearLabel="Clear search" value={query} onChange={(event) => setQuery(event.target.value)} onClear={() => setQuery('')} />
        <p aria-label="Search result">{query ? 'No matching records' : 'All records'}</p>
        {filtered && <EmptyState title="Nothing to review" action={<Button onClick={() => setFiltered(false)}>Reset filters</Button>} />}
        {requiresRetry ? <ErrorState message="Service unavailable" action={<Button onClick={() => setRequiresRetry(false)}>Retry listing</Button>} /> : <p>Listing recovered</p>}
        <CopyButton value="Fixture value" copy="Copy value" success="Copied value" failure="Could not copy" />
        <JSONViewer label="Nested document" invalid="Cannot display document" value={broken ? circular : { details: { value: '<script>data</script>' } }} />
        <Button onClick={() => setBroken(false)}>Use valid data</Button>
        <DeveloperAbout locale={rtl ? 'ar' : 'en'} product={{
          name: 'Fixture product', version: '2.3.4', designVersion: '1.2.3', licenseText: 'Fixture rights',
        }} />
      </>;
  }
}

createRoot(document.getElementById('root')!).render(<Fixture />);
