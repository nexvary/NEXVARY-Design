import { validateBaseline } from './baselines.mjs';
import { localPresetIds, runLocalDiagnostics } from './engine.mjs';

export function scheduleDiagnostic({ authorized, preset, baseline, everyMs, runs, io, onReport = () => {}, onAlert = () => {} }) {
  if (authorized !== true || !localPresetIds.includes(preset) ||
    !Number.isInteger(everyMs) || everyMs < 60_000 || everyMs > 86_400_000 ||
    !Number.isInteger(runs) || runs < 1 || runs > 1440) throw new Error('Invalid local schedule policy.');
  validateBaseline(preset, baseline);
  const controller = new AbortController();
  let remaining = runs;
  let timer;
  async function tick() {
    if (controller.signal.aborted) return;
    try {
      const report = await runLocalDiagnostics({ authorized: true, preset, baseline, io, signal: controller.signal });
      if (controller.signal.aborted) return;
      onReport(report);
      const flagged = report.checks.filter(({ status }) => status === 'review');
      if (flagged.length) onAlert({ preset, checks: flagged.map(({ id, severity }) => ({ id, severity })) });
    } finally {
      remaining--;
      if (!controller.signal.aborted && remaining > 0) plan();
    }
  }
  function plan() {
    timer = setTimeout(() => { void tick().catch(() => {}); }, everyMs);
  }
  plan();
  return {
    stop() { controller.abort(); clearTimeout(timer); },
    get remaining() { return remaining; },
  };
}
