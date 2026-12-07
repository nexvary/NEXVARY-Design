import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { runLocalDiagnostics } from '../packages/security-engine/engine.mjs';
import { scheduleDiagnostic } from '../packages/security-engine/scheduler.mjs';

function publicBlob(byte) {
  const type = Buffer.from('ssh-ed25519');
  const size = Buffer.alloc(4);
  size.writeUInt32BE(type.length);
  return Buffer.concat([size, type, Buffer.from([0, 0, 0, 32]), Buffer.alloc(32, byte)]);
}

test('authorized SSH baseline compares public fingerprints and exports only aggregate, redacted evidence', async () => {
  const sample = publicBlob(5);
  const known = 'SHA256:' + createHash('sha256').update(sample).digest('base64').replace(/=+$/, '');
  const baseline = [known];
  const io = {
    home: () => '/fixture/home',
    lstat: async (path) => ({ isDirectory: () => path.endsWith('.ssh'), isFile: () => path.endsWith('authorized_keys'), isSymbolicLink: () => false, mode: 0o600 }),
    read: async (path) => {
      assert.equal(path, '/fixture/home/.ssh/authorized_keys');
      return `from="fixture.local" ssh-ed25519 ${sample.toString('base64')} private-fixture-comment\nssh-ed25519 ${publicBlob(7).toString('base64')}\ninvalid line`;
    },
  };
  const report = await runLocalDiagnostics({ preset: 'ssh-baseline', authorized: true, baseline, io });
  assert.equal(report.checks[0].status, 'review');
  assert.deepEqual(report.checks[0].evidence, {
    directoriesWritableByOthers: false, keyFileWritableByOthers: false, compared: 2, added: 1, missing: 0, unparsed: 1,
  });
  assert.doesNotMatch(JSON.stringify(report), /private-fixture-comment|SHA256:|authorized_keys/);
  await assert.rejects(runLocalDiagnostics({ preset: 'ssh-baseline', authorized: true, baseline: ['unsafe-fingerprint'], io }), /baseline/);
});

test('persistence checks use approved artifacts, hash exact bytes and never return service content', async () => {
  const sample = Buffer.from([0xff, 0xf0, 0x02]);
  const digest = createHash('sha256').update(sample).digest('hex');
  const readBytes = async (path) => {
    if (path === '/etc/crontab') return sample;
    if (path === '/etc/rc.local') return Buffer.from('fixture content changed');
    throw Object.assign(new Error('fixture unavailable'), { code: 'EACCES' });
  };
  const report = await runLocalDiagnostics({ preset: 'persistence-baseline', authorized: true,
    baseline: { scheduler: digest, 'legacy-startup': null, 'ssh-server': digest }, io: { readBytes } });
  assert.equal(report.checks[0].status, 'review');
  assert.deepEqual(report.checks[0].evidence, { compared: 2, changed: 1, unavailable: 1 });
  assert.doesNotMatch(JSON.stringify(report), /fixture content|\/etc\//);
  await assert.rejects(runLocalDiagnostics({ preset: 'persistence-baseline', authorized: true,
    baseline: { '/etc/fixture-unauthorized': digest }, io: { readBytes } }), /Invalid persistence baseline/);
});

test('memory indicator checks allow only map metadata, distinguish heuristic review and honor cancellation', async () => {
  const valid = '400000-401000 r-xp 00000000 00:00 0 /test/fake (deleted)\n500000-501000 r-xp 00000000 00:00 0\n600000-601000 r-xp 00000000 00:00 0 [vdso]';
  const outcome = await runLocalDiagnostics({ preset: 'memory-indicators', authorized: true, io: { read: async (path) => {
    assert.equal(path, '/proc/self/maps');
    return valid;
  } } });
  assert.deepEqual(outcome.checks[0], { id: 'memory-indicators', status: 'review', severity: 'Low', confidence: 'bounded',
    evidence: { executableAnonymous: 1, executableDeleted: 1 } });
  assert.doesNotMatch(JSON.stringify(outcome), /fake|400000/);
  const controller = new AbortController();
  let signalPassed;
  const running = runLocalDiagnostics({ preset: 'memory-indicators', authorized: true, signal: controller.signal, io: {
    read: (_path, signal) => {
      signalPassed = signal;
      return new Promise(() => {});
    },
  } });
  controller.abort();
  assert.equal((await running).checks[0].status, 'canceled');
  assert.ok(signalPassed.aborted);
});

test('local scheduling requires authorization, bounds repetitions and emits sanitized review notices', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const options = { authorized: true, preset: 'accounts', everyMs: 60_000, runs: 1,
    io: { read: async () => 'root:x:0:0::/root:/bin/bash\nfixture:x:0:1::/home:/bin/sh' } };
  assert.throws(() => scheduleDiagnostic({ ...options, authorized: false }), /policy/);
  assert.throws(() => scheduleDiagnostic({ ...options, everyMs: 1 }), /policy/);
  assert.throws(() => scheduleDiagnostic({ ...options, runs: 1500 }), /policy/);
  const alerts = [];
  const schedule = scheduleDiagnostic({ ...options, onAlert: (value) => alerts.push(value) });
  t.mock.timers.tick(60_000);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(alerts, [{ preset: 'accounts', checks: [{ id: 'accounts', severity: 'Medium' }] }]);
  assert.equal(schedule.remaining, 0);
  schedule.stop();
  t.mock.timers.tick(60_000);
  assert.equal(alerts.length, 1);
});

test('SSH baseline compares approved effective controls and UID-zero counts without exposing the inputs', async () => {
  const expected = { fingerprints: [], policy: { permitrootlogin: 'no', passwordauthentication: 'no', strictmodes: 'yes' },
    accounts: { uidZeroUsers: ['root', 'expected'] },
    snapshot: 'permitrootlogin prohibit-password\npasswordauthentication no\nallowusers synthetic-owner\n' };
  const io = {
    home: () => '/fixture/home',
    uid: () => 123,
    lstat: async (path) => ({ mode: path.endsWith('authorized_keys') ? 0o600 : 0o700,
      uid: path.endsWith('authorized_keys') ? 456 : 123, isDirectory: () => path.endsWith('.ssh'), isFile: () => path.endsWith('authorized_keys'), isSymbolicLink: () => false }),
    read: async (path) => {
      if (path === '/etc/passwd') return 'root:x:0:0::/root:/bin/sh\nsecond:x:0:0::/other:/bin/sh';
      assert.equal(path, '/fixture/home/.ssh/authorized_keys');
      return '';
    },
  };
  const report = await runLocalDiagnostics({ preset: 'ssh-baseline', authorized: true, baseline: expected, io });
  assert.equal(report.checks[0].status, 'review');
  assert.deepEqual(report.checks[0].evidence, {
    directoriesWritableByOthers: false, keyFileWritableByOthers: false, compared: 0, added: 0, missing: 0,
    unparsed: 0, policyMissing: 1, policyChanged: 1, policyCompared: 2, uidZeroCount: 2, accountCoverageIncomplete: false,
    unexpectedUidZeroCount: 1, missingUidZeroCount: 1, unexpectedSshOwner: true,
  });
  assert.doesNotMatch(JSON.stringify(report), /synthetic-owner|prohibit-password|\/fixture\/|\/other|passwordauthentication/);
  await assert.rejects(runLocalDiagnostics({ preset: 'ssh-baseline', authorized: true, io,
    baseline: { ...expected, snapshot: 'passwordauthentication no\npasswordauthentication yes' } }), /Invalid effective/);
});
