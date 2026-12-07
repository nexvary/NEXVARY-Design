import { useEffect, useId, useMemo, useReducer, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, Pie, PieChart, PolarAngleAxis, PolarGrid,
  PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Scatter, ScatterChart, XAxis, YAxis,
} from 'recharts';
import { dateFormat, numberFormat } from '@nexvary/i18n';
import { MetricTile, NxCard, StatusBadge } from '@nexvary/ui';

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

export type ChartDomain = readonly [number, number];
export type ChartOptions = {
  areaBaseline?: 'zero' | 'minimum';
  radarDomain?: ChartDomain;
  scatterXDomain?: ChartDomain;
  scatterYDomain?: ChartDomain;
  staleAfterMs?: number;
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
    total: 'Total', share: 'Share of total', prior: 'Prior value', intensity: 'Intensity',
    intensityKey: 'Intensity key', low: 'Low', medium: 'Medium', high: 'High', category: 'Category',
    ready: 'Ready', empty: 'No data', loading: 'Loading data', error: 'Data could not be loaded',
    partial: 'Partial data', stale: 'Stale data', unavailable: 'Source unavailable',
  },
  ar: {
    simulated: 'بيانات محاكية', source: 'المصدر', last: 'آخر تحديث', data: 'اعرض بيانات الرسم', interval: 'الفترة',
    current: 'القيمة', comparison: 'المقارنة', scatter: 'قيمة المحور الأفقي', unknown: 'غير متاح',
    total: 'المجموع', share: 'الحصة من المجموع', prior: 'القيمة السابقة', intensity: 'الشدة',
    intensityKey: 'مفتاح الشدة', low: 'منخفضة', medium: 'متوسطة', high: 'مرتفعة', category: 'الفئة',
    ready: 'جاهز', empty: 'لا توجد بيانات', loading: 'جارٍ تحميل البيانات', error: 'تعذر تحميل البيانات',
    partial: 'بيانات جزئية', stale: 'بيانات قديمة', unavailable: 'المصدر غير متاح',
  },
};

const defaultDomain: ChartDomain = [0, 100];

function numericDomain(range: ChartDomain | undefined): [number, number] | undefined {
  if (!range || !Number.isFinite(range[0]) || !Number.isFinite(range[1]) || range[0] >= range[1]) return undefined;
  return [range[0], range[1]];
}

function maximumMagnitude(points: ChartPoint[]) {
  return points.reduce((largest, { value }) => Math.max(largest, Math.abs(value ?? 0)), 0) || 1;
}

function intensity(value: number | null, maximum: number) {
  return value === null ? null : Math.round(Math.abs(value) / maximum * 100);
}

function sampleTime(dataset: ChartDataset) {
  return dataset.origin === 'service' && dataset.updatedAt ? Date.parse(dataset.updatedAt) : NaN;
}

function useAgeExpired(time: number, duration: number | undefined) {
  const [, refresh] = useReducer((revision: number) => revision + 1, 0);
  const deadline = duration !== undefined && Number.isFinite(duration) && duration > 0 ? time + duration : NaN;
  useEffect(() => {
    if (!Number.isFinite(deadline)) return;
    let timer: ReturnType<typeof setTimeout>;
    function schedule() {
      const remaining = deadline - Date.now();
      if (remaining > 0) timer = setTimeout(schedule, Math.min(remaining, 2_147_483_647));
      else refresh();
    }
    if (deadline > Date.now()) schedule();
    return () => clearTimeout(timer);
  }, [deadline]);
  return Number.isFinite(deadline) && Date.now() >= deadline;
}

type Visual = { kind: ChartKind; points: ChartPoint[]; locale: ChartLocale; bounds: ChartDomain; options?: ChartOptions };

