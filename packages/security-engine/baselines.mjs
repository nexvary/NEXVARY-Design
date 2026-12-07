import { createHash } from 'node:crypto';

const keyTypes = /^(?:ssh-(?:ed25519|rsa)|ecdsa-sha2-nistp(?:256|384|521)|sk-(?:ssh-ed25519|ecdsa-sha2-nistp256)@openssh\.com)$/;
const baselineFingerprint = /^SHA256:[\w+/]{43}$/;
const sha256 = /^[a-f\d]{64}$/;

export const persistenceInputs = new Map([
  ['scheduler', '/etc/crontab'],
  ['legacy-startup', '/etc/rc.local'],
  ['ssh-server', '/etc/ssh/sshd_config'],
]);

export function parsePublicKeyFingerprints(contents) {
  const fingerprints = new Set();
  let unparsed = 0;
  for (const line of contents.split(/\r?\n/)) {
    const text = line.trim();
    if (!text || text.startsWith('#')) continue;
    const tokens = text.match(/(?:[^\s"]|"(?:[^"\\]|\\.)*")+/g) ?? [];
    const typeIndex = keyTypes.test(tokens[0] ?? '') ? 0 : 1;
    const algorithm = tokens[typeIndex];
    const field = tokens[typeIndex + 1];
    if (!keyTypes.test(algorithm ?? '') || !/^[a-z\d+/]+={0,2}$/i.test(field ?? '')) {
      unparsed++;
      continue;
    }
    const key = Buffer.from(field, 'base64');
    const label = Buffer.from(algorithm);
    if (key.length <= 4 + label.length || key.readUInt32BE(0) !== label.length ||
      !label.equals(key.subarray(4, 4 + label.length)) ||
      key.toString('base64').replace(/=+$/, '') !== field.replace(/=+$/, '')) {
      unparsed++;
      continue;
    }
    fingerprints.add('SHA256:' + createHash('sha256').update(key).digest('base64').replace(/=+$/, ''));
  }
  return { fingerprints, unparsed };
}

export function validateBaseline(preset, value) {
  if (preset !== 'ssh-baseline' && preset !== 'persistence-baseline') return undefined;
  if (preset === 'ssh-baseline') {
    if (!Array.isArray(value) || value.length > 1024 || value.some((item) => typeof item !== 'string' || !baselineFingerprint.test(item))) {
      throw new Error('Supply an approved SSH SHA-256 fingerprint baseline.');
    }
    return new Set(value);
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Supply an approved persistence baseline.');
  const entries = Object.entries(value);
  if (!entries.length || entries.some(([name, digest]) => !persistenceInputs.has(name) ||
    (digest !== null && (typeof digest !== 'string' || !sha256.test(digest))))) {
    throw new Error('Invalid persistence baseline.');
  }
  return new Map(entries);
}

export async function checkPersistence(baseline, read, signal) {
  let changed = 0;
  let unavailable = 0;
  for (const [name, expected] of baseline) {
    signal.throwIfAborted();
    let actual;
    try {
      actual = createHash('sha256').update(await read(persistenceInputs.get(name), signal)).digest('hex');
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        unavailable++;
        continue;
      }
      actual = null;
    }
    if (actual !== expected) changed++;
  }
  return { compared: baseline.size - unavailable, changed, unavailable };
}

export function memoryIndicators(snapshot) {
  let executableAnonymous = 0;
  let executableDeleted = 0;
  let parsed = 0;
  const rows = snapshot.trim().split('\n');
  for (const row of rows) {
    const entry = /^(?:[a-f\d]+-[a-f\d]+)\s+([r-][w-][x-][sp])\s+[a-f\d]+\s+[a-f\d]+:[a-f\d]+\s+\d+\s*(.*)$/i.exec(row);
    if (!entry) continue;
    parsed++;
    if (entry[1][2] !== 'x') continue;
    if (!entry[2] || entry[2].startsWith('[anon:')) executableAnonymous++;
    if (entry[2].endsWith(' (deleted)')) executableDeleted++;
  }
  if (!parsed || parsed !== rows.length) return undefined;
  return { executableAnonymous, executableDeleted };
}
