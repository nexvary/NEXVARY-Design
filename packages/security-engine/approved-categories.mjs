import { firewallSnapshot, publicCertificates, reviewCertificates } from './network-baseline.mjs';
import { inspectSystemHealth, validateRuntimeBaseline } from './runtime-baseline.mjs';

const maxInventory = 512;
const idPattern = /^[a-z0-9][a-z0-9_@.-]{0,95}$/i;
const sha256 = /^[a-f0-9]{64}$/i;
const filePaths = new Map([
  ['local-accounts', '/etc/passwd'],
  ['local-groups', '/etc/group'],
  ['scheduler', '/etc/crontab'],
  ['ssh-server', '/etc/ssh/sshd_config'],
]);
const protocols = ['TLSv1', 'TLSv1.1', 'TLSv1.2', 'TLSv1.3'];

function inventory(rows, normalize) {
  if (!Array.isArray(rows) || rows.length > maxInventory) return undefined;
  const result = new Map();
  for (const row of rows) {
    if (!row || typeof row.id !== 'string' || !idPattern.test(row.id) || result.has(row.id)) return undefined;
    const normalized = normalize(row);
    if (normalized === undefined) return undefined;
    result.set(row.id, normalized);
  }
  return result;
}

function compare(expected, observed, matches = (a, b) => a === b) {
  const evidence = { compared: 0, added: 0, missing: 0, changed: 0 };
  for (const [id, value] of expected) {
    if (!observed.has(id)) evidence.missing++;
    else {
      evidence.compared++;
      if (!matches(value, observed.get(id))) evidence.changed++;
    }
  }
  for (const id of observed.keys()) if (!expected.has(id)) evidence.added++;
  return evidence;
}

function withDifferences(evidence) {
  return { review: Boolean(evidence.added || evidence.missing || evidence.changed), evidence };
}

function privilegeReview(input) {
  const sources = ['local-group', 'sudo', 'directory-role'];
  const membership = (row) => {
    if (!sources.includes(row.source)) return undefined;
    return row.source;
  };
  const expected = inventory(input.expected, membership);
  const observed = inventory(input.observed, membership);
  if (!expected || !observed) return undefined;
  return withDifferences({ ...compare(expected, observed), observedPrivileges: observed.size });
}

async function filePermissions(input, io, signal) {
  const approved = inventory(input.expected, (row) =>
    filePaths.has(row.id) && Number.isInteger(row.mode) && row.mode >= 0 && row.mode <= 0o7777 &&
    Number.isSafeInteger(row.uid) && row.uid >= 0 ? { mode: row.mode, uid: row.uid } : undefined);
  if (!approved?.size) return undefined;
  const evidence = { compared: 0, missing: 0, changed: 0, deniedFiles: 0 };
  for (const [id, expected] of approved) {
    signal.throwIfAborted();
    try {
      const file = await io.lstat(filePaths.get(id));
      if (!file.isFile() || file.isSymbolicLink()) {
        evidence.changed++;
        continue;
      }
      evidence.compared++;
      if ((file.mode & 0o7777) !== expected.mode || file.uid !== expected.uid) evidence.changed++;
    } catch (error) {
      if (error?.code === 'ENOENT') evidence.missing++;
      else if (error?.code === 'EACCES' || error?.code === 'EPERM') evidence.deniedFiles++;
      else throw error;
    }
  }
  if (evidence.deniedFiles === approved.size) return { status: 'denied', evidence };
  return { review: Boolean(evidence.missing || evidence.changed || evidence.deniedFiles), evidence };
}

function serviceInventory(input) {
  const service = (row) => ['service', 'scheduled-task'].includes(row.kind) && typeof row.enabled === 'boolean'
    ? { kind: row.kind, enabled: row.enabled } : undefined;
  const expected = inventory(input.expected, service);
  const observed = inventory(input.observed, service);
  if (!expected || !observed) return undefined;
  return withDifferences({ ...compare(expected, observed, (a, b) => a.kind === b.kind && a.enabled === b.enabled),
    observedServices: [...observed.values()].filter((row) => row.kind === 'service').length,
    observedScheduledTasks: [...observed.values()].filter((row) => row.kind === 'scheduled-task').length });
}

function firewallPosture(input) {
  const configuration = firewallSnapshot(input);
  if (!configuration || configuration.inboundDefault === 'unknown') return undefined;
  return { review: configuration.inboundDefault === 'allow', evidence: configuration };
}

function tlsPosture(input) {
  const certificates = publicCertificates(input.tlsCertificates);
  const protocol = protocols.indexOf(input.minimumProtocol);
  if (!certificates.length || protocol < 0) return undefined;
  const { configuredTlsCertificates, ...validity } = reviewCertificates(certificates);
  const legacyTlsEnabled = protocol < protocols.indexOf('TLSv1.2');
  return { review: legacyTlsEnabled || Object.values(validity).some(Boolean),
    evidence: { configuredTlsCertificates, ...validity, legacyTlsEnabled } };
}

function softwareIntegrity(input) {
  const digest = (row) => typeof row.sha256 === 'string' && sha256.test(row.sha256) ? row.sha256.toLowerCase() : undefined;
  const expected = inventory(input.expected, digest);
  const observed = inventory(input.observed, (row) => {
    const hash = digest(row);
    if (hash && ['clear', 'indicator', 'unavailable'].includes(row.scan)) return { hash, scan: row.scan };
  });
  if (!expected?.size || !observed) return undefined;
  const comparison = compare(expected, observed, (a, b) => a === b.hash);
  const malwareIndicators = [...observed.values()].filter((row) => row.scan === 'indicator').length;
  const unavailableScans = [...observed.values()].filter((row) => row.scan === 'unavailable').length;
  const { review } = withDifferences(comparison);
  return { review: review || malwareIndicators > 0 || unavailableScans > 0,
    evidence: { ...comparison, malwareIndicators, unavailableScans } };
}

const inspections = new Map([
  ['system-health', (input, io, signal) => inspectSystemHealth(validateRuntimeBaseline(input), io.read, signal)],
  ['privilege-review', privilegeReview], ['file-permissions', filePermissions], ['service-inventory', serviceInventory],
  ['firewall-posture', firewallPosture], ['tls-posture', tlsPosture], ['software-integrity', softwareIntegrity],
]);

export const approvedSnapshotPresetIds = Object.freeze([...inspections.keys()]);

export function inspectApprovedCategory(id, input, io, signal) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  return inspections.get(id)(input, io, signal);
}
