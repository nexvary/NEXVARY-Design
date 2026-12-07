import { createHash } from 'node:crypto';

export function categoryInputs(certificate) {
  const digest = createHash('sha256').update('fixture scheduled configuration').digest('hex');
  const health = { maxOneMinuteLoad: 2, minAvailableMemoryPercent: 10 };
  const privileges = [{ id: 'fixture-local', source: 'local-group' }, { id: 'fixture-admin', source: 'sudo' },
    { id: 'fixture-directory', source: 'directory-role' }];
  const services = [{ id: 'fixture-service', kind: 'service', enabled: true },
    { id: 'fixture-timer', kind: 'scheduled-task', enabled: false }];
  const software = [{ id: 'fixture-component', sha256: digest }];
  const baselines = new Map([
    ['system-health', health], ['ssh-baseline', []],
    ['privilege-review', { expected: privileges, observed: privileges }],
    ['file-permissions', { expected: [{ id: 'local-accounts', mode: 0o644, uid: 0 }] }],
    ['runtime-baseline', health], ['persistence-baseline', { scheduler: digest }],
    ['service-inventory', { expected: services, observed: services }],
    ['network-baseline', { expectedTcpPorts: [], firewall: { inboundDefault: 'deny', ruleCount: 2 }, tlsCertificates: [certificate] }],
    ['firewall-posture', { firewallExport: { nftables: [
      { chain: { family: 'inet', table: 'fixture-private', name: 'fixture-input', hook: 'input', policy: 'drop' } },
      { rule: { family: 'inet', table: 'fixture-private', chain: 'fixture-input' } },
    ] } }],
    ['tls-posture', { minimumProtocol: 'TLSv1.2', tlsCertificates: [certificate] }],
    ['software-integrity', { expected: software, observed: [{ ...software[0], scan: 'clear' }] }],
  ]);
  const snapshots = new Map([
    ['/etc/passwd', 'root:x:0:0::/nonexistent:/usr/sbin/nologin'],
    ['/proc/loadavg', '0.2 0.1 0.0 1/3 4'], ['/proc/uptime', '123.2 43.1'],
    ['/proc/meminfo', 'MemTotal:        20000 kB\nMemAvailable:    9000 kB'],
    ['/proc/self/maps', '1000-2000 r-xp 00000000 00:00 10 /fixture-image'],
    ['/proc/net/tcp', 'sl local_address rem_address st\n'],
    ['/proc/net/tcp6', 'sl local_address rem_address st\n'],
    ['/fixture-home/.ssh/authorized_keys', ''],
    ['/etc/crontab', 'fixture scheduled configuration'],
  ]);
  const io = {
    home: () => '/fixture-home',
    async read(file, signal) {
      signal?.throwIfAborted();
      if (!snapshots.has(file)) throw new Error('Unexpected fixture read');
      return snapshots.get(file);
    },
    async lstat(file) {
      const directory = file === '/fixture-home/.ssh';
      if (!directory && !snapshots.has(file)) throw Object.assign(new Error('Fixture file missing'), { code: 'ENOENT' });
      return { mode: file === '/etc/passwd' ? 0o644 : 0o600, uid: 0,
        isDirectory: () => directory, isFile: () => !directory, isSymbolicLink: () => false };
    },
  };
  return { io, baselines };
}
