import { Icon, type IconName } from './icon';

const icons = {
  overview: 'dashboard', command: 'shield', users: 'users', identity: 'fingerprint',
  sessions: 'device', audit: 'audit', content: 'file', languages: 'language',
  deployments: 'deploy', updates: 'package', rollback: 'restore', redirects: 'redirect',
  settings: 'settings', login: 'key', mfa: 'mfa', passkeys: 'fingerprint', password: 'lock',
  support: 'bell', work: 'folder', scanning: 'pulse', developer: 'info', diagnostics: 'terminal',
  components: 'layers', tables: 'table', charts: 'analytics', 'identity-preview': 'fingerprint',
  templates: 'dashboard', documentation: 'book', 'update-preview': 'package',
} as const satisfies Record<string, IconName>;

export type AdminIconName = keyof typeof icons;
export const adminIconNames = Object.keys(icons) as AdminIconName[];

export function AdminIcon({ name, size = 18 }: { name: AdminIconName; size?: number }) {
  return <Icon name={icons[name]} size={size} />;
}
