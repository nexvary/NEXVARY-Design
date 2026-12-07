import { constants } from 'node:fs';
import { open, lstat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { checkPersistence, memoryIndicators, parsePublicKeyFingerprints, validateBaseline } from './baselines.mjs';

import { reviewNetworkBaseline, validateNetworkBaseline } from './network-baseline.mjs';
import { inspectRuntimeBaseline, validateRuntimeBaseline } from './runtime-baseline.mjs';
import { approvedSnapshotPresetIds, inspectApprovedCategory } from './approved-categories.mjs';
import catalog from '../security-diagnostics/catalog.json' with { type: 'json' };

const MAX_BYTES = 256 * 1024;
const TIMEOUT_MS = 1500;
const fixedInputs = {
  accounts: ['/etc/passwd'],
  network: ['/proc/net/tcp', '/proc/net/tcp6'],
  runtime: ['/proc/loadavg', '/proc/uptime'],
};

const runPreset = new Map([
  ['quick', ['accounts', 'runtime', 'network', 'ssh']],
  ['accounts', ['accounts']], ['runtime', ['runtime']],
  ['network', ['network']], ['ssh', ['ssh']],
  ['ssh-baseline', ['ssh-baseline']], ['persistence-baseline', ['persistence-baseline']],
  ['memory-indicators', ['memory-indicators']], ['network-baseline', ['network-baseline']],
  ['runtime-baseline', ['runtime-baseline']],
  ...approvedSnapshotPresetIds.map((id) => [id, [id]]),
]);

async function boundedRead(path, signal, encoding = 'utf8') {
  signal?.throwIfAborted();
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stats = await handle.stat();
    if (!stats.isFile()) throw new Error('unsupported');
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let total = 0;
    while (total < buffer.length) {
      signal?.throwIfAborted();
      const { bytesRead } = await handle.read(buffer, total, buffer.length - total, null);
      if (!bytesRead) break;
      total += bytesRead;
    }
    if (total > MAX_BYTES) throw new Error('limit');
    return encoding === null ? buffer.subarray(0, total) : buffer.toString(encoding, 0, total);
  } finally {
    await handle.close();
  }
}

export const localInputs = { read: boundedRead, readBytes: (path, signal) => boundedRead(path, signal, null), lstat, home: homedir, uid: () => process.geteuid?.() };

function outcome(id, status, severity, evidence) {
  return { id, status, severity, confidence: status === 'review' || status === 'completed' ? 'bounded' : 'unknown', evidence };
}

function readUidZeroAccounts(contents) {
  const entries = contents.split('\n').filter(Boolean).map((line) => line.split(':'));
  if (!entries.length || entries.some((entry) => entry.length !== 7 || !entry[0] || !/^\d+$/.test(entry[2]))) return undefined;
  return entries.filter((entry) => Number(entry[2]) === 0).map(([name]) => name);
}

