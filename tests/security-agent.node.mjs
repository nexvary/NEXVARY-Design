import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes, X509Certificate } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createDiagnosticAgent } from '../packages/security-engine/agent.mjs';
import { createDiagnosticReportStore } from '../packages/security-engine/report-store.mjs';

async function fixture(t) {
  const path = await mkdtemp(join(tmpdir(), 'nx-defensive-agent-'));
  t.after(() => rm(path, { recursive: true, force: true }));
  return path;
}

const sample = {
  durationMs: 12,
  untrusted: 'sensitive-fixture-value',
  checks: [{ id: 'accounts', status: 'review', severity: 'Medium', confidence: 'bounded',
    evidence: { uidZeroCount: 2, raw: 'sensitive-fixture-value' } }],
};

test('encrypted reports redact fields, isolate tenant history, detect tampering and apply retention', async (t) => {
  const directory = await fixture(t);
  let now = Date.now();
  const store = await createDiagnosticReportStore({ directory, key: randomBytes(32), retentionMs: 1000, clock: () => now });
  const report = await store.put('tenant-a', sample);
  assert.equal(await store.get('tenant-b', report), undefined);
  assert.deepEqual(await store.list('tenant-b'), []);
  const written = await store.get('tenant-a', report);
  assert.deepEqual(written.report.checks[0].evidence, { uidZeroCount: 2 });
  assert.doesNotMatch(JSON.stringify(written), /sensitive-fixture-value/);
  const [encrypted] = await readdir(directory);
  const sealed = await readFile(join(directory, encrypted));
  assert.doesNotMatch(sealed.toString('utf8'), /uidZeroCount|tenant-a/);
  sealed[sealed.length - 1] ^= 1;
  await writeFile(join(directory, encrypted), sealed);
  await assert.rejects(store.get('tenant-a', report), /Report unavailable/);
  await store.delete('tenant-b', report);
  assert.equal((await readdir(directory)).length, 1);
  await store.delete('tenant-a', report);
  const expiring = await store.put('tenant-a', sample);
  now += 1100;
  assert.equal(await store.get('tenant-a', expiring), undefined);
  assert.deepEqual(await readdir(directory), []);
});

