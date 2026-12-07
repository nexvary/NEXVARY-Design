import '../../../packages/charts/styles.css';
import { useCallback, useState } from 'react';
import { Activity } from 'lucide-react';
import {
  ChartCard, ComparisonMetric, chartKinds, useLiveChart,
  type ChartDataset, type ChartPoint, type ChartState,
} from '../../../packages/charts/chart';
import type { Locale } from './catalog';

const labels = {
  en: {
    kind: 'Chart type', state: 'Data state', range: 'Time range', stream: 'Stream example updates',
    weekly: '7 days', monthly: '30 days', metric: 'Sample events', sample: 'Showcase fixtures',
    line: 'Line', area: 'Area', bar: 'Bar', stacked: 'Stacked bars', pie: 'Pie', donut: 'Donut',
    radar: 'Radar', scatter: 'Scatter', heatmap: 'Heatmap', gauge: 'Gauge', sparkline: 'Sparkline',
    ready: 'Ready', empty: 'No data', loading: 'Loading', error: 'Error', partial: 'Partial', stale: 'Stale', unavailable: 'Unavailable',
  },
  ar: {
    kind: 'نوع الرسم', state: 'حالة البيانات', range: 'النطاق الزمني', stream: 'حاكِ التحديثات المستمرة',
    weekly: '٧ أيام', monthly: '٣٠ يومًا', metric: 'أحداث تجريبية', sample: 'بيانات المعرض',
    line: 'خطي', area: 'مساحي', bar: 'أعمدة', stacked: 'أعمدة مكدّسة', pie: 'دائري', donut: 'حلقي',
    radar: 'رادار', scatter: 'نقاط مبعثرة', heatmap: 'خريطة حرارية', gauge: 'مقياس', sparkline: 'خط مختصر',
    ready: 'جاهزة', empty: 'بلا بيانات', loading: 'جارٍ التحميل', error: 'خطأ', partial: 'جزئية', stale: 'قديمة', unavailable: 'غير متاحة',
  },
} as const;

const states: ChartState[] = ['ready', 'empty', 'loading', 'error', 'partial', 'stale', 'unavailable'];
const baseline = [42, 69, 36, 55, 61, 77, 72];
const initial: ChartDataset = { origin: 'simulated', state: 'ready', points: [] };

export function ChartPreview({ locale }: { locale: Locale }) {
  const t = labels[locale];
  const [kind, setKind] = useState<typeof chartKinds[number]>('line');
  const [state, setState] = useState<ChartState>('ready');
  const [range, setRange] = useState<'weekly' | 'monthly'>('weekly');
  const [stream, setStream] = useState(false);
  const date = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' });

  const subscribe = useCallback((receive: (dataset: ChartDataset) => void) => {
    let step = 0;
    const timer = window.setInterval(() => {
      step += 1;
      receive({ ...initial, points: [{ id: 'tick', label: 'tick', value: step % 12 }] });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const liveExample = useLiveChart(initial, stream ? subscribe : undefined);
  const tick = stream ? liveExample.points[0]?.value ?? 0 : 0;
  const values: ChartPoint[] = baseline.map((value, index) => ({
    id: String(index),
    label: date.format(new Date(Date.UTC(2025, 5, 30 - (baseline.length - 1 - index) * (range === 'weekly' ? 1 : 5)))),
    value: state === 'partial' && index === 2 ? null : value + (range === 'monthly' ? index * 3 : 0) + tick,
    comparison: Math.round(value * .72),
    x: (index + 1) * 10,
  }));

  return <div className="nx-chart-preview">
    <div className="nx-chart-controls">
      <label>{t.kind} <select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}>
        {chartKinds.map((value) => <option key={value} value={value}>{t[value]}</option>)}
      </select></label>
      <label>{t.state} <select value={state} onChange={(event) => setState(event.target.value as ChartState)}>
        {states.map((value) => <option key={value} value={value}>{t[value]}</option>)}
      </select></label>
      <label>{t.range} <select value={range} onChange={(event) => setRange(event.target.value as typeof range)}>
        <option value="weekly">{t.weekly}</option><option value="monthly">{t.monthly}</option>
      </select></label>
      <label><input type="checkbox" checked={stream} onChange={(event) => setStream(event.target.checked)} /> {t.stream}</label>
    </div>
    <ComparisonMetric locale={locale} label={t.metric} value={(range === 'weekly' ? 412 : 620) + tick}
      previous={360} provenance={initial} icon={<Activity size={18} aria-hidden="true" />} />
    <ChartCard locale={locale} title={t[kind]} kind={kind} dataset={{
      origin: 'simulated', source: t.sample, state, points: state === 'empty' ? [] : values,
    }} />
  </div>;
}
