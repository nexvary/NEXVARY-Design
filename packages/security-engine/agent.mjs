import { createServer } from 'node:https';
import { localPresetIds, runLocalDiagnostics } from './engine.mjs';

const route = '/v1/diagnostics';
const fingerprint = /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/;
const tenantName = /^[a-z][a-z0-9-]{0,62}$/;
const reportPath = /^\/v1\/reports\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/;

async function readPreset(request, signal) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    signal.throwIfAborted();
    size += chunk.byteLength;
    if (size > 512) return undefined;
    chunks.push(chunk);
  }
  const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
    Object.keys(data).length !== 1 || typeof data.preset !== 'string') return undefined;
  return data.preset;
}

function reply(response, status, body) {
  if (response.destroyed || response.writableEnded) return;
  const json = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(json);
}

export function createDiagnosticAgent({
  tls, identities, baselineFor = () => undefined, audit = () => {},
  io, reportStore, maxConcurrent = 1, timeoutMs = 5000,
}) {
  if (!tls?.ca || !tls.key || !tls.cert) throw new Error('Agent requires a private CA, certificate and key.');
  if (!Number.isInteger(maxConcurrent) || maxConcurrent < 1 || maxConcurrent > 8 ||
    !Number.isInteger(timeoutMs) || timeoutMs < 250 || timeoutMs > 8000) throw new Error('Invalid agent resource policy.');
  const clients = new Map();
  for (const [id, identity] of identities) {
    if (!fingerprint.test(id) || !tenantName.test(identity.tenant) || !Array.isArray(identity.presets) ||
      identity.presets.some((candidate) => !localPresetIds.includes(candidate))) throw new Error('Invalid agent identity policy.');
    clients.set(id, {
      tenant: identity.tenant, presets: new Set(identity.presets),
      readReports: identity.readReports === true, deleteReports: identity.deleteReports === true,
    });
  }
  let active = 0;
  const server = createServer({ ...tls, minVersion: 'TLSv1.2', requestCert: true, rejectUnauthorized: true }, (request, response) => {
    const identity = request.socket.authorized && clients.get(request.socket.getPeerCertificate().fingerprint256);
    const reportMatch = reportPath.exec(request.url ?? '');
    const history = (request.url === '/v1/reports' || reportMatch) && request.method === 'GET' && identity?.readReports;
    const deletion = reportMatch && request.method === 'DELETE' && identity?.deleteReports;
    const inspection = request.method === 'POST' && request.url === route && request.headers['content-type'] === 'application/json';
    if (!identity || (!inspection && !(reportStore && (history || deletion)))) {
      reply(response, 403, { state: 'denied' });
      return;
    }
    if (active >= maxConcurrent) { reply(response, 429, { state: 'busy' }); return; }

    active++;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
      reply(response, 408, { state: 'timed-out' });
      if (!request.complete) request.destroy();
    }, timeoutMs);
    const onClose = () => controller.abort();
    response.once('close', onClose);
    void (async () => {
      try {
        if (!inspection) {
          const id = reportMatch?.[1];
          if (deletion) {
            await reportStore.delete(identity.tenant, id);
            reply(response, 200, { state: 'deleted' });
          } else if (id) {
            const report = await reportStore.get(identity.tenant, id);
            reply(response, report ? 200 : 404, report ?? { state: 'unavailable' });
          } else {
            const entries = await reportStore.list(identity.tenant);
            reply(response, 200, { reports: entries.slice(0, 50).map(({ id, createdAt, expires }) => ({ id, createdAt, expires })) });
          }
          return;
        }
        const preset = await readPreset(request, controller.signal);
        if (!preset || !identity.presets.has(preset)) {
          reply(response, 403, { state: 'denied' });
          return;
        }
        const report = await runLocalDiagnostics({
          preset, authorized: true, io, signal: controller.signal,
          baseline: baselineFor(identity.tenant, preset),
        });
        if (!controller.signal.aborted) {
          const reportId = reportStore && await reportStore.put(identity.tenant, report);
          const body = { ...report, scope: 'agent', tenant: identity.tenant, reportId };
          const bounded = Buffer.byteLength(JSON.stringify(body)) <= 16_384;
          reply(response, bounded ? 200 : 422, bounded ? body : { state: 'unavailable' });
          audit({ tenant: identity.tenant, preset, result: bounded ? 'reported' : 'unavailable' });
        }
      } catch {
        reply(response, 400, { state: 'unavailable' });
      } finally {
        clearTimeout(timer);
        response.off('close', onClose);
        active--;
      }
    })();
  });
  server.headersTimeout = timeoutMs;
  server.requestTimeout = timeoutMs;
  server.maxHeadersCount = 32;
  return server;
}
