import { baselinePresetIds, localInputs, localPresetIds, runLocalDiagnostics } from './engine.mjs';

try {
  const [authorization, preset, baselinePath, ...extra] = process.argv.slice(2);
  if (process.platform !== 'linux' || authorization !== '--authorized-local' || !localPresetIds.includes(preset)
    || extra.length || (baselinePresetIds.includes(preset) !== Boolean(baselinePath))) {
    throw new Error('Usage on an authorized Linux host: node packages/security-engine/cli.mjs --authorized-local <preset> [approved-baseline.json]');
  }
  const baseline = baselinePath ? JSON.parse(await localInputs.read(baselinePath)) : undefined;
  const report = await runLocalDiagnostics({ preset, authorized: true, baseline });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} catch {
  process.stderr.write('The requested local inspection or its approved configuration is unavailable.\n');
  process.exitCode = 1;
}
