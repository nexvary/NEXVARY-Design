import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, Pie, PieChart, PolarAngleAxis, PolarGrid,
  PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Scatter, ScatterChart, XAxis, YAxis,
} from 'recharts';
import { MetricTile, NxCard, StatusBadge } from '../ui/primitives';

export const chartKinds = ['line', 'area', 'bar', 'stacked', 'pie', 'donut', 'radar', 'scatter', 'heatmap', 'gauge', 'sparkline'] as const;
export type ChartKind = typeof chartKinds[number];
export type ChartState = 'ready' | 'empty' | 'loading' | 'error' | 'partial' | 'stale' | 'unavailable';
export type ChartLocale = 'en' | 'ar';

export type ChartPoint = {
  id: string;
  label: string;
  value: number | null;
  comparison?: number | null;
  x?: number;
};

type Provenance = { origin: 'simulated'; source?: string } | { origin: 'service'; source: string; updatedAt?: string };

export type ChartDataset = Provenance & {
  points: readonly ChartPoint[];
  state: ChartState;
};

const palette = ['var(--nx-accent-foreground)', 'var(--nx-blue)', 'var(--nx-positive)', 'var(--nx-warning)', 'var(--nx-critical)'];
const primary = palette[0]!;
const secondary = palette[1]!;
const muted = 'var(--nx-muted)';
const grid = 'var(--nx-border)';

const words = {
  en: {
    simulated: 'Simulated data', source: 'Source', last: 'Last updated', data: 'View chart data', interval: 'Interval',
    current: 'Value', comparison: 'Comparison', scatter: 'Horizontal value', unknown: 'Unavailable',
    ready: 'Ready', empty: 'No data', loading: 'Loading data', error: 'Data could not be loaded',
    partial: 'Partial data', stale: 'Stale data', unavailable: 'Source unavailable',
  },
  ar: {
    simulated: 'بيانات محاكية', source: 'المصدر', last: 'آخر تحديث', data: 'اعرض بيانات الرسم', interval: 'الفترة',
    current: 'القيمة', comparison: 'المقارنة', scatter: 'قيمة المحور الأفقي', unknown: 'غير متاح',
    ready: 'جاهز', empty: 'لا توجد بيانات', loading: 'جارٍ تحميل البيانات', error: 'تعذر تحميل البيانات',
    partial: 'بيانات جزئية', stale: 'بيانات قديمة', unavailable: 'المصدر غير متاح',
  },
};

type Visual = { kind: ChartKind; points: ChartPoint[]; locale: ChartLocale; bounds: readonly [number, number] };

function Plot({ kind, points, locale, bounds }: Visual) {
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const t = words[locale];
  const showComparison = points.some(({ comparison }) => typeof comparison === 'number');
  const axes = <>
    <CartesianGrid stroke={grid} strokeDasharray="4 5" />
    <XAxis dataKey="label" stroke={muted} minTickGap={22} tick={{ fontSize: 12 }} />
    <YAxis stroke={muted} width={42} tick={{ fontSize: 12 }} tickFormatter={(value: number) => number.format(value)} />
  </>;

  function canvas(chart: ReactNode, small = false) {
    return <div className={small ? 'nx-chart-canvas nx-chart-canvas-small' : 'nx-chart-canvas'} aria-hidden="true" dir="ltr">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>{chart}</ResponsiveContainer>
    </div>;
  }

  if (kind === 'pie' || kind === 'donut') {
    const slices = points.filter((point) => point.value !== null && point.value > 0)
      .map((point, index) => ({ ...point, fill: palette[index % palette.length] }));
    return canvas(<PieChart><Pie data={slices} nameKey="label" dataKey="value" stroke={grid}
      innerRadius={kind === 'donut' ? '43%' : 0} outerRadius="72%" isAnimationActive={false} /></PieChart>);
  }

  if (kind === 'radar') {
    return canvas(<RadarChart data={points}>
      <PolarGrid stroke={grid} /><PolarAngleAxis dataKey="label" stroke={muted} tick={{ fontSize: 12 }} />
      <PolarRadiusAxis stroke={muted} tick={{ fontSize: 10 }} />
      <Radar dataKey="value" stroke={primary} fill={primary} fillOpacity={.22} isAnimationActive={false} />
    </RadarChart>);
  }

  if (kind === 'scatter') {
    const samples = points.filter(({ x, value }) => x !== undefined && value !== null);
    return canvas(<ScatterChart>
      <CartesianGrid stroke={grid} strokeDasharray="4 5" />
      <XAxis type="number" dataKey="x" stroke={muted} tickFormatter={(value: number) => number.format(value)} />
      <YAxis type="number" dataKey="value" stroke={muted} tickFormatter={(value: number) => number.format(value)} />
      <Scatter data={samples} fill={primary} isAnimationActive={false} />
    </ScatterChart>);
  }

  if (kind === 'heatmap') {
    const maximum = Math.max(1, ...points.map(({ value }) => Math.abs(value ?? 0)));
    return <div className="nx-heatmap" aria-hidden="true">
      {points.map(({ id, value, label }) => {
        const intensity = Math.min(100, Math.round((Math.abs(value ?? 0) / maximum) * 100));
        return <div key={id} className="nx-heatmap-cell" style={{ '--nx-cell-strength': `${intensity}%` } as CSSProperties}>
          <bdi>{label}</bdi><strong>{value === null ? t.unknown : number.format(value)}</strong>
        </div>;
      })}
    </div>;
  }

  if (kind === 'gauge') {
    const value = points.find(({ value }) => value !== null)?.value;
    const [minimum, maximum] = bounds[0] < bounds[1] ? bounds : [0, 100];
    if (value === null || value === undefined) return null;
    return <div className="nx-gauge" aria-hidden="true"><strong>{number.format(value)}</strong><meter min={minimum} max={maximum} value={value} /></div>;
  }

  if (kind === 'bar' || kind === 'stacked') {
    const stack = kind === 'stacked' ? 'values' : undefined;
    return canvas(<BarChart data={points}>{axes}
      <Bar dataKey="value" fill={primary} stackId={stack} isAnimationActive={false} />
      {showComparison && <Bar dataKey="comparison" fill={secondary} stackId={stack} isAnimationActive={false} />}
    </BarChart>);
  }

  if (kind === 'area') {
    return canvas(<AreaChart data={points} baseValue={0}>{axes}
      <Area dataKey="value" stroke={primary} fill={primary} fillOpacity={.18} strokeWidth={2} isAnimationActive={false} connectNulls={false} />
      {showComparison && <Area dataKey="comparison" stroke={secondary} fill={secondary} fillOpacity={.08} strokeWidth={2} isAnimationActive={false} connectNulls={false} />}
    </AreaChart>);
  }

  return canvas(<LineChart data={points}>{kind === 'line' && axes}
    <Line dataKey="value" stroke={primary} dot={false} strokeWidth={2} isAnimationActive={false} connectNulls={false} />
    {showComparison && kind === 'line' && <Line dataKey="comparison" stroke={secondary} dot={false} strokeDasharray="5 4" strokeWidth={2} isAnimationActive={false} connectNulls={false} />}
  </LineChart>, kind === 'sparkline');
}

