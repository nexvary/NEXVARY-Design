import { X509Certificate } from 'node:crypto';

const firewallPolicies = ['deny', 'allow', 'unknown'];
const MAX_TLS_CERTIFICATES = 16;
const MAX_CERTIFICATE_LENGTH = 12_000;
const MAX_RULES = 100_000;
const DAY = 86_400_000;
const inputFamilies = new Set(['inet', 'ip', 'ip6']);

// Accept nftables' structured offline export. Ignore addresses, expressions
// and chain names in output; policies describe defaults only.
function summarizeNftables(value) {
  const rows = value?.nftables;
  if (!Array.isArray(rows) || rows.length > 10_000) throw new Error('Invalid local nftables export.');
  const chains = new Map();
  const chainId = ({ family, table, name, chain }) => JSON.stringify([family, table, name ?? chain]);
  for (const entry of rows) {
    if (!entry || typeof entry !== 'object') throw new Error('Invalid local nftables entry.');
    const { chain } = entry;
    if (!chain || chain.hook !== 'input' || !inputFamilies.has(chain.family)) continue;
    if (typeof chain.name !== 'string' || typeof chain.table !== 'string' ||
      !['accept', 'drop'].includes(chain.policy) || chains.has(chainId(chain))) {
      throw new Error('Invalid input-chain policy in nftables export.');
    }
    chains.set(chainId(chain), chain);
  }
  const input = [...chains.values()];
  const families = new Set(input.map((chain) => chain.family));
  const ruleCount = rows.filter((entry) => entry.rule && chains.has(chainId(entry.rule))).length;
  const completeAddressCoverage = families.has('inet') || (families.has('ip') && families.has('ip6'));
  const inboundDefault = input.some((chain) => chain.policy === 'accept') ? 'allow' :
    completeAddressCoverage ? 'deny' : 'unknown';
  return { inboundDefault, ruleCount };
}

function portList(value) {
  return Array.isArray(value) && value.length <= 1024 &&
    value.every((port) => Number.isInteger(port) && port >= 1 && port <= 65_535);
}

export function firewallSnapshot(value) {
  if (value.firewallExport !== undefined && value.firewall !== undefined) throw new Error('Supply one approved firewall input.');
  const firewall = value.firewallExport === undefined ? value.firewall : summarizeNftables(value.firewallExport);
  if (firewall === null) return null;
  if (!firewall || !firewallPolicies.includes(firewall.inboundDefault) ||
    !Number.isInteger(firewall.ruleCount) || firewall.ruleCount < 0 || firewall.ruleCount > MAX_RULES) {
    throw new Error('Invalid local firewall snapshot.');
  }
  return { inboundDefault: firewall.inboundDefault, ruleCount: firewall.ruleCount };
}

export function publicCertificates(tlsCertificates) {
  if (!Array.isArray(tlsCertificates) || tlsCertificates.length > MAX_TLS_CERTIFICATES ||
    tlsCertificates.some((pem) => typeof pem !== 'string' || pem.length > MAX_CERTIFICATE_LENGTH ||
      !/^-----BEGIN CERTIFICATE-----\r?\n(?:[a-z\d+/=]+\r?\n)+-----END CERTIFICATE-----\s*$/i.test(pem))) {
    throw new Error('Supply bounded public TLS certificates.');
  }
  return [...tlsCertificates];
}

export function validateNetworkBaseline(value) {
  if (!value || !portList(value.expectedTcpPorts)) throw new Error('Supply approved local TCP ports.');
  return {
    expectedTcpPorts: new Set(value.expectedTcpPorts),
    firewall: firewallSnapshot(value),
    tlsCertificates: publicCertificates(value.tlsCertificates),
  };
}

export function reviewCertificates(certificates, now = Date.now()) {
  let invalidTlsCertificates = 0;
  let expiredTlsCertificates = 0;
  let expiringTlsCertificates = 0;
  let notYetValidTlsCertificates = 0;
  for (const pem of certificates) {
    try {
      const certificate = new X509Certificate(pem);
      const end = certificate.validToDate.getTime();
      const start = certificate.validFromDate.getTime();
      if (!Number.isFinite(end) || !Number.isFinite(start) || end <= start) invalidTlsCertificates++;
      else if (end <= now) expiredTlsCertificates++;
      else if (start > now) notYetValidTlsCertificates++;
      else if (end <= now + 30 * DAY) expiringTlsCertificates++;
    } catch {
      invalidTlsCertificates++;
    }
  }
  return { configuredTlsCertificates: certificates.length, invalidTlsCertificates, expiredTlsCertificates,
    expiringTlsCertificates, notYetValidTlsCertificates };
}

export function reviewNetworkBaseline(baseline, observedPorts, now = Date.now()) {
  const certificates = reviewCertificates(baseline.tlsCertificates, now);
  const inboundDefault = baseline.firewall?.inboundDefault ?? 'unknown';
  const unexpectedTcpPortCount = [...observedPorts].filter((port) => !baseline.expectedTcpPorts.has(port)).length;
  const coverageIncomplete = inboundDefault === 'unknown' || baseline.tlsCertificates.length === 0;
  const review = coverageIncomplete || inboundDefault === 'allow' || unexpectedTcpPortCount > 0 ||
    Object.entries(certificates).some(([key, count]) => key !== 'configuredTlsCertificates' && count > 0);
  return { review, evidence: { unexpectedTcpPortCount, inboundDefault, ruleCount: baseline.firewall?.ruleCount ?? null,
    ...certificates, coverageIncomplete } };
}