async function inspect(id, io, signal, baseline) {
  signal.throwIfAborted();
  if (approvedSnapshotPresetIds.includes(id)) {
    const result = await inspectApprovedCategory(id, baseline, io, signal);
    if (!result) return outcome(id, 'unavailable', 'Unknown', {});
    if (result.status) return outcome(id, result.status, 'Unknown', result.evidence);
    return outcome(id, result.review ? 'review' : 'completed', result.review ? 'Medium' : 'Informational', result.evidence);
  }
  if (id === 'persistence-baseline') {
    const evidence = await checkPersistence(baseline, io.readBytes ?? io.read, signal);
    if (evidence.unavailable && !evidence.compared) return outcome(id, 'unavailable', 'Unknown', evidence);
    const review = evidence.changed || evidence.unavailable;
    return outcome(id, review ? 'review' : 'completed', review ? 'Medium' : 'Informational', evidence);
  }
  if (id === 'runtime-baseline') {
    const result = await inspectRuntimeBaseline(baseline, io.read, signal);
    if (!result) return outcome(id, 'unavailable', 'Unknown', {});
    return outcome(id, result.review ? 'review' : 'completed', result.review ? 'Low' : 'Informational', result.evidence);
  }
  if (id === 'memory-indicators') {
    const evidence = memoryIndicators(await io.read('/proc/self/maps', signal));
    if (!evidence) return outcome(id, 'unavailable', 'Unknown', {});
    const review = evidence.executableAnonymous || evidence.executableDeleted;
    return outcome(id, review ? 'review' : 'completed', review ? 'Low' : 'Informational', evidence);
  }
  if (id === 'ssh' || id === 'ssh-baseline') {
    const base = join(io.home(), '.ssh');
    const directory = await io.lstat(base);
    if (!directory.isDirectory() || directory.isSymbolicLink()) return outcome(id, 'unavailable', 'Unknown', {});
    const file = await io.lstat(join(base, 'authorized_keys'));
    if (!file.isFile() || file.isSymbolicLink()) return outcome(id, 'unavailable', 'Unknown', {});
    const directoriesWritableByOthers = Boolean(directory.mode & 0o022);
    const keyFileWritableByOthers = Boolean(file.mode & 0o022);
    let review = directoriesWritableByOthers || keyFileWritableByOthers;
    const evidence = { directoriesWritableByOthers, keyFileWritableByOthers };
    if (id === 'ssh-baseline') {
      const keys = await io.read(join(base, 'authorized_keys'), signal);
      const { fingerprints, unparsed } = parsePublicKeyFingerprints(keys);
      const added = [...fingerprints].filter((fingerprint) => !baseline.fingerprints.has(fingerprint)).length;
      const missing = [...baseline.fingerprints].filter((fingerprint) => !fingerprints.has(fingerprint)).length;
      Object.assign(evidence, { compared: fingerprints.size, added, missing, unparsed });
      review ||= Boolean(added || missing || unparsed);
      if (baseline.configuration) {
        const accounts = readUidZeroAccounts(await io.read('/etc/passwd', signal));
        const { policyChanged, policyMissing } = baseline.configuration;
        const accountCoverageIncomplete = accounts === undefined;
        Object.assign(evidence, baseline.configuration, { accountCoverageIncomplete });
        if (accounts) {
          evidence.uidZeroCount = accounts.length;
          const expected = baseline.approvedAccounts;
          if (expected) {
            evidence.unexpectedUidZeroCount = accounts.filter((name) => !expected.has(name)).length;
            evidence.missingUidZeroCount = [...expected].filter((name) => !accounts.includes(name)).length;
            review ||= Boolean(evidence.unexpectedUidZeroCount || evidence.missingUidZeroCount);
          } else review ||= accounts.length !== 1;
        }
        const uid = io.uid?.();
        if (Number.isInteger(uid) && Number.isInteger(file.uid) && Number.isInteger(directory.uid)) {
          evidence.unexpectedSshOwner = file.uid !== uid || directory.uid !== uid;
          review ||= evidence.unexpectedSshOwner;
        }
        review ||= Boolean(policyChanged || policyMissing || accountCoverageIncomplete);
      }
    }
    return outcome(id, review ? 'review' : 'completed', review ? 'Medium' : 'Informational', evidence);
  }
  const inputs = fixedInputs[id === 'network-baseline' ? 'network' : id];
  const snapshot = await Promise.all(inputs.map((path) => io.read(path, signal)));
  if (id === 'accounts') {
    const users = readUidZeroAccounts(snapshot[0]);
    if (!users) return outcome(id, 'unavailable', 'Unknown', {});
    const uidZeroCount = users.length;
    return outcome(id, uidZeroCount !== 1 ? 'review' : 'completed', uidZeroCount !== 1 ? 'Medium' : 'Informational', { uidZeroCount });
  }
  if (id === 'network' || id === 'network-baseline') {
    const tables = snapshot.map((table) => table.trim().split('\n'));
    if (tables.some(([heading]) => !heading?.includes('local_address'))) return outcome(id, 'unavailable', 'Unknown', {});
    const lines = tables.flatMap((table) => table.slice(1));
    if (lines.some((line) => !/^\s*\d+:\s+[0-9a-f]+:[0-9a-f]{4}\s+[0-9a-f]+:[0-9a-f]{4}\s+[0-9a-f]{2}(?:\s|$)/i.test(line))) {
      return outcome(id, 'unavailable', 'Unknown', {});
    }
    const listeners = lines.map((line) => line.trim().split(/\s+/)).filter((record) => record[3].toUpperCase() === '0A');
    const tcpListenerCount = listeners.length;
    if (id === 'network-baseline') {
      const ports = new Set(listeners.map((record) => Number.parseInt(record[1].split(':')[1], 16)));
      const { review, evidence } = reviewNetworkBaseline(baseline, ports);
      return outcome(id, review ? 'review' : 'completed', review ? 'Medium' : 'Informational', { tcpListenerCount, ...evidence });
    }
    return outcome(id, 'completed', 'Informational', { tcpListenerCount });
  }
  const loadAverage = Number.parseFloat(snapshot[0]);
  const uptimeSeconds = Number.parseFloat(snapshot[1]);
  if (!Number.isFinite(loadAverage) || !Number.isFinite(uptimeSeconds) || loadAverage < 0 || uptimeSeconds < 0) {
    return outcome(id, 'unavailable', 'Unknown', {});
  }
  return outcome(id, 'completed', 'Informational', { oneMinuteLoad: loadAverage, uptimeSeconds: Math.floor(uptimeSeconds) });
}

