import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import catalog from '../packages/security-diagnostics/catalog.json' with { type: 'json' };
import { localPresetIds, runLocalDiagnostics } from '../packages/security-engine/engine.mjs';
import { categoryInputs } from './fixtures/diagnostic-categories.mjs';

test('all twelve approved diagnostic categories execute and preserve incomplete or refused evidence', async (t) => {
  const temp = await mkdtemp(join(tmpdir(), 'nx-category-cert-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const certificate = execFileSync('openssl', ['req', '-new', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1',
    '-nodes', '-keyout', join(temp, 'key.pem'), '-subj', '/CN=fixture-private', '-days', '90'],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const { io, baselines } = categoryInputs(certificate);
  const expectedKeys = new Map([
    ['system-health', 'availableMemoryPercent'], ['ssh-baseline', 'compared'], ['privilege-review', 'observedPrivileges'],
    ['file-permissions', 'compared'], ['runtime-baseline', 'oneMinuteLoad'], ['memory-indicators', 'executableAnonymous'],
    ['persistence-baseline', 'compared'], ['service-inventory', 'observedScheduledTasks'], ['network-baseline', 'tcpListenerCount'],
    ['firewall-posture', 'ruleCount'], ['tls-posture', 'legacyTlsEnabled'], ['software-integrity', 'malwareIndicators'],
  ]);
  assert.deepEqual(catalog.categories.map(({ id }) => id), [...expectedKeys.keys()]);
  const unavailableIo = { ...io, read: async () => { throw new Error('Snapshot unavailable'); },
    lstat: async () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => true }) };
  for (const { id, en, ar } of catalog.categories) {
    await t.test(id, async () => {
      assert.ok(en && ar && localPresetIds.includes(id));
      const baseline = baselines.get(id);
      const { checks: [result] } = await runLocalDiagnostics({ preset: id, authorized: true, io, baseline });
      assert.equal(result.id, id);
      assert.equal(result.status, 'completed');
      assert.ok(Object.hasOwn(result.evidence, expectedKeys.get(id)));
      assert.doesNotMatch(JSON.stringify(result), /fixture-private|fixture-directory|fixture-component|fixture-service|BEGIN CERTIFICATE/);
      const usesSnapshot = ['privilege-review', 'service-inventory', 'firewall-posture', 'tls-posture', 'software-integrity'].includes(id);
      const { checks: [unavailable] } = await runLocalDiagnostics({ preset: id, authorized: true, io: unavailableIo,
        baseline: usesSnapshot ? undefined : baseline });
      assert.equal(unavailable.status, id === 'file-permissions' ? 'review' : 'unavailable');
      const cancellation = new AbortController();
      cancellation.abort();
      const { checks: [canceled] } = await runLocalDiagnostics({ preset: id, authorized: true, io, baseline, signal: cancellation.signal });
      assert.equal(canceled.status, 'canceled');
    });
  }

  await t.test('adverse and invalid snapshots remain distinguishable', async () => {
    const check = async (preset, baseline, inputs = io) =>
      (await runLocalDiagnostics({ preset, authorized: true, io: inputs, baseline })).checks[0];
    assert.deepEqual((await check('privilege-review', { ...baselines.get('privilege-review'), observed: [] })).evidence,
      { compared: 0, added: 0, missing: 3, changed: 0, observedPrivileges: 0 });
    const service = baselines.get('service-inventory');
    assert.equal((await check('service-inventory', { ...service,
      observed: service.observed.map((entry) => ({ ...entry, enabled: !entry.enabled })) })).evidence.changed, 2);
    assert.equal((await check('service-inventory', { ...service, observed: [...service.observed, ...service.observed] })).status, 'unavailable');
    const denied = { ...io, lstat: async () => { throw Object.assign(new Error('Fixture access denied'), { code: 'EACCES' }); } };
    assert.equal((await check('file-permissions', baselines.get('file-permissions'), denied)).status, 'denied');
    const file = await check('file-permissions', { expected: [{ id: '../fixture-file', mode: 0, uid: 0 }] }, denied);
    assert.equal(file.status, 'unavailable');
    assert.equal((await check('firewall-posture', { firewall: { inboundDefault: 'allow', ruleCount: 10 } })).status, 'review');
    assert.equal((await check('firewall-posture', { firewallExport: { nftables: [] } })).status, 'unavailable');
    assert.equal((await check('tls-posture', { ...baselines.get('tls-posture'), minimumProtocol: 'TLSv1.1' })).evidence.legacyTlsEnabled, true);
    const software = baselines.get('software-integrity');
    const drift = await check('software-integrity', { ...software,
      observed: [{ ...software.observed[0], sha256: 'a'.repeat(64), scan: 'indicator' }] });
    assert.equal(drift.status, 'review');
    assert.equal(drift.evidence.changed, 1);
    assert.equal(drift.evidence.malwareIndicators, 1);
    assert.doesNotMatch(JSON.stringify(drift), /a{64}|fixture-component/);
  });
});
