# Architecture

The repository uses a single locked toolchain with application and reusable package directories. P00 and P01 compile the package sources through the showcase. Package publishing and consumer entry point integrity are later milestones.

| Location | Responsibility |
| --- | --- |
| `apps/admin-showcase` | Hash routes, bilingual fixtures, browser preference storage and example views |
| `packages/admin` | Configurable navigation groups and shared shell, independent of frameworks and account models |
| `packages/ui` | Reusable card, metric and status primitives |
| `packages/icons` | Typed generic icons and the licensed redirect art |
| `packages/tokens` | CSS theme contract, Arabic fonts and appearance preferences |
| `tests` | Browser behavior, responsive checks and automated accessibility sampling |

A host supplies routes, product context, authorization decisions and service data. The shell takes navigation data and a callback from the host. The reference uses browser hashes and reads only its synthetic data. CSS custom properties provide product theming. A future integration adapter can handle the product's navigation and service payloads without changing component internals.

See [the dependency inventory](DEPENDENCY-INVENTORY.md) and [architecture decision 0001](DECISIONS/0001-standalone-source-packages.md).

## Supplemental boundaries

The About template uses one company configuration and explicit host product metadata. The clock owns its update timer and can consume an optional timestamp sample from a trusted host adapter. Background appearance is a presentation preference and graphic bytes are loaded by the host from approved local assets.

Security Diagnostics uses a separate optional UI contract and explicit capability reporting. The engine is an optional runtime outside the web process. Its diagnostic registry, parsers, baselines, evidence, redaction, audit and report logic operate on authorized local inputs. Trusted agent and scheduler integrations depend on a scoped server authorization service and transport. Both real modes must fail closed when their respective services are absent.

The P14 installer is separate from UI and diagnostics. It plans changes before touching a project, detects conflicts, and records restoration data. Central package updates integrate with the release pipeline and product review rather than changing a production service on their own.

The optional local runner in `packages/security-engine` is invoked directly by an authorized Linux operator. The lazy browser module in `packages/security-diagnostics` uses an independent typed adapter and does not load the local engine.

P06 exposes typed flow and account-inventory components in `packages/auth-ui`. Preview and service adapter kinds are separate, and the consuming backend owns actual credential exchange and authorization.

The P07 `packages/admin-templates` configurations are shared across the 34 registered presentation screens. Connected service mode requires a scope key so a change of tenant clears existing local view state. Record authorization remains a responsibility of the data service.

P08 provides a typed release center in `packages/admin-updates`. A host release adapter determines capabilities and authoritative statuses. Installation and rollback live behind that service boundary and the showcase uses a local fixture implementation.
