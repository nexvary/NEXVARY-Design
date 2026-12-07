import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Badge, Card } from '@nexvary/ui';
import { AdministrativeWorkflow, AdminTemplate, createAdministrativeWorkflowClient, type TemplateService } from '@nexvary/admin';
import { numberFormat } from '@nexvary/i18n';
import '@nexvary/tokens/theme.css';
import '@nexvary/ui/styles.css';
import '@nexvary/admin/templates.css';

type Snapshot = { label: string; count: number };

function isSnapshot(value: unknown): value is Snapshot {
  return typeof value === 'object' && value !== null && 'label' in value && 'count' in value &&
    typeof value.label === 'string' && typeof value.count === 'number' && Number.isFinite(value.count);
}

const scope = { organization: 'example-org', workspace: 'operations' };

const statusService: TemplateService = {
  mode: 'example',
  scopeKey: 'example-workspace',
  async fetch(_template, signal) {
    const response = await fetch('/sample-status.json', { credentials: 'same-origin', signal });
    const payload: unknown = await response.json();
    if (!response.ok || !isSnapshot(payload)) throw new Error('Invalid response');
    return { records: [{ id: 'example-worker', label: payload.label, context: 'Isolated REST fixture', status: 'ready',
      facts: { endpoint: payload.count > 0 ? 'degraded' : 'active' } }] };
  },
};

function SettingsExample({ token }: { token: string }) {
  const [client] = useState(() => createAdministrativeWorkflowClient('/example-settings', () => token));
  return <AdministrativeWorkflow workflow="settings" locale="en" scope={scope} client={client} />;
}

function Demo() {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/sample-status.json', { credentials: 'same-origin', signal: controller.signal }).then(async (response) => {
      const payload: unknown = await response.json();
      if (!response.ok || !isSnapshot(payload)) throw new Error('Invalid response');
      setSnapshot(payload);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);
  // A local fixture gateway injects this meta value when it serves the page.
  const token = document.querySelector<HTMLMetaElement>('meta[name="example-workflow-csrf"]')?.content;
  return <main><h1>REST status example</h1><Card>
    <Badge>Simulated data</Badge>
    {failed ? <p role="alert">Status unavailable</p> : snapshot ? <p>{snapshot.label} · {numberFormat('en').format(snapshot.count)}</p> :
      <p role="status">Loading status</p>}
  </Card><AdminTemplate template="service-status" locale="en" service={statusService} />{token && <SettingsExample token={token} />}</main>;
}

createRoot(document.getElementById('root')!).render(<Demo />);
