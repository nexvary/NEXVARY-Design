# Charts and metrics

The Chart preview shows line, area, bar, stacked bars, pie, donut, radar, scatter, heatmap, gauge and sparkline views. The Recharts dependency is lazy-loaded when a chart preview is opened.

Provide `ChartCard` with the locale, title, chart kind and a dataset. Each point has a stable ID, label and nullable measurement. Supply an x value for scatter and a comparison value for two-series charts. Bounds configure the gauge scale. Finite values are plotted, unavailable readings remain gaps, and status/metadata remain readable as text. Every rendered chart exposes an equivalent expandable data table.

A dataset carries an explicit origin. Mark fixtures as simulated. Service data carries a source name and an update timestamp when the service provides one. Set the source health state from the adapter, using ready, empty, loading, error, partial, stale or unavailable. The renderer never infers a measurement for unavailable or missing values.

`useLiveChart` accepts an optional host subscription with an unsubscribe function. Use a stable callback; the hook disposes of it when the consumer changes or unmounts. The example stream uses synthetic ticks and no remote service. `ComparisonMetric` displays the delta, source information and timestamp if supplied.

## Scale, interpretation and freshness

`ChartCard` accepts optional `areaBaseline`, `radarDomain`, `scatterXDomain` and `scatterYDomain` in `options`. Area plots default to zero and can use the series minimum. Domains are finite increasing pairs. Scatter axes are configured independently. Stacked bars diverge around zero and the data table includes signed per-category totals. A missing comparison remains unavailable.

Pie and donut charts include a text legend with shares of the positive total and an equivalent table. Donuts put the readable total in the center. Heatmaps include a text intensity key and per-cell intensity in the equivalent table. These summaries remain meaningful with forced colors.

For dated service readings, `options.staleAfterMs` marks the chart stale at the observation time plus the configured duration. `useLiveChart` ignores an older timestamp received after a newer dated reading. Explicit service states remain available to consuming applications. Comparison values can be unknown and the component labels them accordingly.
