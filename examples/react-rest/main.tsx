import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Badge, Card } from '@nexvary/ui';
import { numberFormat } from '@nexvary/i18n';
import '@nexvary/tokens/theme.css';
import '@nexvary/ui/styles.css';

type Snapshot = { label: string; count: number };

function isSnapshot(value: unknown): value is Snapshot {
  return typeof value === 'object' && value !== null && 'label' in value && 'count' in value &&
    typeof value.label === 'string' && typeof value.count === 'number' && Number.isFinite(value.count);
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
  return <main><h1>REST status example</h1><Card>
    <Badge>Simulated data</Badge>
    {failed ? <p role="alert">Status unavailable</p> : snapshot ? <p>{snapshot.label} · {numberFormat('en').format(snapshot.count)}</p> :
      <p role="status">Loading status</p>}
  </Card></main>;
}

createRoot(document.getElementById('root')!).render(<Demo />);
