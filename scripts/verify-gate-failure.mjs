import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ESLint } from 'eslint';
import { check } from 'prettier';

const temporary = await mkdtemp(join(tmpdir(), 'nx-gate-fixtures-'));
try {
  const invalidType = join(temporary, 'invalid.ts');
  await writeFile(invalidType, "const expectedNumber: number = 'not a number';\nvoid expectedNumber;\n");
  const compiler = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit', '--strict', invalidType],
    { encoding: 'utf8' });
  if (compiler.status !== 2 || !compiler.stdout.includes('TS2322')) throw new Error('The expected TypeScript diagnostic was absent.');

  const [lint] = await new ESLint().lintText('debugger;\n', { filePath: 'tests/gate-fixture.mjs' });
  if (!lint.messages.some(({ ruleId, severity }) => ruleId === 'no-debugger' && severity === 2)) {
    throw new Error('The expected ESLint diagnostic was absent.');
  }
  if (await check('const x={a:1,b:2}', { parser: 'babel' })) throw new Error('The unformatted fixture unexpectedly passed.');

  const badSpacing = join(temporary, 'spacing.txt');
  await writeFile(badSpacing, 'value \n');
  const whitespace = spawnSync('git', ['diff', '--no-index', '--check', '/dev/null', badSpacing], { encoding: 'utf8' });
  if (!whitespace.status || !whitespace.stdout.includes('trailing whitespace')) {
    throw new Error('The expected source whitespace diagnostic was absent.');
  }

  const result = { typescript: 'TS2322', eslint: 'no-debugger', prettier: 'format mismatch', sourceDiff: 'trailing whitespace' };
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
} finally {
  await rm(temporary, { recursive: true, force: true });
}
