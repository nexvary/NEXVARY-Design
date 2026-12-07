import { useEffect, useRef, useState } from 'react';
import { NxDigitalClock, defaultClock, type ServerClockSample } from '../../../packages/admin/digital-clock';
import { AdminShell, type AdminGroup } from '../../../packages/admin/shell';
import '../../../packages/admin/styles.css';

const route = (id: string) => {
  const url = new URL(location.href);
  url.searchParams.set('route', id);
  return url.pathname + url.search;
};

function ShellRenderSample() {
  const renders = useRef(0);
  return <output data-testid="shell-renders">{++renders.current}</output>;
}

export function ClockEvidence() {
  const [sample, setSample] = useState<ServerClockSample>();
  const signal = useRef<AbortController>(null);
  useEffect(() => () => signal.current?.abort(), []);
  async function readClock() {
    signal.current?.abort();
    const request = new AbortController();
    signal.current = request;
    const response = await fetch('/fixture-clock', { credentials: 'same-origin', signal: request.signal });
    if (!response.ok) throw new Error('Clock fixture unavailable');
    const reading: Omit<ServerClockSample, 'receivedAtMs'> = await response.json();
    if (!request.signal.aborted) setSample({ ...reading, receivedAtMs: Date.now(), maxAgeMs: 3000 });
  }
  return <AdminShell brand={<span>Time fixture</span>} groups={[]} navigation={{ active: 'home', navigate() {} }}
    title="Time evidence" navigationLabel="Time navigation" closeLabel="Close" skipLabel="Skip"
    actions={<ShellRenderSample />} clock={<NxDigitalClock locale="en" options={{ ...defaultClock, timeZone: 'UTC' }} server={sample} />}>
    <button type="button" onClick={() => void readClock()}>Read authorized time sample</button>
  </AdminShell>;
}

export function ShellEvidence() {
  const [active, setActive] = useState(new URLSearchParams(location.search).get('route') ?? 'home');
  const [alternate, setAlternate] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const groups: AdminGroup[] = [{ label: 'Fixture routes', links: [
    { id: 'home', href: route('home'), label: 'Fixture home', icon: null },
    { id: 'records', href: route('records'), label: 'Fixture records', icon: null },
  ] }];

  useEffect(() => {
    const restore = () => setActive(new URLSearchParams(location.search).get('route') ?? 'home');
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  const name = alternate ? 'Alternate product' : 'Fixture product';
  return <AdminShell brand={<span><svg role="img" aria-label={name + ' mark'} width="16" height="16" viewBox="0 0 16 16">
    <rect width="12" height="12" fill="currentColor" />
  </svg>{name}</span>} groups={groups} navigation={{ active, navigate: (id) => {
    history.pushState(null, '', route(id));
    setActive(id);
  } }} title="Fixture shell" navigationLabel="Fixture navigation" closeLabel="Close drawer" skipLabel="Skip to fixture"
    organization={alternate ? 'Organization South' : 'Organization North'}
    breadcrumbs={{ label: 'Fixture breadcrumb', items: [
      { label: 'Home folder', href: route('home'), destination: 'home' },
      { label: active === 'records' ? 'Records folder' : 'Home overview' },
    ] }}
    contextActions={<button type="button" onClick={() => setReviewed(true)}>Review fixture</button>}>
    <h1>{active === 'records' ? 'Fixture record page' : 'Fixture home page'}</h1>
    <button type="button" onClick={() => setAlternate(!alternate)}>Change example brand</button>
    {reviewed && <p role="status">Fixture reviewed</p>}
  </AdminShell>;
}
