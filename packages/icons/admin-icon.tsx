import {
  Activity, Archive, ArrowRightLeft, Bell, Box, Command, FileText, Fingerprint,
  Globe2, Info, KeyRound, LayoutGrid, ScrollText, Settings, Shield, Smartphone,
  SquareTerminal, UploadCloud, Users,
} from 'lucide-react';

const icons = {
  overview: LayoutGrid, command: Shield, users: Users, identity: Fingerprint,
  sessions: Smartphone, audit: ScrollText, content: FileText, languages: Globe2,
  deployments: UploadCloud, updates: Box, rollback: Archive, redirects: ArrowRightLeft,
  settings: Settings, login: KeyRound, mfa: Command, passkeys: Fingerprint,
  password: KeyRound, support: Bell, work: SquareTerminal, scanning: Activity, developer: Info, diagnostics: SquareTerminal, components: Box, tables: LayoutGrid, charts: Activity, "identity-preview": Fingerprint, templates: LayoutGrid, documentation: FileText, "update-preview": Box,
};

export type AdminIconName = keyof typeof icons;
export const adminIconNames = Object.keys(icons) as AdminIconName[];

export function AdminIcon({ name, size = 18 }: { name: AdminIconName; size?: number }) {
  const Icon = icons[name];
  return <Icon aria-hidden="true" size={size} strokeWidth={1.7} />;
}
