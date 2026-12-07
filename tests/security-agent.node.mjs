import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes, X509Certificate } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer, request } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createDiagnosticAgent } from '../packages/security-engine/agent.mjs';
import { createDiagnosticReportStore } from '../packages/security-engine/report-store.mjs';
import { createScopedDiagnosticsService } from '../packages/security-engine/service.mjs';
import catalog from '../packages/security-diagnostics/catalog.json' with { type: 'json' };
import { categoryInputs } from './fixtures/diagnostic-categories.mjs';
import { connectDiagnostics } from '../packages/security-diagnostics/service-client.ts';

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
  const categories = catalog.categories.map(({ id }) => id);
  const categoryFixture = categoryInputs(tls.cert.toString());
  let calls = 0;
  let pause;
  const visited = [];
  const agent = createDiagnosticAgent({
    tls: { ...tls, ca },
    identities: new Map([
      [identity(clientA), { tenant: 'north', presets: ['accounts', ...categories], readReports: true, deleteReports: true }],
      [identity(clientB), { tenant: 'south', presets: [], readReports: true }],
    ]),
    io: { ...categoryFixture.io, read: async (file, signal) => {
      calls++;
      if (file === '/proc/net/tcp' || file === '/proc/net/tcp6') return 'sl local_address rem_address st\n';
      if (file !== '/etc/passwd') return categoryFixture.io.read(file, signal);
      if (pause) {
        pause.start();
        await new Promise((_, reject) => signal.addEventListener('abort', () => {
          pause.stop();
          reject(signal.reason);
        }, { once: true }));
      }
      return 'root:x:0:0::/root:/bin/bash';
    } },
    baselineFor: (tenant, preset) => tenant === 'north' ? categoryFixture.baselines.get(preset) : undefined,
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
  await assert.rejects(call({ ...clientA, ca: clientB.cert }, 'POST', '/v1/diagnostics', { preset: 'accounts' }));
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

  for (const id of categories) {
    const ran = await call(clientA, 'POST', '/v1/diagnostics', { preset: id });
    assert.equal(ran.status, 200, id);
    const [check] = ran.body.checks;
    assert.equal(check.id, id);
    assert.equal(check.status, ['network-baseline', 'tls-posture'].includes(id) ? 'review' : 'completed', id);
    const saved = await call(clientA, 'GET', '/v1/reports/' + ran.body.reportId);
    assert.deepEqual(saved.body.report.checks[0], check);
    assert.equal((await call(clientB, 'POST', '/v1/diagnostics', { preset: id })).status, 403);
  }

  const auth = new Map(['north', 'south'].map((tenant) => {
    const session = randomBytes(16).toString('hex');
    return [tenant, { session, csrf: randomBytes(16).toString('hex') }];
  }));
  const service = createScopedDiagnosticsService({
    authorize: ({ session, csrf }, input) => {
      const credentials = auth.get(input.organization);
      if (!credentials || credentials.session !== session || credentials.csrf !== csrf || input.workspace !== 'operations') return undefined;
      return { ...input, tenant: input.organization, local: ['accounts'], agent: input.organization === 'north' ? ['accounts'] : [] };
    },
    io: { read: async (file) => {
      assert.equal(file, '/etc/passwd');
      return 'root:x:0:0::/root:/bin/bash';
    } },
    async agentFor(tenant, signal) {
      if (tenant !== 'north' || (await call(clientA, 'GET', '/v1/reports', undefined, signal)).status !== 200) return undefined;
      return {
        async run(preset, cancellation) {
          const result = await call(clientA, 'POST', '/v1/diagnostics', { preset }, cancellation);
          if (result.status !== 200) throw new Error('Agent unavailable');
          return result.body;
        },
      };
    },
  });
  pause = undefined;
  const gateway = createServer(tls, async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/diagnostics' || req.headers['content-type'] !== 'application/json') {
      res.writeHead(403).end();
      return;
    }
    const cancellation = new AbortController();
    res.once('close', () => cancellation.abort());
    try {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4096) { res.writeHead(413).end(); return; }
      }
      const input = JSON.parse(body);
      const context = { session: req.headers.cookie?.replace(/^session=/, ''), csrf: req.headers['x-csrf-token'] };
      const operation = input.operation === 'capabilities' ? service.capabilities : input.operation === 'run' ? service.run : undefined;
      if (!operation) { res.writeHead(403).end(); return; }
      const result = await operation(context, input, cancellation.signal);
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(result));
    } catch (error) {
      if (!res.destroyed) res.writeHead(error.status ?? 400).end();
    }
  });
  await new Promise((done) => gateway.listen(0, '127.0.0.1', done));
  t.after(() => new Promise((done) => gateway.close(done)));
  const { signal } = new AbortController();
  function session(tenant) {
    const { session, csrf } = auth.get(tenant);
    const transport = (route, init) => new Promise((done, fail) => {
      const req = request({
        host: '127.0.0.1', port: gateway.address().port, path: route, method: init.method, signal: init.signal, ca,
        headers: { ...init.headers, Cookie: 'session=' + session },
      }, (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => done(new Response(Buffer.concat(chunks), { status: response.statusCode, headers: response.headers })));
      });
      req.on('error', fail);
      req.end(init.body);
    });
    return { csrf, transport };
  }
  const north = session('north');
  const south = session('south');
  const scope = { organization: 'north', workspace: 'operations' };
  const adapters = await connectDiagnostics('/diagnostics', scope, () => north.csrf, signal, north.transport);
  assert.deepEqual(adapters.map((entry) => entry.mode), ['local', 'agent']);
  for (const adapter of adapters) {
    const report = await adapter.run('accounts', signal);
    assert.equal(report.scope, adapter.mode);
    assert.equal(report.checks[0].evidence.uidZeroCount, 1);
    assert.equal(Object.hasOwn(report, 'tenant'), false);
    await assert.rejects(adapter.run('network-baseline', signal), /preset unavailable/);
  }
  await assert.rejects(connectDiagnostics('/diagnostics', scope, () => south.csrf, signal, south.transport), /unavailable/);
  await assert.rejects(connectDiagnostics('/diagnostics', { ...scope, workspace: 'foreign' }, () => north.csrf, signal, north.transport), /unavailable/);
  await assert.rejects(connectDiagnostics('/diagnostics', scope, () => 'wrong', signal, north.transport), /unavailable/);
  const limited = await connectDiagnostics('/diagnostics', { ...scope, organization: 'south' }, () => south.csrf, signal, south.transport);
  assert.deepEqual(limited.map((entry) => entry.mode), ['local']);

  const direct = (transport, csrf, input) => transport('/diagnostics', { method: 'POST', body: JSON.stringify(input),
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf } });
  const runInput = { ...scope, operation: 'run', mode: 'agent', preset: 'accounts' };
  assert.equal((await direct(south.transport, south.csrf, { ...runInput, organization: 'south' })).status, 403);
  assert.equal((await direct(north.transport, north.csrf, { ...runInput, preset: 'network-baseline' })).status, 403);
});
