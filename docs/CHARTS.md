# Charts and metrics

The Chart preview shows line, area, bar, stacked bars, pie, donut, radar, scatter, heatmap, gauge and sparkline views. The Recharts dependency is lazy-loaded when a chart preview is opened.

Provide `ChartCard` with the locale, title, chart kind and a dataset. Each point has a stable ID, label and nullable measurement. Supply an x value for scatter and a comparison value for two-series charts. Bounds configure the gauge scale. Finite values are plotted, unavailable readings remain gaps, and status/metadata remain readable as text. Every rendered chart exposes an equivalent expandable data table.

A dataset carries an explicit origin. Mark fixtures as simulated. Service data carries a source name and an update timestamp when the service provides one. Set the source health state from the adapter, using ready, empty, loading, error, partial, stale or unavailable. The renderer never infers a measurement for unavailable or missing values.

`useLiveChart` accepts an optional host subscription with an unsubscribe function. Use a stable callback; the hook disposes of it when the consumer changes or unmounts. The example stream uses synthetic ticks and no remote service. `ComparisonMetric` displays the delta, source information and timestamp if supplied.
