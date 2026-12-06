import type { ReactNode } from 'react';

export type Tone = 'neutral' | 'good' | 'attention' | 'critical';

export function NxCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className ? `nx-card ${className}` : 'nx-card'}>{children}</div>;
}

export function StatusBadge({ children, tone = 'neutral' }: { children: ReactNode; tone?: Tone }) {
  return <span className="status-badge" data-tone={tone}><span aria-hidden="true" />{children}</span>;
}

export function MetricTile({ label, value, detail, icon }: {
  label: string;
  value: string;
  detail: string;
  icon: ReactNode;
}) {
  return <NxCard className="metric-card">
    <div className="metric-top"><p>{label}</p><span className="metric-icon">{icon}</span></div>
    <p className="metric-value" dir="auto">{value}</p>
    <p className="metric-detail">{detail}</p>
  </NxCard>;
}
