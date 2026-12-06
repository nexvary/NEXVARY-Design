import { constants } from 'node:fs';
import { open, lstat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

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
]);

async function boundedRead(path) {
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stats = await handle.stat();
    if (!stats.isFile()) throw new Error('unsupported');
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let total = 0;
    while (total < buffer.length) {
      const { bytesRead } = await handle.read(buffer, total, buffer.length - total, null);
      if (!bytesRead) break;
      total += bytesRead;
    }
    if (total > MAX_BYTES) throw new Error('limit');
    return buffer.toString('utf8', 0, total);
  } finally {
    await handle.close();
  }
}

export const localInputs = { read: boundedRead, lstat, home: homedir };

function outcome(id, status, severity, evidence) {
  return { id, status, severity, confidence: status === 'review' || status === 'completed' ? 'bounded' : 'unknown', evidence };
}

async function inspect(id, io) {
  if (id === 'ssh') {
    const base = join(io.home(), '.ssh');
    const directory = await io.lstat(base);
    if (!directory.isDirectory() || directory.isSymbolicLink()) return outcome(id, 'unavailable', 'Unknown', {});
    const file = await io.lstat(join(base, 'authorized_keys'));
    if (!file.isFile() || file.isSymbolicLink()) return outcome(id, 'unavailable', 'Unknown', {});
    const directoriesWritableByOthers = Boolean(directory.mode & 0o022);
    const keyFileWritableByOthers = Boolean(file.mode & 0o022);
    const review = directoriesWritableByOthers || keyFileWritableByOthers;
    return outcome(id, review ? 'review' : 'completed', review ? 'Medium' : 'Informational', {
      directoriesWritableByOthers, keyFileWritableByOthers,
    });
  }
  const snapshot = await Promise.all(fixedInputs[id].map((path) => io.read(path)));
  if (id === 'accounts') {
    const entries = snapshot[0].split('\n').filter((line) => line.length > 0);
    if (!entries.length || entries.some((line) => line.split(':').length !== 7)) return outcome(id, 'unavailable', 'Unknown', {});
    const uidZeroCount = entries.filter((line) => line.split(':')[2] === '0').length;
    return outcome(id, uidZeroCount !== 1 ? 'review' : 'completed', uidZeroCount !== 1 ? 'Medium' : 'Informational', { uidZeroCount });
  }
  if (id === 'network') {
    const tables = snapshot.map((table) => table.trim().split('\n'));
    if (tables.some(([heading]) => !heading?.includes('local_address'))) return outcome(id, 'unavailable', 'Unknown', {});
    const lines = tables.flatMap((table) => table.slice(1));
    if (lines.some((line) => !/^\s*\d+:\s+[0-9a-f]+:[0-9a-f]+\s+[0-9a-f]+:[0-9a-f]+\s+[0-9a-f]{2}/i.test(line))) {
      return outcome(id, 'unavailable', 'Unknown', {});
    }
    const tcpListenerCount = lines.filter((line) => line.trim().split(/\s+/)[3] === '0A').length;
    return outcome(id, 'completed', 'Informational', { tcpListenerCount });
  }
  const loadAverage = Number.parseFloat(snapshot[0]);
  const uptimeSeconds = Number.parseFloat(snapshot[1]);
  if (!Number.isFinite(loadAverage) || !Number.isFinite(uptimeSeconds) || loadAverage < 0 || uptimeSeconds < 0) {
    return outcome(id, 'unavailable', 'Unknown', {});
  }
  return outcome(id, 'completed', 'Informational', { oneMinuteLoad: loadAverage, uptimeSeconds: Math.floor(uptimeSeconds) });
}

async function boundedCheck(id, io) {
  let timer;
  try {
    const inspection = inspect(id, io);
    const timeout = new Promise((resolve) => {
      timer = setTimeout(() => resolve(outcome(id, 'timed-out', 'Unknown', {})), TIMEOUT_MS);
    });
    return await Promise.race([inspection, timeout]);
  } catch (error) {
    const status = error?.code === 'EACCES' || error?.code === 'EPERM' ? 'denied' : 'unavailable';
    return outcome(id, status, 'Unknown', {});
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export async function runLocalDiagnostics({ preset, authorized, io = localInputs }) {
  if (authorized !== true) throw new Error('Local scope authorization required.');
  if (!runPreset.has(preset)) throw new Error('Operation is not available in this local runner.');
  const startedAtMs = Date.now();
  const validatedIds = runPreset.get(preset);
  const checks = [];
  for (const id of validatedIds) checks.push(await boundedCheck(id, io));
  return {
    schemaVersion: 1, scope: 'authorized-local-host', preset,
    startedAt: new Date(startedAtMs).toISOString(), durationMs: Date.now() - startedAtMs, checks,
  };
}
