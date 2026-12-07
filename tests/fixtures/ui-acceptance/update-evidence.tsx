import { useRef, useState } from 'react';
import { UpdateCenter, type UpdateReport, type UpdateSource } from '../../../packages/admin/updates/center';

const initial: UpdateReport = {
  installed: '1.0.0', available: '1.1.0', channel: 'stable', maintenance: false,
  rollbackAvailable: true, stages: {}, history: [],
};
const steps = ['download', 'verification', 'backup', 'installation'] as const;
type Scenario = 'success' | 'verification' | 'backup' | 'installation' | 'denied';

export function UpdateEvidence() {
  const [linked, setLinked] = useState(true);
  const [grant, setGrant] = useState(false);
  const [scenario, setScenario] = useState<Scenario>('success');
  const [requests, setRequests] = useState(0);
  const [aborted, setAborted] = useState(false);
  const next = useRef<() => void>(null);
  const source: UpdateSource = {
    mode: 'service', cancellableDownload: true,
    permittedActions: grant ? new Set(['install', 'rollback']) : undefined,
    async check() { return initial; },
    async run(action, dispatch, signal, progress) {
      setRequests((value) => value + 1);
      if (!grant || scenario === 'denied') throw new Error('private fixture: release service denied');
      const wait = () => new Promise<void>((resolve) => {
        next.current = resolve;
      });
      signal.addEventListener('abort', () => setAborted(true), { once: true });
      if (action === 'rollback') {
        const rollback: UpdateReport = { ...initial, installed: dispatch.installed, maintenance: true,
          stages: { installation: { status: 'passed' }, rollback: { status: 'running', progress: 50 } } };
        progress(rollback);
        await wait();
        signal.throwIfAborted();
        return { ...rollback, installed: '1.0.0', maintenance: false, stages: { ...rollback.stages,
          rollback: { status: 'passed', progress: 100 } } };
      }
      let status: UpdateReport['stages'] = Object.fromEntries(steps.map((step) => [step, { status: 'pending' }]));
      for (const step of steps) {
        status = { ...status, [step]: { status: 'running', progress: 40 } };
        progress({ ...initial, maintenance: true, stages: status });
        await wait();
        // A late snapshot can race an abort. The receiver must discard it.
        if (signal.aborted) {
          progress({ ...initial, installed: '9.9.9', stages: { download: { status: 'passed' } } });
          signal.throwIfAborted();
        }
        if (scenario === step) {
          progress({ ...initial, stages: { ...status, [step]: { status: 'failed', reason: step === 'verification' ? 'integrity' : 'storage' } } });
          throw new Error('private fixture: unavailable path');
        }
        status = { ...status, [step]: { status: 'passed', progress: 100 } };
      }
      return { ...initial, installed: '1.1.0', available: undefined, stages: status };
    },
  };
  return <>
    <label><input type="checkbox" checked={linked} onChange={(event) => setLinked(event.target.checked)} />Connect release fixture</label>
    <label><input type="checkbox" checked={grant} onChange={(event) => setGrant(event.target.checked)} />Grant release changes</label>
    <label>Release fixture scenario <select value={scenario} onChange={(event) => setScenario(event.target.value as Scenario)}>
      {(['success', 'verification', 'backup', 'installation', 'denied'] as const).map((name) => <option key={name}>{name}</option>)}
    </select></label>
    <button type="button" onClick={() => next.current?.()}>Advance release operation</button>
    {aborted && <p>Release adapter observed cancellation</p>}
    <output data-testid="release-requests">{requests}</output>
    <UpdateCenter locale="en" initial={initial} source={linked ? source : undefined} />
  </>;
}
