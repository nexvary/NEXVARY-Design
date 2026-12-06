import { runLocalDiagnostics } from './engine.mjs';

try {
  const [authorization, preset, ...extra] = process.argv.slice(2);
  if (process.platform !== 'linux' || authorization !== '--authorized-local' || !preset || extra.length) {
    throw new Error('Usage on an authorized Linux host: node packages/security-engine/cli.mjs --authorized-local <quick|accounts|runtime|network|ssh>');
  }
  const report = await runLocalDiagnostics({ preset, authorized: true });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
