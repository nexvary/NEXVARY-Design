# Dependency inventory

The P00 consumer is a standalone static app. It resolves packages from the npm registry using the destination's independent lockfile. Source packages were evaluated at the commit recorded in [the manifest](SOURCE-EXTRACTION-MANIFEST.md).

| Dependency | Pinned version | Use | License |
| --- | --- | --- | --- |
| React and React DOM | 19.2.8 | UI components and browser rendering | MIT |
| Scheduler | 0.27.0 | Transitive runtime dependency of React DOM | MIT |
| Lucide React | 0.542.0 | Generic navigation and status icons | ISC; see shipped notice for Lucide/Feather attribution |
| Vite | 8.3.5 | Static development and production build | MIT |
| TypeScript | 5.9.3 | Strict type checking | Apache-2.0 |
| React and React DOM types | 19.2.18 / 19.2.7 | Type declarations | MIT |
| Playwright Test | 1.63.0 | Browser fixtures and interaction tests | Apache-2.0 |
| Axe Playwright adapter | 4.14.0 | Automated accessibility sampling | MPL-2.0 |

Versions are drawn from the source npm lockfile for the shared tools. The destination resolves 61 non-root lockfile entries including optional platform variants. License metadata is present for all of them. The source Laravel/Inertia, Fortify, Passkeys, Tailwind, animation, charts and table libraries are outside the P00 runtime. The chart rendered in this reference is a synthetic SVG preview. Destination components have no Laravel, Inertia, PHP, database, live identity service, or original-repository runtime dependency.

Installed packages keep their upstream notices. Vite builds a notice for dependencies included in the production bundle. See [license compliance](LICENSE-COMPLIANCE.md) for the extracted assets.

## Supplemental dependencies

The About page, clock and theme controls use the existing React, Lucide and browser APIs. The clock needs no time-service SDK. Treat any server sample as an integration input. Optional security tools, agents and installer capabilities will each have a separate dependency and license review before distribution.

The local diagnostics runner uses Node built-ins only. The candidates in [the diagnostics study](SECURITY-DIAGNOSTICS.md#optional-open-source-tools) are optional and are absent from the dependency graph.

## P03 component foundations

`radix-ui@1.8.3` (MIT) provides accessibility primitives for overlays, avatars, navigation and toast interactions. `react-day-picker@10.0.2` (MIT) supplies locale-aware calendar behavior and its stylesheet. The catalog is lazy-loaded. Upstream source evaluation and component integration reference are in [Shared component preview](COMPONENTS.md).

## P04 data tools

TanStack Table 8.21.3 and the pinned TanStack React Virtual release provide controlled table state and opt-in row virtualization. Both entries are lockfile-pinned. The table play area loads lazily and uses a mock server response only.

## P05 charts

Recharts 3.11.3 (MIT) provides the optional SVG chart renderers. Chart, comparison and projection contracts use React and the shared tokens. The showcase selects chart types inside a lazy route. The standalone app makes no connection to a time-series backend.

## P10 package artifacts

Ten scoped ESM packages use declared module/peer dependencies. The examples use React/Vite, same-origin fixture REST data, and a separate Inertia transport adapter. Composer dependencies for the Laravel example have an independent lock. The showcase does not depend on the optional Inertia package.
