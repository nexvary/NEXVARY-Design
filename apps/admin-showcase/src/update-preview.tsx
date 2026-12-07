import { installation } from './installation';
import packageMetadata from '../../../package.json';
import { useRef, useState } from 'react';
import '../../../packages/ui/components.css';
import { UpdateCenter, type ReleaseChannel, type UpdateReport, type UpdateSource, type UpdateStep } from '../../../packages/admin/updates/center';
import type { Locale } from './catalog';

const initial: UpdateReport = {
  installed: '1.0.0', channel: 'stable', maintenance: false, stages: {},
  history: [],
};

const exampleVersions: Record<ReleaseChannel, string> = {
  stable: '1.1.0', beta: '1.2.0-beta.1', development: '1.3.0-dev.1', enterprise: '1.1.1-enterprise.1',
};

const words = {
  en: { grant: 'Grant example update capability', fail: 'Simulate service failure',
    notes: 'Fictional release notes. This example never modifies a host.', description: 'The update workflow is simulated in this showcase.' },
  ar: { grant: 'امنح صلاحية تحديث تجريبية', fail: 'حاكِ تعذّر الخدمة',
    notes: 'ملاحظات إصدار وهمية لهذا المثال.', description: 'مسار التحديث محاكى في هذا المعرض.' },
};

export function UpdatePreview({ locale }: { locale: Locale }) {
  const t = words[locale];
  const [grant, setGrant] = useState(false);
  const [fail, setFail] = useState(false);
  const [first] = useState(() => installation
    ? { ...initial, installed: packageMetadata.version, channel: installation.channel } : initial);
  const lastReport = useRef(first);
  const previous = useRef(first.installed);
  const source: UpdateSource = {
    mode: 'example',
    cancellableDownload: true,
    permittedActions: grant ? new Set(['install', 'rollback']) : undefined,
    async check(channel, signal) {
      signal.throwIfAborted();
      if (fail) throw new Error('Example check failed');
      const current = lastReport.current;
      const version = exampleVersions[channel];
      lastReport.current = {
        ...current, channel, available: version === current.installed ? undefined : version, notes: t.notes,
      };
      return lastReport.current;
    },
    async run(action, release, signal, onReport) {
      signal.throwIfAborted();
      if (!grant || (action === 'install' && !release.available) || (action === 'rollback' && !lastReport.current.rollbackAvailable)) throw new Error('Example denied');
      const current = lastReport.current;
      let report: UpdateReport = { ...current, maintenance: true,
        stages: action === 'install' ? {} : { ...current.stages, rollback: { status: 'pending' } } };
      const steps: UpdateStep[] = action === 'install' ? ['download', 'verification', 'backup', 'installation', 'health'] : ['rollback', 'health'];
      for (const step of steps) {
        report = { ...report, stages: { ...report.stages, [step]: { status: 'running', progress: 40 } } };
        onReport(report);
        await new Promise<void>((resolve) => window.setTimeout(resolve, 60));
        signal.throwIfAborted();
        if (fail) {
          lastReport.current = { ...report, maintenance: false, stages: { ...report.stages,
            [step]: { status: 'failed', reason: step === 'download' ? 'transport' : 'permission' } } };
          onReport(lastReport.current);
          throw new Error('Example operation failed');
        }
        report = { ...report, stages: { ...report.stages, [step]: { status: 'passed', progress: 100 } } };
        onReport(report);
      }
      const installed = action === 'install' ? release.available! : previous.current;
      previous.current = release.installed;
      lastReport.current = {
        ...report, installed, maintenance: false, rollbackAvailable: action === 'install',
        available: action === 'rollback' ? release.installed : undefined,
        history: [{ id: `example-${report.history.length + 1}`, version: installed, action,
          recordedAt: new Date(Date.UTC(2025, 5, report.history.length + 1)).toISOString() }, ...report.history],
      };
      return lastReport.current;
    },
  };

  return <div className="nx-update-center">
    <p className="description">{t.description}</p>
    <div className="nx-chart-controls">
      <label><input type="checkbox" checked={grant} onChange={(event) => setGrant(event.target.checked)} /> {t.grant}</label>
      <label><input type="checkbox" checked={fail} onChange={(event) => setFail(event.target.checked)} /> {t.fail}</label>
    </div>
    <UpdateCenter locale={locale} initial={first} source={source} />
  </div>;
}