export function ChartCard({ title, dataset, kind, locale, bounds = [0, 100] }: {
  title: string; dataset: ChartDataset; kind: ChartKind; locale: ChartLocale; bounds?: readonly [number, number];
}) {
  const t = words[locale];
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const points = dataset.points.map((point) => ({
    ...point, value: Number.isFinite(point.value) ? point.value : null,
    comparison: Number.isFinite(point.comparison) ? point.comparison : undefined,
    x: Number.isFinite(point.x) ? point.x : undefined,
  }));
  const dataAvailable = points.some((point) => point.value !== null &&
    (kind !== 'scatter' || point.x !== undefined) && (kind !== 'pie' && kind !== 'donut' || point.value > 0));
  const state = dataset.state === 'ready' && !dataAvailable ? 'empty' : dataset.state;
  const visible = ['ready', 'partial', 'stale'].includes(state) && dataAvailable;
  const updated = dataset.origin === 'service' && dataset.updatedAt ? new Date(dataset.updatedAt) : undefined;
  const timestamp = updated && Number.isFinite(updated.valueOf()) ? updated : undefined;
  const comparison = points.some((point) => point.comparison !== undefined);
  const decimal = (value: number | null | undefined) => value === null || value === undefined ? t.unknown : number.format(value);

  return <NxCard className="nx-chart-card">
    <div className="nx-chart-header">
      <h2>{title}</h2>
      {dataset.origin === 'simulated' && <StatusBadge>{t.simulated}</StatusBadge>}
      {state !== 'ready' && <StatusBadge tone={state === 'error' ? 'critical' : 'attention'}>{t[state]}</StatusBadge>}
    </div>
    {(dataset.source || timestamp) && <p className="nx-chart-meta">
      {dataset.source && <span>{t.source} <bdi>{dataset.source}</bdi></span>}
      {timestamp && <span>{t.last} <time dateTime={timestamp.toISOString()}>
        <bdi>{new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp)}</bdi>
      </time></span>}
    </p>}
    {visible ? <>
      <Plot points={points} kind={kind} locale={locale} bounds={bounds} />
      <details className="nx-chart-data"><summary>{t.data}</summary>
        <table><thead><tr><th scope="col">{t.interval}</th><th scope="col">{t.current}</th>
          {comparison && <th scope="col">{t.comparison}</th>}
          {kind === 'scatter' && <th scope="col">{t.scatter}</th>}</tr></thead>
          <tbody>{points.map((point) => <tr key={point.id}>
            <th scope="row"><bdi>{point.label}</bdi></th><td>{decimal(point.value)}</td>
            {comparison && <td>{decimal(point.comparison)}</td>}
            {kind === 'scatter' && <td>{decimal(point.x)}</td>}
          </tr>)}</tbody>
        </table>
      </details>
    </> : <p className="nx-chart-empty" role="status">{dataAvailable || state !== 'ready' ? t[state] : t.empty}</p>}
  </NxCard>;
}

export function ComparisonMetric({ locale, label, value, previous, provenance, icon }: {
  locale: ChartLocale; label: string; value: number; previous: number; provenance: Provenance; icon?: ReactNode;
}) {
  const t = words[locale];
  const type = new Intl.NumberFormat(locale);
  const change = new Intl.NumberFormat(locale, { signDisplay: 'always' }).format(value - previous);
  const updated = provenance.origin === 'service' && provenance.updatedAt ? new Date(provenance.updatedAt) : undefined;
  const last = updated && Number.isFinite(updated.valueOf()) ?
    ` · ${t.last} ${new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(updated)}` : '';
  return <MetricTile label={label} value={type.format(value)}
    detail={`${t.comparison} ${change} · ${provenance.origin === 'simulated' ? t.simulated : provenance.source}${last}`} icon={icon} />;
}

export function useLiveChart(initial: ChartDataset, subscribe?: (receive: (dataset: ChartDataset) => void) => () => void) {
  const [dataset, setDataset] = useState(initial);
  useEffect(() => {
    if (!subscribe) return;
    let active = true;
    const stop = subscribe((next) => { if (active) setDataset(next); });
    return () => { active = false; stop(); };
  }, [subscribe]);
  return dataset;
}