function Plot({ kind, points, locale, bounds, options }: Visual) {
  const number = numberFormat(locale, { maximumFractionDigits: 2 });
  const t = words[locale];
  const showComparison = points.some(({ comparison }) => typeof comparison === 'number');
  const axes = <>
    <CartesianGrid stroke={grid} strokeDasharray="4 5" />
    <XAxis dataKey="label" stroke={muted} minTickGap={22} tick={{ fontSize: 12 }} />
    <YAxis domain={kind === 'area' && options?.areaBaseline === 'minimum' ? ['dataMin', 'auto'] : undefined} stroke={muted} width={42} tick={{ fontSize: 12 }} tickFormatter={(value: number) => number.format(value)} />
  </>;

  function canvas(chart: ReactNode, small = false) {
    return <div className={small ? 'nx-chart-canvas nx-chart-canvas-small' : 'nx-chart-canvas'} inert dir="ltr">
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
      <PolarRadiusAxis domain={numericDomain(options?.radarDomain)} stroke={muted} tick={{ fontSize: 10 }} />
      <Radar dataKey="value" stroke={primary} fill={primary} fillOpacity={.22} isAnimationActive={false} />
    </RadarChart>);
  }

  if (kind === 'scatter') {
    const samples = points.filter(({ x, value }) => x !== undefined && value !== null);
    const xDomain = numericDomain(options?.scatterXDomain);
    const yDomain = numericDomain(options?.scatterYDomain);
    return canvas(<ScatterChart>
      <CartesianGrid stroke={grid} strokeDasharray="4 5" />
      <XAxis type="number" dataKey="x" domain={xDomain} allowDataOverflow={Boolean(xDomain)} stroke={muted} tickFormatter={(value: number) => number.format(value)} />
      <YAxis type="number" dataKey="value" domain={yDomain} allowDataOverflow={Boolean(yDomain)} stroke={muted} tickFormatter={(value: number) => number.format(value)} />
      <Scatter data={samples} fill={primary} isAnimationActive={false} />
    </ScatterChart>);
  }

  if (kind === 'heatmap') {
    const maximum = maximumMagnitude(points);
    return <div className="nx-heatmap" aria-hidden="true">
      {points.map(({ id, value, label }) => {
        const strength = intensity(value, maximum);
        return <div key={id} className="nx-heatmap-cell" style={{ '--nx-cell-strength': `${strength ?? 0}%` } as CSSProperties}>
          <bdi>{label}</bdi><strong>{value === null ? t.unknown : number.format(value)}</strong>
        </div>;
      })}
    </div>;
  }

  if (kind === 'gauge') {
    const value = points.find(({ value }) => value !== null)?.value;
    const [minimum, maximum] = numericDomain(bounds) ?? defaultDomain;
    if (value === null || value === undefined) return null;
    return <div className="nx-gauge" aria-hidden="true"><strong>{number.format(value)}</strong><meter min={minimum} max={maximum} value={value} /></div>;
  }

  if (kind === 'bar' || kind === 'stacked') {
    const stack = kind === 'stacked' ? 'values' : undefined;
    return canvas(<BarChart data={points} stackOffset={stack ? 'sign' : undefined}>{axes}
      <Bar dataKey="value" fill={primary} stackId={stack} isAnimationActive={false} />
      {showComparison && <Bar dataKey="comparison" fill={secondary} stackId={stack} isAnimationActive={false} />}
    </BarChart>);
  }

  if (kind === 'area') {
    return canvas(<AreaChart data={points} baseValue={options?.areaBaseline === 'minimum' ? 'dataMin' : 0}>{axes}
      <Area dataKey="value" stroke={primary} fill={primary} fillOpacity={.18} strokeWidth={2} isAnimationActive={false} connectNulls={false} />
      {showComparison && <Area dataKey="comparison" stroke={secondary} fill={secondary} fillOpacity={.08} strokeWidth={2} isAnimationActive={false} connectNulls={false} />}
    </AreaChart>);
  }

  return canvas(<LineChart data={points}>{kind === 'line' && axes}
    <Line dataKey="value" stroke={primary} dot={false} strokeWidth={2} isAnimationActive={false} connectNulls={false} />
    {showComparison && kind === 'line' && <Line dataKey="comparison" stroke={secondary} dot={false} strokeDasharray="5 4" strokeWidth={2} isAnimationActive={false} connectNulls={false} />}
  </LineChart>, kind === 'sparkline');
}