test('mTLS accepts configured client scopes only and approvals bind execution and reports to the authenticated tenant', async (t) => {
  const path = await fixture(t);
  const openssl = (args) => execFileSync('openssl', args, { cwd: path, stdio: 'ignore' });
  openssl(['req', '-new', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes',
    '-subj', '/CN=NEXVARY test CA', '-keyout', 'ca.key', '-out', 'ca.crt', '-days', '1']);
  await writeFile(join(path, 'server.ext'), 'subjectAltName=IP:127.0.0.1\nextendedKeyUsage=serverAuth\n');
  await writeFile(join(path, 'client.ext'), 'extendedKeyUsage=clientAuth\n');
  async function cert(name, extension) {
    openssl(['req', '-new', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1',
      '-nodes', '-subj', '/CN=' + name, '-keyout', name + '.key', '-out', name + '.csr']);
    openssl(['x509', '-req', '-in', name + '.csr', '-CA', 'ca.crt', '-CAkey', 'ca.key', '-CAcreateserial',
      '-days', '1', '-out', name + '.crt', '-extfile', extension + '.ext']);
    return { key: await readFile(join(path, name + '.key')), cert: await readFile(join(path, name + '.crt')) };
  }
  const ca = await readFile(join(path, 'ca.crt'));
  const identity = ({ cert }) => new X509Certificate(cert).fingerprint256;
  const tls = await cert('agent', 'server');
  const clientA = await cert('north', 'client');
  const clientB = await cert('south', 'client');
  const unregistered = await cert('unregistered', 'client');
  const storage = join(path, 'protected');
  await mkdir(storage, { mode: 0o700 });
  const reportStore = await createDiagnosticReportStore({ directory: storage, key: randomBytes(32), retentionMs: 60_000 });
  let calls = 0;
  let pause;
  const visited = [];
  const agent = createDiagnosticAgent({
    tls: { ...tls, ca },
    identities: new Map([
      [identity(clientA), { tenant: 'north', presets: ['accounts', 'network-baseline'], readReports: true, deleteReports: true }],
      [identity(clientB), { tenant: 'south', presets: [], readReports: true }],
    ]),
    io: { read: async (file, signal) => {
      calls++;
      if (file === '/proc/net/tcp' || file === '/proc/net/tcp6') return 'sl local_address rem_address st\n';
      assert.equal(file, '/etc/passwd');
      if (pause) {
        pause.start();
        await new Promise((_, reject) => signal.addEventListener('abort', () => {
          pause.stop();
          reject(signal.reason);
        }, { once: true }));
      }
      return 'root:x:0:0::/root:/bin/bash';
    } },
    baselineFor: (tenant, preset) => tenant === 'north' && preset === 'network-baseline'
      ? { expectedTcpPorts: [], firewall: { inboundDefault: 'deny', ruleCount: 2 }, tlsCertificates: [tls.cert.toString()] }
      : undefined,
    reportStore, audit: (entry) => visited.push(entry),
  });
  await new Promise((done) => agent.listen(0, '127.0.0.1', done));
  t.after(() => new Promise((done) => agent.close(done)));
  const call = (client, method, route, value, signal) => new Promise((done, fail) => {
    const req = request({ host: '127.0.0.1', port: agent.address().port, path: route, method, ca, signal, ...client,
      headers: value === undefined ? {} : { 'Content-Type': 'application/json' } }, (response) => {
      let body = '';
      response.on('data', (data) => { body += data; });
      response.on('end', () => done({ status: response.statusCode, body: JSON.parse(body) }));
    });
    req.on('error', fail);
    req.end(value === undefined ? undefined : JSON.stringify(value));
  });
  await assert.rejects(call({}, 'POST', '/v1/diagnostics', { preset: 'accounts' }));
  assert.equal((await call(unregistered, 'POST', '/v1/diagnostics', { preset: 'accounts' })).status, 403);
  assert.equal((await call(clientB, 'POST', '/v1/diagnostics', { preset: 'accounts' })).status, 403);
  assert.equal((await call(clientA, 'POST', '/v1/diagnostics', { preset: 'accounts', arguments: 'invalid' })).status, 403);
  assert.equal(calls, 0);
  const result = await call(clientA, 'POST', '/v1/diagnostics', { preset: 'accounts' });
  assert.equal(result.status, 200);
  assert.equal(result.body.tenant, 'north');
  assert.equal(calls, 1);
  const url = '/v1/reports/' + result.body.reportId;
  assert.equal((await call(clientA, 'GET', url)).status, 200);
  assert.equal((await call(clientB, 'GET', url)).status, 404);
  assert.deepEqual((await call(clientB, 'GET', '/v1/reports')).body, { reports: [] });
  assert.equal((await call(clientB, 'DELETE', url)).status, 403);
  assert.equal((await call(clientA, 'DELETE', url)).status, 200);
  assert.equal((await call(clientA, 'GET', url)).status, 404);
  const posture = await call(clientA, 'POST', '/v1/diagnostics', { preset: 'network-baseline' });
  assert.equal(posture.status, 200);
  assert.equal(posture.body.checks[0].evidence.inboundDefault, 'deny');
  const postureUrl = '/v1/reports/' + posture.body.reportId;
  const stored = await call(clientA, 'GET', postureUrl);
  assert.equal(stored.body.report.checks[0].evidence.expiringTlsCertificates, 1);
  assert.equal((await call(clientB, 'POST', '/v1/diagnostics', { preset: 'network-baseline' })).status, 403);
  assert.equal((await call(clientB, 'GET', postureUrl)).status, 404);
  assert.doesNotMatch(JSON.stringify(stored.body), /CERTIFICATE|127\.0\.0\.1/);

  const started = Promise.withResolvers();
  const stopped = Promise.withResolvers();
  pause = { start: started.resolve, stop: stopped.resolve };
  const clientAbort = new AbortController();
  const interrupted = assert.rejects(call(clientA, 'POST', '/v1/diagnostics', { preset: 'accounts' }, clientAbort.signal));
  await started.promise;
  assert.equal((await call(clientA, 'POST', '/v1/diagnostics', { preset: 'accounts' })).status, 429);
  clientAbort.abort();
  await interrupted;
  await stopped.promise;
  assert.deepEqual(visited, [
    { tenant: 'north', preset: 'accounts', result: 'reported' },
    { tenant: 'north', preset: 'network-baseline', result: 'reported' },
  ]);
});
