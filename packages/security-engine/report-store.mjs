import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, open, readdir, realpath, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import catalog from '../security-diagnostics/catalog.json' with { type: 'json' };

const reportLimit = 16_384;
const tenantId = /^[a-z][a-z0-9-]{0,62}$/;
const reportId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const evidenceKeys = new Set([
  'directoriesWritableByOthers', 'keyFileWritableByOthers', 'uidZeroCount', 'tcpListenerCount', 'oneMinuteLoad',
  'policyChanged', 'policyMissing', 'policyCompared', 'accountCoverageIncomplete',
  'unexpectedUidZeroCount', 'missingUidZeroCount', 'unexpectedSshOwner',
  'unexpectedTcpPortCount', 'ruleCount', 'configuredTlsCertificates', 'invalidTlsCertificates',
  'expiredTlsCertificates', 'expiringTlsCertificates', 'notYetValidTlsCertificates', 'coverageIncomplete',
  'observedPrivileges', 'deniedFiles', 'observedServices', 'observedScheduledTasks',
  'legacyTlsEnabled', 'malwareIndicators', 'unavailableScans',
  'uptimeSeconds', 'availableMemoryPercent', 'loadAboveBaseline', 'memoryBelowBaseline', 'compared', 'added', 'missing', 'unparsed', 'changed', 'unavailable', 'executableAnonymous', 'executableDeleted',
]);
const checks = new Set(['ssh', 'accounts', 'network', 'runtime', ...catalog.categories.map(({ id }) => id)]);
const statuses = new Set(['completed', 'review', 'denied', 'unavailable', 'timed-out', 'canceled']);
const levels = new Set(['Unknown', 'Informational', 'Low', 'Medium', 'High', 'Critical']);

function sanitized(report) {
  if (!report || !Array.isArray(report.checks) || report.checks.length > checks.size ||
    !Number.isFinite(report.durationMs) || report.durationMs < 0) throw new Error('Malformed diagnostic report.');
  const clean = report.checks.map(({ id, status, severity, confidence, evidence }) => {
    if (!checks.has(id) || !statuses.has(status) || !levels.has(severity) ||
      !['bounded', 'unknown'].includes(confidence) || !evidence || typeof evidence !== 'object' || Array.isArray(evidence)) {
      throw new Error('Malformed diagnostic record.');
    }
    return {
      id, status, severity, confidence,
      evidence: Object.fromEntries(Object.entries(evidence).filter(([name, value]) =>
        (evidenceKeys.has(name) && (typeof value === 'boolean' || Number.isFinite(value))) ||
        (name === 'inboundDefault' && ['deny', 'allow', 'unknown'].includes(value)))),
    };
  });
  return { schemaVersion: 1, durationMs: report.durationMs, checks: clean };
}

export async function createDiagnosticReportStore({ directory, key, retentionMs, clock = Date.now }) {
  if (!Buffer.isBuffer(key) || key.length !== 32 ||
    !Number.isSafeInteger(retentionMs) || retentionMs < 1 || retentionMs > 31 * 86400000) {
    throw new Error('A 32-byte encryption key and bounded retention are required.');
  }
  const root = resolve(directory);
  const metadata = await lstat(root);
  if (await realpath(root) !== root || !metadata.isDirectory() || metadata.isSymbolicLink() || (metadata.mode & 0o077) !== 0) {
    throw new Error('Report storage requires a private directory.');
  }
  const encryptionKey = Buffer.from(key);

  function prefix(tenant) {
    if (!tenantId.test(tenant)) throw new Error('Invalid tenant scope.');
    return createHmac('sha256', encryptionKey).update('report-store:' + tenant).digest('hex');
  }

  function path(tenant, id) {
    if (!reportId.test(id)) throw new Error('Invalid report ID.');
    return join(root, prefix(tenant) + '-' + id);
  }

  function aad(tenant, id) {
    return Buffer.from(JSON.stringify({ version: 1, tenant, id }));
  }

  async function discard(file) {
    await unlink(file).catch((error) => { if (error?.code !== 'ENOENT') throw error; });
  }

  async function read(tenant, id) {
    const file = path(tenant, id);
    let handle;
    try {
      handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    } catch (error) {
      if (error?.code === 'ENOENT') return undefined;
      throw new Error('Report unavailable.');
    }
    let payload;
    try {
      const stat = await handle.stat();
      if (!stat.isFile() || stat.size < 29 || stat.size > reportLimit + 28) throw new Error('Invalid encoding.');
      const data = Buffer.alloc(stat.size);
      const { bytesRead } = await handle.read(data, 0, data.length, 0);
      if (bytesRead !== data.length) throw new Error('Report truncated.');
      const decipher = createDecipheriv('aes-256-gcm', encryptionKey, data.subarray(0, 12));
      decipher.setAAD(aad(tenant, id));
      decipher.setAuthTag(data.subarray(12, 28));
      payload = JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8'));
    } catch {
      throw new Error('Report unavailable.');
    } finally {
      await handle.close();
    }
    if (payload.expires <= clock()) {
      await discard(file);
      return undefined;
    }
    return payload;
  }

  return Object.freeze({
    async put(tenant, report) {
      const id = randomUUID();
      const destination = path(tenant, id);
      const now = clock();
      const payload = Buffer.from(JSON.stringify({ id, createdAt: now, expires: now + retentionMs, report: sanitized(report) }));
      if (payload.length > reportLimit) throw new Error('Diagnostic report exceeded its storage limit.');
      const iv = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', encryptionKey, iv);
      cipher.setAAD(aad(tenant, id));
      const ciphertext = Buffer.concat([cipher.update(payload), cipher.final()]);
      const handle = await open(destination, 'wx', 0o600);
      try {
        await handle.writeFile(Buffer.concat([iv, cipher.getAuthTag(), ciphertext]));
        await handle.sync();
      } catch (error) {
        await discard(destination);
        throw error;
      } finally {
        await handle.close();
      }
      return id;
    },
    get: read,
    async list(tenant) {
      const scope = prefix(tenant) + '-';
      const files = (await readdir(root)).filter((name) => name.startsWith(scope) && reportId.test(name.slice(scope.length)));
      const records = [];
      for (const name of files) {
        const record = await read(tenant, name.slice(scope.length));
        if (record) records.push(record);
      }
      return records.sort((a, b) => b.createdAt - a.createdAt);
    },
    delete: (tenant, id) => discard(path(tenant, id)),
  });
}
