import { useId, useState } from 'react';
import { ArrowUpRight, ShieldCheck, TriangleAlert } from 'lucide-react';
import { AdminIcon } from '../../../packages/icons/admin-icon';
import { MetricTile, NxCard, StatusBadge } from '../../../packages/ui/primitives';
import { l, pages, type Locale } from './catalog';

const text = {
  activity: l('Workspace activity', 'نشاط مساحة العمل'),
  events: l('Sample events per interval', 'أحداث تجريبية في كل فترة'),
  week: l('7 days', '٧ أيام'),
  month: l('30 days', '٣٠ يومًا'),
  values: l('View chart values', 'اعرض قيم الرسم البياني'),
  interval: l('Interval', 'الفترة'),
  controls: l('Identity posture', 'حالة حماية الهوية'),
  details: l('View identity security', 'اعرض أمان الهوية'),
  audit: l('Recent audit events', 'أحدث أحداث التدقيق'),
  allEvents: l('View audit log', 'اعرض سجل التدقيق'),
  signIns: l('Sign-in events', 'أحداث تسجيل الدخول'),
  sessions: l('Active sessions', 'الجلسات النشطة'),
  protection: l('MFA coverage', 'تغطية المصادقة'),
  pending: l('Pending reviews', 'المراجعات المعلّقة'),
  review: l('Sample policy flagged', 'سياسة تجريبية تحتاج مراجعة'),
  enrolled: l('Sample enrolled accounts', 'حسابات تجريبية مسجّلة'),
  tracked: l('Sample activity', 'نشاط تجريبي'),
  current: l('Sample device activity', 'نشاط أجهزة تجريبي'),
  chartLabel: l('Simulated events for selected period', 'أحداث محاكية للفترة المحددة'),
};

const series = {
  week: [23, 42, 34, 55, 51, 76, 64],
  month: [19, 34, 31, 62, 59, 48, 89],
};

export function Overview({ locale }: { locale: Locale }) {
  const [range, setRange] = useState<keyof typeof series>('week');
  const id = useId();
  const t = (label: Record<Locale, string>) => label[locale];
  const number = new Intl.NumberFormat(locale);
  const points = series[range].map((value, index) => [index * 100, 202 - value * 2]);
  const coordinates = points.map(([x, y]) => `${x},${y}`).join(' ');
  const date = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const intervals = series[range].map((_, index) =>
    date.format(new Date(Date.UTC(2025, 5, 30 - ((6 - index) * (range === 'week' ? 1 : 4))))));

  return <>
    <section className="metrics-grid" aria-label={t(text.activity)}>
      <MetricTile label={t(text.signIns)} value={number.format(1284)} detail={t(text.tracked)} icon={<AdminIcon name="identity" />} />
      <MetricTile label={t(text.sessions)} value={number.format(24)} detail={t(text.current)} icon={<AdminIcon name="sessions" />} />
      <MetricTile label={t(text.protection)} value={new Intl.NumberFormat(locale, { style: 'percent' }).format(.94)} detail={t(text.enrolled)} icon={<ShieldCheck size={18} aria-hidden="true" />} />
      <MetricTile label={t(text.pending)} value={number.format(3)} detail={t(text.review)} icon={<TriangleAlert size={18} aria-hidden="true" />} />
    </section>
    <div className="overview-grid">
      <NxCard className="trend-card">
        <div className="card-heading">
          <div><h2>{t(text.activity)}</h2><p>{t(text.events)}</p></div>
          <div className="range-switch">
            <button type="button" aria-pressed={range === 'week'} onClick={() => setRange('week')}>{t(text.week)}</button>
            <button type="button" aria-pressed={range === 'month'} onClick={() => setRange('month')}>{t(text.month)}</button>
          </div>
        </div>
        <div className="chart" dir="ltr">
          <div className="chart-scale" aria-hidden="true">{[100, 75, 50, 25, 0].map((scale) => <span key={scale}>{number.format(scale)}</span>)}</div>
          <div className="chart-body">
            <svg viewBox="0 0 600 204" preserveAspectRatio="none" role="img" aria-label={t(text.chartLabel)}>
              <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
                <stop stopColor="var(--nx-cyan)" stopOpacity=".33" />
                <stop offset="100%" stopColor="var(--nx-blue)" stopOpacity=".04" />
              </linearGradient></defs>
              {[2, 52, 102, 152, 202].map((y) => <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="var(--nx-border)" strokeDasharray="4 5" />)}
              <polygon points={`0,204 ${coordinates} 600,204`} fill={`url(#${id})`} />
              <polyline points={coordinates} fill="none" stroke="var(--nx-cyan)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="chart-labels" aria-hidden="true">{intervals.map((label) => <span key={label}>{label}</span>)}</div>
          </div>
        </div>
        <details className="chart-values">
          <summary>{t(text.values)}</summary>
          <table><thead><tr><th scope="col">{t(text.interval)}</th><th scope="col">{t(text.events)}</th></tr></thead>
            <tbody>{series[range].map((value, index) => <tr key={intervals[index]}>
              <th scope="row">{intervals[index]}</th><td>{number.format(value)}</td>
            </tr>)}</tbody>
          </table>
        </details>
      </NxCard>
      <NxCard className="posture-card">
        <div className="card-heading"><div><h2>{t(text.controls)}</h2><p>{t(pages.identity.title)}</p></div><ShieldCheck aria-hidden="true" size={22} /></div>
        <ul className="posture-list">{pages.identity.rows.map((item) => <li key={item.name.en}>
          <div><strong>{t(item.name)}</strong><small>{t(item.detail)}</small></div>
          <StatusBadge tone={item.tone}>{t(item.status)}</StatusBadge>
        </li>)}</ul>
        <a className="text-link" href="#identity">{t(text.details)}<ArrowUpRight aria-hidden="true" size={16} /></a>
      </NxCard>
    </div>
    <NxCard className="audit-card">
      <div className="card-heading"><h2>{t(text.audit)}</h2><a className="text-link" href="#audit">{t(text.allEvents)}<ArrowUpRight aria-hidden="true" size={16} /></a></div>
      <ul className="audit-list">{pages.audit.rows.map((item) => <li key={item.name.en}>
        <span className="metric-icon"><AdminIcon name="audit" size={17} /></span>
        <div><strong>{t(item.name)}</strong><small><bdi>{t(item.detail)}</bdi></small></div>
        <StatusBadge tone={item.tone}>{t(item.status)}</StatusBadge>
      </li>)}</ul>
    </NxCard>
  </>;
}
