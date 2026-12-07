import { X509Certificate } from 'node:crypto';

const firewallPolicies = ['deny', 'allow', 'unknown'];
const MAX_TLS_CERTIFICATES = 16;
const MAX_CERTIFICATE_LENGTH = 12_000;
const MAX_RULES = 100_000;
const DAY = 86_400_000;

function portList(value) {
  return Array.isArray(value) && value.length <= 1024 &&
    value.every((port) => Number.isInteger(port) && port >= 1 && port <= 65_535);
}

export function validateNetworkBaseline(value) {
  if (!value || !portList(value.expectedTcpPorts)) throw new Error('Supply approved local TCP ports.');
  const { firewall, tlsCertificates } = value;
  if (firewall !== null && (!firewall || !firewallPolicies.includes(firewall.inboundDefault) ||
    !Number.isInteger(firewall.ruleCount) || firewall.ruleCount < 0 || firewall.ruleCount > MAX_RULES)) {
    throw new Error('Invalid local firewall snapshot.');
  }
  if (!Array.isArray(tlsCertificates) || tlsCertificates.length > MAX_TLS_CERTIFICATES ||
    tlsCertificates.some((pem) => typeof pem !== 'string' || pem.length > MAX_CERTIFICATE_LENGTH ||
      !/^-----BEGIN CERTIFICATE-----\r?\n(?:[a-z\d+/=]+\r?\n)+-----END CERTIFICATE-----\s*$/i.test(pem))) {
    throw new Error('Supply bounded public TLS certificates.');
  }
  return {
    expectedTcpPorts: new Set(value.expectedTcpPorts),
    firewall: firewall === null ? null : { inboundDefault: firewall.inboundDefault, ruleCount: firewall.ruleCount },
    tlsCertificates: [...tlsCertificates],
  };
}

export function reviewNetworkBaseline(baseline, observedPorts, now = Date.now()) {
  let invalidTlsCertificates = 0;
  let expiredTlsCertificates = 0;
  let expiringTlsCertificates = 0;
  let notYetValidTlsCertificates = 0;
  for (const pem of baseline.tlsCertificates) {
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
  const inboundDefault = baseline.firewall?.inboundDefault ?? 'unknown';
  const unexpectedTcpPortCount = [...observedPorts].filter((port) => !baseline.expectedTcpPorts.has(port)).length;
  const coverageIncomplete = inboundDefault === 'unknown' || baseline.tlsCertificates.length === 0;
  const review = coverageIncomplete || inboundDefault === 'allow' || unexpectedTcpPortCount > 0 ||
    invalidTlsCertificates > 0 || expiredTlsCertificates > 0 || expiringTlsCertificates > 0 || notYetValidTlsCertificates > 0;
  return { review, evidence: { unexpectedTcpPortCount, inboundDefault, ruleCount: baseline.firewall?.ruleCount ?? null,
    configuredTlsCertificates: baseline.tlsCertificates.length, invalidTlsCertificates, expiredTlsCertificates,
    expiringTlsCertificates, notYetValidTlsCertificates, coverageIncomplete } };
}