export function ChartCard({ title, dataset, kind, locale, bounds = defaultDomain, options }: {
  title: string; dataset: ChartDataset; kind: ChartKind; locale: ChartLocale; bounds?: ChartDomain; options?: ChartOptions;
}) {
  const t = words[locale];
  const headingId = useId();
  const number = useMemo(() => numberFormat(locale), [locale]);
  const points = dataset.points.map((point) => ({
    ...point, value: Number.isFinite(point.value) ? point.value : null,
    comparison: point.comparison === undefined ? undefined : Number.isFinite(point.comparison) ? point.comparison : null,
    x: Number.isFinite(point.x) ? point.x : undefined,
  }));
  const dataAvailable = points.some((point) => point.value !== null &&
    (kind !== 'scatter' || point.x !== undefined) && (kind !== 'pie' && kind !== 'donut' || point.value > 0));
  const time = sampleTime(dataset);
  const aged = useAgeExpired(dataset.state === 'ready' && dataAvailable ? time : NaN, options?.staleAfterMs);
  const state = dataset.state !== 'ready' ? dataset.state : !dataAvailable ? 'empty' : aged ? 'stale' : 'ready';
  const visible = ['ready', 'partial', 'stale'].includes(state) && dataAvailable;
  const timestamp = Number.isFinite(time) ? new Date(time) : undefined;
  const comparison = points.some((point) => point.comparison !== undefined);
  const decimal = (value: number | null | undefined) => Number.isFinite(value) ? number.format(value as number) : t.unknown;
  const proportions = kind === 'pie' || kind === 'donut';
  const slices = proportions ? points.filter(({ value }) => value !== null && value > 0) : [];
  const total = slices.reduce((sum, { value }) => sum + (value ?? 0), 0);
  const maximum = kind === 'heatmap' ? maximumMagnitude(points) : 1;
  const percent = numberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  const share = (value: number | null) =>
    value !== null && value > 0 && Number.isFinite(total) && total > 0 ? percent.format(value / total) : t.unknown;
  const stackTotal = (point: ChartPoint) => point.value === null || (comparison && point.comparison == null)
    ? null : point.value + (point.comparison ?? 0);
  const plot = <Plot points={points} kind={kind} locale={locale} bounds={bounds} options={options} />;

  return <NxCard className="nx-chart-card">
    <div className="nx-chart-header">
      <h2 id={headingId}>{title}</h2>
      {dataset.origin === 'simulated' && <StatusBadge>{t.simulated}</StatusBadge>}
      {state !== 'ready' && <StatusBadge tone={state === 'error' ? 'critical' : 'attention'}>{t[state]}</StatusBadge>}
    </div>
    {(dataset.source || timestamp) && <p className="nx-chart-meta">
      {dataset.source && <span>{t.source} <bdi>{dataset.source}</bdi></span>}
      {timestamp && <span>{t.last} <time dateTime={timestamp.toISOString()}>
        <bdi>{dateFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp)}</bdi>
      </time></span>}
    </p>}
    {visible ? <>
      {kind === 'donut' ? <div className="nx-donut-plot">{plot}
        <p className="nx-donut-total">{t.total} <strong>{decimal(total)}</strong></p>
      </div> : plot}
      {kind === 'pie' && <p>{t.total} <strong>{decimal(total)}</strong></p>}
      {proportions && <ul className="nx-chart-key" aria-label={t.category}>{slices.map(({ id, label, value }) =>
        <li key={id}><bdi>{label}</bdi> · {share(value)}</li>)}</ul>}
      {kind === 'heatmap' && <ul className="nx-chart-key" aria-label={t.intensityKey}>
        <li>{t.low} · {percent.format(0)}–{percent.format(.33)}</li>
        <li>{t.medium} · {percent.format(.34)}–{percent.format(.66)}</li>
        <li>{t.high} · {percent.format(.67)}–{percent.format(1)}</li>
      </ul>}
      <details className="nx-chart-data"><summary>{t.data}</summary>
        <table aria-labelledby={headingId}><thead><tr><th scope="col">{t.interval}</th><th scope="col">{t.current}</th>
          {comparison && <th scope="col">{t.comparison}</th>}
          {kind === 'scatter' && <th scope="col">{t.scatter}</th>}
          {kind === 'stacked' && <th scope="col">{t.total}</th>}
          {proportions && <th scope="col">{t.share}</th>}
          {kind === 'heatmap' && <th scope="col">{t.intensity}</th>}</tr></thead>
          <tbody>{points.map((point) => <tr key={point.id}>
            <th scope="row"><bdi>{point.label}</bdi></th><td>{decimal(point.value)}</td>
            {comparison && <td>{decimal(point.comparison)}</td>}
            {kind === 'scatter' && <td>{decimal(point.x)}</td>}
            {kind === 'stacked' && <td>{decimal(stackTotal(point))}</td>}
            {proportions && <td>{share(point.value)}</td>}
            {kind === 'heatmap' && <td>{point.value === null ? t.unknown : percent.format((intensity(point.value, maximum) ?? 0) / 100)}</td>}
          </tr>)}</tbody>
        </table>
      </details>
    </> : <p className="nx-chart-empty" role="status">{dataAvailable || state !== 'ready' ? t[state] : t.empty}</p>}
  </NxCard>;
}

export function ComparisonMetric({ locale, label, value, previous, provenance, icon }: {
  locale: ChartLocale; label: string; value: number | null; previous: number | null; provenance: Provenance; icon?: ReactNode;
}) {
  const t = words[locale];
  const type = numberFormat(locale);
  const current = value !== null && Number.isFinite(value) ? value : null;
  const baseline = previous !== null && Number.isFinite(previous) ? previous : null;
  const difference = current === null || baseline === null ? NaN : current - baseline;
  const change = Number.isFinite(difference) ? numberFormat(locale, { signDisplay: 'always' }).format(difference) : t.unknown;
  const updated = provenance.origin === 'service' && provenance.updatedAt ? new Date(provenance.updatedAt) : undefined;
  const last = updated && Number.isFinite(updated.valueOf()) ?
    ` · ${t.last} ${dateFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(updated)}` : '';
  return <MetricTile label={label} value={current === null ? t.unknown : type.format(current)}
    detail={`${t.comparison} ${change} · ${t.prior} ${baseline === null ? t.unknown : type.format(baseline)} · ${provenance.origin === 'simulated' ? t.simulated : provenance.source}${last}`} icon={icon} />;
}

export function useLiveChart(initial: ChartDataset, subscribe?: (receive: (dataset: ChartDataset) => void) => () => void) {
  const [dataset, setDataset] = useState(initial);
  useEffect(() => {
    if (!subscribe) return;
    let active = true;
    const stop = subscribe((next) => {
      if (!active) return;
      setDataset((previous) => {
        const currentTime = sampleTime(previous);
        const nextTime = sampleTime(next);
        return Number.isFinite(currentTime) && Number.isFinite(nextTime) && nextTime < currentTime ? previous : next;
      });
    });
    return () => { active = false; stop(); };
  }, [subscribe]);
  return dataset;
}
