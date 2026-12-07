import { useCallback, useRef, useState } from 'react';
import { ChartCard, ComparisonMetric, useLiveChart, type ChartDataset, type ChartKind, type ChartPoint } from '../../../packages/charts/chart';
import '../../../packages/charts/styles.css';

const points: ChartPoint[] = [
  { id: 'north', label: 'North', value: 30, comparison: 10, x: 1000 },
  { id: 'south', label: 'South', value: 10, comparison: -5, x: 2000 },
  { id: 'east', label: 'East', value: 20, comparison: null },
  { id: 'west', label: 'West', value: null, comparison: 5, x: 2500 },
];
const initial = { origin: 'service', source: 'Initial source', state: 'ready',
  updatedAt: '2026-01-01T10:00:00.000Z', points } satisfies ChartDataset;
const kinds = ['area', 'bar', 'stacked', 'pie', 'donut', 'radar', 'scatter', 'heatmap', 'line'] as const;

export function ChartEvidence() {
  const [kind, setKind] = useState<ChartKind>('area');
  const [minimum, setMinimum] = useState(false);
  const [unknown, setUnknown] = useState(false);
  const listener = useRef<(dataset: ChartDataset) => void>(null);
  const subscribe = useCallback((receive: (dataset: ChartDataset) => void) => {
    listener.current = receive;
    return () => { listener.current = null; };
  }, []);
  const live = useLiveChart(initial, subscribe);
  const fixturePoints = kind === 'bar' ? Array.from({ length: 24 }, (_, index) =>
    ({ id: String(index), label: `Category ${index + 1}`, value: index + 1 })) :
    kind === 'area' ? live.points.filter(({ value }) => value !== null).map(({ id, label, value }) => ({ id, label, value })) :
      live.points;

  return <section>
    <label>Fixture chart<select value={kind} onChange={(event) => setKind(event.target.value as ChartKind)}>
      {kinds.map((id) => <option key={id} value={id}>{id}</option>)}
    </select></label>
    <label><input type="checkbox" checked={minimum} onChange={(event) => setMinimum(event.target.checked)} />Use series minimum</label>
    <label><input type="checkbox" checked={unknown} onChange={(event) => setUnknown(event.target.checked)} />Missing prior</label>
    <button onClick={() => listener.current?.({ ...initial, source: 'Current source',
      updatedAt: '2026-01-01T10:00:00.800Z', points: [{ ...points[0]!, value: 42 }] })}>Receive newer snapshot</button>
    <button onClick={() => listener.current?.({ ...initial, source: 'Late old source',
      updatedAt: '2026-01-01T09:59:59.000Z', points: [{ ...points[0]!, value: 7 }] })}>Receive older snapshot</button>
    <ComparisonMetric locale="en" label="Comparison evidence" value={30} previous={unknown ? null : 20} provenance={initial} />
    <ChartCard locale="en" title="Chart evidence" kind={kind} dataset={{ ...live, points: fixturePoints }} options={{
      areaBaseline: minimum ? 'minimum' : 'zero', radarDomain: [0, 60], scatterXDomain: [0, 4000], scatterYDomain: [0, 40],
      staleAfterMs: 1000,
    }} />
  </section>;
}
