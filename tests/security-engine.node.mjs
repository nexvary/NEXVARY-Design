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

test('network baseline evaluates only local snapshots and public TLS validity without disclosing endpoint metadata', async () => {
  const { execFileSync } = await import('node:child_process');
  const { mkdtemp, readFile, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { reviewNetworkBaseline, validateNetworkBaseline } = await import('../packages/security-engine/network-baseline.mjs');
  const folder = await mkdtemp(join(tmpdir(), 'nx-tls-fixture-'));
  try {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-subj', '/CN=synthetic.invalid',
      '-days', '60', '-keyout', join(folder, 'key.pem'), '-out', join(folder, 'cert.pem')], { stdio: 'ignore' });
    const cert = await readFile(join(folder, 'cert.pem'), 'utf8');
    const baseline = { expectedTcpPorts: [8080], firewall: { inboundDefault: 'deny', ruleCount: 3 }, tlsCertificates: [cert] };
    const visited = [];
    const io = fixture({ read: async (path) => { visited.push(path); return fakeHost[path]; } });
    const inspect = (approved) => runLocalDiagnostics({ preset: 'network-baseline', authorized: true, io, baseline: approved });
    const report = await inspect(baseline);
    assert.equal(report.checks[0].status, 'completed');
    assert.deepEqual(visited.sort(), ['/proc/net/tcp', '/proc/net/tcp6']);
    assert.doesNotMatch(JSON.stringify(report), /synthetic\.invalid|CERTIFICATE|8080/);
    const unknown = await inspect({ ...baseline, expectedTcpPorts: [], firewall: null, tlsCertificates: [] });
    assert.equal(unknown.checks[0].status, 'review');
    assert.equal(unknown.checks[0].evidence.unexpectedTcpPortCount, 1);
    assert.equal(unknown.checks[0].evidence.coverageIncomplete, true);
    const exportInput = { nftables: [
      { metainfo: { json_schema_version: 1 } }, { table: { family: 'inet', name: 'fixture' } },
      { chain: { family: 'inet', table: 'fixture', name: 'input', hook: 'input', policy: 'drop' } },
      { chain: { family: 'inet', table: 'fixture', name: 'output', hook: 'output', policy: 'accept' } },
      { rule: { family: 'inet', table: 'fixture', chain: 'input', expr: [{ accept: null }] } },
      { rule: { family: 'inet', table: 'fixture', name: 'synthetic-ignored', chain: 'output' } },
    ] };
    const exported = await inspect({ expectedTcpPorts: [8080], firewallExport: exportInput, tlsCertificates: [cert] });
    assert.equal(exported.checks[0].status, 'completed');
    assert.equal(exported.checks[0].evidence.ruleCount, 1);
    assert.equal(exported.checks[0].evidence.inboundDefault, 'deny');
    assert.doesNotMatch(JSON.stringify(exported), /fixture|accept|drop/);
    await assert.rejects(inspect({ ...baseline, firewallExport: exportInput }), /one approved/);
    const partial = await inspect({ expectedTcpPorts: [8080], tlsCertificates: [cert], firewallExport: { nftables: [] } });
    assert.equal(partial.checks[0].status, 'review');
    assert.equal(partial.checks[0].evidence.inboundDefault, 'unknown');
    const config = validateNetworkBaseline(baseline);
    const days = (n) => Date.now() + n * 86_400_000;
    assert.equal(reviewNetworkBaseline(config, new Set([8080]), days(45)).evidence.expiringTlsCertificates, 1);
    assert.equal(reviewNetworkBaseline(config, new Set([8080]), days(61)).evidence.expiredTlsCertificates, 1);
    assert.equal(reviewNetworkBaseline(config, new Set([8080]), days(-1)).evidence.notYetValidTlsCertificates, 1);
    await assert.rejects(inspect({ ...baseline, tlsCertificates: ['-----BEGIN PRIVATE KEY-----'] }), /public TLS/);
  } finally { await rm(folder, { recursive: true, force: true }); }
});

test('runtime baseline reports independent aggregate load, memory and self-map indicators', async () => {
  const normal = {
    ...fakeHost, '/proc/meminfo': 'MemTotal:       4000 kB\nMemAvailable:   2000 kB\n',
    '/proc/self/maps': '7a00-7b00 r-xp 00000000 00:00 1 /private/ordinary\n',
  };
  const inspect = (snapshots) => runLocalDiagnostics({
    preset: 'runtime-baseline', authorized: true, baseline: { maxOneMinuteLoad: 1, minAvailableMemoryPercent: 20 },
    io: fixture({ read: async (file) => { assert.ok(file in snapshots); return snapshots[file]; } }),
  });
  const healthy = (await inspect(normal)).checks[0];
  assert.equal(healthy.status, 'completed');
  assert.equal(healthy.evidence.availableMemoryPercent, 50);
  const changed = (await inspect({
    ...normal, '/proc/loadavg': '2.1 1.8 1.2 1/2 5', '/proc/meminfo': 'MemTotal: 4000 kB\nMemAvailable: 400 kB\n',
    '/proc/self/maps': '7a00-7b00 r-xp 00000000 00:00 1 /private/example (deleted)\n',
  })).checks[0];
  assert.equal(changed.status, 'review');
  assert.equal(changed.evidence.loadAboveBaseline, true);
  assert.equal(changed.evidence.memoryBelowBaseline, true);
  assert.equal(changed.evidence.executableDeleted, 1);
  assert.doesNotMatch(JSON.stringify(changed), /private\/|7a00/);
  const single = (await inspect({ ...normal, '/proc/loadavg': '2.1 1.8 1.2 1/2 5' })).checks[0];
  assert.equal(single.status, 'review');
  assert.equal(single.confidence, 'bounded');
  assert.equal(single.evidence.loadAboveBaseline, true);
  assert.equal(single.evidence.memoryBelowBaseline, false);
  assert.equal(single.evidence.executableDeleted, 0);
  assert.doesNotMatch(JSON.stringify(single), /malware|compromise/);
  const unavailable = (await inspect({ ...normal, '/proc/meminfo': 'unrecognized' })).checks[0];
  assert.equal(unavailable.status, 'unavailable');
});