async function boundedCheck(id, io, outerSignal, baseline) {
  const deadline = new AbortController();
  const effective = outerSignal ? AbortSignal.any([deadline.signal, outerSignal]) : deadline.signal;
  let timer;
  let abort;
  try {
    effective.throwIfAborted();
    const cancellation = new Promise((resolve) => {
      abort = () => resolve(outcome(id, outerSignal?.aborted ? 'canceled' : 'timed-out', 'Unknown', {}));
      effective.addEventListener('abort', abort, { once: true });
      timer = setTimeout(() => deadline.abort(), TIMEOUT_MS);
    });
    return await Promise.race([cancellation, inspect(id, io, effective, baseline)]);
  } catch (error) {
    const status = effective.aborted ? (outerSignal?.aborted ? 'canceled' : 'timed-out')
      : error?.code === 'EACCES' || error?.code === 'EPERM' ? 'denied' : 'unavailable';
    return outcome(id, status, 'Unknown', {});
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    if (abort) effective.removeEventListener('abort', abort);
  }
}

export const localPresetIds = Object.freeze([...runPreset.keys()]);
export const baselinePresetIds = Object.freeze(catalog.categories.filter(({ baseline }) => baseline).map(({ id }) => id));

export async function runLocalDiagnostics({ preset, authorized, io = localInputs, signal, baseline: configuredBaseline }) {
  if (authorized !== true) throw new Error('Local scope authorization required.');
  if (!runPreset.has(preset)) throw new Error('Operation is not available in this local runner.');
  const validate = preset === 'network-baseline' ? validateNetworkBaseline
    : preset === 'runtime-baseline' ? validateRuntimeBaseline
      : (value) => validateBaseline(preset, value);
  const snapshot = approvedSnapshotPresetIds.includes(preset);
  const baseline = snapshot ? configuredBaseline : validate(configuredBaseline);
  const startedAtMs = Date.now();
  const validatedIds = runPreset.get(preset);
  const checks = [];
  for (const id of validatedIds) {
    checks.push(await boundedCheck(id, io, signal, baseline));
    if (signal?.aborted) break;
  }
  return {
    schemaVersion: 1, scope: 'authorized-local-host', preset,
    startedAt: new Date(startedAtMs).toISOString(), durationMs: Date.now() - startedAtMs, checks,
  };
}
