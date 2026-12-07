import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runLocalDiagnostics } from '../packages/security-engine/engine.mjs';

const fakeHost = {
  '/etc/passwd': 'demo-super:x:0:0:Fake name:/synthetic/home:/bin/false\nowner-demo:x:1000:1000:Fake user:/synthetic/owner:/bin/false\n',
  '/proc/loadavg': '0.63 0.42 0.51 1/15 42',
  '/proc/uptime': '101.25 1029.93',
  '/proc/net/tcp': ' sl local_address rem_address st\n 0: 0100007F:1F90 00000000:0000 0A\n',
  '/proc/net/tcp6': ' sl local_address rem_address st\n',
};

function fixture(append = {}) {
  return {
    home: () => '/synthetic/current',
    read: async (path) => {
      assert.ok(path in fakeHost);
      return fakeHost[path];
    },
    lstat: async (path) => ({
      mode: path.endsWith('authorized_keys') ? 0o622 : 0o700,
      isSymbolicLink: () => false, isFile: () => path.endsWith('authorized_keys'),
      isDirectory: () => path.endsWith('.ssh'),
    }),
    ...append,
  };
}

test('rejects missing scope approval, unknown presets and shell text before reading anything', async () => {
  const io = fixture({ read: async () => assert.fail('unexpected read') });
  await assert.rejects(runLocalDiagnostics({ preset: 'quick', authorized: false, io }), /authorization required/);
  await assert.rejects(runLocalDiagnostics({ preset: 'comprehensive', authorized: true, io }), /not available/);
  await assert.rejects(runLocalDiagnostics({ preset: 'sh -c echo example', authorized: true, io }), /not available/);
});

test('quick returns bounded redacted evidence from a simulated authorized local host', async () => {
  const report = await runLocalDiagnostics({ preset: 'quick', authorized: true, io: fixture() });
  assert.equal(report.scope, 'authorized-local-host');
  assert.deepEqual(report.checks.map(({ id, status }) => [id, status]), [
    ['accounts', 'completed'], ['runtime', 'completed'], ['network', 'completed'], ['ssh', 'review'],
  ]);
  assert.deepEqual(report.checks[2].evidence, { tcpListenerCount: 1 });
  assert.equal(report.checks[3].evidence.keyFileWritableByOthers, true);
  assert.doesNotMatch(JSON.stringify(report), /synthetic\/|demo-super|0100007F|1F90|authorized_keys/);
});

test('unavailable and denied inputs are never shown as completed or expose errors', async () => {
  const denied = fixture({ read: async () => { throw Object.assign(new Error('fictional sensitive path'), { code: 'EACCES' }); } });
  const report = await runLocalDiagnostics({ preset: 'accounts', authorized: true, io: denied });
  assert.equal(report.checks[0].status, 'denied');
  assert.doesNotMatch(JSON.stringify(report), /sensitive/);
  const invalid = fixture({ read: async () => 'unrecognized table;' });
  const network = await runLocalDiagnostics({ preset: 'network', authorized: true, io: invalid });
  assert.equal(network.checks[0].status, 'unavailable');
});

test('deadline produces timed-out status rather than a clean result', async () => {
  const hanging = fixture({ read: () => new Promise(() => {}) });
  const report = await runLocalDiagnostics({ preset: 'runtime', authorized: true, io: hanging });
  assert.equal(report.checks[0].status, 'timed-out');
});

test('bounded file reads reject symbolic links and oversized fixtures', async () => {
  const { mkdtemp, rm, symlink, writeFile } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { localInputs } = await import('../packages/security-engine/engine.mjs');
  const folder = await mkdtemp(join(tmpdir(), 'nx-engine-input-'));
  try {
    const file = join(folder, 'fixture');
    const alias = join(folder, 'alias');
    await writeFile(file, 'synthetic');
    await symlink(file, alias);
    assert.equal(await localInputs.read(file), 'synthetic');
    await assert.rejects(localInputs.read(alias));
    await writeFile(file, Buffer.alloc(257 * 1024));
    await assert.rejects(localInputs.read(file), /limit/);
  } finally {
    await rm(folder, { recursive: true });
  }
});
